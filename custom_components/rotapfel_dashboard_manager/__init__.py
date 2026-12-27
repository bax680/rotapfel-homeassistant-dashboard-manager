"""Rotapfel Dashboard Manager administration and publication."""
import asyncio
import base64
import binascii
import hashlib
import copy
import json
import logging
import os
import stat
import yaml
import re
import unicodedata
import uuid
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile
from aiohttp import web
from PIL import Image
from homeassistant.components.http import HomeAssistantView, StaticPathConfig
from homeassistant.components import frontend, panel_custom
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store
from .const import DOMAIN, STORAGE_KEY, STORAGE_VERSION, PANEL_PATH

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

VERSION = "2.3.0"
RELEASE_CHANNEL = "stable"
FRONTEND_PATH = f"/{DOMAIN}/frontend/{VERSION}"
LAYOUT_RESOURCE_URL = f"/{DOMAIN}/rotapfel-canvas-card.js"
_LOGGER = logging.getLogger(__name__)
MANAGER_MODULE_URL = f"{FRONTEND_PATH}/rotapfel-manager.js"

BACKGROUND_LIMIT = 640 * 1024
BACKUP_IMAGE_LIMIT = 4 * 1024 * 1024
BACKUP_LIMIT = 8 * 1024 * 1024
AUTOMATIC_HISTORY_REASONS = {
    "before_backup_restore": ("Vor Backup-Wiederherstellung", "Before backup restore"),
    "before_version_restore": ("Vor Wiederherstellung", "Before version restore"),
    "before_metadata_change": ("Vor Umbenennen/Bearbeiten", "Before renaming/editing"),
    "before_layout_save": ("Vor Layout speichern", "Before saving layout"),
}


def background_type(image):
    if image.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if image.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if image[:4] == b"RIFF" and image[8:12] == b"WEBP":
        return "webp"
    return None

LAYOUT_PROFILES = {"fire_hd", "iphone", "desktop", "tablet"}

def save_background(path, image):
    with NamedTemporaryFile(dir=path.parent, delete=False) as temporary:
        pending = Path(temporary.name)
        try:
            temporary.write(image)
            temporary.close()
            try:
                os.link(pending, path)
            except FileExistsError:
                return False
            return True
        finally:
            pending.unlink(missing_ok=True)


def checked_background_type(image):
    extension = background_type(image)
    if not extension or len(image) > BACKGROUND_LIMIT:
        raise ValueError("Invalid background type or size")
    with Image.open(BytesIO(image), formats=("PNG", "JPEG", "WEBP")) as picture:
        if picture.width * picture.height > 8_000_000 or getattr(picture, "is_animated", False):
            raise ValueError("Unsupported background dimensions or frames")
        picture.verify()
    with Image.open(BytesIO(image), formats=("PNG", "JPEG", "WEBP")) as picture:
        picture.load()
    return extension


def background_directory(hass):
    return Path(hass.config.path(".storage", "rotapfel-backgrounds"))


def read_background(directory, filename):
    if not re.fullmatch(r"[a-f0-9]{64}\.(?:png|jpg|webp)", filename):
        raise ValueError("Invalid managed background filename")
    directory_fd = os.open(directory, os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        fd = os.open(filename, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory_fd)
        with os.fdopen(fd, "rb") as stream:
            if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
                raise ValueError("Background must be a regular file")
            image = stream.read(BACKGROUND_LIMIT + 1)
    finally:
        os.close(directory_fd)
    if background_filename(image) != filename:
        raise ValueError("Background contents do not match filename")
    return image


def background_filename(image):
    extension = checked_background_type(image)
    return f"{hashlib.sha256(image).hexdigest()}.{extension}"


def stage_backgrounds(directory, assets):
    created = []
    try:
        for filename, image in assets.items():
            try:
                read_background(directory, filename)
            except FileNotFoundError:
                if save_background(directory / filename, image):
                    created.append(filename)
                else:
                    read_background(directory, filename)
    except (OSError, ValueError, Image.DecompressionBombError):
        remove_staged_backgrounds(directory, created)
        raise
    return created


def remove_staged_backgrounds(directory, filenames):
    for filename in filenames:
        (directory / filename).unlink(missing_ok=True)


def backup_background_names(dependencies):
    prefix = f"/{DOMAIN}/backgrounds/"
    names = {url.removeprefix(prefix) for url in dependencies["background_files"]}
    if any(not re.fullmatch(r"[a-f0-9]{64}\.(?:png|jpg|webp)", name) for name in names):
        raise ValueError("Invalid managed background reference")
    if len(names) > 64:
        raise ValueError("Too many managed backgrounds")
    return names


def export_backgrounds(directory, names):
    assets = {}
    size = 0
    for name in sorted(names):
        image = read_background(directory, name)
        size += len(image)
        if size > BACKUP_IMAGE_LIMIT:
            raise ValueError("Managed backgrounds exceed backup budget")
        assets[name] = base64.b64encode(image).decode("ascii")
    return assets


def decode_backgrounds(directory, names, encoded):
    if not isinstance(encoded, dict) or not encoded.keys() <= names:
        raise ValueError("Unexpected managed background in backup")
    assets = {}
    size = 0
    for name in sorted(names):
        if name not in encoded:
            # Older schema-1 backups are restorable when referenced assets already exist.
            read_background(directory, name)
            continue
        entry = encoded[name]
        if not isinstance(entry, str) or len(entry) > 4 * ((BACKGROUND_LIMIT + 2) // 3):
            raise ValueError("Invalid managed background data")
        image = base64.b64decode(entry, validate=True)
        size += len(image)
        if size > BACKUP_IMAGE_LIMIT or background_filename(image) != name:
            raise ValueError("Invalid managed background size or digest")
        assets[name] = image
    return assets


def migrate_individual_publications(data):
    """Disable old manager-only publications without touching native dashboards."""
    changed = False
    for dashboard in data["dashboards"]:
        publication = dashboard.get("publication")
        if not isinstance(publication, dict):
            continue
        path = publication.get("url_path")
        if ("access" not in publication and "user_ids" not in publication
                and not (isinstance(path, str) and path.startswith("rotapfel-shared-"))):
            continue
        dashboard.pop("publication")
        dashboard["publication_revision"] = uuid.uuid4().hex
        dashboard["needs_native_publication"] = True
        changed = True
    return changed


async def ensure_layout_resource(resources, storage_mode, url=LAYOUT_RESOURCE_URL):
    """Reuse the Lovelace resource or register it through its storage collection."""
    await resources.async_get_info()
    matches = [
        item for item in resources.async_items()
        if item.get("url", "").split("?", 1)[0].split("#", 1)[0] == LAYOUT_RESOURCE_URL
    ]
    module = next((item for item in matches if item.get("type") == "module"), None)
    if not storage_mode:
        return module is not None
    if module:
        if module["url"] != url and url != LAYOUT_RESOURCE_URL:
            await resources.async_update_item(module["id"], {"url": url})
    elif matches:
        data = {"res_type": "module"}
        if url != LAYOUT_RESOURCE_URL:
            data["url"] = url
        await resources.async_update_item(matches[0]["id"], data)
    else:
        await resources.async_create_item({"url": url, "res_type": "module"})
    return True


async def register_layout_resource(hass):
    from homeassistant.components.lovelace import LOVELACE_DATA

    lovelace = hass.data[LOVELACE_DATA]
    return await ensure_layout_resource(
        lovelace.resources, lovelace.resource_mode == "storage", f"{LAYOUT_RESOURCE_URL}?v={VERSION}")


class BackgroundSignatureLogFilter(logging.Filter):
    # Core's failed-login log includes the request query for expired signatures.
    _signed_background = re.compile(
        rf"(?P<path>/{DOMAIN}/backgrounds/[a-f0-9]{{64}}\.(?:png|jpg|webp))\?[^\s'\"]*"
    )

    def filter(self, record):
        message = record.getMessage()
        redacted = self._signed_background.sub(r"\g<path>", message)
        if redacted != message:
            record.msg = redacted
            record.args = ()
        return True


async def async_setup(hass, config):
    signature_filter = BackgroundSignatureLogFilter()
    logging.getLogger("homeassistant.components.http.ban").addFilter(signature_filter)
    logging.getLogger("aiohttp.access").addFilter(signature_filter)
    hass.http.register_view(RotapfelView(hass))
    hass.http.register_view(RotapfelBackgroundView(hass))
    await hass.http.async_register_static_paths([
        # The manager and its relative imports load from the same release.
        *(StaticPathConfig(
            f"{FRONTEND_PATH}/{filename}",
            str(Path(__file__).parent / "frontend" / filename),
            cache_headers=False,
        ) for filename in ("rotapfel-manager.js", "rotapfel-canvas-card.js", *(
            f"check-{step}-{lang}.png"
            for step in ("studio", "ready", "preview", "guard", "push", "state", "threshold", "dial", "appliances")
            for lang in ("de", "en")
        ))),
        StaticPathConfig(
            f"/{DOMAIN}/rotapfel-manager.js",
            str(Path(__file__).parent / "frontend" / "rotapfel-manager.js"),
            cache_headers=False,
        ),
        StaticPathConfig(
            f"/{DOMAIN}/rotapfel-canvas-card.js",
            str(Path(__file__).parent / "frontend" / "rotapfel-canvas-card.js"),
            cache_headers=False,
        ),
        StaticPathConfig(
            f"/{DOMAIN}/red-apple-logo.png",
            str(Path(__file__).parent / "frontend" / "red-apple-logo.png"),
            cache_headers=False,
        ),
    ])
    return True


async def async_setup_entry(hass, entry):
    store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
    data = await store.async_load() or {"dashboards": []}
    changed = migrate_individual_publications(data)
    # Alpha clean start: discard all pre-AP12 template collections once.
    if data.get("template_generation") != "ap12-current":
        for key in ("card_library", "layout_templates", "design_templates"):
            data.pop(key, None)
        data["template_generation"] = "ap12-current"
        changed = True
    if changed:
        await store.async_save(data)
    lock = asyncio.Lock()
    state = {"store": store, "data": data, "lock": lock}
    await hass.async_add_executor_job(
        background_directory(hass).mkdir, 0o700, True, True)
    try:
        async with lock:
            await register_layout_resource(hass)
    except Exception:
        _LOGGER.warning("Could not register the Rotapfel layout resource", exc_info=True)
    await panel_custom.async_register_panel(
        hass,
        webcomponent_name="rotapfel-dashboard-manager",
        frontend_url_path=PANEL_PATH,
        module_url=MANAGER_MODULE_URL,
        sidebar_title="Rotapfel Dashboard Manager",
        sidebar_icon="mdi:food-apple",
        require_admin=True,
        config={},
    )
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = state
    return True

async def async_unload_entry(hass, entry):
    frontend.async_remove_panel(hass, PANEL_PATH)
    hass.data[DOMAIN].pop(entry.entry_id, None)
    return True

class RotapfelBackgroundView(HomeAssistantView):
    url = f"/{DOMAIN}/backgrounds/{{filename}}"
    name = f"api:{DOMAIN}:background"
    requires_auth = True

    def __init__(self, hass):
        self.hass = hass

    async def get(self, request, filename):
        RotapfelView._active_user(request)
        try:
            image = await self.hass.async_add_executor_job(
                read_background, background_directory(self.hass), filename)
        except (OSError, ValueError, SyntaxError, Image.DecompressionBombError) as exc:
            raise web.HTTPNotFound() from exc
        extension = filename.rsplit(".", 1)[-1]
        return web.Response(body=image, content_type=f"image/{'jpeg' if extension == 'jpg' else extension}",
                            headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"})


class RotapfelView(HomeAssistantView):
    url = f"/api/{DOMAIN}/{{action}}"
    name = f"api:{DOMAIN}"
    requires_auth = True

    def __init__(self, hass):
        self.hass = hass

    def _state(self):
        state = next(iter(self.hass.data.get(DOMAIN, {}).values()), None)
        if state is None:
            raise web.HTTPServiceUnavailable()
        return state

    @staticmethod
    def _active_user(request):
        user = request.get("hass_user")
        if user is None:
            raise web.HTTPUnauthorized()
        if not user.is_active or user.system_generated:
            raise web.HTTPForbidden()
        return user

    @classmethod
    def _check_admin(cls, request):
        if not cls._active_user(request).is_admin:
            raise web.HTTPForbidden()

    @staticmethod
    def _history_entries(target, message):
        history, manual = target.get("history", []), target.get("manual_history", [])
        if (not isinstance(history, list) or not isinstance(manual, list)
                or any(not isinstance(v, dict)
                       or not all(isinstance(v.get(key), str) for key in ("id", "timestamp", "reason"))
                       or not isinstance(v.get("snapshot"), dict) for v in history + manual)):
            raise web.HTTPBadRequest(text=message("Ungültiger Versionsverlauf", "Invalid version history"))
        return history + manual

    @staticmethod
    def _display_history_reason(entry, message):
        reason = entry["reason"]
        if entry.get("manual"):
            return reason
        for key, labels in AUTOMATIC_HISTORY_REASONS.items():
            if reason in (key, labels[0]):
                return message(*labels)
        return reason

    @staticmethod
    def _snapshot(target, reason, message):
        # Keep at most 15 independent, server-side snapshots per dashboard.
        keys = ("name", "profile", "layoutProfile", "theme", "canvas", "deviceProfiles", "tabs", "cards", "publicationVisibility")
        snapshot = {k: copy.deepcopy(target[k]) for k in keys if k in target}
        RotapfelView._history_entries(target, message)
        history = target.setdefault("history", [])
        if history and history[-1].get("snapshot") == snapshot:
            return
        history.append({"id": str(uuid.uuid4()), "timestamp": datetime.now(timezone.utc).isoformat(),
                        "reason": reason, "snapshot": snapshot})
        del history[:-15]

    def _background_directory(self):
        return background_directory(self.hass)

    async def get(self, request, action):
        english = request.query.get("language") == "en"

        def message(de, en):
            return en if english else de

        self._check_admin(request)
        self._state()
        if action == "lovelace_import_sources":
            return await self._lovelace_sources(message)
        if action in {"project_backup", "dashboard_backup"}:
            data = self._state()["data"]
            meta = {"schema_version": 1, "manager_version": VERSION,
                    "exported_at": datetime.now(timezone.utc).isoformat()}
            if action == "dashboard_backup":
                target = next((d for d in data["dashboards"] if d["id"] == request.query.get("id")), None)
                if target is None:
                    raise web.HTTPNotFound(text=message("Dashboard nicht gefunden", "Dashboard not found"))
                result = {**meta, "format": "rotapfel-dashboard-backup", "dashboard": self._backup_export(target, message)}
            else:
                result = {**meta, "format": "rotapfel-project-backup",
                          "dashboards": [self._backup_export(d, message) for d in data["dashboards"]],
                          **{key: copy.deepcopy(data.get(key, [])) for key in (
                              "custom_card_allowed", "card_library", "layout_templates", "design_templates",
                          )}}
            for template in result.get("layout_templates", []):
                self._single_profile(template, message)
            self._reject_backup_secrets(result, message)
            result["dependencies"] = self._backup_dependencies(result)
            try:
                names = backup_background_names(result["dependencies"])
                if names:
                    async with self._state()["lock"]:
                        result["background_assets"] = await self.hass.async_add_executor_job(
                            export_backgrounds, self._background_directory(), names)
            except (OSError, ValueError, Image.DecompressionBombError) as exc:
                raise web.HTTPBadRequest(text=message(
                    "Manager-Hintergrund ist ungültig, fehlt oder überschreitet das Sicherungslimit.",
                    "A managed background is invalid, missing or exceeds the backup limit.")) from exc
            if len(json.dumps(result, allow_nan=False).encode()) > BACKUP_LIMIT:
                raise web.HTTPBadRequest(text=message("Sicherung überschreitet 8 MB; einzelne Dashboards sichern", "Backup exceeds 8 MB; export individual dashboards"))
            response = self.json(result)
            response.headers["Cache-Control"] = "private, no-store"
            return response
        if action == "dashboard_history":
            target = next((d for d in self._state()["data"]["dashboards"] if d["id"] == request.query.get("id")), None)
            if target is None:
                raise web.HTTPNotFound(text=message("Dashboard nicht gefunden", "Dashboard not found"))
            return self.json({"history": [{"id": v["id"], "timestamp": v["timestamp"], "reason": self._display_history_reason(v, message), "manual": bool(v.get("manual", False))} for v in self._history_entries(target, message)]})
        if action == "dashboard_version_snapshot":
            target = next((d for d in self._state()["data"]["dashboards"] if d["id"] == request.query.get("id")), None)
            if target is None:
                raise web.HTTPNotFound(text=message("Dashboard nicht gefunden", "Dashboard not found"))
            version_id = request.query.get("version_id")
            if version_id == "current":
                keys = ("name", "profile", "layoutProfile", "theme", "canvas", "deviceProfiles", "tabs", "cards", "publicationVisibility")
                snapshot = {k: copy.deepcopy(target[k]) for k in keys if k in target}
                return self.json({"snapshot": snapshot})
            version = next((v for v in self._history_entries(target, message) if v.get("id") == version_id), None)
            if version is None:
                raise web.HTTPNotFound(text=message("Version nicht gefunden", "Version not found"))
            return self.json({"snapshot": copy.deepcopy(version["snapshot"])})
        if action == "custom_card_policy":
            return self.json({"allowed": self._state()["data"].get("custom_card_allowed", [])})
        if action == "card_library":
            return self.json({"cards": self._state()["data"].get("card_library", [])})
        if action == "layout_templates":
            return self.json({"templates": self._state()["data"].get("layout_templates", [])})
        if action == "design_templates":
            return self.json({"templates": self._state()["data"].get("design_templates", [])})
        if action != "dashboards":
            raise web.HTTPNotFound()
        return self.json({"dashboards": self._state()["data"]["dashboards"], "version": VERSION, "channel": RELEASE_CHANNEL, "country": getattr(self.hass.config, "country", None)})

    @staticmethod
    def _valid_canvas(value):
        return (isinstance(value, dict)
                and value.get("mode") in ("responsive", "fixed")
                and ("arrangementGap" not in value or
                     type(value["arrangementGap"]) is int and 0 <= value["arrangementGap"] <= 200)
                and all(type(value.get(key)) is int and lo <= value[key] <= hi
                        for key, lo, hi in (("width", 320, 7680), ("height", 240, 4320),
                                            ("columns", 1, 24), ("gap", 0, 64))))

    @staticmethod
    def _valid_area_frames(profiles):
        if not isinstance(profiles, dict) or len(profiles) > 24:
            return False
        for frames in profiles.values():
            if not isinstance(frames, list) or len(frames) > 100:
                return False
            seen = set()
            for frame in frames:
                if not isinstance(frame, dict):
                    return False
                frame_id = frame.get("id")
                if not isinstance(frame_id, str) or not frame_id or frame_id in seen:
                    return False
                seen.add(frame_id)
                if not isinstance(frame.get("label"), str) or len(frame["label"]) > 80:
                    return False
                for key in ("showLabel", "inheritLabel", "autoFit"):
                    if key in frame and type(frame[key]) is not bool:
                        return False
                for key in ("labelColor", "labelFill"):
                    if key in frame and (not isinstance(frame[key], str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", frame[key])):
                        return False
                if frame.get("labelAlign", "left") not in ("left", "center", "right"):
                    return False
                if frame.get("labelWeight", "400") not in ("400", "500", "600", "700", "800"):
                    return False
                for key, low, high in (("labelSize", 10, 40), ("fillOpacity", 0, 100)):
                    if key in frame and (type(frame[key]) is not int or not low <= frame[key] <= high):
                        return False
                color = frame.get("color")
                if not isinstance(color, str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", color):
                    return False
                fill = frame.get("fill", "")
                if not isinstance(fill, str) or fill and not re.fullmatch(r"#[0-9a-fA-F]{6}", fill):
                    return False
                if type(frame.get("shadow")) is not bool:
                    return False
                bounds = (
                    ("x", 0, 10000), ("y", 0, 100000), ("w", 24, 10000),
                    ("h", 24, 100000), ("stroke", 1, 16), ("radius", 0, 96),
                )
                if any(type(frame.get(key)) is not int or not lo <= frame[key] <= hi for key, lo, hi in bounds):
                    return False
                members = frame.get("members")
                if not isinstance(members, list) or len(members) > 100 or any(not isinstance(member, str) for member in members):
                    return False
        return True

    @staticmethod
    def _single_profile(layout, message):
        profile = layout.get("layoutProfile")
        def matches(mapping):
            return isinstance(mapping, dict) and all(key == profile for key in mapping)

        tabs = layout.get("tabs", [])
        valid = isinstance(profile, str) and profile in LAYOUT_PROFILES and matches(layout.get("deviceProfiles", {}))
        if valid and isinstance(tabs, list):
            for tab in tabs:
                if not isinstance(tab, dict):
                    continue
                rooms = tab.get("rooms", [])
                valid = valid and matches(tab.get("areaFrames", {}))
                if not isinstance(rooms, list):
                    continue
                for room in rooms:
                    if not isinstance(room, dict):
                        continue
                    valid = valid and matches(room.get("areaFrames", {}))
                    cards = room.get("cards", [])
                    if isinstance(cards, list):
                        valid = valid and all(matches(card.get("deviceLayouts", {})) for card in cards if isinstance(card, dict))
        if not valid:
            raise web.HTTPBadRequest(text=message(
                "Dieses Layout braucht genau ein Geräteprofil. Alte Mehrprofil-Layouts werden nicht unterstützt.",
                "This layout requires exactly one device profile. Legacy multi-profile layouts are unsupported."))
        return profile

    def _validated_layout(self, body, message):
        self._single_profile(body, message)
        tabs = body.get("tabs")
        if not isinstance(tabs, list) or len(tabs) > 30:
            raise web.HTTPBadRequest(text=message("Ungültige Tabs", "Invalid tabs"))
        seen = set()
        for tab in tabs:
            if not isinstance(tab, dict) or not isinstance(tab.get("id"), str) or tab["id"] in seen or not isinstance(tab.get("name"), str) or not 1 <= len(tab["name"].strip()) <= 80:
                raise web.HTTPBadRequest(text=message("Ungültiger Tab", "Invalid tab"))
            if "canvas" in tab and not self._valid_canvas(tab["canvas"]):
                raise web.HTTPBadRequest(text=message("Ungültige Tab-Fläche", "Invalid tab canvas"))
            seen.add(tab["id"])
            if "areaFrames" in tab and not self._valid_area_frames(tab["areaFrames"]):
                raise web.HTTPBadRequest(text=message("Ungültige Bereichsrahmen", "Invalid area frames"))
            rooms = tab.get("rooms")
            if not isinstance(rooms, list) or len(rooms) > 50:
                raise web.HTTPBadRequest(text=message("Ungültige Räume", "Invalid rooms"))
            for room in rooms:
                if not isinstance(room, dict) or not isinstance(room.get("id"), str) or not isinstance(room.get("name"), str) or not 1 <= len(room["name"].strip()) <= 80:
                    raise web.HTTPBadRequest(text=message("Ungültiger Raum", "Invalid room"))
                if "areaFrames" in room and not self._valid_area_frames(room["areaFrames"]):
                    raise web.HTTPBadRequest(text=message("Ungültige Bereichsrahmen", "Invalid area frames"))
                cards = room.get("cards")
                if not isinstance(cards, list) or len(cards) > 100:
                    raise web.HTTPBadRequest(text=message("Ungültige Karten", "Invalid cards"))
                for index, card in enumerate(cards, start=1):
                    location = f"{tab['name']} / {room['name']} / {message('Karte', 'Card')} {index}"
                    if not isinstance(card, dict):
                        raise web.HTTPBadRequest(text=f"{location}: " + message("Ungültiges Kartenformat", "Invalid card format"))
                    if card.get("type") not in ("placeholder", "custom", "label"):
                        raise web.HTTPBadRequest(text=f"{location}: " + message("Ungültiger Kartentyp", "Invalid card type"))
                    if not isinstance(card.get("id"), str):
                        raise web.HTTPBadRequest(text=f"{location}: " + message("Ungültige Karten-ID", "Invalid card ID"))
                    if not isinstance(card.get("title"), str):
                        raise web.HTTPBadRequest(text=f"{location}: " + message("Kartentitel muss Text sein", "Card title must be text"))
                    design = card.get("design")
                    if design is not None:
                        if not isinstance(design, dict) or not isinstance(design.get("width"), int) or not 1 <= design["width"] <= 4 or not isinstance(design.get("height"), int) or not 76 <= design["height"] <= 320 or any(not isinstance(design.get(k), str) or not re.fullmatch(r"#[0-9a-fA-F]{6}", design[k]) for k in ("bg", "fg", "accent")):
                            raise web.HTTPBadRequest(text=message("Ungültiges Kartendesign", "Invalid card design"))
                    if card["type"] == "custom":
                        config = card.get("custom_config")
                        pattern = r"[a-z][a-z0-9-]*" if card.get("variant") == "ha-native" else r"custom:[a-z0-9_-]+"
                        if not isinstance(config, dict) or not isinstance(config.get("type"), str) or not re.fullmatch(pattern, config["type"], re.IGNORECASE):
                            raise web.HTTPBadRequest(text=message("Ungültige Kartenkonfiguration", "Invalid card configuration"))
        theme = body.get("theme", "light")
        if not isinstance(theme, str) or theme not in {"light", "dark"}:
            raise web.HTTPBadRequest(text=message("Ungültiges Farbschema", "Invalid theme"))
        canvas = body.get("canvas", {"mode": "responsive", "width": 1920, "height": 1080, "columns": 12, "gap": 8})
        if not self._valid_canvas(canvas):
            raise web.HTTPBadRequest(text=message("Ungültige Dashboard-Fläche", "Invalid dashboard canvas"))
        profiles = body.get("deviceProfiles", {})
        if not isinstance(profiles, dict) or len(profiles) > 30:
            raise web.HTTPBadRequest(text=message("Ungültige Geräteprofile", "Invalid device profiles"))
        for p in profiles.values():
            if not isinstance(p, dict):
                raise web.HTTPBadRequest(text=message("Ungültiges Geräteprofil", "Invalid device profile"))
            if not isinstance(p.get("name"), str) or not 1 <= len(p["name"]) <= 60:
                raise web.HTTPBadRequest(text=message("Ungültiger Gerätename", "Invalid device profile name"))
            if type(p.get("width")) is not int or not 320 <= p["width"] <= 10000 or type(p.get("height")) is not int or not 240 <= p["height"] <= 10000:
                raise web.HTTPBadRequest(text=message("Ungültige Profilabmessungen", "Invalid device profile dimensions"))
            if type(p.get("fixed")) is not bool:
                raise web.HTTPBadRequest(text=message("Ungültiger Höhenmodus des Profils", "Invalid device profile height mode"))
        return {"canvas": canvas, "theme": theme, "deviceProfiles": profiles, "tabs": tabs}

    def _backup_dashboard(self, dashboard, message):
        if not isinstance(dashboard, dict):
            raise web.HTTPBadRequest(text=message("Ungültiges Dashboard-Backup", "Invalid dashboard backup"))
        name = dashboard.get("name")
        if not isinstance(name, str) or not 1 <= len(name.strip()) <= 80:
            raise web.HTTPBadRequest(text=message("Ungültiger Name", "Invalid name"))
        if not {"tabs", "canvas", "deviceProfiles"}.issubset(dashboard):
            raise web.HTTPBadRequest(text=message("Unvollständiges Dashboard-Backup", "Incomplete dashboard backup"))
        layout = self._validated_layout(dashboard, message)
        if dashboard.get("cards"):
            raise web.HTTPBadRequest(text=message("Inkompatibles Kartenformat; Original sichern.", "Incompatible card format; keep the original."))
        identifiers = set()
        for tab in layout["tabs"]:
            for room in tab["rooms"]:
                if room["id"] in identifiers:
                    raise web.HTTPBadRequest(text=message("Doppelte Raum-ID", "Duplicate room ID"))
                identifiers.add(room["id"])
                for card in room["cards"]:
                    if card["id"] in identifiers:
                        raise web.HTTPBadRequest(text=message("Doppelte Karten-ID", "Duplicate card ID"))
                    identifiers.add(card["id"])
                    if "groupId" in card and not isinstance(card["groupId"], str):
                        raise web.HTTPBadRequest(text=message("Ungültige Kartengruppe", "Invalid card group"))
                    profiles = card.get("deviceLayouts", {})
                    if not isinstance(profiles, dict) or len(profiles) > 33:
                        raise web.HTTPBadRequest(text=message("Ungültige Kartenprofile", "Invalid card profiles"))
                    for position in (card.get("position", {}), *profiles.values()):
                        if (not isinstance(position, dict)
                                or any(type(position[key]) not in (int, float) or not 0 <= position[key] < float("inf")
                                       or (key in ("w", "h") and position[key] == 0)
                                       for key in ("x", "y", "w", "h") if key in position)):
                            raise web.HTTPBadRequest(text=message("Ungültige Kartengeometrie", "Invalid card geometry"))
        layout_profile = self._single_profile(dashboard, message)
        # Older single-profile iPhone exports used smartphone as the descriptive field.
        if "publicationVisibility" in dashboard:
            layout["publicationVisibility"] = self._visibility_mode(dashboard["publicationVisibility"], message)
        return {"name": name.strip(), "profile": layout_profile, "layoutProfile": layout_profile, **layout}

    @staticmethod
    def _reject_backup_secrets(value, message):
        # A backup must retain original card fields. Refuse a likely credential
        # instead of silently stripping data from a configuration.
        stack = [value]
        while stack:
            item = stack.pop()
            if isinstance(item, dict):
                for key, child in item.items():
                    if str(key).lower().replace("-", "_") in {
                        "access_token", "refresh_token", "authorization", "password",
                        "client_secret", "api_key", "token",
                    }:
                        raise web.HTTPBadRequest(text=message("Sicherung enthält ein Zugangsdatenfeld", "Backup contains a credential field"))
                    stack.append(child)
            elif isinstance(item, list):
                stack.extend(item)
            elif isinstance(item, str) and (
                re.search(r"https?://[^/\s]+:[^/@\s]+@", item, re.IGNORECASE)
                or re.search(r"https?://[^\s]*[?&](?:access[_-]?token|api[_-]?key|password|signature|sig|auth|token)=", item, re.IGNORECASE)
            ):
                raise web.HTTPBadRequest(text=message("Sicherung enthält URL-Zugangsdaten", "Backup contains URL credentials"))

    @staticmethod
    def _backup_dependencies(value):
        custom_types, backgrounds = set(), set()
        stack = [value]
        while stack:
            item = stack.pop()
            if isinstance(item, dict):
                card_type = item.get("type")
                if isinstance(card_type, str) and re.fullmatch(r"custom:[a-z0-9_-]+", card_type, re.IGNORECASE):
                    custom_types.add(card_type)
                stack.extend(item.values())
            elif isinstance(item, list):
                stack.extend(item)
            elif isinstance(item, str) and item.startswith(f"/{DOMAIN}/backgrounds/"):
                backgrounds.add(item)
        return {"custom_card_types": sorted(custom_types), "background_files": sorted(backgrounds)}

    @staticmethod
    def _backup_export(dashboard, message):
        RotapfelView._single_profile(dashboard, message)
        if dashboard.get("cards"):
            raise web.HTTPBadRequest(text=message("Inkompatibles Kartenformat; Original sichern", "Incompatible card format; keep the original"))
        exported = {k: copy.deepcopy(dashboard.get(k, default)) for k, default in (
            ("name", ""), ("profile", "desktop"), ("theme", "light"),
            ("canvas", {"mode": "responsive", "width": 1920, "height": 1080, "columns": 12, "gap": 8}),
            ("deviceProfiles", {}), ("tabs", []),
        )}
        exported["layoutProfile"] = dashboard["layoutProfile"]
        if "publicationVisibility" in dashboard:
            exported["publicationVisibility"] = RotapfelView._visibility_mode(dashboard["publicationVisibility"], message)
        return exported

    def _validate_backup_collection(self, key, entries, message, existing=()):
        if key == "custom_card_allowed":
            allowed = entries
            if not isinstance(allowed, list) or len(allowed) > 2000 or any(not isinstance(t, str) or len(t) > 128 or not t.startswith("custom:") or not t[7:] or not all(c.isascii() and (c.isalnum() or c in "-_") for c in t[7:]) for t in allowed):
                raise web.HTTPBadRequest(text=message("Ungültige Kartenfreigabe", "Invalid card allowlist"))
            return
        if key == "card_library":
            cards = entries
            if not isinstance(cards, list) or len(cards) > 100:
                raise web.HTTPBadRequest(text=message("Ungültige Kartenbibliothek (maximal 100 Vorlagen)", "Invalid card library (maximum 100 templates)"))
            seen = set()
            for item in cards:
                if not isinstance(item, dict) or set(item) != {"id", "name", "card"}:
                    raise web.HTTPBadRequest(text=message("Ungültiger Bibliothekseintrag", "Invalid library entry"))
                ident, name, card = item["id"], item["name"], item["card"]
                if not isinstance(ident, str) or not 1 <= len(ident) <= 100 or ident in seen:
                    raise web.HTTPBadRequest(text=message("Ungültige oder doppelte Vorlagen-ID", "Invalid or duplicate template ID"))
                if not isinstance(name, str) or not 1 <= len(name.strip()) <= 100:
                    raise web.HTTPBadRequest(text=message("Ungültiger Vorlagenname", "Invalid template name"))
                if not isinstance(card, dict) or len(json.dumps(card, allow_nan=False)) > 100_000:
                    raise web.HTTPBadRequest(text=message("Ungültige Kartenvorlage", "Invalid card template"))
                seen.add(ident)
            return
        if key == "layout_templates":
            templates = entries
            if not isinstance(templates, list) or len(templates) > 100:
                raise web.HTTPBadRequest(text=message("Ungültige Layoutvorlagen", "Invalid layout templates"))
            names = set()
            for template in templates:
                if not isinstance(template, dict):
                    raise web.HTTPBadRequest(text=message("Ungültige Vorlage", "Invalid template"))
                name = template.get("name")
                if not isinstance(name, str) or not 1 <= len(name.strip()) <= 80 or name.casefold() in names:
                    raise web.HTTPBadRequest(text=message("Ungültiger oder doppelter Vorlagenname", "Invalid or duplicate template name"))
                names.add(name.casefold())
                if not isinstance(template.get("id"), str) or not 1 <= len(template["id"]) <= 100:
                    raise web.HTTPBadRequest(text=message("Ungültige Vorlagen-ID", "Invalid template id"))
                if template not in existing:
                    self._validated_layout(template, message)
                tabs = template.get("tabs")
                if not isinstance(tabs, list) or len(tabs) > 30:
                    raise web.HTTPBadRequest(text=message("Ungültige Vorlagen-Tabs", "Invalid template tabs"))
                if not isinstance(template.get("deviceProfiles", {}), dict):
                    raise web.HTTPBadRequest(text=message("Ungültige Geräteprofile", "Invalid device profiles"))
                if not isinstance(template.get("canvas"), dict):
                    raise web.HTTPBadRequest(text=message("Ungültige Arbeitsfläche", "Invalid canvas"))
            return
        if key == "design_templates":
            templates = entries
            if not isinstance(templates, list) or len(templates) > 60:
                raise web.HTTPBadRequest(text=message("Ungültige Designvorlagen", "Invalid design templates"))
            seen_names = set()
            for template in templates:
                if not isinstance(template, dict) or set(template) != {"name", "design", "display"}:
                    raise web.HTTPBadRequest(text=message("Ungültige Designvorlage", "Invalid design template"))
                name = template["name"]
                if not isinstance(name, str) or not 1 <= len(name.strip()) <= 60 or name.casefold() in seen_names:
                    raise web.HTTPBadRequest(text=message("Ungültiger oder doppelter Vorlagenname", "Invalid or duplicate template name"))
                seen_names.add(name.casefold())
                design, display = template["design"], template["display"]
                if not isinstance(design, dict) or not isinstance(display, dict) or len(str(template)) > 12000:
                    raise web.HTTPBadRequest(text=message("Ungültige Vorlagenwerte", "Invalid template values"))
                if not all(isinstance(design.get(k), str) and re.fullmatch(r"#[0-9a-fA-F]{6}", design[k]) for k in ("bg", "fg", "accent")):
                    raise web.HTTPBadRequest(text=message("Ungültige Vorlagenfarben", "Invalid template colors"))
                if any(not isinstance(display.get(k, True), bool) for k in ("show_name", "show_entity_id")):
                    raise web.HTTPBadRequest(text=message("Ungültige Anzeigeoptionen", "Invalid display flags"))
            return
        raise ValueError(key)

    async def _lovelace_source(self, path, message):
        # Read the same configuration objects used by lovelace/config. Only the
        # two native, explicitly configurable modes are supported.
        from homeassistant.components.lovelace import LOVELACE_DATA
        from homeassistant.components.lovelace.dashboard import LovelaceStorage, LovelaceYAML
        from homeassistant.exceptions import HomeAssistantError

        lovelace = self.hass.data.get(LOVELACE_DATA)
        source = lovelace.dashboards.get(path) if lovelace else None
        default_storage = path is None and type(source) is LovelaceStorage
        if type(source) not in (LovelaceStorage, LovelaceYAML) or not (source.config or default_storage):
            raise web.HTTPBadRequest(text=message(
                "Die Herkunft dieses Dashboards ist nicht eindeutig.",
                "The origin of this dashboard cannot be verified."))
        try:
            config = await source.async_load(True)
        except HomeAssistantError as exc:
            raise web.HTTPBadRequest(text=message(
                "Keine auslesbare, gespeicherte Konfiguration vorhanden.",
                "No readable stored configuration is available.")) from exc
        if reason := self._lovelace_source_rejection(config, message):
            raise web.HTTPBadRequest(text=reason)
        # The default native storage dashboard has no separate dashboard record.
        # Its saved configuration distinguishes an edited Overview from auto-gen.
        return config, source.config or {"require_admin": False}

    @staticmethod
    def _lovelace_source_rejection(config, message):
        if not isinstance(config, dict):
            return message("Keine explizite Dashboard-Konfiguration.", "No explicit dashboard configuration.")
        views = config.get("views")
        if "strategy" in config or config.get("type") == "strategy":
            return message("Das Dashboard verwendet eine Strategie.", "The dashboard uses a strategy.")
        if config.get("mode") == "auto-gen":
            return message("Dieses Dashboard wird automatisch erzeugt.", "This dashboard is generated automatically.")
        if "rotapfel_publication_id" in config:
            return message("Das Dashboard ist eine Rotapfel-Veröffentlichung.", "The dashboard is a Rotapfel publication.")
        if not isinstance(views, list) or not views:
            return message("Keine expliziten Ansichten vorhanden.", "No explicit views are available.")
        for index, view in enumerate(views, start=1):
            if isinstance(view, dict) and ("strategy" in view or view.get("type") == "strategy"):
                return f"{index}: " + message("Die Ansicht verwendet eine Strategie.", "The view uses a strategy.")
            sections = view.get("sections") if isinstance(view, dict) else None
            sidebar = view.get("sidebar") if isinstance(view, dict) else None
            sidebar_sections = sidebar.get("sections") if isinstance(sidebar, dict) else None
            groups = (sections if isinstance(sections, list) else []) + (
                sidebar_sections if isinstance(sidebar_sections, list) else [])
            if any(isinstance(section, dict) and "strategy" in section for section in groups):
                return f"{index}: " + message("Ein Abschnitt verwendet eine Strategie.", "A section uses a strategy.")
        return None

    async def _lovelace_sources(self, message):
        from homeassistant.components.lovelace import LOVELACE_DATA

        lovelace = self.hass.data.get(LOVELACE_DATA)
        result = []
        for path, source in list(lovelace.dashboards.items()) if lovelace else []:
            title = (source.config or {}).get("title") or path or message("Standardansicht", "Default dashboard")
            try:
                await self._lovelace_source(path, message)
            except web.HTTPBadRequest as exc:
                result.append({"title": title, "reason": exc.text})
            else:
                result.append({"title": title, "path": path})
        return self.json({"sources": result})

    @staticmethod
    def _import_yaml(text):
        class ImportLoader(yaml.SafeLoader):
            def construct_mapping(self, node, deep=False):
                keys = set()
                for key, _value in node.value:
                    if key.tag != "tag:yaml.org,2002:str" or key.value in keys:
                        raise ValueError("Invalid or duplicate mapping key")
                    keys.add(key.value)
                return super().construct_mapping(node, deep=deep)

        if not isinstance(text, str) or not text or len(text) > 1024 * 1024:
            raise ValueError("Invalid YAML size")
        return yaml.load(text, Loader=ImportLoader)

    @staticmethod
    def _import_objects(config):
        # Count expanded values as well as depth so aliases cannot create an
        # unbounded JSON document and recursive aliases fail before serialization.
        pending = [(config, 0)]
        count = size = 0
        while pending:
            value, depth = pending.pop()
            count += 1
            if count > 100_000 or depth > 64:
                raise ValueError("Dashboard configuration limits exceeded")
            if isinstance(value, dict):
                if not all(isinstance(key, str) for key in value):
                    raise ValueError("Dashboard keys must be strings")
                size += sum(len(key) for key in value)
                pending.extend((child, depth + 1) for child in value.values())
                yield value
            elif isinstance(value, list):
                pending.extend((child, depth + 1) for child in value)
            elif isinstance(value, str):
                size += len(value)
            elif value is not None and type(value) not in (bool, float, int):
                raise ValueError("Dashboard values must be JSON-compatible")
            if size > 1024 * 1024:
                raise ValueError("Dashboard configuration size exceeded")

    @staticmethod
    def _copy_name(name, dashboards, message):
        def normalize(value):
            return " ".join(value.split()).casefold()

        taken = {normalize(item["name"]) for item in dashboards}
        name = name.strip()[:80].strip()
        if normalize(name) not in taken:
            return name
        base = re.sub(r"\s*\((?:Kopie|Copy)(?: \d+)?\)$", "", name, flags=re.I)
        for index in range(1, len(taken) + 2):
            suffix = " (" + message("Kopie", "Copy") + (f" {index}" if index > 1 else "") + ")"
            candidate = base[:80 - len(suffix)].rstrip() + suffix
            if normalize(candidate) not in taken:
                return candidate

    @staticmethod
    def _source_candidates(objects, paths):
        matches = {}
        for item in objects:
            links = [item.get("back_path")]
            if item.get("action") == "navigate":
                links.append(item.get("navigation_path"))
            if item.get("type") == "markdown" and isinstance(item.get("content"), str):
                links.extend(re.findall(r"(?<!!)\[[^]]*\]\(<?(/[^\s)>]+)", item["content"]))
            for link in links:
                if not isinstance(link, str):
                    continue
                match = re.fullmatch(r"/([\w-]+)/([\w-]+)/?(?:[?#].*)?", link, re.ASCII)
                if match and match[2] in paths and match[1] not in {
                        "config", "developer-tools", "api", "local", "auth", "hacs", "profile",
                        "history", "logbook", "media-browser", "energy", "map", "todo"}:
                    matches.setdefault(match[1], set()).add(match[2])
        return matches

    def _import_layout(self, config, profile, source_path, admin_only, message,
                       measured_heights=None, compact_sections=False, navigation_insets=None):
        errors, notes, tabs, view_paths = [], [], [], set()
        if not isinstance(config, dict):
            raise ValueError("Expected a mapping")
        objects = list(self._import_objects(config))
        if reason := self._lovelace_source_rejection(config, message):
            return None, [reason], {}
        extensions = {key: config[key] for key in ("kiosk_mode", "swipe_nav") if key in config}
        if any(not isinstance(value, dict) for value in extensions.values()):
            errors.append(message("Erweiterungen müssen Objekte sein.", "Extensions must be objects."))
        unsupported = set(config) - {"title", "views", "theme", "background"} - extensions.keys()
        if unsupported:
            errors.append(message("Nicht unterstützte Dashboard-Felder: ", "Unsupported dashboard fields: ")
                          + ", ".join(sorted(unsupported)))
        views = config.get("views")
        if not isinstance(views, list) or not 1 <= len(views) <= 30:
            return None, [message("Es werden 1 bis 30 explizite Ansichten benötigt.",
                                  "The dashboard needs 1 to 30 explicit views.")], {}
        width, height = {"iphone": (402, 874), "tablet": (1024, 768),
                         "desktop": (1920, 1080), "fire_hd": (1920, 1080)}[profile]
        fixed = profile != "iphone"
        layout = {"layoutProfile": profile, "theme": "light", "tabs": tabs,
                  "canvas": {"mode": "fixed" if fixed else "responsive", "width": width,
                             "height": height, "columns": 12, "gap": 8,
                             "presentation": {"navigation": "buttons" if len(views) > 1 else "none",
                                              "navigationPosition": "top", "showRoomTabs": False,
                                              "scaleNavigationWithCanvas": True}},
                  "deviceProfiles": {profile: {"name": {"iphone": "iPhone", "tablet": "Tablet",
                                                       "desktop": "Desktop", "fire_hd": "Fire HD 10"}[profile],
                                               "width": width, "height": height, "fixed": fixed}}}
        known_entities = set(self.hass.states.async_entity_ids())
        card_diagnostics = []
        dashboard_appearance = {key: config[key] for key in ("theme", "background") if key in config}
        target_height = height
        for index, view in enumerate(views):
            label = f"{message('Ansicht', 'View')} {index + 1}"
            if not isinstance(view, dict):
                errors.append(label + message(": Ungültige Ansicht.", ": Invalid view."))
                continue
            title, path = view.get("title", label), view.get("path", str(index))
            if (not isinstance(title, str) or not 1 <= len(title.strip()) <= 80
                    or not isinstance(path, str) or not re.fullmatch(r"[a-zA-Z0-9_-]+", path)
                    or path in view_paths):
                errors.append(label + message(": Titel oder Pfad ist ungültig oder doppelt.",
                                              ": Invalid title or invalid or duplicate path."))
                continue
            label += f" ({title})"
            view_paths.add(path)
            kind = view.get("type", "panel" if view.get("panel") is True else "masonry")
            if kind not in ("panel", "masonry", "sections", "sidebar"):
                errors.append(label + message(": Ansichtstyp nicht unterstützt: ", ": Unsupported view type: ") + str(kind))
                continue
            cards = view.get("cards", [] if kind in ("sections", "sidebar") else None)
            sections = view.get("sections", [])
            badges = view.get("badges", [])
            sidebar = view.get("sidebar", {})
            sidebar_sections = sidebar.get("sections", []) if isinstance(sidebar, dict) else None
            if (not isinstance(cards, list) or kind == "panel" and len(cards) != 1
                    or "panel" in view and (type(view["panel"]) is not bool or view["panel"] != (kind == "panel"))
                    or not isinstance(badges, list) or not isinstance(sections, list)
                    or not isinstance(sidebar_sections, list)
                    or "sidebar" in view and kind not in ("sidebar", "sections")
                    or "sections" in view and kind != "sections"
                    or any(not isinstance(section, dict) or section.get("type", "grid") != "grid"
                           or "strategy" in section or not isinstance(section.get("cards", []), list)
                           for section in sections + sidebar_sections)):
                errors.append(label + message(": Ungültige Kartenliste oder Abschnittsstruktur.",
                                              ": Invalid card list or section structure."))
                continue

            groups = [(section_index, section, False, section.get("cards", []))
                      for section_index, section in enumerate(sections)]
            if cards or not groups:
                groups.append((None, {}, False, cards))
            groups.extend((section_index, section, True, section.get("cards", []))
                          for section_index, section in enumerate(sidebar_sections))
            if sum(len(group) for _, _, _, group in groups) > 100:
                errors.append(label + message(": Höchstens 100 Karten pro Ansicht.", ": At most 100 cards per view."))
                continue
            if kind != "panel":
                notes.append(label + message(": Neue Rasteranordnung für das Zielprofil.",
                                             ": New grid arrangement for the target profile."))
            tab_id = f"import-view-{index}"
            entries = []
            nav_height, nav_bottom = (navigation_insets or {}).get(tab_id, (0, 0))
            usable_height = max(nav_height + 76, height - nav_bottom)
            remaining_height = usable_height - nav_height
            y = nav_height
            row_height = max(76, min(160, (remaining_height - 8 * (len(groups) - 1)) // len(groups)))
            max_columns = view.get("max_columns", 4)
            max_columns = max_columns if type(max_columns) is int else 4
            lane_count = min(max(1, max_columns), max(1, width // 320),
                             max(1, sum(min(4, section.get("column_span", 1))
                                       if type(section.get("column_span")) is int and section["column_span"] > 0 else 1
                                       for section in sections)))
            lane_y = [nav_height] * lane_count
            lane = 0
            for section_index, section, sidebar_group, group in groups:
                section_title = section.get("title")
                if isinstance(section_title, str) and section_title and not any(
                        isinstance(card, dict) and card.get("type") == "heading" for card in group):
                    group = [{"type": "heading", "heading": section_title}, *group]
                measured = [(measured_heights or {}).get(f"{tab_id}-card-{len(entries) + index}")
                            for index in range(len(group))]
                section_grid = kind == "sections" and section_index is not None and not sidebar_group
                if section_grid:
                    requested = section.get("column_span")
                    span = min(lane_count, max(1, requested)) if type(requested) is int else 1
                    if lane + span > lane_count:
                        lane = 0
                    offset = lane * (width + 8) // lane_count
                    right = (lane + span) * (width + 8) // lane_count - 8
                    card_width = right - offset
                    top = max(lane_y[lane:lane + span])
                else:
                    offset, card_width, top = 0, width, max(y, max(lane_y))
                positions = self._lovelace_positions(
                    "sidebar" if sidebar_group else kind, group, card_width, usable_height, top, row_height, sidebar_group,
                    measured, compact_sections, span if section_grid else 1)
                restrictions = {"view": view.get("visible"), "section": section.get("visibility"),
                                "sidebar": sidebar.get("visibility") if sidebar_group else None}
                bottom = max((pos["y"] + pos["h"] + 8 for pos in positions), default=top)
                if section_grid:
                    lane_y[lane:lane + span] = [bottom] * span
                    lane += span
                    for pos in positions:
                        pos["x"] += offset
                else:
                    lane_y = [bottom] * lane_count
                y = max(y, bottom)
                for card, position in zip(group, positions):
                    card_type = card.get("type") if isinstance(card, dict) else None
                    if not isinstance(card_type, str) or not re.fullmatch(r"(?:[a-z][a-z0-9-]*|custom:[a-z0-9_-]+)", card_type):
                        errors.append(label + message(": Kartentyp nicht unterstützt.", ": Unsupported card type."))
                        continue
                    card_index = len(entries)
                    title_or_type = card.get("title", card.get("heading", card_type))
                    card_title = title_or_type if isinstance(title_or_type, str) else card_type
                    entries.append({"id": f"{tab_id}-card-{card_index}", "type": "custom",
                                    "variant": card_type if card_type.startswith("custom:") else "ha-native",
                                    "title": card_title, "custom_config": card, "lovelaceImported": True,
                                    "lovelaceSection": section_index, "lovelaceSidebar": sidebar_group,
                                    "lovelaceVisibility": restrictions, "position": position})
                    card_diagnostics.append(self._lovelace_dependencies(
                        card, known_entities, f"{label} / {card_index + 1} · {card_title}"))
            target_height = max(target_height, y - 8 + nav_bottom)
            if target_height > 4320 and kind == "sections" and not compact_sections:
                # A fallback estimate must not reject an otherwise valid
                # source whose explicit rows fit the historical canvas limit.
                layout, issues, details = self._import_layout(
                    config, profile, source_path, admin_only, message, compact_sections=True, navigation_insets=navigation_insets)
                if layout:
                    details["notes"].append(message(
                        "Kompakte Ausgangshöhen wegen der maximalen Zielfläche.",
                        "Compact starting heights due to the target canvas limit."))
                return layout, issues, details
            if len(entries) > 100 or target_height > 4320:
                errors.append(label + message(": Karten überschreiten die Größen- oder Anzahlgrenze der Zielfläche.",
                                              ": Cards exceed the target canvas size or count limit."))
            metadata = {"extensions": extensions, "path": path, "source": source_path, "type": kind, "adminOnly": admin_only,
                        "options": {**dashboard_appearance,
                                    **{key: value for key, value in view.items()
                                       if key not in {"path", "title", "cards", "sections", "type", "panel", "visible", "sidebar"}}},
                        "sidebar": {**{key: value for key, value in sidebar.items() if key != "sections"},
                                    "sections": [{key: value for key, value in section.items() if key != "cards"}
                                                 for section in sidebar_sections]},
                        "sections": [{key: value for key, value in section.items() if key != "cards"}
                                     for section in sections]}
            if "visible" in view:
                metadata["visible"] = view["visible"]
            for badge_index, badge in enumerate(badges, start=1):
                card_diagnostics.append(self._lovelace_dependencies(
                    {"entity": badge} if isinstance(badge, str) else badge, known_entities, f"{label} / Badge {badge_index}"))
            for field in ("header", "footer"):
                if field in view:
                    card_diagnostics.append(self._lovelace_dependencies(view[field], known_entities, f"{label} / {field}"))
            metadata_only = set(metadata["options"]) - {
                "icon", "show_icon_and_title", "subview", "back_path", "theme", "background",
                "badges", "header", "footer", "top_margin",
            }
            if metadata_only:
                notes.append(label + message(": Als Quelleigenschaften gespeichert: ", ": Stored as source properties: ")
                             + ", ".join(sorted(metadata_only)))
            tabs.append({"id": tab_id, "name": title, "lovelaceImport": metadata,
                         "rooms": [{"id": tab_id + "-direct", "name": "Tab", "cards": entries}]})
        candidates = self._source_candidates(objects, view_paths)
        # Only suggest a complete, multi-view match. The preview must be confirmed.
        if not source_path and len(candidates) == 1 and len(view_paths) > 1:
            candidate, targets = next(iter(candidates.items()))
            if targets == view_paths:
                source_path = candidate
                for tab in tabs:
                    tab["lovelaceImport"]["source"] = candidate
        layout["canvas"]["height"] = target_height
        layout["deviceProfiles"][profile]["height"] = target_height
        dependencies = self._backup_dependencies(config)["custom_card_types"]
        entities = {entity for item in objects for key in ("entity", "entity_id", "entities")
                    for entity in (item[key] if isinstance(item.get(key), list) else [item.get(key)])
                    if isinstance(entity, str) and re.fullmatch(r"[a-z0-9_]+\.[a-z0-9_]+", entity)}
        return (None if errors else layout), errors, {
            "notes": notes, "sourceCandidates": sorted(candidates), "missingEntities": sorted(entities - known_entities), "customTypes": dependencies,
            "cards": card_diagnostics}

    def _lovelace_dependencies(self, card, known, label):
        entities = {entity for item in self._import_objects(card) for key in ("entity", "entity_id", "entities")
                    for entity in (item[key] if isinstance(item.get(key), list) else [item.get(key)])
                    if isinstance(entity, str) and re.fullmatch(r"[a-z0-9_]+\.[a-z0-9_]+", entity)}
        return {"label": label, "missingEntities": sorted(entities - known),
                "customTypes": self._backup_dependencies(card)["custom_card_types"]}

    @staticmethod
    def _sections_initial_height(card, width, row_height, depth=0):
        """Estimate missing Sections geometry without requiring card resources."""
        if not isinstance(card, dict) or depth > 4:
            return row_height
        kind = card.get("type")
        if kind in ("heading", "button", "entity", "tile", "sensor"):
            return 76
        entities = card.get("entities")
        if kind == "entities" and isinstance(entities, list):
            return min(520, max(120, 60 + 42 * len(entities)))
        if kind in ("thermostat", "weather-forecast", "media-control", "history-graph"):
            return 240
        if kind in ("picture", "picture-elements", "picture-entity"):
            return max(120, min(420, round(width * 9 / 16)))
        children = card.get("cards")
        if isinstance(children, list) and children and kind in ("vertical-stack", "horizontal-stack", "grid"):
            columns = card.get("columns", 3)
            if kind == "vertical-stack":
                columns = 1
            elif kind == "horizontal-stack":
                columns = len(children)
            columns = min(len(children), max(1, columns)) if type(columns) is int else 1
            heights = [
                RotapfelView._sections_initial_height(child, max(1, width // columns), row_height, depth + 1)
                for child in children[:24]
            ]
            lines = [max(heights[i:i + columns]) for i in range(0, len(heights), columns)]
            return min(720, sum(lines) + 8 * (len(lines) - 1))
        if kind == "conditional" and isinstance(card.get("card"), dict):
            return RotapfelView._sections_initial_height(card["card"], width, row_height, depth + 1)
        if isinstance(kind, str) and kind.startswith("custom:"):
            return 240
        return row_height

    @staticmethod
    def _lovelace_positions(kind, cards, width, height, start_y, row_height, sidebar_group=False,
                            measured_heights=None, compact_sections=False, section_span=1):
        gap = 8
        if kind == "sections":
            # Use HA grid spans as starting proportions. Rotapfel owns the
            # coordinates so the imported cards can subsequently move freely.
            result = []
            column = 0
            y = start_y
            line_height = 0
            for index, card in enumerate(cards):
                options = card.get("grid_options", card.get("layout_options")) if isinstance(card, dict) else None
                options = options if isinstance(options, dict) else {}
                span, rows = options.get("columns"), options.get("rows")
                columns = 12 * section_span
                card_type = card.get("type") if isinstance(card, dict) else None
                if type(span) is int and span > 0:
                    span = min(columns, span)
                elif span == "full" or card_type not in ("button", "entity", "sensor", "tile", "gauge"):
                    span = columns
                else:
                    # Compact native cards share a lane when the source has
                    # no width hint. Unknown/inaccessible cards get a row.
                    span = 6
                if column + span > columns:
                    column, y, line_height = 0, y + line_height + gap, 0
                x = column * (width + gap) // columns
                right = (column + span) * (width + gap) // columns - gap
                tile_width = max(1, right - x)
                if type(rows) is int and rows > 0:
                    tile_height = rows * 76 + (rows - 1) * gap
                elif compact_sections:
                    tile_height = 76
                elif measured_heights and measured_heights[index] is not None:
                    tile_height = measured_heights[index]
                else:
                    tile_height = RotapfelView._sections_initial_height(card, tile_width, row_height)
                tile_height = min(height, tile_height)
                result.append({"x": x, "y": y, "w": tile_width, "h": tile_height})
                column += span
                line_height = max(line_height, tile_height)
            return result
        if kind == "sidebar":
            split = (width - gap) * 2 // 3
            slots = [start_y, start_y]
            result = []
            for card in cards:
                options = card.get("view_layout") if isinstance(card, dict) else None
                side = sidebar_group or isinstance(options, dict) and options.get("position") == "sidebar"
                result.append({"x": split + gap if side else 0, "y": slots[side],
                               "w": width - split - gap if side else split, "h": row_height})
                slots[side] += row_height + gap
            return result
        columns = min(len(cards) or 1, max(1, width // 320))
        rows = max(1, (len(cards) + columns - 1) // columns)
        w = width if kind == "panel" else (width - gap * (columns - 1)) // columns
        h = (height - start_y - gap * (rows - 1)) // rows
        return [{"x": index % columns * (w + gap), "y": start_y + index // columns * (max(h, 76) + gap),
                 "w": w, "h": max(h, 76)} for index in range(len(cards))]

    @staticmethod
    def _native_visibility(rule, depth=0):
        """Compile only conditions that the Lovelace conditional card can evaluate."""
        if depth > 12 or not isinstance(rule, dict):
            raise ValueError("invalid")
        if "enabled" in rule and type(rule["enabled"]) is not bool:
            raise ValueError("invalid")
        if rule.get("enabled") is False:
            return None
        result = {key: value for key, value in rule.items() if key != "enabled"}
        kind = result.get("condition") or ("state" if "entity" in result else None)
        result["condition"] = kind
        if kind in ("and", "or", "not"):
            children = result.get("conditions")
            if isinstance(children, dict):
                children = [children]
            if set(result) != {"condition", "conditions"} or not isinstance(children, list):
                raise ValueError("invalid")
            result["conditions"] = [compiled for child in children
                                    if (compiled := RotapfelView._native_visibility(child, depth + 1)) is not None]
        elif kind == "user":
            users = result.get("users")
            if set(result) != {"condition", "users"} or not isinstance(users, list) or not all(
                    isinstance(user, str) and user for user in users):
                raise ValueError("invalid")
        elif kind == "screen":
            query = result.get("media_query")
            if set(result) != {"condition", "media_query"} or not isinstance(query, str) or not query.strip():
                raise ValueError("invalid")
        elif kind in ("state", "numeric_state"):
            native_core = "entity_id" in result
            entity_key = "entity_id" if native_core else "entity"
            entity = result.get(entity_key)
            entities = entity if native_core and isinstance(entity, list) else [entity]
            fields = {"state", "state_not"} if kind == "state" else {"above", "below"}
            extra = {"match"} if native_core and kind == "state" else set()
            keys = result.keys() - {"condition", entity_key, "attribute"} - extra
            if (not entities or not all(isinstance(item, str) and re.fullmatch(r"[a-z0-9_]+\.[a-z0-9_]+", item)
                                        for item in entities) or not keys or keys - fields
                    or "match" in result and result["match"] not in ("all", "any")):
                raise ValueError("invalid")
            if "attribute" in result and not isinstance(result["attribute"], str):
                raise ValueError("invalid")
            for key in keys:
                value = result[key]
                if kind == "state":
                    if not (isinstance(value, str) or isinstance(value, list) and all(isinstance(item, str) for item in value)):
                        raise ValueError("invalid")
                elif not (type(value) in (float, int) and float("-inf") < value < float("inf")
                          or isinstance(value, str) and (re.fullmatch(r"[a-z0-9_]+\.[a-z0-9_]+", value)
                                                        or re.fullmatch(r"[+-]?[0-9]+(?:\.[0-9]+)?", value))):
                    raise ValueError("invalid")
        else:
            raise ValueError("unsupported")
        return result

    @staticmethod
    def _visibility_report(layout):
        rules, cards, details = {}, {}, []
        location = {}

        def record(value, label, scope, path, capable, output=None):
            if value is None or value is True or value == []:
                return
            conditions = value if isinstance(value, list) else [value]
            for condition in conditions:
                if isinstance(condition, dict) and condition.get("enabled") is False:
                    continue
                try:
                    if not capable:
                        raise ValueError("scope")
                    compiled = RotapfelView._native_visibility(condition)
                except ValueError as exc:
                    reason = str(exc)
                else:
                    reason = ""
                    if output is not None and compiled is not None:
                        output.append(compiled)
                kind = str(condition.get("condition", "state" if "entity" in condition else "visibility")) if isinstance(condition, dict) else "visibility"
                details.append({**location, "label": label, "scope": scope, "condition": kind,
                                "supported": not reason, "reason": reason, "path": path, "value": value})

        def view_visibility(value, label, path):
            if value is None or type(value) is bool or (isinstance(value, list) and all(
                    isinstance(item, dict) and set(item) == {"user"} and isinstance(item["user"], str)
                    for item in value)):
                return
            record(value, label, "view", path, False)

        def nested(value, label, path, native_container=False, root=False):
            if isinstance(value, list):
                return [nested(item, label, path + [index], native_container)
                        for index, item in enumerate(value)]
            if not isinstance(value, dict):
                return value
            conditions = []
            if not root:
                record(value.get("visibility"), label, "nested", path + ["visibility"], native_container, conditions)
            kind = value.get("type")
            result = {}
            for key, child in value.items():
                if key == "visibility" and (root or native_container):
                    continue
                is_cards = key == "cards" and kind in ("grid", "vertical-stack", "horizontal-stack")
                is_card = key == "card" and kind == "conditional"
                result[key] = nested(child, value.get("title") or label, path + [key], is_cards or is_card)
            if conditions:
                return {"type": "conditional", "conditions": conditions, "card": result}
            return result

        identifiers = set()
        for ti, tab in enumerate(layout.get("tabs", [])):
            location = {"tab": tab["name"], "tabId": tab["id"]}
            base = ["tabs", ti]
            source = tab.get("lovelaceImport")
            if isinstance(source, dict):
                origin = base + ["lovelaceImport"]
                view_visibility(source.get("visible"), tab["name"], origin + ["visible"])
                if source.get("adminOnly"):
                    details.append({**location, "label": tab["name"], "scope": "view", "condition": "require_admin", "supported": True})
                for key in ("sections", "sidebar"):
                    group = source.get(key)
                    groups = group if isinstance(group, list) else group.get("sections", []) if isinstance(group, dict) else []
                    group_path = origin + [key]
                    if isinstance(group, dict):
                        record(group.get("visibility"), tab["name"], key, group_path + ["visibility"], True)
                        group_path += ["sections"]
                    for index, section in enumerate(groups if isinstance(groups, list) else []):
                        if isinstance(section, dict):
                            record(section.get("visibility"), section.get("title") or tab["name"], key,
                                   group_path + [index, "visibility"], True)
                nested(source.get("options"), tab["name"], origin + ["options"])
            for ri, room in enumerate(tab.get("rooms", [])):
                for ci, card in enumerate(room.get("cards", [])):
                    if not (source or card.get("lovelaceImported")):
                        continue
                    label = card.get("title", card["id"])
                    location = {"tab": tab["name"], "tabId": tab["id"], "roomId": room["id"], "cardId": card["id"]}
                    path = base + ["rooms", ri, "cards", ci]
                    conditions = []
                    inherited = card.get("lovelaceVisibility")
                    if isinstance(inherited, dict):
                        inherited_path = path + ["lovelaceVisibility"]
                        view_visibility(inherited.get("view"), label, inherited_path + ["view"])
                        for key in ("section", "sidebar"):
                            record(inherited.get(key), label, key, inherited_path + [key], True, conditions)
                    config = card.get("custom_config")
                    if isinstance(config, dict):
                        config_path = path + ["custom_config"]
                        record(config.get("visibility"), label, "card", config_path + ["visibility"], True, conditions)
                        compiled = nested(config, label, config_path, root=True)
                        if compiled != config:
                            cards[card["id"]] = compiled
                    if card["id"] in identifiers:
                        details.append({**location, "label": label, "scope": "card", "condition": "id",
                                        "supported": False, "reason": "duplicate"})
                    identifiers.add(card["id"])
                    if conditions:
                        rules[card["id"]] = conditions
        return {"rules": rules, "cards": cards, "details": details, "blocked": any(not item["supported"] for item in details)}

    @staticmethod
    def _visibility_mode(mode, message):
        if mode not in ("original", "users", "admin"):
            raise web.HTTPBadRequest(text=message("Ungültige Veröffentlichungssichtbarkeit.", "Invalid publication visibility."))
        return mode

    @staticmethod
    def _imported_layout(layout):
        return ("publicationVisibility" in layout or any(
            tab.get("lovelaceImport") or any(card.get("lovelaceImported") for room in tab.get("rooms", [])
                                            for card in room.get("cards", []))
            for tab in layout.get("tabs", [])))

    async def _import_dashboard(self, action, body, message):
        name, profile = body.get("name"), body.get("profile")
        if (not isinstance(name, str) or not 1 <= len(name.strip()) <= 80
                or not isinstance(profile, str) or profile not in LAYOUT_PROFILES):
            raise web.HTTPBadRequest(text=message("Name und gültiges Zielprofil erforderlich.",
                                                  "A name and a valid target profile are required."))
        path = body.get("path")
        admin_only = False
        source_id = None
        if body.get("method") == "direct":
            if path is not None and not isinstance(path, str):
                raise web.HTTPBadRequest()
            config, metadata = await self._lovelace_source(path, message)
            source_id = metadata.get("id")
            admin_only = metadata.get("require_admin") is not False
            path = path or "lovelace"
        elif body.get("method") == "yaml":
            if path not in (None, "") and (not isinstance(path, str) or not re.fullmatch(r"[a-zA-Z0-9_-]+", path)):
                raise web.HTTPBadRequest(text=message("Ungültiger Quellpfad.", "Invalid source path."))
            try:
                config = await self.hass.async_add_executor_job(self._import_yaml, body.get("yaml"))
            except (yaml.YAMLError, ValueError, RecursionError, OverflowError) as exc:
                raise web.HTTPBadRequest(text=message(
                    "Ungültiges YAML: Prüfe Größe, Schlüssel, YAML-Merges und nicht aufgelöste Tags.",
                    "Invalid YAML: Check size, keys, YAML merges and unresolved tags.")) from exc
        else:
            raise web.HTTPBadRequest()
        mode = self._visibility_mode(body.get("visibility_mode", "original"), message)
        heights = body.get("measured_heights", {})
        if not isinstance(heights, dict) or len(heights) > 40 or any(
                not re.fullmatch(r"import-view-[0-9]+-card-[0-9]+", key)
                or type(value) is not int or not 76 <= value <= 720 for key, value in heights.items()):
            raise web.HTTPBadRequest(text=message("Ungültige gemessene Kartenhöhe.", "Invalid measured card height."))
        insets = body.get("navigation_insets", {})
        if not isinstance(insets, dict) or len(insets) > 30 or any(
                not re.fullmatch(r"import-view-[0-9]+", key) or not isinstance(value, list) or len(value) != 2
                or any(type(edge) is not int or not 0 <= edge <= 1088 for edge in value)
                for key, value in insets.items()):
            raise web.HTTPBadRequest(text=message("Ungültige gemessene Leistenabstände.", "Invalid measured navigation spacing."))
        try:
            layout, errors, diagnostics = self._import_layout(
                config, profile, path or None, admin_only, message, heights, navigation_insets=insets)
            if layout:
                self._validated_layout(layout, message)
            snapshot = json.dumps([config, body["method"], path, source_id, admin_only, name.strip(), profile, mode, heights, insets],
                                  allow_nan=False, sort_keys=True, ensure_ascii=True)
            fingerprint = hashlib.sha256(snapshot.encode()).hexdigest()
        except (ValueError, RecursionError, OverflowError) as exc:
            raise web.HTTPBadRequest(text=message(
                "Die Konfiguration überschreitet Importgrenzen oder enthält ungültige Werte.",
                "The configuration exceeds import limits or contains invalid values.")) from exc
        report = self._visibility_report(layout) if layout else {"blocked": False, "details": []}
        if action == "preview_lovelace_import":
            return self.json({"layout": layout, "errors": errors, "diagnostics": diagnostics,
                              "fingerprint": fingerprint, "visibilityBlocked": mode == "original" and report["blocked"], "visibilityDetails": report["details"]})
        if not layout or body.get("fingerprint") != fingerprint or body.get("confirm") is not True:
            raise web.HTTPConflict(text=message("Quelle geändert oder Vorschau nicht bestätigt.",
                                                "The source changed or the preview was not confirmed."))
        if mode != "original" and body.get("confirm_visibility") is not True:
            raise web.HTTPConflict(text=message("Sichtbarkeitsänderung bestätigen.", "Confirm the visibility change."))
        state = self._state()
        async with state["lock"]:
            # Recheck the live source inside the same lock as the single write.
            if body["method"] == "direct":
                current, metadata = await self._lovelace_source(body.get("path"), message)
                try:
                    list(self._import_objects(current))
                    current_snapshot = json.dumps(
                        [current, body["method"], path, metadata.get("id"),
                         metadata.get("require_admin") is not False, name.strip(), profile, mode, heights, insets],
                        allow_nan=False, sort_keys=True, ensure_ascii=True)
                except (ValueError, RecursionError, OverflowError):
                    current_snapshot = None
                if current_snapshot != snapshot:
                    raise web.HTTPConflict(text=message("Die Quelle wurde geändert.", "The source changed."))
            data = copy.deepcopy(state["data"])
            now = datetime.now(timezone.utc).isoformat()
            ident = str(uuid.uuid4())
            data["dashboards"].append({**layout, "id": ident, "name": name.strip(), "profile": profile,
                                       "created_at": now, "updated_at": now, "cards": [], "publicationVisibility": mode})
            await state["store"].async_save(data)
            state["data"] = data
            return self.json({"dashboards": data["dashboards"], "id": ident})

    def _parse_yaml_response(self, source, message):
        try:
            parsed = yaml.safe_load(source)
        except (yaml.YAMLError, ValueError, OverflowError, RecursionError) as exc:
            mark = getattr(exc, "problem_mark", None)
            detail = (message(f" (Zeile {mark.line + 1}, Spalte {mark.column + 1})",
                              f" (line {mark.line + 1}, column {mark.column + 1})") if mark else "")
            raise web.HTTPBadRequest(text=message("Ungültiges YAML", "Invalid YAML") + detail) from exc
        if not isinstance(parsed, dict):
            raise web.HTTPBadRequest(text=message(
                "Die Konfiguration muss ein YAML-Objekt sein", "Configuration must be a YAML object"))
        try:
            # Reject cycles, non-JSON scalar types and non-finite numbers.
            json.dumps(parsed, allow_nan=False)
        except (ValueError, TypeError, OverflowError, RecursionError) as exc:
            raise web.HTTPBadRequest(text=message(
                "YAML enthält Werte, die sich nicht als JSON speichern lassen.",
                "YAML contains values that cannot be stored as JSON.")) from exc
        pending = [parsed]
        seen = set()
        while pending:
            value = pending.pop()
            if isinstance(value, (dict, list)):
                if id(value) in seen:
                    continue
                seen.add(id(value))
            if isinstance(value, dict):
                if any(not isinstance(key, str) for key in value):
                    raise web.HTTPBadRequest(text=message(
                        "Alle YAML-Schlüssel müssen Text sein", "All YAML keys must be strings"))
                pending.extend(value.values())
            elif isinstance(value, list):
                pending.extend(value)
        return self.json({"config": parsed})

    async def post(self, request, action):
        self._check_admin(request)
        state = self._state()
        english = request.query.get("language") == "en"

        def message(de, en):
            return en if english else de

        if action not in {"create", "update", "duplicate", "delete", "save_layout", "save_design_templates", "save_layout_templates", "publication", "restore_version", "create_manual_version", "delete_manual_version", "parse_card_yaml", "parse_dashboard_yaml", "save_card_library", "upload_background", "save_custom_card_policy", "restore_backup", "begin_publication", "check_publication", "end_publication", "ensure_layout_resource", "preview_lovelace_import", "commit_lovelace_import", "publication_visibility"}:
            raise web.HTTPNotFound()
        try:
            body = await request.json()
        except (ValueError, web.HTTPBadRequest):
            raise web.HTTPBadRequest(text=message("Ungültiges JSON", "Invalid JSON"))
        if not isinstance(body, dict):
            raise web.HTTPBadRequest(text=message("Ein JSON-Objekt wird erwartet", "Expected a JSON object"))
        if action in {"preview_lovelace_import", "commit_lovelace_import"}:
            return await self._import_dashboard(action, body, message)
        if action == "publication_visibility":
            state = self._state()
            async with state["lock"]:
                target = next((d for d in state["data"]["dashboards"] if d["id"] == body.get("id")), None)
                if target is None:
                    raise web.HTTPNotFound()
                if "path" not in body:
                    return self.json(self._visibility_report(target)["details"])
                path = body["path"]
                value = body.get("value")
                lease = state.get("publication_leases", {}).get(target["id"])
                if (body.get("confirm") is not True or body.get("expected_updated_at") != target.get("updated_at")
                        or lease and lease[2] > asyncio.get_running_loop().time()):
                    raise web.HTTPConflict(text=message("Das Layout wurde geändert oder ist in Bearbeitung.",
                                                        "The layout changed or is being edited."))
                if not any(item.get("path") == path for item in self._visibility_report(target)["details"]):
                    raise web.HTTPBadRequest(text=message("Sichtbarkeitsregel nicht gefunden.", "Visibility rule not found."))
                try:
                    list(self._import_objects(value))
                except (ValueError, RecursionError, OverflowError) as exc:
                    raise web.HTTPBadRequest() from exc
                data = copy.deepcopy(state["data"])
                updated = next(d for d in data["dashboards"] if d["id"] == target["id"])
                self._snapshot(updated, "before_layout_save", message)
                field = updated
                for segment in path[:-1]:
                    field = field[segment]
                field[path[-1]] = value
                if path[2] == "lovelaceImport":
                    tab = updated["tabs"][path[1]]
                    for room in tab["rooms"]:
                        for card in room["cards"]:
                            inherited = card.get("lovelaceVisibility")
                            if not isinstance(inherited, dict):
                                continue
                            if path[3:] == ["visible"]:
                                inherited["view"] = value
                            elif path[3:] == ["sidebar", "visibility"] and card.get("lovelaceSidebar"):
                                inherited["sidebar"] = value
                            elif path[3:4] == ["sections"] and len(path) == 6 and not card.get("lovelaceSidebar") and card.get("lovelaceSection") == path[4]:
                                inherited["section"] = value
                            elif path[3:5] == ["sidebar", "sections"] and len(path) == 7 and card.get("lovelaceSidebar") and card.get("lovelaceSection") == path[5]:
                                inherited["section"] = value
                updated["updated_at"] = datetime.now(timezone.utc).isoformat()
                await state["store"].async_save(data)
                state["data"] = data
                return self.json({"dashboards": data["dashboards"], "details": self._visibility_report(updated)["details"]})
        if action == "ensure_layout_resource":
            async with self._state()["lock"]:
                available = await register_layout_resource(self.hass)
            return self.json({"available": available})
        if action == "upload_background":
            encoded = body.get("image")
            if not isinstance(encoded, str) or len(encoded) > 4 * ((BACKGROUND_LIMIT + 2) // 3):
                raise web.HTTPBadRequest(text=message("Bilddatei ist zu groß.", "Image file is too large."))
            try:
                image = base64.b64decode(encoded, validate=True)
            except (ValueError, binascii.Error) as exc:
                raise web.HTTPBadRequest(text=message("Ungültiges Bild.", "Invalid image.")) from exc
            try:
                filename = await self.hass.async_add_executor_job(background_filename, image)
                async with self._state()["lock"]:
                    await self.hass.async_add_executor_job(
                        stage_backgrounds, self._background_directory(), {filename: image})
            except (OSError, ValueError, Image.DecompressionBombError) as exc:
                raise web.HTTPBadRequest(text=message(
                    "Das Hintergrundbild ist ungültig oder konnte nicht gespeichert werden.",
                    "The background image is invalid or could not be saved.")) from exc
            return self.json({"url": f"/{DOMAIN}/backgrounds/{filename}"})

        if action in {"parse_card_yaml", "parse_dashboard_yaml"}:
            source = body.get("yaml")
            if not isinstance(source, str) or len(source) > (8 * 1024 * 1024 if action == "parse_dashboard_yaml" else 100_000):
                raise web.HTTPBadRequest(text=message("YAML-Konfiguration fehlt oder ist zu lang", "YAML configuration is missing or too long"))
            return await self.hass.async_add_executor_job(self._parse_yaml_response, source, message)
        async with state["lock"]:
            ident = body.get("id")
            leases = state.setdefault("publication_leases", {})
            now = asyncio.get_running_loop().time()
            for key in list(leases):
                if leases[key][2] <= now:
                    del leases[key]
            active = leases.get(ident) if isinstance(ident, str) else None
            if action in {"begin_publication", "check_publication", "end_publication"}:
                target = next((d for d in state["data"]["dashboards"] if d["id"] == ident), None)
                if target is None and action != "end_publication":
                    raise web.HTTPNotFound(text=message("Dashboard nicht gefunden", "Dashboard not found"))
                user_id = self._active_user(request).id
                if action == "begin_publication":
                    delete_only = body.get("delete_only") is True
                    if not delete_only:
                        self._single_profile(target, message)
                        mode = self._visibility_mode(
                            body.get("visibility_mode", target.get("publicationVisibility", "original")), message)
                        report = self._visibility_report(target)
                        if ((report["details"] or "publicationVisibility" in target)
                                and body.get("frontend_version") != VERSION):
                            raise web.HTTPConflict(text=message(
                                "Frontend vor Veröffentlichung des Imports neu laden.",
                                "Reload the frontend before publishing this import."))
                        if mode == "original" and report["blocked"]:
                            raise web.HTTPConflict(text=message(
                                "Sichtbarkeitsregeln der importierten Konfiguration verhindern die Veröffentlichung.",
                                "Visibility rules in the imported configuration block publication."))
                        if (self._imported_layout(target) and mode != "original"
                                and mode != target.get("publicationVisibility") and body.get("confirm_visibility") is not True):
                            raise web.HTTPConflict(text=message("Sichtbarkeitsänderung bestätigen.", "Confirm the visibility change."))
                    if active:
                        raise web.HTTPConflict(text=message(
                            "Eine andere Manager-Sitzung bearbeitet diese Veröffentlichung.",
                            "Another Manager session is changing this publication."))
                    if (body.get("expected_revision") != target.get("publication_revision")
                            or body.get("expected_updated_at") != target.get("updated_at")):
                        raise web.HTTPConflict(text=message(
                            "Dashboard oder Veröffentlichung wurde geändert. Bitte neu laden.",
                            "The dashboard or publication changed. Reload first."))
                    token = uuid.uuid4().hex
                    leases[ident] = (user_id, token, now + 300, delete_only, None if delete_only else mode)
                    return self.json({"lease": token, "visibilityRules": {} if delete_only or mode != "original" else report["rules"],
                                      "visibilityCards": {} if delete_only or mode != "original" else report["cards"]})
                if not active or active[:2] != (user_id, body.get("lease")):
                    raise web.HTTPConflict(text=message(
                        "Veröffentlichungsfreigabe ist abgelaufen oder ungültig. Bitte neu laden.",
                        "The publication lease expired or is invalid. Reload first."))
                if action == "end_publication":
                    del leases[ident]
                else:
                    leases[ident] = (*active[:2], now + 300, *active[3:])
                return self.json({"ok": True})
            if action in {"publication", "delete", "update", "save_layout",
                          "restore_backup", "restore_version"} and (active or body.get("lease")):
                if not active or active[:2] != (self._active_user(request).id, body.get("lease")) or (active[3] and action != "delete"
                        and not (action == "publication" and "publication" in body and body["publication"] is None)):
                    raise web.HTTPConflict(text=message(
                        "Diese Veröffentlichung wird bearbeitet oder die Freigabe ist abgelaufen.",
                        "The publication is busy or the lease expired."))
            data = copy.deepcopy(state["data"])

            async def save():
                await state["store"].async_save(data)
                state["data"] = data

            if action == "save_custom_card_policy":
                allowed = body.get("allowed")
                self._validate_backup_collection("custom_card_allowed", allowed, message)
                data["custom_card_allowed"] = sorted(set(allowed))
                await save()
                return self.json({"allowed": data["custom_card_allowed"]})

            if action == "save_card_library":
                cards = body.get("cards")
                self._validate_backup_collection("card_library", cards, message)
                data["card_library"] = copy.deepcopy(cards)
                await save()
                return self.json({"cards": cards})
            if action == "save_layout_templates":
                templates = body.get("templates")
                self._validate_backup_collection("layout_templates", templates, message, data.get("layout_templates", []))
                data["layout_templates"] = templates
                await save()
                return self.json({"templates": templates})
            if action == "save_design_templates":
                templates = body.get("templates")
                self._validate_backup_collection("design_templates", templates, message)
                data["design_templates"] = templates
                await save()
                return self.json({"templates": templates})
            dashboards = data["dashboards"]
            if action == "publication":
                target = next((d for d in dashboards if d["id"] == body.get("id")), None)
                if target is not None:
                    self._single_profile(target, message)
                if target is None:
                    raise web.HTTPNotFound(text=message("Dashboard nicht gefunden", "Dashboard not found"))
                publication = body.get("publication")
                if publication is not None:
                    if (
                        not isinstance(publication, dict)
                        or set(publication) != {"url_path", "dashboard_id", "owner_key"}
                        or not isinstance(publication["dashboard_id"], str)
                        or not 1 <= len(publication["dashboard_id"]) <= 255
                        or not isinstance(publication["owner_key"], str)
                        or not re.fullmatch(r"[0-9a-f]{32}", publication["owner_key"])
                    ):
                        raise web.HTTPBadRequest(text=message("Ungültige Veröffentlichungsdaten", "Invalid publication"))
                    path = publication["url_path"]
                    legacy_path = "rotapfel-" + re.sub(r"[^a-z0-9]", "", target["id"].lower())[:20]
                    name = unicodedata.normalize("NFKD", target["name"].lower())
                    name = re.sub(r"[\u0300-\u036f]", "", name)
                    slug = (re.sub(r"[^a-z0-9]+", "-", name).strip("-") or "tab")[:48].rstrip("-")
                    named_path = "rotapfel-" + slug
                    valid_name = isinstance(path, str) and re.fullmatch(
                        re.escape(named_path) + r"(?:-(?:[2-9]|[1-9][0-9]+))?", path
                    )
                    stored = target.get("publication") or {}
                    if stored.get("url_path") and stored.get("owner_key"):
                        valid_path = publication == stored
                    else:
                        valid_path = path == legacy_path or valid_name
                    if not valid_path or path == "rotapfel-control":
                        raise web.HTTPBadRequest(text=message("Ungültiger Veröffentlichungspfad", "Invalid publication path"))
                    for other in dashboards:
                        if other is not target and (other.get("publication") or {}).get("url_path") == path:
                            raise web.HTTPConflict(text=message("Dieser Veröffentlichungspfad ist bereits zugeordnet", "Publication path already owned"))
                        if other is not target and (other.get("publication") or {}).get("dashboard_id") == publication["dashboard_id"]:
                            raise web.HTTPConflict(text=message("Dieses Lovelace-Dashboard ist bereits zugeordnet", "This Lovelace dashboard is already assigned"))
                    if active and self._imported_layout(target):
                        target["publicationVisibility"] = active[4]
                    target["publication"] = publication
                    target.pop("needs_native_publication", None)
                else:
                    target.pop("publication", None)
                target["publication_revision"] = uuid.uuid4().hex
                await save()
                return self.json({"dashboards": dashboards})

            target = next((d for d in dashboards if d["id"] == body.get("id")), None)
            if action == "restore_backup":
                payload = body.get("backup")
                if not isinstance(payload, dict) or type(payload.get("schema_version")) is not int or payload["schema_version"] != 1:
                    raise web.HTTPBadRequest(text=message("Dieses Sicherungsformat wird nicht unterstützt.", "This backup format is not supported."))
                try:
                    if len(json.dumps(payload, allow_nan=False).encode()) > BACKUP_LIMIT:
                        raise ValueError("Backup exceeds the size limit")
                except (ValueError, TypeError, RecursionError) as exc:
                    raise web.HTTPBadRequest(text=message("Ungültige Sicherungsdaten", "Invalid backup data")) from exc
                self._reject_backup_secrets(payload, message)
                now = datetime.now(timezone.utc).isoformat()
                if payload.get("format") == "rotapfel-dashboard-backup":
                    restored = self._backup_dashboard(payload.get("dashboard"), message)
                    if "id" in body:
                        if target is None:
                            raise web.HTTPNotFound(text=message("Dashboard nicht gefunden", "Dashboard not found"))
                        if (body.get("confirm_overwrite") is not True
                                or not isinstance(body.get("expected_updated_at"), str)
                                or body["expected_updated_at"] != target.get("updated_at")):
                            raise web.HTTPConflict(text=message("Ziel geändert oder nicht bestätigt. Bitte neu laden.", "Target changed or was not confirmed. Reload first."))
                        if target.get("cards"):
                            raise web.HTTPConflict(text=message("Das Ziel hat ein inkompatibles Altformat.", "The target uses an incompatible legacy format."))
                        if self._single_profile(target, message) != restored["layoutProfile"]:
                            raise web.HTTPBadRequest(text=message(
                                "Das Geräteprofil weicht ab. Stelle die Sicherung als Kopie wieder her.",
                                "The device profile differs. Restore the backup as a copy."))
                        self._snapshot(target, "before_backup_restore", message)
                        target.update(restored, updated_at=now)
                    else:
                        restored["name"] = self._copy_name(restored["name"], dashboards, message)
                        dashboards.append({**restored, "id": str(uuid.uuid4()), "created_at": now, "updated_at": now, "cards": []})
                elif payload.get("format") == "rotapfel-project-backup" and "id" not in body:
                    incoming = payload.get("dashboards")
                    if not isinstance(incoming, list) or len(incoming) > 100:
                        raise web.HTTPBadRequest(text=message("Ungültige Projektsicherung", "Invalid project backup"))
                    restored = [self._backup_dashboard(d, message) for d in incoming]
                    # Never replace shared settings behind unrelated dashboards.
                    for key in ("custom_card_allowed", "card_library", "layout_templates", "design_templates"):
                        entries = payload.get(key)
                        if not isinstance(entries, list):
                            raise web.HTTPBadRequest(text=message("Unvollständige Projektsicherung", "Incomplete project backup"))
                        if data.get(key) and data[key] != entries:
                            raise web.HTTPConflict(text=message("Gemeinsame Einstellungen weichen ab. Verwende eine leere Testinstanz.", "Shared settings differ. Use an empty test instance.") + f" ({key})")
                        self._validate_backup_collection(key, entries, message)
                        if not data.get(key):
                            data[key] = entries
                    for item in restored:
                        name = self._copy_name(item["name"], dashboards, message)
                        dashboards.append({**item, "name": name, "id": str(uuid.uuid4()),
                                           "created_at": now, "updated_at": now, "cards": []})
                else:
                    raise web.HTTPBadRequest(text=message("Ungültiger Sicherungsumfang", "Invalid backup scope"))
                configuration = restored if payload["format"] == "rotapfel-dashboard-backup" else {
                    "dashboards": restored,
                    **{key: data[key] for key in ("design_templates", "layout_templates", "card_library")},
                }

                async def commit_backup():
                    created = []
                    try:
                        names = backup_background_names(self._backup_dependencies(configuration))
                        encoded = payload.get("background_assets", {})
                        if names or encoded != {}:
                            directory = self._background_directory()
                            assets = await self.hass.async_add_executor_job(decode_backgrounds, directory, names, encoded)
                            created = await self.hass.async_add_executor_job(stage_backgrounds, directory, assets)
                    except (OSError, ValueError, Image.DecompressionBombError) as exc:
                        raise web.HTTPBadRequest(text=message(
                            "Manager-Hintergründe fehlen, sind ungültig oder konnten nicht gespeichert werden.",
                            "Managed backgrounds are missing, invalid or could not be saved.")) from exc
                    try:
                        await save()
                    except Exception:
                        if created:
                            await self.hass.async_add_executor_job(remove_staged_backgrounds, directory, created)
                        raise

                # Hold the store lock until the file/config transaction finishes
                # even if the HTTP client disconnects during a filesystem write.
                transaction = asyncio.create_task(commit_backup())
                try:
                    await asyncio.shield(transaction)
                except asyncio.CancelledError:
                    await transaction
                    raise
                except OSError as exc:
                    raise web.HTTPInternalServerError(text=message(
                        "Die Sicherung konnte nicht gespeichert werden.",
                        "The backup could not be saved.")) from exc
                return self.json({"dashboards": dashboards})
            if target is not None and action in {"update", "save_layout", "duplicate", "restore_version", "create_manual_version"}:
                self._single_profile(target, message)
            if action == "create_manual_version":
                if target is None:
                    raise web.HTTPNotFound(text=message("Dashboard nicht gefunden", "Dashboard not found"))
                label = body.get("label")
                if not isinstance(label, str) or not 1 <= len(label.strip()) <= 80:
                    raise web.HTTPBadRequest(text=message("Sicherungspunkt-Name muss 1 bis 80 Zeichen enthalten", "Restore point name must contain 1 to 80 characters"))
                keys = ("name", "profile", "layoutProfile", "theme", "canvas", "deviceProfiles", "tabs", "cards", "publicationVisibility")
                snapshot = {k: copy.deepcopy(target[k]) for k in keys if k in target}
                self._history_entries(target, message)
                target.setdefault("manual_history", []).append({
                    "id": str(uuid.uuid4()), "timestamp": datetime.now(timezone.utc).isoformat(),
                    "reason": label.strip(), "manual": True, "snapshot": snapshot})
                await save()
                return self.json({"ok": True})
            if action == "delete_manual_version":
                if target is None:
                    raise web.HTTPNotFound(text=message("Dashboard nicht gefunden", "Dashboard not found"))
                self._history_entries(target, message)
                manual = target.get("manual_history", [])
                match = next((v for v in manual if v.get("id") == body.get("version_id")), None)
                if match is None:
                    raise web.HTTPNotFound(text=message("Manueller Sicherungspunkt nicht gefunden", "Manual restore point not found"))
                manual.remove(match)
                await save()
                return self.json({"ok": True})
            if action == "restore_version":
                if target is None:
                    raise web.HTTPNotFound(text=message("Dashboard nicht gefunden", "Dashboard not found"))
                if (body.get("confirm_overwrite") is not True
                        or not isinstance(body.get("expected_updated_at"), str)
                        or body["expected_updated_at"] != target.get("updated_at")):
                    raise web.HTTPConflict(text=message("Ziel geändert oder nicht bestätigt. Bitte neu laden.", "Target changed or was not confirmed. Reload first."))
                version = next((v for v in self._history_entries(target, message) if isinstance(v, dict) and v.get("id") == body.get("version_id")), None)
                if version is None:
                    raise web.HTTPNotFound(text=message("Version nicht gefunden", "Version not found"))
                snapshot = version.get("snapshot")
                if not isinstance(snapshot, dict):
                    raise web.HTTPBadRequest(text=message("Ungültiger Sicherungspunkt", "Invalid restore point"))
                restored = self._backup_export(snapshot, message)
                restored = self._backup_dashboard(restored, message)
                if restored["layoutProfile"] != target["layoutProfile"]:
                    raise web.HTTPBadRequest(text=message("Der Sicherungspunkt hat ein anderes Geräteprofil.", "The restore point has a different device profile."))
                if "cards" in snapshot:
                    restored["cards"] = copy.deepcopy(snapshot["cards"])
                self._snapshot(target, "before_version_restore", message)
                # Keep dashboard identity and publication ownership unchanged.
                for key in ("name", "profile", "layoutProfile", "theme", "canvas", "deviceProfiles", "tabs", "cards", "publicationVisibility"):
                    if key in restored:
                        target[key] = restored[key]
                    else:
                        target.pop(key, None)
                target["updated_at"] = datetime.now(timezone.utc).isoformat()
                await save()
                return self.json({"dashboards": dashboards})
            if action != "create" and target is None:
                raise web.HTTPNotFound(text=message("Dashboard nicht gefunden", "Dashboard not found"))
            if action in {"create", "update"}:
                name = body.get("name")
                profile = body.get("profile")
                if not isinstance(name, str) or not 1 <= len(name.strip()) <= 80 or not isinstance(profile, str) or profile not in LAYOUT_PROFILES:
                    raise web.HTTPBadRequest(text=message("Name (1–80 Zeichen) und gültiges Profil erforderlich", "Name (1-80 characters) and valid profile required"))
                now = datetime.now(timezone.utc).isoformat()
                if action == "create":
                    target = {"id": str(uuid.uuid4()), "name": name.strip(), "profile": profile,
                              "created_at": now, "updated_at": now, "cards": [], "tabs": [],
                              "layoutProfile": profile}
                    dashboards.append(target)
                else:
                    if profile != target["layoutProfile"]:
                        raise web.HTTPBadRequest(text=message("Wähle beim Duplizieren ein anderes Geräteprofil.", "Choose another device profile when duplicating the layout."))
                    if target.get("name") != name.strip() or target.get("profile") != profile:
                        self._snapshot(target, "before_metadata_change", message)
                    target.update(name=name.strip(), profile=profile, updated_at=now)
            elif action == "save_layout":
                if body.get("layoutProfile", target["layoutProfile"]) != target["layoutProfile"]:
                    raise web.HTTPBadRequest(text=message("Wähle beim Duplizieren ein anderes Geräteprofil.", "Choose another device profile when duplicating the layout."))
                layout = self._validated_layout({**body, "layoutProfile": target["layoutProfile"]}, message)
                self._snapshot(target, "before_layout_save", message)
                target.update(layout)
                target["updated_at"] = datetime.now(timezone.utc).isoformat()
            elif action == "duplicate":
                target = copy.deepcopy(target)
                target.pop("publication", None)  # Copies must never inherit the source publication.
                target.pop("publication_revision", None)
                target.pop("needs_native_publication", None)
                target.pop("history", None)  # A duplicate starts with its own history.
                layout_profile = self._single_profile(body, message)
                if layout_profile == target["layoutProfile"]:
                    raise web.HTTPBadRequest(text=message("Wähle beim Duplizieren ein anderes Geräteprofil.", "Choose another device profile when duplicating the layout."))
                target.update(self._validated_layout(body, message), profile=layout_profile, layoutProfile=layout_profile)
                target.pop("manual_history", None)
                target["id"] = str(uuid.uuid4())
                requested = body.get("copy_name", target["name"])
                if not isinstance(requested, str) or not requested.strip():
                    raise web.HTTPBadRequest(text=message("Name fehlt.", "Name required."))
                target["name"] = self._copy_name(requested, dashboards, message)
                target["created_at"] = target["updated_at"] = datetime.now(timezone.utc).isoformat()
                dashboards.append(target)
            else:
                dashboards.remove(target)
            await save()
            return self.json({"dashboards": dashboards})

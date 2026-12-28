"""Dependency-free static checks; does not import Home Assistant."""
import ast
import json
import re
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "custom_components" / "rotapfel_dashboard_manager"


def heading_id(title):
    # GitHub heading fragments for the Latin headings used in these guides.
    return re.sub(r"[^\w -]", "", title.lower()).replace(" ", "-")


def check_links(path, text, repository):
    """Check inline Markdown links offline, including local media and fragments."""
    for match in re.finditer(r"(!?)\[([^\]\n]*)\]\(([^)\n]*)\)", text):
        image, label, href = match.groups()
        location = f"{path.relative_to(ROOT)}:{text.count(chr(10), 0, match.start()) + 1}"
        link = urlsplit(href)
        name = unquote(link.path)
        if not href.strip() or (image and not label.strip()):
            raise SystemExit(f"{location}: empty destination or image description")
        if link.scheme or link.netloc:
            if (link.scheme != 'https' or not link.hostname or image
                    or link.hostname == 'raw.githubusercontent.com'
                    or Path(name).suffix.lower() in {'.png', '.svg', '.jpg', '.jpeg', '.gif', '.webp', '.mp4', '.webm'}):
                raise SystemExit(f"{location}: use local media and HTTPS links: {href}")
            if name.endswith('/issues/new'):
                templates = parse_qs(link.query).get('template', [])
                if (f'https://{link.netloc}{name}' != repository.rstrip('/') + '/new'
                        or len(templates) != 1 or Path(templates[0]).name != templates[0]
                        or not (ROOT / '.github/ISSUE_TEMPLATE' / templates[0]).is_file()):
                    raise SystemExit(f"{location}: unknown issue form: {href}")
            continue
        target = (path.parent / name).resolve() if name else path
        if not target.is_relative_to(ROOT) or not target.is_file() or not target.stat().st_size:
            raise SystemExit(f"{location}: missing or empty target: {href}")
        if image and not target.is_relative_to(ROOT / 'docs/assets'):
            raise SystemExit(f"{location}: unexpected image location: {href}")
        if link.fragment and target.suffix == '.md':
            source = text if target == path else target.read_text(encoding='utf-8')
            anchors = {heading_id(h) for h in re.findall(r'^#+ (.+)$', source, re.M)}
            anchors.update(re.findall(r'<a name="([^"]+)"', source))
            if unquote(link.fragment) not in anchors:
                raise SystemExit(f"{location}: missing heading: {href}")


def main():
    for path in sorted(BASE.rglob("*.py")):
        ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        print(f"Python syntax OK: {path.relative_to(ROOT)}")
    manifest = json.loads((BASE / "manifest.json").read_text(encoding="utf-8"))
    check_documentation(manifest['issue_tracker'])
    version = manifest["version"]
    backend = ast.parse((BASE / "__init__.py").read_text(encoding="utf-8"))
    versions = [
        ast.literal_eval(node.value)
        for node in backend.body
        if isinstance(node, ast.Assign)
        and any(isinstance(t, ast.Name) and t.id == "VERSION" for t in node.targets)
    ]
    frontend = (BASE / "frontend" / "rotapfel-manager.js").read_text(encoding="utf-8")
    match = re.search(r"const ROTAPFEL_FRONTEND_VERSION\s*=\s*['\"]([^'\"]+)['\"]", frontend)
    if versions != [version] or not match or match.group(1) != version:
        raise SystemExit(f"Version mismatch: manifest={version}, backend={versions}, frontend={match.group(1) if match else None}")
    channel = re.search(r"const ROTAPFEL_FRONTEND_CHANNEL\s*=\s*['\"]([^'\"]+)['\"]", frontend)
    backend_channels = [
        ast.literal_eval(node.value) for node in backend.body if isinstance(node, ast.Assign)
        and any(isinstance(target, ast.Name) and target.id == "RELEASE_CHANNEL" for target in node.targets)
    ]
    if not channel or channel.group(1) not in {"alpha", "stable"} or backend_channels != [channel.group(1)]:
        raise SystemExit("Backend and frontend release channels must match")
    if channel.group(1) == "alpha":
        alpha = re.search(r"const ROTAPFEL_FRONTEND_ALPHA\s*=\s*['\"]([1-9][0-9]*)['\"]", frontend)
        checklist = re.search(r"^const ROTAPFEL_CHECKLIST_VERSIONS = (\[[^\n]+\]);$", frontend, re.MULTILINE)
        if not alpha or not checklist or version not in ast.literal_eval(checklist.group(1)):
            raise SystemExit(f"No alpha label or version-specific test checklist for {version}")
    print(f"Version consistency OK: {version}")


def check_step_images(section, language):
    """Require a local illustration inside each numbered step, not just five links."""
    steps = re.split(r'^### \d+\. .+$', section, flags=re.M)[1:]
    if len(steps) != 5:
        raise SystemExit(f'{language}: expected five illustrated steps')
    descriptions = set()
    svg = '{http://www.w3.org/2000/svg}'
    lang = '{http://www.w3.org/XML/1998/namespace}lang'
    for number, step in enumerate(steps, 1):
        expected = f'docs/assets/quick-start-{language}-{number}.svg'
        images = re.findall(r'^!\[([^\]\n]+)\]\(([^)\n]+)\) *$', step, re.M)
        if len(images) != 1 or images[0][1] != expected or step.count('![') != 1:
            raise SystemExit(f'{language} step {number}: expected one image: {expected}')
        alt = images[0][0].strip()
        if len(alt.split()) < 4 or alt in descriptions:
            raise SystemExit(f'{expected}: use a distinct description of this step')
        descriptions.add(alt)
        path = (ROOT / expected).resolve()
        if not path.is_relative_to(ROOT / 'docs/assets') or not path.is_file():
            raise SystemExit(f'{expected}: missing local image')
        source = path.read_text(encoding='utf-8')
        if '<!' in source or '<?' in source:
            raise SystemExit(f'{expected}: unexpected XML declaration or directive')
        try:
            image = ElementTree.fromstring(source)
        except ElementTree.ParseError as error:
            raise SystemExit(f'{expected}: invalid SVG: {error}') from error
        if (image.tag != svg + 'svg' or image.get(lang) != language
                or not image.findtext(svg + 'title') or not image.findall('.//' + svg + 'text')):
            raise SystemExit(f'{expected}: expected localized, labelled SVG')
        shapes = {'svg', 'title', 'desc', 'g', 'rect', 'path', 'circle', 'text', 'tspan', 'line', 'polygon', 'polyline'}
        for node in image.iter():
            if not node.tag.startswith(svg) or node.tag[len(svg):] not in shapes:
                raise SystemExit(f'{expected}: unexpected SVG element {node.tag}')
            for key, value in node.attrib.items():
                name = key.split('}')[-1].lower()
                if (name.startswith('on') or name in {'href', 'style', 'src', 'base'}
                        or re.search(r'url\s*\(|\\', value, re.I)):
                    raise SystemExit(f'{expected}: unexpected SVG attribute {name}')


def check_documentation(repository):
    readme = ROOT / 'README.md'
    quick = readme.read_text(encoding='utf-8')
    guides = {
        'DE': ('Deutsch', 'Live-Vorschau', 'Design sichern und importieren', 'Fehler melden',
               'Änderungen testen', 'Verbesserung vorschlagen', 'Sitzungsdiagnose', '15 Minuten'),
        'EN': ('English', 'Live preview', 'Design backup and import', 'Report a bug',
               'Test changes', 'Suggest an improvement', 'Session diagnostics', '15 minutes'),
    }
    documents = {readme: quick}
    for language, (section, preview, design, *feedback) in guides.items():
        guide = ROOT / 'docs' / f'USER_GUIDE_{language}.md'
        text = guide.read_text(encoding='utf-8')
        documents[guide] = text
        start = quick.partition(f'## {section}\n')[2].split('\n## ', 1)[0]
        if (re.findall(r'^### (\d+)\. ', start, re.M) != list('12345')
                or f'(docs/{guide.name})' not in start or preview not in start):
            raise SystemExit(f'{language}: expected five quick-start steps, preview and guide link')
        check_step_images(start, language.lower())
        chapters = re.findall(r'^## (\d+\. .+)$', text, re.M)
        if [h.split('.')[0] for h in chapters] != [str(i) for i in range(1, 15)]:
            raise SystemExit(f'{guide.name}: expected chapters 1–14 in order')
        contents, *parts = re.split(r'^## \d+\. .+$', text, flags=re.M)
        for title in chapters:
            if f'[{title}](#{heading_id(title)})' not in contents:
                raise SystemExit(f'{guide.name}: missing contents entry for {title}')
        for chapter, terms in [(7, [preview, design]), (14, [*feedback, '100', '6000', 'GitHub'])]:
            for term in terms:
                if term not in parts[chapter - 1]:
                    raise SystemExit(f'{guide.name}: chapter {chapter} missing {term}')
        # A dropped image leaves no broken link for check_links to find.
        missing = re.sub(r'^!\[.*\]\(docs/assets/quick-start-\w+-4\.svg\) *$', '', start, flags=re.M)
        try:
            check_step_images(missing, language.lower())
        except SystemExit as error:
            if f'{language.lower()} step 4:' not in str(error):
                raise
        else:
            raise SystemExit(f'{language}: missing step image was not detected')
    for path, text in documents.items():
        if 'VorlagenNAS4' in text or '`' in text:
            raise SystemExit(f'{path.name}: keep reference paths and code out of user instructions')
        check_links(path, text, repository)
    print('DE/EN quick starts, guide chapters, links and local media OK')


if __name__ == "__main__":
    main()

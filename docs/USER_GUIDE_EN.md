# Rotapfel Dashboard Control Manager – User guide

This guide covers version 2.0.3. Install only approved versions from the public HACS repository. [Deutsche Anleitung](USER_GUIDE_DE.md)

## Installation and setup

1. **Requirement: Home Assistant Core 2026.11.3 or later.** Use HACS, administrator access, and a current browser. Use a desktop or notebook for full editing. Fire HD and iPhone are primarily for viewing and operation.
2. Create a complete Home Assistant backup before updating. Add the public Rotapfel repository to HACS if necessary and install the integration. Restart Home Assistant and reload the browser frontend after installation or upgrade.
3. Add Rotapfel under **Settings → Devices & services → Add integration**. Open the manager. Choose the automatic HA language or explicitly select German or English. Administrators manage and publish layouts. Publications appear as native HA dashboards.

## Dashboards, profiles and cards

1. Create a dashboard and select one device profile: Desktop, Fire HD, iPhone, or Tablet. Open the layout with **Edit layout**. Use **Rename Dashboard** to change the dashboard name. The selected device type stays fixed. For another device, choose **Duplicate** in the overview and select the target profile. The original and copy are independent. A fixed profile limits the canvas. An expandable profile can grow downward.
2. Create tabs and optional rooms. Use **+ Card in tab** for direct tab cards or insert into the selected room. Navigation determines which content is visible. Copy or move cards between tabs and rooms.
3. Native HA cards retain their original functions. Install external cards through HACS or the relevant HA resource mechanism. Check **Settings → Dashboards → Resources**, then allow the desired types in **Custom card resources**. Removing a type from the allowlist preserves installed resources, stored cards and templates. Former bundled functional Rotapfel cards are excluded. Labels and placeholders are layout aids.
4. Open the original visual editor when available or use YAML/JSON. The code field exposes the full configuration. Unknown nested object fields omitted by a visual editor are retained. Explicitly remove them in YAML/JSON when needed. Formatting and comments are not guaranteed to round-trip. Fix invalid input before applying. Parser errors include line and column when available. An error leaves the last valid configuration intact.

## Placement, geometry and templates

- Open the positioning canvas, drag cards and use the resize handles. Grid and snap are optional. Collision chains can move neighboring cards while preserving their sizes.
- Ideal size and frame fit use the available card surface. Automatic placement skips undersized openings. A newly auto-placed card can move once after its first usable late measurement. Manual adjustments take precedence.
- Canvas spacing applies to insertion. The fallback is 8 px, and explicit 0, 8 and 20 px are supported. Arrangement and distribution have a separate spacing field in the positioning manager. Saving the layout stores this setting with the dashboard.
- Select multiple cards to distribute horizontally or vertically and align against the reference card. Groups keep relative geometry in **Keep existing arrangement** mode. Automatic placement accounts for blocks, obstacles and bounds. A failed search leaves positions unchanged. Reduce spacing, choose fewer cards, enlarge the canvas or arrange manually. A failed bounded search does not prove mathematical impossibility. **Dissolve groups** is off by default. Enable it to arrange affected cards individually. Cancel or Undo restores positions and group memberships.
- Select an area frame by its border, label, or handle. **Fit frame to cards** fits around its grouped cards and leaves room for the label. **Distribute cards horizontally in frame** and **Distribute cards vertically in frame** center cards across the chosen axis. Free space between cards and to the usable inner edges is even, subject to pixel rounding. A single card is centered. When pushing is enabled, another frame can move with its cards. The configured spacing applies between the outer edges.
- Save a card to the library and insert one or multiple templates as independent copies. Layout templates contain tabs, rooms and geometry. Design templates hold visual and display settings. Verify the current profile and data before applying. Incompatible legacy formats are not automatically migrated.

## Preview, navigation and publication

Enable **Show tab and room thumbnails** when needed. The local dashboard preference shows proportional frames and titles in every tab and room, including below-fold cards. It does not alter saved geometry. The active preview still renders live cards. Check tab and room positions and labels on narrow clients. The native menu controls the HA sidebar. Kiosk mode and user preferences determine whether it appears.

Click **Save layout** and return to **Overview**. As an administrator, click **Publish** on the dashboard entry. For later changes, use **Edit layout**, save again, return to **Overview**, and confirm **Update publication**. Controls do not grant extra HA permissions.

Choose **All signed-in users** or **Administrators only (sidebar visibility)**. Use **Change publishing mode** to change native sidebar visibility. Opening a dashboard to all signed-in users requires confirmation. **Administrators only (sidebar visibility)** hides its sidebar entry from standard users. In the isolated HA Core 2026.11.3 test, signed-in standard users could still retrieve the native dashboard configuration. Keep confidential configuration out of these dashboards.

Updating disables former individually shared publications and preserves drafts, layouts and history. Former sharing URLs stop serving their dashboard configuration. An already loaded view may remain visible in its browser. Explicitly choose one of the two native modes to republish.

The Manager edits native dashboards it can match by path, Home Assistant ID and Rotapfel ownership marker. It does not adopt unrelated dashboards. Avoid editing the same published dashboard simultaneously in the Manager and in native Home Assistant administration. Home Assistant checks ownership separately from the subsequent native change.

Use your Home Assistant profile to personalize the sidebar and choose a default dashboard where available. These preferences do not change permissions. HA Core 2026.11.3 is the baseline for technical and practical testing. Newer versions will be considered as the integration is maintained.

## Backup and recovery

A project archive is limited to 8 MiB. Its Rotapfel backgrounds are limited to 4 MiB of raw data across 64 files, with up to 640 KiB and 8 megapixels per image. PNG, JPEG and WebP without animation are supported. If the archive exceeds the limit, back up individual dashboards.

**Decorative backgrounds:** Anyone who knows the image URL and can reach your Home Assistant server may retrieve it without signing in or seeing a sidebar entry. Revoking dashboard access does not revoke the static image URL. Do not use confidential or sensitive images.

- **Back up project** exports managed layouts and shared card, layout and design templates and the allowlist. Use **Back up** in a dashboard menu for only that dashboard. Backups carry format and version metadata.
- Current Manager backups include the backgrounds uploaded through Rotapfel and used in the exported layout or project. Keep older backups with their corresponding image files. Back up HA entities, external resources, other background files and publication permissions separately. The existing background URL is unsuitable for confidential images. A Manager backup is separate from an HA system backup. Recognizable credential fields cause backup refusal. Review files for secrets before sharing.
- **Import** creates an independent copy. Project import adds independent dashboards. If shared settings already exist and differ, the import reports a conflict. Use an empty isolated test instance to avoid replacing existing collections.
- **Restore dashboard** in the target dashboard menu replaces that layout after explicit confirmation. The previous state is recorded in version history. The managed identity and publication remain until an explicit publication update.
- Use **Version history** to inspect existing automatic and manual restore points. Confirm the intended version before restoring and review the result before publishing again. Invalid or incompatible backups leave the stored data in place. Retain original files and the HA system backup for older formats and rebuild only supported layouts manually. For a full rollback, use the HA recovery procedure and the HA backup created before updating.

## Troubleshooting

- **Card fails to load or its frame does not fit:** For loading failures, check the type, resource path and registration. The message reports the detectable cause. Make the test resource available again and choose **Retry load** in the preview. Existing configuration and placement are retained. Closed shadow DOM, internal clipping and delayed content can limit automatic measurement. Review and adjust the frame manually if needed.
- **A transfer or arrangement does not fit:** Check the profile, available space, spacing and obstacles.
- **Published dashboard differs:** Compare the same saved layout and profile at comparable viewport sizes. Use a separate standard user to verify sidebar visibility if necessary.
- **Restore fails:** Check the backup format and target. If the target changed, reload it before confirming again.
- **Version display is out of date:** Restart Home Assistant and reload the browser frontend.

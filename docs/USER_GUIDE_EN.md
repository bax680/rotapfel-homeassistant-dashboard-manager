# Rotapfel Dashboard Control Manager – User guide

This guide covers Alpha 13.9.89. Install only approved versions from the public HACS repository. [Deutsche Anleitung](USER_GUIDE_DE.md)

## Installation and setup

1. Use a supported Home Assistant installation with HACS, administrator access, and a current browser. Use a desktop or notebook for full editing. Fire HD and iPhone are primarily for viewing and operation.
2. Create a complete Home Assistant backup before updating. Add the public Rotapfel repository to HACS if necessary and install the integration. For an alpha, enable “Include pre-releases.” Restart Home Assistant and reload the browser frontend after installation or upgrade.
3. Add Rotapfel under **Settings → Devices & services → Add integration**. Open the manager. Choose the automatic HA language or explicitly select German or English. Administrators manage and publish layouts. Publications appear as native HA dashboards.

## Dashboards, profiles and cards

1. Create a dashboard with a name and device profile. Open the layout editor and select Desktop, Fire HD, iPhone or an existing custom profile. Each profile has independent positions and sizes. A fixed profile limits the canvas. An expandable profile can grow downward.
2. Create tabs and optional rooms. Use **Card in tab** for direct tab cards or insert into the selected room. Navigation determines which content is visible. Copy or move cards between tabs and rooms. If the destination is too small, check available space and device profiles.
3. Native HA cards retain their original functions. Install external cards through HACS or the relevant HA resource mechanism. Check **Settings → Dashboards → Resources**, then allow the desired types in **Custom card resources**. Removing a type from the allowlist preserves installed resources, stored cards and templates. Former bundled functional Rotapfel cards are excluded. Labels and placeholders are layout aids.
4. Open the original visual editor when available or use YAML/JSON. The code field exposes the full configuration. Unknown nested object fields omitted by a visual editor are retained. Explicitly remove them in YAML/JSON when needed. Formatting and comments are not guaranteed to round-trip. Fix invalid input before applying. Parser errors include line and column when available. An error leaves the last valid configuration intact.
5. For loading failures, check the type, resource path and registration. The message reports the detectable cause. Make the test resource available again and choose **Retry load** in the preview. Existing configuration and placement are retained. Closed shadow DOM, internal clipping and delayed content can limit automatic measurement. Review and adjust the frame manually if needed.

## Placement, geometry and templates

- Open the positioning canvas, drag cards and use the resize handles. Grid and snap are optional. The positioning manager has no card locks. Collision chains can move neighboring cards while preserving their sizes. If a plan fails, check canvas space and spacing before adjusting manually.
- Ideal size and frame fit use the available card surface. Automatic placement skips undersized openings. A newly auto-placed card can move once after its first usable late measurement. Manual adjustments take precedence.
- Canvas spacing applies to insertion. The fallback is 8 px, and explicit 0, 8 and 20 px are supported. Arrangement and distribution have a separate spacing field in the positioning manager. Saving the layout stores this setting with the dashboard.
- Select multiple cards to distribute horizontally or vertically and align against the reference card. Groups keep relative geometry in **Keep existing arrangement** mode. Automatic placement accounts for blocks, obstacles and bounds. A failed search leaves positions unchanged. Reduce spacing, choose fewer cards, enlarge the canvas or arrange manually. A failed bounded search does not prove mathematical impossibility. Automatic group dissolution and a full touch editor are outside the current feature set.
- Save a card to the library and insert one or multiple templates as independent copies. Layout templates contain tabs, rooms and geometry. Design templates hold visual and display settings. Verify the current profile and data before applying. Incompatible legacy formats are not automatically migrated.

## Preview, navigation and publication

Enable **Show tab and room thumbnails** when needed. The local dashboard preference shows proportional frames and titles in every tab and room, including below-fold cards. It does not alter saved geometry. The active preview still renders live cards. Check tab and room positions and labels on narrow clients. The native menu controls the HA sidebar. Kiosk mode and user preferences determine whether it appears.

**Save** and reopen the layout to check the selected profile. Publish as an administrator and update the publication after later changes. Compare Manager and published views with the same saved layout, device profile and comparable viewport. Dynamic entity values and time can differ. Check the native sidebar with a separate standard user. Controls do not grant extra HA permissions.

Choose **All signed-in users** or **Administrators only (sidebar visibility)**. Use **Change publishing mode** to change native sidebar visibility. Opening a dashboard to all signed-in users requires confirmation. **Administrators only (sidebar visibility)** hides its sidebar entry from standard users. In the isolated HA Core 2026.11.3 test, signed-in standard users could still retrieve the native dashboard configuration. Keep confidential configuration out of these dashboards.

Updating disables former individually shared publications and preserves drafts, layouts and history. Former sharing URLs stop serving their dashboard configuration. An already loaded view may remain visible in its browser. Explicitly choose one of the two native modes to republish.

The Manager edits native dashboards it can match by path, Home Assistant ID and Rotapfel ownership marker. It does not adopt unrelated dashboards. Avoid editing the same published dashboard simultaneously in the Manager and in native Home Assistant administration. Home Assistant checks ownership separately from the subsequent native change.

Use your Home Assistant profile to personalize the sidebar and choose a default dashboard where available. These preferences do not change permissions. This alpha was technically tested on HA Core 2026.11.3. Development targets current Home Assistant versions from 2026 onward.

## Backup and recovery

A project archive is limited to 8 MiB. Its Rotapfel backgrounds are limited to 4 MiB of raw data across 64 files, with up to 640 KiB and 8 megapixels per image. PNG, JPEG and WebP without animation are supported. If the archive exceeds the limit, back up individual dashboards.

**Decorative backgrounds:** Anyone who knows the image URL and can reach your Home Assistant server may retrieve it without signing in or seeing a sidebar entry. Revoking dashboard access does not revoke the static image URL. Do not use confidential or sensitive images.

- **Back up project** exports managed layouts and shared card, layout and design templates and the allowlist. Use **Back up** in a dashboard menu for only that dashboard. Backups carry format and version metadata.
- Current Manager backups include the backgrounds uploaded through Rotapfel and used in the exported layout or project. Keep older backups with their corresponding image files. Back up HA entities, external resources, other background files and publication permissions separately. The existing background URL is unsuitable for confidential images. A Manager backup is separate from an HA system backup. Recognizable credential fields cause backup refusal. Review files for secrets before sharing.
- **Import** creates an independent copy. Project import adds independent dashboards. If shared settings already exist and differ, the import reports a conflict. Use an empty isolated test instance to avoid replacing existing collections.
- **Restore dashboard** in the target dashboard menu replaces that layout after explicit confirmation. The previous state is recorded in version history. Reload and check again if the target has changed meanwhile. The managed identity and publication remain until an explicit publication update.
- Use **Version history** to inspect existing automatic and manual restore points. Confirm the intended version before restoring and review the result before publishing again. Invalid or incompatible backups leave the stored data in place. Retain original files and the HA system backup for older formats and rebuild only supported layouts manually. For a full rollback, use the HA recovery procedure and the HA backup created before updating.

## Troubleshooting

Reload HA and the browser after a version change. Check the resource, type and configuration for failed cards. Review dimensions, spacing, obstacles and profile if placement runs out of room. Check supported format and target if restore fails. Keep foreign dashboards and production data outside tests. Capture HA, card and client versions, profile, the starting condition and steps without credentials when reporting a problem.

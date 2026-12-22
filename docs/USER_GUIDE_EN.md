# Rotapfel Dashboard Control Manager – User guide

[Deutsche Anleitung](USER_GUIDE_DE.md)

## Installation and setup

1. **Requirement: Home Assistant Core 2026.11.3 or later.** Use HACS, administrator access, and a current browser. Use a desktop or notebook for full editing. Fire HD and iPhone are primarily for viewing and operation.
2. Create a complete Home Assistant backup before updating. Search for Rotapfel Dashboard Control Manager in HACS and install the integration. Restart Home Assistant and reload the browser frontend after installation or upgrade.
3. Add Rotapfel under **Settings → Devices & services → Add integration**. Open the manager. Choose the automatic HA language or explicitly select German or English. Administrators manage and publish layouts. Publications appear as native HA dashboards.

## Walkthrough · From wall panel draft to publication

### 1. Install and open

You need Home Assistant Core 2026.11.3 or later, an administrator account and HACS. Open **HACS** in the sidebar and search for **Rotapfel Dashboard Control Manager**. Open the result and confirm **Download**. Restart Home Assistant. Go to **Settings → Devices & services → Add integration** and set up Rotapfel. Open **Rotapfel Control** in the sidebar.

![1. Install and open](assets/area-frame-en.png)

### 2. Create a dashboard

Click **+ Create dashboard**. Enter **My home**, choose a **Default device profile** such as **Fire HD**, then click **Save**. Choose **Edit layout** on the new tile.

![2. Create a dashboard](assets/wall-panel-create-en.png)

### 3. Add your first card

Click **+ Tab** and name the tab **Home**. Open **Tab actions → + Card in tab**. Search for **sensor**, select the built-in Home Assistant **Sensor** card and click **Add card**. Choose an existing temperature sensor and click **Apply**. The tile under **Direct tab cards** now shows the reading.

![3. Add your first card](assets/layout-overview-en.png)

### 4. Position the card

Choose **Position cards →**. Drag the card into place. Drag its bottom right corner to resize it. Click **Back to layout editor**.

![4. Position the card](assets/wall-panel-position-en.png)

### 5. Save and publish

Click **Save layout**, then **← Overview**. Choose **Publish** on **My home**. Select **Access** and confirm with **Publish**. Choose **More → Open** to see your card on the new dashboard. After later edits, save the layout and choose **Update publication** in the overview.

![5. Save and publish](assets/wall-panel-publish-en.png)

## Multiple cards and navigation

Check tiles under **Cards** or use **Select all**. Use Tab and Space to check individual tiles. Sorting preserves the selection. Switching areas clears it.

- **Copy selection** stores an independent snapshot until you copy again. Change destinations and choose **Paste cards**. Use **Paste in tab** if the direct area does not yet exist.
- **Duplicate selection** selects the new copies. **Move selection** asks for a tab and destination. Insufficient space leaves the draft unchanged.
- **Delete selected cards** affects only checked cards. **Delete all cards from room** keeps the room. Under **Tab actions**, **Delete all cards from tab** initially covers direct cards only. Explicitly include rooms if needed and check the total.
- **Undo** and **Redo** apply to a whole operation. Use them before other edits. Save the layout and update the publication separately.

Under **Tab actions** or **Room actions** you can remove entries from the corresponding bar. They stay selectable in the editor with a “hidden” marker. Direct links still work. Hiding an entry provides no access protection. Empty bars disappear.

Under **Navigation** in **Dashboard appearance**, enable idle return. For example, choose 2 minutes, the Home tab and optionally a room. Interaction restarts the countdown in that browser. Explicitly selected hidden targets remain accessible. With room tabs off, the combined view stays intact. Save and check the test publication.

In **05 · Area frames**, **Existing frame** appears after you create the first frame in that area. The design profile pairs form labels with matching backgrounds.

### Dashboard and tab links

When you publish a dashboard for the first time, its name becomes part of the address. For example, `/rotapfel-my-home/overview?raum=living-room`. Rotapfel adds a number if the path is taken. Published dashboard addresses remain valid after a dashboard rename. To give an existing dashboard a new path, explicitly remove its publication and publish the layout again. Update any bookmarks or card actions that point to the old address.

In the layout editor, **Tab URL path after publishing** shows the path for the current tab. Choose **Copy path** to copy it. A name already in use may change the proposed path for a new dashboard.


### More editor controls

1. **Areas** on the left determines which cards you edit.
2. In **Cards** in the middle, choose **+ Add card**. Configure a card and select its tile. Thumbnails preserve the card’s proportions.
3. On the right, **Card options** gives you access to **Configure card**, **Design** and **Position**.
4. Open **Position cards →**.
5. After positioning, return here and click **Save layout**.
6. Drag tabs and rooms or use the arrows. From the overview choose **More → Reorder tabs and rooms**.
7. Drag a card, use the arrows or enter a position starting at 1. Free placements stay as they are.

For more cards, use **Template in tab** or **Saved templates** in the selected room. Check the destination and confirm placement. Each room and the direct tab cards have separate orders. Save the layout after sorting.

### Position cards and frames



Expand **Card order** (5) under **02 · Arrange, align & distribute**. Choose columns and direction (6), then **Preview arrangement** (7). Confirm or cancel the preview. With four cards and two columns, 1 and 2 sit side by side in row order or one above the other in column order. Groups stay together unless dissolved in 02. If space runs out, no partial arrangement is applied. Use **Undo** to restore the previous arrangement.

Select (1) the room or direct tab cards. Drag a card into place and resize it by an edge or (2) the corner handle. The outline follows the visible card. Opening the canvas preserves saved card dimensions. Use (3) **Fit frame automatically** to fit card frames and their associated area frames.

Select one or more cards and open **Area frames**. Under **New frame**, choose a label and style, then click **Frame selected cards**. Drag the handle to move the group. The frame accounts for all members, padding and the label. Empty frames remain freely adjustable. Choose (4) **Back to layout editor**.

When you enlarge a card, an occupied area frame can move aside with all its members. If space runs out, the last valid arrangement stays in place. Check the edges after loading, particularly for custom cards, and use **Fit frame automatically** if needed.

### Create and style an area frame

Open **Position cards → Area frames**. Under **Room**, select a room or **Direct tab cards**.

**Frame selected cards**

1. Select a card on the canvas or under **Card selection**. For several cards, use Ctrl/Cmd or touch selection mode.
2. Under **New frame**, enter a label and set the border color, background color or transparency, border thickness, corner radius and shadow. Select **Frame selected cards**.
3. The frame uses your settings immediately. It encloses the selection with padding and adds the cards as members.
4. Drag the group by its frame handle. The cards retain their relative positions. Return to the layout editor and select **Save layout**.
5. If the frame hits an edge, a navigation bar or a neighboring card, Rotapfel shows a proposed target frame when possible. **Move and frame** moves the group together. **Cancel** discards the proposal. If there is no room, change the selection or make space.

![1. Weather card selected on the positioning canvas](assets/frame-selection-en.png)
![2. New frame with a label and preset style](assets/frame-options-en.png)
![3. Weather card with the new labeled frame](assets/frame-created-en.png)
![4. Frame and weather card after being moved together](assets/frame-moved-en.png)
![5. Move-and-frame proposal for a card near the edge](assets/frame-space-en.png)

**Add an empty frame**

Set the style under **New frame** and select **Add area frame**. Rotapfel looks for an available visible spot. Drag the frame around the cards. **Group cards inside frame** makes fully enclosed cards members. Under **Existing frame**, select a frame and save changes with **Apply area frame**. Use **Fit frame to cards** to restore the padding around the group.

### Configure dashboard and room navigation

1. Open **Navigation** or use **Configure navigation** on the positioning canvas. Set the position of the dashboard tab navigation (1) and check how much room remains for cards on the target device.
2. Create at least two rooms in a tab to try switching between them. Enable the room selector to show the room tab bar (2). When the selector is off, the tab shows cards from all its rooms.
3. Adjust the room tab style. In the preview, switch tabs and then rooms. Check which cards (3) are visible and whether the active selection is clear. Click **Save layout** and update the publication if needed.

![English settings for dashboard tabs and the room tab bar](assets/tab-navigation-en.png)

**In the screenshot:** (1) Select **Navigation bar** under **Tab navigation**. (2) Set **Navigation bar placement**. (3) Turn on **Show room selection (room tabs)**. (4) Choose a **Style** under **Dashboard navigation style**.

![English settings for the room tab style](assets/room-tab-style-en.png)

**In the screenshot:** (1) **Style** and (2) **Text color** for room tabs. Apply the appearance settings.

![Preview](assets/room-preview-en.png)

Open **Preview** and choose the area to preview using (1).

![Diagram of dashboard tabs, room tabs and card content](assets/dashboard-navigation-guide-en.svg)

**In the diagram:** (1) dashboard tabs, (2) room tabs for the active dashboard tab, (3) card in the selected room.

### Edit area frames

1. Open the positioning canvas for the correct tab or room. Click the frame border, label or a handle to select it.
2. Fully enclose the cards you want to move together and choose **Group cards inside frame**. Repeat this step after adding cards to the group.
3. Fit the frame to its cards to reduce the free space around the group. Distribute cards **horizontally** for a row or **vertically** for a column. Spacing along that axis includes both ends of the frame. Each card is centered across the other axis.
4. Drag the frame into place. Check that grouped cards move with it and that another frame moves aside together with its cards. Use **Undo** to restore the previous arrangement.

### Use the same layout on a second device

1. From **Overview**, choose **More → Duplicate** on the source dashboard, name the copy and select a target profile such as **iPhone**.
2. Review any cards or frames that extend beyond the target canvas. Open the copy with **Edit layout** and arrange the elements for the second device.
3. To copy colors later, open **Import colors from another profile** in the copy and choose the source layout. Check the background, navigation and colors of matched tabs and frames. Card positions and settings are preserved.

## Dashboards, profiles and cards

In Dashboard management, use **Edit layout** and the publication action directly on the tile. Open **More** for renaming, duplication, backups and other actions.

![Create a dashboard and select a device profile](assets/wall-panel-create-en.png)

1. Create a dashboard and select one device profile: Desktop, Fire HD, iPhone, or Tablet. Open the layout with **Edit layout**. Use **More → Rename Dashboard** to change the dashboard name. The selected device type stays fixed. For another device, choose **More → Duplicate** in the overview and select the target profile. The original and copy are independent. A fixed profile limits the canvas. An expandable profile can grow downward.
2. Create tabs and optional rooms. Use **+ Card in tab** for direct tab cards or insert into the selected room. Navigation determines which content is visible. Copy or move cards between tabs and rooms.
3. Native HA cards retain their original functions. Install external cards through HACS or the relevant HA resource mechanism. Check **Settings → Dashboards → Resources**, then allow the desired types in **Options → Custom card resources**. Removing a type from the allowlist preserves installed resources, stored cards and templates. Former bundled functional Rotapfel cards are excluded. Labels and placeholders are layout aids.
4. Open the original visual editor when available or use YAML/JSON. The code field exposes the full configuration. Unknown nested object fields omitted by a visual editor are retained. Explicitly remove them in YAML/JSON when needed. Formatting and comments are not guaranteed to round-trip. Fix invalid input before applying. Parser errors include line and column when available. An error leaves the last valid configuration intact.

### Import an existing Home Assistant dashboard

1. In the overview, open **Options → Import HA dashboard**. Choose **Select from Home Assistant** or **Paste dashboard YAML**. Paste the complete Lovelace configuration when using YAML. You can enter the original dashboard path to help resolve internal links.
2. Name the copy, select the target profile and choose **Preview import**. Review the starting arrangement and any notices about missing entities or card resources that have not loaded.
3. Choose **Save as new layout**, then open the copy with **Edit layout**. The source dashboard is preserved. To make the copy available as a Home Assistant dashboard, publish it separately.

Explicit Panel, Masonry, Sections and Sidebar views can be imported, including mixed dashboards and subviews. Stacks and grids remain editable as units. For Masonry, Sections and Sidebar, the preview computes an arrangement for the target device profile. Review section boundaries, columns and any notes about view properties in the preview. Home Assistant’s original automatic arrangement may vary by screen width. Missing entities and custom cards that are unavailable or have yet to load are identified per card. Generated and strategy-based sources are rejected. Unresolved internal links block publication. Use **Options → Import Rotapfel backup** for Rotapfel backups.

In the import dialog, choose **Visibility on publication** from **Keep original visibility rules**, **Rotapfel – All users**, and **Rotapfel – Administrators only**. You can also choose a mode when publishing, updating, or changing the publication mode. Before applying a Rotapfel mode, review the affected rules and confirm the possible expansion of visibility. The copy keeps the original rules. Original mode supports user, state, numeric and screen conditions plus AND, OR and NOT on cards and sections. Rules in native stacks, grids and conditional cards still apply to the affected card. Native visibility on a view or subview determines whether the tab appears in navigation for a user. Direct links may still open the content. An empty card visibility list adds no restriction. The import preview and publication dialog identify unsupported rules by view, element and cause. Use **Edit rule**, **Open affected card**, or select another visibility mode. Confirm any edit to the imported copy, then choose **Recheck publication**. Home Assistant controls access. Signed-in users may still be able to retrieve the dashboard configuration in administrators-only mode.

If Rotapfel shows different frontend and backend versions after updating, save pending layout edits and choose **Options → Reload frontend**. The overview then shows the checklist for the running pre-release.

### Live preview while editing

The card editor and **Edit design** show a live preview. Changes in the visual editor, YAML or JSON, and design settings appear before you apply them. Invalid input keeps the last valid preview visible. **Apply** keeps the draft in the layout. **Cancel** discards it. On narrow screens, expand **Live preview** below the settings.

When a preview fails in a prerelease, open **Technical details** and select **Copy diagnostics**. You can optionally include the displayed diagnostics in the test report and review them on GitHub before submitting.

Card controls are inactive in the preview. Rotapfel provides current entity states and allows selected read requests for states, history, statistics, and calendars. Write requests and service calls from the preview card are blocked. Custom cards that need other data requests may appear incomplete.

For external cards, select **Customize outer border and container background**. Under **Corner radius**, **Automatic** follows the accessible card surface. **Custom** uses the entered pixel value. **Square corners** sets the radius to zero. If the card surface is inaccessible, the radius applies to the outer Rotapfel container.

On a wide display, scroll through the settings while the preview stays alongside. On a narrow display, expand **Live preview** when needed.

### Style a card or frame

1. Choose **Design** or **Configure card → Edit design**. Select **Custom design** (1). This example requires card-mod and a supported card. Enable **Custom background**.
2. Enter `#00897B` under **HEX** (2). The RGB fields show 0, 137 and 123. Set transparency (3) to 30%. Text remains opaque.
3. Check the **Live preview** (4) and select **Apply** (5). If you opened the designer from the card editor, confirm the editor too.

![Card-mod color, transparency and live preview](assets/card-mod-en.png)

**Check an existing surface.** For a Rotapfel frame, **Preview surface with card-mod** shows whether a transfer is available. If disabled, read the reason beside the button. Keep any custom CSS and continue editing the outer frame. At 80% opacity the preview shows 20% transparency. **Cancel** discards the preview.

Panel A shows the color controls. In B, select the custom design (1) and open the preview (2). In C, the hint (1) explains why a shadow disables the action (2). In D, check color (1) and transparency (2) before selecting **Apply** (3).

In pre-releases, open **Test changes** in the dashboard overview (E). Give a reason in the comment field for **Not applicable**. Compare F and G when enlarging the left card with automatic displacement enabled. If there is enough room, the frame moves together with both cards.

Select the card and choose **Design** or **Configure card → Edit design**. **Back to outer frame** leaves the transfer preview and keeps your inputs. Fixed device illustrations cannot be tinted. In 2.1.7, expand and enlarge examples under **Options → Test changes**. In test 03, select **Create test dashboard**. The unpublished “Studio 216” copy opens immediately. With card-mod loaded, try the transfer on **03 Studio** and check the shadow protection on **04 Studio**. Return to the overview and checklist. **Open test dashboard** returns to the copy in the same browser. If needed, delete only your own copy from the overview. Create and remove your own toggle and number helpers in Home Assistant for the color tests.

Under **State color**, switch the background (1), text (6) and icon (7) independently. Choose the entity (2) and comparison (3). For numbers, enter the threshold (4). Set the background match color (5). Check the change in the preview.

![State color with a sensor threshold](assets/state-en.png)

The designer reads identifiable CSS settings when you open a card, including an Appliance TRV. The last declaration of equal priority wins. Declarations with `!important` take priority. Review custom rules in the card editor. Change only the settings you need. Use the named default button to revert one setting. **Reset to defaults** restores the original CSS. Resolve conflicts with manually changed CSS in the card editor first.

For an Appliance TRV, **Font size** also applies to the text in the tiles. Set individual sizes under **Tile labels**, **Tile values** and **Tile units** to override it. **Target temperature** uses a separate setting.

The match color replaces the background only while the condition holds. Unknown or unavailable states and invalid readings leave the normal background in place. Design templates omit the selected entity binding.

If the effect is unconfirmed, you can still try basic colors, text, borders, shadows or local CSS and save with **Apply**. Check both the preview and the published dashboard. Energy Cockpit may control its own background. Rotapfel design remains available for the outer frame.

**Keep existing styling.** Rotapfel keeps your outer frame even without card-mod. If a simple transfer is available, preview the color, transparency and corner radius on the card surface. Compare the preview and select **Apply** or **Cancel**. Custom rules or shadows keep the existing surface in place. Select **Home Assistant default** to reset Rotapfel styling. Check any custom CSS before saving.

**Text contrast.** Automatic contrast selects black or white on a solid opaque background. Explicit text colors take priority. Transparent backgrounds and gradients keep the previous text color. If the entity value becomes invalid, the base style applies again. Cards can override colors internally.

Card-mod is optional. If missing, follow the installation link and check again. Detail controls depend on the card type. For example, enlarge an entity label or the text on a button independently. Use **Default** beside a value to reset it. The advanced section accepts local CSS declarations such as `letter-spacing: 1px;`. Review existing rules in the card editor if a conflict appears. Templates transfer visual settings to compatible cards. Entities and custom CSS stay with each card.

### Area frame label

Under **05 · Area frames**, before creating a frame or when editing a selected frame, show the label (1), inherit the background (2), set the font size (3) and align the text (4). Turn off inheritance to choose a separate label background. Hiding the label keeps its name in the list. Leave space above the group when showing it again.

![Label on a translucent area frame](assets/frame-caption-en.png)

## Placement, geometry and templates

See the [area frame walkthrough](#create-and-style-an-area-frame) for both creation methods.


- Open the positioning canvas, drag cards and use the resize handles. Grid and snap are optional. Collision chains can move neighboring cards while preserving their sizes.
- When you drag to resize a member card, its area frame grows or shrinks along the visible edges of all its cards. Padding and label space remain intact. If space runs out, the last valid size is retained. **Undo** restores the card and frame together.
- Ideal size and frame fit use the available card surface. Automatic placement skips undersized openings. A newly auto-placed card can move once after its first usable late measurement. Manual adjustments take precedence.
- Canvas spacing applies to insertion. The fallback is 8 px, and explicit 0, 8 and 20 px are supported. Arrangement and distribution have a separate spacing field in the positioning manager. Saving the layout stores this setting with the dashboard.
- Select multiple cards to distribute horizontally or vertically and align against the reference card. Groups keep relative geometry in **Keep existing arrangement** mode. Automatic placement accounts for blocks, obstacles and bounds. A failed search leaves positions unchanged. Reduce spacing, choose fewer cards, enlarge the canvas or arrange manually. A failed bounded search does not prove mathematical impossibility. **Dissolve groups** is off by default. Enable it to arrange affected cards individually. Cancel or Undo restores positions and group memberships.
- Select an area frame by its border, label, or handle. **Fit frame to cards** fits around its grouped cards and leaves room for the label. **Distribute cards horizontally in frame** and **Distribute cards vertically in frame** center cards across the chosen axis. Free space between cards and to the usable inner edges is even, subject to pixel rounding. A single card is centered. When pushing is enabled, another frame can move with its cards. The configured spacing applies between the outer edges.
- Save a card to the library and insert one or multiple templates as independent copies. Layout templates contain tabs, rooms and geometry. Design templates hold visual and display settings. Verify the current profile and data before applying. Incompatible legacy formats are not automatically migrated.
- Choose **Save to card library**. For a matching name (ignoring case and surrounding spaces), **Update** replaces the template with the current configuration and design. Previously inserted cards keep their settings. **Cancel** or Esc leaves the template unchanged. Use another name for a second template.

## Preview, navigation and publication

![Preview](assets/room-preview-en.png)

Open **Preview** and choose the area to preview using (1).


Enable **Show tab and room thumbnails** when needed. The local dashboard preference shows proportional frames and titles in every tab and room, including below-fold cards. It does not alter saved geometry. The active preview still renders live cards. Check tab and room positions and labels on narrow clients. The native menu controls the HA sidebar. Kiosk mode and user preferences determine whether it appears.

Click **Save layout** and return to **Overview**. As an administrator, click **Publish** on the dashboard entry. For later changes, use **Edit layout**, save again, return to **Overview**, and confirm **Update publication**. Controls do not grant extra HA permissions.

Choose **All signed-in users** or **Administrators only (sidebar visibility)**. Use **Change publishing mode** to change native sidebar visibility. Opening a dashboard to all signed-in users requires confirmation. **Administrators only (sidebar visibility)** hides its sidebar entry from standard users. In the isolated HA Core 2026.11.3 test, signed-in standard users could still retrieve the native dashboard configuration. Keep confidential configuration out of these dashboards.

Updating disables former individually shared publications and preserves drafts, layouts and history. Former sharing URLs stop serving their dashboard configuration. An already loaded view may remain visible in its browser. Explicitly choose one of the two native modes to republish.

The Manager edits native dashboards it can match by path, Home Assistant ID and Rotapfel ownership marker. It does not adopt unrelated dashboards. Avoid editing the same published dashboard simultaneously in the Manager and in native Home Assistant administration. Home Assistant checks ownership separately from the subsequent native change.

Use your Home Assistant profile to personalize the sidebar and choose a default dashboard where available. These preferences do not change permissions. HA Core 2026.11.3 is the baseline for technical and practical testing. Newer versions will be considered as the integration is maintained.

## Backup and recovery

![Backup, import and restore workflow](assets/backup-recovery-en.svg)

**In the diagram:** (1) back up the project, (2) select the backup file, (3) import as a copy or restore the selected dashboard.

A project archive is limited to 8 MiB. Its Rotapfel backgrounds are limited to 4 MiB of raw data across 64 files, with up to 640 KiB and 8 megapixels per image. PNG, JPEG and WebP without animation are supported. If the archive exceeds the limit, back up individual dashboards.

**Decorative backgrounds:** Anyone who knows the image URL and can reach your Home Assistant server may retrieve it without signing in or seeing a sidebar entry. Revoking dashboard access does not revoke the static image URL. Do not use confidential or sensitive images.

- **Options → Back up project** exports managed layouts and shared card, layout and design templates and the allowlist. Use **Back up** in a dashboard menu for only that dashboard. Backups carry format and version metadata.
- Current Manager backups include the backgrounds uploaded through Rotapfel and used in the exported layout or project. Keep older backups with their corresponding image files. Back up HA entities, external resources, other background files and publication permissions separately. The existing background URL is unsuitable for confidential images. A Manager backup is separate from an HA system backup. Recognizable credential fields cause backup refusal. Review files for secrets before sharing.
- **Import** creates an independent copy. Project import adds independent dashboards. If shared settings already exist and differ, the import reports a conflict. Use an empty isolated test instance to avoid replacing existing collections.
- **Restore dashboard** in the target dashboard menu replaces that layout after explicit confirmation. The previous state is recorded in version history. The managed identity and publication remain until an explicit publication update.
- Use **Version history** to inspect existing automatic and manual restore points. Confirm the intended version before restoring and review the result before publishing again. Invalid or incompatible backups leave the stored data in place. Retain original files and the HA system backup for older formats and rebuild only supported layouts manually. For a full rollback, use the HA recovery procedure and the HA backup created before updating.

## Report tester feedback

- In prereleases, open **Options → Test changes** from the dashboard overview. Choose results, add optional remarks and select **Open test report on GitHub**. If GitHub is missing any details, use **Copy report** and paste it into the form. The checklist is saved locally.
- Remarks are optional for **Passed**. Explain **Not applicable**. If your account has a local 2.1.9 draft in this browser, choose **Open 2.1.9 draft** in the 2.1.10 checklist. Copy, export and the GitHub form retain the original version. You do not need to resubmit an existing report.
- In Stable, choose **Options → Report a bug**. Enter the title, area, description, reproduction steps, expected and actual behavior, and optional remarks. Select **Open bug report on GitHub**, review the transfer, and submit the issue yourself. For long reports use **Copy report**.

Submit either form yourself using a GitHub account. The resulting issue is public.

## Troubleshooting

- **Rotapfel layout resource is missing:** When Home Assistant manages dashboard resources in the UI, the Dashboard Manager registers the resource automatically. For YAML-managed resources, add the URL `/rotapfel_dashboard_manager/rotapfel-canvas-card.js` with `type: module` under `lovelace.resources`.

- **Card fails to load or its frame does not fit:** For loading failures, check the type, resource path and registration. The message reports the detectable cause. Make the test resource available again and choose **Retry load** in the preview. Existing configuration and placement are retained. Closed shadow DOM, internal clipping and delayed content can limit automatic measurement. Review and adjust the frame manually if needed.
- **A transfer or arrangement does not fit:** Check the profile, available space, spacing and obstacles.
- **Published dashboard differs:** Compare the same saved layout and profile at comparable viewport sizes. Use a separate standard user to verify sidebar visibility if necessary.
- **Restore fails:** Check the backup format and target. If the target changed, reload it before confirming again.
- **Version display is out of date:** Restart Home Assistant and reload the browser frontend.

Drafts remain in the same browser for each account and version. **Export text** and **Export JSON** save the complete draft. If prefill is too long, save the text and open the empty GitHub form only via the offered link. A later prerelease lets you view and export the earlier a2 draft separately.

Remarks and error descriptions can span multiple lines. If a long report exceeds the GitHub prefill limit, use **Copy report**, **Export text**, or **Export JSON**. Open the form using the offered link and paste the information into the matching fields.

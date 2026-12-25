# Rotapfel Dashboard Manager – User guide

[Deutsche Anleitung](USER_GUIDE_DE.md)

The Dashboard Manager lets you place cards freely on your Home Assistant dashboard. For example, you can put a large weather card on the left and a group of small light switches right beside it. Cards can sit edge to edge. Set the spacing to **0 px** to insert cards without a gap. Use the optional grid and alignment guides to line them up.

**More features**

- Design dashboards for phones, tablets and wall panels
- Set up tabs, rooms and navigation bars
- Group cards in area frames and reuse cards as templates
- Customize colors and background images
- Import, back up and restore dashboards

[My first dashboard](#3-my-first-dashboard) · [Import an existing dashboard](#5-import-existing-dashboards) · [Get help](#14-troubleshooting-and-feedback)

## Contents

**Part A · Getting started**

- [1. Installation and setup](#1-installation-and-setup)
- [2. Finding your way around the manager](#2-finding-your-way-around-the-manager)
- [3. My first dashboard](#3-my-first-dashboard)

**Part B · Create and edit dashboards**

- [4. Manage dashboards and device profiles](#4-manage-dashboards-and-device-profiles)
- [5. Import existing dashboards](#5-import-existing-dashboards)
- [6. Organize tabs and rooms](#6-organize-tabs-and-rooms)
- [7. Cards and templates](#7-cards-and-templates)
- [8. Position cards freely](#8-position-cards-freely)
- [9. Area frames and groups](#9-area-frames-and-groups)
- [10. Design and background images](#10-design-and-background-images)
- [11. Navigation and automatic return](#11-navigation-and-automatic-return)

**Part C · Publish and maintain**

- [12. Preview, save and publish](#12-preview-save-and-publish)
- [13. Back up and restore](#13-back-up-and-restore)
- [14. Troubleshooting and feedback](#14-troubleshooting-and-feedback)

## Part A · Getting started

<a name="installation-and-setup"></a>
<a name="1-install-and-open"></a>

## 1. Installation and setup

You need Home Assistant Core 2026.11.3 or later, HACS, an administrator account and a current browser. A desktop or laptop gives you more room to edit.

### Install and open the Dashboard Manager

1. Open **HACS / Marketplace**, search for **Rotapfel Dashboard Manager**, open the result and select **Download**.
2. Restart Home Assistant. Go to **Settings → Devices & services → Add integration** and select the Dashboard Manager.
3. Open **Rotapfel Dashboard Manager** (1) in the sidebar. In the dashboard overview, use the Home Assistant language or choose German or English.

![1. Install and open](assets/area-frame-en.png)

### Update an existing installation

Make a full Home Assistant backup first. Install the update through HACS, restart Home Assistant and reload the browser. Keep the existing integration.

If the Dashboard Manager shows different frontend and backend versions after updating, save pending layout edits and choose **Options → Reload frontend**. The overview then shows the checklist for the running pre-release.

[Back to contents](#contents)

<a name="more-editor-controls"></a>

## 2. Finding your way around the manager

A **dashboard** holds a layout for one **device profile**. A **tab** is a page such as Home. It can contain direct cards such as weather and **rooms** such as Kitchen and Bathroom. An **area frame** groups cards within one of these areas without creating a room.

![The three work areas and their purposes](assets/wall-panel-create-steps.svg)

1. **Overview** (1) – Search or filter dashboards. Choose **Edit layout** on the tile you want.
2. **Layout editor** (2) – Choose the area under **Areas** on the left, a card under **Cards** in the middle and an action under **Card options** on the right.
3. **Positioning canvas** (3) – Open **Position cards →** to set size and position. **Back to layout editor** returns to the draft. Choose **Save layout** there.

Enable **Show tab and room thumbnails** when needed. The local dashboard preference shows proportional frames and titles in every tab and room, including below-fold cards. It does not alter saved geometry. The active preview still renders live cards. Check tab and room positions and labels on narrow clients. The native menu controls the HA sidebar. Kiosk mode and user preferences determine whether it appears.

[Back to contents](#contents)

<a name="walkthrough--from-wall-panel-draft-to-publication"></a>
<a name="2-create-a-dashboard"></a>
<a name="3-add-your-first-card"></a>
<a name="4-position-the-card"></a>
<a name="5-save-and-publish"></a>

## 3. My first dashboard

After [setup](#1-installation-and-setup), start in the empty overview. For “My home” you need an existing temperature sensor.

### Create a dashboard

**(2)** Click **+ Create dashboard**. Enter **My home**, choose a **Default device profile** such as **Fire HD**, then click **Save**. Choose **Edit layout** on the new tile.

![2. Create a dashboard](assets/wall-panel-create-en.png)

### Add your first card

**(3)** Click **+ Tab** and name the tab **Home**. Open **Tab actions → + Card in tab**. Search for **sensor**, select the built-in Home Assistant **Sensor** card and click **Add card**. Choose an existing temperature sensor and click **Apply**. The tile under **Direct tab cards** now shows the reading.

![3. Add your first card](assets/layout-overview-en.png)

### Position the card

**(4)** Choose **Position cards →**. Drag the card into place. Drag its bottom right corner to resize it. Click **Back to layout editor**.

![4. Position the card](assets/wall-panel-position-en.png)

### Save and publish

**(5)** Click **Save layout**, then **← Overview**. Choose **Publish** on **My home**. Select **Access** and confirm with **Publish**. Choose **More → Open** to see your card on the new dashboard.

![5. Save and publish](assets/wall-panel-publish-en.png)

Your sensor is now visible on the new Home Assistant dashboard. For later changes see [12. Preview, save and publish](#12-preview-save-and-publish).

[Back to contents](#contents)

## Part B · Create and edit dashboards

<a name="dashboards-profiles-and-cards"></a>

## 4. Manage dashboards and device profiles

### Create or rename a dashboard

1. Choose **+ Create dashboard**, a name and a default device profile such as Fire HD. Choose **Save**.
2. On the tile choose **More → Rename Dashboard** and confirm the new name. The device type stays the same.

### Set the canvas size

Open **01 · Design & grid → Dashboard dimensions / grid**. Choose **Fixed pixel dimensions** for a known size in CSS pixels or **Responsive** for a flexible canvas. A wide fixed canvas can scroll horizontally. Select **Apply** and **Save layout**.

### Use the same layout on a second device

1. From **Overview**, choose **More → Duplicate** on the source dashboard, name the copy and select a target profile such as **iPhone**.
2. Review any cards or frames that extend beyond the target canvas. Open the copy with **Edit layout** and arrange the elements for the second device.
3. To copy colors later, open **Import colors from another profile** in the copy and choose the source layout. Check the background, navigation and colors of matched tabs and frames. Card positions and settings are preserved.

### Delete a dashboard

**Warning:** Before deleting, back up your draft as described in [chapter 13](#13-back-up-and-restore). Check the name and device. Remove an active publication first as described in [chapter 12](#12-preview-save-and-publish). Then select **More → Delete dashboard permanently** and confirm only after checking the target.

[Back to contents](#contents)

<a name="import-an-existing-home-assistant-dashboard"></a>

## 5. Import existing dashboards

Open **Options → Import HA dashboard** in the overview to create an independent copy. For a Dashboard Manager JSON file, use [backup recovery](#13-back-up-and-restore).

### Import directly from Home Assistant

1. Choose **Select from Home Assistant** as the source.
2. Under **Dashboard**, select a manually configured dashboard. Check the source notice if it is ineligible.

### Paste a complete YAML configuration

1. Select **Paste dashboard YAML**. Paste the entire Lovelace configuration with all views, including when importing from another installation.
2. Check **Source dashboard path for internal links**. If the mapping is unclear, enter the original dashboard path without a leading slash.

### Preview and visibility for either method

1. Set **Name of the copy** and **Target device profile**.
2. Choose visibility and select **Preview import**. Check cards, missing resources, internal links and placement.

Explicit Panel, Masonry, Sections and Sidebar views can be imported, including mixed dashboards and subviews. Stacks and grids remain editable as units. For Masonry, Sections and Sidebar, the preview computes an arrangement for the target device profile. Review section boundaries, columns and any notes about view properties in the preview. Home Assistant’s original automatic arrangement may vary by screen width. Missing entities and custom cards that are unavailable or have yet to load are identified per card. Generated and strategy-based sources are rejected. Unresolved internal links block publication.

In the import dialog, choose **Visibility on publication** from **Keep original visibility rules**, **Rotapfel – All users**, and **Rotapfel – Administrators only**. You can also choose a mode when publishing, updating, or changing the publication mode. Before applying a Rotapfel mode, review the affected rules and confirm the possible expansion of visibility. The copy keeps the original rules.

Original mode supports user, state, numeric and screen conditions plus AND, OR and NOT on cards and sections. Rules in native stacks, grids and conditional cards still apply to the affected card. Native visibility on a view or subview determines whether the tab appears in navigation for a user. Direct links may still open the content. An empty card visibility list adds no restriction.

The import preview and publication dialog identify unsupported rules by view, element and cause. Use **Edit rule**, **Open affected card**, or select another visibility mode. Confirm any edit to the imported copy, then choose **Recheck publication**. Home Assistant controls access. Signed-in users may still be able to retrieve the dashboard configuration in administrators-only mode.

**Important:** In original mode, rules that cannot be enforced prevent publication. Changing visibility may broaden access.

### Save the copy

Choose **Save as new layout**, then open the copy with **Edit layout**. The source dashboard is preserved. To make the copy available as a Home Assistant dashboard, publish it separately.

**Cancel** discards the preview. If the source changed, read it again.

[Back to contents](#contents)



## 6. Organize tabs and rooms

### Create and rename tabs and rooms

1. Choose **+ Tab** and enter a name. Change it under **Tab actions → Rename tab**.
2. In the active tab choose **+ Room**. Rename it under **Room actions → Rename**.
3. Choose **Tab actions → + Card in tab** for a direct card or **+ Add card** in the desired room. Use **Move or copy to another room/tab…** to change where a card belongs.

### Reorder and hide entries

Drag tabs and rooms or use the arrows. From the overview choose **More → Reorder tabs and rooms**.

Under **Tab actions** or **Room actions**, clear **Show in navigation bar** or **Show in room bar**. Hidden entries remain selectable in the editor. Direct links still work. Hiding an entry does not restrict access. A bar without visible entries disappears.

[Back to contents](#contents)

<a name="multiple-cards-and-navigation"></a>

## 7. Cards and templates

### Add and configure cards

Native HA cards retain their original functions. Install external cards through HACS or the relevant HA resource mechanism. Check **Settings → Dashboards → Resources**, then allow the desired types in **Options → Custom card resources**. Removing a type from the allowlist preserves installed resources, stored cards and templates. Former bundled functional Dashboard Manager cards are excluded. Labels and placeholders are layout aids. In the target room select **+ Add card**, or choose **Tab actions → + Card in tab**. For an existing card choose **Configure card**.

Open the original visual editor when available or use YAML/JSON. The code field exposes the full configuration. Unknown nested object fields omitted by a visual editor are retained. Explicitly remove them in YAML/JSON when needed. Formatting and comments are not guaranteed to round-trip. Fix invalid input before applying. Parser errors include line and column when available. An error leaves the last valid configuration intact.

### Live preview while editing

The card editor and **Edit design** show a live preview. Changes in the visual editor, YAML or JSON, and design settings appear before you apply them. Invalid input keeps the last valid preview visible. **Apply** keeps the draft in the layout. **Cancel** discards it. On narrow screens, expand **Live preview** below the settings.

Card controls are inactive in the preview. The Dashboard Manager provides current entity states and allows selected read requests for states, history, statistics, and calendars. Write requests and service calls from the preview card are blocked. Custom cards that need other data requests may appear incomplete.

When a preview fails in a prerelease, open **Technical details** and select **Copy diagnostics**. You can optionally include the displayed diagnostics in the test report and review them on GitHub before submitting.

### Select, copy and remove cards

Check tiles under **Cards** or use **Select all**. Use Tab and Space to check individual tiles. Sorting preserves the selection. Switching areas clears it.

- **Copy selection** stores an independent snapshot until you copy again. Change destinations and choose **Paste cards**. Use **Paste in tab** if the direct area does not yet exist.
- **Duplicate selection** selects the new copies. **Move selection** asks for a tab and destination. Insufficient space leaves the draft unchanged.
- **Delete selected cards** affects only checked cards. **Delete all cards from room** keeps the room. Under **Tab actions**, **Delete all cards from tab** initially covers direct cards only. Explicitly include rooms if needed and check the total.
- **Undo** and **Redo** apply to a whole operation. Use them before other edits. Save the layout and update the publication separately.

After a single duplication the checkmark and options follow the copy. A batch has no single active card. Choose **Paste cards** twice. One **Undo** removes just the second set and **Redo** restores it.

### Choose a template type

| Template | Contents | Where to start |
|---|---|---|
| Card | Configuration and design as an independent copy | Card options → Save to card library |
| Design | Appearance of compatible cards | Design → Design templates |
| Layout | Tabs, rooms and positions | 02 · Device profiles & templates → Layout templates |

Use **Insert selection** in the library for multiple templates. Copies are independent. Incompatible legacy formats are not converted automatically.

### Update and insert a card template

Choose **Save to card library**. For a matching name (ignoring case and surrounding spaces), **Update** replaces the template with the current configuration and design. Previously inserted cards keep their settings. **Cancel** or Esc leaves the template unchanged. Use another name for a second template.

For more cards, use **Template in tab** or **Saved templates** in the selected room. Check the destination and confirm placement. Each room and the direct tab cards have separate orders. Save the layout after sorting.

Check the target profile and back up your existing layout before applying a layout template.

[Back to contents](#contents)

<a name="position-cards-and-frames"></a>
<a name="placement-geometry-and-templates"></a>

## 8. Position cards freely

### Set spacing for new cards

1. In the layout editor open **01 · Design & grid → Dashboard dimensions / grid**.
2. Set **Grid spacing (pixels)** to **0 px** for edge-to-edge placement or **8** for a small gap. Choose **Apply**.
3. If the tab has its own settings, open **Tab actions → Tab dimensions / grid**. Enable **Apply dashboard settings** or set the spacing for this tab.
4. Insert a card and save the layout. The gap applies when inserting cards. Existing cards stay in place. Padding, rounded corners and shadows inside a card may still be visible at 0 px.

### Move and resize a card

1. Open **Position cards →**. Under **Room**, choose direct tab cards or a room. Use **Fit** for an overview or **100%** for detail. On small touchscreens, switch from **Scroll** to move mode if needed.
2. Drag the card body to move it. **Grid**, **Snap** and **Guides** help align it. Hold Alt/Option to temporarily disable snapping.
3. The right edge (1) is intended for width, the bottom edge (2) for height and the corner (3) for both dimensions.
4. **If both dimensions change together or the card moves**, open **01 · Position, size & frame**. Keep X and Y unchanged, edit only **Width** or **Height** and choose **Apply position and size**. Check both dimensions before saving.

![Handles for width, height and both dimensions](assets/wall-panel-position-steps.svg)

The frame reserves space. A card with its own height or fixed aspect ratio may leave space inside it. **Fit frame automatically** trims the frame around measurable content. Check the result and choose **Back to layout editor**.

Ideal size and frame fit use the available card surface. Automatic placement skips undersized openings. A newly auto-placed card can move once after its first usable late measurement. Manual adjustments take precedence.

### Align, distribute and avoid collisions

1. Select the reference card first, then add cards using Ctrl/Cmd. Open **02 · Arrange, align & distribute**.
2. Choose **Alignment**, **Distribute horizontally** or **Distribute vertically**. **Arrangement and distribution spacing (px)** is separate from grid spacing.
3. Enable **Automatically push neighboring cards while moving** only if neighbors may move aside. An occupied frame can move with its cards. Review the result. If space runs out, reduce the gap, select fewer cards or arrange them manually.

### Phone layout order and layers

For a narrow screen, sort the cards by dragging, using the arrows or entering a number starting at 1. Sorting alone leaves free positions unchanged. Choose one column for a list.

Expand **Card order** under **02 · Arrange, align & distribute**. Choose columns and direction, then **Preview arrangement**. Confirm or cancel the preview. With four cards and two columns, 1 and 2 sit side by side in row order or one above the other in column order. Groups stay together unless dissolved in 02. If space runs out, no partial arrangement is applied. Use **Undo** to restore the previous arrangement.

Under **04 · Layer order**, choose which card appears in front. **Bring to front** raises the selected card without changing spacing or collision checks.

[Back to contents](#contents)

<a name="create-and-style-an-area-frame"></a>
<a name="edit-area-frames"></a>
<a name="area-frame-label"></a>

## 9. Area frames and groups

### Choose a card group or an area frame

To move cards together without a visible frame, select several cards and choose **03 · Card groups → Group selection**. Drag one member to move the group. Each card retains its own size. **Ungroup** separates them again. To add a label and shared background, use **05 · Area frames**.

### Frame selected cards

Open **Position cards → Area frames**. Under **Room**, select a room or **Direct tab cards**.

**(1)** Select a card on the canvas or under **Card selection**. For several cards, use Ctrl/Cmd or touch selection mode.

![1. Weather card selected on the positioning canvas](assets/frame-selection-en.png)

**(2)** Under **New frame**, enter a label and set the border color, background color or transparency, border thickness, corner radius and shadow. Select **Frame selected cards**.

![2. New frame with a label and preset style](assets/frame-options-en.png)

**(3)** The frame uses your settings immediately. It encloses the selection with padding and adds the cards as members.

![3. Weather card with the new labeled frame](assets/frame-created-en.png)

**(4)** Drag the group by its frame handle. The cards retain their relative positions. Return to the layout editor and select **Save layout**.

![4. Frame and weather card after being moved together](assets/frame-moved-en.png)

**(5)** If the frame hits an edge, a navigation bar or a neighboring card, the Dashboard Manager shows a proposed target frame when possible. **Move and frame** moves the group together. **Cancel** discards the proposal. If there is no room, change the selection or make space.

![5. Move-and-frame proposal for a card near the edge](assets/frame-space-en.png)

### Create an empty frame and assign cards

Set the style under **New frame** and select **Add area frame**. The Dashboard Manager looks for an available visible spot. Drag the frame around the cards. **Group cards inside frame** makes fully enclosed cards members. **Existing frame** appears after you create the first frame in that area. There, select a frame and save changes with **Apply area frame**. Use **Fit frame to cards** to restore the padding around the group.

### Change the label and color

Under **05 · Area frames**, before creating a frame or when editing a selected frame, show the label (1), inherit the background (2), set the font size (3) and align the text (4). Turn off inheritance to choose a separate label background. Hiding the label keeps its name in the list. Leave space above the group when showing it again.

![Label on a translucent area frame](assets/frame-caption-en.png)

### Adjust an existing frame

1. Open the positioning canvas for the correct tab or room. Click the frame border, label or a handle to select it.
2. Fully enclose the cards you want to move together and choose **Group cards inside frame**. Repeat this step after adding cards to the group.
3. Fit the frame to its cards to reduce the free space around the group. Distribute cards **horizontally** for a row or **vertically** for a column. Spacing along that axis includes both ends of the frame. Each card is centered across the other axis.
4. Drag the frame into place. Check that grouped cards move with it and that another frame moves aside together with its cards. Use **Undo** to restore the previous arrangement.

When you drag to resize a member card, its area frame grows or shrinks along the visible edges of all its cards. Padding and label space remain intact. If space runs out, the last valid size is retained. **Undo** restores the card and frame together.

**Ungroup area frame** clears all memberships and leaves the empty frame. **Remove area frame** removes the frame while keeping its cards.

[Back to contents](#contents)

<a name="style-a-card-or-frame"></a>

## 10. Design and background images

### Choose a design profile and tab background

Choose **Light** or **Dark** under **01 · Design & grid → Design profile**. Check the preview because individual cards may use their own colors. In **Dashboard appearance**, use the theme color or choose a background color. To override it on one tab, open **Tab actions → Tab appearance** and turn off **Use dashboard background**.

### Upload a background image

> The image path alone does not grant access to a background uploaded through the Dashboard Manager. Home Assistant requires authentication or a valid short-lived signed link. Keep signed links private. Active Home Assistant users who know the image path can retrieve the image even if they cannot see the dashboard. Dashboard permissions do not separately restrict image access. Choose images that everyone on your installation may see. Images from other sources follow the access rules of their respective source.

1. In the chosen appearance dialog, select **Background → Upload image**. Choose PNG, JPEG or WebP up to 10 MiB. Check the preview and optimized size (up to 640 KiB). Alternatively, select **Browse Home Assistant media** or enter an image path.
2. Adjust **Image fit** and **Image position**. **Cover** may crop edges, **Contain** may leave space and **Stretch** can distort the image.
3. Adjust **Image opacity**. Choose **Apply** and **Save layout**. Check the crop on the target device.

### Style the card frame with card-mod

For external cards, select **Customize outer border and container background**. Under **Corner radius**, **Automatic** follows the accessible card surface. **Custom** uses the entered pixel value. **Square corners** sets the radius to zero. If the card surface is inaccessible, the radius applies to the outer Dashboard Manager container.

1. Choose **Design** or **Configure card → Edit design**. Select **Custom design** (1). This example requires card-mod and a supported card. Enable **Custom background**.
2. Enter `#00897B` under **HEX** (2). The RGB fields show 0, 137 and 123. Set transparency (3) to 30%. Text remains opaque.
3. Check the **Live preview** (4) and select **Apply** (5). If you opened the designer from the card editor, confirm the editor too.

![Card-mod color, transparency and live preview](assets/card-mod-en.png)

Panel A shows the color controls. In B, select the custom design (1) and open the preview (2). In C, the hint (1) explains why a shadow disables the action (2). In D, check color (1) and transparency (2) before selecting **Apply** (3).

**Check an existing surface.** For a Dashboard Manager frame, **Preview surface with card-mod** shows whether a transfer is available. If disabled, read the reason beside the button. Keep any custom CSS and continue editing the outer frame. At 80% opacity the preview shows 20% transparency. **Cancel** discards the preview.

If an installed resource is still loading, wait for initialization and choose **Check again** if needed. **Back to outer frame** ends the transfer preview. Panels E to G show the feedback entry and an occupied frame moving aside.

The designer reads identifiable CSS settings when you open a card, including an Appliance TRV. The last declaration of equal priority wins. Declarations with `!important` take priority. Review custom rules in the card editor. Change only the settings you need. Use the named default button to revert one setting. **Reset to defaults** restores the original CSS. Resolve conflicts with manually changed CSS in the card editor first.

For an Appliance TRV, **Font size** also applies to the text in the tiles. Set individual sizes under **Tile labels**, **Tile values** and **Tile units** to override it. **Target temperature** uses a separate setting.

### Set colors by state

Under **State color**, switch the background (1), text (6) and icon (7) independently. Choose the entity (2) and comparison (3). For numbers, enter the threshold (4). Set the background match color (5). Check the change in the preview.

![State color with a sensor threshold](assets/state-en.png)

The match color replaces the background only while the condition holds. Unknown or unavailable states and invalid readings leave the normal background in place. Design templates omit the selected entity binding.

**Text contrast.** Automatic contrast selects black or white on a solid opaque background. Explicit text colors take priority. Transparent backgrounds and gradients keep the previous text color. If the entity value becomes invalid, the base style applies again. Cards can override colors internally.

### Use custom rules and design templates

If the effect is unconfirmed, you can still try basic colors, text, borders, shadows or local CSS and save with **Apply**. Check both the preview and the published dashboard. Energy Cockpit may control its own background. The Dashboard Manager design remains available for the outer frame.

Card-mod is optional. If missing, follow the installation link and check again. Detail controls depend on the card type. For example, enlarge an entity label or the text on a button independently. Use **Default** beside a value to reset it. The advanced section accepts local CSS declarations such as `letter-spacing: 1px;`. Review existing rules in the card editor if a conflict appears. Templates transfer visual settings to compatible cards. Entities and custom CSS stay with each card.

Open **Design templates**, save the style as a template and load it on the target card. Check the preview and select **Apply**.

[Back to contents](#contents)

<a name="dashboard-and-tab-links"></a>
<a name="configure-dashboard-and-room-navigation"></a>

## 11. Navigation and automatic return

### Configure tab navigation and room tabs

Open **01 · Design & grid → Dashboard appearance**. Under **Tab navigation**, choose **Manager tab strip**, a configurable **Navigation bar**, **Individual buttons** or **No tab navigation**. Without navigation, provide another way to reach tabs, such as a link.

![Diagram of dashboard tabs, room tabs and card content](assets/dashboard-navigation-guide-en.svg)

**In the diagram:** (1) dashboard tabs, (2) room tabs for the active dashboard tab, (3) card in the selected room.

1. Open **Navigation** or use **Configure navigation** on the positioning canvas. Set the position of the dashboard tab navigation (1) and check how much room remains for cards on the target device.
2. Create at least two rooms in a tab to try switching between them. Enable the room selector to show the room tab bar (2). When the selector is off, the tab shows cards from all its rooms.
3. Adjust the room tab style. In the preview, switch tabs and then rooms. Check which cards (3) are visible and whether the active selection is clear. Click **Save layout** and update the publication if needed.

![English settings for dashboard tabs and the room tab bar](assets/tab-navigation-en.png)

**In the screenshot:** (1) Select **Navigation bar** under **Tab navigation**. (2) Set **Navigation bar placement**. (3) Turn on **Show room selection (room tabs)**. (4) Choose a **Style** under **Dashboard navigation style**.

![English settings for the room tab style](assets/room-tab-style-en.png)

**In the screenshot:** (1) **Style** and (2) **Text color** for room tabs. Apply the appearance settings.

With **Individual buttons**, each visible tab has its own target. Change the text in **Tab appearance → Tab label in navigation**. Then choose a room on the room bar.

### Copy a tab path and preserve links

In the layout editor, **Tab URL path after publishing** shows the path for the current tab. Choose **Copy path** to copy it. A name already in use may change the proposed path for a new dashboard.

When you publish a dashboard for the first time, its name becomes part of the address. For example, `/rotapfel-my-home/overview?raum=living-room`. The Dashboard Manager adds a number if the path is taken. Published dashboard addresses remain valid after a dashboard rename. To give an existing dashboard a new path, explicitly remove its publication and publish the layout again. Update any bookmarks or card actions that point to the old address.

### Return to Home after inactivity

1. Create a **Living room** in **Home**. Enable room selection.
2. In dashboard appearance enable **Return to the start screen after inactivity**. Choose **2 minutes**, **Start tab → Home** and **Start room → Living room**.
3. Apply, save and update the publication. Switch tabs and wait two minutes. The view returns to Living room. Each interaction restarts the timer in this browser.

With room tabs off, the whole tab remains visible. A hidden start target may still be reachable.

[Back to contents](#contents)

## Part C · Publish and maintain

<a name="preview-navigation-and-publication"></a>

## 12. Preview, save and publish

### Review and save a draft

![Preview](assets/room-preview-en.png)

Open **Preview** and choose the area to preview using (1).

**Test** on the positioning canvas allows real device actions. Exit the test before editing. **Save layout** saves the draft. Update the published view separately.

### Publish for the first time

![From a saved layout to the open dashboard](assets/wall-panel-publish-steps.svg)

1. After **Save layout** (1), return to **Overview** as an administrator. Choose **Publish**.
2. Review access (2). **Administrators only (sidebar visibility)** hides the entry from standard users. Signed-in users may still retrieve the configuration directly. Keep sensitive content out. **All signed-in users** expands access and requires confirmation. Device permissions stay in effect.
3. Confirm publication. Choose **More → Open** (3) and check the dashboard on the target profile. Use **Change publishing mode** to adjust visibility later.

The Manager edits native dashboards it can match by path, Home Assistant ID and Rotapfel ownership marker. It does not adopt unrelated dashboards. Avoid editing the same published dashboard simultaneously in the Manager and in native Home Assistant administration. Home Assistant checks ownership separately from the subsequent native change.

### Update or remove a publication

Choose **Edit layout**, save, then confirm **Update publication** in the overview. Check bookmarks after changing targets. **More → Remove publication** removes the destination of existing links. A loaded view may remain visible. Your layout stays in the manager.

Use your Home Assistant profile to personalize the sidebar and choose a default dashboard where available. These preferences do not change permissions.

[11. Navigation and automatic return](#11-navigation-and-automatic-return)

[Back to contents](#contents)

<a name="backup-and-recovery"></a>

## 13. Back up and restore

![Backup, import and restore workflow](assets/backup-recovery-en.svg)

**In the diagram:** (1) back up the project, (2) select the backup file, (3) import as a copy or restore the selected dashboard.

### Create a backup file

In the overview choose **More → Back up JSON** for one dashboard or **Options → Back up project** (1) for all dashboards including shared templates and the approval list. Keep the downloaded file safe.

A project archive is limited to 8 MiB. Its background images are limited to 4 MiB of raw data across 64 files, with up to 640 KiB and 8 megapixels per image. PNG, JPEG and WebP without animation are supported. If the archive exceeds the limit, back up individual dashboards.

Current Manager backups include the backgrounds uploaded through the Dashboard Manager and used in the exported layout or project. Keep older backups with their corresponding image files. Back up HA entities, external resources, other background files and publication permissions separately. The existing background URL is unsuitable for confidential images. A Manager backup is separate from an HA system backup. Recognizable credential fields cause backup refusal. Review files for secrets before sharing.

### Import a copy

Select **Options → Import Rotapfel backup** and the file (2). Review the suggested name and confirm the copy (3).

**Import** creates an independent copy. Project import adds independent dashboards. If shared settings already exist and differ, the import reports a conflict. Use an empty isolated test instance to avoid replacing existing collections.

### Replace an existing dashboard

**Warning – this replaces the current draft.** Back it up first. On the destination choose **More → Restore dashboard**, then the file (2). Verify the destination before confirming (3).

The previous state is recorded in version history. The managed identity and publication remain until an explicit publication update.

### Return to an earlier version

**The selected version replaces your draft.** Back up the draft first and open **More → Versions**.

Use **Version history** to inspect existing automatic and manual restore points. Confirm the intended version before restoring and review the result before publishing again. Invalid or incompatible backups leave the stored data in place. Retain original files and the HA system backup for older formats and rebuild only supported layouts manually. For a full rollback, use the HA recovery procedure and the HA backup created before updating.

[Back to contents](#contents)

<a name="report-tester-feedback"></a>
<a name="troubleshooting"></a>

## 14. Troubleshooting and feedback

| Symptom | Cause | Remedy |
|---|---|---|
| Resource missing | YAML setup | Add the module listed below. |
| Blank card | Missing type | Check type, path and entity. Load resource and select **Reload**. |
| Frame too large | Late content | Adjust manually after loading. |
| Both axes change | Corner active or edge fails | Enter each size separately and compare the results. |
| Poor fit | No space | Check profile, window, spacing and obstacles. |
| View differs | Old draft or access | Update publication and check with a standard account. |
| Restore fails | File or target wrong | Check the file. Reload and verify the target before confirming. |
| Old version | Cached files | Save draft, restart Home Assistant and reload the page. |

### Missing Rotapfel layout resource

The manager registers the module automatically for UI-managed resources. For YAML management add `/rotapfel_dashboard_manager/rotapfel-canvas-card.js` with `type: module` under `lovelace.resources`.

### Resizing with the edge fails

Record card type, device, input method and zoom. Check the right and bottom edges separately and note which dimensions change. For direct entry see [8. Position cards freely](#8-position-cards-freely).

### Stable – Report a bug

In Stable, choose **Options → Report a bug**. Enter the title, area, description, reproduction steps, expected and actual behavior, and optional remarks. Select **Open bug report on GitHub**, review the transfer, and submit the issue yourself. For long reports use **Copy report**.

### Pre-release – Test changes

In prereleases, open **Options → Test changes** from the dashboard overview. Choose results, add optional remarks and select **Open test report on GitHub**. If GitHub is missing any details, use **Copy report** and paste it into the form. The checklist is saved locally.

Remarks are optional for **Passed**. Explain **Not applicable**.

### Submit a public report

Remarks and error descriptions can span multiple lines. If a long report exceeds the GitHub prefill limit, use **Copy report**, **Export text**, or **Export JSON**. Open the form using the offered link and paste the information into the matching fields.

Opening or copying sends no report. Remove personal details. Your report is submitted and public only when you create the issue on GitHub with your GitHub account.

[Back to contents](#contents)

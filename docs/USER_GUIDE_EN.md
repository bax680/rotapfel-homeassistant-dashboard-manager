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
3. Open **Rotapfel Dashboard Manager** in the sidebar. In the overview, go to **Options → Language**. Choose **Automatic** to follow Home Assistant’s language or select German or English. The manager follows Home Assistant’s light or dark appearance.

### Update an existing installation

Make a full Home Assistant backup first. Install the update through HACS, restart Home Assistant and reload the browser. Keep the existing integration.

If you see a version mismatch warning after updating, save pending layout edits and choose **Options → Reload frontend**. **Report a bug** and **Suggest an improvement** are directly available under **Options**. **Test changes** appears only in pre-releases with a checklist. See [chapter 14](#14-troubleshooting-and-feedback) for help choosing.

[Back to contents](#contents)

<a name="more-editor-controls"></a>

## 2. Finding your way around the manager

A **dashboard** holds a layout for one **device profile**. A **tab** is a page such as Home. It can contain direct cards such as weather and **rooms** such as Kitchen and Bathroom. An **area frame** groups cards within one of these areas without creating a room.

![The three work areas and their purposes](assets/wall-panel-create-steps.svg)

**Columns or tabs?** With enough space, the panels appear side by side and scroll independently. Shortcuts such as **Show selection**, **Show cards** and **Preview and card options** only appear when space is limited. On a wide screen, go straight to the next column.

1. **Overview** (1) – Search or filter under **Dashboards**. **Selection** shows the matching dashboards as cards or a table. Choose **Edit layout** there. **Options** shows the language setting and all tools without an extra click. On a phone, choose the **Options** tab.

   The overview uses the space beside the Home Assistant sidebar. Each of the three panels scrolls independently. The result count and **+ Create dashboard** stay at the bottom. When space is limited, switch between tabs without losing your input. Use the arrow keys to move between tabs. Escape closes an expanded section or returns focus to the active tab or heading.
2. **Layout editor** (2) – Select a tab and area under **Tabs and rooms** on the left. Choose a card under **Cards** in the middle and check **Preview** on the right. In **Configure card**, use **Home Assistant** for the card’s own settings, **Rotapfel** for styling and **Preview** to see changes as you work.
3. **Positioning canvas** (3) – Choose **Tabs and rooms → Open positioning canvas** to set size and position. On a phone, you can also use the button at the top of **Cards**. **Back to layout editor** returns to the draft. Choose **Save layout** there.

**Short on space?** Use the tabs with the same labels while editing. They switch between tools without changing your dashboard tab. Expand only the details you need. The status at the bottom of the layout tells you if you have unsaved changes. The Home Assistant sidebar remains accessible beside the manager unless hidden by your preferences or kiosk mode.

Enable **Show tab and room thumbnails** to compare layouts in other rooms without moving cards. Thumbnails show outlines and titles. Only the active preview shows the actual cards.

[Back to contents](#contents)

<a name="walkthrough--from-wall-panel-draft-to-publication"></a>
<a name="2-create-a-dashboard"></a>
<a name="3-add-your-first-card"></a>
<a name="4-position-the-card"></a>
<a name="5-save-and-publish"></a>

## 3. My first dashboard

After [setup](#1-installation-and-setup), start in the empty overview. For “My home” you need an existing temperature sensor.

### Create a dashboard

Choose **+ Create dashboard** at the bottom. Enter **My home** and choose a **Default device profile** such as **Fire HD**. Check the preview and choose **Save**. Under **Selection**, choose **Edit layout** for **My home**.

### Add your first card

1. Under **Tabs and rooms**, choose **+ Tab** and call the page **Home**. Choose **Tab actions → + Card in tab**. You don’t need a room for this.
2. Search for **Sensor**, select the built-in Sensor card and choose **Add card**.
3. Under **Home Assistant**, select the temperature sensor and call the card “Living room”. Under **Rotapfel**, enter “Living room temperature” as the **Name in layout manager**.
4. Check the reading under **Preview**, for example 21.5 °C. Choose **Apply**. Look for the name you gave the card in the manager under **Direct tab cards**.

### Position the card

Under **Tabs and rooms**, choose **Open positioning canvas** just after **Template in tab**. On a phone, you can also find this action above the first card under **Cards**. On the canvas, tap **Scroll** under **Navigation** to enable moving on your phone, then tap outside the menu to close it. Drag the card into place. Drag its bottom right corner until the name and reading are easy to see. Choose **Back to layout editor**.

### Save and publish

Choose **Save layout**. Wait for **No pending changes** at the bottom. Choose **← Overview**, then **Publish** for **My home**. Check **Access**: a direct link may still work even when the sidebar entry is hidden. Confirm with **Publish**. Choose **More → Open** to view the dashboard.

Your sensor is now visible on the new Home Assistant dashboard. For later changes see [12. Preview, save and publish](#12-preview-save-and-publish).

[Back to contents](#contents)

## Part B · Create and edit dashboards

<a name="dashboards-profiles-and-cards"></a>

## 4. Manage dashboards and device profiles

### Create or rename a dashboard

1. Choose **+ Create dashboard**. Compare the orientation of the device profiles in the preview and choose one for your screen. Enter a distinctive name and choose **Save**. To find it in a long list, search by name or device under **Dashboards** and switch to **Selection**.
2. On the tile choose **More → Rename Dashboard** and confirm the new name. The device type stays the same.

### Set the canvas size

Under **Tabs and rooms**, open **01 · Design & grid → Dashboard dimensions / grid**. Choose **Fixed pixel dimensions** if you know the width and height and want to enlarge the preview, or **Responsive** for a flexible canvas. A wide fixed canvas can scroll horizontally. Select **Apply** and **Save layout**.

### Use the same layout on a second device

1. From **Overview**, choose **More → Duplicate** on the source dashboard, name the copy and select a target profile such as **iPhone**.
2. Review any cards or frames that extend beyond the target canvas. Open the copy with **Edit layout** and arrange the elements for the second device.
3. To copy colors later, open **Import colors from another profile** in the copy and choose the source layout. Check the background, navigation and colors of matched tabs and frames. Card positions and settings are preserved.

### Delete a dashboard

**Warning:** Before deleting, back up your draft as described in [chapter 13](#13-back-up-and-restore). Check the name and device. Remove an active publication first as described in [chapter 12](#12-preview-save-and-publish). Then select **More → Delete dashboard permanently** and confirm only after checking the target.

[Back to contents](#contents)

<a name="import-an-existing-home-assistant-dashboard"></a>

## 5. Import existing dashboards

In the overview, choose **Options → Import HA dashboard** to create an independent copy. For a Rotapfel backup, see [chapter 13](#13-back-up-and-restore). To transfer just the appearance of a card, open [the card editor](#7-cards-and-templates) instead.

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

Open **Edit layout → Tabs and rooms**. Select a tab, then a room or **Direct tab cards** under **Areas**. Choose **Show cards** to switch to the corresponding card list. Check the heading before inserting anything.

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

For a new card, choose **+ Add card** in the room or **Tab actions → + Card in tab**. Built-in cards are available directly. Labels and placeholders help you plan the layout.

**Missing a custom card?** Follow its installation instructions, for example through HACS. Check **Settings → Dashboards → Resources** in Home Assistant, then enable the card type under **Options → Custom card resources** in the manager. Deselecting it does not uninstall it or remove saved cards or templates.

**Editing an existing card:** On a wide screen, expand **Card options** under **Preview** on the right. When space is limited, use the route below. When you switch tabs and come back, you can continue typing in the field you last used.

Select the card under **Cards** and open **Preview and card options → Configure card**. On a phone, switch between three tabs:

1. **Home Assistant** – Choose the entity and display name in the original editor for the built-in or custom card. If there is no visual editor, use the **YAML / JSON** text view. Extra settings that the visual editor omits are preserved. Remove them in the text view if necessary. Switching views may discard comments and formatting.
2. **Rotapfel** – Enter a distinctive **Name in layout manager** for the card list. This does not change the name displayed on the card. Under **Styling**, keep the default or adjust the frame and colors. For supported cards, use [card-mod](#10-design-and-background-images) to style the card surface.
3. **Preview** – Expand **Live preview** to check the card against the dotted grid. You’ll also find **Design templates** and **Design backup and import** here.

### Live preview while editing

The preview shows card and design changes together. It is passive: you can read values but cannot control devices. Some custom cards may show incomplete data. If an entry is invalid, the last valid preview stays visible. Correct the entry using the line and column numbers if shown.

Choose **Apply** once to transfer the changes to the layout or **Cancel** to discard them. Then choose **Save layout** to save your draft.

If the preview fails and **Technical details** are available, choose **Copy diagnostics**. You can optionally include these preview diagnostics in a bug report or test report independently of session history. [How to review the details](#14-troubleshooting-and-feedback).

### Select, copy and remove cards

Under **Cards**, expand **Multiple selection and actions**. Check individual tiles or use **Select all**. Use Tab and Space to check individual tiles. Sorting preserves the selection. Switching areas clears it.

- **Copy selection** stores an independent snapshot until you copy again. Change destinations and choose **Paste cards**. Use **Paste in tab** if the direct area does not yet exist.
- **Duplicate selection** selects the new copies. **Move selection** asks for a tab and destination. Insufficient space leaves the draft unchanged.
- **Delete selected cards** affects only checked cards. **Delete all cards from room** keeps the room. Under **Tab actions**, **Delete all cards from tab** initially covers direct cards only. Explicitly include rooms if needed and check the total.
- **Undo** and **Redo** apply to a whole operation. Use them before other edits. Save the layout and update the publication separately.

After a single duplication the checkmark and options follow the copy. A batch has no single active card. Choose **Paste cards** twice. One **Undo** removes just the second set and **Redo** restores it.

### Choose a template type

| Template | Contents | Where to start |
|---|---|---|
| Card | Configuration and design as an independent copy | Card options → Save to card library |
| Design | Appearance of compatible cards | Preview → Design templates |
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

Select the area under **Tabs and rooms**. **Open positioning canvas** sits between **Template in tab** and **01 · Design & grid**. On a phone, the same action also appears at the top of **Cards**. Both routes open the same canvas for the active area with the same card selection.

Use **Card options** alongside the canvas for selection, zoom and exact dimensions. On small screens, find these controls under **Navigation**. On a phone, the number of selected cards appears immediately after **Back to layout editor**. It moves to the next line if space is tight.

### Set spacing for new cards

1. In the layout editor open **01 · Design & grid → Dashboard dimensions / grid**.
2. Set **Grid spacing (pixels)** to **0 px** for edge-to-edge placement or **8** for a small gap. Choose **Apply**.
3. If the tab has its own settings, open **Tab actions → Tab dimensions / grid**. Enable **Apply dashboard settings** or set the spacing for this tab.
4. Insert a card and save the layout. The gap applies when inserting cards. Existing cards stay in place. Padding, rounded corners and shadows inside a card may still be visible at 0 px.

### Move and resize a card

1. Choose **Open positioning canvas**. Under **Room**, choose direct tab cards or a room. Use **Fit** for an overview or **100%** for detail. On small touchscreens, switch from **Scroll** to move mode if needed.
2. Drag the card body to move it. **Grid**, **Snap** and **Guides** help align it. Hold Alt/Option to temporarily disable snapping.
3. The right edge (1) is intended for width, the bottom edge (2) for height and the corner (3) for both dimensions.
4. **If both dimensions change together or the card moves**, open **01 · Position, size & frame**. Keep X and Y unchanged, edit only **Width** or **Height** and choose **Apply position and size**. Check both dimensions before saving.

![Handles for width, height and both dimensions](assets/wall-panel-position-steps.svg)

The frame reserves space. A card with its own height or fixed aspect ratio may leave space inside it. **Fit frame automatically** trims the frame around measurable content. Check the result and choose **Back to layout editor**.

Wait for slow cards to finish loading. An automatically placed card may move once more when its content appears. Choose **Ideal size – selection** to use the profile width and fit the height to the content. Check the gaps and adjust the position by hand if needed.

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

![Lighting frame around the living room light and reading light](assets/area-frame-guide-en.svg)

**In the diagram:** The label sits at the top (1), the frame corner is at the bottom right (2) and a gap separates the cards (3).

1. Choose **Open positioning canvas**. Under **Room**, select a room or **Direct tab cards**. Select the living room light and reading light on the canvas using Ctrl/Cmd or **Select cards** on a touchscreen.
2. Expand **05 · Area frames** under **Card options**. Under **New frame**, enter “Lighting” as the label. Choose border and background colors, transparency, border thickness, corner radius and shadow.
3. Choose **Frame selected cards**. The frame encloses the cards with padding. If an edge, bar or neighboring card is in the way, review the suggested position. Choose **Move and frame** or **Cancel**. If no position is available, make space first.
4. Drag the group by its frame handle. The cards should keep their distance from each other. Return to the layout editor and choose **Save layout**.

### Create an empty frame and assign cards

Set the style under **New frame** and select **Add area frame**. The Dashboard Manager looks for an available visible spot. Drag the frame around the cards. **Group cards inside frame** makes fully enclosed cards members. **Existing frame** appears after you create the first frame in that area. There, select a frame and save changes with **Apply area frame**. Use **Fit frame to cards** to restore the padding around the group.

### Change the label and color

Under **05 · Area frames**, before creating a frame or when editing a selected frame, show the label, inherit the background, set the font size and align the text. Turn off inheritance to choose a separate label background. Hiding the label keeps its name in the list. Leave space above the group when showing it again.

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

The manager follows Home Assistant’s appearance. For the dashboard itself, choose **Light** or **Dark** under **01 · Design & grid → Design profile**. Check the preview because individual cards may use their own colors. In **Dashboard appearance**, use the theme color or choose a background color. To override it on one tab, open **Tab actions → Tab appearance** and turn off **Use dashboard background**.

### Upload a background image

> The image path alone does not grant access to a background uploaded through the Dashboard Manager. Home Assistant requires authentication or a valid short-lived signed link. Keep signed links private. Active Home Assistant users who know the image path can retrieve the image even if they cannot see the dashboard. Dashboard permissions do not separately restrict image access. Choose images that everyone on your installation may see. Images from other sources follow the access rules of their respective source.

1. In the chosen appearance dialog, select **Background → Upload image**. Choose PNG, JPEG or WebP up to 10 MiB. Check the preview and optimized size (up to 640 KiB). Alternatively, select **Browse Home Assistant media** or enter an image path.
2. Adjust **Image fit** and **Image position**. **Cover** may crop edges, **Contain** may leave space and **Stretch** can distort the image.
3. Adjust **Image opacity**. Choose **Apply** and **Save layout**. Check the crop on the target device.

### Style the card frame with card-mod

Open **Configure card → Rotapfel** and choose **Custom design** under **Styling**. To adjust the frame, expand **Outer frame and colors** or **Border and effects**. Under **Corner radius**, **Automatic** follows the card’s shape where possible. Choose **Custom** to enter a value or **Square corners** to remove rounding. On some custom cards only the outer frame changes.

To style the surface of a supported card with card-mod:

1. Choose **Try the card surface instead of the outer frame** if offered. Enable **Custom background**.
2. Select a strong turquoise and set transparency to 30%. Text remains opaque.
3. Check readability in the **Live preview** and choose **Apply**.

**Check an existing surface.** For a Dashboard Manager frame, **Preview surface with card-mod** shows whether a transfer is available. If disabled, read the reason beside the button. Keep your settings and continue styling the outer frame if needed. At 80% opacity the preview shows 20% transparency. **Back to outer frame** ends the comparison. **Cancel** discards your card edits.

After installing card-mod, wait for it to load and choose **Check again** if needed. Review existing settings before changing them. Choose **Default** beside a value to reset just that setting or **Reset to defaults** to restore the original appearance.

For an Appliance TRV, **Font size** also applies to the text in the tiles. Set individual sizes under **Tile labels**, **Tile values** and **Tile units** to override it. **Target temperature** uses a separate setting.

### Set colors by state

Expand **State color**. Choose the entity and comparison. For numbers, enter a threshold. Set a match color for the background, text or icon separately. For example, choose an orange background for temperatures above 25 °C. Check the result in the preview.

The match color replaces the background only while the condition holds. Unknown or unavailable states and invalid readings leave the normal background in place. Design templates omit the selected entity binding.

**Text contrast.** Automatic contrast selects black or white on a solid opaque background. Explicit text colors take priority. Transparent backgrounds and gradients keep the previous text color. If the entity value becomes invalid, the base style applies again. Cards can override colors internally.

### Reuse a design

Card-mod is optional. The available controls depend on the card type. If the card sets its own background, you can still style its outer frame. Compare the preview with the published dashboard.

- **As a template:** In the card editor, choose **Preview → Design templates → Save as template**. On the destination card, select the template and choose **Load template**.
- **As a file:** Expand **Design backup and import**. Choose **Save design to file**. On the destination card, choose the saved file under **Import design**.

Both methods transfer appearance and display options to compatible cards. The entity, size and position stay the same. Conditions and custom rules are not transferred. Review the draft, choose **Apply**, then **Save layout**.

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

Choose a **Style** under **Dashboard navigation style**. Set the **Style** and **Text color** for room tabs separately. Apply the settings and check long labels on a narrow screen. These bars belong to the dashboard, not to the manager’s editing tabs.

With **Individual buttons**, each visible tab has its own target. Change the text in **Tab appearance → Tab label in navigation**. Then choose a room on the room bar.

### Copy a tab path and preserve links

Under **Tabs and rooms**, expand **Tab path**. **Tab URL path after publishing** shows the address for the current tab. Choose **Copy path** to copy it. A name already in use may change the proposed path for a new dashboard.

When you publish a dashboard for the first time, its name becomes part of the address. The Dashboard Manager adds a number if the path is taken. Published dashboard addresses remain valid after a dashboard rename. To give an existing dashboard a new path, explicitly remove its publication and publish the layout again. Update any bookmarks or card actions that point to the old address.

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

Select the area under **Tabs and rooms** and open **Preview**. With a fixed canvas, choose **Enlarge preview**. Check spacing, navigation and labels. Choose **Back to editing** or press Esc to return. The passive live preview in the card editor is for viewing only.

**Test** on the positioning canvas allows real device actions. Exit the test before editing. **Save layout** saves the draft. Update the published view separately.

### Publish for the first time

![From a saved layout to the open dashboard](assets/wall-panel-publish-steps.svg)

1. After **Save layout** (1), return to **Overview** as an administrator. Choose **Publish**.
2. Review access (2). **Administrators only (sidebar visibility)** hides the entry from standard users. Signed-in users may still retrieve the configuration directly. Keep sensitive content out. **All signed-in users** expands access and requires confirmation. Device permissions stay in effect.
3. Confirm publication. Choose **More → Open** (3) and check the dashboard on the target profile. Use **Change publishing mode** to adjust visibility later.

Avoid editing the same dashboard simultaneously in the manager and Home Assistant. If the overview shows **Check link**, inspect the existing dashboard first. **Publish copy** creates a separate publication instead of overwriting another dashboard.

### Update or remove a publication

Choose **Edit layout**, save, then confirm **Update publication** in the overview. Check bookmarks after changing targets. **More → Remove publication** removes the destination of existing links. A loaded view may remain visible. Your layout stays in the manager.

Use your Home Assistant profile to personalize the sidebar and choose a default dashboard where available. These preferences do not change permissions.

[11. Navigation and automatic return](#11-navigation-and-automatic-return)

[Back to contents](#contents)

<a name="backup-and-recovery"></a>

## 13. Back up and restore

![Backup, import and restore workflow](assets/backup-recovery-en.svg)

**In the diagram:** (1) create a backup, here for the project, (2) select a file, (3) import a copy or restore a dashboard. Only a single-dashboard backup can replace an existing dashboard. Always import a project backup as a copy.

### Create a backup file

In the overview choose **More → Back up JSON** for one dashboard or **Options → Back up project** (1) for all dashboards including shared templates and the approval list. Keep the downloaded file safe.

A project archive is limited to 8 MiB. Its background images are limited to 4 MiB of raw data across 64 files, with up to 640 KiB and 8 megapixels per image. PNG, JPEG and WebP without animation are supported. If the archive exceeds the limit, back up individual dashboards.

Current Manager backups include the backgrounds uploaded through the Dashboard Manager and used in the exported layout or project. Keep older backups with their corresponding image files. Back up HA entities, external resources, other background files and publication permissions separately. The existing background URL is unsuitable for confidential images. A Manager backup is separate from an HA system backup. Recognizable credential fields cause backup refusal. Review files for secrets before sharing.

### Import a copy

Select **Options → Import Rotapfel backup** and the file (2). Review the suggested name and confirm the copy (3).

**Import** creates an independent copy. Project import adds independent dashboards. If shared settings already exist and differ, the import reports a conflict. Use an empty isolated test instance to avoid replacing existing collections.

### Replace an existing dashboard

**Warning – this replaces the current draft.** Back it up first. On the destination choose **More → Restore dashboard**, then the file (2). Verify the destination before confirming (3).

To replace a dashboard, use a single-dashboard backup with the same device profile. If the profile differs, import it as a copy. Use project backups for import and design files only in the [card editor](#10-design-and-background-images).

Find the previous draft in version history. Review the restored draft under **Edit layout → Preview**. The published dashboard changes only when you choose **Update publication**.

### Return to an earlier version

**The selected version replaces your draft.** Back up the draft first and open **More → Versions**.

Use **Version history** to inspect existing automatic and manual restore points. Confirm the intended version before restoring and review the result before publishing again. Invalid or incompatible backups leave the stored data in place. Retain original files and the HA system backup for older formats and rebuild only supported layouts manually. For a full rollback, use the HA recovery procedure and the HA backup created before updating.

[Back to contents](#contents)

<a name="report-tester-feedback"></a>
<a name="troubleshooting"></a>

## 14. Troubleshooting and feedback

| Symptom | Cause | Remedy |
|---|---|---|
| Resource missing | Card not yet available | Check installation and approval, then reload. |
| Blank card | Missing type | Check type, path and entity. Load resource and select **Reload**. |
| Frame too large | Late content | Adjust manually after loading. |
| Both axes change | Corner active or edge fails | Enter each size separately and compare the results. |
| Poor fit | No space | Check profile, window, spacing and obstacles. |
| View differs | Old draft or access | Update publication and check with a standard account. |
| Restore fails | File or target wrong | Check the file and device profile. Reload and verify the target before confirming. |
| Old version | Cached files | Save draft, restart Home Assistant and reload the page. |

### Missing Rotapfel layout resource

Save pending edits and choose **Options → Reload frontend** in the overview. Check **Settings → Dashboards → Resources** in Home Assistant. If you cannot manage the list there, ask your administrator to check the Rotapfel resource. If only one custom card is missing, also check [the card selection](#7-cards-and-templates).

### Resizing with the edge fails

Record card type, device, input method and zoom. Check the right and bottom edges separately and note which dimensions change. For direct entry see [8. Position cards freely](#8-position-cards-freely).

### Report a bug

In the overview, choose **Options → Report a bug** even if **Test changes** appears next to it. On narrow screens, switch between **Area**, **Report** and **Preview**.

1. **Classification** on the left: **Affected area**, **Type of problem**, **Affected action** and **Exact location** are optional. For **Action does not respond**, the action list opens automatically. Otherwise expand **Affected action** yourself.
2. Start with either the area or the action. Without an area, actions are grouped by area. Selecting an area narrows the list to relevant actions, including gestures and actions that only appear after a selection. Changing the area clears an incompatible action. Choose **Other** or **Not sure** and describe the location in your own words if needed.
3. **Bug description** in the middle: Give a short title. Describe the steps to reproduce, the expected behavior and the actual behavior. Add a description and remarks if useful. Example: “I select Home and then Rename tab. I expect a name field, but the card list stays on screen unchanged.”
4. Choose **Review report**. Read the **Public preview** on the right, including the version information. Check what you want to share before choosing **Open bug report on GitHub**.

### Review session diagnostics

Under **Preview → Session diagnostics**, review the history recorded since you opened the manager. It stays in memory only and holds at most **100 events from the last 15 minutes**. Older entries drop out. Fixed codes show the area, action, trigger, start and result, with time relative to opening the manager. “delivered” means dispatched only; “open” means no result yet. History excludes identifiers, IP addresses, your input, card content, credentials and original error messages.

- **Save as file** downloads the displayed history as a local text file. This does not share it.
- **Clear** empties the history. Turn off **Record history** to clear it and stop recording. Closing or reloading the manager, switching users or signing out also clears it. Closing just the report window does not end the session.
- **Include the displayed excerpt in the public bug report** starts off for every report. Only if you check it will the exact, fixed excerpt shown appear in the report. Uncheck it before handing off the report to remove it. Check the preview again if entries expire.
- If **Preview diagnostics** for a card are available, you can select or deselect them separately. Neither diagnostics nor your consent are saved in the draft. Withdrawing consent does not change previously opened GitHub forms, copies or files. Create new ones if necessary.

### Suggest an improvement

In the overview, choose **Options → Suggest an improvement**. On small screens, the tabs are **Area**, **Suggestion** and **Preview**.

1. On the left, you can select the area, **Type of suggestion** and relevant action and describe the exact location.
2. In the middle, only **Title** and **Requested change** are required. **Current workflow**, **Benefit** and **Example** help with evaluation. Example: “Switch rooms faster” – “Show the two most recently opened rooms at the top so I don’t have to search each time I compare them.”
3. Choose **Review suggestion** and check the **Public preview** on the right. Suggestions include only your entries, no diagnostics. Choose **Open suggestion on GitHub** for the separate ideas form. We decide together based on feasibility and effort. Nothing is implemented automatically.

### Pre-release – Test changes

If your pre-release offers a checklist, choose **Options → Test changes**. Compare each result with the expected outcome. For **Failed**, describe what differed. Remarks are optional for **Passed**. Give a reason for **Not applicable** if offered. The checklist is saved locally.

The test report does not include session history. If preview diagnostics are offered, you may include them. Review the report using **Copy report**, then choose **Open test report on GitHub**.

### Submit a public report

Each of the three forms has its own local draft. **Reset draft** deletes only the current draft after confirmation. After switching languages or reopening an older draft, check your selections and written text.

1. Remove personal details and secrets from your text and attachments before opening GitHub. **Copy report** or **Copy suggestion**, **Export text** and **Export JSON** include any details you have agreed to share. If copying fails, copy the selected text manually.
2. When you open the form, GitHub receives the details to fill it in. If the browser blocks the window, choose **Open GitHub manually**. Check the fields again after signing in.
3. If the link would exceed **6000 characters**, the text is not shortened. Save the complete text, choose **Open form without report fields** and paste the details into the matching fields. Add each missing item only once.

Nothing is submitted automatically. Your report or suggestion becomes public only when you submit the form yourself with your GitHub account.

[Back to contents](#contents)

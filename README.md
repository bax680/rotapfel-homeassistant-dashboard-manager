# Rotapfel Dashboard Control Manager

[![Buy Me a Coffee](docs/assets/buy-me-a-coffee.png)](https://buymeacoffee.com/bax680)

The quick guide starts in German. Scroll down for the English version.

## Deutsch

[Ausführliche Benutzeranleitung](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/blob/main/docs/USER_GUIDE_DE.md)

Mit dem Dashboard Manager erstellst du ein Home-Assistant-Dashboard, auf dem du Karten frei platzierst. In diesem Beispiel legst du das Layout **Wandpanel** mit einem Tab, einem Raum und einer Lichtkarte an.

### 1. Installieren und öffnen

Du benötigst Home Assistant Core **2026.11.3 oder neuer**, HACS und ein Administratorkonto. Installiere **Rotapfel Dashboard Control Manager** über HACS und starte Home Assistant neu. Füge die Integration unter **Einstellungen → Geräte & Dienste** hinzu und öffne **Rotapfel Control** in der Seitenleiste.

### 2. Layout anlegen

1. Klicke in der **Dashboard-Verwaltung** auf **+ Dashboard erstellen** und gib unter **Dashboard-Name** den Namen **Wandpanel** ein.
2. Wähle unter **Standard-Geräteprofil** zum Beispiel **Fire HD** und klicke auf **Speichern**. Du wählst pro Layout genau ein Geräteprofil. Für ein weiteres Gerät duplizierst du das Layout und wählst das Zielprofil.

   ![Dialog Dashboard erstellen mit dem Namen Wandpanel und dem Geräteprofil Fire HD](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-create-steps.svg)

   **Im Bild:** (1) **Dashboard-Name**, (2) **Standard-Geräteprofil**, (3) **Speichern**.

   *Wandpanel mit dem Geräteprofil Fire HD anlegen.*

3. Öffne das Layout über **Layout bearbeiten**. Wähle **Dashboard-Maße / Raster** und dann im Dialog **Dashboard-Abmessungen** den **Layoutmodus**. **Variabel** passt die Arbeitsfläche an die Ansicht an. Wähle für dieses Beispiel **Feste Pixelgröße**, trage Breite und Höhe in CSS-Pixeln ein und klicke auf **Übernehmen**. Die manuelle Positionierungsfläche setzt die feste Pixelgröße voraus.
4. Lege mit **+ Tab** den Tab **Zuhause** an. Klicke auf **+ Raum** und nenne den Raum **Wohnzimmer**. Mit **+ Karte im Tab** kannst du alternativ Karten direkt im Tab ablegen.

### 3. Karten einfügen und anordnen

1. Klappe **Wohnzimmer** auf, klicke auf **+ Karte hinzufügen** und wähle eine passende Lichtkarte. Stelle im Karteneditor die Wohnzimmer-Entität ein. Kartenkonfigurationen lassen sich auch als YAML oder JSON bearbeiten.
2. Klicke im Tab auf **Positionierungsfläche öffnen** und wähle **Wohnzimmer** im Feld **Raum**. Wähle die Karte in der Fläche oder unter **Kartenauswahl**. Ziehe sie an ihren Platz und ändere ihre Größe am Rand oder an der Ecke. Unter **Position, Größe & Rahmen** kannst du Maße direkt eingeben und mit **Position und Größe übernehmen** anwenden. **Ideale Größe – Auswahl** passt die ausgewählte Kartengröße an den Inhalt an.

   ![Positionierungsfläche mit zwei Beispielkarten im Wohnzimmer und geöffneter Kartenauswahl](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-position-steps.svg)

   **Im Bild:** (1) Raum wählen, (2) Karte am Rahmen verschieben, (3) Kartengröße am Eckgriff ändern, (4) Position und Maße einstellen, (5) **Position und Größe übernehmen**.

   *Karten im Raum Wohnzimmer auswählen und positionieren.*

3. Öffne bei Bedarf **Bereichsrahmen** und klicke auf **Rahmen hinzufügen**. Alternativ wählst du mit **Karten auswählen** eine oder mehrere Karten aus und klickst unter **Bereichsrahmen** auf **Rahmen um ausgewählte Karten**. Der Manager gruppiert die Auswahl automatisch und behält die Kartenpositionen bei. Lass oben Platz für die Beschriftung und rundherum Platz für den Rahmen. Stelle Beschriftung, Rahmenfarbe, Linienstärke, Eckenradius, Schatten und Hintergrundfarbe ein und klicke auf **Rahmen übernehmen**. **Karten im Rahmen gruppieren** nimmt vollständig umschlossene Karten beim Verschieben des Rahmens mit. Schließe die Fläche über **Zurück zum Layout-Editor**.

### 4. Gestaltung einstellen

Unter **Dashboard-Darstellung** stellst du den Hintergrund und die Navigation ein. Unter **Tab-Darstellung** kannst du die Beschriftung und den Hintergrund des ausgewählten Tabs anpassen. Prüfe den Kontrast und die Anordnung in der Vorschau des Zielprofils.

### 5. Speichern und veröffentlichen

1. Klicke auf **Layout speichern** und wechsle über **Übersicht** zurück zur Dashboard-Verwaltung.
2. Klicke bei **Wandpanel** auf **Veröffentlichen**. Wähle im Dialog **Dashboard veröffentlichen** unter **Zugriff** die gewünschte Sichtbarkeit, etwa **Alle angemeldeten Benutzer**. Bestätige mit **Veröffentlichen**.

   ![Dialog Dashboard veröffentlichen für Wandpanel mit Alle angemeldeten Benutzer als Zugriff](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-publish-steps.svg)

   **Im Bild:** (1) **Zugriff** wählen, (2) **Veröffentlichen**.

   *Sichtbarkeit für das veröffentlichte Wandpanel auswählen.*

3. Öffne das veröffentlichte Dashboard über **Mehr → Öffnen** oder die Home-Assistant-Seitenleiste. Wechsle zu **Zuhause → Wohnzimmer** und bediene die Lichtkarte.
4. Für spätere Änderungen klicke in der Dashboard-Verwaltung auf **Layout bearbeiten**, danach auf **Layout speichern**. Kehre zur **Übersicht** zurück, klicke beim selben Dashboard auf **Veröffentlichung aktualisieren** und bestätige.

Wenn du den Namen ändern möchtest, wähle in der Übersicht **Dashboard umbenennen** und bestätige mit **Speichern**.

### Weitere Funktionen

- **Bestehendes HA-Dashboard übernehmen:** Wähle **Optionen → HA-Dashboard importieren**, um Panel oder Masonry aus Home Assistant auszuwählen oder vollständige Lovelace-YAML einzufügen. Prüfe die Anordnung für das Zielprofil und speichere eine eigenständige Kopie. Prüfe den vorgeschlagenen Quellpfad für interne Links. Bei mehreren möglichen Pfaden wähle den ursprünglichen Dashboard-Pfad und öffne die Vorschau erneut. Für `kiosk_mode` und `swipe_nav` müssen die jeweiligen Erweiterungen installiert sein.
- **Hintergrundbild hochladen** – Wähle PNG, JPEG oder WebP bis 10 MiB. Prüfe Bild und Zielgröße in der Vorschau und klicke auf **Übernehmen**. Der Manager optimiert große Bilder auf höchstens 640 KiB.
- **Kopie wiederherstellen** – Bei identischen Namen schlägt der Manager einen freien Namen vor. Du kannst ihn vor dem Import ändern.
- **Weiteres Gerät:** Dupliziere das Layout mit einem Zielprofil, etwa **iPhone**. Prüfe gemeldete Überstände und ordne die Kopie bei Bedarf neu an.
- **Farben übernehmen:** Wähle im Ziellayout **Farbeinstellungen aus anderem Profil übernehmen**. Dashboard- und Navigationsfarben sowie die Farben eindeutig zugeordneter Tabs und Rahmen werden einmalig übernommen. Kartenpositionen und Karteneinstellungen bleiben erhalten.
- **Sichern und wiederherstellen:** Verwende **Optionen → Projekt sichern** oder die Sicherung im Dashboard-Menü. Frühere Entwürfe findest du im Versionsverlauf.
- **Zugriff:** Die Administrator-Option steuert die Sichtbarkeit in der Home-Assistant-Seitenleiste. Die native Dashboard-Konfiguration kann für andere angemeldete Benutzer weiterhin abrufbar sein. Entitätsberechtigungen gelten separat. Rotapfel-Uploads verwenden angemeldeten Zugriff oder kurzzeitig signierte Links. Verwende für Hintergrundbilder nur unkritische Inhalte.

[Tester-Feedback melden](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=tester-feedback.yml)

## English

[Full user guide](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/blob/main/docs/USER_GUIDE_EN.md)

Use Dashboard Manager to build a Home Assistant dashboard with freely positioned cards. This example creates a **Wall panel** layout with a tab, a room and a light card.

### 1. Install and open

You need Home Assistant Core **2026.11.3 or later**, HACS and an administrator account. Install **Rotapfel Dashboard Control Manager** through HACS and restart Home Assistant. Add the integration under **Settings → Devices & services**, then open **Rotapfel Control** from the sidebar.

### 2. Create the layout

1. In **Dashboard management**, click **+ Create dashboard** and enter **Wall panel** under **Dashboard name**.
2. Under **Default device profile**, choose **Fire HD** and click **Save**. Choose one device profile per layout. For another device, duplicate the layout and choose the target profile.

   ![Create dashboard dialog showing the Wall panel name and Fire HD device profile](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-create-en.png)

   **In the image:** (1) **Dashboard name**, (2) **Default device profile**, (3) **Save**.

   *Creating the Wall panel layout with the Fire HD profile.*

3. Open the layout with **Edit layout**. Choose **Dashboard dimensions / grid**, then set the **Layout mode** in **Dashboard dimensions**. **Responsive** adapts the canvas to the view. For this example, choose **Fixed pixel dimensions**, enter the width and height in CSS pixels, and click **Apply**. The manual positioning canvas requires fixed pixel dimensions.
4. Add a **Home** tab with **+ Tab**. Click **+ Room** and name it **Living room**. To add cards directly to the tab, use **+ Card in tab**.

### 3. Add and arrange cards

1. Expand **Living room**, click **+ Add card**, and choose a light card. Set the living room light entity in the card editor. You can also edit card configuration as YAML or JSON.
2. Click **Open positioning canvas** in the tab and choose **Living room** under **Room**. Select the card on the canvas or under **Card selection**. Drag it into place and resize it from an edge or corner. Use **Position, size & frame** to enter dimensions directly and click **Apply position and size**. **Ideal size – selection** adjusts the selected card size to its content.

   ![Positioning canvas showing two living room example cards and the card selection panel](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-position-en.png)

   **In the image:** (1) select a room, (2) move the card by its frame, (3) resize it with the corner handle, (4) enter its position and size, (5) **Apply position and size**.

   *Selecting and positioning cards in the living room.*

3. To add a labeled frame, open **Area frames** and click **Add area frame**. Alternatively, use **Select cards** to select one or more cards, then choose **Area frames → Frame selected cards**. The manager groups the selected cards in place. Leave room above them for the label and around them for the border. Set its label, border color, thickness, corner radius, shadow, and background color, then click **Apply area frame**. Use **Group cards inside frame** to move fully enclosed cards with the frame. Click **Back to layout editor** to close the canvas.

### 4. Set the appearance

Use **Dashboard appearance** for the background and navigation and **Tab appearance** for the selected tab’s label and background. Check contrast and card placement in the target profile’s preview.

### 5. Save and publish

1. Click **Save layout** and use **Overview** to return to dashboard management.
2. Click **Publish** on the Wall panel entry. In **Publish dashboard**, choose the desired visibility under **Access**, such as **All signed-in users**, and confirm with **Publish**.

   ![Publish dashboard dialog showing the Wall panel and access for all signed-in users](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-publish-en.png)

   **In the image:** (1) select **Access**, (2) **Publish**.

   *Choosing sidebar visibility for the published wall panel.*

3. Open the published dashboard with **More → Open** or from the Home Assistant sidebar. Go to **Home → Living room** and use the light card.
4. To apply later edits, choose **Edit layout** in dashboard management, then click **Save layout**. Return to **Overview**, click **Update publication** on the same dashboard, and confirm.

To change the dashboard name, choose **Rename Dashboard** in the overview and click **Save**.

### More options

- **Import an existing HA dashboard:** Choose **Options → Import HA dashboard** to select a Panel or Masonry dashboard from Home Assistant or paste its full Lovelace YAML. Review the arrangement for the target profile and save an independent copy. Check the proposed source path for internal links. If there are multiple candidates, choose the original dashboard path and preview again. Install the corresponding extensions to use `kiosk_mode` and `swipe_nav`.
- **Upload a background** – Choose a PNG, JPEG or WebP file up to 10 MiB. Check the preview and output size, then click **Apply**. The manager reduces large images to at most 640 KiB.
- **Restore a copy** – When names conflict, the manager suggests an available name. You can edit it before importing.
- **Another device:** Duplicate the layout and choose a target profile such as **iPhone**. Review any reported overflow and rearrange the copy as needed.
- **Copy colors:** In the destination layout, choose **Import colors from another profile**. This copies dashboard and navigation colors and colors for uniquely matched tabs and frames. Card positions and settings stay intact.
- **Back up and restore:** Use **Options → Back up project** or the backup option in the dashboard menu. Use version history to access earlier drafts.
- **Access:** The administrator option controls Home Assistant sidebar visibility. Other signed-in users may still be able to read the native dashboard configuration. Entity permissions apply separately. Rotapfel uploads use signed-in access or short-lived signed links. Use only non-sensitive content in background images.

[Report tester feedback](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=tester-feedback.yml)

## License

[MIT](LICENSE)

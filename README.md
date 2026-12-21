# Rotapfel Dashboard Control Manager

[![Buy Me a Coffee](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/buy-me-a-coffee.png)](https://buymeacoffee.com/bax680)

The quick guide starts in German. Scroll down for the English version.

## Deutsch

[Ausführliche Benutzeranleitung](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/blob/main/docs/USER_GUIDE_DE.md)

Mit dem Dashboard Manager erstellst du ein Home-Assistant-Dashboard, auf dem du Karten frei platzierst. In diesem Beispiel legst du das Layout **Beispiel-Wandpanel** mit einem Tab an.

### 1. Installieren und öffnen

Du benötigst Home Assistant Core **2026.11.3 oder neuer**, HACS und ein Administratorkonto. Installiere **Rotapfel Dashboard Control Manager** über HACS und starte Home Assistant neu. Füge die Integration unter **Einstellungen → Geräte & Dienste** hinzu und öffne **Rotapfel Control** in der Seitenleiste.

### 2. Dashboard anlegen

![Dashboard-Verwaltung](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/area-frame-de.png)

Wähle (1) **+ Dashboard erstellen**. Auf der Kachel findest du später (2) **Layout bearbeiten** und (3) **Veröffentlichen**. **Mehr** enthält die Aktionen für dieses Dashboard. Unter **Optionen** findest du Import, Projektsicherung und **Fehler melden**.

![Neues Dashboard](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-create.png)

Gib (1) den **Dashboard-Namen** ein, wähle (2) das **Standard-Geräteprofil**, etwa Fire HD, und klicke auf (3) **Speichern**.

### 3. Karten einfügen

Öffne **Layout bearbeiten** und lege bei Bedarf mit **+ Tab** einen Tab an. Wähle die direkten Tab-Karten oder lege mit **+ Raum** einen Raum an.

![Drei Spalten im Layouteditor](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/layout-overview-de.png)

1. **Bereiche** links bestimmt, welche Karten du bearbeitest.
2. Unter **Karten** in der Mitte wählst du **+ Karte hinzufügen**. Konfiguriere eine Karte und wähle ihre Kachel. Die Miniatur zeigt die Karte proportional verkleinert.
3. Rechts findest du unter **Kartenoptionen** die Aktionen **Karte konfigurieren**, **Design** und **Position**.
4. Öffne **Karten positionieren →**.
5. Kehre nach dem Positionieren hierher zurück und klicke auf **Layout speichern**.
6. Ziehe Tabs und Räume an die gewünschte Stelle oder nutze die Pfeile. In der Übersicht führt **Mehr → Tabs und Räume sortieren** hierher.
7. Ziehe eine Karte, nutze die Pfeile oder gib die gewünschte Nummer ab 1 ein. Freie Positionen bleiben erhalten.

### 4. Karten und Rahmen positionieren

![Positionierungsfläche](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-position.png)

Klappe unter **02 · Anordnen, Ausrichten & Verteilen** die **Kartenreihenfolge** (5) auf. Wähle Spaltenzahl und Richtung (6), dann **Anordnung prüfen** (7). Bestätige die Vorschau oder brich ab.

Wähle (1) den Raum oder die direkten Tab-Karten. Ziehe eine Karte an ihren Platz und ändere ihre Größe am Rand oder (2) am Eckgriff. Die Kontur folgt der sichtbaren Karte. Beim Öffnen bleiben die gespeicherten Kartenmaße erhalten. Mit (3) **Rahmen automatisch anpassen** passt du die Kartenrahmen und die zugehörigen Bereichsrahmen an.

Wähle eine oder mehrere Karten aus und öffne **Bereichsrahmen**. Lege unter **Neuer Rahmen** Beschriftung und Stil fest und klicke auf **Rahmen um ausgewählte Karten**. Ziehe den Rahmen am Griff, um die Gruppe zu verschieben. Ein belegter Rahmen berücksichtigt alle Mitglieder, Innenabstand und Beschriftung. Ein leerer Rahmen bleibt frei einstellbar. Wähle (4) **Zurück zum Layout-Editor**.

### Karte oder Rahmen gestalten

1. Wähle **Design** oder **Karte konfigurieren → Design bearbeiten**. Wähle **Individuelles Design** (1). Für dieses Beispiel benötigst du Card-Mod und eine unterstützte Karte. Aktiviere **Eigener Hintergrund**.
2. Gib bei **HEX** (2) `#00897B` ein. Die RGB-Felder zeigen 0, 137 und 123. Stelle die Transparenz (3) auf 30 %. Die Schrift bleibt deckend.
3. Prüfe die **Live-Vorschau** (4) und klicke auf **Übernehmen** (5). Bestätige gegebenenfalls auch den Karteneditor.

![Card-Mod mit Farbeingabe, Transparenz und Live-Vorschau](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/card-mod-de.png)

**Bestehende Fläche prüfen.** Bei einem Rotapfel-Außenrahmen zeigt **Fläche mit Card-Mod vorab ansehen**, ob du die Fläche übernehmen kannst. Ist die Schaltfläche deaktiviert, lies den Grund direkt daneben. Behalte eigene CSS-Regeln und gestalte den Außenrahmen weiter. Bei 80 % Deckkraft zeigt die Vorschau 20 % Transparenz. **Abbrechen** verwirft den Versuch.

Bild A zeigt die Farbeingabe. In B wählst du das individuelle Design (1) und öffnest die Vorschau (2). In C erklärt der Hinweis (1), warum die Aktion (2) bei einem Schatten gesperrt bleibt. In D prüfst du Farbe (1) und Transparenz (2) vor **Übernehmen** (3).

In Vorabversionen öffnest du **Änderungen testen** in der Dashboard-Übersicht (E). Begründe **Nicht anwendbar** im Bemerkungsfeld. Vergleiche beim Vergrößern der linken Karte mit automatischem Ausweichen die Bilder F und G. Bei ausreichend Platz bewegen sich Bereich und beide Karten gemeinsam.

Unter **Optionen → Änderungen testen** kannst du in 2.1.7 die Beispielbilder aufklappen und vergrößern. Wähle in Test 03 **Testdashboard erstellen**. Die unveröffentlichte Kopie „Studio 216“ öffnet sich direkt. Wähle die Karte und **Design** oder **Karte konfigurieren → Design bearbeiten**. Über **Zurück zum Außenrahmen** verlässt du die Übernahmevorschau ohne Verlust der Eingaben. Bei festen Gerätebildern ist die Symbolfarbe gesperrt. Teste mit geladenem Card-Mod an **03 Studio** die Übernahme und an **04 Studio** die Sperre wegen des Schattens. Kehre zur Übersicht und zur Prüfliste zurück. **Testdashboard öffnen** führt im selben Browser wieder zur Kopie. Lösche bei Bedarf ausschließlich die eigene Kopie in der Übersicht. Schalter und Zahlenhelfer legst du für die Farbtests selbst in Home Assistant an und entfernst sie danach wieder.

Unter **Zustandsfarbe** kannst du den Hintergrund (1), die Schrift (6) und das Symbol (7) einzeln ändern. Wähle Entität (2) und Vergleich (3), bei Zahlen auch den Grenzwert (4). Lege die Trefferfarbe (5) für den Hintergrund fest. Prüfe den Wechsel in der Vorschau.

![Zustandsfarbe mit Sensorgrenzwert](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/state-de.png)

### Beschriftung des Bereichsrahmens

Unter **05 · Bereichsrahmen** kannst du vor dem Erstellen oder am ausgewählten Rahmen die Beschriftung anzeigen (1), den Hintergrund übernehmen (2), die Schriftgröße setzen (3) und den Text ausrichten (4). Deaktiviere die Übernahme für eine eigene Hintergrundfarbe. Beim Ausblenden bleibt der Name in der Auswahl erhalten. Schaffe beim Einblenden bei Bedarf Platz oberhalb der Gruppe.

![Beschriftung auf halbtransparentem Bereichshintergrund](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/frame-caption-de.png)

### 5. Speichern und veröffentlichen

Klicke auf **Layout speichern** und dann auf **← Übersicht**. Klicke beim selben Dashboard auf **Veröffentlichen**.

![Zugriff bei Veröffentlichung](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-publish.png)

Wähle (1) **Zugriff** und bestätige mit (2) **Veröffentlichen**. Öffne das Dashboard über **Mehr → Öffnen**. Nach späteren Änderungen wähle **Layout speichern**, kehre über **← Übersicht** zurück und bestätige **Veröffentlichung aktualisieren**.

### Weitere Funktionen

- **Bestehendes HA-Dashboard übernehmen:** Wähle **Optionen → HA-Dashboard importieren**, um Panel, Masonry, Sections oder Sidebar aus Home Assistant auszuwählen oder vollständige Lovelace-YAML einzufügen. Prüfe die Anordnung für das Zielprofil und speichere eine eigenständige Kopie. Prüfe den vorgeschlagenen Quellpfad für interne Links. Bei mehreren möglichen Pfaden wähle den ursprünglichen Dashboard-Pfad und öffne die Vorschau erneut. Für `kiosk_mode` und `swipe_nav` müssen die jeweiligen Erweiterungen installiert sein.
- **Hintergrundbild hochladen** – Wähle PNG, JPEG oder WebP bis 10 MiB. Prüfe Bild und Zielgröße in der Vorschau und klicke auf **Übernehmen**. Der Manager optimiert große Bilder auf höchstens 640 KiB.
- **Kopie wiederherstellen** – Bei identischen Namen schlägt der Manager einen freien Namen vor. Du kannst ihn vor dem Import ändern.
- **Weiteres Gerät:** Dupliziere das Layout mit einem Zielprofil, etwa **iPhone**. Prüfe gemeldete Überstände und ordne die Kopie bei Bedarf neu an.
- **Farben übernehmen:** Wähle im Ziellayout **Farbeinstellungen aus anderem Profil übernehmen**. Dashboard- und Navigationsfarben sowie die Farben eindeutig zugeordneter Tabs und Rahmen werden einmalig übernommen. Kartenpositionen und Karteneinstellungen bleiben erhalten.
- **Sichern und wiederherstellen:** Verwende **Optionen → Projekt sichern** oder die Sicherung im Dashboard-Menü. Frühere Entwürfe findest du im Versionsverlauf.
- **Zugriff:** Die Administrator-Option steuert die Sichtbarkeit in der Home-Assistant-Seitenleiste. Die native Dashboard-Konfiguration kann für andere angemeldete Benutzer weiterhin abrufbar sein. Entitätsberechtigungen gelten separat. Rotapfel-Uploads verwenden angemeldeten Zugriff oder kurzzeitig signierte Links. Verwende für Hintergrundbilder nur unkritische Inhalte.

[Tester-Feedback melden](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=tester-feedback.yml)

## English

[Full user guide](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/blob/main/docs/USER_GUIDE_EN.md)

Use Dashboard Manager to build a Home Assistant dashboard with freely positioned cards. This example creates an **Example wall panel** layout with one tab.

### 1. Install and open

You need Home Assistant Core **2026.11.3 or later**, HACS and an administrator account. Install **Rotapfel Dashboard Control Manager** through HACS and restart Home Assistant. Add the integration under **Settings → Devices & services**, then open **Rotapfel Control** from the sidebar.

### 2. Create a dashboard

![Dashboard management](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/area-frame-en.png)

Choose (1) **+ Create dashboard**. The dashboard tile then offers (2) **Edit layout** and (3) **Publish**. **More** contains actions for this dashboard. Open **Options** for imports, project backups and **Report a bug**.

![New dashboard](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-create-en.png)

Enter (1) the **Dashboard name**, select (2) the **Default device profile**, such as Fire HD, and click (3) **Save**.

### 3. Add cards

Open **Edit layout**. Use **+ Tab** if you need a tab. Select direct tab cards or create a room with **+ Room**.

![The three layout editor columns](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/layout-overview-en.png)

1. **Areas** on the left determines which cards you edit.
2. In **Cards** in the middle, choose **+ Add card**. Configure a card and select its tile. Thumbnails preserve the card’s proportions.
3. On the right, **Card options** gives you access to **Configure card**, **Design** and **Position**.
4. Open **Position cards →**.
5. After positioning, return here and click **Save layout**.
6. Drag tabs and rooms or use the arrows. From the overview choose **More → Reorder tabs and rooms**.
7. Drag a card, use the arrows or enter a position starting at 1. Free placements stay as they are.

### 4. Position cards and frames

![Positioning canvas](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-position-en.png)

Expand **Card order** (5) under **02 · Arrange, align & distribute**. Choose columns and direction (6), then **Preview arrangement** (7). Confirm or cancel the preview.

Select (1) the room or direct tab cards. Drag a card into place and resize it by an edge or (2) the corner handle. The outline follows the visible card. Opening the canvas preserves saved card dimensions. Use (3) **Fit frame automatically** to fit card frames and their associated area frames.

Select one or more cards and open **Area frames**. Under **New frame**, choose a label and style, then click **Frame selected cards**. Drag the handle to move the group. The frame accounts for all members, padding and the label. Empty frames remain freely adjustable. Choose (4) **Back to layout editor**.

### Style a card or frame

1. Choose **Design** or **Configure card → Edit design**. Select **Custom design** (1). This example requires card-mod and a supported card. Enable **Custom background**.
2. Enter `#00897B` under **HEX** (2). The RGB fields show 0, 137 and 123. Set transparency (3) to 30%. Text remains opaque.
3. Check the **Live preview** (4) and select **Apply** (5). If you opened the designer from the card editor, confirm the editor too.

![Card-mod color, transparency and live preview](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/card-mod-en.png)

**Check an existing surface.** For a Rotapfel frame, **Preview surface with card-mod** shows whether a transfer is available. If disabled, read the reason beside the button. Keep any custom CSS and continue editing the outer frame. At 80% opacity the preview shows 20% transparency. **Cancel** discards the preview.

Panel A shows the color controls. In B, select the custom design (1) and open the preview (2). In C, the hint (1) explains why a shadow disables the action (2). In D, check color (1) and transparency (2) before selecting **Apply** (3).

In pre-releases, open **Test changes** in the dashboard overview (E). Give a reason in the comment field for **Not applicable**. Compare F and G when enlarging the left card with automatic displacement enabled. If there is enough room, the frame moves together with both cards.

Select the card and choose **Design** or **Configure card → Edit design**. **Back to outer frame** leaves the transfer preview and keeps your inputs. Fixed device illustrations cannot be tinted. In 2.1.7, expand and enlarge examples under **Options → Test changes**. In test 03, select **Create test dashboard**. The unpublished “Studio 216” copy opens immediately. With card-mod loaded, try the transfer on **03 Studio** and check the shadow protection on **04 Studio**. Return to the overview and checklist. **Open test dashboard** returns to the copy in the same browser. If needed, delete only your own copy from the overview. Create and remove your own toggle and number helpers in Home Assistant for the color tests.

Under **State color**, switch the background (1), text (6) and icon (7) independently. Choose the entity (2) and comparison (3). For numbers, enter the threshold (4). Set the background match color (5). Check the change in the preview.

![State color with a sensor threshold](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/state-en.png)

### Area frame label

Under **05 · Area frames**, before creating a frame or when editing a selected frame, show the label (1), inherit the background (2), set the font size (3) and align the text (4). Turn off inheritance to choose a separate label background. Hiding the label keeps its name in the list. Leave space above the group when showing it again.

![Label on a translucent area frame](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/frame-caption-en.png)

### 5. Save and publish

Click **Save layout**, then **← Overview**. Click **Publish** on the same dashboard.

![Publishing access](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-publish-en.png)

Select (1) **Access** and confirm with (2) **Publish**. Use **More → Open** to view the dashboard. For later changes, click **Save layout**, return via **← Overview**, then choose **Update publication** and confirm.

### More options

- **Import an existing HA dashboard:** Choose **Options → Import HA dashboard** to select a Panel, Masonry, Sections or Sidebar dashboard from Home Assistant or paste its full Lovelace YAML. Review the arrangement for the target profile and save an independent copy. Check the proposed source path for internal links. If there are multiple candidates, choose the original dashboard path and preview again. Install the corresponding extensions to use `kiosk_mode` and `swipe_nav`.
- **Upload a background** – Choose a PNG, JPEG or WebP file up to 10 MiB. Check the preview and output size, then click **Apply**. The manager reduces large images to at most 640 KiB.
- **Restore a copy** – When names conflict, the manager suggests an available name. You can edit it before importing.
- **Another device:** Duplicate the layout and choose a target profile such as **iPhone**. Review any reported overflow and rearrange the copy as needed.
- **Copy colors:** In the destination layout, choose **Import colors from another profile**. This copies dashboard and navigation colors and colors for uniquely matched tabs and frames. Card positions and settings stay intact.
- **Back up and restore:** Use **Options → Back up project** or the backup option in the dashboard menu. Use version history to access earlier drafts.
- **Access:** The administrator option controls Home Assistant sidebar visibility. Other signed-in users may still be able to read the native dashboard configuration. Entity permissions apply separately. Rotapfel uploads use signed-in access or short-lived signed links. Use only non-sensitive content in background images.

[Report tester feedback](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=tester-feedback.yml)

## License

[MIT](LICENSE)

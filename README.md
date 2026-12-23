# Rotapfel Dashboard Control Manager

![Rotapfel](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/custom_components/rotapfel_dashboard_manager/brand/icon.png)

The quick guide starts in German. Scroll down for the English version.

## Deutsch

Mit dem Rotapfel Dashboard Control Manager platzierst du Karten in Home Assistant frei auf der gewünschten Fläche. Du kannst zum Beispiel eine große Wetterkarte links und mehrere kleine Lichtschalter direkt daneben anordnen. Die Karten dürfen sich Kante an Kante berühren. Beim Einfügen kannst du den Abstand auf **0 px** setzen. Raster und Hilfslinien helfen dir bei der Ausrichtung.

**Weitere Funktionen**

- Dashboards für Smartphone, Tablet und Wandpanel gestalten
- Tabs, Räume und Navigationsleisten einrichten
- Karten in Bereichsrahmen gruppieren und als Vorlagen wiederverwenden
- Farben und Hintergrundbilder anpassen
- Dashboards importieren, sichern und wiederherstellen

[Ausführliche Benutzeranleitung](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/blob/main/docs/USER_GUIDE_DE.md)

### 1. Installieren und öffnen

Du brauchst Home Assistant Core ab 2026.11.3, ein Administratorkonto und HACS. Öffne **HACS** in der Seitenleiste und suche nach **Rotapfel Dashboard Control Manager**. Öffne den Treffer und bestätige **Herunterladen**. Starte Home Assistant neu. Wähle **Einstellungen → Geräte & Dienste → Integration hinzufügen** und richte Rotapfel ein. Öffne **Rotapfel Control** in der Seitenleiste.

![1. Installieren und öffnen](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/area-frame-de.png)

### 2. Dashboard anlegen

Klicke auf **+ Dashboard erstellen**. Gib **Mein Zuhause** ein, wähle dein **Standard-Geräteprofil**, etwa **Fire HD**, und klicke auf **Speichern**. Wähle auf der neuen Kachel **Layout bearbeiten**.

![2. Dashboard anlegen](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-create.png)

### 3. Erste Karte hinzufügen

Lege mit **+ Tab** den Tab **Home** an. Öffne **Tab-Aktionen → + Karte im Tab**. Suche nach **sensor**, wähle die eingebaute Home-Assistant-Karte **Sensor** und klicke auf **Karte hinzufügen**. Wähle einen vorhandenen Temperatursensor und klicke auf **Übernehmen**. Unter **Direkte Tab-Karten** erscheint die Kachel mit dem Messwert.

![3. Erste Karte hinzufügen](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/layout-overview-de.png)

### 4. Karte positionieren

Öffne **Karten positionieren →**. Ziehe die Karte an die gewünschte Stelle. Ziehe an der unteren rechten Ecke, um die Größe zu ändern. Klicke auf **Zurück zum Layout-Editor**.

![4. Karte positionieren](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-position.png)

### 5. Speichern und veröffentlichen

Klicke auf **Layout speichern** und **← Übersicht**. Wähle bei **Mein Zuhause** die Schaltfläche **Veröffentlichen**. Wähle den **Zugriff** und bestätige mit **Veröffentlichen**. Über **Mehr → Öffnen** siehst du die Karte auf dem neuen Dashboard. Speichere spätere Änderungen und wähle **Veröffentlichung aktualisieren** in der Übersicht.

![5. Speichern und veröffentlichen](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-publish.png)

## English

Rotapfel Dashboard Control Manager lets you place cards freely on your Home Assistant dashboard. For example, you can put a large weather card on the left and a group of small light switches right beside it. Cards can sit edge to edge. Set the spacing to **0 px** to insert cards without a gap. Use the optional grid and alignment guides to line them up.

**More features**

- Design dashboards for phones, tablets and wall panels
- Set up tabs, rooms and navigation bars
- Group cards in area frames and reuse cards as templates
- Customize colors and background images
- Import, back up and restore dashboards

[Full user guide](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/blob/main/docs/USER_GUIDE_EN.md)

### 1. Install and open

You need Home Assistant Core 2026.11.3 or later, an administrator account and HACS. Open **HACS** in the sidebar and search for **Rotapfel Dashboard Control Manager**. Open the result and confirm **Download**. Restart Home Assistant. Go to **Settings → Devices & services → Add integration** and set up Rotapfel. Open **Rotapfel Control** in the sidebar.

![1. Install and open](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/area-frame-en.png)

### 2. Create a dashboard

Click **+ Create dashboard**. Enter **My home**, choose a **Default device profile** such as **Fire HD**, then click **Save**. Choose **Edit layout** on the new tile.

![2. Create a dashboard](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-create-en.png)

### 3. Add your first card

Click **+ Tab** and name the tab **Home**. Open **Tab actions → + Card in tab**. Search for **sensor**, select the built-in Home Assistant **Sensor** card and click **Add card**. Choose an existing temperature sensor and click **Apply**. The tile under **Direct tab cards** now shows the reading.

![3. Add your first card](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/layout-overview-en.png)

### 4. Position the card

Choose **Position cards →**. Drag the card into place. Drag its bottom right corner to resize it. Click **Back to layout editor**.

![4. Position the card](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-position-en.png)

### 5. Save and publish

Click **Save layout**, then **← Overview**. Choose **Publish** on **My home**. Select **Access** and confirm with **Publish**. Choose **More → Open** to see your card on the new dashboard. After later edits, save the layout and choose **Update publication** in the overview.

![5. Save and publish](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/wall-panel-publish-en.png)

## Feedback

[Tester-Feedback melden](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=tester-feedback.yml) · [Report tester feedback](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=tester-feedback.yml)

[![Buy Me a Coffee](https://raw.githubusercontent.com/bax680/rotapfel-homeassistant-dashboard-manager/main/docs/assets/buy-me-a-coffee.png)](https://buymeacoffee.com/bax680)

## License

[MIT](LICENSE)

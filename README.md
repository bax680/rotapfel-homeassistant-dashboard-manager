# Rotapfel Dashboard Manager

[Deutsch](#deutsch) · [English](#english)

## Deutsch

Mit dem Dashboard Manager platzierst du Karten in Home Assistant frei auf der gewünschten Fläche. Du kannst zum Beispiel eine große Wetterkarte links und mehrere kleine Lichtschalter direkt daneben anordnen. Die Karten dürfen sich Kante an Kante berühren. Beim Einfügen kannst du den Abstand auf **0 px** setzen. Raster und Hilfslinien helfen dir bei der Ausrichtung.

**Weitere Funktionen**

- Dashboards für Smartphone, Tablet und Wandpanel gestalten
- Tabs, Räume und Navigationsleisten einrichten
- Karten in Bereichsrahmen gruppieren und als Vorlagen wiederverwenden
- Farben und Hintergrundbilder anpassen
- Dashboards importieren, sichern und wiederherstellen

In fünf Schritten zeigst du die Raumtemperatur auf deinem ersten Dashboard an. Du brauchst dafür einen Temperatursensor, den Home Assistant bereits kennt.

[Ausführliche Benutzeranleitung](docs/USER_GUIDE_DE.md)

### 1. Installieren und öffnen

Du brauchst Home Assistant Core ab 2026.11.3, ein Administratorkonto und HACS. Öffne **HACS / Marketplace** und suche nach **Rotapfel Dashboard Manager**. Öffne den Treffer und bestätige **Herunterladen**. Starte Home Assistant neu. Wähle **Einstellungen → Geräte & Dienste → Integration hinzufügen** und richte den Dashboard Manager ein. Öffne **Rotapfel Dashboard Manager** in der Seitenleiste.

In der Übersicht kannst du die **Sprache** wählen. Rotapfel folgt der hellen oder dunklen Darstellung von Home Assistant.

### 2. Dashboard anlegen

Wähle **+ Dashboard erstellen**. Gib **Mein Zuhause** ein und wähle das **Standard-Geräteprofil** für deinen Bildschirm, etwa **Fire HD**. Prüfe Name und Profil in der Vorschau. Wähle **Speichern**, dann bei **Mein Zuhause** die Aktion **Layout bearbeiten**.

### 3. Erste Karte hinzufügen

Lege mit **+ Tab** den Tab **Home** an. Öffne **Tab-Aktionen → + Karte im Tab**. Suche nach **sensor**, wähle die eingebaute Home-Assistant-Karte **Sensor** und klicke auf **Karte hinzufügen**. Wähle unter **Home Assistant** den Temperatursensor. Unter **Rotapfel** kannst du der Karte einen Namen für den Manager geben. Prüfe den Messwert in der **Live-Vorschau** und wähle **Übernehmen**.

Bei wenig Platz wechselst du über Reiter zwischen den Bereichen. Deine Eingaben bleiben erhalten.

### 4. Karte positionieren

Öffne **Karten positionieren**. Ziehe die Karte auf der großen Arbeitsfläche an ihren Platz. Ziehe am rechten Rand für die Breite, unten für die Höhe oder rechts unten für beides. Wähle **Zurück zum Layout-Editor**.

![Griffe für Breite, Höhe und beide Maße](docs/assets/wall-panel-position-steps.svg)

### 5. Speichern und veröffentlichen

Wähle **Layout speichern**. Warte auf die Bestätigung und kehre zur **Übersicht** zurück. Wähle bei **Mein Zuhause** die Aktion **Veröffentlichen**. Prüfe den **Zugriff** und bestätige mit **Veröffentlichen**. Ein ausgeblendeter Seitenleisteneintrag sperrt nicht automatisch den Direktlink.

Über **Mehr → Öffnen** siehst du die Temperatur. Speichere spätere Änderungen und wähle **Veröffentlichung aktualisieren**.

## English

The Dashboard Manager lets you place cards freely on your Home Assistant dashboard. For example, you can put a large weather card on the left and a group of small light switches right beside it. Cards can sit edge to edge. Set the spacing to **0 px** to insert cards without a gap. Use the optional grid and alignment guides to line them up.

**More features**

- Design dashboards for phones, tablets and wall panels
- Set up tabs, rooms and navigation bars
- Group cards in area frames and reuse cards as templates
- Customize colors and background images
- Import, back up and restore dashboards

Follow these five steps to display a room temperature on your first dashboard. You’ll need a temperature sensor already available in Home Assistant.

[Full user guide](docs/USER_GUIDE_EN.md)

### 1. Install and open

You need Home Assistant Core 2026.11.3 or later, an administrator account and HACS. Open **HACS / Marketplace** and search for **Rotapfel Dashboard Manager**. Open the result and confirm **Download**. Restart Home Assistant. Go to **Settings → Devices & services → Add integration** and set up the Dashboard Manager. Open **Rotapfel Dashboard Manager** in the sidebar.

Choose your **Language** in the overview. Rotapfel follows Home Assistant’s light or dark appearance.

### 2. Create a dashboard

Choose **+ Create dashboard**. Enter **My home** and choose the **Default device profile** for your screen, such as **Fire HD**. Check the name and profile in the preview. Choose **Save**, then **Edit layout** for **My home**.

### 3. Add your first card

Click **+ Tab** and name the tab **Home**. Open **Tab actions → + Card in tab**. Search for **sensor**, select the built-in Home Assistant **Sensor** card and click **Add card**. Select the temperature sensor under **Home Assistant**. Under **Rotapfel**, you can give the card a name for use in the manager. Check the reading in the **Live preview** and choose **Apply**.

On narrow screens, switch between sections using the tabs. Your entries stay in place.

### 4. Position the card

Choose **Position cards**. Drag the card into place on the wide canvas. Drag the right edge to change its width, the bottom edge for height or the bottom right corner for both. Choose **Back to layout editor**.

![Handles for width, height and both dimensions](docs/assets/wall-panel-position-steps.svg)

### 5. Save and publish

Choose **Save layout**. Wait for confirmation and return to **Overview**. Choose **Publish** for **My home**. Check **Access** and confirm with **Publish**. Hiding a sidebar entry does not necessarily block a direct link.

Choose **More → Open** to see the temperature. After later edits, save the layout and choose **Update publication**.

## Feedback

Öffne in der Übersicht **Optionen**. Wähle **Fehler melden** bei einem Problem oder **Verbesserung vorschlagen** für eine Idee. Dafür genügen Titel und gewünschte Änderung. **Änderungen testen** führt, wenn verfügbar, zur separaten Prüfliste. Prüfe den Text ohne private Angaben und sende ihn selbst auf GitHub ab. Er wird öffentlich.

In the overview, open **Options**. Choose **Report a bug** for a problem or **Suggest an improvement** for an idea. A title and the requested change are enough for a suggestion. **Test changes**, when available, opens a separate checklist. Remove private details and submit the text yourself on GitHub. It will be public.

[Fehler melden · Report a bug](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=tester-feedback.yml) · [Verbesserung vorschlagen · Suggest an improvement](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=improvement.yml)

[Buy Me a Coffee](https://buymeacoffee.com/bax680)

## License

[MIT](LICENSE)

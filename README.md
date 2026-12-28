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

In der Übersicht findest du unter **Optionen** die **Sprache** und alle Werkzeuge direkt. Auf dem Smartphone wählst du dafür den Reiter **Optionen**. Rotapfel folgt der hellen oder dunklen Darstellung von Home Assistant.

![In der Home-Assistant-Seitenleiste ist Rotapfel Dashboard Manager markiert. Unter Optionen ist Deutsch gewählt.](docs/assets/quick-start-de-1.svg)

### 2. Dashboard anlegen

Wähle **+ Dashboard erstellen**. Gib **Mein Zuhause** ein und wähle das **Standard-Geräteprofil** für deinen Bildschirm, etwa **Fire HD**. Prüfe Name und Profil in der Vorschau. Wähle **Speichern**, dann unter **Auswahl** bei **Mein Zuhause** die Aktion **Layout bearbeiten**.

![Dashboard erstellen mit dem Namen Mein Zuhause, dem Profil Fire HD und der Schaltfläche Speichern](docs/assets/quick-start-de-2.svg)

### 3. Erste Karte hinzufügen

Lege unter **Tabs und Räume** mit **+ Tab** den Tab **Home** an. Öffne **Tab-Aktionen → + Karte im Tab**. Suche nach **sensor**, wähle die eingebaute Home-Assistant-Karte **Sensor** und klicke auf **Karte hinzufügen**. Wähle unter **Home Assistant** den Temperatursensor. Unter **Rotapfel** kannst du der Karte einen Namen für den Manager geben. Prüfe den Messwert in der **Live-Vorschau** und wähle **Übernehmen**.

Bei wenig Platz wechselst du über Reiter zwischen den Bereichen. Deine Eingaben bleiben erhalten.

![Über die Tab-Aktionen kommt die erste Karte in Home. Die Live-Vorschau zeigt 21,5 °C im Wohnzimmer.](docs/assets/quick-start-de-3.svg)

### 4. Karte positionieren

Wähle unter **Tabs und Räume** direkt nach **Vorlage im Tab** die Aktion **Positionierungsfläche öffnen**. Auf dem Smartphone findest du sie auch ganz oben unter **Karten**. Beide Wege führen zur gleichen Auswahl.

Auf dem Smartphone tippst du unter **Navigation** auf **Scrollen**, um das Verschieben einzuschalten. Tippe neben das Menü. Ziehe die Karte an ihren Platz. Ziehe rechts für die Breite, unten für die Höhe oder rechts unten für beides. Nach **Zurück zum Layout-Editor** siehst du auf dem Smartphone, wie viele Karten ausgewählt sind. Wähle diese Schaltfläche, um zum Entwurf zurückzukehren.

![Positionierungsfläche öffnen steht vor Design und Raster. Auf dem Smartphone folgt dem Zurück-Knopf die Anzeige „1 Karte ausgewählt“.](docs/assets/quick-start-de-4.svg)

### 5. Speichern und veröffentlichen

Wähle **Layout speichern**. Warte auf die Bestätigung und kehre zur **Übersicht** zurück. Wähle bei **Mein Zuhause** die Aktion **Veröffentlichen**. Prüfe den **Zugriff** und bestätige mit **Veröffentlichen**. Ein ausgeblendeter Seitenleisteneintrag sperrt nicht automatisch den Direktlink.

Über **Mehr → Öffnen** siehst du die Temperatur. Speichere spätere Änderungen und wähle **Veröffentlichung aktualisieren**.

![Nach Layout speichern und der Rückkehr zur Übersicht den Zugriff für Mein Zuhause prüfen und Veröffentlichen wählen](docs/assets/quick-start-de-5.svg)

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

In the overview, **Options** shows **Language** and the tools directly. On a phone, select the **Options** tab. Rotapfel follows Home Assistant’s light or dark appearance.

![Rotapfel Dashboard Manager highlighted in the Home Assistant sidebar with English selected under Options](docs/assets/quick-start-en-1.svg)

### 2. Create a dashboard

Choose **+ Create dashboard**. Enter **My home** and choose the **Default device profile** for your screen, such as **Fire HD**. Check the name and profile in the preview. Choose **Save**, then go to **Selection** and choose **Edit layout** for **My home**.

![Create dashboard with the name My home, the Fire HD profile and the Save button](docs/assets/quick-start-en-2.svg)

### 3. Add your first card

Under **Tabs and rooms**, click **+ Tab** and name the tab **Home**. Open **Tab actions → + Card in tab**. Search for **sensor**, select the built-in Home Assistant **Sensor** card and click **Add card**. Select the temperature sensor under **Home Assistant**. Under **Rotapfel**, you can give the card a name for use in the manager. Check the reading in the **Live preview** and choose **Apply**.

On narrow screens, switch between sections using the tabs. Your entries stay in place.

![Tab actions adds a card to Home. The live preview shows a living room temperature of 21.5 °C.](docs/assets/quick-start-en-3.svg)

### 4. Position the card

Under **Tabs and rooms**, choose **Open positioning canvas** just after **Template in tab**. On a phone, the same button also appears at the top of **Cards**. Both routes use the same selection.

On a phone, tap **Scroll** under **Navigation** to enable moving, then tap outside the menu. Drag the card into place. Drag the right edge for width, the bottom edge for height or the bottom right corner for both. On a phone, the selected card count follows the **Back to layout editor** button. Choose that button to return to the draft.

![Open positioning canvas comes before Design and grid. The phone shows one selected card after the Back button.](docs/assets/quick-start-en-4.svg)

### 5. Save and publish

Choose **Save layout**. Wait for confirmation and return to **Overview**. Choose **Publish** for **My home**. Check **Access** and confirm with **Publish**. Hiding a sidebar entry does not necessarily block a direct link.

Choose **More → Open** to see the temperature. After later edits, save the layout and choose **Update publication**.

![Save the layout, return to the overview, check access for My home and choose Publish](docs/assets/quick-start-en-5.svg)

## Feedback

Unter **Optionen** in der Übersicht kannst du direkt **Fehler melden** oder eine **Verbesserung vorschlagen**. Für eine Idee genügen Titel und gewünschte Änderung. **Änderungen testen** erscheint nur in Vorabversionen mit Prüfliste. Prüfe den Text ohne private Angaben und sende ihn selbst auf GitHub ab. Er wird öffentlich.

Under **Options** in the overview, choose **Report a bug** or **Suggest an improvement** directly. A title and the requested change are enough for a suggestion. **Test changes** appears only in pre-releases with a checklist. Remove private details and submit the text yourself on GitHub. It will be public.

[Fehler melden · Report a bug](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=tester-feedback.yml) · [Verbesserung vorschlagen · Suggest an improvement](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=improvement.yml)

[Buy Me a Coffee](https://buymeacoffee.com/bax680)

## License

[MIT](LICENSE)

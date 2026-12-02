# Rotapfel Dashboard Control Manager

[![Buy Me a Coffee](docs/assets/buy-me-a-coffee.png)](https://buymeacoffee.com/bax680)

[Deutsch](#deutsch) · [English](#english)

## Deutsch

Der Dashboard Manager erstellt native Home-Assistant-Dashboards mit frei platzierbaren Karten. Du kannst Layouts für verschiedene Geräte gestalten, in Tabs und Räume gliedern, veröffentlichen und sichern.

**Version 1.0.2** · [Vollständige deutsche Benutzeranleitung](docs/USER_GUIDE_DE.md) · **[Tester-Feedback melden](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=tester-feedback.yml)**

### Installieren und bearbeiten

1. Verwende Home Assistant Core **2026.11.3 oder neuer** mit HACS und einem Administratorkonto. Installiere **Rotapfel Dashboard Control Manager** über das [öffentliche HACS-Repository](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager).
2. Starte Home Assistant neu. Füge die Integration unter **Einstellungen → Geräte & Dienste** hinzu und öffne **Rotapfel Control** in der Seitenleiste.
3. Erstelle ein Dashboard, wähle ein Geräteprofil und lege Tabs und Räume an. Füge native Karten oder in Home Assistant registrierte Custom Cards ein. Nutze den Originaleditor oder YAML/JSON für die Kartenkonfiguration.
4. Verschiebe und skaliere Karten auf der Positionierungsfläche. **Ideale Größe** passt den Rahmen an die Karte an. **Automatisch anordnen** verwendet die aktuellen Kartengrößen. Einfüge- und Verteilungsabstände werden getrennt eingestellt.
5. Lege unter **Dashboard-Darstellung** Hintergrund und Navigation fest. Navigationsrahmen und Navigationselemente übernehmen standardmäßig die Hintergrundfarbe des Dashboards. Unter **Tab-Darstellung** kannst du die Beschriftung und den Hintergrund eines Tabs anpassen.

### Veröffentlichen und sichern

Speichere das Layout und wähle **Veröffentlichen**. Der Dashboard Manager kann native Dashboards für alle angemeldeten Benutzer oder mit Administrator-Seitenleistensichtbarkeit veröffentlichen. Die Admin-Option schützt die native Dashboard-Konfiguration nicht vor angemeldeten Standardbenutzern. Entitäts- und Dienstberechtigungen gelten separat.

Unter **Projekt sichern** oder im Menü eines einzelnen Dashboards erstellst du eine Sicherung. Nutze den Versionsverlauf für frühere Entwurfsstände. Erstelle vor Updates eine vollständige Home-Assistant-Sicherung. Verwende keine vertraulichen Inhalte für statische Hintergrundbilder.

### Fehlerbehebung

- **Karte fehlt oder lädt nicht:** Prüfe Kartentyp, Ressourceneintrag und Freigabe im Dashboard Manager. Lade die Ressource erneut und öffne die Vorschau.
- **Anordnung passt nicht:** Prüfe das aktive Geräteprofil, Abstände und den Platz um Karten und Navigation.
- **Veröffentlichung weicht ab:** Speichere das Layout und aktualisiere die Veröffentlichung. Vergleiche beide Ansichten im gleichen Geräteprofil.
- **Wiederherstellung scheitert:** Prüfe Sicherungsformat und Ziel. Lade den Zielstand vor einer neuen Bestätigung erneut.

## English

Dashboard Manager creates native Home Assistant dashboards with freely positioned cards. You can design layouts for different devices, organize them into tabs and rooms, publish them and back them up.

**Version 1.0.2** · [Full English user guide](docs/USER_GUIDE_EN.md) · **[Report tester feedback](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues/new?template=tester-feedback.yml)**

### Install and edit

1. Use Home Assistant Core **2026.11.3 or later** with HACS and an administrator account. Install **Rotapfel Dashboard Control Manager** from the [public HACS repository](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager).
2. Restart Home Assistant. Add the integration under **Settings → Devices & services** and open **Rotapfel Control** from the sidebar.
3. Create a dashboard, select a device profile and add tabs and rooms. Insert native cards or custom cards registered in Home Assistant. Use the original editor or YAML/JSON to configure cards.
4. Move and scale cards on the positioning canvas. **Ideal size** fits the frame to the card. **Auto arrange** uses current card sizes. Insertion and distribution spacing can be configured independently.
5. Choose the background and navigation under **Dashboard appearance**. Navigation frames and items use the dashboard background color by default. Use **Tab appearance** to change a tab's label and background.

### Publish and back up

Save the layout and choose **Publish**. Dashboard Manager publishes native dashboards for all signed-in users or with administrator sidebar visibility. The administrator option does not protect native dashboard configuration from signed-in standard users. Entity and service permissions apply separately.

Use **Back up project** or the menu for an individual dashboard to create a backup. Use version history to access earlier drafts. Create a full Home Assistant backup before updating. Keep confidential content out of static background images.

### Troubleshooting

- **Card missing or failing to load:** Check the card type, resource registration and approval in Dashboard Manager. Reload the resource and open the preview again.
- **Arrangement does not fit:** Check the active device profile, spacing and available space around cards and navigation.
- **Published dashboard differs:** Save the layout and update the publication. Compare both views using the same device profile.
- **Restore fails:** Check the backup format and target. Reload the target before confirming again.

## Lizenz / License

[MIT](LICENSE)

# Rotapfel Homeassistant Dashboard Control Manager

Erstelle und verwalte eigene Home-Assistant-Dashboards mit einem grafischen Layout-Editor. Ordne Karten nach Tabs und Räumen, speichere Vorlagen und passe die Arbeitsfläche an Desktop, Tablet und Smartphone an.

**Source Archive:** Alpha 13.9.88 · **Integrationsversion:** `0.2.0a13988` · **Domain:** `rotapfel_dashboard_manager`

[Deutsche Benutzeranleitung](docs/USER_GUIDE_DE.md) · [English user guide](docs/USER_GUIDE_EN.md)
## Installation und erster Start

Vorausgesetzt werden ein Home-Assistant-Administratorkonto und HACS mit dem öffentlichen Rotapfel-Repository. Die Entwicklung wurde mit Home Assistant Core 2026.11.0 erprobt. Diese Angabe beschreibt den getesteten Stand.

<!-- ha-marketplace:exclude-start -->
[![Rotapfel im Home Assistant Marketplace öffnen](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=bax680&repository=rotapfel-homeassistant-dashboard-manager&category=integration)

Der Link öffnet das Repository im Marketplace deiner Instanz. Bestätige das Hinzufügen als benutzerdefiniertes Repository vom Typ **Integration**. Für benutzerdefinierte Repositories benötigt der Marketplace eine GitHub-Verbindung. Alternativ kannst du im Marketplace die folgende Repository-URL eintragen:

`https://github.com/bax680/rotapfel-homeassistant-dashboard-manager`
<!-- ha-marketplace:exclude-end -->

1. Installiere **Rotapfel Dashboard Control Manager** aus dem öffentlichen Repository in HACS.
2. Starte Home Assistant neu.
3. Öffne **Einstellungen → Geräte & Dienste → Integration hinzufügen** und suche nach **Rotapfel Dashboard Control Manager**.
4. Öffne danach **Rotapfel Control** in der Seitenleiste. Wenn der Tab bereits geöffnet war, lade die Browserseite neu.

Installationen und Updates erfolgen über das öffentliche Rotapfel-Repository in HACS. Wähle dort für einen Alpha-Test das ausdrücklich freigegebene Alpha-Release.

## Sprache des Rotapfel Managers

In der Übersicht kannst du **Automatisch**, **Deutsch** oder **English** auswählen. Automatisch folgt zuerst der ausdrücklich gewählten Home-Assistant-Profilsprache. Ohne diese Einstellung verwendet Rotapfel Deutsch für Deutschland, Österreich und die Schweiz, sonst Englisch. Ohne Länderangabe gilt die Browsersprache. Die Auswahl gilt pro Benutzerkonto im jeweiligen Browser. Rotapfel übersetzt seine Bedienelemente, Dialoge und Meldungen. Namen und Inhalte, die du selbst eingibst, behalten ihre Schreibweise. Native Karteneditoren verwenden weiterhin die Home-Assistant-Sprache.

## Erstes Dashboard erstellen

1. Wähle in der Übersicht **Dashboard erstellen** und vergib einen Namen.
2. Öffne den **Layoutmanager**. Lege einen Tab und darin einen Raum an.
3. Wähle **Karte hinzufügen**. Wähle den Kartentyp und gegebenenfalls die Home-Assistant-Entität. Für eigene Custom Cards kannst du eine YAML- oder JSON-Konfiguration hinterlegen.
4. Wähle eine Karte in der Raumübersicht aus. **Design**, **Position** und die übrigen Kartenaktionen sind direkt sichtbar. Kartenspezifische Einstellungen erscheinen abhängig vom Typ.
5. Speichere das Layout. Öffne bei Bedarf die Positionierungsfläche über den aktiven Tab.

Tabs gliedern das Dashboard, etwa nach Etagen. Räume organisieren die Karten innerhalb eines Tabs. Ein Geräteprofil bestimmt die Arbeitsfläche für das jeweilige Endgerät. Wähle das Profil vor der Bearbeitung, weil Positionen und Größen je Profil gespeichert werden.

## Home-Assistant-Standardkarten

1. Öffne im gewünschten Raum **Karte hinzufügen** und wähle im Dropdown **Kategorie** den Eintrag **Home Assistant**.
2. Suche nach einer Standardkarte, etwa Wettervorhersage, Entitäten oder einem vertikalen Stapel. Wähle die Karte aus und klicke auf **Karte hinzufügen**.
3. Konfiguriere die Karte im nativen Home-Assistant-Editor, sofern dieser für den Typ verfügbar ist. Alternativ kannst du die Konfiguration als YAML oder JSON eingeben. Bei Stapeln enthält die Konfiguration auch die untergeordneten Karten.
4. Speichere das Layout und prüfe die Karte in der Vorschau. Über **Veröffentlichen** oder **Aktualisieren** übernimmst du sie in das veröffentlichte Dashboard.

Die verfügbaren Kartentypen und Daten hängen von deiner Home-Assistant-Version und Einrichtung ab. Energie- und Verbrauchskarten benötigen die passenden Daten in Home Assistant. Für die Standardkarten selbst brauchst du keine zusätzliche Marketplace-Ressource.

## Beschriftungen

Wähle unter **Karte hinzufügen** in der Kategorie **Sonstige** den Typ **Beschriftung horizontal** oder **Beschriftung vertikal** und gib den Text ein. Die Karte benötigt keine Entität. Die vertikale Beschriftung liest sich von unten nach oben. Text, Design und Position lassen sich über die üblichen Kartenaktionen bearbeiten.

## Karten positionieren und skalieren

- **Positionierungsfläche öffnen:** Ziehe Karten an ihre Position. Raster, Magnet und Hilfslinien helfen beim Ausrichten. Auf dem Smartphone findest du die Werkzeuge unter **Navigation**.
- **Mehrfachauswahl:** Wähle einzelne Karten oder **Alle Karten auswählen**. Für die Tab-Anordnung gibt es Einstellungen für Gruppen und Flächennutzung.
- **Ideale Größe:** Berechnet Zielmaße aus der verfügbaren Profilbreite und den messbaren Maßen des Karteninhalts. Wenn sich der Inhalt noch nicht zuverlässig messen lässt, verwendet der Editor passende Ersatzmaße.
- **Rahmen automatisch anpassen:** Passt den Rahmen an den sichtbaren Karteninhalt an. Die Rahmenanpassung greift auch beim Ändern einer Kartengröße über **Ideale Größe**, per Eingabefeld oder durch Ziehen.
- **Platzmangel:** Prüfe Nachbarkarten, Navigation und Canvas-Grenzen, falls eine Anordnung nicht übernommen wird.
- **Automatisch anordnen:** Ordnet Karten mit ihren aktuellen Maßen an. Wenn du zuerst die Größen ändern möchtest, führe **Ideale Größe** vor der Anordnung aus.

## Vorlagen und Kartenbibliothek

Über **In Kartenbibliothek speichern** legst du eine Kartenkonfiguration als Vorlage ab. Öffne im gewünschten Raum **Gespeicherte Vorlagen**, markiere eine oder mehrere Karten und wähle den Zielraum. Die Einfügevorschau zeigt die geplante Platzierung. Bei Platzmangel bleibt der Stapel unverändert. Mit **Einfügen rückgängig** kannst du die letzte Einfügung im Editor zurücknehmen.

Beim Duplizieren einer Karte zeigt Rotapfel ebenfalls eine Einfügevorschau. **Layout-Vorlagen** sind für den Aufbau eines ganzen Dashboards vorgesehen. Das Anwenden einer Layout-Vorlage ersetzt den aktuellen Layoutentwurf.

## Custom Cards und Lovelace-Ressourcen

Native Home-Assistant-Karten und registrierte Custom Cards werden über ihre regulären Kartenkonfigurationen eingebunden. Während der Alpha-Phase werden ausschließlich aktuelle Rotapfel-Projektexporte unterstützt.

Equinox, Climate Cluster Card und Mushroom sind optionale Erweiterungen. Installiere und registriere die jeweilige Lovelace-Ressource, wenn du den Kartentyp verwendest.

| Karte | Installation |
| --- | --- |
| Equinox | [Im Marketplace öffnen](https://my.home-assistant.io/redirect/marketplace_repository/?owner=KipK&repository=equinox&category=plugin) · [Original-Repository](https://github.com/KipK/equinox) |
| Climate Cluster Card | [Im Marketplace öffnen](https://my.home-assistant.io/redirect/marketplace_repository/?owner=rickyfont94&repository=climate-cluster-card&category=plugin) · [Original-Repository](https://github.com/rickyfont94/climate-cluster-card) |

Unter **Custom-Card-Ressourcen** im Hauptmanager kannst du die verfügbaren Zuordnungen prüfen und Kartentypen für den Layoutmanager freigeben. Alle Custom Cards werden regulär über die Freigabeliste ausgewählt. Suche nach einem Typ, markiere die gewünschten Checkboxen oder verwende **Alle auswählen** / **Alle abwählen**. **Erneut suchen** aktualisiert den Katalog und erhält die Auswahl. Mit **Speichern** wird die Freigabeliste zentral in Home Assistant gespeichert; sie gilt browser- und geräteübergreifend. Neu erkannte Typen müssen ausdrücklich freigegeben werden. Die Freigabe betrifft die direkte Custom-Card-Auswahl und Konfiguration, nicht die Installation von Ressourcen, vorhandene Vorlagen oder importierte Dashboards. Die Erkennung kann abhängig von Ressourcen und Browserregistrierung unvollständig sein. Nicht erkannte Kartentypen können manuell ergänzt werden. Marketplace-Namen werden als mögliche Kartentypen ausgewertet; ihre Nutzbarkeit hängt von der Registrierung ab. Neue Karten verwenden die gemeinsame Größenbestimmung; die Größenfunktion kann auch manuell skalierte Karten neu berechnen. Standardfarben orientieren sich am aktiven Theme. Die Navigationsleiste verwendet eine kompakte Darstellung. Verfügbare Originaleditoren bearbeiten die Kartenoptionen. Individuelle Optionen können auch als YAML oder JSON gepflegt werden.

## Darstellung veröffentlichter Dashboards

Im Layoutmanager stehen **Dashboard-Darstellung** und **Tab-Darstellung** zur Verfügung. Der Dashboard-Hintergrund gilt für alle Tabs, die ihn übernehmen. Jeder Tab kann stattdessen seine eigene Hintergrundfarbe und ein eigenes Bild verwenden. Bilder lassen sich in Home Assistant auswählen, über einen lokalen Bildpfad eintragen oder als PNG, JPEG und WebP bis 640 KiB hochladen. Bildgröße, Position, Wiederholung und Deckkraft sind einstellbar. Die Bilddeckkraft wirkt nur auf das Bild. Hochgeladene Dateien werden auf dieser Home-Assistant-Instanz über einen statischen Bildpfad bereitgestellt. Beim Umzug auf eine andere Instanz müssen die Bilddateien mit übernommen werden.

### Navigation und Raumtabs einstellen

1. Öffne **Layout bearbeiten → Design & Raster → Navigation konfigurieren**. In der Positionierungsfläche gibt es denselben Button in der Werkzeugleiste und auf Mobilgeräten im Werkzeugmenü.
2. Wähle unter **Tab-Navigation** zwischen Manager-Leiste, Navigationsleiste, einzelnen Schaltflächen und keiner Tab-Navigation. Die Manager-Leiste steht oben links. Die Navigationsleiste lässt sich oben mittig, oben links, unten mittig, links oder rechts platzieren.
3. Aktiviere **Raumtabs anzeigen**, wenn Besucher zwischen Räumen wechseln sollen. Bei ausgeblendeten Raumtabs zeigt das Dashboard alle Karten des Tabs an ihren gespeicherten Koordinaten. Im Editor kannst du weiterhin nach Raum arbeiten.
4. Unter **Stil der Dashboard-Navigation** und **Stil der Raumtabs** stellst du Stil, Schriftgröße und Innenabstand getrennt ein. Für aktive und inaktive Tabs lassen sich Schrift- und Hintergrundfarbe separat eingeben. Klicke auf das Farbfeld, um eine Farbe auszuwählen. Mit **Standardfarbe verwenden** stellst du die jeweilige Standardfarbe wieder her. Leere Größenfelder verwenden die Standardwerte.
5. Wähle **Übernehmen** und anschließend **Layout speichern**. Die Positionierungsfläche zeigt die Leisten innerhalb ihres Außenrahmens an der gewählten Position. Einen abweichenden Anzeigenamen für einen einzelnen Tab vergibst du unter **Tab-Darstellung**.

**Kiosk-Modus auf allen Tabs** blendet die Home-Assistant-Seitenleiste und die native Dashboard-Kopfzeile aus. Die gewählte Rotapfel-Tab-Navigation kann weiterhin angezeigt werden. Mit `?rotapfel_exit_kiosk=1` am Ende der URL öffnest du das Dashboard mit Home-Assistant-Seitenleiste. Bei einer URL mit vorhandenen Parametern verwende `&rotapfel_exit_kiosk=1`.

**Layout speichern** überträgt die Darstellungsoptionen auch in eine bestehende Veröffentlichung. Verwende **Veröffentlichung aktualisieren**, wenn du auch Karten, Tab-Struktur oder die neuen Tab-Adressen übernehmen möchtest.

## Dashboard veröffentlichen

1. Prüfe unter **Einstellungen → Dashboards → Ressourcen**, ob `/rotapfel_dashboard_manager/rotapfel-canvas-card.js` als JavaScript-Modul eingetragen ist. Ergänze die Ressource, falls sie fehlt.
2. Speichere den Layoutentwurf und wähle in der Rotapfel-Übersicht **Veröffentlichen**.
3. Wähle **Alle angemeldeten Benutzer**, **Ausgewählte Benutzer** oder **Nur Administratoren**. Bei **Ausgewählte Benutzer** markierst du ein oder mehrere aktive Konten. Das Dashboard erscheint unter seinem Namen direkt in der Seitenleiste. Auch andere Konten können den Namen in der Seitenleiste sehen. Nur ausgewählte Konten können das Layout abrufen.
4. Nach späteren Layoutänderungen speicherst du den Entwurf und wählst **Veröffentlichung aktualisieren**. Bei einer Benutzerfreigabe kannst du dabei auch die Konten ändern.

### Lesbare Dashboard-Links

Bei Freigaben an ausgewählte Benutzer erhältst du Links wie `/rotapfel-shared/wallpanel/erdgeschoss`. Ein ausgewählter Raum ergänzt den Pfad, etwa `/rotapfel-shared/wallpanel/erdgeschoss/bad`. Der Präfix gehört zum Rotapfel-Bereich in Home Assistant. Vorhandene Freigabe-Links mit der internen Dashboard-ID bleiben erreichbar. Wähle für vorhandene Veröffentlichungen einmal **Veröffentlichung aktualisieren**, damit auch die Tab-Adressen lesbare Namen erhalten. Bei gleichen Namen ergänzt Rotapfel eine laufende Nummer.

Reguläre Lovelace-Veröffentlichungen behalten ihren bestehenden Dashboard-Pfad. Der Tab erhält einen lesbaren Pfadabschnitt und der gewählte Raum die optionale Angabe `?raum=bad`. Nach einem Wechsel des Tab-Pfads sollten entsprechende Lovelace-Lesezeichen aktualisiert werden.

Home Assistant prüft die Benutzerfreigabe beim Abrufen des veröffentlichten Rotapfel-Layouts auf dem Server. Entitätsberechtigungen gelten weiterhin separat. Zum Wechsel zwischen einer Benutzerfreigabe und einem regulären Lovelace-Dashboard entfernst du die Veröffentlichung und veröffentlichst das gespeicherte Layout erneut.

Der Rotapfel-Editor selbst ist Administratoren vorbehalten. Der Zugriff auf das veröffentlichte Dashboard richtet sich nach der gewählten Einstellung. Ältere Veröffentlichungen ohne Rotapfel-Kennung müssen für die weitere Verwaltung neu veröffentlicht werden. Über **Veröffentlichung entfernen** kannst du die alte Verknüpfung lösen. Prüfe anschließend den vorhandenen Home-Assistant-Eintrag, bevor du am selben Pfad neu veröffentlichst.

## Sicherungen, Updates und Rückmeldungen

- **Versionen** zeigt den Layoutverlauf und bietet manuelle Sicherungspunkte. Nach einer Wiederherstellung kannst du das veröffentlichte Dashboard separat aktualisieren.
- Ein **JSON-Export** sichert den Rotapfel-Entwurf. Der JSON-Import legt eine eigenständige Kopie an. Prüfe bei einem Import auf einer anderen Instanz die Entitäts-IDs und die Ressourcen der Custom Cards.
- Der **Lovelace-YAML-Export** ist für die Nutzung in Home Assistant gedacht. Er ersetzt die Manager-Sicherung nicht.
- Erstelle vor einem Update eine vollständige Home-Assistant-Sicherung. Beim ersten Start mit dem neuen Layoutmodell werden ältere Karten-, Layout- und Designvorlagen zurückgesetzt. Frühere integrierte funktionale Karten müssen durch installierte Originalkarten ersetzt werden. Installiere das Update über das öffentliche HACS-Repository, starte Home Assistant neu und lade den geöffneten Browser-Tab neu.
- Melde Fehler über die [GitHub-Issues](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/issues). Hilfreich sind die Rotapfel- und Home-Assistant-Version, Gerät und Browser, die Schritte zur Wiederholung und das erwartete und beobachtete Ergebnis. Entferne private Entitätsnamen, URLs und Zugangsdaten aus Screenshots oder Protokollen.

## Lizenz und Herkunft

Historische Lizenzhinweise bleiben in [LICENSE](LICENSE) erhalten.

Der eigenständige Rotapfel Dashboard Manager steht ebenfalls unter der [MIT-Lizenz](LICENSE). Copyright © 2026 Jan Schwamberger.

## Versionshistorie

Änderungen pro Version findest du in den [öffentlichen Release Notes](https://github.com/bax680/rotapfel-homeassistant-dashboard-manager/releases).

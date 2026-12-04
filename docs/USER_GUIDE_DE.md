# Rotapfel Dashboard Control Manager – Benutzeranleitung

Diese Anleitung beschreibt Version 2.0.3. Installiere ausschließlich freigegebene Versionen aus dem öffentlichen HACS-Repository. [English guide](USER_GUIDE_EN.md)

## Installation und Einrichtung

1. **Voraussetzung: Home Assistant Core 2026.11.3 oder neuer.** Verwende HACS, Zugang als Administrator und einen aktuellen Browser. Desktop oder Notebook eignen sich zur vollständigen Bearbeitung. Fire HD und iPhone dienen primär zur Darstellung und Bedienung.
2. Erstelle vor einem Update eine vollständige Home-Assistant-Sicherung. Füge bei Bedarf das öffentliche Rotapfel-Repository in HACS hinzu und installiere die Integration. Nach Installation oder Update Home Assistant neu starten und die Browseransicht neu laden.
3. Füge Rotapfel unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** hinzu. Öffne den Verwaltungsbereich. Wähle die Sprache automatisch aus den HA-Einstellungen oder explizit DE/EN. Administratoren verwalten und veröffentlichen. Veröffentlichungen erscheinen als native HA-Dashboards.

## Dashboards, Profile und Karten

1. Erstelle ein Dashboard und wähle genau ein Geräteprofil: Desktop, Fire HD, iPhone oder Tablet. Öffne das Layout über **Layout bearbeiten**. Unter **Dashboard umbenennen** kannst du den Dashboard umbenennen. Der gewählte Gerätetyp bleibt fest. Für ein weiteres Gerät wähle in der Übersicht **Duplizieren** und das Zielprofil. Original und Kopie sind unabhängig. Ein festes Profil begrenzt die Fläche. Ein dynamisches Profil kann nach unten wachsen.
2. Lege Tabs und bei Bedarf Räume an. Wähle **+ Karte im Tab** für direkte Karten oder füge Karten im gewünschten Raum ein. Raumauswahl und Tabnavigation bestimmen den sichtbaren Inhalt. Mit Kopieren oder Verschieben kann eine Karte zwischen Räumen und Tabs übertragen werden.
3. Originalkarten aus der HA-Auswahl behalten ihre Funktionen. Installiere externe Karten über HACS oder die vorgesehenen HA-Ressourcen. Kontrolliere **Einstellungen → Dashboards → Ressourcen** und aktiviere gewünschte Typen unter **Custom-Card-Ressourcen** im Manager. Das Abwählen eines Typs entfernt keine installierte Ressource, gespeicherte Karte oder Vorlage. Alte funktionale Rotapfel-Karten werden nicht angeboten. Beschriftungen und Platzhalter sind Layout-Hilfen.
4. Öffne den grafischen Originaleditor, wenn er zur Verfügung steht. Andernfalls verwende YAML oder JSON. Die Textansicht zeigt die vollständige Konfiguration. Unbekannte verschachtelte Objektfelder, die ein grafischer Editor auslässt, bleiben erhalten. Entferne solche Felder bei Bedarf ausdrücklich in YAML/JSON. Formatierung und Kommentare werden beim strukturellen Roundtrip nicht zugesichert. Ungültige Eingaben korrigieren, bevor du übernimmst. Parserfehler nennen Zeile und Spalte, wenn sie verfügbar sind. Bei einem Fehler bleibt die zuletzt gültige Konfiguration erhalten.

## Positionierung, Geometrie und Vorlagen

- Öffne die Positionierungsfläche, ziehe Karten und ändere die Größe mit den Griffen. Raster und Magnet sind optional. Kollisionsketten können Nachbarn bewegen und behalten deren Größen bei.
- Ideale Größe und Rahmen-Fit ermitteln Maße anhand der verfügbaren Kartenoberfläche. Bei der automatischen Platzwahl werden zu kleine Lücken übersprungen. Eine neu automatisch platzierte Karte kann bei einer späteren ersten Messung einmalig umziehen. Manuelle Änderungen haben Vorrang.
- Der Canvas-Abstand gilt beim Einfügen. Ohne eigenen Wert ist der Fallback 8 px. Explizite 0, 8 und 20 px sind möglich. Im Positionsmanager gilt der separate Abstand für **Anordnung und Verteilung**. Er wird mit dem Dashboard gespeichert, sobald du das Layout speicherst.
- Wähle mehrere Karten für horizontale oder vertikale Verteilung und Ausrichtung an der Referenz. Gruppen verbinden Karten. Im Gruppenmodus „beibehalten“ wird ihre relative Geometrie nicht geändert. Die automatische Suche arbeitet mit Gruppenblöcken, Grenzen und Hindernissen. Bei erfolgloser Suche bleiben Positionen unverändert. Reduziere den Abstand, wähle weniger Karten, vergrößere die Fläche oder ordne manuell an. Eine begrenzte erfolglose Suche beweist keine mathematische Unmöglichkeit. **Gruppen auflösen** ist standardmäßig aus. Aktiviere die Option für eine Einzelanordnung der betroffenen Karten. Abbrechen oder Rückgängig stellt Positionen und Gruppenzugehörigkeiten wieder her.
- Wähle einen Bereichsrahmen an Linie, Beschriftung oder Griff aus. Mit **Rahmen an Karten anpassen** umschließt er seine gruppierten Karten mit Abstand für die Beschriftung. **Karten im Rahmen horizontal verteilen** und **Karten im Rahmen vertikal verteilen** zentrieren die Karten quer zur gewählten Richtung. Die freien Abstände zwischen den Karten und zu den nutzbaren Innenkanten sind bis auf Pixelrundung gleich. Eine einzelne Karte wird mittig platziert. Sind Ausweichbewegungen aktiviert, kann ein anderer Rahmen samt seinen Karten verschoben werden. Der eingestellte Abstand gilt zwischen den Außenkanten.
- Speichere eine Karte in der Kartenbibliothek und füge eine Einzel- oder Mehrfachauswahl als Vorlage ein. Verwendete Kopien sind unabhängig. Layoutvorlagen umfassen Tabs/Räume und Geometrie, Designvorlagen Gestaltung und Anzeige. Prüfe vor Anwendung Zielprofil und aktuelle Daten. Inkompatible Altformate werden nicht automatisch migriert.

## Vorschau, Navigation und Veröffentlichung

Aktiviere bei Bedarf **Tab- und Raum-Miniaturen anzeigen**. Die lokale Dashboard-Einstellung zeigt proportionale Rahmen und Titel aller Tabs und Räume einschließlich tiefer liegender Karten. Sie ändert keine gespeicherte Geometrie. Nur die aktive Vorschau rendert echte Karten. Prüfe Tab-/Raumposition und Beschriftungen bei schmalen Ansichten. Die native Menüschaltfläche nutzt die HA-Seitenleiste. Kioskmodus und Benutzerpräferenzen bestimmen, ob sie erscheint.

Klicke auf **Layout speichern** und wechsle zur **Übersicht**. Klicke als Administrator beim Dashboard auf **Veröffentlichen**. Öffne bei späteren Änderungen **Layout bearbeiten**, speichere erneut, wechsle zur **Übersicht** und bestätige **Veröffentlichung aktualisieren**. Angezeigte Bedienelemente verleihen keine zusätzlichen HA-Rechte.

Wähle **Alle angemeldeten Benutzer** oder **Nur Administratoren (Seitenleistensichtbarkeit)**. **Veröffentlichungsmodus ändern** passt die native Sichtbarkeit an. Eine Öffnung für alle angemeldeten Benutzer erfordert eine Bestätigung. Die Einstellung **Nur Administratoren (Seitenleistensichtbarkeit)** verbirgt den Seitenleisteneintrag vor Standardbenutzern. Im isolierten Test mit HA Core 2026.11.3 konnten angemeldete Standardbenutzer die native Konfiguration weiterhin abrufen. Vertrauliche Konfiguration gehört daher nicht in ein solches Dashboard.

Beim Update werden frühere individuelle Veröffentlichungen deaktiviert. Entwürfe, Layout und Verlauf bleiben erhalten. Alte Freigabe-URLs liefern danach keine Konfiguration. Eine schon geladene Ansicht kann im Browser noch sichtbar sein. Wähle zur erneuten Veröffentlichung bewusst einen der beiden nativen Modi.

Der Manager bearbeitet native Dashboards, die er eindeutig anhand von Pfad, Home-Assistant-ID und Rotapfel-Kennung zuordnen kann. Fremde Dashboards werden nicht übernommen. Bearbeite dasselbe veröffentlichte Dashboard nicht gleichzeitig im Manager und in der nativen Home-Assistant-Verwaltung. Home Assistant führt die Prüfung und die anschließende native Änderung getrennt aus.

Im Home-Assistant-Benutzerprofil kannst du die Seitenleiste persönlich anpassen und, sofern angeboten, ein Standard-Dashboard wählen. Das verändert keine Berechtigungen. HA Core 2026.11.3 ist die technische und praktische Testbasis. Neuere Versionen werden im Rahmen der Versionspflege berücksichtigt.

## Sicherung und Rückkehr zum gesicherten Stand

Die Projektsicherung ist auf 8 MiB begrenzt. Enthaltene Rotapfel-Bilder sind zusammen auf 4 MiB Rohdaten und 64 Dateien begrenzt, je Bild auf 640 KiB und 8 Megapixel. PNG, JPEG und WebP ohne Animation werden unterstützt. Sichere bei Platzmangel einzelne Dashboards.

**Dekorative Hintergrundbilder:** Wer die Bild-URL kennt und deinen Home-Assistant-Server erreichen kann, kann das Bild auch ohne Anmeldung oder einen Seitenleisteneintrag abrufen. Ein Freigabeentzug sperrt die statische Bild-URL nicht. Verwende keine vertraulichen oder sensiblen Bilder.

- **Projekt sichern** exportiert die verwalteten Dashboards und gemeinsamen Karten-, Layout- und Designvorlagen sowie die Freigabeliste. Im Dashboard-Menü exportiert die einzelne **Sicherung** nur das gewählte Dashboard. Die Sicherungen haben Format- und Versionsmetadaten.
- Aktuelle Manager-Sicherungen enthalten die verwendeten, im Manager hochgeladenen Hintergrundbilder. Bewahre ältere Sicherungen zusammen mit den zugehörigen Bilddateien auf. Home-Assistant-Entitäten, externe Ressourcen, fremde Hintergrunddateien und Veröffentlichungsrechte separat sichern. Die vorhandene Hintergrund-URL ist keine Freigabe für vertrauliche Bilder. Die Manager-Sicherung ersetzt keine HA-Systemdatensicherung. Dateien mit erkennbaren Zugangsdatenfeldern werden abgelehnt. Prüfe Sicherungen vor Weitergabe selbst auf Geheimnisse.
- **Import** stellt eine eigenständige Kopie wieder her. Ein Projektimport fügt unabhängige Dashboards hinzu. Abweichende vorhandene gemeinsame Einstellungen führen zu einem Konflikt. Verwende dafür eine leere isolierte Testinstanz statt vorhandene Bibliotheken zu überschreiben.
- **Dashboard wiederherstellen** im Menü des Ziel-Dashboards ersetzt nach ausdrücklicher Bestätigung dessen Layout. Der bisherige Stand wird im Versionsverlauf gesichert. Verwaltete Identität und Veröffentlichung bleiben bis zur gesonderten Aktualisierung erhalten.
- Im **Versionsverlauf** werden bestehende automatische und manuelle Sicherungspunkte angezeigt. Prüfe den Zielstand, stelle ihn wieder her und veröffentliche erst nach Kontrolle erneut. Fehlerhafte oder inkompatible Sicherungen behalten ihren Originalstand. Bei alten Formaten Originaldatei und HA-Systembackup behalten und nur bestätigte aktuelle Layoutdaten manuell neu aufbauen. Bei einer nötigen vollständigen Rückkehr das zuvor erstellte HA-Backup nach HA-Verfahren verwenden.

## Fehlerbehebung

- **Karte lädt nicht oder Rahmen passt nicht:** Bei einem Ressourcenfehler prüfe Typ, Ressourcenpfad und Registrierung. Die Meldung beschreibt die erkennbare Ursache. Stelle die Testressource wieder bereit und nutze **Erneut laden** in der Vorschau. Vorhandene Konfiguration und Position bleiben bestehen. Nicht jede externe Karte lässt sich bei geschlossenem Shadow DOM, internem Clipping oder verspäteten Inhalten automatisch vermessen. Prüfe und korrigiere den Rahmen bei Bedarf manuell.
- **Übertragung oder Anordnung passt nicht:** Prüfe Profil, Platz, Abstände und Hindernisse.
- **Veröffentlichung weicht ab:** Vergleiche dasselbe gespeicherte Layout, Profil und vergleichbare Fenstermaße. Prüfe die Seitenleistensichtbarkeit bei Bedarf mit einem separaten Standardbenutzer.
- **Wiederherstellung scheitert:** Prüfe Sicherungsformat und Ziel. Hat sich das Ziel geändert, lade neu und bestätige erneut.
- **Versionsanzeige ist veraltet:** Starte Home Assistant neu und lade die Browseransicht neu.

# Rotapfel Dashboard Manager – Benutzeranleitung

[English guide](USER_GUIDE_EN.md)

Mit dem Dashboard Manager platzierst du Karten in Home Assistant frei auf der gewünschten Fläche. Du kannst zum Beispiel eine große Wetterkarte links und mehrere kleine Lichtschalter direkt daneben anordnen. Die Karten dürfen sich Kante an Kante berühren. Beim Einfügen kannst du den Abstand auf **0 px** setzen. Raster und Hilfslinien helfen dir bei der Ausrichtung.

**Weitere Funktionen**

- Dashboards für Smartphone, Tablet und Wandpanel gestalten
- Tabs, Räume und Navigationsleisten einrichten
- Karten in Bereichsrahmen gruppieren und als Vorlagen wiederverwenden
- Farben und Hintergrundbilder anpassen
- Dashboards importieren, sichern und wiederherstellen

[Mein erstes Dashboard](#3-mein-erstes-dashboard) · [Bestehendes Dashboard importieren](#5-bestehende-dashboards-importieren) · [Hilfe bei Problemen](#14-fehlerbehebung-und-rückmeldungen)

## Inhaltsverzeichnis

**Teil A · Einstieg**

- [1. Installation und Einrichtung](#1-installation-und-einrichtung)
- [2. Orientierung im Manager](#2-orientierung-im-manager)
- [3. Mein erstes Dashboard](#3-mein-erstes-dashboard)

**Teil B · Dashboards erstellen und bearbeiten**

- [4. Dashboards und Geräteprofile verwalten](#4-dashboards-und-geräteprofile-verwalten)
- [5. Bestehende Dashboards importieren](#5-bestehende-dashboards-importieren)
- [6. Tabs und Räume organisieren](#6-tabs-und-räume-organisieren)
- [7. Karten und Vorlagen](#7-karten-und-vorlagen)
- [8. Karten frei positionieren](#8-karten-frei-positionieren)
- [9. Bereichsrahmen und Gruppen](#9-bereichsrahmen-und-gruppen)
- [10. Design und Hintergrundbilder](#10-design-und-hintergrundbilder)
- [11. Navigation und automatischer Startbildschirm](#11-navigation-und-automatischer-startbildschirm)

**Teil C · Veröffentlichen und pflegen**

- [12. Vorschau, Speichern und Veröffentlichen](#12-vorschau-speichern-und-veröffentlichen)
- [13. Sichern und Wiederherstellen](#13-sichern-und-wiederherstellen)
- [14. Fehlerbehebung und Rückmeldungen](#14-fehlerbehebung-und-rückmeldungen)

## Teil A · Einstieg

<a name="installation-und-einrichtung"></a>
<a name="1-installieren-und-öffnen"></a>

## 1. Installation und Einrichtung

Du brauchst Home Assistant Core ab 2026.11.3, HACS, ein Administratorkonto und einen aktuellen Browser. Am Desktop oder Notebook hast du zum Einrichten am meisten Platz.

### Dashboard Manager installieren und öffnen

1. Öffne **HACS / Marketplace** und suche nach **Rotapfel Dashboard Manager**. Öffne den Treffer und wähle **Herunterladen**.
2. Starte Home Assistant neu. Öffne **Einstellungen → Geräte & Dienste → Integration hinzufügen** und wähle den Dashboard Manager.
3. Öffne in der Seitenleiste **Rotapfel Dashboard Manager** (1). In der Dashboard-Übersicht kannst du die Sprache von Home Assistant übernehmen oder Deutsch bzw. Englisch wählen.

![1. Installieren und öffnen](assets/area-frame-de.png)

### Eine vorhandene Installation aktualisieren

Sichere zuerst Home Assistant vollständig. Installiere das Update in HACS, starte Home Assistant neu und lade den Browser neu. Die bestehende Integration bleibt eingerichtet.

Zeigt der Dashboard Manager nach einem Update verschiedene Frontend- und Backend-Versionen, speichere offene Layoutänderungen und wähle **Optionen → Frontend neu laden**. In der Übersicht findest du unter **Optionen** je nach Version **Fehler melden** oder **Änderungen testen**.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="weitere-schritte-im-editor"></a>

## 2. Orientierung im Manager

Ein **Dashboard** enthält dein Layout für ein **Geräteprofil**. Ein **Tab** ist eine Seite, etwa „Home“. Er kann direkte Karten wie das Wetter und **Räume** wie Küche und Bad enthalten. Ein **Bereichsrahmen** fasst Karten innerhalb eines solchen Bereichs zusammen, ohne einen Raum anzulegen.

![Die drei Arbeitsansichten und ihre Aufgaben](assets/wall-panel-create-steps.svg)

1. **Übersicht** (1) – Suche oder filtere Dashboards. Wähle **Layout bearbeiten** auf der gewünschten Kachel.
2. **Layouteditor** (2) – Wähle links unter **Bereiche** den Inhalt, in der Mitte unter **Karten** die Karte und rechts unter **Kartenoptionen** eine Aktion.
3. **Positionierungsfläche** (3) – Öffne **Karten positionieren →**. Hier setzt du Maße und Position. **Zurück zum Layout-Editor** führt zum Entwurf. Speichere dort mit **Layout speichern**.

Aktiviere bei Bedarf **Tab- und Raum-Miniaturen anzeigen**. Die lokale Dashboard-Einstellung zeigt proportionale Rahmen und Titel aller Tabs und Räume einschließlich tiefer liegender Karten. Sie ändert keine gespeicherte Geometrie. Nur die aktive Vorschau rendert echte Karten. Prüfe Tab-/Raumposition und Beschriftungen bei schmalen Ansichten. Die native Menüschaltfläche nutzt die HA-Seitenleiste. Kioskmodus und Benutzerpräferenzen bestimmen, ob sie erscheint.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="praxisbeispiel--vom-wandpanel-entwurf-zur-veröffentlichung"></a>
<a name="2-dashboard-anlegen"></a>
<a name="3-erste-karte-hinzufügen"></a>
<a name="4-karte-positionieren"></a>
<a name="5-speichern-und-veröffentlichen"></a>

## 3. Mein erstes Dashboard

Beginne nach der [Einrichtung](#1-installation-und-einrichtung) in der leeren Übersicht. Für „Mein Zuhause“ brauchst du einen vorhandenen Temperatursensor.

### Dashboard anlegen

**(2)** Klicke auf **+ Dashboard erstellen**. Gib **Mein Zuhause** ein, wähle dein **Standard-Geräteprofil**, etwa **Fire HD**, und klicke auf **Speichern**. Wähle auf der neuen Kachel **Layout bearbeiten**.

![2. Dashboard anlegen](assets/wall-panel-create.png)

### Erste Karte hinzufügen

**(3)** Lege mit **+ Tab** den Tab **Home** an. Öffne **Tab-Aktionen → + Karte im Tab**. Suche nach **sensor**, wähle die eingebaute Home-Assistant-Karte **Sensor** und klicke auf **Karte hinzufügen**. Wähle einen vorhandenen Temperatursensor und klicke auf **Übernehmen**. Unter **Direkte Tab-Karten** erscheint die Kachel mit dem Messwert.

![3. Erste Karte hinzufügen](assets/layout-overview-de.png)

### Karte positionieren

**(4)** Öffne **Karten positionieren →**. Ziehe die Karte an die gewünschte Stelle. Ziehe an der unteren rechten Ecke, um die Größe zu ändern. Klicke auf **Zurück zum Layout-Editor**.

![4. Karte positionieren](assets/wall-panel-position.png)

### Speichern und veröffentlichen

**(5)** Klicke auf **Layout speichern** und **← Übersicht**. Wähle bei **Mein Zuhause** die Schaltfläche **Veröffentlichen**. Wähle den **Zugriff** und bestätige mit **Veröffentlichen**. Über **Mehr → Öffnen** siehst du die Karte auf dem neuen Dashboard.

![5. Speichern und veröffentlichen](assets/wall-panel-publish.png)

Dein Sensor ist jetzt im neuen Home-Assistant-Dashboard sichtbar. Für spätere Änderungen siehe [12. Vorschau, Speichern und Veröffentlichen](#12-vorschau-speichern-und-veröffentlichen).

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

## Teil B · Dashboards erstellen und bearbeiten

<a name="dashboards-profile-und-karten"></a>

## 4. Dashboards und Geräteprofile verwalten

### Dashboard anlegen oder umbenennen

1. Wähle **+ Dashboard erstellen**, einen Namen und ein Standard-Geräteprofil wie Fire HD. Wähle **Speichern**.
2. Wähle an der Kachel **Mehr → Dashboard umbenennen** und bestätige den neuen Namen. Der Gerätetyp bleibt erhalten.

### Arbeitsfläche festlegen

Öffne **01 · Design & Raster → Dashboard-Maße / Raster**. Wähle **Feste Pixelgröße** für bekannte Maße in CSS-Pixeln oder **Variabel** für eine flexible Fläche. Eine breite feste Fläche kann horizontal scrollbar sein. Wähle **Übernehmen** und **Layout speichern**.

### Dasselbe Layout für ein zweites Gerät verwenden

1. Klicke in der **Übersicht** beim Ausgangsdashboard auf **Mehr → Duplizieren**, gib der Kopie einen eigenen Namen und wähle das Zielprofil, etwa **iPhone**.
2. Prüfe in der Vorschau, ob Karten oder Rahmen über die Zielfläche hinausragen. Öffne die Kopie über **Layout bearbeiten** und ordne die Elemente für das zweite Gerät an.
3. Falls du später nur die Farbgestaltung abgleichen möchtest, öffne in der Kopie **Farbeinstellungen aus anderem Profil übernehmen** und wähle das Quelllayout. Prüfe anschließend Hintergrund, Navigation und die Farben zugeordneter Tabs und Rahmen. Positionen und Karteneinstellungen bleiben erhalten.

### Ein Dashboard löschen

**Achtung:** Sichere den Entwurf vor dem Löschen nach [Kapitel 13](#13-sichern-und-wiederherstellen). Kontrolliere Name und Gerät. Entferne eine aktive Veröffentlichung zuerst wie in [Kapitel 12](#12-vorschau-speichern-und-veröffentlichen). Wähle anschließend **Mehr → Dashboard endgültig löschen** und bestätige erst nach Prüfung des Ziels.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="bestehendes-home-assistant-dashboard-importieren"></a>

## 5. Bestehende Dashboards importieren

Öffne **Optionen → HA-Dashboard importieren** in der Übersicht. Du erhältst eine eigene Kopie. Für eine JSON-Datei des Dashboard Managers nutze [die Wiederherstellung](#13-sichern-und-wiederherstellen).

### Direkt aus Home Assistant übernehmen

1. Wähle als Quelle **Aus Home Assistant auswählen**.
2. Wähle unter **Dashboard** ein manuell konfiguriertes Dashboard. Lies bei fehlender Eignung den Hinweis zur Quelle.

### Vollständige YAML einfügen

1. Wähle **Dashboard-YAML einfügen**. Füge die komplette Lovelace-Konfiguration mit allen Ansichten ein, auch wenn sie aus einer anderen Installation stammt.
2. Prüfe bei internen Links den **Quellpfad für interne Links**. Gib den ursprünglichen Dashboard-Pfad ohne führenden Schrägstrich an, wenn die Zuordnung unklar ist.

### Vorschau und Sichtbarkeit für beide Wege

1. Gib **Name der Kopie** und **Zielprofil** an.
2. Wähle die Sichtbarkeit und öffne **Importvorschau anzeigen**. Prüfe Karten, fehlende Ressourcen, interne Links und die Anordnung.

Importierbar sind explizite Panel-, Masonry-, Sections- und Sidebar-Ansichten, auch gemischt und mit Unteransichten. Stacks und Grids bleiben als Einheit bearbeitbar. Bei Masonry, Sections und Sidebar berechnet die Vorschau ein Raster für das Zielprofil. Prüfe die Abschnittsgrenzen, die Spalten und die Hinweise zu Ansichtsmerkmalen anhand der Vorschau. Die ursprüngliche automatische Anordnung von Home Assistant kann je nach Bildschirmbreite abweichen. Fehlende Entitäten und nicht verfügbare oder noch nicht geladene Custom Cards werden an der betroffenen Karte angezeigt. Automatisch erzeugte und strategiegesteuerte Quellen werden abgewiesen. Ungeklärte interne Links sperren die Veröffentlichung.

Wähle beim Import unter **Sichtbarkeit bei Veröffentlichung** zwischen **Originale Sichtbarkeitsregeln übernehmen**, **Rotapfel – Alle Benutzer** und **Rotapfel – Nur Administratoren**. Die Auswahl ist auch beim Veröffentlichen, Aktualisieren und Ändern des Veröffentlichungsmodus verfügbar. Vor einer Rotapfel-Freigabe siehst du die betroffenen Regeln und bestätigst die mögliche Erweiterung der Sichtbarkeit. Die Originalregeln bleiben in der Kopie gespeichert.

Der Originalmodus unterstützt Benutzer-, Zustands-, Zahlen- und Bildschirmbedingungen sowie UND, ODER und NICHT an Karten und Abschnitten. Regeln in nativen Stacks, Grids und bedingten Karten bleiben an der betroffenen Karte wirksam. Die native Sichtbarkeit einer Ansicht oder Unteransicht bestimmt, ob berechtigte Benutzer den Tab in der Navigation sehen. Sie schützt den Inhalt nicht vor einem direkten Aufruf. Eine leere Karten-Regelliste erzeugt keine Einschränkung.

Nicht übertragbare Regeln erscheinen mit Ansicht, Element und Ursache in der Importvorschau und vor dem Veröffentlichen. Nutze **Regel bearbeiten**, **Betroffene Karte öffnen** oder wähle eine andere Sichtbarkeit. Bestätige eine Änderung der Importkopie und wähle **Veröffentlichung erneut prüfen**. Home Assistant steuert die Zugriffsrechte. Auch im Administratormodus kann die Dashboard-Konfiguration für angemeldete Benutzer abrufbar bleiben.

**Wichtig:** Im Originalmodus verhindern nicht zuverlässig übertragbare Regeln die Veröffentlichung. Eine andere Sichtbarkeit kann den Nutzerkreis erweitern.

### Kopie speichern

Bestätige mit **Als neues Layout speichern**. Bearbeite die Kopie unter **Layout bearbeiten**. Das Quelldashboard bleibt erhalten. Wenn die Kopie als HA-Dashboard verfügbar sein soll, veröffentliche sie separat.

**Abbrechen** verwirft die Vorschau. Hat sich die Quelle geändert, lies sie erneut ein.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)



## 6. Tabs und Räume organisieren

### Tabs und Räume anlegen und umbenennen

1. Wähle **+ Tab** und gib einen Namen ein. Ändere ihn über **Tab-Aktionen → Tab umbenennen**.
2. Wähle im aktiven Tab **+ Raum**. Ändere den Namen über **Raumaktionen → Umbenennen**.
3. Wähle **Tab-Aktionen → + Karte im Tab** für eine direkte Karte oder im gewünschten Raum **+ Karte hinzufügen**. Mit **In anderen Raum/Tab…** kannst du eine Karte neu zuordnen.

### Sortieren und ausblenden

Ziehe Tabs und Räume an die gewünschte Stelle oder nutze die Pfeile. In der Übersicht führt **Mehr → Tabs und Räume sortieren** hierher.

Unter **Tab-Aktionen** oder **Raumaktionen** entfernst du den Haken bei **In Navigationsleiste anzeigen** bzw. **In Raumleiste anzeigen**. Im Editor bleiben ausgeblendete Einträge wählbar. Direktlinks funktionieren weiterhin. Ausblenden schützt keine Inhalte. Ohne sichtbare Einträge entfällt die Leiste.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="mehrere-karten-und-navigation"></a>

## 7. Karten und Vorlagen

### Karten hinzufügen und konfigurieren

Originalkarten aus der HA-Auswahl behalten ihre Funktionen. Installiere externe Karten über HACS oder die vorgesehenen HA-Ressourcen. Kontrolliere **Einstellungen → Dashboards → Ressourcen** und aktiviere gewünschte Typen unter **Optionen → Custom-Card-Ressourcen** im Manager. Das Abwählen eines Typs entfernt keine installierte Ressource, gespeicherte Karte oder Vorlage. Alte funktionale Karten des Dashboard Managers werden nicht angeboten. Beschriftungen und Platzhalter sind Layout-Hilfen. Wähle im gewünschten Raum **+ Karte hinzufügen** oder **Tab-Aktionen → + Karte im Tab**. Für eine vorhandene Karte öffne **Karte konfigurieren**.

Öffne den grafischen Originaleditor, wenn er zur Verfügung steht. Andernfalls verwende YAML oder JSON. Die Textansicht zeigt die vollständige Konfiguration. Unbekannte verschachtelte Objektfelder, die ein grafischer Editor auslässt, bleiben erhalten. Entferne solche Felder bei Bedarf ausdrücklich in YAML/JSON. Formatierung und Kommentare werden beim Wechsel zwischen den Editoren nicht zugesichert. Ungültige Eingaben korrigieren, bevor du übernimmst. Parserfehler nennen Zeile und Spalte, wenn sie verfügbar sind. Bei einem Fehler bleibt die zuletzt gültige Konfiguration erhalten.

### Live-Vorschau beim Bearbeiten

Der Karteneditor und **Design bearbeiten** zeigen eine Live-Vorschau. Änderungen im grafischen Editor, in YAML oder JSON und an den Designeinstellungen sind vor dem Übernehmen sichtbar. Bei ungültiger Eingabe bleibt die letzte gültige Vorschau stehen. **Übernehmen** übernimmt den Entwurf ins Layout. **Abbrechen** verwirft ihn. Auf schmalen Bildschirmen kannst du **Live-Vorschau** unter den Einstellungen aufklappen.

Kartenbedienelemente sind in der Vorschau gesperrt. Der Dashboard Manager stellt aktuelle Entitätszustände bereit und erlaubt ausgewählte Leseabfragen für Zustände, Verlauf, Statistik und Kalender. Schreibzugriffe und Dienstaufrufe der Vorschaukarte sind gesperrt. Custom Cards mit anderen Datenabfragen können unvollständig erscheinen.

Wenn eine Vorschau in einer Vorabversion fehlschlägt, öffne **Technische Details** und wähle **Diagnose kopieren**. Du kannst die angezeigte Diagnose im Testbericht freiwillig beifügen und vor dem Absenden auf GitHub prüfen.

### Karten auswählen, kopieren und entfernen

Markiere die Kästchen in **Karten** oder nutze **Alle auswählen**. Mit Tab und Leertaste kannst du einzelne Kacheln markieren. Sortieren erhält die Auswahl. Ein Bereichswechsel hebt sie auf.

- **Auswahl kopieren** merkt sich eine unabhängige Kopie bis zum nächsten Kopieren. Wechsle das Ziel und wähle **Karten einfügen**. Falls der direkte Bereich noch fehlt, wähle **Im Tab einfügen**.
- **Auswahl duplizieren** markiert die neuen Kopien. **Auswahl verschieben** fragt nach Tab und Zielbereich. Fehlt Platz, bleibt der Entwurf unverändert.
- **Ausgewählte Karten löschen** betrifft nur die markierten Karten. **Alle Karten aus Raum löschen** erhält den Raum. Unter **Tab-Aktionen** leert **Alle Karten aus Tab löschen** zunächst nur den direkten Bereich. Schließe Räume ausdrücklich ein und kontrolliere die Gesamtzahl.
- **Rückgängig** und **Wiederholen** gelten jeweils für den gesamten Vorgang. Nutze sie vor anderen Bearbeitungen. Speichere das Layout und aktualisiere die Veröffentlichung separat.

Nach einer einzelnen Duplizierung zeigen Haken und Kartenoptionen auf die Kopie. Beim Duplizieren mehrerer Karten ist keine einzelne Karte aktiv. Um zweimal einzufügen, wähle zweimal **Karten einfügen**. Einmal **Rückgängig** entfernt nur den zweiten Satz, **Wiederholen** bringt ihn zurück.

### Die passende Vorlage wählen

| Vorlage | Inhalt | Einstieg |
|---|---|---|
| Karte | Konfiguration und Gestaltung als unabhängige Kopie | Kartenoptionen → In Kartenbibliothek speichern |
| Design | Darstellung für kompatible Karten | Design → Designvorlagen |
| Layout | Tabs, Räume und Positionen | 02 · Geräteprofile & Vorlagen → Layout-Vorlagen |

Die Bibliothek unterstützt auch mehrere Vorlagen über **Auswahl einfügen**. Die Kopien sind unabhängig. Inkompatible Altformate werden nicht automatisch umgewandelt.

### Kartenvorlage aktualisieren und einsetzen

Wähle **In Kartenbibliothek speichern**. Bei gleichem Namen (auch mit anderer Großschreibung oder äußeren Leerzeichen) ersetzt **Aktualisieren** die Vorlage mit der neuen Konfiguration und Gestaltung. Bereits eingefügte Karten behalten ihren bisherigen Stand. **Abbrechen** oder Esc verwirft den Austausch. Für eine zweite Vorlage gib einen anderen Namen ein.

Für weitere Karten kannst du **Vorlage im Tab** oder im gewählten Raum **Gespeicherte Vorlagen** nutzen. Prüfe das Ziel und bestätige den Einfügevorschlag. Direkte Tab-Karten und jeder Raum haben ihre eigene Reihenfolge. Speichere das Layout nach dem Sortieren.

Prüfe bei einer Layoutvorlage vor dem Anwenden das Zielprofil und sichere das vorhandene Layout.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="karten-und-rahmen-positionieren"></a>
<a name="positionierung-geometrie-und-vorlagen"></a>

## 8. Karten frei positionieren

### Abstand beim Einfügen einstellen

1. Öffne im Layouteditor **01 · Design & Raster → Dashboard-Maße / Raster**.
2. Trage unter **Rasterabstand (Pixel)** zum Beispiel **0 px** für Kante an Kante oder **8 px** für den üblichen Zwischenraum ein. Wähle **Übernehmen**.
3. Prüfe bei abweichenden Tab-Einstellungen **Tab-Aktionen → Tab-Maße / Raster**. Aktiviere **Dashboard-Einstellungen übernehmen** oder lege den Abstand für den Tab fest.
4. Füge eine Karte ein und speichere das Layout. Der Abstand gilt beim Einfügen. Vorhandene Karten bleiben an ihrem Platz. Innenabstände, Rundungen und Schatten der Karte können auch bei 0 px sichtbar bleiben.

### Eine Karte verschieben und die Größe einstellen

1. Öffne **Karten positionieren →**. Wähle unter **Raum** die direkten Tab-Karten oder den gewünschten Raum. Nutze **Einpassen** für die Übersicht oder **100 %** für Details. Wechsle auf kleinen Touchscreens bei Bedarf von **Scrollen** zum Verschieben.
2. Ziehe die Karte an der Fläche. **Raster**, **Magnet** und **Hilfslinien** helfen beim Ausrichten. Halte Alt/Option gedrückt, um das Einrasten kurz auszuschalten.
3. Die rechte Kante (1) ist für die Breite vorgesehen, die Unterkante (2) für die Höhe und die Ecke (3) für beide Maße.
4. **Wenn sich beide Maße zugleich ändern oder die Karte verrutscht**, öffne **01 · Position, Größe & Rahmen**. Lass X und Y unverändert, ändere nur **Breite** oder **Höhe** und wähle **Position und Größe übernehmen**. Kontrolliere beide Maße vor dem Speichern.

![Griffe für Breite, Höhe und beide Maße](assets/wall-panel-position-steps.svg)

Der Rahmen reserviert Platz. Karten mit eigener Höhe oder festem Seitenverhältnis können darin freie Fläche lassen. **Rahmen automatisch anpassen** verkleinert den Rahmen um den sichtbaren Inhalt, soweit dieser messbar ist. Prüfe das Ergebnis und kehre mit **Zurück zum Layout-Editor** zurück.

Ideale Größe und Rahmen-Fit ermitteln Maße anhand der verfügbaren Kartenoberfläche. Bei der automatischen Platzwahl werden zu kleine Lücken übersprungen. Eine neu automatisch platzierte Karte kann bei einer späteren ersten Messung einmalig umziehen. Manuelle Änderungen haben Vorrang.

### Ausrichten, verteilen und Kollisionen vermeiden

1. Markiere zuerst die Referenzkarte und dann weitere Karten mit Strg/Cmd. Öffne **02 · Anordnen, Ausrichten & Verteilen**.
2. Wähle eine **Ausrichtung** oder **Horizontal verteilen** bzw. **Vertikal verteilen**. **Abstand für Anordnung und Verteilung (px)** gilt hier unabhängig vom Rasterabstand.
3. Aktiviere **Nachbarkarten beim Verschieben automatisch weiterschieben** nur, wenn Nachbarn ausweichen dürfen. Auch ein belegter Rahmen kann mitwandern. Kontrolliere das Ergebnis. Bei Platzmangel verringere den Abstand, wähle weniger Karten oder ordne manuell an.

### Reihenfolge für ein Handy und Ebenen

Für eine schmale Ansicht sortiere zuerst die Karten durch Ziehen, Pfeile oder Eingabe einer Nummer ab 1. Sortieren allein ändert keine freien Positionen. Wähle für eine Liste eine Spalte.

Klappe unter **02 · Anordnen, Ausrichten & Verteilen** die **Kartenreihenfolge** auf. Wähle Spaltenzahl und Richtung, dann **Anordnung prüfen**. Bestätige die Vorschau oder brich ab. Bei zwei Spalten stehen 1 und 2 zeilenweise nebeneinander, spaltenweise untereinander (bei vier Karten). Gruppen bleiben zusammen, sofern du sie unter 02 nicht auflöst. Bei Platzmangel wird keine Teilanordnung übernommen. Mit **Rückgängig** stellst du die vorherige Anordnung wieder her.

Unter **04 · Ebenenverwaltung** legst du fest, welche Karte im Vordergrund liegt. **Ganz nach vorne** hebt die gewählte Karte an. Das verändert weder die Abstände noch die Kollisionsprüfung.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="bereichsrahmen-erstellen-und-gestalten"></a>
<a name="bereichsrahmen-nachträglich-bearbeiten"></a>
<a name="beschriftung-des-bereichsrahmens"></a>

## 9. Bereichsrahmen und Gruppen

### Kartengruppe oder Bereichsrahmen wählen

Für gemeinsames Verschieben ohne sichtbaren Rahmen markiere mehrere Karten und öffne **03 · Kartengruppen → Auswahl gruppieren**. Ziehe ein Mitglied, um die Gruppe zu bewegen. Die Größen bleiben individuell. **Gruppe auflösen** trennt die Karten wieder. Für eine Beschriftung und einen gemeinsamen Hintergrund verwende **05 · Bereichsrahmen**.

### Ausgewählte Karten einrahmen

Öffne **Karten positionieren → Bereichsrahmen**. Wähle im Feld **Raum** einen Raum oder **Direkte Tab-Karten**.

**(1)** Wähle eine Karte auf der Fläche oder unter **Kartenauswahl**. Für mehrere Karten verwende Strg/Cmd oder den Touch-Auswahlmodus.

![1. Wetterkarte in der Positionierungsfläche ausgewählt](assets/frame-selection-de.png)

**(2)** Trage unter **Neuer Rahmen** die Beschriftung ein und stelle Rahmenfarbe, Hintergrundfarbe oder Transparenz, Linienstärke, Eckenradius und Schatten ein. Wähle **Rahmen um ausgewählte Karten**.

![2. Neuer Rahmen mit Beschriftung und vorausgefülltem Stil](assets/frame-options-de.png)

**(3)** Der Rahmen übernimmt die eingestellten Werte sofort. Er umschließt die Auswahl mit Innenabstand und nimmt die Karten als Mitglieder auf.

![3. Wetterkarte mit dem angelegten beschrifteten Rahmen](assets/frame-created-de.png)

**(4)** Ziehe die Rahmengruppe am Griff. Die Karten behalten ihre Position zueinander. Kehre zum Layouteditor zurück und wähle **Layout speichern**.

![4. Rahmen und Wetterkarte nach dem gemeinsamen Verschieben](assets/frame-moved-de.png)

**(5)** Wenn der Rahmen am Rand, an einer Leiste oder an einer Nachbarkarte anstößt, zeigt der Dashboard Manager nach Möglichkeit einen passenden Zielrahmen. **Verschieben und einrahmen** übernimmt die Gruppe gemeinsam. **Abbrechen** verwirft den Vorschlag. Bei fehlendem Platz ändere die Auswahl oder schaffe Platz.

![5. Vorschlag zum Verschieben und Einrahmen bei zu wenig Platz am Rand](assets/frame-space-de.png)

### Leeren Rahmen anlegen und Karten zuordnen

Stelle unter **Neuer Rahmen** den Stil ein und wähle **Rahmen hinzufügen**. Der Dashboard Manager sucht eine freie sichtbare Stelle. Ziehe den Rahmen um die gewünschten Karten. Mit **Karten im Rahmen gruppieren** werden vollständig umschlossene Karten zu Mitgliedern. Unter **Vorhandener Rahmen** wählst du einen angelegten Rahmen und speicherst Änderungen mit **Rahmen übernehmen**. **Rahmen an Karten anpassen** stellt den Innenabstand zur Gruppe wieder her.

### Beschriftung und Farbe ändern

Unter **05 · Bereichsrahmen** kannst du vor dem Erstellen oder am ausgewählten Rahmen die Beschriftung anzeigen (1), den Hintergrund übernehmen (2), die Schriftgröße setzen (3) und den Text ausrichten (4). Deaktiviere die Übernahme für eine eigene Hintergrundfarbe. Beim Ausblenden bleibt der Name in der Auswahl erhalten. Schaffe beim Einblenden bei Bedarf Platz oberhalb der Gruppe.

![Beschriftung auf halbtransparentem Bereichshintergrund](assets/frame-caption-de.png)

**Vorhandener Rahmen** erscheint erst nach dem ersten Rahmen im aktuellen Bereich.

### Rahmen nachträglich anpassen

1. Öffne die Positionierungsfläche im richtigen Tab oder Raum. Klicke auf die Rahmenlinie, die Beschriftung oder einen Griff, um den Rahmen auszuwählen.
2. Umschließe die gewünschten Karten vollständig und klicke auf **Karten im Rahmen gruppieren**. Wenn du später Karten hinzufügst, führe die Gruppierung erneut aus.
3. Passe den Rahmen an seine Karten an, wenn du den freien Platz um die Gruppe verringern möchtest. Verteile die Karten **horizontal** für eine Reihe oder **vertikal** für eine Spalte. Die Randabstände entlang der Verteilungsachse werden mitgerechnet. Quer dazu sitzt jede Karte mittig.
4. Ziehe den Rahmen an seinen neuen Platz. Prüfe, ob die gruppierten Karten mitkommen und ein anderer Rahmen samt seinen Karten ausweicht. Mit **Rückgängig** stellst du die vorherige Anordnung wieder her.

Beim Ziehen einer Karte in einem Bereichsrahmen wächst oder schrumpft der Rahmen entlang der sichtbaren Kanten aller zugeordneten Karten. Der Innenabstand und der Platz für die Beschriftung bleiben erhalten. Fehlt der Platz, bleibt die letzte gültige Größe erhalten. **Rückgängig** stellt Karte und Rahmen gemeinsam wieder her.

**Rahmengruppe auflösen** löst die Zuordnung aller Mitglieder. Der leere Rahmen bleibt. **Rahmen entfernen** entfernt den Rahmen und lässt die Karten stehen.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="karte-oder-rahmen-gestalten"></a>

## 10. Design und Hintergrundbilder

### Designprofil und Tab-Hintergrund wählen

Unter **01 · Design & Raster → Designprofil** wählst du **Hell** oder **Dunkel**. Prüfe die Vorschau, da einzelne Karten eigene Farben mitbringen. Unter **Dashboard-Darstellung** kannst du die Theme-Farbe verwenden oder eine Hintergrundfarbe wählen. Für einen abweichenden Tab öffne **Tab-Aktionen → Tab-Darstellung** und deaktiviere **Dashboard-Hintergrund übernehmen**.

### Hintergrundbild hochladen

> Für ein über den Dashboard Manager hochgeladenes Hintergrundbild reicht der Bildpfad allein nicht aus. Home Assistant prüft die Anmeldung oder einen kurzzeitig gültigen signierten Link. Gib solche Links nicht weiter. Aktive Home-Assistant-Benutzer mit bekanntem Bildpfad können das Bild auch dann abrufen, wenn sie das Dashboard nicht sehen. Die Dashboard-Freigabe regelt den Bildzugriff nicht separat. Verwende deshalb nur Bilder, die alle Benutzer deiner Installation sehen dürfen. Für Bilder aus anderen Quellen gelten die Zugriffsregeln der jeweiligen Quelle.

1. Öffne in der gewünschten Darstellung **Hintergrund → Bild hochladen**. Wähle PNG, JPEG oder WebP bis 10 MiB. Prüfe die Vorschau und die optimierte Größe (höchstens 640 KiB). Alternativ wähle **Home-Assistant-Medien durchsuchen** oder einen eigenen Bildpfad.
2. Stelle **Bildfüllung** und **Bildposition** ein. **Ausfüllen** kann Ränder abschneiden, **Einpassen** lässt eventuell Platz, **Strecken** kann verzerren.
3. Passe die **Bilddeckkraft** an. Wähle **Übernehmen** und **Layout speichern**. Kontrolliere den Ausschnitt auf dem Zielgerät.

### Kartenrahmen und Card-Mod gestalten

Wähle bei externen Karten **Äußeren Rahmen und Containerhintergrund gestalten**. Unter **Eckenrundung** übernimmt **Automatisch** die sichtbare Rundung einer zugänglichen Kartenoberfläche. **Individuell** verwendet den gewählten Pixelwert. **Ohne Rundung** setzt die Rundung auf null. Bei Karten ohne zugängliche Oberfläche bleibt die Rundung auf den äußeren Container des Dashboard Managers beschränkt.

1. Wähle **Design** oder **Karte konfigurieren → Design bearbeiten**. Wähle **Individuelles Design** (1). Für dieses Beispiel benötigst du Card-Mod und eine unterstützte Karte. Aktiviere **Eigener Hintergrund**.
2. Gib bei **HEX** (2) `#00897B` ein. Die RGB-Felder zeigen 0, 137 und 123. Stelle die Transparenz (3) auf 30 %. Die Schrift bleibt deckend.
3. Prüfe die **Live-Vorschau** (4) und klicke auf **Übernehmen** (5). Bestätige gegebenenfalls auch den Karteneditor.

![Card-Mod mit Farbeingabe, Transparenz und Live-Vorschau](assets/card-mod-de.png)

Bild A zeigt die Farbeingabe. In B wählst du das individuelle Design (1) und öffnest die Vorschau (2). In C erklärt der Hinweis (1), warum die Aktion (2) bei einem Schatten gesperrt bleibt. In D prüfst du Farbe (1) und Transparenz (2) vor **Übernehmen** (3).

**Bestehende Fläche prüfen.** Bei einem Außenrahmen des Dashboard Managers zeigt **Fläche mit Card-Mod vorab ansehen**, ob du die Fläche übernehmen kannst. Ist die Schaltfläche deaktiviert, lies den Grund direkt daneben. Behalte eigene CSS-Regeln und gestalte den Außenrahmen weiter. Bei 80 % Deckkraft zeigt die Vorschau 20 % Transparenz. **Abbrechen** verwirft den Versuch.

Bei einer installierten, aber noch nicht geladenen Ressource warte auf die Initialisierung und wähle bei Bedarf **Erneut prüfen**. **Zurück zum Außenrahmen** beendet die Übernahmevorschau. Die Bilder E bis G zeigen den Einstieg zur Rückmeldung und wie ein belegter Bereich ausweicht.

Eindeutige Werte aus vorhandenem CSS erscheinen beim Öffnen, auch bei einer Appliance-TRV. Die letzte gleichrangige Deklaration gewinnt. Werte mit `!important` haben Vorrang. Individuelle Regeln prüfst du im Karteneditor. Ändere nur die gewünschten Werte. Mit dem beschrifteten Standardknopf setzt du eine Einstellung zurück. **Auf Standard zurücksetzen** stellt das ursprüngliche CSS wieder her. Konflikte mit manuell geändertem CSS musst du zuerst im Karteneditor klären.

Bei der Appliance-TRV wirkt **Schriftgröße** auch auf die Texte in den Kacheln. Unter **Kachelbeschriftungen**, **Kachelwerte** und **Kacheleinheiten** kannst du jeweils eine eigene Größe festlegen. Diese hat Vorrang. Die **Solltemperatur** bleibt separat einstellbar.

### Farben vom Zustand abhängig machen

Unter **Zustandsfarbe** kannst du den Hintergrund (1), die Schrift (6) und das Symbol (7) einzeln ändern. Wähle Entität (2) und Vergleich (3), bei Zahlen auch den Grenzwert (4). Lege die Trefferfarbe (5) für den Hintergrund fest. Prüfe den Wechsel in der Vorschau.

![Zustandsfarbe mit Sensorgrenzwert](assets/state-de.png)

Die Trefferfarbe ersetzt den Kartenhintergrund nur bei erfüllter Bedingung. Bei unbekannten oder nicht verfügbaren Zuständen sowie ungültigen Messwerten gilt der normale Hintergrund. Designvorlagen übernehmen keine Bindung an die ausgewählte Entität.

**Schriftkontrast.** Auf einer deckenden einfarbigen Fläche wählt der automatische Kontrast Schwarz oder Weiß. Eigene Schriftfarben haben Vorrang. Bei Transparenz oder Verlauf bleibt die bisherige Farbe erhalten. Wechselt die Entität zu einem ungültigen Wert, gilt wieder das Grunddesign. Die Karte kann eigene Farben vorgeben.

### Eigene Regeln und Designvorlagen verwenden

Auch bei unbestätigter Wirkung kannst du Grundfarben, Schrift, Rand, Schatten oder eigenes CSS ausprobieren und mit **Übernehmen** speichern. Kontrolliere die Vorschau und das veröffentlichte Dashboard. Energy Cockpit kann eigene Hintergrundregeln verwenden. Für den äußeren Rahmen steht weiterhin das Design des Dashboard Managers zur Verfügung.

Card-Mod ist optional. Fehlt es, folge dem Installationslink und prüfe erneut. Detailregler hängen vom Kartentyp ab. Bei Entitäten kannst du zum Beispiel die Bezeichnung vergrößern, bei einem Button seine Beschriftung. Wähle **Standard** neben einem Wert, um ihn zurückzusetzen. Der erweiterte Bereich akzeptiert lokale CSS-Eigenschaften wie `letter-spacing: 1px;`. Bei Konflikten prüfe vorhandene Regeln im Karteneditor. Vorlagen übertragen die grafischen Einstellungen auf kompatible Karten. Entitäten und eigenes CSS bleiben bei der jeweiligen Karte.

Öffne **Designvorlagen**, speichere die Gestaltung als Vorlage und lade sie auf der Zielkarte. Prüfe die Vorschau und bestätige mit **Übernehmen**.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="dashboard--und-tab-links"></a>
<a name="navigationsleiste-und-raumauswahl-einstellen"></a>

## 11. Navigation und automatischer Startbildschirm

### Tab-Navigation und Raumleiste einrichten

Öffne **01 · Design & Raster → Dashboard-Darstellung**. Wähle unter **Tab-Navigation** die **Manager-Leiste**, eine platzierbare **Navigationsleiste**, **Einzelne Schaltflächen** oder **Keine Tab-Navigation**. Ohne Leiste brauchst du einen anderen Weg zu den Tabs, etwa einen Link.

![Schaubild mit Tab-Navigation, Raumleiste und Karteninhalt](assets/dashboard-navigation-guide.svg)

**Im Schaubild:** (1) Tab-Navigation, (2) Raumleiste des aktiven Tabs, (3) Karte des ausgewählten Raums.

1. Öffne **Navigation** oder auf der Positionierungsfläche **Navigation konfigurieren**. Wähle bei **Position der Navigationsleiste**, wo die Tab-Navigation (1) erscheinen soll. Prüfe, wie viel Platz auf dem Zielgerät für die Karten bleibt.
2. Lege in einem Tab mindestens zwei Räume an, um den Raumwechsel auszuprobieren. Aktiviere **Raumauswahl anzeigen (Raumtabs)** für die Raumleiste (2). Bei ausgeschalteter Raumauswahl erscheinen die Karten aller Räume im jeweiligen Tab.
3. Passe unter **Stil der Raumtabs** deren Darstellung an. Wechsle in der Vorschau zuerst den Tab und dann den Raum. Prüfe, welche Karten (3) sichtbar sind und ob die aktive Auswahl erkennbar ist. Klicke auf **Layout speichern** und aktualisiere bei Bedarf die Veröffentlichung.

![Deutsche Einstellungen für die Tab-Navigation und die Raumleiste](assets/tab-navigation-de.png)

**Im Screenshot:** (1) Wähle **Navigationsleiste** unter **Tab-Navigation**. (2) Stelle die **Position der Navigationsleiste** ein. (3) Aktiviere **Raumauswahl anzeigen (Raumtabs)**. (4) Wähle unter **Stil der Dashboard-Navigation** den gewünschten **Stil**.

![Deutsche Einstellungen für den Stil der Raumtabs](assets/room-tab-style-de.png)

**Im Screenshot:** (1) **Stil** und (2) **Schriftfarbe** der Raumtabs. Übernimm die Darstellungsoptionen.

Mit **Einzelne Schaltflächen** erscheint jeder sichtbare Tab als eigenes Ziel. Den Text änderst du unter **Tab-Darstellung → Tab-Beschriftung in der Navigation**. Den Raum wählst du danach in der Raumleiste.

### Tab-Pfad kopieren und Links behalten

Im Layouteditor zeigt **URL-Pfad des Tabs nach Veröffentlichung** den Pfad für den aktuellen Tab. Mit **Pfad kopieren** übernimmst du ihn in die Zwischenablage. Bei einem neuen Dashboard kann ein bereits belegter Name den vorgeschlagenen Pfad ändern.

Bei einer neuen Veröffentlichung wird der Dashboard-Name Teil der Adresse. Ein Beispiel ist `/rotapfel-mein-zuhause/ubersicht?raum=wohnzimmer`. Der Dashboard Manager setzt bei Namenskonflikten eine Zahl hinter den Pfad. Bereits veröffentlichte Dashboard-Adressen bleiben auch nach einer Umbenennung gültig. Soll ein bestehendes Dashboard einen neuen Pfad bekommen, entferne die Veröffentlichung bewusst und veröffentliche das Layout erneut. Passe danach Lesezeichen und Kartenaktionen an, die auf die alte Adresse verweisen.

### Nach Inaktivität zu Home zurückkehren

1. Lege in **Home** den Raum **Wohnzimmer** an. Aktiviere die Raumauswahl.
2. Schalte in der Dashboard-Darstellung **Nach Inaktivität zum Startbildschirm zurückkehren** ein. Wähle **2 Minuten**, **Start-Tab → Home** und **Start-Raum → Wohnzimmer**.
3. Übernimm die Einstellungen, speichere und aktualisiere die Veröffentlichung. Wechsle auf einen anderen Tab und warte zwei Minuten. Die Ansicht kehrt zum Wohnzimmer zurück. Jede Bedienung startet die Frist in diesem Browser neu.

Ohne Raumleiste bleibt der gesamte Tab sichtbar. Ein ausgeblendetes Startziel kann weiterhin erreichbar sein.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

## Teil C · Veröffentlichen und pflegen

<a name="vorschau-navigation-und-veröffentlichung"></a>

## 12. Vorschau, Speichern und Veröffentlichen

### Entwurf ansehen und sichern

![Vorschau](assets/room-preview-de.png)

Öffne **Vorschau** und wähle unter (1) den Bereich für die Vorschau.

**Testen** auf der Positionierungsfläche erlaubt echte Geräteaktionen. Beende den Test vor dem Bearbeiten. Mit **Layout speichern** sicherst du den Entwurf. Die veröffentlichte Ansicht aktualisierst du separat.

### Zum ersten Mal veröffentlichen

![Vom gespeicherten Layout zum geöffneten Dashboard](assets/wall-panel-publish-steps.svg)

1. Wechsle nach **Layout speichern** (1) als Administrator zur **Übersicht**. Wähle **Veröffentlichen**.
2. Prüfe den Zugriff (2). **Nur Administratoren (Seitenleistensichtbarkeit)** verbirgt den Eintrag für Standardbenutzer. Angemeldete Benutzer können die Konfiguration unter Umständen trotzdem direkt abrufen. Verwende keine vertraulichen Inhalte. **Alle angemeldeten Benutzer** erweitert den Zugriff und erfordert deine Bestätigung. Geräteberechtigungen bleiben bestehen.
3. Bestätige die Veröffentlichung. Wähle **Mehr → Öffnen** (3) und prüfe das Dashboard im Zielprofil. Über **Veröffentlichungsmodus ändern** kannst du die Sichtbarkeit später anpassen.

Der Manager bearbeitet native Dashboards, die er eindeutig anhand von Pfad, Home-Assistant-ID und Rotapfel-Kennung zuordnen kann. Fremde Dashboards werden nicht übernommen. Bearbeite dasselbe veröffentlichte Dashboard nicht gleichzeitig im Manager und in der nativen Home-Assistant-Verwaltung. Home Assistant führt die Prüfung und die anschließende native Änderung getrennt aus.

### Veröffentlichung aktualisieren oder entfernen

Öffne **Layout bearbeiten**, speichere und bestätige in der Übersicht **Veröffentlichung aktualisieren**. Prüfe gespeicherte Links nach Änderungen an den Zielen. Mit **Mehr → Veröffentlichung entfernen** entfällt das Ziel vorhandener Links. Eine bereits geladene Ansicht kann noch sichtbar sein. Dein Layout bleibt im Manager erhalten.

Im Home-Assistant-Benutzerprofil kannst du die Seitenleiste persönlich anpassen und, sofern angeboten, ein Standard-Dashboard wählen. Das verändert keine Berechtigungen.

[11. Navigation und automatischer Startbildschirm](#11-navigation-und-automatischer-startbildschirm)

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="sicherung-und-wiederherstellung"></a>

## 13. Sichern und Wiederherstellen

![Ablauf für Sicherung, Import und Wiederherstellung](assets/backup-recovery-de.svg)

**Im Schaubild:** (1) Projekt sichern, (2) Sicherungsdatei auswählen, (3) als Kopie importieren oder das ausgewählte Dashboard wiederherstellen.

### Sicherungsdatei erstellen

Wähle in der Übersicht **Mehr → JSON sichern** für ein Dashboard oder **Optionen → Projekt sichern** (1) für alle Dashboards samt gemeinsamen Vorlagen und Freigabeliste. Bewahre die heruntergeladene Datei sicher auf.

Die Projektsicherung ist auf 8 MiB begrenzt. Enthaltene Hintergrundbilder sind zusammen auf 4 MiB Rohdaten und 64 Dateien begrenzt, je Bild auf 640 KiB und 8 Megapixel. PNG, JPEG und WebP ohne Animation werden unterstützt. Sichere bei Platzmangel einzelne Dashboards.

Aktuelle Manager-Sicherungen enthalten die verwendeten, im Manager hochgeladenen Hintergrundbilder. Bewahre ältere Sicherungen zusammen mit den zugehörigen Bilddateien auf. Home-Assistant-Entitäten, externe Ressourcen, fremde Hintergrunddateien und Veröffentlichungsrechte separat sichern. Die vorhandene Hintergrund-URL ist keine Freigabe für vertrauliche Bilder. Die Manager-Sicherung ersetzt keine HA-Systemdatensicherung. Dateien mit erkennbaren Zugangsdatenfeldern werden abgelehnt. Prüfe Sicherungen vor Weitergabe selbst auf Geheimnisse.

### Als Kopie importieren

Wähle **Optionen → Rotapfel-Sicherung importieren** und die Datei (2). Prüfe den vorgeschlagenen Namen und bestätige die Kopie (3).

**Import** stellt eine eigenständige Kopie wieder her. Ein Projektimport fügt unabhängige Dashboards hinzu. Abweichende vorhandene gemeinsame Einstellungen führen zu einem Konflikt. Verwende dafür eine leere isolierte Testinstanz statt vorhandene Bibliotheken zu überschreiben.

### Bestehendes Dashboard ersetzen

**Achtung – der aktuelle Entwurf wird ersetzt.** Sichere ihn zuerst. Wähle am Ziel **Mehr → Dashboard wiederherstellen**, dann die Datei (2). Kontrolliere das Ziel, bevor du bestätigst (3).

Der bisherige Stand wird im Versionsverlauf gesichert. Verwaltete Identität und Veröffentlichung bleiben bis zur gesonderten Aktualisierung erhalten.

### Früheren Stand übernehmen

**Der gewählte Stand ersetzt den aktuellen Entwurf.** Sichere diesen zuerst und öffne **Mehr → Versionen**.

Im **Versionsverlauf** werden bestehende automatische und manuelle Sicherungspunkte angezeigt. Prüfe den Zielstand, stelle ihn wieder her und veröffentliche erst nach Kontrolle erneut. Fehlerhafte oder inkompatible Sicherungen behalten ihren Originalstand. Bei alten Formaten Originaldatei und HA-Systembackup behalten und nur bestätigte aktuelle Layoutdaten manuell neu aufbauen. Bei einer nötigen vollständigen Rückkehr das zuvor erstellte HA-Backup nach HA-Verfahren verwenden.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="tester-feedback-melden"></a>
<a name="fehlerbehebung"></a>

## 14. Fehlerbehebung und Rückmeldungen

| Symptom | Ursache | Abhilfe |
|---|---|---|
| Ressource fehlt | YAML aktiv | Modul wie unten eintragen. |
| Karte leer | Typ fehlt | Typ, Pfad und Entität prüfen. Ressource laden, dann **Erneut laden**. |
| Rahmen zu groß | Inhalt lädt spät | Nach dem Laden manuell anpassen. |
| Beide Maße ändern sich | Eckgriff aktiv oder Fehler am Rand | Maße einzeln eingeben. Vorher und nachher vergleichen. |
| Karte passt nicht | Platz fehlt | Profil, Fenster, Abstand und Hindernisse prüfen. |
| Ansicht weicht ab | Alter Stand oder Zugriff | Veröffentlichung aktualisieren und mit einem Standardkonto prüfen. |
| Restore scheitert | Ziel oder Format falsch | Datei prüfen. Ziel neu laden und vor Bestätigung prüfen. |
| Alte Version | Browser-Cache | Entwurf sichern, Home Assistant neu starten und Seite neu laden. |

### Rotapfel-Layout-Ressource fehlt

Verwaltet Home Assistant Ressourcen über die Oberfläche, registriert der Manager das Modul automatisch. Bei YAML-Verwaltung ergänze unter `lovelace.resources` die URL `/rotapfel_dashboard_manager/rotapfel-canvas-card.js` mit `type: module`.

### Größe an der Kante nicht einstellbar

Notiere Kartentyp, Gerät, Eingabeart und Zoom. Prüfe getrennt am rechten und unteren Rand, welche Maße sich ändern. Die direkte Eingabe findest du in [8. Karten frei positionieren](#8-karten-frei-positionieren).

### Stable – Fehler melden

Wähle in Stable **Optionen → Fehler melden**. Erfasse Titel, Bereich, Beschreibung, Schritte, erwartetes und tatsächliches Verhalten sowie optionale Bemerkungen. Wähle **Fehlermeldung auf GitHub öffnen**, prüfe die Übernahme und sende das Issue selbst ab. Bei langen Meldungen verwende **Bericht kopieren**.

### Vorabversion – Änderungen testen

In Vorabversionen öffnest du **Optionen → Änderungen testen** in der Dashboard-Übersicht. Bewerte die Prüfpunkte, ergänze bei Bedarf Bemerkungen und klicke auf **Testbericht auf GitHub öffnen**. Wenn Angaben in GitHub fehlen, verwende **Bericht kopieren** und füge ihn dort ein. Die Prüfliste bleibt lokal gespeichert.

Bei **Bestanden** ist eine Bemerkung freiwillig. Begründe **Nicht anwendbar**.

### Öffentlichen Bericht absenden

Bemerkungen und Fehlerbeschreibungen können mehrzeilig sein. Wenn ein langer Bericht nicht in die GitHub-Vorbelegung passt, stehen **Bericht kopieren**, **Text exportieren** und **JSON exportieren** zur Verfügung. Öffne das Formular anschließend über den angebotenen Link und füge die Angaben in die passenden Felder ein.

Öffnen und Kopieren versenden nichts. Entferne persönliche Angaben. Erst wenn du mit deinem GitHub-Konto das Issue auf GitHub erstellst, ist der Bericht abgeschickt und öffentlich sichtbar.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

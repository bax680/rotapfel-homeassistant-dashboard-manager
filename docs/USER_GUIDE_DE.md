# Rotapfel Dashboard Control Manager – Benutzeranleitung

[English guide](USER_GUIDE_EN.md)

## Installation und Einrichtung

1. **Voraussetzung: Home Assistant Core 2026.11.3 oder neuer.** Verwende HACS, Zugang als Administrator und einen aktuellen Browser. Desktop oder Notebook eignen sich zur vollständigen Bearbeitung. Fire HD und iPhone dienen primär zur Darstellung und Bedienung.
2. Erstelle vor einem Update eine vollständige Home-Assistant-Sicherung. Suche in HACS nach Rotapfel Dashboard Control Manager und installiere die Integration. Nach Installation oder Update Home Assistant neu starten und die Browseransicht neu laden.
3. Füge Rotapfel unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** hinzu. Öffne den Verwaltungsbereich. Wähle die Sprache automatisch aus den HA-Einstellungen oder explizit DE/EN. Administratoren verwalten und veröffentlichen. Veröffentlichungen erscheinen als native HA-Dashboards.

## Praxisbeispiel · Vom Wandpanel-Entwurf zur Veröffentlichung

### 1. Installieren und öffnen

Du brauchst Home Assistant Core ab 2026.11.3, ein Administratorkonto und HACS. Öffne **HACS** in der Seitenleiste und suche nach **Rotapfel Dashboard Control Manager**. Öffne den Treffer und bestätige **Herunterladen**. Starte Home Assistant neu. Wähle **Einstellungen → Geräte & Dienste → Integration hinzufügen** und richte Rotapfel ein. Öffne **Rotapfel Control** in der Seitenleiste.

![1. Installieren und öffnen](assets/area-frame-de.png)

### 2. Dashboard anlegen

Klicke auf **+ Dashboard erstellen**. Gib **Mein Zuhause** ein, wähle dein **Standard-Geräteprofil**, etwa **Fire HD**, und klicke auf **Speichern**. Wähle auf der neuen Kachel **Layout bearbeiten**.

![2. Dashboard anlegen](assets/wall-panel-create.png)

### 3. Erste Karte hinzufügen

Lege mit **+ Tab** den Tab **Home** an. Öffne **Tab-Aktionen → + Karte im Tab**. Suche nach **sensor**, wähle die eingebaute Home-Assistant-Karte **Sensor** und klicke auf **Karte hinzufügen**. Wähle einen vorhandenen Temperatursensor und klicke auf **Übernehmen**. Unter **Direkte Tab-Karten** erscheint die Kachel mit dem Messwert.

![3. Erste Karte hinzufügen](assets/layout-overview-de.png)

### 4. Karte positionieren

Öffne **Karten positionieren →**. Ziehe die Karte an die gewünschte Stelle. Ziehe an der unteren rechten Ecke, um die Größe zu ändern. Klicke auf **Zurück zum Layout-Editor**.

![4. Karte positionieren](assets/wall-panel-position.png)

### 5. Speichern und veröffentlichen

Klicke auf **Layout speichern** und **← Übersicht**. Wähle bei **Mein Zuhause** die Schaltfläche **Veröffentlichen**. Wähle den **Zugriff** und bestätige mit **Veröffentlichen**. Über **Mehr → Öffnen** siehst du die Karte auf dem neuen Dashboard. Speichere spätere Änderungen und wähle **Veröffentlichung aktualisieren** in der Übersicht.

![5. Speichern und veröffentlichen](assets/wall-panel-publish.png)

## Mehrere Karten und Navigation

Markiere die Kästchen in **Karten** oder nutze **Alle auswählen**. Mit Tab und Leertaste kannst du einzelne Kacheln markieren. Sortieren erhält die Auswahl. Ein Bereichswechsel hebt sie auf.

- **Auswahl kopieren** merkt sich eine unabhängige Kopie bis zum nächsten Kopieren. Wechsle das Ziel und wähle **Karten einfügen**. Falls der direkte Bereich noch fehlt, wähle **Im Tab einfügen**.
- **Auswahl duplizieren** markiert die neuen Kopien. **Auswahl verschieben** fragt nach Tab und Zielbereich. Fehlt Platz, bleibt der Entwurf unverändert.
- **Ausgewählte Karten löschen** betrifft nur die markierten Karten. **Alle Karten aus Raum löschen** erhält den Raum. Unter **Tab-Aktionen** leert **Alle Karten aus Tab löschen** zunächst nur den direkten Bereich. Schließe Räume ausdrücklich ein und kontrolliere die Gesamtzahl.
- **Rückgängig** und **Wiederholen** gelten jeweils für den gesamten Vorgang. Nutze sie vor anderen Bearbeitungen. Speichere das Layout und aktualisiere die Veröffentlichung separat.

Unter **Tab-Aktionen** oder **Raumaktionen** kannst du einzelne Einträge aus der jeweiligen Leiste nehmen. Im Editor bleiben sie mit dem Zusatz „ausgeblendet“ wählbar. Direktlinks funktionieren weiterhin. Ausblenden schützt keine Inhalte. Ohne sichtbare Einträge entfällt die Leiste.

Unter **Navigation** in der **Dashboard-Darstellung** kannst du die Rückkehr nach Inaktivität einschalten. Wähle zum Beispiel 2 Minuten, Tab Home und optional einen Raum. Die Frist beginnt bei Bedienung neu und gilt je Browser. Ein bewusst gewähltes verborgenes Ziel bleibt erreichbar. Ohne Raumleiste bleibt die Gesamtansicht. Speichere und kontrolliere die Testveröffentlichung.

In **05 · Bereichsrahmen** siehst du **Vorhandener Rahmen** erst nach Anlegen des ersten Rahmens im Bereich. Das Designprofil stimmt den Hintergrund und die Beschriftung der Kartenformulare aufeinander ab.

### Dashboard- und Tab-Links

Bei einer neuen Veröffentlichung wird der Dashboard-Name Teil der Adresse. Ein Beispiel ist `/rotapfel-mein-zuhause/ubersicht?raum=wohnzimmer`. Rotapfel setzt bei Namenskonflikten eine Zahl hinter den Pfad. Bereits veröffentlichte Dashboard-Adressen bleiben auch nach einer Umbenennung gültig. Soll ein bestehendes Dashboard einen neuen Pfad bekommen, entferne die Veröffentlichung bewusst und veröffentliche das Layout erneut. Passe danach Lesezeichen und Kartenaktionen an, die auf die alte Adresse verweisen.

Im Layouteditor zeigt **URL-Pfad des Tabs nach Veröffentlichung** den Pfad für den aktuellen Tab. Mit **Pfad kopieren** übernimmst du ihn in die Zwischenablage. Bei einem neuen Dashboard kann ein bereits belegter Name den vorgeschlagenen Pfad ändern.


### Weitere Schritte im Editor

1. **Bereiche** links bestimmt, welche Karten du bearbeitest.
2. Unter **Karten** in der Mitte wählst du **+ Karte hinzufügen**. Konfiguriere eine Karte und wähle ihre Kachel. Die Miniatur zeigt die Karte proportional verkleinert.
3. Rechts findest du unter **Kartenoptionen** die Aktionen **Karte konfigurieren**, **Design** und **Position**.
4. Öffne **Karten positionieren →**.
5. Kehre nach dem Positionieren hierher zurück und klicke auf **Layout speichern**.
6. Ziehe Tabs und Räume an die gewünschte Stelle oder nutze die Pfeile. In der Übersicht führt **Mehr → Tabs und Räume sortieren** hierher.
7. Ziehe eine Karte, nutze die Pfeile oder gib die gewünschte Nummer ab 1 ein. Freie Positionen bleiben erhalten.

Für weitere Karten kannst du **Vorlage im Tab** oder im gewählten Raum **Gespeicherte Vorlagen** nutzen. Prüfe das Ziel und bestätige den Einfügevorschlag. Direkte Tab-Karten und jeder Raum haben ihre eigene Reihenfolge. Speichere das Layout nach dem Sortieren.

### Karten und Rahmen positionieren



Klappe unter **02 · Anordnen, Ausrichten & Verteilen** die **Kartenreihenfolge** (5) auf. Wähle Spaltenzahl und Richtung (6), dann **Anordnung prüfen** (7). Bestätige die Vorschau oder brich ab. Bei zwei Spalten stehen 1 und 2 zeilenweise nebeneinander, spaltenweise untereinander (bei vier Karten). Gruppen bleiben zusammen, sofern du sie unter 02 nicht auflöst. Bei Platzmangel wird keine Teilanordnung übernommen. Mit **Rückgängig** stellst du die vorherige Anordnung wieder her.

Wähle (1) den Raum oder die direkten Tab-Karten. Ziehe eine Karte an ihren Platz und ändere ihre Größe am Rand oder (2) am Eckgriff. Die Kontur folgt der sichtbaren Karte. Beim Öffnen bleiben die gespeicherten Kartenmaße erhalten. Mit (3) **Rahmen automatisch anpassen** passt du die Kartenrahmen und die zugehörigen Bereichsrahmen an.

Wähle eine oder mehrere Karten aus und öffne **Bereichsrahmen**. Lege unter **Neuer Rahmen** Beschriftung und Stil fest und klicke auf **Rahmen um ausgewählte Karten**. Ziehe den Rahmen am Griff, um die Gruppe zu verschieben. Ein belegter Rahmen berücksichtigt alle Mitglieder, Innenabstand und Beschriftung. Ein leerer Rahmen bleibt frei einstellbar. Wähle (4) **Zurück zum Layout-Editor**.

Beim Vergrößern einer Karte kann ein belegter Bereichsrahmen mit allen Mitgliedern ausweichen. Fehlt der Platz, bleibt die letzte gültige Anordnung erhalten. Prüfe nach dem Laden besonders bei Custom Cards die Kanten und verwende bei Bedarf **Rahmen automatisch anpassen**.

### Bereichsrahmen erstellen und gestalten

Öffne **Karten positionieren → Bereichsrahmen**. Wähle im Feld **Raum** einen Raum oder **Direkte Tab-Karten**.

**Rahmen um ausgewählte Karten**

1. Wähle eine Karte auf der Fläche oder unter **Kartenauswahl**. Für mehrere Karten verwende Strg/Cmd oder den Touch-Auswahlmodus.
2. Trage unter **Neuer Rahmen** die Beschriftung ein und stelle Rahmenfarbe, Hintergrundfarbe oder Transparenz, Linienstärke, Eckenradius und Schatten ein. Wähle **Rahmen um ausgewählte Karten**.
3. Der Rahmen übernimmt die eingestellten Werte sofort. Er umschließt die Auswahl mit Innenabstand und nimmt die Karten als Mitglieder auf.
4. Ziehe die Rahmengruppe am Griff. Die Karten behalten ihre Position zueinander. Kehre zum Layouteditor zurück und wähle **Layout speichern**.
5. Wenn der Rahmen am Rand, an einer Leiste oder an einer Nachbarkarte anstößt, zeigt Rotapfel nach Möglichkeit einen passenden Zielrahmen. **Verschieben und einrahmen** übernimmt die Gruppe gemeinsam. **Abbrechen** verwirft den Vorschlag. Bei fehlendem Platz ändere die Auswahl oder schaffe Platz.

![1. Wetterkarte in der Positionierungsfläche ausgewählt](assets/frame-selection-de.png)
![2. Neuer Rahmen mit Beschriftung und vorausgefülltem Stil](assets/frame-options-de.png)
![3. Wetterkarte mit dem angelegten beschrifteten Rahmen](assets/frame-created-de.png)
![4. Rahmen und Wetterkarte nach dem gemeinsamen Verschieben](assets/frame-moved-de.png)
![5. Vorschlag zum Verschieben und Einrahmen bei zu wenig Platz am Rand](assets/frame-space-de.png)

**Leeren Rahmen hinzufügen**

Stelle unter **Neuer Rahmen** den Stil ein und wähle **Rahmen hinzufügen**. Rotapfel sucht eine freie sichtbare Stelle. Ziehe den Rahmen um die gewünschten Karten. Mit **Karten im Rahmen gruppieren** werden vollständig umschlossene Karten zu Mitgliedern. Unter **Vorhandener Rahmen** wählst du einen angelegten Rahmen und speicherst Änderungen mit **Rahmen übernehmen**. **Rahmen an Karten anpassen** stellt den Innenabstand zur Gruppe wieder her.

### Navigationsleiste und Raumauswahl einstellen

1. Öffne **Navigation** oder auf der Positionierungsfläche **Navigation konfigurieren**. Wähle bei **Position der Navigationsleiste**, wo die Tab-Navigation (1) erscheinen soll. Prüfe, wie viel Platz auf dem Zielgerät für die Karten bleibt.
2. Lege in einem Tab mindestens zwei Räume an, um den Raumwechsel auszuprobieren. Aktiviere **Raumauswahl anzeigen (Raumtabs)** für die Raumleiste (2). Bei ausgeschalteter Raumauswahl erscheinen die Karten aller Räume im jeweiligen Tab.
3. Passe unter **Stil der Raumtabs** deren Darstellung an. Wechsle in der Vorschau zuerst den Tab und dann den Raum. Prüfe, welche Karten (3) sichtbar sind und ob die aktive Auswahl erkennbar ist. Klicke auf **Layout speichern** und aktualisiere bei Bedarf die Veröffentlichung.

![Deutsche Einstellungen für die Tab-Navigation und die Raumleiste](assets/tab-navigation-de.png)

**Im Screenshot:** (1) Wähle **Navigationsleiste** unter **Tab-Navigation**. (2) Stelle die **Position der Navigationsleiste** ein. (3) Aktiviere **Raumauswahl anzeigen (Raumtabs)**. (4) Wähle unter **Stil der Dashboard-Navigation** den gewünschten **Stil**.

![Deutsche Einstellungen für den Stil der Raumtabs](assets/room-tab-style-de.png)

**Im Screenshot:** (1) **Stil** und (2) **Schriftfarbe** der Raumtabs. Übernimm die Darstellungsoptionen.

![Vorschau](assets/room-preview-de.png)

Öffne **Vorschau** und wähle unter (1) den Bereich für die Vorschau.

![Schaubild mit Tab-Navigation, Raumleiste und Karteninhalt](assets/dashboard-navigation-guide.svg)

**Im Schaubild:** (1) Tab-Navigation, (2) Raumleiste des aktiven Tabs, (3) Karte des ausgewählten Raums.

### Bereichsrahmen nachträglich bearbeiten

1. Öffne die Positionierungsfläche im richtigen Tab oder Raum. Klicke auf die Rahmenlinie, die Beschriftung oder einen Griff, um den Rahmen auszuwählen.
2. Umschließe die gewünschten Karten vollständig und klicke auf **Karten im Rahmen gruppieren**. Wenn du später Karten hinzufügst, führe die Gruppierung erneut aus.
3. Passe den Rahmen an seine Karten an, wenn du den freien Platz um die Gruppe verringern möchtest. Verteile die Karten **horizontal** für eine Reihe oder **vertikal** für eine Spalte. Die Randabstände entlang der Verteilungsachse werden mitgerechnet. Quer dazu sitzt jede Karte mittig.
4. Ziehe den Rahmen an seinen neuen Platz. Prüfe, ob die gruppierten Karten mitkommen und ein anderer Rahmen samt seinen Karten ausweicht. Mit **Rückgängig** stellst du die vorherige Anordnung wieder her.

### Dasselbe Layout für ein zweites Gerät verwenden

1. Klicke in der **Übersicht** beim Ausgangsdashboard auf **Mehr → Duplizieren**, gib der Kopie einen eigenen Namen und wähle das Zielprofil, etwa **iPhone**.
2. Prüfe in der Vorschau, ob Karten oder Rahmen über die Zielfläche hinausragen. Öffne die Kopie über **Layout bearbeiten** und ordne die Elemente für das zweite Gerät an.
3. Falls du später nur die Farbgestaltung abgleichen möchtest, öffne in der Kopie **Farbeinstellungen aus anderem Profil übernehmen** und wähle das Quelllayout. Prüfe anschließend Hintergrund, Navigation und die Farben zugeordneter Tabs und Rahmen. Positionen und Karteneinstellungen bleiben erhalten.

## Dashboards, Profile und Karten

In der Dashboard-Verwaltung findest du **Layout bearbeiten** und die Veröffentlichungsaktion direkt an der Kachel. Über **Mehr** erreichst du Umbenennen, Duplizieren, Sicherungen und weitere Aktionen.

![Dashboard anlegen und Geräteprofil auswählen](assets/wall-panel-create.png)

1. Erstelle ein Dashboard und wähle genau ein Geräteprofil: Desktop, Fire HD, iPhone oder Tablet. Öffne das Layout über **Layout bearbeiten**. Unter **Mehr → Dashboard umbenennen** kannst du das Dashboard umbenennen. Der gewählte Gerätetyp bleibt fest. Für ein weiteres Gerät wähle in der Übersicht **Mehr → Duplizieren** und das Zielprofil. Original und Kopie sind unabhängig. Ein festes Profil begrenzt die Fläche. Ein dynamisches Profil kann nach unten wachsen.
2. Lege Tabs und bei Bedarf Räume an. Wähle **+ Karte im Tab** für direkte Karten oder füge Karten im gewünschten Raum ein. Raumauswahl und Tabnavigation bestimmen den sichtbaren Inhalt. Mit Kopieren oder Verschieben kann eine Karte zwischen Räumen und Tabs übertragen werden.
3. Originalkarten aus der HA-Auswahl behalten ihre Funktionen. Installiere externe Karten über HACS oder die vorgesehenen HA-Ressourcen. Kontrolliere **Einstellungen → Dashboards → Ressourcen** und aktiviere gewünschte Typen unter **Optionen → Custom-Card-Ressourcen** im Manager. Das Abwählen eines Typs entfernt keine installierte Ressource, gespeicherte Karte oder Vorlage. Alte funktionale Rotapfel-Karten werden nicht angeboten. Beschriftungen und Platzhalter sind Layout-Hilfen.
4. Öffne den grafischen Originaleditor, wenn er zur Verfügung steht. Andernfalls verwende YAML oder JSON. Die Textansicht zeigt die vollständige Konfiguration. Unbekannte verschachtelte Objektfelder, die ein grafischer Editor auslässt, bleiben erhalten. Entferne solche Felder bei Bedarf ausdrücklich in YAML/JSON. Formatierung und Kommentare werden beim strukturellen Roundtrip nicht zugesichert. Ungültige Eingaben korrigieren, bevor du übernimmst. Parserfehler nennen Zeile und Spalte, wenn sie verfügbar sind. Bei einem Fehler bleibt die zuletzt gültige Konfiguration erhalten.

### Bestehendes Home-Assistant-Dashboard importieren

1. Öffne in der Übersicht **Optionen → HA-Dashboard importieren**. Wähle **Aus Home Assistant auswählen** oder **Dashboard-YAML einfügen**. Gib im YAML-Modus die vollständige Lovelace-Konfiguration ein. Den ursprünglichen Dashboard-Pfad kannst du für die Zuordnung interner Links ergänzen.
2. Gib der Kopie einen Namen, wähle das Zielprofil und öffne **Importvorschau anzeigen**. Prüfe die Ausgangsanordnung und Hinweise zu fehlenden Entitäten oder noch nicht geladenen Kartenressourcen.
3. Bestätige mit **Als neues Layout speichern**. Bearbeite die Kopie unter **Layout bearbeiten**. Das Quelldashboard bleibt erhalten. Wenn die Kopie als HA-Dashboard verfügbar sein soll, veröffentliche sie separat.

Importierbar sind explizite Panel-, Masonry-, Sections- und Sidebar-Ansichten, auch gemischt und mit Unteransichten. Stacks und Grids bleiben als Einheit bearbeitbar. Bei Masonry, Sections und Sidebar berechnet die Vorschau ein Raster für das Zielprofil. Prüfe die Abschnittsgrenzen, die Spalten und die Hinweise zu Ansichtsmerkmalen anhand der Vorschau. Die ursprüngliche automatische Anordnung von Home Assistant kann je nach Bildschirmbreite abweichen. Fehlende Entitäten und nicht verfügbare oder noch nicht geladene Custom Cards werden an der betroffenen Karte angezeigt. Automatisch erzeugte und strategiegesteuerte Quellen werden abgewiesen. Ungeklärte interne Links sperren die Veröffentlichung. Rotapfel-Sicherungen verwendest du über **Optionen → Rotapfel-Sicherung importieren**.

Wähle beim Import unter **Sichtbarkeit bei Veröffentlichung** zwischen **Originale Sichtbarkeitsregeln übernehmen**, **Rotapfel – Alle Benutzer** und **Rotapfel – Nur Administratoren**. Die Auswahl ist auch beim Veröffentlichen, Aktualisieren und Ändern des Veröffentlichungsmodus verfügbar. Vor einer Rotapfel-Freigabe siehst du die betroffenen Regeln und bestätigst die mögliche Erweiterung der Sichtbarkeit. Die Originalregeln bleiben in der Kopie gespeichert. Der Originalmodus unterstützt Benutzer-, Zustands-, Zahlen- und Bildschirmbedingungen sowie UND, ODER und NICHT an Karten und Abschnitten. Regeln in nativen Stacks, Grids und bedingten Karten bleiben an der betroffenen Karte wirksam. Die native Sichtbarkeit einer Ansicht oder Unteransicht bestimmt, ob berechtigte Benutzer den Tab in der Navigation sehen. Sie schützt den Inhalt nicht vor einem direkten Aufruf. Eine leere Karten-Regelliste erzeugt keine Einschränkung. Nicht übertragbare Regeln erscheinen mit Ansicht, Element und Ursache in der Importvorschau und vor dem Veröffentlichen. Nutze **Regel bearbeiten**, **Betroffene Karte öffnen** oder wähle eine andere Sichtbarkeit. Bestätige eine Änderung der Importkopie und wähle **Veröffentlichung erneut prüfen**. Home Assistant steuert die Zugriffsrechte. Auch im Administratormodus kann die Dashboard-Konfiguration für angemeldete Benutzer abrufbar bleiben.

Zeigt Rotapfel nach einem Update verschiedene Frontend- und Backend-Versionen, speichere offene Layoutänderungen und wähle **Optionen → Frontend neu laden**. In der Übersicht findest du unter **Optionen** je nach Version **Fehler melden** oder **Änderungen testen**.

### Live-Vorschau beim Bearbeiten

Der Karteneditor und **Design bearbeiten** zeigen eine Live-Vorschau. Änderungen im grafischen Editor, in YAML oder JSON und an den Designeinstellungen sind vor dem Übernehmen sichtbar. Bei ungültiger Eingabe bleibt die letzte gültige Vorschau stehen. **Übernehmen** übernimmt den Entwurf ins Layout. **Abbrechen** verwirft ihn. Auf schmalen Bildschirmen kannst du **Live-Vorschau** unter den Einstellungen aufklappen.

Wenn eine Vorschau in einer Vorabversion fehlschlägt, öffne **Technische Details** und wähle **Diagnose kopieren**. Du kannst die angezeigte Diagnose im Testbericht freiwillig beifügen und vor dem Absenden auf GitHub prüfen.

Kartenbedienelemente sind in der Vorschau gesperrt. Rotapfel stellt aktuelle Entitätszustände bereit und erlaubt ausgewählte Leseabfragen für Zustände, Verlauf, Statistik und Kalender. Schreibzugriffe und Dienstaufrufe der Vorschaukarte sind gesperrt. Custom Cards mit anderen Datenabfragen können unvollständig erscheinen.

Wähle bei externen Karten **Äußeren Rahmen und Containerhintergrund gestalten**. Unter **Eckenrundung** übernimmt **Automatisch** die sichtbare Rundung einer zugänglichen Kartenoberfläche. **Individuell** verwendet den gewählten Pixelwert. **Ohne Rundung** setzt die Rundung auf null. Bei Karten ohne zugängliche Oberfläche bleibt die Rundung auf den äußeren Rotapfel-Container beschränkt.

Im Editor scrollst du auf breiten Bildschirmen durch die Einstellungen, während die Vorschau daneben bleibt. Auf schmalen Bildschirmen klappst du **Live-Vorschau** bei Bedarf auf.

### Karte oder Rahmen gestalten

1. Wähle **Design** oder **Karte konfigurieren → Design bearbeiten**. Wähle **Individuelles Design** (1). Für dieses Beispiel benötigst du Card-Mod und eine unterstützte Karte. Aktiviere **Eigener Hintergrund**.
2. Gib bei **HEX** (2) `#00897B` ein. Die RGB-Felder zeigen 0, 137 und 123. Stelle die Transparenz (3) auf 30 %. Die Schrift bleibt deckend.
3. Prüfe die **Live-Vorschau** (4) und klicke auf **Übernehmen** (5). Bestätige gegebenenfalls auch den Karteneditor.

![Card-Mod mit Farbeingabe, Transparenz und Live-Vorschau](assets/card-mod-de.png)

**Bestehende Fläche prüfen.** Bei einem Rotapfel-Außenrahmen zeigt **Fläche mit Card-Mod vorab ansehen**, ob du die Fläche übernehmen kannst. Ist die Schaltfläche deaktiviert, lies den Grund direkt daneben. Behalte eigene CSS-Regeln und gestalte den Außenrahmen weiter. Bei 80 % Deckkraft zeigt die Vorschau 20 % Transparenz. **Abbrechen** verwirft den Versuch.

Bild A zeigt die Farbeingabe. In B wählst du das individuelle Design (1) und öffnest die Vorschau (2). In C erklärt der Hinweis (1), warum die Aktion (2) bei einem Schatten gesperrt bleibt. In D prüfst du Farbe (1) und Transparenz (2) vor **Übernehmen** (3).

In Vorabversionen öffnest du **Änderungen testen** in der Dashboard-Übersicht (E). Begründe **Nicht anwendbar** im Bemerkungsfeld. Vergleiche beim Vergrößern der linken Karte mit automatischem Ausweichen die Bilder F und G. Bei ausreichend Platz bewegen sich Bereich und beide Karten gemeinsam.

Unter **Optionen → Änderungen testen** kannst du in 2.1.7 die Beispielbilder aufklappen und vergrößern. Wähle in Test 03 **Testdashboard erstellen**. Die unveröffentlichte Kopie „Studio 216“ öffnet sich direkt. Wähle die Karte und **Design** oder **Karte konfigurieren → Design bearbeiten**. Über **Zurück zum Außenrahmen** verlässt du die Übernahmevorschau ohne Verlust der Eingaben. Bei festen Gerätebildern ist die Symbolfarbe gesperrt. Teste mit geladenem Card-Mod an **03 Studio** die Übernahme und an **04 Studio** die Sperre wegen des Schattens. Kehre zur Übersicht und zur Prüfliste zurück. **Testdashboard öffnen** führt im selben Browser wieder zur Kopie. Lösche bei Bedarf ausschließlich die eigene Kopie in der Übersicht. Schalter und Zahlenhelfer legst du für die Farbtests selbst in Home Assistant an und entfernst sie danach wieder.

Unter **Zustandsfarbe** kannst du den Hintergrund (1), die Schrift (6) und das Symbol (7) einzeln ändern. Wähle Entität (2) und Vergleich (3), bei Zahlen auch den Grenzwert (4). Lege die Trefferfarbe (5) für den Hintergrund fest. Prüfe den Wechsel in der Vorschau.

![Zustandsfarbe mit Sensorgrenzwert](assets/state-de.png)

Eindeutige Werte aus vorhandenem CSS erscheinen beim Öffnen, auch bei einer Appliance-TRV. Die letzte gleichrangige Deklaration gewinnt. Werte mit `!important` haben Vorrang. Individuelle Regeln prüfst du im Karteneditor. Ändere nur die gewünschten Werte. Mit dem beschrifteten Standardknopf setzt du eine Einstellung zurück. **Auf Standard zurücksetzen** stellt das ursprüngliche CSS wieder her. Konflikte mit manuell geändertem CSS musst du zuerst im Karteneditor klären.

Bei der Appliance-TRV wirkt **Schriftgröße** auch auf die Texte in den Kacheln. Unter **Kachelbeschriftungen**, **Kachelwerte** und **Kacheleinheiten** kannst du jeweils eine eigene Größe festlegen. Diese hat Vorrang. Die **Solltemperatur** bleibt separat einstellbar.

Die Trefferfarbe ersetzt den Kartenhintergrund nur bei erfüllter Bedingung. Bei unbekannten oder nicht verfügbaren Zuständen sowie ungültigen Messwerten gilt der normale Hintergrund. Designvorlagen übernehmen keine Bindung an die ausgewählte Entität.

Auch bei unbestätigter Wirkung kannst du Grundfarben, Schrift, Rand, Schatten oder eigenes CSS ausprobieren und mit **Übernehmen** speichern. Kontrolliere die Vorschau und das veröffentlichte Dashboard. Energy Cockpit kann eigene Hintergrundregeln verwenden. Für den äußeren Rahmen steht weiterhin das Rotapfel-Design zur Verfügung.

**Bestehendes Design behalten.** Rotapfel erhält deinen äußeren Rahmen auch ohne Card-Mod. Wenn die Karte eine einfache Übernahme unterstützt, kannst du Farbe, Transparenz und Rundung auf der Kartenfläche ausprobieren. Vergleiche die Vorschau und wähle **Übernehmen** oder **Abbrechen**. Bei eigenen Regeln oder Schatten bleibt die bisherige Fläche erhalten. Mit **Home Assistant Standard** kannst du die Rotapfel-Gestaltung zurücksetzen. Prüfe vor dem Speichern auch eigenes CSS.

**Schriftkontrast.** Auf einer deckenden einfarbigen Fläche wählt der automatische Kontrast Schwarz oder Weiß. Eigene Schriftfarben haben Vorrang. Bei Transparenz oder Verlauf bleibt die bisherige Farbe erhalten. Wechselt die Entität zu einem ungültigen Wert, gilt wieder das Grunddesign. Die Karte kann eigene Farben vorgeben.

Card-Mod ist optional. Fehlt es, folge dem Installationslink und prüfe erneut. Detailregler hängen vom Kartentyp ab. Bei Entitäten kannst du zum Beispiel die Bezeichnung vergrößern, bei einem Button seine Beschriftung. Wähle **Standard** neben einem Wert, um ihn zurückzusetzen. Der erweiterte Bereich akzeptiert lokale CSS-Eigenschaften wie `letter-spacing: 1px;`. Bei Konflikten prüfe vorhandene Regeln im Karteneditor. Vorlagen übertragen die grafischen Einstellungen auf kompatible Karten. Entitäten und eigenes CSS bleiben bei der jeweiligen Karte.

### Beschriftung des Bereichsrahmens

Unter **05 · Bereichsrahmen** kannst du vor dem Erstellen oder am ausgewählten Rahmen die Beschriftung anzeigen (1), den Hintergrund übernehmen (2), die Schriftgröße setzen (3) und den Text ausrichten (4). Deaktiviere die Übernahme für eine eigene Hintergrundfarbe. Beim Ausblenden bleibt der Name in der Auswahl erhalten. Schaffe beim Einblenden bei Bedarf Platz oberhalb der Gruppe.

![Beschriftung auf halbtransparentem Bereichshintergrund](assets/frame-caption-de.png)

## Positionierung, Geometrie und Vorlagen

Die [Bildfolge zu Bereichsrahmen](#bereichsrahmen-erstellen-und-gestalten) zeigt beide Erstellungswege.


- Öffne die Positionierungsfläche, ziehe Karten und ändere die Größe mit den Griffen. Raster und Magnet sind optional. Kollisionsketten können Nachbarn bewegen und behalten deren Größen bei.
- Beim Ziehen einer Karte in einem Bereichsrahmen wächst oder schrumpft der Rahmen entlang der sichtbaren Kanten aller zugeordneten Karten. Der Innenabstand und der Platz für die Beschriftung bleiben erhalten. Fehlt der Platz, bleibt die letzte gültige Größe erhalten. **Rückgängig** stellt Karte und Rahmen gemeinsam wieder her.
- Ideale Größe und Rahmen-Fit ermitteln Maße anhand der verfügbaren Kartenoberfläche. Bei der automatischen Platzwahl werden zu kleine Lücken übersprungen. Eine neu automatisch platzierte Karte kann bei einer späteren ersten Messung einmalig umziehen. Manuelle Änderungen haben Vorrang.
- Der Canvas-Abstand gilt beim Einfügen. Ohne eigenen Wert ist der Fallback 8 px. Explizite 0, 8 und 20 px sind möglich. Im Positionsmanager gilt der separate Abstand für **Anordnung und Verteilung**. Er wird mit dem Dashboard gespeichert, sobald du das Layout speicherst.
- Wähle mehrere Karten für horizontale oder vertikale Verteilung und Ausrichtung an der Referenz. Gruppen verbinden Karten. Im Gruppenmodus „beibehalten“ wird ihre relative Geometrie nicht geändert. Die automatische Suche arbeitet mit Gruppenblöcken, Grenzen und Hindernissen. Bei erfolgloser Suche bleiben Positionen unverändert. Reduziere den Abstand, wähle weniger Karten, vergrößere die Fläche oder ordne manuell an. Eine begrenzte erfolglose Suche beweist keine mathematische Unmöglichkeit. **Gruppen auflösen** ist standardmäßig aus. Aktiviere die Option für eine Einzelanordnung der betroffenen Karten. Abbrechen oder Rückgängig stellt Positionen und Gruppenzugehörigkeiten wieder her.
- Wähle einen Bereichsrahmen an Linie, Beschriftung oder Griff aus. Mit **Rahmen an Karten anpassen** umschließt er seine gruppierten Karten mit Abstand für die Beschriftung. **Karten im Rahmen horizontal verteilen** und **Karten im Rahmen vertikal verteilen** zentrieren die Karten quer zur gewählten Richtung. Die freien Abstände zwischen den Karten und zu den nutzbaren Innenkanten sind bis auf Pixelrundung gleich. Eine einzelne Karte wird mittig platziert. Sind Ausweichbewegungen aktiviert, kann ein anderer Rahmen samt seinen Karten verschoben werden. Der eingestellte Abstand gilt zwischen den Außenkanten.
- Speichere eine Karte in der Kartenbibliothek und füge eine Einzel- oder Mehrfachauswahl als Vorlage ein. Verwendete Kopien sind unabhängig. Layoutvorlagen umfassen Tabs/Räume und Geometrie, Designvorlagen Gestaltung und Anzeige. Prüfe vor Anwendung Zielprofil und aktuelle Daten. Inkompatible Altformate werden nicht automatisch migriert.
- Wähle **In Kartenbibliothek speichern**. Bei gleichem Namen (auch mit anderer Großschreibung oder äußeren Leerzeichen) ersetzt **Aktualisieren** die Vorlage mit der neuen Konfiguration und Gestaltung. Bereits eingefügte Karten behalten ihren bisherigen Stand. **Abbrechen** oder Esc verwirft den Austausch. Für eine zweite Vorlage gib einen anderen Namen ein.

## Vorschau, Navigation und Veröffentlichung

![Vorschau](assets/room-preview-de.png)

Öffne **Vorschau** und wähle unter (1) den Bereich für die Vorschau.


Aktiviere bei Bedarf **Tab- und Raum-Miniaturen anzeigen**. Die lokale Dashboard-Einstellung zeigt proportionale Rahmen und Titel aller Tabs und Räume einschließlich tiefer liegender Karten. Sie ändert keine gespeicherte Geometrie. Nur die aktive Vorschau rendert echte Karten. Prüfe Tab-/Raumposition und Beschriftungen bei schmalen Ansichten. Die native Menüschaltfläche nutzt die HA-Seitenleiste. Kioskmodus und Benutzerpräferenzen bestimmen, ob sie erscheint.

Klicke auf **Layout speichern** und wechsle zur **Übersicht**. Klicke als Administrator beim Dashboard auf **Veröffentlichen**. Öffne bei späteren Änderungen **Layout bearbeiten**, speichere erneut, wechsle zur **Übersicht** und bestätige **Veröffentlichung aktualisieren**. Angezeigte Bedienelemente verleihen keine zusätzlichen HA-Rechte.

Wähle **Alle angemeldeten Benutzer** oder **Nur Administratoren (Seitenleistensichtbarkeit)**. **Veröffentlichungsmodus ändern** passt die native Sichtbarkeit an. Eine Öffnung für alle angemeldeten Benutzer erfordert eine Bestätigung. Die Einstellung **Nur Administratoren (Seitenleistensichtbarkeit)** verbirgt den Seitenleisteneintrag vor Standardbenutzern. Im isolierten Test mit HA Core 2026.11.3 konnten angemeldete Standardbenutzer die native Konfiguration weiterhin abrufen. Vertrauliche Konfiguration gehört daher nicht in ein solches Dashboard.

Beim Update werden frühere individuelle Veröffentlichungen deaktiviert. Entwürfe, Layout und Verlauf bleiben erhalten. Alte Freigabe-URLs liefern danach keine Konfiguration. Eine schon geladene Ansicht kann im Browser noch sichtbar sein. Wähle zur erneuten Veröffentlichung bewusst einen der beiden nativen Modi.

Der Manager bearbeitet native Dashboards, die er eindeutig anhand von Pfad, Home-Assistant-ID und Rotapfel-Kennung zuordnen kann. Fremde Dashboards werden nicht übernommen. Bearbeite dasselbe veröffentlichte Dashboard nicht gleichzeitig im Manager und in der nativen Home-Assistant-Verwaltung. Home Assistant führt die Prüfung und die anschließende native Änderung getrennt aus.

Im Home-Assistant-Benutzerprofil kannst du die Seitenleiste persönlich anpassen und, sofern angeboten, ein Standard-Dashboard wählen. Das verändert keine Berechtigungen. HA Core 2026.11.3 ist die technische und praktische Testbasis. Neuere Versionen werden im Rahmen der Versionspflege berücksichtigt.

## Sicherung und Wiederherstellung

![Ablauf für Sicherung, Import und Wiederherstellung](assets/backup-recovery-de.svg)

**Im Schaubild:** (1) Projekt sichern, (2) Sicherungsdatei auswählen, (3) als Kopie importieren oder das ausgewählte Dashboard wiederherstellen.

Die Projektsicherung ist auf 8 MiB begrenzt. Enthaltene Rotapfel-Bilder sind zusammen auf 4 MiB Rohdaten und 64 Dateien begrenzt, je Bild auf 640 KiB und 8 Megapixel. PNG, JPEG und WebP ohne Animation werden unterstützt. Sichere bei Platzmangel einzelne Dashboards.

**Dekorative Hintergrundbilder:** Wer die Bild-URL kennt und deinen Home-Assistant-Server erreichen kann, kann das Bild auch ohne Anmeldung oder einen Seitenleisteneintrag abrufen. Ein Freigabeentzug sperrt die statische Bild-URL nicht. Verwende keine vertraulichen oder sensiblen Bilder.

- **Optionen → Projekt sichern** exportiert die verwalteten Dashboards und gemeinsamen Karten-, Layout- und Designvorlagen sowie die Freigabeliste. Im Dashboard-Menü exportiert die einzelne **Sicherung** nur das gewählte Dashboard. Die Sicherungen haben Format- und Versionsmetadaten.
- Aktuelle Manager-Sicherungen enthalten die verwendeten, im Manager hochgeladenen Hintergrundbilder. Bewahre ältere Sicherungen zusammen mit den zugehörigen Bilddateien auf. Home-Assistant-Entitäten, externe Ressourcen, fremde Hintergrunddateien und Veröffentlichungsrechte separat sichern. Die vorhandene Hintergrund-URL ist keine Freigabe für vertrauliche Bilder. Die Manager-Sicherung ersetzt keine HA-Systemdatensicherung. Dateien mit erkennbaren Zugangsdatenfeldern werden abgelehnt. Prüfe Sicherungen vor Weitergabe selbst auf Geheimnisse.
- **Import** stellt eine eigenständige Kopie wieder her. Ein Projektimport fügt unabhängige Dashboards hinzu. Abweichende vorhandene gemeinsame Einstellungen führen zu einem Konflikt. Verwende dafür eine leere isolierte Testinstanz statt vorhandene Bibliotheken zu überschreiben.
- **Dashboard wiederherstellen** im Menü des Ziel-Dashboards ersetzt nach ausdrücklicher Bestätigung dessen Layout. Der bisherige Stand wird im Versionsverlauf gesichert. Verwaltete Identität und Veröffentlichung bleiben bis zur gesonderten Aktualisierung erhalten.
- Im **Versionsverlauf** werden bestehende automatische und manuelle Sicherungspunkte angezeigt. Prüfe den Zielstand, stelle ihn wieder her und veröffentliche erst nach Kontrolle erneut. Fehlerhafte oder inkompatible Sicherungen behalten ihren Originalstand. Bei alten Formaten Originaldatei und HA-Systembackup behalten und nur bestätigte aktuelle Layoutdaten manuell neu aufbauen. Bei einer nötigen vollständigen Rückkehr das zuvor erstellte HA-Backup nach HA-Verfahren verwenden.

## Tester-Feedback melden

- In Vorabversionen öffnest du **Optionen → Änderungen testen** in der Dashboard-Übersicht. Bewerte die Prüfpunkte, ergänze bei Bedarf Bemerkungen und klicke auf **Testbericht auf GitHub öffnen**. Wenn Angaben in GitHub fehlen, verwende **Bericht kopieren** und füge ihn dort ein. Die Prüfliste bleibt lokal gespeichert.
- Bei **Bestanden** ist eine Bemerkung freiwillig. Begründe **Nicht anwendbar**. Falls im selben Browser unter deinem Konto noch ein Entwurf von 2.1.9 liegt, kannst du in der Prüfliste von 2.1.10 **Entwurf 2.1.9 öffnen** wählen. Kopie, Export und GitHub-Formular behalten die alte Version. Bereits abgegebene Berichte brauchst du nicht erneut zu senden.
- Wähle in Stable **Optionen → Fehler melden**. Erfasse Titel, Bereich, Beschreibung, Schritte, erwartetes und tatsächliches Verhalten sowie optionale Bemerkungen. Wähle **Fehlermeldung auf GitHub öffnen**, prüfe die Übernahme und sende das Issue selbst ab. Bei langen Meldungen verwende **Bericht kopieren**.

Beide Meldungen werden mit einem GitHub-Konto direkt auf GitHub abgesendet und sind anschließend öffentlich.

## Fehlerbehebung

- **Rotapfel-Layout-Ressource fehlt:** Verwaltet Home Assistant Dashboard-Ressourcen über die Oberfläche, registriert der Dashboard Manager die Ressource automatisch. Bei YAML-Verwaltung unter `lovelace.resources` die URL `/rotapfel_dashboard_manager/rotapfel-canvas-card.js` mit `type: module` eintragen.

- **Karte lädt nicht oder Rahmen passt nicht:** Bei einem Ressourcenfehler prüfe Typ, Ressourcenpfad und Registrierung. Die Meldung beschreibt die erkennbare Ursache. Stelle die Testressource wieder bereit und nutze **Erneut laden** in der Vorschau. Vorhandene Konfiguration und Position bleiben bestehen. Nicht jede externe Karte lässt sich bei geschlossenem Shadow DOM, internem Clipping oder verspäteten Inhalten automatisch vermessen. Prüfe und korrigiere den Rahmen bei Bedarf manuell.
- **Übertragung oder Anordnung passt nicht:** Prüfe Profil, Platz, Abstände und Hindernisse.
- **Veröffentlichung weicht ab:** Vergleiche dasselbe gespeicherte Layout, Profil und vergleichbare Fenstermaße. Prüfe die Seitenleistensichtbarkeit bei Bedarf mit einem separaten Standardbenutzer.
- **Wiederherstellung scheitert:** Prüfe Sicherungsformat und Ziel. Hat sich das Ziel geändert, lade neu und bestätige erneut.
- **Versionsanzeige ist veraltet:** Starte Home Assistant neu und lade die Browseransicht neu.

Entwürfe bleiben im selben Browser je Konto und Version gespeichert. **Text exportieren** und **JSON exportieren** sichern den vollständigen Entwurf. Ist die Vorbelegung zu lang, sichere den Text und öffne das leere GitHub-Formular nur über den angebotenen Link. In einer späteren Vorabversion lässt sich der frühere a2-Entwurf separat anzeigen und exportieren.

Bemerkungen und Fehlerbeschreibungen können mehrzeilig sein. Wenn ein langer Bericht nicht in die GitHub-Vorbelegung passt, stehen **Bericht kopieren**, **Text exportieren** und **JSON exportieren** zur Verfügung. Öffne das Formular anschließend über den angebotenen Link und füge die Angaben in die passenden Felder ein.

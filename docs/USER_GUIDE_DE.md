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
3. Öffne in der Seitenleiste **Rotapfel Dashboard Manager**. Wähle in der Übersicht unter **Optionen → Sprache** entweder **Automatisch** für die Sprache von Home Assistant oder ausdrücklich Deutsch bzw. Englisch. Der Manager passt sich der hellen oder dunklen Darstellung von Home Assistant an.

### Eine vorhandene Installation aktualisieren

Sichere zuerst Home Assistant vollständig. Installiere das Update in HACS, starte Home Assistant neu und lade den Browser neu. Die bestehende Integration bleibt eingerichtet.

Warnt der Manager nach dem Update vor unterschiedlichen Versionen, speichere offene Layoutänderungen und wähle **Optionen → Frontend neu laden**. Unter **Optionen** sind **Fehler melden** und **Verbesserung vorschlagen** direkt erreichbar. **Änderungen testen** gibt es nur in Vorabversionen mit Prüfliste. [Kapitel 14](#14-fehlerbehebung-und-rückmeldungen) hilft bei der Wahl.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="weitere-schritte-im-editor"></a>

## 2. Orientierung im Manager

Ein **Dashboard** enthält dein Layout für ein **Geräteprofil**. Ein **Tab** ist eine Seite, etwa „Home“. Er kann direkte Karten wie das Wetter und **Räume** wie Küche und Bad enthalten. Ein **Bereichsrahmen** fasst Karten innerhalb eines solchen Bereichs zusammen, ohne einen Raum anzulegen.

![Die drei Arbeitsansichten und ihre Aufgaben](assets/wall-panel-create-steps.svg)

**Spalten oder Reiter?** Bei viel Platz siehst du die Bereiche nebeneinander und kannst in jeder Spalte getrennt scrollen. Schaltflächen zum Wechseln wie **Auswahl anzeigen**, **Karten anzeigen** oder **Vorschau und Kartenoptionen** brauchst du nur bei wenig Platz. Auf dem großen Bildschirm gehst du direkt zur nächsten Spalte.

1. **Übersicht** (1) – Suche oder filtere unter **Dashboards**. Unter **Auswahl** findest du die passenden Dashboards als Kacheln oder Tabelle. Wähle dort **Layout bearbeiten**. Unter **Optionen** findest du die Sprache und alle Werkzeuge ohne weiteres Aufklappen. Auf dem Smartphone wählst du dafür den Reiter **Optionen**.

   Die Übersicht nutzt den Platz neben der Home-Assistant-Seitenleiste. Die drei Bereiche lassen sich unabhängig voneinander scrollen. Unten bleiben die Trefferzahl und **+ Dashboard erstellen** erreichbar. Bei wenig Platz wechselst du über die Reiter, ohne deine Eingaben zu verlieren. Mit den Pfeiltasten wechselst du zwischen den Reitern. Escape schließt einen aufgeklappten Bereich oder führt zum aktiven Reiter beziehungsweise zur Überschrift zurück.
2. **Layouteditor** (2) – Wähle links unter **Tabs und Räume** den Tab und Bereich, in der Mitte unter **Karten** die Karte. Prüfe rechts unter **Vorschau** das Ergebnis. In **Karte konfigurieren** findest du die Einstellungen der Karte unter **Home Assistant**, ihre Gestaltung unter **Rotapfel** und die Live-Ansicht unter **Vorschau**.
3. **Positionierungsfläche** (3) – Wähle **Tabs und Räume → Positionierungsfläche öffnen**. Auf dem Smartphone geht das auch oben im Reiter **Karten**. Hier setzt du Maße und Position. **Zurück zum Layout-Editor** führt zum Entwurf. Speichere dort mit **Layout speichern**.

**Wenig Platz?** Nutze die gleichnamigen Reiter auch beim Bearbeiten. Sie wechseln die Arbeitsansicht, nicht den Tab deines Dashboards. Klappe nur die benötigten Details auf. Unten siehst du im Layout, ob noch Änderungen offen sind. Die Home-Assistant-Seitenleiste bleibt neben dem Manager erreichbar, sofern deine Einstellungen und der Kioskmodus sie zulassen.

Mit **Tab- und Raum-Miniaturen anzeigen** vergleichst du die Anordnung in anderen Räumen, ohne Karten zu verschieben. Die Miniaturen zeigen Umrisse und Titel, nur die aktive Vorschau zeigt die eigentlichen Karten.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="praxisbeispiel--vom-wandpanel-entwurf-zur-veröffentlichung"></a>
<a name="2-dashboard-anlegen"></a>
<a name="3-erste-karte-hinzufügen"></a>
<a name="4-karte-positionieren"></a>
<a name="5-speichern-und-veröffentlichen"></a>

## 3. Mein erstes Dashboard

Beginne nach der [Einrichtung](#1-installation-und-einrichtung) in der leeren Übersicht. Für „Mein Zuhause“ brauchst du einen vorhandenen Temperatursensor.

### Dashboard anlegen

Wähle unten **+ Dashboard erstellen**. Gib **Mein Zuhause** ein und wähle als **Standard-Geräteprofil** zum Beispiel **Fire HD**. Prüfe die Vorschau und wähle **Speichern**. Öffne unter **Auswahl** bei **Mein Zuhause** die Aktion **Layout bearbeiten**.

### Erste Karte hinzufügen

1. Erstelle unter **Tabs und Räume** mit **+ Tab** die Seite **Home**. Wähle **Tab-Aktionen → + Karte im Tab**. Dafür brauchst du keinen Raum.
2. Suche nach **Sensor**, wähle die eingebaute Sensor-Karte und dann **Karte hinzufügen**.
3. Wähle unter **Home Assistant** den Temperatursensor und nenne die Karte zum Beispiel „Wohnzimmer“. Trage unter **Rotapfel** als **Name im Layoutmanager** „Temperatur Wohnzimmer“ ein.
4. Prüfe unter **Vorschau** den Messwert, etwa 21,5 °C. Wähle **Übernehmen**. Unter **Direkte Tab-Karten** findest du die Karte am Namen für den Manager wieder.

### Karte positionieren

Wähle unter **Tabs und Räume** direkt nach **Vorlage im Tab** die Aktion **Positionierungsfläche öffnen**. Auf dem Smartphone findest du sie auch vor der ersten Karte unter **Karten**. Tippe dort auf der Positionierungsfläche unter **Navigation** auf **Scrollen**, um das Verschieben einzuschalten. Schließe das Menü durch Tippen daneben. Ziehe die Karte an die gewünschte Stelle. Vergrößere sie am Griff rechts unten, bis Name und Messwert gut lesbar sind. Wähle **Zurück zum Layout-Editor**.

### Speichern und veröffentlichen

Wähle **Layout speichern**. Warte, bis unten **Keine offenen Änderungen** steht. Wähle **← Übersicht** und bei **Mein Zuhause** die Aktion **Veröffentlichen**. Prüfe den **Zugriff**: Auch bei ausgeblendetem Seitenleisteneintrag kann ein Direktlink funktionieren. Bestätige mit **Veröffentlichen**. Öffne das Dashboard über **Mehr → Öffnen**.

Dein Sensor ist jetzt im neuen Home-Assistant-Dashboard sichtbar. Für spätere Änderungen siehe [12. Vorschau, Speichern und Veröffentlichen](#12-vorschau-speichern-und-veröffentlichen).

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

## Teil B · Dashboards erstellen und bearbeiten

<a name="dashboards-profile-und-karten"></a>

## 4. Dashboards und Geräteprofile verwalten

### Dashboard anlegen oder umbenennen

1. Wähle **+ Dashboard erstellen**. Vergleiche in der Vorschau die Ausrichtung der Geräteprofile und wähle das passende Profil für deinen Bildschirm. Gib einen eindeutigen Namen ein und wähle **Speichern**. Suche bei vielen Dashboards unter **Dashboards** nach Name oder Gerät und wechsle zur **Auswahl**.
2. Wähle an der Kachel **Mehr → Dashboard umbenennen** und bestätige den neuen Namen. Der Gerätetyp bleibt erhalten.

### Arbeitsfläche festlegen

Öffne unter **Tabs und Räume** den Abschnitt **01 · Design & Raster → Dashboard-Maße / Raster**. Wähle **Feste Pixelgröße**, wenn du Breite und Höhe kennst und die Vorschau vergrößern möchtest, oder **Variabel** für eine flexible Fläche. Eine breite feste Fläche kann horizontal scrollbar sein. Wähle **Übernehmen** und **Layout speichern**.

### Dasselbe Layout für ein zweites Gerät verwenden

1. Klicke in der **Übersicht** beim Ausgangsdashboard auf **Mehr → Duplizieren**, gib der Kopie einen eigenen Namen und wähle das Zielprofil, etwa **iPhone**.
2. Prüfe in der Vorschau, ob Karten oder Rahmen über die Zielfläche hinausragen. Öffne die Kopie über **Layout bearbeiten** und ordne die Elemente für das zweite Gerät an.
3. Falls du später nur die Farbgestaltung abgleichen möchtest, öffne in der Kopie **Farbeinstellungen aus anderem Profil übernehmen** und wähle das Quelllayout. Prüfe anschließend Hintergrund, Navigation und die Farben zugeordneter Tabs und Rahmen. Positionen und Karteneinstellungen bleiben erhalten.

### Ein Dashboard löschen

**Achtung:** Sichere den Entwurf vor dem Löschen nach [Kapitel 13](#13-sichern-und-wiederherstellen). Kontrolliere Name und Gerät. Entferne eine aktive Veröffentlichung zuerst wie in [Kapitel 12](#12-vorschau-speichern-und-veröffentlichen). Wähle anschließend **Mehr → Dashboard endgültig löschen** und bestätige erst nach Prüfung des Ziels.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="bestehendes-home-assistant-dashboard-importieren"></a>

## 5. Bestehende Dashboards importieren

Wähle in der Übersicht **Optionen → HA-Dashboard importieren**. Du erhältst eine eigene Kopie. Für eine Rotapfel-Sicherung nutze [Kapitel 13](#13-sichern-und-wiederherstellen). Willst du nur die Gestaltung einer Karte übertragen, öffne stattdessen [den Karteneditor](#7-karten-und-vorlagen).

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

Öffne **Layout bearbeiten → Tabs und Räume**. Wähle zuerst den Tab und unter **Bereiche** den Raum oder **Direkte Tab-Karten**. Mit **Karten anzeigen** wechselst du zur passenden Kartenliste. Prüfe dort die Überschrift, bevor du etwas einfügst.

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

Für eine neue Karte wähle im Raum **+ Karte hinzufügen** oder im Tab **Tab-Aktionen → + Karte im Tab**. Eingebaute Karten kannst du direkt wählen. Beschriftungen und Platzhalter helfen beim Planen.

**Fehlt eine Custom Card?** Installiere sie nach ihrer Anleitung, zum Beispiel über HACS. Prüfe in Home Assistant **Einstellungen → Dashboards → Ressourcen** und aktiviere den Kartentyp im Manager unter **Optionen → Custom-Card-Ressourcen**. Abwählen entfernt weder die Installation noch gespeicherte Karten oder Vorlagen.

**Vorhandene Karte bearbeiten:** Auf einem breiten Bildschirm klappe rechts unter **Vorschau** die **Kartenoptionen** auf. Bei wenig Platz nutze den folgenden Weg. Wenn du zwischen Reitern hin- und zurückwechselst, kannst du im zuletzt verwendeten Feld weiterschreiben.

Wähle die Karte unter **Karten** aus und öffne **Vorschau und Kartenoptionen → Karte konfigurieren**. Auf dem Smartphone wechselst du zwischen drei Reitern:

1. **Home Assistant** – Wähle Entität und sichtbaren Namen im Originaleditor der eingebauten Karte oder Custom Card. Fehlt der grafische Editor, nutze die Textansicht **YAML / JSON**. Zusätzliche Einstellungen, die der grafische Editor nicht zeigt, bleiben erhalten. Entferne sie bei Bedarf in der Textansicht. Beim Wechsel können Kommentare und Formatierung verloren gehen.
2. **Rotapfel** – Gib unter **Name im Layoutmanager** eine eindeutige Bezeichnung für die Kartenliste ein. Sie ändert nicht den Namen auf der Karte. Wähle unter **Gestaltung** den Standard oder passe Rahmen und Farben an. Für die Kartenfläche gibt es je nach Karte [Card-Mod](#10-design-und-hintergrundbilder).
3. **Vorschau** – Klappe die **Live-Vorschau** auf und vergleiche die Karte auf dem Punktraster mit deinem Entwurf. Hier findest du auch **Designvorlagen** und **Design sichern und importieren**.

### Live-Vorschau beim Bearbeiten

Die Vorschau zeigt Änderungen an Karte und Gestaltung gemeinsam. Sie ist passiv: Du kannst Werte ablesen, aber keine Geräte schalten. Manche Custom Cards zeigen nicht alle Daten. Bei ungültigen Eingaben siehst du weiterhin den letzten gültigen Stand. Korrigiere die markierte Stelle, gegebenenfalls anhand von Zeile und Spalte.

Wähle einmal **Übernehmen**, um die Änderungen ins Layout zu übertragen, oder **Abbrechen**, um sie zu verwerfen. Sichere anschließend den Entwurf mit **Layout speichern**.

Schlägt die Vorschau fehl und werden **Technische Details** angeboten, kannst du **Diagnose kopieren** wählen. Diese Vorschau-Diagnose lässt sich unabhängig vom Sitzungsverlauf freiwillig einer Fehlermeldung oder einem Testbericht beifügen. [So prüfst du die Angaben](#14-fehlerbehebung-und-rückmeldungen).

### Karten auswählen, kopieren und entfernen

Klappe unter **Karten** die **Mehrfachauswahl und Aktionen** auf. Markiere einzelne Kästchen oder nutze **Alle auswählen**. Mit Tab und Leertaste kannst du einzelne Kacheln markieren. Sortieren erhält die Auswahl. Ein Bereichswechsel hebt sie auf.

- **Auswahl kopieren** merkt sich eine unabhängige Kopie bis zum nächsten Kopieren. Wechsle das Ziel und wähle **Karten einfügen**. Falls der direkte Bereich noch fehlt, wähle **Im Tab einfügen**.
- **Auswahl duplizieren** markiert die neuen Kopien. **Auswahl verschieben** fragt nach Tab und Zielbereich. Fehlt Platz, bleibt der Entwurf unverändert.
- **Ausgewählte Karten löschen** betrifft nur die markierten Karten. **Alle Karten aus Raum löschen** erhält den Raum. Unter **Tab-Aktionen** leert **Alle Karten aus Tab löschen** zunächst nur den direkten Bereich. Schließe Räume ausdrücklich ein und kontrolliere die Gesamtzahl.
- **Rückgängig** und **Wiederholen** gelten jeweils für den gesamten Vorgang. Nutze sie vor anderen Bearbeitungen. Speichere das Layout und aktualisiere die Veröffentlichung separat.

Nach einer einzelnen Duplizierung zeigen Haken und Kartenoptionen auf die Kopie. Beim Duplizieren mehrerer Karten ist keine einzelne Karte aktiv. Um zweimal einzufügen, wähle zweimal **Karten einfügen**. Einmal **Rückgängig** entfernt nur den zweiten Satz, **Wiederholen** bringt ihn zurück.

### Die passende Vorlage wählen

| Vorlage | Inhalt | Einstieg |
|---|---|---|
| Karte | Konfiguration und Gestaltung als unabhängige Kopie | Kartenoptionen → In Kartenbibliothek speichern |
| Design | Darstellung für kompatible Karten | Vorschau → Designvorlagen |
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

Wähle in **Tabs und Räume** den gewünschten Bereich. **Positionierungsfläche öffnen** steht zwischen **Vorlage im Tab** und **01 · Design & Raster**. Auf dem Smartphone findest du die Aktion zusätzlich ganz oben unter **Karten**. Beide Wege öffnen dieselbe Fläche für den aktiven Bereich mit derselben Kartenauswahl.

Die **Kartenoptionen** neben der Fläche enthalten Auswahl, Ansicht und genaue Maße. Auf kleinen Bildschirmen findest du sie unter **Navigation**. Auf dem Smartphone zeigt die Zahl direkt hinter **Zurück zum Layout-Editor**, wie viele Karten gerade ausgewählt sind. Bei wenig Platz steht die Anzahl in der nächsten Zeile.

### Abstand beim Einfügen einstellen

1. Öffne im Layouteditor **01 · Design & Raster → Dashboard-Maße / Raster**.
2. Trage unter **Rasterabstand (Pixel)** zum Beispiel **0 px** für Kante an Kante oder **8 px** für den üblichen Zwischenraum ein. Wähle **Übernehmen**.
3. Prüfe bei abweichenden Tab-Einstellungen **Tab-Aktionen → Tab-Maße / Raster**. Aktiviere **Dashboard-Einstellungen übernehmen** oder lege den Abstand für den Tab fest.
4. Füge eine Karte ein und speichere das Layout. Der Abstand gilt beim Einfügen. Vorhandene Karten bleiben an ihrem Platz. Innenabstände, Rundungen und Schatten der Karte können auch bei 0 px sichtbar bleiben.

### Eine Karte verschieben und die Größe einstellen

1. Wähle **Positionierungsfläche öffnen**. Wähle unter **Raum** die direkten Tab-Karten oder den gewünschten Raum. Nutze **Einpassen** für die Übersicht oder **100 %** für Details. Wechsle auf kleinen Touchscreens bei Bedarf von **Scrollen** zum Verschieben.
2. Ziehe die Karte an der Fläche. **Raster**, **Magnet** und **Hilfslinien** helfen beim Ausrichten. Halte Alt/Option gedrückt, um das Einrasten kurz auszuschalten.
3. Die rechte Kante (1) ist für die Breite vorgesehen, die Unterkante (2) für die Höhe und die Ecke (3) für beide Maße.
4. **Wenn sich beide Maße zugleich ändern oder die Karte verrutscht**, öffne **01 · Position, Größe & Rahmen**. Lass X und Y unverändert, ändere nur **Breite** oder **Höhe** und wähle **Position und Größe übernehmen**. Kontrolliere beide Maße vor dem Speichern.

![Griffe für Breite, Höhe und beide Maße](assets/wall-panel-position-steps.svg)

Der Rahmen reserviert Platz. Karten mit eigener Höhe oder festem Seitenverhältnis können darin freie Fläche lassen. **Rahmen automatisch anpassen** verkleinert den Rahmen um den sichtbaren Inhalt, soweit dieser messbar ist. Prüfe das Ergebnis und kehre mit **Zurück zum Layout-Editor** zurück.

Warte bei langsam ladenden Karten, bis alle Inhalte sichtbar sind. Eine automatisch eingefügte Karte kann dann noch einmal den Platz wechseln. Mit **Ideale Größe – Auswahl** nutzt du die Profilbreite und passt die Höhe an den Inhalt an. Kontrolliere die Abstände und korrigiere die Position bei Bedarf von Hand.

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

![Rahmen Beleuchtung um Wohnzimmerlicht und Leselampe](assets/area-frame-guide.svg)

**Im Schaubild:** Oben steht die Beschriftung (1), rechts unten liegt die Rahmenecke (2). Zwischen den Karten bleibt Platz (3).

1. Wähle **Positionierungsfläche öffnen**. Wähle unter **Raum** einen Raum oder **Direkte Tab-Karten**. Markiere auf der Fläche etwa Wohnzimmerlicht und Leselampe mit Strg/Cmd oder auf dem Touchscreen über **Karten auswählen**.
2. Klappe in den **Kartenoptionen** den Abschnitt **05 · Bereichsrahmen** auf. Gib unter **Neuer Rahmen** die Beschriftung „Beleuchtung“ ein. Wähle Rahmen- und Hintergrundfarbe, Transparenz, Linienstärke, Eckenradius und Schatten.
3. Wähle **Rahmen um ausgewählte Karten**. Der Rahmen umschließt die Karten mit Innenabstand. Stört ein Rand, eine Leiste oder eine Nachbarkarte, prüfe den vorgeschlagenen Platz. Wähle **Verschieben und einrahmen** oder **Abbrechen**. Ohne passenden Vorschlag schaffe zuerst Platz.
4. Ziehe die Gruppe am Griff. Beide Karten sollten ihren Abstand zueinander behalten. Kehre zum Layouteditor zurück und wähle **Layout speichern**.

### Leeren Rahmen anlegen und Karten zuordnen

Stelle unter **Neuer Rahmen** den Stil ein und wähle **Rahmen hinzufügen**. Der Dashboard Manager sucht eine freie sichtbare Stelle. Ziehe den Rahmen um die gewünschten Karten. Mit **Karten im Rahmen gruppieren** werden vollständig umschlossene Karten zu Mitgliedern. Unter **Vorhandener Rahmen** wählst du einen angelegten Rahmen und speicherst Änderungen mit **Rahmen übernehmen**. **Rahmen an Karten anpassen** stellt den Innenabstand zur Gruppe wieder her.

### Beschriftung und Farbe ändern

Unter **05 · Bereichsrahmen** kannst du vor dem Erstellen oder am ausgewählten Rahmen die Beschriftung anzeigen, den Hintergrund übernehmen, die Schriftgröße setzen und den Text ausrichten. Deaktiviere die Übernahme für eine eigene Hintergrundfarbe. Beim Ausblenden bleibt der Name in der Auswahl erhalten. Schaffe beim Einblenden bei Bedarf Platz oberhalb der Gruppe.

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

Die Darstellung des Managers folgt Home Assistant. Für das Dashboard selbst wählst du unter **01 · Design & Raster → Designprofil** zwischen **Hell** und **Dunkel**. Prüfe die Vorschau, da einzelne Karten eigene Farben mitbringen. Unter **Dashboard-Darstellung** kannst du die Theme-Farbe verwenden oder eine Hintergrundfarbe wählen. Für einen abweichenden Tab öffne **Tab-Aktionen → Tab-Darstellung** und deaktiviere **Dashboard-Hintergrund übernehmen**.

### Hintergrundbild hochladen

> Für ein über den Dashboard Manager hochgeladenes Hintergrundbild reicht der Bildpfad allein nicht aus. Home Assistant prüft die Anmeldung oder einen kurzzeitig gültigen signierten Link. Gib solche Links nicht weiter. Aktive Home-Assistant-Benutzer mit bekanntem Bildpfad können das Bild auch dann abrufen, wenn sie das Dashboard nicht sehen. Die Dashboard-Freigabe regelt den Bildzugriff nicht separat. Verwende deshalb nur Bilder, die alle Benutzer deiner Installation sehen dürfen. Für Bilder aus anderen Quellen gelten die Zugriffsregeln der jeweiligen Quelle.

1. Öffne in der gewünschten Darstellung **Hintergrund → Bild hochladen**. Wähle PNG, JPEG oder WebP bis 10 MiB. Prüfe die Vorschau und die optimierte Größe (höchstens 640 KiB). Alternativ wähle **Home-Assistant-Medien durchsuchen** oder einen eigenen Bildpfad.
2. Stelle **Bildfüllung** und **Bildposition** ein. **Ausfüllen** kann Ränder abschneiden, **Einpassen** lässt eventuell Platz, **Strecken** kann verzerren.
3. Passe die **Bilddeckkraft** an. Wähle **Übernehmen** und **Layout speichern**. Kontrolliere den Ausschnitt auf dem Zielgerät.

### Kartenrahmen und Card-Mod gestalten

Öffne **Karte konfigurieren → Rotapfel** und wähle unter **Gestaltung** die Option **Individuelles Design**. Für den Außenrahmen klappe **Äußerer Rahmen & Farben** oder **Rahmen & Effekte** auf. Unter **Eckenrundung** folgt **Automatisch** nach Möglichkeit der Kartenform. Wähle **Individuell** für einen eigenen Wert oder **Ohne Rundung** für eckige Kanten. Bei manchen Custom Cards ändert sich nur der Außenrahmen.

So gestaltest du mit Card-Mod die Fläche einer unterstützten Karte:

1. Wähle, falls angeboten, **Kartenfläche statt Außenrahmen ausprobieren**. Aktiviere **Eigener Hintergrund**.
2. Wähle ein kräftiges Türkis und stelle die Transparenz auf 30 %. Die Schrift bleibt deckend.
3. Prüfe die Lesbarkeit in der **Live-Vorschau** und wähle **Übernehmen**.

**Bestehende Fläche prüfen.** Bei einem Außenrahmen des Dashboard Managers zeigt **Fläche mit Card-Mod vorab ansehen**, ob du die Fläche übernehmen kannst. Ist die Schaltfläche deaktiviert, lies den Grund direkt daneben. Behalte eigene Einstellungen und gestalte bei Bedarf den Außenrahmen weiter. Bei 80 % Deckkraft zeigt die Vorschau 20 % Transparenz. **Zurück zum Außenrahmen** beendet den Vergleich. **Abbrechen** verwirft die Kartenänderungen.

Warte nach der Installation von Card-Mod, bis es geladen ist, und wähle bei Bedarf **Erneut prüfen**. Kontrolliere vorhandene Einstellungen, bevor du sie änderst. Nutze **Standard** neben einem Wert, um nur diesen zurückzusetzen, oder **Auf Standard zurücksetzen** für die ursprüngliche Gestaltung.

Bei der Appliance-TRV wirkt **Schriftgröße** auch auf die Texte in den Kacheln. Unter **Kachelbeschriftungen**, **Kachelwerte** und **Kacheleinheiten** kannst du jeweils eine eigene Größe festlegen. Diese hat Vorrang. Die **Solltemperatur** bleibt separat einstellbar.

### Farben vom Zustand abhängig machen

Klappe **Zustandsfarbe** auf. Wähle Entität und Vergleich, bei Zahlen auch den Grenzwert. Lege für Hintergrund, Schrift oder Symbol jeweils eine Trefferfarbe fest. Beispiel: Bei mehr als 25 °C soll der Hintergrund orange erscheinen. Prüfe das Ergebnis in der Vorschau.

Die Trefferfarbe ersetzt den Kartenhintergrund nur bei erfüllter Bedingung. Bei unbekannten oder nicht verfügbaren Zuständen sowie ungültigen Messwerten gilt der normale Hintergrund. Designvorlagen übernehmen keine Bindung an die ausgewählte Entität.

**Schriftkontrast.** Auf einer deckenden einfarbigen Fläche wählt der automatische Kontrast Schwarz oder Weiß. Eigene Schriftfarben haben Vorrang. Bei Transparenz oder Verlauf bleibt die bisherige Farbe erhalten. Wechselt die Entität zu einem ungültigen Wert, gilt wieder das Grunddesign. Die Karte kann eigene Farben vorgeben.

### Gestaltung wiederverwenden

Card-Mod ist optional. Die verfügbaren Einstellungen hängen vom Kartentyp ab. Bringt eine Karte eigene Hintergrundfarben mit, kannst du weiterhin den Außenrahmen gestalten. Vergleiche Vorschau und veröffentlichtes Dashboard.

- **Als Vorlage:** Öffne im Karteneditor **Vorschau → Designvorlagen → Als Vorlage speichern**. Wähle auf der Zielkarte die Vorlage und dann **Vorlage laden**.
- **Als Datei:** Klappe **Design sichern und importieren** auf. Wähle **Design als Datei sichern**. Wähle auf der Zielkarte unter **Design importieren** die gespeicherte Datei.

Beide Wege übertragen Gestaltung und Anzeigeoptionen auf kompatible Karten. Entität, Größe und Position bleiben erhalten. Bedingungen und eigene Regeln werden nicht übertragen. Prüfe den Entwurf und wähle **Übernehmen**, danach **Layout speichern**.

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

Wähle unter **Stil der Dashboard-Navigation** den gewünschten **Stil**. Stelle für die Raumtabs **Stil** und **Schriftfarbe** getrennt ein. Übernimm die Einstellungen. Prüfe auf einem schmalen Bildschirm auch lange Namen. Diese Leisten gehören zum Dashboard, nicht zu den Reitern des Managers.

Mit **Einzelne Schaltflächen** erscheint jeder sichtbare Tab als eigenes Ziel. Den Text änderst du unter **Tab-Darstellung → Tab-Beschriftung in der Navigation**. Den Raum wählst du danach in der Raumleiste.

### Tab-Pfad kopieren und Links behalten

Klappe unter **Tabs und Räume** den **Tab-Pfad** auf. **URL-Pfad des Tabs nach Veröffentlichung** zeigt die Adresse für den aktuellen Tab. Mit **Pfad kopieren** übernimmst du ihn in die Zwischenablage. Bei einem neuen Dashboard kann ein bereits belegter Name den vorgeschlagenen Pfad ändern.

Bei einer neuen Veröffentlichung wird der Dashboard-Name Teil der Adresse. Der Dashboard Manager setzt bei Namenskonflikten eine Zahl hinter den Pfad. Bereits veröffentlichte Dashboard-Adressen bleiben auch nach einer Umbenennung gültig. Soll ein bestehendes Dashboard einen neuen Pfad bekommen, entferne die Veröffentlichung bewusst und veröffentliche das Layout erneut. Passe danach Lesezeichen und Kartenaktionen an, die auf die alte Adresse verweisen.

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

Wähle unter **Tabs und Räume** den Bereich und öffne **Vorschau**. Bei fester Arbeitsfläche kannst du **Vorschau vergrößern** wählen. Prüfe Abstände, Navigation und Beschriftungen. Mit **Zurück zur Bearbeitung** oder Esc kehrst du zurück. Die passive Live-Vorschau im Karteneditor dient nur der Ansicht.

**Testen** auf der Positionierungsfläche erlaubt echte Geräteaktionen. Beende den Test vor dem Bearbeiten. Mit **Layout speichern** sicherst du den Entwurf. Die veröffentlichte Ansicht aktualisierst du separat.

### Zum ersten Mal veröffentlichen

![Vom gespeicherten Layout zum geöffneten Dashboard](assets/wall-panel-publish-steps.svg)

1. Wechsle nach **Layout speichern** (1) als Administrator zur **Übersicht**. Wähle **Veröffentlichen**.
2. Prüfe den Zugriff (2). **Nur Administratoren (Seitenleistensichtbarkeit)** verbirgt den Eintrag für Standardbenutzer. Angemeldete Benutzer können die Konfiguration unter Umständen trotzdem direkt abrufen. Verwende keine vertraulichen Inhalte. **Alle angemeldeten Benutzer** erweitert den Zugriff und erfordert deine Bestätigung. Geräteberechtigungen bleiben bestehen.
3. Bestätige die Veröffentlichung. Wähle **Mehr → Öffnen** (3) und prüfe das Dashboard im Zielprofil. Über **Veröffentlichungsmodus ändern** kannst du die Sichtbarkeit später anpassen.

Bearbeite dasselbe Dashboard nicht gleichzeitig im Manager und in Home Assistant. Steht in der Übersicht **Verknüpfung prüfen**, kontrolliere zuerst das vorhandene Dashboard. **Kopie veröffentlichen** legt eine separate Veröffentlichung an, statt ein anderes Dashboard zu überschreiben.

### Veröffentlichung aktualisieren oder entfernen

Öffne **Layout bearbeiten**, speichere und bestätige in der Übersicht **Veröffentlichung aktualisieren**. Prüfe gespeicherte Links nach Änderungen an den Zielen. Mit **Mehr → Veröffentlichung entfernen** entfällt das Ziel vorhandener Links. Eine bereits geladene Ansicht kann noch sichtbar sein. Dein Layout bleibt im Manager erhalten.

Im Home-Assistant-Benutzerprofil kannst du die Seitenleiste persönlich anpassen und, sofern angeboten, ein Standard-Dashboard wählen. Das verändert keine Berechtigungen.

[11. Navigation und automatischer Startbildschirm](#11-navigation-und-automatischer-startbildschirm)

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="sicherung-und-wiederherstellung"></a>

## 13. Sichern und Wiederherstellen

![Ablauf für Sicherung, Import und Wiederherstellung](assets/backup-recovery-de.svg)

**Im Schaubild:** (1) Sicherung erstellen, hier für das Projekt, (2) Datei auswählen, (3) als Kopie importieren oder ein Dashboard wiederherstellen. Wichtig: Nur mit einer Einzelsicherung lässt sich ein vorhandenes Dashboard ersetzen. Eine Projektsicherung importierst du immer als Kopie.

### Sicherungsdatei erstellen

Wähle in der Übersicht **Mehr → JSON sichern** für ein Dashboard oder **Optionen → Projekt sichern** (1) für alle Dashboards samt gemeinsamen Vorlagen und Freigabeliste. Bewahre die heruntergeladene Datei sicher auf.

Die Projektsicherung ist auf 8 MiB begrenzt. Enthaltene Hintergrundbilder sind zusammen auf 4 MiB Rohdaten und 64 Dateien begrenzt, je Bild auf 640 KiB und 8 Megapixel. PNG, JPEG und WebP ohne Animation werden unterstützt. Sichere bei Platzmangel einzelne Dashboards.

Aktuelle Manager-Sicherungen enthalten die verwendeten, im Manager hochgeladenen Hintergrundbilder. Bewahre ältere Sicherungen zusammen mit den zugehörigen Bilddateien auf. Home-Assistant-Entitäten, externe Ressourcen, fremde Hintergrunddateien und Veröffentlichungsrechte separat sichern. Die vorhandene Hintergrund-URL ist keine Freigabe für vertrauliche Bilder. Die Manager-Sicherung ersetzt keine HA-Systemdatensicherung. Dateien mit erkennbaren Zugangsdatenfeldern werden abgelehnt. Prüfe Sicherungen vor Weitergabe selbst auf Geheimnisse.

### Als Kopie importieren

Wähle **Optionen → Rotapfel-Sicherung importieren** und die Datei (2). Prüfe den vorgeschlagenen Namen und bestätige die Kopie (3).

**Import** stellt eine eigenständige Kopie wieder her. Ein Projektimport fügt unabhängige Dashboards hinzu. Abweichende vorhandene gemeinsame Einstellungen führen zu einem Konflikt. Verwende dafür eine leere isolierte Testinstanz statt vorhandene Bibliotheken zu überschreiben.

### Bestehendes Dashboard ersetzen

**Achtung – der aktuelle Entwurf wird ersetzt.** Sichere ihn zuerst. Wähle am Ziel **Mehr → Dashboard wiederherstellen**, dann die Datei (2). Kontrolliere das Ziel, bevor du bestätigst (3).

Verwende zum Ersetzen die Sicherung eines einzelnen Dashboards mit passendem Geräteprofil. Bei einem anderen Profil importiere sie als Kopie. Eine Projektsicherung ist für den Import bestimmt, eine Designdatei nur für den [Karteneditor](#10-design-und-hintergrundbilder).

Den bisherigen Stand findest du im Versionsverlauf. Prüfe den wiederhergestellten Entwurf unter **Layout bearbeiten → Vorschau**. Erst **Veröffentlichung aktualisieren** ändert das veröffentlichte Dashboard.

### Früheren Stand übernehmen

**Der gewählte Stand ersetzt den aktuellen Entwurf.** Sichere diesen zuerst und öffne **Mehr → Versionen**.

Im **Versionsverlauf** werden bestehende automatische und manuelle Sicherungspunkte angezeigt. Prüfe den Zielstand, stelle ihn wieder her und veröffentliche erst nach Kontrolle erneut. Fehlerhafte oder inkompatible Sicherungen behalten ihren Originalstand. Bei alten Formaten Originaldatei und HA-Systembackup behalten und nur bestätigte aktuelle Layoutdaten manuell neu aufbauen. Bei einer nötigen vollständigen Rückkehr das zuvor erstellte HA-Backup nach HA-Verfahren verwenden.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

<a name="tester-feedback-melden"></a>
<a name="fehlerbehebung"></a>

## 14. Fehlerbehebung und Rückmeldungen

| Symptom | Ursache | Abhilfe |
|---|---|---|
| Ressource fehlt | Karte noch nicht verfügbar | Installation und Freigabe prüfen, dann neu laden. |
| Karte leer | Typ fehlt | Typ, Pfad und Entität prüfen. Ressource laden, dann **Erneut laden**. |
| Rahmen zu groß | Inhalt lädt spät | Nach dem Laden manuell anpassen. |
| Beide Maße ändern sich | Eckgriff aktiv oder Fehler am Rand | Maße einzeln eingeben. Vorher und nachher vergleichen. |
| Karte passt nicht | Platz fehlt | Profil, Fenster, Abstand und Hindernisse prüfen. |
| Ansicht weicht ab | Alter Stand oder Zugriff | Veröffentlichung aktualisieren und mit einem Standardkonto prüfen. |
| Wiederherstellung scheitert | Ziel oder Format falsch | Datei und Geräteprofil prüfen. Ziel neu laden und vor Bestätigung prüfen. |
| Alte Version | Browser-Cache | Entwurf sichern, Home Assistant neu starten und Seite neu laden. |

### Rotapfel-Layout-Ressource fehlt

Speichere offene Änderungen und wähle in der Übersicht **Optionen → Frontend neu laden**. Kontrolliere **Einstellungen → Dashboards → Ressourcen** in Home Assistant. Ist die Liste nicht über die Oberfläche verwaltbar, bitte die Administration, die Rotapfel-Ressource zu prüfen. Bei einer einzelnen fehlenden Custom Card prüfe zusätzlich [die Kartenauswahl](#7-karten-und-vorlagen).

### Größe an der Kante nicht einstellbar

Notiere Kartentyp, Gerät, Eingabeart und Zoom. Prüfe getrennt am rechten und unteren Rand, welche Maße sich ändern. Die direkte Eingabe findest du in [8. Karten frei positionieren](#8-karten-frei-positionieren).

### Fehler melden

Wähle in der Übersicht **Optionen → Fehler melden**, auch wenn daneben **Änderungen testen** steht. Auf schmalen Bildschirmen wechselst du zwischen **Bereich**, **Bericht** und **Vorschau**.

1. **Einordnung** links: **Betroffener Bereich**, **Art des Problems**, **Betroffene Aktion** und **Genaue Stelle** sind freiwillig. Bei **Aktion reagiert nicht** öffnet sich die Aktionsliste direkt. Sonst klappe **Betroffene Aktion** selbst auf.
2. Wähle Bereich oder Aktion zuerst. Ohne Bereich siehst du die Aktionen nach Bereichen gruppiert, mit Bereich nur passende Aktionen. Dazu gehören auch Gesten und Aktionen, die erst nach einer Auswahl verfügbar sind. Wechselst du den Bereich, entfällt eine unpassende Aktion. Nutze **Sonstiges** oder **Nicht sicher** und beschreibe die Stelle in eigenen Worten.
3. **Fehlerbeschreibung** in der Mitte: Gib einen kurzen Titel an. Beschreibe die Schritte zum Nachstellen, das erwartete und das tatsächliche Verhalten. Ergänze bei Bedarf Beschreibung und Bemerkungen. Beispiel: „Ich wähle Home und dann Tab umbenennen. Statt eines Eingabefelds sehe ich unverändert die Kartenliste.“
4. Wähle **Bericht ansehen**. Lies rechts die **Öffentliche Vorschau** einschließlich der Versionsangaben. Prüfe vor **Fehlermeldung auf GitHub öffnen**, was du teilen möchtest.

### Sitzungsdiagnose prüfen

Unter **Vorschau → Sitzungsdiagnose** siehst du den Verlauf seit dem Öffnen des Managers. Er liegt nur im Arbeitsspeicher und enthält höchstens **100 Ereignisse aus den letzten 15 Minuten**. Ältere Einträge entfallen. Feste Kürzel zeigen Bereich, Aktion, Impuls, Start und Ergebnis sowie die Zeit seit dem Öffnen. „delivered“ bedeutet nur zugestellt, „open“ noch ohne Ergebnis. Der Verlauf enthält keine Kennungen, IP-Adressen, Eingaben, Karteninhalte, Zugangsdaten oder wörtlichen Fehlermeldungen.

- **Als Datei speichern** lädt den angezeigten Verlauf lokal als Text herunter. Das gibt ihn nicht frei.
- **Leeren** löscht den Verlauf. Schalte **Verlauf aufzeichnen** aus, um ihn zu löschen und die Aufzeichnung zu stoppen. Auch Schließen oder Neuladen des Managers, Benutzerwechsel und Abmelden löschen ihn. Nur das Meldefenster zu schließen beendet die Sitzung nicht.
- **Gezeigten Auszug dem öffentlichen Fehlerbericht beifügen** ist für jede Meldung zunächst aus. Nur wenn du es aktivierst, erscheint genau der angezeigte, feste Auszug im Bericht. Nimm das Häkchen vor der Übergabe zurück, um ihn wieder zu entfernen. Prüfe die Vorschau erneut, wenn Einträge ablaufen.
- Eine angebotene **Vorschau-Diagnose** zur Kartenansicht kannst du unabhängig davon an- oder abwählen. Weder Diagnosen noch deine Freigaben werden im Entwurf gespeichert. Bereits geöffnete GitHub-Formulare, Kopien und Dateien ändern sich durch einen Widerruf nicht. Erstelle sie bei Bedarf neu.

### Verbesserung vorschlagen

Wähle in der Übersicht **Optionen → Verbesserung vorschlagen**. Auf kleinen Bildschirmen heißen die Reiter **Bereich**, **Vorschlag** und **Vorschau**.

1. Links kannst du Bereich, **Art des Vorschlags**, passende Aktion und genaue Stelle wählen oder beschreiben.
2. In der Mitte sind nur **Titel** und **Gewünschte Änderung** Pflicht. **Heutiger Ablauf**, **Nutzen** und **Beispiel** helfen bei der Beurteilung. Beispiel: „Räume schneller wechseln“ – „Zeigt mir die beiden zuletzt geöffneten Räume oben an, damit ich beim Vergleichen nicht jedes Mal suchen muss.“
3. Wähle **Vorschlag ansehen** und prüfe rechts die **Öffentliche Vorschau**. Vorschläge enthalten nur deine Angaben, keine Diagnose. Öffne mit **Vorschlag auf GitHub öffnen** das eigene Formular für Ideen. Über die Umsetzung entscheiden wir gemeinsam nach Machbarkeit und Aufwand. Nichts wird automatisch umgesetzt.

### Vorabversion – Änderungen testen

Bietet deine Vorabversion eine Prüfliste, wähle **Optionen → Änderungen testen**. Vergleiche je Prüfpunkt das Ergebnis mit der Erwartung. Beschreibe bei **Fehlgeschlagen** die Abweichung. Bei **Bestanden** ist eine Bemerkung freiwillig. Begründe **Nicht anwendbar**, falls angeboten. Die Prüfliste bleibt lokal gespeichert.

Der Testbericht enthält keinen Sitzungsverlauf. Eine angebotene Vorschau-Diagnose kannst du freiwillig beifügen. Prüfe den Bericht mit **Bericht kopieren** und wähle **Testbericht auf GitHub öffnen**.

### Öffentlichen Bericht absenden

Alle drei Wege haben getrennte lokale Entwürfe. **Entwurf zurücksetzen** löscht nach Bestätigung nur den aktuellen Entwurf. Prüfe nach einem Sprachwechsel oder beim Öffnen eines älteren Entwurfs die Auswahl und deine Freitexte.

1. Entferne persönliche Angaben und Geheimnisse auch aus Freitexten und Anhängen, bevor du GitHub öffnest. **Bericht kopieren** bzw. **Vorschlag kopieren**, **Text exportieren** und **JSON exportieren** enthalten auch die gerade freigegebenen Angaben. Wenn Kopieren nicht klappt, kopiere den markierten Text von Hand.
2. Beim Öffnen erhält GitHub die Angaben zum Ausfüllen des Formulars. Blockiert der Browser das Fenster, wähle **GitHub manuell öffnen**. Prüfe die Felder auch nach der Anmeldung.
3. Wäre der Link länger als **6000 Zeichen**, wird der Text nicht gekürzt. Sichere den vollständigen Text, wähle **Formular ohne Berichtsfelder öffnen** und füge die Angaben Feld für Feld ein. Ergänze fehlende Angaben jeweils nur einmal.

Es gibt keinen automatischen Versand. Erst wenn du das Formular mit deinem GitHub-Konto selbst absendest, wird die Meldung öffentlich.

[Zurück zum Inhaltsverzeichnis](#inhaltsverzeichnis)

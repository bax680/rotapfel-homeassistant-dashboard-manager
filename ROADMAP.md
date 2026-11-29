# Rotapfel – Entwicklungsfahrplan / Roadmap

Baseline: Alpha 13.9.66. Planned versions are provisional; no new release is implied by this document.

## 13.9.67 – Foundation / Grundlagen
- [x] Initial source structure inventory.
- [x] Record architecture and roadmap.
- [ ] Map call sites and persisted card schemas before extraction.
- [x] Add syntax/version checks and CI; establish geometry regression fixtures.
- [ ] Unify resource resolution and card configuration contracts.
- [ ] Make Equinox and Climate Cluster regular selectable external cards; keep existing presets as templates.
- [ ] Remove obsolete first-party functional cards.
- [ ] Verify old configurations remain readable; no automatic deletion.
- [ ] HA smoke test before release.

## 13.9.68 – Geometry / Positionierung
- [ ] Extract pure rectangle and collision functions.
- [x] Central spacing policy, including 0 px; no mandatory grid.
- [ ] Shared intrinsic measurement and frame fitting; explicit fallback.
- [ ] Preserve manual sizes, locks, profile isolation and navigation policy.
- [ ] Verify preview/published layout parity and async resizing.

## 13.9.69 – Integration / Stabilisierung
- [ ] Restore interactive collision pushing (fix committed; CI and HA retest pending).
- [ ] Confirm 13.9.68 practical acceptance after collision fix.
- [ ] Verify external card resource loading failure and retry behavior.
- [ ] Original editor discovery, resource errors, YAML/JSON round-trip.
- [ ] Templates, direct tab cards, room cards and transfers.
- [ ] Desktop/mobile profiles and navigation.
- [ ] DE/EN UI and documentation.

## 13.9.70 – Regression / Gesamtabnahme
- [ ] Automated checks pass.
- [ ] HA native and external card matrix, including weather, calendar, Equinox, Climate Cluster.
- [ ] Publish permissions, save/reopen, reload and rollback checks.
- [ ] Document limitations and release notes DE/EN.

## Deferred until relevant layer is stable
Individual card sizing hacks, cosmetic editor fixes, marketplace matching refinements. Security and data integrity defects are never deferred.

## Acceptance principle
A card can be placed independently of its type, with explicit spacing down to zero where its outer geometry permits. Original card internals remain under card-author control. Existing dashboards are never silently deleted.

## Alpha 13.9.68 validation
21 regression tests passed before release. User completed eight HA test tasks; screenshots show broadly matching relative geometry, but interactive collision pushing failed. Fix is included in the next development cycle. Browser-level async resizing and full navigation/profile coverage remain open.

## Alpha 13.9.69 validation (2026-11-28)
- Automated quality gate: 32/32 tests passed, run 46126603201, version 0.2.0a13969.
- Practical HA acceptance: 10/12 checks passed (Marketplace update, locked cards, original editors, templates, transfers, device profiles, navigation, DE/EN UI, save/publish, preview parity).
- Open, not reported as failed: interactive collision pushing and YAML/JSON save/reopen.
- Full acceptance pending these two checks; full translation and lossless external editor round-trip are not established by this checklist alone.

### Alpha 13.9.70 – user-approved positioning policy
- Interactive collision displacement must allow even fully locked cards to move repeatedly, preserving dimensions and all lock flags.
- Automatic insertion respects position locks.
- Automatic arrangement and horizontal/vertical distribution respect locks by default; add a default-off checkbox to temporarily ignore position locks without clearing stored flags.
- Regression coverage must exercise repeated collision displacement, lock preservation and both checkbox states.
- Fix transfers into tabs without rooms using a direct-tab destination; preserve card geometry and profile data.
- Investigate compact navigation footprint and dynamic translation of system-generated room labels and canvas metadata.

## Alpha 13.9.82 – Unified Collision & Rendering Engine (planned)
The following policy supersedes historical lock and mobile editing requirements above. New dashboards use no position or size locks. Insertion preserves existing geometry; manual movement and resizing push neighbors without resizing them. Reject invalid layouts atomically.
- [ ] AP01: consistent original native and external card rendering across editor and publication.
- [ ] AP02: asynchronous frame fitting, including Equinox and native thermostat.
- [ ] AP03: collision-safe resizing and rollback when no space exists.
- [ ] AP04: immediately visible selection and reference frames.
- [ ] AP05: collision-free arrangement/distribution using the existing shared pixel spacing field (0, 8 and custom values); insertion retains its separate 8 px default.
- [ ] AP06: actual compact tab navigation bounds as obstacles.
- [ ] AP07: compact room navigation using the same policy.
- [ ] AP08: published iPhone profile rendering, navigation and card operation; profile editing on notebook/desktop.
- [ ] Geometry and browser regressions, including actual rendered bounds; full CI before version bump and release.

### Device scope / Geräteumfang
Notebook and desktop are the primary editing devices. Smartphones and tablets are display and operation devices for current acceptance. All device profiles remain editable on desktop. Existing mobile editing controls are retained but not a release gate. Dedicated touch editing for smartphones/tablets is deferred to a separate future milestone. Only the current dashboard model is supported during alpha; obsolete functional cards and migration paths are removed.

## Alpha 13.9.83 – Rendering & Layout Stabilization (planned)
Live acceptance 13.9.82: 54 passed, 12 failed. Preserve AP03, AP06–08 and insertion/persistence regressions.
- [ ] AP01: native thermostat free scaling and full HVAC/preset controls; verify cluster rendering.
- [ ] AP02: fit both axes after asymmetric resize and bulk fitting.
- [ ] AP04: persistent selection paint and reference reassignment after deselection.
- [ ] AP05: collision-free arrangement/distribution, mixed sizes and stationary obstacles, shared gap.
- [ ] AP09: remove residual protection logic and dialogs; ignore legacy locks.
- [ ] AP10: proportional full room/tab thumbnails.
- [ ] AP11: original HA sidebar toggle beside iPhone navigation when enabled, hidden in kiosk mode.
- [ ] Targeted browser regressions and full CI before version bump.


## Alpha 13.9.84 – AP12: Neuaufbau der Karten-, Skalierungs- und Rahmenlogik

Status: geplant; Live-Test 13.9.83 hat AP01/AP02 erneut geöffnet. AP10 wird integriert. AP04/AP05/AP11 bleiben offen. AP09 bleibt als Regression erhalten.

### Live-Befunde
- Rahmen passen teilweise nur bei exaktem diagonalem Resize; graue Überstände rechts/unten.
- Automatischer Fit teilweise erst bei Bearbeitung der nächsten Karte; manueller Fit teilweise ohne Wirkung.
- Screenshots zeigen unvollständige Equinox-Bögen/Skalen und native Temperaturanzeige im Manager gegenüber veröffentlichter Ansicht. Gleichheit von gespeichertem Stand und Profil ist vor Positionsvergleich zu verifizieren.
- Tab-/Raumvorschauen waren bereits im vorherigen Test unvollständig. Bestehende synthetische Browserfixtures erkennen Live-Fehler nicht ausreichend.

### Teilaufgaben (alle offen)
- [ ] AP12.01 Bestandsanalyse: konkurrierende Fit-Pfade, Renderzeiten und Sonderfälle identifizieren; redundante Logik gezielt ersetzen.
- [ ] AP12.02 Gemeinsame Messung: sichtbare Oberfläche, verschachtelte Shadow Roots, unskalierte Maße, Renderbereitschaft, ungültige Messwerte.
- [ ] AP12.03 Gemeinsame proportionale Skalierung und responsive Kartenstrategie; vollständige Inhalte bei horizontalem, vertikalem und diagonalem Resize.
- [ ] AP12.04 Automatischer Fit beider Achsen bei Pointer-Release; unabhängige Nachmessung bei verzögertem Rendering, keine Feedbackschleifen; kollisionsfreie Übernahme.
- [ ] AP12.05 Identischer Fit für einzelne, ausgewählte und alle Karten im Tab/Raum; nachvollziehbare Rückmeldung, idempotente Wiederholung.
- [ ] AP12.06 Originalkarten: Equinox, HA Thermostat inklusive HVAC/Presets, Climate Cluster, Calendar Card Pro, Licht, Analoguhr und generische Custom Cards.
- [ ] AP12.07 Vollständige proportionale Tab-/Raumvorschauen ohne Mutation gespeicherter Geometrie.
- [ ] AP12.08 Gemeinsame Rendering-/Skalierungsgrundlage für Manager, Vorschauen und veröffentlichtes Dashboard; Vergleich bei identischem Profil und gespeichertem Layout.
- [ ] AP12.09 Regressionen: manuelle Kollisionsverschiebung, 0 px Abstand, Einfügen 8 px ohne Verschieben bestehender Karten, keine Sperren, Navigation, Geräteprofile, Speicherung/Publikation, Konfigurationsintegrität, DE/EN.
- [ ] AP12.10 QA: Geometrie- und Chromium-Tests mit verzögertem Rendern, wiederholtem Resize aller Achsen, manuellem und Sammelfit, verschachteltem Shadow DOM, dynamischer Höhe, Kollisions-/Grenzfällen, Vorschau-/Publikationsvergleich. Synthetische Fixtures ausdrücklich von echten HA-Karten unterscheiden. Reale HA-Abnahme erforderlich.

### Freigabekriterien
Automatische Anpassung ohne weitere Benutzeraktion, kein unnötiger Rahmenüberstand (max. 2 logische px Messtoleranz je Achse, ohne absichtliche Karteninnenabstände), keine abgeschnittenen konfigurierten Inhalte, keine unerwarteten Geometrieänderungen oder Überlappungen. Bei Platzmangel sichere Rückmeldung statt ungültiger Geometrie. Vollständige CI vor Testrelease; Live-Abnahme vor Abschluss AP12. Version erst nach bestandener CI anheben; Release-Tag ausschließlich auf finalen versionskonsistenten grünen Commit setzen. AP04/AP05/AP11 separat weiterführen.


### Ergänzender Gesamtarbeitsplan Alpha 13.9.84 – verbindlicher späterer Abgleich

AP12 hat Priorität 1 und integriert AP01, AP02 und AP10. Die folgenden eigenständigen Arbeitspakete bleiben Bestandteil der Gesamtplanung, auch wenn ein separates Zwischenrelease für AP12 erforderlich wird. Alle folgenden Checkboxen sind offen; keine Abnahme durch bloße Planung.

#### AP04 – Auswahl- und Referenzrahmen (Priorität 2)
- [x] Grüner Referenzrahmen dauerhaft sichtbar, blaue Rahmen für alle weiteren ausgewählten Karten.
- [x] Abwahl und erneute Auswahl beliebig wiederholbar; keine veralteten Rahmen.
- [x] Referenz bei Abwahl automatisch neu zuweisen; keine Referenz bei leerer Auswahl. Die am längsten ausgewählte Karte ist die Referenz. „Alle auswählen“ ergänzt fehlende Karten in Raumreihenfolge.
- [x] Rahmen bei Verschieben, Skalieren und Gruppenbewegung erhalten und synchronisieren.
- [x] Chromium-Regression mit wiederholter Mehrfachauswahl, Referenzwechsel und tatsächlicher sichtbarer Rahmenzeichnung.
- [ ] Live-Abnahme in Home Assistant.

#### AP05 – Automatische Anordnung und Verteilung (Priorität 3)
- [x] Horizontale und vertikale Anordnung sowie horizontale und vertikale Verteilung kollisionsfrei.
- [x] Nicht ausgewählte Karten und Navigation als stationäre Hindernisse berücksichtigen.
- [x] Gemeinsamen einstellbaren Abstand (insbesondere 0, 8 und 20 px) einhalten und Kartengrößen erhalten. Bei „Gleichmäßig verteilen“ gilt der Wert als Mindestabstand.
- [x] Gemischte Kartengrößen, wiederholte Ausführung, exakte gerundete Endgeometrie und Platzmangel prüfen; bei unmöglicher Anordnung keine Teiländerung.
- [x] Geometrie- und Chromium-Regression auf Basis der AP12-Rahmengeometrie.
- [ ] Praktische Home-Assistant-Abnahme.

#### AP11 – Originale HA-Seitenleistensteuerung auf iPhone (Priorität 4)
- [ ] Kompaktes Menüsymbol neben der Dashboardnavigation auf iPhone.
- [ ] Originale Home-Assistant-Seitenleiste ein-/ausblenden; HA-Benutzereinstellungen respektieren.
- [ ] Menüsymbol im Kioskmodus bzw. bei deaktivierter Seitenleiste ausblenden.
- [ ] Alle Navigationspositionen unterstützen; keine Überlappung mit Karten oder Raumnavigation.
- [ ] Browser-Regression und Live-Test auf iPhone; bestehende Desktop-/Fire-HD-Darstellung und HA-Bedienung erhalten.

#### AP09 – Sperrenentfernung (Regression)
- [ ] Keine Positions-/Größensperren oder Sperrdialoge erneut einführen; alte Attribute ohne Geometrieverlust bereinigen; wiederholtes Verschieben und Skalieren prüfen.

#### Abgleich vor Abschluss
- [ ] AP12 inklusive AP01/AP02/AP10 vollständig umgesetzt und live abgenommen.
- [ ] AP04, AP05 und AP11 separat umgesetzt und abgenommen.
- [ ] AP09 sowie AP03/AP06/AP07/AP08 und Einfüge-/Speicherregressionen bestanden.
- [ ] Vollständige CI, DE/EN Release Notes und Kurzbeschreibung; Release-Tag auf finalem versionskonsistentem grünen Commit. Zwischenrelease nicht als Gesamtabschluss werten.


### AP12 – verbindliche Architekturpräzisierung (29.11.2026)
- Keine kartentyp-, namens- oder herstellerspezifischen Sonderbehandlungen in Vermessung, Skalierung, Rahmenberechnung und Vorschau. Keine festen Ausgangsbreiten/-höhen je Kartentyp, keine typabhängigen Skalierungsgrenzen oder gespeicherten Sonder-Skalierungsbindungen.
- Alle Karten durch denselben render- und messwertbasierten Ablauf behandeln. Responsive oder dynamische Eigenschaften anhand des tatsächlichen Renderverhaltens erkennen, nicht anhand des Kartentyps. Originalkonfiguration und HA-Bedienung erhalten.
- Bestehende Sonderpfade gezielt entfernen oder durch generische Mechanismen ersetzen. Kartenregistrierung und originale Konfigurationseditoren sind davon nicht betroffen.
- Neue kompatible Custom Cards müssen ohne Änderung der Manager-Implementierung vermessen, skaliert und dargestellt werden können. Bei nicht messbaren oder inkompatiblen Karten generische Fehlerbehandlung statt typbezogener Workarounds.
- Zusätzliche Abnahme: unbekannte synthetische Custom Card mit verschachteltem Shadow DOM und dynamischer Höhe ohne Registrierung eines speziellen Fit-Pfades testen; anschließend reale neue Custom Card prüfen.

### AP12 – Entfernung interner Karten (Nutzerentscheidung)
- [ ] Die drei ursprünglich fest integrierten Kartenimplementierungen vollständig entfernen, einschließlich eigener Ressourcen, Registrierungen, verwaister Konfigurationszweige und Sonderlogiken. Bisherige Kompatibilitätsanforderung für diese internen Implementierungen entfällt. Installierte HA-Originalkarten bleiben unberührt; allgemeine Fehlerbehandlung für nicht verfügbare Karten. Vor Abschluss Referenzen und Tests bereinigen.

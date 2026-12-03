# Arbeitsauftrag 42 – Umsetzung und Prüfbilanz

**Stand der Prüfung:** 3. Dezember 2026

**Ausgangscommit:** `4ab90856382e6e968b468480bcca0353ec934740`

## Umsetzung

- Das vollständige Verzeichnis umfasst weiterhin alle 149 historischen Ortsdatensätze. Es ist standardmäßig alphabetisch sortiert und zeigt für jeden Eintrag eine eigene, stabile Verzeichnisnummer von 001 bis 149. Die technischen Orts-IDs blieben unverändert.
- Die sechs Standortklassen werden aus den vorhandenen Ortsangaben, Standortstatuswerten und Kartenobjekten ermittelt. Farben und verschiedene Symbole werden durch verständliche Statusnamen ergänzt. Statistikwerte werden aus dem aktuellen Datenbestand berechnet.
- Die historischen Ortsdaten selbst erhielten keine geschätzten Koordinaten. Drei zusätzliche Kartenpunkte verknüpfen die überlieferte Anschrift mit einem heutigen OSM-Adress- oder Gebäudeobjekt: Boberger Dorfkrug (Boberger Furtweg 1), Lauenburger Hof (Wentorfer Straße 3) und Florida (Am Bahnhof 1). Jeder Marker nennt ausdrücklich, dass die historische Gebäude- beziehungsweise Grundstückskontinuität nicht unabhängig belegt ist.
- Für bekannte Straßennamen ohne hinreichend bestimmten Einzelstandort wurden heutige OpenStreetMap-Straßengeometrien als gelbe Orientierungsabschnitte aufgenommen. Die Daten enthalten 94 Straßenabschnitte zu 38 gefundenen Straßennamen. 71 historische Ortsdatensätze ohne eigenen Kartenpunkt sind damit über einen Straßenbezug vertreten. Die Linie bezeichnet keine konkrete frühere Gaststätte oder Hausnummer.
- Wo weder ein passender Punkt noch eine hinreichend passende Straßenlinie vorliegt, bleibt der Eintrag als nummerierter Recherchehinweis im Verzeichnis. Es werden keine historischen Positionen aus bloßen Nachbarschaftshinweisen geschätzt.
- Vollständiges Verzeichnis, Liste ohne Kartenpunkt, gefilterte Ansichten für Standortfragen, fehlende Hausnummern und weiteren Recherchebedarf sowie Einzelartikel sind direkt verlinkt. Die Nummer bleibt in allen Ansichten gleich.
- Filter umfassen Stadtteil, Straße, Ortstyp, Standortgenauigkeit und strukturierte offene Recherchearten. Einzelartikel zeigen offene Fragen zu Standort, Namen, Betreibern, Betriebszeit, Einrichtungstyp, Veranstaltungen, Bildern, Dokumenten und gesellschaftlicher Bedeutung, sofern die bestehenden Datensatzangaben dafür einen Anhaltspunkt enthalten.
- Die bestehende Karten-Datenschutzeinwilligung bleibt in Kraft. Ohne Zustimmung werden keine externen Kartendaten geladen. Es wurde kein Übermittlungsformular und kein neuer Kontaktweg eingerichtet; die Beteiligungs- und Firestore-Funktionen bleiben gesperrt.

## Bestands- und Standortzahlen

| Prüfgröße | Vorher | Nachher |
| --- | ---: | ---: |
| Historische Ortsdatensätze | 149 | 149 |
| Quellen | 89 | 89 |
| Medienobjekte | 85 | 85 |
| Bildnummern | 88 | 88 |
| Karteneinträge einschließlich 2 Orientierungspunkten | 21 | 24 |
| Historische Ortsdatensätze mit eigenem Kartenpunkt | 19 | 22 |
| Ortsdatensätze zusätzlich über eine Straßenlinie dargestellt | 0 | 71 |
| Ortsdatensätze ohne Punkt und ohne passende Straßenlinie | 130 | 56 |

Die sechs Standortklassen sind gegenseitig ausschließende, aus den Datensätzen berechnete Kategorien. Sie sind nicht identisch mit der Zahl der Karteneinträge:

| Standortklasse | Anzahl |
| --- | ---: |
| Standort gut belegt | 19 |
| Anschrift bekannt | 16 |
| Straße bekannt | 63 |
| Ungefährer Bereich bekannt | 7 |
| Standortangaben widersprüchlich | 4 |
| Standort unbekannt | 40 |

Die 22 Orts-Kartenpunkte setzen sich aus 19 bereits vorhandenen, als „Standort gut belegt“ klassifizierten Punkten und drei zusätzlich gekennzeichneten Anschriftsbezügen zusammen. Die 71 Straßenlinien schließen diese Punkte aus. Insgesamt haben damit 93 verschiedene Ortsdatensätze entweder einen Kartenpunkt oder einen Straßenbezug. Die unveränderten zwei Orientierungspunkte sind in der Gesamtzahl 24 zusätzlich enthalten.

## Geografische Grundlage und Grenzen

Die Straßengeometrien stammen aus OpenStreetMap-/Nominatim-Abfragen innerhalb des Bezirksgebiets, abgerufen am 3. Dezember 2026. Sie zeigen den heutigen Straßenverlauf. Die Zuordnung einer Ortsangabe zu einem Straßennamen beruht auf den bestehenden historischen Datensatzangaben; sie ist keine neue unabhängige Archivbestätigung aller 149 Orte. Die einzelnen aktuellen OSM-Objekte sind mit ihren OSM-IDs in `frontend/lib/historical-street-reference-data.json` gespeichert und in den Karten-Popups verlinkt. Sichtbare Kartenattribution verweist auf OpenStreetMap-Mitwirkende und die Lizenzseite.

Für sechs angefragte Straßennamen lieferte die Suche innerhalb des festgelegten Gebiets keine nutzbare Straßenlinie: **Neue Straße, Brunnenstraße, Große Straße, Bergstraße, Serrahn und Frascatiplatz**. Die Schreibweise Holtenklinkerstraße wurde auf den gefundenen OSM-Namen „Holtenklinker Straße“ abgebildet. Zwei gefundene Straßennamen (Gojenbergsweg und Arnoldistieg) waren keinem Eintrag nach der verwendeten Straßenextraktion zugeordnet. Diese Sachverhalte sind keine Aussage, dass es die Straßen nicht gibt; die Linien wurden lediglich nicht automatisch übernommen.

Die Statuszahlen sind eine praktische Orientierung für Zeitzeugen, keine amtliche Vermessung oder systematische Einzelprüfung jedes archivalischen Nachweises. Insbesondere die Klassen „ungefähr“ und „widersprüchlich“ kennzeichnen Datensatzhinweise und sind nicht automatisch als Kartenpunkt umgesetzt. Historische Lage, früherer Eingang, Parzellengrenzen, Betriebszeiten und Betreiberfolgen bleiben bei offenen Datensätzen weiterhin Rechercheaufgaben.

## Qualitätssicherung

- Vollständige Projekttestsuite: **489 von 489 Tests bestanden**.
- Produktionsbuild: erfolgreich.
- Produktionsdateien: **284 Dateien** im Website-Wurzelverzeichnis bytegenau mit dem geprüften `dist`-Build abgeglichen.
- Buildhinweise: bestehende Meldungen über zwei zur Laufzeit aufgelöste CSS-Pfade und ein großes JavaScript-Bundle; der Build ist erfolgreich und die Hinweise sind keine Buildfehler.
- Der volle Browser-/Live-Check und die GitHub-Veröffentlichung werden nach erfolgreichem Build über PR und Pages-Deployment abgeschlossen; bis zur Bestätigung des Deployments gilt dieser Bericht nicht als Veröffentlichungsnachweis.

## Daten- und Funktionsschutz

Bestehende Orts-IDs, historische Texte, Quellen, Medienobjekte, Bildnummern und bisherige Orientierungspunkte blieben erhalten. Die drei neuen Anschriftsbezüge sind additive Kartenobjekte und verändern keine historischen Ortskoordinaten. Tourismuskarte, Audiotour Serrahn, bestehende Konten und Datenschutzfunktionen wurden nicht geändert. Die Firestore-Beteiligungssperre blieb unverändert.

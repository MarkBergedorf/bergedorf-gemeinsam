# Historische Karte der Begegnungsorte

Die Bezirksübersicht zeigt Standortzeichen und Gruppen mit Anzahl. Die vorhandene
Gruppierung fasst Punkte im Abstand von höchstens 38 Bildschirmpixeln zusammen.
Ab Zoomstufe 16 tragen getrennt sichtbare historische Standorte ihren Namen.
Einträge in einer Gruppe bleiben einzeln im Kartenfenster erreichbar. Anschriften
und Verzeichnisnummern stehen im Kartenfenster und im Verzeichnis.

Die Straßenebene der historischen Ortsdaten entfällt. Die normale OpenStreetMap-
Grundkarte bleibt als Orientierung bestehen. Ungefähre Standorte erscheinen nur
bei einem im Datenbestand hinterlegten Radius als gestrichelte Flächen. Unbestätigte
Adresshinweise ohne solchen Bereich sowie widersprüchliche Bezüge bleiben mit ihren
Nachweisen im Verzeichnis. Direktlinks zu diesen Orten führen weiterhin zur
Kartenansicht mit einem Hinweis und einem Link zum jeweiligen Einzelartikel. Die
Kartenstatistik zählt die tatsächlich angezeigten Einrichtungen.

## Außenansichten

Ab Zoomstufe 18 weist das Namensschild eines einzelnen Kartenpunkts auf sein
Außenfoto hin. Das Foto erscheint mit Herkunft und Beschreibung beim Öffnen.
Für die Auswahl wurden die vorhandenen Vorschaubilder und ihre redaktionellen
Zuordnungen geprüft.

| Einrichtung | Bild |
| --- | --- |
| Gasthof Zur Sonne | B003 |
| Zum Treppchen (Suhrhof 13) | B051 |
| Rastro | B057 |
| Eckermann / Zumsel | B072, spätere Außenansicht |
| Bahnhofsgaststätten | B086 |

Beim Laden gelten weiterhin Freigabestatus, Ortszuordnung und Quellenangaben des
Bildbestands. Außenansichten weiterer Orte können nach gesicherter Zuordnung in
die Auswahl aufgenommen werden. Eine Außenansicht ist kein zusätzlicher Beleg
für die Genauigkeit des Kartenstandorts. Alle Bilder bleiben über ihre bisherigen
Galerien aufrufbar.

## Prüfung

Der Produktionsbuild und alle 531 Projekttests waren erfolgreich. Chromium
prüfte die private lokale Produktionsvorschau bei 390, 768 und 1440 Pixeln:
Karteneinwilligung und Widerruf, Übersicht ohne Namensschilder, unveränderte
Nummernsuche, Verzeichnislink für unsichere Standorte, fehlende Straßen-Overlays,
Namensschild ab Zoomstufe 16 sowie Vorschau und Bildquelle von Rastro bei
stärkerem Zoom. Im automatisierten Test wurden Tile-Anfragen nach der Prüfung
der Einwilligung abgefangen; der externe Kacheldienst antwortete beim gesonderten
Abruf aus der Entwicklungsumgebung nicht innerhalb des Zeitlimits.

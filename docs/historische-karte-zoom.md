# Historische Karte der Begegnungsorte

Die Bezirksübersicht zeigt Standortzeichen und Gruppen mit Anzahl. Die vorhandene
Gruppierung fasst benachbarte historische Standorte im Abstand von höchstens 38
Bildschirmpixeln zusammen. Die beiden Orientierungspunkte werden separat angezeigt.

Ab Zoomstufe 16 tragen getrennt sichtbare historische Standorte einen einzeiligen
Kurznamen. Einzelzuordnungen leiten sich aus den vorhandenen Namen und belegten
Nutzungsphasen ab. Am Kartenrand konnten die vorherige flexible Breite und der
erlaubte Umbruch innerhalb eines Wortes den Ortsnamen auf einen Buchstaben pro
Zeile verengen. Die Beschriftung verwendet jetzt ihre natürliche Textbreite,
waagerechte Schreibrichtung und keinen Zeilenumbruch. Die Karte sucht neben und
oberhalb oder unterhalb des Markers nach einem freien Platz. Ist keiner frei,
bleibt der Marker bedienbar und der Name erscheint, sobald beim weiteren Zoomen
oder Verschieben Platz frei wird.

Klick, Berührung oder Tastatur öffnen die Standortinformationen in einem eigenen
Abschnitt unterhalb der Karte. Dort bleiben die vollständigen Namen, Nummern,
Anschriften, Standortbelege, offenen Fragen und Einzelartikel erreichbar.
„Schließen“ und Escape schließen den Abschnitt. Ein Kartendirektlink zentriert
weiterhin auf einen darstellbaren Ort. Laden, Zoomen, Verschieben und Überfahren
öffnen keine Standortdetails.

Die historische Straßenebene entfällt. Ungefähre Standorte erscheinen nur bei
einem im Datenbestand hinterlegten Radius als gestrichelte Flächen. Unbestätigte
Adresshinweise ohne solchen Bereich sowie widersprüchliche Bezüge bleiben mit
ihren Nachweisen im Verzeichnis. Die Kartenstatistik zählt die tatsächlich
angezeigten Einrichtungen.

## Außenansichten

Ab Zoomstufe 18 erscheint an einem einzeln beschrifteten Kartenpunkt mit
eindeutig zugeordneter Außenansicht ein kleines Bild. Die Bildquelle und der
Bildnachweis stehen in den Standortinformationen. Geprüfte Zuordnungen:

| Einrichtung | Bild |
| --- | --- |
| Gasthof Zur Sonne | B003 |
| Zum Treppchen (Suhrhof 13) | B051 |
| Rastro | B057 |
| Eckermann / Zumsel | B072, spätere Außenansicht |
| Bahnhofsgaststätten | B086 |

Die Auswahl nutzt die vorhandene Rechte- und Ortszuordnung. Eine Außenansicht
ist kein Nachweis zusätzlicher Standortgenauigkeit. Alle Bilder bleiben über
ihre bisherigen Galerien aufrufbar.

## Prüfung der Korrektur

Chromium hat die Ansichten bei 390, 768 und 1440 Pixeln gerendert. Die Prüfung
umfasste Gruppenzahlen, einen langen vollständigen Namen mit Kurzbeschriftung,
Einzeiligkeit im Bildschirm- und Drucklayout, das Rastro-Außenfoto ab Zoomstufe
18, Öffnen per Klick, Touch und Tastatur, Schließen mit Fokusrückgabe und den
unveränderten Link zum Einzelartikel. Die Standortdetails blieben bei
Direktaufruf, Mausüberfahrt, Zoom und Verschieben geschlossen. Die Kartenansichten
wurden visuell geprüft. Im automatisierten Test wurden externe Kacheln zur
reproduzierbaren Kontrolle abgefangen. Produktionsbuild, 531 Projekttests und
lokaler Integritätsabgleich der 284 im Manifest erfassten Dateien waren erfolgreich.

## Kreisflächen und Recherchefilter

Die Karte verwendet die gespeicherten WGS84-Koordinaten `lat` und `lon` als
Kreismittelpunkt. Die Begründung `basis` nennt den jeweiligen Bezug, etwa eine
heutige Adresse in Howe (Capeletti), das Bahnhofsumfeld (Klatsch) oder eine
Brücke im Billeabschnitt Marienburg. Gemeinsame Mittelpunkte und Radien werden
jeweils nur einmal gezeichnet.

Leaflet übernimmt den gespeicherten Wert `radius` direkt als Meterangabe. Die
34 Radius-Datensätze enthalten 35, 45, 50, 55, 65, 75, 90, 125, 155 oder 325 m.
Die Karte ermittelt die Radien weder beim Laden noch anhand des Zooms. Historische
Quellen und Erinnerungen können das Umfeld begründen. Die Radiuswerte dienen als
grafische Schätzwerte, ohne eine historisch vermessene Grenze oder gesicherte
Entfernung auszuweisen. Die Legende zeigt dafür einen gestrichelten Musterkreis.

Die 17 Recherchefilter bilden ein Raster mit einer Spalte auf Smartphones,
zwei Spalten auf Tablets und drei auf Desktop-Bildschirmen. Kleine native
Kontrollkästchen stehen links in vollständig anklickbaren Beschriftungen.
Auf Touchgeräten beträgt die Höhe dieser Fläche mindestens 44 CSS-Pixel.
Mehrfachauswahl und das gemeinsame Zurücksetzen aller Filter bleiben erhalten.

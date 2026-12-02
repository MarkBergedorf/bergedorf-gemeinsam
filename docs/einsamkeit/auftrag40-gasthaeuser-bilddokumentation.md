# Arbeitsauftrag 40 – Historische Gasthäuser, Hotels und Bilddokumentation

Stand der Umsetzung: 2. Dezember 2026

## Ergebnis

Die historischen Sachinformationen wurden in den bestehenden Datenbestand integriert. Es wurden keine historischen Fotografien rekonstruiert, keine nicht vorhandenen Bilddateien als vorhanden ausgegeben, keine Mediennummern vergeben und keine neuen Kartenpunkte angelegt.

Die lokal geprüfte Arbeitsbasis enthielt vor der Ergänzung 145 Ortsdatensätze, 72 Quellen, 85 Medienobjekte mit 88 Bildnummern sowie 21 Kartenpunkte. Danach enthält sie 147 Ortsdatensätze, 81 Quellen, weiterhin 85 Medienobjekte mit 88 Bildnummern und weiterhin 21 Kartenpunkte. Die zwei zusätzlichen Datensätze sind „Historisches Gasthaus Stadt Hamburg“ und der ausdrücklich unbestätigte Recherchehinweis „Hansa-Saal“.

## Ortsdatensätze und Änderungen

| ID | Änderung und Belegstatus |
| --- | --- |
| `stadt-luebeck` | Bestehende ID erhalten. Erste Erwähnung 1557, Vorderbau 1883 erneuert, Jugendheim ab 1919 und Abriss 1928 im Quellenfeld ergänzt. Die Herbergsüberlieferung für hochgestellte Reisende ist auf ältere Phasen begrenzt. Biergarten, Gaststube, Billardzimmer und Saal bleiben als Bildbeschreibungs-Hinweise gekennzeichnet. C./Carl Hess bleibt ungeprüft. Der Familienbericht ist ausdrücklich dem ursprünglichen Beitragsverfasser zugeordnet; dessen Name wurde nicht ergänzt und die Geschichte wird nicht Mark Petersen zugeschrieben. Keine Koordinate und kein Kartenpunkt. |
| `stadt-schwerin` | Bestehende ID erhalten. Bergedorfer Zeitung belegt den Gasthof spätestens 1889 sowie 1893 und 1896. Die Anzeige von 1889 führt Johannes Sievers im Zusammenhang mit dem Speiseangebot; 1893 wird Herr Ruth im Zusammenhang mit dem Gasthof genannt. Daraus werden keine sicheren Eigentumsrollen oder Betriebszeiten abgeleitet. Adresse und Gebäude auf der Ansichtskarte bleiben offen. |
| `vierlaender-hof` | Bestehende ID erhalten. Die im Auftrag beschriebene Ansichtskarte wird nur als Auftragshinweis dokumentiert; das Original fehlt. Lage, Hausnummer und Verhältnis zu Stadt Schwerin bleiben ungeklärt. |
| `stadt-schleswig` | Bestehende ID erhalten. Primärbeleg vom 12.08.1930 ergänzt: Gasthof Stadt Schleswig von Wilhelm Stock, Lohbrügge, Große Straße 27. Die abweichende Hinweisnummer 18 und die behauptete frühere Lage/Bezeichnung „Höhe Wittenburg“ bleiben offen, bis die Hausnummernfolge geklärt ist. |
| `stadt-petersburg` | Bestehende ID und Status als offener Recherchehinweis erhalten. Die Zeitung nennt 1889 ein Vereinslokal „St. Petersburg“; das belegt keinen eigenständigen Gasthof „Stadt Petersburg“. Die beiden Bezeichnungen werden nicht gleichgesetzt. |
| `stadt-hamburg` | Neuer, separat abgegrenzter historischer Datensatz aus offiziellen Hamburger Quellen: Ursprünge um 1550, gegenüber St. Petri und Pauli; 1959 renoviert und leicht versetzt neu aufgebaut; Denkmalliste Sachsentor 2. Mit `blockhaus` verknüpft, aber ausdrücklich ohne Behauptung einer Identität oder Betriebskontinuität. Keine neue Koordinate. |
| `hansa-saal` | Neuer, unbestätigter Recherchehinweis ausschließlich aus der im Auftrag beschriebenen, hier nicht vorliegenden Ansichtskarte. Kein bestätigter Betrieb, Standort, Zeitraum oder Zusammenhang mit den benachbarten Gaststätten. Keine Koordinate oder Mediennummer. |
| `blockhaus` | Bestehender Datensatz und Medienzuordnung erhalten; rein erläuternde Beziehung zum neuen `stadt-hamburg` ergänzt, da beide Datensätze Sachsentor 2 nennen. Identität bleibt unbelegt. |

Die bestehenden Orts-IDs, Quellen, Medienobjekte, Bildnummern und Kartenpunkte wurden nicht umnummeriert oder gelöscht. Die vorhandenen Zuordnungen B082–B085 zu `anker` wurden nicht verändert.

## Quellenbestand

Neun Quellenobjekte wurden ergänzt:

1. SUB Hamburg, Bergedorf Blog: Hotel „Stadt Lübeck“ im Kriegsjahr 1915.
2. Auftraggeber-Hinweise zu den 13 beschriebenen Bildmotiven, ausdrücklich ohne Originaldateien oder Rechtefreigabe.
3. Persönliche Familienerinnerung des ursprünglichen Beitragsverfassers zum Haus Stadt Lübeck, ausdrücklich nicht unabhängig bestätigt.
4. Bergedorfer Zeitung vom 31.08.1889: Gasthof Stadt Schwerin, Speiseangebot und Johannes Sievers.
5. Bergedorfer Zeitung vom 02.05.1893: Amateur-Reitbahn auf dem Platz des Gasthofs; Wirtsbezug zu Herrn Ruth.
6. Bergedorfer Zeitung vom 08.12.1896: Stadt Schwerin, Austernangebot und Gastspielhinweis.
7. Bergedorfer Zeitung vom 12.08.1930: Stadt Schleswig von Wilhelm Stock, Große Straße 27.
8. Freie und Hansestadt Hamburg, Bezirksamt Bergedorf: Rundgang, Stadt Hamburg, Ursprung um 1550 und Wiederaufbau 1959.
9. Freie und Hansestadt Hamburg, Denkmalliste Bergedorf: Gasthaus, Sachsentor 2, Datierungen 1550, 1650 und 1958/1959.

Die Einträge verweisen in `historical-sources-4.json` auf die URLs und Fundstellen. Die jeweilige Aussagegrenze und Bildrechtslage ist beim Quellenobjekt notiert.

## Bildinventar und Rechte

Im Website-Repository wurden 176 Dateien unter `frontend/public/assets/historical` gezählt, darunter die vorhandenen veröffentlichten Medien und ihre Vorschaudateien. Es fand sich dort keine passende Bilddatei zu den 13 in diesem Auftrag beschriebenen Motiven; P38/P42–P59 liegen laut bestehendem Ortsvermerk ebenfalls nicht als freigegebene Website-Dateien vor. Das separate frühere 60-Dateien-Inventar ist in dieser Arbeitsbasis nicht enthalten. Daher kann nicht seriös behauptet werden, welche konkreten Dateien aus jener Liste fehlen; diese Liste muss für einen 1:1-Abgleich erneut bereitgestellt werden.

| Nr. | Übermitteltes Motiv | Zuordnung / nächster Prüfschritt |
| --- | --- | --- |
| 1 | Mehrbildkarte mit Hotel, Garten und Saal | Stadt Lübeck; Original und Rechteklärung anfordern; Garten/Saal-Ausschnitte als Varianten desselben Kartenmotivs verknüpfen. |
| 2 | Kolorierte Straßenansicht, Hotel rechts | Stadt Lübeck / Stadtentwicklung; Original zur Gebäudezuordnung prüfen. |
| 3 | Randfassung derselben kolorierten Ansicht | Als Variante von Motiv 2 behandeln, keine zweite Bildnummer ohne separates Originalmotiv. |
| 4 | Schwarz-Weiß-/Sepia-Straßenansicht, Hotel links | Stadt Lübeck und Nachbarbebauung; Original zur Zuordnung anfordern. |
| 5 | Hotelansicht hinter einem Geländer | Stadt Lübeck; möglicher Grabenbezug gesondert anhand Plan und Original prüfen. |
| 6 | Kolorierte erhöhte Innenstadtansicht | Stadtentwicklung; einzelne Gebäude derzeit nicht identifizieren. |
| 7 | Aufnahme „Am Blickgraben“ | Blickgraben als eigenes Motiv; keine genaue Gebäudeverortung. |
| 8 | Ansichtskarte „Der alte Stadtgraben“ | Stadtgraben als eigenständiges Thema; genaue Lage offen. |
| 9 | Historischer Stadtplan mit Gebäuden und Wasserflächen | Recherchegrundlage für Straßen, Parzellen und Wasserläufe; Karte/Legende und Nutzungsrechte prüfen. |
| 10 | Umzug 1910 in der Alten Holstenstraße | Straßen- und Stadtgeschichte; Hotel im Hintergrund nur zuordnen, falls am Original sicher erkennbar. |
| 11 | Innenraum mit Theke und Tischen | Vorgeschlagene Zuordnung Gaststube/Billardzimmer; Original benötigt. |
| 12 | Gartenaufnahme mit Bäumen und Tischen | Vorgeschlagene Zuordnung Biergarten; mit Teilmotiv der Mehrbildkarte abgleichen. |
| 13 | Festlich gedeckte lange Tafel | Vorgeschlagene Zuordnung Saal; mit Teilmotiv der Mehrbildkarte abgleichen. |

Die Karte „Bergedorf – Brink-Brunnenstrasse“ zu Stadt Schwerin, Vierländer Hof und Hansa-Saal liegt ebenfalls nicht als Datei im Repository vor. Sie wurde weder als Medienobjekt noch unter einer neuen Bildnummer angelegt. Alle bereits vorhandenen 85 Medienobjekte, 88 Bildnummern, Credits, Bildvarianten und öffentlichen Dateien bleiben unverändert. Keine neuen Kartenpunkte, da die konkreten historischen Gebäude auf der Bildbeschreibung allein nicht sicher verortbar sind.

Die aktuell 176 Dateien im Medienordner sind nicht mit 176 eigenständigen Bildmotiven gleichzusetzen: Es sind reguläre öffentliche Medienobjekte mit Vorschaudateien. Ein RH-Cards-Quellenvermerk wird erst einem konkreten Bildobjekt zugeordnet, wenn das Originalmotiv vorhanden und identifiziert ist.

## Offene Punkte

- Originale der beschriebenen Karten, Fotografien und des 60-Dateien-Inventars zur Gegenprüfung und Rechteprüfung bereitstellen.
- Betreiber C./Carl Hess, Stadt Lübeck: Namensschreibweise und Betriebsphasen anhand Adressbüchern oder Originalanzeigen prüfen.
- Stadt Lübeck: genaue Parzelle und Gebäudezuordnung anhand historischen Plans verifizieren; Blickgrabenmotive eigenständig behandeln.
- Stadt Schwerin: Hausnummer, Brink-/Brunnenstraßenlage, Betreiberrollen und Gebäudezuordnung der Ansichtskarte recherchieren.
- Stadt Schleswig: Große Straße 27 gegenüber Hinweis Nr. 18 und „Höhe Wittenburg“ anhand historischer Hausnummern- und Adressbuchfolgen auflösen.
- Stadt Petersburg: eigenständigen Gasthof mit eigenem zeitgenössischen Beleg nachweisen; Vereinslokal „St. Petersburg“ genügt dafür nicht.
- Stadt Hamburg / Blockhaus: gleiche Sachsentor-Adresse klären, ohne bis dahin Identität oder Betriebsfortsetzung zu behaupten.
- Für sämtliche nicht vorliegenden Motive Bildquelle, Copyright/Urheber, Weiterverwendungsrecht, Wasserzeichen und gegebenenfalls RH-Cards-Vermerk individuell prüfen.

## Prüfungen und Veröffentlichung

Für diesen Auftrag sind dedizierte Datensatz- und Quellenkonsistenztests sowie die vollständige Projekttestsuite und der Produktionsbuild auszuführen. Bild-, Karten- und Browserdarstellung kann erst auf der veränderten Version abschließend geprüft werden. Der Auftrag ist erst nach Merge, erfolgreichem GitHub-Pages-Deployment und Kontrolle der veröffentlichten Einträge abgeschlossen.

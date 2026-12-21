# Arbeitsauftrag 67.4 – Bestandsaufnahme und Abnahme

| Öffentlicher Bereich | Quellen und Datenfelder | Prüfstand |
| --- | --- | --- |
| Startseite und Themen | Navigation, Kartenübersicht, Beschreibung, Entdeckungen, Meldungen und Vorschauen | Statische Einstiege vorhanden. Redaktionelle Laufzeitmeldungen und alle Vorschaudetails abzugleichen. |
| Geschichte | Ortslexikon, historische Artikel, Namen, Datierungen, Quellen, Kartendaten, Erinnerungen, Fotos | Statische Artikel und lokale GeoJSON-Dateien vorhanden. Restliche Bildunterschriften und fachliche Hinweise pro Detailansicht abzugleichen. Freigabestatus der Medien bleibt verbindlich. |
| Historische Begegnungsorte | Register, Betriebsphasen, Standorte, Unsicherheiten, Buch- und Bildnachweise, Kartenlegende | Register und Phasen vorhanden. Bildnachweise und Aufklappinformationen feldweise abzugleichen. |
| Tourismus und Wochenmärkte | Kategorien, Orte, Märkte, Öffnungs- und Sonderzeiten, Routen, Stationen, Geometrien und Quellen | Statische Orte und Originalgeometrien vorhanden. Dynamische Zeit- und Routenanzeigen abzugleichen. |
| Verzeichnis und Organisationen | Name, Ort, Anschrift, Kategorie, Leistungen, Zugänglichkeit, Quellen und Karteneinordnung | Freigegebener statischer Katalog vorhanden. Öffentliche Laufzeitdatensätze und Anzeige zusätzlicher Felder abzugleichen. |
| Einsamkeit | Fachartikel, Stadtteiltexte, Beratungsangebote, Projekte, Veranstaltungen und Quellen | Redaktioneller Katalog und HTML-Angebotslisten vorhanden. Projekt-, Kontext- und Quellenfelder weiter abzugleichen. |
| Veranstaltungen | Termin, Veranstaltungsort, Preis, Anmeldung, Status und Nachweise | Statischer Katalog vorhanden. Öffentliche dynamische Einträge und Statusgrenzen abzugleichen. |
| Politik und Begegnungsstättenkonzept | Themen, Erläuterungen, Beschlüsse, Ergänzungen, Quellen und Tabellen | Statische Einstiege vorhanden. Eigenständig in Komponenten formulierte Texte, Beispiele und Tabellen abzugleichen. |
| Nachrichten und Beiträge | Redaktionelle Meldungen, Originalquellen, externe Medienverweise, freigegebene Beiträge | Medienlinks vorhanden. Öffentliche redaktionelle Laufzeitinhalte sind zu inventarisieren und von Beiträgen anderer Nutzer zu unterscheiden. |
| Mietratgeber | 51 Kapitel, Tabellen, Richtwerte, Prüfumfang und 38 Quellen | Kapitel und Kapitelquellen automatisch geprüft. Separat im UI redigierte Erläuterungen abzugleichen. |
| Rente und Vermögen | Jahreswerte, DRV-Abgrenzungen, Modellrechnung, Bevölkerung, Vermögensverteilung, Abgabe, Stellungnahme, Quellen | Jahresreihen und Rechner aus gemeinsamen Daten. Zusätzliche Tabellen und Quellen werden in diesem Auftrag angeglichen. Schlusstest gegen interaktive Fachtexte offen. |
| Über die Plattform, Unterstützung und öffentliche Hilfetexte | Projektinformationen, Finanzierung, Nachweise, FAQ und Bedienhinweise | Ausdrücklich veröffentlichte redaktionelle Felder gegen HTML abzugleichen. Kontakt, Rechtstexte und private Unterlagen unterliegen den bisherigen Freigabegrenzen. |
| Weitere Bezirke | Freigegebene redaktionelle Bezirksbeschreibungen, Übersichten und gegebenenfalls Nachrichten | Sichtbarkeit und Inhalt pro aktivem Bezirk abzugleichen. |

Die Liste ist eine Arbeitsgrundlage auf Ebene der Bereiche. Ein vollständiger Nachweis jedes Feldes und jedes öffentlich redaktionellen Laufzeitdatensatzes steht noch aus. Geschützte Inhalte werden nicht in die statische Ausgabe übernommen. Die Prüfungen für Karten, Kapitel und Kapitelquellen bleiben bestehen.

## Geprüfte Ergänzung

Die sechs bisher direkt in der React-Ansicht gepflegten Renten- und Vermögenstabellen, die berechnete Tabelle der steuerpflichtigen Bemessungsgrundlage, die DRV-Begriffsdefinitionen sowie die statischen Erläuterungsabsätze der betreffenden Rententhemen sind jetzt in der interaktiven und statischen Ausgabe aus derselben Datenquelle verfügbar. Die Rentenquellen sind aus der gemeinsamen Quellensammlung in den jeweiligen statischen Themen verlinkt. Der Build prüft für den betroffenen Datenbestand Tabellentitel, Tabellenzellen, Text und Quellenlinks im tatsächlich erzeugten HTML.

Diese Prüfung sichert den erfassten Rentenbestand. Sie umfasst noch keine sichere, vollständige Übernahme aller redaktionellen Laufzeitdatensätze oder aller getrennt im React-Quelltext gepflegten Inhalte der übrigen Bereiche. Deshalb bleibt der Gesamtauftrag offen.

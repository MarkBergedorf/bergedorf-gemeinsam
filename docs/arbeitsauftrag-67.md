# Arbeitsauftrag 67 – Auffindbarkeit der Bürgerplattform

## Ausgangslage

Die bisherige App und ihre 826 Teilen-Adressen tragen ein ausdrückliches `noindex`. Teilen-Adressen lieferten eine Kurzbeschreibung und leiteten per JavaScript zur interaktiven Ansicht weiter. Die App verwendet Fragment-Routen. Der Fragmentteil ist für HTTP-Server nicht sichtbar.

## Stand dieses Entwurfs

- Die öffentlich freigegebenen Redaktionseinträge der bestehenden Teilen-Auswahl erhalten direkt lesbaren HTML-Text auf denselben Pfaden. Die interaktive Ansicht bleibt über einen regulären Link erreichbar.
- Das HTML-Verzeichnis, sein öffentliches JSON-Register und die XML-Sitemap werden beim Build aus derselben Freigabeliste erzeugt. Kartenvarianten mit einem identifizierbaren gleichlautenden Detailartikel erhalten dessen kanonischen Verweis und bleiben aus der Sitemap ausgeschlossen.
- JSON-LD beschreibt Webseiten und, soweit aus den verwendeten redaktionellen Daten belegt, Orte, Märkte und Veranstaltungen. Unbestätigte historische Standortkoordinaten, öffentliche oder private Benutzerprofile sowie gesperrte historische Fotos werden durch diese Aufbereitung nicht hinzugefügt.
- Die App-Hülle und der 404-Einstieg behalten ihre bestehende Indexierungssperre. Der JS-freie Einstieg verlinkt auf das statische Verzeichnis. QR-Code, Sharing-Vorschauen und interaktive Adressen werden beibehalten.
- Die HTML-Texte verwenden den vorhandenen redaktionellen Teilen-Katalog. Einen vollständigen feldweisen Abgleich mit sämtlichen UI-Ansichten, Karten, Rechnerhilfen, Tabellen und Quellenapparaten ersetzt dieser Katalog noch nicht. Die Sitemap erfasst den belegten Umfang des Katalogs.

## Betreiberumgebung und Sichtbarkeit

Die Website liegt unter `/bergedorf-gemeinsam/`. Eine für diesen Host wirksame robots.txt müsste unter `https://markbergedorf.github.io/robots.txt` ausgeliefert werden. Der Abruf ergab im Ausgangsstand eine GitHub-Pages-Fehlerseite. Eine Datei im Projekt-Unterverzeichnis wäre kein Ersatz. Dieser Pull Request verändert keine hostweiten Freigaben. Suchcrawler und Trainingscrawler sind getrennt zu behandeln. Die Veröffentlichung öffentlicher HTML-Daten ist eine Suchmaßnahme und erteilt keine Trainingslizenz.

Eine URL-Präfix-Property für das Projekt und die spätere Sitemap-Einreichung sind in Google Search Console und Bing Webmaster Tools zu prüfen. Kontoeinstellungen und Website-Verifizierung konnten durch die öffentliche Prüfung nicht bestätigt werden. IndexNow setzt einen zugeordneten Schlüssel und eine gültige Schlüsseldatei voraus. Es wird hier kein Schlüssel erzeugt und keine URL an einen Dienst gesendet. Das HTML-Verzeichnis und die Sitemap sind die standardisierten Einstiegspunkte. Das ergänzende JSON ist ein maschinenlesbares Projektformat. Ein weiteres unstandardisiertes `llms.txt` wird für diesen Entwurf nicht benötigt.

## Technischer Prüfstand

Der Entwurf erzeugt 826 statische Teilen-Seiten. 654 kanonische Beiträge und der Verzeichniseinstieg stehen in der Sitemap. Der lokale Produktionsbuild verifizierte 4.259 Dateien. Chromium prüfte die interaktiven Teilen-Funktionen bei 390, 768 und 1440 Pixeln und nach deaktiviertem JavaScript den Weg vom Verzeichnis zu „Die Reit“, einschließlich Geografie und Quellenlink.

Vor Veröffentlichung lieferten zehn HTTP-Proben mit Browser- und Suchcrawler-Kennungen für „Die Reit“ dieselbe Bytelänge und Status 200. Das setzt keine echte Crawler-Identität voraus und belegt weder Anbieter-Crawls noch Indexierung. Die sieben Suchproben lieferten in den jeweils angezeigten Treffern keine Adresse der Bürgerplattform. Eine Sichtbarkeitsprüfung nach Veröffentlichung und einer erneuten Verarbeitung durch die Anbieter steht aus.

Vor der Veröffentlichungsfreigabe sind die Vollständigkeit des statischen Katalogs und die nötigen hostweiten Regeln für die selektive Steuerung von Such- und Trainingscrawlern zu klären. Der Projektentwurf allein kann keine hostweiten Trainingssperren garantieren.

## Prüfplan und Quellen

- Automatisiert sind Sitemap-Eindeutigkeit, kanonische Ziele, statischer Inhalt und Metadaten jeder redaktionellen Seite sowie die Sperre von App-Hülle und Fehlerseite zu prüfen.
- Der Produktionsbuild verifiziert lokale Verweise und Dateiprüfsummen. Eine öffentliche Nachkontrolle und die Beobachtung der Suchergebnisse folgen erst nach Veröffentlichungsfreigabe.
- Suchproben für Wiesnerring, historische Kneipen, Diskotheken, Die Reit, Wanderwege, Einsamkeitsangebote und Wochenmärkte prüfen tatsächliche Erwähnungen getrennt vom technischen Zugriff. Die Ranking- oder Zitierentscheidung liegt beim Suchanbieter.

[Google zum Indexierungsschutz](https://developers.google.com/search/docs/crawling-indexing/block-indexing) · [Geltungsbereich der robots.txt](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec) · [OpenAI zu Such- und Trainingscrawlern](https://developers.openai.com/api/docs/bots) · [Google zur Sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## Fortsetzung 67.1 – Technischer Abruf

Die Redaktionstexte sind weiterhin ungekürzt aus dem freigegebenen Teilen-Katalog verfügbar. Ergänzende HTML-Ansichten verwenden direkt dieselben Datenquellen für historische Betriebsphasen und Quellen, Einrichtungen und Hilfsangebote, touristische Kartenlisten und Routenstationen, Veranstaltungstermine einschließlich Kosten sowie Miet- und Rententabellen. Der Rentenrechner gibt alle angebotenen Laufzeiten mit Jahres- und Monatswerten aus. Der Mietratgeber stellt seine 51 Abschnitte im HTML bereit. Links zur interaktiven Ansicht bleiben erhalten.

Öffentliche Kartenvarianten verwenden `index, follow` und einen Canonical-Verweis. Ihre tatsächliche Indexierung steht hier nicht zur Prüfung. App-Hülle und Fehlerseite bleiben außerhalb der Indexfreigabe. Private Daten werden bei der Erzeugung nicht aus Laufzeit- oder Benutzerdokumenten geladen. Die Erweiterung fügt keine gesperrten Fotos hinzu.

Die Hostwurzel `https://markbergedorf.github.io/robots.txt` lieferte HTTP 404. Es wurde deshalb keine wirksame Sperre an dieser Stelle nachgewiesen. Dieser Projekt-PR liefert keine hostweite robots.txt. Registrierung, Übermittlungen und Suchergebnisprüfungen sind nicht Bestandteil der Fortsetzung.

Offen bleibt ein nachweisbarer vollständiger Abgleich sämtlicher redaktioneller Felder mit ihren interaktiven Ansichten. Dazu zählen insbesondere weitere Fachtexte, im UI separat angelegte Tabellen, vollständige geografische Routengeometrien und einzelne Aufklappinformationen. Die Ergänzungen sind geprüfte Teilabdeckung und noch keine technische Gesamtabnahme nach 67.1.

## Fortsetzung 67.2

Alle Kapitel des Hamburger Mietratgebers sind aus derselben Datenquelle wie die interaktive Ansicht als einzeln adressierbare HTML-Seiten verfügbar. Das Inhaltsverzeichnis verlinkt sie direkt. Der Teilen-Katalog der interaktiven Ansicht bleibt unverändert. Das redaktionelle HTML-Verzeichnis verlinkt alle acht vorhandenen GeoJSON-Dateien direkt. Der Build kopiert die Originaldateien einschließlich der Koordinaten und Eigenschaften bytegetreu. Ein Regressionstest vergleicht den veröffentlichten Dateibestand mit den Dateien der interaktiven Ansicht und prüft jeden Kapitelpfad.

Die neue Prüfung deckt Kapitel und lokale GeoJSON-Dateien vollständig ab. Sie ersetzt keinen feldweisen Abgleich sämtlicher öffentlicher Inhalte. Insbesondere separat im JSX redigierte Fachtexte, dynamisch bezogene öffentliche Inhalte und Informationen innerhalb individueller UI-Zustände sind noch nicht vollständig inventarisiert und gegen HTML-Äquivalente geprüft. Gesamtvollständigkeit ist daher weiterhin offen. Der Entwurf ist noch nicht zur Veröffentlichungsfreigabe vorgesehen.

## Fortsetzung 67.3 – Kapitelquellen und Medienverweise

Alle 51 Mietratgeberkapitel beziehen ihre ergänzenden Rechtsquellen nun aus derselben Zuordnungsfunktion wie die interaktive Ansicht. Das statische Quellenverzeichnis enthält alle 38 vorhandenen Einträge mit ihren redaktionellen Prüfvermerken. Der Produktionsbuild schlägt fehl, wenn ein zugewiesener Quellenlink im Kapitel oder ein Eintrag im statischen Quellenverzeichnis fehlt. Die regionale Medienübersicht verlinkt die veröffentlichten Medien aus demselben Katalog wie die interaktive Ansicht.

Der vollständige Nachweis für die Plattform bleibt offen. Besonders die in React-Komponenten redigierten Tabellen und Hinweise sowie alle aufklappbaren oder dynamisch eingeblendeten redaktionellen Inhalte benötigen einen weiteren Feldabgleich. Für Inhalte aus Laufzeitquellen ist eigens zu prüfen, welche Datensätze ausdrücklich redaktionell und öffentlich sind und wie sie ohne Einbeziehung nicht öffentlicher Daten statisch bereitgestellt werden können. Der PR bleibt bis zu diesem Abgleich Entwurf.

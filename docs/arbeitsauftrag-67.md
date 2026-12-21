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

## Prüfplan und Quellen

- Automatisiert sind Sitemap-Eindeutigkeit, kanonische Ziele, statischer Inhalt und Metadaten jeder redaktionellen Seite sowie die Sperre von App-Hülle und Fehlerseite zu prüfen.
- Der Produktionsbuild verifiziert lokale Verweise und Dateiprüfsummen. Eine öffentliche Nachkontrolle und die Beobachtung der Suchergebnisse folgen erst nach Veröffentlichungsfreigabe.
- Suchproben für Wiesnerring, historische Kneipen, Diskotheken, Die Reit, Wanderwege, Einsamkeitsangebote und Wochenmärkte prüfen tatsächliche Erwähnungen getrennt vom technischen Zugriff. Die Ranking- oder Zitierentscheidung liegt beim Suchanbieter.

[Google zum Indexierungsschutz](https://developers.google.com/search/docs/crawling-indexing/block-indexing) · [Geltungsbereich der robots.txt](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec) · [OpenAI zu Such- und Trainingscrawlern](https://developers.openai.com/api/docs/bots) · [Google zur Sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

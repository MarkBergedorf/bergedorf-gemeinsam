# Arbeitsauftrag 45.9 · Persönliche Plattform-Benachrichtigungen

Stand 9. Dezember 2026. Fortsetzung im [Pull-Request-Entwurf #126](https://github.com/MarkBergedorf/bergedorf-gemeinsam/pull/126). Die Auslieferungsreihenfolge und die vollständige angemeldete Prüfliste stehen im [Freigabeprotokoll 45.7](arbeitsauftrag-45-7.md).

## Status und Nachweise

- Der am 7. Dezember überprüfte produktive Firestore-Regeltext wurde nicht erneut veröffentlicht. Die aktuellen HTTP-Prüfungen lieferten 200 für das öffentliche Register und 403 für anonyme Einzel- und Listenabrufe privater Einstellungen sowie für einen anonymen Sperrvermerk-Abruf. Der vollständige Abgleich der produktiven Regelrevision und die kontofremde Regelsimulation sind in #126 für den 7. Dezember dokumentiert.
- Das am 7. Dezember angelegte bestätigte Testkonto und die dokumentierte zweite Anmeldung sind Vorarbeiten. Der produktive atomare Löschbatch, die produktive Wiederaufnahme nach Auth-Fehler und die anschließende Bereinigung nach realer Wartefrist wurden noch nicht nachgewiesen. Der App-Client mit dem Löschablauf ist weiterhin nicht veröffentlicht.
- Eine HTTP-Anfrage zur Kontoprüfung aus der Arbeitsumgebung erhielt HTTP 403 (ACCESS_DENIED). Die lokale Browserprobe erreichte keinen auswertbaren Auth-API-Status. Für die Abnahme fehlt damit in dieser Umgebung eine zugängliche private Testvorschau, die am Produktionsprojekt reguläre Tokens für das vorgesehene Testkonto ausstellen kann. Bestehende Regeln, Schlüsselbeschränkungen und Tarife dürfen dafür nicht abgeschwächt werden. Ein öffentlich erreichbarer Hosting-Vorschau-Link allein stellt keine private Abnahmeumgebung dar.
- Die Themenwahl prüft im Firestore-Transaktionslauf die beim Bearbeitungsbeginn sichtbare Auswahl. Eine andere Sitzung kann einen Widerruf oder eine inzwischen geänderte Auswahl nicht durch Speichern ihres alten Entwurfs überschreiben. Gelesen-Markierungen ändern die Vergleichsbasis der Themenwahl nicht. Der Benutzer kann nach erneuter Sichtung und gegebenenfalls frischer Einwilligung neu speichern.
- Mailjet bleibt zurückgestellt. Die Suche im Projektpostfach am 9. Dezember ergab keine Mailjet-Nachricht für den Suchzeitraum ab 7. Dezember. Die sechs Fragen, Versandgrenzen und Nachweiskriterien bleiben in [45.5](arbeitsauftrag-45-5.md) und [45.6](arbeitsauftrag-45-6.md) dokumentiert. Der Browser für die Registrierung wird nicht weiter bearbeitet. Die vorhandenen Versandkomponenten und die produktiven Schalter bleiben unverändert.

## Entwurf für das Verzeichnis von Verarbeitungstätigkeiten

| Feld | Vorgesehener Eintrag |
| --- | --- |
| Verantwortlicher | Mark Petersen, Bergedorf gemeinsam. Vollständige Kontaktangaben gemäß der öffentlichen Datenschutzerklärung. |
| Betroffene und Zweck | Bestätigte Plattformkonten mit ausdrücklicher Auswahl. Themenbezogene Mitteilungen und Lesestatus innerhalb der Plattform anzeigen. Beim Kontoende Wiederanlage gelöschter Daten durch bestehende Sessions verhindern. |
| Daten | Interne Firebase-UID, Auswahlmodus und Themen, Aktivierungszeiten, Einwilligungsversion, Status je Veröffentlichungskennung und Zeit der Aktualisierung. Sperrvermerk separat mit UID und nach Betreiberprüfung Zeitpunkt bestätigter Auth-Abwesenheit. Das öffentliche Register enthält redaktionelle Metadaten. |
| Rechtsgrundlagen | Für freiwillige Auswahl Art. 6 Abs. 1 Buchstabe a und, soweit aus der Auswahl politische Meinungen hervorgehen können, Art. 9 Abs. 2 Buchstabe a DSGVO. Einwilligung separat und jederzeit widerrufbar. Sperrvermerk nach dem in 45.7 dokumentierten Entwurf Art. 6 Abs. 1 Buchstabe c in Verbindung mit der Lösch- und Sicherheitspflicht. Die Einordnung ist vor öffentlicher Aktivierung als Betreiberentscheidung zu dokumentieren. |
| Empfänger und Orte | Firebase/Google für Auth und Firestore. Auth- und Firestore-Datenflüsse getrennt bewerten. Dokumentierter Firestore-Standort Frankfurt. Anwendbare Vertragsfassung, Drittlandübermittlungen und Garantien im internen Verzeichnis bestätigen. Die Newsletter-Anbieter erhalten keine Daten aus dieser Plattformfunktion. |
| Fristen | Themenwahl und Lesestatus bis Widerruf oder Kontolöschung. Benachrichtigungen erscheinen maximal 90 Tage, alte Lesestände werden beim Speichern bereinigt. Sperrvermerk bleibt bis zur nachweislichen Auth-Löschung und mindestens 65 Minuten ab erstes serverseitig bestätigtes Fehlen. Entfernung nach erneuter Prüfung im Betreiberlauf. |
| Maßnahmen | UID-gebundene Clientregeln, bestätigte Konten, vertrauliche Dokumente ohne Listenfreigabe, atomarer Löschbatch, geschützte Bereinigung, Versionsschlüssel im öffentlichen Register. Betreiberzugriffe und Protokollierung auf das erforderliche Minimum begrenzen. |

Rechtliche Quelle: [DSGVO, insbesondere Art. 7, 9, 17, 30 und 32](https://eur-lex.europa.eu/eli/reg/2016/679/).

## Betrieb und weitere Abnahme

Als Betreiberverfahren zur Freigabe vorgesehen: bestätigte Löschfälle unmittelbar mit dem lokalen Spark-Verfahren erfassen, die frühestmögliche Bereinigung terminieren und offene Fälle mindestens wöchentlich manuell kontrollieren. Für den Prüfnachweis Datum, Ergebnis und Bearbeitungsstatus festhalten. Keine UID oder Zugangsdaten in GitHub hinterlegen. Bei unvollständiger Löschung bleibt die Sperre erhalten. Außerhalb des normalen Ablaufs gelöschte Konten werden über die bestätigte UID nacherfasst. Eingesetzte Betreiberberechtigung, Zuständigkeit und Eintrag im privaten Verzeichnis sind vor der Aktivierung zu bestätigen.

Die produktive Abnahme benötigt zwei voneinander getrennte Clientsitzungen mit dem Testkonto, einen normalen Client-Token für den Löschbatch und Betreiberzugriff für den Nachweis der endgültigen Auth-Abwesenheit und Bereinigung. Für Inhaltsprüfungen nur bereits tatsächlich veröffentlichte Registereinträge und deren Direktlinks verwenden. Eine Produktionseinführung inklusive Merge, Auslieferung und SHA-256-Abgleich erfolgt erst nach dem produktiven Nachweis. Die Funktionsfreischaltung folgt nach bestandener angemeldeter Funktions- und Datenschutzprüfung.

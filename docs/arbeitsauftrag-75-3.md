# Arbeitsauftrag 75.3 – Einwilligungsnachweis für freiwillige Vorabkonten

Die Website fordert die getrennte, freiwillige Zustimmung bei der Passwortregistrierung und beim Bestätigen eines E-Mail-Links an. Beim Aufruf des Anmeldediensts selbst werden keine Einwilligungsnachweise erzeugt. Bestehende Konten haben bei fehlendem Nachweis den Status „nicht nachgewiesen“. Sie können im Kontobereich eine neue Zustimmung erteilen oder ihr Konto löschen. Passwörter, E-Mail-Adressen und IP-Adressen werden nicht in das Einwilligungsregister kopiert.

## Datensatz und Zugriffsrechte

- Der Pfad `accountConsentRecords/{uid}` führt Zweck, Textfassung, Ursprung und serverseitig bestimmten Zeitpunkt. Die erste Fassung steht in `frontend/lib/account-consent-notice.mjs`. Bestehende Fassungen müssen bei Änderungen unverändert erhalten werden.
- Ein Widerruf steht in einem eigenen, unveränderlichen Dokument. Die zuständige Person kann einen mitgeteilten Widerruf dokumentieren. Eine Zustimmung darf nur die betroffene Person schreiben.
- Berichtigungen sind fortlaufend nummerierte Vermerke mit je einem serverseitigen Zeitstempel. Frühere Einträge werden in Firestore gegen Änderung geprüft.
- Der Betreiberzugang unter „Mein Konto“ verlangt ein bestätigtes Auth-Konto mit dem Claim `accountConsentOperator` und getrennte serverseitige Einträge in `platformStaff/{uid}` und `accountConsentOperators/{uid}`. Eine normale Mitarbeiterrolle oder das technische Konto des öffentlichen Veröffentlichungsregisters genügen allein nicht.
- Benutzer können ihren Nachweis selbst lesen. Die Abfrage fremder Nachweise und die Listenabfrage bleiben dem berechtigten Betreiber vorbehalten.
- Mit der technischen Kontolöschsperre entfernt die Website den Einwilligungsnachweis, einen vorhandenen Widerruf und etwaige Berichtigungen in einem Firestore-Schreibvorgang. Erst nach dessen Bestätigung wird das Auth-Konto gelöscht. Scheitert die Auth-Löschung, bleibt der Wiederanlageschutz aktiv. Bestehende Konten lassen sich auch ohne Nachweis löschen.

## Veröffentlichungsreihenfolge

1. Programmstand und Firestore-Regeln vollständig mit Auth- und Firestore-Emulator prüfen.
2. Bestehende produktive Regeln sichern und mit der vollständigen neuen Regeldatei vergleichen. Die Regeldatei wird an der vorgesehenen Stelle in der Firebase-Konsole gemeinsam veröffentlicht.
3. Das berechtigte Betreiberkonto nur über Betreiberzugang zu Firebase provisionieren. Bestehende Claims des Kontos erhalten. Keine Zugangs- bzw. Nutzerdaten in GitHub hinterlegen. Ein aktives Gerät benötigt nach der Vergabe eine neue Anmeldung bzw. ein aktuelles Anmeldetoken.
4. Im vertrauenswürdigen Betreiberterminal kann der Zugang aus dem geprüften Quellstand und nach Installation der Projektabhängigkeiten mit `node scripts/account-consent-operator.mjs bergedorf-gemeinsam grant <UID> --confirm=<UID>` aus dem Verzeichnis `frontend` eingerichtet werden. Für die Abfrage steht `inspect <UID>` zur Verfügung. Beim Entzug mit `revoke <UID> --confirm=<UID>` beendet das Entfernen der Firestore-Rollenmarkierung den Zugriff auch bei einem noch vorhandenen Anmeldetoken. Das Skript ergänzt nur die Einwilligungsregisterberechtigung eines bereits bestätigten Mitarbeiters. Es gibt keine Möglichkeit zur Rollenvergabe aus der Browseroberfläche.
5. Zugriff als Betreiber, als gewöhnliches Konto und ohne Anmeldung nachweisen. Erst danach die öffentliche Website und den aktualisierten Datenschutzhinweis ausliefern und den tatsächlichen Beginn der Nachweisspeicherung festhalten.

Firebase Authentication und Firestore teilen keine Transaktion. Falls die Zustimmung nach angelegtem Konto wegen eines Schreibfehlers fehlt, bleibt der Nachweis als fehlend erkennbar. Das Konto kann die Einwilligung nach aktivem erneuten Klick erfassen oder gelöscht werden. Der ursprüngliche Zeitstempel wird niemals rückdatiert. Alte produktive Konten werden nicht verändert. Zusätzliche Funktionen führen ihre eigenen, vorab geprüften Einwilligungen.

Bei einer ausschließlich administrativen Auth-Löschung erkennt die bestehende Betreiberbereinigung mit `reconcile` noch vorhandene Nachweise und entfernt sie zusammen mit den übrigen löschbaren Kontodaten. Sie wendet weiterhin die technische Wartefrist der Löschsperre an. Das ist eine fallbezogene Bereinigung für eine bekannte UID. Eine automatische Auswertung fälliger Fälle anhand eines abschließend festgelegten Aufbewahrungskalenders ist im aktuellen Stand nicht vorgesehen.

## Ergänzung 75.3.2 – Textaktualisierung und Passwortschutz

Die neue Fassung `advance-account-v2` nennt den Verantwortlichen, die Datenarten, Google als eingesetzten Anmeldedienst, die Verarbeitung in den USA und die Folgen des Widerrufs. Die Version 1 bleibt für frühere Nachweise lesbar. Neue Nachweise unterscheiden Passwortregistrierung und E-Mail-Link. Die Datenschutzerklärung öffnet aus dem Einwilligungsblock in einem separaten Tab, sodass Eingaben im Formular erhalten bleiben.

Die direkte Passworteingabe im laufenden Kontobereich wird durch den Anforderungsweg für einen von Firebase versandten Sicherheitslink ersetzt. Nach Versand meldet die Oberfläche die aktuelle Sitzung ab. Die Eingabe neuer Zugangsdaten wird von Firebase verarbeitet. Das ist die kostenfreie vorgeschlagene Benutzerführung für das Ändern, erstmalige Einrichten und Wiederherstellen eines Passworts. Sie erzwingt keine globale doppelte Bestätigung in Firebase. Die offizielle Auth-Schnittstelle kennt Passwortänderung mit frischer Authentifizierung und kein Projektattribut, das den zusätzlichen E-Mail-Schritt für diese Operation fordert. Firestore-Regeln können diese Schnittstelle nicht steuern. Die verfügbaren Blocking Functions dokumentieren keine Sperre für den Passwortwechsel. Ein Passwortschutz mit beiden zwingenden Schritten ist deshalb vor einer wirksamen serverseitigen Lösung nicht als zugesichert zu veröffentlichen.

- [Firebase Authentication – Nutzerverwaltung](https://firebase.google.com/docs/auth/web/manage-users)
- [Google Cloud Identity Platform – Auth-Schnittstelle](https://docs.cloud.google.com/identity-platform/docs/use-rest-api#change_password)
- [Firebase Authentication – E-Mail-Aktionen](https://firebase.google.com/docs/auth/custom-email-handler?hl=de)
- [Firebase Authentication – Blocking Functions](https://firebase.google.com/docs/auth/extend-with-blocking-functions)

Die produktive Betreiberrolle, die überarbeitete Regeldatei und die projektbezogenen Drittlandnachweise sind gesondert zu prüfen. Aus der Veröffentlichung der vorherigen Regelversion folgt keine Freigabe der Version 2. Die bestehende öffentliche Sammlung bleibt erhalten.

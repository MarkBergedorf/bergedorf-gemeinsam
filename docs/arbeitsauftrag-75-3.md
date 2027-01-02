# Arbeitsauftrag 75.3 – Einwilligungsnachweis für freiwillige Vorabkonten

Die Website fordert die getrennte, freiwillige Zustimmung bei der Passwortregistrierung und beim Bestätigen eines E-Mail-Links an. Beim Aufruf des Anmeldediensts selbst werden keine Einwilligungsnachweise erzeugt. Bestehende Konten haben bei fehlendem Nachweis den Status „nicht nachgewiesen“. Sie können im Kontobereich eine neue Zustimmung erteilen oder ihr Konto löschen. Passwörter, E-Mail-Adressen und IP-Adressen werden nicht in das Einwilligungsregister kopiert.

## Datensatz und Zugriffsrechte

- Der Pfad `accountConsentRecords/{uid}` führt Zweck, Textfassung, Ursprung und serverseitig bestimmten Zeitpunkt. Die erste Fassung steht in `frontend/lib/account-consent-notice.mjs`. Bestehende Fassungen müssen bei Änderungen unverändert erhalten werden.
- Ein Widerruf steht in einem eigenen, unveränderlichen Dokument. Die zuständige Person kann einen mitgeteilten Widerruf dokumentieren. Eine Zustimmung darf nur die betroffene Person schreiben.
- Berichtigungen sind fortlaufend nummerierte Vermerke mit je einem serverseitigen Zeitstempel. Frühere Einträge werden in Firestore gegen Änderung geprüft.
- Der Betreiberzugang unter „Mein Konto“ verlangt ein bestätigtes Auth-Konto mit dem Claim `accountConsentOperator` und einen serverseitig provisionierten Eintrag in `platformStaff/{uid}`. Eine normale Mitarbeiterrolle oder das technische Konto des öffentlichen Veröffentlichungsregisters genügen allein nicht.
- Benutzer können ihren Nachweis selbst lesen. Die Abfrage fremder Nachweise und die Listenabfrage bleiben dem berechtigten Betreiber vorbehalten.
- Mit der technischen Kontolöschsperre entfernt die Website den Einwilligungsnachweis, einen vorhandenen Widerruf und etwaige Berichtigungen in einem Firestore-Schreibvorgang. Erst nach dessen Bestätigung wird das Auth-Konto gelöscht. Scheitert die Auth-Löschung, bleibt der Wiederanlageschutz aktiv. Bestehende Konten lassen sich auch ohne Nachweis löschen.

## Veröffentlichungsreihenfolge

1. Programmstand und Firestore-Regeln vollständig mit Auth- und Firestore-Emulator prüfen.
2. Bestehende produktive Regeln sichern und mit der vollständigen neuen Regeldatei vergleichen. Die Regeldatei wird an der vorgesehenen Stelle in der Firebase-Konsole gemeinsam veröffentlicht.
3. Das berechtigte Betreiberkonto nur über Betreiberzugang zu Firebase provisionieren. Bestehende Claims des Kontos erhalten. Keine Zugangs- bzw. Nutzerdaten in GitHub hinterlegen. Ein aktives Gerät benötigt nach der Vergabe eine neue Anmeldung bzw. ein aktuelles Anmeldetoken.
4. Zugriff als Betreiber, als gewöhnliches Konto und ohne Anmeldung nachweisen. Erst danach die öffentliche Website und den aktualisierten Datenschutzhinweis ausliefern und den tatsächlichen Beginn der Nachweisspeicherung festhalten.

Firebase Authentication und Firestore teilen keine Transaktion. Falls die Zustimmung nach angelegtem Konto wegen eines Schreibfehlers fehlt, bleibt der Nachweis als fehlend erkennbar. Das Konto kann die Einwilligung nach aktivem erneuten Klick erfassen oder gelöscht werden. Der ursprüngliche Zeitstempel wird niemals rückdatiert. Alte produktive Konten werden nicht verändert. Zusätzliche Funktionen führen ihre eigenen, vorab geprüften Einwilligungen.

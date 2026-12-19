# Arbeitsauftrag 45.6 · Kontolöschung und Betriebsfreigabe

Der [Prüf- und Betreiberbericht 45.5](arbeitsauftrag-45-5.md) bleibt die Grundlage für Mailjet und den Befund zum produktiven Veröffentlichungsregister. Diese Ergänzung bereitet die Freischaltung vor. Sie ändert keine produktiven Firebase-Regeln, Tarife oder Schalter.

## Kontolöschung unter Firebase Spark

Die Kontolöschung schreibt einen Sperrvermerk und löscht in demselben atomaren Firestore-Batch das zugehörige Dokument mit Themen, Einwilligungsstand und Lesestatus. Der Vermerk enthält nur `locked: true` am Pfad `notificationDeletionLocks/{uid}`. Eine UID kann nur den eigenen Vermerk setzen. Die Regeln erlauben den Batch nur, wenn nach der Transaktion kein persönliches Benachrichtigungsdokument vorhanden ist. Neuanlage und Änderung dieses Dokuments setzen voraus, dass nach der Transaktion kein Vermerk existiert. Clientseitiges Lesen, Entsperren, Löschen oder Erweitern des Vermerks ist gesperrt.

Erst nach erfolgreichem Firestore-Commit löscht der Client das Auth-Konto. Falls die Anmeldung dafür zu alt ist oder die Verbindung ausfällt, bleiben die Einstellungen gelöscht und Schreibzugriffe des Kontos blockiert. Erneute Anmeldung und derselbe Löschaufruf wiederholen den Batch mit demselben Ergebnis. Auch wenn der Client den erfolgreichen Firestore-Commit nicht angezeigt bekam, kann er den Batch wiederholen. Schlägt der Firestore-Batch fehl, wird Auth nicht gelöscht. Beim gewöhnlichen Widerruf entfällt nur das persönliche Dokument. Eine spätere erneute Einwilligung bleibt möglich.

Firestore-Regelzugriffe zählen zum Spark-Kontingent. Es werden weder Cloud Functions noch ein kostenpflichtiger Tarif benötigt. Nur der Plattform-Löschweg ist durch diese Änderung koordiniert. Wird ein Auth-Konto stattdessen administrativ entfernt, muss die zugehörige Firestore-Bereinigung im Betreiberverfahren separat sichergestellt werden. Der Sperrvermerk darf nicht durch einen Client entfernt werden. Vor Aktivierung muss der Betreiber eine dokumentierte Bereinigung für bestätigte Auth-Löschungen festlegen. Diese darf erst nach Ablauf aller alten Zugriffstoken erfolgen. Offene oder teilweise fehlgeschlagene Löschungen behalten ihren Schutz. Die Änderung verspricht keine sofortige Löschung aus Anbietersicherungen. [Firestore-Regelbedingungen und atomare Schreibvorgänge](https://firebase.google.com/docs/firestore/security/rules-conditions) · [Firebase-Auth-Kontolöschung und erneute Anmeldung](https://firebase.google.com/docs/auth/web/manage-users#delete_a_user)

## Freischaltung und Datenschutz

1. Geänderte Regelblöcke gegen den tatsächlich veröffentlichten Regelstand abgleichen. Nach gesonderter Freigabe zuerst die beiden Regelblöcke veröffentlichen und die Ablehnung fremder sowie anonymer Zugriffe prüfen. Der neue Löschcode benötigt die Regeln auch bei ausgeschalteter Benachrichtigungsoberfläche. Eine Auslieferung des Löschcodes vor dem Regelupdate würde deshalb die Kontolöschung in der Oberfläche blockieren.
2. Nach Freigabe aktualisierten Client zunächst mit ausgeschalteter Benachrichtigungsoberfläche prüfen. Für den angemeldeten Abschlusslauf ein vorgesehenes Testkonto und zwei unabhängige Sitzungen verwenden. Themenwahl, ausdrückliche Einwilligung, Glocke, Ungelesen-Zähler, Lesen und Ungelesen-Markierung, Entfernen, Synchronisierung, Widerruf sowie Kontolöschung einschließlich Teilfehler prüfen. Den Rollback so planen, dass der Löschschutz erhalten bleibt, sofern die Funktion schon genutzt wurde.
3. Die Datenschutzerklärung im Entwurf erläutert nach Aktivierung Zweck, Datenfelder, Löschung und technischen Sperrvermerk. Vor Freigabe die Aufbewahrung und Bereinigung von Leseständen und Sperrvermerken, die Empfänger und die Standort-/Transferangaben für Firebase konkret dokumentieren. Meldungen werden nach 90 Tagen ausgeblendet. Alte Lesestände werden beim Speichern bereinigt, nicht automatisch mit Ablauf der 90 Tage gelöscht.
4. Eine Themenauswahl ist personenbezogen. Soweit sie Rückschlüsse auf politische Meinungen zulässt, ist Artikel 9 Absatz 1 DSGVO einschlägig. Für den vorgesehenen freiwilligen Einsatz sind insbesondere Art. 6 Abs. 1 Buchstabe a und, soweit einschlägig, Art. 9 Abs. 2 Buchstabe a sowie Art. 7 zu prüfen und zu dokumentieren. Die bestehende ausdrückliche Einwilligung muss freiwillig, informiert, gesondert und nachweisbar bleiben. Widerruf ist ohne Aufgabe des Kontos möglich. Keine Auswertung politischer Präferenzen und keine Weitergabe der Themenauswahl an Newsletter-Dienstleister für den Plattformbetrieb. Rechtsgrundlage und Löschfrist für den technischen Sperrvermerk separat dokumentieren, da dessen Zweck die sichere Durchführung der Löschung ist. Die öffentliche Freischaltung folgt erst nach erfolgreicher Abnahme und Freigabe. [DSGVO, Art. 5, 6, 7, 9, 13 und 17](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX%3A32016R0679)

## Newsletter und Fragen an Mailjet

Der direkte Link zur Datenschutzerklärung ist in der Newsletter-Ausgabe (Text und HTML), in der Reintext-Bestätigung zum Double-Opt-in, im Mailjet-Testentwurf (Text und HTML) und im bestehenden manuellen Brevo-Testtext enthalten. Die technische Probe bleibt offline vorbereitet. Bestätigung und Abmeldung ändern den Status nur nach einer expliziten POST-Aktion. Die Tests bestätigen die Tokenbindung, einmalige Bestätigung, Widerruf und Wegfall eingereihter Nachrichten nach Widerruf. [Mailjet-Versandrichtlinie](https://www.mailjet.com/legal/sending-policy/)

### Entwurf für eine Anfrage an Mailjet

Guten Tag,

für die unabhängige Bürgerplattform Bergedorf gemeinsam prüfen wir Ihren kostenlosen Tarif. Die Plattform verwaltet die ausdrückliche Einwilligung per Double-Opt-in und die Abmeldung selbst. Bitte bestätigen Sie für unseren geplanten Einsatz:

1. Entfernt die Send API v3.1 im Free-Tarif mit `TrackOpens: disabled` und `TrackClicks: disabled` sämtliche Öffnungspixel und Klicktracking-Umleitungen, sowohl in Bestätigungsmails als auch in Newslettern? Bleiben die angegebenen Direktlinks im Nachrichtenteil unverändert? Gibt es tarifabhängige Ausnahmen?
2. Dürfen wir individualisierte Newsletter über die Send API v3.1 mit anwendungsseitig nachweisbarem Double-Opt-in und eigener direkter Abmeldefunktion versenden? Welche zusätzlichen Anforderungen gelten, etwa für List-Unsubscribe oder One-Click-Unsubscribe?
3. Welche Fassung des Auftragsverarbeitungsvertrags gilt für ein kostenloses Konto eines deutschen Betreibers und wie dokumentieren wir ihren Abschluss?
4. Welche Verarbeitungsorte und Unterauftragnehmer gelten konkret für Versand, Logdaten, technische Betreuung und Support? Welche Drittlandübermittlungen und Garantien sind vorgesehen?
5. Wie werden Tages- und Monatslimit zeitlich abgegrenzt? Was geschieht mit neuen API-Aufträgen und bereits wartenden Nachrichten, sobald das monatliche Limit erreicht ist?
6. Können Sie für ein Free-Konto ohne Zahlungsdaten verbindlich ausschließen, dass Mehrmengen, Warteschlangen, Überschreitungen oder ein automatischer Tarifwechsel Kosten auslösen?

Vielen Dank  
Bergedorf gemeinsam

Die Anfrage ist als Entwurf vorbereitet. Kontoeröffnung, Einrichtung eines Schlüssels und Einzelversand an das Projektpostfach setzen die separate Betreiberfreigabe voraus. Beim späteren Test wird die tatsächlich empfangene Originalmail anhand der in 45.5 beschriebenen MIME-, Bild- und Linkprüfung kontrolliert.

## Prüfungen

- 533 Projekttests und Produktionsbuild bestanden. 284 Dateien im Build-Integritätsmanifest geprüft.
- 26 Firestore-Emulatortests bestanden. Sie prüfen unter anderem das atomare Löschen, die Wiederholung, die Sperre gegen Neuanlage und die Isolation fremder Konten.
- Chromium mit zwei unabhängigen Sitzungen: Die erste löschte und sperrte den Firestore-Stand. Der Auth-Aufruf wurde angehalten und mit der Anforderung zur erneuten Anmeldung beantwortet. Die zweite Sitzung konnte die Einstellungen im Zwischenzustand nicht wieder anlegen. Die erste meldete sich per Passwort erneut an und schloss die Löschung bei weiterhin wirksamer Sperre ab. Themenwahl, Zähler, Lesestatus, Entfernung, Widerruf sowie 390, 768 und 1440 Pixel wurden im selben Lauf geprüft.

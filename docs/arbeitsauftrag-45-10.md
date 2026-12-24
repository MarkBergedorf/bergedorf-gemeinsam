# Arbeitsauftrag 45.10 – Mailjet-Testanbindung

Die fortlaufende Nummer folgt auf 45.9, dessen Projektprotokoll Mailjet bereits ausdrücklich 45.10 zuordnet. Firebase Spark, Authentifizierung, Firestore-Regeln, Kontolöschschutz, Veröffentlichungsimport und Brevo bleiben technisch unberührt. Es gibt keinen produktiven Mailjet-Aufruf, keinen Versandzeitplan und keinen Trigger aus GitHub Pages.

## Implementierung und Grenzen

- Der serverseitige Adapter verwendet die Send API v3.1 mit HTTPS und HTTP Basic Auth, einen Empfänger pro Anfrage, die Projektadresse und den Namen Bergedorf gemeinsam. Text und HTML, direkte Links sowie beide expliziten Tracking-Flags werden unterstützt. Es gibt keine Kontaktlisten-Synchronisation.
- Die pausierte Einbindung verwendet den vorhandenen lokalen Newsletterdienst mit 200 Tagesversuchen, 6.000 Monatsversuchen und 1.000 lokalen Kontakten als konservativer Obergrenze. Ganzzahlige Versuche inklusive unklarer Ergebnisse werden vom vorhandenen SQLite-Dienst transaktional gezählt. Der Mailjet-Provider hat eigene kontoweite Zähler. Die lokalen Zähler sind kein Kontoabgleich und setzen keine exakten Mailjet-Abrechnungszeiträume voraus. Andere Versender, manuelle Mailjet-Aktionen und die separate Testmail können das tatsächliche Kontingent beeinflussen.
- Der Testworkflow fordert vor einem tatsächlichen Versuch die Bestätigung von Free-Tarif, verfügbarer Tages-/Monatskapazität und aufgehobener Versandsperre. Er hat einen fest eingebauten einzigen Empfänger, ist manuell auf main durch den Betreiber startbar und verbietet GitHub-Reruns. Sandbox ist voreingestellt und liefert keine Nachricht aus.
- HTTP 400, 401, 403, 422 und 429 gelten als Ablehnung. Netzausfall, Timeout, 5xx und unklare Antworten erfordern einen manuellen Abgleich. Der Adapter wiederholt keine Anfrage automatisch. Mailjets CustomID dient der Zuordnung, und der vorhandene lokale Dienst sperrt erneuten Versand unklarer Vorgänge durch dessen Warteschlangenstatus. Vor einem erneuten kontrollierten Versuch Mailjet und Postfach prüfen. API-Annahme und Postfacheingang sind separate Nachweise.
- Das produktive Backend für einen Versand an Firebase-Nutzer wurde nicht aktiviert. Der lokale Newsletterdienst schützt Einwilligung, Themen, Abmeldung und lokale Löschung. Die Kopplung an produktive Firestore-Empfänger und Löschsperren, ein verlässlicher kontoweiter Quotenabgleich sowie eine produktive Laufzeit mit gesicherter persistenter Warteschlange bleiben vor einer Freigabe zu prüfen. Aus dem Repo wird kein Live-Kontaktspeicher neu eingerichtet.

## Geschützte Schlüssel und Test

1. In [GitHub Actions Secrets](https://github.com/MarkBergedorf/bergedorf-gemeinsam/settings/secrets/actions) jeweils **New repository secret** öffnen.
2. Unter **MAILJET_API_KEY** den vorhandenen primären Mailjet-API-Schlüssel hinterlegen und unter **MAILJET_API_SECRET** den vorhandenen geheimen Schlüssel. Schlüssel nicht in GitHub-Variablen, Dateien, Chat oder E-Mail kopieren.
3. In [Mailjet-Test an das Projektpostfach](https://github.com/MarkBergedorf/bergedorf-gemeinsam/actions/workflows/mailjet-project-test.yml) **Run workflow** auf main und **sandbox** wählen. Der Workflow protokolliert ausschließlich einen Status.
4. Vor dem tatsächlichen Test im Mailjet-Dashboard den Free-Tarif, mindestens einen freien Sendeplatz in beiden Zeiträumen, das Kontaktlimit und die Freigabe der Sendefunktion kontrollieren. Danach genau einen Lauf **project-mailbox** mit bestätigtem Kontostatus starten.
5. In Outlook auch Junk prüfen. Die Originalnachricht mit vollständigen Kopfzeilen und MIME-Teilen prüfen. Absender sowie SPF, DKIM und DMARC anhand von Authentication-Results protokollieren. Den dekodierten HTML-Teil auf Bilder, Pixel, zusätzliche Werbung, umgeschriebene Links und Analyseparameter prüfen. Outlook-eigene Linkschutz-Umschreibungen getrennt vom Mailjet-Transport beurteilen. Mailjet-Annahme oder Sandbox allein belegen keine trackingfreie Zustellung.

## Datenschutz und Freigabe

Der Test verwendet nur das Projektpostfach und einen neutralen Inhalt mit öffentlichen Direktlinks. Für den regulären Betrieb bleiben die dokumentierten Betreiberentscheidungen und Nachweise aus [45.5](arbeitsauftrag-45-5.md) und [45.9](arbeitsauftrag-45-9.md) maßgeblich. Öffentliche Anbieterangaben zu AVV, EU-Speicherorten und Unterauftragnehmern ersetzen weder die Prüfung der tatsächlich vereinbarten Vertragsfassung noch die Klärung von Versandmetadaten, Löschfristen, Bounces, Supportzugriffen und etwaigen Drittlandübermittlungen. Themenauswahl und möglicher Rückschluss auf politische Meinungen sind vor dem Einsatz zu bewerten. Die öffentliche Datenschutzerklärung vor der gesonderten Freigabe auf Grundlage des dann bestätigten Betriebs ergänzen.

Die Projektadresse liegt auf outlook.de. Das Projekt kann SPF, DKIM und DMARC dieser Domain nicht umkonfigurieren. Für den Test werden weder eine neue Domain noch ein Tarif oder laufende Kosten eingerichtet.

[Send API](https://dev.mailjet.com/docs/email-api/send-api-v31/send-api-json-properties) · [Tracking-Parameter](https://dev.mailjet.com/docs/email-api/send-api-v3/send-api-v3-to-31) · [Sandbox](https://dev.mailjet.com/docs/email-api/send-api-v31/sandbox.mode) · [Free-Tarif](https://documentation.mailjet.com/hc/en-us/articles/19154256993051-Understanding-Mailjet-Free-Plan-Limits)

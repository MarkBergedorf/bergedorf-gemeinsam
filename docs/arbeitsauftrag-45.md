# Arbeitsauftrag 45 · Newsletter und Plattform-Benachrichtigungen

## Entwicklungsstand

Die Plattformkomponente verwendet das vorhandene Firebase-Konto und leitet die 13 Themenoptionen aus der Hauptnavigation ab. Im Konto lassen sich alle aktuellen Themen, einzelne Themen oder auch zukünftige Themen abonnieren. Die Einstellung setzt eine ausdrückliche Einwilligung voraus. Die globale Glocke führt zur persönlichen Übersicht mit Ungelesen-Zähler, Themenfilter, Lesestatus und Entfernen. Die Auswahl und der Lesestatus werden in `notificationAccounts/{uid}` gespeichert. Jeder Zugriff erfolgt über die Benutzerkennung des angemeldeten Kontos. Produktionsoberfläche und Registrierungshinweis benötigen `VITE_PLATFORM_NOTIFICATIONS=true`. Der reguläre Produktionsbuild enthält diese Aktivierung derzeit nicht. Die Emulatorprüfung verwendet ein synthetisches Konto und eine separate Testkonfiguration.

Das öffentliche Register liegt in `frontend/lib/publications.json`. Es beginnt leer, damit Altinhalte keine Meldungen auslösen. Jeder Eintrag enthält `id`, `version`, `topics`, `title`, `summary`, `publishedAt` (UTC), `status: "published"`, `kind` (new, update, cancellation) und `href` (interner Hash). Die Kombination aus ID und Version bezeichnet dasselbe Ereignis auch bei mehreren Themen. Zusammenhängende Änderungen können einen gemeinsamen Eintrag erhalten. Die Übersicht zeigt nur Ereignisse nach Aktivierung des betreffenden Themas und innerhalb von 90 Tagen. Alte Lesestände werden beim Speichern bereinigt, bei Widerruf bzw. Kontolöschung wird das persönliche Dokument gelöscht. Die Auswahl enthält keine E-Mail-Adressen. Die öffentliche Datenschutzerklärung beschreibt die Plattformfunktion nur bei aktivierter Konfiguration.

Vor dem produktiven Einsatz muss die Aufnahme eines Registereintrags an den erfolgreichen Live-Nachweis des konkreten veröffentlichten Zielinhalts gekoppelt werden. Ein erfolgreicher Build oder HTTP 200 für das SPA-Dokument genügt hierfür nicht. Der derzeitige Entwicklungsstand prüft das Datenschema und die interne Linkform. Er vergibt keine Veröffentlichungsfreigabe anhand eines Datei-Diffs.

## Versandvarianten und Kostenstand

| Variante | Belegte Eigenschaften und konkrete Prüfgrenze |
| --- | --- |
| Bestehendes Projektpostfach | Zuerst Anbieter und Vertrag feststellen. SMTP/API-Zugriff, Serienversand, Kontingent, Überschreitungsverhalten, Zahlungsdaten, Verarbeitungsorte und AVV sind für das Projektpostfach noch nicht bestätigt. Die existierende Firebase-Authentifizierungsmail ist keine Versandfreigabe für Newsletter. |
| Brevo Free | Anbieter nennt 0 US-Dollar, 300 Sendungen pro Tag ohne Übertrag und bis zu 100.000 gespeicherte Kontakte. 28–31 Kalendertage entsprechen rechnerisch 8.400–9.300 Sendungen. Kampagnen über dem Tageslimit erfordern laut Anbieter eine erneute Einreihung. Bei Transaktionsmails hält der Anbieter bis zu 1.000 weitere Mails in einer Warteschlange. Ohne Abmeldesicherung für bereits eingereihte Nachrichten darf dieser Rückstau nicht verwendet werden. Die beworbene kostenlose Transaktionsoption verlangt laut Anbieter keine Kreditkarte. Datenbankhosting nennt Brevo für Frankreich, Deutschland und Belgien. Zu bestätigen sind Vertragsbedingungen, AVV und Unterauftragnehmer, die Zulässigkeit des individualisierten Newsletter-Versandwegs, Tracking-Abschaltung und die konkrete Absenderkonfiguration. |
| Resend Free | 3.000 Transaktionsmails pro Monat, 100 täglich. Diese Zahlen sind keine Zusage für das separate Marketingprodukt. Newsletter-Zulässigkeit über den vorgesehenen Versandweg, Vertragsbedingungen, AVV, Verarbeitungsorte, Zahlungsdaten und das Verhalten bei ausgeschöpftem Newsletter-Kontingent sind noch zu bestätigen. |
| GitHub Actions | Kann nach verifizierter Veröffentlichung oder periodisch einen geschützten Prozess ausführen. Ein Maildienst bleibt erforderlich. GitHub dokumentiert Verzögerungen und mögliche Ausfälle geplanter Jobs sowie die Abschaltung nach 60 Tagen Inaktivität eines öffentlichen Repositories. Eine Sofortoption braucht deshalb einen ereignisbezogenen Start. |
| Firebase Trigger Email | Offizielle Erweiterung für Firestore plus SMTP. Für den verlangten Spark-Betrieb kommt die Erweiterung nicht als freigegebener Versandweg infrage. Firestore erlaubt im Freikontingent 50.000 Lesezugriffe, je 20.000 Schreib- und Löschvorgänge pro Tag sowie 1 GiB Speicher. Automatische Firestore-TTL-Löschungen erfordern laut Dokumentation aktivierte Abrechnung. |

Quellen
- [Brevo Free und Verhalten am Tageslimit](https://help.brevo.com/hc/de/articles/208580669-FAQ-Welche-Einschr%C3%A4nkungen-gelten-f%C3%BCr-das-Free-Paket)
- [Brevo Transaktions-E-Mail](https://www.brevo.com/products/transactional-email/)
- [Brevo Speicherorte](https://help.brevo.com/hc/de/articles/360001005510-Speicherort-der-Daten)
- [Resend Tarife](https://resend.com/pricing)
- [GitHub Actions Ereignisse](https://docs.github.com/de/actions/reference/workflows-and-actions/events-that-trigger-workflows)
- [Firestore Kontingente](https://firebase.google.com/docs/firestore/quotas)
- [Firebase Trigger Email](https://firebase.google.com/docs/extensions/official/firestore-send-email)
- [DSGVO, insbesondere Artikel 7 und 9](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX%3A32016R0679)

## Inbetriebnahme und offene Arbeiten

- **Plattform.** Vor dem Setzen der Produktionsoption die Regeln gegen den produktiven Regelstand abgleichen und gezielt bereitstellen. Die Beteiligungssperre bleibt bestehen. Für das Register fehlen ein an den erfolgreichen Live-Nachweis gekoppelter Veröffentlichungsprozess und die Prüfung direkter Inhaltsziele im Browser. Die Löschung bei konkurrierenden Kontositzungen und die regelmäßige serverseitige Bereinigung sind vor Produktivaktivierung zu ergänzen.
- **E-Mail.** Es gibt eine getestete Text-/HTML-Vorlage und Hilfslogik für Berliner Tages-, Wochen- und Monatsgrenzen. Es fehlen eine freigegebene Versandkonfiguration, die Versandabonnements, Double-Opt-in, passwortfreie Token-Abmeldung, sendeseitige Kontingentgrenze und Widerrufsprüfung, Arbeitswarteschlange mit sicherem Umgang mit unklarem Versandstatus, Betreiberübersicht und produktive Datenschutzergänzung für den ausgewählten Dienst. Zeitpunkt und Version der E-Mail-Einwilligung müssen separat vom Konto und von Plattform-Benachrichtigungen nachvollziehbar sein. Themeninteressen dürfen keinen Rückschluss auf politische Meinungen als Verarbeitungszweck erhalten. Sind Daten nach Art. 9 DSGVO betroffen, ist die konkret anwendbare Ausnahme für die personenbezogene Verarbeitung zu dokumentieren.
- **Externe Voraussetzungen.** Freigegebener Absender und Versanddienst mit Vertrag und Nachweis des kostenlosen Betriebs, sicher bereitgestellte Zugangsdaten und eine ausdrücklich für tatsächlichen Versand freigegebene Testadresse. Keine regulären Nutzer als Testempfänger. E-Mail-Link-Anmeldung allein ist kein Nachweis einer Newsletter-Einwilligung.
- **Push.** Zusätzlicher Kanal ist offen. Vor einer Umsetzung sind Browser-/PWA-Kompatibilität, Token-Löschung, Nutzung einer vertrauenswürdigen Versandinstanz, Kosten und Datenverarbeitung zu prüfen. Es gibt keine Push-Einwilligung und keine Push-Geräteerfassung im vorliegenden Stand.
- **Abschluss.** Echte Zustellung, Abmeldung und ausbleibender Folgeversand müssen gemeinsam anhand desselben kontrollierten Testkontos nachgewiesen werden. Anschließend den vollständigen Auftrag gegen die 33 Funktionsfälle prüfen, CI, Merge, GitHub-Pages-Auslieferung und Live-Kontrolle dokumentieren.

## Lokale Prüfung

```sh
cd frontend
pnpm test
pnpm build
pnpm exec firebase emulators:exec --project demo-bergedorf-gemeinsam --only auth,firestore "node --test --test-concurrency=1 tests/phase32-firestore.emulator.mjs tests/notifications-firestore.emulator.mjs && node scripts/test-notifications-browser.mjs"
```

Der lokale Stand bestand 506 Projekttests und 21 Firestore-Emulatortests. Der Browserlauf bestätigte den Einwilligungsdialog, die Synchronisierung zwischen zwei unabhängigen Sitzungen, den Widerruf, die Erreichbarkeit der Glocke per Tastatur und die Breiten 1440, 768 und 390 Pixel. Die Inbox wurde mit leerem Veröffentlichungsregister geprüft. Der Produktionsbuild verglich 284 Dateien lokal bytegenau mit dem GitHub-Pages-Root. Der Versand wurde bisher ausschließlich über Vorlagentests geprüft.

## Ergänzungsauftrag 45.2 · Brevo und öffentlicher Inhaltsnachweis

Der Betreiber hat Brevo Free mit 300 Nachrichten pro Tag ausgewählt. Absendername ist „Bergedorf gemeinsam“, die registrierte Absender- und Antwortadresse ist `bergedorf.gemeinsam@outlook.de`. Diese Adresse ist als einzige Testempfängerin freigegeben. Der Transaktionsschlüssel liegt nach Betreiberangabe als `BREVO_API_KEY` im Repository. Vor einem regulären Versand ist der ursprünglich im Screenshot sichtbare Schlüssel auszutauschen.

Brevos [API-Änderungsprotokoll vom 29. Oktober 2026](https://developers.brevo.com/changelog?rl_entry=184d74014eef) dokumentiert, dass Transaktionsmails nur im Enterprise-Tarif mit `removeTrackingPixel` ohne Öffnungspixel verschickt werden können. Im Free-Tarif ignoriert Brevo das Feld. Klicktracking wird durch diese Einstellung nicht verändert. Brevos separate Anonymisierung erfasst laut Anbieter weiterhin Öffnungen und Klicks. Damit ist das verlangte vollständige Abschalten für diesen Versandweg im gewählten Tarif nicht nachgewiesen. Ein tatsächlicher Brevo-Versand, einschließlich Test, bleibt deshalb aus. Die Authentifizierung lässt sich unabhängig davon über den lesenden Zugriff auf das Transaktionsprotokoll prüfen. Der Preflight filtert auf die freigegebene Projektadresse, verwirft den Antwortinhalt und protokolliert ausschließlich das technische Ergebnis. Ein erfolgreiches HTTP 200 dieses Preflights belegt weder Versandberechtigung noch eine Zustellung.

Technische Bestätigungsmails sind vom Versand regelmäßiger Newsletter zu trennen. Für einen etwaigen Kampagnenweg wären mindestens die autorisierten Operationen zum Anlegen und Auslösen von E-Mail-Kampagnen erforderlich, bei einem Kontaktlistenmodell zusätzlich die notwendigen Kontakt-/Listenrechte. Vor einer solchen Freigabe müssen insbesondere die vollständige Trackingabschaltung und der zulässige Versandweg für die geplanten personalisierten Informationsnachrichten nachgewiesen sein. Der bestehende Transaktionsschlüssel wird dafür nicht erweitert.

Für das Veröffentlichungsregister gibt es jetzt einen lokalen Prüfbefehl. Er erzeugt erst nach Vergleich der öffentlichen HTML- und JavaScript-Dateien mit dem SHA-256-Manifest und nach einem Browsernachweis im Hauptinhalt der direkten Route einen Registervorschlag. Die Kandidatendatei enthält die redaktionellen Felder `id`, `version`, `topics`, `kind`, `title`, `summary`, `href` und einen sichtbaren, eindeutigen Textausschnitt `proofText`. Der Befehl überprüft doppelte IDs/Versionen, fehlende Zielinhalte und veraltete Veröffentlichungen. Er schreibt nichts in die Website und versendet keine Nachrichten.

```sh
cd frontend
node scripts/verify-notification-publications.mjs /pfad/zu/veroeffentlichungskandidaten.json
```

Der Prüfbefehl verifiziert die öffentliche Fassung des ausgecheckten Manifests. Die automatische Übernahme seines Vorschlags in das Register und ein Nachweisverfahren für eine produktive Registeränderung sind offen. Die bestehende Pages-Integritätsprüfung ist unverändert. Ohne produktiv geprüfte Regeln und einen sicheren Betriebsablauf bleibt die Plattformoption deaktiviert.

Die GitHub-Prüfung [Brevo Preflight #1](https://github.com/MarkBergedorf/bergedorf-gemeinsam/actions/runs/47350262905) hat den lesenden Zugriff mit dem Repository-Geheimnis bestätigt. Versand, Annahme durch den Zielserver und Postfacheingang wurden nicht geprüft. Lokal waren 507 Projekttests, 21 Firestore-Emulatortests, der Produktionsbuild und der Abgleich von 284 Dateien erfolgreich. Der ergänzte Browserlauf hat eine synthetische Nachricht und die Synchronisierung von Gelesen, Ungelesen und Entfernen in zwei Sitzungen geprüft.

Die auf GitHub Pages verfügbare Basisfassung von PR #108 wurde bytegenau für HTML und JavaScript abgeglichen und das bestehende Ziel `#rente` im Browser anhand seiner sichtbaren Inhalte kontrolliert. Der eigenständige Headless-Lauf konnte die Hostadresse nicht im Browser öffnen. Die veröffentlichte Basisfassung enthält keinen Stand von PR #109. Der nichtinteraktive Firebase-CLI-Zugriff scheitert an fehlender Authentifizierung. Es wurden keine produktiven Firestore-Regeln geändert.

## Fortsetzung 45.3 und 45.4

Die serverseitige Simulation umfasst einen dauerhaften SQLite-Zustand, explizite Anmeldung, getrennt signierte Bestätigungs- und Abmeldelinks, Einwilligungsereignisse, Themen- und Intervallauswahl, Warteschlange, Duplikatschutz, Versandpause und ein Berliner Tageskontingent. Der Betreiberzugang verlangt eine verifizierte Identität mit separatem Claim. Die Übersicht enthält Summen, keine E-Mail-Adressen. Ein HTTP-GET auf Bestätigungs- und Abmeldelinks zeigt eine Bestätigungsschaltfläche. Erst ein POST ändert die Einwilligung. Das vermeidet Zustandsänderungen durch automatische Linkvorschauen. Die Simulation wurde mit synthetischen Konten und einem simulierten Anbieter geprüft. Es gibt noch keinen produktiven Host und keine öffentliche Anbindung dieses HTTP-Dienstes. Der reguläre Versand bleibt aus.

Der Registerimport wartet auf den erfolgreichen Integritätslauf nach einem Push auf `main`. Er lädt den erfolgreichen Commit, überprüft die öffentlich ausgelieferten Dateien erneut und verlangt für jeden Eintrag den sichtbaren Zieltext im Browser. Das technische Firebase-Konto legt nur neue, öffentliche Registerdokumente an. Wiederholungen überschreiben keine Einträge. Nur explizit in `frontend/lib/publication-candidates.json` bezeichnete redaktionelle Veröffentlichungen kommen infrage. Die Oberfläche liest das Register nach angemeldeter Aktivierung. Der produktive Import bleibt bis zur Einrichtung des isolierten Kontos ausgeschaltet.

### Firestore-Freischaltung vorbereiten

1. In der [Firebase-Konsole für bergedorf-gemeinsam](https://console.firebase.google.com/project/bergedorf-gemeinsam/firestore/rules) Firestore und die Datenbank `(default)` öffnen. Den aktuell veröffentlichten Regeltext lokal als Rückrollfassung sichern.
2. Aus der geprüften Repository-Datei `frontend/firestore.rules` nur die beiden Bereiche `notificationAccounts` und `notificationPublications` übernehmen. Sie direkt unter `match /databases/{database}/documents` einsetzen. Falls die produktive Sperrfassung die Hilfsfunktionen noch nicht enthält, zusätzlich `signedIn`, `verified` und `boundedText` aus derselben Datei übernehmen. Alle vorhandenen Sperrregeln beibehalten. Die übrigen Regeln aus dem Repository dürfen für diesen Arbeitsschritt nicht mit veröffentlicht werden.
3. Im Regel-Simulator prüfen, dass private Kontoeinstellungen ohne Anmeldung und für fremde UIDs verweigert werden und dass ein entsprechend bestätigtes Konto nur auf das eigene Benachrichtigungsdokument zugreifen kann. Ein normaler Nutzer darf keine Registerdokumente schreiben. Auch die gesperrten Interessen-, Gruppen- und Beteiligungspfade müssen Schreibversuche weiterhin abweisen.
4. Die isolierten Regeln veröffentlichen. Der Plattformschalter `VITE_PLATFORM_NOTIFICATIONS` bleibt aus, bis die positiven und negativen Zugriffe mit synthetischen Identitäten in der Produktionsumgebung bestätigt sind.
5. Für den automatischen Import ein dediziertes, bestätigtes Firebase-Authentifizierungskonto verwenden und über einen authentifizierten Firebase-Administrator ausschließlich diesem Konto den Custom Claim `notificationPublicationWriter: true` zuordnen. In GitHub unter **Settings → Secrets and variables → Actions** die Secrets `PUBLICATION_FIREBASE_EMAIL` und `PUBLICATION_FIREBASE_PASSWORD` sowie die Variable `PUBLICATION_FIREBASE_API_KEY` einrichten. Das Konto darf keine Teilnahme- oder Betreiberrechte erhalten. Nach dieser Einrichtung und einem geprüften ersten Kandidaten `NOTIFICATION_PUBLICATION_IMPORT` auf `enabled` setzen.

### Freigegebener technischer Brevo-Test

Die Ausnahme umfasst ausdrücklich nur anonymisierte Erfassung im eigenen Projektpostfach. In der angemeldeten Brevo-Oberfläche unter **Settings → Automations → Transactional emails → Tracking** die Einstellung **Anonymous email tracking** auf **Yes** stellen, speichern und nach dem Neuladen überprüfen. Der in diesem Arbeitsstand verfügbare Brevo-Zugang führte zum Anmeldedialog. Der vorhandene API-Schlüssel bestätigt den lesenden Transaktionszugriff, liefert jedoch keinen Nachweis über diese Kontoeinstellung.

Der Versand-Workflow ist auf das Projektpostfach, einen technischen Test pro manueller Ausführung, das verifizierte Repository und den Betreiber beschränkt. Erst nach bestätigter Kontoeinstellung die Repository-Variable `BREVO_TEST_ANONYMOUS_TRACKING` auf `verified` setzen. Der Workflow ist nach Aufnahme in `main` unter **Actions → Send one Brevo test to the project mailbox → Run workflow** verfügbar. HTTP 201 mit einer Nachrichtenkennung gilt als Annahme durch Brevo. Die Zustellung ist separat im Providerprotokoll und der Postfacheingang im Projektpostfach zu prüfen. Sind die Logdetails durch Anonymisierung nicht individuell zuordenbar, diesen Teil als nicht nachgewiesen dokumentieren.

Die offizielle Brevo-Dokumentation belegt weiterhin nur Anonymisierung und einwilligungsabhängige Erfassung für den Free-Tarif. Laut API-Änderungsprotokoll ignoriert Free das Entfernen des Transaktions-Öffnungspixels. Die für normale Abonnenten geforderte vollständige Abschaltung ist deshalb für den vorgesehenen Versandweg weiterhin nicht nachgewiesen. Testfreigabe und Freischaltung für reguläre Abonnenten sind getrennt.

Die lokale Prüfserie zum Stand 45.3/45.4 bestand 513 Projekttests, 21 Firestore-Emulatortests und den Browserlauf bei 1440, 768 und 390 Pixeln. Die synthetische Meldung wurde dabei als Firestore-Registereintrag eingespielt. HTML-Ausgabe und Produktionsartefakte wurden gebaut und 284 Dateien lokal bytegenau abgeglichen. Der vorherige Brevo-Preflight bleibt der einzige externe Nachweis des API-Zugangs.

## Produktivprüfung nach der Einrichtung am 4. Dezember 2026

Der Betreiber meldet den Empfang der Testmail um 15:42 Uhr und die Veröffentlichung der beiden Firestore-Regelblöcke um 15:55 Uhr. Der [Brevo-Lauf](https://github.com/MarkBergedorf/bergedorf-gemeinsam/actions/runs/47356719345) ist erfolgreich abgeschlossen. Diese Testfreigabe gilt ausschließlich für das Projektpostfach. Vor regulärem Versand muss der zuvor offengelegte Brevo-Schlüssel ausgetauscht werden. Der reguläre Versand bleibt bis zum Nachweis der vollständigen Trackingabschaltung deaktiviert.

Der lesende Produktions-Preflight bestätigte den öffentlichen, begrenzten Registerzugriff mit HTTP 200. Unangemeldete Abrufe privater Kontoeinstellungen und des geprüften Beteiligungspfads wurden mit HTTP 403 abgewiesen. Die Anmeldung des technischen Kontos über die in GitHub hinterlegte Konfiguration wurde von Firebase mit HTTP 403 (`PERMISSION_DENIED`, `ACCESS_DENIED`) abgewiesen. Der Writer-Claim und die Regeln für ein angemeldetes technisches Konto wurden damit noch nicht über diesen Workflow bestätigt. Weitere Produktionszugriffe sowie die Aktivierung hängen vom erfolgreichen authentifizierten Preflight ab.

Als erster Kandidat ist der interaktive Finanzierungsrechner vorbereitet. Er verweist direkt auf `#rente/rechner` und kündigt eine bereits öffentlich verfügbare Funktion an. Der Import liest künftig jeden geschriebenen oder bereits vorhandenen Eintrag ohne technisches Zugriffstoken aus dem öffentlichen Register zurück und prüft die veröffentlichten Felder. Ein erfolgreicher Schreibaufruf ohne öffentlichen Lesezugriff lässt den Importlauf fehlschlagen.

## Separater Schlüssel für den Registerimport

Der Betreiber hat einen separaten, auf die Identity Toolkit API beschränkten Schlüssel als Repository-Secret `PUBLICATION_FIREBASE_API_KEY` hinterlegt. Produktionsworkflow und Preflight beziehen den Schlüssel aus `secrets`. Der Preflight vergleicht ihn nicht mehr mit dem Browser-Schlüssel und gibt keine Zugangsdaten, Antworttexte oder Token aus.

Im [Produktivlauf 47376368395](https://github.com/MarkBergedorf/bergedorf-gemeinsam/actions/runs/47376368395) waren die anonymen Zugriffsprüfungen und der Live-Nachweis des Rechner-Kandidaten erfolgreich. Firebase beantwortete die Anmeldung des technischen Kontos mit HTTP 400 und `INVALID_LOGIN_CREDENTIALS`. Die Ursache innerhalb der Kombination aus E-Mail-Adresse, Passwort und Anmeldeart ist noch offen. Der Writer-Claim konnte aus GitHub Actions nicht verifiziert werden. Der abhängige Schreib- und Rücklesetest wurde übersprungen.

Die GitHub-Secrets `PUBLICATION_FIREBASE_EMAIL` und `PUBLICATION_FIREBASE_PASSWORD` müssen zur E-Mail/Passwort-Anmeldung des dedizierten Firebase-Kontos passen. Nach Prüfung oder Korrektur der Secrets ist der geschützte Preflight erneut auszuführen. Die Automatik setzt danach einen nachgewiesen erfolgreichen Produktionslauf voraus. Die Schalter für regulären Versand und Beteiligung wurden nicht geändert.

Nach dem erneuten Hinterlegen von `PUBLICATION_FIREBASE_EMAIL` und `PUBLICATION_FIREBASE_PASSWORD` wurde der [Produktivlauf, Versuch 2](https://github.com/MarkBergedorf/bergedorf-gemeinsam/actions/runs/47376368395/attempts/2) ausgeführt. Öffentlicher Registerzugriff (HTTP 200) und beide Sperrprüfungen für anonyme Clients (HTTP 403) bestanden. Firebase wies die Passwortanmeldung weiterhin mit HTTP 400 und `INVALID_LOGIN_CREDENTIALS` ab. Der Live-Inhaltsnachweis blieb erfolgreich. Der Workflow übersprang den abhängigen Schreib- und Rücklesetest. Die Freischaltung bleibt ausstehend.

Der [neue manuell ausgelöste Produktivlauf 47380681908](https://github.com/MarkBergedorf/bergedorf-gemeinsam/actions/runs/47380681908) wurde über `workflow_dispatch` gestartet. Er bestätigte ein formal gültiges E-Mail-Secret und ein Passwort-Secret ohne Zeilenumbruch sowie die erwarteten Antworten der anonymen Firestore-Abfragen. Die Live-Prüfung des Kandidaten bestand. Firebase antwortete weiterhin auf `accounts:signInWithPassword` mit HTTP 400 `INVALID_LOGIN_CREDENTIALS`. Der Status unterscheidet laut [Google-Dokumentation](https://docs.cloud.google.com/identity-platform/docs/admin/email-enumeration-protection) nicht zwischen ungültiger E-Mail-Adresse und ungültigem Passwort. Der Schreib- und Rücklesetest wurde übersprungen. Der nächste Diagnosepunkt ist die direkte Passwortanmeldung des technischen Kontos im vorgesehenen Projekt mit denselben Werten, ohne Schutzänderung und ohne Ausgabe der Daten.

## Erfolgreicher Produktivlauf mit dem geprüften Passwort

Der Betreiber bestätigte die erfolgreiche direkte Passwortanmeldung in Google Cloud Shell und hinterlegte das geprüfte Passwort erneut. Der anschließend neu per `workflow_dispatch` gestartete [Produktivlauf 47382928333](https://github.com/MarkBergedorf/bergedorf-gemeinsam/actions/runs/47382928333) war in allen drei Jobs erfolgreich. GitHub Actions bestätigte die Anmeldung, das richtige Firebase-Projekt, die E-Mail-Bestätigung und den Writer-Claim. Das öffentliche Register war erreichbar. Der eigene private Kontopfad war zulässig und enthielt kein Dokument (HTTP 404). Anonyme und fremde Kontozugriffe, die Auflistung privater Konten, der geprüfte Beteiligungspfad und der Abruf der Betreiberrollen wurden abgewiesen.

Der Live-Nachweis des Rentenrechners bestand. Der Workflow registrierte den neuen Eintrag `rentenfinanzierungsrechner-entdecken:1`. Der Eintrag wurde im Workflow ohne Writer-Token und anschließend unabhängig über die öffentliche Firestore-REST-API mit `status: published` und `href: #rente/rechner` zurückgelesen. Die bestehenden Firestore-Regeln sowie die Schalter für regulären Brevo-Versand und Beteiligung wurden nicht geändert. Der automatische Import behält die explizite Repository-Variable `NOTIFICATION_PUBLICATION_IMPORT` als Aktivierungsbedingung.


## Brevo-Reintext-Test mit erneuertem Schlüssel

Am 4. Dezember 2026 nahm Brevo im [Testlauf 47391216348](https://github.com/MarkBergedorf/bergedorf-gemeinsam/actions/runs/47391216348) genau eine Testmail an `bergedorf.gemeinsam@outlook.de` an. Der Aufruf enthielt ausschließlich `textContent` als Nachrichteninhalt und die direkte Adresse `https://markbergedorf.github.io/bergedorf-gemeinsam/`. Der Postfacheingang ist für 18:50:08 Uhr MEZ unabhängig in Outlook bestätigt.

Der von Outlook gelieferte Nachrichtenkörper hat den Typ `html` und enthält einen externen Bildverweis über `sendibt2.com` mit dem Pfad `/tr/op/`. Das ist ein belegter Hinweis auf das von Brevo eingefügte Öffnungspixel trotz reinem Text im API-Aufruf. Die Darstellung enthält die direkte Plattformadresse und zeigt dort keine Linkumleitung. Ein abschließender Vergleich der tatsächlichen MIME-Alternativen und etwaiger HTML-`href`-Ziele erfordert die empfangene Nachricht als `.eml` im Original. Dabei nur Quelltext und Zieladressen lesen, ohne Ressourcen zu laden oder Links anzuklicken. Die personalisierte Trackingadresse wird nicht gespeichert oder veröffentlicht.

Der reguläre Newsletter-Versand und die Beteiligung bleiben deaktiviert. Dieser Test hat keine Abonnements angelegt.

# Arbeitsauftrag 45.7 · Vorbereitung der produktiven Plattform-Benachrichtigungen

Diese Ergänzung setzt [45.6](arbeitsauftrag-45-6.md) fort. Sie ändert keine produktiven Regeln, schaltet keine Funktionen frei und löst keine externen Aktionen bei Mailjet aus.

## Datenschutz und tatsächlicher Betrieb

Der Sperrvermerk ist Teil des Kontolöschverfahrens und wird in der Datenschutzerklärung des dazugehörigen Clients unabhängig vom Benachrichtigungsschalter erläutert. Die Anwendung verarbeitet die interne UID als Dokumentkennung, den Sperrstatus und nach der Betreiberprüfung den serverseitigen Zeitpunkt der bestätigten Auth-Abwesenheit. Themen, Lesestände und E-Mail-Adresse werden darin nicht gespeichert. Der Vermerk dient ausschließlich der Durchführung einer wirksamen Löschung. Die vorbereitete Rechtsgrundlage ist Art. 6 Abs. 1 Buchstabe c DSGVO in Verbindung mit der Löschpflicht und der Pflicht zur sicheren Verarbeitung (Art. 5 Abs. 1 Buchstaben e und f, Art. 17 und 32 DSGVO). Diese Zuordnung und die tatsächlich organisierte Speicherfrist sind vor Auslieferung im Verzeichnis der Verarbeitungstätigkeiten zu bestätigen. Firebase Authentication ist für freiwillige Registrierung, Bestätigung und Anmeldung schon produktiv verfügbar. Es wird erst nach dem ausdrücklichen Öffnen des Anmeldediensts verwendet. Die Beschreibung der deaktivierten Beteiligungsfunktionen ist davon getrennt. [DSGVO](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX%3A32016R0679) · [Firebase-Datenschutz](https://firebase.google.com/support/privacy/)

## Betreiberverfahren unter Spark

Der lokale Aufruf nutzt Firebase Admin über vom Betreiber autorisierte Application Default Credentials. Die Rechte müssen auf das vorgesehene Projekt begrenzt sein. Erforderlich sind die Abfrage einzelner Auth-Konten und die dem jeweiligen Modus entsprechenden Firestore-Rechte. Es werden weder ein Hintergrunddienst noch ein kostenpflichtiger Tarif benötigt. Die Befehle bearbeiten ausschließlich die ausdrücklich übergebene UID. Ausgaben enthalten Zustand und gegebenenfalls Frist, keine E-Mail-Adresse, Tokens oder Themen. Im Demo-Modus müssen beide Emulatoren auf localhost laufen. Im Produktionsmodus lehnt das Skript gesetzte Emulator-Variablen ab.

Aufruf aus `frontend/`, erst nach Freigabe und erforderlichem Regelupdate. Platzhalter durch die bereits geprüfte UID ersetzen.

| Auftrag | Aufruf und Ergebnis |
| --- | --- |
| Prüfen | `node scripts/notification-deletion-operator.mjs bergedorf-gemeinsam inspect UID` liest den Auth-, Sperr- und Datenzustand ohne Schreibzugriff. |
| Administrative Löschung vorbereiten | `node scripts/notification-deletion-operator.mjs bergedorf-gemeinsam lock UID --confirm=UID` schreibt die Sperre und löscht Benachrichtigungsdaten gemeinsam. Danach die freigegebene Auth-Löschung durchführen. Der bestehende Beteiligungs-Betreiberprozess macht die Sperre ebenfalls vor seiner Auth-Löschung wirksam. |
| Frist feststellen und später bereinigen | `node scripts/notification-deletion-operator.mjs bergedorf-gemeinsam reconcile UID --confirm=UID` direkt nach bestätigter Löschung und nach Ablauf der Wartezeit erneut ausführen. |

- Nur ein eindeutiges Firebase-Ergebnis `auth/user-not-found` zählt als Nachweis, dass das Auth-Konto fehlt. Bei einem vorhandenen Konto bleibt die Sperre bestehen und eine frühere Feststellung wird verworfen. Bei anderen Fehlern wird das Verfahren abgebrochen, ohne den Vermerk zu entfernen.
- Die Frist beginnt mit dem **Firestore-Serverzeitpunkt** des ersten erfolgreichen Nachweises, nicht mit der Sperre oder einem eingetragenen Löschdatum. Firebase dokumentiert eine Stunde Gültigkeit für ID-Tokens. Gelöschte Konten können keine neuen Tokens über ihre Refresh-Tokens beziehen. Die Bereinigung wartet 65 Minuten und prüft das Fehlen des Kontos in der Firestore-Transaktion erneut. Clientregeln schützen auch den serverseitigen Zeitstempel vor Änderungen. [Firebase-Sitzungen](https://firebase.google.com/docs/auth/admin/manage-sessions)
- Bei einer bereits außerhalb des Verfahrens erfolgten Auth-Löschung: bekannte UID prüfen und `reconcile` ausführen. Verbliebene Benachrichtigungsdaten werden mit dem Setzen der Sperre atomar gelöscht. Die Wartefrist startet dann neu. Bei Wiederholungen nach Teilfehlern wird keine alte, nicht mehr passende Löschfeststellung übernommen. Gelöschte UIDs werden administrativ nicht erneut vergeben. Manuelle administrative Aktionen für dieselbe UID sind zu koordinieren, da Auth und Firestore getrennte Dienste sind.
- Vor der Freigabe übernimmt der Betreiber einen regelmäßigen manuellen Bereinigungslauf für offene Löschfälle und dokumentiert dessen Zuständigkeit. Nach bestätigter Auth-Löschung und Fristablauf den Vermerk zeitnah entfernen. In einer aktiven Löschung bleibt die Sperre bestehen, auch wenn zwischenzeitlich eine erneute Anmeldung erforderlich ist. UID-Listen oder Anwenderdaten werden nicht in GitHub hinterlegt.

## Verbindliche Auslieferungsreihenfolge und angemeldete Abnahme

| Stufe | Abnahmekriterium |
| --- | --- |
| 1. Regeln | Nach ausdrücklicher Freigabe: die beiden Benachrichtigungs-Regelblöcke gegen den tatsächlichen produktiven Regelstand abgleichen. Nur die geprüften Änderungen ausliefern und Regelrevision, Zeitpunkt sowie Prüfergebnis festhalten. Andere produktive Regeln bleiben unberührt. Bevor der Client ausgeliefert wird, muss der Test mit normalem Client-Token im vorgesehenen Projekt zeigen, dass der gekoppelte Sperr-/Löschbatch erlaubt ist und die zweite Sitzung danach nicht erneut schreiben kann. Ein Admin-SDK-Schreibaufruf reicht hierfür nicht, weil er die Clientregeln umgeht. |
| 2. Client | PR #126 erst nach belegtem Abschluss von Stufe 1 zum Merge freigeben. Pages veröffentlicht aus `main`. Deshalb ist der Merge der Auslieferungsschritt, auch bei weiter ausgeschalteten Benachrichtigungen. Erst die Auslieferung des aktualisierten Clients aktiviert das neue Löschverfahren samt unabhängig sichtbarem Datenschutzhinweis. Auf der öffentlichen Seite den Hinweis und die Kontoverwaltung prüfen. |
| 3. Persönliche Benachrichtigungen | Separat freigegebener angemeldeter Abschlusslauf und dokumentierte Zustimmung zur Aktivierung. Den Benachrichtigungsschalter erst anschließend für den öffentlichen Build setzen. Versand und Beteiligung bleiben gesperrt. |

Für den angemeldeten Lauf einen dafür freigegebenen bestätigten Testnutzer ohne Betreiberrechte oder Register-Writer-Claim und zwei unabhängige Browserprofile verwenden. Für die Vollprüfung bei ausgeschaltetem öffentlichem Schalter kann der Betreiber die geprüfte Clientfassung mit eingeschalteten Benachrichtigungen als **nicht veröffentlichte Testvorschau** gegen das Produktionsprojekt prüfen. Dafür nur die vorhandene freigegebene Test-Hosting-/Auth-Konfiguration verwenden. Der frei zugängliche Pages-Build bleibt davon getrennt. Eine bereits veröffentlichte und dafür passende Registermeldung verwenden. Damit die Meldung sichtbar wird, muss ihre Veröffentlichung nach der Aktivierung des betreffenden Themas liegen. Alternativ einen bereits eingerichteten, nachweislich eingewilligten Testaccount mit passendem Aktivierungszeitpunkt nutzen. Keine fingierte öffentliche Registermeldung anlegen.

1. Unangemeldeten Kontobereich, freiwilliges Öffnen der Anmeldung und die Datenschutzerklärung kontrollieren. In beiden Browserprofilen anmelden. Versand und Beteiligung müssen aus bleiben.
2. In Profil A die Themenwahl speichern und die ausdrückliche Einwilligung prüfen. In Profil B die Synchronisierung, Glocke und Ungelesen-Zahl prüfen. Gelesen, ungelesen und entfernt jeweils geräteübergreifend verfolgen.
3. Einwilligung widerrufen und bestätigen, dass das private Dokument gelöscht wird und beide Sitzungen dies übernehmen. Danach für den Löschtest erneut ausdrücklich einwilligen. Anonymer Abruf und fremde UID müssen abgewiesen werden.
4. Löschaufruf in Profil A beginnen. Während der kurzen Phase vor Auth-Löschung versuchen, aus Profil B neu zu speichern. Private Daten müssen gelöscht bleiben. Auth-Löschung abschließen, Kontostatus über die geschützte Betreiberabfrage bestätigen und das Bereinigungsverfahren auf die Test-UID anwenden. Ergebnisse ohne Token oder Zugangsdaten protokollieren.

## Prüfergebnisse

- 533 Projekttests, 28 Firestore-Emulatortests und der Chromium-Lauf mit zwei unabhängigen Sitzungen bestanden.
- Der Betreiber-Emulatortest hat vorhandene Auth-Konten, Backendfehler, nachträglich erkannte administrative Löschung, wiederholte Prüfläufe und die Sperre vor Ablauf von 65 Minuten geprüft. Für die Fristprüfung wurden ausschließlich im Emulator gespeicherte Serverzeitpunkte mit zulässigen Testwerten zurückgesetzt.
- Der Produktionsbuild und der lokale Integritätsabgleich der 284 Dateien waren erfolgreich.
- Die öffentliche Datenschutzroute wurde im lokalen Produktionsbuild mit ausgeschalteten Benachrichtigungen im Browser geprüft. Firebase-Hinweis und Sperrvermerk waren sichtbar.

## Mailjet

Die [sechs Fragen aus 45.6](arbeitsauftrag-45-6.md) liegen als Entwurf vor. Für ihre Übermittlung, das kostenlose Konto ohne Zahlungsdaten, die Tracking-Konfiguration und den kontrollierten Einzeltest an das Projektpostfach liegt mit diesem Auftrag keine Freigabe vor. Der Originalnachweis anhand einer zugestellten Nachricht bleibt deshalb offen.

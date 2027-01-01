# Arbeitsauftrag 75 – Datenschutz und Suchmaschinenfreigabe

Arbeitsstand 01.01.2027. Abgleich mit dem Datenschutz-Prüfprotokoll vom 01.01.2027. Die öffentliche Datenschutzerklärung wird aus frontend/pages/privacy.tsx gerendert. Das Prüfprotokoll und vertrauliche Vertrags- und Betriebsnachweise gehören nicht ins öffentliche Repository.

## Umgesetzte Änderungen im Entwurf

Die Erklärung ergänzt Firestore und Authentifizierungsdaten, freiwilligen Standort, lokale Favoriten, installierbare Web-App, Routenlinks, berufliche Kontaktdaten, historische Quellen und öffentliche Indexierung. Freiwillige Distanzberechnung bleibt lokal. Zurücksetzen und Verlassen der Ansicht machen laufende Standortanfragen ungültig. Alle Sozialverzeichnis-Favoriten können gesammelt auf dem Gerät gelöscht werden. Der Startseitentitel entspricht dem Plattformnamen. Bestehende Schutzschalter, Löschregeln und Indexierungsvorgaben bleiben erhalten.

## Prüfregister und fehlende Betreiberbelege

| Vorgang | Beleg / nächste Prüfung |
| --- | --- |
| GitHub Pages | GitHub dokumentiert IP-Protokollierung. Für dieses Konto geltende Vertragsfassung, Anbieterrolle, Übermittlungsgrundlagen und verfügbare Logs prüfen. |
| Firebase Authentication / Firestore | Vertragsannahme und gültiges Cloud-DPA, Unterauftragsverarbeiter, Transferinstrumente und Region anhand der produktiven Konsole dokumentieren. Frankfurt ist im bisherigen Projektbericht belegt, nicht in diesem Lauf live verifiziert. |
| Konto und Einwilligung | Bestehende Checkboxen belegen keinen revisionsfähigen Nachweis. Zweckbezogene Rechtsgrundlage festlegen. Bei Einwilligung Version, Zeitpunkt und Widerruf nachweisbar gestalten. Für erforderliche Vertragsverarbeitung muss der konkrete vereinbarte Dienst feststehen. Erst danach Konto-UI und Regeln entsprechend anpassen. |
| Konto- und Gerätesitzungen | Vorhandene Löschsperre und Wartefrist von 65 Minuten erhalten. Produktivkonfiguration gegen den bereits abgenommenen Stand abgleichen. Nur bei Abweichung erneuter authentifizierter Test mit vorgesehenem Testkonto. Keine echten Kontodaten oder Screenshots ins öffentliche Repository. |
| Karten / Browserspeicher | Freigaben, Widerruf, externe Abrufe und Speicherlebensdauer je Kartenbereich im Browser abgleichen. Sozialkarte hält die Freigabe im Ansichtsstatus. Weitere Kartenbereiche können Sitzungsspeicher verwenden. Mit § 25 TDDDG ist pro Speicher und Zweck abzugleichen, ob er unbedingt erforderlich ist oder Einwilligung benötigt. |
| Outlook / Störungsmeldungen | Projektpostfach, Kontotyp, Rolle Microsofts, Transfergrundlagen und gelebte Löschpraxis belegen. Kein Geschäftskundenvertrag unterstellen. Eingabehilfen erzeugen lokale Inhalte und lösen keinen Versand aus. |
| Redaktion | Einzelfallliste für berufliche Daten und historisches Material erstellen. Quelle, Zweck, notwendige Daten, Rechtsgrundlage, Art.-14-Information und Prüffrist dokumentieren. Keine pauschale Medien- oder Art.-14-Ausnahme. Bei Widerspruch oder Gefährdung Sichtbarkeit einschließlich indexierbarer Leseansicht einzeln überprüfen. |
| Interne Nachweise | Verantwortliche Person und Ablage für Verarbeitungsverzeichnis, Interessenabwägungen, Vertragsbelege, Löschprotokoll und TOM festlegen. Rechteanfragen mit Zugang, Frist, Identitätsprüfung und Antwort dokumentieren. Datenschutzverletzungen nach Risiko bewerten, Entscheidung und gegebenenfalls Meldung nach Art. 33/34 DSGVO dokumentieren. DSFA und DSB anhand Datenarten, Betroffenenzahl, Verfahren und tatsächlicher Organisation beurteilen. |

## Suchmaschinen und Hosting

Hauptanwendung und öffentliche statische Leseansichten getrennt prüfen. Die Hauptanwendung trägt weiterhin noindex. Der Abruf der öffentlichen Sitemap am 01.01.2027 ergab 894 eindeutige URLs (893 unter teilen und eine unter wissen), ohne Konto-, Anmelde- oder Verwaltungsrouten. Die Sitemap und indexierbare Leseansichten unter wissen und teilen sind nur nach seitengenauer Prüfung personenbezogener Inhalte zur Einreichung freizugeben. Noindex ist kein Schutz für vertrauliche Dateien. Rohdaten, Logs, private Quellen und authentifizierte Inhalte aus dem öffentlichen Repository und Build ausschließen. Bestehende öffentlich indexierbare Fassungen separat prüfen.

Für die spätere Google Search Console ist eine URL-Präfix-Property mit der vollständigen Pages-Adresse geeignet. Die von Google gelieferte HTML-Datei muss unter dem Projektpfad unverändert erreichbar und dauerhaft im Build berücksichtigt sein. Für eine eigene Domain kommt DNS-Bestätigung hinzu. Eine Anmeldung, ein erfundener Bestätigungstoken, Einreichung und Tracking sind nicht Bestandteil der Vorbereitung.

Die öffentliche Website läuft unabhängig von ChatGPT. Für einen Hostingwechsel Quellcode, Build, DNS/TLS, kanonische URLs, Sitemap, Auth-Domänen, E-Mail-Links, Datenexport und Weiterleitungen gemeinsam prüfen. Die bisherige Pages-Adresse für Direktlinks und QR-Ziele erreichbar halten. Personenbezogene produktive Daten, interne Nachrichten und Gesundheitsdaten nicht ohne Prüfung von Rechtsgrundlage, Vertrag und Schutzmaßnahmen an KI-Dienste oder öffentliche Repositories übermitteln.

## Aktivierung geplanter Funktionen

Mailjet-Newsletter, persönliche Benachrichtigungen, Beiträge und Kommentare, digitale Arbeitsgruppen, Kinder- und Jugendbeteiligung, Petitionen und Umfragen, geschützte Foto-/Dokumenteneinreichungen sowie Spenden und Finanzierung benötigen vor Freigabe jeweils eine dokumentierte Datenfluss- und Zugriffsprüfung, Rechtsgrundlagen, Empfänger- und Vertragsprüfung, Aufbewahrung, Widerruf und Löschung. Bei Minderjährigen Art. 8 DSGVO prüfen. Politische Präferenzen, Gesundheitsangaben und sensible Anhänge verlangen die gesonderte Prüfung von Art. 9 und 35. Für Mailjet sind Anmelde- und Abmeldenachweise sowie deaktiviertes Tracking zu prüfen. Für Uploads gelten zusätzlich die offenen Prüfungen aus Arbeitsauftrag 74.2. Testbetrieb und produktive Veröffentlichung getrennt dokumentieren.

## Quellen

- [DSGVO](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX%3A32016R0679)
- [§ 25 TDDDG](https://www.gesetze-im-internet.de/ttdsg/__25.html)
- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection)
- [Firebase Datenschutz](https://firebase.google.com/support/privacy)
- [Firestore Standorte](https://firebase.google.com/docs/firestore/locations)
- [Google Cloud DPA](https://cloud.google.com/terms/data-processing-addendum)
- [Search Console Bestätigung](https://support.google.com/webmasters/answer/9008080?hl=de)

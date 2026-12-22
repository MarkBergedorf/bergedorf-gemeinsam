# Arbeitsauftrag 68 – Beitragsverwaltung und Bürgerbeteiligung

## Befund am 22. Dezember 2026

Die öffentliche GitHub-Pages-Fassung authentifiziert Konten über Firebase Authentication. Die Authentifizierung vergibt jedoch keine Schreibrechte im Beitragsbereich. Der Pages-Workspace lädt seinen statischen Redaktionsstand, leitet Schreib- und Uploadaktionen an eine Sperrfunktion und exportiert für den Beitragseditor `BackendUnavailable`. Ein bestätigtes Konto kann dadurch keinen Beitrag erstellen. Eine Verbindung des Editors zu Firebase wurde in diesem Stand noch nicht eingerichtet.

| Baustein | Vorhanden und weiterzuverwenden | Grenze des produktiven Stands |
| --- | --- | --- |
| Anliegen, Erfahrung, Geschichte, Politik, Veranstaltungen, Einrichtungen | Felddefinitionen und Fachprüfungen in `lib/workspace.mjs`, Eingabekomponenten in `app/content-fields.tsx` | Der vollständige Beitragseditor ist im öffentlichen Workspace ein Platzhalter. |
| Eigene Beiträge | Entwurfs-, Einreichungs-, Rückzugs- und Löschaktionen in `lib/workspace.mjs`, Ansichten in `app/contributions.tsx` | Die vorhandene Workspace-API erwartet einen SQL-Speicheradapter und wird von GitHub Pages nicht bereitgestellt. |
| Moderation und Meldungen | Prüfansicht, Meldungsformulare und Fallaktionen | Keine produktive Anbindung für allgemeine Beiträge. Die Firestore-Gruppenmeldungen haben einen eigenen Anwendungsbereich. |
| Arbeitsgruppen | Firebase-Client, Rules, Indizes, Kontoexport und Betreiberabläufe für das Arbeitsgruppenmodell | Gruppenmitgliedschaft und Arbeitsinhalt ersetzen keinen allgemeinen Bürgerbeitrag. Gruppenfreigaben sind unabhängig. |
| Redaktionelle Auslieferung | Statischer Datenexport und redaktioneller Teilen- und Lesekatalog | Bürgerbeiträge, einschließlich moderierter Beiträge, bleiben aus den redaktionellen Exporten ausgeschlossen. |

## Bedingungen für die produktive Abnahme

- Die fachlichen Feldregeln und vorhandenen Komponenten wiederverwenden. Vor einer produktiven Speicherung müssen die Eigentümerschaft, erlaubte Statuswechsel, Umfang der Schreibvorgänge und Moderationsrechte im Backend durchgesetzt sein.
- Den Testzugang serverseitig getrennt von der öffentlichen Aktivierung begrenzen. Ein verifiziertes Postfach allein belegt keine Volljährigkeit. Minderjährige bis zur gesonderten Klärung ausschließen.
- Entwürfe und Meldungen privat behandeln. Öffentliche Ansichten dürfen ausschließlich den moderierten Veröffentlichungsstand beziehen. Die Redaktions- und Exportdatenflüsse bleiben getrennt.
- Export, Löschung und Behandlung von Moderationsdaten in den bestehenden geschützten Kontolöschablauf einbeziehen und am Testkonto vollständig prüfen.
- Für den produktiven Test werden ein bestätigtes Standard-Testkonto, ein berechtigter Moderationszugang und Zugriff auf die aktuelle Konfiguration des produktiven Firebase-Projekts benötigt. Bestehende Regeln, Sperren, Tarif und Veröffentlichungsfreigaben gelten weiter.

## Prüfergebnis

Die vorhandene Arbeitsgruppen-Suite wurde mit lokalem Firebase Auth und Firestore ausgeführt. Alle 20 Tests bestanden. Das bestätigt die dort geprüften Gruppenfunktionen und Zugriffsgrenzen. Die allgemeine Beitragserstellung ist am produktiven Backend noch nicht abgenommen.

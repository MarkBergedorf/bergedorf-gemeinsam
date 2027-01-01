# Arbeitsauftrag 75.3 – Einwilligungsnachweis für freiwillige Vorabkonten

Arbeitsstand. Der Entwurf enthält die erste Version des Einwilligungstextes und einen getrennten privaten Firestore-Pfad. Er ist noch nicht produktiv. Das Register vermeidet Kopien der E-Mail-Adresse und der Firebase-Kontonutzerdaten. Die Zuordnung läuft über den Dokumentpfad mit der UID. Die Version verweist auf den vollständigen Wortlaut im Quellcode, der bei einer späteren Textänderung unverändert archiviert werden muss.

## Freigabebedingungen

- Bei Passwortregistrierung und beim ersten vollständigen E-Mail-Link-Anmeldefluss muss die aktive Zustimmung beim Speichern noch nachvollziehbar sein. Firebase Authentication und Firestore bilden keine gemeinsame Transaktion. Fehler nach der Auth-Kontoanlage müssen sichtbar bleiben und über eine neue aktive Einwilligung behebbar sein. Ein fehlender Nachweis bleibt als solcher erkennbar. Ein fehlgeschlagener Schreibvorgang darf keinen grünen Abschlussstatus auslösen.
- Bestehende Konten erhalten weder automatisch noch durch Betreiberaktionen einen Zustimmungsnachweis. Kontolöschung bleibt auch ohne Nachweis erreichbar. Widerruf und Löschung müssen zusammen getestet werden, einschließlich Teilfehlern und konkurrierenden Sitzungen.
- Der Betreiberzugang benötigt zusätzlich zum bestehenden Mitarbeitereintrag eine eigene serverseitig gesetzte Berechtigung. Der bisherige Veröffentlichungsschlüssel besitzt diese Berechtigung nicht. Betreibervermerke und Berichtigungen gehören in einen getrennten, nachvollziehbaren Verlauf.
- Löschfälle werden zweckbezogen entschieden. Das produktive Löschverfahren muss vor einer Aktivierung den sicheren Umgang mit Nachweisen vollständig unterstützen. Eine technische Wartezeit für den vorhandenen Sperrvermerk ist keine allgemeine Aufbewahrungsfrist.
- Vor Veröffentlichung müssen Rechte, Vertragsvoraussetzungen für den betroffenen Datenfluss, die Integration in das Anmeldeformular, die Betreuung älterer Konten, die geschützte Betreiberoberfläche und die produktive Bereitstellung der Regeln geprüft sein. Die Datenschutzerklärung beschreibt erst den tatsächlich bereitgestellten Stand.

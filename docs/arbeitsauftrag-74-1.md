# Arbeitsauftrag 74.1 – Bildgestaltung und offener Datei-Upload

Die Gaststättenillustration nutzt auf breiteren Bildschirmen 45 Prozent der Kachel und deren volle Höhe. Sie steht auf dem Smartphone unter dem Text. Die Kachelvorschau füllt ihre Fläche mit proportionalem Anschnitt. Die Großansicht zeigt das gesamte Bild. Alle sechs WebP-Großfassungen behalten die Originalmaße. Die unveränderten Quellen bleiben im bestehenden ZIP archiviert.

## Offener Folgepunkt aus Arbeitsauftrag 74

Stand 31.12.2026. Gesucht ist ein Upload für Fotos, Postkarten, Briefe und Dokumente durch bestätigte Konten, mit Rechteerklärung und redaktioneller Freigabe. Der bisherige Einreichungsweg für Texte bleibt verfügbar.

Für einen begrenzten Einstieg eignet sich die bereits vorhandene Firestore-Datenbank im Spark-Tarif. Eine private Unterkollektion je Erinnerung könnte je Datei ein binäres Bytes-Feld und einen getrennten Moderationsstatus speichern. Als erste Grenze sind höchstens drei Dateien mit je 512 KiB vorgesehen, ohne Aufteilung großer Dateien. Das bleibt pro Dokument unter 1 MiB. Das Verfahren deckt geeignete JPEG- und PNG-Dateien sowie kleinere PDFs ab. Umfangreiche Scans liegen außerhalb dieses Rahmens. Der Betreiber muss Umfang, feste Aufbewahrungsfrist und die Rechtsgrundlagen vor einer Aktivierung bestätigen.

Vor einer Umsetzung sind die produktionsnahen Regeln im Emulator zu prüfen. Für den Upload sind bestätigtes Konto, Eigentümerzuordnung, eine Freigabe zum Beitragsverfahren, feste Dateianzahl und Byte-Grenze sowie Löschsperren zu erzwingen. Redaktionelle Zugriffe erfolgen nur über die vorhandenen berechtigten Rollen. Eigentümer dürfen den Status nicht auf veröffentlicht setzen. Dateityp und tatsächlicher Inhalt müssen vor der Freigabe überprüft werden. Dateivorschauen, Export, Rücknahme, Löschung mitsamt Unterdokumenten sowie die Kontrolle der kostenlosen Kontingente gehören in die Abnahme. Eine öffentliche Fassung ist erst nach Rechteprüfung und bewusster Übernahme in die veröffentlichte Redaktion zulässig.

Cloud Storage for Firebase setzt Blaze voraus und scheidet für den bestehenden Spark-Tarif aus. Firestore bleibt innerhalb seiner kostenlosen Kontingente nutzbar. Es wurde kein Upload aktiviert und keine produktive Firebase-Regel geändert.

Quellen, geprüft am 31.12.2026
- [Firebase – Firestore-Kontingente und technische Grenzen](https://firebase.google.com/docs/firestore/quotas)
- [Firebase – Firestore-Datentypen einschließlich Bytes](https://firebase.google.com/docs/firestore/manage-data/data-types)
- [Firebase – Zugriffsregeln für untergeordnete Dokumente](https://firebase.google.com/docs/firestore/security/rules-structure)
- [Firebase – Blaze-Anforderung für Cloud Storage](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)

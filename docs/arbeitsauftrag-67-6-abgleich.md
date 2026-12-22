# Arbeitsauftrag 67.6 – Feldabgleich der statischen Leseansichten

| Öffentliche Datenquelle | Prüfung im Produktionsbuild |
| --- | --- |
| 150 veröffentlichte Tourismusprofile | Wiederverwendete Haupt- und Zusatzquellen, Orts- und Zugangsangaben, Aktualität, Fahrradinformationen sowie Namen und Beschreibungen der Routenstationen. Die HTML-Ansicht ergänzt Kartenstationen und Links auf die beschriebenen Orte. |
| 138 redaktionelle Fachartikel zu Einsamkeit | Abschnittstitel, vollständige Absatztexte und verknüpfte Quellen. Die HTML-Ausgabe nennt auch die redaktionell dokumentierten Grenzen des Nachweises. |
| Freigegebene Fotografien historischer Begegnungsorte | Bildnummer, Titel und Bildbeschreibung aus den zulässigen Varianten derselben Freigabefunktion. Die statische Ausgabe übernimmt beschreibende Angaben und keine zusätzlichen Bilddateien. |
| Legende der Geschichtskarte | Die statische Ansicht rendert und prüft die vollständige interaktive Legendenkomponente einschließlich Kartenzeichen und verlinkter Quellen. Die Legende ist unmittelbar geöffnet. |
| Mitwirkungsübersicht | Alle Förderwege mit Detailtext, Originalquelle und Verfügbarkeitsstatus sowie die Beschreibungen aller Projektstatus aus den gemeinsam verwendeten Daten. |
| Mietratgeber und Rente | Die bestehenden Kapitel-, Quellen- und Rententabellenprüfungen laufen weiterhin. |

Die GitHub-Pages-App bezieht ihren Workspace aus der statischen öffentlichen Zustandsdatei. Ihre öffentliche Backend-Lese-API bleibt laut `pages/backend-client.mjs` deaktiviert. Dieser Abgleich bindet kein Backend an und liest keine Konten, Nutzerbeiträge oder privaten Projektdaten aus.

Der Produktionsbuild bricht bei den oben beschriebenen Prüfgruppen ab, wenn eine erwartete Leseansicht, ein geprüftes Feld oder ein Nachweis fehlt. Die Prüfung deckt diese Datenbestände ab. Sie ersetzt nicht den noch fehlenden feldweisen Vollständigkeitsnachweis für alle öffentlichen Oberflächen. Weiter offen sind insbesondere frei im JSX redigierte Texte und Tabellen außerhalb dieser Datenbestände, die Zuordnung aller Aufklappinformationen und die vollständige Behandlung weiterer vorhandener redaktioneller Spezialansichten. Auftrag #155 bleibt bis zum Gesamtnachweis offen.

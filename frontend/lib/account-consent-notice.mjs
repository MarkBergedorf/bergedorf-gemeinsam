const originalNotice = Object.freeze({
  purpose: 'advance-account',
  version: 'advance-account-v1',
  paragraphs: Object.freeze([
    'Ich möchte freiwillig ein Benutzerkonto bei Bergedorf gemeinsam vorab anlegen. Ich willige ein, dass meine E-Mail-Adresse, meine interne Kontokennung und die für die gewählte Anmeldung erforderlichen Daten zur Einrichtung und Verwaltung dieses Kontos verarbeitet werden.',
    'Weitergehende Funktionen sind derzeit nicht verfügbar. Öffentliche Inhalte kann ich ohne Konto nutzen. Für spätere Funktionen wird eine gegebenenfalls erforderliche zusätzliche Einwilligung gesondert abgefragt.',
    'Ich kann meine Einwilligung jederzeit mit Wirkung für die Zukunft in der Kontoverwaltung widerrufen. Mit dem Widerruf kann ich das auf dieser Grundlage geführte Konto nicht weiter nutzen und kann es löschen.',
  ]),
});

export const advanceAccountNotice = Object.freeze({
  purpose:'advance-account',
  version:'advance-account-v2',
  paragraphs:Object.freeze([
    'Ich möchte freiwillig ein Benutzerkonto bei Bergedorf gemeinsam erstellen. Ich willige ein, dass Mark Petersen als Betreiber der Bürgerplattform Bergedorf gemeinsam meine E-Mail-Adresse, meine interne Kontokennung und die für die gewählte Anmeldemethode erforderlichen personenbezogenen Daten zur Einrichtung und Verwaltung meines Benutzerkontos verarbeitet.',
    'Hierfür wird Firebase Authentication von Google eingesetzt. Der Anmeldedienst verarbeitet Anmelde- und Kontodaten in den Vereinigten Staaten von Amerika (USA).',
    'Ich kann meine Einwilligung jederzeit mit Wirkung für die Zukunft in meiner Kontoverwaltung widerrufen. Ohne diese Einwilligung kann ich mein darauf beruhendes Benutzerkonto nicht weiter nutzen. Die Rechtmäßigkeit der bis zum Widerruf erfolgten Verarbeitung bleibt unberührt.',
    'Öffentliche Inhalte sind ohne Benutzerkonto zugänglich. Zusätzliche Beteiligungsfunktionen stehen noch nicht zur Verfügung. Soweit sie eine Einwilligung erfordern, wird diese gesondert abgefragt.',
    'Weitere Informationen zur Verarbeitung, Datenübermittlung, Speicherdauer und zu meinen Datenschutzrechten finde ich in der Datenschutzerklärung.',
  ]),
});
export const advanceAccountNotices=Object.freeze({
  [originalNotice.version]:originalNotice,
  [advanceAccountNotice.version]:advanceAccountNotice,
});

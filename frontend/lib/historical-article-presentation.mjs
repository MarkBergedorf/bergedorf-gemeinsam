const unique = values => [...new Set(values)];

export function historicalRelatedPlaces(links) {
  const grouped = new Map();
  for (const {id, relation} of links) {
    grouped.set(id, unique([...(grouped.get(id) ?? []), relation]));
  }
  return grouped;
}

export function historicalArticlePresentation(place) {
  const phases = [...new Map(place.phases.map(phase => [JSON.stringify(phase), phase])).values()];
  let summary = place.socialFunction?.trim() ?? '';
  const statements = phases.map(phase => phase.statement.trim()).filter(Boolean);
  for (const statement of statements.sort((a,b) => b.length-a.length)) {
    if (!summary) break;
    if (statement.includes(summary) && (statement === summary || statement.startsWith(summary+' ') && /[.!?]$/.test(summary))) {
      summary = '';
    } else if (summary.startsWith(statement+' ') && /[.!?]$/.test(statement)) {
      summary = summary.slice(statement.length).trim();
    }
  }
  const questions = unique(place.openQuestions);
  if (place.id !== 'eldorado') return {summary, phases, questions};

  const post = phases.find(phase => phase.name === 'Post, Luftpost und Café Kabuff');
  const corleis = phases.find(phase => phase.name === 'Übernahme durch T. Corleis');
  const eldorado = phases.find(phase => phase.name === 'Eldorado und spätere Übernahme');
  const residential = phases.find(phase => phase.name === 'Spätere Wohnnutzung des Gebäudes');
  const address = phases.find(phase => phase.name === 'Abgleich der erinnerten Anschrift');
  if (![post, corleis, eldorado, residential, address].every(Boolean)) return {summary, phases, questions};

  const superseded = new Set(['Post / Luftpost', 'Café Kabuff', 'Eldorado', 'Erinnerte Betriebsfolge von der Post zum Eldorado']);
  const earlierAccounts = phases.filter(phase => superseded.has(phase.name));
  const additionalPhases = phases.filter(phase =>
    !superseded.has(phase.name) && ![post, corleis, eldorado, residential, address].includes(phase));
  const mergedPhases = [
    {
      ...post,
      statement: post.statement + ' In einer früheren Schilderung verwendete Köcher für Post beziehungsweise Luftpost die Bezeichnung „Kifferkneipe“.',
      sources: unique([...post.sources, ...earlierAccounts.flatMap(phase => phase.sources)]),
    },
    corleis,
    eldorado,
    residential,
    address,
    ...additionalPhases,
  ];
  return {
    summary: '',
    phases: mergedPhases,
    questions: questions.filter(question => ![
      'Hausnummer, Phasenfolge und Namen durch Adressbücher/Anzeigen bestätigen.',
      'Keine Zuordnung zu anderen Weidenbaumsweg-Orten ohne Beleg.',
      'Phasenfolge und Betreiber durch historische Adressbücher, Anzeigen und gegebenenfalls Bauakten prüfen; keine Hausnummer oder Koordinate ergänzen, bevor die Parzelle gesichert ist.',
    ].includes(question)),
  };
}

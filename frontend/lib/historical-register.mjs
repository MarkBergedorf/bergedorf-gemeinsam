import baselinePlaces from './historical-places-4.json' with {type:'json'};
import baselineNumbers from './historical-directory-numbers.json' with {type:'json'};
import baselineSources from './historical-sources-4.json' with {type:'json'};
import editorial from './historical-auftrag48.json' with {type:'json'};

import followup from './historical-auftrag49-1.json' with {type:'json'};
import latest from './historical-auftrag49-2.json' with {type:'json'};
import research from './historical-auftrag49-3.json' with {type:'json'};

import newPlaces from './historical-auftrag50.json' with {type:'json'};

import station from './historical-standort-bahnhof.json' with {type:'json'};

import witnesses from './historical-auftrag52.json' with {type:'json'};

import wiesnerring from './historical-auftrag55.json' with {type:'json'};

import consolidated from './historical-auftrag63.json' with {type:'json'};

export const historicalCanonicalId = id => id === 'udo-70' ? 'bei-alex' : id;

const unique = values => [...new Set(values)];

const originalPlaces = [
  ...baselinePlaces.map(place => {
    const update = editorial.updates[place.id];
    if (!update) return place;
    return {
      ...place,
      ...update,
      aliases: unique([...place.aliases, ...(update.aliases ?? [])]),
      phases: [...place.phases, ...update.phases],
      sources: unique([...place.sources, ...update.sources]),
      related: [...place.related, ...(update.related ?? [])],
      ...(update.address && update.address !== place.address ? {priorAddress:place.address} : {}),
    };
  }),
  ...editorial.places,
  ...newPlaces.places,
  ...witnesses.places,
  ...wiesnerring.places,
];
function applyFollowup(place, updates) {
  const update = updates[place.id];
  if (!update) return place;
  const {additionalAliases, additionalQuestions, phaseEdits, ...fields} = update;
  return {
    ...place,
    ...fields,
    ...(additionalAliases ? {aliases: unique([...place.aliases, ...additionalAliases])} : {}),
    ...(additionalQuestions ? {openQuestions: unique([...place.openQuestions, ...additionalQuestions])} : {}),
    phases: [...place.phases.map(phase => phaseEdits?.[phase.name] ?? phase), ...update.phases],
    sources: unique([...place.sources, ...update.sources]),
    related: [...place.related.filter(link => !update.replaceRelated?.includes(link.id)), ...(update.related ?? [])],
    ...(update.address && update.address !== place.address
      ? {priorAddresses: unique([...(place.priorAddresses ?? [place.priorAddress].filter(Boolean)), place.address])}
      : {}),
    editorialUpdate: update.editorialUpdate ?? '2026-12-06',
  };
}

const revisedPlaces = [followup, latest, research, station, witnesses, consolidated].reduce(
  (places, revision) => places.map(place => applyFollowup(place, revision.updates)),
  originalPlaces,
);

const udo = revisedPlaces.find(place => place.id === 'udo-70');
export const places = revisedPlaces.filter(place => historicalCanonicalId(place.id) === place.id).map(place => {
  if (place.id !== 'bei-alex') return place;
  return {
    ...place,
    aliases: unique([...place.aliases, udo.name, ...udo.aliases]),
    images: unique([...place.images, ...udo.images]),
    sources: unique([...place.sources, ...udo.sources]),
    openQuestions: unique([...place.openQuestions, ...udo.openQuestions]),
    priorAddresses: unique([...(place.priorAddresses ?? [place.priorAddress].filter(Boolean)), udo.address]),
    phases: [...place.phases, ...udo.phases],
    reportRefs: unique([...place.reportRefs, ...udo.reportRefs]),
    related: [...place.related, ...udo.related.filter(link => historicalCanonicalId(link.id) !== place.id && !place.related.some(current => current.id === link.id))],
  };
});

export const directoryNumbers = {
  ...baselineNumbers,
  ...Object.fromEntries([...editorial.places, ...newPlaces.places, ...witnesses.places, ...wiesnerring.places].map(place => [place.id, place.number])),
};
export const sources = [...baselineSources, ...editorial.sources, ...followup.sources, ...latest.sources, ...research.sources, ...newPlaces.sources, ...station.sources, ...witnesses.sources, ...wiesnerring.sources, ...consolidated.sources];

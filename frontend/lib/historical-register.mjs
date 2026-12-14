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
  const {additionalAliases, additionalQuestions, ...fields} = update;
  return {
    ...place,
    ...fields,
    ...(additionalAliases ? {aliases: unique([...place.aliases, ...additionalAliases])} : {}),
    ...(additionalQuestions ? {openQuestions: unique([...place.openQuestions, ...additionalQuestions])} : {}),
    phases: [...place.phases, ...update.phases],
    sources: unique([...place.sources, ...update.sources]),
    related: [...place.related.filter(link => !update.replaceRelated?.includes(link.id)), ...(update.related ?? [])],
    ...(update.address && update.address !== place.address
      ? {priorAddresses: unique([...(place.priorAddresses ?? [place.priorAddress].filter(Boolean)), place.address])}
      : {}),
    editorialUpdate: update.editorialUpdate ?? '2026-12-06',
  };
}

export const places = [followup, latest, research, station, witnesses].reduce(
  (places, revision) => places.map(place => applyFollowup(place, revision.updates)),
  originalPlaces,
);

export const directoryNumbers = {
  ...baselineNumbers,
  ...Object.fromEntries([...editorial.places, ...newPlaces.places, ...witnesses.places, ...wiesnerring.places].map(place => [place.id, place.number])),
};
export const sources = [...baselineSources, ...editorial.sources, ...followup.sources, ...latest.sources, ...research.sources, ...newPlaces.sources, ...station.sources, ...witnesses.sources, ...wiesnerring.sources];

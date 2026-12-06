import baselinePlaces from './historical-places-4.json' with {type:'json'};
import baselineNumbers from './historical-directory-numbers.json' with {type:'json'};
import baselineSources from './historical-sources-4.json' with {type:'json'};
import editorial from './historical-auftrag48.json' with {type:'json'};

const unique = values => [...new Set(values)];

export const places = [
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
];
export const directoryNumbers = {
  ...baselineNumbers,
  ...Object.fromEntries(editorial.places.map(place => [place.id, place.number])),
};
export const sources = [...baselineSources, ...editorial.sources];

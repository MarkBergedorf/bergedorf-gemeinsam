import baseline from './historical-street-reference-data.json' with {type:'json'};
import additions from './historical-street-auftrag49.json' with {type:'json'};

export const historicalStreets = [
  ...baseline.filter(street => !additions.some(addition => addition.name === street.name && !street.results.length)),
  ...additions,
];

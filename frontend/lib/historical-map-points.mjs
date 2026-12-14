import legacyPoints from './historical-map-points-1.json' with {type:'json'};
import additions from './historical-map-auftrag49.json' with {type:'json'};

import followupPoints from './historical-map-auftrag49-1.json' with {type:'json'};
import latestPoints from './historical-map-auftrag49-2.json' with {type:'json'};
import researchPoints from './historical-map-auftrag49-3.json' with {type:'json'};

import newPoints from './historical-map-auftrag50.json' with {type:'json'};

import stationPoints from './historical-map-bahnhof.json' with {type:'json'};
import wiesnerringPoint from './historical-map-auftrag55-1.json' with {type:'json'};

const revisedStationIds = new Set(stationPoints.map(point => point.id));

// The modern location of Mendelstraße 26g replaces the previous general house reference.
export const historicalLocationPoints = [
  ...legacyPoints.filter(point => point.id !== 'time').map(point =>
    point.landmark || point.precision ? point : {...point, precision:'address'}),
  ...researchPoints.filter(point => !revisedStationIds.has(point.id)),
  ...latestPoints,
  ...additions,
  ...followupPoints.filter(point => !revisedStationIds.has(point.id)),
  ...newPoints,
  ...stationPoints,
  ...wiesnerringPoint,
];
const byPlace = new Map();
for (const point of historicalLocationPoints) {
  if (point.landmark) continue;
  const points = byPlace.get(point.id) ?? [];
  points.push(point);
  byPlace.set(point.id, points);
}

export const historicalMapPointsFor = id => byPlace.get(id) ?? [];

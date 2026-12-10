import test from 'node:test';
import assert from 'node:assert/strict';
import update from '../lib/historical-auftrag49-1.json' with {type:'json'};
import {places, directoryNumbers, sources} from '../lib/historical-register.mjs';
import {historicalDirectoryStats, historicalMapPoint, historicalStreet} from '../lib/historical-directory.mjs';
import {historicalPlaceHref} from '../lib/loneliness-local.mjs';
import {clusterPoints} from '../lib/map-clusters.mjs';

test('Ergänzungen sind Teil der nummerierten Einzelartikel und verlinken gültige Quellen', () => {
  assert.equal(places.length, 169);
  assert.equal(new Set(Object.values(directoryNumbers)).size, 169);
  const knownSources = new Set(sources.map(source => source.id));
  for (const [id, supplement] of Object.entries(update.updates)) {
    const place = places.find(place => place.id === id);
    assert.ok(place && historicalPlaceHref(id).endsWith('ort=' + id), id);
    for (const phase of supplement.phases) assert.ok(place.phases.includes(phase), id);
    for (const phase of supplement.phases) {
      assert.ok(phase.sources.length && phase.sources.every(src => knownSources.has(src)), id);
    }
  }
  assert.match(places.find(place => place.id === 'stadt-schleswig').address, /Alte Holstenstraße 18.*Große Straße 27/);
  assert.equal(historicalMapPoint('kaisergarten'), null);
  for (const id of ['colosseum', 'hitschers-gesellschaftshaus', 'portici']) {
    assert.equal(historicalStreet(places.find(place => place.id === id)), 'Neuer Weg');
  }
  assert.equal(historicalMapPoint('schlosscafe').precision, 'documented');
});

test('Überlieferte Läden in der Bahnhofszeile teilen einen ungefähren Marker mit Einzelartikeln', () => {
  const ids = Object.keys(update.updates).filter(id => update.updates[id].sources.includes('a491-db') && !['bahnhofsgaststaetten','bahnhofsklause'].includes(id));
  const points = ids.map(historicalMapPoint);
  assert.equal(points.length, 12);
  assert.ok(points.every(point => point?.precision === 'approximate'));
  const [cluster, ...others] = clusterPoints(points, p => ({x: p.lon, y: p.lat}), 0);
  assert.deepEqual(others, []);
  assert.deepEqual(cluster.entries.map(p => p.id), ids);
  const {mapped, streetReferenced, mapEntries, unlocated} = historicalDirectoryStats();
  assert.deepEqual({mapped, streetReferenced, mapEntries, unlocated}, {mapped:95, streetReferenced:61, mapEntries:156, unlocated:13});
});

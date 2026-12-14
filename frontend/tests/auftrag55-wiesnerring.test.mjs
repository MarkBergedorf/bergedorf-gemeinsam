import assert from 'node:assert/strict';
import test from 'node:test';
import {directoryNumbers, places, sources} from '../lib/historical-register.mjs';
import {historicalPlaceHref} from '../lib/loneliness-local.mjs';

test('Wiesnerring ist ein eigener, quellenbezogener Textartikel mit offenem Standort', () => {
  const id = 'gaststaette-wiesnerring';
  const matches = places.filter(place => /wiesnerring/i.test(place.name));
  assert.deepEqual(matches.map(place => place.id), [id]);
  const [place] = matches;
  assert.equal(directoryNumbers[id], '173');
  assert.match(historicalPlaceHref(id), /ort=gaststaette-wiesnerring$/);
  assert.equal(place.geolocationStatus, 'area_only');
  assert.equal(place.coordinates, null);
  assert.match(place.address, /historische Hausnummer offen/);
  assert.deepEqual(place.images, []);
  assert(place.phases.some(phase => phase.status === 'erinnerung' && phase.statement.includes('Otto Witthans')));
  const sourceIds = new Set(sources.map(source => source.id));
  for (const source of [...place.sources, ...place.phases.flatMap(phase => phase.sources)]) {
    assert(sourceIds.has(source), source);
  }
  assert(!places.some(other => /hinten am bagger/i.test(other.name)));
});

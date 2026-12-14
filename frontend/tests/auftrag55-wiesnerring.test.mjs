import assert from 'node:assert/strict';
import test from 'node:test';
import {directoryNumbers, places, sources} from '../lib/historical-register.mjs';
import {historicalMapPoint, historicalLocationCategory} from '../lib/historical-directory.mjs';
import {historicalPlaceHref} from '../lib/loneliness-local.mjs';

test('Wiesnerring ist ein eigener, quellenbezogener Textartikel mit amtlichem Adressbezug', () => {
  const id = 'gaststaette-wiesnerring';
  const matches = places.filter(place => /wiesnerring/i.test(place.name));
  assert.deepEqual(matches.map(place => place.id), [id]);
  const [place] = matches;
  assert.equal(directoryNumbers[id], '173');
  assert.match(historicalPlaceHref(id), /ort=gaststaette-wiesnerring$/);
  assert.equal(historicalLocationCategory(place), 'address');
  const point = historicalMapPoint(id);
  assert.equal(point.referenceAddress, 'Wiesnerring 3, 21035 Hamburg');
  assert.deepEqual([point.lat, point.lon], [53.48272120824459, 10.19919408415731]);
  assert.match(point.basis, /heutigen amtlichen Adresspunkt/);
  assert.equal(place.coordinates, null);
  assert.match(place.address, /Wiesnerring 3.*Kirsten Loessel/);
  assert.match(place.phases.at(-1).statement, /schloss die Gaststätte im Jahr 2000/);
  assert.match(place.phases.at(-1).statement, /1. Januar 2001.*Restetrinken.*letzte reguläre Öffnungstag ist unbekannt/);
  assert.deepEqual(place.images, []);
  assert(place.phases.some(phase => phase.status === 'erinnerung' && phase.statement.includes('Otto Witthans')));
  const sourceIds = new Set(sources.map(source => source.id));
  for (const source of [...place.sources, ...place.phases.flatMap(phase => phase.sources)]) {
    assert(sourceIds.has(source), source);
  }
  assert(!places.some(other => /hinten am bagger/i.test(other.name)));
});

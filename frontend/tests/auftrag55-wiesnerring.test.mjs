import assert from 'node:assert/strict';
import test from 'node:test';
import {directoryNumbers, places, sources} from '../lib/historical-register.mjs';
import {historicalMapPoint, historicalLocationCategory} from '../lib/historical-directory.mjs';
import {historicalPlaceHref} from '../lib/loneliness-local.mjs';

test('Wiesnerring ist ein eigener, quellenbezogener Textartikel mit amtlichem Adressbezug', () => {
  const id = 'gaststaette-wiesnerring';
  const matches = places.filter(place => /gaststätte wiesnerring/i.test(place.name));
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
  const closure = place.phases.at(-1);
  assert.match(closure.statement, /Pinnau erinnert die Schließung Mitte der 1990er-Jahre/);
  assert.match(closure.statement, /im Jahr 2000 bereits abgeschlossen.*Restetrinken mit Ausräumen am 1. Januar 2001/);
  assert.deepEqual(place.images, []);
  assert(place.phases.some(phase => phase.status === 'erinnerung' && phase.statement.includes('Otto Witthans')));
  const sourceIds = new Set(sources.map(source => source.id));
  for (const source of [...place.sources, ...place.phases.flatMap(phase => phase.sources)]) {
    assert(sourceIds.has(source), source);
  }
  const family = place.phases.find(phase => phase.sources.includes('a61-loessel'));
  assert.equal(family.status, 'erinnerung');
  assert.match(family.statement, /27. September 1974.*Itze Ebermann.*26 Jahre/);
  assert.doesNotMatch(place.phases.map(phase => phase.statement).join(' '), /1972/);
  assert.doesNotMatch(JSON.stringify(place), /\bMike\b/);
});

test('Katendeich und Zum Bagger sind eigenständige Begegnungsorte mit belegten Ortsbezügen', () => {
  const cases = [
    {id: 'klubheim-sportplatz-katendeich', number: '174', period: /Rund 33 Jahre/, address: /Katendeich 14/},
    {id: 'zum-bagger-wiesnerring', number: '175', period: /Nutzungszeitraum noch offen/, address: /genauer Treffpunkt offen/},
  ];
  for (const {id,number,period,address} of cases) {
    const matches = places.filter(place => place.id === id);
    assert.equal(matches.length, 1);
    const [place] = matches;
    assert.equal(directoryNumbers[id], number);
    assert.equal(historicalMapPoint(id), null);
    assert.equal(place.coordinates, null);
    assert.deepEqual(place.images, []);
    assert.match(place.phases[0].period, period);
    assert.match(place.address, address);
  }
  const bagger = places.find(place => place.id === 'zum-bagger-wiesnerring');
  assert.match(bagger.phases[0].statement, /Schätzung etwa 200 Meter/);
  assert.match(bagger.phases[1].statement, /am besten belegte Bezug/);
});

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
  assert.match(place.phases.at(-1).statement, /schloss die Gaststätte im Jahr 2000/);
  assert.match(place.phases.at(-1).statement, /1. Januar 2001.*Restetrinken.*letzte reguläre Öffnungstag ist unbekannt/);
  assert.deepEqual(place.images, []);
  assert(place.phases.some(phase => phase.status === 'erinnerung' && phase.statement.includes('Otto Witthans')));
  const sourceIds = new Set(sources.map(source => source.id));
  for (const source of [...place.sources, ...place.phases.flatMap(phase => phase.sources)]) {
    assert(sourceIds.has(source), source);
  }
  assert.match(place.phases[0].statement, /Maik.*Gaststätte seines Vaters nicht übernahm/);
  const familyEstimate = place.phases.find(phase => phase.sources.includes('a553-loessel'));
  assert.equal(familyEstimate.status, 'erinnerung');
  assert.match(familyEstimate.period, /1972 bis 2000.*vorläufiger Familienerinnerung/);
  assert.match(familyEstimate.statement, /rund 28 Jahren.*durchgehende Bewirtschaftung.*vorläufige Familienerinnerungen.*Mutter überprüfen/);
  assert.match(familyEstimate.statement, /Eröffnungsjahr.*frühere Betreiber.*ungeklärt/);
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

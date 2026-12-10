import test from 'node:test';
import assert from 'node:assert/strict';
import update from '../lib/historical-auftrag49-2.json' with {type:'json'};
import {places, directoryNumbers, sources} from '../lib/historical-register.mjs';
import {historicalMapPoint, historicalStreet} from '../lib/historical-directory.mjs';
import {historicalMapPointsFor} from '../lib/historical-map-points.mjs';

test('Neue Befunde ergänzen bestehende Nummern, Phasen und Quellen', () => {
  assert.equal(places.length, 169);
  assert.equal(new Set(Object.values(directoryNumbers)).size, 169);
  const knownSources = new Set(sources.map(source => source.id));
  for (const [id, supplement] of Object.entries(update.updates)) {
    const place = places.find(place => place.id === id);
    assert.ok(place && place.phases.length > supplement.phases.length, id);
    for (const phase of supplement.phases) assert.ok(place.phases.includes(phase), id);
    for (const source of supplement.sources) assert.ok(knownSources.has(source), source);
  }
  assert.equal(directoryNumbers.bahnhofsgaststaetten, '005');
  assert.equal(directoryNumbers.bahnhofsklause, '006');
  assert.equal(historicalMapPoint('bahnhofsgaststaetten').precision, 'approximate');
  assert.equal(historicalMapPoint('furtweg-kneipen').precision, 'approximate');
  assert.match(historicalMapPoint('radio-sorg').referenceAddress, /Am Brink 5a/);
  assert.match(historicalMapPoint('restaurant-billthal').source, /node\/1668407776/);
  assert.equal(historicalMapPoint('hansa-saal'), null);
  assert.equal(historicalMapPoint('moonlight'), null);
  assert.equal(historicalMapPoint('alter-schuetzengrund'), null);
  assert.equal(historicalStreet(places.find(place => place.id === 'alter-schuetzengrund')), 'Holtenklinker Straße');
  assert.equal(historicalStreet(places.find(place => place.id === 'sahlmann')), 'Neuer Weg');
  assert.equal(historicalMapPointsFor('kulmbacher').length, 2);
});

test('Bahnhofsklause hat einen heutigen Adresspunkt, die beiden Nachfolgelokale teilen einen durch Zeitzeugenaussage bestätigten Standort', () => {
  const klause = historicalMapPoint('bahnhofsklause');
  assert.equal(klause.precision, 'address');
  assert.equal(klause.referenceAddress, 'Am Bahnhof 1, 21029 Hamburg');
  assert.equal(klause.radius, undefined);
  const kleckersdorf = historicalMapPoint('kleckersdorf'), klatsch = historicalMapPoint('klatsch');
  assert.equal(kleckersdorf.precision, 'witness');
  assert.equal(klatsch.precision, 'witness');
  assert.equal(kleckersdorf.radius, undefined);
  assert.deepEqual([kleckersdorf.lat,kleckersdorf.lon], [53.48965,10.207421]);
  assert.deepEqual([kleckersdorf.lat,kleckersdorf.lon,kleckersdorf.radius], [klatsch.lat,klatsch.lon,klatsch.radius]);
  assert.equal(kleckersdorf.referenceAddress, 'Am Bahnhof 16, 21029 Hamburg');
  for (const [id,number,related] of [['kleckersdorf','077','klatsch'],['klatsch','076','kleckersdorf']]) {
    const place = places.find(place => place.id === id);
    assert.equal(directoryNumbers[id], number);
    assert.match(place.address, /historische Hausnummer offen/);
    assert.equal(place.related.filter(link => link.id === related).length, 1);
    assert.ok(place.sources.includes('bahnhof-erinnerung-2026-12-10'));
  }
});

test('Reetwerder 9 kartiert Alex Treff 90 als Adressbezug und erhält Nr. 099 als Recherchehinweis', () => {
  const hint = 'nikos-treff-historischer-hinweis';
  const point = historicalMapPoint('bei-alex');
  assert.equal(directoryNumbers['bei-alex'], '001');
  assert.equal(directoryNumbers[hint], '099');
  assert.equal(point.precision, 'address');
  assert.equal(point.referenceAddress, 'Reetwerder 9, 21029 Hamburg');
  assert.match(point.historicalSource, /stadtleben/);
  assert.equal(historicalMapPoint(hint), null);
  assert.ok(places.find(place => place.id === 'bei-alex').sources.includes('alex-erinnerung-2026-12-10'));
});

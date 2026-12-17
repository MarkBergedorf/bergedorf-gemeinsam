import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalPlaces, resolveLocalView, historicalPlaceById} from '../lib/loneliness-local.mjs';
import {filterHistoricalDirectory, historicalDirectoryNumber, historicalMapPoint} from '../lib/historical-directory.mjs';

test('Reetwerder 9 zählt einmal, Nr. 130 bleibt als Suchbegriff und Direktlink gültig', () => {
  const combined = historicalPlaceById('bei-alex');
  for (const query of ['001', '130', 'Udo 70', 'Alex Treff 90']) {
    assert.ok(filterHistoricalDirectory({query}).includes(combined));
  }
  assert.equal(resolveLocalView('t10-6', {ort:'udo-70'}).place, combined);
  assert.equal(historicalDirectoryNumber('udo-70'), '130');
  assert.equal(historicalPlaces.filter(place => ['udo-70','bei-alex'].includes(place.id)).length, 1);
  assert.equal(historicalMapPoint('bei-alex').referenceAddress, 'Reetwerder 9, 21029 Hamburg');
  assert.equal(historicalMapPoint('udo-70'), null);
  assert.ok(combined.phases.some(phase => phase.sources.includes('a63-familie')));
});

test('Time bleibt ein eigener Club und die historische Kartenlage bleibt quellengebunden', () => {
  const time = historicalPlaceById('time');
  const misterX = historicalPlaceById('mister-x');
  assert.match(time.kind, /Diskothek/);
  assert.equal(misterX.kind, 'Gastronomisches Lokal');
  assert.ok(time.related.some(link => link.id === 'mister-x'));
  assert.ok(misterX.related.some(link => link.id === 'miami-beach'));
  assert.equal(historicalMapPoint('mister-x'), null);
  assert.equal(historicalMapPoint('zum-hundebaum'), null);
});

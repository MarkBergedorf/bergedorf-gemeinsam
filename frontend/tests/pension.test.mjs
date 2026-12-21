import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseRoute} from '../lib/navigation.mjs';
import {distributionYears, pensionCapital, pensionDistribution} from '../lib/pension-model.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const data = JSON.parse(read('../lib/pension-data.json'));
const population = JSON.parse(read('../lib/pension-population.json'));
const page = read('../app/pension-page.tsx');
const editorial = read('../lib/pension-editorial.json');

test('Rententhema und Abschnitte haben eigene Hash-Adressen und einen Menüeintrag', () => {
  assert.equal(parseRoute('#rente').page, 'rente');
  assert.equal(parseRoute('#rente/rechner').tab, 'rechner');
  assert.match(read('../app/platform.tsx'), /page==='rente'\?<PensionPage\/>/);
  assert.match(read('../lib/main-navigation.mjs'), /target:'#rente'/);
});

test('ADG- und DRV-Beträge bleiben unterscheidbar', () => {
  assert.equal(pensionCapital, 1110832000000);
  assert.deepEqual(data.adg.slice(-6).map(row => row[4]), [37044,36195,38594,39903,43769,45605]);
  assert.deepEqual(data.adg.at(-1), [2025,363303,93177,138782,45605,1110832]);
  assert.match(editorial, /39,903 Mrd\. €/);
  assert.match(editorial, /39,8 Mrd\. €/);
  assert.match(editorial, /Weitere zweckgebundene Bundesmittel, insbesondere Beiträge des Bundes für Kindererziehungszeiten und zweckgebundene Erstattungen, bleiben bei dieser Gegenüberstellung unberücksichtigt\./);
});

test('Modellrechnung verwendet den ungerundeten Gesamtbetrag', () => {
  assert.deepEqual(distributionYears.map(years => (pensionDistribution(years).annual / 1e9).toFixed(2)),
    ['111.08','74.06','55.54','44.43','37.03']);
  const model = pensionDistribution(20);
  assert.equal(model.annual, 55541600000);
  assert.equal(model.monthly, 55541600000 / 12);
  assert.equal(model.difference, 15741600000);
  assert.equal(model.percentage.toFixed(1), '139.6');
});

test('Demografische Reihen enthalten jedes Jahr und drei vollständige Varianten', () => {
  assert.deepEqual(population.map(row => row[0]), Array.from({length: 47}, (_, i) => 2024 + i));
  assert(population.every(row => row.length === 16 && row.every(Number.isFinite)));
  assert.equal(population[0][1].toFixed(1), '16.7');
  assert.equal(population[0][4].toFixed(1), '51.2');
});

test('Politische Stellungnahme, Forderungen und Originalquellen sind eingebunden', () => {
  assert.equal(data.statement.length, 8);
  assert.equal(data.demands.length, 9);
  assert.match(data.statement.join(' '), /lässt die Bundesregierung nach meiner Auffassung unsere Rentenversicherung finanziell ausbluten/);
  assert.match(page, /data\.statement\.map/);
  assert.match(page, /data\.demands\.map/);
  assert.match(editorial, /download=465/);
  assert.match(page, /quellen/);
});

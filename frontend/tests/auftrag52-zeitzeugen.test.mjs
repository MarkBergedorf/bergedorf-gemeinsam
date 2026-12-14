import test from 'node:test';
import assert from 'node:assert/strict';
import revision from '../lib/historical-auftrag52.json' with {type:'json'};
import {places, directoryNumbers, sources} from '../lib/historical-register.mjs';
import {historicalMapPoint} from '../lib/historical-directory.mjs';

const place = id => places.find(entry => entry.id === id);

test('Zeitzeugenhinweise ergänzen bestehende Artikel und behalten überprüfbare Quellenverweise', () => {
  const sourcesById = new Map(sources.map(source => [source.id, source]));
  for (const [id, update] of Object.entries(revision.updates)) {
    assert.ok(place(id).phases.length > update.phases.length, id);
    for (const phase of update.phases) {
      assert.ok(place(id).phases.includes(phase), id);
      assert.ok(phase.sources.every(source => sourcesById.has(source)), id);
    }
  }
  assert.ok(place('bei-alex').related.some(link => link.id === 'udo-70'));
  assert.ok(place('udo-70').related.some(link => link.id === 'bei-alex'));
  assert.ok(place('mulzer-voelkel').aliases.includes('M&V'));
  assert.deepEqual(place('loma').images, ['B002']);
});

test('Neue nummerierte Einträge sind eigenständig und besitzen keine unbelegten Kartenpunkte', () => {
  assert.deepEqual(revision.places.map(entry => directoryNumbers[entry.id]), ['170', '171', '172']);
  for (const entry of revision.places) {
    assert.equal(historicalMapPoint(entry.id), null);
    assert.deepEqual(entry.images, []);
  }
  assert.notEqual(place('stadt-hamburg').address, place('stadt-hamburg-curslack').address);
});

test('Kanzler-Namensphase und Brenzels Gebäudezuordnung haben getrennte Belegstände', () => {
  const [siteEvidence, memory] = revision.updates['boberger-dorfkrug'].phases;
  assert.deepEqual(siteEvidence.sources, ['rfv-chronik', 'iba-dorfkrug', 'hamburg-dorfkrug']);
  assert.match(siteEvidence.statement, /Boberger Furtweg 1/);
  assert.match(memory.statement, /Gebäude Boberger Furtweg 1.*bleibt offen/);
  assert.equal(sources.find(source => source.id === 'a52-bergedorfer-fotos').publisher,
    'Bergedorfer Fotos – von damals bis heute');
});

test('Nr. 105 trennt die erinnerte Gaststättenanschrift vom amtlichen Adressnachweis', () => {
  const entry = place('eldorado');
  assert.equal(directoryNumbers[entry.id], '105');
  assert.match(entry.address, /Nr\. 36 laut Andreas Köcher/);
  assert.match(entry.priorAddresses.at(-1), /Hausnummer\/Räume offen/);
  assert.equal(historicalMapPoint(entry.id).precision, 'approximate');
  assert.match(entry.phases.at(-1).statement, /weder der Parzelle noch einem konkreten Gebäude zugeordnet/);
  assert.ok(entry.phases.at(-1).sources.includes('a522-lgv-weidenbaumsweg'));
});

test('Zum Hundebaum behält Nr. 170 und die ungefähre Lage ohne Gebäudezuordnung', () => {
  const entry = place('zum-hundebaum');
  assert.equal(directoryNumbers[entry.id], '170');
  assert.equal(places.length, 173);
  assert.equal(historicalMapPoint(entry.id), null);
  assert.deepEqual(entry.sources, ['a52-gauger', 'a523-gauger', 'a523-dk5']);
  assert.match(entry.phases[0].statement, /Ehepaar.*Süßigkeiten/);
  assert.match(entry.phases[1].statement, /Blickrichtung ist unbekannt/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import revision from '../lib/historical-auftrag52.json' with {type:'json'};
import {places, directoryNumbers, sources} from '../lib/historical-register.mjs';
import {historicalPlaceById} from '../lib/loneliness-local.mjs';
import {historicalMapPoint} from '../lib/historical-directory.mjs';

const place = historicalPlaceById;

test('Zeitzeugenhinweise ergänzen bestehende Artikel und behalten überprüfbare Quellenverweise', () => {
  const sourcesById = new Map(sources.map(source => [source.id, source]));
  for (const [id, update] of Object.entries(revision.updates)) {
    assert.ok(place(id).phases.length > update.phases.length, id);
    for (const phase of update.phases) {
      assert.ok(place(id).phases.includes(phase) || ['Übernahme durch T. Corleis','Eldorado und spätere Übernahme','Udo 70 als erinnerter Vorgänger'].includes(phase.name), id);
      assert.ok(phase.sources.every(source => sourcesById.has(source)), id);
    }
  }
  assert.equal(place('udo-70'),place('bei-alex'));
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
  assert.equal(places.length, 174);
  assert.equal(historicalMapPoint(entry.id), null);
  assert.deepEqual(entry.sources, ['a52-gauger', 'a523-gauger', 'a523-dk5']);
  assert.match(entry.phases[0].statement, /Ehepaar.*Süßigkeiten/);
  assert.match(entry.phases[1].statement, /Blickrichtung ist unbekannt/);
});

test('Curslack trennt zeitgenössische Belege, Wörmers Erinnerungen und heutige Betriebsnamen', () => {
  const town = place('stadt-hamburg-curslack');
  const station = place('zum-alten-bahnhof-curslack');
  const memory = record => record.phases.find(phase => phase.sources.includes('a56-woermer'));
  assert.equal(directoryNumbers[town.id], '171');
  assert.equal(directoryNumbers[station.id], '172');
  assert.equal(directoryNumbers['stadt-hamburg'], '063');
  assert.equal(memory(town).status, 'erinnerung');
  assert.match(memory(town).statement, /Carsten Eggers.*Sohn Thomas Eggers.*Zeitpunkt der Übernahme bleibt offen/);
  assert(town.phases.some(phase => phase.sources.includes('a56-aye') && phase.period.includes('1959')));
  assert.equal(memory(station).status, 'erinnerung');
  assert.match(memory(station).period, /Anfang der 1980er-Jahre/);
  assert.match(memory(station).statement, /Eigenname und die damaligen Betreiber sind ihm nicht bekannt/);
  assert(station.phases.some(phase => phase.sources.includes('a56-vum-bahnhof') && phase.period.includes('2015')));
});

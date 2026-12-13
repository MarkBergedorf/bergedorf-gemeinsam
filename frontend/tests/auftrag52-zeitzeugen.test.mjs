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

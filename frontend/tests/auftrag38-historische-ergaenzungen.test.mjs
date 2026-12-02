import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const places = readJson('lib/historical-places-4.json');
const byId = new Map(places.map((place) => [place.id, place]));
const points = readJson('lib/historical-map-points-1.json');
const media = readJson('lib/historical-media-4.json');
const sources = readJson('lib/historical-sources-4.json');
const audit = readFileSync('../docs/einsamkeit/auftrag38-facebook-abgleich.md', 'utf8');

test('Auftrag 38 ergänzt Bestandsorte ohne IDs zu duplizieren oder Bildbestand zu verändern', () => {
  assert.equal(places.length, 145);
  assert.equal(new Set(places.map(({ id }) => id)).size, places.length);
  assert.equal(media.length, 85);
  assert.deepEqual(media.flatMap(({ numbers }) => numbers).sort(), Array.from({ length: 88 }, (_, i) => `B${String(i + 1).padStart(3, '0')}`));
  assert.equal(sources.length, 62);
  for (const id of ['my-life', 'rainbow', 'mister-x', 'time', 'bei-eleonore', 'la-casa', 'parlament', 'rastro', 'toepferkrug', 'eckermann', 'destille', 'korfu', 'sander-krug', 'sander-treff', 'rappolt-stuebchen', 'frische-quelle', 'gerstenkrug', 'gaststaette-wrobel', 'zum-glueckshaus', 'bahnhofsklause', 'kleckersdorf', 'lauenburger-hof', 'die-13', 'eldorado', 'tasso', 'bahnhofsklause', 'kleckersdorf', 'bei-alex']) {
    assert(byId.has(id), `preserved ${id}`);
  }
  for (const id of ['nikos-treff-historischer-hinweis', 'weinstube-90-bacchus', 'tante-emma-nagel', 'zum-briefkasten-rappoltweg']) {
    assert(byId.has(id), `added ${id}`);
  }
  assert.equal(byId.get('my-life').address.includes('Vierlandenstraße'), true);
  assert.equal(byId.get('my-life').address.includes('widersprüchlich'), true);
  assert(byId.get('parlament').phases.some(({ name }) => name.includes('Fidelio') && name.includes('Double Dutch')));
  assert(byId.get('rappolt-stuebchen').aliases.includes('Udos Stübchen'));
  assert(byId.get('mister-x').related.some(({ id }) => id === 'my-life'));
  assert(byId.get('bahnhofsklause').aliases.some((alias) => alias.startsWith('BK ')));
  assert(byId.get('kleckersdorf').aliases.some((alias) => alias.startsWith('Kleckersdorf neben dem Bergedorfer Bahnhof')));
  assert.equal(byId.get('destille').phases.filter(({ name }) => name.includes('Betreibererinnerung aus Arbeitsauftrag 38')).length, 0);
  assert.equal(byId.get('korfu').recordType, 'unlocalized_lead');
  assert.equal(byId.get('korfu').coordinates, null);
  assert(!points.some(({ id }) => id === 'korfu'));
  assert.equal(points.filter(({ id }) => id === 'weinstube-90-bacchus').length, 1);
  assert.equal(points.length, 21);
});

test('Auftrag 38.1 verknüpft die frühere Rappoltweg-Recherche mit Zum Briefkasten und erhält die IDs', () => {
  const second = byId.get('rappolt-zweite-kneipe');
  const briefkasten = byId.get('zum-briefkasten-rappoltweg');
  const stuebchen = byId.get('rappolt-stuebchen');
  assert.equal(second.name.includes('wahrscheinlich Zum Briefkasten'), true);
  assert(second.related.some(({ id }) => id === briefkasten.id));
  assert(briefkasten.related.some(({ id }) => id === second.id));
  assert(stuebchen.related.some(({ id }) => id === briefkasten.id));
  assert.match(second.socialFunction, /kein dritter Betrieb ist nicht belegt|ein dritter Betrieb ist nicht belegt/i);
  assert.match(stuebchen.socialFunction, /nicht als dritte Gaststätte gezählt/i);
});

test('Auftrag 38.1 ergänzt Anker-Quellen, bestätigt die vier Sander-Betriebe und entfernt nicht freigegebene Loma-Details', () => {
  const anker = byId.get('anker');
  assert.equal(anker.name, 'Konzerthaus „Zum Anker“');
  assert.deepEqual(anker.images, ['B082', 'B083', 'B084', 'B085']);
  for (const id of ['bz-anker-1908-12-20', 'bz-anker-1909-12-28', 'bz-anker-1912-07-14']) {
    assert(sources.some(({ id: sourceId }) => sourceId === id));
    assert(anker.sources.includes(id));
    assert(anker.phases[0].sources.includes(id));
  }
  for (const id of ['sander-krug', 'holsteinischer-hof', 'sander-treff', 'loma']) {
    assert(byId.get(id).sources.includes('kontor-sander'), `${id} links to the verified Roland Sander interview`);
  }
  const loma = byId.get('loma');
  const publicLomaText = JSON.stringify({ statement: loma.phases[1].statement, socialFunction: loma.socialFunction, openQuestions: loma.openQuestions });
  assert(!/Biergläser|Trinkgeld|ihr Vater|Arbeitszeitraum des Vaters|Toilettenfrau|private Wohnsituation/i.test(publicLomaText));
  assert.match(loma.socialFunction, /Wochenmarkts/);
});

test('Neue Ortsangaben bleiben nachvollziehbar, ungeprüfte Zeitzeugenaussagen werden nicht als Quellen ausgegeben', () => {
  const ids = ['my-life', 'rainbow', 'mister-x', 'time', 'bei-eleonore', 'la-casa', 'parlament', 'rastro', 'toepferkrug', 'eckermann', 'destille', 'korfu', 'sander-krug', 'sander-treff', 'rappolt-stuebchen', 'frische-quelle', 'gerstenkrug', 'gaststaette-wrobel', 'zum-glueckshaus', 'bahnhofsklause', 'kleckersdorf', 'nikos-treff-historischer-hinweis', 'weinstube-90-bacchus', 'tante-emma-nagel', 'zum-briefkasten-rappoltweg'];
  for (const id of ids) {
    const place = byId.get(id);
    assert(place.reportRefs.some(({ file, status }) => file === 'docs/einsamkeit/auftrag38-facebook-abgleich.md' && status.includes('nicht unabhängig verifiziert')), id);
    assert.equal(place.coordinates, null, `${id}: coordinates are not invented`);
    for (const ref of place.sources) assert(sources.some((source) => source.id === ref), `${id}: source ${ref}`);
    for (const phase of place.phases) for (const ref of phase.sources ?? []) assert(sources.some((source) => source.id === ref), `${id}: phase source ${ref}`);
  }
  for (const section of ['38.01', '38.02', '38.03', '38.04', '38.05', '38.06', '38.07', '38.08', '38.09', '38.10', '38.11', '38.12', '38.13', '38.14', '38.15', '38.16', '38.17', '38.18', '38.19', '38.20', '38.21', '38.22', '38.23']) assert(audit.includes(`## ${section}`));
  assert(audit.includes('nicht als Originaldateien oder mit direkten Beitrags-URLs mitgeliefert'));
  assert(audit.includes('nicht als externe Quellen in das Quellenregister eingetragen'));
});

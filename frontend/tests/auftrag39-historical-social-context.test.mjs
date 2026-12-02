import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const places=JSON.parse(readFileSync('lib/historical-places-4.json','utf8'));
const sources=JSON.parse(readFileSync('lib/historical-sources-4.json','utf8'));
const media=JSON.parse(readFileSync('lib/historical-media-4.json','utf8'));
const byId=new Map(places.map(p=>[p.id,p]));
const sourceById=new Map(sources.map(s=>[s.id,s]));
test('Arbeitsauftrag 39 erweitert die vorhandenen Orte ohne IDs, Bilder oder Marker zu vervielfachen',()=>{
 assert.equal(places.length,145);assert.equal(new Set(places.map(p=>p.id)).size,145);
 assert.equal(media.length,85);assert.equal(media.flatMap(m=>m.numbers).length,88);
 assert.equal(new Set(sources.map(s=>s.id)).size,sources.length);
 for(const p of places){for(const id of [...p.sources,...p.phases.flatMap(x=>x.sources||[])])assert(sourceById.has(id),p.id+': '+id);}
 assert.equal(byId.get('oller-kotten').images.length,0);
 assert.equal(byId.get('eldorado').recordType,'unlocalized_lead');
 assert.equal(byId.get('vinis-vinifera').related.some(x=>x.id==='nyx'),true);
 assert.equal(byId.get('boberger-dorfkrug').related.some(x=>x.id==='boberger-hoehe'),true);
 assert.equal(byId.get('boberger-hoehe').aliases.some(x=>/Kanzler/i.test(x)),false);
});
test('Oller-Kotten-Erinnerung ist freigegeben; Bildrechte bleiben getrennt',()=>{
 const p=byId.get('oller-kotten'),s=sourceById.get('zeitzeuge-oller-kotten');
 assert(s);assert.match(s.verificationStatus,/ausdrücklich freigegeben/);
 assert.match(p.phases[0].statement,/28\.07\.1977/);assert.match(p.phases[0].statement,/Vierertische/);
 assert.match(p.phases[0].statement,/kein belegtes Schließungsdatum/);
 assert.match(s.imageRights,/keine Bildrechte|Bildrechte/i);
 assert(!p.images.includes('P62'));
});
test('Nicht freigegebene Loma- und Nyx-Einzelgeschichten werden nicht veröffentlicht',()=>{
 const l=byId.get('loma'),nyx=byId.get('nyx'),old=byId.get('nyx-sander-strasse');
 const lomaText=JSON.stringify(l);assert(!/Trinkgeld|Biergläser|Toilettendame|Vater/i.test(lomaText));
 const nyxText=JSON.stringify([nyx,old]);assert(!/Klassenkamerad|Mitschüler|Gehwegplatten/i.test(nyxText));
 assert(l.related.some(x=>x.id==='sander-treff'));assert(l.related.some(x=>x.id==='sander-krug'));
 assert.match(l.phases[0].statement,/Roland Sander/);assert(l.phases[0].sources.includes('kontor-sander'));
});
test('Galerie Nyx, Vinis vinifera und die frühere Sander-Straßen-Lage bleiben getrennt belegt',()=>{
 const n=byId.get('nyx'),v=byId.get('vinis-vinifera'),old=byId.get('nyx-sander-strasse');
 assert.equal(n.address,'Neuer Weg 43a');assert.equal(v.id,'vinis-vinifera');
 assert(n.phases.some(p=>p.sources.includes('hcu-schramm-nyx')));
 assert.match(sourceById.get('hcu-schramm-nyx').locator,/1983–1988/);
 assert.match(n.phases.find(p=>p.name==='Kultureller Betrieb und Betreiberwechsel').statement,/nicht am Originaldokument überprüfbar/);
 assert.match(v.phases[0].statement,/nicht bestätigt/);
 assert(old.phases[0].sources.includes('zeitzeuge-galerie-nyx'));
});
test('Gewerkschaftshaus, Weidenbaumsweg und Zum Kanzler trennen Erinnerung von gesicherten Fakten',()=>{
 const g=byId.get('gewerkschaftshaus'),w=byId.get('eldorado'),d=byId.get('boberger-dorfkrug');
 assert(g.phases.some(p=>/Klubzimmer und Saal/.test(p.name)&&p.sources.includes('zeitzeuge-gewerkschaftshaus')));
 assert.match(g.phases.at(-1).statement,/nicht als Tatsache dargestellt/);
 assert.deepEqual(w.phases.map(p=>p.name),['Post / Luftpost','Café Kabuff','Eldorado']);
 assert(w.phases.every(p=>p.sources.includes('zeitzeuge-weidenbaumsweg-gastronomie')));
 assert.match(d.phases.at(-1).statement,/keine Verbindung zur Boberger Höhe/);
 assert.match(d.openQuestions.join(' '),/Gräfe\/Graeve/);
});

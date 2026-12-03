import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>JSON.parse(readFileSync(new URL(`../lib/${name}`,import.meta.url),'utf8'));
const places=read('historical-places-4.json');
const sources=read('historical-sources-4.json');
const media=read('historical-media-4.json');
const points=read('historical-map-points-1.json');
const byId=new Map(places.map(p=>[p.id,p]));
const sourceById=new Map(sources.map(s=>[s.id,s]));

test('Arbeitsauftrag 41 ergänzt genau Miami Beach und Udo 70 ohne Bild- oder Kartenbestand zu erweitern',()=>{
 assert.equal(places.length,149);assert.equal(new Set(places.map(p=>p.id)).size,149);
 assert(byId.has('miami-beach'));assert(byId.has('udo-70'));
 assert.equal(media.length,85);assert.equal(media.flatMap(m=>m.numbers).length,88);assert.equal(points.length, 27);
 for(const id of ['miami-beach','udo-70']){assert.equal(byId.get(id).coordinates,null);assert.deepEqual(byId.get(id).images,[]);}
 assert.match(byId.get('miami-beach').imageAssociationNote,/41-01.*41-02/);assert.match(byId.get('miami-beach').imageAssociationNote,/keine Bildnummern/);
});

test('Quellen und Beziehungsziele sind eindeutig und vorhandene Medien bleiben erhalten',()=>{
 assert.equal(sources.length,89);assert.equal(new Set(sources.map(s=>s.id)).size,89);
 for(const p of places){
  for(const id of [...(p.sources||[]),...(p.phases||[]).flatMap(ph=>ph.sources||[])])assert(sourceById.has(id),`${p.id}: missing source ${id}`);
  const rels=p.related||[];assert.equal(new Set(rels.map(r=>r.id)).size,rels.length,`${p.id}: duplicate relationship`);
  for(const rel of rels)assert(byId.has(rel.id),`${p.id}: missing relationship target ${rel.id}`);
 }
 const witnessIds=['zeitzeuge-sonja-wendt-auftrag41','zeitzeuge-heinz-gauger-auftrag41','zeitzeuge-tanja-oerding-auftrag41','zeitzeuge-mathias-kaehler-auftrag41','zeitzeuge-quarkbaellchen-auftrag41','zeitzeuge-martina-diedrich-auftrag41','zeitzeuge-mathias-zaum-auftrag41','zeitzeuge-unbekannt-udos-stuebchen-auftrag41'];
 for(const id of witnessIds){const s=sourceById.get(id);assert(s,id);assert.equal(s.url,null);assert.match(s.verificationStatus,/nicht unabhängig bestätigt/);assert.match(s.limitations,/nicht direkt verlinkt/);}
});

test('Yachja Ergün ist als erinnerter Betreiber verknüpft; Jahres- und Ortsgrenzen bleiben sichtbar',()=>{
 for(const id of ['rainbow','mister-x','my-life']){
  const p=byId.get(id),text=JSON.stringify(p);
  assert.match(text,/Yachja Ergün/);assert(p.aliases.some(a=>a.includes('Yachia')));
  assert(p.sources.includes('zeitzeuge-sonja-wendt-auftrag41'));
  assert(p.sources.includes('zeitzeuge-heinz-gauger-auftrag41'));
  assert.equal(p.coordinates,null);
 }
 const r=byId.get('rainbow'),x=byId.get('mister-x'),m=byId.get('my-life');
 assert.match(r.address,/Bergedorf-West/);assert.match(r.phases[0].statement,/Bahnschienen/);
 assert.match(x.address,/Mendelstraße/);assert.match(x.address,/Parkplatz/);assert.match(JSON.stringify(x),/Karaoke/);
 assert.match(m.address,/Vierlandenstraße/);assert.match(JSON.stringify(m),/1982\/83–1988\?/);assert.match(JSON.stringify(m),/Anfang der 1990er-Jahre/);
 assert.match(JSON.stringify(m),/Rainer Rohloff/);assert.match(JSON.stringify(m),/Stammgäste/);assert.match(JSON.stringify(m),/Karaoke/);
});

test('Time und Miami Beach bleiben einzelne Rechercheeinträge ohne erfundene Lokalfolge',()=>{
 const time=byId.get('time'),miami=byId.get('miami-beach'),x=byId.get('mister-x');
 assert.equal(time.address,'Mendelstraße 26; Suffix in Liste B002 noch abzugleichen');
 assert.match(JSON.stringify(time),/Heinz Gauger/);assert.match(JSON.stringify(time),/Karaoke/);
 assert.match(miami.address,/neben dem damaligen Aldi/);assert.match(miami.phases[0].period,/1980er-Jahre/);
 assert.match(JSON.stringify(miami),/Betreiber.*offen|Betreiber.*nicht unabhängig/);
 assert(time.related.some(r=>r.id==='mister-x'));assert(x.related.some(r=>r.id==='miami-beach'));
 for(const p of [time,x,miami])assert.equal(p.coordinates,null);
});

test('Rappoltweg, Udo 70 und Die 13 erhalten die Einzelheiten und offenen Zuordnungen',()=>{
 const ele=byId.get('bei-eleonore'),st=byId.get('rappolt-stuebchen'),udo=byId.get('udo-70'),die=byId.get('die-13');
 assert.equal(ele.district,'Lohbrügge');assert.match(ele.address,/ehemaliges Einkaufszentrum am Rappoltweg/i);
 assert.match(ele.name,/Erinnerungsbezeichnung/);assert.match(JSON.stringify(ele),/keine dritte gleichzeitig betriebene Gaststätte/);
 assert.match(JSON.stringify(st),/Dartkeller/);assert.match(JSON.stringify(st),/Fußballmannschaft/);assert.match(JSON.stringify(st),/Rappoltweg 11/);assert.match(JSON.stringify(st),/Rappoltweg 1/);assert.match(JSON.stringify(st),/Mitte der 1980er-Jahre/);
 assert.match(udo.address,/Reetwerder/);assert.match(udo.phases[0].period,/1970er- bis Anfang der 1980er-Jahre/);assert(udo.related.some(r=>r.id==='rappolt-stuebchen'));
 assert.equal(die.address,'Köhnckeweg 13');assert(die.sources.includes('zeitzeuge-mathias-kaehler-auftrag41'));
});

test('Parlament-Reihenfolge ist berichtigt; Betreiberverbindungen bleiben als Erinnerungen markiert',()=>{
 const p=byId.get('parlament'),s=byId.get('schuetzenhof'),b=byId.get('belami');
 assert(p.phases.some(ph=>ph.name==='Parlament → Double Dutch → Fidelio'));
 assert(!p.phases.some(ph=>ph.name==='Fidelio → Parlament → Double Dutch'));
 assert.match(JSON.stringify(p),/Bar und Diskothek/);assert.match(JSON.stringify(p),/Kneipe mit Tanzveranstaltungen/);assert.match(JSON.stringify(p),/Frank Blin/);
 assert.match(JSON.stringify(p),/ohne Gewähr/);
 assert(p.related.some(r=>r.id==='schuetzenhof'));assert(s.related.some(r=>r.id==='parlament'));
 assert(s.related.some(r=>r.id==='belami'));assert(b.related.some(r=>r.id==='schuetzenhof'));
 assert.match(JSON.stringify(s),/Karsten Schniedewind/);assert.match(JSON.stringify(b),/Karsten Schniedewind/);
 assert(!JSON.stringify([p,s,b]).match(/Todesjahr/));
});

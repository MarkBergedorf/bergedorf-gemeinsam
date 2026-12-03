import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL(`../lib/${name}`,import.meta.url),'utf8'));
const places=read('historical-places-4.json');
const sources=read('historical-sources-4.json');
const media=read('historical-media-4.json');
const points=read('historical-map-points-1.json');
const byId=new Map(places.map(x=>[x.id,x]));
const sourceById=new Map(sources.map(x=>[x.id,x]));
test('Auftrag 40 erhält Bestands-IDs und Medien, ergänzt nur Stadt Hamburg und den Hansa-Recherchehinweis',()=>{
 assert.equal(places.length,149);assert.equal(new Set(places.map(x=>x.id)).size,149);
 assert.equal(media.length,85);assert.equal(media.flatMap(x=>x.numbers).length,88);assert.equal(points.length, 27);
 assert.deepEqual(byId.get('anker').images,['B082','B083','B084','B085']);
 for(const id of ['stadt-luebeck','stadt-schwerin','vierlaender-hof','stadt-schleswig','stadt-petersburg','stadt-hamburg','hansa-saal']) assert(byId.has(id),id);
 assert.equal(byId.get('stadt-hamburg').coordinates,null);assert.equal(byId.get('hansa-saal').coordinates,null);
 assert.equal(byId.get('stadt-hamburg').images.length,0);assert.equal(byId.get('hansa-saal').images.length,0);
});
test('Neue Orts- und Phasenquellen sind auflösbar und Quellen-IDs eindeutig',()=>{
 assert.equal(new Set(sources.map(x=>x.id)).size,sources.length);
 for(const place of places){
  for(const id of [...(place.sources||[]),...(place.phases||[]).flatMap(p=>p.sources||[])]) assert(sourceById.has(id),`${place.id}: ${id}`);
  for(const rel of place.related||[]) assert(byId.has(rel.id),`${place.id}: related ${rel.id}`);
 }
 for(const id of ['sub-bergedorfblog-stadt-luebeck-1915','auftrag40-bildhinweise','auftrag40-familienerinnerung-luebeck','bz-stadt-schwerin-1889','bz-stadt-schwerin-1893','bz-stadt-schwerin-1896','bz-stadt-schleswig-1930','hamburg-gasthaus-stadt-hamburg','hamburg-denkmalliste-sachsentor-2']) assert(sourceById.has(id),id);
});
test('Stadt Lübeck trennt recherchierte Geschichte, Bildhinweise und Familienerinnerung',()=>{
 const p=byId.get('stadt-luebeck'), text=JSON.stringify(p), witness=sourceById.get('auftrag40-familienerinnerung-luebeck');
 assert.match(text,/1928/);assert.match(text,/1557/);assert.match(text,/1883/);assert.match(text,/Vierlandenstraße/);
 assert.match(text,/ursprünglichen Beitragsverfasser/);assert.match(text,/nicht Mark Petersen zugeschrieben/);
 assert.match(witness.verificationStatus,/nicht unabhängig bestätigt/);assert.match(witness.limitations,/Name.*nicht angegeben/);
 assert.equal(p.coordinates,null);assert.equal(p.images.length,0);
});
test('Stadt Schwerin, Stadt Schleswig und Stadt Petersburg bleiben quellenkritisch abgegrenzt',()=>{
 const s=byId.get('stadt-schwerin'),sl=byId.get('stadt-schleswig'),p=byId.get('stadt-petersburg');
 assert(s.phases[0].sources.includes('bz-stadt-schwerin-1889'));assert(s.phases[0].sources.includes('bz-stadt-schwerin-1893'));assert(s.phases[0].sources.includes('bz-stadt-schwerin-1896'));
 assert.match(s.phases[0].statement,/Johannes Sievers/);assert.match(s.phases[0].statement,/nicht abschließend Eigentum/);
 assert.match(sl.address,/Große Straße 27/);assert.match(sl.phases[0].statement,/Wilhelm Stock/);assert.match(sl.openQuestions.join(' '),/Nr\. 18/);
 assert.match(p.phases[0].statement,/Vereinslokal/);assert.match(p.phases[0].statement,/nicht.*Gasthof Stadt Petersburg/);
 assert.equal(s.coordinates,null);assert.equal(sl.coordinates,null);assert.equal(p.coordinates,null);
});
test('Nicht vorhandene Bilder und unbelegte Ortszuordnungen erhalten keine Medien- oder Kartenobjekte',()=>{
 const s=byId.get('auftrag40-bildhinweise');
 assert.equal(byId.get('hansa-saal').images.length,0);assert.equal(byId.get('vierlaender-hof').images.length,0);
 assert.match(sources.find(x=>x.id==='auftrag40-bildhinweise').limitations,/keine unabhängigen Bild/);
 assert.equal(points.length, 27);
});

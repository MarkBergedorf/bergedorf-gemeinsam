import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const places=read('lib/historical-places-4.json');
const sources=read('lib/historical-sources-4.json');
const media=read('lib/historical-media-4.json');
const byId=new Map(places.map(p=>[p.id,p]));
test('Arbeitsauftrag 37: alle historischen Ergänzungen auffindbar und Dubletten vermieden',()=>{
 const required=['portici','colosseum','hitschers-gesellschaftshaus','barcks-weinstuben','napoli-sachsentor','napoli-lohbruegge','parkcafe-napoli','marienburg','restaurant-billthal','alter-schuetzengrund','kaisergarten','stadt-luebeck','stadt-schwerin','vierlaender-hof','stadt-schleswig','stadt-petersburg','bremer-hof','schlosscafe','rainbow','bei-alex','oller-kotten','gewerkschaftshaus','gerstenkrug','frische-quelle','gaststaette-wrobel','eldorado','tasso','lauenburger-hof','vinis-vinifera','nyx-sander-strasse','boberger-dorfkrug','zum-glueckshaus','mister-x','bei-eleonore','tankklause','ladenbeker-stuben','buddys-bierothek'];
 for(const id of required)assert(byId.has(id),'fehlender Eintrag '+id);
 for(const id of required){const p=byId.get(id);assert.equal(p.coordinates,null,id+' darf keine unbelegte Koordinate erhalten');assert.equal(p.currentUse,'Heutige Nutzung bzw. heutiger Betriebsstatus nicht unabhängig bestätigt.',id);assert.deepEqual(p.images,[],id+' darf keine ungeprüften Bilddateien referenzieren');assert(p.reportRefs.length,id+' muss auf die Rekonstruktionsübersicht verweisen');assert(p.reportRefs.some(ref=>ref.file==='docs/einsamkeit/auftrag37-rekonstruktion.md'&&ref.lines.length&&ref.status==='Rekonstruktion aus Arbeitsaufträgen 34/35 und Nachträgen; kein unabhängiger Beleg'),id+' muss die A37-Rekonstruktion erhalten');}
 for(const p of places){for(const id of [...p.sources,...p.phases.flatMap(x=>x.sources)])assert(sources.some(s=>s.id===id),'fehlende Quelle '+id+' bei '+p.id);}
 const ids=places.map(p=>p.id);assert.equal(new Set(ids).size,ids.length);
 const sourceIds=sources.map(s=>s.id);assert.equal(new Set(sourceIds).size,sourceIds.length);
 const urls=sources.map(s=>s.url).filter(Boolean);assert.equal(new Set(urls).size,urls.length,'vorhandene Quellen-URLs dürfen nicht doppelt angelegt werden');
});
test('Arbeitsauftrag 37: Zeitzeugen, Archivbelege und offene Standorte bleiben getrennt',()=>{
 const loma=byId.get('loma'), frische=byId.get('frische-quelle'), boberger=byId.get('boberger-hoehe'), dorfkrug=byId.get('boberger-dorfkrug'), eldorado=byId.get('eldorado');
 assert(loma.phases.some(p=>p.sources.includes('stadtteilzeitung-2012')));
 assert(loma.phases.some(p=>p.status==='teilweise_belegt'));
 assert.equal(boberger.name,'Boberger Höhe');
 assert(!boberger.aliases.some(a=>/Kanzler/i.test(a)));
 assert(dorfkrug.address.includes('Boberger Furtweg 1'));
 assert(dorfkrug.related.some(r=>r.id==='boberger-hoehe'));
 assert(frische.sources.includes('heidi-bei-han'));
 assert(/nicht bestätigt|nicht belegt|offen|ungeklärt/i.test(eldorado.phases[0].statement));
 assert.equal(media.length,85);
});

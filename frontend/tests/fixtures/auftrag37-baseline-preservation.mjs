import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const baseline='d546bf84c529b3e9b887ba4481c95355292dd08d';
const readJson=(ref,path)=>JSON.parse(execFileSync('git',['show',`${ref}:${path}`],{maxBuffer:12e6,encoding:'utf8'}));
const changedIds=new Set(['sander-krug','sander-treff','holsteinischer-hof','eckermann','rastro','destille','nyx','la-casa','suhrhof13','dow-jones','my-life','loma','rappolt-stuebchen','rappolt-zweite-kneipe','rappolt-laeden','anker','luitbraeu','boberger-hoehe','time','toepferkrug','parlament','korfu','bahnhofsklause','kleckersdorf','die-13','schuetzenhof','belami']);

export function assertHistoricalExtensionPreservesBaseline(){
 const oldPlaces=readJson(baseline,'frontend/lib/historical-places-4.json').map(place=>JSON.parse(JSON.stringify({...place,images:place.images.filter(id=>id!=='B088')}).replaceAll('zu einem der 88 Bilder','zu einem der Bilder')));
 const places=JSON.parse(readFileSync('lib/historical-places-4.json','utf8'));
 const byId=new Map(places.map(p=>[p.id,p]));
 assert.equal(byId.size,places.length,'Orts-IDs sind eindeutig');
 const actuallyChanged=new Set();
 for(const old of oldPlaces){
  const current=byId.get(old.id);assert(current,`Altbestand fehlt: ${old.id}`);
  if(JSON.stringify(old)!==JSON.stringify(current))actuallyChanged.add(old.id);
  if(changedIds.has(old.id)){
   if(!['my-life','parlament','korfu','la-casa','mister-x','bei-eleonore'].includes(old.id))assert.equal(current.address,old.address,`Adresse geändert: ${old.id}`);
   assert.deepEqual(current.images,old.images,`Bildverweise geändert: ${old.id}`);
   for(const source of old.sources)assert(current.sources.includes(source),`Quelle entfernt: ${old.id}/${source}`);
   for(const phase of old.phases){const renamed=(old.id==='boberger-hoehe'&&phase.name==='Boberger Höhe / Zum Kanzler')||(old.id==='anker'&&phase.name==='Konzerthaus Zum Anker')||(old.id==='rappolt-zweite-kneipe'&&phase.name==='Zweite unbenannte Kneipe am Rappoltweg')||(old.id==='parlament'&&phase.name==='Fidelio → Parlament → Double Dutch');assert(renamed||current.phases.some(p=>p.name===phase.name),`Phase entfernt: ${old.id}/${phase.name}`);}
  }else assert.deepEqual(current,old,`Unbeauftragte Altbestandsänderung: ${old.id}`);
 }
 assert.deepEqual([...actuallyChanged].sort(),[...changedIds].sort(),'Nur dokumentierte Bestandsdatensätze dürfen ergänzt werden');
 const oldSources=readJson(baseline,'frontend/lib/historical-sources-4.json');
 const sources=JSON.parse(readFileSync('lib/historical-sources-4.json','utf8'));
 const sourceById=new Map(sources.map(s=>[s.id,s]));
 assert.equal(sourceById.size,sources.length,'Quellen-IDs sind eindeutig');
 for(const source of oldSources)assert.deepEqual(sourceById.get(source.id),source,`Bestehende Quelle geändert: ${source.id}`);
 const urls=sources.map(s=>s.url).filter(Boolean);assert.equal(new Set(urls).size,urls.length,'vorhandene Quellen-URLs sind eindeutig');
 const oldMedia=execFileSync('git',['show',`${baseline}:frontend/lib/historical-media-4.json`]);
 assert.deepEqual(JSON.parse(readFileSync('lib/historical-media-4.json','utf8')),JSON.parse(oldMedia).filter(m=>m.id!=='B088'),'Nur B088 aus dem Medienbestand entfernen');
 const policyPath='frontend/app/encounter-policy.tsx';
 assert.equal(readFileSync('app/encounter-policy.tsx','utf8'),execFileSync('git',['show','8484c96:'+policyPath],{encoding:'utf8'}).replace('historische Sammlung mit 88 Bildern','historische Bildsammlung'));
 const socialPath='frontend/lib/loneliness-articles-4-social.json';
 assert.equal(readFileSync('lib/loneliness-articles-4-social.json','utf8'),execFileSync('git',['show','8484c96:'+socialPath],{encoding:'utf8'}).replace('B001 bis B088','B001 bis B087'));
 const oldPoints=JSON.parse(execFileSync('git',['show',`${baseline}:frontend/lib/historical-map-points-1.json`],{encoding:'utf8'}));
 const currentPoints=JSON.parse(readFileSync('lib/historical-map-points-1.json','utf8'));
 const auftrag42AddedPointIds=new Set(['boberger-dorfkrug','lauenburger-hof','florida']);
 const auftrag422AddedPointIds=new Set(['kogge','frische-quelle','ali-neu']);
 const approvedAddedPointIds=new Set([...auftrag42AddedPointIds,...auftrag422AddedPointIds]);
 assert.equal(currentPoints.length,oldPoints.length+approvedAddedPointIds.size,'Nur die drei Auftrag-42- und drei Auftrag-42.2-Ergänzungen erweitern den Kartenbestand');
 assert.deepEqual(currentPoints.filter(p=>auftrag42AddedPointIds.has(p.id)).map(p=>p.id).sort(),[...auftrag42AddedPointIds].sort(),'Auftrag 42 ergänzt genau die drei geprüften Anschriftsbezüge');
 assert.deepEqual(currentPoints.filter(p=>auftrag422AddedPointIds.has(p.id)).map(p=>p.id).sort(),[...auftrag422AddedPointIds].sort(),'Auftrag 42.2 ergänzt genau die drei überprüften Standortbezüge');
 const oldKorfu=oldPoints.find(p=>p.id==='korfu'),newSite=currentPoints.find(p=>p.id==='weinstube-90-bacchus');
 assert(oldKorfu&&newSite,'Der strittige Hauspunkt wird weitergeführt');
 assert.deepEqual({...newSite,id:'korfu',basis:oldKorfu.basis},oldKorfu,'Einziger Kartenwechsel ordnet Hauspunkt wegen neuer widersprüchlicher Zeugenaussage neu zu');
 const oldRest=oldPoints.filter(p=>p.id!=='korfu'),currentRest=currentPoints.filter(p=>p.id!=='weinstube-90-bacchus'&&!approvedAddedPointIds.has(p.id));
 assert.deepEqual(currentRest,oldRest,'Alle weiteren Kartenpunkte bleiben unverändert');
}

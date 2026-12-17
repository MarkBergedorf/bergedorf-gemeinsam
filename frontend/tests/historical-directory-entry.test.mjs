import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const baseline='5152c0081f3566504c3c8e527e40b204a2a0d85d';
const sentence=['Individuelle Originalbeitrags-URLs und Urheber','sind nicht vollständig geklärt.'].join(' ');
test('Historische Themenkarten erhalten; Startseitenkarte auf ausdrücklichen Auftrag entfernt',()=>{
 const card=readFileSync('app/historical-directory-entry.tsx','utf8');
 assert(card.includes('href="#einsamkeit/stadtteile/t10-6"'));
 assert(card.includes('Historische Kneipen, Gaststätten und Begegnungsorte'));
 assert(card.includes('Entdecken Sie frühere Bergedorfer Kneipen, Gastwirtschaften, Cafés und andere Begegnungsorte – mit historischen Fotos, Zeitungsartikeln, Werbeanzeigen und persönlichen Erinnerungen.'));
 for(const file of ['history-entry.tsx','loneliness.tsx'])assert(readFileSync('app/'+file,'utf8').includes('<HistoricalDirectoryEntry/>'));
 assert(readFileSync('app/loneliness.tsx','utf8').includes("['begegnung','stadtteile'].includes(node?.id)"));
 assert(!readFileSync('app/platform.tsx','utf8').includes('<HistoricalDirectoryEntry/>'));
 const css=readFileSync('app/globals.css','utf8');assert(css.includes('.historical-directory-entry:focus-visible'));assert(css.includes('padding:clamp(20px,4vw,32px)'));
});
test('Historische Begegnungsortkarte ist am Anfang des Verzeichnisses direkt erreichbar',()=>{
 const page=readFileSync('app/loneliness.tsx','utf8');
 const quick=page.indexOf('historic-map-quick-access'),search=page.indexOf('className="loneliness-search"');
 assert(quick>=0&&search>quick);
 assert(page.includes('Historische Karte anzeigen'));
 assert(page.includes('Vollständiges Verzeichnis anzeigen'));
 assert(page.includes("{mapView&&node?.id==='t10-6'&&<HistoricalCollectionMapView"));
 assert(page.includes('!mapView&&node?.id===\'t10-6\'')||page.includes('node?.id===\'t10-6\'&&!mapView'));
});
test('Bestehender historischer Bestand bleibt erhalten; freigegebene Ergänzungen werden additiv übernommen',()=>{
 const mediaFile='frontend/lib/historical-media-4.json';
 const oldMedia=JSON.parse(execFileSync('git',['show',baseline+':'+mediaFile]));
 const actualMedia=JSON.parse(readFileSync('lib/historical-media-4.json','utf8'));
 const expectedMedia=oldMedia.filter(m=>m.id!=='B088').map(m=>({...m,source:m.source.replace('Bereitgestelltes Bildarchiv; Sammlung Bergedorfer Fotos – von damals bis heute. '+sentence,'Historische Bildsammlung Ronald Hartmann – Bergedorfer Fotos von damals bis heute.')}));
 assert.deepEqual(actualMedia,expectedMedia);assert.equal(actualMedia.flatMap(m=>m.numbers).length,87);
 const file='frontend/lib/historical-places-4.json';
 const oldPlaces=JSON.parse(execFileSync('git',['show',baseline+':'+file]));
 const actualPlaces=JSON.parse(readFileSync('lib/historical-places-4.json','utf8'));
 const byId=new Map(actualPlaces.map(p=>[p.id,p]));
 assert.equal(byId.size,actualPlaces.length,'Orts-IDs müssen eindeutig sein');
 for(const old of oldPlaces){
  const current=byId.get(old.id);assert(current,'bestehende ID fehlt: '+old.id);
  if(!['my-life','parlament','korfu','la-casa'].includes(old.id))assert.equal(current.address,old.address,'Adresse verändert: '+old.id);
  assert.deepEqual(current.images,old.images.filter(id=>id!=='B088'),'Bildreferenzen verändert: '+old.id);
  for(const phase of old.phases){const explicitlyRenamed=['boberger-hoehe|Boberger Höhe / Zum Kanzler','anker|Konzerthaus Zum Anker','rappolt-zweite-kneipe|Zweite unbenannte Kneipe am Rappoltweg'].includes(old.id+'|'+phase.name);assert(explicitlyRenamed||current.phases.some(p=>p.name===phase.name),'bestehende Phase fehlt: '+old.id+' / '+phase.name);}
  for(const source of old.sources)assert(current.sources.includes(source),'bestehende Quelle fehlt: '+old.id+' / '+source);
 }
 assert(actualPlaces.length>=oldPlaces.length+32,'Die beauftragten zusätzlichen Rechercheeinträge fehlen.');
 const oldSources=JSON.parse(execFileSync('git',['show',baseline+':frontend/lib/historical-sources-4.json']));
 const actualSources=JSON.parse(readFileSync('lib/historical-sources-4.json','utf8'));
 const sourceById=new Map(actualSources.map(s=>[s.id,s]));
 assert.equal(sourceById.size,actualSources.length,'Quellen-IDs müssen eindeutig sein');
 for(const source of oldSources)assert.deepEqual(sourceById.get(source.id),source,'bestehende Quelle verändert: '+source.id);
});
test('Öffentlich ausgelieferte Dateien enthalten den beanstandeten Satz nicht',()=>{
 const walk=p=>readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p+'/'+e.name):[p+'/'+e.name]);
 for(const p of walk('dist').filter(p=>/\.(js|json|html|css|txt)$/.test(p)))assert(!readFileSync(p,'utf8').includes(sentence),p);
});

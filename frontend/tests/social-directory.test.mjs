import test from 'node:test';
import assert from 'node:assert/strict';
import {socialOffers,socialFacilities,filterSocialOffers} from '../lib/social-directory.mjs';
import {transitDirections} from '../lib/transit-links.mjs';

test('Social directory links unique offers to sourced public facilities',()=>{
 assert.equal(new Set(socialFacilities.map(entry=>entry.id)).size,socialFacilities.length);
 assert.equal(new Set(socialOffers.map(entry=>entry.id)).size,socialOffers.length);
 for(const offer of socialOffers)assert.ok(socialFacilities.some(entry=>entry.id===offer.facilityId));
 for(const facility of socialFacilities){
  assert.equal(new URL(facility.source).protocol,'https:');
  if(facility.positionUrl){
   const position=new URL(facility.positionUrl);
   assert.ok(['www.openstreetmap.org','geodienste.hamburg.de','www.nordkirche.de','www.google.com'].includes(position.hostname));
   assert.ok(Number.isFinite(facility.lat)&&Number.isFinite(facility.lon));
  }else assert.ok(facility.lat===undefined&&facility.lon===undefined);
 }
});

test('Social directory combines filters and preserves unknown costs',()=>{
 assert.deepEqual(filterSocialOffers({category:'Beratung',district:'Bergedorf',cost:'Kostenlos',query:'pflege angehörige'}).map(offer=>offer.id),['pflegeberatung']);
 assert.ok(filterSocialOffers({district:'Lohbrügge',cost:'Kostenlos',format:'Sprechstunde'}).some(offer=>offer.id==='familienhebammensprechstunde-lohbruegge'));
 assert.ok(filterSocialOffers({district:'Lohbrügge',cost:'Unbekannt',category:'Psychosoziale Gesundheit'}).some(offer=>offer.id==='sozialpsychiatrische-beratung'));
});

test('Transit links encode the destination and transmit no origin',()=>{
 assert.equal(transitDirections('   '),null);
 const url=new URL(transitDirections('Weg 5 & Hof, Hamburg'));
 assert.equal(url.origin,'https://www.google.com');
 assert.equal(url.searchParams.get('api'),'1');
 assert.equal(url.searchParams.get('travelmode'),'transit');
 assert.equal(url.searchParams.get('destination'),'Weg 5 & Hof, Hamburg');
 assert.equal(url.searchParams.has('origin'),false);
});

test('Sozialraum-Zuständigkeit und Besuchsort werden getrennt gefiltert',()=>{
 assert.ok(filterSocialOffers({area:'Marschlande',reaches:'Tatenberg'}).some(offer=>offer.id==='mobelan'));
 assert.ok(!filterSocialOffers({district:'Tatenberg'}).some(offer=>offer.id==='mobelan'));
 assert.deepEqual(filterSocialOffers({language:'Ukrainisch',district:'Neuallermöhe'}).map(offer=>offer.id),['mobile-ukraine-hilfe']);
 assert.deepEqual(filterSocialOffers({age:16,district:'Lohbrügge',category:'Offene Kinder- und Jugendarbeit'}).map(offer=>offer.id),['maedchentreff-lohbruegge','greenkids-maedchen']);
});

test('Zeit- und Umkreisfilter verwenden belegte Regelzeiten und Positionen',()=>{
 const now=new Date('2026-12-29T16:00:00+01:00');
 assert.ok(filterSocialOffers({openNow:true,now}).some(offer=>offer.id==='musik-1000-steine'));
 assert.ok(!filterSocialOffers({openNow:true,now}).some(offer=>offer.id==='mobelan'));
 const start=socialFacilities.find(facility=>facility.id==='1000-steine-bergedorf');
 const sameBuilding=filterSocialOffers({start,radius:0.01});
 assert.ok(sameBuilding.some(offer=>offer.id==='musik-1000-steine'));
 assert.ok(!sameBuilding.some(offer=>offer.id==='nummer-gegen-kummer'));
});

test('Alle 101 Ausgangspositionen haben einen Entwurfseintrag oder einen dokumentierten offenen Befund',async()=>{
 const {readFile}=await import('node:fs/promises');
 const file=new URL('../../docs/arbeitsauftrag-71-1-abgleich.json',import.meta.url);
 const {einträge:records}=JSON.parse(await readFile(file,'utf8'));
 const publishedIds=new Set([...socialOffers,...socialFacilities].map(entry=>entry.id));
 assert.deepEqual(records.map(record=>record.nr),Array.from({length:101},(_,index)=>index+1));
 for(const record of records){
  if(record.entwurfsId)assert.ok(publishedIds.has(record.entwurfsId),record.name);
  else{
   assert.match(record.status,/zurückgestellt/u);
   assert.ok(record.prüfvermerk);
  }
 }
});

test('Ergänzte Angebote sind nach Zuständigkeit, Kosten und Teilnahmeform auffindbar',()=>{
 assert.ok(filterSocialOffers({area:'Marschlande',format:'Gruppe',cost:'Kostenlos',audience:'Mädchen'}).some(offer=>offer.id==='mona-lisa-kunstgruppe'));
 assert.ok(filterSocialOffers({query:'wassersport',district:'Allermöhe'}).some(offer=>offer.id==='segelzentrum-dove-elbe'));
 assert.ok(filterSocialOffers({stepFree:true,language:'Deutsch',registration:'Erforderlich'}).some(offer=>offer.id==='familienhebammensprechstunde-lohbruegge'));
});

test('Mehrere Besuchsorte bleiben unter einem Angebot erreichbar und nach Besuchsstadtteil filterbar',async()=>{
 const {getSocialMapGroups,getSocialVisitSites,mapLocationKey}=await import('../lib/social-directory.mjs');
 const offer=socialOffers.find(entry=>entry.id==='muetterberatung-bergedorf');
 assert.equal(getSocialVisitSites(offer).length,3);
 assert.equal(getSocialMapGroups([offer]).length,3);
 assert.equal(getSocialMapGroups([offer],'Neuallermöhe').length,1);
 assert.ok(filterSocialOffers({district:'Neuallermöhe',query:'Mütterberatung'}).includes(offer));
 assert.equal(socialOffers.length,129);
 assert.equal(getSocialMapGroups(socialOffers).length,83);
 assert.equal(socialOffers.filter(entry=>!getSocialVisitSites(entry).some(mapLocationKey)).length,18);
});

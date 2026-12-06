import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalPlaceById,historicalSources} from '../lib/loneliness-local.mjs';

test('Nr. 026 verlinkt den Abendblatt-Quelleneintrag mit den Grenzen des Belegs',()=>{
 const place=historicalPlaceById('die-13');
 assert.ok(place.sources.includes('abendblatt13'));
 assert.ok(place.phases[0].sources.includes('abendblatt13'));
 assert.match(place.phases[0].statement,/38 Jahre Betriebsdauer/);
 assert.match(place.phases[0].statement,/30\. April 2013 bleibt berichtetes/);
 assert.equal(historicalSources.abendblatt13.verificationStatus,'fulltext_unavailable');
});

import baselinePlaces from '../lib/historical-places-4.json' with {type:'json'};
import baselineNumbers from '../lib/historical-directory-numbers.json' with {type:'json'};
import {historicalPlaces,resolveLocalView} from '../lib/loneliness-local.mjs';
import {historicalDirectoryNumber,historicalMapPoint,filterHistoricalDirectory} from '../lib/historical-directory.mjs';

test('alle Bestandsnummern, Routen, Phasen, Bilder und Quellen bleiben erhalten',()=>{
 assert.equal(historicalPlaces.length,165);
 assert.equal(new Set(historicalPlaces.map(place=>historicalDirectoryNumber(place.id))).size,165);
 for(const old of baselinePlaces){
  const current=resolveLocalView('t10-6',{ort:old.id}).place;
  assert.equal(historicalDirectoryNumber(old.id),baselineNumbers[old.id]);
  assert.deepEqual(current.images,old.images);
  assert.deepEqual(current.phases.slice(0,old.phases.length),old.phases);
  for(const key of ['sources','aliases','related'])assert.deepEqual(current[key].slice(0,old[key].length),old[key]);
  assert.deepEqual(current.reportRefs,old.reportRefs);
  assert.ok(current.sources.length,old.id);
 }
 for(const place of historicalPlaces.slice(149)){
  assert.equal(historicalMapPoint(place.id),null);
  for(const id of place.sources)assert.ok(historicalSources[id],id);
 }
});

test('Adressbelege aus B002 sind als historische Quellen den richtigen Artikeln zugeordnet',()=>{
 const time=historicalPlaceById('time');
 const kogge=historicalPlaceById('kogge');
 assert.match(time.address,/26g/);
 assert.ok(time.sources.includes('a48-b002'));
 assert.match(kogge.phases.at(-1).statement,/Serrahnstraße 9.*Serrahnstraße 2/);
 assert.ok(kogge.sources.includes('feuerwehr2004'));
 for(const [query,id] of [['Virus','belami'],['Bastion','belami'],['Indi','indianapolis-roller-park'],['Krombacher','kulmbacher']]){
  assert.ok(filterHistoricalDirectory({query}).some(place=>place.id===id),query);
 }
});

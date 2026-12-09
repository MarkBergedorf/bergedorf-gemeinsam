import test from 'node:test';
import assert from 'node:assert/strict';
import revision from '../lib/historical-auftrag49-3.json' with {type:'json'};
import {places,directoryNumbers,sources} from '../lib/historical-register.mjs';
import {historicalLocationCategory,historicalMapPoint,historicalStreet} from '../lib/historical-directory.mjs';

test('Neue Belege und Suchräume ergänzen die historischen Einzelartikel und Nummern',()=>{
  assert.equal(places.length,169);
  assert.equal(new Set(Object.values(directoryNumbers)).size,169);
  const knownSources=new Set(sources.map(source=>source.id));
  const place=id=>places.find(p=>p.id===id);
  for(const [id,update] of Object.entries(revision.updates)){
    assert.ok(place(id).phases.length>update.phases.length,id);
    for (const phase of update.phases) assert.ok(place(id).phases.includes(phase),id);
    for(const entry of update.phases)assert.ok(entry.sources.every(source=>knownSources.has(source)),id);
  }
  for(const [id,street] of [['stadt-petersburg','Sachsentor'],['hansa-saal','Am Brink'],['roehmer','Alte Holstenstraße']]){
    assert.equal(historicalStreet(place(id)),street);
    assert.equal(historicalLocationCategory(place(id)),'street');
    assert.equal(historicalMapPoint(id),null);
  }
  for(const id of ['capeletti','klatsch','marienburg']){
    assert.equal(historicalMapPoint(id).precision,'approximate');
    assert.ok(historicalMapPoint(id).radius>0);
  }
  assert.equal(historicalMapPoint('penny-lane'),null);
  assert.equal(historicalMapPoint('tasso'),null);
  assert.equal(historicalMapPoint('moonlight'),null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import revision from '../lib/historical-auftrag50.json' with {type:'json'};
import {places,directoryNumbers,sources} from '../lib/historical-register.mjs';
import {historicalLocationCategory,historicalMapPoint} from '../lib/historical-directory.mjs';
import {historicalPlaceHref} from '../lib/loneliness-local.mjs';

test('Vier neue Artikel belegen die Nummern 166 bis 169 und haben eigene Direktadressen',()=>{
  const knownSources=new Set(sources.map(source=>source.id));
  const numbers=['166','167','168','169'];
  assert.equal(places.length,169);
  assert.deepEqual(revision.places.map(place=>directoryNumbers[place.id]),numbers);
  assert.equal(new Set(Object.values(directoryNumbers)).size,169);
  for(const entry of revision.places){
    assert.ok(places.includes(entry));
    assert.ok(historicalPlaceHref(entry.id).endsWith('ort='+entry.id));
    assert.ok(entry.phases.every(phase=>phase.sources.length&&phase.sources.every(id=>knownSources.has(id))));
    assert.deepEqual(entry.images,[]);
  }
  for(const id of ['forsthaus-bergedorf','bergedorfer-hoehe','zum-goldenen-kringel']){
    assert.equal(historicalMapPoint(id)?.precision,'documented');
  }
  const stimmann=places.find(place=>place.id==='stimmanns-gasthof');
  assert.match(stimmann.address,/Nr\. 47/);
  assert.equal(historicalLocationCategory(stimmann),'unknown');
  assert.equal(historicalMapPoint(stimmann.id),null);
  assert.equal(directoryNumbers['boberger-hoehe'],'015');
});

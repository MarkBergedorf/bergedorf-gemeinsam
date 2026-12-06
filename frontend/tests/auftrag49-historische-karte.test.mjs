import test from 'node:test';
import assert from 'node:assert/strict';
import legacy from '../lib/historical-map-points-1.json' with {type:'json'};
import additions from '../lib/historical-map-auftrag49.json' with {type:'json'};
import {historicalLocationPoints,historicalMapPointsFor} from '../lib/historical-map-points.mjs';
import {historicalDirectoryStats,filterHistoricalDirectory} from '../lib/historical-directory.mjs';

test('Bestandspunkte bleiben räumlich erhalten, Time nutzt die historisch belegte Nummer 26g',()=>{
 for(const old of legacy){
  if(old.id==='time')continue;
  assert.ok(historicalLocationPoints.some(point=>point.id===old.id&&point.lat===old.lat&&point.lon===old.lon),old.id);
 }
 assert.match(historicalMapPointsFor('time')[0].referenceAddress,/Mendelstraße 26g/);
 assert.equal(historicalMapPointsFor('moonlight').length,0);
 for(const point of additions){
  assert.match(point.source,/^https:\/\//);
  assert.ok(point.lat>=53.39&&point.lat<=53.55&&point.lon>=10.07&&point.lon<=10.35,point.id);
  if(point.radius)assert.equal(point.precision,'approximate');
 }
});
test('Alternative Adressen führen auf einen Artikel und werden einmal gezählt',()=>{
 assert.deepEqual(historicalMapPointsFor('bla-bla').map(point=>point.referenceAddress.split(',')[0]),['Holtenklinker Straße 20','Holtenklinker Straße 22']);
 assert.equal(filterHistoricalDirectory({query:'Nr. 164',accuracy:'conflicting'}).length,1);
 assert.equal(filterHistoricalDirectory({query:'026'})[0]?.id,'die-13');
 const stats=historicalDirectoryStats();
 assert.equal(stats.landmarks,2);
 assert.equal(stats.mapped+stats.streetReferenced+stats.unlocated,stats.total);
 assert.equal(Object.values(stats.pointCounts).reduce((sum,n)=>sum+n,0),stats.mapped);
});

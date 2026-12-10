import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import places from '../lib/historical-places-4.json' with {type:'json'};
import points from '../lib/historical-map-points-1.json' with {type:'json'};
import roadData from '../lib/historical-street-reference-data.json' with {type:'json'};
import numberData from '../lib/historical-directory-numbers.json' with {type:'json'};
import {historicalDirectoryEntries,historicalDirectoryNumberById,historicalDirectoryStats,historicalLocationCategory,historicalResearchNeeds,historicalStreet,historicalHouseNumberKnown,filterHistoricalDirectory,historicalStreetReferenceName,historicalMapPoint} from '../lib/historical-directory.mjs';

test('Auftrag 42: alle 149 Orts-IDs erhalten und alphabetisch mit eigenen persistenten Verzeichnisnummern versehen',()=>{
 assert.equal(places.length,149);assert.equal(new Set(places.map(p=>p.id)).size,149);
 assert.equal(Object.keys(numberData).length,149);assert.equal(historicalDirectoryNumberById.size,169);
 assert.equal(new Set(Object.values(numberData)).size,149);assert.deepEqual([...Object.values(numberData)].sort(),Array.from({length:149},(_,i)=>String(i+1).padStart(3,'0')));
 const sorted=[...historicalDirectoryEntries].sort((a,b)=>new Intl.Collator('de',{sensitivity:'base',numeric:true}).compare(a.name,b.name)||a.id.localeCompare(b.id));
 assert.deepEqual(historicalDirectoryEntries.map(p=>p.id),sorted.map(p=>p.id));
 assert.equal(historicalDirectoryEntries[0].name,'„Bei Alex“ / Alex Treff 90');
});

test('Standortkategorien sind vollständig, automatisch gezählt und geografische Unsicherheit bleibt sichtbar',()=>{
 const stats=historicalDirectoryStats();assert.equal(stats.total,169);assert.equal(stats.mapped,95);assert.equal(stats.mapEntries,156);assert.equal(stats.streetReferenced,61);assert.equal(stats.unlocated,13);assert.equal(Object.values(stats.counts).reduce((a,b)=>a+b,0),169);
 assert.deepEqual(stats.counts,{documented:5,address:46,street:58,witness:2,approximate:39,conflicting:8,unknown:11});
 assert.deepEqual(stats.pointCounts,{documented:5,address:46,witness:2,approximate:37,conflicting:5});
 assert.equal(historicalLocationCategory(places.find(p=>p.id==='korfu')),'conflicting');
 assert.equal(historicalLocationCategory(places.find(p=>p.id==='destille')),'street');
 assert.equal(historicalLocationCategory(places.find(p=>p.id==='hansa-saal')),'unknown');
 assert.equal(historicalHouseNumberKnown(places.find(p=>p.id==='destille')),false);
 assert.equal(historicalHouseNumberKnown(places.find(p=>p.id==='boberger-dorfkrug')),true);
});

test('Straßenhinweise verwenden aktuelle OSM-Linien statt erfundener Standortpunkte',()=>{
 assert.equal(points.filter(p=>!p.landmark).length,25);
 assert.equal(points.find(p=>p.id==='kogge').precision,'address');assert.equal(points.find(p=>p.id==='frische-quelle').precision,'address');assert.equal(points.find(p=>p.id==='ali-neu').precision,'approximate');assert.equal(places.filter(p=>p.coordinates!==null).length,0);
 assert.equal(roadData.length,45);assert.equal(roadData.filter(r=>r.results.length).length,38);assert.equal(roadData.reduce((n,r)=>n+r.results.length,0),94);
 const mappedRoads=new Set(roadData.filter(r=>r.results.length).map(r=>r.name));
 for(const street of roadData.filter(r=>r.results.length))for(const road of street.results){assert.ok(road.osmId);assert.equal(road.geojson.type,'LineString');assert.ok(road.geojson.coordinates.length>1);for(const [lon,lat] of road.geojson.coordinates){assert(lon>=10.05&&lon<=10.36,street.name);assert(lat>=53.40&&lat<=53.56,street.name)}}
 assert.ok(mappedRoads.has(historicalStreetReferenceName('Holtenklinkerstraße')));
 assert.equal(historicalStreetReferenceName('Holtenklinkerstraße'),'Holtenklinker Straße');
 assert.equal(historicalStreet(places.find(p=>p.id==='stadt-luebeck')),'Alte Holstenstraße');
 for(const p of places){const street=historicalStreet(p);if(street&&historicalMapPoint(p.id))continue;if(street&&mappedRoads.has(historicalStreetReferenceName(street)))assert.ok(['street','address','conflicting','approximate'].includes(historicalLocationCategory(p)))}
});

test('Vollständiges Verzeichnis, offene Recherchefilter und Kartendarstellung sind erreichbar',()=>{
 assert.equal(filterHistoricalDirectory().length,169);
 assert.ok(filterHistoricalDirectory({query:'Destille'}).some(p=>p.id==='destille'));
 assert.ok(filterHistoricalDirectory({needs:['house-number']}).every(p=>historicalResearchNeeds(p).some(n=>n.id==='house-number')));
 assert.ok(filterHistoricalDirectory({accuracy:'conflicting'}).every(p=>historicalLocationCategory(p)==='conflicting'));
 const page=readFileSync('app/loneliness-local.tsx','utf8'),map=readFileSync('app/historical-encounters-map.tsx','utf8'),route=readFileSync('app/loneliness.tsx','utf8');
 for(const label of ['Orte mit offenen Standortfragen','Orte mit fehlender Hausnummer','Orte mit sonstigem Recherchebedarf'])assert.ok(page.includes(label));
 const directory=readFileSync('lib/historical-directory.mjs','utf8');
 for(const label of ['Standort gut belegt','Anschrift bekannt','Straße bekannt','Ungefährer Bereich bekannt','Standortangaben widersprüchlich','Standort unbekannt'])assert.ok(directory.includes(label));
 assert.ok(map.includes('historical-directory-content')===false);assert.ok(route.includes('historical-directory-content'));
 assert.ok(map.includes('Kartendaten: © OpenStreetMap-Mitwirkende'));
 for(const label of ['Orte mit Standort oder ungefährem Bereich auf der Karte','Orte mit Standortangaben ausschließlich im Verzeichnis oder ohne bekannte Lage','Noch offen: '])assert.ok(map.includes(label));
 assert.doesNotMatch(map,/streetReferences|L\.geoJSON|Straßenlinien/);
 assert.ok(page.includes('historischeDirectoryNumber(place.id)')||page.includes('historicalDirectoryNumber(place.id)'));
});

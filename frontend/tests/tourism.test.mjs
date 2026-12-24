import { tourismMobilityEntries } from '../lib/tourism-mobility.mjs';
const mobilityIds = new Set(tourismMobilityEntries.map(item => item.id));
const newBikeMarkers = new Set(['stadtrad']);
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {tourismCategories,tourismItems,tourismMarkers,tourismHighlights,tourismMapCategories,tourismMapKinds,filterTourismItems} from '../lib/tourism-data.mjs';
import {tourismRailRoutes} from '../lib/tourism-rail-routes.mjs';
import {getTourismRouteStationBounds,isBobergReferenceFeatureVisible,isSelectedGopNatureRoute,tourismMapRoutes,tourismRouteMapPoints} from '../lib/tourism-map-routes.mjs';
import {parseRoute} from '../lib/navigation.mjs';

test('tourism directory has all 13 categories and stable unique records',()=>{
  assert.equal(tourismCategories.length,13);
  assert.equal(new Set(tourismCategories.map(x=>x.id)).size,13);
  assert.equal(new Set(tourismItems.map(x=>x.id)).size,tourismItems.length);
  for(const item of tourismItems){
    assert.ok(item.name&&item.description&&item.place,item.id);
    assert.ok(item.source?.url?.startsWith('https://'),item.id);
    assert.match(item.checkedOn,item.marketInfo?/^2026-12-(07|23)$/:/^2026-(11-\d{2}|12-2[34])$/,item.id);
  }
});

test('tourism entries cover all 14 borough districts without fabricated map coordinates',()=>{
  const all=tourismItems.map(x=>`${x.name} ${x.place} ${x.address||''}`).join('\n').toLocaleLowerCase('de');
  for(const place of ['bergedorf','lohbrügge','billwerder','moorfleet','neuallermöhe','allermöhe','spadenland','tatenberg','ochsenwerder','reitbrook','curslack','neuengamme','kirchwerder','altengamme']){
    assert.ok(all.includes(place),`missing district ${place}`);
  }
  assert.ok(tourismMarkers.length>0);
  for(const item of tourismMarkers){
    assert.ok(Number.isFinite(item.lat)&&Number.isFinite(item.lon),item.id);
    assert.match(item.coordinateSource,mobilityIds.has(item.id)?/^https:\/\/(?:www\.)?(?:openstreetmap\.org|bahnhof\.de|pr\.hamburg|buspoint-hamburg\.de)\//:/openstreetmap\.org\/(?:node|way|relation)\//,item.id);
  }
});

test('tourism feature is linked into navigation and preserves map consent and existing sections',async()=>{
  const platform=await readFile(new URL('../app/platform.tsx',import.meta.url),'utf8');
  const navigation=await readFile(new URL('../lib/main-navigation.mjs',import.meta.url),'utf8');
  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  assert.match(platform,/import \{TourismPage\} from '\.\/tourism'/);
  assert.match(platform,/page==='tourismus'\?<TourismPage\/>/);
  assert.match(navigation,/\{id:'tourismus',label:'Gäste und Tourismus',lines:\['Gäste und','Tourismus'\],target:'#tourismus'\}/);
  assert.match(page,/useMapPrivacy\('openfreemap'/);
  assert.match(page,/if\(!consent\|\|!root\.current\)return;[\s\S]*import\('leaflet'\),import\('\.\.\/lib\/history-tiles\.mjs'\)/);
  assert.doesNotMatch(page,/Erst nach Ihrer Zustimmung/);
  assert.match(page,/privacy\.ask/);
  assert.match(page,/Position auf der Karte anzeigen/);
  assert.match(platform,/page==='politik'&&route\.tab==='begegnungsorte'/);
  assert.match(platform,/page==='geschichte'&&route\.tab==='orte'/);
  assert.match(platform,/page==='veranstaltungen'\?<EventsPage\/>/);
});


test('tourism search, category and free filters combine and return empty states correctly',()=>{
  assert.equal(filterTourismItems({categoryIds:['unterkunft']}).length,17); // Einschließlich Fährhaus Tatenberg
  assert.ok(filterTourismItems({query:'Moorfleet'}).some(x=>x.id==='eichbaumsee'));
  assert.ok(filterTourismItems({query:'Vierländer',categoryIds:['rad']}).some(x=>x.id==='kirchentour'));
  assert.ok(filterTourismItems({freeOnly:true}).length>0);
  assert.equal(filterTourismItems({query:'does-not-exist'}).length,0);
  assert.equal(parseRoute('#tourismus').page,'tourismus');
});

test('all 93 original tourism records remain; Auftrag 28 revisions are limited to the specified location records',async()=>{
  const baseline=JSON.parse(await readFile(new URL('./fixtures/tourism-original-records.json',import.meta.url),'utf8'));
  const current=new Map(tourismItems.map(item=>[item.id,item]));
  const revised=new Set(['st-petri','altstadt','serrahn','rathaus','sternwarte','kirchen-vierlande','bahnhof-alt','spaziergang','kirchentour','schloss','rieckhaus','berg-museumslandschaft','sternwarte-fuehrung','rieck-fuehrungen','muehlen-fuehrungen','schifffahrtslinie','atg','vierlaender-ewer','tourist-info','tourism-info','karoline','geschichtskontor']);
  const categoryRevised=new Set(['schifffahrtslinie','atg','vierlaender-ewer','tourist-info','tourism-info','karoline']);
  assert.equal(baseline.length,93);
  for(const original of baseline){
    const item=current.get(original.id);
    assert.ok(item,`original record missing: ${original.id}`);
    if(!revised.has(original.id))assert.equal(item.name,original.name,original.id);
    if(!categoryRevised.has(original.id))assert.equal(item.category,original.category,original.id);
    if(!revised.has(original.id))assert.equal(item.description,original.description,original.id);
    if(!['schifffahrtslinie','atg','vierlaender-ewer'].includes(original.id))assert.equal(item.source.url,original.source,original.id);
  }
  assert.deepEqual([...revised].filter(id=>!current.has(id)),[]);
  assert.ok(tourismItems.length>baseline.length,'new records must extend the directory');
  const latestAdditions=new Set(['kupferhofterrassen','villenviertel','st-johannis-neuengamme','st-johannis-curslack','st-nicolai-altengamme','st-severini-kirchwerder']);
  for(const item of tourismItems.filter(x=>!x.marketInfo&&!baseline.some(old=>old.id===x.id)))assert.equal(item.checkedOn,item.hike?'2026-12-24':(item.id==='faehrhaus-tatenberg'||mobilityIds.has(item.id))?'2026-12-23':['karoline','geschichtskontor'].includes(item.id)?'2026-11-30':latestAdditions.has(item.id)?'2026-11-23':'2026-11-22',item.id);
});

test('the ten source-selected highlights are traceable and linked to existing records',()=>{
  assert.equal(tourismHighlights.length,10);
  assert.deepEqual(tourismHighlights.map(x=>x.id),['vier-marschlande-highlight','zollenspieker','sternwarte','boberger-niederung','rieckhaus','schloss','dove-elbe','gedenkstaette','altstadt','hof-eggers']);
  for(const highlight of tourismHighlights){
    assert.ok(highlight.itemIds.length>0,highlight.id);
    for(const id of highlight.itemIds)assert.ok(tourismItems.some(x=>x.id===id),`${highlight.id} -> ${id}`);
  }
  assert.equal(tourismItems.find(x=>x.id==='gedenkstaette').tone,'gedenkort');
  assert.ok(tourismMapCategories.some(x=>x.id==='highlights'&&x.label==='10 Highlights'));
});

test('four GÖP nature trail records preserve flyer facts and use separately sourced OSM route lines',async()=>{
  const expected=[
    ['duenenweg-boberg',3.6,'ca. 1,5 Stunden','Schmetterling','#f58220','goep_Flyer_D_nenweg_Final.pdf'],
    ['moorweg-boberg',2.7,'ca. 1 Stunde','Vogel','#e3d500','goep_Flyer_Moorweg_tempor_r_Final.pdf'],
    ['terrassenweg-boberg',3.3,'ca. 1,5 Stunden','Blume','#e83e9b','goep_Flyer_Terassenweg_Final.pdf'],
    ['wiesenweg-boberg',4.6,'ca. 2 Stunden','Hase','#2478d4','goep_Flyer_Wiesenweg_Final.pdf'],
  ];
  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  assert.equal(tourismItems.filter(x=>x.natureTrail).length,4);
  for(const [id,length,duration,symbol,color,pdf] of expected){
    const item=tourismItems.find(x=>x.id===id);
    assert.ok(item,`missing ${id}`);
    assert.equal(item.routeLengthKm,length,id);
    assert.equal(item.routeDuration,duration,id);
    assert.equal(item.routeSymbol,symbol,id);
    assert.equal(item.routeColor,color,id);
    assert.match(item.source.url,new RegExp(pdf.replaceAll('.','\\.')));
    assert.ok(item.categoryLinks.includes('natur')&&item.categoryLinks.includes('familie'));
    assert.ok(item.mapKinds.includes('trails'));
    assert.equal(item.lat,undefined,`${id}: do not invent a point`);
    assert.equal(item.lon,undefined,`${id}: do not invent a point`);
    assert.match(item.routeGeometryStatus,/OSM-Wanderwegrelation/i,id);
    assert.ok(item.additionalSources.some(x=>x.url.startsWith('https://www.openstreetmap.org/relation/')),id);
    assert.equal(item.checkedOn,'2026-11-22',id);
  }
  const moor=tourismItems.find(x=>x.id==='moorweg-boberg');
  assert.ok(moor.additionalSources.some(x=>x.url.includes('boberger-niederung-165636')));
  assert.match(moor.description,/Unterberg/);
  assert.doesNotMatch(page,/OpenStreetMap-Wanderwegrelationen wurden mit den GÖP-Karten auf Seite 2 abgeglichen/);
  assert.doesNotMatch(page,/GÖP-Originalkarte visuell abgeglichen/);
  assert.match(page,/GÖP-Faltblatt: \$\{Number\(p\.publishedLengthKm\)/);
  assert.match(page,/OpenStreetMap-Wanderwegrelation/);
  assert.match(page,/Originalfaltblatt öffnen/);
  assert.match(page,/Die aktuelle Zugangssperrung und die örtliche Beschilderung der BUKEA beachten/);
});

test('separately sourced GÖP hiking relations have full multi-line geometry, route labels, popups, and independent visibility',async()=>{
  const geo=JSON.parse(await readFile(new URL('../public/assets/goep-naturwege-boberg.geojson',import.meta.url),'utf8'));
  assert.equal(geo.type,'FeatureCollection');
  assert.match(geo.attribution,/OpenStreetMap-Mitwirkende, ODbL 1\.0/);
  const expected=new Map([['duenenweg-boberg',3502],['moorweg-boberg',2684],['terrassenweg-boberg',3269],['wiesenweg-boberg',4314]]);
  assert.equal(geo.features.length,4);
  for(const feature of geo.features){
    const p=feature.properties;
    assert.ok(expected.has(p.id),p.id);
    assert.equal(feature.geometry.type,'MultiLineString',p.id);
    assert.ok(feature.geometry.coordinates.length>=14,p.id);
    assert.ok(feature.geometry.coordinates.every(line=>line.length>=2),p.id);
    assert.equal(p.lineLengthMeters,expected.get(p.id),p.id);
    assert.equal(p.osmOperator,'Naturschutzverband GÖP',p.id);
    assert.equal(p.route,'hiking',p.id);
    assert.equal(p.network,'lwn',p.id);
    assert.match(p.osmRelationUrl,/openstreetmap\.org\/relation\//,p.id);
    assert.equal(p.geometrySource,'OpenStreetMap route relation; checked against GÖP original route map page 2',p.id);
    assert.ok(feature.geometry.coordinates.flat(2).every(Number.isFinite),p.id);
    assert.ok(feature.geometry.coordinates.some(line=>line.some(([lon,lat])=>lon===p.labelPosition[0]&&lat===p.labelPosition[1])),`${p.id}: label anchored to a route vertex`);
  }
  const wiesen=geo.features.find(x=>x.properties.id==='wiesenweg-boberg');
  assert.equal(wiesen.properties.publishedLengthKm,4.6);
  assert.equal(wiesen.properties.lineLengthMeters,4314);
  const moor=geo.features.find(x=>x.properties.id==='moorweg-boberg');
  assert.equal(moor.properties.osmUpdated,'2025-07-14T11:25:08Z');
  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  assert.match(page,/geoJson\('goep-naturwege-boberg'\)/);
  assert.match(page,/label\.className=`tourism-route-label__text tourism-route-label__text--\$\{p\.id\.replace/);
  assert.match(page,/className:'tourism-route-label',opacity:1/);
  const styles=await readFile(new URL('../app/globals.css',import.meta.url),'utf8');
  const routeOffsets={moorweg:-44,wiesenweg:-7,duenenweg:18,terrassenweg:47};
  for(const [route,offset] of Object.entries(routeOffsets)){
   assert.ok(styles.includes(`.tourism-route-label__text--${route}{top:${offset}px`));
  }
  assert.match(page,/routeLabels\.clearLayers\(\)/);
  assert.match(page,/label\.textContent=`\$\{p\.symbol\} · \$\{p\.name\}`/);
  assert.match(page,/setContent\(label\)/);
  assert.match(page,/routeLayer\.bindPopup\(box\)/);
  assert.match(page,/visibleGopRoutes/);
  assert.match(page,/fitBounds\(route\.getBounds\(\)/);
  assert.match(page,/Weg auf der Karte zeigen/);
  assert.doesNotMatch(page,/Linienlänge der OpenStreetMap-Relation/);
  assert.match(page,/aktuelle Zugangssperrung/);
  assert.match(page,/const visitorDescription=/);
  assert.match(page,/<p>\{visitorDescription\(item\)\}<\/p>/);
  assert.match(page,/item\.routeGeometryStatus&&!item\.natureTrail/);
});

test('Marschbahndamm and Vierländer Eisenbahndamm are separate, sourced map lines with independent visibility',async()=>{
  const marsch=JSON.parse(await readFile(new URL('../public/assets/marschbahndamm-route.geojson',import.meta.url),'utf8'));
  const vier=JSON.parse(await readFile(new URL('../public/assets/vierlaender-bahndamm-route.geojson',import.meta.url),'utf8'));
  assert.match(marsch.attribution,/OpenStreetMap-Mitwirkende, Open Database License \(ODbL\)/);
  assert.equal(marsch.metadata.relationVersion,'42');assert.equal(marsch.features.length,1);
  assert.equal(marsch.features[0].geometry.type,'MultiLineString');
  assert.equal(marsch.metadata.wayCount,53);assert.equal(marsch.metadata.lineLengthMeters,22850);
  assert.equal(marsch.features[0].properties.segmentNames.length,5);
  assert.ok(marsch.features[0].properties.segmentNames.every(name=>name.includes('Marschbahndamm')));
  assert.equal(vier.features.length,1);assert.equal(vier.features[0].geometry.type,'LineString');
  assert.equal(vier.features[0].properties.wayId,'23323038');assert.equal(vier.features[0].properties.name,'Vierländer Eisenbahndamm');
  assert.equal(vier.metadata.lineLengthMeters,2352);assert.match(vier.metadata.geometrySelection,/does not claim to represent the complete/);
  assert.deepEqual(tourismRailRoutes.map(route=>route.id),['marschbahndamm','vierlaender-bahndamm']);
  assert.equal(tourismItems.find(item=>item.id==='marschbahndamm').railRouteLengthMeters,22850);
  assert.equal(tourismItems.find(item=>item.id==='marschbahndamm').routeGeometryStatus.includes('keine ergänzten Verbindungslinien'),true);
  assert.match(tourismRailRoutes.find(route=>route.id==='vierlaender-bahndamm').status,/Der übrige historische Streckenverlauf bis Zollenspieker wird hier nicht eingezeichnet/i);
  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  assert.match(page,/geoJson\('marschbahndamm-route'\)/);assert.match(page,/geoJson\('vierlaender-bahndamm-route'\)/);
  assert.match(page,/tourism-rail-route-controls/);assert.match(page,/railRouteLayers/);assert.match(page,/feature\?\.properties\?\.routeId===routeId/);
  assert.match(page,/tourismRailRoutesForItems/);assert.match(page,/Weg auf der Karte zeigen/);
  assert.doesNotMatch(page,/Die Linien zeigen zwei getrennte/);
  const original=JSON.parse(await readFile(new URL('./fixtures/tourism-original-records.json',import.meta.url),'utf8'));
  for(const item of original)assert.ok(tourismItems.some(current=>current.id===item.id),`missing pre-existing tourism item ${item.id}`);
  assert.equal(tourismItems.filter(item=>item.id!=='faehrhaus-tatenberg'&&!mobilityIds.has(item.id)&&!item.hike).length,151,'The route overlays do not add or replace tourism directory entries');
});

test('Auftrag 27 removes the five internal tourism map explanations from the public page while preserving visitor functions and source notices',async()=>{
  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  for(const internalText of [
    'Die Karte zeigt nur redaktionell ausgewählte Orte mit nachvollziehbarer Koordinatenquelle',
    'Die farbigen OpenStreetMap-Wanderwegrelationen wurden mit den GÖP-Karten auf Seite 2 abgeglichen',
    'Die Linien zeigen zwei getrennte und unterschiedlich belegte Abschnitte',
    'belegte Punktstandorte in der aktuellen Suche und Kartenauswahl; zusätzlich bis zu zwei getrennt schaltbare historische Bahntrassenabschnitte',
    'Diese statische Testfassung vermittelt keine Buchungen, Reservierungen, Tickets oder Zahlungen',
    'Für die Große Bergedorfer Runde liegt weiterhin keine geprüfte Liniengeometrie vor',
    'GÖP-Originalkarte visuell abgeglichen; OSM-Wanderwegrelation, keine amtliche Vermessung',
  ])assert.ok(!page.includes(internalText),`public page still contains internal explanation: ${internalText}`);
  assert.equal(tourismItems.filter(item=>item.id!=='faehrhaus-tatenberg'&&!mobilityIds.has(item.id)&&!item.hike).length,151);
  assert.equal(tourismCategories.length,13);
  assert.equal(tourismItems.filter(item=>item.natureTrail).length,4);
  assert.deepEqual(tourismRailRoutes.map(route=>route.id),['marschbahndamm','vierlaender-bahndamm']);
  assert.match(page,/tourism-rail-route-controls/);
  assert.match(page,/visibleGopRoutes/);
  assert.match(page,/visibleRailRoutes/);
  assert.match(page,/privacy\.dialog/);
  assert.match(page,/Kartengrundlage und Datenschutz: OpenFreeMap \/ OpenMapTiles \/ OpenStreetMap/);
  assert.match(page,/Koordinatenherkunft steht am jeweiligen Kartenpunkt/);
});

test('all five EntdeckerRouten are separate records without invented route lines',()=>{
  assert.deepEqual(tourismItems.filter(x=>x.routeNumber).map(x=>x.routeNumber).sort(),[1,2,3,4,5]);
  for(const id of ['rosentour','tatenberg-route','elbkiekertour','kirchentour','boberg-route'])assert.ok(tourismItems.some(x=>x.id===id),id);
  assert.equal(tourismItems.find(x=>x.id==='rosentour').routeLengthKm,25);
  assert.ok(tourismItems.filter(x=>['rosentour','boberg-route','kirchentour','tatenberg-route','elbkiekertour'].includes(x.id)).every(x=>!x.routeGeoJSON));
  assert.ok(tourismItems.find(x=>x.id==='elberadweg').additionalSources.some(x=>x.url==='https://www.elberadweg.de/'));
});

test('tourism map categories filter marked locations and keep coordinate evidence mandatory',()=>{
  assert.ok(tourismMapCategories.length>=12);
  assert.ok(tourismMapCategories.some(x=>x.id==='special-stays'));
  assert.ok(tourismMapKinds(tourismItems.find(x=>x.id==='weinfass')).includes('special-stays'));
  assert.ok(tourismMapKinds(tourismItems.find(x=>x.id==='gedenkstaette')).includes('highlights'));
  assert.ok(tourismItems.filter(x=>x.geometryType==='area').every(x=>!Number.isFinite(x.lat)&&!Number.isFinite(x.lon)));
  assert.equal(tourismMarkers.filter(item=>!mobilityIds.has(item.id)&&!newBikeMarkers.has(item.id)).length,76);
  for(const id of ['hiamo','haus-anna-elbe','hof-eggers'])assert.ok(tourismMarkers.some(x=>x.id===id&&x.coordinateSource.startsWith('https://www.openstreetmap.org/')),id);
});

test('supplementary tourism records are searchable and the 12 original tabs remain intact',async()=>{
  for(const id of ['weinfass','hamburgboats','adfc-touren','segelflugplatz-boberg','karoline','wochenmaerkte-bergedorf','bergedorfer-stadtfest','bergedorfer-weihnachtsmarkt','wutzrock','allermoeher-wiesen','alter-holzhafen','spadenlaender-spitze','bergedorfer-gehoelz'])assert.ok(tourismItems.some(x=>x.id===id),id);
  assert.equal(tourismCategories.length,13);
  assert.ok(filterTourismItems({query:'Baumzelt'}).some(x=>x.id==='haus-anna-elbe'));
  assert.deepEqual(filterTourismItems({categoryIds:['unterkunft'],bikeFriendlyOnly:true}).map(x=>x.id),['haus-anna-elbe','hiamo']);
  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  assert.match(page,/10 Highlights in Bergedorf/);
  assert.match(page,/keine Rangfolge/);
  assert.match(page,/Kartenkategorien/);
  assert.match(page,/tourismMapKinds/);
  assert.match(page,/document\.querySelector\(`\[data-tourism-id=/);
});

test('official Boberg soil trail data is bundled locally with its verified geometry, stations, and license',async()=>{
  const geo=JSON.parse(await readFile(new URL('../public/assets/bodenlehrpfad-boberg.geojson',import.meta.url),'utf8'));
  assert.equal(geo.type,'FeatureCollection');
  const routes=geo.features.filter(x=>x.properties.objektart==='route');
  const stations=geo.features.filter(x=>x.properties.objektart==='tafel');
  assert.equal(routes.length,3);
  assert.deepEqual(routes.map(x=>x.properties.typ).sort(),['Dünenweg','Moorweg','Terrassenweg']);
  assert.ok(routes.every(x=>x.geometry.type==='MultiLineString'&&x.properties.lehrpfad==='Boberg'));
  assert.equal(stations.length,10);
  assert.deepEqual(stations.map(x=>x.properties.punkt_bez),['1','2','3','4','5','6','7','8','9','10']);
  assert.ok(stations.every(x=>x.geometry.type==='Point'&&x.properties.titel&&x.properties.kurztext&&x.properties.link_artikel));
  assert.ok(geo.features.every(x=>x.properties.lizenz==='Datenlizenz Deutschland – Namensnennung 2.0'));
  assert.match(geo.attribution,/Freie und Hansestadt Hamburg/);
  const course=tourismItems.find(x=>x.id==='bodenlehrpfad-boberg');
  assert.ok(course&&course.mapKinds.includes('trails'));
  assert.ok(course.additionalSources.some(x=>x.url==='https://api.hamburg.de/datasets/v1/bodenlehrpfade/collections'));
  assert.ok(course.status.includes('14.04.2015'));
  assert.equal(tourismMapCategories.find(x=>x.id==='trails').label,'Themenwege und Lehrpfade');
  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  assert.match(page,/geoJson\('bodenlehrpfad-boberg'\)/);
  assert.match(page,/fetch\(`\$\{import\.meta\.env\.BASE_URL\}assets\/\$\{name\}\.geojson`,\{signal:controller\.signal\}\)/);
  assert.match(page,/historyTiles\(L,[^;]*\{baseUrl:import\.meta\.env\.BASE_URL\}\)/);
  assert.match(page,/L\.geoJSON\(trailGeoJSON/);
  assert.match(page,/Station \$\{p\.punkt_bez\}: \$\{p\.titel\}/);
  assert.match(page,/Erläuterung bei Hamburg\.de öffnen/);
  const background=await readFile(new URL('../lib/history-tiles.mjs',import.meta.url),'utf8');
  assert.match(background,/baseUrl=import\.meta\.env\?\.BASE_URL\|\|'\/\'/);
  assert.match(background,/asset=url=>publicAssetUrl\(url,baseUrl,location\.href\)/);
});

test('new tourism additions preserve the 112-entry base, separate verified offers from unknown access, and document both rounds',async()=>{
  const additions=['maler-lackierer-museum','reitbrooker-muehle','geschichtskontor','kuenstlerhaus-bergedorf','white-cube-bergedorf','hansa-filmstudio','swingolf-hamburg','golf-lounge-moorfleet','minigolf-gruenes-zentrum','drachenlabyrinth','boberger-reitverein','erlebnisbauernhof-burmester-reiten','milchhof-reitbrook','ackerperlen','biohof-sommerfeld','vier-marschlande-querbeet','tatenberger-schleuse','schoepfwerke-vier-marschlande','kiebitzbrack','bodenlehrpfad-boberg','grosse-bergedorfer-runde','vierlaender-volks-schuetzenfest','vierlaender-erdbeerfest'];
  for(const id of additions)assert.ok(tourismItems.some(x=>x.id===id),`missing 21.2 entry ${id}`);
  const round=tourismItems.find(x=>x.id==='grosse-bergedorfer-runde');
  assert.equal(round.routeLengthKm,7);assert.equal(round.routeStations.length,13);assert.ok(!round.routeGeoJSON);
  assert.ok(round.additionalSources.some(x=>x.url==='https://www.entdeckerrouten.org/download-vum-route-6/'));
  const milk=tourismItems.find(x=>x.id==='milchhof-reitbrook');
  assert.match(milk.description,/nicht bestätigt/);
  assert.ok(tourismItems.find(x=>x.id==='hiamo').bikeFriendly);
  assert.deepEqual(tourismItems.find(x=>x.id==='hiamo').bikeFeatures,['Listung auf der Bett+Bike-Unterkunftsplattform','Fahrradverleih und E-Bike-Verleih','Kooperation mit einer Fahrradwerkstatt','Lunchpakete','kostenfreies WLAN']);
  const originals=JSON.parse(await readFile(new URL('./fixtures/tourism-original-records.json',import.meta.url),'utf8'));
  const latestAdditions=new Set(['kupferhofterrassen','villenviertel','st-johannis-neuengamme','st-johannis-curslack','st-nicolai-altengamme','st-severini-kirchwerder']);
  for(const item of tourismItems.filter(x=>!x.marketInfo&&!originals.some(old=>old.id===x.id)))assert.equal(item.checkedOn,item.hike?'2026-12-24':(item.id==='faehrhaus-tatenberg'||mobilityIds.has(item.id))?'2026-12-23':['karoline','geschichtskontor'].includes(item.id)?'2026-11-30':latestAdditions.has(item.id)?'2026-11-23':'2026-11-22',item.id);
});

test('all 112 tourism entries published at the start of Ergänzungsauftrag 21.2 keep their full baseline fields',async()=>{
  const baseline=JSON.parse(await readFile(new URL('./fixtures/tourism-112-records.json',import.meta.url),'utf8'));
  assert.equal(baseline.length,112);
  const current=new Map(tourismItems.map(item=>[item.id,item]));
  for(const old of baseline){
    const item=current.get(old.id);
    assert.ok(item,`original published entry missing: ${old.id}`);
    if(!['st-petri','altstadt','serrahn','rathaus','sternwarte','kirchen-vierlande','bahnhof-alt','schloss','rieckhaus','berg-museumslandschaft','sternwarte-fuehrung','rieck-fuehrungen','muehlen-fuehrungen','schifffahrtslinie','atg','vierlaender-ewer','tourist-info','tourism-info','karoline','geschichtskontor'].includes(old.id))assert.equal(item.name,old.name,old.id);
    if(!['schifffahrtslinie','atg','vierlaender-ewer','tourist-info','tourism-info','karoline'].includes(old.id))assert.equal(item.category,old.category,old.id);
    if(!['st-petri','altstadt','serrahn','rathaus','sternwarte','kirchen-vierlande','bahnhof-alt','spaziergang','kirchentour','schloss','rieckhaus','berg-museumslandschaft','sternwarte-fuehrung','rieck-fuehrungen','muehlen-fuehrungen','schifffahrtslinie','atg','vierlaender-ewer','tourist-info','tourism-info','karoline','geschichtskontor'].includes(old.id))assert.equal(item.description,old.description,old.id);
    if(!['schifffahrtslinie','atg','vierlaender-ewer'].includes(old.id))assert.equal(item.source.url,old.source,old.id);
  }
});

test('Arbeitsauftrag 28 separates the named sights, maps sourced locations, and only links the walk GPX',async()=>{
  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  const byId=new Map(tourismItems.map(item=>[item.id,item]));
  assert.equal(tourismCategories.length,13);
  assert.equal(tourismItems.filter(item=>item.id!=='faehrhaus-tatenberg'&&!mobilityIds.has(item.id)&&!item.hike).length,151);
  assert.equal(tourismMarkers.filter(item=>!mobilityIds.has(item.id)&&!newBikeMarkers.has(item.id)).length,76);
  for(const id of ['st-petri','altstadt','serrahn','kupferhofterrassen','rathaus','villenviertel','sternwarte','riepenburger-muehle','st-johannis-neuengamme','st-johannis-curslack','st-nicolai-altengamme','st-severini-kirchwerder','bahnhof-alt'])assert.ok(byId.has(id),`missing independent directory item ${id}`);
  for(const id of ['st-petri','altstadt','serrahn','kupferhofterrassen','rathaus','sternwarte','riepenburger-muehle','st-johannis-neuengamme','st-johannis-curslack','st-nicolai-altengamme','st-severini-kirchwerder','bahnhof-alt']){
    const item=byId.get(id);
    assert.ok(Number.isFinite(item.lat)&&Number.isFinite(item.lon),`${id}: sourced map coordinate required`);
    assert.match(item.coordinateSource,/openstreetmap\.org\/(?:node|way|relation)\//,id);
  }
  assert.equal(byId.get('villenviertel').geometryType,'area');
  assert.equal(byId.get('villenviertel').lat,undefined);
  assert.equal(byId.get('serrahn').id,'serrahn');
  assert.notEqual(byId.get('serrahn').lat,byId.get('kupferhofterrassen').lat);
  assert.equal(byId.get('spaziergang').routeStations.length,12);
  assert.match(byId.get('spaziergang').description,/etwa 3 km/);
  assert.equal(byId.get('spaziergang').linkOnlyRouteUrl,undefined);
  assert.equal(byId.get('spaziergang').mapRouteId,'spaziergang','Auftrag 70.3 adds a separately routed line');
  assert.equal(byId.get('kirchentour').routeLengthKm,28);
  assert.equal(byId.get('kirchentour').mapRouteId,'vierlaender-kirchentour');
  assert.deepEqual(byId.get('kirchentour').routePlaceIds,['st-johannis-curslack','st-johannis-neuengamme','st-severini-kirchwerder','st-nicolai-altengamme']);
  assert.deepEqual(tourismMapRoutes.filter(route=>!route.ownHike).map(route=>route.id),['vierlaender-kirchentour','geschichtskontor-audiotour']);
  const geo=JSON.parse(await readFile(new URL('../public/assets/vierlaender-kirchentour.geojson',import.meta.url),'utf8'));
  assert.match(geo.attribution,/OpenStreetMap-Mitwirkende, Open Database License \(ODbL\) 1\.0/);
  assert.equal(geo.features.length,1);
  assert.equal(geo.features[0].geometry.type,'MultiLineString');
  assert.equal(geo.metadata.lineLengthMeters,30263);
  assert.equal(byId.get('kirchentour').additionalSources.some(source=>source.url==='https://www.openstreetmap.org/relation/7398284'),true);
  assert.match(page,/tourismus-geschichte/);
  assert.match(page,/tourismus-orte/);
  assert.match(page,/if\(!foundMap\|\|!mapReady\)return/);
  assert.match(page,/mapRouteLayers\.current\.get\(item\.mapRouteId\)/);
});

test('Arbeitsauftrag 36 preserves the directory while applying requested visitor copy, categories, links, and compact map controls',async()=>{
  const byId=new Map(tourismItems.map(item=>[item.id,item]));
  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  const css=await readFile(new URL('../app/globals.css',import.meta.url),'utf8');
  assert.equal(filterTourismItems({query:'Tourismusportal'}).some(item=>item.id==='tourism-info'),false);
  assert.ok(byId.get('tourist-info').additionalSources.some(x=>x.url==='https://www.bergedorf.de/tourismus'));
  assert.equal(byId.get('tourist-info').category,'praktisch');
  assert.equal(byId.get('tourism-info').hidden,true);
  assert.equal(byId.get('schifffahrtslinie').category,'wasser');
  assert.deepEqual(byId.get('schifffahrtslinie').categoryLinks,['familie']);
  assert.equal(byId.get('atg').category,'wasser');
  assert.equal(byId.get('vierlaender-ewer').category,'sehenswuerdigkeiten');
  assert.equal(byId.get('vierlaender-ewer').commercial,undefined);
  assert.equal(byId.get('karoline').category,'sehenswuerdigkeiten');
  assert.equal(byId.get('karoline').checkedOn,'2026-11-30');
  assert.equal(byId.get('kirchentour').routeStations.length,13);
  assert.equal(byId.get('kirchentour').routeStations[9].name,'Kirche St. Severini zu Kirchwerder');
  assert.equal(byId.get('kirchentour').routeStations[5].alternative,true);
  assert.equal(byId.get('geschichtskontor').routeStations.length,7);
  assert.equal(byId.get('geschichtskontor').routeStations[0].mapPointId,'audiotour-st-petri');
  const mapPointIds=new Set(tourismRouteMapPoints.map(point=>point.id));
  for(const station of byId.get('kirchentour').routeStations)if(station.mapPointId)assert.ok(mapPointIds.has(station.mapPointId),station.name);
  for(const station of byId.get('geschichtskontor').routeStations)if(station.mapPointId)assert.ok(mapPointIds.has(station.mapPointId),station.name);
  assert.deepEqual(tourismRouteMapPoints.filter(point=>point.routeId==='vierlaender-kirchentour').map(point=>point.number),[1,3,4,5,6,7,8,9,10,11,12,13]);
  const audioStations=tourismRouteMapPoints.filter(point=>point.routeId==='geschichtskontor-audiotour');
  assert.deepEqual(audioStations.map(point=>point.number),[1,2,3,4,5,6,7]);
  assert.equal(new Set(audioStations.map(point=>point.id)).size,7);
  assert.equal(new Set(audioStations.map(point=>`${point.lat}:${point.lon}`)).size,7);
  assert.ok(audioStations.every(point=>point.officialUrl?.includes(`/audiotour_serrahn_${point.number}/`)));
  assert.ok(byId.get('geschichtskontor').routeStations.every(station=>station.mapPointId&&mapPointIds.has(station.mapPointId)));
  assert.equal(audioStations.filter(point=>point.positionApproximate).map(point=>point.number).join(','),'2,4,5,7');
  assert.deepEqual(getTourismRouteStationBounds('geschichtskontor-audiotour'),[[53.4869,10.20768],[53.48948,10.21231]]);
  assert.equal(getTourismRouteStationBounds('unknown-route'),null);
  assert.equal(byId.get('kirchentour').routeStations[1].mapPointId,undefined);
  assert.ok(tourismRouteMapPoints.some(point=>point.id==='sternwarte-sonnenbau'&&point.coordinateSource.endsWith('/way/40038355')));
  assert.ok(tourismRouteMapPoints.some(point=>point.id==='schifffahrtslinie-buero'));
  assert.ok(tourismRouteMapPoints.some(point=>point.id==='berg-museum'&&point.itemId==='berg-museumslandschaft'));
  assert.ok(tourismRouteMapPoints.some(point=>point.id==='rieck-haus-museum'&&point.itemId==='berg-museumslandschaft'));
  assert.ok(tourismRouteMapPoints.some(point=>point.id==='geschichtskontor-reetwerder-8'));
  assert.ok(tourismRouteMapPoints.some(point=>point.id==='geschichtskontor-reetwerder-17'));
  assert.equal(tourismRouteMapPoints.some(point=>point.id==='schifffahrtslinie-anleger'),false);
  assert.equal(tourismRouteMapPoints.some(point=>point.id==='atg-anleger-bergedorf'),false);
  assert.equal(tourismRouteMapPoints.some(point=>point.id==='ewer-anleger'),false);
  assert.deepEqual(tourismRouteMapPoints.find(point=>point.id==='bergedorfer-schiffsanleger').itemIds,['schifffahrtslinie','atg','vierlaender-ewer']);
  assert.equal(byId.get('spaziergang').routeStations.length,12);
  assert.equal(byId.get('spaziergang').linkOnlyRouteUrl,undefined);
  assert.equal(byId.get('spaziergang').checkedOn,'2026-11-30');
  assert.match(byId.get('spaziergang').routeGeometryStatus,/Weiterverwendungslizenz/);
  assert.match(byId.get('sternwarte-fuehrung').description,/ausschließlich bar/);
  assert.match(byId.get('rieck-fuehrungen').description,/ersten und letzten Sonntag im Monat/);
  assert.match(byId.get('muehlen-fuehrungen').description,/mindestens 50 €/);
  assert.match(byId.get('atg').source.url,/vierlandfahrt/);
  assert.match(css,/\.tourism-intro\{min-height:0/);
  assert.match(page,/Touren einblenden/);
  assert.match(page,/\{route\.name\}<\/span>/);
  assert.match(page,/tourism-route-selection/);
  assert.equal((page.match(/id="tourism-map-access"/g)||[]).length,2); // one source occurrence per mutually exclusive render branch
  assert.equal(byId.get('tourist-info').name,'Tourist-Information im Hasse-Haus');
  assert.ok(byId.get('spaziergang').additionalSources.some(x=>x.url==='https://www.entdeckerrouten.org/wp-content/uploads/2021/10/vum-route-6-gpx.zip'));
  assert.ok(byId.get('kirchentour').additionalSources.some(x=>x.url==='https://www.entdeckerrouten.org/wp-content/uploads/2021/10/vum-route-4-gpx.zip'));
  assert.ok(byId.get('karoline').additionalSources.some(x=>x.url.endsWith('/GE_FPL_2026-J.pdf')));
});

test('Boberger Wanderwege are drawn once and each route obeys its checkbox',async()=>{
  const bukea=JSON.parse(await readFile(new URL('../public/assets/bodenlehrpfad-boberg.geojson',import.meta.url),'utf8'));
  const goep=JSON.parse(await readFile(new URL('../public/assets/goep-naturwege-boberg.geojson',import.meta.url),'utf8'));
  const retainedReferenceFeatures=bukea.features.filter(isBobergReferenceFeatureVisible);
  const retainedReferenceRoutes=bukea.features.filter(feature=>feature.properties?.objektart==='route'&&isBobergReferenceFeatureVisible(feature));
  assert.equal(retainedReferenceRoutes.length,0,'BUKEA route lines must not duplicate selectable GÖP routes');
  assert.equal(retainedReferenceFeatures.length,10,'all ten BUKEA information boards remain on the map');
  assert.ok(retainedReferenceFeatures.every(feature=>feature.properties?.objektart==='tafel'));

  const activeIds=new Set(tourismItems.filter(item=>item.natureTrail).map(item=>item.id));
  const routeIds=goep.features.map(feature=>feature.properties.id);
  assert.deepEqual(new Set(routeIds),activeIds,'all four selectable walks have exactly one GÖP route feature');
  assert.equal(routeIds.length,4);
  const shown=selectedIds=>goep.features.filter(feature=>isSelectedGopNatureRoute(feature,activeIds,selectedIds));
  assert.equal(shown(new Set(routeIds)).length,4,'all selected routes are visible');
  assert.equal(shown(new Set()).length,0,'no selected routes means no selectable route lines');
  for(const id of routeIds){
    const onlyThisRoute=shown(new Set([id]));
    assert.equal(onlyThisRoute.length,1,`${id} alone is visible`);
    assert.equal(onlyThisRoute[0].properties.id,id);
  }
  const multipleIds=new Set([routeIds[0],routeIds[2]]);
  const multiple=shown(multipleIds);
  assert.equal(multiple.length,2,'a freely selected combination shows exactly those routes');
  assert.deepEqual(new Set(multiple.map(feature=>feature.properties.id)),multipleIds);

  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  assert.match(page,/filter:isBobergReferenceFeatureVisible/);
  assert.match(page,/isSelectedGopNatureRoute\(feature,activeGopIds,visibleGopRoutesRef\.current\)/);
});


test('Bille hikes publish the same walked geometry as GeoJSON and GPX, including both connected legs',async()=>{
 const geometry=JSON.parse(await readFile(new URL('../public/assets/bille-wanderungen.geojson',import.meta.url),'utf8'));
 assert.match(geometry.attribution,/OpenStreetMap.*ODbL/u);
 const hikes=tourismMapRoutes.filter(route=>route.ownHike&&!route.cityWalk);
 assert.equal(hikes.length,6);
 for(const hike of hikes){
  const item=tourismItems.find(entry=>entry.id===hike.itemId);
  const legs=geometry.features.filter(feature=>feature.properties.routeId===hike.id);
  assert.equal(legs.length,hike.legMeters.length);
  const coordinates=legs.flatMap(({geometry},index)=>geometry.coordinates.slice(index?1:0));
  const gpx=await readFile(new URL('../public/assets/'+item.gpxFile,import.meta.url),'utf8');
  assert.deepEqual([...gpx.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"/gu)].map(match=>[Number(match[2]),Number(match[1])]),coordinates,hike.id);
  assert.ok(coordinates.length>150,hike.id);
  assert.ok(item.routeStations.length>=5,hike.id);
  if(hike.kind==='Rundwanderung')assert.deepEqual(coordinates[0],coordinates.at(-1),hike.id);
  if(legs.length===2){
   assert.deepEqual(legs[0].geometry.coordinates.at(-1),legs[1].geometry.coordinates[0]);
   assert.ok(Math.abs(hike.legMeters.reduce((total,len)=>total+len,0)-hike.meters)<=1);
  }
 }
});

test('Bergedorfer Stadtrundgänge haben geschlossene eigene Geometrien und 25 belegte Orientierungspunkte',async()=>{
 const data=JSON.parse(await readFile(new URL('../public/assets/bergedorfer-stadtrundgaenge.geojson',import.meta.url),'utf8'));
 for(const [id,count] of [['spaziergang',12],['grosse-bergedorfer-runde',13]]){
  const item=tourismItems.find(entry=>entry.id===id);
  const coordinates=data.features.find(feature=>feature.properties.routeId===id).geometry.coordinates;
  assert.deepEqual(coordinates[0],coordinates.at(-1),id);
  assert.equal(item.routeStations.length,count,id);
  assert.equal(tourismRouteMapPoints.filter(point=>point.routeId===id).length,count,id);
  const gpx=await readFile(new URL('../public/assets/'+item.gpxFile,import.meta.url),'utf8');
  assert.deepEqual([...gpx.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"/gu)].map(match=>[Number(match[2]),Number(match[1])]),coordinates,id);
 }
});

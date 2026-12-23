import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {tourismCategories,tourismItems,filterTourismItems} from '../lib/tourism-data.mjs';
import {legacyTourismHash,primaryTourismCategory,resolveTourismPage,tourismCategoryHref,tourismItemHref,tourismSectionEntries,additionalTourismSources,tourismCategoryItems,tourismRailRoutesForItems} from '../lib/tourism-navigation.mjs';
import {parseRoute} from '../lib/navigation.mjs';

test('all twelve categories resolve to distinct links with complete cards or related offers',()=>{
  const visible=filterTourismItems();
  for(const category of tourismCategories){
    const href=tourismCategoryHref(category.id);
    const route=parseRoute(href);
    assert.equal(route.page,'tourismus');
    assert.equal(resolveTourismPage(route.tab,route.id).category.id,category.id);
    assert.equal(legacyTourismHash(`#tourismus-${category.id}`),href);
    const {entries,related}=tourismSectionEntries(visible,category.id);
    assert.ok(entries.length+related.length>0,category.id);
  }
  const mainCards=tourismCategories.flatMap(category=>tourismSectionEntries(visible,category.id).entries);
  assert.equal(mainCards.length,visible.length);
  assert.equal(new Set(mainCards.map(item=>item.id)).size,visible.length);
});

test('legacy item links are retained and route cards are referenced from other categories',()=>{
  assert.equal(resolveTourismPage('gedenkstaette','').item.id,'gedenkstaette');
  assert.equal(tourismItemHref('spaziergang'),'#tourismus/rad/spaziergang');
  assert.equal(tourismItemHref('kirchentour'),'#tourismus/rad/kirchentour');
  const history=tourismSectionEntries(filterTourismItems(),'sehenswuerdigkeiten');
  assert.equal(history.entries.some(item=>item.id==='kirchentour'),false);
  assert.ok(history.related.some(item=>item.id==='kirchentour'));
  const church=tourismItems.find(item=>item.id==='kirchentour');
  assert.equal(church.routeStations.length,13);
  assert.equal(church.routeStations[1].name,'Am Schleusengraben');
  assert.equal(primaryTourismCategory(church),'rad');
});

test('duplicate sources collapse while distinct downloads and licenses survive',()=>{
  const church=tourismItems.find(item=>item.id==='kirchentour');
  const sources=additionalTourismSources(church);
  assert.ok(sources.some(source=>source.url.endsWith('gpx.zip')));
  assert.ok(sources.some(source=>source.url.includes('openstreetmap.org/relation/')));
  assert.equal(additionalTourismSources({source:{url:'https://example.test/a'},additionalSources:[{url:'https://example.test/a/'},{url:'https://example.test/b'}]}).length,1);
});

test('tourism navigation label is explicit and all 93 sourced entries remain available alongside additions',async()=>{
  const navigation=await readFile(new URL('../lib/main-navigation.mjs',import.meta.url),'utf8');
  assert.match(navigation,/label:'Gäste und Tourismus',lines:\['Gäste und','Tourismus'\]/);
  assert.ok(tourismItems.length>93);
  const original=JSON.parse(await readFile(new URL('./fixtures/tourism-original-records.json',import.meta.url),'utf8'));
  assert.equal(original.length,93);
  for(const item of original)assert.ok(tourismItems.some(x=>x.id===item.id),`missing original record ${item.id}`);
  for(const item of tourismItems)assert.ok(item.description.length>0&&item.source.url.startsWith('https://'),item.id);
});


test('the topic filter group stays available in a compact disclosure with its selected-count label',async()=>{
  const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
  assert.ok(page.includes('<details className="tourism-topic-filters"><summary>Themen auswählen ({selected.size} von {tourismCategories.length})</summary><fieldset>'));
  assert.ok(page.includes("resolveTourismPage(route.tab,route.id)"));
});

test('tourism return control targets the topic overview without changing filters',async()=>{
 const page=await readFile(new URL('../app/tourism.tsx',import.meta.url),'utf8');
 const css=await readFile(new URL('../app/globals.css',import.meta.url),'utf8');
 assert.ok(page.includes('id="tourismus-start"'));
 assert.ok(page.includes('aria-label="Zurück zur Themenübersicht"'));
 assert.ok(page.includes("scrollIntoView({behavior:'smooth',block:'start'})"));
 assert.ok(page.includes("window.addEventListener('scroll',update,{passive:true})"));
 assert.ok(css.includes('env(safe-area-inset-bottom,0px)'));
 assert.ok(css.includes('.tourism-back-to-top:focus-visible'));
});

test('map scope follows full entries and cross-references, including route-only geometry',()=>{
  const visible=filterTourismItems();
  for(const category of tourismCategories){
    const {entries,related}=tourismSectionEntries(visible,category.id);
    assert.deepEqual(tourismCategoryItems(visible,category.id).map(item=>item.id).sort(),[...entries,...related].map(item=>item.id).sort(),category.id);
  }
  assert.equal(tourismCategoryItems(visible,''),visible);
  for(const id of ['','rad','natur','familie','gastronomie']){
    const items=tourismCategoryItems(visible,id);
    const routes=tourismRailRoutesForItems(items,id).map(route=>route.id);
    const expected=id===''||id==='rad'?['marschbahndamm','vierlaender-bahndamm']:id==='gastronomie'?[]:['marschbahndamm'];
    assert.deepEqual(routes,expected,id);
  }
});

test('Kartenlegende unterscheidet Themenkategorien durch eindeutige Kürzel',async()=>{
 const {tourismCategorySymbols,marshlandDistricts,tourismMapLegend}=await import('../lib/tourism-map-legend.mjs');
 const codes=tourismCategories.map(category=>tourismCategorySymbols[category.id]);
 assert.ok(codes.every(Boolean));
 assert.equal(new Set(codes).size,tourismCategories.length);
 const geometry=JSON.parse(await readFile(new URL('../public/assets/bergedorf-stadtteile.geojson',import.meta.url),'utf8'));
 assert.equal(geometry.features.filter(feature=>marshlandDistricts.includes(feature.properties.stadtteil_name)).length,marshlandDistricts.length);
 assert.ok(tourismMapLegend.some(([,label])=>label==='Tourstation'));
});

test('Touristische Positionslinks sind eindeutig und eigenständige Belege bleiben erhalten',async()=>{
 const {tourismStationLinks,tourismVisitPlans,tourismLinkKey}=await import('../lib/tourism-navigation.mjs');
 const {tourismRouteMapPoints}=await import('../lib/tourism-map-routes.mjs');
 for(const point of tourismRouteMapPoints){
  const links=tourismStationLinks(point);
  assert.equal(links[0].label,'Position auf der Karte anzeigen');
  assert.equal(new Set(links.map(link=>tourismLinkKey(link.url))).size,links.length);
  assert.deepEqual(new Set(links.map(link=>tourismLinkKey(link.url))),new Set([point.coordinateSource,point.officialUrl,point.positionSourceUrl].filter(Boolean).map(tourismLinkKey)));
 }
 assert.equal(tourismVisitPlans.length,4);
 for(const plan of tourismVisitPlans)for(const id of plan.itemIds)assert.ok(tourismItems.some(item=>item.id===id&&!item.hidden),id);
 assert.notEqual(tourismLinkKey('https://www.openstreetmap.org/#map=19/53.5/10.2'),tourismLinkKey('https://www.openstreetmap.org/#map=19/53.5/10.3'));
});

test('Amtliche Schutzgebietsflächen enthalten alle 18 Teilflächen der acht touristischen Ziele',async()=>{
 const {tourismProtectedAreaIds,tourismProtectedAreaAsset,tourismProtectedAreaAttribution,tourismProtectedAreaSource}=await import('../lib/tourism-protected-areas.mjs');
 const data=JSON.parse(await readFile(new URL('../public/assets/'+tourismProtectedAreaAsset,import.meta.url),'utf8'));
 assert.deepEqual([...new Set(data.features.map(feature=>feature.properties.itemId))].sort(),[...tourismProtectedAreaIds].sort());
 assert.equal(data.attribution,tourismProtectedAreaAttribution);
 assert.equal(data.source,tourismProtectedAreaSource);
 assert.equal(data.features.length,18);
 for(const feature of data.features){
  assert.equal(feature.geometry.type,'Polygon');
  for(const ring of feature.geometry.coordinates){
   assert.deepEqual(ring[0],ring.at(-1));
   assert.ok(ring.every(([lon,lat])=>lon>10&&lon<10.5&&lat>53&&lat<54));
  }
 }
});

test('Fährhaus Tatenberg wird als Unterkunft mit belegtem Betriebsumfang geführt',()=>{
 const entry=tourismItems.find(item=>item.id==='faehrhaus-tatenberg');
 assert.equal(entry?.category,'unterkunft');
 assert.equal(entry?.source.url,'https://faehrhaus-tatenberg.de/');
 assert.match(entry.description,/À-la-carte-Restaurant wurde .* eingestellt/u);
 assert.equal(entry.coordinateSource,undefined);
});

test('Der berechnete Abstecher ist von den eigentlichen Rundgangsstationen getrennt',()=>{
 const walk=tourismItems.find(item=>item.id==='spaziergang');
 assert.match(walk.supplementalDescription,/Abstecher.*Café Chrysander.*260 m.*520 m/u);
 assert.ok(walk.additionalSources.some(source=>source.url.includes('engine=fossgis_osrm_foot')));
 assert.ok(!walk.routeStations.some(station=>String(station.name??station).includes('Café Chrysander')));
});

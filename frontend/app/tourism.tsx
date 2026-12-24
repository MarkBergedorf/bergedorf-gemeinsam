'use client';
import './tourism-map-guide.css';
import {cityWalkGeometryFile} from '../lib/tourism-city-walks.mjs';
import {hikeGeometryFile,hikeNumber,matchesHikeFilters} from '../lib/tourism-hikes.mjs';
import {listedMobilityItems,mobilityKindFor,tourismMobilityKinds} from '../lib/tourism-mobility.mjs';
import {tourismProtectedAreaIds,tourismProtectedAreaAsset,tourismProtectedAreaSource,tourismProtectedAreaAttribution,tourismProtectedAreaLicense} from '../lib/tourism-protected-areas.mjs';
import {marshlandDistricts,tourismCategorySymbols,tourismMapLegend} from '../lib/tourism-map-legend.mjs';
import {useEffect,useMemo,useRef,useState} from 'react';
import {berlinMarketDate,filterWeeklyMarkets,marketHolidaySource,marketHoursLabel,marketRegularLabel,marketWeekdays,upcomingMarketExceptions,weeklyMarkets} from '../lib/week-markets.mjs';
import {MapPin,Search,ArrowUpRight} from 'lucide-react';
import {tourismCategories,tourismItems,tourismHighlights,tourismMapCategories,tourismMapKinds,filterTourismItems} from '../lib/tourism-data.mjs';
import {tourismRailRoutes} from '../lib/tourism-rail-routes.mjs';
import {getTourismRouteStationBounds,isBobergReferenceFeatureVisible,isSelectedGopNatureRoute,tourismMapRoutes,tourismRouteMapPoints} from '../lib/tourism-map-routes.mjs';
import {useMapPrivacy} from './map-privacy-dialog';
import {districtBounds} from '../lib/directory-map.mjs';
import {districtOverview} from '../lib/map-constraints.mjs';
import {navigate,useRoute} from './navigation';
import {additionalTourismSources, primaryTourismCategory, relatedTourismCategories, resolveTourismPage, tourismCategoryHref, tourismDisplayDescription, tourismItemHref, tourismMapReference, tourismPrimarySource, tourismSectionEntries, tourismCategoryItems, tourismRailRoutesForItems, tourismStationLinks, tourismVisitPlans, uniqueTourismLinks} from '../lib/tourism-navigation.mjs';

const categoryLabel=(id:string)=>tourismCategories.find(x=>x.id===id)?.label||id;
const relatedIds=(item:any)=>[primaryTourismCategory(item),...relatedTourismCategories(item)];
const markerColor=(category:string)=>({sehenswuerdigkeiten:'#754c9b',natur:'#317554',rundgaenge:'#b17a24',kultur:'#315f96',unterkunft:'#9a5364',gastronomie:'#b05d27',rad:'#2d7a87',camping:'#6a7533',wasser:'#24759b',familie:'#b15378',mobilitaet:'#545d6d',praktisch:'#6b7040'}[category]||'#315f52');
const visitorDescription=(item:any)=>item.natureTrail?item.description.replace(/\s*Die dargestellte Linie stammt aus der OpenStreetMap-Wanderwegrelation [^.]*\./g,'').replace(/\s*Die digitale Linienlänge weicht von der Flyerangabe ab; dies ist am Karteneintrag ausgewiesen\./g,''):tourismDisplayDescription(item);

const TOURISM_MAP_CONSENT = 'tourism-map-openfreemap-consent';

function readTourismMapConsent(){
 try{return sessionStorage.getItem(TOURISM_MAP_CONSENT)==='accepted'}catch{return false}
}

function saveTourismMapConsent(accepted:boolean){
 try{
  if(accepted)sessionStorage.setItem(TOURISM_MAP_CONSENT,'accepted');
  else sessionStorage.removeItem(TOURISM_MAP_CONSENT);
 }catch{/* The mounted map still retains the user's choice. */}
}

const defaultSchlossRoute='schloss-zu-schloss-kurz';
const schlossRouteCaptions=new Map([
 [defaultSchlossRoute,'kürzeste Verbindung'],
 ['schloss-zu-schloss-wanderung','längere Waldwanderung'],
 ['schloss-zu-schloss-bille-erweitert',''],
 ['schloss-zu-schloss-rundwanderung','unterschiedliche Hin- und Rückwege'],
]);

function TourismMap({items:scopedItems,categoryId,categoryName,marketDate,focusId,focusSequence,onClearFocus}:{items:any[],categoryId:string,categoryName?:string,marketDate:string,focusId:string,focusSequence:number,onClearFocus:()=>void}){
 const [highlightsOnly,setHighlightsOnly]=useState(false);
 const [mobilityKinds,setMobilityKinds]=useState<Set<string>>(()=>new Set(tourismMobilityKinds.map(kind=>kind.id)));
 const highlightKinds=useMemo(()=>new Set(tourismMapCategories.map(category=>category.id)),[]);
 useEffect(()=>{
  const target=scopedItems.find(item=>item.id===focusId);
  const kind=target&&mobilityKindFor(target);
  if(kind)setMobilityKinds(current=>current.has(kind)?current:new Set([...current,kind]));
 },[focusId,focusSequence,scopedItems]);
 const items=useMemo(()=>highlightsOnly?tourismItems.filter(item=>item.highlight&&!item.hidden):listedMobilityItems(scopedItems,mobilityKinds),[highlightsOnly,scopedItems,mobilityKinds]);
 useEffect(()=>{setHighlightsOnly(false)},[categoryId,focusId]);
 const root=useRef<HTMLDivElement>(null),map=useRef<any>(null),layer=useRef<any>(null),draw=useRef<()=>void>(()=>{}),itemsRef=useRef<any[]>(items),fitCategory=useRef<()=>void>(()=>{}),categoryRef=useRef(categoryId),completedFocus=useRef(0),mapKindsRef=useRef<Set<string>>(new Set()),gopRouteLayers=useRef<Map<string,any>>(new Map()),railRouteLayers=useRef<Map<string,any>>(new Map()),mapRouteLayers=useRef<Map<string,any>>(new Map()),stationLayers=useRef<Map<string,any>>(new Map()),visibleGopRoutesRef=useRef<Set<string>>(new Set()),visibleRailRoutesRef=useRef<Set<string>>(new Set()),visibleMapRoutesRef=useRef<Set<string>>(new Set());
 const protectedAreaLayers=useRef<Map<string,any>>(new Map());
 const marketDateRef=useRef(marketDate);
 const highlightsRef=useRef(highlightsOnly);highlightsRef.current=highlightsOnly;
 itemsRef.current=items;categoryRef.current=categoryId;marketDateRef.current=marketDate;
 const [consent,setConsent]=useState(readTourismMapConsent),[mapReady,setMapReady]=useState(false),[hasMappedContent,setHasMappedContent]=useState(false),[error,setError]=useState(''),[mapKinds,setMapKinds]=useState<Set<string>>(()=>new Set(tourismMapCategories.map(x=>x.id))),[visibleGopRoutes,setVisibleGopRoutes]=useState<Set<string>>(()=>new Set(tourismItems.filter(x=>x.natureTrail).map(x=>x.id))),[visibleRailRoutes,setVisibleRailRoutes]=useState<Set<string>>(()=>new Set(tourismRailRoutes.map(x=>x.id))),[visibleMapRoutes,setVisibleMapRoutes]=useState<Set<string>>(()=>new Set(tourismMapRoutes.filter(x=>!x.ownHike||x.cityWalk||x.id===defaultSchlossRoute).map(x=>x.id)));
 visibleGopRoutesRef.current=visibleGopRoutes;
 visibleRailRoutesRef.current=visibleRailRoutes;
 visibleMapRoutesRef.current=visibleMapRoutes;
 const [maxHikeKm,setMaxHikeKm]=useState(''),[hikeDifficulty,setHikeDifficulty]=useState(''),[hikeKind,setHikeKind]=useState('');
 const privacy=useMapPrivacy('openfreemap',()=>{saveTourismMapConsent(true);setConsent(true)});
 useEffect(()=>{
  let live=true;
  let observer:ResizeObserver|undefined;
  if(!consent||!root.current)return;
  setError('');
  const controller=new AbortController();
  const geoJson=(name:string)=>fetch(`${import.meta.env.BASE_URL}assets/${name}.geojson`,{signal:controller.signal}).then(response=>response.ok?response.json():null).catch(()=>null);
  Promise.all([
   import('leaflet'),import('../lib/history-tiles.mjs'),
   geoJson('bergedorf-stadtteile'),geoJson('bodenlehrpfad-boberg'),geoJson('goep-naturwege-boberg'),
   geoJson('marschbahndamm-route'),geoJson('vierlaender-bahndamm-route'),geoJson('vierlaender-kirchentour'),geoJson(tourismProtectedAreaAsset.replace('.geojson','')),geoJson(hikeGeometryFile.replace('.geojson','')),geoJson(cityWalkGeometryFile.replace('.geojson',''))
  ]).then(([L,tileModule,boundaries,trailGeoJSON,gopGeoJSON,marschbahn,vierlaenderBahn,additionalRoutesGeoJSON,natureAreas,hikeGeoJSON,cityWalkGeoJSON])=>{
   if(!live||!root.current)return;
   const instance=L.map(root.current,{scrollWheelZoom:true,zoomSnap:.25,zoomDelta:1,maxZoom:19});map.current=instance;
   const view=districtOverview(districtBounds,root.current.clientWidth,root.current.clientHeight,28);
   instance.setView([view.lat,view.lon],view.zoom,{animate:false});
   tileModule.historyTiles(L,(message:string)=>live&&setError(message),{baseUrl:import.meta.env.BASE_URL}).addTo(instance);
   if(boundaries)L.geoJSON(boundaries,{style:{color:'#285a48',weight:1.15,fillColor:'#6a8b6a',fillOpacity:.025,opacity:.82},interactive:false}).addTo(instance);
   const railFiles=[marschbahn,vierlaenderBahn];
   const railRoutesGeoJSON={type:'FeatureCollection' as const,features:railFiles.flatMap(data=>data?.features||[])};
   if([boundaries,trailGeoJSON,gopGeoJSON,...railFiles,additionalRoutesGeoJSON].some(data=>!data)){
    setError('Ein Teil der lokalen Kartendaten konnte nicht geladen werden. Die Ortsliste und die übrigen Kartenebenen bleiben nutzbar.');
   }
   const highlightAreas=L.featureGroup().addTo(instance),protectedAreas=L.featureGroup().addTo(instance);
   const markers=L.featureGroup().addTo(instance),routeLabels=L.layerGroup().addTo(instance),railLines=L.featureGroup().addTo(instance),additionalRouteLines=L.featureGroup().addTo(instance);layer.current=markers;
   const repaint=()=>{
    if(!live)return;
    highlightAreas.clearLayers();
    if(boundaries&&highlightsRef.current)L.geoJSON(boundaries,{
     filter:(feature:any)=>marshlandDistricts.includes(feature.properties?.stadtteil_name),
     style:{color:'#886000',weight:2,fillColor:'#f5c84b',fillOpacity:.18,dashArray:'6 5'},
    }).bindTooltip('Vier- und Marschlande · Stadtteile zur Orientierung').addTo(highlightAreas);
    markers.clearLayers();routeLabels.clearLayers();railLines.clearLayers();additionalRouteLines.clearLayers();railRouteLayers.current=new Map();mapRouteLayers.current=new Map();stationLayers.current=new Map();
    const mappedItems=new Map(itemsRef.current.map(item=>[item.id,item]));
    protectedAreas.clearLayers();
    protectedAreaLayers.current=new Map();
    if(natureAreas&&mapKindsRef.current.has('nature')){
     for(const id of tourismProtectedAreaIds){
      const item=mappedItems.get(id);
      if(!item)continue;
      const area=L.geoJSON(natureAreas,{
       filter:(feature:any)=>feature.properties?.itemId===id,
       style:{color:'#196b62',weight:2,fillColor:'#45a694',fillOpacity:.2,dashArray:'2 4'},
       onEachFeature:(feature:any,polygon:any)=>{
        const box=document.createElement('div'),heading=document.createElement('strong');
        heading.textContent=feature.properties.name;box.append(heading);
        appendPopupLinks(box,uniqueTourismLinks([
         {url:feature.properties.source,label:'Behördliche Informationen zum Schutzgebiet'},
         {url:tourismItemHref(id),label:'Zum Listeneintrag'},
        ]));
        polygon.bindTooltip(feature.properties.name).bindPopup(box);
       },
      }).addTo(protectedAreas);
      area.eachLayer((polygon:any)=>polygon.getElement()?.setAttribute('data-tourism-protected-area',id));
      protectedAreaLayers.current.set(id,area);
     }
    }
    const stationGroups=new Map<string,{points:any[],items:any[]}>();
    const locationKey=(lat:number,lon:number)=>`${lat.toFixed(5)}:${lon.toFixed(5)}`;
    for(const point of tourismRouteMapPoints){
     const pointItems=(point.itemIds||[point.itemId]).map(id=>mappedItems.get(id)).filter(item=>item&&tourismMapKinds(item).some(id=>mapKindsRef.current.has(id)));
     if(!pointItems.length||(point.routeId&&!visibleMapRoutesRef.current.has(point.routeId)))continue;
     const key=locationKey(point.lat,point.lon);
     const group=stationGroups.get(key)||{points:[],items:[]};
     group.points.push({point,items:pointItems});
     stationGroups.set(key,group);
    }
    const groups=new Map<string,any[]>();
    for(const item of itemsRef.current){
     if(!Number.isFinite(item.lat)||!Number.isFinite(item.lon)||!item.coordinateSource||!tourismMapKinds(item).some((id:string)=>mapKindsRef.current.has(id)))continue;
     const key=locationKey(item.lat,item.lon);const stationGroup=stationGroups.get(key);if(stationGroup){stationGroup.items.push(item);continue}if(!groups.has(key))groups.set(key,[]);groups.get(key)!.push(item);
    }
    function appendPopupLinks(node:HTMLElement,links:{url:string,label:string}[]){
     for(const link of links){
      const anchor=document.createElement('a');
      anchor.href=link.url;anchor.textContent=link.label;
      if(/^https?:/u.test(link.url)){anchor.target='_blank';anchor.rel='noopener noreferrer'}
      const row=document.createElement('div');row.append(anchor);node.append(row);
     }
    }
    function appendPlaces(node:HTMLElement,places:any[],seen=new Set<string>()){
     for(const item of places){
       const article=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p');
       h.textContent=item.name;p.textContent=`${categoryLabel(primaryTourismCategory(item))} · ${item.place}${item.address?' · '+item.address:''}`;
       article.append(h,p);
       if(item.arrivalDirections){
        const directions=document.createElement('p');
        directions.textContent=item.arrivalDirections;
        article.append(directions);
       }
       if(item.marketInfo){const hours=document.createElement('p');hours.textContent=(item.marketInfo.publishedHours?'Veröffentlichte Angaben: ':'Regulär: ')+marketRegularLabel(item);article.append(hours);const exceptions=upcomingMarketExceptions(item,marketDateRef.current);if(exceptions.length){const list=document.createElement('ul');for(const entry of exceptions){const line=document.createElement('li');line.textContent=marketExceptionLabel(entry);list.append(line)}article.append(list)}if(!item.marketInfo.hours){const status=document.createElement('p');status.textContent=item.status;article.append(status)}}
       appendPopupLinks(article,uniqueTourismLinks([
        {url:item.coordinateSource,label:'Position auf der Karte anzeigen'},
        {url:tourismItemHref(item.id),label:'Zum Listeneintrag'},
       ],seen));
       if(item.highlight){const badge=document.createElement('p');badge.textContent='Eines der 10 Highlights von Bergedorf.de';article.appendChild(badge)}
       node.appendChild(article);
     }
    }
    for(const group of groups.values()){
     const first=group[0],node=document.createElement('div');
     appendPlaces(node,group);
     const market=group.find(item=>item.marketInfo);
     const symbol=market?.marketInfo.type==='organic'?'Bio':'M';
     const isHighlight=group.some(item=>item.highlight);
     const category=primaryTourismCategory(first);
     const mobilitySymbol=tourismMobilityKinds.find(kind=>kind.id===mobilityKindFor(first))?.symbol;
     const icon=market?L.divIcon({className:'tourism-market-marker tourism-market-marker--'+market.marketInfo.type,html:'<span>'+symbol+'</span>',iconSize:[32,32],iconAnchor:[16,16]}):
      L.divIcon({className:'tourism-place-marker'+(isHighlight?' tourism-place-marker--highlight':''),html:`<span style="background:${markerColor(category)}">${isHighlight?'★':(mobilitySymbol||tourismCategorySymbols[category]||'•')}</span>`,iconSize:[32,32],iconAnchor:[16,16]});
     const marker=L.marker([first.lat,first.lon],{alt:group.map(item=>item.name).join(' · '),icon}).addTo(markers);
     marker.bindTooltip(group.length>1?`${group.length} Orte`:(first.shortName||first.name),{direction:'top'}).bindPopup(node,{maxWidth:330});
     marker.getElement()?.setAttribute('aria-label',group.map(item=>item.name).join(' · '));
     marker.getElement()?.setAttribute('data-tourism-map-items',group.map(item=>item.id).join(' '));
    }
    for(const group of stationGroups.values()){
     const first=group.points[0].point;
     const numbers=[...new Set(group.points.map(({point})=>point.number).filter(Boolean))];
     const icon=L.divIcon({className:'tourism-station-marker'+(group.items.some(item=>item.highlight)?' tourism-station-marker--highlight':''),html:`<span>${numbers.join('/')||'•'}</span>`,iconSize:[30,30],iconAnchor:[15,15]});
     const marker=L.marker([first.lat,first.lon],{icon,alt:group.points.map(({point})=>point.name).join(' · '),zIndexOffset:1000,riseOnHover:true}).addTo(markers);
     const container=document.createElement('div');
     const seenLinks=new Set<string>();
     const stationIds=group.points.map(({point})=>point.id);
     const itemIds=new Set(group.items.map(item=>item.id));
     for(const {point,items:pointItems} of group.points){
      pointItems.forEach((item:any)=>itemIds.add(item.id));
      const box=document.createElement('div'),heading=document.createElement('strong');
      heading.textContent=point.number?`Station ${point.number}: ${point.name}`:point.name;
      box.append(heading);
      if(point.description){const description=document.createElement('p');description.textContent=point.description;box.append(description)}
      if(point.approximateNote){const note=document.createElement('small');note.textContent=point.approximateNote;box.append(note)}
      if(point.relatedItemId)appendPopupLinks(box,[{url:tourismItemHref(point.relatedItemId),label:'Zur Sehenswürdigkeit'}],seenLinks);

      appendPopupLinks(box,tourismStationLinks(point,seenLinks));
      if(point.positionApproximate){const note=document.createElement('p');note.textContent='Position aus dem offiziellen schematischen Lageplan digitalisiert; keine GPS-Einmessung der Tafel.';box.append(note)}
      appendPopupLinks(box,uniqueTourismLinks(pointItems.map(linkedItem=>({
       url:tourismItemHref(linkedItem.id),label:`Zum Eintrag „${linkedItem.name}“`,
      })),seenLinks));
      container.appendChild(box);
      stationLayers.current.set(point.id,marker);
     }
     appendPlaces(container,group.items,seenLinks);
     marker.bindTooltip(first.name,{direction:'top'}).bindPopup(container,{maxWidth:330});
     marker.getElement()?.setAttribute('data-tourism-map-stations',stationIds.join(' '));
     marker.getElement()?.setAttribute('data-tourism-map-items',[...itemIds].join(' '));
    }
    const showBobergTrail=itemsRef.current.some((item:any)=>item.id==='bodenlehrpfad-boberg')&&mapKindsRef.current.has('trails');
    if(showBobergTrail&&trailGeoJSON){
     L.geoJSON(trailGeoJSON,{filter:isBobergReferenceFeatureVisible,pointToLayer:(feature:any,latlng:any)=>L.circleMarker(latlng,{radius:7,color:'#fff',weight:2,fillColor:'#1c4260',fillOpacity:1}),onEachFeature:(feature:any,routeLayer:any)=>{
      const p=feature.properties||{};
      if(p.objektart==='tafel'){
       const box=document.createElement('div'),heading=document.createElement('strong'),text=document.createElement('p'),link=document.createElement('a');
       heading.textContent=`Station ${p.punkt_bez}: ${p.titel}`;text.textContent=p.kurztext||'';link.href=String(p.link_artikel||'').replace(/^http:/,'https:');link.target='_blank';link.rel='noopener noreferrer';link.textContent='Erläuterung bei Hamburg.de öffnen';box.append(heading,text,link);routeLayer.bindPopup(box);
      }
     }}).addTo(markers);
    }
    gopRouteLayers.current=new Map();
    const activeGopIds=new Set(itemsRef.current.filter((item:any)=>item.natureTrail).map((item:any)=>item.id));
    if(mapKindsRef.current.has('trails')&&gopGeoJSON){
     L.geoJSON(gopGeoJSON,{filter:(feature:any)=>isSelectedGopNatureRoute(feature,activeGopIds,visibleGopRoutesRef.current),style:(feature:any)=>({color:feature?.properties?.color||'#315f52',weight:5,opacity:.96,lineCap:'round',lineJoin:'round'}),onEachFeature:(feature:any,routeLayer:any)=>{
      routeLayer.on('add',()=>routeLayer.getElement()?.setAttribute('data-tourism-map-route',feature.properties.id));
      const p=feature.properties||{},item=itemsRef.current.find((entry:any)=>entry.id===p.id);
      if(item)gopRouteLayers.current.set(p.id,routeLayer);
      if(Array.isArray(p.labelPosition)&&p.labelPosition.length===2){const label=document.createElement('span');label.className=`tourism-route-label__text tourism-route-label__text--${p.id.replace(/[^a-z0-9-]/gi,'')}`;label.textContent=`${p.symbol} · ${p.name}`;routeLabels.addLayer(L.tooltip({permanent:true,direction:'center',offset:[0,-12],className:'tourism-route-label',opacity:1}).setLatLng([p.labelPosition[1],p.labelPosition[0]]).setContent(label))}
      const box=document.createElement('div'),heading=document.createElement('strong'),facts=document.createElement('p'),status=document.createElement('p'),osm=document.createElement('a'),flyer=document.createElement('a'),list=document.createElement('a');
      heading.textContent=`${p.symbol} · ${p.name}`;facts.textContent=`GÖP-Faltblatt: ${Number(p.publishedLengthKm).toLocaleString('de-DE')} km · ${p.duration}.`;
      if(p.name==='Moorweg')status.textContent='Im nördlichen Abschnitt zeigt das GÖP-Faltblatt eine Umleitung. Die aktuelle Zugangssperrung und die örtliche Beschilderung der BUKEA beachten.';
      osm.href=p.osmRelationUrl;osm.target='_blank';osm.rel='noopener noreferrer';osm.textContent='OpenStreetMap-Wanderwegrelation';
      flyer.href=item?.source?.url||'#';flyer.target='_blank';flyer.rel='noopener noreferrer';flyer.textContent='GÖP-Originalfaltblatt öffnen';
      list.href=item?tourismItemHref(item.id):'#tourismus';list.textContent='Zum Listeneintrag';
      box.append(heading,facts,status,osm,flyer,list);routeLayer.bindPopup(box);
     }}).addTo(markers);
    }
    const activeRailIds=new Set(tourismRailRoutesForItems(itemsRef.current,categoryRef.current).filter(route=>visibleRailRoutesRef.current.has(route.id)).map(route=>route.id));
    if(mapKindsRef.current.has('routes')&&railRoutesGeoJSON){
     for(const routeId of activeRailIds){
      const routeInfo=tourismRailRoutes.find((entry:any)=>entry.id===routeId),item=itemsRef.current.find((entry:any)=>entry.id===routeInfo?.directoryItemId);if(!routeInfo)continue;
      const routeStyle={color:routeInfo.color,weight:6,opacity:.96,dashArray:routeInfo.dashArray,lineCap:'round',lineJoin:'round'};
      const route=L.geoJSON(railRoutesGeoJSON,{filter:(feature:any)=>feature?.properties?.routeId===routeId,style:routeStyle,onEachFeature:(feature:any,routeLayer:any)=>{
       routeLayer.bindTooltip(routeInfo.name,{sticky:true});
       const box=document.createElement('div'),heading=document.createElement('strong'),description=document.createElement('p'),facts=document.createElement('p'),status=document.createElement('p'),official=document.createElement('a'),osm=document.createElement('a'),list=document.createElement('a');
       heading.textContent=routeInfo.name;description.textContent=routeInfo.description;facts.textContent=`Digitale Linienlänge dieses dargestellten Abschnitts: ${(routeInfo.lineLengthMeters/1000).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})} km.`;status.textContent=routeInfo.status;
       official.href=routeInfo.officialUrl;official.target='_blank';official.rel='noopener noreferrer';official.textContent=routeInfo.officialLabel;
       osm.href=routeInfo.osmUrl;osm.target='_blank';osm.rel='noopener noreferrer';osm.textContent=routeInfo.osmLabel;
       box.append(heading,description,facts,status,official,document.createTextNode(' · '),osm);
       if(item){list.href=tourismItemHref(item.id);list.textContent='Zum Listeneintrag';box.append(document.createElement('br'),list)}
       routeLayer.bindPopup(box,{maxWidth:360});
       if(routeInfo.ownHike){
        const points=routeLayer.getLatLngs();
        const middle=Math.floor(points.length/2);
        const start=points[middle-1],end=points[middle];
        if(start&&end){
         const angle=Math.atan2(start.lat-end.lat,(end.lng-start.lng)*Math.cos(end.lat*Math.PI/180))*180/Math.PI;
         const arrow=document.createElement('span');
         arrow.textContent='➜';arrow.style.display='block';arrow.style.transform=`rotate(${angle}deg)`;
         arrow.style.color=routeInfo.color;arrow.style.fontWeight='bold';arrow.style.fontSize='22px';
         L.marker(end,{icon:L.divIcon({className:'tourism-hike-direction',html:arrow,iconSize:[24,24],iconAnchor:[12,12]}),keyboard:false,interactive:false}).addTo(routeLabels);
        }
       }
      }}).addTo(railLines);route.eachLayer((feature:any)=>feature.getElement()?.setAttribute('data-tourism-map-route',routeId));railRouteLayers.current.set(routeId,route);
     }
    }
    const activeMapRoutes=tourismMapRoutes.filter((route:any)=>visibleMapRoutesRef.current.has(route.id)&&mapKindsRef.current.has('routes')&&itemsRef.current.some((item:any)=>item.id===route.itemId));
    if(additionalRoutesGeoJSON||hikeGeoJSON||cityWalkGeoJSON){
     for(const routeInfo of activeMapRoutes){
      const item=itemsRef.current.find((entry:any)=>entry.id===routeInfo.itemId);
      const geometry=routeInfo.cityWalk?cityWalkGeoJSON:routeInfo.ownHike?hikeGeoJSON:additionalRoutesGeoJSON;
      if(!geometry)continue;
      const route=L.geoJSON(geometry,{filter:(feature:any)=>feature?.properties?.routeId===routeInfo.id,style:(feature:any)=>({color:routeInfo.color,weight:routeInfo.cityWalk?(routeInfo.dash?10:4):routeInfo.ownHike?5:6,opacity:.96,dashArray:feature?.properties?.direction?.startsWith('Rückweg')?'3 7':routeInfo.dash||undefined,lineCap:'round',lineJoin:'round'}),onEachFeature:(feature:any,routeLayer:any)=>{
       routeLayer.bindTooltip(`${routeInfo.name} · ${routeInfo.ownHike?hikeNumber(routeInfo.meters):routeInfo.officialLengthKm} km`,{sticky:true});
       const box=document.createElement('div'),heading=document.createElement('strong'),facts=document.createElement('p'),official=document.createElement('a'),osm=document.createElement('a'),list=document.createElement('a');
       heading.textContent=routeInfo.name;facts.textContent=routeInfo.ownHike?`${feature.properties.direction} · ${hikeNumber(routeInfo.meters)} km gesamt · Tourenvorschlag von Bergedorf gemeinsam.`:`Bergedorf-Tourismus nennt rund ${routeInfo.officialLengthKm} km. Die dargestellte OpenStreetMap-Geometrie ist digital ${ (routeInfo.lineLengthMeters/1000).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})} km lang.`;
       official.href=routeInfo.officialUrl;official.target='_blank';official.rel='noopener noreferrer';official.textContent=routeInfo.officialLabel;
       osm.href=routeInfo.sourceUrl;osm.target='_blank';osm.rel='noopener noreferrer';osm.textContent=routeInfo.sourceLabel;
       box.append(heading,facts,official,document.createTextNode(' · '),osm);
       if(item){list.href=tourismItemHref(item.id);list.textContent='Zum Listeneintrag';box.append(document.createElement('br'),list)}
       routeLayer.bindPopup(box,{maxWidth:360});
       if(routeInfo.ownHike){
        const points=routeLayer.getLatLngs();
        const middle=Math.floor(points.length/2);
        const start=points[middle-1],end=points[middle];
        if(start&&end){
         const angle=Math.atan2(start.lat-end.lat,(end.lng-start.lng)*Math.cos(end.lat*Math.PI/180))*180/Math.PI;
         const arrow=document.createElement('span');
         arrow.textContent='➜';arrow.style.display='block';arrow.style.transform=`rotate(${angle}deg)`;
         arrow.style.color=routeInfo.color;arrow.style.fontWeight='bold';arrow.style.fontSize='22px';
         L.marker(end,{icon:L.divIcon({className:'tourism-hike-direction',html:arrow,iconSize:[24,24],iconAnchor:[12,12]}),keyboard:false,interactive:false}).addTo(routeLabels);
        }
       }
      }}).addTo(additionalRouteLines);route.eachLayer((feature:any)=>feature.getElement()?.setAttribute('data-tourism-map-route',routeInfo.id));mapRouteLayers.current.set(routeInfo.id,route);
     }
    }
    setHasMappedContent(markers.getBounds().isValid()||railLines.getBounds().isValid()||additionalRouteLines.getBounds().isValid()||protectedAreas.getBounds().isValid());
   };
   draw.current=repaint;repaint();
   fitCategory.current=()=>{
    const bounds=L.latLngBounds([]);
    for(const group of [markers,railLines,additionalRouteLines,highlightAreas,protectedAreas]){
     const groupBounds=group.getBounds();
     if(groupBounds.isValid())bounds.extend(groupBounds);
    }
    if(bounds.isValid())instance.fitBounds(bounds,{padding:[30,30],maxZoom:16,animate:false});
    else{
     const view=districtOverview(districtBounds,root.current?.clientWidth||800,root.current?.clientHeight||420,28);
     instance.setView([view.lat,view.lon],view.zoom,{animate:false});
    }
   };
   setMapReady(true);
   observer=new ResizeObserver(()=>instance.invalidateSize({pan:false}));observer.observe(root.current);
  }).catch(()=>live&&setError('Die touristische Karte konnte nicht gestartet werden. Die verlinkte Ortsliste bleibt verfügbar.'));
  return()=>{live=false;controller.abort();observer?.disconnect();setMapReady(false);if(map.current){map.current.remove();map.current=null;layer.current=null}draw.current=()=>{};fitCategory.current=()=>{};mapRouteLayers.current=new Map()};
 },[consent]);
 useEffect(()=>{draw.current()},[categoryId,items,marketDate,mapKinds,visibleGopRoutes,visibleRailRoutes,visibleMapRoutes]);
 useEffect(()=>{if(mapReady)fitCategory.current()},[categoryId,items,mapReady]);
 useEffect(()=>{
  if(!focusId||completedFocus.current===focusSequence)return;
  if(!consent){privacy.ask();return}
  const foundMap=map.current;
  if(!foundMap||!mapReady)return;

  const point=tourismRouteMapPoints.find(entry=>entry.id===focusId);
  const item=items.find(entry=>entry.id===(point?.itemId||focusId));
  if(!item)return;
  const kinds=tourismMapKinds(item);
  if(kinds.length&&!kinds.some(id=>mapKinds.has(id))){
   setMapKinds(current=>new Set([...current,...kinds]));
   return;
  }
  if(!point&&tourismProtectedAreaIds.includes(item.id)&&!mapKinds.has('nature')){
   setMapKinds(current=>new Set([...current,'nature']));
   return;
  }
  const routeId=point?.routeId||item.mapRouteId;
  if(routeId&&!visibleMapRoutes.has(routeId)){
   setVisibleMapRoutes(current=>new Set([...current,routeId]));
   return;
  }
  if(!point&&item.railRouteId&&!visibleRailRoutes.has(item.railRouteId)){
   setVisibleRailRoutes(current=>new Set([...current,item.railRouteId]));
   return;
  }
  if(!point&&item.natureTrail&&!visibleGopRoutes.has(item.id)){
   setVisibleGopRoutes(current=>new Set([...current,item.id]));
   return;
  }
  if(!point&&(item.railRouteId||item.mapRouteId)&&!mapKinds.has('routes')){
   setMapKinds(current=>new Set([...current,'routes']));
   return;
  }
  if(!point&&item.natureTrail&&!mapKinds.has('trails')){
   setMapKinds(current=>new Set([...current,'trails']));
   return;
  }

  const marker=point?stationLayers.current.get(point.id):null;
  if(marker){
   foundMap.setView(marker.getLatLng(),Math.max(16,foundMap.getZoom()));
   marker.openPopup();
  }else if(!point){
   const route=item.mapRouteId?mapRouteLayers.current.get(item.mapRouteId):item.railRouteId?railRouteLayers.current.get(item.railRouteId):gopRouteLayers.current.get(item.id)??protectedAreaLayers.current.get(item.id);
   if(route?.getBounds().isValid()){
    foundMap.fitBounds(route.getBounds(),{padding:[32,32]});
    if(route.eachLayer)route.getLayers()[0]?.openPopup();
    else route.openPopup();
   }else if(item.coordinateSource&&Number.isFinite(item.lat)&&Number.isFinite(item.lon)){
    foundMap.setView([item.lat,item.lon],Math.max(16,foundMap.getZoom()));
    layer.current?.eachLayer((candidate:any)=>{
     const position=candidate.getLatLng?.();
     if(position&&Math.abs(position.lat-item.lat)<.00001&&Math.abs(position.lng-item.lon)<.00001)candidate.openPopup();
    });
   }
  }
  completedFocus.current=focusSequence;
 },[focusId,focusSequence,items,visibleGopRoutes,visibleRailRoutes,visibleMapRoutes,mapKinds,consent,mapReady]);
 mapKindsRef.current=highlightsOnly?highlightKinds:mapKinds;
 const itemIds=new Set(items.map(item=>item.id));
 const mapRoutes=tourismMapRoutes.filter(route=>itemIds.has(route.itemId));
 const shownHikes=mapRoutes.filter(route=>route.ownHike&&matchesHikeFilters(route,maxHikeKm,hikeDifficulty,hikeKind));
 const updateHikeFilters=(km:string,difficulty:string,kind:string)=>{
  setMaxHikeKm(km);setHikeDifficulty(difficulty);setHikeKind(kind);
  setVisibleMapRoutes(current=>new Set([...current].filter(id=>{
   const route=tourismMapRoutes.find(entry=>entry.id===id);
   return !route?.ownHike||matchesHikeFilters(route,km,difficulty,kind);
  })));
 };
 const renderMapRouteOption=(route:any)=><label className="tourism-route-option" key={route.id}><input type="checkbox" checked={visibleMapRoutes.has(route.id)} onChange={event=>{const enabled=event.currentTarget.checked;setVisibleMapRoutes(current=>{const next=new Set(current);enabled?next.add(route.id):next.delete(route.id);return next});if(enabled&&route.ownHike){const bounds=getTourismRouteStationBounds(route.id);if(bounds)map.current?.fitBounds(bounds,{padding:[40,40],maxZoom:16,animate:false})}else if(enabled&&route.id==='geschichtskontor-audiotour'){const bounds=getTourismRouteStationBounds(route.id);if(bounds)map.current?.fitBounds(bounds,{padding:[40,40],maxZoom:16})}}}/><span>{route.ownHike&&<span aria-hidden="true" style={{color:route.color}}>{route.dash==='3 7'?'···':route.dash==='12 7'?'━ ━':route.dash?'━ ·':'━'} </span>}{route.name}{schlossRouteCaptions.has(route.id)?<><br/><small>{hikeNumber(route.meters)} km{schlossRouteCaptions.get(route.id)?' – '+schlossRouteCaptions.get(route.id):''}</small></>:route.ownHike?' · '+hikeNumber(route.meters)+' km':''}</span></label>;
 const railRoutes=tourismRailRoutesForItems(items,categoryId);
 const natureRoutes=items.filter(item=>item.natureTrail);
 return <section className="tourism-map panel" aria-labelledby="tourism-map-title">
  <div className="map-heading"><div><div className="eyebrow">GEOGRAFISCHE ORIENTIERUNG</div><h2 id="tourism-map-title">Touristenkarte</h2>{categoryName&&<p>{categoryName}</p>}</div></div>
  <div className="tourism-highlight-actions">
   <button className="outline small" type="button" aria-pressed={highlightsOnly} onClick={()=>{
    const next=!highlightsOnly;
    setHighlightsOnly(next);
    if(next){
     if(!consent)privacy.ask();
    }
   }}>{highlightsOnly?'Zurück zur Kartenauswahl':'Alle 10 Highlights anzeigen'}</button>
   <a href="#tourismus?highlights=1" onClick={event=>{
    if(categoryId||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const target=document.getElementById('tourism-highlights-title');if(target){event.preventDefault();target.focus();}
   }}>Liste der zehn Highlights</a>
  </div>
  {highlightsOnly&&<p role="status">Die Karte zeigt belegte Kartenorte und die Stadtteile der Vier- und Marschlande. Alle zehn Ziele stehen in der Liste, auch Landschafts- und Wasserziele ohne einzelne Kartenposition.</p>}
  <details className="tourism-map-guide"><summary>Kartenzeichen und Kategorien</summary>
   <p>Der Bergedorfer Spaziergang ist türkis und durchgezogen. Die Große Bergedorfer Runde ist violett, breiter und gestrichelt. Beide bleiben auf gemeinsamen Abschnitten erkennbar. Wanderrouten haben unterschiedliche Strichmuster. Bei der Schloss-zu-Schloss-Runde kennzeichnen lange Striche den Hinweg und kurze Striche den Rückweg. Punktnummern geben die Reihenfolge der Stationen an.</p>
   <ul>{tourismMapLegend.map(([symbol,label,description])=><li key={label}><span className="tourism-guide-symbol" aria-hidden="true">{symbol}</span><span><strong>{label}</strong> · {description}</span></li>)}</ul>
   <h3>Themenkürzel der Ortsmarker</h3>
   <ul>{tourismCategories.map(category=><li key={category.id}><span className="tourism-guide-symbol" style={{background:markerColor(category.id)}} aria-hidden="true">{tourismCategorySymbols[category.id]}</span><span>{tourismCategorySymbols[category.id]} · {category.label}</span></li>)}</ul>
  </details>
  {!highlightsOnly&&scopedItems.some(item=>mobilityKindFor(item))&&
   <details className="tourism-map-category-filter" open={categoryId==='mobilitaet'}><summary>Anreise und Parken filtern</summary>
    <fieldset className="tourism-map-filters"><legend>Anreise und Parken auf der Karte</legend><div className="tourism-filter-chips">
     {tourismMobilityKinds.map(kind=><label key={kind.id} className="tourism-chip"><input type="checkbox" checked={mobilityKinds.has(kind.id)} onChange={()=>{
      setMobilityKinds(current=>{const next=new Set(current);next.has(kind.id)?next.delete(kind.id):next.add(kind.id);return next;});
     }}/><strong aria-hidden="true">{kind.symbol}</strong> {kind.label}</label>)}
    </div></fieldset>
   </details>}
  {!consent?<div id="tourism-map-access" className="tourism-map-access tourism-map-placeholder"><p>Sehenswürdigkeiten, Rundgänge und Routenstationen auf der Karte entdecken. Der Kartendienst wird nach Ihrer Zustimmung geladen.</p><button className="outline small" type="button" onClick={privacy.ask}>Datenschutz und Kartenfreigabe</button></div>:<div id="tourism-map-access" className="tourism-map-access"><div className="map-toolbar"><button className="outline small" type="button" onClick={()=>{fitCategory.current()}}>Kartenausschnitt zurücksetzen</button><button className="text-button" type="button" onClick={()=>{onClearFocus();saveTourismMapConsent(false);setConsent(false);setError('')}}>Karte entladen</button></div><div ref={root} className="private-map tourism-map-canvas" role="application" tabIndex={0} aria-label="Touristische Karte für Bergedorf mit ausgewählten Orten, Routen, Stadtteilgrenzen, Bodenlehrpfad und Natur-Infowegen"/>{mapReady&&!hasMappedContent&&<p role="status">Für diese Auswahl sind keine belegten Karteninhalte eingeblendet.</p>}{error&&<p role="status">{error}</p>}</div>}
  {(mapRoutes.length>0||railRoutes.length>0||natureRoutes.length>0)&&<div className="tourism-route-selection" aria-label="Touren auf der Karte ein- oder ausblenden">
   <fieldset className="tourism-route-controls tourism-rail-route-controls"><legend>Touren einblenden</legend>
    {mapRoutes.some(route=>route.ownHike)&&<div className="tourism-filter-chips">
     <label>Streckenlänge <select aria-label="Streckenlänge" value={maxHikeKm} onChange={event=>updateHikeFilters(event.target.value,hikeDifficulty,hikeKind)}><option value="">Alle</option><option value="6">Bis 6 km</option><option value="12">Bis 12 km</option><option value="15">Bis 15 km</option></select></label>
     <label>Schwierigkeit <select aria-label="Schwierigkeit" value={hikeDifficulty} onChange={event=>updateHikeFilters(maxHikeKm,event.target.value,hikeKind)}><option value="">Alle</option>{['Leicht nach Distanz','Mittel nach Distanz','Anspruchsvoll nach Distanz'].map(difficulty=><option key={difficulty}>{difficulty}</option>)}</select></label>
     <label>Wanderart <select aria-label="Wanderart" value={hikeKind} onChange={event=>updateHikeFilters(maxHikeKm,hikeDifficulty,event.target.value)}><option value="">Alle</option><option>Rundwanderung</option><option>Streckenwanderung</option></select></label>
    </div>}
    {mapRoutes.filter(route=>!route.ownHike).map(renderMapRouteOption)}
    {shownHikes.some(route=>schlossRouteCaptions.has(route.id))&&<details className="tourism-map-category-filter">
     <summary>Wanderungen von Schloss zu Schloss</summary>
     <div style={{display:'grid'}}>{shownHikes.filter(route=>schlossRouteCaptions.has(route.id)).map(renderMapRouteOption)}</div>
    </details>}
    {shownHikes.filter(route=>!schlossRouteCaptions.has(route.id)).map(renderMapRouteOption)}
    {railRoutes.map((route:any)=><label className="tourism-route-option" key={route.id}><input type="checkbox" checked={visibleRailRoutes.has(route.id)} onChange={()=>setVisibleRailRoutes(current=>{const next=new Set(current);next.has(route.id)?next.delete(route.id):next.add(route.id);return next})}/><span>{route.name}</span></label>)}
    {natureRoutes.map((item:any)=><label className="tourism-route-option" key={item.id}><input type="checkbox" checked={visibleGopRoutes.has(item.id)} onChange={()=>setVisibleGopRoutes(current=>{const next=new Set(current);next.has(item.id)?next.delete(item.id):next.add(item.id);return next})}/><span>{item.name.replace(' – Natur-Infoweg Boberger Niederung','')}</span></label>)}
   </fieldset>
  </div>}
  {!highlightsOnly&&<details className="tourism-map-category-filter"><summary>Kartenkategorien ({mapKinds.size} von {tourismMapCategories.length})</summary><fieldset className="tourism-map-filters"><legend>Kartenkategorien</legend><div className="tourism-filter-chips">{tourismMapCategories.map(category=><label className="tourism-chip" key={category.id}><input type="checkbox" checked={mapKinds.has(category.id)} onChange={()=>setMapKinds(current=>{const next=new Set(current);next.has(category.id)?next.delete(category.id):next.add(category.id);mapKindsRef.current=next;return next})}/>{category.label}</label>)}</div></fieldset></details>}
  {privacy.dialog}<p className="muted">Kartengrundlage und Datenschutz: OpenFreeMap / OpenMapTiles / OpenStreetMap. Externe Geodaten werden erst nach Zustimmung geladen; Details stehen im Zustimmungsdialog und in der Datenschutzerklärung. Koordinatenherkunft steht am jeweiligen Kartenpunkt. Schutzgebietsgrenzen: <a href={tourismProtectedAreaSource}>{tourismProtectedAreaAttribution}</a>, <a href={tourismProtectedAreaLicense}>dl-de/by-2-0</a>.</p>
 </section>;
}

const allCategoryIds = tourismCategories.map(category=>category.id);

export function TourismPage(){
 const route=useRoute(),{category,item}=resolveTourismPage(route.tab,route.id);
 const [query,setQuery]=useState(''),[selected,setSelected]=useState<Set<string>>(()=>new Set(allCategoryIds));
 const [freeOnly,setFreeOnly]=useState(false),[bikeFriendlyOnly,setBikeFriendlyOnly]=useState(false);
 const categoryId=category?.id||'';
 const marketPage=categoryId==='wochenmaerkte';
 const [marketFilters,setMarketFilters]=useState({place:'',weekday:'',type:'',today:false});
 const [marketDate,setMarketDate]=useState(berlinMarketDate);
 useEffect(()=>{const update=()=>setMarketDate(berlinMarketDate());const interval=window.setInterval(update,30000);window.addEventListener('focus',update);return()=>{window.clearInterval(interval);window.removeEventListener('focus',update)}},[]);
 const [focus,setFocus]=useState({id:'',categoryId:'',sequence:0});
 const [showBackToTopics,setShowBackToTopics]=useState(false);
 const focusId=focus.categoryId===categoryId?focus.id:'';
 useEffect(()=>{
  if(route.tab!=='karte')return;
  const target=tourismMapReference(route.params.ort);
  setFocus(current=>({id:target?.id||'',categoryId,sequence:current.sequence+1}));
 },[route.tab,route.params.ort,categoryId]);

 const filtering=Boolean(query.trim()||freeOnly||bikeFriendlyOnly||selected.size!==allCategoryIds.length);
 const matches=useMemo(()=>filterTourismItems({query,freeOnly,bikeFriendlyOnly}).filter(entry=>relatedIds(entry).some(id=>selected.has(id))),[query,selected,freeOnly,bikeFriendlyOnly]);
 const mapItems=useMemo(()=>{
  if(marketPage)return filterWeeklyMarkets(weeklyMarkets,{...marketFilters,date:marketDate});
  const scoped=tourismCategoryItems(matches,categoryId);
  const station=tourismRouteMapPoints.find(point=>point.id===focusId);
  const target=tourismMapReference(station?.itemId||focusId);
  return target&&!scoped.includes(target)&&tourismCategoryItems([target],categoryId).length?[...scoped,target]:scoped;
 },[matches,categoryId,focusId,marketPage,marketFilters,marketDate]);
 useEffect(()=>{
  setFocus(current=>current.categoryId===categoryId?current:{id:'',categoryId,sequence:current.sequence});
 },[categoryId]);
 const sections=marketPage?{entries:filterWeeklyMarkets(weeklyMarkets,{...marketFilters,date:marketDate}),related:[]}:category?tourismSectionEntries(matches,category.id):{entries:filtering?matches:[],related:[]};
 if(item&&!sections.entries.includes(item)&&(!marketPage||(!marketFilters.place&&!marketFilters.weekday&&!marketFilters.type&&!marketFilters.today)))sections.entries=[item,...sections.entries];
 function toggle(id:string){setSelected(current=>{const next=new Set(current);next.has(id)?next.delete(id):next.add(id);return next})}
 function focusMap(id:string){
  setFocus(current=>({id,categoryId,sequence:current.sequence+1}));
  document.getElementById('tourism-map-title')?.scrollIntoView({behavior:'smooth',block:'start'});
 }
 useEffect(()=>{
  if(route.params.highlights==='1')document.getElementById('tourism-highlights-title')?.focus();
 },[route.params.highlights]);
 useEffect(()=>{
  if(route.tab==='karte')document.getElementById('tourism-map-access')?.scrollIntoView({block:'start'});
  else if(item)document.querySelector(`[data-tourism-id="${item.id}"]`)?.scrollIntoView({block:'start'});
 },[route.tab,route.id,item]);
 useEffect(()=>{const update=()=>{const page=document.querySelector('.tourism-page');if(!page){setShowBackToTopics(false);return}const rect=page.getBoundingClientRect(),top=rect.top+window.scrollY,bottom=top+rect.height;setShowBackToTopics(window.scrollY>top+420&&window.scrollY<bottom)};update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)}},[]);
 const cards=(entries:any[])=>entries.map(entry=><TourismCard key={entry.id} item={entry} marketDate={marketDate} onFocus={(id=entry.id)=>focusMap(id)}/>);
 return <div className="tourism-page">
  <section id="tourismus-start" className="section page-content tourism-intro">
   {category&&<p><a href="#tourismus">Zurück zu Gäste &amp; Tourismus</a></p>}
   <h1>{category?.label||'Bergedorf entdecken – Gäste & Tourismus'}</h1>
   {!category&&<p>Sehenswürdigkeiten, Natur, Kultur, Übernachtung, Essen und Wege durch alle Teile des Bezirks – vom Bergedorfer Zentrum und Lohbrügge bis Neuallermöhe und in die Vier- und Marschlande.</p>}
   {category?<p><a href="#tourismus/karte" onClick={event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();document.getElementById('tourism-map-title')?.scrollIntoView({block:'start'})}}>Zur Touristenkarte</a></p>:
   <nav className="tourism-category-nav" aria-label="Tourismuskategorien">{tourismCategories.map(entry=><a key={entry.id} href={tourismCategoryHref(entry.id)}>{entry.label}</a>)}</nav>}
  </section>
  <section className="section tourism-content">
   {marketPage?<section className="panel tourism-market-filter" aria-labelledby="market-filter-title">
    <h2 id="market-filter-title">Märkte finden</h2>
    <div className="tourism-market-fields">
     <label>Stadtteil oder Gebiet <select value={marketFilters.place} onChange={event=>setMarketFilters({...marketFilters,place:event.target.value})}><option value="">Alle Gebiete</option>{[...new Set(weeklyMarkets.map(market=>market.place))].sort((a,b)=>a.localeCompare(b,'de')).map(place=><option key={place}>{place}</option>)}</select></label>
     <label>Wochentag <select value={marketFilters.weekday} onChange={event=>setMarketFilters({...marketFilters,weekday:event.target.value})}><option value="">Alle Tage</option>{marketWeekdays.map(({value,label})=><option key={value} value={value}>{label}</option>)}</select></label>
     <label>Marktart <select value={marketFilters.type} onChange={event=>setMarketFilters({...marketFilters,type:event.target.value})}><option value="">Alle Marktarten</option><option value="weekly">Wochenmarkt</option><option value="organic">Biomarkt</option></select></label>
     <label className="tourism-chip"><input type="checkbox" checked={marketFilters.today} onChange={event=>setMarketFilters({...marketFilters,today:event.target.checked})}/> Heute geöffnet</label>
    </div>
    <p>Der Wochentagsfilter berücksichtigt den nächsten ausgewählten Tag. „Heute geöffnet“ zeigt Märkte mit einem Termin am heutigen Tag in Hamburg, auch vor der Öffnung oder nach Marktschluss.</p>
    <p><strong>M</strong> Wochenmarkt · <strong>Bio</strong> Biomarkt · Statushinweise stehen am jeweiligen Markt. <a href={marketHolidaySource} target="_blank" rel="noopener noreferrer">Amtliche Sondertermine 2026/2027</a></p>
   </section>:<TourismControls query={query} setQuery={setQuery} selected={selected} toggle={toggle} freeOnly={freeOnly} setFreeOnly={setFreeOnly} bikeFriendlyOnly={bikeFriendlyOnly} setBikeFriendlyOnly={setBikeFriendlyOnly} resultCount={category?sections.entries.length+sections.related.length:matches.length}/>}
   {(category||filtering)&&<p><button className="text-button" type="button" onClick={()=>document.getElementById('tourismus-results')?.focus()}>Zu den Angeboten</button></p>}
   <TourismMap items={mapItems} categoryId={categoryId} categoryName={category?.label} marketDate={marketDate} focusId={focusId} focusSequence={focus.sequence} onClearFocus={()=>setFocus(current=>({...current,id:''}))}/>
   {!category&&<>
   <div className="tourism-intro-grid">
    <article className="panel"><h2>Für den ersten Besuch</h2><p>Für einen kompakten Rundgang nennt Bergedorf-Tourismus eine etwa 3 km lange Strecke mit 12 Stationen ab Serrahn: Altstadt, Kornwassermühle, St. Petri und Pauli, Schloss, Schlossgarten und Windmühle. Innenbesuche und Öffnungszeiten separat planen.</p><a href="#tourismus/rundgaenge">Rundgänge und Routen ansehen →</a></article>
    <article className="panel"><h2>Gedenk- und Bildungsort</h2><p>Die KZ-Gedenkstätte Neuengamme ist ein eigenständiger historischer Gedenk- und Bildungsort. Sie wird hier ausdrücklich nicht als Freizeitattraktion eingeordnet.</p><a href={tourismItemHref('gedenkstaette')}>Informationen und offizielle Besuchsseite →</a></article>
    <article className="panel"><h2>Veranstaltungen</h2><p>Es gibt keinen zweiten Kalender: Für aktuelle Termine führt dieser Bereich zum bestehenden Veranstaltungskalender von Bergedorf gemeinsam.</p><a href="#veranstaltungen">Zum Veranstaltungskalender →</a></article>
   </div>
   <section className="panel" aria-labelledby="tourism-visit-plans"><h2 id="tourism-visit-plans">Besuch planen</h2><div className="tourism-intro-grid">
    {tourismVisitPlans.map(plan=><article key={plan.duration}><h3>{plan.duration} · {plan.title}</h3><p>{plan.description}</p><ul>{plan.itemIds.map(id=><li key={id}><a href={tourismItemHref(id)}>{tourismItems.find(item=>item.id===id)?.name}</a></li>)}</ul></article>)}
   </div></section>
   <section className="tourism-highlights panel" aria-labelledby="tourism-highlights-title"><div className="eyebrow">AUSWAHL VON BERGEDORF.DE</div><h2 id="tourism-highlights-title" tabIndex={-1}>10 Highlights in Bergedorf</h2><p>Die folgende Auswahl übernimmt die zehn von Bergedorf.de veröffentlichten Highlights. Sie ist keine Rangfolge und keine eigenständige Bewertung von „Bergedorf gemeinsam“.</p><ul>{tourismHighlights.map(highlight=><li key={highlight.id}><a href={tourismItemHref(highlight.itemIds[0])}>{highlight.title}</a>{highlight.kind==='area'?<span> · Landschafts-/Gebietsbezeichnung</span>:null}<p>{tourismItems.find(item=>item.id===highlight.itemIds[0])?.description}</p></li>)}</ul><a href="https://www.bergedorf.de/10-highlights" target="_blank" rel="noopener noreferrer">Auswahl auf Bergedorf.de öffnen →</a></section>
   </>}
   {(category||filtering)&&<section id="tourismus-results" className="tourism-results" tabIndex={-1}>
    <div className="tourism-results-heading"><h2>Orte und Angebote</h2><p aria-live="polite">{sections.entries.length+sections.related.length} passende Einträge</p></div>
    {category?.id==='natur'&&<p className="tourism-caution">In Schutzgebieten nur ausgewiesene Wege nutzen und lokale Naturschutzregeln beachten. Badefreigaben, saisonale Öffnungen und aktuelle Warnungen können sich ändern.</p>}
    {category?.id==='wasser'&&<p className="tourism-caution">Liegeplätze, Schleusen, Durchfahrtshöhen und Tiefgänge sind hier nicht als bestätigt eingetragen. Verbindliche nautische Angaben vor einer Fahrt beim zuständigen Betreiber oder der Schifffahrtsverwaltung einholen.</p>}
    {category?.id==='sehenswuerdigkeiten'?<>
      <section id="tourismus-geschichte" className="tourism-subsection"><h3>Geschichte</h3><div className="tourism-card-grid">{cards(sections.entries.filter(entry=>entry.tourismGroup==='geschichte'))}</div></section>
      <section id="tourismus-orte" className="tourism-subsection"><h3>Sehenswürdigkeiten</h3><div className="tourism-card-grid">{cards(sections.entries.filter(entry=>entry.tourismGroup!=='geschichte'))}</div></section>
    </>:<div className="tourism-card-grid">{cards(sections.entries)}</div>}
    {sections.related.length>0&&<section className="panel tourism-related-offers"><h3>Verwandte Angebote</h3>{category?.id==='rundgaenge'&&<p>Diese Angebote ergänzen das Thema. Ein Eintrag hier belegt weder eine Station am Weg noch einen bestimmten Umweg.</p>}<ul>{sections.related.map(entry=><li key={entry.id}><a href={tourismItemHref(entry.id)}>{entry.name}</a> <span>· {categoryLabel(primaryTourismCategory(entry))}</span></li>)}</ul></section>}
    {!sections.entries.length&&!sections.related.length&&<p className="tourism-empty panel" role="status">Keine passenden Einträge. Ändern Sie die Suche oder die Filter.</p>}
   </section>}
   <div className="tourism-crosslinks"><a href="#geschichte">Geschichte und Erinnerungen</a><a href="#geschichte/orte">Orte und ihre Geschichte</a><a href="#verzeichnis">Bergedorfer Verzeichnis</a><a href="#organisation">Organisationen im Bezirk</a><a href="#veranstaltungen">Veranstaltungskalender</a></div>
   <p className="tourism-source-note">Quellen und Prüfdaten stehen an den Einträgen. Öffnungszeiten, Preise, Fahrpläne und Buchungen stehen auf den Seiten der Anbieter. OpenStreetMap-Daten: © OpenStreetMap-Mitwirkende, ODbL 1.0; amtliche Schutzgebiets- und Badehinweise: Freie und Hansestadt Hamburg.</p>
  </section>
  {showBackToTopics&&<button type="button" className="tourism-back-to-top" aria-label="Zurück zur Themenübersicht" title="Zurück zur Themenübersicht" onClick={()=>{if(category)navigate('#tourismus');else document.getElementById('tourismus-start')?.scrollIntoView({behavior:'smooth',block:'start'})}}>↑</button>}
 </div>
}

function TourismControls({query,setQuery,selected,toggle,freeOnly,setFreeOnly,bikeFriendlyOnly,setBikeFriendlyOnly,resultCount}:{query:string,setQuery:(s:string)=>void,selected:Set<string>,toggle:(id:string)=>void,freeOnly:boolean,setFreeOnly:(v:boolean)=>void,bikeFriendlyOnly:boolean,setBikeFriendlyOnly:(v:boolean)=>void,resultCount:number}){
 return <section className="tourism-filters panel" aria-label="Tourismusangebote filtern"><div className="tourism-filter-search"><label htmlFor="tourism-search">Suche nach Ort, Angebot oder Stadtteil</label><div className="tourism-searchbox"><Search size={19}/><input id="tourism-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Zum Beispiel Vierlande, Schloss, Rad…"/></div></div><div className="tourism-filter-row"><label className="check"><input type="checkbox" checked={freeOnly} onChange={e=>setFreeOnly(e.target.checked)}/>Nur als kostenlos gekennzeichnete Angebote</label><label className="check"><input type="checkbox" checked={bikeFriendlyOnly} onChange={e=>setBikeFriendlyOnly(e.target.checked)}/>Fahrradfreundliche Unterkünfte (belegte Anbietermerkmale)</label><button className="text-button" type="button" onClick={()=>setQuery('')}>Suche leeren</button><button className="text-button" type="button" onClick={()=>{setQuery('');setFreeOnly(false);setBikeFriendlyOnly(false);tourismCategories.forEach(c=>{if(!selected.has(c.id))toggle(c.id)})}}>Alle Filter zurücksetzen</button><span>{resultCount} Treffer</span></div><details className="tourism-topic-filters"><summary>Themen auswählen ({selected.size} von {tourismCategories.length})</summary><fieldset><legend>Tourismusthemen</legend><div className="tourism-filter-chips">{tourismCategories.map(c=><label className="tourism-chip" key={c.id}><input type="checkbox" checked={selected.has(c.id)} onChange={()=>toggle(c.id)}/>{c.short}</label>)}</div></fieldset></details></section>
}

function TourismCard({item,marketDate,onFocus}:{item:any,marketDate:string,onFocus:(focusId?:string)=>void}){
 const categoryLinks=relatedTourismCategories(item);
 const source=tourismPrimarySource(item);
 const extraSources=uniqueTourismLinks([source,...additionalTourismSources(item),{url:item.linkOnlyRouteUrl,label:'Originalroute und GPX beim Herausgeber'}]).slice(1);
 const points=tourismRouteMapPoints.filter(point=>point.itemId===item.id||point.itemIds?.includes(item.id));
 return <article data-tourism-id={item.id} className={'tourism-card'+(item.tone==='gedenkort'?' memorial-card':'')}>
  <div className="eyebrow">{categoryLabel(primaryTourismCategory(item))}</div>{(item.commercial||item.tone==='gedenkort')&&<p className="tourism-caution">{item.tone==='gedenkort'?'Gedenk- und Bildungsort':'Kommerzieller Anbieter'}</p>}
  {item.highlight&&<p className="tourism-highlight-badge">Eines der 10 Highlights von <a href="https://www.bergedorf.de/10-highlights" target="_blank" rel="noopener noreferrer">Bergedorf.de</a></p>}
  <h3>{item.name}</h3><p className="tourism-place"><MapPin size={15}/>{item.place}{item.address?' · '+item.address:''}</p>
  <p>{visitorDescription(item)}</p>
  {item.marketInfo&&<MarketSchedule item={item} date={marketDate}/>}
  {item.supplementalDescription&&<p className="tourism-supplemental">{item.supplementalDescription}</p>}
  {item.routeStations?.length>0&&<details className="tourism-stations"><summary>{item.routeStations.length} Stationen der Route</summary><ol>{item.routeStations.map((station:any)=>{const name=typeof station==='string'?station:station.name;const place=station?.itemId?tourismItems.find(entry=>entry.id===station.itemId):null;const point=station?.mapPointId?tourismRouteMapPoints.find(entry=>entry.id===station.mapPointId):null;return <li key={station?.number||name}>{(item.hike||item.routeGeometryFile)&&point?<a href="#tourism-map-title" onClick={event=>{event.preventDefault();onFocus(point.id)}}>{name}</a>:place?<a href="#tourism-map-title" onClick={event=>{event.preventDefault();onFocus(place.id)}}>{name}</a>:point?<a href="#tourism-map-title" onClick={event=>{event.preventDefault();onFocus(point.id)}}>{name}</a>:<span>{name}</span>}{station?.alternative&&<small>Alternativstrecke</small>}{station?.description&&<p>{station.description}</p>}</li>})}</ol></details>}
  {item.hikingRelated?.length>0&&<p className="tourism-related"><strong>Wandern zwischen Bergedorf und Reinbek:</strong> {item.hikingRelated.map((id:string,index:number)=><span key={id}>{index?', ':''}<a href={tourismItemHref(id)}>{tourismItems.find(entry=>entry.id===id)?.name}</a></span>)}</p>}
  {item.routePlaceIds?.length>0&&<p className="tourism-related"><strong>Kirchen entlang der Route:</strong> {item.routePlaceIds.map((id:string,index:number)=>{const place=tourismItems.find(entry=>entry.id===id);return place?<span key={id}>{index?', ':''}<a href={tourismItemHref(id)}>{place.name}</a></span>:null})}</p>}
  {item.bikeFriendly&&<p className="tourism-free"><strong>Fahrradangebot laut Betreiber:</strong> {item.bikeFeatures.join(', ')}.</p>}
  {item.free&&<p className="tourism-free"><strong>Einordnung:</strong> {item.free}</p>}
  {item.outside&&<p className="tourism-caution"><strong>Geografische Einordnung:</strong> {item.outside}</p>}
  {item.routeGeometryStatus&&!item.natureTrail&&<details className="tourism-stations"><summary>Hinweise zur Kartendarstellung</summary><p>{item.routeGeometryStatus}</p></details>}
  {item.barrier&&<p className="tourism-caution"><strong>Barrierefreiheit:</strong> {item.barrier}</p>}
  {item.status&&!/^Quellen? (geprüft am |am ).*[0-9]/u.test(item.status)&&<p className="tourism-caution"><strong>Aktualität:</strong> {item.status}</p>}
  <p className="tourism-source"><small>Quelle: <a href={source.url} target="_blank" rel="noopener noreferrer">{source.label}</a> · geprüft {item.checkedOn}</small></p>
  {extraSources.length>0&&<details className="tourism-stations"><summary>Weitere Quellen und Downloads</summary><ul>{extraSources.map((entry:any)=><li key={entry.url}><a href={entry.url} target="_blank" rel="noopener noreferrer">{entry.label}</a></li>)}</ul></details>}
  <div className="tourism-card-actions">
   {item.gpxFile&&<a href={`${import.meta.env.BASE_URL}assets/${item.gpxFile}`} download>GPX-Wanderstrecke herunterladen</a>}
   {tourismProtectedAreaIds.includes(item.id)&&<button className="outline small" type="button" onClick={()=>onFocus()}>Schutzgebietsgrenze auf der Karte zeigen</button>}
   {(item.natureTrail||item.railRouteId||item.mapRouteId)&&<button className="outline small" type="button" onClick={()=>onFocus()}>Weg auf der Karte zeigen</button>}
   {points.length===1&&<button className="outline small" type="button" onClick={()=>onFocus(points[0].id)}>Auf der Karte zeigen</button>}
   {!points.length&&!item.natureTrail&&!item.railRouteId&&!item.mapRouteId&&!tourismProtectedAreaIds.includes(item.id)&&
    (Number.isFinite(item.lat)&&item.coordinateSource?<button className="outline small" type="button" onClick={()=>onFocus()}>Auf der Karte zeigen</button>:
    <span className="tourism-no-coordinate">{item.geometryType==='area'?'Flächengeometrie nicht verifiziert':'Kein belegter Kartenpunkt'}</span>)}

   {item.href&&<a href={item.href}>Zum bestehenden Bereich <ArrowUpRight size={15}/></a>}
  </div>
  {points.length>1&&<details className="tourism-stations"><summary>Kartenpunkte auswählen</summary><ul>{points.map(point=><li key={point.id}><button className="text-button" type="button" onClick={()=>onFocus(point.id)}>{point.number?`Station ${point.number}: ` : ''}{point.name}</button></li>)}</ul></details>}
  {categoryLinks.length>0&&<p className="tourism-related">Auch passend: {categoryLinks.map((id:string,index:number)=><span key={id}>{index?', ':''}<a href={tourismCategoryHref(id)}>{categoryLabel(id)}</a></span>)}</p>}
 </article>
}

function marketExceptionLabel(entry:{date:string,reason:string,hours?:string[]}){
 return entry.date.split('-').reverse().join('.')+' · '+entry.reason+(entry.hours?' · '+marketHoursLabel(entry.hours):'');
}

function MarketSchedule({item,date}:{item:any,date:string}){
 const special=upcomingMarketExceptions(item,date);
 return <>
  <dl className="tourism-market-details">
   <div><dt>{item.marketInfo.publishedHours?'Veröffentlichte Marktzeiten':'Reguläre Marktzeiten'}</dt><dd>{marketRegularLabel(item)}{item.marketInfo.hours?' · wöchentlich':''}</dd></div>
   {Object.entries(item.marketInfo.details).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{String(value)}</dd></div>)}
  </dl>
  {special.length>0&&<div className="tourism-caution"><strong>Abweichende Markttermine</strong><ul>{special.map(entry=><li key={entry.date}>{marketExceptionLabel(entry)}</li>)}</ul></div>}
 </>;
}

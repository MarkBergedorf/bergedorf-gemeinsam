'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {MapPin,Search,ExternalLink,ArrowUpRight} from 'lucide-react';
import {tourismCategories,tourismItems,tourismHighlights,tourismMapCategories,tourismMapKinds,filterTourismItems} from '../lib/tourism-data.mjs';
import {tourismRailRoutes} from '../lib/tourism-rail-routes.mjs';
import {getTourismRouteStationBounds,isBobergReferenceFeatureVisible,isSelectedGopNatureRoute,tourismMapRoutes,tourismRouteMapPoints} from '../lib/tourism-map-routes.mjs';
import {useMapPrivacy} from './map-privacy-dialog';
import {districtBounds} from '../lib/directory-map.mjs';
import {districtOverview} from '../lib/map-constraints.mjs';
import {useRoute} from './navigation';

const categoryLabel=(id:string)=>tourismCategories.find(x=>x.id===id)?.label||id;
const relatedIds=(item:any)=>[item.category,...(item.categoryLinks||[])];
const markerColor=(category:string)=>({sehenswuerdigkeiten:'#754c9b',natur:'#317554',rundgaenge:'#b17a24',kultur:'#315f96',unterkunft:'#9a5364',gastronomie:'#b05d27',rad:'#2d7a87',camping:'#6a7533',wasser:'#24759b',familie:'#b15378',mobilitaet:'#545d6d',praktisch:'#6b7040'}[category]||'#315f52');
const visitorDescription=(item:any)=>item.natureTrail?item.description.replace(/\s*Die dargestellte Linie stammt aus der OpenStreetMap-Wanderwegrelation [^.]*\./g,'').replace(/\s*Die digitale Linienlänge weicht von der Flyerangabe ab; dies ist am Karteneintrag ausgewiesen\./g,''):item.description;

function TourismMap({items,selected,focusId,onFocus}:{items:any[],selected:Set<string>,focusId:string,onFocus:(id:string)=>void}){
 const root=useRef<HTMLDivElement>(null),map=useRef<any>(null),layer=useRef<any>(null),draw=useRef<()=>void>(()=>{}),itemsRef=useRef<any[]>(items),selectedRef=useRef<Set<string>>(selected),mapKindsRef=useRef<Set<string>>(new Set()),gopRouteLayers=useRef<Map<string,any>>(new Map()),railRouteLayers=useRef<Map<string,any>>(new Map()),mapRouteLayers=useRef<Map<string,any>>(new Map()),stationLayers=useRef<Map<string,any>>(new Map()),pendingFocus=useRef(''),visibleGopRoutesRef=useRef<Set<string>>(new Set()),visibleRailRoutesRef=useRef<Set<string>>(new Set()),visibleMapRoutesRef=useRef<Set<string>>(new Set());
 itemsRef.current=items;selectedRef.current=selected;
 const [consent,setConsent]=useState(false),[mapReady,setMapReady]=useState(false),[error,setError]=useState(''),[mapKinds,setMapKinds]=useState<Set<string>>(()=>new Set(tourismMapCategories.map(x=>x.id))),[visibleGopRoutes,setVisibleGopRoutes]=useState<Set<string>>(()=>new Set(tourismItems.filter(x=>x.natureTrail).map(x=>x.id))),[visibleRailRoutes,setVisibleRailRoutes]=useState<Set<string>>(()=>new Set(tourismRailRoutes.map(x=>x.id))),[visibleMapRoutes,setVisibleMapRoutes]=useState<Set<string>>(()=>new Set(tourismMapRoutes.map(x=>x.id)));
 visibleGopRoutesRef.current=visibleGopRoutes;
 visibleRailRoutesRef.current=visibleRailRoutes;
 visibleMapRoutesRef.current=visibleMapRoutes;
 const privacy=useMapPrivacy('openfreemap',()=>setConsent(true));
 const points=items.filter(item=>Number.isFinite(item.lat)&&Number.isFinite(item.lon)&&item.coordinateSource&&relatedIds(item).some((id:string)=>selected.has(id))&&tourismMapKinds(item).some((id:string)=>mapKinds.has(id)));
 useEffect(()=>{let live=true;let instance:any,observer:any,trailGeoJSON:any=null,gopGeoJSON:any=null,railRoutesGeoJSON:any=null,additionalRoutesGeoJSON:any=null; if(!consent||!root.current)return;
  setError('');
  Promise.all([import('leaflet'),import('../lib/history-tiles.mjs')]).then(async ([L,tileModule])=>{
   if(!live||!root.current)return;
   instance=L.map(root.current,{scrollWheelZoom:true,zoomSnap:.25,zoomDelta:1,maxZoom:19});map.current=instance;
   const view=districtOverview(districtBounds,root.current.clientWidth,root.current.clientHeight,28);
   instance.setView([view.lat,view.lon],view.zoom,{animate:false});
   tileModule.historyTiles(L,(message:string)=>live&&setError(message),{baseUrl:import.meta.env.BASE_URL}).addTo(instance);
   const boundaries=await fetch(`${import.meta.env.BASE_URL}assets/bergedorf-stadtteile.geojson`).then(r=>r.ok?r.json():null).catch(()=>null);
   if(!live)return;
   if(boundaries)L.geoJSON(boundaries,{style:{color:'#285a48',weight:1.15,fillColor:'#6a8b6a',fillOpacity:.025,opacity:.82},interactive:false}).addTo(instance);
   else setError('Die lokalen Stadtteilgrenzen konnten nicht geladen werden. Kartenpunkte und Liste bleiben nutzbar.');
   trailGeoJSON=await fetch(`${import.meta.env.BASE_URL}assets/bodenlehrpfad-boberg.geojson`).then(r=>r.ok?r.json():null).catch(()=>null);
   if(!live)return;
   if(!trailGeoJSON)setError('Die lokale Geometrie des Bodenlehrpfads konnte nicht geladen werden. Die Eintragsliste bleibt nutzbar.');
   gopGeoJSON=await fetch(`${import.meta.env.BASE_URL}assets/goep-naturwege-boberg.geojson`).then(r=>r.ok?r.json():null).catch(()=>null);
   if(!live)return;
   if(!gopGeoJSON)setError('Die lokalen GÖP-Weglinien konnten nicht geladen werden. Die Einträge und Originalfaltblätter bleiben verfügbar.');
   const railFiles=await Promise.all(['marschbahndamm-route.geojson','vierlaender-bahndamm-route.geojson'].map(name=>fetch(`${import.meta.env.BASE_URL}assets/${name}`).then(r=>r.ok?r.json():null).catch(()=>null)));
   if(!live)return;
   railRoutesGeoJSON={type:'FeatureCollection',features:railFiles.flatMap(data=>data?.features||[])};
   if(railFiles.some(data=>!data))setError('Mindestens eine geprüfte Bahntrassengeometrie konnte nicht geladen werden. Die Ortsliste und übrigen Kartenebenen bleiben nutzbar.');
   additionalRoutesGeoJSON=await fetch(`${import.meta.env.BASE_URL}assets/vierlaender-kirchentour.geojson`).then(r=>r.ok?r.json():null).catch(()=>null);
   if(!additionalRoutesGeoJSON)setError('Die geprüfte OSM-Linie der Vierländer Kirchentour konnte nicht geladen werden. Der Eintrag und die Anbieterquelle bleiben verfügbar.');
   const markers=L.layerGroup().addTo(instance),routeLabels=L.layerGroup().addTo(instance),railLines=L.layerGroup().addTo(instance),additionalRouteLines=L.layerGroup().addTo(instance);layer.current=markers;
   const repaint=()=>{
    if(!live)return;
    markers.clearLayers();routeLabels.clearLayers();railLines.clearLayers();additionalRouteLines.clearLayers();railRouteLayers.current=new Map();mapRouteLayers.current=new Map();stationLayers.current=new Map();
    const groups=new Map<string,any[]>();
    for(const item of itemsRef.current){
     if(!Number.isFinite(item.lat)||!Number.isFinite(item.lon)||!item.coordinateSource||!relatedIds(item).some((id:string)=>selectedRef.current.has(id))||!tourismMapKinds(item).some((id:string)=>mapKindsRef.current.has(id)))continue;
     const key=`${item.lat.toFixed(5)}:${item.lon.toFixed(5)}`;if(!groups.has(key))groups.set(key,[]);groups.get(key)!.push(item);
    }
    for(const group of groups.values()){
     const first=group[0],node=document.createElement('div');
     for(const item of group){
      const article=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p'),a=document.createElement('a');
      h.textContent=item.name;p.textContent=`${categoryLabel(item.category)} · ${item.place}${item.address?' · '+item.address:''}`;
      a.href=item.coordinateSource;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Koordinatenquelle';
      const detail=document.createElement('a');detail.href='#tourismus-results';detail.textContent='Zum Listeneintrag';detail.addEventListener('click',event=>{event.preventDefault();onFocus(item.id);document.querySelector(`[data-tourism-id=\"${item.id}\"]`)?.scrollIntoView({behavior:'smooth',block:'center'})});
      article.append(h,p,a,detail);
      if(item.highlight){const badge=document.createElement('p');badge.textContent='Eines der 10 Highlights von Bergedorf.de';article.appendChild(badge)}
      node.appendChild(article);
     }
     const isHighlight=group.some(item=>item.highlight),marker=L.circleMarker([first.lat,first.lon],{radius:isHighlight?10:8,color:isHighlight?'#f5c84b':'#fff',weight:isHighlight?4:2,fillColor:markerColor(first.category),fillOpacity:1}).addTo(markers);
     marker.bindTooltip(group.length>1?`${group.length} Orte`:(first.shortName||first.name),{direction:'top'}).bindPopup(node,{maxWidth:330});
     
    }
    for(const point of tourismRouteMapPoints){
     const pointItems=(point.itemIds||[point.itemId]).map((id:string)=>itemsRef.current.find((entry:any)=>entry.id===id)).filter(Boolean);
     const item=pointItems[0];
     if(!item||!pointItems.some((entry:any)=>relatedIds(entry).some((id:string)=>selectedRef.current.has(id)))||(point.routeId&&!visibleMapRoutesRef.current.has(point.routeId)))continue;
     const icon=L.divIcon({className:'tourism-station-marker',html:`<span>${point.number||'•'}</span>`,iconSize:[30,30],iconAnchor:[15,15]}),marker=L.marker([point.lat,point.lon],{icon,zIndexOffset:1000,riseOnHover:true}).addTo(markers);
     const box=document.createElement('div'),heading=document.createElement('strong'),sourceLink=document.createElement('a'),coordinateLink=document.createElement('a');
     heading.textContent=point.number?`Station ${point.number}: ${point.name}`:point.name;sourceLink.href=point.officialUrl||point.coordinateSource;sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';sourceLink.textContent=point.officialUrl?'Offizielle Audio- und Informationsseite öffnen':'OpenStreetMap-Koordinatenquelle';box.append(heading,document.createElement('br'),sourceLink);
     coordinateLink.href=point.coordinateSource;coordinateLink.target='_blank';coordinateLink.rel='noopener noreferrer';coordinateLink.textContent='Position in OpenStreetMap ansehen';box.append(document.createElement('br'),coordinateLink);
     if(point.positionSourceUrl){const positionLink=document.createElement('a');positionLink.href=point.positionSourceUrl;positionLink.target='_blank';positionLink.rel='noopener noreferrer';positionLink.textContent='Offiziellen Lageplan der sieben Tafeln öffnen';box.append(document.createElement('br'),positionLink)}
     if(point.positionApproximate){const note=document.createElement('p');note.textContent='Position aus dem offiziellen schematischen Lageplan digitalisiert; keine GPS-Einmessung der Tafel.';box.append(note)}
     for(const linkedItem of pointItems){const listLink=document.createElement('a');listLink.href='#tourismus-results';listLink.textContent=`Zum Eintrag „${linkedItem.name}“`;listLink.addEventListener('click',event=>{event.preventDefault();onFocus(linkedItem.id);document.querySelector(`[data-tourism-id="${linkedItem.id}"]`)?.scrollIntoView({behavior:'smooth',block:'center'})});box.append(document.createElement('br'),listLink)}
     marker.bindTooltip(heading.textContent,{direction:'top'}).bindPopup(box,{maxWidth:320});stationLayers.current.set(point.id,marker);
    }
    const showBobergTrail=itemsRef.current.some((item:any)=>item.id==='bodenlehrpfad-boberg'&&relatedIds(item).some((id:string)=>selectedRef.current.has(id)))&&mapKindsRef.current.has('trails');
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
    const activeGopIds=new Set(itemsRef.current.filter((item:any)=>item.natureTrail&&relatedIds(item).some((id:string)=>selectedRef.current.has(id))).map((item:any)=>item.id));
    if(mapKindsRef.current.has('trails')&&gopGeoJSON){
     L.geoJSON(gopGeoJSON,{filter:(feature:any)=>isSelectedGopNatureRoute(feature,activeGopIds,visibleGopRoutesRef.current),style:(feature:any)=>({color:feature?.properties?.color||'#315f52',weight:5,opacity:.96,lineCap:'round',lineJoin:'round'}),onEachFeature:(feature:any,routeLayer:any)=>{
      const p=feature.properties||{},item=itemsRef.current.find((entry:any)=>entry.id===p.id);
      if(item)gopRouteLayers.current.set(p.id,routeLayer);
      if(Array.isArray(p.labelPosition)&&p.labelPosition.length===2){const label=document.createElement('span');label.className=`tourism-route-label__text tourism-route-label__text--${p.id.replace(/[^a-z0-9-]/gi,'')}`;label.textContent=`${p.symbol} · ${p.name}`;routeLabels.addLayer(L.tooltip({permanent:true,direction:'center',offset:[0,-12],className:'tourism-route-label',opacity:1}).setLatLng([p.labelPosition[1],p.labelPosition[0]]).setContent(label))}
      const box=document.createElement('div'),heading=document.createElement('strong'),facts=document.createElement('p'),status=document.createElement('p'),osm=document.createElement('a'),flyer=document.createElement('a'),list=document.createElement('a');
      heading.textContent=`${p.symbol} · ${p.name}`;facts.textContent=`GÖP-Faltblatt: ${Number(p.publishedLengthKm).toLocaleString('de-DE')} km · ${p.duration}.`;
      if(p.name==='Moorweg')status.textContent='Im nördlichen Abschnitt zeigt das GÖP-Faltblatt eine Umleitung. Die aktuelle Zugangssperrung und die örtliche Beschilderung der BUKEA beachten.';
      osm.href=p.osmRelationUrl;osm.target='_blank';osm.rel='noopener noreferrer';osm.textContent='OpenStreetMap-Wanderwegrelation';
      flyer.href=item?.source?.url||'#';flyer.target='_blank';flyer.rel='noopener noreferrer';flyer.textContent='GÖP-Originalfaltblatt öffnen';
      list.href='#tourismus-results';list.textContent='Zum Listeneintrag';list.addEventListener('click',event=>{event.preventDefault();if(item){onFocus(item.id);document.querySelector(`[data-tourism-id="${item.id}"]`)?.scrollIntoView({behavior:'smooth',block:'center'})}});
      box.append(heading,facts,status,osm,flyer,list);routeLayer.bindPopup(box);
     }}).addTo(markers);
    }
    const activeRailIds=new Set(tourismRailRoutes.filter((route:any)=>visibleRailRoutesRef.current.has(route.id)&&mapKindsRef.current.has('routes')&&(!route.directoryItemId||itemsRef.current.some((item:any)=>item.id===route.directoryItemId&&relatedIds(item).some((id:string)=>selectedRef.current.has(id))&&tourismMapKinds(item).some((id:string)=>mapKindsRef.current.has('routes'))))).map((route:any)=>route.id));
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
       if(item){list.href='#tourismus-results';list.textContent='Zum Listeneintrag';list.addEventListener('click',event=>{event.preventDefault();onFocus(item.id);document.querySelector(`[data-tourism-id="${item.id}"]`)?.scrollIntoView({behavior:'smooth',block:'center'})});box.append(document.createElement('br'),list)}
       routeLayer.bindPopup(box,{maxWidth:360});
      }}).addTo(railLines);railRouteLayers.current.set(routeId,route);
     }
    }
    const activeMapRoutes=tourismMapRoutes.filter((route:any)=>visibleMapRoutesRef.current.has(route.id)&&mapKindsRef.current.has('routes')&&itemsRef.current.some((item:any)=>item.id===route.itemId&&relatedIds(item).some((id:string)=>selectedRef.current.has(id))));
    if(additionalRoutesGeoJSON){
     for(const routeInfo of activeMapRoutes){
      const item=itemsRef.current.find((entry:any)=>entry.id===routeInfo.itemId);
      const route=L.geoJSON(additionalRoutesGeoJSON,{filter:(feature:any)=>feature?.properties?.routeId===routeInfo.id,style:{color:routeInfo.color,weight:6,opacity:.96,lineCap:'round',lineJoin:'round'},onEachFeature:(feature:any,routeLayer:any)=>{
       routeLayer.bindTooltip(`${routeInfo.name} · ${routeInfo.officialLengthKm} km`,{sticky:true});
       const box=document.createElement('div'),heading=document.createElement('strong'),facts=document.createElement('p'),official=document.createElement('a'),osm=document.createElement('a'),list=document.createElement('a');
       heading.textContent=routeInfo.name;facts.textContent=`Bergedorf-Tourismus nennt rund ${routeInfo.officialLengthKm} km. Die dargestellte OpenStreetMap-Geometrie ist digital ${ (routeInfo.lineLengthMeters/1000).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})} km lang.`;
       official.href=routeInfo.officialUrl;official.target='_blank';official.rel='noopener noreferrer';official.textContent=routeInfo.officialLabel;
       osm.href=routeInfo.sourceUrl;osm.target='_blank';osm.rel='noopener noreferrer';osm.textContent=routeInfo.sourceLabel;
       box.append(heading,facts,official,document.createTextNode(' · '),osm);
       if(item){list.href='#tourismus-results';list.textContent='Zum Listeneintrag';list.addEventListener('click',event=>{event.preventDefault();onFocus(item.id);document.querySelector(`[data-tourism-id="${item.id}"]`)?.scrollIntoView({behavior:'smooth',block:'center'})});box.append(document.createElement('br'),list)}
       routeLayer.bindPopup(box,{maxWidth:360});
      }}).addTo(additionalRouteLines);mapRouteLayers.current.set(routeInfo.id,route);
     }
    }
   };
   draw.current=repaint;repaint();
   if(visibleMapRoutesRef.current.has('geschichtskontor-audiotour')){const bounds=getTourismRouteStationBounds('geschichtskontor-audiotour');if(bounds)instance.fitBounds(bounds,{padding:[40,40],maxZoom:16,animate:false})}
   setMapReady(true);
   observer=new ResizeObserver(()=>instance.invalidateSize({pan:false}));observer.observe(root.current);
  }).catch(()=>live&&setError('Die touristische Karte konnte nicht gestartet werden. Die verlinkte Ortsliste bleibt verfügbar.'));
  return()=>{live=false;observer?.disconnect();setMapReady(false);if(map.current){map.current.remove();map.current=null;layer.current=null}draw.current=()=>{};mapRouteLayers.current=new Map()};
 },[consent]);
 useEffect(()=>{draw.current()},[selected,items,mapKinds,visibleGopRoutes,visibleRailRoutes,visibleMapRoutes]);
 useEffect(()=>{if(!focusId)return;const item=items.find(x=>x.id===focusId),foundMap=map.current;if(!consent){pendingFocus.current=focusId;privacy.ask();return}if(!mapReady||!foundMap){pendingFocus.current=focusId;return}pendingFocus.current='';const nextKinds=new Set([...mapKindsRef.current,...tourismMapKinds(item||{})]);if(nextKinds.size!==mapKindsRef.current.size){mapKindsRef.current=nextKinds;setMapKinds(nextKinds);draw.current()}if(item?.mapRouteId){setVisibleMapRoutes(current=>current.has(item.mapRouteId)?current:new Set([...current,item.mapRouteId]));const route=mapRouteLayers.current.get(item.mapRouteId);if(route){foundMap.fitBounds(route.getBounds(),{padding:[32,32]});let opened=false;route.eachLayer((feature:any)=>{if(!opened&&feature.openPopup){feature.openPopup();opened=true}})}else{pendingFocus.current=focusId;return}}else if(item?.natureTrail){const route=gopRouteLayers.current.get(focusId);if(route){setVisibleGopRoutes(current=>current.has(focusId)?current:new Set([...current,focusId]));foundMap.fitBounds(route.getBounds(),{padding:[28,28]});route.openPopup()}}else if(item?.railRouteId){setVisibleRailRoutes(current=>current.has(item.railRouteId)?current:new Set([...current,item.railRouteId]));setMapKinds(current=>current.has('routes')?current:new Set([...current,'routes']));mapKindsRef.current=new Set([...mapKindsRef.current,'routes']);const route=railRouteLayers.current.get(item.railRouteId);if(route){foundMap.fitBounds(route.getBounds(),{padding:[32,32]});let opened=false;route.eachLayer((feature:any)=>{if(!opened&&feature.openPopup){feature.openPopup();opened=true}})}}else if(item?.coordinateSource&&Number.isFinite(item.lat)&&Number.isFinite(item.lon)){foundMap.setView([item.lat,item.lon],Math.max(16,foundMap.getZoom()));layer.current?.eachLayer((marker:any)=>{if(typeof marker.getLatLng!=='function')return;const p=marker.getLatLng();if(Math.abs(p.lat-item.lat)<.00001&&Math.abs(p.lng-item.lon)<.00001)marker.openPopup()})}},[focusId,items,visibleGopRoutes,visibleRailRoutes,visibleMapRoutes,mapKinds,consent,mapReady]);
 useEffect(()=>{const point=tourismRouteMapPoints.find(entry=>entry.id===focusId),foundMap=map.current;if(!point||!consent||!mapReady||!foundMap)return;if(point.routeId&&!visibleMapRoutesRef.current.has(point.routeId)){setVisibleMapRoutes(current=>new Set([...current,point.routeId!]));return}const marker=stationLayers.current.get(point.id);if(marker){foundMap.setView([point.lat,point.lon],Math.max(16,foundMap.getZoom()));marker.openPopup()}},[focusId,consent,mapReady,visibleMapRoutes,items]);
 mapKindsRef.current=mapKinds;
 const markerCount=new Set(points.map(item=>`${item.lat.toFixed(5)}:${item.lon.toFixed(5)}`)).size;
 return <section className="tourism-map panel" aria-labelledby="tourism-map-title">
  <div className="map-heading"><div><div className="eyebrow">GEOGRAFISCHE ORIENTIERUNG</div><h2 id="tourism-map-title">Touristische Orte im Bezirk</h2></div></div>
  <p className="tourism-map-legend"><span><i className="tourism-map-swatch" aria-hidden="true"/> Farbiger Punkt: primäre Themenkategorie</span><span><i className="tourism-map-swatch highlight" aria-hidden="true"/> Goldener Ring: eines der 10 Highlights</span></p>
  {!consent?<div id="tourism-map-access" className="tourism-map-access"><button className="outline small" type="button" onClick={privacy.ask}>Touristenkarte laden</button></div>:<div id="tourism-map-access" className="tourism-map-access"><div className="map-toolbar"><button className="outline small" type="button" onClick={()=>{const v=districtOverview(districtBounds,root.current?.clientWidth||800,root.current?.clientHeight||420);map.current?.setView([v.lat,v.lon],v.zoom)}}>Bezirk Bergedorf anzeigen</button><button className="text-button" type="button" onClick={()=>{setConsent(false);setError('')}}>Karte entladen</button></div><div ref={root} className="private-map tourism-map-canvas" role="application" tabIndex={0} aria-label="Touristische Karte für Bergedorf mit ausgewählten Orten, Routen, Stadtteilgrenzen, Bodenlehrpfad und Natur-Infowegen"/>{error&&<p role="status">{error}</p>}</div>}
  <div className="tourism-route-selection" aria-label="Touren auf der Karte ein- oder ausblenden">
   <fieldset className="tourism-route-controls tourism-rail-route-controls"><legend>Touren einblenden</legend>
    {tourismMapRoutes.map((route:any)=><label className="tourism-route-option" key={route.id}><input type="checkbox" checked={visibleMapRoutes.has(route.id)} onChange={event=>{const enabled=event.currentTarget.checked;setVisibleMapRoutes(current=>{const next=new Set(current);enabled?next.add(route.id):next.delete(route.id);return next});if(enabled&&route.id==='geschichtskontor-audiotour'){const bounds=getTourismRouteStationBounds(route.id);if(bounds)map.current?.fitBounds(bounds,{padding:[40,40],maxZoom:16})}}}/><span>{route.name}</span></label>)}
    {tourismRailRoutes.map((route:any)=><label className="tourism-route-option" key={route.id}><input type="checkbox" checked={visibleRailRoutes.has(route.id)} onChange={()=>setVisibleRailRoutes(current=>{const next=new Set(current);next.has(route.id)?next.delete(route.id):next.add(route.id);return next})}/><span>{route.name}</span></label>)}
    {tourismItems.filter((item:any)=>item.natureTrail).map((item:any)=><label className="tourism-route-option" key={item.id}><input type="checkbox" checked={visibleGopRoutes.has(item.id)} onChange={()=>setVisibleGopRoutes(current=>{const next=new Set(current);next.has(item.id)?next.delete(item.id):next.add(item.id);return next})}/><span>{item.name.replace(' – Natur-Infoweg Boberger Niederung','')}</span></label>)}
   </fieldset>
  </div>
  <details className="tourism-map-category-filter"><summary>Kartenkategorien ({mapKinds.size} von {tourismMapCategories.length})</summary><fieldset className="tourism-map-filters"><legend>Kartenkategorien</legend><div className="tourism-filter-chips">{tourismMapCategories.map(category=><label className="tourism-chip" key={category.id}><input type="checkbox" checked={mapKinds.has(category.id)} onChange={()=>setMapKinds(current=>{const next=new Set(current);next.has(category.id)?next.delete(category.id):next.add(category.id);mapKindsRef.current=next;return next})}/>{category.label}</label>)}</div></fieldset></details>
  {privacy.dialog}<p className="muted">Kartengrundlage und Datenschutz: OpenFreeMap / OpenMapTiles / OpenStreetMap. Externe Geodaten werden erst nach Zustimmung geladen; Details stehen im Zustimmungsdialog und in der Datenschutzerklärung. Koordinatenherkunft steht am jeweiligen Kartenpunkt.</p>
 </section>;
}

export function TourismPage(){
 const route=useRoute();
 const [query,setQuery]=useState(''),[selected,setSelected]=useState<Set<string>>(()=>new Set(tourismCategories.map(c=>c.id))),[freeOnly,setFreeOnly]=useState(false),[bikeFriendlyOnly,setBikeFriendlyOnly]=useState(false),[focusId,setFocusId]=useState(''),[scrollTarget,setScrollTarget]=useState(''),[showBackToTopics,setShowBackToTopics]=useState(false);
 const visible=useMemo(()=>filterTourismItems({query,categoryIds:[...selected],freeOnly,bikeFriendlyOnly}),[query,selected,freeOnly,bikeFriendlyOnly]);
 function toggle(id:string){setSelected(current=>{const next=new Set(current);next.has(id)?next.delete(id):next.add(id);return next})}
 // Internal section navigation must not change the application's hash-based page route.
 function jumpTo(e:React.MouseEvent<HTMLAnchorElement>,id:string){e.preventDefault();setQuery('');setFreeOnly(false);setBikeFriendlyOnly(false);setSelected(new Set(tourismCategories.map(c=>c.id)));setScrollTarget(id)}
 useEffect(()=>{if(route.page==='tourismus'&&tourismItems.some(item=>item.id===route.tab))setScrollTarget(route.tab)},[route.page,route.tab]);
 useEffect(()=>{if(route.page==='tourismus'&&route.tab==='karte')setScrollTarget('karte')},[route.page,route.tab]);
 useEffect(()=>{const update=()=>{const page=document.querySelector('.tourism-page');if(!page){setShowBackToTopics(false);return}const rect=page.getBoundingClientRect(),top=rect.top+window.scrollY,bottom=top+rect.height;setShowBackToTopics(window.scrollY>top+420&&window.scrollY<bottom)};update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)}},[]);
 useEffect(()=>{if(!scrollTarget)return;const element=scrollTarget==='karte'?document.getElementById('tourism-map-access'):scrollTarget==='gedenkstaette'?document.querySelector('[data-tourism-id="gedenkstaette"]'):document.querySelector(`[data-tourism-id="${scrollTarget}"]`)||document.getElementById('tourismus-'+scrollTarget);if(element){element.scrollIntoView({behavior:'instant',block:'start'});setScrollTarget('')}},[scrollTarget,query,selected,freeOnly]);
 return <div className="tourism-page">
  <section id="tourismus-start" className="section page-content tourism-intro">
   <div className="eyebrow">UNABHÄNGIGE ORIENTIERUNG FÜR GÄSTE</div>
   <h1>Bergedorf entdecken – Gäste &amp; Tourismus</h1>
   <p>Sehenswürdigkeiten, Natur, Kultur, Übernachtung, Essen und Wege durch alle Teile des Bezirks – vom Bergedorfer Zentrum und Lohbrügge bis Neuallermöhe und in die Vier- und Marschlande.</p>
   <nav className="tourism-category-nav" aria-label="Themen im Bereich Gäste und Tourismus">{tourismCategories.map(c=><a key={c.id} href={`#tourismus-${c.id}`} onClick={e=>jumpTo(e,c.id)}>{c.short}</a>)}</nav>
  </section>
  <section className="section tourism-content">
   <div className="tourism-intro-grid">
    <article className="panel"><h2>Für den ersten Besuch</h2><p>Für einen kompakten Rundgang nennt Bergedorf-Tourismus eine etwa 3 km lange Strecke mit 12 Stationen ab Serrahn: Altstadt, Kornwassermühle, St. Petri und Pauli, Schloss, Schlossgarten und Windmühle. Innenbesuche und Öffnungszeiten separat planen.</p><a href="#tourismus-rundgaenge" onClick={e=>jumpTo(e,'rundgaenge')}>Rundgänge und Routen ansehen →</a></article>
    <article className="panel"><h2>Gedenk- und Bildungsort</h2><p>Die KZ-Gedenkstätte Neuengamme ist ein eigenständiger historischer Gedenk- und Bildungsort. Sie wird hier ausdrücklich nicht als Freizeitattraktion eingeordnet.</p><a href="#tourismus-sehenswuerdigkeiten" onClick={e=>jumpTo(e,'gedenkstaette')}>Informationen und offizielle Besuchsseite →</a></article>
    <article className="panel"><h2>Veranstaltungen</h2><p>Es gibt keinen zweiten Kalender: Für aktuelle Termine führt dieser Bereich zum bestehenden Veranstaltungskalender von Bergedorf gemeinsam.</p><a href="#veranstaltungen">Zum Veranstaltungskalender →</a></article>
   </div>
   <section className="tourism-highlights panel" aria-labelledby="tourism-highlights-title"><div className="eyebrow">AUSWAHL VON BERGEDORF.DE</div><h2 id="tourism-highlights-title">10 Highlights in Bergedorf</h2><p>Die folgende Auswahl übernimmt die zehn von Bergedorf.de veröffentlichten Highlights. Sie ist keine Rangfolge und keine eigenständige Bewertung von „Bergedorf gemeinsam“.</p><ul>{tourismHighlights.map(highlight=><li key={highlight.id}><a href="#tourismus-results" onClick={e=>jumpTo(e,highlight.itemIds[0])}>{highlight.title}</a>{highlight.kind==='area'?<span> · Landschafts-/Gebietsbezeichnung</span>:null}</li>)}</ul><a href="https://www.bergedorf.de/10-highlights" target="_blank" rel="noopener noreferrer">Auswahl auf Bergedorf.de öffnen →</a></section>
   <TourismControls query={query} setQuery={setQuery} selected={selected} toggle={toggle} freeOnly={freeOnly} setFreeOnly={setFreeOnly} bikeFriendlyOnly={bikeFriendlyOnly} setBikeFriendlyOnly={setBikeFriendlyOnly} resultCount={visible.length}/>
   <TourismMap items={visible} selected={selected} focusId={focusId} onFocus={setFocusId}/>
   <div className="tourism-crosslinks"><a href="#geschichte">Geschichte und Erinnerungen</a><a href="#geschichte/orte">Orte und ihre Geschichte</a><a href="#verzeichnis">Bergedorfer Verzeichnis</a><a href="#organisation">Organisationen im Bezirk</a><a href="#veranstaltungen">Veranstaltungskalender</a></div>
   <section id="tourismus-results" className="tourism-results"><div className="tourism-results-heading"><h2>Orte und Angebote</h2><p aria-live="polite">{visible.length} passende Einträge</p></div>{tourismCategories.filter(c=>selected.has(c.id)).map(category=>{const sectionItems=visible.filter(item=>relatedIds(item).includes(category.id));if(!sectionItems.length)return null;const cards=(list:any[])=>list.map(item=><TourismCard key={item.id+'-'+category.id} item={item} categoryId={category.id} onFocus={(focusId:string=item.id)=>{setFocusId(focusId);document.getElementById('tourism-map-title')?.scrollIntoView({behavior:'smooth',block:'center'})}}/>);return <section className="tourism-category-section" id={`tourismus-${category.id}`} key={category.id}>{category.id==='sehenswuerdigkeiten'?<><h2>Geschichte &amp; Sehenswürdigkeiten</h2><section className="tourism-subsection" id="tourismus-geschichte"><h3>Geschichte</h3><div className="tourism-card-grid">{cards(sectionItems.filter(item=>item.tourismGroup==='geschichte'))}</div></section><section className="tourism-subsection" id="tourismus-orte"><h3>Sehenswürdigkeiten</h3><div className="tourism-card-grid">{cards(sectionItems.filter(item=>item.tourismGroup!=='geschichte'))}</div></section></>:<><h2>{category.label}</h2>{category.id==='natur'&&<p className="tourism-caution">In Schutzgebieten nur ausgewiesene Wege nutzen und lokale Naturschutzregeln beachten. Badefreigaben, saisonale Öffnungen und aktuelle Warnungen können sich ändern.</p>}{category.id==='wasser'&&<p className="tourism-caution">Liegeplätze, Schleusen, Durchfahrtshöhen und Tiefgänge sind hier nicht als bestätigt eingetragen. Verbindliche nautische Angaben vor einer Fahrt beim zuständigen Betreiber oder der Schifffahrtsverwaltung einholen.</p>}<div className="tourism-card-grid">{cards(sectionItems)}</div></>}</section>})}</section>
   {visible.length===0&&<div className="tourism-empty panel" role="status"><h2>Keine passenden Einträge</h2><p>Ändern Sie die Suche oder wählen Sie weitere Themen aus.</p></div>}
   <p className="tourism-source-note">Quellenhinweise und Aktualitätsdatum stehen an jedem Eintrag. Für die geografische Orientierung werden nur kartierte Punkte mit Koordinatenherkunft angezeigt. OpenStreetMap-Daten: © OpenStreetMap-Mitwirkende, ODbL 1.0; amtliche Schutzgebiets- und Badehinweise: Freie und Hansestadt Hamburg.</p>
  </section>
  {showBackToTopics&&<button type="button" className="tourism-back-to-top" aria-label="Zurück zur Themenübersicht" title="Zurück zur Themenübersicht" onClick={()=>document.getElementById('tourismus-start')?.scrollIntoView({behavior:'smooth',block:'start'})}>↑</button>}
 </div>
}

function TourismControls({query,setQuery,selected,toggle,freeOnly,setFreeOnly,bikeFriendlyOnly,setBikeFriendlyOnly,resultCount}:{query:string,setQuery:(s:string)=>void,selected:Set<string>,toggle:(id:string)=>void,freeOnly:boolean,setFreeOnly:(v:boolean)=>void,bikeFriendlyOnly:boolean,setBikeFriendlyOnly:(v:boolean)=>void,resultCount:number}){
 return <section className="tourism-filters panel" aria-label="Tourismusangebote filtern"><div className="tourism-filter-search"><label htmlFor="tourism-search">Suche nach Ort, Angebot oder Stadtteil</label><div className="tourism-searchbox"><Search size={19}/><input id="tourism-search" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Zum Beispiel Vierlande, Schloss, Rad…"/></div></div><div className="tourism-filter-row"><label className="check"><input type="checkbox" checked={freeOnly} onChange={e=>setFreeOnly(e.target.checked)}/>Nur als kostenlos gekennzeichnete Angebote</label><label className="check"><input type="checkbox" checked={bikeFriendlyOnly} onChange={e=>setBikeFriendlyOnly(e.target.checked)}/>Fahrradfreundliche Unterkünfte (belegte Anbietermerkmale)</label><button className="text-button" type="button" onClick={()=>setQuery('')}>Suche leeren</button><button className="text-button" type="button" onClick={()=>{setQuery('');setFreeOnly(false);setBikeFriendlyOnly(false);tourismCategories.forEach(c=>{if(!selected.has(c.id))toggle(c.id)})}}>Alle Filter zurücksetzen</button><span>{resultCount} Treffer</span></div><details className="tourism-topic-filters"><summary>Themen auswählen ({selected.size} von {tourismCategories.length})</summary><fieldset><legend>Tourismusthemen</legend><div className="tourism-filter-chips">{tourismCategories.map(c=><label className="tourism-chip" key={c.id}><input type="checkbox" checked={selected.has(c.id)} onChange={()=>toggle(c.id)}/>{c.short}</label>)}</div></fieldset></details></section>
}

function TourismCard({item,categoryId,onFocus}:{item:any,categoryId:string,onFocus:(focusId?:string)=>void}){
 const categoryLinks=(item.categoryLinks||[]).filter((id:string)=>id!==item.category);
 return <article data-tourism-id={item.id} className={'tourism-card'+(item.tone==='gedenkort'?' memorial-card':'')}>
  <div className="eyebrow">{item.tone==='gedenkort'?'GEDENK- UND BILDUNGSORT':item.commercial?'KOMMERZIELLER ANBIETER':categoryLabel(item.category)}</div>
  {item.highlight&&<p className="tourism-highlight-badge">Eines der 10 Highlights von <a href="https://www.bergedorf.de/10-highlights" target="_blank" rel="noopener noreferrer">Bergedorf.de</a></p>}
  <h3>{item.name}</h3><p className="tourism-place"><MapPin size={15}/>{item.place}{item.address?' · '+item.address:''}</p>
  <p>{visitorDescription(item)}</p>
  {item.supplementalDescription&&<p className="tourism-supplemental">{item.supplementalDescription}</p>}
  {item.routeStations?.length>0&&<details className="tourism-stations"><summary>{item.routeStations.length} Stationen der Route</summary><ol>{item.routeStations.map((station:any,index:number)=>{const name=typeof station==='string'?station:station.name;const place=station?.itemId?tourismItems.find(entry=>entry.id===station.itemId):null;const point=station?.mapPointId?tourismRouteMapPoints.find(entry=>entry.id===station.mapPointId):null;return <li key={station?.number||name}>{place?<a href="#tourism-map-title" onClick={event=>{event.preventDefault();onFocus(place.id);document.getElementById('tourism-map-title')?.scrollIntoView({behavior:'smooth',block:'center'})}}>{name}</a>:point?<a href="#tourism-map-title" onClick={event=>{event.preventDefault();onFocus(point.id);document.getElementById('tourism-map-title')?.scrollIntoView({behavior:'smooth',block:'center'})}}>{name}</a>:<span>{name}</span>}{station?.alternative&&<small>Alternativstrecke</small>}</li>})}</ol></details>}
  {item.routePlaceIds?.length>0&&<p className="tourism-related"><strong>Kirchen entlang der Route:</strong> {item.routePlaceIds.map((id:string,index:number)=>{const place=tourismItems.find(entry=>entry.id===id);return place?<span key={id}>{index?', ':''}<a href="#tourismus-results" onClick={event=>{event.preventDefault();document.querySelector(`[data-tourism-id="${id}"]`)?.scrollIntoView({behavior:'smooth',block:'center'})}}>{place.name}</a></span>:null})}</p>}
  {item.bikeFriendly&&<p className="tourism-free"><strong>Fahrradangebot laut Betreiber:</strong> {item.bikeFeatures.join(', ')}.</p>}
  {item.free&&<p className="tourism-free"><strong>Einordnung:</strong> {item.free}</p>}
  {item.outside&&<p className="tourism-caution"><strong>Geografische Einordnung:</strong> {item.outside}</p>}
  {item.routeGeometryStatus&&!item.natureTrail&&<p className="tourism-caution"><strong>Kartenlinie:</strong> {item.routeGeometryStatus}</p>}
  {item.barrier&&<p className="tourism-caution"><strong>Barrierefreiheit:</strong> {item.barrier}</p>}
  {item.status&&item.status!=='Quelle am 21.11.2026 geprüft'&&<p className="tourism-caution"><strong>Aktualität:</strong> {item.status}</p>}
  <p className="tourism-source"><small>Quelle: {item.source.label} · geprüft {item.checkedOn}</small></p>
  {item.additionalSources?.map((entry:any)=><p className="tourism-source" key={entry.url}><small>Weitere Quelle: <a href={entry.url} target="_blank" rel="noopener noreferrer">{entry.label}</a></small></p>)}
  <div className="tourism-card-actions">{tourismRouteMapPoints.filter(point=>point.itemId===item.id||point.itemIds?.includes(item.id)).length>0?tourismRouteMapPoints.filter(point=>point.itemId===item.id||point.itemIds?.includes(item.id)).map(point=><button className="outline small" key={point.id} type="button" onClick={()=>onFocus(point.id)}>Karte: {point.name}</button>):item.natureTrail||item.railRouteId||item.mapRouteId?<button className="outline small" type="button" onClick={onFocus}>Weg auf der Karte zeigen</button>:Number.isFinite(item.lat)&&item.coordinateSource?<button className="outline small" type="button" onClick={onFocus}>Auf der Karte zeigen</button>:<span className="tourism-no-coordinate">{item.geometryType==='area'?'Flächengeometrie nicht verifiziert':'Kein belegter Kartenpunkt'}</span>}{item.linkOnlyRouteUrl?<a href={item.linkOnlyRouteUrl} target="_blank" rel="noopener noreferrer">Originalroute und GPX beim Herausgeber</a>:null}{item.href?<a href={item.href}>Zum bestehenden Bereich <ArrowUpRight size={15}/></a>:null}<a href={item.source.url} target="_blank" rel="noopener noreferrer">Originalquelle <ExternalLink size={14}/></a></div>
  {categoryLinks.length>0&&<p className="tourism-related">Auch passend: {categoryLinks.map((id:string,index:number)=><span key={id}>{index?', ':''}{categoryLabel(id)}</span>)}</p>}
 </article>
}

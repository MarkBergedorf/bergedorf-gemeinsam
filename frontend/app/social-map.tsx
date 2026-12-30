import {useEffect,useRef,useState} from 'react';
import {useMapPrivacy} from './map-privacy-dialog';
import {clusterPoints} from '../lib/map-clusters.mjs';
import {mapInteractionOptions} from '../lib/map-constraints.mjs';
import {getSocialMapGroups,socialCategories,socialOffers} from '../lib/social-directory.mjs';
import {transitDirections} from '../lib/transit-links.mjs';
import './social-map.css';

const styles:Record<string,[string,string]>={
 Begleitung:['G','#284d51'],Beratung:['B','#315f46'],Betreuung:['T','#5c344f'],Bildung:['L','#39551c'],
 Freizeit:['F','#754720'],'Offene Kinder- und Jugendarbeit':['J','#275483'],'Psychosoziale Gesundheit':['P','#66528e'],
};
const districtBounds:[[number,number],[number,number]]=[[53.39,10.02],[53.53,10.35]];

export function SocialMap({offers,visibleCategories,onToggleCategory,target,onSelect,shown}:{
 target:{id:string,request:number};onSelect:(ids:string[])=>void;shown:boolean;
 offers:typeof socialOffers;visibleCategories:Set<string>;onToggleCategory:(category:string)=>void;
}){
 const [consent,setConsent]=useState(false);
 const [failed,setFailed]=useState(false);
 const root=useRef<HTMLDivElement>(null);
 const reset=useRef<()=>void>(()=>{});
 const update=useRef<()=>void>(()=>{});
 const highlight=useRef<(id:string)=>void>(()=>{});
 const targetRef=useRef(target);targetRef.current=target;
 const activeLocation=useRef('');
 const locations=getSocialMapGroups(offers);
 const locationsRef=useRef(locations);
 locationsRef.current=locations;
 const privacy=useMapPrivacy('openfreemap',()=>setConsent(true));
 useEffect(()=>{
  if(!consent||!root.current)return;
  let active=true;
  let observer:ResizeObserver|undefined;
  let dispose=()=>{};
  const controller=new AbortController();
  Promise.all([
   import('leaflet'),import('../lib/history-tiles.mjs'),
   fetch(import.meta.env.BASE_URL+'assets/bergedorf-stadtteile.geojson',{signal:controller.signal})
    .then(res=>res.ok?res.json():null).catch(()=>null),
  ]).then(([L,tiles,geometry])=>{
   if(!active||!root.current)return;
   const map=L.map(root.current,{...mapInteractionOptions,zoomControl:false,doubleClickZoom:true,touchZoom:true});
   const zoom=L.control.zoom({zoomInTitle:'Karte vergrößern',zoomOutTitle:'Karte verkleinern'}).addTo(map);
   zoom.getContainer()?.setAttribute('aria-label','Kartenzoom');
   reset.current=()=>map.fitBounds(districtBounds,{padding:[22,22],animate:false});
   reset.current();
   dispose=()=>map.remove();
   tiles.historyTiles(L,()=>{if(active)setFailed(true)},{baseUrl:import.meta.env.BASE_URL}).addTo(map);
   if(geometry)L.geoJSON(geometry,{style:{weight:1,fillOpacity:.025,color:'#315f46'},interactive:false}).addTo(map);
   const markers=L.layerGroup().addTo(map);
   const points=()=>locationsRef.current.map(({facility,offers})=>({
    id:facility.address,lat:facility.lat,lon:facility.lon,facility,offers,
   }));
   const fit=()=>{
    const entries=points();
    if(!entries.length)return reset.current();
    map.fitBounds(entries.map(entry=>[entry.lat,entry.lon]),{padding:[46,46],maxZoom:16,animate:false});
   };
   const showLocation=(popup:HTMLElement,entry:ReturnType<typeof points>[number])=>{
    const location=document.createElement('section'),heading=document.createElement('strong');
    heading.textContent=entry.facility.address;
    location.append(heading);
    const list=document.createElement('ul');
    for(const offer of entry.offers){
     const item=document.createElement('li'),link=document.createElement('a');
     link.href='#soziales/angebot/'+offer.id;
     link.textContent=offer.name;
     item.append(link);
     list.append(item);
    }
    location.append(list);
    const route=document.createElement('a');
    route.href=transitDirections(entry.facility.routeDestination??entry.facility.address)!;
    route.target='_blank';
    route.rel='noopener noreferrer';
    route.textContent='ÖPNV-Route in Google Maps planen';
    location.append(route);
    popup.append(location);
   };
   const paint=()=>{
    map.getContainer().dataset.zoom=String(map.getZoom());
    markers.clearLayers();
    for(const group of clusterPoints(points(),entry=>map.project([entry.lat,entry.lon]),42)){
     const entries=group.entries as ReturnType<typeof points>;
     const count=entries.length;
     const lat=entries.reduce((sum,entry)=>sum+entry.lat,0)/count;
     const lon=entries.reduce((sum,entry)=>sum+entry.lon,0)/count;
     const categories=[...new Set(entries.flatMap(entry=>entry.offers.map(offer=>offer.category)))];
     const [symbol,color]=count>1?[String(count),'#234c55']:categories.length===1?styles[categories[0]]:['+','#35434a'];
     const html=document.createElement('span');
     html.textContent=symbol;
     html.style.backgroundColor=color;
     html.setAttribute('aria-hidden','true');
     const size=count>1?40:32;
     const label=count>1?count+' Standorte – zum Vergrößern öffnen':entries[0].facility.address+' · '+categories.join(', ');
     const icon=L.divIcon({className:count>1?'social-map-marker social-map-cluster':'social-map-marker social-map-location',html,iconSize:[size,size],iconAnchor:[size/2,size/2]});
     const marker=L.marker([lat,lon],{title:label,alt:label,icon}).addTo(markers);
     if(entries.some(entry=>entry.offers.some(offer=>offer.id===activeLocation.current)))marker.getElement()?.classList.add('social-map-selected');
     marker.getElement()?.setAttribute('aria-label',label);
     if(count>1&&map.getZoom()<map.getMaxZoom()){
      marker.on('click',()=>{
       const bounds=L.latLngBounds(entries.map(entry=>[entry.lat,entry.lon]));
       const next=Math.max(map.getZoom()+1,map.getBoundsZoom(bounds,false,L.point(64,64)));
       map.setView([lat,lon],Math.min(next,map.getMaxZoom()),{animate:false});
      });
     }else{
      const popup=document.createElement('div');
      popup.className='social-map-popup';
      entries.forEach(entry=>showLocation(popup,entry));
      marker.bindPopup(popup,{maxHeight:230});
      marker.on('click',()=>onSelect(entries.flatMap(entry=>entry.offers.map(offer=>offer.id))));
     }
    }
   };
   highlight.current=id=>{
    const entry=points().find(point=>point.offers.some(offer=>offer.id===id));
    activeLocation.current=id;
    if(entry){map.invalidateSize({pan:false});map.setView([entry.lat,entry.lon],Math.max(map.getZoom(),17),{animate:false});}
    paint();
   };
   map.on('zoomend',paint);
   let previousSelection:string|undefined;
   update.current=()=>{
    const key=points().map(entry=>entry.id).sort().join('\n');
    if(previousSelection!==undefined&&key!==previousSelection)fit();
    previousSelection=key;
    paint();
   };
   if(locationsRef.current.length!==getSocialMapGroups(socialOffers).length)fit();
   update.current();
   if(targetRef.current.id)highlight.current(targetRef.current.id);
   observer=new ResizeObserver(()=>map.invalidateSize({pan:false}));
   observer.observe(root.current);
  }).catch(()=>{if(active)setFailed(true)});
  return ()=>{active=false;controller.abort();observer?.disconnect();update.current=()=>{};reset.current=()=>{};highlight.current=()=>{};dispose()};
 },[consent]);
 useEffect(()=>update.current(),[offers]);
 useEffect(()=>highlight.current(target.id),[target,shown]);
 return <section className="panel" aria-labelledby="social-map-title">
  <h2 id="social-map-title">Sozialraumkarte</h2>
  {!consent?<button className="outline small" onClick={privacy.ask}>Datenschutz und Kartenfreigabe</button>:<>
   <div className="social-map-actions">
    <button className="outline small" onClick={()=>reset.current()}>Kartenausschnitt zurücksetzen</button>
    <button className="outline small" onClick={()=>{setConsent(false);setFailed(false)}}>Karte entladen</button>
   </div>
   <div ref={root} className="private-map tourism-map-canvas social-map-canvas" role="region" aria-label="Karte der geprüften Einrichtungsstandorte"/>
   <p role="status">{locations.length?locations.length+' Standorte auf der Karte':'Für diese Auswahl gibt es keine Kartenpunkte.'}</p>
   {failed&&<p role="status">Die Hintergrundkarte konnte nicht vollständig geladen werden. Die Ergebnisliste ist verfügbar.</p>}
  </>}
  <details className="social-map-legend"><summary>Kartenlegende und Kategorien</summary>
   <p>Eine Zahl fasst benachbarte Standorte zusammen. Über die Gruppe oder den Kartenzoom erscheinen die einzelnen Standorte. Ein Plus auf einem Kartenpunkt steht für mehrere Kategorien an derselben Adresse.</p>
   <fieldset><legend>Angebotskategorien anzeigen</legend>
    {socialCategories.map(category=><label key={category}>
     <input type="checkbox" checked={visibleCategories.has(category)} onChange={()=>onToggleCategory(category)}/>
     <span aria-hidden="true" style={{backgroundColor:styles[category][1]}}>{styles[category][0]}</span>{category}
    </label>)}
   </fieldset>
  </details>
  <p>Amtliche Adresspunkte: <a href="https://suche.transparenz.hamburg.de/dataset/inspire-hh-adressen-hauskoordinaten22" rel="noopener noreferrer" target="_blank">Landesbetrieb Geoinformation und Vermessung Hamburg</a>, <a href="https://www.govdata.de/dl-de/by-2-0" rel="noopener noreferrer" target="_blank">Datenlizenz Deutschland – Namensnennung 2.0</a>.</p>
  {privacy.dialog}
 </section>;
}

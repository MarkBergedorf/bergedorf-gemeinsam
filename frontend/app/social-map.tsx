import {useEffect,useRef,useState} from 'react';
import {useMapPrivacy} from './map-privacy-dialog';
import {displayClusters} from '../lib/map-clusters.mjs';
import {mapInteractionOptions} from '../lib/map-constraints.mjs';
import {getSocialMapGroups,socialCategories,socialOffers} from '../lib/social-directory.mjs';
import {transitDirections} from '../lib/transit-links.mjs';
import './social-map.css';

const styles:Record<string,[string,string]>={
 Begleitung:['G','#284d51'],Beratung:['B','#315f46'],Betreuung:['T','#5c344f'],Bildung:['L','#39551c'],
 Freizeit:['F','#754720'],'Offene Kinder- und Jugendarbeit':['J','#275483'],'Psychosoziale Gesundheit':['P','#66528e'],
};
const districtBounds:[[number,number],[number,number]]=[[53.39,10.02],[53.53,10.35]];

export function SocialMap({offers,visibleCategories,onToggleCategory,target,onSelect,district}:{
 target:{id:string,address?:string,request:number};onSelect:(ids:string[])=>void;district:string;
 offers:typeof socialOffers;visibleCategories:Set<string>;onToggleCategory:(category:string)=>void;
}){
 const [consent,setConsent]=useState(false);
 const [failed,setFailed]=useState(false);
 const root=useRef<HTMLDivElement>(null);
 const reset=useRef<()=>void>(()=>{});
 const update=useRef<()=>void>(()=>{});
 const highlight=useRef<(id:string,address?:string)=>void>(()=>{});
 const targetRef=useRef(target);targetRef.current=target;
 const activeAddress=useRef('');
 const locations=getSocialMapGroups(offers,district);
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
   const map=L.map(root.current,{...mapInteractionOptions,zoomControl:false,fadeAnimation:false,doubleClickZoom:true,touchZoom:true});
   const zoom=L.control.zoom({zoomInTitle:'Karte vergrößern',zoomOutTitle:'Karte verkleinern'}).addTo(map);
   zoom.getContainer()?.setAttribute('aria-label','Kartenzoom');
   reset.current=()=>map.fitBounds([...districtBounds,...locationsRef.current.filter(({facility})=>facility.externalLocation).map(({facility})=>[facility.lat,facility.lon] as [number,number])],{padding:[22,22],animate:false});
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
    heading.textContent=entry.facility.name;
    const address=document.createElement('p');
    address.textContent=entry.facility.address;
    location.append(heading,address);
    if(entry.facility.access){const note=document.createElement('p');note.textContent=entry.facility.access;location.append(note);}
    const list=document.createElement('ul');
    for(const offer of entry.offers){
     const item=document.createElement('li'),link=document.createElement('a');
     link.href='#soziales/angebot/'+offer.id;
     link.textContent=offer.name;
     item.append(link,document.createTextNode(' · '+offer.category));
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
   let closeTimer:number|undefined;
   let openTarget:(()=>void)|undefined;
   const cancelClose=()=>window.clearTimeout(closeTimer);
   const paint=()=>{
    cancelClose();
    map.closePopup();
    openTarget=undefined;
    map.getContainer().dataset.zoom=String(map.getZoom());
    markers.clearLayers();
    const entriesAtZoom=points();
    const targetAddress=activeAddress.current;
    for(const group of displayClusters(entriesAtZoom,entry=>map.project([entry.lat,entry.lon]),targetAddress)){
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
     const isTarget=entries.some(entry=>entry.id===targetAddress);
     const icon=L.divIcon({className:count>1?'social-map-marker social-map-cluster':'social-map-marker social-map-location',html,iconSize:[size,size],iconAnchor:[size/2,size/2]});
     const marker=L.marker([lat,lon],{title:label,alt:label,icon,zIndexOffset:isTarget?1000:0}).addTo(markers);
     if(isTarget)marker.getElement()?.classList.add('social-map-selected');
     marker.getElement()?.setAttribute('aria-label',label);
     const shouldZoom=count>1&&!isTarget&&map.getZoom()<map.getMaxZoom();
     const zoomToGroup=()=>{
      const bounds=L.latLngBounds(entries.map(entry=>[entry.lat,entry.lon]));
      const next=Math.max(map.getZoom()+1,map.getBoundsZoom(bounds,false,L.point(64,64)));
      map.setView([lat,lon],Math.min(next,map.getMaxZoom()),{animate:false});
     };
     const content=document.createElement('div');
     content.className='social-map-popup';
     entries.forEach(entry=>showLocation(content,entry));
     const popup=L.popup({maxHeight:230,maxWidth:260,autoPanPadding:[16,16]},marker).setContent(content);
     const element=marker.getElement()!;
     let pinned=false;
     const closeSoon=()=>{
      cancelClose();
      if(!pinned)closeTimer=window.setTimeout(()=>{
       if(!popup.getElement()?.contains(document.activeElement))popup.close();
      },350);
     };
     const open=(activate:boolean,focus=false)=>{
      cancelClose();
      if(popup.isOpen()&&!activate)return;
      pinned=activate;
      const below=!activate&&map.latLngToContainerPoint(marker.getLatLng()).y<210;
      popup.options.autoPan=activate;
      popup.options.className=below?'social-map-popup-below':'';
      popup.getElement()?.classList.toggle('social-map-popup-below',below);
      popup.options.offset=L.point(0,below?18:-16);
      if(popup.isOpen())popup.close();
      popup.setLatLng(marker.getLatLng()).openOn(map);
      if(activate)onSelect(entries.flatMap(entry=>entry.offers.map(offer=>offer.id)));
      if(focus)content.querySelector('a')?.focus({preventScroll:true});
     };
     element.setAttribute('aria-expanded','false');
     popup.on('add',()=>element.setAttribute('aria-expanded','true'));
     popup.once('add',()=>{
      const windowElement=popup.getElement();
      windowElement?.addEventListener('pointerenter',cancelClose);
      windowElement?.addEventListener('pointerleave',closeSoon);
      windowElement?.addEventListener('keydown',event=>{
       if(event.key!=='Escape')return;
       event.stopPropagation();
       popup.close();
       element.focus({preventScroll:true});
      });
     });
     popup.on('remove',()=>{
      element.setAttribute('aria-expanded','false');
      cancelClose();
     });
     element.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'&&!shouldZoom)open(false)});
     element.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')closeSoon()});
     element.addEventListener('keydown',event=>{
      if(event.key==='Escape'){popup.close();return;}
      if(event.key!=='Enter'&&event.key!==' ')return;
      event.preventDefault();
      event.stopPropagation();
      if(shouldZoom)zoomToGroup();else open(true,true);
     });
     marker.on('click',()=>shouldZoom?zoomToGroup():open(true));
     if(isTarget)openTarget=()=>open(true);
    }
   };
   const onZoom=()=>paint();
   highlight.current=(id,address)=>{
    const entry=points().find(point=>(!address||point.id===address)&&point.offers.some(offer=>offer.id===id));
    activeAddress.current=entry?.id??'';
    if(entry){map.invalidateSize({pan:false});map.setView([entry.lat,entry.lon],Math.max(map.getZoom(),17),{animate:false});}
    paint();
    if(entry)openTarget?.();
   };
   map.on('zoomend',onZoom);
   dispose=()=>{cancelClose();map.remove()};
   let previousSelection:string|undefined;
   update.current=()=>{
    const key=points().map(entry=>entry.id).sort().join('\n');
    if(previousSelection!==undefined&&key!==previousSelection)fit();
    previousSelection=key;
    paint();
   };
   if(locationsRef.current.length!==getSocialMapGroups(socialOffers).length)fit();
   update.current();
   if(targetRef.current.id)highlight.current(targetRef.current.id,targetRef.current.address);
   observer=new ResizeObserver(()=>map.invalidateSize({pan:false}));
   observer.observe(root.current);
  }).catch(()=>{if(active)setFailed(true)});
  return ()=>{active=false;controller.abort();observer?.disconnect();update.current=()=>{};reset.current=()=>{};highlight.current=()=>{};dispose()};
 },[consent]);
 useEffect(()=>update.current(),[offers,district]);
 useEffect(()=>highlight.current(target.id,target.address),[target]);
 return <section className="panel" aria-labelledby="social-map-title">
  <h2 id="social-map-title" tabIndex={-1}>Sozialraumkarte</h2>
  {!consent?<button className="outline small" onClick={privacy.ask}>Datenschutz und Kartenfreigabe</button>:<>
   <div className="social-map-actions">
    <button className="outline small" onClick={()=>reset.current()}>Kartenausschnitt zurücksetzen</button>
    <button className="outline small" onClick={()=>{setConsent(false);setFailed(false)}}>Karte entladen</button>
   </div>
   <div ref={root} className="private-map tourism-map-canvas social-map-canvas" role="region" aria-label="Karte der geprüften Einrichtungsstandorte"/>
   <p role="status">{locations.length?locations.length+' Standorte auf der Karte':'Für diese Auswahl gibt es keine Kartenpunkte.'}</p>
   {failed&&<p role="status">Die Hintergrundkarte konnte nicht vollständig geladen werden. Die Ergebnisliste ist verfügbar.</p>}
  </>}
  <section className="social-map-legend" aria-labelledby="social-map-legend-title"><h3 id="social-map-legend-title">Kartenlegende und Kategorien</h3>
   <p>Eine Zahl fasst benachbarte Standorte zusammen. Über die Gruppe oder den Kartenzoom erscheinen die einzelnen Standorte. Ein Plus auf einem Kartenpunkt steht für mehrere Kategorien an derselben Adresse.</p>
   <fieldset><legend>Angebotskategorien anzeigen</legend>
    {socialCategories.map(category=><label key={category}>
     <input type="checkbox" checked={visibleCategories.has(category)} onChange={()=>onToggleCategory(category)}/>
     <span aria-hidden="true" style={{backgroundColor:styles[category][1]}}>{styles[category][0]}</span>{category}
    </label>)}
   </fieldset>
  </section>
  <p>Hamburger Hauskoordinaten: <a href="https://suche.transparenz.hamburg.de/dataset/zentraler-adressservice-hamburg6" rel="noopener noreferrer" target="_blank">Landesbetrieb Geoinformation und Vermessung Hamburg</a>, <a href="https://www.govdata.de/dl-de/by-2-0" rel="noopener noreferrer" target="_blank">Datenlizenz Deutschland – Namensnennung 2.0</a>.</p>
  {privacy.dialog}
 </section>;
}

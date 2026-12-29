import {useEffect,useRef,useState} from 'react';
import {useMapPrivacy} from './map-privacy-dialog';
import {useRoute} from './navigation';
import {socialTitle,socialIntro,socialFacilities,socialOffers,socialDistricts,socialCategories,filterSocialOffers} from '../lib/social-directory.mjs';
import {hvvJourneyPlanner,transitDirections} from '../lib/transit-links.mjs';

const audiences=[...new Set(socialOffers.flatMap(offer=>offer.audiences))].sort((a,b)=>a.localeCompare(b,'de'));
const facilityHref=(id:string)=>'#soziales/einrichtung/'+id;
const offerHref=(id:string)=>'#soziales/angebot/'+id;

function TransitLinks({destination}:{destination:string}){
 const google=transitDirections(destination);
 return <p>{google&&<><a href={google} target="_blank" rel="noopener noreferrer">ÖPNV-Route in Google Maps planen</a> · </>}
 <a href={hvvJourneyPlanner} target="_blank" rel="noopener noreferrer">hvv-Fahrplanauskunft öffnen</a></p>;
}

function SocialMap({offers}:{offers:typeof socialOffers}){
 const [consent,setConsent]=useState(false);
 const [failed,setFailed]=useState(false);
 const root=useRef<HTMLDivElement>(null);
 const mapRef=useRef<any>(null);
 const refresh=useRef<()=>void>(()=>{});
 const offersRef=useRef(offers);
 offersRef.current=offers;
 const privacy=useMapPrivacy('openfreemap',()=>setConsent(true));
 useEffect(()=>{
  if(!consent||!root.current)return;
  let active=true;
  const controller=new AbortController();
  const bounds:any=[[53.39,10.02],[53.53,10.35]];
  Promise.all([
   import('leaflet'),import('../lib/history-tiles.mjs'),
   fetch(import.meta.env.BASE_URL+'assets/bergedorf-stadtteile.geojson',{signal:controller.signal})
    .then(res=>res.ok?res.json():null).catch(()=>null),
  ]).then(([L,tiles,geometry])=>{
   if(!active||!root.current)return;
   const map=L.map(root.current,{scrollWheelZoom:false}).fitBounds(bounds);
   mapRef.current=map;
   tiles.historyTiles(L,()=>{if(active)setFailed(true)},{baseUrl:import.meta.env.BASE_URL}).addTo(map);
   if(geometry)L.geoJSON(geometry,{style:{weight:1,fillOpacity:.04,color:'#315f46'}}).addTo(map);
   const markers=L.layerGroup().addTo(map);
   refresh.current=()=>{
    markers.clearLayers();
    for(const facility of socialFacilities){
     const entries=offersRef.current.filter(offer=>offer.facilityId===facility.id);
     if(!entries.length||facility.lat===undefined||facility.lon===undefined)continue;
     const popup=document.createElement('div'),heading=document.createElement('strong');
     heading.textContent=facility.name;
     popup.append(heading);
     for(const offer of entries){
      const line=document.createElement('div'),link=document.createElement('a');
      link.href=offerHref(offer.id);
      link.textContent=offer.name;
      line.append(link);
      popup.append(line);
     }
     const route=document.createElement('a');
     route.href=transitDirections(facility.address)!;
     route.target='_blank';
     route.rel='noopener noreferrer';
     route.textContent='ÖPNV-Route in Google Maps planen';
     popup.append(route);
     const symbols:Record<string,string>={'Psychosoziale Gesundheit':'P','Offene Kinder- und Jugendarbeit':'J',Bildung:'L'};
     const symbol=symbols[entries[0].category]??'B';
     const icon=L.divIcon({className:'tourism-place-marker',html:'<span style="background:#315f46">'+symbol+'</span>',iconSize:[32,32],iconAnchor:[16,16]});
     L.marker([facility.lat,facility.lon],{alt:facility.name,title:facility.name,icon}).bindPopup(popup).addTo(markers);
    }
   };
   refresh.current();
  }).catch(()=>{if(active)setFailed(true)});
  return ()=>{active=false;controller.abort();refresh.current=()=>{};mapRef.current?.remove();mapRef.current=null};
 },[consent]);
 useEffect(()=>refresh.current(),[offers]);
 return <section className="panel" aria-labelledby="social-map-title">
  <h2 id="social-map-title">Sozialraumkarte</h2>
  {!consent?<button className="outline small" onClick={privacy.ask}>Datenschutz und Kartenfreigabe</button>:<>
   <button className="outline small" onClick={()=>mapRef.current?.fitBounds([[53.39,10.02],[53.53,10.35]])}>Kartenausschnitt zurücksetzen</button>{' '}
   <button className="outline small" onClick={()=>{setConsent(false);setFailed(false)}}>Karte entladen</button>
   <div ref={root} className="private-map tourism-map-canvas" aria-label="Karte der geprüften Einrichtungsstandorte"/>
   {failed&&<p role="status">Die Kartenansicht ist eingeschränkt. Die Ergebnisliste ist verfügbar.</p>}
  </>}
  <details><summary>Kartenlegende</summary><p>B – Beratung · P – Psychosoziale Gesundheit · J – Jugendarbeit · L – Bildung. Ein Kartenpunkt kann mehrere Angebote enthalten. Die Position bezeichnet die Adresse.</p></details>
  {privacy.dialog}
 </section>;
}

export function SocialDirectory(){
 const route=useRoute();
 const [filters,setFilters]=useState({query:'',category:'',district:'',audience:'',cost:''});
 const offers=filterSocialOffers(filters);
 const offer=route.tab==='angebot'?socialOffers.find(entry=>entry.id===route.id):undefined;
 const facility=socialFacilities.find(entry=>entry.id===(offer?.facilityId??(route.tab==='einrichtung'?route.id:null)));
 const patch=(key:keyof typeof filters,value:string)=>setFilters(current=>({...current,[key]:value}));
 const categories=[['category','Kategorie',socialCategories],['district','Stadtteil',socialDistricts],['audience','Zielgruppe',audiences],['cost','Kosten',['Kostenlos','Unbekannt']]] as const;
 return <section className="section page-content">
  {route.tab&&<p><a href="#soziales">Zur Übersicht</a></p>}
  <h1>{offer?.name??facility?.name??socialTitle}</h1>
  {route.tab&&!facility?<p>Der Eintrag wurde nicht gefunden.</p>:facility?<article>
   {offer&&<><p>{offer.description}</p><p><a href={facilityHref(facility.id)}>{facility.name}</a> · {offer.category}</p></>}
   <dl><dt>Träger</dt><dd>{facility.provider}</dd><dt>Standort</dt><dd>{facility.address}{facility.access?' · '+facility.access:''}</dd>
   {offer&&<><dt>Zielgruppe</dt><dd>{offer.audiences.join(', ')}</dd><dt>Kosten</dt><dd>{offer.cost??'Nicht geprüft'}</dd>
   {offer.hours&&<><dt>Öffnungszeiten</dt><dd>{offer.hours}</dd></>}
   <dt>Anmeldung, {offer.hours?'abweichende Zeiten':'Öffnungszeiten'} und Barrierefreiheit</dt><dd>Aktuelle Angaben beim Anbieter erfragen.</dd></>}
   </dl>
   {offer?.phone&&<p>Telefon <a href={'tel:'+offer.phone.replace(/[^0-9+]/gu,'')}>{offer.phone}</a></p>}
   {offer?.email&&<p><a href={'mailto:'+offer.email}>{offer.email}</a></p>}
   <TransitLinks destination={facility.address}/>
   {!offer&&<><h2>Angebote am Standort</h2><ul>{socialOffers.filter(entry=>entry.facilityId===facility.id).map(entry=><li key={entry.id}><a href={offerHref(entry.id)}>{entry.name}</a></li>)}</ul></>}
   <p><a href={offer?.source??facility.source} target="_blank" rel="noopener noreferrer">Offizielle Informationen</a>{facility.positionUrl&&<> · <a href={facility.positionUrl} target="_blank" rel="noopener noreferrer">Positionsquelle</a></>} · Geprüft am 29.12.2026</p>
  </article>:<>
   <p>{socialIntro}</p>
   <fieldset className="form-fields"><legend>Angebote filtern</legend>
     <label>Suchbegriff<input type="search" value={filters.query} onChange={event=>patch('query',event.target.value)}/></label>
     <label>Ich suche Hilfe bei<select value={['Erziehung','familiäre Konflikte','finanzielle Probleme','Pflege','psychologische Unterstützung'].includes(filters.query)?filters.query:''} onChange={event=>patch('query',event.target.value)}>
      <option value="">Bitte auswählen</option>{['Erziehung','familiäre Konflikte','finanzielle Probleme','Pflege','psychologische Unterstützung'].map(label=><option key={label}>{label}</option>)}
     </select></label>
     {categories.map(([key,label,values])=><label key={key}>{label}<select value={filters[key]} onChange={event=>patch(key,event.target.value)}><option value="">Alle</option>{values.map(value=><option key={value}>{value}</option>)}</select></label>)}
   </fieldset>
   <SocialMap offers={offers}/>
   <h2>Ergebnisliste</h2><p role="status">{offers.length} {offers.length===1?'Angebot':'Angebote'}</p>
   <ul>{offers.map(entry=><li key={entry.id}><a href={offerHref(entry.id)}>{entry.name}</a> · {entry.category}<p>{entry.description}</p></li>)}</ul>
   {!offers.length&&<p>Für diese Auswahl sind in diesem Ausbaustand keine geprüften Angebote erfasst.</p>}
   <p><a href="https://sozialraum-bergedorf.de/angebote/" target="_blank" rel="noopener noreferrer">Weitere Angebote bei Sozialraum Bergedorf</a></p>
  </>}
 </section>;
}

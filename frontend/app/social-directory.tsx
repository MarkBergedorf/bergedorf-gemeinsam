import {useEffect,useRef,useState} from 'react';
import {operator} from '../lib/participation.mjs';
import {useMapPrivacy} from './map-privacy-dialog';
import {useRoute} from './navigation';
import {socialTitle,socialIntro,socialFacilities,socialOffers,socialDistricts,socialAreas,socialCategories,filterSocialOffers,getSocialMapGroups,townsBySocialArea} from '../lib/social-directory.mjs';
import {hvvJourneyPlanner,transitDirections} from '../lib/transit-links.mjs';

const audiences=[...new Set(socialOffers.flatMap(offer=>offer.audiences))].sort((a,b)=>a.localeCompare(b,'de'));
const helpTopics=['Erziehung','familiäre Konflikte','finanzielle Probleme','Schulden','Pflege','psychologische Unterstützung','Wohnungsnot','Berufswahl','alleinerziehend','Behinderung','Behördengänge','Freizeit','Begegnung','einsam','Ehrenamt'];
const languages=[...new Set(socialOffers.flatMap(offer=>offer.languages??[]))].sort((a,b)=>a.localeCompare(b,'de'));
const initialFilters={query:'',category:'',district:'',reaches:'',area:'',audience:'',cost:'',registration:'',format:'',language:'',age:'',radius:''};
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
    for(const {facility,offers:entries} of getSocialMapGroups(offersRef.current)){
     const popup=document.createElement('div'),heading=document.createElement('strong');
     heading.textContent=facility.address;
     popup.append(heading);
     for(const offer of entries){
      const line=document.createElement('div'),link=document.createElement('a');
      link.href=offerHref(offer.id);
      link.textContent=offer.name;
      line.append(link);
      popup.append(line);
     }
     const route=document.createElement('a');
     route.href=transitDirections(facility.routeDestination??facility.address)!;
     route.target='_blank';
     route.rel='noopener noreferrer';
     route.textContent='ÖPNV-Route in Google Maps planen';
     popup.append(route);
     const styles:Record<string,[string,string]>={'Psychosoziale Gesundheit':['P','#66528e'],'Offene Kinder- und Jugendarbeit':['J','#275483'],Bildung:['L','#39551c'],Freizeit:['F','#754720'],Betreuung:['T','#5c344f'],Begleitung:['G','#284d51'],Beratung:['B','#315f46']};
     const categories=new Set(entries.map(entry=>entry.category));
     const [symbol,color]=categories.size===1?(styles[entries[0].category]??styles.Beratung):['+','#35434a'];
     const icon=L.divIcon({className:'tourism-place-marker',html:'<span style="background:'+color+'">'+symbol+'</span>',iconSize:[32,32],iconAnchor:[16,16]});
     L.marker([facility.lat,facility.lon],{alt:facility.address,title:facility.address,icon}).bindPopup(popup).addTo(markers);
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
  <details><summary>Kartenlegende</summary><p>B – Beratung · G – Begleitung · T – Betreuung · L – Bildung · F – Freizeit · J – Jugendarbeit · P – Psychosoziale Gesundheit · + – mehrere Kategorien. Ein Kartenpunkt kann mehrere Angebote enthalten. Die Position bezeichnet die Adresse.</p></details>
  <p>Amtliche Adresspunkte: <a href="https://suche.transparenz.hamburg.de/dataset/inspire-hh-adressen-hauskoordinaten22" rel="noopener noreferrer" target="_blank">Landesbetrieb Geoinformation und Vermessung Hamburg</a>, <a href="https://www.govdata.de/dl-de/by-2-0" rel="noopener noreferrer" target="_blank">Datenlizenz Deutschland – Namensnennung 2.0</a>.</p>
  {privacy.dialog}
 </section>;
}

export function SocialDirectory(){
 const route=useRoute();
 const [filters,setFilters]=useState(initialFilters);
 const [stepFree,setStepFree]=useState(false);
 const [openNow,setOpenNow]=useState(false);
 const [start,setStart]=useState<{lat:number,lon:number}|null>(null);
 const [locationMessage,setLocationMessage]=useState('');
 const [locationAnchor,setLocationAnchor]=useState('');
 const selectedFacility=socialFacilities.find(entry=>entry.id===locationAnchor);
 const offers=filterSocialOffers({...filters,age:filters.age===''?null:Number(filters.age),
  radius:(start||selectedFacility)?Number(filters.radius):0,start:start??selectedFacility,stepFree,openNow});
 const offer=route.tab==='angebot'?socialOffers.find(entry=>entry.id===route.id):undefined;
 const facility=socialFacilities.find(entry=>entry.id===(offer?.facilityId??(route.tab==='einrichtung'?route.id:null)));
 const patch=(key:keyof typeof filters,value:string)=>setFilters(current=>({...current,[key]:value}));
 const categories=[
  ['category','Kategorie',socialCategories],['district','Stadtteil des Besuchsorts',socialDistricts],
  ['reaches','Hilfe für meinen Stadtteil',socialDistricts],['area','Sozialraum der Zuständigkeit',socialAreas],['audience','Zielgruppe',audiences],
  ['cost','Kosten',['Kostenlos','Kostenpflichtig','Unbekannt']],['registration','Anmeldung',['Erforderlich','Nicht erforderlich','Unbekannt']],
  ['format','Angebotsform',['Einzelangebot','Gruppe','Mobil','Digital','Telefonisch','Sprechstunde']],['language','Beratungssprache',languages],
 ] as const;
 return <section className="section page-content">
  {route.tab&&<p><a href="#soziales">Zur Übersicht</a></p>}
  <h1>{offer?.name??facility?.name??socialTitle}</h1>
  {route.tab&&!facility?<p>Der Eintrag wurde nicht gefunden.</p>:facility?<article>
   {offer&&<><p>{offer.description}</p><p><a href={facilityHref(facility.id)}>{facility.name}</a> · {offer.category}</p></>}
   <dl><dt>Träger</dt><dd>{facility.provider??'Nicht bestätigt'}</dd><dt>Besuchsort</dt><dd>{facility.address??'Feststehenden Besuchsort beim Anbieter erfragen'}{facility.access?' · '+facility.access:''}</dd>
   {offer&&<><dt>Zielgruppe</dt><dd>{offer.audiences.join(', ')}</dd><dt>Kosten</dt><dd>{offer.cost??'Nicht geprüft'}</dd>
   {offer.areas?.length>0&&<><dt>Zuständigkeit</dt><dd>{offer.areas.join(', ')}</dd></>}
   {offer.format&&<><dt>Angebotsform</dt><dd>{offer.format}</dd></>}
   {offer.languages?.length>0&&<><dt>Sprachen</dt><dd>{offer.languages.join(', ')}</dd></>}
   {(offer.minAge!=null||offer.maxAge!=null)&&<><dt>Alter</dt><dd>{offer.minAge!=null?'Ab '+offer.minAge:''}{offer.minAge!=null&&offer.maxAge!=null?' · ':''}{offer.maxAge!=null?'Bis '+offer.maxAge:''} Jahre</dd></>}
   {offer.registration&&<><dt>Anmeldung</dt><dd>{offer.registration}</dd></>}
   {offer.stepFree!=null&&<><dt>Stufenfreier Zugang</dt><dd>{offer.stepFree?'Bestätigt':'Laut Anbieter nicht barrierefrei'}</dd></>}
   {offer.hours&&<><dt>Öffnungszeiten</dt><dd>{offer.hours}</dd></>}
   <dt>Anmeldung, {offer.hours?'abweichende Zeiten':'Öffnungszeiten'} und Barrierefreiheit</dt><dd>Aktuelle Angaben beim Anbieter erfragen.</dd></>}
   </dl>
   {offer?.phone&&<p>Telefon <a href={'tel:'+offer.phone.replace(/[^0-9+]/gu,'')}>{offer.phone}</a></p>}
   {offer?.email&&<p><a href={'mailto:'+offer.email}>{offer.email}</a></p>}
   {facility.address&&<TransitLinks destination={facility.routeDestination??facility.address}/>}
   {!offer&&<><h2>Angebote am Standort</h2><ul>{socialOffers.filter(entry=>entry.facilityId===facility.id).map(entry=><li key={entry.id}><a href={offerHref(entry.id)}>{entry.name}</a></li>)}</ul></>}
   {facility.externalLocation&&<p>Persönlicher Besuchsort außerhalb des Bezirks Bergedorf.</p>}
   <p><a href={offer?.source??facility.source} target="_blank" rel="noopener noreferrer">Informationen zur Einrichtung oder zum Angebot</a>{facility.positionUrl&&<> · <a href={facility.positionUrl} target="_blank" rel="noopener noreferrer">Positionsquelle</a></>} · Geprüft am {facility.checkedOn?.split('-').reverse().join('.')??'29.12.2026'}</p>
  </article>:<>
   <p>{socialIntro}</p>
   <fieldset className="form-fields"><legend>Angebote filtern</legend>
     <label>Suchbegriff<input type="search" value={filters.query} onChange={event=>patch('query',event.target.value)}/></label>
     <label>Ich suche Hilfe bei<select value={helpTopics.includes(filters.query)?filters.query:''} onChange={event=>patch('query',event.target.value)}>
      <option value="">Bitte auswählen</option>{helpTopics.map(label=><option key={label}>{label}</option>)}
     </select></label>
     {categories.map(([key,label,values])=><label key={key}>{label}<select value={filters[key]} onChange={event=>patch(key,event.target.value)}><option value="">Alle</option>{values.map(value=><option key={value}>{value}</option>)}</select></label>)}
     <label>Alter in Jahren<input type="number" min="0" max="120" value={filters.age} onChange={event=>patch('age',event.target.value)}/></label>
     <label><input type="checkbox" checked={stepFree} onChange={event=>setStepFree(event.target.checked)}/> Bestätigter stufenfreier Zugang</label>
     <label><input type="checkbox" checked={openNow} onChange={event=>setOpenNow(event.target.checked)}/> Aktuell geöffnet laut bestätigten Regelzeiten</label>
   </fieldset>
   <details><summary>Umkreis und Sozialräume</summary>
    <p>Der Umkreis misst die Luftlinie. Die Anreise kann länger sein. Standort und Eingaben bleiben in dieser Ansicht.</p>
    <label>Startpunkt<select value={locationAnchor} onChange={event=>{setStart(null);setLocationAnchor(event.target.value)}}>
     <option value="">Bitte auswählen</option>{socialFacilities.filter(entry=>entry.positionUrl).map(entry=><option key={entry.id} value={entry.id}>{entry.name}</option>)}
    </select></label>{' '}
    <button className="outline small" onClick={()=>navigator.geolocation?navigator.geolocation.getCurrentPosition(position=>{
     setLocationAnchor('');setStart({lat:position.coords.latitude,lon:position.coords.longitude});setLocationMessage('Aktueller Standort ausgewählt.');
    },()=>setLocationMessage('Der Standort konnte nicht ermittelt werden. Bitte einen Startpunkt auswählen.')):setLocationMessage('Standortzugriff ist in diesem Browser nicht verfügbar.')}>Aktuellen Standort verwenden</button>
    {locationMessage&&<p role="status">{locationMessage}</p>}
    <label>Umkreis<select value={filters.radius} onChange={event=>patch('radius',event.target.value)}>
     <option value="">Alle Entfernungen</option>{[1,2,5,10,20].map(km=><option key={km} value={km}>{km} km</option>)}
    </select></label>
    <dl>{socialAreas.map(area=><div key={area}><dt>{area}</dt><dd>{townsBySocialArea[area].join(', ')}</dd></div>)}</dl>
    <p><a href="https://sozialraum-bergedorf.de/sozialraeume/" target="_blank" rel="noopener noreferrer">Zuschnitt der fünf Netzwerk-Sozialräume</a></p>
   </details>
   <p><button className="outline small" onClick={()=>{setFilters(initialFilters);setStepFree(false);setOpenNow(false);setStart(null);setLocationAnchor('');setLocationMessage('')}}>Filter zurücksetzen</button></p>
   <SocialMap offers={offers}/>
   <h2>Ergebnisliste</h2><p role="status">{offers.length} {offers.length===1?'Angebot':'Angebote'}</p>
   <ul>{offers.map(entry=><li key={entry.id}><a href={offerHref(entry.id)}>{entry.name}</a> · {entry.category}{!socialFacilities.find(facility=>facility.id===entry.facilityId)?.positionUrl&&' · Ohne Kartenpunkt'}<p>{entry.description}</p></li>)}</ul>
   {!offers.length&&<p>Für diese Auswahl sind in diesem Ausbaustand keine geprüften Angebote erfasst.</p>}
   <p><a href="https://sozialraum-bergedorf.de/angebote/" target="_blank" rel="noopener noreferrer">Weitere Angebote bei Sozialraum Bergedorf</a></p>
  </>}
  <p><a href={'mailto:'+operator.email+'?subject='+encodeURIComponent('Hinweis zum Sozialverzeichnis'+(offer?.name||facility?.name?' – '+(offer?.name??facility?.name):''))}>Fehlendes Angebot oder Korrektur melden</a></p>
 </section>;
}

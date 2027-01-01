import {useEffect,useMemo,useRef,useState} from 'react';
import {operator} from '../lib/participation.mjs';
import {SocialMap} from './social-map';
import {useRoute} from './navigation';
import {socialTitle,socialIntro,socialFacilities,socialOffers,socialDistricts,socialAreas,socialCategories,filterSocialOffers,townsBySocialArea,getSocialMapGroups,getSocialVisitSites,distanceInKm,isOpenSocialOffer,mapLocationKey,getSocialFacilityOffers,getRelatedSocialOffers} from '../lib/social-directory.mjs';
import {shareUrl,editorialShareCatalog} from '../lib/editorial-sharing.mjs';
import publicState from '../pages/public-state.json';
import {hvvJourneyPlanner,transitDirections} from '../lib/transit-links.mjs';

const audiences=[...new Set(socialOffers.flatMap(offer=>offer.audiences))].sort((a,b)=>a.localeCompare(b,'de'));
const helpTopics=['Erziehung','familiäre Konflikte','finanzielle Probleme','Schulden','Pflege','psychologische Unterstützung','Wohnungsnot','Berufswahl','alleinerziehend','Behinderung','Behördengänge','Freizeit','Begegnung','einsam','Ehrenamt'];
const languages=[...new Set(socialOffers.flatMap(offer=>offer.languages??[]))].sort((a,b)=>a.localeCompare(b,'de'));
import './social-directory.css';

const initialFilters={help:'',query:'',category:'',district:'',reaches:'',area:'',audience:'',cost:'',registration:'',format:'',language:'',age:'',radius:''};
const shareCatalog=editorialShareCatalog(publicState);
const facilityHref=(id:string)=>'#soziales/einrichtung/'+id;
const offerHref=(id:string)=>'#soziales/angebot/'+id;

function TransitLinks({destination}:{destination:string}){
 const google=transitDirections(destination);
 return <p>{google&&<><a href={google} target="_blank" rel="noopener noreferrer">ÖPNV-Route in Google Maps planen</a> · </>}
 <a href={hvvJourneyPlanner} target="_blank" rel="noopener noreferrer">hvv-Fahrplanauskunft öffnen</a></p>;
}

function ContactFields({entry}:{entry:{phone?:string,email?:string,fax?:string,address?:string}}){
 return <dl className="social-detail-facts">
  {entry.address&&<><dt>Kontaktanschrift</dt><dd>{entry.address}</dd></>}
  {entry.phone&&<><dt>Telefon</dt><dd><a href={'tel:'+entry.phone.replace(/[^0-9+]/gu,'')}>{entry.phone}</a></dd></>}
  {entry.email&&<><dt>E-Mail</dt><dd><a href={'mailto:'+entry.email}>{entry.email}</a></dd></>}
  {entry.fax&&<><dt>Fax</dt><dd>{entry.fax}</dd></>}
 </dl>;
}

function focusSocialMap(){
 const title=document.getElementById('social-map-title');
 title?.focus({preventScroll:true});
 title?.scrollIntoView({block:'center',behavior:'instant'});
}

export function SocialDirectory(){
 const route=useRoute();
 const [filters,setFilters]=useState(initialFilters);
 const [stepFree,setStepFree]=useState(false);
 const [openNow,setOpenNow]=useState(false);
 const [start,setStart]=useState<{lat:number,lon:number}|null>(null);
 const [locationMessage,setLocationMessage]=useState('');
 const locationRequest=useRef(0);
 useEffect(()=>()=>{locationRequest.current++},[]);
 const [locationAnchor,setLocationAnchor]=useState('');
 const clearLocation=()=>{locationRequest.current++;setStart(null);setLocationAnchor('');setLocationMessage('')};
 const selectedFacility=socialFacilities.find(entry=>entry.id===locationAnchor);
 const [visibleCategories,setVisibleCategories]=useState<Set<string>>(()=>new Set(socialCategories));
 const toggleCategory=(category:string)=>setVisibleCategories(current=>{const next=new Set(current);if(!next.delete(category))next.add(category);return next});
 const origin=start??selectedFacility;
 const [group,setGroup]=useState('none'),[sort,setSort]=useState('name');
 const [selected,setSelected]=useState<string[]>([]),[mapTarget,setMapTarget]=useState<{id:string,address?:string,request:number}>({id:'',request:0});
 const [favorites,setFavorites]=useState<string[]>(()=>{try{const saved=JSON.parse(localStorage.getItem('bg-social-favorites')??'[]');return Array.isArray(saved)?saved.filter(id=>typeof id==='string'):[]}catch{return []}});
 const [onlySaved,setOnlySaved]=useState(false),[shareId,setShareId]=useState('');
 const [limit,setLimit]=useState(20);
 const clearFavorites=()=>{setFavorites([]);setOnlySaved(false);try{localStorage.removeItem('bg-social-favorites')}catch{}};
 const toggleFavorite=(id:string)=>{const next=favorites.includes(id)?favorites.filter(item=>item!==id):[...favorites,id];setFavorites(next);try{localStorage.setItem('bg-social-favorites',JSON.stringify(next))}catch{}};
 const offers=useMemo(()=>filterSocialOffers({...filters,query:[filters.query,filters.help].filter(Boolean).join(' '),age:filters.age===''?null:Number(filters.age),
  radius:(start||selectedFacility)?Number(filters.radius):0,start:start??selectedFacility,stepFree,openNow}).filter(offer=>visibleCategories.has(offer.category)&&(!onlySaved||favorites.includes(offer.id))),[filters,origin,stepFree,openNow,visibleCategories,onlySaved,favorites]);
 useEffect(()=>{setLimit(20);setSelected([]);setMapTarget({id:'',request:0})},[offers]);
 useEffect(()=>setLimit(20),[sort,group]);
 const visitSites=(entry:typeof socialOffers[number])=>getSocialVisitSites(entry).filter(site=>!filters.district||site.district===filters.district);
 const visitDistance=(entry:typeof socialOffers[number])=>Math.min(...visitSites(entry).map(site=>distanceInKm(origin,site)));
 const sorted=[...offers].sort((a,b)=>(sort==='distance'&&origin?(visitDistance(a)-visitDistance(b)||0):0)||a.name.localeCompare(b.name,'de'));
 const mapGroups=getSocialMapGroups(offers,filters.district);
 const mappedOffers=new Set(mapGroups.flatMap(item=>item.offers.map(entry=>entry.id))).size;
 const display=[...sorted.filter(item=>selected.includes(item.id)),...sorted.filter(item=>!selected.includes(item.id))].slice(0,Math.max(limit,selected.length));
 const groupLabel=(entry:typeof sorted[number])=>group==='category'?entry.category:group==='district'?visitSites(entry)[0]?.district??'Ohne zugeordneten Besuchsstadtteil':'';
 const grouped=new Map<string,typeof sorted>();
 for(const entry of display){const name=groupLabel(entry);const existing=grouped.get(name)??[];existing.push(entry);grouped.set(name,existing)}
 const directOffer=route.tab==='angebot'?socialOffers.find(entry=>entry.id===route.id):undefined;
 const facility=socialFacilities.find(entry=>entry.id===(directOffer?.facilityId??(route.tab==='einrichtung'?route.id:null)));
 const facilityOffers=facility?getSocialFacilityOffers(facility):[];
 const offer=directOffer??(facilityOffers.length===1?facilityOffers[0]:undefined);
 const otherOffers=offer?getRelatedSocialOffers(offer):facilityOffers;
 const detailSites=offer?getSocialVisitSites(offer):facility?[facility]:[];
 const focusOffer=route.params?.kartenangebot;
 const focusSite=route.params?.kartenort;
 const appliedMapLink=useRef('');
 useEffect(()=>{
  if(route.tab||!focusOffer){appliedMapLink.current='';return;}
  const link=focusOffer+'/' +focusSite;
  if(appliedMapLink.current===link)return;
  const entry=socialOffers.find(item=>item.id===focusOffer);
  const target=entry&&getSocialVisitSites(entry).find(site=>site.id===focusSite&&mapLocationKey(site));
  if(!target)return;
  if(filters!==initialFilters||visibleCategories.size!==socialCategories.length||onlySaved||stepFree||openNow){
   setFilters(initialFilters);setVisibleCategories(new Set(socialCategories));setOnlySaved(false);setStepFree(false);setOpenNow(false);return;
  }
  appliedMapLink.current=link;
  setSelected([focusOffer]);
  setMapTarget(current=>({id:focusOffer,address:target.address,request:current.request+1}));
  requestAnimationFrame(focusSocialMap);
 },[route.tab,focusOffer,focusSite,offers]);
 const showOnMap=(id:string,address:string)=>{setSelected([id]);setMapTarget(current=>({id,address,request:current.request+1}));requestAnimationFrame(()=>requestAnimationFrame(focusSocialMap))};
 const patch=(key:keyof typeof filters,value:string)=>setFilters(current=>({...current,[key]:value}));
 const reportHref=(name?:string)=>'mailto:'+operator.email+'?subject='+encodeURIComponent('Hinweis zum Sozialverzeichnis'+(name?' – '+name:''));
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
   {offer&&<><p>{offer.description}</p>{facility.name!==offer.name&&<p>Einrichtung: {facility.name}</p>}</>}
   <dl className="social-detail-facts"><dt>Träger</dt><dd>{facility.provider??'Nicht bestätigt'}</dd>
   {offer&&<><dt>Kategorie</dt><dd>{offer.category}</dd></>}
   {offer?.contactAddress&&<><dt>Kontaktanschrift</dt><dd>{offer.contactAddress}</dd></>}
   {offer&&<><dt>Zielgruppe</dt><dd>{offer.audiences.join(', ')}</dd><dt>Kosten</dt><dd>{offer.cost??'Nicht geprüft'}</dd>
   {offer.areas?.length>0&&<><dt>Zuständigkeit</dt><dd>{offer.areas.join(', ')}</dd></>}
   {offer.format&&<><dt>Angebotsform</dt><dd>{offer.format}</dd></>}
   {offer.languages?.length>0&&<><dt>Sprachen</dt><dd>{offer.languages.join(', ')}</dd></>}
   {(offer.minAge!=null||offer.maxAge!=null)&&<><dt>Alter</dt><dd>{offer.minAge!=null?'Ab '+offer.minAge:''}{offer.minAge!=null&&offer.maxAge!=null?' · ':''}{offer.maxAge!=null?'Bis '+offer.maxAge:''} Jahre</dd></>}
   {offer.registration&&<><dt>Anmeldung</dt><dd>{offer.registration}</dd></>}
   {offer.stepFree!=null&&<><dt>Stufenfreier Zugang</dt><dd>{offer.stepFree?'Bestätigt':'Laut Anbieter nicht barrierefrei'}</dd></>}
   {offer.hours&&<><dt>Öffnungszeiten</dt><dd>{offer.hours}</dd></>}
   </>}
   </dl>
   {offer?.contactHint&&<p>{offer.contactHint}</p>}
   {offer&&(offer.phone||offer.email||offer.fax||offer.contactUrl||offer.contacts?.length>0)&&<section>
    <h2>Kontakt</h2>
    <ContactFields entry={offer}/>
    {offer.contactUrl&&<p><a href={offer.contactUrl} target="_blank" rel="noopener noreferrer">Kontaktformular und Ansprechpersonen</a></p>}
    {offer.contacts?.map(contact=><div key={contact.label}><h3>{contact.label}</h3><ContactFields entry={contact}/></div>)}
   </section>}
   <h2>{detailSites.length>1?'Besuchsorte':'Besuchsort'}</h2>
   {detailSites.some(site=>site.address)?<ul>{detailSites.filter(site=>site.address).map(site=><li key={site.id}>
    <strong>{site.name}</strong> · {site.address}{site.access&&' · '+site.access}
    {mapLocationKey(site)&&offer&&<p><a href={'#soziales?'+new URLSearchParams({kartenangebot:offer.id,kartenort:site.id})}>Auf der Karte zeigen</a></p>}
    {site.positionUrl&&<p><a href={site.positionUrl} target="_blank" rel="noopener noreferrer">Positionsquelle</a></p>}
    <TransitLinks destination={site.routeDestination??site.address}/>
   </li>)}</ul>:<p>Für dieses Angebot ist kein Besuchsort dokumentiert. Persönliche Termine bitte beim Anbieter erfragen.</p>}
   {otherOffers.length>0&&<><h2>Weitere Angebote dieser Einrichtung</h2><ul>{otherOffers.map(entry=><li key={entry.id}><a href={offerHref(entry.id)}>{entry.name}</a></li>)}</ul></>}
   {facility.externalLocation&&<p>Persönlicher Besuchsort außerhalb des Bezirks Bergedorf.</p>}
   <h2>Quellen</h2>
   {facility.additionalSources?.length>0&&<ul>{facility.additionalSources.map(url=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer">Weiterführender Beleg ({new URL(url).hostname})</a></li>)}</ul>}
   <p><a href={offer?.source??facility.source} target="_blank" rel="noopener noreferrer">Internetseite des Anbieters</a> · Quellenprüfung: {facility.checkedOn?.split('-').reverse().join('.')??'Datum nicht einzeln dokumentiert'}</p>
  </article>:<>
   <p>{socialIntro}</p>
   <fieldset id="sozialfilter" tabIndex={-1} className="form-fields social-filters"><legend>Angebote filtern</legend>
     <label>Suchbegriff<input type="search" value={filters.query} onChange={event=>patch('query',event.target.value)}/></label>
     <label>Ich suche Hilfe bei<select value={filters.help} onChange={event=>patch('help',event.target.value)}>
      <option value="">Bitte auswählen</option>{helpTopics.map(label=><option key={label}>{label}</option>)}
     </select></label>
     {categories.slice(0,2).map(([key,label,values])=><label key={key}>{label}<select value={filters[key]} onChange={event=>patch(key,event.target.value)}><option value="">Alle</option>{values.map(value=><option key={value}>{value}</option>)}</select></label>)}
   </fieldset>
   <details className="social-more-filters"><summary>Weitere Filter</summary>
   <fieldset className="form-fields"><legend>Weitere Kriterien</legend>
     {categories.slice(2).map(([key,label,values])=><label key={key}>{label}<select value={filters[key]} onChange={event=>patch(key,event.target.value)}><option value="">Alle</option>{values.map(value=><option key={value}>{value}</option>)}</select></label>)}
     <label>Alter in Jahren<input type="number" min="0" max="120" value={filters.age} onChange={event=>patch('age',event.target.value)}/></label>
     <label><input type="checkbox" checked={stepFree} onChange={event=>setStepFree(event.target.checked)}/> Bestätigter stufenfreier Zugang</label>
     <label><input type="checkbox" checked={openNow} onChange={event=>setOpenNow(event.target.checked)}/> Aktuell geöffnet laut bestätigten Regelzeiten</label>
   </fieldset>
   <details><summary>Umkreis und Sozialräume</summary>
    <p>Der Umkreis misst die Luftlinie. Die Anreise kann länger sein. Standort und Eingaben bleiben in dieser Ansicht.</p>
    <label>Startpunkt<select id="social-start" value={locationAnchor} onChange={event=>{clearLocation();setLocationAnchor(event.target.value)}}>
     <option value="">Bitte auswählen</option>{socialFacilities.filter(entry=>entry.positionUrl).map(entry=><option key={entry.id} value={entry.id}>{entry.name}</option>)}
    </select></label>{' '}
    <button className="outline small" onClick={()=>{
     clearLocation();
     if(!navigator.geolocation){setLocationMessage('Standortzugriff ist in diesem Browser nicht verfügbar.');return}
     const request=locationRequest.current;
     navigator.geolocation.getCurrentPosition(position=>{
      if(request!==locationRequest.current)return;
      setStart({lat:position.coords.latitude,lon:position.coords.longitude});setLocationMessage('Aktueller Standort ausgewählt.');
     },()=>{if(request===locationRequest.current)setLocationMessage('Der Standort konnte nicht ermittelt werden. Bitte einen Startpunkt auswählen.')});
    }}>Aktuellen Standort verwenden</button>{' '}
    <button className="outline small" onClick={clearLocation}>Standort zurücksetzen</button>
    {locationMessage&&<p role="status">{locationMessage}</p>}
    <label>Umkreis<select value={filters.radius} onChange={event=>patch('radius',event.target.value)}>
     <option value="">Alle Entfernungen</option>{[1,2,5,10,20].map(km=><option key={km} value={km}>{km} km</option>)}
    </select></label>
    <dl>{socialAreas.map(area=><div key={area}><dt>{area}</dt><dd>{townsBySocialArea[area].join(', ')}</dd></div>)}</dl>
    <p><a href="https://sozialraum-bergedorf.de/sozialraeume/" target="_blank" rel="noopener noreferrer">Zuschnitt der fünf Netzwerk-Sozialräume</a></p>
   </details>
   </details>
   <p><button className="outline small" onClick={()=>{setFilters(initialFilters);setVisibleCategories(new Set(socialCategories));setStepFree(false);setOpenNow(false);clearLocation();setOnlySaved(false);setSort('name')}}>Filter zurücksetzen</button>{favorites.length>0&&<>{' '}<button className="outline small" onClick={clearFavorites}>Alle Favoriten auf diesem Gerät löschen</button></>}</p>
   <ul className="social-filter-chips" aria-label="Aktive Filter">
    {Object.entries(filters).filter(([,value])=>value).map(([key,value])=><li key={key}><button onClick={()=>patch(key as keyof typeof filters,'')} aria-label={value+' als Filter entfernen'}>{value}{key==='radius'?' km':''} ×</button></li>)}
    {stepFree&&<li><button onClick={()=>setStepFree(false)}>Stufenfreier Zugang ×</button></li>}
    {openNow&&<li><button onClick={()=>setOpenNow(false)}>Aktuell geöffnet ×</button></li>}
    {onlySaved&&<li><button onClick={()=>setOnlySaved(false)}>Nur Favoriten ×</button></li>}
    {socialCategories.filter(category=>!visibleCategories.has(category)).map(category=><li key={category}><button onClick={()=>toggleCategory(category)}>{category} wieder anzeigen ×</button></li>)}
    {origin&&<li><button onClick={()=>{setStart(null);setLocationAnchor('');setLocationMessage('');patch('radius','');setSort('name')}}>Startpunkt entfernen ×</button></li>}
   </ul>
   <div className="social-counts"><p role="status">{offers.length} {offers.length===1?'Angebot':'Angebote'}</p><p>{mapGroups.length} Kartenstandorte · {offers.length-mappedOffers} Angebote ohne Kartenposition</p></div>
   <div className="social-layout">
    <div className="social-map-column">
     <SocialMap offers={offers} visibleCategories={visibleCategories} onToggleCategory={toggleCategory} target={mapTarget} onSelect={setSelected} district={filters.district}/>
    </div>
    <div className="social-results">
     <h2 id="social-results-title" tabIndex={-1}>Ergebnisliste</h2>
     <div className="social-result-controls">
      <label>Gruppieren<select value={group} onChange={event=>setGroup(event.target.value)}><option value="none">Ohne Gruppen</option><option value="category">Nach Kategorie</option><option value="district">Nach Stadtteil</option></select></label>
      <label>Sortieren<select value={sort} onChange={event=>setSort(event.target.value)}><option value="name">Alphabetisch</option><option value="distance" disabled={!origin}>Entfernung</option></select></label>
      <label><input type="checkbox" checked={onlySaved} onChange={event=>setOnlySaved(event.target.checked)}/> Nur Favoriten</label>
      {!origin&&<button className="outline small" onClick={()=>{const details=document.querySelector<HTMLDetailsElement>('.social-more-filters');if(details)details.open=true;const start=document.getElementById('social-start');if(start){(start.closest('details') as HTMLDetailsElement).open=true;start.focus()}}}>Startpunkt für Entfernung wählen</button>}
     </div>
     {selected.length>0&&<p role="status">{selected.length} Angebote am ausgewählten Standort hervorgehoben. <button className="outline small" onClick={()=>document.getElementById('social-results-title')?.focus()}>Zur Liste</button></p>}
     {[...grouped].map(([label,entries])=>{
      const cards=entries.map(entry=>{
       const [site,...otherSites]=visitSites(entry);
       const position=mapLocationKey(site);
       const distance=visitDistance(entry);
       return <article className={'social-result-card'+(selected.includes(entry.id)?' social-result-card-selected':'')} key={entry.id}>
        <div className="social-badges"><span>{entry.category}</span>{entry.format&&<span>{entry.format}</span>}{!position&&<span>Ohne Kartenposition</span>}{entry.stepFree===true&&<span>Stufenfreier Zugang</span>}{entry.weeklyHours&&<span>{isOpenSocialOffer(entry)?'Jetzt geöffnet':'Außerhalb der Regelzeiten'}</span>}</div>
        <h3><a href={offerHref(entry.id)}>{entry.name}</a></h3>
        <p>{entry.description}</p>
        {entry.contactHint&&<p>{entry.contactHint}</p>}
        <dl>
         <dt>Besuchsort</dt><dd>{[site.district,site.address].filter(Boolean).join(' · ')||(entry.contactHint?'Kontakt ohne Kartenposition':'Kein bestätigter Besuchsort')}{Number.isFinite(distance)?' · '+distance.toLocaleString('de',{maximumFractionDigits:1})+' km Luftlinie':''}</dd>
         <dt>Telefon</dt><dd>{entry.phone?<a href={'tel:'+entry.phone.replace(/[^0-9+]/gu,'')}>{entry.phone}</a>:'Keine Angabe'}</dd>
         <dt>Öffnungszeiten</dt><dd>{entry.hours??'Keine Angabe'}</dd>
         <dt>Kosten und Anmeldung</dt><dd>Kosten: {entry.cost??'keine Angabe'} · Anmeldung: {entry.registration??'keine Angabe'}</dd>
         <dt>Barrierefreiheit</dt><dd>{entry.stepFree===true?'Stufenfreier Zugang bestätigt':entry.stepFree===false?'Kein bestätigter stufenfreier Zugang':'Keine Angabe'}</dd>
        </dl>
        <p>Quellenprüfung: {site.checkedOn?.split('-').reverse().join('.')??'Kein Einzeldatum dokumentiert'}</p>
        <div className="social-card-actions">
         <a href={offerHref(entry.id)}>Angebotsdetails</a>
         {position&&<button className="outline small" onClick={()=>showOnMap(entry.id,site.address)}>Auf der Karte zeigen</button>}
         {site.address&&<a href={transitDirections(site.routeDestination??site.address)??hvvJourneyPlanner} target="_blank" rel="noopener noreferrer">ÖPNV-Route planen</a>}
         <button className="outline small" aria-pressed={favorites.includes(entry.id)} aria-label={'Favorit: '+entry.name} onClick={()=>toggleFavorite(entry.id)}>{favorites.includes(entry.id)?'★ Favorit':'☆ Favorit'}</button>
         <button className="outline small" aria-expanded={shareId===entry.id} onClick={()=>setShareId(shareId===entry.id?'':entry.id)}>Teilen</button>
         <a href={reportHref(entry.name)}>Korrektur melden</a>
        </div>
        {otherSites.length>0&&<details><summary>Weitere Anlaufstellen ({otherSites.length})</summary><ul>{otherSites.map(other=><li key={other.id}>{other.name} · {other.address}{other.access&&' · '+other.access} {mapLocationKey(other)&&<button className="outline small" onClick={()=>showOnMap(entry.id,other.address)}>Auf der Karte zeigen</button>}<TransitLinks destination={other.routeDestination??other.address}/></li>)}</ul></details>}
        {shareId===entry.id&&<label>Angebotslink zum Kopieren<input readOnly value={shareUrl(shareCatalog.get(offerHref(entry.id))!)} onFocus={event=>event.target.select()}/></label>}
       </article>
      });
      return label?<details key={label} open><summary>{label} ({sorted.filter(item=>groupLabel(item)===label).length})</summary><div className="social-card-grid">{cards}</div></details>:<div key="alle" className="social-card-grid">{cards}</div>;
     })}
     {!offers.length&&<p>Für diese Auswahl sind in diesem Ausbaustand keine geprüften Angebote erfasst.</p>}
     {display.length<offers.length&&<button className="outline small" onClick={()=>setLimit(current=>current+20)}>Mehr anzeigen</button>}
     <p><a href="#sozialfilter" onClick={event=>{event.preventDefault();document.getElementById('sozialfilter')?.focus();document.getElementById('sozialfilter')?.scrollIntoView()}}>Zurück zu den Filtern</a></p>
    </div>
   </div>
   <p><a href="https://sozialraum-bergedorf.de/angebote/" target="_blank" rel="noopener noreferrer">Weitere Angebote bei Sozialraum Bergedorf</a></p>
  </>}
  <p><a href={'mailto:'+operator.email+'?subject='+encodeURIComponent('Hinweis zum Sozialverzeichnis'+(offer?.name||facility?.name?' – '+(offer?.name??facility?.name):''))}>Fehlendes Angebot oder Korrektur melden</a></p>
 </section>;
}

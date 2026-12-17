'use client';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {useMapPrivacy} from './map-privacy-dialog';
import {historyMapConsent} from '../lib/history-map-session.mjs';
import {historicalPlaces,historicalMedia,publishableMedia,historicalPlaceHref,historicalMapHref} from '../lib/loneliness-local.mjs';
import {historicalDirectoryEntries,historicalDirectoryNumber,historicalLocationCategory,historicalResearchNeeds,historicalStreet,historicalDirectoryStats,filterHistoricalDirectory,locationCategoryLabels} from '../lib/historical-directory.mjs';
import {historicalLocationPoints as points} from '../lib/historical-map-points.mjs';
import {mapInteractionOptions,districtOverview} from '../lib/map-constraints.mjs';
import {districtBounds} from '../lib/directory-map.mjs';
import {clusterPoints} from '../lib/map-clusters.mjs';
import {createMapViewport,resizeMapViewport} from '../lib/map-viewport.mjs';
import './historical-encounters-map.css';

type Point=typeof points[number];
const needsOptions=[['street','Fehlender Straßenname'],['address','Fehlende Anschrift'],['house-number','Fehlende Hausnummer'],['position','Unklare Gebäudeposition'],['historic-name','Zusätzlicher historischer Name'],['alternate-name','Frühere oder spätere Bezeichnung'],['operator','Unbekannter Betreiber'],['opening-year','Unbekanntes Eröffnungsjahr'],['closing-year','Unbekanntes Schließungsjahr'],['operator-change','Unbekannte Betreiberwechsel'],['period','Unbekannter Betriebszeitraum'],['type','Unklare Art der Einrichtung'],['events','Unbekannte Veranstaltungen'],['photos','Fehlende historische Fotos'],['documents','Fehlende historische Dokumente'],['social-meaning','Unklare gesellschaftliche Bedeutung'],['conflict','Widersprüchliche Angaben']];
const allDistricts=[...new Set(historicalPlaces.map((p:any)=>p.district))].sort((a,b)=>a.localeCompare(b,'de'));
const allKinds=[...new Set(historicalPlaces.map((p:any)=>p.kind))].sort((a,b)=>a.localeCompare(b,'de'));
const allStreets=[...new Set(historicalPlaces.map((p:any)=>historicalStreet(p)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));
const exteriorPhotoIds = ['B003','B051','B057','B072','B086'];
const exteriorPhotos = new Map(
  publishableMedia(historicalMedia.filter(media => exteriorPhotoIds.includes(media.id)))
    .flatMap(media => media.siteIds.map(id => [id,media] as const))
);
const mapPoints = points.filter(point => point.landmark || point.precision === 'documented' ||
  point.precision === 'address' || point.precision === 'witness' || (point.precision === 'approximate' && point.radius > 0));
const mappedIds = new Set(mapPoints.filter(point => !point.landmark).map(point => point.id));
const namesFromZoom = 16;
const photosFromZoom = 18;

const shortNames: Record<string,string> = {
  'holsteinischer-hof':'Holsteinischer Hof', sonne:'Zur Sonne',
  eckermann:'Ballhaus Eckermann', spectrum:'Spectrum', 'die-13':'Die 13',
  anker:'Zum Anker', kogge:'Kogge / Hiev-In', 'engel-alt':'Engel', belami:'BeLaMi',
  suhrhof13:'Zum Treppchen', garbers:'Garbers', loma:'Loma', schuetzenhof:'Schützenhof',
  'furtweg-kneipen':'Kneipen am Furtweg', 'buch-bahnhof':'Bücher-/Comictauschladen',
  'bahnhof-friseur':'Friseur', 'bahnhof-drogerie':'Drogerie / Parfümerie', 'bahnhof-hydro':'Hydrokultur',
  'bahnhof-lebensmittel':'Lebensmittelladen', 'bahnhof-schlachter':'Schlachter',
  'bahnhof-spielwaren':'Spielwarenladen', 'bahnhof-spielsalon':'Spielsalon',
  'bahnhof-angeln':'Angelgeschäft', 'bahnhof-weitere-eisdiele':'Eisdiele am Bahnhof',
  'burgdorf-alt':'Spielwaren Burgdorf', 'napoli-sachsentor':'Napoli (Sachsentor)',
  'napoli-lohbruegge':'Napoli (Lohbrügge)', 'restaurant-billthal':'Billthal',
  marienburg:'Marienburg', 'stadt-luebeck':'Stadt Lübeck', 'stadt-schleswig':'Stadt Schleswig',
  gewerkschaftshaus:'Gewerkschaftshaus', 'frische-quelle':'Zur frischen Quelle', eldorado:'Eldorado',
  'nyx-sander-strasse':'Galerie Nyx', 'boberger-dorfkrug':'Boberger Dorfkrug',
  'zum-glueckshaus':'Zum Glückshaus', 'bei-alex':'Alex Treff 90',
  'weinstube-90-bacchus':'Weinstube 90 / Bacchus', 'tante-emma-nagel':'Tante-Emma-Laden Nagel',
  'stadt-hamburg':'Stadt Hamburg', 'indianapolis-roller-park':'Indianapolis',
  'ballerbude-ewald':'Ballerbude', 'meta-otto':'Meta Otto', 'gaststaette-ebert':'Ebert',
  'sander-dickkopp':'Sander Dickkopp', 'goldener-anker':'Goldener Anker'
};

function layoutLabels(map: any, markers: any[]) {
  const view = map.getContainer().getBoundingClientRect();
  const intersects = (a: DOMRect,b: DOMRect) =>
    a.left < b.right+3 && a.right+3 > b.left && a.top < b.bottom+3 && a.bottom+3 > b.top;
  const occupied: DOMRect[] = markers.map(marker => marker.getElement().getBoundingClientRect())
    .filter(rect => rect.right>view.left && rect.left<view.right && rect.bottom>view.top && rect.top<view.bottom);
  for (const marker of markers) {
    const tooltip = marker.getTooltip();
    const label = tooltip?.getElement();
    if (!label) continue;
    const icon = marker.getElement().getBoundingClientRect();
    label.style.visibility = 'hidden';
    if (icon.right<view.left || icon.left>view.right || icon.bottom<view.top || icon.top>view.bottom) continue;
    for (const [direction,offset] of [['right',[17,0]],['left',[-17,0]],['top',[0,-17]],['bottom',[0,17]]] as const) {
      tooltip.options.direction = direction;
      tooltip.options.offset = offset;
      tooltip.update();
      const bounds = label.getBoundingClientRect();
      if (bounds.left<view.left+4 || bounds.right>view.right-4 ||
          bounds.top<view.top+4 || bounds.bottom>view.bottom-4 ||
          occupied.some(rect => intersects(bounds,rect))) continue;
      label.style.visibility = '';
      occupied.push(bounds);
      break;
    }
  }
}

function detailText(tag: string, value: string) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}
function detailLink(href: string, text: string, external = true) {
  const link = document.createElement('a');
  link.href = href;
  link.textContent = text;
  if (external) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  return link;
}
function locationDetails(entries: Point[], places: Map<string, (typeof historicalPlaces)[number]>) {
  const list = document.createElement('div');
  list.className = 'historic-map-detail-content';
  for (const point of entries) {
    const row = document.createElement('section');
    if (point.landmark) {
      row.append(detailText('h4',point.name),detailText('p',point.basis+' · Orientierungspunkt, kein historischer Betriebsnachweis'));
      if (point.source) row.append(detailLink(point.source,'Quelle öffnen ↗'));
      list.append(row);
      continue;
    }
    const place = places.get(point.id);
    if (!place) continue;
    const category = point.precision === 'approximate' ? 'approximate' : historicalLocationCategory(place);
    row.append(
      detailText('h4','Nr. '+historicalDirectoryNumber(place.id)+' · '+place.name),
      detailText('p',place.address+' · '+place.kind+' · '+place.district),
      detailText('p',locationCategoryLabels[category].label+'. '+point.basis+' Historische Gebäudefläche und früherer Eingang können davon abweichen.')
    );
    if (place.aliases?.length) row.append(detailText('p','Weitere Namen: '+place.aliases.join(', ')));
    for (const phase of place.phases ?? []) {
      row.append(detailText('h5',phase.name+' · '+phase.period),detailText('p',phase.statement));
    }
    if (point.referenceAddress) row.append(detailText('p','Heutiger Adressbezug: '+point.referenceAddress));
    const source = point.source || point.osm;
    if (source) row.append(detailLink(source,'Geografische Quelle öffnen ↗'));
    if (point.historicalSource) row.append(detailLink(point.historicalSource,'Historischen Standortbeleg öffnen ↗'));
    const questions = historicalResearchNeeds(place).filter((need:any)=>['street','address','house-number','position','conflict'].includes(need.id));
    if (questions.length) row.append(detailText('p','Noch offen: '+questions.map((need:any)=>need.question).join(' ')));
    const photo = exteriorPhotos.get(place.id);
    if (photo) row.append(exteriorFigure(photo));
    row.append(detailLink(historicalPlaceHref(place.id),'Standortgeschichte, Quellen und offene Fragen öffnen →',false));
    list.append(row);
  }
  return list;
}

const mapIcon = (L:any,place:any,approximate:boolean) => {
  const category = approximate ? 'approximate' : historicalLocationCategory(place);
  return L.divIcon({
    className:'historic-locator-pin historic-locator-'+category,
    html:`<span aria-hidden="true">${locationCategoryLabels[category].symbol}</span>`,
    iconSize:[36,36],iconAnchor:[18,18]
  });
};
function exteriorFigure(media: (typeof historicalMedia)[number]) {
  const figure = document.createElement('figure');
  const img = document.createElement('img');
  const caption = document.createElement('figcaption');
  img.src = media.variants[0].thumbnail;
  img.alt = media.alt;
  img.loading = 'lazy';
  caption.textContent = media.title+' · '+media.evidence+' · '+media.credit+' · '+(media.variants[0].provenance.originNote ?? 'Ursprüngliche Quelle und Urheber bislang nicht zugeordnet.');
  const source = document.createElement('a');
  source.href = media.sourceUrl;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = 'Bildquelle ↗';
  figure.className = 'historic-map-exterior';
  figure.append(img,caption,source);
  return figure;
}
function DirectDirectoryLinks(){return <nav className="historic-map-quick-access" aria-label="Direkte Ansichten des historischen Verzeichnisses"><a className="outline" href={historicalMapHref()}>Historische Karte öffnen</a><a href="#einsamkeit/stadtteile/t10-6">Vollständiges Verzeichnis</a><a href="#einsamkeit/stadtteile/t10-6?filter=location-questions">Orte mit offenen Standortfragen</a><a href="#einsamkeit/stadtteile/t10-6?filter=missing-house-number">Orte ohne bekannte Hausnummer</a><a href="#einsamkeit/stadtteile/t10-6?filter=other-research">Orte mit sonstigem Recherchebedarf</a></nav>}
function CategoryLegend(){
 const stats=historicalDirectoryStats();
 return <section className="historic-location-legend" aria-labelledby="historic-location-legend-heading">
  <h3 id="historic-location-legend-heading">Was zeigen Zeichen und Farben?</h3>
  <ul>{Object.entries(locationCategoryLabels).map(([id,item]:any)=><li key={id}><span className={'historic-location-symbol historic-symbol-'+id} aria-hidden="true">{item.symbol}</span><span><strong>{item.label} ({stats.counts[id]})</strong><br/>{item.description}</span></li>)}</ul>
  <div className="historic-radius-legend">
   <span className="historic-radius-sample" aria-hidden="true"/>
   <p><strong>Gestrichelter orangefarbener Kreis – ungefährer Suchbereich.</strong> Der Mittelpunkt ist ein Anhaltspunkt, etwa eine heutige Adresse oder ein Orientierungspunkt. Die unterschiedlich großen Radien sind im Standortdatensatz hinterlegte Schätzwerte in Metern. Sie dienen der Darstellung des ungefähren Umfelds. Mittelpunkt und Kreisgrenze geben weder eine historisch gesicherte Gebäudeposition noch eine nachgewiesene Entfernung an.</p>
  </div>
  <p>Die Zahlen in der Legende beziehen sich auf das gesamte Verzeichnis. Auf der Karte sind {stats.landmarks} zusätzliche Orientierungspunkte separat ausgewiesen.</p>
 </section>;
}
function PlaceRows({rows}:{rows:any[]}){return <ol className="historic-numbered-list">{rows.map((p:any)=>{const category=historicalLocationCategory(p),status=locationCategoryLabels[category],needs=historicalResearchNeeds(p);return <li key={p.id} value={Number(historicalDirectoryNumber(p.id))}><article><div className="historic-place-row-heading"><span className={'historic-location-symbol historic-symbol-'+category} aria-label={status.label}>{status.symbol}</span><strong>Nr. {historicalDirectoryNumber(p.id)}</strong><a href={historicalPlaceHref(p.id)}>{p.name}</a><span className="historic-row-status">{status.label}</span></div><p>{p.address} · {p.kind} · {p.district}</p>{needs.length>0&&<p><strong>Gesucht:</strong> {needs.map((n:any)=>n.label).join(' · ')}</p>}<a href={historicalPlaceHref(p.id)}>Einzelartikel und Quellen öffnen →</a></article></li>})}</ol>}

export function HistoricalEncountersMap({selectedId=''}:{selectedId?:string}){
 const panel=useRef<HTMLElement>(null),panelContent=useRef<HTMLDivElement>(null),panelHeading=useRef<HTMLHeadingElement>(null),detailTrigger=useRef<HTMLElement>(null);
 const root=useRef<HTMLDivElement>(null),paintRef=useRef<()=>void>(()=>{}),latest=useRef<any>({selectedId,query:'',district:'',street:'',kind:'',accuracy:'',needs:[]});
 const [query,setQuery]=useState(''),[district,setDistrict]=useState(''),[street,setStreet]=useState(''),[kind,setKind]=useState(''),[accuracy,setAccuracy]=useState(''),[needs,setNeeds]=useState<string[]>([]),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 latest.current={selectedId,query,district,street,kind,accuracy,needs};
 const consent=useSyncExternalStore(historyMapConsent.subscribe,historyMapConsent.get,()=>false),privacy=useMapPrivacy('openfreemap',()=>historyMapConsent.set(true));
 const filtered=filterHistoricalDirectory({query,district,street,kind,accuracy,needs});
 function closeDetails(restoreFocus: boolean) {
  if (panel.current) panel.current.hidden = true;
  panelContent.current?.replaceChildren();
  if (restoreFocus) (detailTrigger.current?.isConnected ? detailTrigger.current : root.current)?.focus();
  detailTrigger.current = null;
 }
 useEffect(() => {
  let live = true, map: any, observer: ResizeObserver;
  if (!consent || !root.current) return;
  import('leaflet').then(async L => {
   if (!live || !root.current) return;
   map = L.map(root.current,{...mapInteractionOptions,maxZoom:20,keyboard:true,fadeAnimation:false});
   const viewport = createMapViewport(map,20);
   const size = map.getSize(), overview = districtOverview(districtBounds,size.x,size.y);
   map.setView([overview.lat,overview.lon],overview.zoom,{animate:false});
   viewport.apply();
   const tiles = await import('../lib/history-tiles.mjs');
   if (!live) return;
   tiles.historyTiles(L,(message:string)=>live&&setError(message),{extendedPlaces:false,baseUrl:import.meta.env.BASE_URL}).addTo(map);
   const group = L.layerGroup().addTo(map);
   const places = new Map(historicalPlaces.map(place => [place.id,place]));
   let markers: any[] = [];
   const positionLabels = () => layoutLabels(map, markers);
   function paint() {
    group.clearLayers();
    markers = [];
    const state = latest.current, zoom = map.getZoom();
    const selectedIds = new Set(filterHistoricalDirectory(state).map((place:any) => place.id));
    const rows = mapPoints.filter(point => point.landmark || selectedIds.has(point.id));
    const shadedAreas = new Set<string>();
    for (const point of rows) {
     const key = [point.lat,point.lon,point.radius].join(':');
     if (!point.radius || shadedAreas.has(key)) continue;
     shadedAreas.add(key);
     L.circle([point.lat,point.lon],{radius:point.radius,color:'#b75312',weight:2,dashArray:'5 4',fillOpacity:.13,interactive:false}).addTo(group);
    }
    const groups = clusterPoints(rows.filter(point => !point.landmark), (point:Point) => map.project([point.lat,point.lon],zoom), 38);
    const landmarks = rows.filter(point => point.landmark).map(point => ({entries:[point], lat:point.lat, lon:point.lon}));
    for (const cluster of [...groups,...landmarks]) {
     const single = cluster.entries.length === 1 ? cluster.entries[0] : null;
     const place = single && !single.landmark ? places.get(single.id) : null;
     const accessibleName = place?.name ?? single?.name ?? `${cluster.entries.length} Kartenbezüge in dieser Nähe`;
     const icon = place ? mapIcon(L,place,single?.precision==='approximate') : L.divIcon({
      className:single?.landmark?'historical-encounters-pin landmark':'historic-locator-cluster',
      html:single?'◆':String(cluster.entries.length),iconSize:single?[24,24]:[44,42],iconAnchor:single?[12,12]:[22,21]
     });
     const marker = L.marker([cluster.lat,cluster.lon],{keyboard:true,icon,zIndexOffset:single?.landmark?-500:0}).addTo(group);
     const markerElement = marker.getElement();
     markerElement.setAttribute('aria-label',accessibleName);
     markerElement.addEventListener('keydown', (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopPropagation();
      marker.fire('click');
     });
     if (place && zoom >= namesFromZoom) {
      const label = document.createElement('span');
      label.className = 'historic-label-content';
      label.append(detailText('span',shortNames[place.id] ?? place.name));
      const photo = zoom >= photosFromZoom ? exteriorPhotos.get(place.id) : undefined;
      if (photo) {
       const image = document.createElement('img');
       image.src = photo.variants[0].thumbnail;
       image.alt = '';
       image.loading = 'lazy';
       label.append(image);
      }
      marker.bindTooltip(label,{permanent:true,direction:'right',offset:[17,0],className:'historic-place-name',opacity:1});
     }
     marker.on('click', () => {
      if (!panel.current || !panelContent.current) return;
      detailTrigger.current = marker.getElement();
      panelContent.current.replaceChildren(locationDetails(cluster.entries,places));
      panel.current.hidden = false;
      panelHeading.current?.focus();
     });
     if (single?.id === state.selectedId) markers.unshift(marker);
     else markers.push(marker);
    }
    positionLabels();
   }
   paintRef.current = paint;
   paint();
   map.on('zoomend resize',paint);
   map.on('moveend',positionLabels);
   const point = mapPoints.find(point => point.id === latest.current.selectedId);
   if (point) map.setView([point.lat,point.lon],namesFromZoom,{animate:false});
   observer = new ResizeObserver(() => resizeMapViewport(map,viewport));
   observer.observe(root.current);
  }).catch(()=>live&&setError('Die historische Karte konnte nicht geladen werden. Die nummerierte Ortsliste bleibt verfügbar.'));
  return () => {
   live = false;
   observer?.disconnect();
   closeDetails(false);
   paintRef.current = () => {};
   if (map) { map.off(); map.remove(); }
  };
 },[consent,retry]);
 useEffect(()=>{closeDetails(false);paintRef.current()},[query,district,street,kind,accuracy,needs,selectedId]);
 const locations=historicalDirectoryStats(),mappedVisible=filtered.filter((p:any)=>mappedIds.has(p.id));
 return <section className="historic-map-shell" aria-labelledby="historical-map-heading"><h2 id="historical-map-heading">Historische Karte – ehemalige Begegnungsorte in Bergedorf</h2><p>Die Karte und das Verzeichnis zeigen, was zu den historischen Standorten bekannt ist und an welchen Stellen Angaben fehlen. Die historischen Einrichtungen werden nicht als heutige Betriebe dargestellt.</p><p className="historic-map-base-note"><strong>Die Kartenansicht zeigt die heutige OpenStreetMap-Grundlage.</strong> Grüne und blaue Zeichen stehen für belegte Standorte oder heutige Adressbezüge. Gestrichelte orange Flächen zeigen ungefähre Bereiche. Straßenhinweise, unbestätigte Anschriften und widersprüchliche Angaben stehen im Verzeichnis.</p><DirectDirectoryLinks/><section className="historic-directory-statistics" aria-label="Automatische Übersicht über den Datenbestand"><h3>Historische Übersicht</h3><ul><li>{locations.total} historische Ortsdatensätze insgesamt</li><li>{mappedIds.size} Orte mit Standort oder ungefährem Bereich auf der Karte</li><li>{locations.total-mappedIds.size} Orte mit Standortangaben ausschließlich im Verzeichnis oder ohne bekannte Lage</li></ul><p>Standortkategorien: {locations.counts.documented} gut belegt · {locations.counts.address} Anschrift bekannt · {locations.counts.street} Straße bekannt · {locations.counts.witness} durch Zeitzeugenaussage bestätigt · {locations.counts.approximate} ungefährer Bereich · {locations.counts.conflicting} widersprüchlich · {locations.counts.unknown} unbekannt</p></section><div className="historic-map-filters"><label>Name, Verzeichnisnummer, Straße, Ortstyp oder Zeitraum suchen<input type="search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={200} placeholder="Zum Beispiel Destille oder Rappoltweg"/></label><label>Stadtteil oder Gebiet<select value={district} onChange={e=>setDistrict(e.target.value)}><option value="">Alle Gebiete</option>{allDistricts.map(d=><option key={d} value={d}>{d}</option>)}</select></label><label>Straße<select value={street} onChange={e=>setStreet(e.target.value)}><option value="">Alle Straßenangaben</option>{allStreets.map(s=><option key={s}>{s}</option>)}</select></label><label>Ortstyp<select value={kind} onChange={e=>setKind(e.target.value)}><option value="">Alle Ortstypen</option>{allKinds.map(k=><option key={k}>{k}</option>)}</select></label><label>Standortgenauigkeit<select value={accuracy} onChange={e=>setAccuracy(e.target.value)}><option value="">Alle Genauigkeitsstufen</option>{Object.entries(locationCategoryLabels).map(([id,item]:any)=><option key={id} value={id}>{item.label}</option>)}</select></label><fieldset className="historic-need-filters"><legend>Recherchebedarf filtern</legend><div className="historic-need-options">{needsOptions.map(([id,label])=><label key={id}><input type="checkbox" checked={needs.includes(id)} onChange={e=>setNeeds(prev=>e.target.checked?[...prev,id]:prev.filter(x=>x!==id))}/><span>{label}</span></label>)}</div><div className="historic-need-footer"><span aria-live="polite">{needs.length} Filter ausgewählt</span><button type="button" className="outline small" onClick={()=>{setQuery('');setDistrict('');setStreet('');setKind('');setAccuracy('');setNeeds([])}}>Filter zurücksetzen</button></div></fieldset></div><p role="status">{filtered.length} nummerierte Datensätze passen. {mappedVisible.length} davon sind mit Standort oder ungefährem Bereich auf der Karte dargestellt.</p>{error&&<p role="status">{error}</p>}<div id="historical-encounters-map-direct-target" className="historic-map-controls">{consent?<button type="button" className="text-button" onClick={()=>historyMapConsent.set(false)}>Karte entladen</button>:<button type="button" className="outline" onClick={e=>privacy.ask(e)}>Historische Karte laden</button>}<button type="button" className="outline" disabled={!consent} onClick={()=>setRetry(v=>v+1)}>Karte neu laden</button><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">Kartendaten: © OpenStreetMap-Mitwirkende ↗</a><a href="https://suche.transparenz.hamburg.de/dataset/zentraler-adressservice-hamburg6" target="_blank" rel="noopener noreferrer">Adressdaten: Freie und Hansestadt Hamburg, LGV · Datenlizenz Deutschland – Namensnennung 2.0 ↗</a></div><div className="historical-encounters-map" ref={root} tabIndex={0} role="application" aria-label="Interaktive Karte historischer Begegnungsorte und ungefährer Bereiche"/><section ref={panel} hidden className="historic-map-details" aria-labelledby="historic-details-heading" onKeyDown={event=>{if(event.key==='Escape')closeDetails(true)}}>
  <header><h3 id="historic-details-heading" ref={panelHeading} tabIndex={-1}>Standortinformationen</h3><button type="button" className="outline small" onClick={()=>closeDetails(true)}>Schließen</button></header>
  <div ref={panelContent}/>
 </section><CategoryLegend/>{selectedId&&!mappedIds.has(selectedId)&&<p>Für den verlinkten Ort ist kein Standort oder Bereich auf der Karte dargestellt. <a href={historicalPlaceHref(selectedId)}>Standortangaben im Einzelartikel ansehen</a></p>}<p>Kartenpunkte lassen sich mit Maus, Berührung und Tastatur öffnen. Beim Hineinzoomen erscheinen die Kurznamen und, falls vorhanden, ein historisches Außenfoto. Standortinformationen öffnen sich unterhalb der Karte.</p>{privacy.dialog}</section>
}

export function HistoricalCollectionMapView({selectedId=''}:{selectedId?:string}){
 const [preset,setPreset]=useState(''),all=historicalDirectoryEntries;
 useEffect(()=>{const read=()=>setPreset(new URLSearchParams(location.hash.split('?')[1]||'').get('filter')||'');read();window.addEventListener('hashchange',read);return()=>window.removeEventListener('hashchange',read)},[]);
 let rows=all;
 if(preset==='location-questions')rows=all.filter((p:any)=>historicalLocationCategory(p)!=='documented');
 if(preset==='missing-house-number')rows=all.filter((p:any)=>historicalResearchNeeds(p).some((n:any)=>n.id==='house-number'));
 if(preset==='other-research')rows=all.filter((p:any)=>historicalResearchNeeds(p).some((n:any)=>!['house-number','position','street'].includes(n.id)));
 if(preset==='')rows=[];
 const title=preset==='location-questions'?'Orte mit offenen Standortfragen':preset==='missing-house-number'?'Orte ohne bekannte Hausnummer':preset==='other-research'?'Orte mit sonstigem Recherchebedarf':'Standorte ohne genaue Kartenposition';
 const unknown=historicalDirectoryEntries.filter((p:any)=>!mappedIds.has(p.id));
 return <section className="historic-collection historic-collection-map-view"><nav className="historic-view-tabs" aria-label="Historisches Verzeichnis: Ansichten"><a href={historicalMapHref()} aria-current="page">Historische Karte</a><a href={historicalMapHref().replace('?ansicht=karte','')}>Vollständiges Verzeichnis</a></nav><HistoricalEncountersMap selectedId={selectedId}/><section className="historic-unlocated" aria-labelledby="historic-unlocated-heading"><h2 id="historic-unlocated-heading">{title} ({preset?rows.length:unknown.length})</h2><p>Die Liste ist alphabetisch sortiert. Ihre Nummer bleibt innerhalb dieser Ansicht dieselbe wie im vollständigen Verzeichnis. Ein Straßen- oder Bereichshinweis ist keine genaue Gebäudeposition.</p><PlaceRows rows={preset?rows:unknown}/><p><a href={historicalMapHref().replace('?ansicht=karte','')}>Alle {historicalPlaces.length} nummerierten historischen Ortsdatensätze im Verzeichnis ansehen</a></p></section></section>
}

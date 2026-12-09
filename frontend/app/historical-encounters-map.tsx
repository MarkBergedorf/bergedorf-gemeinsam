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
  point.precision === 'address' || (point.precision === 'approximate' && point.radius > 0));
const mappedIds = new Set(mapPoints.filter(point => !point.landmark).map(point => point.id));
const namesFromZoom = 16;
const photosFromZoom = 18;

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
  caption.textContent = media.title+' · '+media.evidence+' · '+media.credit;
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
  <p>Die Zahlen in der Legende beziehen sich auf das gesamte Verzeichnis. Auf der Karte sind {stats.landmarks} zusätzliche Orientierungspunkte separat ausgewiesen.</p>
 </section>;
}
function PlaceRows({rows}:{rows:any[]}){return <ol className="historic-numbered-list">{rows.map((p:any)=>{const category=historicalLocationCategory(p),status=locationCategoryLabels[category],needs=historicalResearchNeeds(p);return <li key={p.id} value={Number(historicalDirectoryNumber(p.id))}><article><div className="historic-place-row-heading"><span className={'historic-location-symbol historic-symbol-'+category} aria-label={status.label}>{status.symbol}</span><strong>Nr. {historicalDirectoryNumber(p.id)}</strong><a href={historicalPlaceHref(p.id)}>{p.name}</a><span className="historic-row-status">{status.label}</span></div><p>{p.address} · {p.kind} · {p.district}</p>{needs.length>0&&<p><strong>Gesucht:</strong> {needs.map((n:any)=>n.label).join(' · ')}</p>}<a href={historicalPlaceHref(p.id)}>Einzelartikel und Quellen öffnen →</a></article></li>})}</ol>}

export function HistoricalEncountersMap({selectedId=''}:{selectedId?:string}){
 const root=useRef<HTMLDivElement>(null),paintRef=useRef<()=>void>(()=>{}),latest=useRef<any>({selectedId,query:'',district:'',street:'',kind:'',accuracy:'',needs:[]});
 const [query,setQuery]=useState(''),[district,setDistrict]=useState(''),[street,setStreet]=useState(''),[kind,setKind]=useState(''),[accuracy,setAccuracy]=useState(''),[needs,setNeeds]=useState<string[]>([]),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 latest.current={selectedId,query,district,street,kind,accuracy,needs};
 const consent=useSyncExternalStore(historyMapConsent.subscribe,historyMapConsent.get,()=>false),privacy=useMapPrivacy('openfreemap',()=>historyMapConsent.set(true));
 const filtered=filterHistoricalDirectory({query,district,street,kind,accuracy,needs});
 useEffect(()=>{let live=true,map:any,observer:any;if(!consent||!root.current)return;
  import('leaflet').then(async L=>{if(!live||!root.current)return;map=L.map(root.current,{...mapInteractionOptions,maxZoom:20,keyboard:true,fadeAnimation:false});const viewport=createMapViewport(map,20),size=map.getSize(),overview=districtOverview(districtBounds,size.x,size.y);map.setView([overview.lat,overview.lon],overview.zoom,{animate:false});viewport.apply();
   const tiles=await import('../lib/history-tiles.mjs');if(!live)return;tiles.historyTiles(L,(message:string)=>live&&setError(message),{extendedPlaces:false,baseUrl:import.meta.env.BASE_URL}).addTo(map);const group=L.layerGroup().addTo(map);function paint(){group.clearLayers();const state=latest.current,selected=filterHistoricalDirectory(state),selectedIds=new Set(selected.map((p:any)=>p.id)),byId=new Map(historicalPlaces.map((p:any)=>[p.id,p]));const rows=(mapPoints as Point[]).filter(p=>{if(p.landmark)return true;return selectedIds.has(p.id)});const projected=(p:any)=>map.project([p.lat,p.lon],map.getZoom());
    const shadedAreas=new Set<string>();
    for(const p of rows){const key=[p.lat,p.lon,p.radius].join(':');if(!p.radius||shadedAreas.has(key))continue;shadedAreas.add(key);L.circle([p.lat,p.lon],{radius:p.radius,color:'#b75312',weight:2,dashArray:'5 4',fillOpacity:.13,interactive:false}).addTo(group)}
    for(const cluster of clusterPoints(rows,projected,38)){const list=document.createElement('div');list.className='historic-map-popup';const tip=document.createElement('div');tip.className='historic-map-tooltip';for(const p of cluster.entries){if(p.landmark){const row=document.createElement('section'),title=document.createElement('strong'),note=document.createElement('p'),a=document.createElement('a');title.textContent=p.name;note.textContent=p.basis+' · Orientierungspunkt, kein historischer Betriebsnachweis';a.href=p.source;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Quelle öffnen ↗';row.append(title,note,a);list.append(row);continue}const item=byId.get(p.id) as any;if(!item)continue;const row=document.createElement('section'),title=document.createElement('strong'),detail=document.createElement('p'),basis=document.createElement('small'),a=document.createElement('a'),status=locationCategoryLabels[historicalLocationCategory(item)];title.textContent='Nr. '+historicalDirectoryNumber(item.id)+' · '+item.name;detail.textContent=item.address+' · '+item.kind+' · '+item.district;basis.textContent=(p.precision==='approximate'?locationCategoryLabels.approximate.label:status.label)+'. '+p.basis+' Historische Gebäudefläche und früherer Eingang können davon abweichen.';a.href=historicalPlaceHref(item.id);a.textContent='Standortgeschichte, Quellen und offene Fragen öffnen →';row.append(title,detail,basis,a);const temporal=document.createElement('p');temporal.textContent=[(item.aliases||[]).length?'Weitere Namen: '+item.aliases.join(', '):'',...new Set((item.phases||[]).map((phase:any)=>phase.period))].filter(Boolean).join(' · ');if(temporal.textContent)row.insertBefore(temporal,a);if(p.referenceAddress){const ref=document.createElement('p');ref.textContent='Heutiger Adressbezug: '+p.referenceAddress;row.insertBefore(ref,a)}const sourceUrl=p.source||p.osm;if(sourceUrl){const geoSource=document.createElement('a');geoSource.href=sourceUrl;geoSource.target='_blank';geoSource.rel='noopener noreferrer';geoSource.textContent='Geografische Quelle öffnen ↗';row.insertBefore(geoSource,a)}if(p.historicalSource){const historical=document.createElement('a');historical.href=p.historicalSource;historical.target='_blank';historical.rel='noopener noreferrer';historical.textContent='Historischen Standortbeleg öffnen ↗';row.insertBefore(historical,a)}const questions=historicalResearchNeeds(item).filter((need:any)=>['street','address','house-number','position','conflict'].includes(need.id));if(questions.length){const open=document.createElement('p');open.textContent='Noch offen: '+questions.map((n:any)=>n.question).join(' ');row.insertBefore(open,a)}const photo=exteriorPhotos.get(item.id);if(cluster.entries.length===1&&map.getZoom()>=photosFromZoom&&photo)row.insertBefore(exteriorFigure(photo),a);list.append(row);}const label=cluster.entries.length===1?cluster.entries.map((p:any)=>p.landmark?p.name:(byId.get(p.id) as any)?.name).filter(Boolean).join(''):`${cluster.entries.length} Kartenbezüge in dieser Nähe`;if(cluster.entries.length>1){const heading=document.createElement('p');heading.textContent=label;list.prepend(heading);const summary=document.createElement('strong'),count=document.createElement('span');summary.textContent=label;count.textContent='Marker anklicken, um die nummerierten Einträge zu öffnen';tip.append(summary,count)}const single=cluster.entries.length===1?cluster.entries[0]:null,singlePlace=single&&!single.landmark?byId.get(single.id) as any:null,icon=singlePlace?mapIcon(L,singlePlace,single?.precision==='approximate'):L.divIcon({className:single?.landmark?'historical-encounters-pin landmark':'historic-locator-cluster',html:cluster.entries.length>1?String(cluster.entries.length):single?.landmark?'◆':'?',iconSize:[44,42],iconAnchor:[22,21]});const selectedCluster=cluster.entries.some((p:any)=>p.id===state.selectedId);const marker=L.marker([cluster.lat,cluster.lon],{title:label,alt:label,keyboard:true,icon});if(singlePlace&&map.getZoom()>=namesFromZoom){
     const name=document.createElement('span');
     name.textContent=singlePlace.name+(single?.precision==='approximate'?' · ungefährer Bereich':'');
     if(map.getZoom()>=photosFromZoom&&exteriorPhotos.has(singlePlace.id)){
      const photo=document.createElement('small');photo.textContent='Außenfoto im Kartenpunkt';name.append(photo);
     }
     marker.bindTooltip(name,{permanent:true,direction:'top',offset:[0,-19],className:'historic-place-name',opacity:1});
    }else if(!single)marker.bindTooltip(tip,{direction:'auto',sticky:true,opacity:.96});marker.bindPopup(list,{maxWidth:360,maxHeight:Math.max(140,Math.min(Math.round(window.innerHeight*.42),Math.round(map.getSize().y*.35))),autoPan:!selectedCluster,autoPanPadding:[24,24]});marker.addTo(group);marker.getElement()?.setAttribute('aria-label',label);if(selectedCluster)marker.openPopup()}
   }
   paintRef.current=paint;paint();map.on('zoomend resize',paint);if(latest.current.selectedId){const point=mapPoints.find(p=>p.id===latest.current.selectedId);if(point)map.setView([point.lat,point.lon],namesFromZoom,{animate:false})}observer=new ResizeObserver(()=>resizeMapViewport(map,viewport));observer.observe(root.current);
  }).catch(()=>live&&setError('Die historische Karte konnte nicht geladen werden. Die nummerierte Ortsliste bleibt verfügbar.'));
  return()=>{live=false;observer?.disconnect();if(map){map.off();map.remove()}};
 },[consent,retry]);
 useEffect(()=>{paintRef.current()},[query,district,street,kind,accuracy,needs,selectedId]);
 const locations=historicalDirectoryStats(),mappedVisible=filtered.filter((p:any)=>mappedIds.has(p.id));
 return <section className="historic-map-shell" aria-labelledby="historical-map-heading"><h2 id="historical-map-heading">Historische Karte – ehemalige Begegnungsorte in Bergedorf</h2><p>Die Karte und das Verzeichnis zeigen, was zu den historischen Standorten bekannt ist und an welchen Stellen Angaben fehlen. Die historischen Einrichtungen werden nicht als heutige Betriebe dargestellt.</p><p className="historic-map-base-note"><strong>Die Kartenansicht zeigt die heutige OpenStreetMap-Grundlage.</strong> Grüne und blaue Zeichen stehen für belegte Standorte oder heutige Adressbezüge. Gestrichelte orange Flächen zeigen ungefähre Bereiche. Straßenhinweise, unbestätigte Anschriften und widersprüchliche Angaben stehen im Verzeichnis.</p><DirectDirectoryLinks/><section className="historic-directory-statistics" aria-label="Automatische Übersicht über den Datenbestand"><h3>Historische Übersicht</h3><ul><li>{locations.total} historische Ortsdatensätze insgesamt</li><li>{mappedIds.size} Orte mit Standort oder ungefährem Bereich auf der Karte</li><li>{locations.total-mappedIds.size} Orte mit Standortangaben ausschließlich im Verzeichnis oder ohne bekannte Lage</li></ul><p>Standortkategorien: {locations.counts.documented} gut belegt · {locations.counts.address} Anschrift bekannt · {locations.counts.street} Straße bekannt · {locations.counts.approximate} ungefährer Bereich · {locations.counts.conflicting} widersprüchlich · {locations.counts.unknown} unbekannt</p></section><div className="historic-map-filters"><label>Name, Verzeichnisnummer, Straße, Ortstyp oder Zeitraum suchen<input type="search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={200} placeholder="Zum Beispiel Destille oder Rappoltweg"/></label><label>Stadtteil oder Gebiet<select value={district} onChange={e=>setDistrict(e.target.value)}><option value="">Alle Gebiete</option>{allDistricts.map(d=><option key={d} value={d}>{d}</option>)}</select></label><label>Straße<select value={street} onChange={e=>setStreet(e.target.value)}><option value="">Alle Straßenangaben</option>{allStreets.map(s=><option key={s}>{s}</option>)}</select></label><label>Ortstyp<select value={kind} onChange={e=>setKind(e.target.value)}><option value="">Alle Ortstypen</option>{allKinds.map(k=><option key={k}>{k}</option>)}</select></label><label>Standortgenauigkeit<select value={accuracy} onChange={e=>setAccuracy(e.target.value)}><option value="">Alle Genauigkeitsstufen</option>{Object.entries(locationCategoryLabels).map(([id,item]:any)=><option key={id} value={id}>{item.label}</option>)}</select></label><fieldset className="historic-need-filters"><legend>Recherchebedarf filtern</legend>{needsOptions.map(([id,label])=><label key={id}><input type="checkbox" checked={needs.includes(id)} onChange={e=>setNeeds(prev=>e.target.checked?[...prev,id]:prev.filter(x=>x!==id))}/>{label}</label>)}</fieldset><button type="button" className="outline small" onClick={()=>{setQuery('');setDistrict('');setStreet('');setKind('');setAccuracy('');setNeeds([])}}>Filter zurücksetzen</button></div><p role="status">{filtered.length} nummerierte Datensätze passen. {mappedVisible.length} davon sind mit Standort oder ungefährem Bereich auf der Karte dargestellt.</p>{error&&<p role="status">{error}</p>}<div id="historical-encounters-map-direct-target" className="historic-map-controls">{consent?<button type="button" className="text-button" onClick={()=>historyMapConsent.set(false)}>Karte entladen</button>:<button type="button" className="outline" onClick={e=>privacy.ask(e)}>Historische Karte laden</button>}<button type="button" className="outline" disabled={!consent} onClick={()=>setRetry(v=>v+1)}>Karte neu laden</button><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">Kartendaten: © OpenStreetMap-Mitwirkende ↗</a><a href="https://suche.transparenz.hamburg.de/dataset/zentraler-adressservice-hamburg6" target="_blank" rel="noopener noreferrer">Adressdaten: Freie und Hansestadt Hamburg, LGV · Datenlizenz Deutschland – Namensnennung 2.0 ↗</a></div><div className="historical-encounters-map" ref={root} role="application" aria-label="Interaktive Karte historischer Begegnungsorte und ungefährer Bereiche"/><CategoryLegend/>{selectedId&&!mappedIds.has(selectedId)&&<p>Für den verlinkten Ort ist kein Standort oder Bereich auf der Karte dargestellt. <a href={historicalPlaceHref(selectedId)}>Standortangaben im Einzelartikel ansehen</a></p>}<p>Kartenpunkte lassen sich mit Maus, Berührung und Tastatur öffnen. Beim Hineinzoomen erscheinen die Ortsnamen und bei verfügbaren Außenfotos ein Hinweis am Kartenpunkt.</p>{privacy.dialog}</section>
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

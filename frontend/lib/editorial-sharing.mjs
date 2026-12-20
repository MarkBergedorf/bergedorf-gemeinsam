import {topicMenus} from './topic-navigation.mjs';
import {homepageMaps} from './homepage-access.mjs';
import {historicalPlaces, historicalMapHref, historicalPlaceHref, hasHistoricalMapPoint, lonelinessDistricts, districtHref} from './loneliness-local.mjs';
import {lonelinessIndex} from './loneliness.mjs';
import {historyTopics} from './history-overview.mjs';
import {gazetteerEntries, placePageHref} from './gazetteer.mjs';
import {tourismItems, tourismMarkers} from './tourism-data.mjs';
import {tourismItemHref, tourismDisplayDescription} from './tourism-navigation.mjs';
import {eventOccurrences, eventHref, eventSeriesById, eventDateLabel} from './events.mjs';
import {directoryCatalog} from './directory.mjs';
import supplements from './encounter-supplements.json' with {type:'json'};

export const platformUrl = 'https://markbergedorf.github.io/bergedorf-gemeinsam/';
export const formats = {quer:[1200,630], quadrat:[1080,1080], hoch:[1080,1920]};
const areas = [
  ['start','Bergedorf gemeinsam','Geschichte, aktuelle Informationen und Angebote aus dem Bezirk Hamburg-Bergedorf.'],
  ['geschichte','Geschichte und Erinnerungen','Historische Dokumentationen, Ortsgeschichte und Karten aus Bergedorf.'],
  ['politik','Politik in Bergedorf','Bezirksversammlung, Beschlüsse und politische Themen vor Ort.'],
  ['verzeichnis','Bergedorfer Verzeichnis','Einrichtungen und Angebote im Bezirk Bergedorf finden.'],
  ['organisation','Organisationen in Bergedorf','Redaktionelle Informationen zu Einrichtungen im Bezirk.'],
  ['nachrichten','Nachrichten aus Bergedorf','Nachrichten und öffentlich zugängliche Originalquellen aus dem Bezirk.'],
  ['veranstaltungen','Veranstaltungen in Bergedorf','Redaktionelle Veranstaltungshinweise und Termine im Bezirk.'],
  ['einsamkeit','Einsamkeit in Bergedorf','Informationen, Untersuchungen und Angebote zu Einsamkeit und gesellschaftlicher Teilhabe.'],
  ['rente','Rentenversicherung und Rentenfinanzierung','Hintergründe und Modellrechnungen zur gesetzlichen Rente.'],
  ['mietkosten','Mietkosten bei Grundsicherung','Hamburger Mietrichtwerte und Berechnungsbeispiele.'],
  ['tourismus','Gäste & Tourismus in Bergedorf','Sehenswürdigkeiten, Rundgänge, Ausflugsziele und Wochenmärkte.'],
];
const excluded = new Set(['#nachrichten/pressediskussion','#organisation/hinweise','#geschichte?historyType=memory']);
const plain = value => String(value ?? '').replace(/\s+/gu,' ').trim();
const excerpt = (value, limit=190) => {
  const clean = plain(value);
  return clean.length <= limit ? clean : clean.slice(0,limit).replace(/\s+\S*$/u,'') + ' …';
};

export function editorialShareCatalog(publicState) {
  const entries = new Map();
  function add(href,title,description,area) {
    if (!title || excluded.has(href)) return;
    if (!/^#[a-z][a-z0-9/%-]*(?:\?[^#]*)?$/u.test(href)) throw Error('Ungültiger redaktioneller Direktlink: '+href);
    const slug = href.slice(1).replace(/[^a-z0-9]+/g,'-').replace(/-$/u,'');
    entries.set(href,{href,slug,title:plain(title),description:excerpt(description || area),area});
  }
  for (const [id,label,description] of areas) {
    add('#'+id,label,description,label);
    for (const link of topicMenus[id] ?? []) add(link.href,link.label,description,label);
  }
  for (const map of homepageMaps) add(map.href,map.title,map.description,map.area);
  for (const node of lonelinessIndex) add(node.href,node.title,node.intro,'Einsamkeit in Bergedorf');
  for (const district of lonelinessDistricts) add(districtHref(district.id),district.title,district.intro,'Bergedorfer Stadtteile');
  for (const place of historicalPlaces) {
    const area = 'Historische Begegnungsorte';
    add(historicalPlaceHref(place.id),place.name,place.socialFunction || 'Betriebsphasen, Quellen und Standortgeschichte.',area);
    if (hasHistoricalMapPoint(place.id)) add(historicalMapHref(place.id),place.name+' auf der historischen Karte','Geografische Zuordnung zum historischen Begegnungsort.',area);
  }
  for (const topic of historyTopics) add('#geschichte/artikel/'+topic.id,topic.title,topic.paragraphs[0]?.text,'Bergedorfs Geschichte');
  for (const place of gazetteerEntries) add(placePageHref(place.id),place.name,place.overview,'Orte und ihre Geschichte');
  for (const item of tourismItems.filter(item=>!item.hidden)) add(tourismItemHref(item.id),item.name,tourismDisplayDescription(item),'Gäste & Tourismus');
  for (const item of tourismMarkers.filter(item=>!item.hidden)) add('#tourismus/karte?ort='+item.id,item.name+' auf der Tourismuskarte',tourismDisplayDescription(item),'Gäste & Tourismus');
  for (const event of eventOccurrences) {
    const series = eventSeriesById(event.seriesId);
    if (series) add(eventHref(event),series.title+' · '+eventDateLabel(event),series.description?.[0],'Veranstaltungen');
  }
  for (const [id,article] of Object.entries(supplements)) add('#politik/begegnungsorte/'+id,article.title,article.intro,'Begegnungsstättenkonzept');
  // Freigabe über statische Betreiberkataloge. Laufzeitdokumente werden nie eingelesen.
  for (const entry of directoryCatalog({...publicState,documents:[]})) {
    add(entry.href,entry.title,entry.description,'Bergedorfer Verzeichnis');
    for (const offer of entry.offers) add(offer.href,offer.title,offer.description,'Bergedorfer Verzeichnis');
  }
  if (new Set([...entries.values()].map(entry=>entry.slug)).size !== entries.size) throw Error('Doppelte Teilen-Adresse');
  return entries;
}

const routeParams = {
  '#geschichte':['historyType','view'],
  '#veranstaltungen':['period'],
  '#verzeichnis/liste':['category'],
  '#einsamkeit/stadtteile/t10-2':['stadtteil'],
  '#einsamkeit/stadtteile/t10-6':['ansicht','ort'],
  '#tourismus/karte':['ort'],
};

export function shareEntryForRoute(route,catalog,state) {
  if (state.settings.areas[route.page]?.status==='inactive') return;
  const path = '#'+(route.parts.filter(Boolean).map(encodeURIComponent).join('/') || 'start');
  if (['organisation','verzeichnis'].includes(route.page) && route.tab==='eintrag') {
    const id = route.id;
    if (state.documents.some(doc=>doc.published?.catalogRef && [id,route.params.offer].includes('editorial-'+doc.published.catalogRef))) return;
    return catalog.get('#organisation/eintrag/'+encodeURIComponent(id)+(route.params.offer?'?'+new URLSearchParams({offer:route.params.offer}):''));
  }
  const query = new URLSearchParams((routeParams[path]??[]).filter(key=>route.params[key]).map(key=>[key,route.params[key]]));
  return catalog.get(path+(query.size?'?'+query:''));
}

export const sharePath = entry => 'teilen/'+entry.slug+'/';
export const shareUrl = entry => entry.href==='#start' ? platformUrl : platformUrl+sharePath(entry);
export const shareAsset = (entry,format='quer') => sharePath(entry)+format+(format==='quer'?'.png':'.svg');

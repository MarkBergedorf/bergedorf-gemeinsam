import {socialTitle,socialIntro,socialFacilities,socialOffers,getSocialVisitSites,getSocialFacilityOffers} from './social-directory.mjs';
import {topicMenus} from './topic-navigation.mjs';
import {homepageMaps} from './homepage-access.mjs';
import {historicalPlaces, historicalMapHref, historicalPlaceHref, hasHistoricalMapPoint, lonelinessDistricts, districtHref} from './loneliness-local.mjs';
import {lonelinessIndex} from './loneliness.mjs';
import {historyTopics} from './history-overview.mjs';
import {gazetteerEntries, placePageHref} from './gazetteer.mjs';
import {tourismItems, tourismMarkers} from './tourism-data.mjs';
import {tourismItemHref, tourismDisplayDescription} from './tourism-navigation.mjs';
import {eventOccurrences, eventHref, eventSeriesById, eventDateLabel} from './events.mjs';
import {lonelinessArticles} from './loneliness-articles.mjs';
import pensionData from './pension-data.json' with {type:'json'};
import pensionShareText from './pension-share-text.json' with {type:'json'};
import {regionalNewsMedia} from './news-media.mjs';
import {guide,rentTopics,rentValues} from './rent-guide.mjs';
import {marketRegularLabel} from './week-markets.mjs';
import {directoryCatalog} from './directory.mjs';
import supplements from './encounter-supplements.json' with {type:'json'};
import encounterSources from './encounter-science-sources.json' with {type:'json'};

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
export const shareBrand='Bergedorf gemeinsam – Unabhängige Bürgerplattform';
const plain = value => typeof value==='string' ? value.replace(/\s+/gu,' ').trim() : '';
const textFields=['text','title','intro','description','statement','paragraphs','sections','blocks','items','rows','headers','details'];
export function editorialParagraphs(value) {
  if(typeof value==='number') return [String(value)];
  if(typeof value==='string') {
    const clean=plain(value).replace(/(?:E-Mail|Telefon|Tel\.)\s*:[^.·\n]*(?=·|$)/giu,'')
      .replace(/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/giu,'').replace(/\[object [^\]]+\]/gu,'').trim();
    return clean?[clean]:[];
  }
  if(Array.isArray(value))return value.flatMap(editorialParagraphs);
  if(value && typeof value==='object')return textFields.flatMap(key=>editorialParagraphs(value[key]));
  return [];
}
export function shareExcerpt(value,limit=250) {
  const clean=plain(value);
  if(clean.length<=limit)return clean;
  const cut=clean.slice(0,limit);
  const lastSentence=[...cut.matchAll(/[.!?](?=\s|$)/gu)].at(-1)?.index??-1;
  return lastSentence>limit*.55?cut.slice(0,lastSentence+1):cut.replace(/\s+\S*$/u,'')+' …';
}
export const shareHeadline = entry => entry.title==='Bergedorf gemeinsam' ? shareBrand : entry.title;
export const shareMessage = (entry,body=entry.body) => [shareHeadline(entry),body,entry.title==='Bergedorf gemeinsam'?'':shareBrand,shareUrl(entry),...(entry.href==='#start'?[]:[platformUrl])].filter(Boolean).join('\n\n');

export function editorialShareCatalog(publicState) {
  const entries = new Map();
  function add(href,title,description,area) {
    if (!title || excluded.has(href)) return;
    if (!/^#[a-z][a-z0-9/%-]*(?:\?[^#]*)?$/u.test(href)) throw Error('Ungültiger redaktioneller Direktlink: '+href);
    const slug = href.slice(1).replace(/[^a-z0-9]+/g,'-').replace(/-$/u,'');
    const paragraphs=[...new Set(editorialParagraphs(description))];
    const body=paragraphs.join('\n\n')||area;
    entries.set(href,{href,slug,title:plain(title),description:shareExcerpt(paragraphs.join(' ')||area),body,area});
  }
  for (const [id,label,description] of areas) {
    add('#'+id,label,description,label);
    for (const link of topicMenus[id] ?? []) add(link.href,link.label,description,label);
  }
  add('#soziales',socialTitle,[socialIntro,...socialOffers.map(entry=>entry.name)],socialTitle);
  const socialBody=(offer,facility)=>[offer.description,offer.category,...offer.audiences,facility.name,...getSocialVisitSites(offer).flatMap(site=>[site.address,site.access]),offer.contactHint,offer.cost,offer.hours,offer.registration,offer.format,...(offer.areas??[]),...(offer.languages??[]),offer.phone];
  for (const facility of socialFacilities){
    const offers=getSocialFacilityOffers(facility);
    add('#soziales/einrichtung/'+facility.id,facility.name,offers.length===1?socialBody(offers[0],facility):[facility.provider,facility.address,facility.access,...offers.map(offer=>offer.name),'Angebote und Kontaktinformationen im Sozialverzeichnis.'],socialTitle);
  }
  for (const offer of socialOffers){
    const facility=socialFacilities.find(entry=>entry.id===offer.facilityId);
    add('#soziales/angebot/'+offer.id,offer.name,socialBody(offer,facility),socialTitle);
  }
  for (const map of homepageMaps) add(map.href,map.title,map.description,map.area);
  for (const node of lonelinessIndex) {
    const article=lonelinessArticles[node.id];
    add(node.href,node.title,[article?.intro||node.description,article?.sections,node.content,node.scope,node.children?.map(child=>child.description)],'Einsamkeit in Bergedorf');
  }
  for (const district of lonelinessDistricts) add(districtHref(district.id),district.title,[district.intro,district.sections],'Bergedorfer Stadtteile');
  for (const place of historicalPlaces) {
    const area = 'Historische Begegnungsorte';
    const phases=place.phases.filter(phase=>phase.statement);
    const content=[place.address,phases.map(phase=>[phase.name,phase.period,phase.statement]),phases.length?null:[place.description,place.socialFunction]];
    add(historicalPlaceHref(place.id),place.name,content,area);
    if (hasHistoricalMapPoint(place.id)) add(historicalMapHref(place.id),place.name+' auf der historischen Karte',content,area);
  }
  for (const topic of historyTopics) add('#geschichte/artikel/'+topic.id,topic.title,topic.paragraphs,'Bergedorfs Geschichte');
  for (const place of gazetteerEntries) add(placePageHref(place.id),place.name,[place.overview,place.location,place.historicalAffiliation,place.cadastre],'Orte und ihre Geschichte');
  const tourismContent=item=>[tourismDisplayDescription(item),item.address,item.marketInfo?marketRegularLabel(item):item.free,item.routeStations?.map(station=>typeof station==='string'?station:[station.name,station.description])];
  for (const item of tourismItems.filter(item=>!item.hidden)) add(tourismItemHref(item.id),item.name,tourismContent(item),'Gäste & Tourismus');
  for (const item of tourismMarkers.filter(item=>!item.hidden)) add('#tourismus/karte?ort='+item.id,item.name+' auf der Tourismuskarte',tourismContent(item),'Gäste & Tourismus');
  for (const event of eventOccurrences) {
    const series = eventSeriesById(event.seriesId);
    if (series) add(eventHref(event),series.title+' · '+eventDateLabel(event),[series.description,eventDateLabel(event),event.location,event.meetingPoint,event.route],'Veranstaltungen');
  }
  for (const [id,article] of Object.entries(supplements)) {
    const referenceIds=new Set(article.sections.flatMap(section=>section.refs));
    const sources=encounterSources.filter(source=>referenceIds.has(source.id));
    add('#politik/begegnungsorte/'+id,article.title,[article.intro,article.sections,sources.map(source=>[source.title,source.url,source.method,source.limits,source.checked])],'Begegnungsstättenkonzept');
  }
  // Freigabe über statische Betreiberkataloge. Laufzeitdokumente werden nie eingelesen.
  for (const entry of directoryCatalog({...publicState,documents:[]})) {
    add(entry.href,entry.title,[entry.description,entry.place,entry.address],'Bergedorfer Verzeichnis');
    for (const offer of entry.offers) add(offer.href,offer.title,offer.description,'Bergedorfer Verzeichnis');
  }
  for(const topic of rentTopics){
    const href='#mietkosten/thema/'+topic.id;
    add(href,topic.title,[topic.description,guide.sections.filter(section=>topic.sections.includes(section.number))],'Mietkosten bei Grundsicherung');
  }
  const topicsFacts = {
    '#start':['Bergedorf gemeinsam ist eine unabhängige Bürgerplattform für den gesamten Bezirk Bergedorf.','Von Lohbrügge bis Kirchwerder gehören 14 amtliche Stadtteile zum Bezirk. Die Plattform dokumentiert Geschichte und historische Begegnungsorte und bietet Informationen zu Tourismus, Wochenmärkten, Veranstaltungen und Bezirkspolitik.'],
    '#rente':['Die ADG-Rechnung weist seit 1957 eine rechnerische Unterfinanzierung versicherungsfremder Leistungen von 1,11 Billionen Euro aus. Die Rechnung besteht aus nominalen Beträgen und beschreibt keine verfügbare Kapitalrücklage.'],
    '#rente/rechner':['Der Finanzierungsrechner verteilt einen modellierten Betrag auf einen frei gewählten Zeitraum und zeigt, welcher Betrag rechnerisch je Jahr und Monat verfügbar wäre. Die Modellrechnung ist keine Auszahlung oder individuelle Rentenberechnung.'],
    '#rente/historie':['Die kumulierte Rechnung der ADG überschritt 2023 erstmals eine Billion Euro. Für 2023 weist die Tabelle 1.021,458 Milliarden Euro nominal aus.'],
    '#rente/drv':['Die Deutsche Rentenversicherung weist für 2023 bei erweiterter Abgrenzung 124,1 Milliarden Euro nicht beitragsgedeckte Leistungen gegenüber 84,3 Milliarden Euro Bundeszuschüssen aus. Die Differenz beträgt 39,8 Milliarden Euro.'],
    '#mietkosten/richtwerte':rentValues.map(([label,amount])=>label+': '+amount.toLocaleString('de-DE',{minimumFractionDigits:2})+' Euro Bruttokaltmiete'),
    '#mietkosten/einleitung':guide.intro,
  };
  for(const [id,body] of Object.entries(pensionShareText)){
    const href='#rente/'+id, entry=entries.get(href);
    if(entry)add(href,entry.title,[topicsFacts[href],body],entry.area);
    delete topicsFacts[href];
  }
  const pensionStatement=entries.get('#rente/stellungnahme');
  add(pensionStatement.href,pensionStatement.title,pensionData.statement,pensionStatement.area);
  const demands=entries.get('#rente/forderungen');
  add(demands.href,demands.title,pensionData.demands,demands.area);
  topicsFacts['#nachrichten/medien']=regionalNewsMedia.map(media=>media.name+': '+media.note);
  topicsFacts['#mietkosten/grundlagen']=guide.sections.filter(section=>section.number<=5);
  topicsFacts['#mietkosten/150-prozent']=guide.sections.filter(section=>[6,7,8].includes(section.number));
  topicsFacts['#mietkosten/wohnungsverbleib']=guide.sections.filter(section=>[9,10,11].includes(section.number));
  topicsFacts['#mietkosten/fragen']=guide.sections.filter(section=>section.number>=38);
  topicsFacts['#mietkosten/redaktion']=guide.tail;
  for(const [href,content] of Object.entries(topicsFacts)){
    const entry=entries.get(href);
    if(entry)add(href,entry.title,content,entry.area);
  }
  // Give overview and map routes concrete examples from their own approved records.
  for(const entry of [...entries.values()]){
    const [path]=entry.href.split('?');
    if(entry.body.length>250 || /ort=|stadtteil=/.test(entry.href))continue;
    const children=[...entries.values()].filter(item=>item.href.startsWith(path+'/')).slice(0,6);
    if(children.length && entry.href!=='#start') add(entry.href,entry.title,[entry.body,...children.map(child=>child.title+': '+child.description)],entry.area);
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
export const shareUrl = entry => platformUrl+sharePath(entry);
export const shareAsset = (entry,format='quer') => sharePath(entry)+format+(format==='quer'?'.png':'.svg');

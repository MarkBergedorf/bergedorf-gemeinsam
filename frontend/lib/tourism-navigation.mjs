import {mobilityKindFor} from './tourism-mobility.mjs';
import {tourismRailRoutes} from './tourism-rail-routes.mjs';
import {tourismById, tourismCategories, tourismItems} from './tourism-data.mjs';

export const tourismCategoryHref = id => '#tourismus/' + id;

export function primaryTourismCategory(item) {
  return item.category === 'rundgaenge' ? 'rad' : item.category;
}

export function tourismItemHref(id) {
  const item = tourismById(id);
  return item ? tourismCategoryHref(primaryTourismCategory(item)) + '/' + item.id : '#tourismus';
}

export function resolveTourismPage(tab, id) {
  const category = tourismCategories.find(entry => entry.id === tab);
  const item = tourismById(id || (category ? '' : tab));
  if (item && !item.hidden) {
    return {category:tourismCategories.find(entry => entry.id === primaryTourismCategory(item)), item};
  }
  return {category, item:null};
}

export function relatedTourismCategories(item) {
  const primary = primaryTourismCategory(item);
  return [...new Set([item.category, ...(item.categoryLinks ?? []), ...(mobilityKindFor(item)?['mobilitaet']:[])])].filter(id => id !== primary);
}

export function tourismCategoryItems(items, categoryId) {
  if (!categoryId) return items;
  return items.filter(item => primaryTourismCategory(item) === categoryId || relatedTourismCategories(item).includes(categoryId));
}

export function tourismRailRoutesForItems(items, categoryId) {
  const itemIds = new Set(items.map(item => item.id));
  return tourismRailRoutes.filter(route => route.directoryItemId
    ? itemIds.has(route.directoryItemId)
    : !categoryId || categoryId === 'rad');
}

export function tourismSectionEntries(items, id) {
  return {
    entries: items.filter(item => primaryTourismCategory(item) === id),
    related: items.filter(item => relatedTourismCategories(item).includes(id))
  };
}

function sourceKey(url) {
  const normalized = new URL(url);
  normalized.hash = '';
  normalized.pathname = normalized.pathname.replace(/\/$/u, '');
  return normalized.href;
}

export function tourismPrimarySource(item) {
  if (item.id === 'cambio-bergedorf') return {...item.source,url:'https://www.cambio-carsharing.de/stationen/station/31-1800'};
  if (item.id === 'bootshaus') return {
    label:'Bergedorf-Tourismus – Bootsvermietung',
    url:'https://www.bergedorf.de/tourismus/ausflugtipps/aktiv-im-und-am-wasser/bootsvermietung-surfen'
  };
  return item.source;
}

export function additionalTourismSources(item) {
  const primary = tourismPrimarySource(item);
  const seen = new Set([sourceKey(primary.url)]);
  const sources = [...item.additionalSources ?? []];
  if (item.id === 'bootshaus') sources.push(item.source);
  return sources.filter(source => {
    const key = sourceKey(source.url);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function tourismMapReference(id) {
  return tourismItems.find(item => item.id === id && !item.hidden) ?? null;
}

export function legacyTourismHash(hash) {
  return hash.replace(/^#tourismus-([^?/#]+)(?=\?|$)/u, (_match, target) => {
    if (target === 'results' || target === 'start') return '#tourismus';
    if (target === 'geschichte' || target === 'orte') target = 'sehenswuerdigkeiten';
    return tourismCategoryHref(target);
  });
}

// Keep the full, dated research in tourism-data. The public descriptions use
// stable facts and point to the existing provider sources for current details.
const lastingDescriptions = {
  'sternwarte-fuehrung':'Der Förderverein der Hamburger Sternwarte e. V. führt über das historische Sternwartengelände. Historische Teleskopkuppeln, astronomische Instrumente und die historische Bibliothek vermitteln die Geschichte der Sternwarte und ihre Forschung. Treffpunkt ist der Sonnenbau, Gojenbergsweg 112. Die historischen Kuppelbauten sind nicht barrierefrei. Termine, Preise und Anmeldung stehen beim Anbieter.',
  'rieck-fuehrungen':'Das Freilichtmuseum Rieck Haus vermittelt die Geschichte des bäuerlichen Lebens in den Vierlanden durch öffentliche Führungen, historische Handwerksangebote und altersgerechte Kinderprogramme. Aktuelle Besuchszeiten, Eintrittspreise und das Programm stehen beim Museum.',
  'muehlen-fuehrungen':'Die Riepenburger Mühle bietet Führungen zur Geschichte der Mühle, zur historischen Mühlentechnik und zum traditionellen Müllerhandwerk. Aktuelle Öffnungszeiten, Preise und Gruppenbuchungen stehen beim Anbieter.',
  'werft-allermoehe':'Der Wohnmobilstellplatz ist für Fahrzeuge bis 9 m beschrieben. Der Betreiber nennt Sanitäranlagen, Frischwasser und Strom bis 16 A. Saison, Preise und Anmeldung bitte beim Betreiber prüfen.',
  'tourist-info':'Die Tourist-Information im historischen Hasse-Haus informiert über Sehenswürdigkeiten, Veranstaltungen, Ausflugsziele und Freizeitmöglichkeiten in Bergedorf und den Vier- und Marschlanden. Telefon: 040 72693324 · E-Mail: info@bergedorf.de · Betreiber: Complete Personalmanagement GmbH. Aktuelle Öffnungszeiten stehen auf der Kontaktseite.'
};

export const tourismDisplayDescription = item => lastingDescriptions[item.id] ?? item.description;

export function tourismLinkKey(href) {
  const url = new URL(href,'https://markbergedorf.github.io/bergedorf-gemeinsam/');
  url.pathname = url.pathname.replace(/\/$/u,'');
  if (['www.openstreetmap.org','openstreetmap.org'].includes(url.hostname)) {
    url.hostname='www.openstreetmap.org';
    url.protocol='https:';
    if (/^\/(node|way|relation)\/\d+$/u.test(url.pathname) && /^#map=/u.test(url.hash)) url.hash='';
  }
  for(const name of [...url.searchParams.keys()]){
    if(/^utm_/iu.test(name)) url.searchParams.delete(name);
  }
  url.searchParams.sort();
  return url.href;
}

export function uniqueTourismLinks(links, seen = new Set()) {
  return links.filter(({url})=>{
    if(!url) return false;
    const key=tourismLinkKey(url);
    if(seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function tourismStationLinks(point, seen) {
  return uniqueTourismLinks([
    {url:point.coordinateSource,label:'Position auf der Karte anzeigen'},
    {url:point.officialUrl,label:'Offizielle Audio- und Informationsseite öffnen'},
    {url:point.positionSourceUrl,label:'Offiziellen Lageplan der sieben Tafeln öffnen'},
  ],seen);
}

export const tourismVisitPlans=[
  {duration:'Zwei Stunden',title:'Zum ersten Mal in Bergedorf',description:'Am Serrahn beim Bahnhof beginnen und durch das Sachsentor zum Schloss gehen. Wer noch Zeit hat, verlängert den Spaziergang durch den Schlossgarten. Für eine Innenbesichtigung vorher die Museumszeiten prüfen.',itemIds:['spaziergang','altstadt','schloss']},
  {duration:'Ein halber Tag',title:'Dünen und Landschaft in Boberg',description:'Mit dem Dünenhaus beginnen und einen markierten Rundweg wählen. Die vier Wege sind unterschiedlich lang. Bodenbeschaffenheit, mögliche Sperrungen und Rückfahrt vor der Abfahrt prüfen.',itemIds:['duenenhaus','boberg-rundwege']},
  {duration:'Ein ganzer Tag',title:'Mit dem Rad durch die Vierlande',description:'Die rund 28 km lange Vierländer Kirchentour beginnt und endet am Bahnhof Bergedorf. Hof Eggers ist eine der Routenstationen. Öffnung der Kirchen und Einkehr vorab planen.',itemIds:['kirchentour','hof-eggers']},
  {duration:'Ein Wochenende',title:'Stadtgeschichte und Elblandschaft',description:'Am ersten Tag den Stadtkern und das Schloss erkunden. Am zweiten Tag das Rieck Haus und den Zollenspieker besuchen. Die Wege zwischen den Zielen, Betriebszeiten der Fähre und die Übernachtung separat planen.',itemIds:['altstadt','schloss','rieckhaus','zollenspieker']},
];

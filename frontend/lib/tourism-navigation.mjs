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
  return [...new Set([item.category, ...(item.categoryLinks ?? [])])].filter(id => id !== primary);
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

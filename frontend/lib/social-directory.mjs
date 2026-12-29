import {verifiedSocialFacilities,verifiedSocialOffers} from './social-directory-verified.mjs';

export const socialTitle='Soziales, Beratung & Hilfsangebote';
export const socialIntro='Finde Beratung und Unterstützung im Bezirk Bergedorf. Die geprüften Einträge werden schrittweise ergänzt.';
const hamburg='https://www.hamburg.de/politik-und-verwaltung/bezirke/bergedorf/themen/';
export const socialDistricts=['Allermöhe','Altengamme','Bergedorf','Billwerder','Curslack','Kirchwerder','Lohbrügge','Moorfleet','Neuallermöhe','Neuengamme','Ochsenwerder','Reitbrook','Spadenland','Tatenberg'];
export const socialAreas=['Bergedorf-Kern','Lohbrügge','Marschlande','Neuallermöhe','Vierlande'];
export const socialCategories=['Begleitung','Beratung','Betreuung','Bildung','Freizeit','Offene Kinder- und Jugendarbeit','Psychosoziale Gesundheit'];
const districtOffice='Bezirksamt Bergedorf';
export const socialFacilities=[
 ...verifiedSocialFacilities,
 {id:'soziales-dienstleistungszentrum',name:'Soziales Dienstleistungszentrum Bergedorf',provider:districtOffice,district:'Bergedorf',
  address:'Weidenbaumsweg 21, 21029 Hamburg',access:'Eingang C, 2. Obergeschoss',
  lat:53.4889256,lon:10.2070102,positionUrl:'https://www.openstreetmap.org/node/13931748301',
  source:hamburg+'soziales/soziales-dienstleistungszentrum-1110310'},
 {id:'erziehungsberatungsstelle',name:'Erziehungsberatungsstelle Bergedorf',provider:districtOffice,district:'Bergedorf',
  address:'Billwerder Billdeich 648a, 21033 Hamburg',
  lat:53.4918649,lon:10.1835987,positionUrl:'https://www.openstreetmap.org/node/3147899556',
  source:hamburg+'familie-senioren/erziehungsberatung-56344'},
 {id:'gesundheitsamt',name:'Gesundheitsamt Bergedorf',provider:districtOffice,district:'Lohbrügge',
  address:'Herzog-Carl-Friedrich-Platz 1, 21031 Hamburg',
  lat:53.4907796,lon:10.2069472,positionUrl:'https://www.openstreetmap.org/node/5496859744',
  source:hamburg+'gesundheit/sozialpsychatrischer-dienst-34932'},
];
export const socialOffers=[
 ...verifiedSocialOffers,
 {id:'sozialleistungen',facilityId:'soziales-dienstleistungszentrum',name:'Anlaufstelle für Sozialleistungen',category:'Beratung',
  description:'Das Zentrum hilft bei Fragen zu finanziellen Hilfen, Wohnen, Pflege und Leistungen für Familien.',
  keywords:['finanzielle Probleme','Wohnen','Wohnungsnot','Pflege','Behördengänge'],audiences:['Erwachsene','Familien']},
 {id:'pflegeberatung',facilityId:'soziales-dienstleistungszentrum',name:'Pflegestützpunkt Bergedorf',category:'Beratung',
  description:'Kostenfreie, vertrauliche Beratung zu Pflege und Unterstützung zu Hause, auch für Angehörige.',
  source:hamburg+'soziales/pflegestuetzpunkt-56364',phone:'040 42899-1020',cost:'Kostenlos',keywords:['Pflege','Pflege eines Angehörigen','Hilfe im Alltag'],audiences:['Ältere Menschen','Pflegende Angehörige']},
 {id:'erziehungsberatung',facilityId:'erziehungsberatungsstelle',name:'Beratung für Kinder, Jugendliche und Eltern',category:'Beratung',
  description:'Freiwillige und vertrauliche Hilfe bei Erziehungsfragen, familiären Konflikten und Schwierigkeiten in der Schule.',
  phone:'040 428 91-24 84',email:'erziehungsberatung@bergedorf.hamburg.de',cost:'Kostenlos',
  keywords:['Erziehung','familiäre Konflikte','alleinerziehend','Schule'],audiences:['Eltern','Kinder','Jugendliche','Familien']},
 {id:'sozialpsychiatrische-beratung',facilityId:'gesundheitsamt',name:'Sozialpsychiatrischer Dienst',category:'Psychosoziale Gesundheit',
  description:'Anlaufstelle des Bezirks für Erwachsene mit seelischen Problemen, die Beratung oder Hilfe in einer Krise benötigen.',
  phone:'040 428 91-2271',keywords:['psychologische Unterstützung','seelische Probleme','Krise'],audiences:['Erwachsene','Psychisch erkrankte Menschen']},
];
const normalize=value=>value.toLocaleLowerCase('de');
export function filterSocialOffers(filters={}){
 return socialOffers.filter(offer=>{
  const facility=socialFacilities.find(entry=>entry.id===offer.facilityId);
  const haystack=normalize([offer.name,offer.description,offer.category,...offer.keywords,...offer.audiences,facility.name,facility.provider,facility.district,facility.address].join(' '));
  return (!filters.category||offer.category===filters.category)&&
    (!filters.district||facility.district===filters.district)&&
    (!filters.audience||offer.audiences.includes(filters.audience))&&
    (!filters.cost||(offer.cost||'Unbekannt')===filters.cost)&&
    normalize(filters.query??'').trim().split(/\s+/u).every(term=>haystack.includes(term));
 });
}

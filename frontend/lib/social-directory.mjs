import extraSites from './social-directory-extra-sites.json' with {type:'json'};
import {researchedSocialFacilities,researchedSocialOffers} from './social-directory-research.mjs';
import {verifiedSocialFacilities,verifiedSocialOffers} from './social-directory-verified.mjs';

export const socialTitle='Soziales, Beratung & Hilfsangebote';
export const socialIntro='Finde Beratung und Unterstützung im Bezirk Bergedorf. Die geprüften Einträge werden schrittweise ergänzt.';
const hamburg='https://www.hamburg.de/politik-und-verwaltung/bezirke/bergedorf/themen/';
export const socialDistricts=['Allermöhe','Altengamme','Bergedorf','Billwerder','Curslack','Kirchwerder','Lohbrügge','Moorfleet','Neuallermöhe','Neuengamme','Ochsenwerder','Reitbrook','Spadenland','Tatenberg'];
export const socialAreas=['Bergedorf-Kern','Lohbrügge','Marschlande','Neuallermöhe','Vierlande'];
export const socialCategories=['Begleitung','Beratung','Betreuung','Bildung','Freizeit','Offene Kinder- und Jugendarbeit','Psychosoziale Gesundheit'];
const districtOffice='Bezirksamt Bergedorf';
export const socialFacilities=[
 ...verifiedSocialFacilities.map(entry=>({...entry,checkedOn:entry.checkedOn??'2026-12-29'})),
 ...researchedSocialFacilities,
 ...extraSites,
 {id:'soziales-dienstleistungszentrum',checkedOn:'2026-12-29',name:'Soziales Dienstleistungszentrum Bergedorf',provider:districtOffice,district:'Bergedorf',
  address:'Weidenbaumsweg 21, 21029 Hamburg',access:'Eingang C, 2. Obergeschoss',
  lat:53.4889256,lon:10.2070102,positionUrl:'https://www.openstreetmap.org/node/13931748301',
  source:hamburg+'soziales/soziales-dienstleistungszentrum-1110310'},
 {id:'erziehungsberatungsstelle',checkedOn:'2026-12-29',name:'Erziehungsberatungsstelle Bergedorf',provider:districtOffice,district:'Bergedorf',
  address:'Billwerder Billdeich 648a, 21033 Hamburg',
  lat:53.4918649,lon:10.1835987,positionUrl:'https://www.openstreetmap.org/node/3147899556',
  source:hamburg+'familie-senioren/erziehungsberatung-56344'},
 {id:'gesundheitsamt',checkedOn:'2026-12-29',name:'Gesundheitsamt Bergedorf',provider:districtOffice,district:'Lohbrügge',
  address:'Herzog-Carl-Friedrich-Platz 1, 21031 Hamburg',
  lat:53.4907796,lon:10.2069472,positionUrl:'https://www.openstreetmap.org/node/5496859744',
  source:hamburg+'gesundheit/sozialpsychatrischer-dienst-34932'},
];
export const socialOffers=[
 ...verifiedSocialOffers,
 ...researchedSocialOffers,
 {id:'sozialleistungen',facilityId:'soziales-dienstleistungszentrum',name:'Anlaufstelle für Sozialleistungen',category:'Beratung',
  description:'Das Zentrum hilft bei Fragen zu finanziellen Hilfen, Wohnen, Pflege und Leistungen für Familien.',
  areas:socialAreas,keywords:['finanzielle Probleme','Wohnen','Wohnungsnot','Pflege','Behördengänge'],audiences:['Erwachsene','Familien']},
 {id:'pflegeberatung',facilityId:'soziales-dienstleistungszentrum',name:'Pflegestützpunkt Bergedorf',category:'Beratung',
  description:'Kostenfreie, vertrauliche Beratung zu Pflege und Unterstützung zu Hause, auch für Angehörige.',
  source:hamburg+'soziales/pflegestuetzpunkt-56364',phone:'040 42899-1020',cost:'Kostenlos',areas:socialAreas,keywords:['Pflege','Pflege eines Angehörigen','Hilfe im Alltag'],audiences:['Ältere Menschen','Pflegende Angehörige']},
 {id:'erziehungsberatung',facilityId:'erziehungsberatungsstelle',name:'Beratung für Kinder, Jugendliche und Eltern',category:'Beratung',
  description:'Freiwillige und vertrauliche Hilfe bei Erziehungsfragen, familiären Konflikten und Schwierigkeiten in der Schule.',
  phone:'040 428 91-24 84',email:'erziehungsberatung@bergedorf.hamburg.de',cost:'Kostenlos',
  areas:socialAreas,keywords:['Erziehung','familiäre Konflikte','alleinerziehend','Schule'],audiences:['Eltern','Kinder','Jugendliche','Familien']},
 {id:'sozialpsychiatrische-beratung',facilityId:'gesundheitsamt',name:'Sozialpsychiatrischer Dienst',category:'Psychosoziale Gesundheit',
  description:'Anlaufstelle des Bezirks für Erwachsene mit seelischen Problemen, die Beratung oder Hilfe in einer Krise benötigen.',
  phone:'040 428 91-2271',areas:socialAreas,keywords:['psychologische Unterstützung','seelische Probleme','Krise'],audiences:['Erwachsene','Psychisch erkrankte Menschen']},
];
export const townsBySocialArea={
 'Bergedorf-Kern':['Bergedorf'],
 Lohbrügge:['Lohbrügge'],
 Marschlande:['Allermöhe','Billwerder','Moorfleet','Ochsenwerder','Reitbrook','Spadenland','Tatenberg'],
 Neuallermöhe:['Neuallermöhe'],
 Vierlande:['Altengamme','Curslack','Kirchwerder','Neuengamme'],
};
export const socialLocations=new Map(socialFacilities.map(facility=>[facility.id,facility]));
export const mapLocationKey=facility=>facility.positionUrl&&facility.address;
export function getSocialVisitSites(offer){
 return [offer.facilityId,...(offer.additionalFacilityIds??[])].map(id=>socialLocations.get(id));
}
export function getSocialMapGroups(offers,district=''){
 const groups=new Map();
 for(const offer of offers){
  for(const facility of getSocialVisitSites(offer)){
   const key=mapLocationKey(facility);
   if(!key||(district&&district!==facility.district))continue;
   const group=groups.get(key)??{facility,offers:[]};
   if(!group.offers.includes(offer))group.offers.push(offer);
   groups.set(key,group);
  }
 }
 return [...groups.values()];
}
const normalize=value=>value.toLocaleLowerCase('de').replaceAll('ß','ss');
const radians=value=>value*Math.PI/180;
export function distanceInKm(start,facility){
 if(!start||facility.lat===undefined||facility.lon===undefined)return Infinity;
 const latitude=radians(facility.lat-start.lat);
 const longitude=radians(facility.lon-start.lon);
 const halfChord=Math.sin(latitude/2)**2+Math.cos(radians(start.lat))*Math.cos(radians(facility.lat))*Math.sin(longitude/2)**2;
 return 6371*2*Math.asin(Math.min(1,Math.sqrt(halfChord)));
}
export function filterSocialOffers(filters={}){
 return socialOffers.filter(offer=>{
  const sites=getSocialVisitSites(offer);
  const haystack=normalize([offer.name,offer.description,offer.category,...offer.keywords,...offer.audiences,...sites.flatMap(site=>[site.name,site.provider,site.district,site.address])].join(' '));
  return (!filters.category||offer.category===filters.category||offer.categories?.includes(filters.category))&&
    (!filters.district||sites.some(site=>site.district===filters.district))&&
    (!filters.area||offer.areas?.includes(filters.area))&&
    (!filters.reaches||offer.areas?.some(area=>townsBySocialArea[area]?.includes(filters.reaches)))&&
    (!filters.registration||(offer.registration??'Unbekannt')===filters.registration)&&
    (!filters.stepFree||offer.stepFree===true)&&
    (!filters.format||offer.format===filters.format)&&
    (!filters.language||offer.languages?.includes(filters.language))&&
    (filters.age==null||((offer.minAge!=null||offer.maxAge!=null)&&filters.age>=(offer.minAge??0)&&filters.age<=(offer.maxAge??Infinity)))&&
    (!filters.openNow||isOpenSocialOffer(offer,filters.now))&&
    (!filters.radius||sites.some(site=>(!filters.district||site.district===filters.district)&&distanceInKm(filters.start,site)<=filters.radius))&&
    (!filters.audience||offer.audiences.includes(filters.audience))&&
    (!filters.cost||(offer.cost||'Unbekannt')===filters.cost)&&
    normalize(filters.query??'').trim().split(/\s+/u).every(term=>haystack.includes(term));
 });
}

export function isOpenSocialOffer(offer,now=new Date()){
 if(!offer.weeklyHours)return false;
 const local=new Intl.DateTimeFormat('en-GB',{
  timeZone:'Europe/Berlin',weekday:'short',hour:'numeric',minute:'numeric',hourCycle:'h23',
 }).formatToParts(now);
 const parts=Object.fromEntries(local.map(({type,value})=>[type,value]));
 const minutes=Number(parts.hour)*60+Number(parts.minute);
 return offer.weeklyHours.some(slot=>slot.days.includes(parts.weekday)&&minutes>=slot.start&&minutes<slot.end);
}

export function getSocialFacilityOffers(facility) {
 return socialOffers.filter(offer=>getSocialVisitSites(offer).some(site=>site.id===facility.id));
}

export function getRelatedSocialOffers(offer) {
 const relatedSites=entry=>[...getSocialVisitSites(entry),socialLocations.get(entry.relatedFacilityId)].filter(Boolean);
 const sites=relatedSites(offer);
 return socialOffers.filter(other=>other.id!==offer.id&&relatedSites(other).some(site=>
  sites.some(own=>own.id===site.id||(own.provider&&own.provider===site.provider&&own.address&&own.address===site.address))
 ));
}

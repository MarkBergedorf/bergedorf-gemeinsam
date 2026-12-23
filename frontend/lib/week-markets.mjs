export const marketCategory = {id:'wochenmaerkte',label:'Wochenmärkte & Biomärkte',short:'Märkte'};
export const marketOverview = 'https://www.hamburg.de/freizeit/maerkte-und-messen/wochenmaerkte/bergedorf-339490';
export const marketHolidaySource = 'https://www.hamburg.de/politik-und-verwaltung/bezirke/bergedorf/aktuelles/pressemitteilungen/veraenderte-oeffnungszeiten-wochenmaerkte-1223866';
const contactSource = 'https://www.hamburg.de/freizeit/maerkte-und-messen/wochenmaerkte/informationen-fuer-haendler/bergedorf-1133456';
const localArticle = 'https://heidivomlande.de/2026/07/11/wochenmarkt-in-neuallermoehe-blumenhaendlerin-mit-herz-muss-weg/';
const publicSource = slug => 'https://www.hamburg.de/freizeit/maerkte-und-messen/wochenmaerkte/bergedorf-'+slug;
const standard = ['08:00','13:00'];
const days = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
export const marketWeekdays = [1,2,3,4,5,6,0].map(value=>({value,label:days[value]}));
const calendar = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'});
export const berlinMarketDate = (now=new Date()) => calendar.format(now);
const dayOf = date => new Date(date+'T00:00:00Z').getUTCDay();
export function nextMarketWeekday(date, weekday) {
  const next = new Date(date+'T00:00:00Z');
  next.setUTCDate(next.getUTCDate()+(Number(weekday)-next.getUTCDay()+7)%7);
  return next.toISOString().slice(0,10);
}
const exception = (date, hours, reason) => ({date,hours,reason});
const christmas = [
  exception('2026-10-03',null,'Tag der Deutschen Einheit – entfällt'),
  exception('2026-10-31',null,'Reformationstag – entfällt'),
  exception('2026-12-26',null,'Zweiter Weihnachtsfeiertag – entfällt'),
];
const yearEnd = [
  exception('2026-12-24',['08:00','12:00'],'Heiligabend – verkürzt'),
  exception('2026-12-31',['08:00','12:00'],'Silvester – verkürzt'),
];
const vinhagen = [
  exception('2026-12-24',['08:00','12:00'],'Ersatztermin für den 25. Dezember'),
  exception('2026-12-25',null,'Auf den 24. Dezember vorverlegt'),
  exception('2026-12-31',['08:00','12:00'],'Ersatztermin für den 1. Januar'),
  exception('2027-01-01',null,'Auf den 31. Dezember vorverlegt'),
];
const label = (url,label) => ({url,label});
const city = label(marketOverview,'Amtliche Übersicht der Bergedorfer Wochenmärkte');
const contacts = label(contactSource,'Bezirksamt – Marktmeister und Marktzeiten');
const special = label(marketHolidaySource,'Bezirksamt – Sondertermine 2026/2027');
function market({id,name,place,address,lat,lon,osm,slug,weekdays,description,type='weekly',hours=standard,publishedHours=null,checkedOn='2026-12-07',exceptions=[],details={},barrier='',source,additionalSources,status}) {
  return {
    id,name,place,address,lat,lon,category:marketCategory.id,description,barrier,
    coordinateSource:'https://www.openstreetmap.org/'+osm,
    source:source??label(publicSource(slug),'Hamburg.de – Marktprofil'),
    additionalSources:additionalSources??[city,contacts,...(exceptions.length&&type!=='organic'?[special]:[])],
    checkedOn,status:status??'Quelle am 07.12.2026 geprüft',mapKinds:['weekly-markets'],
    marketInfo:{type,weekdays,hours,publishedHours,exceptions,details},
  };
}
export const weeklyMarkets = [
 market({id:'wochenmarkt-vinhagenweg',name:'Wochenmarkt Vinhagenweg/Chrysanderstraße',place:'Bergedorf',
   address:'Vinhagenweg 2 / Chrysanderstraße, 21029 Hamburg',lat:53.48834,lon:10.21496,osm:'way/237975271',
   slug:'vinhagenweg-chrysanderstrasse-339470',weekdays:[2,5],exceptions:vinhagen,
   description:'Wochenmarkt am Schlosspark mit regionalen Lebensmitteln, Feinkost, Blumen und Haushaltswaren.',
   details:{Warenangebot:'Obst, Gemüse, Fleisch, Fisch, Käse, Backwaren, Eier, Honig, Nudeln, Gewürze und Imbiss.',Besonderheiten:'Saisonal Spargel und Blaubeeren, freitags in der Saison vierzehntäglich Krabben laut Marktprofil. In den Ferien findet an Markttagen ein Kinderflohmarkt statt.',Marktstände:'Mehr als 40 laut Marktprofil.',Sanitär:'Barrierefreie Sanitäranlagen vorhanden.',Parken:'Keine Kundenparkplätze vorhanden.',ÖPNV:'Bahnhof Bergedorf (S2, S7); Busse im Umfeld unter anderem 135, 225, 228, 235 und 332.',Ansprechpartner:'Bezirksamt Bergedorf, Marktmeister Rathmann.'}}),
 market({id:'wochenmarkt-lohbruegge',name:'Wochenmarkt Lohbrügger Markt',place:'Lohbrügge',
   address:'Lohbrügger Markt 1, 21031 Hamburg',lat:53.49477,lon:10.20680,osm:'way/221051825',
   slug:'lohbruegge-339486',weekdays:[3,6],exceptions:christmas,barrier:'Der Marktplatz ist laut Hamburg.de barrierefrei.',
   description:'Stadtteilmarkt mit frischen Lebensmitteln und Angeboten aus dem Umland.',
   details:{Warenangebot:'Obst, Gemüse, Fleisch, Fisch, Käse, Backwaren, Blumen und Feinkost.',Besonderheiten:'Spargel und Blaubeeren in der Saison; samstags vierzehntäglich Imbiss und Honig laut Marktprofil.',Marktstände:'Mehr als 30 laut Marktprofil.',Sanitär:'Kunden-WC vorhanden.',ÖPNV:'Lohbrügger Markt, Busse im Umfeld unter anderem 29, 32, 136 und 137; S-Bahn über Bergedorf.',Parken:'Parkmöglichkeiten vorhanden.',Ansprechpartner:'Bezirksamt Bergedorf, Marktmeister Belz.'}}),
 market({id:'biomarkt-bergedorf',name:'Bergedorfer Biomarkt',place:'Bergedorf',
   address:'Bahnhofsvorplatz / Weidenbaumsweg, 21031 Hamburg',lat:53.48969,lon:10.20646,osm:'way/130537805',
   slug:'bahnhofsvorplatz-weidenbaumsweg-339462',weekdays:[4],type:'organic',hours:['11:00','19:00'],
   exceptions:[exception('2026-12-24',null,'Marktbetrieb an Heiligabend nicht bestätigt'),exception('2026-12-31',null,'Marktbetrieb an Silvester nicht bestätigt')],
   description:'Privat organisierter Biomarkt am Bahnhof Bergedorf mit Schwerpunkt auf Bio-Erzeugnissen.',
   details:{Bio:'Das Marktprofil beschreibt ein auf Bio-Produkte ausgerichtetes Angebot.',ÖPNV:'Bahnhof Bergedorf (S2, S7), Busbahnhof direkt am Standort.',Parken:'Begrenzt im Umfeld; Fahrradstellplätze am Bahnhofsvorplatz.',Organisation:'Privater Markt laut Bezirksübersicht; diese nennt keinen Ansprechpartner für den Betrieb.'}}),
 market({id:'wochenmarkt-werner-neben-platz',name:'Wochenmarkt Werner-Neben-Platz',place:'Bergedorf-West',
   address:'Werner-Neben-Platz, 21033 Hamburg',lat:53.48971,lon:10.18208,osm:'way/153760269',
   slug:'werner-neben-platz-339488',weekdays:[4],exceptions:yearEnd,barrier:'Der Marktplatz ist laut Hamburg.de barrierefrei.',
   description:'Stadtteilmarkt mit Lebensmitteln und regionalen Spezialitäten.',
   details:{Warenangebot:'Obst, Gemüse, Fleisch, Fisch, Käse, Backwaren, Blumen, Feinkost, Kartoffeln und Honig.',Marktstände:'24 laut Marktprofil.',Besonderheiten:'Kinderflohmarkt an Markttagen in den Ferien laut Marktprofil.',ÖPNV:'S Nettelnburg (S2, S7), etwa sieben Minuten zu Fuß; Busse 134, 221, 234, 235 und 610 im Umfeld.',Ansprechpartner:'Bezirksamt Bergedorf, Marktmeister Belz.'}}),
 market({id:'wochenmarkt-fleetplatz',name:'Wochenmarkt Fleetplatz',place:'Neuallermöhe',
   address:'Fleetplatz, 21035 Hamburg',lat:53.48939,lon:10.15825,osm:'way/39363674',
   slug:'fleetplatz-339478',weekdays:[6],exceptions:christmas,barrier:'Der Marktplatz ist laut Hamburg.de barrierefrei.',
   description:'Samstagsmarkt am Fleetplatz mit Lebensmitteln, Pflanzen und Imbiss.',
   details:{Warenangebot:'Obst, Gemüse, Fleisch, Fisch, Käse, Backwaren, Feinkost, Blumen und Grillhähnchen.',Marktstände:'14 laut Marktprofil.',ÖPNV:'S Allermöhe (S2, S7); Busse 32, 329, 335 und 629 im Umfeld.',Parken:'Keine Kundenparkplätze laut Marktprofil.',Ansprechpartner:'Bezirksamt Bergedorf, Marktmeister Rathmann.'}}),
 market({id:'marktstandort-edith-stein-platz',name:'Wochenmarkt Nettelnburg – Edith-Stein-Platz',place:'Neuallermöhe',
   address:'Edith-Stein-Platz 1, 21035 Hamburg',lat:53.48688,lon:10.18081,osm:'way/84985242',
   type:'weekly',weekdays:[5],hours:null,publishedHours:['12:00','18:00'],checkedOn:'2026-12-23',
   description:'2019 war hier ein privater Freitagsmarkt dokumentiert. Ein Lokalbericht vom Juli 2026 nennt die früheren Zeiten Freitag 11:00–17:00 Uhr, weniger Stände und das Ende der bisherigen Nutzungserlaubnis. Die Blumenhändlerin meldete im September ihre Rückkehr zum 18. September 2026.',
   status:'Der Blumenstand ist seit dem 18. September 2026 wieder dokumentiert. Die veröffentlichten Zeiten 12:00–18:00 Uhr, die Zahl der Stände und die Organisation sind nicht abschließend bestätigt.',
   source:label('https://bv-hh.de/bergedorf/documents/wochenmaerkte-13645','Bezirksversammlung – Kleine Anfrage 21-0197.01'),
   details:{'Veröffentlichter Markttag':'Freitag','Veröffentlichte Zeiten':'12:00–18:00 Uhr, nicht abschließend bestätigt. Aktueller Umfang und verbindliche Zeiten offen.'},
   additionalSources:[label(localArticle,'Lokalbericht vom 11. Juli 2026 und Rückmeldung vom 28. September'),label('https://www.biunsinnorden.de/veranstaltungen/hamburg-wochenmarkt-hamburg-nettelnburg-13005','Veröffentlichte Freitagszeiten – Veranstaltungskalender'),label('https://www.happycow.net/reviews/wochenmarkt-hamburg-207670/719355','Verzeichniseintrag zur Anschrift'),label('https://www.hamburg.de/branchenbuch/hamburg/eintrag/101301131/','Hamburg.de – Branchenbuch (vom Betreiber genannter Verweis)'),contacts]}),
];

export function marketHoursOn(item,date) {
  const info=item.marketInfo;
  if (!info?.hours) return null;
  const special=info.exceptions.find(entry=>entry.date===date);
  return special ? special.hours : info.weekdays.includes(dayOf(date)) ? info.hours : null;
}
export function filterWeeklyMarkets(items,{place='',weekday='',type='',today=false,date=berlinMarketDate()}={}) {
  const picked=weekday===''?null:nextMarketWeekday(date,weekday);
  return items.filter(item=>
    (!place||item.place===place)&&(!type||item.marketInfo.type===type)&&
    (!picked||marketHoursOn(item,picked)||(!today&&!item.marketInfo.hours&&item.marketInfo.publishedHours&&item.marketInfo.weekdays.includes(Number(weekday))))&&(!today||(!picked||picked===date)&&marketHoursOn(item,date)));
}
export const marketHoursLabel = hours => hours ? hours.join('–')+' Uhr' : 'Keine bestätigten aktuellen Marktzeiten';
export function marketRegularLabel(item) {
  const {weekdays,hours,publishedHours}=item.marketInfo;
  if(!hours&&publishedHours)return weekdays.map(day=>days[day]).join(' und ')+', '+marketHoursLabel(publishedHours)+' (veröffentlicht, nicht abschließend bestätigt)';
  return hours ? weekdays.map(day=>days[day]).join(' und ')+', '+marketHoursLabel(hours) : marketHoursLabel(null);
}
export const upcomingMarketExceptions = (item,date=berlinMarketDate()) => item.marketInfo.exceptions.filter(entry=>entry.date>=date);

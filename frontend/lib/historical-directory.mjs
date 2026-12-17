import {historicalCanonicalId,places,directoryNumbers as directoryNumberRows} from './historical-register.mjs';
import media from './historical-media-4.json' with {type:'json'};
import {historicalLocationPoints as pointRows} from './historical-map-points.mjs';
import {historicalStreets as streetReferenceRows} from './historical-streets.mjs';

const collator=new Intl.Collator('de',{sensitivity:'base',numeric:true});
const exactPointById=new Map(pointRows.filter(p=>!p.landmark).toReversed().map(p=>[p.id,p]));
const mappedIds=new Set(exactPointById.keys());
const knownStreetNames=[
 'Alte Holstenstraße','Lohbrügger Landstraße','Sachsentor','Mendelstraße','Weidenbaumsweg','Neuer Weg',
 'Holtenklinkerstraße','Holtenklinker Straße','Neue Straße','Brunnenstraße','Bergedorfer Schloßstraße',
 'Vierlandenstraße','Rappoltweg','Wentorfer Straße','Große Straße','Bergstraße','Gojenbergsweg',
 'August-Bebel-Straße','Serrahnstraße','Reinbeker Weg','Möörkenweg','Bergedorfer Straße','Hassestraße',
 'Binnenfeldredder','Ladenbeker Furtweg','Chrysanderstraße','Sander Straße','Köhnckeweg','Wiebekingweg',
 'Leuschnerstraße','Stuhlrohrstraße','Kurt-A.-Körber-Chaussee','Krusestraße','Ernst-Mantius-Straße',
 'Arnoldistieg','Am Bahnhof','Hinterm Graben','Am Brink','Weberade','Kirchwerder Landweg','Kirchwerder Elbdeich',
 'Grandkoppel','Höperfeld','Höperstieg','Richard-Linde-Weg','Osterrade','Ochsenwerder Elbdeich','Spadenländer Elbdeich','Ochsenwerder Kirchendeich','Brookdeich','Mohnhof',
 'Boberger Furtweg','Serrahn','Frascatiplatz','Reetwerder','Holtenklinker Straße','Lohbrügger Markt'
].sort((a,b)=>b.length-a.length);
const addressConflict=/widersprüch|umstritten|abweichend|unvereinbar|oder\s+(?:heute|laut|die|dem)|(?:zwischen|gegenüber)\s+.*\s+oder\s+/i;
const areaCue=/\b(ecke|gegenüber|neben|beim|höhe|bereich|umfeld|einkaufszentrum|ekz|ladenzeile|bahnhof|keh(re|r)|ende|parkplatz|pavillon|komplex|gelände|platz|kreuzung|fluss|ufer|brücke)\b/i;
const roadAliases={'Holtenklinkerstraße':'Holtenklinker Straße'};

export const locationCategoryLabels={
 documented:{symbol:'●',label:'Standort gut belegt',shape:'circle',description:'Adresse und heutiger Kartenbezug sind belegt; die historische Gebäudefläche kann davon abweichen.'},
 address:{symbol:'■',label:'Anschrift bekannt',shape:'square',description:'Straße und Hausnummer liegen vor; die historische Gebäudeposition ist noch nicht sicher zugeordnet.'},
 street:{symbol:'▲',label:'Straße bekannt',shape:'triangle',description:'Der Straßenbezug ist bekannt, eine Hausnummer oder genaue Stelle fehlt.'},
 witness:{symbol:'●',label:'Standort durch Zeitzeugenaussage bestätigt',shape:'circle',description:'Die Position ist aus persönlicher Erinnerung bestätigt. Die historische Hausnummer kann offen sein.'},
 approximate:{symbol:'◆',label:'Ungefährer Bereich bekannt',shape:'diamond',description:'Ein Bereich oder Orientierungspunkt ist überliefert; er ist keine genaue historische Standortmarke.'},
 conflicting:{symbol:'?',label:'Standortangaben widersprüchlich',shape:'question',description:'Konkrete, voneinander abweichende Standortangaben müssen geklärt werden.'},
 unknown:{symbol:'○',label:'Standort unbekannt',shape:'empty',description:'Es liegt keine ausreichende geografische Zuordnung für eine Kartenmarke vor.'}
};

export function historicalStreet(place){
 if(place.mapStreet)return place.mapStreet;
 const text=String(place.address||'');
 if(/Neue Straße[\s\S]*heute (?:Umfeld )?Neuer Weg/i.test(text))return 'Neuer Weg';
 if(/(?:frühere|ehemalige) Große Straße[\s\S]*heutige Alte Holstenstraße/i.test(text))return 'Alte Holstenstraße';
 return knownStreetNames.find(name=>new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i').test(text))||'';
}
export const historicalStreetReferenceName=name=>roadAliases[name]||name;
export function historicalHouseNumberKnown(place){
 const street=historicalStreet(place),address=String(place.address||'');
 if(!street)return false;
 const escaped=street.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 return new RegExp(escaped+'\\s+\\d{1,4}[a-z]?(?:\\s*[/–-]\\s*\\d{1,4}[a-z]?)?','i').test(address);
}
export function historicalLocationCategory(place){
 const address=String(place.address||'');
 const point=exactPointById.get(place.id);
 if(point?.referenceAddress||point?.radius)return point.precision;
 if(historicalStreet(place)==='Grandkoppel'&&!point)return 'street';
 if(place.geolocationStatus==='unknown'||/^(?:standort|anschrift|genaue (?:anschrift|lage)|adresse) (?:offen|unbekannt|nicht geklärt)/i.test(address))return 'unknown';
 if(addressConflict.test(address))return 'conflicting';
 if(point?.precision==='address')return 'address';
 if(point?.precision==='approximate')return 'approximate';
 if(point?.precision==='conflicting')return 'conflicting';
 if(mappedIds.has(place.id))return 'documented';
 if(place.geolocationStatus==='address_documented')return 'address';
 if(historicalStreet(place))return 'street';
 if(areaCue.test(address)||place.recordType==='address_complex')return 'approximate';
 return 'unknown';
}
export function historicalResearchNeeds(place){
 const questions=(place.openQuestions||[]).join(' '),address=String(place.address||''),category=historicalLocationCategory(place),needs=[];
 const add=(id,label,question)=>needs.push({id,label,question});
 if(!historicalStreet(place))add('street','Straßenname','Welche Straße oder welcher historische Bereich war es?');
 if(!historicalStreet(place)&&!areaCue.test(address))add('address','Anschrift','Welche Anschrift oder örtliche Zuordnung ist bekannt?');
 if(!historicalHouseNumberKnown(place))add('house-number','Hausnummer','Welche historische Hausnummer oder Hauseinheit ist bekannt?');
 if(category!=='documented')add('position','Genaue Gebäudeposition','Wo befand sich der Eingang oder das betreffende Gebäude genau?');
 if(/name|bezeichnung|schreibweise/i.test(questions))add('historic-name','Historischer Name','Welche Bezeichnung oder Schreibweise ist zusätzlich belegt?');
 if(/frühere (?:oder spätere )?(?:bezeichnung|namen)|spätere (?:bezeichnung|namen)|schreibvariante|namensfolge|alias/i.test(questions))add('alternate-name','Frühere oder spätere Bezeichnung','Welche frühere oder spätere Bezeichnung gehört zu welcher Nutzungsphase?');
 if(/betreiber|inhaber|wer führte/i.test(questions)||!(place.phases||[]).some(p=>/betreiber|inhaber/i.test([p.statement,p.name].join(' '))))add('operator','Betreiber oder Inhaber','Wer betrieb oder besaß den Ort?');
 if(/zeitraum|jahr|eröffn|schließ|nutzungsfolge|betriebsjahr/i.test(questions)){
  if(/eröffn|eröffnungsjahr|beginn/i.test(questions))add('opening-year','Eröffnungsjahr','Wann wurde der Ort eröffnet?');
  if(/schließ|schließungsjahr|ende der nutzung/i.test(questions))add('closing-year','Schließungsjahr','Wann endete der Betrieb oder die Nutzung?');
  if(/betreiberwechsel|betreiber- und nutzungsfolge|wechsel/i.test(questions))add('operator-change','Betreiberwechsel','Welche Betreiberwechsel oder Nutzungsphasen gab es?');
  if(!needs.some(n=>['opening-year','closing-year','operator-change'].includes(n.id)))add('period','Betriebszeitraum','In welchen Jahren bestand der Betrieb?');
 }
 if(/art der einrichtung|betriebsart|nutzung|konzept/i.test(questions))add('type','Art der Einrichtung','Welche Art von Einrichtung oder Nutzung ist belegt?');
 if(/veranstaltung|musik|tanz|programm/i.test(questions))add('events','Veranstaltungen','Welche Veranstaltungen oder Angebote fanden dort statt?');
 const hasImages=(place.images||[]).some(id=>media.some(m=>m.id===id));
 if(!hasImages||/foto|bildmaterial|fotografie/i.test(questions))add('photos','Historische Fotografien','Gibt es historische Fotografien und Informationen zu Aufnahmezeit und Rechten?');
 if(/quelle|original|zeitungsartikel|archiv|dokument|beleg/i.test(questions))add('documents','Historische Dokumente','Gibt es datierte Anzeigen, Zeitungsartikel oder andere Originalbelege?');
 if(/gesellschaftliche bedeutung|soziale bedeutung|begegnungskultur/i.test(questions))add('social-meaning','Gesellschaftliche Bedeutung','Welche Rolle spielte der Ort im Zusammenleben?');
 if(category==='conflicting'||/widersprüch|abweichend|umstritten/i.test(questions))add('conflict','Widersprüchliche Angaben','Welche der abweichenden Standortangaben lässt sich belegen?');
 return [...new Map(needs.map(n=>[n.id,n])).values()];
}
export const historicalDirectoryEntries=[...places].sort((a,b)=>collator.compare(a.name,b.name)||a.id.localeCompare(b.id));
export const historicalDirectoryDistricts=[...new Set(places.map(p=>p.district))].sort((a,b)=>collator.compare(a,b));
export const historicalDirectoryKinds=[...new Set(places.map(p=>p.kind))].sort((a,b)=>collator.compare(a,b));
export const historicalDirectoryStreets=[...new Set(places.map(p=>historicalStreet(p)).filter(Boolean))].sort((a,b)=>collator.compare(a,b));
export const historicalDirectoryNumberById=new Map(Object.entries(directoryNumberRows));
export const historicalDirectoryNumber=id=>historicalDirectoryNumberById.get(id)||'—';
export function filterHistoricalDirectory({query='',district='',street='',kind='',accuracy='',needs=[],includePhotosMissing=false,includeHistoricalNames=false}={}){
 const number=String(query).trim().match(/^(?:Nr\.?\s*)?(\d{3})$/i)?.[1];
 const numericId=number ? historicalCanonicalId(Object.keys(directoryNumberRows).find(id=>directoryNumberRows[id]===number)) : undefined;
 const q=String(query).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('de').trim();
 return historicalDirectoryEntries.filter(p=>{
  const placeStreet=historicalStreet(p),category=historicalLocationCategory(p),placeNeeds=historicalResearchNeeds(p);
  const hay=[p.name,...(p.aliases||[]),...(includeHistoricalNames?[placeStreet,...(p.priorAddresses??[p.priorAddress]),...p.phases.map(phase=>phase.name)]:[]),p.address,p.district,p.kind,p.socialFunction,...(p.phases||[]).map(x=>x.period)].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('de');
  return (!q||(number?p.id===numericId:q.split(/\s+/).every(word=>hay.includes(word))))&&(!district||p.district===district)&&(!street||placeStreet===street)&&(!kind||p.kind===kind)&&(!accuracy||category===accuracy)&&needs.every(id=>placeNeeds.some(n=>n.id===id))&&(!includePhotosMissing||placeNeeds.some(n=>n.id==='photos'));
 });
}
export function historicalDirectoryStats(){
 const counts={documented:0,address:0,street:0,witness:0,approximate:0,conflicting:0,unknown:0};
 for(const p of places)counts[historicalLocationCategory(p)]++;
 const pointCounts={documented:0,address:0,witness:0,approximate:0,conflicting:0};
 for(const place of places.filter(p=>exactPointById.has(p.id))){const point=exactPointById.get(place.id);pointCounts[point.precision||'documented']++}
 const roads=new Set(streetReferenceRows.filter(s=>(s.results||[]).length).map(s=>s.name));
 const streetReferenced=places.filter(p=>!exactPointById.has(p.id)&&roads.has(historicalStreetReferenceName(historicalStreet(p)))&&['street','address','conflicting','approximate'].includes(historicalLocationCategory(p)));
 return {total:places.length,mapped:exactPointById.size,streetReferenced:streetReferenced.length,mapEntries:exactPointById.size+streetReferenced.length,counts,pointCounts,landmarks:pointRows.filter(p=>p.landmark).length,unlocated:places.length-exactPointById.size-streetReferenced.length};
}
export function historicalMapPoint(id){return exactPointById.get(id)||null}

const hvv='https://www.hvv.de/';
const sbahn='https://www.hvv.de/de/ueber-uns/der-hvv/zahlen-daten-fakten/qualitaetsmonitor/s-bahn';
const autobahn='https://www.autobahn.de/planen-bauen/projekt/a25-sanierungsarbeiten-an-vier-hamburger-anschlussstellen';
const districtTraffic='https://bv-hh.de/bergedorf/documents/strassenverkehrsbehoerdliche-anordnungen-27644';
const allermoeheAccess='https://bv-hh.de/bergedorf/documents/anordnungen-der-strassenverkehrsbehoerde-vum-127940';
const localParking='https://mein-bergedorf.de/anreise-parken/';
const chargeMap='https://www.hamburg.de/verkehr/auto-strasse/e-ladesaeulen';
const roadIndex='https://www.autobahn-online.de/a25.html';
const osm=(type,id)=>'https://www.openstreetmap.org/'+type+'/'+id;
const ref=(url,label)=>({url,label});
const point=(lat,lon,coordinateSource)=>({lat,lon,coordinateSource});
const reviewed='2026-12-23';
const row=(id,name,mobilityKind,place,address,description,source,details={})=>({
 id,name,mobilityKind,place,address,description,source,category:'mobilitaet',
 checkedOn:reviewed,status:'Quelle am 23.12.2026 geprüft',...details,
});

export const tourismMobilityKinds=[
 {id:'rail',symbol:'S',label:'Bahnhöfe und S-Bahn'},
 {id:'bus',symbol:'BUS',label:'Bus und Umstieg'},
 {id:'road',symbol:'A',label:'Autobahnanschlüsse und Zufahrten'},
 {id:'parking',symbol:'PKW',label:'Parkhäuser und Parkplätze'},
 {id:'ride',symbol:'P+R',label:'Park and Ride'},
 {id:'charging',symbol:'E',label:'Laden und Ladepunktkarten'},
 {id:'coach',symbol:'RB',label:'Reisebusse'},
 {id:'car',symbol:'CAR',label:'Autovermietung und Carsharing'},
 {id:'cycle',symbol:'RAD',label:'Fahrradverleih'},
 {id:'taxi',symbol:'T',label:'Taxistände'},
];

const existingKinds={'hvv-arrival':'rail','cambio-bergedorf':'car','sixt-bergedorf':'car','radstation':'cycle','stadtrad':'cycle'};
export const mobilityKindFor=item=>item.mobilityKind??existingKinds[item.id];
export const listedMobilityItems=(items,selected)=>items.filter(item=>{
 const kind=mobilityKindFor(item);
 return !kind||selected.has(kind);
});

const stations=[
 ['bahnhof-bergedorf','Bahnhof Hamburg-Bergedorf','Bergedorf','Weidenbaumsweg 14, 21029 Hamburg',point(53.489832,10.206171,'https://www.bahnhof.de/hamburg-bergedorf')],
 ['s-nettelnburg','S-Bahn Nettelnburg','Neuallermöhe','Zugänge Edith-Stein-Platz und Friedrich-Frank-Bogen',point(53.4879745,10.1809464,osm('node',3376301005))],
 ['s-allermoehe','S-Bahn Allermöhe','Neuallermöhe','Zugang am Fleetplatz',point(53.4903136,10.159302,osm('node',3128456543))],
 ['s-mittlerer-landweg','S-Bahn Mittlerer Landweg','Billwerder','Mittlerer Landweg',point(53.4981636,10.1310392,osm('node',260549776))],
 ['s-billwerder-moorfleet','S-Bahn Billwerder-Moorfleet','Billwerder / Moorfleet','Zugang Alter Landweg',point(53.5159437,10.0963039,osm('node',3376301003))],
].map(([id,name,place,address,position])=>row(id,name,'rail',place,address,
 id==='bahnhof-bergedorf'?'Bahnknoten mit S-Bahn, Regionalverkehr und Umstieg zum ZOB. Vom Hamburger Hauptbahnhof fährt die Linie S7 direkt nach Bergedorf; die S2 ergänzt das Angebot laut hvv werktags in der Hauptverkehrszeit. Die konkrete Verbindung am Reisetag prüfen.':
 'Station im Bergedorfer S-Bahn-Korridor. Aktuelle Direktverbindungen vom Hamburger Hauptbahnhof und Betriebsänderungen in der hvv-Fahrplanauskunft prüfen.'+(id==='s-allermoehe'?' Der Kartenpunkt bezeichnet die S-Bahn-Station; die Bushaltestelle am Fleetplatz ist separat markiert.':''),
 id==='bahnhof-bergedorf'?ref('https://www.bahnhof.de/hamburg-bergedorf','Deutsche Bahn – Bahnhof Hamburg-Bergedorf'):ref(hvv,'hvv – Fahrplanauskunft'),
 {...position,barrier:id==='bahnhof-bergedorf'?'Die Deutsche Bahn führt die Aufzüge separat. Aktuellen Betrieb und Einstieg zum gewünschten Gleis vor Abfahrt prüfen.':'Stufenfreien Weg und Verfügbarkeit von Aufzügen für die gewählte Verbindung in der hvv-Auskunft prüfen.',
 additionalSources:[ref(sbahn,'hvv – Betriebskonzept S2 und S7'),...(id==='bahnhof-bergedorf'?[ref('https://www.bahnhof.de/hamburg-bergedorf/aufzuege','Deutsche Bahn – Aufzugstatus')]:[])]}));

const parkRide=[
 ['pr-bergedorf','Bergedorf','Bergedorf','Bergedorfer Straße 85a, 21033 Hamburg','bergedorf',53.48942,10.20392,406,4,'Parkhaus'],
 ['pr-nettelnburg-nord','Nettelnburg Nord','Bergedorf','Friedrich-Frank-Bogen 109, 21033 Hamburg','nettelnburg-nord',53.48884,10.18272,233,null,'Parkplatz'],
 ['pr-nettelnburg-west','Nettelnburg West','Neuallermöhe','Edith-Stein-Platz, 21035 Hamburg','nettelnburg-west',53.48752,10.17991,107,2,'Parkplatz'],
 ['pr-nettelnburg-ost','Nettelnburg Ost','Neuallermöhe','Rahel-Varnhagen-Weg 26, 21035 Hamburg','nettelnburg-ost',53.48723,10.18264,261,null,'Parkplatz'],
 ['pr-mittlerer-landweg','Mittlerer Landweg','Billwerder','Mittlerer Landweg 53, 21033 Hamburg','mittlerer-landweg-2',53.49793,10.13273,96,2,'Parkplatz'],
].map(([id,name,place,address,slug,lat,lon,count,accessible,kind])=>{
 const url='https://www.pr.hamburg/anlagen/'+slug+'/';
 return row(id,'P+R '+name,'ride',place,address,
  kind+' mit '+count+' Stellplätzen laut Betreiber.'+(accessible?' Davon '+accessible+' Behindertenstellplätze laut Betreiber.':' Anzahl der Behindertenstellplätze hier nicht bestätigt.')+' Entgeltpflichtig und für die Weiterfahrt mit dem hvv vorgesehen. Aktuelle Tarife über den Betreiber prüfen; Öffnung, Einfahrtshöhe und Ladepunkte sind hier nicht bestätigt.',
  ref(url,'P+R-Betriebsgesellschaft – Anlage und Belegung'),{
   ...point(lat,lon,url),additionalSources:[ref('https://www.pr.hamburg/preise/','P+R-Tarifübersicht')],
  });
});

const a25Directions={
 'a25-neuallermoehe-west':[10773414,682533638],
 'a25-nettelnburg':[10773444,10773438],
 'a25-bergedorf':[549828896,549828899],
 'a25-curslack':[10773561,10773563],
};

const access=[
 ['a25-allermoehe','A25 · Hamburg-Allermöhe (2)','Allermöhe',point(53.486975,10.1150523,osm('node',95915114))],
 ['a25-neuallermoehe-west','A25 · Hamburg-Neuallermöhe-West (3)','Neuallermöhe',point(53.4800291,10.1527242,osm('node',31821233))],
 ['a25-nettelnburg','A25 · Hamburg-Nettelnburg (4)','Nettelnburg',point(53.4736102,10.1770983,osm('node',29537874))],
 ['a25-bergedorf','A25 · Hamburg-Bergedorf (5)','Bergedorf',point(53.4752332,10.2052656,osm('node',1671606312))],
 ['a25-curslack','A25 · Hamburg-Curslack (6)','Curslack',point(53.4763254,10.2359117,osm('node',95915521))],
 ['a1-a25-suedost','Autobahndreieck Hamburg-Südost · A1 / A25','Anbindung aus Richtung Hamburg-Südost',point(53.5075011,10.0840169,osm('node',353885077))],
 ['a25-geesthacht','A25 · Anschluss Geesthacht (7) / B404','Geesthacht (Umland)',point(53.4568514,10.3294884,osm('node',21560170))],
].map(([id,name,place,position])=>{
 const ramps=a25Directions[id];
 const directions=ramps?' Auffahrten auf die A25 in beide Richtungen: westwärts Richtung Hamburg-Zentrum über das Dreieck Hamburg-Südost (A1), ostwärts Richtung Geesthacht.':'';
 return row(id,name,'road',place,'Autobahnanschluss',
  'Der Kartenpunkt markiert einen kartierten Anschlussknoten.'+directions+' Aktuelle Befahrbarkeit und Baustellen vor der Fahrt prüfen.',
  ref(id==='a25-allermoehe'?allermoeheAccess:id.endsWith('geesthacht')||id.endsWith('suedost')?roadIndex:autobahn,'A25 – Anschlussstellen'),
  {...position,...(ramps?{arrivalDirections:directions.trim(),additionalSources:[ref(osm('way',ramps[0]),'OpenStreetMap – Auffahrt Richtung Hamburg'),ref(osm('way',ramps[1]),'OpenStreetMap – Auffahrt Richtung Geesthacht')]}:{})});
});

export const tourismMobilityEntries=[
 ...stations,...parkRide,...access,
 row('b5-b207-bergedorf','B 5 und B 207 – Zufahrten nach Bergedorf','road','Bergedorf','Bergedorfer Straße und Wentorfer Straße',
  'Die B 5 dient der Anreise aus Richtung Hamburger Innenstadt und ist von der A 1 über Hamburg-Billstedt erreichbar. Die B 207 führt über die Wentorfer Straße aus Richtung Wentorf nach Bergedorf. Für die Anreise über die A 25 nennt das Bergedorfer Stadtmarketing die Abfahrt Hamburg-Bergedorf.',
  ref(districtTraffic,'Bezirksamt – Straßenbezeichnungen B 5 und B 207'),{additionalSources:[ref(localParking,'Mein Bergedorf – Anreise über A 1 und A 25')]}),
 row('elektro-ladekarte-hamburg','Öffentliche E-Ladesäulen in Bergedorf finden','charging','Bezirk Bergedorf','Standorte in der amtlichen Ladepunktkarte',
  'Hamburg veröffentlicht eine Karte mit Standorten und Verfügbarkeiten von Ladepunkten. In der Karte nach dem Ziel in Bergedorf suchen; Stecker, Preise und Nutzungsbedingungen beim jeweiligen Betreiber prüfen.',
  ref(chargeMap,'Stadt Hamburg – E-Ladesäulen und Verfügbarkeit')),
 row('parkhaus-sachsentor','Parkhaus Sachsentor','parking','Bergedorf','Bergedorfer Schloßstraße 10, 21029 Hamburg',
  'Die örtliche Parkübersicht nennt 455 Plätze und eine Rund-um-die-Uhr-Öffnung. Preise, Einfahrtshöhe und barrierefreie Stellplätze vor der Fahrt prüfen.',
  ref(localParking,'Mein Bergedorf – Parkhäuser und Stellplätze'),point(53.4881049,10.2145718,osm('node',544379436))),
 row('parkhaus-marktkauf','Parkhaus Marktkauf-Center','parking','Lohbrügge','Alte Holstenstraße 30–32, 21031 Hamburg',
  'Die örtliche Übersicht nennt 550 Stellplätze, Zufahrt über den Hein-Möller-Weg, geöffnet Montag bis Freitag 7:45–21 Uhr und Samstag 6:45–21 Uhr. Feiertagsregelungen, Tarife und Einfahrtshöhe vor der Fahrt prüfen.',
  ref(localParking,'Mein Bergedorf – Parkhäuser und Stellplätze'),point(53.4918596,10.2059919,osm('node',7565710641))),
 row('parkplatz-frascatiplatz','Frascatiplatz – Pkw-Parkplatz','parking','Bergedorf','Einfahrt Neuer Weg, 21029 Hamburg',
  'Laut örtlicher Parkübersicht kostenloses Pkw-Parken; Sonderveranstaltungen können den Platz sperren. Beschilderung vor Ort beachten. Für Reisebusse und Fahrzeuge über 3,5 t ist eine Ausnahmegenehmigung erforderlich.',
  ref(localParking,'Mein Bergedorf – Pkw-Parkplatz Frascatiplatz'),
  {...point(53.4836291,10.2105254,osm('way',154286838)),additionalSources:[ref('https://www.hamburg.de/service/info/111101485/','Bezirksamt – Regeln für Reisebusse und Fahrzeuge über 3,5 t')]}),
 row('zob-bergedorf','ZOB Bergedorf','bus','Bergedorf','Weidenbaumsweg, am Bahnhof Bergedorf',
  'Zentraler Umstieg zwischen der S-Bahn und den Buslinien in den Bezirk. Abfahrtsbereich und barrierefreie Verbindung für die konkrete Fahrt im hvv prüfen. Der Kartenpunkt dient der Orientierung am Bahnhofszugang.',ref(hvv,'hvv – Haltestellen und Abfahrten'),point(53.489705,10.2065022,osm('way',130537805))),
 row('bus-allermoehe','Busknoten S Allermöhe','bus','Neuallermöhe','Fleetplatz / Stellbrinkweg',
  'Umstieg zwischen der S-Bahn und den Bussen in Neuallermöhe. Der Kartenpunkt bezeichnet die Haltestelle am Fleetplatz; weitere Abfahrten liegen am Stellbrinkweg. Zugang und Abfahrt im hvv prüfen.',ref(hvv,'hvv – Haltestellen und Abfahrten'),point(53.4903655,10.1587682,osm('node',3956573063))),
 row('ccb-parkhaus','Parkhaus City Center Bergedorf','parking','Bergedorf','Bergedorfer Straße 105, 21029 Hamburg',
  'Der Betreiber nennt für das Einkaufszentrum insgesamt 1.200 Parkplätze und einen Einstiegspreis ab 0,50 Euro für Kundinnen und Kunden. Die Angabe gilt für das Center insgesamt. Der Kartenpunkt zeigt die Parkhauseinfahrt am Weidenbaumsweg. Einfahrtshöhe, Öffnungszeiten, Tarife und Einzelkapazität vor der Fahrt beim Betreiber prüfen.',
  ref('https://www.citycenter-bergedorf.de/de/anfahrt/','CCB – Anfahrt und Parken'),point(53.4890558,10.2063028,osm('node',1378667060))),
 row('reisebus-frascatiplatz','Frascatiplatz – Reisebusse mit Ausnahmegenehmigung','coach','Bergedorf','Frascatiplatz am Neuen Weg, 21029 Hamburg',
  'Für Reisebusse und Fahrzeuge über 3,5 t gilt grundsätzlich ein Fahr- und Halteverbot. Vor dem Befahren oder Parken einen formlosen schriftlichen Antrag mit Unternehmensname und Anschrift des Firmensitzes beim Fachamt Verbraucherschutz, Gewerbe und Umwelt stellen. Das Amt nennt E-Mail, Post oder Fax. Kontakt: Verbraucherschutz@bergedorf.hamburg.de. Die schriftliche Entscheidung abwarten. Gebühr laut Amt: 20 Euro für ein bis drei zusammenhängende Tage. Richtwert für die Bearbeitung: etwa drei Werktage per E-Mail und fünf per Post. Eine allgemeine Haltefreigabe zum Ein- oder Aussteigen ergibt sich daraus nicht.',
  ref('https://www.hamburg.de/service/info/111101485/','Bezirksamt – Ausnahmegenehmigung, Antrag und Gebühren'),
  point(53.4836291,10.2105254,osm('way',154286838))),
 row('reisebus-buspoint','Buspoint Hamburg – Reisebusparkplatz','coach','Rothenburgsort (außerhalb des Bezirks)','Reginenstraße 18, 20539 Hamburg',
  'Gewerblicher Reisebusparkplatz außerhalb Bergedorfs. Der Anbieter gibt einen Betrieb rund um die Uhr an; Preise, Kapazität und Reservierung direkt klären. Der Parkplatz ist eine Ergänzung zur Reiseplanung außerhalb des Zielbezirks.',
  ref('https://buspoint-hamburg.de/de/contact','Buspoint Hamburg – Kontakt, Lage und Öffnung'),
  {...point(53.5379236,10.0290994,'https://buspoint-hamburg.de/de/contact'),commercial:true,outside:'Außerhalb des Bezirks Bergedorf'}),
 row('taxi-bahnhof-bergedorf','Taxistand am Bahnhof Bergedorf','taxi','Bergedorf','Bahnhofsvorplatz, Weidenbaumsweg',
  'In OpenStreetMap erfasster Taxistand vor dem Bahnhof. Die Karte zeigt die Lage; Besetzung und Verfügbarkeit schwanken.',ref(osm('node',1916396358),'OpenStreetMap – Taxistand'),point(53.4895513,10.2072259,osm('node',1916396358))),
];

import {cityWalkMapPoints,cityWalkRoutes} from './tourism-city-walks.mjs';
import {hikeMapPoints,hikeMapRoutes} from './tourism-hikes.mjs';

export const tourismMapRoutes=[
 ...hikeMapRoutes,
 ...cityWalkRoutes,
 {id:'vierlaender-kirchentour',itemId:'kirchentour',name:'Vierländer Kirchentour',color:'#c72a35',officialLengthKm:28,lineLengthMeters:30263,geometryFile:'vierlaender-kirchentour.geojson',sourceUrl:'https://www.openstreetmap.org/relation/7398284',sourceLabel:'OpenStreetMap-Radroute R4 (ODbL 1.0)',officialUrl:'https://www.entdeckerrouten.org/vier-und-marschlande-route-4/',officialLabel:'Originalbeschreibung und GPX beim Herausgeber'},
 {id:'geschichtskontor-audiotour',itemId:'geschichtskontor',name:'Audiotour Serrahn',officialUrl:'https://geschichts-kontor.de/audiotour_serrahn/',officialLabel:'Audiotour beim Kultur- & Geschichtskontor',geometryStatus:'Keine geprüfte Routengeometrie; belegte Einzelstationen werden markiert.'}
];

// Die BUKEA-Bodenlehrpfad-Datei enthält neben Informationstafeln drei Wege,
// die zusätzlich in der GÖP-Routenebene geführt werden. Auf der Karte bleiben
// die Tafeln sichtbar; die auswählbaren GÖP-Linien sind die einzige Darstellung
// der vier Boberger Wanderrouten.
export const isBobergReferenceFeatureVisible=feature=>feature?.properties?.lehrpfad==='Boberg'&&feature?.properties?.objektart==='tafel';
export const isSelectedGopNatureRoute=(feature,activeIds,selectedIds)=>{
 const id=feature?.properties?.id;
 return Boolean(id&&activeIds.has(id)&&selectedIds.has(id));
};

export const getTourismRouteStationBounds=(routeId,points=tourismRouteMapPoints)=>{
 const routePoints=points.filter(point=>point.routeId===routeId);
 if(!routePoints.length)return null;
 return [[Math.min(...routePoints.map(point=>point.lat)),Math.min(...routePoints.map(point=>point.lon))],[Math.max(...routePoints.map(point=>point.lat)),Math.max(...routePoints.map(point=>point.lon))]];
};

// Stationen mit OpenStreetMap-Objekt und Koordinatenquelle; fehlende Quellenpunkte
// bleiben bewusst ohne erfundene Marker.
export const tourismRouteMapPoints=[
 ...hikeMapPoints,
 ...cityWalkMapPoints,
 {id:'kirchentour-st-petri',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:1,name:'Kirche St. Petri und Pauli zu Bergedorf',lat:53.4890227,lon:10.21109,coordinateSource:'https://www.openstreetmap.org/way/102019930'},
 {id:'kirchentour-oel-gas',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:3,name:'Öl- und Gasförderung',lat:53.4670509,lon:10.1903331,coordinateSource:'https://www.openstreetmap.org/node/2584032983'},
 {id:'kirchentour-rieckhaus',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:4,name:'Das Rieck Haus',lat:53.4593484,lon:10.2144852,coordinateSource:'https://www.openstreetmap.org/way/55612046'},
 {id:'kirchentour-curslack',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:5,name:'Kirche St. Johannis zu Curslack',lat:53.4489402,lon:10.227797,coordinateSource:'https://www.openstreetmap.org/way/83289976'},
 {id:'kirchentour-gedenkstaette',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:6,name:'KZ-Gedenkstätte Neuengamme · Alternativstrecke',lat:53.4276477,lon:10.2267294,coordinateSource:'https://www.openstreetmap.org/way/201326502',alternative:true},
 {id:'kirchentour-windkraft',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:7,name:'Windkraftanlagen Neuengamme',lat:53.4495707,lon:10.2633883,coordinateSource:'https://www.openstreetmap.org/node/7118548129'},
 {id:'kirchentour-altengamme',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:8,name:'Kirche St. Nicolai zu Altengamme',lat:53.4295671,lon:10.2700151,coordinateSource:'https://www.openstreetmap.org/way/101558362'},
 {id:'kirchentour-schoepfwerk',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:9,name:'Am Schöpfwerk',lat:53.4350671,lon:10.3049648,coordinateSource:'https://www.openstreetmap.org/way/556371055'},
 {id:'kirchentour-kirchwerder',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:10,name:'Kirche St. Severini zu Kirchwerder',lat:53.4185719,lon:10.1983625,coordinateSource:'https://www.openstreetmap.org/way/102047392'},
 {id:'kirchentour-hof-eggers',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:11,name:'Hof Eggers',lat:53.41076,lon:10.21998,coordinateSource:'https://www.openstreetmap.org/way/172120370'},
 {id:'kirchentour-neuengamme',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:12,name:'Kirche St. Johannis zu Neuengamme',lat:53.4451336,lon:10.2219379,coordinateSource:'https://www.openstreetmap.org/way/24434360'},
 {id:'kirchentour-alter-bahnhof',routeId:'vierlaender-kirchentour',itemId:'kirchentour',number:13,name:'Kassengebäude des ersten Bergedorfer Bahnhofs',lat:53.4846646,lon:10.2119206,coordinateSource:'https://www.openstreetmap.org/way/246359255'},
 {id:'audiotour-st-petri',routeId:'geschichtskontor-audiotour',itemId:'geschichtskontor',number:1,name:'Die Kirche St. Petri und Pauli',lat:53.4890227,lon:10.21109,coordinateSource:'https://www.openstreetmap.org/way/102019930',officialUrl:'https://geschichts-kontor.de/audiotour_serrahn_1/'},
 {id:'audiotour-holstentor',routeId:'geschichtskontor-audiotour',itemId:'geschichtskontor',number:2,name:'Mühlenstau und Holstentor',lat:53.48925,lon:10.21025,coordinateSource:'https://www.openstreetmap.org/?mlat=53.48925&mlon=10.21025#map=19/53.48925/10.21025',positionSourceUrl:'https://geschichts-kontor.de/wp-content/uploads/2022/11/Karte_Audiotour_Serrahn_Einstieg.jpg',positionApproximate:true,officialUrl:'https://geschichts-kontor.de/audiotour_serrahn_2/'},
 {id:'audiotour-serrahn',routeId:'geschichtskontor-audiotour',itemId:'geschichtskontor',number:3,name:'Am Serrahn',lat:53.4890845,lon:10.2087105,coordinateSource:'https://www.openstreetmap.org/node/4825846717',officialUrl:'https://geschichts-kontor.de/audiotour_serrahn_3/'},
 {id:'audiotour-neuer-hafen',routeId:'geschichtskontor-audiotour',itemId:'geschichtskontor',number:4,name:'Der neue Hafen',lat:53.48848,lon:10.20808,coordinateSource:'https://www.openstreetmap.org/?mlat=53.48848&mlon=10.20808#map=19/53.48848/10.20808',positionSourceUrl:'https://geschichts-kontor.de/wp-content/uploads/2022/11/Karte_Audiotour_Serrahn_Einstieg.jpg',positionApproximate:true,officialUrl:'https://geschichts-kontor.de/audiotour_serrahn_4/'},
 {id:'audiotour-schleusengraben',routeId:'geschichtskontor-audiotour',itemId:'geschichtskontor',number:5,name:'Der Schleusengraben',lat:53.4869,lon:10.20768,coordinateSource:'https://www.openstreetmap.org/?mlat=53.4869&mlon=10.20768#map=19/53.4869/10.20768',positionSourceUrl:'https://geschichts-kontor.de/wp-content/uploads/2022/11/Karte_Audiotour_Serrahn_Einstieg.jpg',positionApproximate:true,officialUrl:'https://geschichts-kontor.de/audiotour_serrahn_5/'},
 {id:'audiotour-kornmuehle',routeId:'geschichtskontor-audiotour',itemId:'geschichtskontor',number:6,name:'Kornmühle und Lohmühle',lat:53.4887679,lon:10.2104721,coordinateSource:'https://www.openstreetmap.org/way/175147649',officialUrl:'https://geschichts-kontor.de/audiotour_serrahn_6/'},
 {id:'audiotour-schloss',routeId:'geschichtskontor-audiotour',itemId:'geschichtskontor',number:7,name:'Das Bergedorfer Schloss',lat:53.48948,lon:10.21231,coordinateSource:'https://www.openstreetmap.org/?mlat=53.48948&mlon=10.21231#map=19/53.48948/10.21231',positionSourceUrl:'https://geschichts-kontor.de/wp-content/uploads/2022/11/Karte_Audiotour_Serrahn_Einstieg.jpg',positionApproximate:true,officialUrl:'https://geschichts-kontor.de/audiotour_serrahn_7/'},
 {id:'berg-museum',itemId:'berg-museumslandschaft',name:'Bergedorf Museum · Bergedorfer Schlossstraße 4',lat:53.4896553,lon:10.2126303,coordinateSource:'https://www.openstreetmap.org/relation/2201357'},
 {id:'rieck-haus-museum',itemId:'berg-museumslandschaft',name:'Freilichtmuseum Rieck Haus · Curslacker Deich 284',lat:53.4593484,lon:10.2144852,coordinateSource:'https://www.openstreetmap.org/way/55612046'},
 {id:'geschichtskontor-reetwerder-8',itemId:'geschichtskontor',name:'Ausstellungen und Verkauf · Reetwerder 8',lat:53.4907112,lon:10.2097163,coordinateSource:'https://www.openstreetmap.org/way/210038261'},
 {id:'geschichtskontor-reetwerder-17',itemId:'geschichtskontor',name:'Archiv und Geschäftsräume · Reetwerder 17',lat:53.4910571,lon:10.2098747,coordinateSource:'https://www.openstreetmap.org/node/2597534206'},
 {id:'bergedorfer-schiffsanleger',itemId:'schifffahrtslinie',itemIds:['schifffahrtslinie','atg','vierlaender-ewer'],name:'Bergedorfer Fahrgastanleger · Serrahn',lat:53.4886693,lon:10.2090276,coordinateSource:'https://www.openstreetmap.org/node/9659748670'},
 {id:'sternwarte-sonnenbau',itemId:'sternwarte-fuehrung',name:'Sonnenbau · Treffpunkt öffentlicher Führungen',lat:53.4801286,lon:10.2409859,coordinateSource:'https://www.openstreetmap.org/way/40038355'},
 {id:'schifffahrtslinie-buero',itemId:'schifffahrtslinie',name:'Verkaufsbüro · Alte Holstenstraße 64',lat:53.4896344,lon:10.2093701,coordinateSource:'https://www.openstreetmap.org/node/6508962811'}
];

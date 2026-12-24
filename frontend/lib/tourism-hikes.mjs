import {tourismHikes} from './tourism-hikes-data.mjs';

export const hikeGeometryFile='bille-wanderungen.geojson';
const osm={url:'https://www.openstreetmap.org/copyright',label:'© OpenStreetMap-Mitwirkende, ODbL 1.0'};
const hvv={url:'https://www.hvv.de/de/fahrplaene',label:'hvv · Fahrplanauskunft'};
const reinbek={url:'https://www.schloss-reinbek.de/',label:'Schloss Reinbek · Besichtigung und Café'};
const toilets={url:'https://www.stadtreinigung.hamburg/stadtsauberkeit/oeffentliche-toiletten/',label:'Stadtreinigung Hamburg · öffentliche Toiletten'};
export const hikeNumber=meters=>(meters/1000).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
const hikingTime=meters=>{const minutes=Math.round(meters/4000*12)*5;return minutes<60?minutes+' Min.':Math.floor(minutes/60)+' Std. '+(minutes%60?minutes%60+' Min.':'');};

export const hikeEntries=tourismHikes.map(route=>({
 id:route.id,name:route.name,place:'Bergedorf und Umgebung',category:'rundgaenge',categoryLinks:['rad'],
 checkedOn:'2026-12-24',mapRouteId:route.id,routeLengthKm:route.meters/1000,gpxFile:route.id+'.gpx',
 description:`Tourenvorschlag von Bergedorf gemeinsam · ${hikeNumber(route.meters)} km · ca. ${hikingTime(route.meters)} reine Gehzeit bei 4 km/h. ${route.kind}, ${route.difficulty.toLowerCase()}. ${route.note}`,
 address:route.kind==='Streckenwanderung'?'Bergedorfer Schloss ↔ Schloss Reinbek':'Start und Ziel am Bergedorfer Schloss',
 supplementalDescription:route.kind==='Streckenwanderung'?
  'In beide Richtungen begehbar. An- und Rückreise über die S-Bahnhöfe Bergedorf und Reinbek. Vom Bahnhof Reinbek fährt die S2 Richtung Hamburg nach Bergedorf, in Gegenrichtung die S2 Richtung Aumühle. Verbindung am Reisetag im hvv prüfen. Einkehr im Bereich beider Schlosszentren; Öffnungszeiten sowie Toiletten am Ziel vorab prüfen.':
  (route.legMeters.length===2?`Hinweg ${hikeNumber(route.legMeters[0])} km, Rückweg ${hikeNumber(route.legMeters[1])} km. `:'')+
  'Start und Ziel zu Fuß vom S-Bahnhof Bergedorf erreichbar. Einkehr im Bergedorfer Zentrum möglich. Öffnungszeiten und öffentliche Toiletten am Start vorab prüfen.',
 outside:'Die Darstellung umfasst auch die Abschnitte außerhalb Hamburgs.',
 barrier:'Unebene und stellenweise schmale Wege, Treppen oder Steigung sind möglich. Eine durchgängige Eignung für Kinderwagen oder Rollstuhl ist nicht bestätigt. Für Familien Gehzeit und Wegzustand nach der eigenen Erfahrung einplanen.',
 routeGeometryStatus:'Aus dem OpenStreetMap-Fußwegenetz mit FOSSGIS/OSRM berechnet. Das Höhenprofil und durchgängige Oberflächenmerkmale sind nicht verifiziert. Sperrungen und Beschilderung vor Ort gehen vor.',
 source:{url:route.source,label:route.sourceLabel},additionalSources:[osm,hvv,reinbek,toilets],
 routeStations:route.stations.map((station,index)=>({number:index+1,name:station.name,itemId:station.itemId,mapPointId:route.id+'-'+(index+1)})),
 hike:true,
}));

export const hikeMapRoutes=tourismHikes.map(route=>({
 ...route,itemId:route.id,geometryFile:hikeGeometryFile,lineLengthMeters:route.meters,ownHike:true,
 sourceUrl:osm.url,sourceLabel:osm.label,officialUrl:route.source,officialLabel:route.sourceLabel,
}));
export const hikeMapPoints=tourismHikes.flatMap(route=>route.stations.map((station,index)=>({
 id:route.id+'-'+(index+1),routeId:route.id,itemId:route.id,number:index+1,
 name:station.name,lat:station.lat,lon:station.lon,coordinateSource:station.source,
})));

export function matchesHikeFilters(route,maxKm,difficulty,kind){
 return (!maxKm||route.meters<=Number(maxKm)*1000)&&(!difficulty||route.difficulty===difficulty)&&(!kind||route.kind===kind);
}

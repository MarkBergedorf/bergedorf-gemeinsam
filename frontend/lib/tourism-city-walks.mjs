import {cityWalks} from './tourism-city-walks-data.mjs';
import {hikeNumber} from './tourism-hikes.mjs';

export const cityWalkGeometryFile='bergedorfer-stadtrundgaenge.geojson';
const osm={url:'https://www.openstreetmap.org/copyright',label:'© OpenStreetMap-Mitwirkende, ODbL 1.0'};
const gpxSource='https://www.entdeckerrouten.org/wp-content/uploads/2023/12/bergdedorf_grosse-runde.gpx';
const stationId=(route,index)=>route.id+'-entdeckerpunkt-'+(index+1);

export const cityWalkRoutes=cityWalks.map(route=>({
 ...route,itemId:route.id,geometryFile:cityWalkGeometryFile,lineLengthMeters:route.meters,ownHike:true,cityWalk:true,
 sourceUrl:osm.url,sourceLabel:osm.label,officialLabel:'EntdeckerRouten · Originalbeschreibung und Karte',
}));

export const cityWalkMapPoints=cityWalks.flatMap(route=>route.stations.map((station,index)=>({
 id:stationId(route,index),routeId:route.id,itemId:route.id,number:index+1,
 name:station.name,lat:station.lat,lon:station.lon,description:station.description,
 coordinateSource:`https://www.openstreetmap.org/?mlat=${station.lat}&mlon=${station.lon}#map=18/${station.lat}/${station.lon}`,approximateNote:'Orientierungspunkt beim beschriebenen Entdeckerpunkt.',
 relatedItemId:station.itemId,
})));

export function cityWalkItemPatch(route,item){
 const minutes=Math.round(route.meters/4000*12)*5;
 const length=hikeNumber(route.meters);
 const previous=route.id==='grosse-bergedorfer-runde'?item.description.split(' Für die Große Runde')[0]:item.description;
 const routeNote='Eigener, auf OpenStreetMap-Fußwegen berechneter Verlauf ab und bis S-Bahnhof Bergedorf. Die Entdeckerpunkte folgen der Reihenfolge des Herausgebers; einzelne Wege und Zugänge können von seiner Route abweichen. Die Weiterverwendungslizenz für die Original-GPX-Datei ist hier nicht geklärt.';
 return {
  description:previous+' Kartenroute von Bergedorf gemeinsam: '+length+' km, ca. '+minutes+' Minuten reine Gehzeit bei 4 km/h.',
  routeGeometryStatus:routeNote,routeDuration:'Ca. '+minutes+' Minuten ohne Besichtigungen',
  mapRouteId:route.id,routeGeometryFile:cityWalkGeometryFile,gpxFile:'bergedorf-'+route.id+'.gpx',
  categoryLinks:[...new Set([...(item.categoryLinks??[]),'rad'])],
  status:'Eigene Kartenroute · Schutzgebietsregeln, Sperrungen und Wegzustand vor Ort beachten.',
  routeStations:route.stations.map((station,index)=>({number:index+1,name:station.name,description:station.description,itemId:station.itemId||undefined,mapPointId:stationId(route,index)})),
  additionalSources:[...(item.additionalSources??[]),osm,...(route.id==='grosse-bergedorfer-runde'?[{url:gpxSource,label:'EntdeckerRouten · Original-GPX zur Großen Runde'}]:[])],
 };
}

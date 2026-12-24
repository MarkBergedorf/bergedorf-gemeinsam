import {tourismProtectedAreaAsset} from '../lib/tourism-protected-areas.mjs';
import {editorialShareCatalog, shareExcerpt} from '../lib/editorial-sharing.mjs';
import {guide, rentHref} from '../lib/rent-guide.mjs';

// These chapters are already public via the rental guide's fragment routes.
// Give each one a server-visible URL as well, even when it has no share button.
export function editorialBuildEntries(state) {
  const entries=editorialShareCatalog(state);
  for(const chapter of guide.sections){
    const href=rentHref.chapter(chapter.number);
    if(entries.has(href))continue;
    const body=chapter.blocks.find(block=>block.type==='p'&&block.text)?.text??chapter.title;
    entries.set(href,{href,slug:'mietkosten-abschnitt-'+chapter.number,title:chapter.number+'. '+chapter.title,
      description:shareExcerpt(body),body,area:'Mietkosten bei Grundsicherung'});
  }
  return [...entries.values()];
}

export const publicGeometry=[
  [tourismProtectedAreaAsset,'Amtliche Grenzen ausgewählter Naturschutzgebiete'],
  ['bergedorf-boundary.geojson','Bezirksgrenze Bergedorf'],
  ['bergedorf-stadtteile.geojson','Stadtteilgrenzen'],
  ['history-infrastructure.geojson','Historische Karteninfrastruktur'],
  ['bodenlehrpfad-boberg.geojson','Boberger Bodenlehrpfad und Informationstafeln'],
  ['goep-naturwege-boberg.geojson','Boberger Wanderrouten'],
  ['marschbahndamm-route.geojson','Marschbahndamm'],
  ['vierlaender-bahndamm-route.geojson','Vierländer Bahndamm'],
  ['vierlaender-kirchentour.geojson','Vierländer Kirchentour'],
  ['bergedorfer-stadtrundgaenge.geojson','Bergedorfer Spaziergang und Große Bergedorfer Runde'],
  ['bille-wanderungen.geojson','Schloss-zu-Schloss- und Bille-Wanderungen'],
];

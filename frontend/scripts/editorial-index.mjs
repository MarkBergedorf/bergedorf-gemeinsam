import {tourismMobilityKinds,mobilityKindFor} from '../lib/tourism-mobility.mjs';
import {tourismMapLegend,tourismCategorySymbols} from '../lib/tourism-map-legend.mjs';
import {tourismCategories,tourismHighlights,tourismById} from '../lib/tourism-data.mjs';
import {lonelinessFundingSources,projectStatus} from '../lib/loneliness-projects.mjs';
import {historyMapEditorialHref,historyMapLegendHtml} from './editorial-history-map.mjs';
import {historyTopics} from '../lib/history-overview.mjs';
import {editorialHistoryScript,editorialNavigation,editorialStylesheet} from './editorial-navigation.mjs';
import {editorialIndexLabel,editorialIndexPath} from '../lib/editorial-index-path.mjs';
import {publicGeometry} from './editorial-coverage.mjs';
import {socialOffers,socialLocations,getSocialVisitSites,getSocialFacilityOffers} from '../lib/social-directory.mjs';
import {editorialDetails} from './editorial-details.mjs';
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {platformUrl, shareAsset, shareUrl} from '../lib/editorial-sharing.mjs';
import {gazetteerEntries, placePageHref} from '../lib/gazetteer.mjs';
import {tourismItems} from '../lib/tourism-data.mjs';
import {tourismItemHref,tourismVisitPlans} from '../lib/tourism-navigation.mjs';
import {eventOccurrences, eventHref} from '../lib/events.mjs';

export const escape = text => String(text).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const base = new URL(platformUrl).pathname;
const pathOf = entry => new URL(shareUrl(entry)).pathname;
const safeUrl = value => typeof value==='string' && /^https:\/\//u.test(value);
const geography = new Map(gazetteerEntries.map(item=>[placePageHref(item.id),item]));
const tourism = new Map(tourismItems.filter(item=>!item.hidden).map(item=>[tourismItemHref(item.id),item]));
const events = new Map(eventOccurrences.map(item=>[eventHref(item),item]));
const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

const socialOffersByHref=new Map(socialOffers.map(offer=>['#soziales/angebot/'+offer.id,offer]));
function details(entry) {
  let socialOffer=socialOffersByHref.get(entry.href);
  const facility=socialOffer?socialLocations.get(socialOffer.facilityId):
    entry.href.startsWith('#soziales/einrichtung/')?socialLocations.get(entry.href.split('/').at(-1)):null;
  if(facility){
    const matching=getSocialFacilityOffers(facility);
    socialOffer??=matching.length===1?matching[0]:undefined;
    const sources=[
      {url:socialOffer?.source??facility.source,label:'Quelle zum Angebot oder zur Einrichtung'},
      ...(socialOffer?getSocialVisitSites(socialOffer):[facility]).map(site=>({url:site.positionUrl,label:'Kartenposition '+(site.address??site.name)})),
      ...(facility.additionalSources??[]).map(url=>({url,label:'Weiterführender Beleg'})),
    ].filter(source=>safeUrl(source.url));
    const notes=[
      facility.provider&&'Träger: '+facility.provider,
      socialOffer?.contactAddress&&'Kontaktanschrift: '+socialOffer.contactAddress,
      socialOffer?.fax&&'Fax: '+socialOffer.fax,
      ...(socialOffer?.contacts??[]).map(contact=>[contact.label,contact.address,contact.phone,contact.email,contact.fax&&'Fax '+contact.fax].filter(Boolean).join(' · ')),
      socialOffer?.email&&'E-Mail: '+socialOffer.email,
      socialOffer?.areas?.length&&'Zuständige Sozialräume: '+socialOffer.areas.join(', '),
      facility.externalLocation&&'Besuchsort außerhalb des Bezirks Bergedorf',
    ].filter(Boolean);
    return {notes,sources};
  }

  const geo=geography.get(entry.href);
  if(geo)return {
    about:{'@type':'Place',name:geo.name},
    sources:geo.sources.filter(source=>safeUrl(source.url))
      .map(source=>({url:source.url,label:source.label,locator:[source.publisher,source.locator].filter(Boolean).join(' · ')})),
    notes:[geo.kindLabel,geo.districts.length?'Stadtteile: '+geo.districts.join(', '):'',geo.aliases.length?'Weitere Namen: '+geo.aliases.join(', '):'',geo.ambiguity,...(geo.openQuestions??[])].filter(Boolean)
  };
  const offer=tourism.get(entry.href);
  if(offer){
    const market=offer.marketInfo;
    const recurring=market?.type==='weekly' && market.hours?.length===2;
    const notes=market ? [
      ...Object.entries(market.details??{}).filter(([key])=>key!=='Ansprechpartner').map(([key,value])=>key+': '+value),
      ...(market.exceptions??[]).map(item=>item.date+' · '+item.reason+(item.hours?' ('+item.hours.join('–')+' Uhr)':'')),
    ] : [];
    const about={'@type':'Place',name:offer.name,...(offer.address?{address:offer.address}:{})};
    if(Number.isFinite(offer.lat)&&Number.isFinite(offer.lon)&&safeUrl(offer.coordinateSource)){
      about.geo={'@type':'GeoCoordinates',latitude:offer.lat,longitude:offer.lon};
      notes.push('Kartenzuordnung: '+offer.lat+', '+offer.lon);
    }
    if(recurring)about.openingHoursSpecification=market.weekdays.map(day=>({
      '@type':'OpeningHoursSpecification',dayOfWeek:'https://schema.org/'+days[day],opens:market.hours[0],closes:market.hours[1],
    }));
    return {about,notes,sources:[offer.source,...(offer.additionalSources??[])].filter(item=>safeUrl(item?.url))};
  }
  const event=events.get(entry.href);
  if(event&&safeUrl(event.sourceUrl)&&event.startsAt&&event.location)return {
    about:{'@type':'Event',name:entry.title,startDate:event.startsAt,...(event.endsAt?{endDate:event.endsAt}:{}),
      location:{'@type':'Place',name:event.location}},
    notes:[event.startsAt,...(event.endsAt?[event.endsAt]:[])],
    sources:[{url:event.sourceUrl,label:'Offizielle Veranstaltungsinformation'}],
  };
  return {notes:[],sources:[]};
}

export function buildEditorialIndex(entries) {
  const primary=new Map();
  const byHref=new Map(entries.map(entry=>[entry.href,entry]));
  const preferred=entry=>{
    const params=new URLSearchParams(entry.href.split('?')[1]);
    if(entry.href.startsWith('#einsamkeit/stadtteile/t10-6?')&&params.has('ansicht')&&params.has('ort')){
      return byHref.get('#einsamkeit/stadtteile/t10-6?ort='+encodeURIComponent(params.get('ort')));
    }
    if(entry.href.startsWith('#tourismus/karte?')&&params.has('ort')){
      return entries.find(other=>other.href.startsWith('#tourismus/')&&!other.href.includes('?') &&
        other.title===entry.title.replace(/ auf der Tourismuskarte$/u,''));
    }
  };
  const key=entry=>entry.title+'\n'+entry.body;
  for(const entry of entries) if(!preferred(entry)&&!primary.has(key(entry))) primary.set(key(entry),entry);
  return entries.map(entry=>{
    const canonical=preferred(entry)??primary.get(key(entry))??entry;
    return {entry,canonical,indexable:canonical===entry};
  });
}

const originalPath = entry => base+entry.href;
const routeParent = href => {
  const split=href.indexOf('?');
  if(split!==-1)return href.slice(0,split);
  const slash=href.lastIndexOf('/');
  return slash===-1?'':href.slice(0,slash);
};
const rootRoute = href => href.split(/[/?]/u,1)[0];

function editorialLink(entry) {
  return '<a href="'+escape(originalPath(entry))+'">'+escape(entry.title)+'</a> '+
    '<a class="reading-version" href="'+escape(pathOf(entry))+'" aria-label="'+escape('Leseansicht: '+entry.title)+'">Leseansicht</a>';
}

export function buildDirectoryTree(entries) {
  const byHref=new Map(entries.map(entry=>[entry.href,{entry,children:[]}]));
  const roots=new Map();
  for(const node of byHref.values()){
    let parent=routeParent(node.entry.href);
    while(parent&&!byHref.has(parent))parent=routeParent(parent);
    if(parent)byHref.get(parent).children.push(node);
    else {
      const root=rootRoute(node.entry.href);
      if(!roots.has(root))roots.set(root,[]);
      roots.get(root).push(node);
    }
  }
  return roots;
}

function renderDirectoryBranch(nodes) {
  return '<ul class="directory-branches">'+nodes.map(({entry,children})=>
    '<li><div class="directory-entry">'+editorialLink(entry)+'</div>'+
    (children.length?renderDirectoryBranch(children):'')+'</li>').join('')+'</ul>';
}

export function editorialPage(record,links) {
  const {entry,canonical}=record;
  const {notes,sources,about}=details(canonical);
  const schema={
    '@context':'https://schema.org','@type':'WebPage',name:entry.title,
    url:shareUrl(canonical),description:entry.description,inLanguage:'de',
    isPartOf:{'@type':'WebSite',name:'Bergedorf gemeinsam',url:platformUrl},
    ...(about?{about}:{}),...(sources.length?{citation:sources.map(source=>source.url)}:{}),
  };
  const mapLayers=entry.href==='#geschichte?view=map' ?
    publicGeometry.filter(([file])=>['bergedorf-boundary.geojson','history-infrastructure.geojson'].includes(file)) : null;
  const placeIndex=entry.href==='#geschichte/orte';
  const historyIndex=entry.href==='#geschichte?historyType=historical';
  const contextual=mapLayers ?
    '<h2>Kartendaten</h2><ul>'+mapLayers.map(([file,label])=>'<li><a href="'+base+'assets/'+escape(file)+'">'+escape(label)+' (GeoJSON)</a></li>').join('')+'</ul>'
    : placeIndex ? '<h2>Orte im Verzeichnis</h2><ul>'+gazetteerEntries.map(place=>{
      const href=placePageHref(place.id);
      return '<li><a href="'+escape(links.get(href)??base+href)+'">'+escape(place.name)+'</a> · <a href="'+escape(base+href)+'">Originalansicht</a></li>';
    }).join('')+'</ul>'
    : historyIndex ? '<h2>Historische Beiträge</h2><ul>'+historyTopics.map(topic=>{
      const href='#geschichte/artikel/'+topic.id;
      return '<li><a href="'+escape(links.get(href)??base+href)+'">'+escape(topic.title)+'</a></li>';
    }).join('')+'</ul>'
    : '';
  const content=mapLayers||placeIndex||historyIndex ? contextual : entry.body.split(/\n\n/u).map(text=>'<p>'+escape(text)+'</p>').join('\n');
  const projectReference=entry.href==='#einsamkeit/mitwirkung'?
    '<section><h2>Förderwege und Beratung – Verfügbarkeit vor Antrag prüfen</h2><ul>'+
      lonelinessFundingSources.map(({name,detail,url,status})=>'<li><strong>'+escape(name)+'</strong><p>'+
        escape(detail)+'</p><p>'+escape(status)+' <a href="'+escape(url)+'">Originalquelle</a></p></li>').join('')+
    '</ul><h2>Statussystem und Bedeutung</h2><ol>'+
      projectStatus.map(([name,description])=>'<li><strong>'+escape(name)+'</strong> '+escape(description)+'</li>').join('')+'</ol></section>':'';
  const tourismGuide=['#tourismus','#tourismus/karte'].includes(entry.href)?
    '<section><h2>Kartenzeichen und Kategorien</h2><dl>'+
    tourismMapLegend.map(([symbol,label,description])=>'<dt>'+escape(symbol+' · '+label)+'</dt><dd>'+escape(description)+'</dd>').join('')+
    tourismCategories.map(category=>'<dt>'+escape(tourismCategorySymbols[category.id])+'</dt><dd>'+escape(category.label)+'</dd>').join('')+
    '</dl><h2>Besuch planen</h2>'+tourismVisitPlans.map(plan=>
      '<section><h3>'+escape(plan.duration+' · '+plan.title)+'</h3><p>'+escape(plan.description)+'</p><ul>'+
      plan.itemIds.map(id=>'<li><a href="'+escape(links.get(tourismItemHref(id))??base+tourismItemHref(id))+'">'+escape(tourismById(id).name)+'</a></li>').join('')+
      '</ul></section>').join('')+'<h2>10 Highlights in Bergedorf</h2><ul>'+tourismHighlights.map(highlight=>{
      const item=tourismById(highlight.itemIds[0]);
      const href=tourismItemHref(item.id);
      return '<li><a href="'+escape(links.get(href)??base+href)+'">'+escape(highlight.title)+'</a><p>'+escape(item.description)+'</p></li>';
    }).join('')+'</ul></section>':'';
  const mobilityGuide=entry.href==='#tourismus/mobilitaet'?
    '<section><h2>Anreise und Parken</h2>'+tourismMobilityKinds.map(kind=>
      '<section><h3>'+escape(kind.symbol+' · '+kind.label)+'</h3><ul>'+
      tourismItems.filter(item=>!item.hidden&&mobilityKindFor(item)===kind.id).map(item=>{
        const href=tourismItemHref(item.id);
        return '<li><a href="'+escape(links.get(href)??base+href)+'">'+escape(item.name)+'</a></li>';
      }).join('')+'</ul></section>').join('')+'</section>':'';
  const notesHtml=notes.length ? '<h2>Weitere Angaben</h2><ul>'+notes.map(note=>'<li>'+escape(note)+'</li>').join('')+'</ul>' : '';
  const sourceHtml=sources.length&&!tourism.has(canonical.href) ? '<h2>Quellen</h2><ul>'+sources.map(source=>'<li><a href="'+escape(source.url)+'">'+escape(source.label??source.url)+'</a>'+ (source.locator?' · '+escape(source.locator):'')+'</li>').join('')+'</ul>' : '';
  return {
    robots:'index, follow',
    canonical:shareUrl(canonical),
    html:'<article><h1>'+escape(entry.title)+'</h1>'+content+notesHtml+sourceHtml+editorialDetails(entry,escape,links)+
      (entry.href===historyMapEditorialHref?historyMapLegendHtml:'')+projectReference+tourismGuide+mobilityGuide+'</article>',
    schema:JSON.stringify(schema).replace(/</gu,'\\u003c'),
  };
}

export async function writeEditorialIndex(dist,records) {
  const primary=records.filter(record=>record.indexable).map(record=>record.entry);
  const groups=Map.groupBy(primary,entry=>entry.area);
  const folder=resolve(dist,editorialIndexPath);
  await mkdir(folder,{recursive:true});
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
    [platformUrl+'wissen/',...primary.map(shareUrl)].map(url=>'<url><loc>'+escape(url)+'</loc></url>').join('\n')+'\n</urlset>\n';
  const tree=[...buildDirectoryTree(primary)].map(([route,nodes])=>({
    route,nodes,label:nodes.find(node=>node.entry.href===route)?.entry.title??nodes[0].entry.area,
  })).sort((a,b)=>a.label.localeCompare(b.label,'de'));
  // Keep the former public topic anchors usable after regrouping entries by their actual route.
  const legacy=new Map();
  [...groups.keys()].sort((a,b)=>a.localeCompare(b,'de')).forEach((label,i)=>{
    const route=rootRoute(groups.get(label)[0].href);
    if(!legacy.has(route))legacy.set(route,[]);
    legacy.get(route).push('thema-'+(i+1));
  });
  const geometry='<section><h2>Öffentliche Kartendaten und Routen</h2><p>Die GeoJSON-Dateien enthalten die Koordinaten und Eigenschaften der Kartenebenen.</p><ul>'+publicGeometry.map(([file,label])=>'<li><a href="'+base+'assets/'+escape(file)+'">'+escape(label)+' (GeoJSON)</a></li>').join('')+'</ul></section>';
  const jumps=tree.map(({route,label})=>'<li><a href="#bereich-'+escape(route.slice(1))+'">'+escape(label)+'</a></li>').join('');
  const grouped=tree.map(({route,nodes,label})=>{
    const overview=nodes.find(node=>node.entry.href===route);
    const heading=overview?editorialLink(overview.entry):escape(label);
    const rest=nodes.flatMap(node=>node===overview?node.children:[node]);
    return '<section id="bereich-'+escape(route.slice(1))+'">'+
      (legacy.get(route)??[]).map(id=>'<span class="directory-legacy-anchor" id="'+id+'"></span>').join('')+
      '<h2 class="directory-entry">'+heading+'</h2>'+renderDirectoryBranch(rest)+'</section>';
  }).join('\n');
  const index=`<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="index, follow"><title>${editorialIndexLabel} · Bergedorf gemeinsam</title>
<link rel="canonical" href="${platformUrl+editorialIndexPath}"><link rel="stylesheet" href="${editorialStylesheet}"><script src="${editorialHistoryScript}" defer></script></head>
<body class="editorial-directory" id="oben">
${editorialNavigation(escape)}
<main class="page-width"><h1>${editorialIndexLabel}</h1>
<p>Der Titel öffnet den gewählten Inhalt der Bürgerplattform. Über „Leseansicht“ ist der Inhalt auch als HTML ohne JavaScript zugänglich.</p>
<nav id="themen" aria-label="Themen im Inhaltsverzeichnis"><ul>${jumps}<li><a href="#kartendaten">Kartendaten und Routen</a></li></ul></nav>
${grouped}${geometry.replace('<section>','<section id="kartendaten">')}</main>
<footer><div class="page-width"><a href="${base}">Zur Bürgerplattform</a><a href="${base+editorialIndexPath}" aria-current="page">${editorialIndexLabel}</a></div></footer></body></html>\n`;
  const data=primary.map(entry=>({title:entry.title,description:entry.description,topic:entry.area,url:shareUrl(entry),image:platformUrl+shareAsset(entry)}));
  await Promise.all([
    writeFile(resolve(dist,'sitemap.xml'),xml),
    writeFile(resolve(folder,'index.html'),index),
    writeFile(resolve(folder,'inhalte.json'),JSON.stringify(data,null,2)+'\n'),
  ]);
}

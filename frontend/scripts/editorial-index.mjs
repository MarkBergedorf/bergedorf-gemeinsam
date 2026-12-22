import {editorialIndexLabel,editorialIndexPath} from '../lib/editorial-index-path.mjs';
import {publicGeometry} from './editorial-coverage.mjs';
import {editorialDetails} from './editorial-details.mjs';
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {platformUrl, shareAsset, shareUrl} from '../lib/editorial-sharing.mjs';
import {gazetteerEntries, placePageHref} from '../lib/gazetteer.mjs';
import {tourismItems} from '../lib/tourism-data.mjs';
import {tourismItemHref} from '../lib/tourism-navigation.mjs';
import {eventOccurrences, eventHref} from '../lib/events.mjs';

export const escape = text => String(text).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const base = new URL(platformUrl).pathname;
const pathOf = entry => new URL(shareUrl(entry)).pathname;
const safeUrl = value => typeof value==='string' && /^https:\/\//u.test(value);
const geography = new Map(gazetteerEntries.map(item=>[placePageHref(item.id),item]));
const tourism = new Map(tourismItems.filter(item=>!item.hidden).map(item=>[tourismItemHref(item.id),item]));
const events = new Map(eventOccurrences.map(item=>[eventHref(item),item]));
const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function details(entry) {
  const geo=geography.get(entry.href);
  if(geo)return {
    about:{'@type':'Place',name:geo.name},
    sources:geo.sources.filter(source=>safeUrl(source.url))
      .map(source=>({url:source.url,label:source.label,locator:source.locator})),
    notes:[geo.ambiguity,...(geo.openQuestions??[])].filter(Boolean)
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

export function editorialPage(record,home,links) {
  const {entry,canonical}=record;
  const {notes,sources,about}=details(canonical);
  const schema={
    '@context':'https://schema.org','@type':'WebPage',name:entry.title,
    url:shareUrl(canonical),description:entry.description,inLanguage:'de',
    isPartOf:{'@type':'WebSite',name:'Bergedorf gemeinsam',url:platformUrl},
    ...(about?{about}:{}),...(sources.length?{citation:sources.map(source=>source.url)}:{}),
  };
  const content=entry.body.split(/\n\n/u).map(text=>'<p>'+escape(text)+'</p>').join('\n');
  const notesHtml=notes.length ? '<h2>Weitere Angaben</h2><ul>'+notes.map(note=>'<li>'+escape(note)+'</li>').join('')+'</ul>' : '';
  const sourceHtml=sources.length ? '<h2>Quellen</h2><ul>'+sources.map(source=>'<li><a href="'+escape(source.url)+'">'+escape(source.label??source.url)+'</a>'+ (source.locator?' · '+escape(source.locator):'')+'</li>').join('')+'</ul>' : '';
  const navigation='<nav aria-label="Redaktionelles Verzeichnis"><a href="'+base+'wissen/index.html">Alle öffentlichen Themen und Beiträge</a>'+(entry===home?'':' · <a href="'+pathOf(home)+'">Bergedorf gemeinsam</a>')+'</nav>';
  return {
    robots:'index, follow',
    canonical:shareUrl(canonical),
    html:navigation+'<article><h1>'+escape(entry.title)+'</h1>'+content+notesHtml+sourceHtml+editorialDetails(entry,escape,links)+'</article>',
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
  const sections=[...groups].sort(([a],[b])=>a.localeCompare(b,'de')).map(([group,entries])=>
    '<section><h2>'+escape(group)+'</h2><ul>'+entries.map(entry=>'<li><a href="'+pathOf(entry)+'">'+escape(entry.title)+'</a></li>').join('\n')+'</ul></section>');
  const geometry='<section><h2>Öffentliche Kartendaten und Routen</h2><p>Die GeoJSON-Dateien enthalten die Koordinaten und Eigenschaften der Kartenebenen.</p><ul>'+publicGeometry.map(([file,label])=>'<li><a href="'+base+'assets/'+escape(file)+'">'+escape(label)+' (GeoJSON)</a></li>').join('')+'</ul></section>';
  const headings=[...groups.keys()].sort((a,b)=>a.localeCompare(b,'de'));
  const jumps=headings.map((label,i)=>'<li><a href="#thema-'+(i+1)+'">'+escape(label)+'</a></li>').join('');
  const grouped=sections.map((section,i)=>section.replace('<section>','<section id="thema-'+(i+1)+'">')).join('\n');
  const index=`<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="index, follow"><title>${editorialIndexLabel} · Bergedorf gemeinsam</title>
<link rel="canonical" href="${platformUrl+editorialIndexPath}"><link rel="stylesheet" href="${base}assets/editorial-index.css"></head>
<body class="editorial-directory">
<header><div class="page-width"><a class="brand-name" href="${base}">Bergedorf gemeinsam</a><p>Unabhängige Bürgerplattform</p></div></header>
<main class="page-width"><h1>${editorialIndexLabel}</h1>
<nav aria-label="Themen im Inhaltsverzeichnis"><ul>${jumps}<li><a href="#kartendaten">Kartendaten und Routen</a></li></ul></nav>
${grouped}${geometry.replace('<section>','<section id="kartendaten">')}</main>
<footer><div class="page-width"><a href="${base}">Zur Bürgerplattform</a><a href="${base+editorialIndexPath}" aria-current="page">${editorialIndexLabel}</a></div></footer></body></html>\n`;
  const data=primary.map(entry=>({title:entry.title,description:entry.description,topic:entry.area,url:shareUrl(entry),image:platformUrl+shareAsset(entry)}));
  await Promise.all([
    writeFile(resolve(dist,'sitemap.xml'),xml),
    writeFile(resolve(folder,'index.html'),index),
    writeFile(resolve(folder,'inhalte.json'),JSON.stringify(data,null,2)+'\n'),
  ]);
}

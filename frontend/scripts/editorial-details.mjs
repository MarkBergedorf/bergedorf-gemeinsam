import {tourismProtectedAreaIds,tourismProtectedAreaAsset,tourismProtectedAreaAttribution,tourismProtectedAreaSource,tourismProtectedAreaLicense} from '../lib/tourism-protected-areas.mjs';
import {lonelinessArticles,lonelinessSources} from '../lib/loneliness-articles.mjs';
import {lonelinessIndex} from '../lib/loneliness.mjs';
import {pensionEditorialSections,pensionEditorialSources,wealthAssessmentTable} from '../lib/pension-editorial.mjs';
import {rentChapterSources,rentSources} from '../lib/rent-chapter-sources.mjs';
import {regionalNewsMedia} from '../lib/news-media.mjs';
import {historicalPlaces, historicalPlaceHref, historicalSources, historicalMedia, publishableGalleryVariants} from '../lib/loneliness-local.mjs';
import {historicalArticlePresentation} from '../lib/historical-article-presentation.mjs';
import {historicalMapPointsFor} from '../lib/historical-map-points.mjs';
import {tourismItems, tourismMarkers} from '../lib/tourism-data.mjs';
import {tourismRouteMapPoints} from '../lib/tourism-map-routes.mjs';
import {tourismItemHref,tourismPrimarySource,additionalTourismSources,relatedTourismCategories,tourismCategoryHref,tourismStationLinks,uniqueTourismLinks} from '../lib/tourism-navigation.mjs';
import {lonelinessHelpOffers} from '../lib/loneliness-help.mjs';
import {eventOccurrences, eventHref, eventSeriesById, eventPrice, eventTimeLabel} from '../lib/events.mjs';
import {directoryCatalog} from '../lib/directory.mjs';
import {guide, rentHref, rentTopics, rentValues} from '../lib/rent-guide.mjs';
import pension from '../lib/pension-data.json' with {type:'json'};
import population from '../lib/pension-population.json' with {type:'json'};
import {distributionYears, pensionCapital, pensionDistribution} from '../lib/pension-model.mjs';
import state from '../pages/public-state.json' with {type:'json'};

const tourismByHref=new Map(tourismItems.filter(item=>!item.hidden).map(item=>[tourismItemHref(item.id),item]));
const mediaById=new Map(historicalMedia.map(item=>[item.id,item]));
const lonelinessByRoute=new Map(lonelinessIndex.map(node=>[node.href,lonelinessArticles[node.id]]));
const historicByHref=new Map(historicalPlaces.map(place=>[historicalPlaceHref(place.id),place]));
const events=new Map(eventOccurrences.map(event=>[eventHref(event),event]));
const directory=directoryCatalog({...state,documents:[]});
const directoryByHref=new Map(directory.flatMap(item=>[item,...item.offers]).map(item=>[item.href,item]));
const number=(value,digits=3)=>new Intl.NumberFormat('de-DE',{maximumFractionDigits:digits}).format(value);
const billion=value=>number(value/1e9)+' Mrd. €';

export function editorialDetails(entry,escape,links) {
  const clean=value=>escape(String(value??'').replace(/\*\*/gu,''));
  const anchor=(href,label)=>links.has(href)?'<a href="'+escape(links.get(href))+'">'+clean(label)+'</a>':clean(label);
  const external=(url,label)=>typeof url==='string'&&/^https?:\/\//u.test(url)?
    '<a href="'+escape(url)+'">'+clean(label)+'</a>':clean(label);
  const paragraphs=values=>values.filter(Boolean).map(value=>'<p>'+clean(value)+'</p>').join('');
  const facts=pairs=>'<dl>'+pairs.filter(([,value])=>value!==null&&value!==undefined&&value!=='').map(([label,value])=>
    '<dt>'+clean(label)+'</dt><dd>'+clean(value)+'</dd>').join('')+'</dl>';
  const list=(items,tag='ul')=>'<'+tag+'>'+items.map(item=>'<li>'+item+'</li>').join('')+'</'+tag+'>';
  const table=(title,headers,rows)=>'<table><caption>'+clean(title)+'</caption><thead><tr>'+
    headers.map(cell=>'<th scope="col">'+clean(cell)+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(([first,...rest])=>'<tr><th scope="row">'+clean(first)+'</th>'+rest.map(cell=>'<td>'+clean(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const markdown=value=>String(value??'').split(/(\[[^\]]+\]\(https:\/\/[^\s)]+\))/gu).map(part=>{
    const link=part.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/u);
    return link?external(link[2],link[1]):clean(part);
  }).join('');
  const blocks=items=>items.map(block=>{
    switch(block.type){
      case 'p':return '<p>'+markdown(block.text)+'</p>';
      case 'heading':return '<h3>'+markdown(block.text)+'</h3>';
      case 'ol':case 'ul':return list(block.items.map(markdown),block.type);
      case 'table':return table('',block.rows[0],block.rows.slice(1));
      default:throw Error('Nicht unterstützter redaktioneller Block: '+block.type);
    }
  }).join('');
  const [route,query]=entry.href.split('?');
  const put=(title,html)=>'<section><h2>'+clean(title)+'</h2>'+html+'</section>';

  if(route.startsWith('#mietkosten')){
    const topic=rentTopics.find(topic=>route==='#mietkosten/thema/'+topic.id);
    const requested=Number(route.split('/')[2]);
    const sections=topic?guide.sections.filter(item=>topic.sections.includes(item.number))
      :route.startsWith('#mietkosten/abschnitt/')?guide.sections.filter(item=>item.number===requested):guide.sections;
    const full=route==='#mietkosten'||route==='#mietkosten/uebersicht';
    let html=full||route==='#mietkosten/einleitung'?put('Einleitung',blocks(guide.intro)):'';
    if(full)html+=put('Einzelkapitel',list(sections.map(item=>anchor(rentHref.chapter(item.number),item.number+'. '+item.title))));
    if(full||topic||route.startsWith('#mietkosten/abschnitt/')){
      html+=sections.map(item=>put(item.number+'. '+item.title,blocks(item.blocks)+'<h3>Rechtsgrundlagen und Nachweise</h3>'+list(rentChapterSources(item.number).map(source=>external(source.url,source.title)))+'<p>'+anchor(rentHref.sources,'Prüfumfang und vollständiges Quellenverzeichnis')+'</p>')).join('');
    }
    if(full||route==='#mietkosten/redaktion'||route==='#mietkosten/quellen'||route==='#mietkosten/fragen'){
      html+=put('Zusammenfassung, Fragen und Quellen',blocks(guide.tail));
    }
    if(full||route==='#mietkosten/richtwerte'){
      html+=put('Hamburger Richtwerte',table('Bruttokaltmiete',['Haushalt','Euro'],rentValues.map(([label,value])=>[label,number(value,2)])));
    }
    if(route==='#mietkosten/quellen')html+=put('Rechtsquellen und Entscheidungen',[...Map.groupBy(rentSources,source=>source.category)].map(([category,sources])=>
      '<h3>'+clean(category)+'</h3>'+list(sources.map(source=>external(source.url,source.title)+paragraphs([source.status])))).join(''));
    return html;
  }

  if(route==='#nachrichten/medien'){
    return put('Regionale Medien und Veröffentlichungen',list(regionalNewsMedia.map(item=>external(item.url,item.label)+paragraphs([item.note]))));
  }

  if(route==='#rente'||route.startsWith('#rente/')){
    const topic=route.slice('#rente/'.length);
    const full=route==='#rente'||topic==='gesamt';
    let html='';
    const sections=full?Object.entries(pensionEditorialSections):[[topic,pensionEditorialSections[topic]]];
    for(const [id,section] of sections){
      if(!section)continue;
      const tables=id==='abgabe'?[...section.tables,wealthAssessmentTable]:section.tables;
      html+=paragraphs(section.paragraphs)+(section.definitions?facts(section.definitions):'')+tables.map(item=>table(item.title,item.headers,item.rows)).join('')+
        (section.sources.length?put('Redaktionelle Quellen',list(section.sources.map(key=>{
          const [label,url]=pensionEditorialSources[key];
          return external(url,label);
        }))):'');
    }
    if(full||topic==='historie'){
      html+=put('Jahresdaten der ADG',table('Nominale Beträge in Mrd. Euro',['Jahr','Rentenausgaben','Bundesmittel','Versicherungsfremde Leistungen','Jahresfehlbetrag','Kumulierter Fehlbetrag'],
        pension.adg.map(([year,...values])=>[year,...values.map(value=>value==null?'–':number(value/1000))])));
    }
    if(full||topic==='demografie'){
      const groups=['Ab 67 Jahren · Mio.','67 bis 79 Jahre · Mio.','Ab 80 Jahren · Mio.','20 bis 66 Jahre · Mio.','Altenquotient je 100 Personen von 20 bis 66'];
      const variants=['G1L3W1','G2L2W2','G3L1W3'];
      html+=put('Bevölkerungsdaten',groups.map((label,i)=>table(label,['Jahr',...variants],
        population.map(([year,...values])=>[year===2024?'2024 · Ist':year,...variants.map((_,variant)=>values[variant*5+i]).map(value=>value==null?'–':number(value))]))).join(''));
    }
    if(full||['modell','rechner'].includes(topic)){
      html+=put('Modellrechnung für alle angebotenen Laufzeiten',paragraphs([
        'Gesamtbetrag: '+number(pensionCapital,0)+' Euro. Jahresbetrag = Gesamtbetrag ÷ Laufzeit. Monatsbetrag = Jahresbetrag ÷ 12.',
        'Die Modellrechnung verteilt einen rechnerischen Ausgangsbetrag gleichmäßig. Sie berücksichtigt weder Verzinsung, Inflation, Verwaltungskosten noch künftige Änderungen der Rentenausgaben.',
      ])+table('Modellwerte',['Laufzeit','Pro Jahr','Pro Monat','Abweichung zum DRV-Fehlbetrag 2023','Anteil am Fehlbetrag 2023'],
        distributionYears.map(years=>{const model=pensionDistribution(years);return [years+' Jahre',billion(model.annual),billion(model.monthly),billion(model.difference),number(model.percentage,1)+' %'];})));
    }
    return html;
  }

  const tourism= tourismByHref.get(entry.href)??tourismByHref.get(tourismItemHref(new URLSearchParams(query).get('ort')));
  if(tourism){
    const primary=tourismPrimarySource(tourism);
    const seenLinks=new Set();
    const sources=uniqueTourismLinks([
      {url:tourism.coordinateSource,label:'Position auf der Karte anzeigen'},
      primary,...additionalTourismSources(tourism),tourism.source,
      {url:tourism.linkOnlyRouteUrl,label:'Originalroute und GPX beim Herausgeber'},
    ],seenLinks);
    const stations=tourism.routeStations??[];
    const points=tourismRouteMapPoints.filter(point=>point.itemId===tourism.id||point.itemIds?.includes(tourism.id));
    const categories=relatedTourismCategories(tourism);
    const protection= tourismProtectedAreaIds.includes(tourism.id)?
      '<p><a href="../../assets/'+escape(tourismProtectedAreaAsset)+'">Kartendaten der Schutzgebietsgrenzen (GeoJSON)</a> · '+
      external(tourismProtectedAreaSource,tourismProtectedAreaAttribution)+' · '+external(tourismProtectedAreaLicense,'dl-de/by-2-0')+'</p>':'';
    const hike= tourism.gpxFile?
      '<p><a download href="../../assets/'+escape(tourism.gpxFile)+'">GPX-Wanderstrecke herunterladen</a> · <a href="../../assets/'+escape(tourism.routeGeometryFile??'bille-wanderungen.geojson')+'">Wegverläufe (GeoJSON)</a></p>':'';
    const hikingRelated=tourism.hikingRelated?.length?'<h3>Wandern zwischen Bergedorf und Reinbek</h3>'+list(tourism.hikingRelated.map(id=>anchor(tourismItemHref(id),tourismByHref.get(tourismItemHref(id))?.name??id))):'';
    return put('Angaben zum Angebot',paragraphs([tourism.supplementalDescription,tourism.routeGeometryStatus])+protection+hike+hikingRelated+facts([
      ['Ort',tourism.place],['Anschrift',tourism.address],['Barrierefreiheit',tourism.barrier],
      ['Geografische Einordnung',tourism.outside],['Einordnung',tourism.free],['Aktualität',tourism.status],
      ['Geprüft',tourism.checkedOn],['Fahrradangebot laut Betreiber',tourism.bikeFeatures?.join(', ')],
      ['Kartenpunkt',Number.isFinite(tourism.lat)&&Number.isFinite(tourism.lon)&&tourism.coordinateSource?tourism.lat+', '+tourism.lon:undefined],
    ])+(stations.length?'<h3>Stationen der Route</h3>'+list(stations.map(station=>{
      const name=typeof station==='string'?station:station.name;
      return (station.itemId?anchor(tourismItemHref(station.itemId),name):clean(name))+
        (station.description?paragraphs([station.description]):'')+(station.alternative?' · Alternativstrecke':'');
    }),'ol'):'')+
    (points.length?'<h3>Kartenpunkte</h3>'+list(points.map(point=>[clean(point.name),clean(point.lat+', '+point.lon),...tourismStationLinks(point,seenLinks).map(link=>external(link.url,link.label))].join(' · '))):'')+
    (tourism.routePlaceIds?.length?'<h3>Orte entlang der Route</h3>'+list(tourism.routePlaceIds.flatMap(id=>{
      const place=tourismByHref.get(tourismItemHref(id));
      return place?[anchor(tourismItemHref(id),place.name)]:[];
    })):'')+
    (categories.length?'<h3>Weitere Themenbereiche</h3>'+list(categories.map(id=>anchor(tourismCategoryHref(id),id))):'')+
    '<h3>Quellen und Downloads</h3>'+list(sources.map(source=>external(source.url,source.label))));
  }

  const historic=historicByHref.get(entry.href)??historicByHref.get(route+'?ort='+encodeURIComponent(new URLSearchParams(query).get('ort')??''));
  if(historic){
    const detail=historicalArticlePresentation(historic);
    const points=historicalMapPointsFor(historic.id);
    const gallery=(historic.images??[]).flatMap(id=>{
      const image=mediaById.get(id);
      if(!image)return [];
      return publishableGalleryVariants(image).map(variant=>'<li><h4>'+clean(variant.number+' · '+image.title)+'</h4>'+facts([
        ['Bildbeschreibung',variant.alt??image.alt],['Motiv',image.description],['Datierung',image.dating],
        ['Aussagewert',image.evidence],['Quelle',image.source],['Bildnachweis',image.credit],
      ])+'</li>');
    }).join('');
    const sources=historic.sources.map(id=>historicalSources[id]).filter(source=>source?.url?.startsWith('https://'));
    return put('Historische Einordnung',facts([
      ['Bezeichnungen',historic.aliases.join(' · ')],['Bezirk oder Stadtteil',historic.district],['Art',historic.kind],
      ['Standortstatus',historic.geolocationStatus],['Spätere Nutzung',historic.currentUse],['Übergang',historic.transition],
    ])+paragraphs([detail.summary])+detail.phases.map(phase=>'<h3>'+clean(phase.name)+'</h3>'+paragraphs([phase.period,phase.statement])).join('')+
    (points.length?'<h3>Kartenbezug</h3>'+list(points.map(point=>clean(point.basis)+' · '+external(point.osm,'Kartenbeleg'))):'')+
    (detail.questions.length?'<h3>Offene Recherchefragen</h3>'+list(detail.questions.map(clean)):'')+
    (sources.length?'<h3>Öffentliche Quellen</h3>'+list(sources.map(source=>external(source.url,source.title)+(source.locator?' · '+clean(source.locator):''))):'')+
    (gallery?'<h3>Beschreibungen freigegebener Fotografien</h3><ul>'+gallery+'</ul>':''));
  }

  const event=events.get(entry.href);
  if(event){
    return put('Termin und Teilnahme',facts([
      ['Veranstalter',eventSeriesById(event.seriesId)?.organizer],['Zeit',eventTimeLabel(event)+' · Europe/Berlin'],
      ['Gebiet',event.location],['Treffpunkt',event.meetingPoint],['Wegstrecke',event.route],
      ['Preis',eventPrice(event)],['Weitere Kosten',event.additionalCosts],['Anmeldefrist',event.registrationDeadline],
      ['Freie Plätze',event.availability],['Barrierefreiheit',event.accessibility],['Altersvorgaben',event.ageRequirements],
    ])+external(event.sourceUrl,'Offizielle Veranstaltungsinformationen und Anmeldung'));
  }

  const organisation=directoryByHref.get(entry.href);
  if(organisation){
    const fields=Object.entries(organisation.details??{}).filter(([label])=>/^(?:Zeiten|Kapazität|Ausstattung|Zugänglichkeit|Bedingungen|Vermietung|Angebot)/iu.test(label));
    return put('Öffentliche Einrichtungsangaben',facts([
      ['Kategorie',organisation.category],['Ort',organisation.place],['Anschrift',organisation.address],...fields,
    ])+external(organisation.source,'Quelle der redaktionellen Angaben')+
      (organisation.offers.length?list(organisation.offers.map(item=>anchor(item.href,item.title))):''));
  }

  const article=lonelinessByRoute.get(entry.href);
  if(article){
    const refs=[...new Set(article.sections.flatMap(section=>section.paragraphs.flatMap(paragraph=>paragraph.refs)))];
    const sources=refs.map(id=>lonelinessSources[id]);
    const sections=article.sections.map(section=>put(section.title,section.paragraphs.map(paragraph=>
      '<p>'+clean(paragraph.text)+paragraph.refs.map(id=>{
        const source=lonelinessSources[id];
        return ' '+external(source.url,'['+source.authors.split(',')[0]+', '+source.year+']');
      }).join('')+'</p>').join(''))).join('');
    const references=put('Quellen und Forschungsgrenzen',list(sources.map(source=>
      external(source.url,source.title)+facts([
        ['Verfasser und Jahr',source.authors+' ('+source.year+')'],['Publikation',source.publication],
        ['Geprüfter Inhalt',source.method],['Grenzen des Nachweises',source.limitations],['Geprüft',source.checked],
      ])),'ol'));
    const additions=route==='#einsamkeit/hilfe'||entry.href.endsWith('/t7-5')?
      put('Redaktionelles Verzeichnis der Beratungsangebote',lonelinessHelpOffers.map(offer=>
        '<h3>'+clean(offer.name)+'</h3>'+facts([
          ['Träger',offer.provider],['Angebot',offer.support],['Ort',offer.address],['Gebiet',offer.area],['Zeiten',offer.hours],
          ['Kosten',offer.cost],['Zugang',offer.registration],['Barrierefreiheit',offer.accessibility],
        ])+list(offer.sources.map(source=>external(source.url,source.label)))).join('')):'';
    if(route!=='#einsamkeit/stadtteile/t10-6'){
      return paragraphs(['Redaktioneller Stand: '+(article.date||'12. November 2026')])+sections+references+additions;
    }
  }

  if(route==='#einsamkeit/hilfe'||route==='#einsamkeit/wegweiser/t7-5'||entry.href.endsWith('/t7-5')){
    return put('Redaktionelles Verzeichnis der Beratungsangebote',lonelinessHelpOffers.map(offer=>
      '<h3>'+clean(offer.name)+'</h3>'+facts([
        ['Träger',offer.provider],['Angebot',offer.support],['Ort',offer.address],['Gebiet',offer.area],['Zeiten',offer.hours],
        ['Kosten',offer.cost],['Zugang',offer.registration],['Barrierefreiheit',offer.accessibility],
      ])+list(offer.sources.map(source=>external(source.url,source.label)))).join(''));
  }

  if(route==='#einsamkeit/stadtteile/t10-6'){
    return put('Historisches Verzeichnis',list(historicalPlaces.map(place=>anchor(historicalPlaceHref(place.id),place.name)+' · '+clean(place.address))));
  }
  if(route==='#tourismus/karte'){
    const seenLinks=new Set();
    return put('Touristische Karteneinträge und Routenstationen',list([
      ...tourismMarkers.filter(item=>!item.hidden).map(item=>anchor(tourismItemHref(item.id),item.name)+' · '+clean(item.address)),
      ...tourismRouteMapPoints.map(point=>[clean(point.name),...tourismStationLinks(point,seenLinks).map(link=>external(link.url,link.label))].join(' · ')),
    ]));
  }
  if(['#verzeichnis/karte','#organisation/karte','#verzeichnis/liste','#organisation/liste'].includes(route)){
    return put('Redaktionelle Einrichtungen',list(directory.map(item=>anchor(item.href,item.title)+' · '+clean(item.address))));
  }
  return '';
}

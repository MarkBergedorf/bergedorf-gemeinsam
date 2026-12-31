import {districts} from '../lib/rules.mjs';
import {searchGazetteer} from '../lib/gazetteer.mjs';

const districtSource='https://www.hamburg.de/leben-in-hamburg/bezirke-hamburg/stadtteile-bezirk-bergedorf';
const kontor='https://geschichts-kontor.de/jahre-bergedorf/';
const districtNotes:Record<string,[string,string,string]>={
 Allermöhe:['Hamburg.de nennt für 1162 die urkundliche Form „Anremuthe“ und beschreibt ihre Lage an der Dove-Elbe.','allermoehe-371268','Entstehung des Ortes'],
 Altengamme:['Für 1188 ist die Namensform „Gamma“ überliefert. 1237 erscheint der Ort als „antiqua gamma“.','altengamme-371324','Geschichte'],
 Bergedorf:['Das Schloss geht auf eine Wasserburg aus dem 13. Jahrhundert zurück.','bergedorf-371382','Leben und Kultur im Bezirk, Bergedorfer Schloss'],
 Billwerder:['Billwerder erscheint 1162 in einer Urkunde. Eindeichung und Entwässerung ermöglichten die landwirtschaftliche Nutzung.','billwerder-371444','Geschichte'],
 Curslack:['Das Rieck Haus von 1533 vermittelt heute als Museum Einblicke in das bäuerliche Leben in den Vierlanden.','curslack-371496','Rieck Haus'],
 Kirchwerder:['Hamburg.de nennt 1217 als erste Erwähnung. Die Fährverbindung am Zollenspieker prägte den Ort über Jahrhunderte.','kirchwerder-371572','Geschichte von Kirchwerder'],
 Lohbrügge:['Das Gebiet des heutigen Lohbrügge erscheint 1257 in einer Urkunde. Sande wuchs später durch Industriebetriebe wie das Eisenwerk.','lohbruegge-371664','Geschichte'],
 Moorfleet:['Moorfleet erscheint 1162 unter dem Namen „Urenfleet“ in einer Bischofsurkunde. Hamburg erwarb das Gebiet 1395.','moorfleet-371716','Geschichte von Moorfleet'],
 Neuallermöhe:['Neuallermöhe entstand 2011 als eigener Stadtteil. Die Wohngebiete sind durch ein Netz von Fleeten geprägt.','neuallermoehe-371774','Einleitung und Fleete'],
 Neuengamme:['Die St. Johanniskirche wird 1261 erstmals urkundlich erwähnt. Ihr freistehender Glockenturm kam im 17. Jahrhundert hinzu.','neuengamme-371832','St. Johanniskirche'],
 Ochsenwerder:['Das Stadtteilporträt nennt den Namen „Ameneberg“ für 1142 und „Ossenwerthere“ für 1254.','ochsenwerder-371896','Geschichte'],
 Reitbrook:['Die Reitbrooker Windmühle prägt seit 1870 das Ortsbild. Sie wurde als Galerieholländer gebaut.','reitbrook-371948','Reitbrooker Mühle'],
 Spadenland:['Hamburg.de datiert die erste urkundliche Erwähnung des Namens Spadenland auf 1465 und verbindet ihn mit dem historischen Deichrecht.','spadenland-371988','Hartes Deichrecht'],
 Tatenberg:['Das Bezirksamt nennt Tatenberg zusammen mit Spadenland und Ochsenwerder unter den stadtnahen Marschgebieten, die Hamburg Ende des 14. Jahrhunderts erwarb.','https://www.hamburg.de/politik-und-verwaltung/bezirke/bergedorf/themen/planen-bauen-wohnen/standort/vier-und-marschlande-429972','Absatz zum Erwerb der stadtnahen Marschlande'],
};

const topics=[
 ['Stadtteilgeschichte','Ortsgeschichten und historische Gebietszuordnungen für die heutigen 14 Stadtteile.','#geschichte/orte','Ortsverzeichnis öffnen','Stadt Hamburg: Stadtteile des Bezirks',districtSource],
 ['Straßen und Plätze','Die Alte Holstenstraße steht exemplarisch für den Wandel alter Verkehrsachsen und ihrer Namen.','#geschichte/artikel/strassen','Straßen und ihre Namensgeschichte','Bergedorf-Chronik: Alte Holstenstraße','https://bergedorf-chronik.de/A0011.html'],
 ['Gebäude und Bauwerke','Das Rieck Haus in Curslack veranschaulicht, wie in den Vierlanden früher unter einem Dach gewohnt und gewirtschaftet wurde.','#geschichte/orte?place=Curslack','Ortsgeschichten zu Curslack','Stadt Hamburg: Curslack, Abschnitt zum Rieck Haus','https://www.hamburg.de/leben-in-hamburg/bezirke-hamburg/stadtteile-bezirk-bergedorf/curslack-371496'],
 ['Handel und Gewerbe','Stuhlrohrfabrik Sieverts und Bergedorfer Eisenwerk zählten während der Industrialisierung zu den größten Arbeitgebern vor Ort.','#geschichte/artikel/alltag','Gebäude, Wirtschaft und Alltag','Geschichtskontor: Bergedorf wird Industriestandort',kontor],
 ['Gastronomie','Das Verzeichnis versammelt ehemalige Kneipen, Cafés, Gaststätten und weitere Begegnungsorte mit dokumentierten Quellen.','#einsamkeit/stadtteile/t10-6','Historische Begegnungsorte','Redaktionelles Verzeichnis','#einsamkeit/stadtteile/t10-6'],
 ['Verkehrsgeschichte','Die Hamburger-Bergedorfer Eisenbahn wurde 1842 eröffnet. Für den Warentransport in den Vierlanden waren Wasserwege lange wichtig.','#geschichte/artikel/alltag','Verkehr und Alltag','Geschichtskontor und Wir sind Bergedorf 2013, Abschnitt zur Eisenbahn','https://epub.sub.uni-hamburg.de/epub/volltexte/2014/27218/pdf/bergedorf_2013.pdf#page=26'],
 ['Bildung','Die historische Berichterstattung zur Einweihung der Hansa-Schule zeigt, wie ausführlich Schulbau und Bildung im Ort diskutiert wurden.','#geschichte/artikel/alltag','Städtische Entwicklung','Staats- und Universitätsbibliothek Hamburg: Bergedorfs Schulen','https://blogs.sub.uni-hamburg.de/bergedorf/?p=957'],
 ['Vereine und Gemeinschaft','Die Chronik der TSG dokumentiert ihre Wurzeln im Bergedorfer Turnverein von 1860 und der Bergedorfer Turnerschaft von 1880.','#geschichte/erinnerungen','Erinnerungen an gemeinschaftliches Leben','TSG Bergedorf: Jubiläumsbuch, Abschnitt zu den beiden Vorgängervereinen','https://tsg-bergedorf.de/wp-content/uploads/2024/06/TSG-Jubilaeumsbuch-V2_0-RZ-CS4-LowRes.pdf#page=16'],
 ['Politische Geschichte','Der Übergang von der gemeinsamen Verwaltung mit Lübeck zu Hamburg ist ein Schlüssel zur Geschichte des heutigen Bezirks.','#geschichte/artikel/ueberblick','Historischer Überblick','Verein für Hamburgische Geschichte: Bergedorf seit 150 Jahren in Gänze hamburgisch','https://www.vfhg.de/bergedorf-seit-150/'],
 ['Alltagsgeschichte','Landwirtschaft, Wohnen, Arbeit und Freizeit verbinden die Ortsgeschichten mit überlieferten persönlichen Erfahrungen.','#geschichte/erinnerungen','Persönliche Erinnerungen','Stadt Hamburg: Vier- und Marschlande','https://www.hamburg.de/leben-in-hamburg/bezirke-hamburg/vier-und-marschlande-306216'],
];

export function HistoryArchiveTopics(){
 return <section aria-labelledby="archive-topics-title">
  <h2 id="archive-topics-title">Themen im Geschichtsarchiv</h2>
  <div className="history-archive-topics">{topics.map(([title,text,href,label,source,url])=><article className="panel" key={title}>
   <h3>{title}</h3><p>{text}</p>
   <p><a href={href}>{label} →</a></p>
   {url!==href&&<small>Quelle: <a href={url}>{source}</a> · geprüft am 31.12.2026</small>}
  </article>)}</div>
  <h3>Geschichte nach Stadtteilen</h3>
  <div className="history-archive-topics">{districts.map(district=>{
   const [text,source,locator]=districtNotes[district];
   return <article className="panel" key={district}>
    <h4>{district}</h4><p>{text}</p>
    {searchGazetteer('',district).length>0&&<p><a href={'#geschichte/orte?place='+encodeURIComponent(district)}>Zugehörige Orte →</a></p>}
    <small>Quelle: <a href={source.startsWith('https://')?source:districtSource+'/'+source}>Hamburg.de</a> · {locator} · geprüft am 31.12.2026</small>
   </article>;
  })}</div>
 </section>;
}

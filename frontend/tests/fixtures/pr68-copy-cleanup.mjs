import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {withoutPoliticsIllustrations} from './politics-illustrations.mjs';
import {withoutTopicNavigation} from './topic-navigation.mjs';
const directoryCopy='Redaktionell zusammengestellte Profile sind keine bestätigten Selbstdarstellungen oder Kooperationen. Der gemeinsame Recherchebestand wird ergänzt; Vollständigkeit ist noch nicht geprüft.';
const historyCopy='Die Ortsseiten ergänzen die Artikel um die Geschichte einzelner Orte und Gebiete. Historische Darstellungen und persönliche Erinnerungen bleiben voneinander unterscheidbar. Auch einschneidende und belastende Ereignisse gehören zur belegten Geschichte.';
const lonelinessIntro='Informationen verstehen, Orientierung finden und Begegnung mitgestalten: Hier entsteht der Themenbereich zu Einsamkeit und Gemeinschaft im Bezirk Bergedorf. Wählen Sie ein Thema oder suchen Sie gezielt nach einem Begriff.';
const lonelinessStatus='<aside className="loneliness-status"><BookOpen aria-hidden="true"/><div><strong>Dieser Themenbereich wird redaktionell aufgebaut.</strong><p>Die Themenstruktur mit 18 Hauptthemen, 109 Unterthemen und 12 weiteren Themenknoten ist angelegt. Alle 18 Hauptthemen mit insgesamt 139 Themenansichten sind redaktionell ausgearbeitet. Offene Einzelbelege und Forschungsfragen bleiben ausdrücklich gekennzeichnet. Die Texte unterscheiden wissenschaftliche Belege, institutionelle Angaben und politische Positionen. Eine Auswahl überprüfter Hilfszugänge ist direkt erreichbar. Historische Standortgeschichten und gekennzeichnete Recherchehinweise sind erschlossen. Nicht freigegebene Bilddateien werden nicht veröffentlicht. Veranstaltungen, Beteiligung und Quellenstandards sind ergänzt; der Gesamtprüfbericht dokumentiert verbleibende Ausarbeitungen und Einzelnachweise. Die Übersicht ersetzt keine persönliche Beratung. Bergedorf gemeinsam ist eine private, unabhängige Bürgerplattform und keine offizielle Seite des Hamburger Bündnisses gegen Einsamkeit.</p></div></aside>';
const newsCopy='<p className="news-external-note">Alle Medienlinks öffnen nach der bestehenden externen Linkbestätigung in einem neuen Tab. Es gelten die Bedingungen des jeweiligen Verlags. Die Nachrichten werden dort gelesen; diese Seite übernimmt keine fremden Artikel und umgeht keine Bezahlschranken.</p>';

// Exact published baseline for pre-inclusion byte-preservation tests.
const encounterInclusionChanges=new Map([
 ['app/encounter-supplements.tsx','d16d20c27c26e34b109c30c29f3f3f45b174cde96dd65b1fb71d351bac46b966'],
 ['lib/encounter-navigation.mjs','efa03bae328c55cade9a4c0f112d45a1d6817d1ee47447b98c885076e2051258'],
 ['lib/encounter-operating-concept.json','37ad91776499071bfe8c5fbb1f09536528ae774c69306080a8985003387c50d8'],
 ['lib/encounter-science-sources.json','ddd4823e99382982593ac52fa1107ecd56932e099dbb26b46e8488a9e6055713'],
 ['lib/encounter-supplements.json','66a6e3853b76a36e9997e12b5f38663566bc920b03bff6d72576114f1e1bd445'],
 ['lib/editorial-sharing.mjs','5101306fafdaf3eb5ec978fbe8914828bfd569015c3ffede4705a1e1f5e7f24d'],
]);
export function withoutEncounterInclusion(file,value){
 const path=file.replaceAll('\\','/').replace(/^frontend\//,'');
 if(encounterInclusionChanges.get(path)!==createHash('sha256').update(value).digest('hex'))return value;
 const original=execFileSync('git',['show','59fb15491f32a451c1473b97e5e52fa803da41bd:frontend/'+path]);
 return Buffer.isBuffer(value)?original:original.toString('utf8');
}

/** Restores only PR #68's six approved copy removals for older byte-preservation comparisons. */
export function withoutPr68CopyCleanup(file,value){
 value=withoutEncounterInclusion(file,value);
 value=withoutPoliticsIllustrations(file,withoutTopicNavigation(file,value));
 const wasBuffer=Buffer.isBuffer(value);let source=wasBuffer?value.toString('utf8'):String(value);
 const path=file.replaceAll('\\','/');
 if((path.endsWith('/app/directory.tsx')||path==='app/directory.tsx')&&!source.includes(directoryCopy))source=source.replace("</p>{values.category==='wheelchair-toilets'",`</p><p>${directoryCopy}</p>{values.category==='wheelchair-toilets'`);
 if((path.endsWith('/app/history-entry.tsx')||path==='app/history-entry.tsx')&&!source.includes(historyCopy))source=source.replace('</p><label>Geschichte und Literatur durchsuchen<input',`</p><p>${historyCopy}</p><label>Geschichte und Literatur durchsuchen<input`);
 if(path.endsWith('/app/loneliness.tsx')||path==='app/loneliness.tsx'){
  if(!source.includes(lonelinessIntro))source=source.replace("'Wählen Sie ein Thema oder suchen Sie gezielt nach einem Begriff.'",`'${lonelinessIntro}'`);
  source=source.replace('{isRoot?<>{lonelinessGroups.map(group=>',`{isRoot?<>${lonelinessStatus}{lonelinessGroups.map(group=>`);
 }
 if((path.endsWith('/app/news.tsx')||path==='app/news.tsx')&&!source.includes('Alle Medienlinks öffnen nach der bestehenden externen Linkbestätigung'))source=source.replace('</section>\n\n <PressDiscussionPreparation/>',`</section>\n ${newsCopy}\n <PressDiscussionPreparation/>`);
 return wasBuffer?Buffer.from(source):source;
}

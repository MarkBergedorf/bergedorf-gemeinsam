import {tourismCategories} from './tourism-data.mjs';
import {lonelinessTopics} from './loneliness.mjs';
import {rentTopics} from './rent-guide.mjs';

export const pensionTopics = [
  ['historie', 'Historische Entwicklung seit 1957'],
  ['leistungen', 'Was sind versicherungsfremde Leistungen?'],
  ['drv', 'Was sagt die Deutsche Rentenversicherung?'],
  ['system', 'Wie funktioniert unsere Rentenversicherung?'],
  ['demografie', 'Babyboomer und demografische Entwicklung'],
  ['modell', 'Modellrechnung über 1,11 Billionen Euro'],
  ['rechner', 'Interaktiver Finanzierungsrechner'],
  ['recht', 'Rechtliche Grundlagen'],
  ['vermoegen', 'Vermögensverteilung in Deutschland'],
  ['abgabe', 'Finanzierung durch eine Vermögensabgabe'],
  ['stellungnahme', 'Persönliche politische Stellungnahme'],
  ['forderungen', 'Politische Forderungen'],
  ['quellen', 'Quellen und weiterführende Informationen'],
];

const links = (page, entries) => entries.map(([path,label]) => ({href:path.startsWith('#')?path:'#'+page+path,label}));
const subpages = (page, entries) => links(page, entries.map(([id,label])=>['/'+id,label]));

export const topicMenus = {
  start: subpages('start', [['themen','Themen entdecken'],['karten','Bergedorf auf Landkarten entdecken'],['aktuell','Aktuelles und Entdeckungen']]),
  anliegen: subpages('anliegen', [['beitraege','Anliegen und Verbesserungen lesen'],['hinweise','Hinweise für Anliegen und Verbesserungen']]),
  erfahrung: subpages('erfahrung', [['beitraege','Erfahrungsberichte lesen'],['hinweise','Hinweise für Erfahrungsberichte']]),
  geschichte: links('geschichte', [['?historyType=historical','Historische Dokumentationen'],['?historyType=memory','Erinnerungen und Erlebnisse'],['/orte','Orte und ihre Geschichte'],['?view=map','Geschichtskarte'],['#einsamkeit/stadtteile/t10-6','Historische Begegnungsorte und Bildsammlung']]),
  politik: subpages('politik', [['bezirksversammlung','Bezirksversammlung, Sitzungen und Bürgerfragestunde'],['themen','Politische Themen'],['beschluesse','Themen und Beschlüsse der Bezirksversammlung'],['buergerschaft','Hamburgische Bürgerschaft'],['begegnungsorte','Begegnungsstättenkonzept']]),
  verzeichnis: links('verzeichnis', [['/liste','Einrichtungen und Angebote suchen'],['/karte','Einrichtungen auf der Karte'],['/orte','Stadtteile und örtliche Bezeichnungen'],['/liste?category=wheelchair-toilets','Öffentliche barrierefreie Toiletten']]),
  organisation: subpages('organisation', [['liste','Organisationen kennenlernen'],['karte','Organisationen auf der Karte'],['hinweise','Vorschläge und Ergänzungen']]),
  nachrichten: subpages('nachrichten', [['bezirk','Bergedorfer Nachrichten und Originalquellen'],['medien','Weitere Hamburger Nachrichtenmedien'],['pressediskussion','Presseberichte über Bergedorf diskutieren']]),
  veranstaltungen: links('veranstaltungen', [['/kalender','Veranstaltungen finden'],['?period=today','Veranstaltungen heute'],['?period=upcoming','Bevorstehende Veranstaltungen'],['?period=past','Veranstaltungsarchiv']]),
  einsamkeit: subpages('einsamkeit', lonelinessTopics.map(({id,title})=>[id,title])),
  rente: subpages('rente', pensionTopics),
  mietkosten: subpages('mietkosten', [['grundlagen','Welche Mietkosten können übernommen werden?'],['richtwerte','Hamburger Mietrichtwerte'],['150-prozent','Karenzzeit, 574 Euro und 861 Euro'],['wohnungsverbleib','Bleiben bei Überschreitung des Richtwerts'],...rentTopics.map(({id,title})=>['thema/'+id,title]),['fragen','Häufige Fragen'],['einleitung','Vollständige Ausarbeitung – Einleitung'],['redaktion','Zusammenfassung und ursprüngliche Quellenübersicht'],['quellen','Rechtsquellen, Entscheidungen und Prüfumfang']]),
  tourismus: subpages('tourismus', tourismCategories.map(({id,label})=>[id,label])),
};

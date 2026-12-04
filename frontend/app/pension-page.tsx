import {useEffect, useState, type ReactNode} from 'react';
import {Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {useRoute} from './navigation';
import data from '../lib/pension-data.json';
import population from '../lib/pension-population.json';
import {distributionYears, pensionCapital, pensionDistribution} from '../lib/pension-model.mjs';
import './pension-page.css';

const sources = {
  adg: ['ADG · Teufel-Tabelle, aktualisiert am 17.07.2026 · 1957–2025', 'https://www.adg-ev.de/publikationen/publikationen-altersvorsorge/1962-jaehrliche-versicherungsfremde-leistungen-2027?showall=1'],
  adgPdf: ['ADG · Originaltabelle als PDF', 'https://www.adg-ev.de/adg-archiv/category/59-jahr-2026?download=465%3Ajaehrliche-versichfremde-leistungen-seit-1957-teufel-tabelle'],
  drv: ['DRV · Nicht beitragsgedeckte Leistungen und Bundeszuschüsse 2023 · Ausgabe 2024', 'https://www.deutsche-rentenversicherung.de/SharedDocs/Downloads/DE/Presse/nicht-beitragsgedeckte-leistungen.pdf?__blob=publicationFile&v=2'],
  drvFunding: ['DRV · Bundesmittel und ihre Bedeutung für die Rentenversicherung · Mai 2025', 'https://www.deutsche-rentenversicherung.de/Bund/DE/Presse/Presseseminare/2025-05-21-22-berlin/05-22-praesentation-brueggemann-borck-kruse.pdf?__blob=publicationFile&v=5'],
  drvPosition: ['DRV · Gesamtgesellschaftliche Aufgaben aus Steuermitteln finanzieren · 2025', 'https://rentenupdate.drv-bund.de/DE/1_Archiv/Archiv/2025/10_Bundeszuschuesse_nbL'],
  bmas: ['BMAS · Rentenversicherungsbericht 2026 · 18.11.2026', 'https://www.bmas.de/DE/Service/Presse/Pressemitteilungen/2026/bundeskabinett-beschliesst-rentenversicherungsbericht-2026.html'],
  destatis: ['Statistisches Bundesamt · 16. koordinierte Bevölkerungsvorausberechnung · Basis 31.12.2024, bis 2070', 'https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Bevoelkerungsvorausberechnung/annahmen_ergebnisse_16te_kBv.html'],
  destatisTables: ['Statistisches Bundesamt · Tabellen zur Bevölkerungsvorausberechnung 2024–2070', 'https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Bevoelkerungsvorausberechnung/Publikationen/Downloads-Vorausberechnung/statistischer-bericht-bvb-bundeslaender-2070-5124205249005.html'],
  sgb: ['§ 213 SGB VI · Zuschüsse des Bundes', 'https://www.gesetze-im-internet.de/sgb_6/__213.html'],
  bundesbank: ['Deutsche Bundesbank · Private Haushalte und ihre Finanzen · Erhebung 2023, veröffentlicht 2025', 'https://www.bundesbank.de/de/aufgaben/themen/bundesbank-studie-vermoegen-in-deutschland-steigen-nominal-gehen-aber-real-zurueck-ungleichheit-bleibt-unveraendert-954622'],
  wealthAccounts: ['Destatis und Bundesbank · Sektorale und gesamtwirtschaftliche Vermögensbilanzen 1999–2025 · Sektor S.14/S.15', 'https://www.bundesbank.de/resource/blob/615796/5177c3d7d970bafa6aba60a4f4fb5a68/472B63F073F071307366337C94F8C870/sektorale-und-gesamtwirtschaftliche-vermoegensbilanzen-data.pdf#page=12'],
  diwDistribution: ['DIW · MillionärInnen unter dem Mikroskop · Wochenbericht 29/2020', 'https://www.diw.de/de/diw_01.c.803967.de/s_12151.html'],
  diwModels: ['DIW · Grunderbe und Vermögensteuern · Wochenbericht 50/2021, Tabelle 1', 'https://www.diw.de/de/diw_01.c.831678.de/publikationen/wochenberichte/2021_50_1/grunderbe_und_vermoegensteuern_koennen_die_vermoegensungleichheit_verringern.html'],
  gg: ['Art. 106 GG · Verteilung des Steueraufkommens', 'https://www.gesetze-im-internet.de/gg/art_106.html'],
  lag: ['Lastenausgleichsgesetz von 1952 · konsolidierte Fassung', 'https://www.gesetze-im-internet.de/lag/BJNR004460952.html'],
  bundestag: ['Deutscher Bundestag · Antwort zur einmaligen Vermögensabgabe · 03.12.2026', 'https://www.bundestag.de/presse/hib/kurzmeldungen-1243046'],
} as const;

const topics = [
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
] as const;

type Topic = typeof topics[number][0];
type SourceKey = keyof typeof sources;
type Point = Record<string, number>;
const colors = ['#155e75', '#9d174d', '#92400e'];
const format = (value: number, decimals = 2) => new Intl.NumberFormat('de-DE', {
  minimumFractionDigits: decimals, maximumFractionDigits: decimals,
}).format(value);
const billion = (value: number) => format(value / 1e9) + ' Mrd. €';

function Source({names}: {names: SourceKey[]}) {
  return <ul className="pension-sources">{names.map(name =>
    <li key={name}><a href={sources[name][1]}>{sources[name][0]}</a></li>)}</ul>;
}

function Section({id, children}: {id: Topic; children: ReactNode}) {
  return <section className="pension-section" id={'rente-' + id} tabIndex={-1}>
    <h2>{topics.find(topic => topic[0] === id)?.[1]}</h2>{children}
  </section>;
}

function Table({title, headers, rows}: {title: string; headers: string[]; rows: ReactNode[][]}) {
  return <div className="pension-table" role="region" aria-label={title} tabIndex={0}><table>
    <caption>{title}</caption>
    <thead><tr>{headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead>
    <tbody>{rows.map(([label, ...cells], index) => <tr key={index}>
      <th scope="row">{label}</th>{cells.map((cell, i) => <td key={i}>{cell}</td>)}
    </tr>)}</tbody>
  </table></div>;
}

function Chart({title, unit, points, keys, bars = false, projection = false}: {
  title: string; unit: string; points: Point[]; keys: string[]; bars?: boolean; projection?: boolean;
}) {
  const axes = <>
    <CartesianGrid strokeDasharray="3 3"/>
    <XAxis dataKey="year" type="number" domain={['dataMin', 'dataMax']} tickCount={5} allowDecimals={false}/>
    <YAxis width={52} tickFormatter={value => format(value, 0)}/>
    <Tooltip formatter={value => typeof value === 'number' ? format(value, 3) : value}/>
    <Legend/>
  </>;
  return <figure className="pension-chart">
    <figcaption>{title} · {unit}</figcaption>
    <div aria-hidden="true" className="pension-plot"><ResponsiveContainer width="100%" height={280}>
      {bars ? <BarChart data={points}>{axes}{keys.map((key, index) =>
        <Bar key={key} dataKey={key} fill={colors[index]} isAnimationActive={false}/>)}</BarChart> :
        <LineChart data={points}>{axes}{projection && <ReferenceLine x={2024} stroke="#172f40" strokeWidth={2}/>}{keys.map((key, index) =>
          <Line key={key} dataKey={key} stroke={colors[index]} strokeWidth={2}
            strokeDasharray={['', '7 3', '2 3'][index]} dot={false} isAnimationActive={false}/>)}</LineChart>}
    </ResponsiveContainer></div>
    <details><summary>Datentabelle anzeigen</summary><Table title={title + ' · ' + unit}
      headers={['Jahr', ...keys]} rows={points.map(point => [projection && point.year === 2024 ? '2024 · Ist' : point.year,
        ...keys.map(key => typeof point[key] === 'number' ? format(point[key], 3) : '–')])}/>
    </details>
    <Source names={projection ? ['destatisTables'] : ['adgPdf']}/>
  </figure>;
}

const totals = data.adg.map(([year, expenses, federal, benefits, annual, cumulative]) => ({
  year, Rentenausgaben: expenses / 1000, 'Versicherungsfremde Leistungen': benefits / 1000,
  Bundesmittel: federal / 1000, Jahresfehlbetrag: annual / 1000, 'Kumulierter Fehlbetrag': cumulative / 1000,
}));
const variants = ['G1L3W1', 'G2L2W2', 'G3L1W3'];
const populationGroups = [
  ['Bevölkerung ab 67 Jahren', 'Mio. Menschen'],
  ['Bevölkerung 67 bis 79 Jahre', 'Mio. Menschen'],
  ['Bevölkerung ab 80 Jahren', 'Mio. Menschen'],
  ['Bevölkerung 20 bis 66 Jahre', 'Mio. Menschen'],
  ['Altenquotient', 'Menschen ab 67 je 100 Menschen von 20 bis 66'],
];

export function PensionPage() {
  const {tab} = useRoute();
  const [years, setYears] = useState(20);
  const model = pensionDistribution(years);
  useEffect(() => {
    if (!tab) return;
    const frame = requestAnimationFrame(() => {
      const section = document.getElementById('rente-' + tab);
      section?.focus({preventScroll: true});
      section?.scrollIntoView();
    });
    return () => cancelAnimationFrame(frame);
  }, [tab]);

  return <article className="section page-content pension-page">
    <header className="pension-hero">
      <h1>Die Rente ist sicher</h1>
      <p className="pension-subtitle">Wie die gesetzliche Rentenversicherung seit Jahrzehnten unterfinanziert wird – und welche politischen Lösungen möglich sind</p>
      <p className="pension-total">{format(pensionCapital, 0)} €</p>
      <p><strong>1,11 Billionen Euro</strong></p>
      <p>Rechnerische Unterfinanzierung versicherungsfremder Leistungen seit 1957 nach der Teufel-Tabelle der ADG, einschließlich 2025. Für 2025 allein weist die Tabelle 45,605 Milliarden Euro aus.</p>
      <p>Die ADG addiert nominale Beträge ohne Inflationsbereinigung. Die Tabelle kombiniert Statistik, Berechnungen, Schätzungen und Hochrechnungen. Der Betrag bezeichnet weder vorhandenes Kapital noch eine Kapitalrücklage oder einen gerichtlich festgestellten Zahlungsanspruch gegenüber dem Bund.</p>
      <Source names={['adg', 'adgPdf']}/>
    </header>
    <nav className="pension-toc" aria-label="Inhaltsverzeichnis"><ol>
      {topics.map(([id, title]) => <li key={id}><a href={'#rente/' + id}>{title}</a></li>)}
    </ol></nav>

    <Section id="historie">
      <p className="pension-callout">2023 überschritt die kumulierte ADG-Rechnung erstmals eine Billion Euro. Die Tabelle weist für dieses Jahr 1.021,458 Milliarden Euro aus.</p>
      <p>Die Grafik verwendet alle im PDF veröffentlichten Jahreszeilen. Frühere Zwischenjahre ohne eigene Tabellenzeile erscheinen ohne Einzelwerte. In der Vergleichsgrafik sind Transferleistungen und der ausgewiesene Hinterbliebenenrentenanteil in der Summe der versicherungsfremden Leistungen enthalten.</p>
      <Chart title="Kumulierter Fehlbetrag seit 1957" unit="Mrd. € nominal" points={totals} keys={['Kumulierter Fehlbetrag']}/>
      <Chart title="Jährliche Fehlbeträge 2020–2025" unit="Mrd. € nominal" points={totals.slice(-6)} keys={['Jahresfehlbetrag']} bars/>
      <Chart title="Rentenausgaben, Leistungen und Bundesmittel 2020–2025" unit="Mrd. € nominal" points={totals.slice(-6)}
        keys={['Rentenausgaben', 'Versicherungsfremde Leistungen', 'Bundesmittel']} bars/>
    </Section>

    <Section id="leistungen">
      <p>Beiträge begründen Rentenansprüche. Der Gesetzgeber überträgt der Rentenversicherung daneben Aufgaben des sozialen Ausgleichs. Die DRV hält eine Finanzierung gesamtgesellschaftlicher Aufgaben aus Steuern für sachgerecht, weil deren Last von der gesamten Gesellschaft getragen werden soll.</p>
      <p>Zur engen Abgrenzung zählen unter anderem rentenrechtliche Anerkennungen von Kindererziehung einschließlich der durch die Mütterrente verbesserten Anerkennung älterer Geburtsjahrgänge, bestimmte Anrechnungszeiten, sozialpolitisch begründete Leistungen und bestimmte einigungsbedingte Leistungen. Der Grundrentenzuschlag ist eine gesetzliche Aufwertung unter besonderen Voraussetzungen. Bei der Finanzierung sind die jeweils zugeordneten Bundesmittel zu beachten, insbesondere die Beiträge des Bundes für Kindererziehungszeiten.</p>
      <p>Die erweiterte DRV-Abgrenzung erfasst zusätzlich die Höherwertung ostdeutscher Entgelte, den Anteil der Witwen- und Witwerrenten oberhalb des Rentensplittings und die Waisenrenten. Unterschiedliche Leistungsgrenzen und die Zuordnung von Bundesmitteln erklären, warum Berechnungen zu verschiedenen Ergebnissen kommen.</p>
      <Source names={['drv', 'drvFunding', 'drvPosition']}/>
    </Section>

    <Section id="drv">
      <Table title="Allgemeine Rentenversicherung 2023 · DRV" headers={['Position', 'Betrag']} rows={[
        ['Rentenausgaben', '325,0 Mrd. €'], ['Nicht beitragsgedeckte Leistungen · eng', '68,2 Mrd. €'],
        ['Zusätzliche Leistungen · erweitert', '55,9 Mrd. €'], ['Nicht beitragsgedeckte Leistungen · erweitert', '124,1 Mrd. €'],
        ['Bundeszuschüsse', '84,3 Mrd. €'], ['Rechnerischer Fehlbetrag · erweitert', '39,8 Mrd. €'],
        ['Anteil an Rentenausgaben', '12,2 %'],
      ]}/>
      <Table title="Zusätzliche Leistungen der erweiterten Abgrenzung" headers={['Leistung', 'Betrag']} rows={[
        ['Höherwertung der Ost-Entgelte', '36,4 Mrd. €'], ['Witwen- und Witwerrenten oberhalb des Rentensplittings', '18,7 Mrd. €'],
        ['Waisenrenten', '0,8 Mrd. €'], ['Gesamt', '55,9 Mrd. €'],
      ]}/>
      <p>Bei enger Abgrenzung liegen die Bundeszuschüsse um 16,1 Milliarden Euro über den erfassten Leistungen. Bei erweiterter Abgrenzung fehlen rechnerisch 39,8 Milliarden Euro. Nach Auffassung der DRV hätten die Zuschüsse 2023 für eine sachgerechte Finanzierung um rund 40 Milliarden Euro höher ausfallen müssen.</p>
      <p>Die offizielle Vergleichsrechnung von 124,1 Milliarden Euro gegenüber 84,3 Milliarden Euro bezieht sich ausschließlich auf die allgemeine Rentenversicherung. Weitere zweckgebundene Bundesmittel, insbesondere Beiträge des Bundes für Kindererziehungszeiten und zweckgebundene Erstattungen, bleiben bei dieser Gegenüberstellung unberücksichtigt.</p>
      <dl>
        <dt>Allgemeiner Bundeszuschuss</dt><dd>Beteiligt den Bund an der Finanzierung der allgemeinen Rentenversicherung.</dd>
        <dt>Zusätzlicher Bundeszuschuss</dt><dd>Gilt nicht beitragsgedeckte Leistungen pauschal ab.</dd>
        <dt>Erhöhungsbetrag</dt><dd>Ergänzt den zusätzlichen Zuschuss und wird nach eigener gesetzlicher Formel fortgeschrieben.</dd>
        <dt>Beiträge für Kindererziehungszeiten</dt><dd>Gesonderter pauschaler Beitragsfluss des Bundes.</dd>
        <dt>Zweckgebundene Erstattungen</dt><dd>Erstattung für gesetzlich bestimmte Aufwendungen.</dd>
        <dt>Knappschaftliche Rentenversicherung</dt><dd>Der Bund trägt den Unterschied zwischen Einnahmen und Ausgaben.</dd>
      </dl>
      <Table title="Zwei Berechnungen für 2023" headers={['Quelle', 'Rechnerischer Fehlbetrag']} rows={[
        ['ADG · Teufel-Tabelle', '39,903 Mrd. €'], ['Deutsche Rentenversicherung · erweiterte Abgrenzung', '39,8 Mrd. €'],
      ]}/>
      <Source names={['drv', 'drvPosition', 'drvFunding', 'sgb', 'adgPdf']}/>
    </Section>

    <Section id="system">
      <p>Im Umlageverfahren finanzieren laufende Beiträge von Arbeitnehmern und Arbeitgebern zusammen mit Bundesmitteln die laufenden Rentenzahlungen. Die Nachhaltigkeitsrücklage überbrückt Schwankungen der Einnahmen und Ausgaben. Der Generationenvertrag beschreibt, wie die heute Erwerbstätigen die laufenden Renten finanzieren und dabei eigene Ansprüche für die Zukunft erwerben.</p>
      <Table title="Rentenversicherungsbericht 2026 · Eckwerte" headers={['Kennzahl', 'Wert']} rows={[
        ['Beitragssatz 2027', '18,6 %'], ['Geschätzte Nachhaltigkeitsrücklage Ende 2026', 'rund 31 Mrd. €'],
        ['Sicherungsniveau vor Steuern aktuell und bis 2031', '48 %'], ['Sicherungsniveau 2040', '46,4 %'],
        ['Nominaler Rentenanstieg bis 2040', 'gut 46 %'], ['Durchschnittlicher nominaler Rentenanstieg pro Jahr', '2,8 %'],
      ]}/>
      <p>Der Kaufkraftgewinn hängt von der Preisentwicklung ab. Das Sicherungsniveau vor Steuern setzt die verfügbare Standardrente nach 45 Jahren mit Durchschnittsverdienst ins Verhältnis zum verfügbaren Durchschnittsentgelt. Die Rente einer einzelnen Person ergibt sich aus ihrer Erwerbs- und Versicherungsbiografie. Der Bericht modelliert die künftigen Finanzen auf Grundlage des geltenden Rechts und der berücksichtigten Kabinettsbeschlüsse.</p>
      <Source names={['bmas']}/>
    </Section>

    <Section id="demografie">
      <p>2024 lebten 16,7 Millionen Menschen ab 67 Jahren in Deutschland. Gegen Ende der 2030er-Jahre rechnet Destatis mit mindestens 20,5 Millionen. Die Zahl der 67- bis 79-Jährigen steigt bis 2037 auf rund 14 Millionen und sinkt bis 2050 auf 11 bis 12 Millionen, während die geburtenstarken Jahrgänge in höhere Altersgruppen wechseln.</p>
      <p>Für 2050 ergeben sich 8,5 bis 9,8 Millionen Menschen ab 80 Jahren. Zwischen 2050 und 2060 sinkt ihre Zahl in den Vorausberechnungen durch die Sterblichkeit der geburtenstarken Jahrgänge um bis zu 1,1 Millionen. Danach kann sie wieder steigen. Die zeitweilige Mehrbelastung durch den Übergang der Babyboomer in den Ruhestand ist von der langfristigen Alterung zu unterscheiden.</p>
      <p>Geburtenhäufigkeit, Lebenserwartung und Migration bestimmen die Bevölkerungsstruktur. Erwerbsbeteiligung und Versicherungspflicht bestimmen mit, wie viele Menschen tatsächlich Beiträge zahlen. Altersgruppen zählen Einwohnerinnen und Einwohner. Der Altenquotient setzt die Menschen ab 67 Jahren zu den Menschen von 20 bis 66 Jahren ins Verhältnis.</p>
      <p>Die senkrechte Linie links markiert den beobachteten Ausgangsstand 2024. Werte danach sind Projektionen. Die deutschlandweiten Reihen summieren die drei Regionalaggregate der Destatis-Tabelle 12421-01. Die Gruppe 67 bis 79 ergibt sich aus der Differenz zwischen 67+ und 80+, der Altenquotient aus dem Verhältnis 67+ zu 20 bis 66. G1L3W1 kombiniert niedrige Geburtenhäufigkeit, hohe Lebenserwartung und niedrige Nettozuwanderung. G2L2W2 kombiniert mittlere Annahmen. G3L1W3 kombiniert hohe Geburtenhäufigkeit, niedrige Lebenserwartung und hohe Nettozuwanderung.</p>
      <Source names={['destatis', 'destatisTables']}/>
      {populationGroups.map(([title, unit], index) => <Chart key={title} title={title} unit={unit}
        points={population.map(row => ({year: row[0], ...Object.fromEntries(variants.map((variant, i) => [variant, row[1 + i * 5 + index]]))}))}
        keys={variants} projection/>)}
      <ol className="pension-stages" aria-label="Übergang der Babyboomer in höhere Altersgruppen">
        <li><strong>Bis Ende der 2030er-Jahre</strong><br/>Übergang aus dem Erwerbsalter in die Gruppe ab 67 Jahren.</li>
        <li><strong>Bis 2050</strong><br/>Wechsel vieler Babyboomer in die Gruppe ab 80 Jahren.</li>
        <li><strong>2050–2060</strong><br/>Vorübergehender Rückgang der Gruppe ab 80 Jahren.</li>
        <li><strong>Bis 2070</strong><br/>Nachfolgende Jahrgänge erreichen das hohe Alter.</li>
      </ol>
    </Section>

    <Section id="modell">
      <p>Die Modellrechnung verteilt den vollständigen ADG-Betrag von {format(pensionCapital, 0)} € gleichmäßig. Sie berücksichtigt weder Verzinsung, Inflation, Verwaltungskosten noch künftige Änderungen der Rentenausgaben.</p>
      <Table title="Mathematische Modellrechnung" headers={['Verteilungszeitraum', 'Jährlich verfügbar']} rows={distributionYears.map(period =>
        period === 20 ? [<strong>20 Jahre</strong>, <strong>{billion(pensionDistribution(period).annual)}</strong>] :
          [period + ' Jahre', billion(pensionDistribution(period).annual)])}/>
      <p className="pension-callout">Über 20 Jahre wären jährlich {billion(pensionDistribution(20).annual)} verfügbar. Das entspricht {format(pensionDistribution(20).percentage, 1)} % des DRV-Fehlbetrags von 2023 (39,80 Mrd. €) und liegt um {billion(pensionDistribution(20).difference)} beziehungsweise 39,6 % darüber. Der Vergleich beschreibt die Größenordnung anhand des Referenzjahrs 2023.</p>
      <Source names={['adgPdf', 'drv']}/>
    </Section>

    <Section id="rechner">
      <label htmlFor="pension-period">Verteilungszeitraum</label>{' '}
      <select id="pension-period" value={years} onChange={event => setYears(Number(event.target.value))}>
        {distributionYears.map(period => <option key={period} value={period}>{period} Jahre</option>)}
      </select>
      <dl className="pension-results" aria-live="polite">
        <div><dt>Gesamtbetrag</dt><dd>{format(pensionCapital, 0)} €</dd></div>
        <div><dt>Pro Jahr</dt><dd>{billion(model.annual)}</dd></div>
        <div><dt>Pro Monat</dt><dd>{billion(model.monthly)}</dd></div>
        <div><dt>Abweichung gegenüber 2023</dt><dd>{billion(model.difference)} ({format(model.percentage, 1)} % des DRV-Fehlbetrags)</dd></div>
      </dl>
    </Section>

    <Section id="recht">
      <p>§ 213 SGB VI regelt den allgemeinen und den zusätzlichen Bundeszuschuss zur allgemeinen Rentenversicherung sowie den Erhöhungsbetrag. Der zusätzliche Zuschuss gilt nicht beitragsgedeckte Leistungen pauschal ab. Die gesetzliche Berechnung der Zuschüsse und die nachträgliche Gegenüberstellung von Leistungen und Zuschüssen verfolgen unterschiedliche Zwecke. Aus § 213 ergibt sich kein unmittelbarer Zahlungsanspruch in Höhe der historischen ADG-Summe. Die Forderung nach einem rückwirkenden Ausgleich ist eine politische Forderung.</p>
      <Source names={['sgb', 'drvFunding']}/>
    </Section>

    <Section id="vermoegen">
      <p>Nettovermögen ist der Wert von Immobilien, Finanz- und Betriebsvermögen sowie weiteren erfassten Vermögenswerten abzüglich der Schulden. Die Bundesbank erhebt Haushaltsvermögen, das DIW untersucht auch das individuelle Vermögen. Deshalb hängen Vergleiche von Bezugsgröße, Erhebungsjahr und erfassten Vermögensarten ab.</p>
      <Table title="Vermögensverteilung in Deutschland" headers={['Kennzahl', 'Ergebnis und Bezugsgröße']} rows={[
        ['Reinvermögen laut Volkswirtschaftlicher Gesamtrechnung', '21,12 Billionen € Ende 2025 · private Haushalte und private Organisationen ohne Erwerbszweck'],
        ['Gesamtes Privatvermögen', 'Über 12 Billionen € · integrierte DIW-Simulation, Datenbasis 2017'],
        ['Durchschnittliches Nettovermögen', '324.800 € je Haushalt · Bundesbank 2023'],
        ['Oberste 10 %', 'Gut zwei Drittel · individuelles Nettovermögen, DIW 2020'],
        ['Oberstes 1 %', 'Rund 35 % · individuelles Nettovermögen, DIW 2020'],
        ['Oberste 0,1 %', 'Rund 20 % einschließlich Reichenliste, knapp 13 % mit SOEP-Zusatzstichprobe allein · DIW 2020'],
        ['Vermögensmillionäre', 'Rund 1,5 % der Erwachsenen · individuelles Nettovermögen, DIW 2020'],
      ]}/>
      <p>Sehr große Vermögen sind in allgemeinen Haushaltsbefragungen selten vertreten. Das DIW ergänzt die Befragung um eine Stichprobe vermögender Personen und Angaben aus Reichenlisten. Gerade bei nicht börsennotierten Unternehmensanteilen beeinflusst das Bewertungsverfahren die Schätzung.</p>
      <Source names={['wealthAccounts', 'bundesbank', 'diwDistribution', 'diwModels']}/>
    </Section>

    <Section id="abgabe">
      <p>Eine einmalige Abgabe knüpft an einen Vermögensbestand zu einem Stichtag an. Die Zahlung kann über mehrere Jahre verteilt werden. Eine laufende Vermögensteuer würde wiederkehrend erhoben. Art. 106 Abs. 1 Nr. 5 GG ordnet das Aufkommen einmaliger Vermögensabgaben dem Bund zu. Die verfassungsrechtliche Zulässigkeit hängt von der konkreten gesetzlichen Ausgestaltung ab.</p>
      <p>Das Lastenausgleichsgesetz von 1952 sah grundsätzlich eine Abgabeschuld in Höhe von 50 % des abgabepflichtigen Vermögens und eine langfristige Entrichtung in Vierteljahresbeträgen vor. Für eine Zuführung an die Rentenversicherung müssten Zweckbindung, Mitteltransfer, Abgabebasis und Zahlungsregeln gesetzlich bestimmt werden. Laut Antwort vom Dezember 2026 plant die Bundesregierung keine neue einmalige Vermögensabgabe.</p>
      <p>Ein persönlicher Freibetrag lässt einen Teil des individuellen Nettovermögens abgabenfrei. Besondere Betriebsfreibeträge reduzieren die Bemessungsgrundlage zusätzlich. Progressive Sätze belasten höhere Vermögensteile stärker. Verbindlichkeiten, Unternehmensbewertung und die Möglichkeit, in Raten zu zahlen, beeinflussen Aufkommen und Liquiditätsbelastung.</p>
      <p>Das DIW simulierte mit Daten von 2017 einen progressiven Tarif von 15 % bis zu 15 Millionen Euro abgabepflichtigem Vermögen, 22,5 % für den Teil darüber bis 30 Millionen Euro und 30 % für den darüberliegenden Teil. Die geschätzten Einnahmen unterscheiden sich nach Freibetrag.</p>
      <Table title="Simuliertes Gesamtaufkommen · DIW 2021 · Mrd. €" headers={['Betriebsfreibetrag', 'Persönlich 1 Mio. €', 'Persönlich 2 Mio. €']} rows={[
        ['Ohne', '615', '498'], ['2 Mio. €', '511', '419'], ['5 Mio. €', '475', '384'],
      ]}/>
      <p>Bei Verteilung über 30 Jahre entspräche das gerundet 13 bis 20 Milliarden Euro pro Jahr. Im Modell mit dem höchsten Aufkommen blieben gegenüber dem politischen Ziel rechnerisch rund 496 Milliarden Euro offen. Eine breitere Bemessungsgrundlage, höhere effektive Sätze oder eine Kombination daraus wären nötig, um dieses Ziel zu erreichen.</p>
      <Table title="Erforderliche steuerpflichtige Bemessungsgrundlage · eigene Modellrechnung" headers={['Effektiver Satz auf das Vermögen nach Freibeträgen', 'Für das politische Ziel erforderliche Bemessungsgrundlage']} rows={
        [10, 20, 30, 50].map(rate => [rate + ' %', billion(pensionCapital / (rate / 100))])
      }/>
      <p>Bei 20 % effektivem Satz wären rund 5,55 Billionen Euro abgabepflichtiges Vermögen nach Freibeträgen nötig. Bei 50 % wären es rund 2,22 Billionen Euro. Diese Schwellen ergeben sich aus dem Zielbetrag geteilt durch den Satz. Ob die Bemessungsgrundlage erreicht wird, hängt davon ab, welche Vermögensteile das Gesetz tatsächlich erfasst und welche Zahlungen realisierbar sind.</p>
      <Source names={['diwModels', 'gg', 'lag', 'bundestag']}/>
    </Section>

    <Section id="stellungnahme">
      <blockquote>
        <h3>Die Rente ist sicher – wenn der Staat seiner Finanzierungsverantwortung gerecht wird</h3>
        {data.statement.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        <footer>Mark Petersen – Bergedorf gemeinsam</footer>
      </blockquote>
    </Section>
    <Section id="forderungen">
      <p>Politische Positionen von Mark Petersen</p>
      <ol>{data.demands.map(demand => <li key={demand}>{demand}</li>)}</ol>
    </Section>
    <Section id="quellen"><Source names={Object.keys(sources) as SourceKey[]}/></Section>
  </article>;
}

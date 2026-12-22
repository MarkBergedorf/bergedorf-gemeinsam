import {pensionEditorialSections, pensionEditorialSources, wealthAssessmentTable} from '../lib/pension-editorial.mjs';
import {pensionTopics as topics} from '../lib/topic-navigation.mjs';
import {Fragment, useEffect, useState, type ReactNode} from 'react';
import {Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {useRoute} from './navigation';
import data from '../lib/pension-data.json';
import population from '../lib/pension-population.json';
import {distributionYears, pensionCapital, pensionDistribution} from '../lib/pension-model.mjs';
import './pension-page.css';

const sources = pensionEditorialSources;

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

function Section({id, tab, children}: {id: Topic; tab:string; children: ReactNode}) {
  if(tab!=='gesamt'&&tab!==id)return null;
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
    {(!tab||tab==='gesamt')&&<nav className="pension-toc" aria-label="Inhaltsverzeichnis"><ol>
      {topics.map(([id, title]) => <li key={id}><a href={'#rente/' + id}>{title}</a></li>)}
    </ol><a href="#rente/gesamt">Gesamte Ausarbeitung lesen</a></nav>}

    <Section tab={tab} id="historie">
      <p className="pension-callout">{pensionEditorialSections.historie.paragraphs[0]}</p>
      <p>{pensionEditorialSections.historie.paragraphs[1]}</p>
      <Chart title="Kumulierter Fehlbetrag seit 1957" unit="Mrd. € nominal" points={totals} keys={['Kumulierter Fehlbetrag']}/>
      <Chart title="Jährliche Fehlbeträge 2020–2025" unit="Mrd. € nominal" points={totals.slice(-6)} keys={['Jahresfehlbetrag']} bars/>
      <Chart title="Rentenausgaben, Leistungen und Bundesmittel 2020–2025" unit="Mrd. € nominal" points={totals.slice(-6)}
        keys={['Rentenausgaben', 'Versicherungsfremde Leistungen', 'Bundesmittel']} bars/>
    </Section>

    <Section tab={tab} id="leistungen">
      <p>{pensionEditorialSections.leistungen.paragraphs[0]}</p>
      <p>{pensionEditorialSections.leistungen.paragraphs[1]}</p>
      <p>{pensionEditorialSections.leistungen.paragraphs[2]}</p>
      <Source names={['drv', 'drvFunding', 'drvPosition']}/>
    </Section>

    <Section tab={tab} id="drv">
      <Table {...pensionEditorialSections.drv.tables[0]}/>
      <Table {...pensionEditorialSections.drv.tables[1]}/>
      <p>{pensionEditorialSections.drv.paragraphs[0]}</p>
      <p>{pensionEditorialSections.drv.paragraphs[1]}</p>
      <dl>{pensionEditorialSections.drv.definitions.map(([label,definition])=><Fragment key={label}><dt>{label}</dt><dd>{definition}</dd></Fragment>)}</dl>
      <Table {...pensionEditorialSections.drv.tables[2]}/>
      <Source names={['drv', 'drvPosition', 'drvFunding', 'sgb', 'adgPdf']}/>
    </Section>

    <Section tab={tab} id="system">
      <p>{pensionEditorialSections.system.paragraphs[0]}</p>
      <Table {...pensionEditorialSections.system.tables[0]}/>
      <p>{pensionEditorialSections.system.paragraphs[1]}</p>
      <Source names={['bmas']}/>
    </Section>

    <Section tab={tab} id="demografie">
      <p>{pensionEditorialSections.demografie.paragraphs[0]}</p>
      <p>{pensionEditorialSections.demografie.paragraphs[1]}</p>
      <p>{pensionEditorialSections.demografie.paragraphs[2]}</p>
      <p>{pensionEditorialSections.demografie.paragraphs[3]}</p>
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

    <Section tab={tab} id="modell">
      <p>Die Modellrechnung verteilt den vollständigen ADG-Betrag von {format(pensionCapital, 0)} € gleichmäßig. Sie berücksichtigt weder Verzinsung, Inflation, Verwaltungskosten noch künftige Änderungen der Rentenausgaben.</p>
      <Table title="Mathematische Modellrechnung" headers={['Verteilungszeitraum', 'Jährlich verfügbar']} rows={distributionYears.map(period =>
        period === 20 ? [<strong>20 Jahre</strong>, <strong>{billion(pensionDistribution(period).annual)}</strong>] :
          [period + ' Jahre', billion(pensionDistribution(period).annual)])}/>
      <p className="pension-callout">Über 20 Jahre wären jährlich {billion(pensionDistribution(20).annual)} verfügbar. Das entspricht {format(pensionDistribution(20).percentage, 1)} % des DRV-Fehlbetrags von 2023 (39,80 Mrd. €) und liegt um {billion(pensionDistribution(20).difference)} beziehungsweise 39,6 % darüber. Der Vergleich beschreibt die Größenordnung anhand des Referenzjahrs 2023.</p>
      <Source names={['adgPdf', 'drv']}/>
    </Section>

    <Section tab={tab} id="rechner">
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

    <Section tab={tab} id="recht">
      <p>{pensionEditorialSections.recht.paragraphs[0]}</p>
      <Source names={['sgb', 'drvFunding']}/>
    </Section>

    <Section tab={tab} id="vermoegen">
      <p>{pensionEditorialSections.vermoegen.paragraphs[0]}</p>
      <Table {...pensionEditorialSections.vermoegen.tables[0]}/>
      <p>{pensionEditorialSections.vermoegen.paragraphs[1]}</p>
      <Source names={['wealthAccounts', 'bundesbank', 'diwDistribution', 'diwModels']}/>
    </Section>

    <Section tab={tab} id="abgabe">
      <p>{pensionEditorialSections.abgabe.paragraphs[0]}</p>
      <p>{pensionEditorialSections.abgabe.paragraphs[1]}</p>
      <p>{pensionEditorialSections.abgabe.paragraphs[2]}</p>
      <p>{pensionEditorialSections.abgabe.paragraphs[3]}</p>
      <Table {...pensionEditorialSections.abgabe.tables[0]}/>
      <p>{pensionEditorialSections.abgabe.paragraphs[4]}</p>
      <Table {...wealthAssessmentTable}/>
      <p>{pensionEditorialSections.abgabe.paragraphs[5]}</p>
      <Source names={['diwModels', 'gg', 'lag', 'bundestag']}/>
    </Section>

    <Section tab={tab} id="stellungnahme">
      <blockquote>
        <h3>Die Rente ist sicher – wenn der Staat seiner Finanzierungsverantwortung gerecht wird</h3>
        {data.statement.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        <footer>Mark Petersen – Bergedorf gemeinsam</footer>
      </blockquote>
    </Section>
    <Section tab={tab} id="forderungen">
      <p>{pensionEditorialSections.forderungen.paragraphs[0]}</p>
      <ol>{data.demands.map(demand => <li key={demand}>{demand}</li>)}</ol>
    </Section>
    <Section tab={tab} id="quellen"><Source names={Object.keys(sources) as SourceKey[]}/></Section>
  </article>;
}

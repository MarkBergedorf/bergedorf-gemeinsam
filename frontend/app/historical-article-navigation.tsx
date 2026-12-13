'use client';
import {useState} from 'react';
import {historicalDirectoryEntries,historicalDirectoryNumber,filterHistoricalDirectory} from '../lib/historical-directory.mjs';
import {historicalBase,historicalPlaceHref} from '../lib/loneliness-local.mjs';
import {navigate} from './navigation';
import './historical-article-navigation.css';

const numberedEntries=[...historicalDirectoryEntries].sort((a,b)=>
 Number(historicalDirectoryNumber(a.id))-Number(historicalDirectoryNumber(b.id)));

function ArticleDirection({entry,direction,compact=false}:{entry?:typeof numberedEntries[number],direction:'prev'|'next',compact?:boolean}) {
 const label=direction==='prev'?'Vorheriger Eintrag':'Nächster Eintrag';
 const text=entry?label+' · Nr. '+historicalDirectoryNumber(entry.id):label;
 const content=compact?<span aria-hidden="true">{direction==='prev'?'‹':'›'}</span>:text;
 return entry
  ? <a rel={direction} href={historicalPlaceHref(entry.id)} aria-label={compact?text:undefined}>{content}</a>
  : <span aria-disabled="true" aria-label={compact?label+' nicht verfügbar':undefined}>{content}</span>;
}

export function HistoricalArticleNavigation({placeId,bottom=false}:{placeId:string,bottom?:boolean}) {
 const [selected,setSelected]=useState(placeId);
 const index=numberedEntries.findIndex(entry=>entry.id===placeId);
 const previous=numberedEntries[index-1],next=numberedEntries[index+1];
 const total=numberedEntries.length;
 return <nav className="historic-article-navigation" aria-label={bottom?'Verzeichnisnavigation am Artikelende':'Verzeichnisnavigation am Artikelanfang'}>
  {!bottom&&<div className="historic-article-number-navigation">
   <ArticleDirection entry={previous} direction="prev" compact/>
   <p className="historic-directory-number">Verzeichnisnummer <strong>{historicalDirectoryNumber(placeId)}</strong> von {total}</p>
   <ArticleDirection entry={next} direction="next" compact/>
  </div>}
  <div className="historic-article-nav-links">
   {bottom&&<><ArticleDirection entry={previous} direction="prev"/><ArticleDirection entry={next} direction="next"/></>}
   <a href={historicalBase}>Alle {total} historischen Begegnungsorte anzeigen</a>
  </div>
  {!bottom&&<form className="historic-article-picker" onSubmit={event=>{event.preventDefault();if(selected!==placeId)navigate(historicalPlaceHref(selected))}}>
   <label htmlFor="historic-article-number">Verzeichnisnummer wählen</label>
   <select id="historic-article-number" value={selected} onChange={event=>setSelected(event.target.value)}>
    {numberedEntries.map(entry=><option key={entry.id} value={entry.id}>{historicalDirectoryNumber(entry.id)} · {entry.name}</option>)}
   </select>
   <button type="submit" disabled={selected===placeId}>Eintrag öffnen</button>
  </form>}
 </nav>;
}

export function HistoricalArticleSearch() {
 const [query,setQuery]=useState('');
 const [submitted,setSubmitted]=useState('');
 const number=submitted.match(/^(?:Nr\.?\s*)?(\d+)$/i)?.[1];
 const exact=number&&numberedEntries.find(entry=>Number(historicalDirectoryNumber(entry.id))===Number(number));
 const results=!submitted?[]:number?(exact?[exact]:[]):filterHistoricalDirectory({query:submitted,includeHistoricalNames:true});
 return <details className="historic-article-search">
  <summary>Historisches Verzeichnis durchsuchen</summary>
  <form role="search" aria-label="Historisches Verzeichnis durchsuchen" onSubmit={event=>{event.preventDefault();setSubmitted(query.trim())}}>
   <label htmlFor="historic-article-search">Nummer, Name, Anschrift oder Stadtteil</label>
   <input id="historic-article-search" type="search" value={query} maxLength={300} onChange={event=>setQuery(event.target.value)}/>
   <button type="submit">Suchen</button>
  </form>
  {submitted&&<div><p role="status">{results.length} {results.length===1?'Eintrag':'Einträge'} für „{submitted}“</p>
   {results.length>0&&<ul>{results.map(entry=><li key={entry.id}><a href={historicalPlaceHref(entry.id)}>Nr. {historicalDirectoryNumber(entry.id)} · {entry.name}</a> <span>({entry.district})</span></li>)}</ul>}
  </div>}
 </details>;
}

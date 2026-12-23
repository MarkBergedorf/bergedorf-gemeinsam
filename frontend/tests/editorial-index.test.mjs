import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import state from '../pages/public-state.json' with {type:'json'};
import {platformUrl, sharePath, shareUrl} from '../lib/editorial-sharing.mjs';
import {buildEditorialIndex, buildDirectoryTree, escape} from '../scripts/editorial-index.mjs';

import {editorialBuildEntries, publicGeometry} from '../scripts/editorial-coverage.mjs';
import {guide} from '../lib/rent-guide.mjs';

const entries=editorialBuildEntries(state);
const records=buildEditorialIndex(entries);
const root=new URL('../../',import.meta.url);
const read=path=>readFile(new URL(path,root),'utf8');

test('Die Sitemap enthält jede indexierbare Redaktionsseite genau einmal und keine geschützten Routen',async()=>{
  const sitemap=await read('sitemap.xml');
  const locations=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/gu)].map(match=>match[1]);
  const canonical=records.filter(record=>record.indexable).map(record=>shareUrl(record.entry));
  assert.deepEqual(locations,[platformUrl+'wissen/',...canonical]);
  assert.equal(new Set(locations).size,locations.length);
  assert.ok(canonical.length>0&&canonical.length<records.length);
  assert.doesNotMatch(sitemap,/teilen\/(?:konto|datenschutz|impressum|anmelden|verwaltung|firebase)(?:-|\/)/u);
  const index=await read('wissen/index.html');
  for(const entry of records.filter(record=>record.indexable).map(record=>record.entry)){
    assert.ok(index.includes('href="'+escape('/bergedorf-gemeinsam/'+entry.href)+'">'+escape(entry.title)+'</a>'),entry.href);
    assert.ok(index.includes('href="'+new URL(shareUrl(entry)).pathname+'" aria-label="'+escape('Leseansicht: '+entry.title)+'"'),entry.href);
  }
  assert.equal(JSON.parse(await read('wissen/inhalte.json')).length,canonical.length);
});

test('Alle Teilen-Adressen liefern Artikeltext, sinnvolle Regeln und sichere Metadaten ohne JavaScript',async()=>{
  for(const {entry,canonical} of records){
    const html=await read(sharePath(entry)+'index.html');
    assert.match(html,/<article><h1>.+<\/h1>(?:<p>.+<\/p>|<h2>.+<\/h2>)/u,entry.href);
    assert.ok(html.includes('content="index, follow"'),entry.href);
    assert.ok(html.includes('rel="canonical" href="'+shareUrl(canonical)+'"'),entry.href);
    assert.doesNotMatch(html,/location\.replace|<meta http-equiv="refresh"|\[object Object\]/u,entry.href);
    const scripts=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gsu)];
    assert.match(html,/<nav class="editorial-sticky"[^>]*>[\s\S]*?Zurück zum Inhaltsverzeichnis[\s\S]*?Interaktive Ansicht öffnen[\s\S]*?<\/nav>\s*<main/u,entry.href);
    assert.equal(scripts.length,1,entry.href);
    assert.equal(JSON.parse(scripts[0][1]).url,shareUrl(canonical),entry.href);
  }
  const reit=await read('teilen/geschichte-orte-die-reit/index.html');
  assert.match(reit,/seit 1973 und wurde 2011 erweitert/u);
  assert.match(reit,/Gemarkung Allermöhe/u);
  assert.match(reit,/Pflege- und Entwicklungsplan/u);
  const site=await read('index.html');
  const fallback=await read('404.html');
  for(const html of [site,fallback])assert.match(html,/noindex, nofollow, noarchive/u);
});

test('Fachansichten enthalten Tabellen und vollständige Kataloglisten aus den redaktionellen Daten',async()=>{
  const rent=await read('teilen/mietkosten/index.html');
  assert.match(rent,/51\. /u);
  assert.match(rent,/<table>/u);
  const calculator=await read('teilen/rente-rechner/index.html');
  for(const period of [10,15,20,25,30])assert.match(calculator,new RegExp('<th scope="row">'+period+' Jahre</th>','u'));
  assert.match(calculator,/Monatsbetrag = Jahresbetrag ÷ 12/u);
  const history=await read('teilen/rente-historie/index.html');
  assert.match(history,/<th scope="row">1957<\/th>/u);
  assert.match(history,/<th scope="row">2025<\/th>/u);
  const map=await read('teilen/tourismus-karte/index.html');
  assert.match(map,/Kirche St. Petri und Pauli zu Bergedorf/u);
  const places=await read('teilen/einsamkeit-stadtteile-t10-6/index.html');
  assert.match(places,/href="[^"]+ort-sander-krug\/"/u);
});

test('Öffentliche Geometrien und sämtliche Kapitel sind direkt verlinkt und bytegetreu verfügbar',async()=>{
  const directory=await read('wissen/index.html');
  const assetDir=new URL('../public/assets/',import.meta.url);
  const files=(await readdir(assetDir)).filter(file=>file.endsWith('.geojson')).sort();
  assert.deepEqual(publicGeometry.map(([file])=>file).sort(),files);
  for(const file of files){
    assert.ok(directory.includes('/assets/'+file),file);
    const original=await readFile(new URL(file,assetDir),'utf8');
    assert.equal(await read('assets/'+file),original,file);
    const data=JSON.parse(original);
    assert.ok(data.type==='FeatureCollection'?data.features.length:data.type==='Feature'&&data.geometry,file);
  }
  const rental=await read('teilen/mietkosten/index.html');
  for(const {number} of guide.sections){
    const path='teilen/mietkosten-abschnitt-'+number+'/';
    assert.ok(rental.includes('/'+path),path);
    assert.match(await read(path+'index.html'),new RegExp('<h2>'+number+'\\. '));
  }
});

test('Themenbaum ordnet Ortsartikel und historische Gaststätten ihrem Originalbereich zu',()=>{
  const tree=buildDirectoryTree(records.filter(record=>record.indexable).map(record=>record.entry));
  const flatten=nodes=>nodes.flatMap(node=>[node,...flatten(node.children)]);
  const all=flatten([...tree.values()].flat());
  assert.equal(new Set(all.map(({entry})=>entry.href)).size,all.length);
  for(const [parent,child] of [
    ['#geschichte/orte','#geschichte/orte/die-reit'],
    ['#einsamkeit/stadtteile/t10-6','#einsamkeit/stadtteile/t10-6?ort=kogge'],
    ['#rente','#rente/rechner'],
  ]){
    assert.ok(all.find(node=>node.entry.href===parent).children.some(node=>node.entry.href===child),child);
  }
});

test('Touristische Leseansichten verlinken jedes externe Ziel höchstens einmal',async()=>{
  const {editorialPage}=await import('../scripts/editorial-index.mjs');
  const {tourismLinkKey}=await import('../lib/tourism-navigation.mjs');
  const links=new Map(entries.map(entry=>[entry.href,'/bergedorf-gemeinsam/'+sharePath(entry)]));
  for(const record of records.filter(record=>record.entry.href.startsWith('#tourismus'))){
    const hrefs=[...editorialPage(record,links).html.matchAll(/<a href="(https?:[^"]+)"/gu)]
      .map(([,href])=>tourismLinkKey(href.replaceAll('&amp;','&')));
    assert.equal(new Set(hrefs).size,hrefs.length,record.entry.href);
  }
});

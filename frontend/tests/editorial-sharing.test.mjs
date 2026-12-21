import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import sharp from 'sharp';
import {decodeShareQr} from './fixtures/share-qr.mjs';
import publicState from '../pages/public-state.json' with {type:'json'};
import {editorialShareCatalog,formats,platformUrl,shareAsset,shareEntryForRoute,sharePath} from '../lib/editorial-sharing.mjs';
import {parseRoute} from '../lib/navigation.mjs';

const catalog=editorialShareCatalog(publicState);
const resolve=href=>shareEntryForRoute(parseRoute(href),catalog,publicState);
const root=new URL('../../',import.meta.url);
const history='#einsamkeit/stadtteile/t10-6?ort=eldorado';
const market='#tourismus/wochenmaerkte/biomarkt-bergedorf';
test('Explizite redaktionelle Freigaben enthalten Hauptseiten und veröffentlichte Einzelziele',()=>{
  for(const href of ['#start','#einsamkeit/stadtteile/t10-6',history,market,'#tourismus/karte?ort=schloss','#rente/rechner','#geschichte/artikel/ueberblick']) {
    assert.equal(resolve(href)?.href,href);
  }
  assert.equal(resolve(history+'&q=persoenlich').href,history);
  assert.equal(resolve('#rente/rechner?einkommen=2400').href,'#rente/rechner');
  assert.equal(new Set([...catalog.values()].map(sharePath)).size,catalog.size);
});
test('Rechtliches, Konten, Nutzerinhalte, unbekannte Orte und private Eingaben sind keine Teilen-Ziele',()=>{
  for(const href of ['#datenschutz','#impressum','#ueber','#kontakt','#anmelden','#registrieren','#konto/benachrichtigungen',
    '#verwaltung','#werkstatt','#beitrag/nutzerentwurf','#meine/neu/geschichte','#geschichte?historyType=memory',
    '#nachrichten/pressediskussion','#organisation/eintrag/document-123','#tourismus/karte?ort=unbekannt','#rente/private-ergebnisse']) {
    assert.equal(resolve(href),undefined);
  }
  const entry=[...catalog.values()].find(record=>record.href.startsWith('#organisation/eintrag/editorial-')&&!record.href.includes('?'));
  const runtime={...publicState,documents:[{published:{catalogRef:entry.href.split('editorial-')[1]}}]};
  assert.equal(shareEntryForRoute(parseRoute(entry.href),catalog,runtime),undefined);
});
test('Jede redaktionelle Vorschauseite hat ihr statisches Ziel und ein vorhandenes Querformat',async()=>{
  for(const entry of catalog.values()){
    const html=await readFile(new URL(sharePath(entry)+'index.html',root),'utf8');
    assert.doesNotMatch(html,/Bergedorf gemeinsam [·|] Bergedorf gemeinsam/u,entry.href);
    assert.match(html,/<meta property="og:title" content="[^"]+">/);
    assert.ok(html.includes('content="'+platformUrl+shareAsset(entry)+'"'),entry.href);
    const png=await readFile(new URL(shareAsset(entry),root));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],formats.quer);
  }
});
test('Dauerhafter QR-Code in PNG, SVG und allen Kartenformaten decodiert zur öffentlichen Startseite',async()=>{
  const entry=resolve(history);
  const files=['assets/social/bergedorf-gemeinsam-qr.png','assets/social/bergedorf-gemeinsam-qr.svg',...Object.keys(formats).map(format=>shareAsset(entry,format))];
  const standalone=await sharp(await readFile(new URL(files[0],root))).metadata();
  const modules=standalone.width/32;
  const placements={
    'quer.png':{margin:66,top:456,unit:3},
    'quadrat.svg':{margin:76,top:822,unit:4},
    'hoch.svg':{margin:76,top:1472,unit:7},
  };
  for(const file of files){
    let input=await readFile(new URL(file,root));
    const {width,height}=await sharp(input).metadata();
    const placement=placements[file.split('/').at(-1)];
    const size=placement?modules*placement.unit:0;
    let crop=placement?{left:width-placement.margin-size,top:placement.top,width:size,height:size}:{left:0,top:0,width,height};
    if(placement && file.endsWith('.svg')){
      // Decode the exact embedded glyph at its native module scale.
      // Chromium separately checks the fully composed image after PNG export.
      const match=input.toString().match(/<g transform="translate\((\d+) (\d+)\) scale\((\d+)\)" shape-rendering="crispEdges">([\s\S]*?)<\/g>/u);
      assert.deepEqual(match?.slice(1,4).map(Number),[crop.left,crop.top,placement.unit],file);
      input=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${modules*4}" height="${modules*4}" viewBox="0 0 ${modules} ${modules}" shape-rendering="crispEdges">${match[4]}</svg>`);
      crop={left:0,top:0,width:modules*4,height:modules*4};
    }
    assert.equal(await decodeShareQr(input,crop,modules),platformUrl,file);
  }
});

test('Alle redaktionellen Freigaben enthalten redaktionellen Text ohne serialisierte Objekte',()=>{
  assert.ok(catalog.size>=826, 'Der veröffentlichte Bestand von 826 Teilen-Adressen ist vollständig');
  for(const entry of catalog.values()){
    assert.ok(entry.body.length >= 45,entry.href);
    assert.doesNotMatch(entry.body,/\[object Object\]|Bergedorf gemeinsam · Bergedorf gemeinsam/u,entry.href);
  }
  const reit=resolve('#geschichte/orte/die-reit');
  assert.match(reit.body,/seit 1973 und wurde 2011 erweitert/);
  assert.match(reit.body,/Gemarkung Allermöhe/);
  assert.match(resolve(history).body,/Büsselmann/);
  assert.match(resolve(market).body,/Donnerstag/);
});

test('Neue freigegebene Redaktionseinträge sind beim nächsten Build automatisch teilbar',()=>{
  const entry={id:'regression-neuer-eintrag',title:'Neuer Redaktionseintrag',
    description:'Ein neu angelegter und öffentlich freigegebener redaktioneller Beitrag.',readerStatus:'released'};
  const state={...publicState,editorialEntries:[...publicState.editorialEntries,entry]};
  const next=editorialShareCatalog(state);
  const added=next.get('#organisation/eintrag/editorial-'+entry.id);
  assert.equal(next.size,catalog.size+1);
  assert.equal(added.title,entry.title);
  assert.ok(added.body.includes(entry.description));
  assert.ok(sharePath(added).endsWith('/'));
  assert.ok(shareAsset(added).endsWith('/quer.png'));
});

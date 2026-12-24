import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium,expect} from '@playwright/test';
import chromiumBinary from '@sparticuz/chromium';

const base='http://127.0.0.1:5185/bergedorf-gemeinsam/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','5185','--strictPort'],{stdio:'ignore'});
let browser;
try{
 for(let attempt=0;!(await fetch(base).catch(()=>null))?.ok;attempt++){
  if(attempt===40||server.exitCode!==null)throw Error('Tourismus-Vorschau nicht erreichbar');
  await delay(250);
 }
 browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:chromiumBinary.args});
 const page=await browser.newPage({serviceWorkers:'block'});
 for(const width of [390,768,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto(base+'#tourismus');
  await page.reload();
  const legend=page.locator('.tourism-map-guide');
  await legend.locator('summary').click();
  await expect(legend.getByText('G · Gastronomie, Cafés & Einkehr',{exact:true})).toBeVisible();
  await expect(page.locator('.tourism-highlights li')).toHaveCount(10);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),width);
 }
 await page.getByRole('button',{name:'Alle 10 Highlights anzeigen'}).click();
 await expect(page.getByRole('button',{name:'Zurück zur Kartenauswahl'})).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.tourism-map-canvas')).toHaveCount(0);
 await page.route('https://tiles.openfreemap.org/**',route=>route.abort());
 await page.getByRole('button',{name:'Zustimmen',exact:true}).click();
 await expect(page.locator('[data-tourism-protected-area="boberger-niederung"]')).toHaveCount(2);
 await expect(page.locator('[data-tourism-protected-area="kirchwerder-wiesen"]')).toHaveCount(0);
 await page.getByRole('button',{name:'Zurück zur Kartenauswahl'}).click();
 await expect(page.locator('[data-tourism-protected-area]')).toHaveCount(18);

 for(const width of [390,768,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto(base+'#tourismus/mobilitaet');
  const filter=page.getByRole('checkbox',{name:/Bahnhöfe und S-Bahn/});
  const station=page.locator('[data-tourism-map-items~="bahnhof-bergedorf"]');
  const coach=page.locator('[data-tourism-map-items~="reisebus-frascatiplatz"]');
  await expect(station).toHaveCount(1);
  await expect(coach).toHaveCount(1);
  const roadFilter=page.getByRole('checkbox',{name:/Autobahnanschlüsse und Zufahrten/});
  for(const id of ['a25-neuallermoehe-west','a25-nettelnburg','a25-bergedorf','a25-curslack',
   'parkhaus-sachsentor','parkhaus-marktkauf','ccb-parkhaus','pr-bergedorf','s-allermoehe','zob-bergedorf','bus-allermoehe']){
   await expect(page.locator(`[data-tourism-map-items~="${id}"]`)).toHaveCount(1);
  }
  const exit=page.locator('[data-tourism-map-items~="a25-bergedorf"]');
  await exit.evaluate(marker=>marker.dispatchEvent(new MouseEvent('click',{bubbles:true})));
  await expect(page.locator('.leaflet-popup').getByRole('heading',{name:'A25 · Hamburg-Bergedorf (5)'})).toBeVisible();
  await expect(page.locator('.leaflet-popup').getByText(/westwärts Richtung Hamburg-Zentrum.*ostwärts Richtung Geesthacht/)).toBeVisible();
  await roadFilter.uncheck();
  await expect(exit).toHaveCount(0);
  await roadFilter.check();
  await expect(exit).toHaveCount(1);
  await filter.uncheck();
  await expect(station).toHaveCount(0);
  await expect(coach).toHaveCount(1);
  await filter.check();
  await expect(station).toHaveCount(1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),width);
 }
 for(const width of [390,768,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto(base+'#tourismus/rundgaenge');
  await page.reload();
  const summary=page.getByText('Wanderungen von Schloss zu Schloss',{exact:true});
  const group=page.locator('details').filter({has:summary});
  const short=group.getByRole('checkbox',{name:/Schloss-zu-Schloss-Spaziergang/});
  const shortLine=page.locator('[data-tourism-map-route="schloss-zu-schloss-kurz"]');
  const loop=group.getByRole('checkbox',{name:/Schloss-zu-Schloss-Rundwanderung/});
  const loopLines=page.locator('[data-tourism-map-route="schloss-zu-schloss-rundwanderung"]');
  await expect(group).not.toHaveAttribute('open','');
  await expect(short).toBeHidden();
  await expect(shortLine).toHaveCount(1);
  const cityShort=page.locator('[data-tourism-map-route="spaziergang"]');
  const cityLong=page.locator('[data-tourism-map-route="grosse-bergedorfer-runde"]');
  await expect(cityShort).toHaveCount(1);
  await expect(cityLong).toHaveCount(1);
  await expect(cityLong).toHaveAttribute('stroke-dasharray','12 8');
  await expect(page.locator('[data-tourism-map-stations~="spaziergang-entdeckerpunkt-12"]')).toHaveCount(1);
  await expect(page.locator('[data-tourism-map-stations~="grosse-bergedorfer-runde-entdeckerpunkt-13"]')).toHaveCount(1);
  const cityFilter=page.getByRole('checkbox',{name:/Große Bergedorfer Runde/});
  await cityFilter.uncheck();
  await expect(cityLong).toHaveCount(0);
  await expect(cityShort).toHaveCount(1);
  await cityFilter.check();
  await expect(cityLong).toHaveCount(1);

  await expect(page.getByRole('checkbox',{name:/Kurze Runde zu den Brauereiteichen/})).toBeVisible();
  await expect(page.getByRole('checkbox',{name:/Bille-Runde durch Krähenwald/})).toBeVisible();
  await summary.click();
  await expect(group.getByRole('checkbox')).toHaveCount(4);
  await expect(short).toBeChecked();
  for(const name of [/Schloss-zu-Schloss-Wanderung/,/Erweiterte Bille-Wanderung/,/Schloss-zu-Schloss-Rundwanderung/])
   await expect(group.getByRole('checkbox',{name})).not.toBeChecked();
  await short.uncheck();
  await expect(shortLine).toHaveCount(0);
  await loop.check();
  await expect(loopLines).toHaveCount(2);
  await expect(page.locator('[data-tourism-map-stations~="schloss-zu-schloss-rundwanderung-1"]')).toHaveCount(1);
  await summary.click();
  await expect(loop).toBeHidden();
  await expect(loopLines).toHaveCount(2);
  await expect(shortLine).toHaveCount(0);
  await page.getByLabel('Streckenlänge',{exact:true}).selectOption('6');
  await expect(loopLines).toHaveCount(0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),width);
 }
 const plain=await browser.newPage({javaScriptEnabled:false,serviceWorkers:'block'});
 await plain.goto(base+'teilen/tourismus-mobilitaet/');
 await expect(plain.getByRole('link',{name:'Frascatiplatz – Reisebusse mit Ausnahmegenehmigung'}).first()).toBeVisible();
 await plain.goto(base+'teilen/tourismus-rad-schloss-zu-schloss-rundwanderung/');
 const hikeDownload=plain.getByRole('link',{name:'GPX-Wanderstrecke herunterladen'});
 await expect(hikeDownload).toHaveAttribute('href','../../assets/schloss-zu-schloss-rundwanderung.gpx');
 assert.ok((await plain.request.get(base+'assets/schloss-zu-schloss-rundwanderung.gpx')).ok());
 await plain.goto(base+'teilen/tourismus/');
 await expect(plain.getByRole('heading',{name:'10 Highlights in Bergedorf'})).toBeVisible();
 await expect(plain.getByRole('heading',{name:'Kartenzeichen und Kategorien'})).toBeVisible();
 await plain.goto(base+'teilen/tourismus-unterkunft-faehrhaus-tatenberg/');
 await expect(plain.getByRole('heading',{name:'Fährhaus Tatenberg – Gästezimmer und Wohnmobile',exact:true})).toBeVisible();
 await expect(plain.getByRole('link',{name:'Fährhaus Tatenberg – Betreiber'})).toHaveAttribute('href','https://faehrhaus-tatenberg.de/');
 console.log('Tourismus-Legende, Einwilligungsgrenze und zehn Highlights bei 390, 768 und 1440 Pixel sowie statische Leseansicht geprüft.');
}finally{
 await browser?.close();
 server.kill();
}

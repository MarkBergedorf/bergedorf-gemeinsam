import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium,expect} from '@playwright/test';
import chromiumBinary from '@sparticuz/chromium';
import {socialFacilities} from '../lib/social-directory.mjs';

const base='http://127.0.0.1:5187/bergedorf-gemeinsam/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','5187','--strictPort'],{stdio:'ignore'});
let browser;
try {
 for(let attempt=0;!(await fetch(base).catch(()=>null))?.ok;attempt++){
  if(attempt===40||server.exitCode!==null)throw Error('Sozialverzeichnis-Vorschau nicht erreichbar');
  await delay(250);
 }
 browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:chromiumBinary.args});
 const page=await browser.newPage({serviceWorkers:'block'});
 let tileRequests=0;
 await page.route('https://tiles.openfreemap.org/**',route=>{tileRequests++;return route.abort()});
 for(const width of [390,768,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto(base+'#soziales');
  await page.reload();
  await expect(page.getByRole('heading',{name:'Sozialraumkarte'})).toBeVisible();
  await expect(page.locator('.tourism-map-canvas')).toHaveCount(0);
  assert.equal(tileRequests,0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),width);
  await page.getByLabel('Suchbegriff').fill('Pflegestützpunkt');
  await expect(page.getByRole('status').filter({hasText:/^1 Angebot$/u})).toBeVisible();
  await page.getByRole('link',{name:/Pflegestützpunkt/u}).click();
  const link=page.getByRole('link',{name:/Google Maps/u});
  const url=new URL(await link.getAttribute('href'));
  assert.equal(url.searchParams.get('travelmode'),'transit');
  assert.equal(url.searchParams.has('origin'),false);
  await page.getByRole('link',{name:'Zur Übersicht'}).click();
 }
 await page.getByLabel('Suchbegriff').fill('');
 await page.getByRole('button',{name:'Datenschutz und Kartenfreigabe'}).click();
 await page.getByRole('button',{name:'Zustimmen',exact:true}).click();
 await expect(page.locator('.tourism-map-canvas')).toBeVisible();
 await expect(page.locator('.tourism-map-canvas .leaflet-marker-icon')).toHaveCount(socialFacilities.filter(facility=>facility.positionUrl).length);
} finally {
 await browser?.close();
 server.kill();
}

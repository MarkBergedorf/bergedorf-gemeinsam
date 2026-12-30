import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium,expect} from '@playwright/test';
import chromiumBinary from '@sparticuz/chromium';
import {socialOffers,socialFacilities,getSocialFacilityOffers,getSocialMapGroups} from '../lib/social-directory.mjs';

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
  await expect(page.getByRole('heading',{name:'Ergebnisliste'})).toBeVisible();
  await expect(page.locator('.tourism-map-canvas')).toHaveCount(0);
  assert.equal(tileRequests,0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),width);
  await expect(page.locator('.social-result-card')).toHaveCount(20);
  assert(await page.locator('.social-map-column').evaluate(node=>Boolean(node.compareDocumentPosition(document.querySelector('.social-results'))&Node.DOCUMENT_POSITION_FOLLOWING)));
  assert.equal(await page.locator('.social-card-grid').first().evaluate(node=>getComputedStyle(node).gridTemplateColumns.split(' ').length),width===390?1:2);
  await expect(page.getByRole('heading',{name:'Kartenlegende und Kategorien'})).toBeVisible();
  await expect(page.getByLabel('Beratungssprache')).toBeHidden();
  await page.getByText('Weitere Filter',{exact:true}).click();
  await expect(page.getByLabel('Beratungssprache')).toBeVisible();
  await page.getByText('Weitere Filter',{exact:true}).click();
  await page.getByRole('button',{name:'Mehr anzeigen',exact:true}).click();
  await expect(page.locator('.social-result-card')).toHaveCount(40);
  await page.getByLabel('Suchbegriff').fill('Pflegestützpunkt');
  await expect(page.getByRole('status').filter({hasText:/^1 Angebot$/u})).toBeVisible();
  await page.getByRole('link',{name:/Pflegestützpunkt/u}).click();
  const link=page.getByRole('link',{name:/Google Maps/u});
  const url=new URL(await link.getAttribute('href'));
  assert.equal(url.searchParams.get('travelmode'),'transit');
  assert.equal(url.searchParams.has('origin'),false);
  await page.goto(base+'#soziales/einrichtung/fluechtlingskontor');
  await expect(page.getByRole('heading',{name:'Flüchtlingskontor',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'jhz.bergedorf@hakiju.de'})).toHaveAttribute('href','mailto:jhz.bergedorf@hakiju.de');
  await expect(page.getByRole('main').getByRole('link',{name:'Flüchtlingskontor',exact:true})).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('link',{name:'Auf der Karte zeigen'})).toHaveCount(0);
  await page.goto(base+'#soziales/angebot/ib-integrationszentrum');
  await expect(page.getByRole('heading',{name:'Weitere Angebote dieser Einrichtung'})).toBeVisible();
  await expect(page.getByRole('link',{name:'IB – Berufssprachkurse Deutsch B2'})).toBeVisible();
  await page.getByRole('link',{name:'Zur Übersicht'}).click();
 }
 const detailHashes=socialOffers.map(offer=>['angebot/'+offer.id,offer.name]);
 for(const facility of socialFacilities){
  const matching=getSocialFacilityOffers(facility);
  detailHashes.push(['einrichtung/'+facility.id,matching.length===1?matching[0].name:facility.name]);
 }
 for(const [path,name] of detailHashes){
  await page.evaluate(path=>{location.hash='#soziales/'+path},path);
  await expect(page.getByRole('heading',{level:1,name,exact:true})).toBeVisible();
 }
 await page.goto(base+'#soziales');

 await page.getByLabel('Suchbegriff').fill('');
 const enable=async tab=>{
  await tab.getByRole('button',{name:'Datenschutz und Kartenfreigabe'}).click();
  await tab.getByRole('button',{name:'Zustimmen',exact:true}).click();
  const map=tab.getByRole('region',{name:'Karte der geprüften Einrichtungsstandorte'});
  await expect(map.locator('.social-map-marker').first()).toBeVisible();
  return map;
 };
 const zoom=async map=>Number(await map.getAttribute('data-zoom'));
 const reset=tab=>tab.getByRole('button',{name:'Kartenausschnitt zurücksetzen'}).click();
 const map=await enable(page);
 const clusters=map.locator('.social-map-cluster');
 await expect(clusters.first()).toBeVisible();
 const sizes=await map.locator('.social-map-marker').evaluateAll(elements=>elements.map(element=>
  element.classList.contains('social-map-cluster')?Number(element.textContent):1));
 assert.equal(sizes.reduce((a,b)=>a+b,0),getSocialMapGroups(socialOffers).length);
 let before=await zoom(map);
 await page.getByRole('button',{name:'Karte vergrößern'}).click();
 await expect.poll(()=>zoom(map)).toBeGreaterThan(before);
 before=await zoom(map);
 await page.getByRole('button',{name:'Karte verkleinern'}).click();
 await expect.poll(()=>zoom(map)).toBeLessThan(before);
 await reset(page);
 before=await zoom(map);
 await map.hover({position:{x:120,y:105}});
 await page.mouse.wheel(0,-320);
 await expect.poll(()=>zoom(map)).toBeGreaterThan(before);
 await reset(page);
 before=await zoom(map);
 await map.dblclick({position:{x:120,y:105}});
 await expect.poll(()=>zoom(map)).toBeGreaterThan(before);
 await reset(page);
 before=await zoom(map);
 await clusters.first().click();
 await expect.poll(()=>zoom(map)).toBeGreaterThan(before);
 await expect(map.locator('.social-map-location').first()).toBeVisible();

 await page.getByLabel('Suchbegriff').fill('Pflegestützpunkt');
 await expect(map.locator('.social-map-location')).toHaveCount(1);
 await expect.poll(()=>zoom(map)).toBe(16);
 const marker=map.locator('.social-map-location');
 const detail=map.getByRole('link',{name:/Pflegestützpunkt/u});
 await marker.hover();
 await expect(detail).toBeVisible();
 await detail.hover();
 await page.waitForTimeout(420);
 await expect(detail).toBeVisible();
 await expect(map.locator('.social-map-popup')).toContainText('Weidenbaumsweg 21');
 await expect(map.locator('.social-map-popup')).toContainText('Beratung');
 await expect(map.getByRole('link',{name:/ÖPNV-Route/})).toBeVisible();
 await map.hover({position:{x:80,y:125}});
 await expect(detail).toHaveCount(0);
 await marker.focus();
 await page.keyboard.press('Enter');
 await expect(detail).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(marker).toBeFocused();
 await expect(detail).toHaveCount(0);
 await marker.click();
 await expect(page.locator('.social-result-card-selected')).toHaveCount(1);
 await expect(map.getByRole('link',{name:/Pflegestützpunkt/u})).toBeVisible();
 await page.getByRole('button',{name:'Auf der Karte zeigen'}).click();
 await expect(map.locator('.social-map-selected')).toBeVisible();
 await expect(detail).toBeVisible();
 await expect(page.getByRole('heading',{name:'Sozialraumkarte'})).toBeInViewport();
 await page.getByRole('button',{name:/Favorit: Pflegestützpunkt/}).click();
 await expect(page.getByRole('button',{name:/Favorit: Pflegestützpunkt/})).toHaveAttribute('aria-pressed','true');
 await page.locator('.social-result-card').getByRole('button',{name:'Teilen',exact:true}).click();
 await expect(page.getByLabel('Angebotslink zum Kopieren')).toHaveValue(/teilen\/soziales-angebot-pflegeberatung/u);
 await page.getByRole('checkbox',{name:'Beratung',exact:true}).uncheck();
 await expect(map.locator('.social-map-marker')).toHaveCount(0);
 await expect(page.getByText('Für diese Auswahl gibt es keine Kartenpunkte.')).toBeVisible();
 await page.getByRole('checkbox',{name:'Beratung',exact:true}).check();
 await expect(map.locator('.social-map-location')).toHaveCount(1);
 await page.getByRole('button',{name:'Karte entladen'}).click();
 await expect(map).toHaveCount(0);

 for(const width of [390,768]){
  const touch=await browser.newPage({viewport:{width,height:900},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  await touch.route('https://tiles.openfreemap.org/**',route=>route.abort());
  await touch.goto(base+'#soziales');
  const touchMap=await enable(touch);
  before=await zoom(touchMap);
  await touch.getByRole('button',{name:'Karte vergrößern'}).tap();
  await expect.poll(()=>zoom(touchMap)).toBeGreaterThan(before);
  before=await zoom(touchMap);
  await touch.getByRole('button',{name:'Karte verkleinern'}).tap();
  await expect.poll(()=>zoom(touchMap)).toBeLessThan(before);
  await reset(touch);
  await touchMap.scrollIntoViewIfNeeded();
  const rect=await touchMap.boundingBox();
  assert.ok(rect);
  const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  const cdp=await touch.context().newCDPSession(touch);
  const fingers=offset=>[{x:x-offset,y,id:1},{x:x+offset,y,id:2}];
  before=await zoom(touchMap);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers(22)});
  for(const offset of [28,42,60,82])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers(offset)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect.poll(()=>zoom(touchMap)).toBeGreaterThan(before);
  await touch.getByLabel('Suchbegriff').fill('Pflegestützpunkt');
  await touchMap.locator('.social-map-location').tap();
  await expect(touchMap.getByRole('link',{name:/Pflegestützpunkt/u})).toBeVisible();
 }
 console.log('Raster, Legende, Zoom, Markerfenster mit Maus, Touch und Tastatur sowie Kartensprung bei 390, 768 und 1440 Pixeln geprüft.');
} finally {
 await browser?.close();
 server.kill();
}

import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import binary from '@sparticuz/chromium';
import {topicMenus} from '../lib/topic-navigation.mjs';

const base=process.env.TOPIC_TEST_URL||'http://127.0.0.1:4181/bergedorf-gemeinsam/';
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(arg=>arg!=='--single-process')});
try{
 for(const width of [390,768,1440]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<1000});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  if(width===768)await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
  await page.goto(base);
  if(width===768){
   const manifestLink=await page.locator('link[rel="manifest"]').getAttribute('href');
   const manifest=await page.request.get(new URL(manifestLink,base).href);
   assert.equal(manifest.ok(),true);
   assert.equal((await manifest.json()).display,'standalone');
   await expect(page.getByText('Als Web-App geöffnet',{exact:true})).toBeVisible();
  }

  const nav=page.getByRole('navigation',{name:'Hauptnavigation'});
  const toggle=page.getByRole('button',{name:/Weitere Reiter/});
  if(await toggle.isVisible())await toggle.click();
  const tabs=nav.locator('.topic-nav-slot>button');
  await expect(tabs).toHaveCount(10);
  const links=new Set();
  for(const tab of await tabs.all()){
   await tab.focus();
   await page.keyboard.press('Enter');
   await expect(tab).toHaveAttribute('aria-expanded','true');
   const menu=nav.locator('.topic-nav-submenu:visible');
   for(const link of await menu.locator('a').all())links.add(await link.getAttribute('href'));
   await page.keyboard.press('Tab');
   await expect(menu.getByRole('link').first()).toBeFocused();
   await page.keyboard.press('Escape');
   await expect(tab).toBeFocused();
  }
  for(const [id,entries] of Object.entries(topicMenus)){
   assert(links.has('#'+id),id);
   for(const link of entries)assert(links.has(link.href),link.href);
  }
  await nav.getByRole('button',{name:'Soziales und Beratung',exact:true}).click();
  const submenu=nav.locator('.topic-nav-submenu:visible');
  await submenu.getByText('Mietkosten bei Grundsicherung – Unterthemen',{exact:true}).click();
  await submenu.getByRole('link',{name:'Hamburger Mietrichtwerte',exact:true}).click();
  await expect(page.locator('#rent-rates')).toBeVisible();
  await expect(page.locator('#rent-cap')).toHaveCount(0);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontaler Überlauf bei '+width);
  await page.getByRole('button',{name:'Zur vorherigen Seite',exact:true}).click();
  await expect(page).not.toHaveURL(/mietkosten\/richtwerte/);
  await page.getByRole('button',{name:'Zur nächsten Seite',exact:true}).click();
  await expect(page.locator('#rent-rates')).toBeVisible();
  assert.deepEqual(errors,[]);
  await page.close();
 }
 const page=await browser.newPage();
 // Device metrics combine the physical viewport with the effective CSS width at browser zoom.
 const zoomPage=await browser.newPage({viewport:{width:1920,height:1000},hasTouch:true});
 await zoomPage.goto(base);
 const cdp=await zoomPage.context().newCDPSession(zoomPage);
 for(const [physical,zoom] of [[1920,1],[1440,1.25],[1280,1],[1024,1.5],[768,1],[390,1],[390,1.25]]){
  const width=Math.floor(physical/zoom);
  await cdp.send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:zoom,mobile:false});
  assert.equal(await zoomPage.evaluate(()=>innerWidth),width);
  const navbar=zoomPage.getByRole('navigation',{name:'Hauptnavigation'});
  await expect(navbar.locator('.primary-nav-list').first()).toBeVisible();
  await zoomPage.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const button=navbar.getByRole('button',{name:'Weitere Reiter',exact:true});
  if(width===1920)await expect(button).toHaveCount(0);
  if(width<=768)await expect(button).toBeVisible();
  if(await button.isVisible()){
   const top=await zoomPage.locator('main').evaluate(el=>el.getBoundingClientRect().top+scrollY);
   await button.tap();
   await expect(navbar.locator('.topic-nav-slot>button:visible')).toHaveCount(10);
   assert((await zoomPage.locator('main').evaluate(el=>el.getBoundingClientRect().top+scrollY))>top);
  }
  await expect.poll(()=>navbar.locator('.primary-nav-list:visible').evaluateAll(rows=>rows.every(row=>{
   const rects=[...row.querySelectorAll('.nav-tab-slot>button')].map(button=>button.getBoundingClientRect());
   return rects.every((rect,i)=>rect.left>=0&&rect.right<=innerWidth+1&&(!i||rect.left>=rects[i-1].right-1));
  })),{message:physical+' px at '+zoom}).toBe(true);
  assert(await zoomPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const less=navbar.getByRole('button',{name:'Weniger Reiter',exact:true});
  if(await less.isVisible()){
   await less.focus();
   await zoomPage.keyboard.press('Escape');
   await expect(button).toBeFocused();
   await expect(button).toHaveAttribute('aria-expanded','false');
  }
 }
 await zoomPage.close();
 const failures=[];
 page.on('pageerror',error=>failures.push(error.message));
 for(const [id,links] of Object.entries(topicMenus)){
  for(const {href,label} of links){
   await page.goto(base+href);
   await expect(page.locator('main')).toBeVisible();
   await expect(page.getByText(/^(Ansicht|Thema|Veranstaltung) nicht gefunden$/)).toHaveCount(0);
   assert((await page.locator('main').innerText()).includes(label.split(' ')[0])||await page.locator('main h1, main h2').count()>0,href);
  }
  console.log(id+' · '+links.length+' Unterseiten');
 }
 await page.goto(base+'#rente/rechner');
 await expect(page.locator('.pension-section')).toHaveCount(1);
 const input=page.locator('#rente-rechner select');
 await input.selectOption('10');
 await expect(page.locator('.pension-results')).toContainText('111,08 Mrd. €');
 await page.goto(base+'#rente/gesamt');
 await expect(page.locator('.pension-section')).toHaveCount(topicMenus.rente.length);
 await page.goto(base+'#mietkosten/gesamt');
 await expect(page.locator('[id^="rent-section-"]')).toHaveCount(51);
 for(let index=1;index<=51;index++){
  await page.goto(base+'#mietkosten/abschnitt/'+index);
  await expect(page.locator('[id^="rent-section-"]')).toHaveCount(1);
  await expect(page.locator('#rent-section-'+index)).toBeVisible();
 }
 await page.goto(base+'#start/nachrichten');
 await expect(page.locator('#home-local-news')).toBeVisible();
 await page.goto(base+'#einsamkeit/stadtteile/t10-6');
 await expect(page.getByRole('heading',{name:'Historische Bildsammlung – alle 87 Abbildungen'})).toBeVisible();
 await page.goto(base+'#tourismus/karte');
 await expect(page.getByRole('button',{name:'Datenschutz und Kartenfreigabe'})).toBeVisible();
 assert.deepEqual(failures,[]);
 console.log('Alle Untermenüs, Direktaufrufe, historischen Bildsammlungen und 51 Mietkapitel geprüft.');
}finally{await browser.close()}

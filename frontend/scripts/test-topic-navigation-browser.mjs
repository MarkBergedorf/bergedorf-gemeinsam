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
  await page.goto(base);
  if(width===768){
   const manifestLink=await page.locator('link[rel="manifest"]').getAttribute('href');
   const manifest=await page.request.get(new URL(manifestLink,base).href);
   assert.equal(manifest.ok(),true);
   assert.equal((await manifest.json()).display,'standalone');
   const cdp=await page.context().newCDPSession(page);
   await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'display-mode',value:'standalone'}]});
   assert.equal(await page.evaluate(()=>matchMedia('(display-mode: standalone)').matches),true);
  }

  const nav=page.getByRole('navigation',{name:'Hauptnavigation'});
  const toggle=page.getByRole('button',{name:/Alle \d+ Themen öffnen/});
  if(await toggle.isVisible())await toggle.click();
  const tabs=nav.locator('.topic-nav-slot>button');
  await expect(tabs).toHaveCount(Object.keys(topicMenus).length);
  for(const [index,[id,links]] of Object.entries(topicMenus).entries()){
   const tab=tabs.nth(index);
   await tab.focus();
   await page.keyboard.press('Enter');
   await expect(tab).toHaveAttribute('aria-expanded','true');
   const menu=nav.locator('.topic-nav-submenu:visible');
   await expect(menu.getByRole('link')).toHaveCount(links.length+1);
   await expect(menu.getByRole('link').first()).toHaveAttribute('href','#'+id);
   for(const link of links)await expect(menu.getByRole('link',{name:link.label,exact:true})).toHaveAttribute('href',link.href);
   await page.keyboard.press('Tab');
   await expect(menu.getByRole('link').first()).toBeFocused();
   await page.keyboard.press('Escape');
   await expect(tab).toBeFocused();
   await expect(tab).toHaveAttribute('aria-expanded','false');
  }
  const rent=nav.getByRole('button',{name:'Mietkosten bei Grundsicherung',exact:true});
  if(width<1000)await rent.tap();
  else await rent.click();
  await nav.locator('.topic-nav-submenu:visible').getByRole('link',{name:'Hamburger Mietrichtwerte',exact:true}).click();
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
 await expect(page.getByRole('heading',{name:'Historische Bildsammlung – alle 88 Abbildungen'})).toBeVisible();
 await page.goto(base+'#tourismus/karte');
 await expect(page.getByRole('button',{name:'Datenschutz und Kartenfreigabe'})).toBeVisible();
 assert.deepEqual(failures,[]);
 console.log('Alle Untermenüs, Direktaufrufe, historischen Bildsammlungen und 51 Mietkapitel geprüft.');
}finally{await browser.close()}

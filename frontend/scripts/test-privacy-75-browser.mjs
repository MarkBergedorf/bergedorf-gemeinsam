import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import binary from '@sparticuz/chromium';

const base=process.env.PRIVACY_TEST_URL||'http://127.0.0.1:4181/bergedorf-gemeinsam/';
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(arg=>arg!=='--single-process')});
try{
 for(const width of [390,768,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.addInitScript(()=>{
   navigator.geolocation.getCurrentPosition=success=>{window.finishLocation=()=>success({coords:{latitude:53.49,longitude:10.21}})};
  });
  const external=new Set();
  page.on('request',request=>{if(/^https?:/.test(request.url())&&!request.url().startsWith(base))external.add(new URL(request.url()).hostname)});
  await page.goto(base+'#datenschutz');
  await expect(page.getByRole('heading',{name:/^Datenschutz/ ,level:1})).toBeVisible();
  await expect(page).toHaveTitle('Bergedorf gemeinsam – Unabhängige Bürgerplattform');
  await expect(page.locator('#datenschutz-karten')).toContainText('Standort zurücksetzen');
  await expect(page.locator('#datenschutz-browserdaten')).toContainText('Favoriten');
  await expect(page.locator('#datenschutz-redaktion')).toContainText('berufliche Namen');
  await page.getByRole('link',{name:'Karten und externe Kartendienste',exact:true}).click();
  await expect(page.locator('#datenschutz-karten h2')).toBeInViewport();
  await page.goto(base+'#datenschutz-redaktion');
  await expect(page.locator('#datenschutz-redaktion h2')).toBeInViewport();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(external.size,0,Array.from(external).join(', '));
  await page.goto(base+'#soziales');
  await page.getByText('Weitere Filter',{exact:true}).click();
  await page.getByText('Umkreis und Sozialräume',{exact:true}).click();
  await page.getByRole('button',{name:'Aktuellen Standort verwenden'}).click();
  await page.getByRole('button',{name:'Standort zurücksetzen',exact:true}).click();
  await page.evaluate(()=>window.finishLocation());
  await expect(page.getByText('Aktueller Standort ausgewählt.',{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Aktuellen Standort verwenden'}).click();
  await page.evaluate(()=>window.finishLocation());
  await expect(page.getByText('Aktueller Standort ausgewählt.',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Standort zurücksetzen',exact:true}).click();
  await expect(page.getByText('Aktueller Standort ausgewählt.',{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:/^Favorit:/}).first().click();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('bg-social-favorites'))).not.toBeNull();
  await page.getByRole('button',{name:'Alle Favoriten auf diesem Gerät löschen',exact:true}).click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('bg-social-favorites')),null);
  assert.equal(external.size,0,Array.from(external).join(', '));
  await page.close();
  console.log(width+' px: Datenschutz, Standortwiderruf und lokale Favoriten geprüft.');
 }
}finally{await browser.close()}

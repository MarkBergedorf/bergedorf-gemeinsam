import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import binary from '@sparticuz/chromium';
const base=process.env.HISTORICAL_TEST_URL||'http://127.0.0.1:4186/bergedorf-gemeinsam/';
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});
try{
 for(const width of [390,768,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  if(width===390)await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
  const external=[];
  page.on('request',req=>{if(req.url().includes('tiles.openfreemap.org'))external.push(req.url())});
  await page.route('https://tiles.openfreemap.org/**',route=>route.abort());
  await page.goto(base+'#einsamkeit/stadtteile/t10-6?ansicht=karte&ort=bla-bla');
  const shell=page.locator('.historic-map-shell');
  await expect(shell.getByText('165 historische Ortsdatensätze insgesamt')).toBeVisible();
  const load=shell.getByRole('button',{name:'Historische Karte laden'});
  await load.click();
  await page.getByRole('button',{name:'Ablehnen',exact:true}).click();
  assert.equal(external.length,0);
  await load.click();
  await page.getByRole('button',{name:'Zustimmen',exact:true}).click();
  await expect(shell.locator('.leaflet-container')).toBeVisible();
  await expect.poll(()=>external.length).toBeGreaterThan(0);
  const fields=shell.getByRole('searchbox');
  await fields.fill('Nr. 164');
  await expect(shell.locator('.historic-locator-pin,.historic-locator-cluster').first()).toBeVisible();
  await expect(shell.getByRole('status').first()).toContainText('1 nummerierte Datensätze');
  await fields.fill('Nr. 154');
  await expect(shell.locator('.historic-locator-pin')).toHaveCount(0);
  await shell.getByRole('button',{name:'Karte entladen'}).click();
  await expect(load).toBeVisible();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' px');
  await page.goto(base+'#einsamkeit/stadtteile/t10-6?ansicht=karte&ort=bahnhofsklause');
  await page.reload();
  await load.click();
  await page.getByRole('button',{name:'Zustimmen',exact:true}).click();
  const popup=shell.locator('.leaflet-popup');
  await expect(popup).toHaveCount(1);
  await expect(popup.getByText('Nr. 006 · Bahnhofsklause',{exact:true})).toBeVisible();
  await expect(shell.getByText('Die historische Karte konnte nicht geladen werden. Die nummerierte Ortsliste bleibt verfügbar.',{exact:true})).toHaveCount(0);
  await page.close();
 }
 console.log('Historische Karte, Nummernsuche, Zustimmung und Widerruf · 390/768/1440 px');
}finally{await browser.close()}

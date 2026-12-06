import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import binary from '@sparticuz/chromium';
import {historicalPlaces,historicalPlaceHref} from '../lib/loneliness-local.mjs';
import {historicalDirectoryNumber} from '../lib/historical-directory.mjs';

const base=process.env.HISTORICAL_TEST_URL||'http://127.0.0.1:4184/bergedorf-gemeinsam/';
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(arg=>arg!=='--single-process')});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 for(const record of historicalPlaces){
  await page.goto(base+historicalPlaceHref(record.id),{waitUntil:'domcontentloaded'});
  const article=page.locator('article.historic-place');
  await expect(article.locator('.historic-directory-number strong')).toHaveText(historicalDirectoryNumber(record.id));
  await expect(article.locator('dl')).toContainText(record.address);
  await expect(article.locator('.historic-source-list').last()).toContainText(/\S/);
  const phase=record.phases.at(-1);
  await expect(article.locator('.historic-phases')).toContainText(phase.statement);
 }
 assert.deepEqual(errors,[]);
 await page.close();
 for(const width of [390,768,1440]){
  const screen=await browser.newPage({viewport:{width,height:900}});
  await screen.goto(base+historicalPlaceHref('indianapolis-roller-park'));
  await expect(screen.locator('article.historic-place')).toContainText('132,50 Meter');
  await screen.goto(base+historicalPlaceHref('time'));
  await expect(screen.locator('article.historic-place')).toContainText('Mendelstraße 26g');
  assert(await screen.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontaler Überlauf bei '+width);
  await screen.close();
 }
 console.log(historicalPlaces.length+' historische Direktadressen und Artikeldaten geprüft · 390/768/1440 px');
}finally{await browser.close()}

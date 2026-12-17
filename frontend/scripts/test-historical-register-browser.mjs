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
  await expect(article.locator('.historic-directory-number')).toContainText('von '+historicalPlaces.length);
  await expect(page.getByRole('heading',{name:'Themensuche',exact:true})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Direkt zu Beratung, Gesprächsangeboten und praktischer Unterstützung',exact:true})).toHaveCount(0);
  await expect(page.locator('.loneliness-breadcrumbs a')).toHaveCount(3);
  assert.equal(await article.locator('a[href*="ansicht=karte"]').count(),await article.getByRole('heading',{name:'Geografische Zuordnung'}).count());
  await expect(article.locator('dl')).toContainText(record.address);
  await expect(article.locator('.historic-source-list').last()).toContainText(/\S/);
  const phase=record.phases.at(-1);
  await expect(article.locator('.historic-phases')).toContainText(phase.statement);
 }
 const visit = id => page.goto(base+historicalPlaceHref(id));
 const recordsByNumber = [...historicalPlaces].sort((a,b)=>Number(historicalDirectoryNumber(a.id))-Number(historicalDirectoryNumber(b.id)));
 const [first,last] = [recordsByNumber.at(0),recordsByNumber.at(-1)];
 await visit(first.id);
 await expect(page.locator('.historic-article-navigation [aria-disabled=true]')).toHaveCount(2);
 await visit(last.id);
 await expect(page.locator('.historic-article-navigation [aria-disabled=true]')).toHaveCount(2);
 await visit('eldorado');
 const nav = page.getByRole('navigation',{name:'Verzeichnisnavigation am Artikelanfang'});
 await expect(nav.getByRole('link',{name:/Nr. 104/})).toHaveAttribute('href',historicalPlaceHref(recordsByNumber[103].id));
 await nav.getByRole('link',{name:/Nr. 106/}).click();
 await expect(page.locator('.historic-directory-number strong')).toHaveText('106');
 await page.goBack();
 await expect(page.locator('.historic-directory-number strong')).toHaveText('105');
 await nav.getByLabel('Verzeichnisnummer wählen').selectOption(first.id);
 await nav.getByRole('button',{name:'Eintrag öffnen'}).click();
 await expect(page.locator('.historic-directory-number strong')).toHaveText(historicalDirectoryNumber(first.id));
 await page.goBack();
 await page.locator('.historic-article-search summary').click();
 const form=page.getByRole('search',{name:'Historisches Verzeichnis durchsuchen'});
 for(const query of ['105','Luftpost','Weidenbaumsweg 36','Bergedorf']){
  await form.getByRole('searchbox').fill(query);
  await form.getByRole('button',{name:'Suchen'}).click();
  await expect(page.locator('.historic-article-search').getByRole('link',{name:/Nr. 105/})).toHaveAttribute('href',historicalPlaceHref('eldorado'));
 }
 await page.locator('.historic-article-search').getByRole('link',{name:/Nr. 105/}).click();
 await nav.getByRole('link',{name:/Alle .* historischen Begegnungsorte/}).click();
 await expect(page.locator('#historical-directory-content')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Themensuche',exact:true})).toBeVisible();
 await expect(page.getByRole('link',{name:'Direkt zu Beratung, Gesprächsangeboten und praktischer Unterstützung',exact:true})).toBeVisible();
 assert.deepEqual(errors,[]);
 await page.close();
 for(const width of [390,768,1440]){
  const screen=await browser.newPage({viewport:{width,height:900}});
  await screen.goto(base+historicalPlaceHref('indianapolis-roller-park'));
  await expect(screen.locator('article.historic-place')).toContainText('132,50 Meter');
  await screen.goto(base+historicalPlaceHref('eldorado'));
  const position=screen.locator('.historic-article-number-navigation');
  const [previous,number,next]=await Promise.all([
   position.locator('[rel=prev]').boundingBox(),
   position.locator('.historic-directory-number').boundingBox(),
   position.locator('[rel=next]').boundingBox(),
  ]);
  assert(previous&&number&&next&&previous.x+previous.width<=number.x&&number.x+number.width<=next.x);
  assert(Math.abs(previous.y+previous.height/2-number.y-number.height/2)<1&&Math.abs(next.y+next.height/2-number.y-number.height/2)<1&&previous.height>=44&&next.height>=44);
  await expect(screen.getByRole('navigation',{name:'Verzeichnisnavigation am Artikelende'}).getByRole('link',{name:/Nr. 106/})).toBeVisible();
  await screen.goto(base+historicalPlaceHref('time'));
  await expect(screen.locator('article.historic-place')).toContainText('Mendelstraße 26g');
  assert(await screen.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontaler Überlauf bei '+width);
  await screen.close();
 }
 console.log(historicalPlaces.length+' historische Direktadressen und Artikeldaten geprüft · 390/768/1440 px');
}finally{await browser.close()}

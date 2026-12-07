import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import chromiumBinary from '@sparticuz/chromium';
import {chromium, expect} from '@playwright/test';
import {tourismCategories, tourismById, filterTourismItems} from '../lib/tourism-data.mjs';
import {tourismCategoryHref, tourismItemHref, tourismSectionEntries, tourismCategoryItems, tourismRailRoutesForItems} from '../lib/tourism-navigation.mjs';

import {tourismRouteMapPoints} from '../lib/tourism-map-routes.mjs';

const curl = promisify(execFile);
const requests = new Map();
const base = process.env.TOURISM_TEST_URL || 'http://127.0.0.1:4173/bergedorf-gemeinsam/';
const origin = new URL(base).origin;
// In environments where Chromium lacks network access, use real HTTP responses through curl.
async function bridge(page) {
  if(process.env.TOURISM_TEST_BRIDGE!=='1')return;
  const patterns=['https://tiles.openfreemap.org/**'];
  if(origin.startsWith('https:'))patterns.push(origin+'/**');
  for(const pattern of patterns)await page.route(pattern,async route=>{
    const url=new URL(route.request().url());
    if(url.origin===origin&&process.env.TOURISM_TEST_VERSION)url.searchParams.set('test',process.env.TOURISM_TEST_VERSION);
    const extension=url.pathname.split('.').at(-1);
    const contentType=({js:'text/javascript',css:'text/css',json:'application/json',geojson:'application/geo+json',svg:'image/svg+xml',webp:'image/webp',png:'image/png',pbf:'application/x-protobuf',woff2:'font/woff2'})[extension]||
      (url.origin===origin?'text/html':'application/json');
    try{
      if(!requests.has(url.href))requests.set(url.href,curl('curl',['-fsSL','--compressed','--retry','1','--max-time','20',url.href],{encoding:'buffer',maxBuffer:18000000}));
      const {stdout:body}=await requests.get(url.href);
      await route.fulfill({status:200,body,contentType,headers:{'access-control-allow-origin':'*'}});
    }catch{await route.abort();}
  });
}

const allItems=filterTourismItems();
const stationSelector='[data-tourism-map-stations]';
async function assertMapCategory(page,categoryId){
  const items=tourismCategoryItems(allItems,categoryId);
  const ids=new Set(items.map(item=>item.id));
  const stations=tourismRouteMapPoints.filter(point=>(point.itemIds||[point.itemId]).some(id=>ids.has(id)));
  const expectedItems=new Set(items.filter(item=>item.coordinateSource&&Number.isFinite(item.lat)&&Number.isFinite(item.lon)).map(item=>item.id));
  stations.forEach(point=>(point.itemIds||[point.itemId]).filter(id=>ids.has(id)).forEach(id=>expectedItems.add(id)));
  const routes=[...tourismRailRoutesForItems(items,categoryId).map(route=>route.id),...items.filter(item=>item.natureTrail||item.mapRouteId==='vierlaender-kirchentour').map(item=>item.mapRouteId||item.id)];
  const tokens=(selector,attribute)=>page.locator(selector).evaluateAll((elements,name)=>elements.flatMap(element=>element.getAttribute(name).split(' ')).sort(),attribute);
  await expect.poll(async()=>[...new Set(await tokens('[data-tourism-map-items]','data-tourism-map-items'))],{timeout:65000,message:'Kartenangebote '+categoryId}).toEqual([...expectedItems].sort());
  assert.deepEqual(await tokens(stationSelector,'data-tourism-map-stations'),stations.map(point=>point.id).sort(),categoryId);
  assert.deepEqual([...new Set(await tokens('[data-tourism-map-route]','data-tourism-map-route'))],routes.sort(),categoryId);
  assert.equal(await page.locator(stationSelector).count(),new Set(stations.map(point=>point.lat.toFixed(5)+':'+point.lon.toFixed(5))).size,categoryId);
}

const browser = await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:chromiumBinary.args.filter(arg=>arg!=='--single-process')});
try {
  for (const width of [390,768,1440]) {
    const page = await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
    await bridge(page);
    const errors=[];
    page.on('pageerror', error=>errors.push(error.message));
    await page.goto(base);
    const menu=page.getByRole('button',{name:/Alle \d+ Themen öffnen/});
    const tourism=page.getByRole('button',{name:'Gäste und Tourismus',exact:true});
    if (await menu.isVisible()) await menu.click();
    await expect(tourism).toBeVisible();
    await tourism.focus();
    await page.keyboard.press('Enter');
    await expect(tourism).toHaveAttribute('aria-expanded','true');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link',{name:'Tourismusübersicht',exact:true})).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(tourism).toBeFocused();
    await tourism.click();
    await page.locator('.tourism-nav-submenu').getByRole('link',{name:'Radfahren, Wandern & Mobilität',exact:true}).click();
    await expect(page).toHaveURL(/#tourismus\/rad$/);
    await expect(page.getByRole('heading',{name:'Radfahren, Wandern & Mobilität',exact:true,level:1})).toBeVisible();
    await expect(page.locator('[data-tourism-id="kirchentour"]')).toHaveCount(1);
    await expect(page.locator('[data-tourism-id="spaziergang"]')).toHaveCount(1);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontaler Überlauf bei '+width);
    await page.getByRole('link',{name:'Zurück zu Gäste & Tourismus',exact:true}).click();
    await expect(page.locator('.tourism-category-nav a')).toHaveCount(tourismCategories.length);
    await expect(page.locator('[data-tourism-id]')).toHaveCount(0);
    await page.getByRole('searchbox').fill('Vierländer Kirchentour');
    await expect(page.locator('[data-tourism-id="kirchentour"]')).toHaveCount(1);
    await page.getByRole('searchbox').clear();
    await page.goto(base+tourismCategoryHref('gastronomie'));
    await page.getByRole('button',{name:'Datenschutz und Kartenfreigabe'}).click();
    await page.getByRole('button',{name:'Zustimmen',exact:true}).click();
    await assertMapCategory(page,'gastronomie');
    console.log('Navigation und Gastronomiekarte bei '+width+' px geprüft.');
    await page.goto(base+tourismCategoryHref('wochenmaerkte'));
    await expect(page.locator('.tourism-market-marker')).toHaveCount(6);
    await page.getByLabel('Stadtteil oder Gebiet').selectOption('Neuallermöhe');
    await expect(page.locator('[data-tourism-id]')).toHaveCount(2);
    await expect(page.locator('.tourism-market-marker')).toHaveCount(2);
    await page.getByLabel('Stadtteil oder Gebiet').selectOption('');
    await page.getByLabel('Marktart').selectOption('organic');
    const marketDirectLink=tourismItemHref('biomarkt-bergedorf');
    await expect(page.locator('.tourism-market-marker--organic')).toHaveCount(1);
    await expect(page.locator('[data-tourism-id]')).toHaveCount(1);
    await page.getByRole('button',{name:'Auf der Karte zeigen',exact:true}).click();
    await expect(page.locator('.leaflet-popup')).toContainText('11:00–19:00');
    await expect(page.locator('.leaflet-popup').getByRole('link',{name:'Zum Listeneintrag'})).toHaveAttribute('href',marketDirectLink);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontale Überbreite der Marktansicht bei '+width+' px');

    await expect(page.locator('.tourism-map-canvas')).toBeVisible();
    assert.deepEqual(errors,[]);
    await page.close();
  }

  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});
  await bridge(page);
  const external=[];
  const tiles=[];
  page.on('response',response=>{if(response.ok()&&/\btiles\.openfreemap\.org\//.test(response.url()))tiles.push(response.url())});
  const baseOrigin=new URL(base).origin;
  page.on('request',request=>{if(new URL(request.url()).origin!==baseOrigin)external.push(request.url())});
  for(const category of tourismCategories){
    await page.goto(base+tourismCategoryHref(category.id));
    await expect(page.getByRole('heading',{name:category.label,level:1,exact:true})).toBeVisible();
    const expected=tourismSectionEntries(filterTourismItems(),category.id);
    await expect(page.locator('[data-tourism-id]')).toHaveCount(expected.entries.length);
    await expect(page.locator('.tourism-related-offers li')).toHaveCount(expected.related.length);
  }
  await page.goto(base+'#tourismus-sehenswuerdigkeiten');
  await expect(page.getByRole('heading',{name:'Geschichte & Sehenswürdigkeiten',exact:true,level:1})).toBeVisible();
  await expect(page.locator('[data-tourism-id="kirchentour"]')).toHaveCount(0);
  await expect(page.locator('.tourism-related-offers').getByRole('link',{name:'Vierländer Kirchentour',exact:true})).toHaveAttribute('href',tourismItemHref('kirchentour'));
  await page.goto(base+'#tourismus/karte');
  const consent=page.getByRole('button',{name:'Datenschutz und Kartenfreigabe'});
  await expect(consent).toBeVisible();
  await consent.click();
  await page.getByRole('button',{name:'Ablehnen',exact:true}).click();
  await expect(page.locator('.tourism-map-canvas')).toHaveCount(0);
  assert.deepEqual(external,[],'Externe Anfragen vor Zustimmung');
  await consent.click();
  await page.getByRole('button',{name:'Zustimmen',exact:true}).click();
  await expect(page.locator('.tourism-map-canvas')).toHaveClass(/leaflet-container/,{timeout:65000});
  await assertMapCategory(page,'');
  await expect.poll(()=>tiles.some(url=>/\.pbf(?:\?|$)/.test(url)),{timeout:65000,message:'Erfolgreich geladene OpenFreeMap-Vektorkacheln'}).toBe(true);
  await expect.poll(()=>page.locator('.history-liberty-background canvas').evaluateAll(canvases=>canvases.some(canvas=>{
    const context=canvas.getContext('2d');
    if(!context||canvas.width<2||canvas.height<2)return false;
    const pixels=context.getImageData(0,0,canvas.width,canvas.height).data;
    const colors=new Set();
    for(let i=0;i<pixels.length;i+=160){if(pixels[i+3])colors.add(pixels[i]+','+pixels[i+1]+','+pixels[i+2]);if(colors.size>12)return true}
    return false;
  })),{timeout:65000,message:'Straßengrundkarte tatsächlich gezeichnet'}).toBe(true);
  const markerCount=await page.locator(stationSelector).count();
  const audio=page.getByRole('checkbox',{name:/Audiotour Serrahn/});
  await audio.uncheck();
  await expect(page.locator('[data-tourism-map-stations*="audiotour-"]')).toHaveCount(0);
  await audio.check();
  await expect(page.locator('[data-tourism-map-stations*="audiotour-"]')).toHaveCount(7);
  for(const category of tourismCategories){
    await page.evaluate(hash=>{location.hash=hash},tourismCategoryHref(category.id));
    await expect(page.getByRole('heading',{name:category.label,exact:true,level:1})).toBeVisible();
    await expect(consent).toHaveCount(0);
    await assertMapCategory(page,category.id);
    await page.reload({waitUntil:'domcontentloaded'});
    await assertMapCategory(page,category.id);
    console.log('Kategorienwechsel und Direktaufruf: '+category.id);
  }
  for (const market of allItems.filter(item=>item.marketInfo)) {
    await page.goto(base+tourismItemHref(market.id));
    await expect(page.locator('[data-tourism-id="'+market.id+'"]')).toBeVisible();
  }
  await page.clock.setFixedTime(new Date('2026-12-24T11:00:00+01:00'));
  await page.goto(base+tourismCategoryHref('wochenmaerkte'));
  await page.reload();
  await page.getByLabel('Heute geöffnet').check();
  await expect(page.locator('.tourism-market-marker')).toHaveCount(2);
  await expect(page.locator('[data-tourism-id]')).toHaveCount(2);
  await page.getByLabel('Heute geöffnet').uncheck();
  await page.getByLabel('Wochentag').selectOption('5');
  await expect(page.locator('.tourism-market-marker')).toHaveCount(0);
  await expect(page.locator('[data-tourism-id]')).toHaveCount(0);
  await page.goto(base+tourismCategoryHref('rad'));
  await assertMapCategory(page,'rad');
  const tour=page.locator('[data-tourism-id="kirchentour"]');
  await expect(tour.getByRole('link',{name:tourismById('kirchentour').source.label,exact:true})).toHaveAttribute('href',tourismById('kirchentour').source.url);
  await tour.getByText('13 Stationen der Route', {exact:true}).click();
  await expect(tour.locator('ol li')).toHaveCount(13);
  await tour.getByRole('link',{name:'Hof Eggers',exact:true}).click();
  await expect(page.locator('.leaflet-popup')).toContainText('Station 11: Hof Eggers');
  await page.getByRole('checkbox',{name:'Vierländer Kirchentour',exact:true}).uncheck();
  await expect(page.locator('[data-tourism-map-route="vierlaender-kirchentour"]')).toHaveCount(0);
  await expect(page.locator('[data-tourism-map-stations*="kirchentour-"]')).toHaveCount(0);
  await page.getByRole('checkbox',{name:'Vierländer Kirchentour',exact:true}).check();
  await assertMapCategory(page,'rad');
  await page.goto(base+tourismCategoryHref('gastronomie'));
  await assertMapCategory(page,'gastronomie');
  await page.getByRole('searchbox').fill('zz kein passender Tourismusort zz');
  await expect(page.locator('[data-tourism-map-items],[data-tourism-map-stations],[data-tourism-map-route]')).toHaveCount(0);
  await expect(page.getByText('Für diese Auswahl sind keine belegten Karteninhalte eingeblendet.')).toBeVisible();
  await page.getByRole('button',{name:'Karte entladen',exact:true}).click();
  await expect(page.locator('.tourism-map-canvas')).toHaveCount(0);
  await expect(consent).toBeVisible();
  const requestsAfterRevocation=external.length;
  await page.goto(base+tourismCategoryHref('wasser'));
  await page.reload();
  await expect(consent).toBeVisible();
  assert.equal(external.length,requestsAfterRevocation,'Abrufe nach Widerruf');
  console.log(tourismCategories.length+' touristische Kategorien und Kartenfreigabe geprüft · 390/768/1440 px · '+markerCount+' Stationsmarker in der Gesamtkarte · OpenFreeMap-Hintergrund gerendert · externe Hosts nach Freigabe: '+[...new Set(external.map(url=>new URL(url).hostname))].join(', '));
} finally { await browser.close(); }

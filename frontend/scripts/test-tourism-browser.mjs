import assert from 'node:assert/strict';
import chromiumBinary from '@sparticuz/chromium';
import {chromium, expect} from '@playwright/test';
import {tourismCategories, tourismById, filterTourismItems} from '../lib/tourism-data.mjs';
import {tourismCategoryHref, tourismItemHref, tourismSectionEntries} from '../lib/tourism-navigation.mjs';

const base = process.env.TOURISM_TEST_URL || 'http://127.0.0.1:4173/bergedorf-gemeinsam/';
const browser = await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:chromiumBinary.args.filter(arg=>arg!=='--single-process')});
try {
  for (const width of [390,768,1440]) {
    const page = await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'});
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
    await expect(page.locator('.tourism-category-nav a')).toHaveCount(12);
    await expect(page.locator('[data-tourism-id]')).toHaveCount(0);
    await page.getByRole('searchbox').fill('Vierländer Kirchentour');
    await expect(page.locator('[data-tourism-id="kirchentour"]')).toHaveCount(1);
    assert.deepEqual(errors,[]);
    await page.close();
  }

  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'});
  const external=[];
  const baseOrigin=new URL(base).origin;
  page.on('request',request=>{if(new URL(request.url()).origin!==baseOrigin)external.push(request.url())});
  if(baseOrigin.startsWith('http://127.0.0.1')){
    await page.route('https://**/*',route=>route.abort());
  }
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
  await expect(page.locator('.tourism-map-canvas')).toHaveClass(/leaflet-container/);
  await expect(page.locator('.tourism-station-marker')).not.toHaveCount(0);
  const markerCount=await page.locator('.tourism-station-marker').count();
  const audio=page.getByRole('checkbox',{name:/Audiotour Serrahn/});
  await audio.uncheck();
  await expect(page.locator('.tourism-station-marker')).toHaveCount(markerCount-7);
  await audio.check();
  await expect(page.locator('.tourism-station-marker')).toHaveCount(markerCount);
  await page.locator('.tourism-category-nav').getByRole('link',{name:'Radfahren, Wandern & Mobilität'}).click();
  await expect(page.locator('.tourism-map-canvas')).toHaveClass(/leaflet-container/);
  const tour=page.locator('[data-tourism-id="kirchentour"]');
  await expect(tour.getByRole('link',{name:tourismById('kirchentour').source.label,exact:true})).toHaveAttribute('href',tourismById('kirchentour').source.url);
  await tour.getByText('13 Stationen der Route', {exact:true}).click();
  await expect(tour.locator('ol li')).toHaveCount(13);
  await tour.getByRole('link',{name:'Hof Eggers',exact:true}).click();
  await expect(page.locator('.leaflet-popup')).toContainText('Station 11: Hof Eggers');
  await page.getByRole('button',{name:'Karte entladen',exact:true}).click();
  await expect(page.locator('.tourism-map-canvas')).toHaveCount(0);
  await expect(consent).toBeVisible();
  console.log('12 touristische Direktadressen und Kartenfreigabe geprüft · 390/768/1440 px · '+markerCount+' Routenmarker zu Beginn · externe Hosts nach Freigabe: '+[...new Set(external.map(url=>new URL(url).hostname))].join(', '));
} finally { await browser.close(); }

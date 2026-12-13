import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import binary from '@sparticuz/chromium';
import {filterHistoricalDirectory} from '../lib/historical-directory.mjs';

const base = process.env.HISTORICAL_TEST_URL || 'http://127.0.0.1:4186/bergedorf-gemeinsam/';
const browser = await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(a=>a!=='--single-process')});
const hash = '#einsamkeit/stadtteile/t10-6?ansicht=karte';
try {
  for (const width of [390,768,1440]) {
    const page = await browser.newPage({viewport:{width,height:900},hasTouch:width===390,isMobile:width===390});
    if (width===390) await page.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
    const external = [];
    page.on('request',req=>{if(req.url().includes('tiles.openfreemap.org'))external.push(req.url())});
    await page.route('https://tiles.openfreemap.org/**',route=>route.abort());

    const shell = page.locator('.historic-map-shell');
    const map = shell.locator('.historical-encounters-map');
    const details = shell.locator('.historic-map-details');
    const load = shell.getByRole('button',{name:'Historische Karte laden'});
    const unload = shell.getByRole('button',{name:'Karte entladen'});
    const consent = page.getByRole('button',{name:'Zustimmen',exact:true});
    const search = shell.getByRole('searchbox');
    const zoomIn = map.locator('.leaflet-control-zoom-in');
    await page.goto(base+hash+'&ort=bla-bla');
    await expect(shell.getByText('169 historische Ortsdatensätze insgesamt')).toBeVisible();
    const needs = shell.getByRole('group',{name:'Recherchebedarf filtern'});
    const options = needs.getByRole('checkbox');
    const ids = ['street','address','house-number','position','historic-name','alternate-name','operator',
      'opening-year','closing-year','operator-change','period','type','events','photos','documents','social-meaning','conflict'];
    await expect(options).toHaveCount(ids.length);
    const layout = await needs.locator('.historic-need-options').evaluate(grid => {
      const boxes = [...grid.querySelectorAll('label')].map(label => {
        const input = label.querySelector('input').getBoundingClientRect();
        const text = label.querySelector('span').getBoundingClientRect();
        return input.width >= 14 && input.width <= 18 && input.right < text.left &&
          Math.abs(input.top - text.top) < 6 && label.getBoundingClientRect().height >= (innerWidth < 800 ? 44 : 32);
      });
      return {columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length, aligned:boxes.every(Boolean)};
    });
    assert.deepEqual(layout,{columns:width===390?1:width===768?2:3,aligned:true});
    const reset = needs.getByRole('button',{name:'Filter zurücksetzen'});
    for (const [index,id] of ids.entries()) {
      await options.nth(index).locator('..').locator('span').click();
      await expect(options.nth(index)).toBeChecked();
      await expect(needs.getByText('1 Filter ausgewählt')).toBeVisible();
      const count = filterHistoricalDirectory({needs:[id]}).length;
      await expect(shell.getByRole('status').first()).toContainText(new RegExp('^'+count+' nummerierte Datensätze'));
      await reset.click();
      await expect(options.nth(index)).not.toBeChecked();
    }
    await options.nth(2).check();
    await options.nth(6).check();
    await expect(needs.getByText('2 Filter ausgewählt')).toBeVisible();
    const both = filterHistoricalDirectory({needs:['house-number','operator']}).length;
    await expect(shell.getByRole('status').first()).toContainText(new RegExp('^'+both+' nummerierte Datensätze'));
    await reset.click();
    await expect(needs.getByText('0 Filter ausgewählt')).toBeVisible();
    for (const [index,[label,key,value]] of [
      ['Stadtteil oder Gebiet','district','Bergedorf'], ['Straße','street','Alte Holstenstraße'],
      ['Ortstyp','kind','Gaststätte'], ['Standortgenauigkeit','accuracy','documented']
    ].entries()) {
      const field = shell.locator('.historic-map-filters select').nth(index);
      assert((await field.locator('..').textContent()).startsWith(label));
      await field.selectOption(value);
      const count = filterHistoricalDirectory({[key]:value}).length;
      await expect(shell.getByRole('status').first()).toContainText(new RegExp('^'+count+' nummerierte Datensätze'));
      await reset.click();
      await expect(field).toHaveValue('');
    }
    await expect(shell.getByText(/Gestrichelter orangefarbener Kreis/)).toBeVisible();
    await expect(shell.locator('.historic-radius-sample')).toHaveCSS('border-top-style','dashed');
    if (process.env.HISTORICAL_SCREENSHOTS) await needs.screenshot({path:process.env.HISTORICAL_SCREENSHOTS+'/filter-'+width+'.png'});
    await load.click();
    await page.getByRole('button',{name:'Ablehnen',exact:true}).click();
    assert.equal(external.length,0);
    await load.click();
    await consent.click();
    await expect(map.locator('.historic-locator-cluster').first()).toBeVisible();
    const counts = await map.locator('.historic-locator-cluster').allTextContents();
    assert(counts.every(count => /^\d+$/.test(count) && Number(count)>1));
    await expect.poll(()=>external.length).toBeGreaterThan(0);
    await expect(map.locator('.historic-place-name')).toHaveCount(0);
    if (process.env.HISTORICAL_SCREENSHOTS) await map.screenshot({path:process.env.HISTORICAL_SCREENSHOTS+'/uebersicht-'+width+'.png'});
    await expect(details).toBeHidden();
    await expect(shell.getByRole('link',{name:'Standortangaben im Einzelartikel ansehen'})).toBeVisible();
    await search.fill('Nr. 164');
    await expect(map.locator('.historic-locator-pin')).toHaveCount(0);
    await expect(shell.getByRole('status').first()).toContainText('1 nummerierte Datensätze');
    await unload.click();
    await expect(load).toBeVisible();

    await page.goto(base+hash+'&ort=holsteinischer-hof');
    await page.reload();
    await load.click();
    await consent.click();
    await search.fill('Holsteinischer Hof / Fledermaus / Sander Lichtspielhaus');
    const longMarker = map.getByRole('button',{name:'Holsteinischer Hof / Fledermaus / Sander Lichtspielhaus',exact:true});
    await expect(longMarker).toBeVisible();
    const shortLabel = map.locator('.historic-place-name').filter({hasText:/^Holsteinischer Hof$/});
    await expect(shortLabel).toBeVisible();
    for (const media of ['screen','print']) {
      await page.emulateMedia({media});
      await expect.poll(() => shortLabel.evaluate(label => {
        const name = label.querySelector('.historic-label-content > span');
        const range = document.createRange();
        range.selectNodeContents(name.firstChild);
        const style = getComputedStyle(label);
        return {lineBoxes:range.getClientRects().length,whiteSpace:style.whiteSpace,writingMode:style.writingMode,fullWidth:label.clientWidth>=55};
      })).toEqual({lineBoxes:1,whiteSpace:'nowrap',writingMode:'horizontal-tb',fullWidth:true});
    }
    await page.emulateMedia({media:'screen'});
    await expect(details).toBeHidden();
    if (width > 390) await longMarker.hover();
    await expect(details).toBeHidden();
    if (width===390) await longMarker.tap();
    else if (width===768) { await longMarker.focus(); await page.keyboard.press('Enter'); }
    else await longMarker.click();
    await expect(details.getByText(/Nr\. \d+ · Holsteinischer Hof.*Fledermaus.*Sander Lichtspielhaus/)).toBeVisible();
    await expect(details.getByRole('link',{name:'Standortgeschichte, Quellen und offene Fragen öffnen →'})).toHaveAttribute('href',/ort=holsteinischer-hof/);
    const mapBox = await map.boundingBox(), detailsBox = await details.boundingBox();
    assert(detailsBox.y>=mapBox.y+mapBox.height);
    await details.getByRole('button',{name:'Schließen',exact:true}).click();
    await expect(details).toBeHidden();
    await expect(longMarker).toBeFocused();
    await unload.click();

    await page.goto(base+hash+'&ort=rastro');
    await page.reload();
    await load.click();
    await consent.click();
    await search.fill('Nr. 109');
    const label = map.locator('.historic-place-name').filter({hasText:/^Rastro$/});
    await expect(label).toBeVisible();
    await expect(label.locator('img')).toHaveCount(0);
    const initialLabelId = await label.getAttribute('id');
    await zoomIn.click();
    await expect(label).not.toHaveAttribute('id',initialLabelId);
    await zoomIn.click();
    const image = label.locator('img');
    await expect(image).toHaveCount(0);
    const withheld = await page.request.get(new URL('assets/historical/b057-rastro-fassade-mit-lesbarer-lokalbeschriftung.jpg', base).href);
    assert(!withheld.headers()['content-type']?.startsWith('image/'));
    await expect(details).toBeHidden();
    await expect(map.locator('.leaflet-popup')).toHaveCount(0);
    await expect(map.locator('.leaflet-overlay-pane path:not([stroke-dasharray])')).toHaveCount(0);
    const box = await map.boundingBox();
    await page.mouse.move(box.x+box.width*.75,box.y+box.height*.7);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width*.67,box.y+box.height*.64,{steps:5});
    await page.mouse.up();
    await expect(details).toBeHidden();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' px');
    if (process.env.HISTORICAL_SCREENSHOTS) await map.screenshot({path:process.env.HISTORICAL_SCREENSHOTS+'/karte-'+width+'.png'});
    await unload.click();
    await page.goto(base+hash+'&ort=bahnhofsklause');
    await page.reload();
    await load.click();
    await consent.click();
    await search.fill('Nr. 006');
    await map.getByRole('button',{name:'Bahnhofsklause',exact:true}).click();
    await expect(details.getByText('Nr. 006 · Bahnhofsklause')).toBeVisible();
    await expect(details.getByText(/Am Bahnhof 1, 21029 Hamburg/).first()).toBeVisible();
    await unload.click();
    await page.goto(base+hash+'&ort=klatsch');
    await page.reload();
    await load.click();
    await consent.click();
    await search.fill('Kurvenbereich gegenüber der Bahnhofsklause');
    await expect(map.locator('.leaflet-overlay-pane path[stroke-dasharray]')).toHaveCount(0);
    await map.getByRole('button',{name:'2 Kartenbezüge in dieser Nähe',exact:true}).click();
    await expect(details.getByText('Nr. 076 · Klatsch')).toBeVisible();
    await expect(details.getByText(/Nr\. 077 · Klein Kleckersdorf/)).toBeVisible();
    await expect(details.locator('a[href$="ort=klatsch"]')).toHaveCount(1);
    await expect(details.locator('a[href$="ort=kleckersdorf"]')).toHaveCount(1);
    if (process.env.HISTORICAL_SCREENSHOTS) await map.screenshot({path:process.env.HISTORICAL_SCREENSHOTS+'/bahnhof-map-'+width+'.png'});
    if (process.env.HISTORICAL_SCREENSHOTS) await details.screenshot({path:process.env.HISTORICAL_SCREENSHOTS+'/bahnhof-'+width+'.png'});
    await search.fill('Nr. 001');
    await map.getByRole('button',{name:'„Bei Alex“ / Alex Treff 90',exact:true}).click();
    await expect(details.getByText('Nr. 001 · „Bei Alex“ / Alex Treff 90')).toBeVisible();
    await expect(details.getByText(/Heute befindet sich dort Niko’s Treff/)).toBeVisible();
    await expect(details.locator('a[href$="ort=bei-alex"]')).toHaveCount(1);
    if (process.env.HISTORICAL_SCREENSHOTS) await map.screenshot({path:process.env.HISTORICAL_SCREENSHOTS+'/reetwerder-'+width+'.png'});
    await search.fill('Nr. 099');
    await expect(map.getByRole('button',{name:/Niko.s Treff/})).toHaveCount(0);
    await page.close();
  }
  console.log('Historische Karte: Gruppen, Kurznamen in Bildschirm und Druck, Außenfoto, Klick/Tap/Tastatur, Schließen und keine automatischen Details · 390/768/1440 px');
} finally { await browser.close(); }

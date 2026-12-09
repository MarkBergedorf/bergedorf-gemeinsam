import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import binary from '@sparticuz/chromium';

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
    await expect(image).toHaveAttribute('src',/b057-/);
    await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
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
    await page.close();
  }
  console.log('Historische Karte: Gruppen, Kurznamen in Bildschirm und Druck, Außenfoto, Klick/Tap/Tastatur, Schließen und keine automatischen Details · 390/768/1440 px');
} finally { await browser.close(); }

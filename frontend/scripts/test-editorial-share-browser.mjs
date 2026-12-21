import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import sharp from 'sharp';
import {decodeShareQr} from '../tests/fixtures/share-qr.mjs';
import {platformUrl} from '../lib/editorial-sharing.mjs';
import {chromium,expect} from '@playwright/test';
import chromiumBinary from '@sparticuz/chromium';

const base='http://127.0.0.1:5182/bergedorf-gemeinsam/';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','5182','--strictPort'],{stdio:'ignore'});
let browser;
try {
  for(let attempt=0;;attempt++){
    if((await fetch(base).catch(()=>null))?.ok)break;
    if(server.exitCode!==null||attempt>=40)throw Error('Produktionsvorschau nicht erreichbar');
    await delay(250);
  }
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await chromiumBinary.executablePath(),args:chromiumBinary.args});
  const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await context.addInitScript(()=>{
    Object.defineProperty(navigator,'canShare',{value:payload=>Boolean(payload.files?.length),configurable:true});
    Object.defineProperty(navigator,'share',{value:async payload=>{
      window.lastShare={title:payload.title,text:payload.text,files:payload.files?.map(file=>[file.type,file.size])};
    },configurable:true});
  });
  const page=await context.newPage();
  const external=[];
  const errors=[];
  page.on('request',request=>{if(/facebook|threads|telegram|wa\.me|tiktok|instagram/.test(new URL(request.url()).hostname)) external.push(request.url())});
  page.on('pageerror',error=>errors.push(error.message));
  const standalone=await sharp('../assets/social/bergedorf-gemeinsam-qr.png').metadata();
  const modules=standalone.width/32;
  const placements={'Querformat':[1200,630,66,456,3],'Quadrat':[1080,1080,76,822,4],'Hochformat':[1080,1920,76,1472,7]};
  const historical='#einsamkeit/stadtteile/t10-6?ort=eldorado';
  const launch=page.getByRole('button',{name:'Teilen',exact:true});
  for(const width of [390,768,1440]){
    await page.setViewportSize({width,height:900});
    await page.goto(base+historical);
    await launch.click();
    const dialog=page.getByRole('dialog',{name:'Diesen Inhalt teilen'});
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('.editorial-share-title').filter({hasText:'Post / Luftpost'})).toBeVisible();
    const mailto=new URL(await dialog.getByRole('link',{name:'E-Mail',exact:true}).getAttribute('href'));
    assert.match(mailto.searchParams.get('body'),/Weidenbaumsweg/);
    await dialog.getByRole('button',{name:'Beitragstext kopieren'}).click();
    assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Büsselmann/);
    await dialog.getByRole('button',{name:'Text und Bild per App teilen'}).click();
    const native=await page.evaluate(()=>window.lastShare);
    assert.match(native.text,/Weidenbaumsweg/);
    assert.equal(native.files[0][0],'image/png');
    assert.ok(native.files[0][1]>1000);
    assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1), 'Dialog überläuft bei '+width);
    await dialog.getByRole('button',{name:'QR-Code anzeigen und herunterladen',exact:true}).press('Enter');
    await expect(dialog.getByRole('img',{name:/QR-Code zur Startseite/})).toBeVisible();
    assert.equal(await dialog.locator('a:has(img)').getAttribute('href'),'https://markbergedorf.github.io/bergedorf-gemeinsam/');
    await dialog.getByRole('button',{name:'Beitragsgrafik herunterladen',exact:true}).press('Enter');
    for(const format of ['Querformat','Quadrat','Hochformat']){
      const download=page.waitForEvent('download');
      await dialog.getByLabel(format+' als PNG herunterladen',{exact:true}).click();
      const file=await download;
      assert.match(file.suggestedFilename(),/\.png$/);
      const downloaded=await file.path();
      const [w,h,margin,top,unit]=placements[format];
      const size=modules*unit;
      const decoded=await sharp(downloaded).metadata();
      assert.deepEqual([decoded.width,decoded.height],[w,h]);
      assert.equal(await decodeShareQr(downloaded,{left:w-margin-size,top,width:size,height:size},modules),platformUrl,format);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(launch).toBeFocused();
  }
  for(const route of ['#start','#tourismus','#tourismus/wochenmaerkte/biomarkt-bergedorf','#rente/rechner','#geschichte/artikel/ueberblick']) {
    await page.goto(base+route);
    await expect(launch).toBeVisible();
  }
  for(const route of ['#impressum','#datenschutz','#konto/benachrichtigungen','#anmelden','#verwaltung','#beitrag/nutzerentwurf','#geschichte?historyType=memory']){
    await page.goto(base+route);
    await expect(page.locator('main')).toBeVisible();
    await expect(launch).toHaveCount(0);
  }
  await page.goto(base+'teilen/einsamkeit-stadtteile-t10-6-ort-eldorado/');
  await expect(page.getByRole('heading',{name:/Post \/ Luftpost/})).toBeVisible();
  await page.getByRole('link',{name:'Interaktive Ansicht öffnen'}).click();
  await expect(page).toHaveURL(base+historical);
  await expect(launch).toBeVisible();
  assert.deepEqual(errors,[]);
  assert.deepEqual(external,[]);
  const readonly=await browser.newContext({javaScriptEnabled:false});
  const plain=await readonly.newPage();
  await plain.goto(base+'wissen/');
  await plain.getByRole('link',{name:'Die Reit',exact:true}).click();
  await expect(plain.getByRole('heading',{name:'Die Reit',exact:true})).toBeVisible();
  await expect(plain.getByText(/Gemarkung Allermöhe/).first()).toBeVisible();
  await expect(plain.getByRole('link',{name:/Pflege- und Entwicklungsplan/})).toBeVisible();
  await readonly.close();
  console.log('Chromium: 390, 768, 1440 px, Tastatur, Downloads, QR-Ziel, Direktlink, Ausschlüsse und externe Anfragen geprüft.');
} finally {
  await browser?.close();
  server.kill();
}

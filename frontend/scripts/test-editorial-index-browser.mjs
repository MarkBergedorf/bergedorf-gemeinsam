import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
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
  const context=await browser.newContext({serviceWorkers:'block'});
  const page=await context.newPage();
  for(const width of [1440,768,390]){
    await page.setViewportSize({width,height:900});
    await page.goto(base);
    const header=page.locator('header.site-header');
    await expect(header).not.toHaveClass(/navigation-measuring/);
    const actions=header.locator('.header-actions');
    const title='Inhaltsverzeichnis';
    const index=actions.getByRole('link',{name:title,exact:true});
    await expect(index).toHaveAttribute('href','/bergedorf-gemeinsam/wissen/');
    assert.equal(await index.evaluate(link=>link.previousElementSibling?.textContent),'Alle Beiträge');
    await index.click();
    await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),width);
    await page.getByRole('navigation',{name:'Themen im Inhaltsverzeichnis'}).getByRole('link',{name:'Kartendaten und Routen'}).click();
    await expect(page).toHaveURL(base+'wissen/#kartendaten');
    const sticky=page.getByRole('navigation',{name:'Seitennavigation'});
    assert.equal(await sticky.evaluate(node=>getComputedStyle(node).position),'sticky');
    await sticky.getByRole('link',{name:'Zur Themenübersicht'}).click();
    await expect(page).toHaveURL(base+'wissen/#themen');
    await sticky.getByRole('link',{name:'Nach oben'}).click();
    await expect(page).toHaveURL(base+'wissen/#oben');
    await page.getByRole('link',{name:'Die Reit',exact:true}).click();
    await expect(page).toHaveURL(base+'#geschichte/orte/die-reit');
    await page.goto(base+'wissen/#oben');
    await page.getByRole('link',{name:'Leseansicht: Die Reit',exact:true}).click();
    await expect(sticky.getByRole('link',{name:'Interaktive Ansicht öffnen'})).toBeVisible();
    await sticky.getByRole('button',{name:'Zurück',exact:true}).click();
    await expect(page).toHaveURL(base+'wissen/#oben');
    await sticky.getByRole('button',{name:'Vorwärts',exact:true}).click();
    await expect(page).toHaveURL(base+'teilen/geschichte-orte-die-reit/');
    await page.goto(base+'#geschichte');
    await page.locator('footer.site-footer').getByRole('link',{name:title,exact:true}).click();
    await expect(page).toHaveURL(base+'wissen/');
    console.log('Hauptnavigation, Fußbereich und Sprunglinks geprüft:',width);
  }
  for(const [label,hash] of [
    ['Geschichtskarte','#geschichte?view=map'],['Tourismuskarte','#tourismus/karte'],
    ['Orte und ihre Geschichte','#geschichte/orte'],['Kogge / Hiev-In','#einsamkeit/stadtteile/t10-6?ort=kogge'],
    ['Interaktiver Finanzierungsrechner','#rente/rechner'],
    ['51. Kann man einen Mietkürzungsbescheid gerichtlich überprüfen lassen?','#mietkosten/abschnitt/51'],
  ]){
    await page.goto(base+'wissen/');
    await page.getByRole('link',{name:label,exact:true}).click();
    await expect(page).toHaveURL(base+hash);
  }
  console.log('Die sechs beauftragten Originalziele per Browser geprüft.');
  const offline=await browser.newContext({javaScriptEnabled:false,serviceWorkers:'block'});
  const plain=await offline.newPage();
  await plain.goto(base);
  await plain.getByRole('link',{name:/Redaktionelle Inhalte ohne JavaScript lesen/}).click();
  await expect(plain.getByRole('heading',{name:'Inhaltsverzeichnis',exact:true})).toBeVisible();
  await plain.getByRole('link',{name:'Leseansicht: Die Reit',exact:true}).click();
  await expect(plain.getByRole('heading',{name:'Die Reit',exact:true})).toBeVisible();
  const plainNav=plain.getByRole('navigation',{name:'Seitennavigation'});
  await expect(plainNav.getByRole('link',{name:'Zur Startseite'})).toBeVisible();
  await expect(plainNav.getByRole('link',{name:'Interaktive Ansicht öffnen'})).toBeVisible();
  await plainNav.getByRole('link',{name:'Zurück zum Inhaltsverzeichnis'}).click();
  await expect(plain).toHaveURL(base+'wissen/');
  console.log('Ohne JavaScript: Inhaltsverzeichnis, Artikel und Rückweg über den Kopfbereich geprüft.');
  await plain.goto(base+'teilen/geschichte-view-map/');
  const legend=plain.locator('details.history-map-legend');
  await expect(legend).toHaveAttribute('open','');
  await expect(legend.getByText('Weiße gestrichelte Wege',{exact:true})).toBeVisible();
  await expect(legend.getByRole('link',{name:'Hamburger Digitaler Grünplan'})).toBeVisible();
  await plain.goto(base+'teilen/einsamkeit-mitwirkung/');
  await expect(plain.getByRole('heading',{name:'Förderwege und Beratung – Verfügbarkeit vor Antrag prüfen'})).toBeVisible();
  await expect(plain.getByText('Bezirkliche Sondermittel Bergedorf',{exact:true}).first()).toBeVisible();
  console.log('Ohne JavaScript: Kartenlegende und Förderhinweise unmittelbar lesbar.');
} finally {
  await browser?.close();
  server.kill();
}

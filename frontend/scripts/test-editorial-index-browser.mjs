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
    const menu=header.getByRole('button',{name:/Themen öffnen/});
    if(await menu.isVisible())await menu.click();
    const nav=header.getByRole('navigation',{name:'Hauptnavigation'});
    const title='Inhaltsverzeichnis';
    await expect(nav.getByRole('link',{name:title,exact:true})).toHaveAttribute('href','/bergedorf-gemeinsam/wissen/');
    await nav.getByRole('link',{name:title,exact:true}).click();
    await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),width);
    await page.getByRole('navigation',{name:'Themen im Inhaltsverzeichnis'}).getByRole('link',{name:'Kartendaten und Routen'}).click();
    await expect(page).toHaveURL(base+'wissen/#kartendaten');
    await page.goto(base+'#geschichte');
    await page.locator('footer.site-footer').getByRole('link',{name:title,exact:true}).click();
    await expect(page).toHaveURL(base+'wissen/');
    console.log('Hauptnavigation, Fußbereich und Sprunglinks geprüft:',width);
  }
  const offline=await browser.newContext({javaScriptEnabled:false,serviceWorkers:'block'});
  const plain=await offline.newPage();
  await plain.goto(base);
  await plain.getByRole('link',{name:/Redaktionelle Inhalte ohne JavaScript lesen/}).click();
  await expect(plain.getByRole('heading',{name:'Inhaltsverzeichnis',exact:true})).toBeVisible();
  await plain.getByRole('link',{name:'Die Reit',exact:true}).click();
  await expect(plain.getByRole('heading',{name:'Die Reit',exact:true})).toBeVisible();
  await plain.locator('footer').getByRole('link',{name:'Inhaltsverzeichnis',exact:true}).click();
  await expect(plain).toHaveURL(base+'wissen/');
  console.log('Ohne JavaScript: Inhaltsverzeichnis, Artikel und Rückweg über den Fußbereich geprüft.');
} finally {
  await browser?.close();
  server.kill();
}

import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import binary from '@sparticuz/chromium';
import {readFile} from 'node:fs/promises';

const base=process.env.POLITICS_TEST_URL||'http://127.0.0.1:4181/bergedorf-gemeinsam/';
const data=await readFile(new URL('../lib/data.ts',import.meta.url),'utf8');
const links=[...data.match(/export const parties=\[.*\];/)[0].matchAll(/\['[^']+','(https:\/\/[^']+)'\]/g)].map(match=>match[1]);
assert.equal(links.length,6);
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(arg=>arg!=='--single-process')});
try{
 for(const width of [390,768,1440,1920]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<1000});
  await page.goto(base+'#politik');
  const main=page.locator('main');
  await expect(main.getByRole('heading',{name:'Politik vor Ort nachvollziehen',exact:true})).toBeVisible();
  const triggers=main.getByRole('button',{name:/Illustration vergrößern/});
  await expect(triggers).toHaveCount(3);
  assert.deepEqual(await main.locator('.party-grid a').evaluateAll(nodes=>nodes.map(node=>node.href)),links);
  for(const [index,trigger] of (await triggers.all()).entries()){
   const thumb=trigger.locator('img');
   await expect.poll(()=>thumb.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
   if(width<1000)await trigger.tap();
   else if(width===1440){await trigger.focus();await page.keyboard.press('Enter');}
   else await trigger.click();
   const dialog=page.getByRole('dialog');
   await expect(dialog).toBeVisible();
   await expect(dialog).toContainText('KI-generierte, symbolische Illustration.');
   if(index===1)await expect(dialog).toContainText('künstlich erzeugte Angaben');
   const image=dialog.getByRole('img');
   await expect.poll(()=>image.evaluate(img=>img.naturalWidth)).toBeGreaterThan(800);
   if(width<1000)await dialog.getByRole('button',{name:'Schließen',exact:true}).tap();
   else await page.keyboard.press('Escape');
   await expect(dialog).toHaveCount(0);
   await expect(trigger).toBeFocused();
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'Horizontaler Überlauf bei '+width);
  console.log(width+' px: drei Illustrationen, Beschriftungen, Fokus und sechs Parteilinks geprüft.');
  await page.close();
 }
}finally{await browser.close()}

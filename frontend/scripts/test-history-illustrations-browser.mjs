import assert from 'node:assert/strict';
import {chromium,expect} from '@playwright/test';
import binary from '@sparticuz/chromium';

const base=process.env.HISTORY_TEST_URL||'http://127.0.0.1:4181/bergedorf-gemeinsam/';
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args.filter(arg=>arg!=='--single-process')});
try{
 for(const width of [390,768,1440,1920]){
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<1000});
  await page.goto(base+'#geschichte');
  await expect(page.getByRole('heading',{name:'Geschichte und Erinnerungen',exact:true})).toBeVisible();
  const nav=page.getByRole('navigation',{name:'Unterbereiche Geschichte und Erinnerungen'});
  const triggers=page.locator('button.history-illustration');
  await expect(triggers).toHaveCount(3);
  const card=page.locator('.history-directory-art');
  const cover=card.locator('button.history-illustration');
  const frame=await card.boundingBox(),image=await cover.boundingBox();
  assert(frame&&image);
  assert(Math.abs(image.x+image.width-frame.x-frame.width)<=3);
  if(width>520){
   assert(image.width/frame.width>=.4&&image.width/frame.width<=.5);
   assert(Math.abs(image.height-frame.height)<=4);
  }else{
   assert(image.y>frame.y&&image.width/frame.width>=.95);
  }
  for(const [index,trigger] of (await triggers.all()).entries()){
   const original=page.url();
   if(width<1000)await trigger.tap();
   else if(index===1){await trigger.focus();await page.keyboard.press('Enter');}
   else await trigger.click();
   assert.equal(page.url(),original);
   const dialog=page.getByRole('dialog');
   await expect(dialog).toBeVisible();
   await expect(dialog).toContainText('KI-generierte Illustration');
   await dialog.getByText('QR-Code im Bild vergrößern',{exact:true}).click();
   await expect(dialog.locator('.illustration-qr-crop')).toBeVisible();
   await dialog.getByText('QR-Code im Bild vergrößern',{exact:true}).click();
   await expect.poll(()=>dialog.getByRole('img').evaluate(img=>img.naturalWidth)).toBeGreaterThan(800);
   assert(await dialog.getByRole('img').evaluate(img=>{
    const image=img.getBoundingClientRect(),frame=img.closest('dialog').getBoundingClientRect();
    return image.left>=frame.left-1&&image.right<=frame.right+1&&image.left>=0&&image.right<=innerWidth+1;
   }),'Bild einschließlich Signatur muss vollständig sichtbar sein');
   if(index===0)await page.keyboard.press('Escape');
   else if(index===1&&width<1000)await page.touchscreen.tap(0,0);
   else await dialog.getByRole('button',{name:'Bildansicht schließen'}).click();
   await expect(dialog).toHaveCount(0);
   await expect(trigger).toBeFocused();
  }
  await nav.getByRole('link',{name:/^Geschichte →/}).click();
  await expect(page).toHaveURL(/#geschichte\/geschichte$/);
  await expect(page.getByRole('heading',{name:'Geschichte',exact:true,level:1})).toBeVisible();
  await expect(page.locator('.history-themed-heading [data-motif=bergedorf-buch]')).toBeVisible();
  await expect(page.getByRole('heading',{name:'Themen im Geschichtsarchiv',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Tatenberg',exact:true,level:4})).toBeVisible();
  await page.getByRole('searchbox',{name:'Geschichte und Literatur durchsuchen'}).fill('Straßen');
  await expect(page.getByRole('heading',{name:'Straßen, Wege und ihre Namensgeschichte'})).toBeVisible();
  await page.getByRole('link',{name:'← Geschichte und Erinnerungen',exact:true}).click();
  await nav.getByRole('link',{name:/Persönliche Erinnerungen/}).click();
  await expect(page).toHaveURL(/#geschichte\/erinnerungen$/);
  await expect(page.getByRole('heading',{name:'Persönliche Erinnerungen',exact:true,level:1})).toBeVisible();
  await expect(page.getByRole('searchbox',{name:'Beiträge durchsuchen'})).toBeVisible();
  await expect(page.locator('.history-themed-heading button.history-illustration')).toBeVisible();
  await page.getByRole('link',{name:'← Geschichte und Erinnerungen',exact:true}).click();
  await nav.getByRole('link',{name:/Orte und ihre Geschichte/}).click();
  await expect(page).toHaveURL(/#geschichte\/orte(?:\?|$)/);
  await expect(page.getByRole('searchbox',{name:'Ortsnamen durchsuchen'})).toBeVisible();
  await page.getByRole('searchbox',{name:'Ortsnamen durchsuchen'}).fill('Billwerder');
  await expect(page.locator('.gazetteer-card').getByRole('link',{name:'Billwerder',exact:true})).toBeVisible();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'Horizontaler Überlauf bei '+width);
  await page.goto(base+'#geschichte?historyType=memory');
  await expect(page.getByRole('heading',{name:'Persönliche Erinnerungen',exact:true,level:1})).toBeVisible();
  await page.goto(base+'#einsamkeit/stadtteile/t10-6');
  const historicPicture=page.locator('.loneliness-intro [data-motif=historische-gaststaetten]');
  await expect(historicPicture).toHaveCount(1);
  await historicPicture.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(historicPicture).toBeFocused();
  console.log(width+' px: Themenwechsel, Altlink, Suche, Bilddialog und Fokus geprüft.');
  await page.close();
 }
}finally{await browser.close()}

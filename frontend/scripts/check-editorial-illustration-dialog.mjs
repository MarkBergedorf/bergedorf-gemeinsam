import assert from 'node:assert/strict';
import {expect} from '@playwright/test';

export async function expectImageOnlyDialog(dialog){
 const image=dialog.getByRole('img');
 await expect(image).toHaveCount(1);
 await expect(image).toHaveAttribute('alt',/KI-generierte Illustration/);
 await expect(dialog.getByRole('button',{name:'Bildansicht schließen',exact:true})).toBeVisible();
 await expect.poll(()=>image.evaluate(img=>img.naturalWidth)).toBeGreaterThan(800);
 assert(await image.evaluate(img=>{
  const dialog=img.closest('dialog');
  const picture=img.getBoundingClientRect(),frame=dialog.getBoundingClientRect();
  const sameEdges=['left','top','right','bottom'].every(edge=>Math.abs(picture[edge]-frame[edge])<=1);
  return sameEdges&&picture.left>=0&&picture.top>=0&&picture.right<=innerWidth+1&&picture.bottom<=innerHeight+1
   &&dialog.children.length===2&&dialog.children[0]===img&&dialog.children[1].tagName==='BUTTON';
 }),'Der Dialog enthält ausschließlich das vollständige Bild und das Schließkreuz.');
}

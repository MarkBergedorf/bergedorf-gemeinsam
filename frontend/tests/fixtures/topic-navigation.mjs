import {readFileSync} from 'node:fs';
const historyPatches=JSON.parse(readFileSync(new URL('./history-illustrations-authorized-changes.json',import.meta.url),'utf8'));
const patches=JSON.parse(readFileSync(new URL('./topic-navigation-authorized-changes.json',import.meta.url),'utf8'));

// Revert only the reviewed navigation hunks so older byte-preservation tests still check the rest.
export function withoutTopicNavigation(path,value){
 const isBuffer=Buffer.isBuffer(value);
 let text=String(value);
 // Restore only the approved history-page changes before older checkpoints.
 for(const {before,after} of historyPatches[path.replace(/^frontend\//,'')]||[]){
  if(text.split(after).length===2)text=text.replace(after,()=>before);
 }
 if(path.replace(/^frontend\//,'')==='app/platform.tsx'){
  // Restore the original routing hunk before matching the older navigation changes.
  text=text.replace("import {SocialDirectory} from './social-directory';\n",'')
    .replace("page==='tourismus'?<TourismPage/>:page==='soziales'?<SocialDirectory/>:","page==='tourismus'?<TourismPage/>:");
  // Auftrag 66 adds one import and a route-gated control. Keep checking all other bytes.
  text=text.replace("import {EditorialShare} from './editorial-share';\n",'')
    .replace('{!retained&&<EditorialShare route={route} state={state}/>}\n','');
 }
 for(const {before,after} of patches[path.replace(/^frontend\//,'')]||[]){
  if(text.split(after).length===2)text=text.replace(after,()=>before);
 }
 return isBuffer?Buffer.from(text):text;
}

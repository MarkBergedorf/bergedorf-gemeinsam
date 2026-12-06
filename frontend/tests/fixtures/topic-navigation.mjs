import {readFileSync} from 'node:fs';
const patches=JSON.parse(readFileSync(new URL('./topic-navigation-authorized-changes.json',import.meta.url),'utf8'));

// Revert only the reviewed navigation hunks so older byte-preservation tests still check the rest.
export function withoutTopicNavigation(path,value){
 const isBuffer=Buffer.isBuffer(value);
 let text=String(value);
 for(const {before,after} of patches[path.replace(/^frontend\//,'')]||[]){
  if(text.split(after).length===2)text=text.replace(after,()=>before);
 }
 return isBuffer?Buffer.from(text):text;
}

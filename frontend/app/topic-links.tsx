import {topicMenus} from '../lib/topic-navigation.mjs';
import {useRoute} from './navigation';

export function TopicLinks({page}:{page:string}){
 const route=useRoute(),links=topicMenus[page];
 if(!links?.length||page==='tourismus')return null;
 const current='#'+route.parts.map(encodeURIComponent).join('/')+(route.query?'?'+route.query:'');
 const home='#'+page;
 return <nav className="section topic-links" aria-label="Unterseiten des Themenbereichs">
  {current!==home&&<a href={home}>← Zur Themenübersicht</a>}
  <details key={current} open={current===home}>
   <summary>Themen in diesem Bereich</summary>
   <ul>{links.map(link=><li key={link.href}><a href={link.href} aria-current={current===link.href?'page':undefined}>{link.label}</a></li>)}</ul>
  </details>
 </nav>;
}

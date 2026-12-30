'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight} from 'lucide-react';
import {editorialIndexLabel,editorialIndexPath} from '../lib/editorial-index-path.mjs';
import {mainNavigation} from '../lib/site-topics';
import {topicMenus} from '../lib/topic-navigation.mjs';
import {NotificationBell} from './notifications';
import {boroughById} from '../lib/boroughs.mjs';
import {historyCreateHref} from '../lib/history-navigation.mjs';
import {navigationTabRows} from '../lib/navigation-tab-layout.mjs';
import {backInAppHistory,forwardInAppHistory,useBrowserHistory} from './navigation';
import {useFirebaseAuth} from './firebase-auth';
import Crest from '../components/crest';
import './editorial-index-nav.css';
import './navigation-rows.css';

export function SiteHeader({page,tab='',permissions={},districtId='bergedorf'}:{page:string,tab?:string,permissions?:any,districtId?:string}){
 const account=useFirebaseAuth();
 const historyNavigation=useBrowserHistory();
 const [showMore,setShowMore]=useState(false);
 const [layout,setLayout]=useState<ReturnType<typeof navigationTabRows>>();
 const navigationId=useId(),moreButton=useRef<HTMLButtonElement>(null),headerRoot=useRef<HTMLElement>(null);
 const [openTopic,setOpenTopic]=useState('');
 const topicMenu=useRef<HTMLSpanElement>(null),topicButton=useRef<HTMLButtonElement>(null),topicMenuId=useId();
 useEffect(()=>{
  if(!openTopic)return;
  const dismiss=(event:PointerEvent)=>{if(!topicMenu.current?.contains(event.target as Node))setOpenTopic('')};
  document.addEventListener('pointerdown',dismiss);
  return()=>document.removeEventListener('pointerdown',dismiss);
 },[openTopic]);
 useEffect(()=>{setOpenTopic('');setShowMore(false)},[page,tab]);
 const groups=[
  ['start','Startseite',['start']],
  ['aktuelles','Aktuelles',['nachrichten','veranstaltungen']],
  ['geschichte','Geschichte',['geschichte']],
  ['tourismus','Gäste und Tourismus',['tourismus']],
  ['soziales','Soziales und Beratung',['soziales','einsamkeit','mietkosten','rente']],
  ['verzeichnis','Verzeichnisse',['verzeichnis','organisation']],
  ['anliegen','Anliegen & Verbesserungen',['anliegen']],
  ['erfahrung','Erfahrungsberichte',['erfahrung']],
  ['politik','Politik',['politik']],
  ['ueber','Über die Plattform',['ueber']],
 ] as const;
 const labelLines:Record<string,string[]>={tourismus:['Gäste und','Tourismus'],soziales:['Soziales und','Beratung'],anliegen:['Anliegen &','Verbesserungen'],ueber:['Über die','Plattform']};
 const items=districtId==='bergedorf'?groups.map(([id,label,topics])=>({id,label,topics,lines:labelLines[id]??[label]})):[];

 const itemKey=items.map(item=>item.id).join('|');
 useEffect(()=>{
  const header=headerRoot.current;
  const context=document.createElement('canvas').getContext('2d');
  if(!header||!context||!items.length)return;
  context.font='600 14px Arial, Helvetica, sans-serif';
  const widths=items.map(item=>Math.max(...item.lines.map(line=>context.measureText(line).width)));
  const measure=()=>setLayout(previous=>{
   const width=Math.max(1,header.clientWidth-24);
   return previous?.availableWidth===width?previous:navigationTabRows(widths,width);
  });
  const observer=new ResizeObserver(measure);
  observer.observe(header);
  window.addEventListener('resize',measure);
  window.visualViewport?.addEventListener('resize',measure);
  measure();
  return()=>{observer.disconnect();window.removeEventListener('resize',measure);window.visualViewport?.removeEventListener('resize',measure)};
 },[itemKey]);
 const [firstRow,...additionalRows]=layout?.rows??[];
 const closeTopic=()=>{setOpenTopic('');setShowMore(false)};
 return <header ref={headerRoot} className="site-header responsive-navigation">
  <div className="header-inner">
   <a className="brand" href={districtId==='bergedorf'?'#start':'#bezirk/'+districtId} aria-label={(boroughById(districtId)?.name||'Bergedorf')+' gemeinsam – Unabhängige Bürgerplattform'}>{districtId==='bergedorf'&&<Crest/>}<span>{boroughById(districtId)?.name||'Bergedorf'} <strong>gemeinsam</strong><small>Unabhängige Bürgerplattform</small></span></a>
   <div className="header-actions">
    <a href={districtId==='bergedorf'?'#beitraege':'#bezirk/'+districtId+'/anliegen'}>{districtId==='bergedorf'?'Alle Beiträge':'Beiträge im Bezirk'}</a>
    <a className="editorial-index-link" href={import.meta.env.BASE_URL+editorialIndexPath}>{editorialIndexLabel}</a>
    <div className="history-nav" role="group" aria-label="Seitenverlauf">
     <button type="button" aria-label="Zur vorherigen Seite" title="Zur vorherigen Seite" disabled={!historyNavigation.canGoBack} onClick={backInAppHistory}><ArrowLeft aria-hidden="true" size={21}/></button>
     <button type="button" aria-label="Zur nächsten Seite" title="Zur nächsten Seite" disabled={!historyNavigation.canGoForward} onClick={forwardInAppHistory}><ArrowRight aria-hidden="true" size={21}/></button>
    </div>
    {account.user?.emailVerified&&<NotificationBell key={account.user.uid} user={account.user}/>}
    <div className="mobile-header-auth">{account.user?<><a href="#konto">Mein Konto</a><button className="header-signout" onClick={()=>account.signOut()}>Abmelden</button></>:<><a href="#anmelden">Anmelden</a><a href="#registrieren">Registrieren</a></>}</div>
    {account.user?<><a className="desktop-signin-link" href="#konto">Mein Konto</a><button className="header-signout" onClick={()=>account.signOut()}>Abmelden</button></>:<><a className="desktop-signin-link" href="#anmelden">Anmelden</a><a className="desktop-signin-link" href="#registrieren">Registrieren</a></>}
    {permissions.canAuthor&&<><a href="#meine">Meine Beiträge &amp; Entwürfe</a><a className="primary small" href={page==='geschichte'?historyCreateHref(typeof window==='undefined'?'#geschichte':location.hash):'#meine/neu/anliegen'+(districtId==='bergedorf'?'':'?district='+districtId)}>Beitrag erstellen</a></>}
    {permissions.canAdmin&&<a className="admin-link" href="#verwaltung">Administration</a>}
   </div>
  </div>
  {items.length>0&&firstRow&&<nav aria-label="Hauptnavigation" onKeyDown={event=>{
   if(event.key==='Escape'&&showMore){setShowMore(false);setOpenTopic('');moreButton.current?.focus()}
  }}>
   {renderRow(firstRow,0)}
   {additionalRows.length>0&&<>
    <button ref={moreButton} type="button" className="navigation-more" aria-controls={navigationId} aria-expanded={showMore} onClick={()=>{setShowMore(!showMore);setOpenTopic('')}}>
     {showMore?'Weniger Reiter':'Weitere Reiter'} <span aria-hidden="true">{showMore?'▲':'▼'}</span>
    </button>
    <div id={navigationId} className="navigation-overflow" hidden={!showMore}>
     {additionalRows.map((row,index)=>renderRow(row,index+1))}
    </div>
   </>}
  </nav>}
 </header>;

 function renderRow(row:ReturnType<typeof navigationTabRows>['rows'][number],rowIndex:number){
  return <div className="navigation-row-section" key={rowIndex}>
   <div className="primary-nav-list" style={{height:row.height}}>
    {row.indices.map((index,rowSlot)=>{
     const item=items[index],slot=layout!.slotWidths[index],base=layout!.baseWidths[index];
     const offset=(layout!.availableWidth-row.width)/2+row.indices.slice(0,rowSlot).reduce((sum,i)=>sum+layout!.slotWidths[i],0);
     const panelWidth=Math.min(380,layout!.availableWidth);
     const panelStart=Math.max(0,Math.min(offset,layout!.availableWidth-panelWidth));
     const expanded=openTopic===item.id;
     const submenuId=topicMenuId+'-'+item.id;
     return <span ref={expanded?topicMenu:undefined} className={'nav-tab-slot topic-nav-slot'+(expanded?' topic-nav-slot--open':'')} key={item.id} data-tone={index%4} style={{width:slot,flexBasis:slot,height:row.height}} onKeyDown={event=>{
      if(event.key==='Escape'&&expanded){event.stopPropagation();setOpenTopic('');topicButton.current?.focus()}
     }}>
      <button ref={expanded?topicButton:undefined} type="button" aria-label={item.label} aria-expanded={expanded} aria-controls={submenuId} aria-current={item.topics.some(id=>id===page)?'page':undefined} style={{width:base,height:layout!.tabHeight}} onClick={()=>setOpenTopic(expanded?'':item.id)}>
       <span className="nav-tab-label" aria-hidden="true">{item.lines.map((line:string,lineIndex:number)=><span key={lineIndex}>{line}</span>)}</span>
      </button>
      <ul className={'topic-nav-submenu'+(item.id==='tourismus'?' tourism-nav-submenu':'')} id={submenuId} style={{width:panelWidth,left:panelStart-offset}} hidden={!expanded}>
       {item.topics.map(id=>{
        const name=mainNavigation.find(entry=>entry.id===id)?.label??'Über die Plattform & Kontakt';
        const overview=<a href={'#'+id} onClick={closeTopic}>{item.topics.length===1?(id==='tourismus'?'Tourismusübersicht':id==='ueber'?'Über die Plattform & Kontakt':'Themenübersicht'):name}</a>;
        const links=topicMenus[id]??[];
        return item.topics.length===1?<li key={id}>{overview}<ul className="nav-subtopics">{links.map(link=><li key={link.href}><a href={link.href} onClick={closeTopic}>{link.label}</a></li>)}</ul></li>:
         <li key={id}>{overview}{links.length>0&&<details><summary>{name} – Unterthemen</summary><ul className="nav-subtopics">{links.map(link=><li key={link.href}><a href={link.href} onClick={closeTopic}>{link.label}</a></li>)}</ul></details>}</li>;
       })}
      </ul>
     </span>;

    })}
   </div>
  </div>;
 }
}

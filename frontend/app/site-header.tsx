'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {Menu,X,ArrowLeft,ArrowRight} from 'lucide-react';
import {editorialIndexLabel,editorialIndexPath} from '../lib/editorial-index-path.mjs';
import {mainNavigation} from '../lib/site-topics';
import {topicMenus} from '../lib/topic-navigation.mjs';
import {NotificationBell} from './notifications';
import {boroughById} from '../lib/boroughs.mjs';
import {historyCreateHref} from '../lib/history-navigation.mjs';
import {navigationTabLayout} from '../lib/navigation-tab-layout.mjs';
import {backInAppHistory,forwardInAppHistory,useBrowserHistory} from './navigation';
import {useFirebaseAuth} from './firebase-auth';
import Crest from '../components/crest';
import './editorial-index-nav.css';

export function SiteHeader({page,tab='',permissions={},districtId='bergedorf'}:{page:string,tab?:string,permissions?:any,districtId?:string}){
 const account=useFirebaseAuth();
 const historyNavigation=useBrowserHistory();
 const [mobile,setMobile]=useState(false),[layout,setLayout]=useState<any>(undefined),navigationId=useId(),menuButton=useRef<HTMLButtonElement>(null),headerRoot=useRef<HTMLElement>(null),navList=useRef<HTMLDivElement>(null);
 const [openTopic,setOpenTopic]=useState('');
 const topicMenu=useRef<HTMLSpanElement>(null),topicButton=useRef<HTMLButtonElement>(null),topicMenuId=useId();
 useEffect(()=>{
  if(!openTopic)return;
  const dismiss=(event:PointerEvent)=>{if(!topicMenu.current?.contains(event.target as Node))setOpenTopic('')};
  document.addEventListener('pointerdown',dismiss);
  return()=>document.removeEventListener('pointerdown',dismiss);
 },[openTopic]);
 useEffect(()=>{setOpenTopic('');setMobile(false)},[page,tab]);
 const groups=[
  ['start','Startseite',['start']],
  ['aktuelles','Aktuelles',['nachrichten','veranstaltungen']],
  ['geschichte','Geschichte',['geschichte']],
  ['tourismus','Gäste und Tourismus',['tourismus']],
  ['soziales','Soziales und Beratung',['soziales','einsamkeit','mietkosten','rente']],
  ['verzeichnis','Verzeichnisse',['verzeichnis','organisation']],
  ['mehr','Mehr',['anliegen','erfahrung','politik','ueber']],
 ] as const;
 const items=districtId==='bergedorf'?groups.map(([id,label,topics])=>({id,label,topics,lines:undefined as string[]|undefined})):[];
 const itemKey=items.map(item=>item.id).join('|');
 const menuToggleLabel=mobile?'Themenübersicht schließen':`Alle ${items.length} Themen öffnen`;
 useEffect(()=>{
  const root=navList.current,header=headerRoot.current;
  if(!root||!header)return;
  if(!items.length){setLayout(null);return;}
  const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
  if(!context){setLayout(null);return;}
  const measure=()=>{
   const css=getComputedStyle(root),width=header.clientWidth-parseFloat(css.paddingLeft||'0')-parseFloat(css.paddingRight||'0');
   context.font='600 14px Arial, Helvetica, sans-serif';
   const widths=items.map(item=>Math.max(...(item.lines||[item.label]).map((line:string)=>context.measureText(line).width))+14);
   const next=navigationTabLayout(widths,width);
   setLayout(previous=>previous&&next&&previous.fontSize===next.fontSize&&previous.totalWidth===next.totalWidth&&previous.height===next.height?previous:previous===null&&next===null?previous:next);
  };
  let frame=0,disposed=false;const retries:number[]=[];
  const schedule=()=>{
   if(frame)cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{frame=0;if(!disposed)measure()})});
   retries.forEach(window.clearTimeout);retries.length=0;
   for(const delay of [140,320,650])retries.push(window.setTimeout(()=>{if(!disposed)measure()},delay));
  };
  measure();
  const observer=new ResizeObserver(schedule);observer.observe(header);observer.observe(root);observer.observe(document.documentElement);
  window.addEventListener('resize',schedule);window.addEventListener('orientationchange',schedule);window.visualViewport?.addEventListener('resize',schedule);
  const fontsReady=()=>{if(!disposed)schedule()};document.fonts?.ready.then(fontsReady);
  return()=>{disposed=true;observer.disconnect();retries.forEach(window.clearTimeout);if(frame)cancelAnimationFrame(frame);window.removeEventListener('resize',schedule);window.removeEventListener('orientationchange',schedule);window.visualViewport?.removeEventListener('resize',schedule)};
 },[itemKey]);
 useEffect(()=>{if(layout!==undefined&&layout!==null&&mobile)setMobile(false)},[layout,mobile]);
 function closeTopic(){setOpenTopic('');setMobile(false)}
 return <header ref={headerRoot} className={'site-header'+(layout===undefined?' navigation-measuring':layout===null?' navigation-compact':'')}>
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
    <button ref={menuButton} className="menu-toggle" aria-label={menuToggleLabel} aria-controls={navigationId} aria-expanded={mobile} onClick={()=>{setMobile(!mobile);setOpenTopic('')}} onKeyDown={e=>{if(e.key==='Escape'&&mobile){setMobile(false);menuButton.current?.focus()}}}>{mobile?<X aria-hidden="true"/>:<Menu aria-hidden="true"/>}<span>{menuToggleLabel}</span></button>
   </div>
  </div>
  <nav id={navigationId} aria-label="Hauptnavigation" className={mobile?'open':''}  onKeyDown={e=>{if(e.key==='Escape'&&mobile){setMobile(false);menuButton.current?.focus()}}}>
   <div ref={navList} className={'primary-nav-list'+(layout?' is-ready':'')} style={layout?{height:layout.height+'px'}:undefined}>
    {items.map((item,index)=>{
     const slot=layout?.slotWidths[index]??150,base=layout?.baseWidths[index]??175;
     const expanded=openTopic===item.id;
     const submenuId=topicMenuId+'-'+item.id;
     return <span ref={expanded?topicMenu:undefined} className={'nav-tab-slot topic-nav-slot'+(expanded?' topic-nav-slot--open':'')} key={item.id} style={{width:slot+'px',flexBasis:slot+'px',height:(layout?.height??150)+'px'}} onKeyDown={event=>{
      if(event.key==='Escape'&&expanded){event.stopPropagation();setOpenTopic('');topicButton.current?.focus()}
     }}>
      <button ref={expanded?topicButton:undefined} type="button" aria-label={item.label} aria-expanded={expanded} aria-controls={submenuId} aria-current={item.topics.some(id=>id===page)?'page':undefined} style={layout?{width:base+'px',height:layout.tabHeight+'px',fontSize:layout.fontSize+'px'}:undefined} onClick={()=>setOpenTopic(expanded?'':item.id)}>
       <span className="nav-tab-label" aria-hidden="true">{(item.lines||[item.label]).map((line:string,lineIndex:number)=><span key={lineIndex}>{line}</span>)}</span>
      </button>
      <ul className={'topic-nav-submenu'+(item.id==='tourismus'?' tourism-nav-submenu':'')} id={submenuId} hidden={!expanded}>
       {item.topics.map(id=>{
        const name=mainNavigation.find(entry=>entry.id===id)?.label??'Über die Plattform & Kontakt';
        const overview=<a href={'#'+id} onClick={closeTopic}>{item.topics.length===1?(id==='tourismus'?'Tourismusübersicht':'Themenübersicht'):name}</a>;
        const links=topicMenus[id]??[];
        return item.topics.length===1?<li key={id}>{overview}<ul className="nav-subtopics">{links.map(link=><li key={link.href}><a href={link.href} onClick={closeTopic}>{link.label}</a></li>)}</ul></li>:
         <li key={id}>{overview}{links.length>0&&<details><summary>{name} – Unterthemen</summary><ul className="nav-subtopics">{links.map(link=><li key={link.href}><a href={link.href} onClick={closeTopic}>{link.label}</a></li>)}</ul></details>}</li>;
       })}
      </ul>
     </span>;

    })}
   </div>
  </nav>
 </header>;
}

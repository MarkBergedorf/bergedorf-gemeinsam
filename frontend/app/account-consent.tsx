import React,{useEffect,useState} from 'react';
import type {User} from 'firebase/auth';
import type {QueryDocumentSnapshot} from 'firebase/firestore';
import {publicFirestore} from './participation/firestore-client';
import {advanceAccountNotice as notice} from '../lib/account-consent-notice.mjs';

const recordPath=(uid:string)=>'accountConsentRecords/'+uid;
const withdrawalPath=(uid:string)=>recordPath(uid)+'/withdrawals/'+notice.version;
const correctionPath=(uid:string)=>recordPath(uid)+'/corrections/operator';

export function ConsentChoice({checked,onChange}:{checked:boolean,onChange:(checked:boolean)=>void}){
 return <fieldset className="auth-disclosure"><legend>Freiwilliges Benutzerkonto</legend>
  {notice.paragraphs.map(paragraph=><p key={paragraph}>{paragraph}</p>)}
  <p><a href="#datenschutz">Datenschutzerklärung zur Kontoverarbeitung</a></p>
  <label className="auth-check"><input type="checkbox" required checked={checked} onChange={event=>onChange(event.target.checked)}/>Ich erteile die oben beschriebene Einwilligung.</label>
 </fieldset>;
}

export async function saveAccountConsent(user:User,source:'registration'|'account'){
 const {db,sdk}=await publicFirestore();
 const record=sdk.doc(db,recordPath(user.uid));
 await sdk.runTransaction(db,async transaction=>{
  const [existing,withdrawal]=await Promise.all([
   transaction.get(record),transaction.get(sdk.doc(db,withdrawalPath(user.uid))),
  ]);
  if(withdrawal.exists())throw Error('Diese Einwilligung wurde bereits widerrufen.');
  if(!existing.exists())transaction.set(record,{purpose:notice.purpose,version:notice.version,source,grantedAt:sdk.serverTimestamp()});
 });
}

type Row={uid:string;source:string;grantedAt:{toDate:()=>Date};withdrawn:boolean};

export function AccountConsentPanel({user}:{user:User}){
 const [status,setStatus]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[checked,setChecked]=useState(false),[operator,setOperator]=useState(false);
 const [rows,setRows]=useState<Row[]>([]),[uid,setUid]=useState(''),[date,setDate]=useState(''),[purpose,setPurpose]=useState('advance-account'),[correction,setCorrection]=useState(''),[history,setHistory]=useState<{note:string;at:{toDate:()=>Date}}[]>([]),[searched,setSearched]=useState(false);
 async function loadOwn(){
  const {db,sdk}=await publicFirestore();
  const [record,withdrawal]=await Promise.all([
   sdk.getDocFromServer(sdk.doc(db,recordPath(user.uid))),sdk.getDocFromServer(sdk.doc(db,withdrawalPath(user.uid))),
  ]);
  return withdrawal.exists()?'widerrufen':record.exists()?'erteilt':'nicht nachgewiesen';
 }
 useEffect(()=>{
  let active=true;
  const unsubscribe:(()=>void)[]=[];
  let granted:boolean|undefined,withdrawn:boolean|undefined;
  const update=()=>{
   if(active&&granted!==undefined&&withdrawn!==undefined)
    setStatus(withdrawn?'widerrufen':granted?'erteilt':'nicht nachgewiesen');
  };
  const failed=()=>{if(active)setError('Der Nachweis konnte nicht geprüft werden.')};
  publicFirestore().then(({db,sdk})=>{
   if(!active)return;
   unsubscribe.push(sdk.onSnapshot(sdk.doc(db,recordPath(user.uid)),{includeMetadataChanges:true},record=>{
    if(!record.metadata.fromCache){granted=record.exists();update()}
   },failed));
   unsubscribe.push(sdk.onSnapshot(sdk.doc(db,withdrawalPath(user.uid)),{includeMetadataChanges:true},record=>{
    if(!record.metadata.fromCache){withdrawn=record.exists();update()}
   },failed));
  }).catch(failed);
  user.getIdTokenResult().then(token=>{if(active)setOperator(user.emailVerified&&token.claims.accountConsentOperator===true)}).catch(()=>{});
  return()=>{active=false;unsubscribe.forEach(stop=>stop())};
 },[user.uid,user.emailVerified]);
 async function run(task:()=>Promise<void>){
  setBusy(true);setError('');
  try{await task()}catch{setError('Der Vorgang konnte nicht abgeschlossen werden. Bitte prüfen Sie die Verbindung und Ihre Berechtigung.')}finally{setBusy(false)}
 }
 const [cursor,setCursor]=useState<QueryDocumentSnapshot|null>(null);
 async function search(after?:QueryDocumentSnapshot){
  const {db,sdk}=await publicFirestore();
  const key=uid.trim();
  if(key&&(!/^[^/\p{Cc}]{1,128}$/u.test(key)||key==='.'||key==='..'))throw Error('Ungültige Benutzerkennung.');
  const constraints=[sdk.orderBy('grantedAt','desc'),...(after?[sdk.startAfter(after)]:[]),sdk.limit(100)];
  const page=key?null:(await sdk.getDocsFromServer(sdk.query(sdk.collection(db,'accountConsentRecords'),...constraints))).docs;
  const records=page??[await sdk.getDocFromServer(sdk.doc(db,recordPath(key)))];
  setCursor(page?.length===100?page[99]:null);
  setRows(await Promise.all(records.filter(item=>item.exists()&&item.data().purpose===purpose).map(async item=>{
   const withdrawal=await sdk.getDocFromServer(sdk.doc(db,withdrawalPath(item.id)));
   return {uid:item.id,...item.data(),withdrawn:withdrawal.exists()} as Row;
  })));
  const notes=key?await sdk.getDocFromServer(sdk.doc(db,correctionPath(key))):null;
  const data=notes?.data();
  setHistory(data?Array.from({length:data.count},(_,i)=>data.entries[String(i)]):[]);
  setSearched(true);
 }
 async function addNote(){
  const {db,sdk}=await publicFirestore();
  const ref=sdk.doc(db,correctionPath(uid.trim())),note=correction.trim();
  if(!note)return;
  await sdk.runTransaction(db,async transaction=>{
   const current=await transaction.get(ref);
   const previous=current.data();
   const count=previous?.count??0;
   transaction.set(ref,{count:count+1,entries:{...previous?.entries,[String(count)]:{note,at:sdk.serverTimestamp()}}});
  });
  setCorrection('');await search();
 }
 async function withdraw(accountUid:string,source:'account'|'operator'){
  const {db,sdk}=await publicFirestore();
  await sdk.setDoc(sdk.doc(db,withdrawalPath(accountUid)),{withdrawnAt:sdk.serverTimestamp(),source});
 }
 return <section className="auth-disclosure" id="einwilligungsregister">
  <h2>Meine Kontoeinwilligung</h2>
  <p role="status">{status?'Status: '+status:'Nachweis wird geprüft …'}</p>
  {status==='nicht nachgewiesen'&&<><ConsentChoice checked={checked} onChange={setChecked}/><button type="button" disabled={busy||!checked} onClick={()=>run(async()=>{await saveAccountConsent(user,'account');setStatus(await loadOwn())})}>Einwilligung speichern</button></>}
  {status==='erteilt'&&<button type="button" disabled={busy} onClick={()=>run(async()=>{
   await withdraw(user.uid,'account');
   setStatus(await loadOwn());
  })}>Einwilligung widerrufen</button>}
  {status==='widerrufen'&&<p>Sie können das Konto im Löschbereich dieser Seite entfernen.</p>}
  {operator&&<section aria-label="Nutzerverwaltung und Einwilligungsregister">
   <h2>Nutzerverwaltung und Einwilligungsregister</h2>
   <p><a href="https://console.firebase.google.com/project/bergedorf-gemeinsam/authentication/users" target="_blank" rel="noreferrer">Kontokennungen in Firebase Authentication nachschlagen</a></p>
   <label>Benutzerkennung <input value={uid} onChange={e=>{setUid(e.target.value);setRows([]);setHistory([]);setSearched(false);setCursor(null)}}/></label>
   <label>Datum <input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
   <label>Zweck <select value={purpose} onChange={e=>setPurpose(e.target.value)}><option value="advance-account">Vorabkonto</option></select></label>
   <button type="button" disabled={busy} onClick={()=>run(()=>search())}>Nachweise suchen</button>
   {cursor&&<button type="button" disabled={busy} onClick={()=>run(()=>search(cursor))}>Nächste 100 Nachweise</button>}
   {date&&<p>Der Datumsfilter gilt für die jeweils geladenen Nachweise.</p>}
   <ul>{rows.filter(row=>!date||new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'}).format(row.grantedAt.toDate())===date).map(row=><li key={row.uid}>{row.uid} · {row.grantedAt.toDate().toLocaleString('de-DE',{timeZone:'Europe/Berlin'})} · {row.withdrawn?'widerrufen':'erteilt'} · {row.source}</li>)}</ul>
   {searched&&uid.trim()&&!rows.length&&<p>Für diese Benutzerkennung ist keine Einwilligung nachgewiesen.</p>}
   <details><summary>Einwilligungstext {notice.version}</summary>{notice.paragraphs.map(text=><p key={text}>{text}</p>)}</details>
   {rows.length===1&&uid.trim()===rows[0].uid&&<>{!rows[0].withdrawn&&<button type="button" disabled={busy} onClick={()=>run(async()=>{await withdraw(rows[0].uid,'operator');await search()})}>Mitgeteilten Widerruf erfassen</button>}<h3>Berichtigungsvermerke</h3><ol>{history.map((entry,index)=><li key={index}>{entry.at.toDate().toLocaleString('de-DE',{timeZone:'Europe/Berlin'})} · {entry.note}</li>)}</ol><label>Vermerk <textarea maxLength={500} value={correction} onChange={e=>setCorrection(e.target.value)}/></label><button type="button" disabled={busy||!correction.trim()} onClick={()=>run(addNote)}>Vermerk hinzufügen</button></>}
  </section>}
  {error&&<p role="alert">{error}</p>}
 </section>;
}

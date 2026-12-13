'use client';
import React,{useEffect,useRef,useState} from 'react';
import {NotificationAccount} from './notifications';
import {platformNotificationsEnabled} from './notification-store';
import {useRoute} from './navigation';
import {useFirebaseAuth} from './firebase-auth';
import {participationClientEnabled, loadMyParticipation, loadAllMyParticipationForExport, requestParticipationAccountDeletion, withdrawParticipationInterest, withdrawPublicGroupListing} from './participation/firestore-client';
import {lonelinessProjects} from '../lib/loneliness-projects.mjs';
// @ts-ignore shared helper module
import {dailyEmailLinkQuotaMessage,isDailyEmailLinkQuotaError,reauthenticationRequestId} from '../lib/firebase-auth-flow.mjs';

function codeOf(error:any){return String(error?.code||'')}
function messageFor(error:any,reauthentication=false){const code=codeOf(error);
 if(error?.stage==='delete-notifications'){
  const detail=/^(?:firestore\/)?[a-z0-9-]+$/.test(code)?' ('+code+')':'';
  return 'Das Löschen der Benachrichtigungsdaten konnte nicht bestätigt werden'+detail+'. Die endgültige Kontolöschung wurde nicht gestartet.';
 }
 if(error?.stage==='delete-auth-account'){
  const detail=/^auth\/[a-z0-9-]+$/.test(code)?' ('+code+')':'';
  return code==='auth/requires-recent-login'
   ?'Firebase verlangt eine frische Bestätigung für die endgültige Kontolöschung'+detail+'. Die Löschsperre bleibt wirksam. Fordern Sie im Löschbereich einen Bestätigungslink an.'
   :'Das Authentifizierungskonto konnte nicht endgültig gelöscht werden'+detail+'. Die Löschsperre bleibt wirksam.';
 }
 if(code==='auth/user-mismatch')return 'Der Bestätigungslink passt nicht zu diesem Konto oder Vorgang.';
 if(reauthentication&&['auth/invalid-credential','auth/invalid-login-credentials'].includes(code))return 'Firebase konnte den Bestätigungslink nicht verwenden ('+code+'). Fordern Sie im Kontobereich einen neuen Link an.';
if(['auth/invalid-credential','auth/wrong-password','auth/user-not-found','auth/invalid-login-credentials'].includes(code))return 'E-Mail-Adresse oder Passwort ist nicht korrekt.';if(code==='auth/invalid-email')return 'Bitte geben Sie eine gültige E-Mail-Adresse ein.';if(code==='auth/weak-password'||code==='auth/password-does-not-meet-requirements')return 'Das Passwort erfüllt die Sicherheitsanforderungen nicht.';if(code==='auth/too-many-requests')return 'Zu viele Versuche. Bitte warten Sie und versuchen Sie es später erneut.';if(code==='auth/quota-exceeded')return 'Das Tageskontingent für passwortlose Anmeldelinks ist ausgeschöpft.';if(code==='auth/operation-not-allowed')return 'Diese Anmeldemethode ist in Firebase noch nicht freigeschaltet.';if(code==='auth/network-request-failed')return 'Keine Verbindung zum Anmeldedienst. Bitte prüfen Sie Ihre Internetverbindung.';if(code==='auth/email-already-in-use')return 'Das Konto konnte nicht angelegt werden. Falls Sie bereits ein Konto haben, melden Sie sich an oder setzen Sie Ihr Passwort zurück.';if(code==='auth/requires-recent-login')return 'Melden Sie sich aus Sicherheitsgründen erneut an und wiederholen Sie den Vorgang.';if(code==='auth/expired-action-code'||code==='auth/invalid-action-code')return 'Der Anmeldelink ist ungültig oder abgelaufen. Fordern Sie bitte einen neuen Link an.';return 'Der Vorgang konnte nicht abgeschlossen werden. Bitte versuchen Sie es später erneut.'}
export {messageFor as authMessageFor};

type Mode='login'|'register'|'reset'|'emailLink'|'completeEmailLink';
type AccessType='private'|'organization';
const savedEmailKey='bg-firebase-email-link-address';
function storedEmail(){try{return sessionStorage.getItem(savedEmailKey)||''}catch{return ''}}
function emailLinkCandidate(){return typeof window!=='undefined'&&/(?:[?&]mode=signIn\b|[?&]oobCode=|[?&]link=)/i.test(location.href)}

export function ParticipantAccess(){
 const route=useRoute(),auth=useFirebaseAuth();
 const emailActionLink=useRef(typeof window!=='undefined'&&emailLinkCandidate()?window.location.href:'');
 const [mode,setMode]=useState<Mode>(()=>emailLinkCandidate()?'completeEmailLink':route.page==='registrieren'?'register':'login');
 const [accessType,setAccessType]=useState<AccessType>('private'),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [currentPassword,setCurrentPassword]=useState(''),[newEmail,setNewEmail]=useState(''),[newPassword,setNewPassword]=useState('');
 const [notice,setNotice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[confirmed,setConfirmed]=useState(false),[serviceConfirmed,setServiceConfirmed]=useState(false),[remember,setRemember]=useState(()=>{try{return localStorage.getItem('bg-firebase-auth-remembered')==='1'}catch{return false}}),[confirmDelete,setConfirmDelete]=useState(false),[quotaExhausted,setQuotaExhausted]=useState(false);
 const handledEmailLink=useRef(false),reauthInProgress=useRef(false);
 const [resumeDeletion,setResumeDeletion]=useState(false);
 const [reauthReply,setReauthReply]=useState('');
 const reauthChannel=useRef<BroadcastChannel|null>(null);
 const reauthId=emailActionLink.current?reauthenticationRequestId(emailActionLink.current,location.origin):null;
 useEffect(()=>{
  if(!auth.user||!auth.ready||typeof BroadcastChannel==='undefined')return;
  const account=auth.user;
  const channel=new BroadcastChannel('bg-account-reauth-v1');
  channel.onmessage=async({data})=>{
   const {id,link}=data??{};
   if(data?.type!=='confirm'||typeof id!=='string'||typeof link!=='string'||
      reauthenticationRequestId(link,location.origin)!==id||!auth.pendingReauthentication(account,id)||reauthInProgress.current)return;
   reauthInProgress.current=true;
   setBusy(true);setError('');setNotice('');
   try{
    const purpose=await auth.reauthenticateWithEmailLink(account,link);
    setResumeDeletion(purpose==='deleteAccount');
    setNotice(purpose==='deleteAccount'?'E-Mail bestätigt. Sie können die endgültige Kontolöschung jetzt fortsetzen.':'Die erneute Anmeldung war erfolgreich. Sie können die Kontoaktion fortsetzen.');
    channel.postMessage({type:'result',id,ok:true});
   }catch(error){setError(messageFor(error,true));channel.postMessage({type:'result',id,ok:false})}
   finally{reauthInProgress.current=false;setBusy(false)}
  };
  return()=>channel.close();
 },[auth]);
 useEffect(()=>()=>{reauthChannel.current?.close()},[]);
 async function confirmAccountLink(){
  const link=emailActionLink.current;
  if(!reauthId||!link)return;
  setReauthReply('');setError('');
  if(!auth.ready){await auth.begin();return}
  if(auth.user&&auth.pendingReauthentication(auth.user,reauthId)){
   setBusy(true);
   try{
    const purpose=await auth.reauthenticateWithEmailLink(auth.user,link);
    emailActionLink.current='';
    setResumeDeletion(purpose==='deleteAccount');
    setNotice(purpose==='deleteAccount'?'E-Mail bestätigt. Sie können die endgültige Kontolöschung jetzt fortsetzen.':'Die erneute Anmeldung war erfolgreich. Sie können die Kontoaktion fortsetzen.');
   }catch(error){setError(messageFor(error,true))}
   finally{setBusy(false)}
   return;
  }
  if(typeof BroadcastChannel==='undefined'){
   setError('Öffnen Sie den Link im ursprünglichen angemeldeten Tab. Kopieren Sie dazu den vollständigen Link aus der E-Mail in dessen Adresszeile.');
   return;
  }
  reauthChannel.current?.close();
  const channel=new BroadcastChannel('bg-account-reauth-v1');
  reauthChannel.current=channel;
  channel.onmessage=({data})=>{
   if(data?.type!=='result'||data?.id!==reauthId)return;
   setReauthReply(data.ok?'E-Mail bestätigt. Wechseln Sie zur Fortsetzung zurück in den ursprünglichen Kontotab.':'Die Bestätigung ist fehlgeschlagen. Die Meldung steht im ursprünglichen Kontotab.');
   channel.close();
  };
  channel.postMessage({type:'confirm',id:reauthId,link});
  setReauthReply('Bestätigung an den Kontotab übergeben. Lassen Sie den ursprünglichen Tab geöffnet. Falls keine Bestätigung erscheint, öffnen Sie den vollständigen Link direkt in dessen Adresszeile.');
 }

 useEffect(()=>{const link=emailActionLink.current;if(link)window.history.replaceState(window.history.state,'',window.location.pathname+window.location.hash)},[]);
 useEffect(()=>{setMode(emailActionLink.current?'completeEmailLink':route.page==='registrieren'?'register':'login');setConfirmed(false);setServiceConfirmed(false)},[route.page]);
 useEffect(()=>{
  if(!auth.configured||!auth.ready||!emailActionLink.current||handledEmailLink.current||reauthId)return;
  let active=true;handledEmailLink.current=true;
  (async()=>{try{
   if(!await auth.isEmailSignInLink(emailActionLink.current)){
    emailActionLink.current='';
    if(active)setError('Der Anmeldelink ist ungültig oder abgelaufen. Fordern Sie bitte einen neuen Link an.');
    return;
   }
   setEmail(storedEmail());setMode('completeEmailLink');
   setNotice('Der E-Mail-Anmeldelink wurde geöffnet. Bestätigen Sie die E-Mail-Adresse, um die Anmeldung abzuschließen.');
  }catch(e){if(active)setError(messageFor(e))}})();
  return()=>{active=false};
 },[auth.configured,auth.ready,auth.user?.uid,reauthId]);
 const authenticated=route.page==='konto';
 function switchMode(next:Mode){setMode(next);setConfirmed(false);setServiceConfirmed(false);setError('');setNotice('');setQuotaExhausted(false)}
 async function submit(event:React.FormEvent){
  event.preventDefault();setBusy(true);setError('');setNotice('');
  try{
   if(!auth.configured)throw Error('Die Anmeldung ist noch nicht eingerichtet.');
   if(mode==='register'||mode==='emailLink'){if(!confirmed)throw Error('Bitte bestätigen Sie, dass Sie die Datenschutzhinweise zur Kontoverarbeitung gelesen haben.')}
   await auth.begin(remember);
   if(!auth.ready){setNotice('Der Anmeldedienst wird verbunden. Bitte senden Sie das Formular gleich erneut.');return}
   if(mode==='register'){await auth.register(email.trim(),password);setNotice('Das Konto wurde angelegt. Öffnen Sie die Bestätigungs-E-Mail und bestätigen Sie Ihre E-Mail-Adresse. Bis dahin ist das Konto nicht bestätigt.');setMode('login')}
   else if(mode==='emailLink'){await auth.sendEmailLink(email.trim());setNotice('Wenn die E-Mail-Adresse erreichbar ist, wurde ein Anmeldelink angefordert. Öffnen Sie ihn möglichst auf diesem Gerät. Falls Sie den Link auf einem anderen Gerät öffnen, geben Sie dort dieselbe E-Mail-Adresse ein. Nach der Anmeldung können Sie im Konto zusätzlich ein Passwort einrichten.')}
   else if(mode==='completeEmailLink'){await auth.completeEmailLink(email.trim(),emailActionLink.current);emailActionLink.current='';setNotice('Die E-Mail-Adresse wurde bestätigt und Sie sind angemeldet. Im Konto können Sie zusätzlich ein Passwort einrichten, um künftig beide Wege zu nutzen.');setMode('login')}
   else if(mode==='reset'){await auth.resetPassword(email.trim());setNotice('Falls zu dieser Adresse ein Konto gehört, wurde eine E-Mail zum Zurücksetzen des Passworts angefordert.')}
   else {await auth.signIn(email.trim(),password);setNotice('Anmeldung erfolgreich.')}
  }catch(e:any){if(isDailyEmailLinkQuotaError(e)&&mode==='emailLink'){setQuotaExhausted(true);setError('')}else setError(e?.message==='Die Anmeldung ist noch nicht eingerichtet.'||e?.message?.startsWith('Bitte bestätigen')?e.message:messageFor(e))}finally{setBusy(false)}
 }
 async function action(fn:()=>Promise<void>,success:string){setBusy(true);setError('');setNotice('');try{await fn();setNotice(success)}catch(e:any){setError(messageFor(e))}finally{setBusy(false)}}
 async function requestReauthentication(purpose:'changePassword'|'changeEmail'|'deleteAccount'){if(!auth.user)return;await action(()=>auth.requestReauthenticationLink(auth.user!,purpose),'Ein Bestätigungslink wurde angefordert. Öffnen Sie ihn im selben Browserprofil und lassen Sie diesen Kontotab geöffnet.') }
 if(reauthId)return <section className="section page-content narrow auth-panel"><h1>Kontoaktion per E-Mail bestätigen</h1><p>Verwenden Sie dasselbe Browserprofil und lassen Sie den ursprünglichen Kontotab geöffnet. Beim Öffnen des Anmeldediensts verbindet sich die Website mit Firebase.</p><button className="outline small" disabled={busy||!auth.configured} onClick={confirmAccountLink}>{auth.ready?'Bestätigungslink verwenden':'Anmeldedienst öffnen'}</button>{reauthReply&&<p role="status">{reauthReply}</p>}{(error||auth.error)&&<p role="alert">{error||auth.error}</p>}</section>;
 if(auth.user&&!authenticated)return <section className="section page-content narrow auth-panel"><div className="eyebrow">BENUTZERKONTO</div><h1>{auth.user.emailVerified?'Anmeldung erfolgreich':'E-Mail-Adresse bestätigen'}</h1><p>Angemeldet als <strong>{auth.user.email}</strong>. {auth.user.emailVerified?'Öffentliche Inhalte bleiben ohne Anmeldung lesbar. Ihr Konto besitzt keine Moderations- oder Verwaltungsrechte.':'Das Konto ist noch nicht bestätigt; es ist kein Zugriff auf geschützte Funktionen eingerichtet.'}</p><p><a className="primary small" href="#konto">Mein Konto öffnen</a></p>{!auth.user.emailVerified&&<button className="outline small" disabled={busy} onClick={()=>action(()=>auth.sendVerification(auth.user!), 'Eine neue Bestätigungs-E-Mail wurde angefordert.')}>Bestätigungs-E-Mail erneut senden</button>}<button className="text-button" disabled={busy} onClick={()=>action(()=>auth.signOut(),'Sie wurden abgemeldet.')}>Abmelden</button>{notice&&<p role="status" className="auth-notice">{notice}</p>}{error&&<p role="alert" className="auth-error">{error}</p>}</section>;
 if(authenticated&&auth.user)return <AccountPanel user={auth.user} auth={auth} busy={busy} action={action} requestReauthentication={requestReauthentication} newEmail={newEmail} setNewEmail={setNewEmail} newPassword={newPassword} setNewPassword={setNewPassword} currentPassword={currentPassword} setCurrentPassword={setCurrentPassword} confirmDelete={confirmDelete} resumeDeletion={resumeDeletion} setConfirmDelete={setConfirmDelete} setError={setError} setNotice={setNotice} error={error} notice={notice}/>;
 if(authenticated&&auth.ready&&!auth.user)return <AuthForm mode={mode} setMode={switchMode} accessType={accessType} setAccessType={setAccessType} email={email} setEmail={setEmail} password={password} setPassword={setPassword} submit={submit} busy={busy} notice={notice} error={error||auth.error} onBegin={()=>auth.begin(remember)} configured={auth.configured} ready={auth.ready} confirmed={confirmed} setConfirmed={setConfirmed} serviceConfirmed={serviceConfirmed} setServiceConfirmed={setServiceConfirmed} remember={remember} setRemember={setRemember} quotaExhausted={quotaExhausted} setQuotaExhausted={setQuotaExhausted}/>;
 return <AuthForm mode={mode} setMode={switchMode} accessType={accessType} setAccessType={setAccessType} email={email} setEmail={setEmail} password={password} setPassword={setPassword} submit={submit} busy={busy} notice={notice} error={error||auth.error} onBegin={()=>auth.begin(remember)} configured={auth.configured} ready={auth.ready} confirmed={confirmed} setConfirmed={setConfirmed} serviceConfirmed={serviceConfirmed} setServiceConfirmed={setServiceConfirmed} remember={remember} setRemember={setRemember} quotaExhausted={quotaExhausted} setQuotaExhausted={setQuotaExhausted}/>;
}

function AuthForm({mode,setMode,accessType,setAccessType,email,setEmail,password,setPassword,submit,busy,notice,error,onBegin,configured,ready,confirmed,setConfirmed,serviceConfirmed,setServiceConfirmed,remember,setRemember,quotaExhausted,setQuotaExhausted}:any){
 const hasPasswordFlow=accessType==='organization'||mode==='login'||mode==='register'||mode==='reset';
 const showPassword=hasPasswordFlow&&mode!=='reset';
 const requiresAccountConsent=mode==='register'||mode==='emailLink';
 function selectMode(next:Mode){setMode(next);setConfirmed(false);setServiceConfirmed(false)}
 return <section className="section page-content narrow auth-panel"><div className="eyebrow">BENUTZERKONTO</div><h1>{mode==='register'?'Konto erstellen':mode==='reset'?'Passwort zurücksetzen':mode==='emailLink'?'Passwortlos anmelden':mode==='completeEmailLink'?'E-Mail-Link bestätigen':'Anmelden'}</h1>
 <p>Öffentliche Inhalte bleiben ohne Anmeldung lesbar. Ein Benutzerkonto verleiht keine Moderations- oder Verwaltungsrechte und schaltet keine Beteiligungsfunktionen frei.</p>
 <fieldset className="auth-choice"><legend>Kontotyp</legend><label><input type="radio" name="accessType" checked={accessType==='private'} onChange={()=>{setAccessType('private');setQuotaExhausted(false)}}/> Privatperson</label><label><input type="radio" name="accessType" checked={accessType==='organization'} onChange={()=>{setAccessType('organization');setQuotaExhausted(false);if(mode==='emailLink'||mode==='completeEmailLink')selectMode('login')}}/> Organisation</label></fieldset>
 {accessType==='private'&&<fieldset className="auth-choice"><legend>Anmeldemethode</legend><label><input type="radio" name="authMethod" checked={mode==='emailLink'||mode==='completeEmailLink'} onChange={()=>selectMode('emailLink')}/> Passwortloser E-Mail-Link</label><label><input type="radio" name="authMethod" checked={mode==='login'||mode==='register'||mode==='reset'} onChange={()=>selectMode('login')}/> E-Mail-Adresse und Passwort</label></fieldset>}
 {accessType==='organization'&&<p>Organisationskonten verwenden die Anmeldung mit E-Mail-Adresse und Passwort.</p>}
 <p>Der Anmeldedienst verbindet sich erst, wenn Sie ihn ausdrücklich öffnen. Firebase Authentication verarbeitet Anmelde- und Kontodaten in den USA. Lesen Sie vor dem Öffnen die <a href="#datenschutz">Datenschutzerklärung</a>.</p>
 {platformNotificationsEnabled&&mode==='register'&&<div className="auth-note"><strong>Bleiben Sie über Bergedorf informiert!</strong><p>Mit einem kostenlosen Benutzerkonto können Sie Themen für persönliche Plattform-Benachrichtigungen auswählen. Sie können das Konto auch ohne Benachrichtigungen erstellen.</p></div>}
 {!configured?<p className="auth-unavailable" role="status">Die technische Firebase-Konfiguration fehlt. Registrierung und Anmeldung sind noch nicht aktiviert.</p>:!ready&&<><label className="auth-check"><input type="checkbox" checked={!!serviceConfirmed} onChange={e=>setServiceConfirmed(e.target.checked)}/>Ich möchte den Anmeldedienst jetzt öffnen und die für diesen Vorgang erforderliche Verbindung zu Firebase herstellen.</label>{requiresAccountConsent&&<label className="auth-check"><input type="checkbox" checked={!!confirmed} onChange={e=>setConfirmed(e.target.checked)}/>Ich willige in die Verarbeitung meiner E-Mail-Adresse und erforderlichen Anmeldeinformationen für mein Benutzerkonto ein. Ich kann die Einwilligung für die Zukunft widerrufen, indem ich mein Konto lösche.</label>}<button type="button" className="outline small" disabled={busy||!serviceConfirmed||(requiresAccountConsent&&!confirmed)} onClick={onBegin}>Anmeldedienst öffnen</button></>}
 {configured&&<label className="auth-check"><input type="checkbox" checked={!!remember} onChange={e=>setRemember(e.target.checked)}/>Auf diesem Gerät angemeldet bleiben. Auf gemeinsam genutzten Geräten nicht auswählen.</label>}
 {configured&&ready&&<form onSubmit={submit} className="auth-form">
  <label>E-Mail-Adresse<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
  {showPassword&&<label>Passwort<input type="password" autoComplete={mode==='register'?'new-password':'current-password'} required minLength={mode==='register'?12:undefined} value={password} onChange={e=>setPassword(e.target.value)}/></label>}
  {mode==='register'&&<label className="auth-check"><input type="checkbox" required checked={!!confirmed} onChange={e=>setConfirmed(e.target.checked)}/>Ich willige in die Verarbeitung meiner E-Mail-Adresse, Authentifizierungsdaten und erforderlichen Anmeldeinformationen für mein Benutzerkonto ein. Ich kann die Einwilligung für die Zukunft widerrufen, indem ich mein Konto lösche.</label>}
  {mode==='emailLink'&&<><p>Wenn noch kein Konto mit dieser Adresse besteht, wird es nach dem Öffnen des Links angelegt. Der Link bestätigt den Zugriff auf das Postfach, nicht Ihre tatsächliche Identität.</p><label className="auth-check"><input type="checkbox" required checked={!!confirmed} onChange={e=>setConfirmed(e.target.checked)}/>Ich willige in die Verarbeitung meiner E-Mail-Adresse und erforderlichen Anmeldeinformationen für mein Benutzerkonto ein. Ich kann die Einwilligung für die Zukunft widerrufen, indem ich mein Konto lösche.</label></>}
  {mode==='completeEmailLink'&&<p>Zum Schutz Ihres Kontos muss die hier angegebene Adresse mit der E-Mail-Adresse übereinstimmen, an die der Link gesendet wurde.</p>}
  <button className="primary small" disabled={busy||!configured}>{busy?'Bitte warten …':mode==='register'?'Konto mit Passwort erstellen':mode==='reset'?'Link zum Zurücksetzen anfordern':mode==='emailLink'?'Anmeldelink anfordern':mode==='completeEmailLink'?'Mit E-Mail-Link anmelden':accessType==='organization'?'Mit E-Mail und Passwort anmelden':'Mit E-Mail und Passwort anmelden'}</button>
 </form>}
 {quotaExhausted&&<div className="auth-unavailable" role="alert"><p>{dailyEmailLinkQuotaMessage}</p><p>Wenn Sie bereits ein passwortloses Konto haben, registrieren Sie nicht erneut. Haben Sie diesem Konto schon ein Passwort hinzugefügt, melden Sie sich damit an oder nutzen Sie „Passwort vergessen?“. Bei einem Konto, das nur E-Mail-Links verwendet, warten Sie bitte, bis Firebase das Tageskontingent erneuert hat. Melden Sie sich dann an und richten Sie im Konto ein Passwort ein.</p><button type="button" className="outline small" onClick={()=>{setAccessType('private');setMode('register');setQuotaExhausted(false)}}>Neues Konto mit Passwort erstellen</button><button type="button" className="outline small" onClick={()=>{setAccessType('private');setMode('login');setQuotaExhausted(false)}}>Bereits registriert: anmelden oder Passwort zurücksetzen</button></div>}
 {error&&<p role="alert" className="auth-error">{error}</p>}{notice&&<p role="status" className="auth-notice">{notice}</p>}
  <nav className="auth-mode-links" aria-label="Kontofunktionen">{accessType==='private'&&(mode==='emailLink'||mode==='completeEmailLink')?<button type="button" onClick={()=>{selectMode('register');setQuotaExhausted(false)}}>Stattdessen E-Mail und Passwort verwenden</button>:<><button type="button" onClick={()=>selectMode('login')}>Anmelden</button><button type="button" onClick={()=>selectMode('register')}>Registrieren</button><button type="button" onClick={()=>selectMode('reset')}>Passwort vergessen?</button></>}</nav><p><a href="#start">Ohne Konto weiterlesen</a></p></section>
}

function AccountPanel({user,auth,busy,action,requestReauthentication,newEmail,setNewEmail,newPassword,setNewPassword,currentPassword,setCurrentPassword,confirmDelete,resumeDeletion,setConfirmDelete,setError,setNotice,error,notice}:any){
 return <section className="section page-content narrow auth-panel"><div className="eyebrow">PERSÖNLICHER BEREICH</div><h1>Mein Konto</h1><p>Angemeldet als <strong>{user.email}</strong></p><p role="status">E-Mail-Adresse: {user.emailVerified?'bestätigt':'noch nicht bestätigt'}</p>
 {!user.emailVerified&&<div className="auth-note"><p>Bitte bestätigen Sie Ihre E-Mail-Adresse. Geschützte Beteiligungsfunktionen stehen in dieser Plattform derzeit nicht zur Verfügung.</p><button className="outline small" disabled={busy} onClick={()=>action(()=>auth.sendVerification(user), 'Eine neue Bestätigungs-E-Mail wurde angefordert.')}>Bestätigungs-E-Mail erneut senden</button><button className="text-button" disabled={busy} onClick={()=>action(()=>auth.refreshUser(user), 'Der Bestätigungsstatus wurde aktualisiert.')}>Bestätigungsstatus aktualisieren</button></div>}
 <NotificationAccount key={user.uid} user={user}/>
 <details className="auth-disclosure"><summary>Passwort einrichten oder ändern</summary><p>Wenn Sie sich bisher per E-Mail-Link anmelden, können Sie hier ein Passwort ergänzen und danach beide Anmeldewege mit demselben Benutzerkonto verwenden. Das Passwort muss mindestens zwölf Zeichen lang sein.</p><form onSubmit={e=>{e.preventDefault();action(()=>auth.changePassword(user,newPassword),'Das Passwort wurde eingerichtet oder geändert.');setNewPassword('')}}><label>Neues Passwort<input type="password" autoComplete="new-password" minLength={12} required value={newPassword} onChange={e=>setNewPassword(e.target.value)}/></label><button className="outline small" disabled={busy}>Passwort speichern</button></form><button type="button" className="text-button" disabled={busy} onClick={()=>requestReauthentication('changePassword')}>Bei Bedarf per E-Mail-Link erneut bestätigen</button></details>
 <details className="auth-disclosure"><summary>E-Mail-Adresse ändern</summary><p>Bestätigen Sie die Änderung mit Ihrem aktuellen Passwort oder lassen Sie sich bei Bedarf einen Bestätigungslink an Ihre derzeitige E-Mail-Adresse senden. Öffnen Sie diesen Link im selben Browserprofil und lassen Sie den Kontotab geöffnet.</p><form onSubmit={e=>{e.preventDefault();if(newEmail.trim().toLowerCase()===String(user.email||'').trim().toLowerCase()){setError('Die neue E-Mail-Adresse muss sich von Ihrer aktuellen Adresse unterscheiden.');return}action(()=>currentPassword?auth.changeEmail(user,newEmail.trim(),currentPassword):auth.changeEmailWithCurrentSession(user,newEmail.trim()),'Bitte folgen Sie dem Bestätigungslink, der an die neue E-Mail-Adresse gesendet wurde.')}}><label>Neue E-Mail-Adresse<input type="email" autoComplete="email" required value={newEmail} onChange={e=>setNewEmail(e.target.value)}/></label><label>Aktuelles Passwort (falls für dieses Konto eingerichtet)<input type="password" autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label><button className="outline small" disabled={busy}>Änderungslink anfordern</button></form><button type="button" className="text-button" disabled={busy} onClick={()=>requestReauthentication('changeEmail')}>Erneut per E-Mail-Link bestätigen</button></details>
 {participationClientEnabled()&&<ParticipationAccountControls user={user} setError={setError} setNotice={setNotice}/>}<details className="auth-disclosure" open={resumeDeletion||undefined}><summary>Konto löschen</summary><p>{participationClientEnabled()?'Wenn Sie Beteiligungsdaten gespeichert haben, muss zuerst deren Export und Bereinigung abgeschlossen werden. Sie können den Löschvorgang hier anfordern; das Authentifizierungskonto wird erst nach erfolgreicher Prüfung und Datenbereinigung durch den sicheren Betreiberprozess gelöscht.':'Das Löschen entfernt dieses Firebase-Authentifizierungskonto. Vor der Kontolöschung werden vorhandene persönliche Benachrichtigungseinstellungen und Lesestände gelöscht und für dieses Konto gegen erneutes Speichern gesperrt. Falls die Kontolöschung eine erneute Anmeldung erfordert, bleibt diese Sperre wirksam. Ein Passwort ist nicht erforderlich: Firebase prüft, ob die aktuelle Anmeldung frisch genug ist. Falls eine erneute Bestätigung nötig ist, können Sie dafür Ihr aktuelles Passwort oder einen E-Mail-Link verwenden.'}</p>{!participationClientEnabled()&&<><label className="auth-check"><input type="checkbox" checked={confirmDelete} onChange={e=>setConfirmDelete(e.target.checked)}/>Ich möchte mein Konto löschen.</label><label>Aktuelles Passwort (optional)<input type="password" autoComplete="current-password" value={currentPassword} onChange={e=>setCurrentPassword(e.target.value)}/></label><button className="danger small" disabled={busy||!confirmDelete} onClick={()=>action(async()=>{if(currentPassword)await auth.deleteAccount(user,currentPassword);else await auth.deleteAccountWithCurrentSession(user);await auth.signOut()},'Das Konto wurde gelöscht.')}>Konto endgültig löschen</button><button type="button" className="text-button" disabled={busy} onClick={()=>requestReauthentication('deleteAccount')}>Erneut per E-Mail-Link bestätigen</button></>}</details>
 <button className="outline small" disabled={busy} onClick={()=>action(()=>auth.signOut(),'Sie wurden abgemeldet.')}>Abmelden</button>{auth.error&&<p role="alert" className="auth-error">{auth.error}</p>}{error&&<p role="alert" className="auth-error">{error}</p>}{notice&&<p role="status" className="auth-notice">{notice}</p>}</section>
}

function ParticipationAccountControls({user,setError,setNotice}:any){
 const [busy,setBusy]=useState(false);
 const [data,setData]=useState<any>(null);
 const [loaded,setLoaded]=useState(false);
 const projectTitle=(id:string)=>lonelinessProjects.find((project:any)=>project.id===id)?.title||id;
 async function refresh(){setBusy(true);setError('');try{setData(await loadMyParticipation(user));setLoaded(true)}catch(e:any){setError(e?.message||'Die Beteiligungsübersicht konnte nicht geladen werden.')}finally{setBusy(false)}}
 async function withdrawInterest(projectId:string){setBusy(true);setError('');try{await withdrawParticipationInterest(user,projectId);setData(await loadMyParticipation(user));setNotice('Ihre Interessenbekundung wurde für die Zukunft widerrufen.')}catch(e:any){setError(e?.message||'Der Widerruf konnte nicht gespeichert werden.')}finally{setBusy(false)}}
 async function withdrawListing(groupId:string){setBusy(true);setError('');try{await withdrawPublicGroupListing(user,groupId);setData(await loadMyParticipation(user));setNotice('Die öffentliche Gruppenbeschreibung wurde zurückgezogen.')}catch(e:any){setError(e?.message||'Der Widerruf der öffentlichen Gruppenbeschreibung ist fehlgeschlagen.')}finally{setBusy(false)}}
 async function exportData(){setBusy(true);setError('');try{const payload=await loadAllMyParticipationForExport(user);const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const href=URL.createObjectURL(blob);const a=document.createElement('a');a.href=href;a.download=`bergedorf-gemeinsam-datenauskunft-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(href);setNotice('Der Export Ihrer abrufbaren Beteiligungsdaten wurde erstellt.')}catch(e:any){setError(e?.message||'Der Datenexport ist fehlgeschlagen.')}finally{setBusy(false)}}
 async function requestDeletion(){setBusy(true);setError('');try{await requestParticipationAccountDeletion(user);setNotice('Ihre Löschanfrage wurde gespeichert. Die Datenbereinigung und Prüfung müssen abgeschlossen sein, bevor das Authentifizierungskonto gelöscht wird.')}catch(e:any){setError(e?.message||'Die Löschanfrage konnte nicht gespeichert werden.')}finally{setBusy(false)}}
 return <section className="auth-disclosure" aria-labelledby="participation-account-tools"><h2 id="participation-account-tools">Meine Beteiligungsdaten</h2><p>Hier sehen Sie Ihre Interessen, Gruppen, Beitrittsanfragen, eigenen Arbeitsaufgaben und gespeicherten Einwilligungen. Vertrauliche Inhalte anderer Personen werden nicht angezeigt.</p><button className="outline small" disabled={busy} onClick={refresh}>{loaded?'Übersicht aktualisieren':'Meine Übersicht laden'}</button>
 {loaded&&data&&<div className="participation-account-overview">
  <h3>Meine Interessen</h3>{data.interests.length?<ul>{data.interests.map((x:any)=><li key={x.id}>{projectTitle(x.projectId)}: {Array.isArray(x.types)?x.types.join(', '):'Interesse'} · {x.status}{x.status==='active'&&<button className="text-button" disabled={busy} onClick={()=>withdrawInterest(x.projectId)}>Interesse widerrufen</button>}</li>)}</ul>:<p>Keine Interessen gespeichert.</p>}
  <h3>Meine Arbeitsgruppen</h3>{data.memberships.length?<ul>{data.memberships.map((x:any)=><li key={x.id}>{x.group?.title||x.groupId} · {x.role||'Mitglied'} · {x.status||'Status unbekannt'}{x.status==='active'&&x.role==='coordinator'&&x.group?.listed&&<button className="text-button" disabled={busy} onClick={()=>withdrawListing(x.groupId)}>Öffentliche Gruppenbeschreibung zurückziehen</button>}</li>)}</ul>:<p>Keine Gruppenmitgliedschaften gespeichert.</p>}
  <h3>Meine Beitrittsanfragen</h3>{data.joinRequests.length?<ul>{data.joinRequests.map((x:any)=><li key={x.id}>{x.groupId} · {x.status}</li>)}</ul>:<p>Keine Beitrittsanfragen gespeichert.</p>}
  <h3>Meine Aufgaben und Arbeitsinhalte</h3>{data.workItems.length?<ul>{data.workItems.map((x:any)=><li key={x.ref.id}>{x.item?.title||'Arbeitsinhalt nicht mehr verfügbar'} · {x.item?.status||'Status unbekannt'}</li>)}</ul>:<p>Keine eigenen oder zugewiesenen Arbeitsinhalte gespeichert.</p>}
  <h3>Meine Einwilligungen</h3>{data.consentEvents.length?<ul>{data.consentEvents.map((x:any)=><li key={x.id}>{x.purpose} · {x.decision}</li>)}</ul>:<p>Keine Einwilligungsereignisse gefunden.</p>}
  {Object.values(data.more).some(Boolean)&&<p>Es werden jeweils die ersten 25 Einträge angezeigt. Über den vollständigen Datenexport erhalten Sie alle verfügbaren Seiten.</p>}
 </div>}
 <p>Der Export umfasst persönliche Einträge einschließlich eigener Arbeitsinhalte aus früheren Gruppen. Vertrauliche Gruppeninhalte anderer Personen werden nicht exportiert.</p><button className="outline small" disabled={busy} onClick={exportData}>Datenexport herunterladen</button><p>Eine Kontolöschung startet zunächst einen prüfbaren Löschauftrag. Das Konto bleibt bis zum bestätigten Abschluss der Datenbereinigung bestehen.</p><button className="danger small" disabled={busy} onClick={requestDeletion}>Löschung meiner Beteiligungsdaten anfordern</button></section>
}

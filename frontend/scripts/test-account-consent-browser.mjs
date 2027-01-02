import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium,expect} from '@playwright/test';
import chromiumBinary from '@sparticuz/chromium';
import {deleteApp,initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';

const projectId='demo-bergedorf-gemeinsam';
const authEmulator='127.0.0.1:9099';
const firestoreEmulator='127.0.0.1:8080';
assert.equal(process.env.GCLOUD_PROJECT,projectId);
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,authEmulator);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,firestoreEmulator);
const app=initializeApp({projectId});
const auth=getAuth(app), db=getFirestore(app);
const base='http://127.0.0.1:5175/';
const vite=spawn(process.execPath,['node_modules/vite/bin/vite.js','--base','/','--host','127.0.0.1','--port','5175','--strictPort'],{stdio:'ignore',env:{
 ...process.env,VITE_FIREBASE_API_KEY:'demo-only-not-a-secret',VITE_FIREBASE_AUTH_DOMAIN:'localhost',
 VITE_FIREBASE_PROJECT_ID:projectId,VITE_FIREBASE_APP_ID:'1:000000000000:web:account-consent-test',
 VITE_FIREBASE_AUTH_EMULATOR_HOST:'http://'+authEmulator,VITE_FIRESTORE_EMULATOR_HOST:'http://'+firestoreEmulator
}});
let browser;
async function open(page,path){
 await page.goto(base+path,{waitUntil:'domcontentloaded'});
 await page.getByLabel(/möchte den Anmeldedienst jetzt öffnen/).check();
 await page.getByRole('button',{name:'Anmeldedienst öffnen'}).click();
}
const emailInput=page=>page.locator('form.auth-form input[type=email]');
const passwordInput=page=>page.locator('form.auth-form input[type=password]');
const choice=page=>page.getByLabel('Ich erteile die oben beschriebene Einwilligung.');
const proof=uid=>db.doc('accountConsentRecords/'+uid);

try{
 for(let i=0;i<80;i++){
  if(vite.exitCode!==null)throw Error('Vite wurde vor dem Browserlauf beendet.');
  if(await fetch(base).then(r=>r.ok,()=>false))break;
  if(i===79)throw Error('Die lokale Website war nicht erreichbar.');
  await delay(250);
 }
 browser=await chromium.launch({executablePath:await chromiumBinary.executablePath(),args:chromiumBinary.args.filter(arg=>arg!=='--single-process')});
 const passwordPage=await browser.newPage();
 const password='Synthetic-Password-753-Long';
 const email='consent-password-'+Date.now()+'@example.test';
 await open(passwordPage,'#registrieren');
 await emailInput(passwordPage).fill(email);
 await passwordInput(passwordPage).fill(password);
 await expect(choice(passwordPage)).not.toBeChecked();
 await passwordPage.getByRole('button',{name:'Konto mit Passwort erstellen'}).click();
 await assert.rejects(auth.getUserByEmail(email),{code:'auth/user-not-found'});
 await choice(passwordPage).check();
 await passwordPage.getByRole('button',{name:'Konto mit Passwort erstellen'}).click();
 await passwordPage.getByRole('link',{name:'Mein Konto öffnen'}).waitFor();
 const owner=await auth.getUserByEmail(email);
 try{await expect.poll(async()=> (await proof(owner.uid).get()).get('version'),{timeout:15000}).toBe('advance-account-v2')}
 catch(error){throw new Error((await passwordPage.getByRole('alert').allTextContents()).join(' | '),{cause:error})}
 await passwordPage.getByRole('link',{name:'Mein Konto öffnen'}).click();
 await expect(passwordPage.getByText('Status: erteilt')).toBeVisible();
 await expect(passwordPage.getByRole('heading',{name:'Nutzerverwaltung und Einwilligungsregister'})).toHaveCount(0);
 await passwordPage.getByRole('button',{name:'Einwilligung widerrufen'}).click();
 await expect(passwordPage.getByText('Status: widerrufen')).toBeVisible();

 const operatorEmail='consent-operator-'+Date.now()+'@example.test';
 const operator=await auth.createUser({email:operatorEmail,password,emailVerified:true});
 await auth.setCustomUserClaims(operator.uid,{accountConsentOperator:true});
 await db.doc('platformStaff/'+operator.uid).set({role:'staff'});
 await db.doc('accountConsentOperators/'+operator.uid).set({enabled:true});
 const operatorPage=await browser.newPage();
 await open(operatorPage,'#konto');
 await emailInput(operatorPage).fill(operatorEmail);
 await passwordInput(operatorPage).fill(password);
 await operatorPage.getByRole('button',{name:'Mit E-Mail und Passwort anmelden'}).click();
 await operatorPage.getByRole('heading',{name:'Nutzerverwaltung und Einwilligungsregister'}).waitFor();
 await operatorPage.getByLabel('Benutzerkennung').fill(owner.uid);
 await operatorPage.getByRole('button',{name:'Nachweise suchen'}).click();
 await expect(operatorPage.getByText(new RegExp(owner.uid+'.*widerrufen'))).toBeVisible();
 await operatorPage.getByLabel('Vermerk',{exact:true}).fill('Synthetische Berichtigung');
 await operatorPage.getByRole('button',{name:'Vermerk hinzufügen'}).click();
 await expect(operatorPage.getByText(/· Synthetische Berichtigung/)).toBeVisible();
 for(const width of [390,768,1440,1920]){
  await operatorPage.setViewportSize({width,height:900});
  assert(await operatorPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width));
 }
 const linkPage=await browser.newPage();
 const linkEmail='consent-link-'+Date.now()+'@example.test';
 await open(linkPage,'#anmelden');
 await linkPage.getByRole('radio',{name:'Passwortloser E-Mail-Link'}).check();
 await emailInput(linkPage).fill(linkEmail);
 await linkPage.getByRole('button',{name:'Anmeldelink anfordern'}).click();
 await expect(linkPage.getByText(/wurde ein Anmeldelink angefordert/)).toBeVisible();
 const endpoint='http://'+authEmulator+'/emulator/v1/projects/'+projectId+'/oobCodes';
 const codes=await fetch(endpoint).then(r=>r.json());
 const action=codes.oobCodes.find(code=>code.email===linkEmail);
 assert(action?.oobLink);
 const verification=new URL(action.oobLink);
 await linkPage.goto(base+'?'+verification.searchParams.toString()+'#anmelden');
 await linkPage.getByLabel(/möchte den Anmeldedienst jetzt öffnen/).check();
 await linkPage.getByRole('button',{name:'Anmeldedienst öffnen'}).click();
 await emailInput(linkPage).fill(linkEmail);
 await choice(linkPage).check();
 await linkPage.getByRole('button',{name:'Mit E-Mail-Link anmelden'}).click();
 await linkPage.getByRole('link',{name:'Mein Konto öffnen'}).waitFor();
 const linked=await auth.getUserByEmail(linkEmail);
 await expect.poll(async()=> (await proof(linked.uid).get()).get('version')).toBe('advance-account-v2');
 await passwordPage.getByText('Konto löschen',{exact:true}).click();
 await passwordPage.getByLabel('Ich möchte mein Konto löschen.').check();
 await passwordPage.getByLabel('Aktuelles Passwort (optional)').fill(password);
 await passwordPage.getByRole('button',{name:'Konto endgültig löschen'}).click();
 await expect.poll(async()=> (await auth.getUser(owner.uid).then(()=>true,error=>{
  if(error.code==='auth/user-not-found')return false;
  throw error;
 }))).toBe(false);
 assert.equal((await proof(owner.uid).get()).exists,false);
 assert.equal((await proof(owner.uid).collection('withdrawals').doc('advance-account-v2').get()).exists,false);
 assert.equal((await proof(owner.uid).collection('corrections').doc('operator').get()).exists,false);
 await linkPage.getByRole('link',{name:'Mein Konto öffnen'}).click();
 await linkPage.getByText('Passwort einrichten oder ändern',{exact:true}).click();
 await linkPage.getByRole('button',{name:'Sicherheitslink anfordern'}).click();
 await expect(linkPage.getByText(/Der Sicherheitslink wurde angefordert/)).toBeVisible();
 const reset=(await fetch(endpoint).then(response=>response.json())).oobCodes.find(code=>code.email===linkEmail&&code.requestType==='PASSWORD_RESET');
 assert(reset?.oobCode,'Firebase stellt einen Passwortlink für das E-Mail-Link-Konto bereit.');
 const web=await import('firebase/app'), sdk=await import('firebase/auth');
 const resetApp=web.initializeApp({apiKey:'demo-only-not-a-secret',projectId},'account-reset-check');
 try{
  const client=sdk.getAuth(resetApp);
  sdk.connectAuthEmulator(client,'http://'+authEmulator,{disableWarnings:true});
  assert.equal(await sdk.verifyPasswordResetCode(client,reset.oobCode),linkEmail);
  await sdk.confirmPasswordReset(client,reset.oobCode,password);
  assert.equal((await sdk.signInWithEmailAndPassword(client,linkEmail,password)).user.uid,linked.uid);
  await assert.rejects(sdk.verifyPasswordResetCode(client,reset.oobCode),{code:'auth/invalid-action-code'});
 }finally{await web.deleteApp(resetApp)}
 console.log('Beide Registrierungswege, Widerruf, Betreibervermerk, Kontolöschung, Passwortlink und vier Bildschirmbreiten geprüft.');
}finally{
 await browser?.close();
 vite.kill('SIGTERM');
 await deleteApp(app);
}

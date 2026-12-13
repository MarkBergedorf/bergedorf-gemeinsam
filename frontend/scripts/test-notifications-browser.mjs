import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium, expect} from '@playwright/test';
import chromiumBinary from '@sparticuz/chromium';
import {initializeApp, deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';

const projectId = 'demo-bergedorf-gemeinsam';
if (process.env.GCLOUD_PROJECT !== projectId || !process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  throw new Error('Der Test erfordert die lokalen Auth- und Firestore-Emulatoren.');
}
const app = initializeApp({projectId});
const {uid, email} = await getAuth(app).createUser({email:'notification-browser@example.test', emailVerified:true});
const account = getFirestore(app).doc('notificationAccounts/'+uid);
const origin = 'http://127.0.0.1:5175';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js','--base','/','--host','127.0.0.1','--port','5175','--strictPort'], {
  stdio:'ignore',
  env:{...process.env,VITE_PLATFORM_NOTIFICATIONS:'true',VITE_PARTICIPATION_ENABLED:'false',
    VITE_FIREBASE_API_KEY:'demo-only-not-a-secret',VITE_FIREBASE_AUTH_DOMAIN:'localhost',
    VITE_FIREBASE_PROJECT_ID:projectId,VITE_FIREBASE_APP_ID:'1:000000000000:web:synthetic-notifications',
    VITE_FIREBASE_AUTH_EMULATOR_HOST:'http://'+process.env.FIREBASE_AUTH_EMULATOR_HOST,
    VITE_FIRESTORE_EMULATOR_HOST:'http://'+process.env.FIRESTORE_EMULATOR_HOST}
});
let browser;
try {
  for (let attempt=0; attempt<80; attempt++) {
    if (server.exitCode !== null) throw new Error('Der Testserver wurde beendet.');
    const response = await fetch(origin).catch(() => null);
    if (response?.ok) break;
    if (attempt === 79) throw new Error('Testserver nicht erreichbar.');
    await delay(250);
  }
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || await chromiumBinary.executablePath(), args:chromiumBinary.args});
  const firstProfile=await browser.newContext();
  const first=await firstProfile.newPage();
  const second = await browser.newPage();
  const errors = [];
  const authOrigin='http://'+process.env.FIREBASE_AUTH_EMULATOR_HOST;
  const authTimes=[];
  async function latestEmailLink(){
    const response=await fetch(authOrigin+'/emulator/v1/projects/'+projectId+'/oobCodes');
    assert.ok(response.ok);
    const {oobCodes}=await response.json();
    const action=oobCodes.filter(item=>item.email===email&&item.requestType==='EMAIL_SIGNIN').at(-1);
    assert.ok(action);
    const emulatorUrl=new URL(action.oobLink);
    const target=new URL(emulatorUrl.searchParams.get('continueUrl')||origin+'/#konto');
    for(const key of ['mode','apiKey','oobCode','continueUrl']){
      const value=emulatorUrl.searchParams.get(key);
      if(value)target.searchParams.set(key,value);
    }
    return target.href;
  }
  async function signIn(page){
    page.on('pageerror', error=>errors.push(error.message));
    const response=await fetch(authOrigin+'/identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=demo-only-not-a-secret',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({requestType:'EMAIL_SIGNIN',email,continueUrl:origin+'/#konto',canHandleCodeInApp:true})
    });
    assert.ok(response.ok);
    await page.goto(await latestEmailLink(),{waitUntil:'domcontentloaded'});
    await page.getByLabel(/möchte den Anmeldedienst jetzt öffnen/).check();
    await page.getByRole('button',{name:'Anmeldedienst öffnen'}).click();
    await page.locator('form.auth-form input[type=email]').fill(email);
    await page.getByRole('button',{name:'Mit E-Mail-Link anmelden'}).click();
    await expect(page.getByRole('heading',{name:'Mein Konto'})).toBeVisible();
  }
  const publishedAt = new Date(Date.now()-1000).toISOString();
  const synthetic = [{
    id:'test-tourismus',version:1,topics:['tourismus'],title:'Tourismus-Testmeldung',
    summary:'Synthetische Veröffentlichung für den Browsertest.',href:'#tourismus',
    kind:'new',status:'published',publishedAt
  }];
  await signIn(first);
  await signIn(second);
  await expect(first.getByRole('checkbox',{name:'Gäste und Tourismus'})).not.toBeChecked();
  assert.equal((await account.get()).exists,false);
  await first.getByRole('checkbox',{name:'Gäste und Tourismus'}).check();
  await expect(first.getByRole('button',{name:'Einstellungen speichern'})).toBeDisabled();
  await first.getByRole('checkbox',{name:/Ich willige ausdrücklich ein/}).check();
  await first.getByRole('button',{name:'Einstellungen speichern'}).click();
  await expect(second.getByRole('checkbox',{name:'Gäste und Tourismus'})).toBeChecked();
  await expect(second.getByRole('checkbox',{name:'Die Rente ist sicher'})).not.toBeChecked();
  for (const width of [1440,768,390]) {
    await first.setViewportSize({width,height:900});
    const bell=first.getByRole('link',{name:'Benachrichtigungen',exact:true});
    await expect(bell).toBeVisible();
    await bell.focus();
    await first.keyboard.press('Enter');
    await expect(first.getByText('Für diese Auswahl liegen keine Benachrichtigungen vor.')).toBeVisible();
    assert.ok(await first.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), 'Horizontaler Überlauf bei '+width);
    await first.getByRole('link',{name:'Persönliche Einstellungen öffnen'}).click();
    await expect(first.getByRole('checkbox',{name:'Gäste und Tourismus'})).toBeChecked();
  }
  await getFirestore(app).doc('notificationPublications/test-tourismus:1').set(synthetic[0]);
  await account.update({'topicSince.tourismus':Date.now()-60000});
  for (const page of [first,second]) {
    await expect(page.getByRole('link',{name:'Benachrichtigungen, 1 ungelesen'})).toBeVisible();
  }
  await first.getByRole('link',{name:'Benachrichtigungen, 1 ungelesen'}).click();
  await expect(first.getByRole('link',{name:'Tourismus-Testmeldung'})).toHaveAttribute('href','#tourismus');
  await first.getByRole('button',{name:'Als gelesen markieren',exact:true}).click();
  await expect(second.getByRole('link',{name:'Benachrichtigungen',exact:true})).toBeVisible();
  await first.getByRole('button',{name:'Als ungelesen markieren',exact:true}).click();
  await expect(second.getByRole('link',{name:'Benachrichtigungen, 1 ungelesen'})).toBeVisible();
  await first.getByRole('button',{name:'Aus meiner Übersicht entfernen'}).click();
  await expect(second.getByRole('link',{name:'Benachrichtigungen',exact:true})).toBeVisible();
  await first.getByRole('link',{name:'Persönliche Einstellungen öffnen'}).click();
  await second.getByRole('checkbox',{name:'Die Rente ist sicher'}).check();
  await first.getByRole('button',{name:'Alle Themen abwählen'}).click();
  await first.getByRole('button',{name:'Einstellungen speichern'}).click();
  const freshConsent = second.getByRole('checkbox',{name:/Ich willige ausdrücklich ein/});
  await expect(freshConsent).toBeVisible();
  await expect(second.getByRole('button',{name:'Einstellungen speichern'})).toBeDisabled();
  await freshConsent.check();
  await second.getByRole('button',{name:'Einstellungen speichern'}).click();
  await expect(second.getByText('Die Themenauswahl wurde in einer anderen Sitzung geändert.',{exact:false})).toBeVisible();
  await expect(second.getByRole('checkbox',{name:'Gäste und Tourismus'})).not.toBeChecked();
  assert.equal((await account.get()).exists,false);
  await first.getByRole('checkbox',{name:'Gäste und Tourismus'}).check();
  await first.getByRole('checkbox',{name:/Ich willige ausdrücklich ein/}).check();
  await first.getByRole('button',{name:'Einstellungen speichern'}).click();
  await expect(second.getByRole('checkbox',{name:'Gäste und Tourismus'})).toBeChecked();
  assert.equal((await account.get()).exists,true);
  await first.getByText('Konto löschen',{exact:true}).click();
  await first.getByLabel('Ich möchte mein Konto löschen.').check();
  const lock = getFirestore(app).doc('notificationDeletionLocks/'+uid);
  let releaseAuthDelete;
  const authDeletePaused = new Promise(resolve=>{releaseAuthDelete=resolve;});
  let observeAuthDelete;
  const authDeleteStarted = new Promise(resolve=>{observeAuthDelete=resolve;});
  function authTime(request){
    const jwt=request.postDataJSON().idToken;
    return JSON.parse(Buffer.from(jwt.split('.')[1],'base64url')).auth_time;
  }
  await first.route('**/accounts:delete?*',async route=>{
    authTimes.push(authTime(route.request()));
    observeAuthDelete();
    await authDeletePaused;
    await route.fulfill({status:400,json:{error:{message:'CREDENTIAL_TOO_OLD_LOGIN_AGAIN'}}});
  },{times:1});
  await first.getByRole('button',{name:'Konto endgültig löschen'}).click();
  await Promise.race([authDeleteStarted,delay(8000).then(()=>{throw Error('Auth-Löschaufruf wurde nicht erreicht.')})]);
  assert.equal((await account.get()).exists,false);
  assert.deepEqual((await lock.get()).data(),{locked:true});
  assert.equal((await getAuth(app).getUser(uid)).uid,uid);
  await expect(second.getByRole('checkbox',{name:'Gäste und Tourismus'})).not.toBeChecked();
  await second.getByRole('checkbox',{name:'Gäste und Tourismus'}).check();
  await second.getByRole('checkbox',{name:/Ich willige ausdrücklich ein/}).check();
  await second.getByRole('button',{name:'Einstellungen speichern'}).click();
  await expect(second.getByText('Die Einstellungen konnten nicht gespeichert werden.')).toBeVisible();
  assert.equal((await account.get()).exists,false);
  releaseAuthDelete();
  await expect(first.getByText(/auth\/requires-recent-login/)).toBeVisible();
  await delay(1100);
  const deletion=first.locator('details').filter({has:first.getByText('Konto löschen',{exact:true})});
  await deletion.getByRole('button',{name:'Erneut per E-Mail-Link bestätigen'}).click();
  await expect(first.getByText(/Ein Bestätigungslink wurde angefordert/)).toBeVisible();
  const link=await latestEmailLink();
  let requests=0;
  first.on('request',request=>{
    if(request.url().includes('accounts:signInWithEmailLink?'))requests++;
    if(request.url().includes('accounts:delete?'))authTimes.push(authTime(request));
  });
  const confirmation=await firstProfile.newPage();
  await confirmation.goto(link,{waitUntil:'domcontentloaded'});
  await expect(confirmation.getByRole('heading',{name:'Kontoaktion per E-Mail bestätigen'})).toBeVisible();
  await confirmation.getByRole('button',{name:'Anmeldedienst öffnen'}).click();
  await confirmation.getByRole('button',{name:'Bestätigungslink verwenden'}).click();
  await expect(confirmation.getByText(/Wechseln Sie zur Fortsetzung/)).toBeVisible();
  await expect(first.getByText(/Sie können die endgültige Kontolöschung jetzt fortsetzen/)).toBeVisible();
  assert.equal((await getAuth(app).getUser(uid)).uid,uid);
  assert.deepEqual((await lock.get()).data(),{locked:true});
  await first.getByRole('button',{name:'Konto endgültig löschen'}).click();
  await expect.poll(async()=> (await account.get()).exists).toBe(false);
  await expect.poll(async()=> {
    try { await getAuth(app).getUser(uid); return 'exists'; }
    catch (error) { return error.code; }
  }).toBe('auth/user-not-found');
  assert.deepEqual((await lock.get()).data(),{locked:true});
  assert.equal(requests,1);
  assert.ok(authTimes[1]>authTimes[0],'Delete must use a later auth_time');
  assert.deepEqual(errors,[]);
  console.log('Plattform-Einwilligung, Synchronisierung, Lesestatus, Entfernung, Widerruf, Kontolöschung, Tastaturbedienung und 1440/768/390 Pixel geprüft.');
} finally {
  await browser?.close();
  server.kill();
  await deleteApp(app);
}

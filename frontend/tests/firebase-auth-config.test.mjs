import test from 'node:test';
import assert from 'node:assert/strict';
import {hasFirebaseAuthConfig,firebaseAuthRequiredConfigKeys} from '../lib/firebase-auth-config.mjs';
import {dailyEmailLinkQuotaMessage,isDailyEmailLinkQuotaError} from '../lib/firebase-auth-flow.mjs';
import {readFileSync} from 'node:fs';

test('Firebase Authentication bleibt bei fehlender Projektkonfiguration aus',()=>{
 assert.equal(hasFirebaseAuthConfig({}),false);
 assert.equal(hasFirebaseAuthConfig(Object.fromEntries(firebaseAuthRequiredConfigKeys.map(key=>[key,'  ']))),false);
});

test('Firebase Authentication wird nur mit allen öffentlichen Projektwerten konfiguriert',()=>{
 const values=Object.fromEntries(firebaseAuthRequiredConfigKeys.map(key=>[key,'configured-value']));
 assert.equal(hasFirebaseAuthConfig(values),true);
 for(const key of firebaseAuthRequiredConfigKeys){const incomplete={...values};delete incomplete[key];assert.equal(hasFirebaseAuthConfig(incomplete),false,key)}
});

test('Firebase-Konfiguration erfordert keine privilegierten Dienstkontodaten',()=>{
 assert.deepEqual(firebaseAuthRequiredConfigKeys,['VITE_FIREBASE_API_KEY','VITE_FIREBASE_AUTH_DOMAIN','VITE_FIREBASE_PROJECT_ID','VITE_FIREBASE_APP_ID']);
 assert.equal(firebaseAuthRequiredConfigKeys.some(key=>/PRIVATE|SECRET|SERVICE_ACCOUNT|ADMIN/i.test(key)),false);
});

test('Kontoabläufe nutzen Firebase Auth und vergeben keine Beitrags- oder Administrationsrechte',()=>{
 const auth=readFileSync(new URL('../app/firebase-auth.tsx',import.meta.url),'utf8');
 const account=readFileSync(new URL('../app/firebase-account.tsx',import.meta.url),'utf8');
 for(const action of ['createUserWithEmailAndPassword','sendEmailVerification','signInWithEmailAndPassword','sendSignInLinkToEmail','isSignInWithEmailLink','signInWithEmailLink','sendPasswordResetEmail','signOut','verifyBeforeUpdateEmail','updatePassword','deleteUser'])assert(auth.includes(action),action);
 assert(account.includes('emailVerified'));
 assert.match(account,/minLength=\{mode==='register'\?12:undefined\}/);
 assert.match(account,/minLength=\{12\} required value=\{newPassword\}/);
 assert(account.includes('E-Mail-Adresse bestätigen'));
 assert(account.includes("accessType==='private'"));
 assert(account.includes("accessType==='organization'"));
 assert(account.includes('Passwortloser E-Mail-Link'));
 assert(account.includes('Konto mit Passwort erstellen'));
 assert(account.includes('Passwort einrichten oder ändern'));
 assert(!account.includes('providerData'));
 assert(account.includes('auth/quota-exceeded'));
 assert(account.includes('dailyEmailLinkQuotaMessage'));
 assert(account.includes('Auf diesem Gerät angemeldet bleiben'));
 assert(!/canAuthor|canAdmin|canModerate|setCustomUserClaims|customClaims/.test(auth+account));
 assert(auth.includes('browserLocalPersistence')&&auth.includes('browserSessionPersistence'));
 assert(auth.includes('bg-firebase-email-link-address'));
 assert(auth.includes('EmailAuthProvider.credentialWithLink'));
 assert(auth.includes('reauthenticateWithCredential(account,credential)'));
 assert(auth.includes('requestReauthenticationLink'));
 assert(auth.includes('deleteAccountWithCurrentSession'));
 assert(account.includes('Bereits registriert: anmelden oder Passwort zurücksetzen'));
 assert(account.includes('registrieren Sie nicht erneut'));
 assert(account.includes('warten Sie bitte, bis Firebase das Tageskontingent erneuert hat'));
 assert(account.includes('Erneut per E-Mail-Link bestätigen'));
 assert.match(account,/disabled=\{busy\|\|!confirmDelete\}/);
});

test('Tageslimit für E-Mail-Anmeldelinks führt ausschließlich beim eindeutigen Quota-Fehler zum Passwort-Fallback',()=>{
 assert.equal(isDailyEmailLinkQuotaError({code:'auth/quota-exceeded'}),true);
 assert.equal(isDailyEmailLinkQuotaError({code:'QUOTA_EXCEEDED'}),true);
 assert.equal(isDailyEmailLinkQuotaError({code:'auth/too-many-requests'}),false);
 assert.match(dailyEmailLinkQuotaMessage,/E-Mail-Adresse und Passwort/);
 assert.match(dailyEmailLinkQuotaMessage,/sobald Firebase das Tageskontingent erneuert hat/);
 assert.doesNotMatch(dailyEmailLinkQuotaMessage,/\b(?:um|gegen)\s+\d{1,2}[:.]\d{2}\b/i);
});

test('Benachrichtigungswarteliste wird nicht in die Authentifizierung integriert',()=>{
 const auth=readFileSync(new URL('../app/firebase-auth.tsx',import.meta.url),'utf8');
 const account=readFileSync(new URL('../app/firebase-account.tsx',import.meta.url),'utf8');
 assert(!/notifyWhenAvailable|quotaWaitlist|Kontingentbenachrichtigung|warteliste/i.test(auth+account));
});

test('Kompakte mobile Navigation bietet Anmelden, Registrieren, Konto und Abmelden',()=>{
 const header=readFileSync(new URL('../app/site-header.tsx',import.meta.url),'utf8');
 const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');
 for(const label of ['Anmelden','Registrieren','Mein Konto','Abmelden'])assert(header.includes(label),label);
 assert.match(css,/@media\(max-width:1023px\)[^}]*mobile-auth-links/);
});

test('Wechsel der direkten Kontoroute schaltet Anmeldung und Registrierung passend um',()=>{
 const account=readFileSync(new URL('../app/firebase-account.tsx',import.meta.url),'utf8');
 assert.match(account,/const emailActionLink=useRef\(typeof window!=='undefined'&&emailLinkCandidate\(\)\?window\.location\.href:''\)/);
 assert.match(account,/window\.history\.replaceState\(window\.history\.state,'',window\.location\.pathname\+window\.location\.hash\)/);
 assert.match(account,/setMode\(emailActionLink\.current\?'completeEmailLink':route\.page==='registrieren'\?'register':'login'\)/);
 assert.match(account,/auth\.completeEmailLink\(email\.trim\(\),emailActionLink\.current\)/);
});

test('Datenschutzhinweis ordnet Firebase Authentication den Cloud-Bedingungen korrekt zu',()=>{
 const privacy=readFileSync(new URL('../pages/privacy.tsx',import.meta.url),'utf8');
 const setup=readFileSync(new URL('../FIREBASE_AUTH_SETUP.md',import.meta.url),'utf8');
 assert(privacy.includes('Firebase ordnet Authentication den Google-Cloud-Plattformbedingungen zu'));
 assert(privacy.includes('https://cloud.google.com/terms/data-processing-addendum'));
 assert(setup.includes('twelve-character enforced password minimum'));
 assert(setup.includes('Google Cloud Platform Terms of Service'));
 assert(setup.includes('entity or person agreeing to the terms'));
 assert(setup.includes('do not show a general commercial-entity or profit requirement'));
 assert(privacy.includes('Gegen eine Verarbeitung auf Grundlage berechtigter Interessen können Sie aus Gründen Ihrer besonderen Situation widersprechen'));
});

test('Firebase wird erst nach bewusster Aktivierung initialisiert und erhält keine automatische Sitzungsfreigabe',()=>{
 const auth=readFileSync(new URL('../app/firebase-auth.tsx',import.meta.url),'utf8');
 const account=readFileSync(new URL('../app/firebase-account.tsx',import.meta.url),'utf8');
 assert.match(auth,/const \[requested,setRequested\]=useState\(false\)/);
 assert(auth.includes('initializeAuth(app,{persistence:'));
 assert(!auth.includes('getAuth(app)'));
 assert(!auth.includes("const sessionKey='bg-firebase-auth-session'"));
 assert.match(account,/checked=\{!!serviceConfirmed\}/);
 assert.match(account,/disabled=\{busy\|\|!serviceConfirmed\|\|\(requiresAccountConsent&&!confirmed\)\}/);
 assert(account.includes('requiresAccountConsent=mode===\'register\'||mode===\'emailLink\''));
 assert.match(account,/if\(!auth\.configured\|\|!auth\.ready\|\|!emailActionLink\.current\|\|handledEmailLink\.current\|\|reauthId\)return/);
 assert.equal([...account.matchAll(/await auth\.begin\(\)/g)].length,1);
 assert.match(account,/async function confirmAccountLink\(\)[\s\S]*?if\(!reauthId\|\|!link\)return;[\s\S]*?if\(!auth\.ready\)\{await auth\.begin\(\);return\}/);
 assert.match(account,/onClick=\{confirmAccountLink\}/);
});

test('Öffentliche Datenschutzhinweise beschreiben Firebase, Sitzungsablage und aktuelle Kartenanbieter',()=>{
 const privacy=readFileSync(new URL('../pages/privacy.tsx',import.meta.url),'utf8');
 for(const text of ['ausschließlich in US-Rechenzentren','Google LLC','EU-US Data Privacy Framework','Sitzungsspeicher','lokale Browserspeicherung','Firebase wird erst nach dem ausdrücklichen Öffnen des Dienstes initialisiert','bis zu 180 Tagen','IP-Protokolle einige Wochen','OpenFreeMap','Cloudflare'])assert(privacy.includes(text),text);
 assert(!privacy.includes('Frühere Organisationskarte bis Arbeitsauftrag 15: OpenStreetMap Foundation'));
 assert(privacy.includes('Die Website speichert die Auswahl für die laufende Sitzung lokal'));
});

test('Sensitive E-Mail-Links werden an Vorgang, Browser-Origin, Konto und Gültigkeit gebunden', async()=>{
 const {reauthenticationRequestId,matchesReauthenticationRequest}=await import('../lib/firebase-auth-flow.mjs');
 const origin='https://preview.example.test';
 const id='6b6cb6f0-81d1-47ae-8b5e-45bd1d7af5f3';
 const destination=origin+'/bergedorf-gemeinsam/?bgReauth='+id+'#konto';
 const action='https://auth.example.test/action?mode=signIn&continueUrl='+encodeURIComponent(destination);
 assert.equal(reauthenticationRequestId(action,origin),id);
 assert.equal(reauthenticationRequestId(destination,origin),id);
 assert.equal(reauthenticationRequestId('https://auth.example.test/?link='+encodeURIComponent(action),origin),id);
 assert.equal(reauthenticationRequestId(action,'https://different.example.test'),null);
 assert.equal(reauthenticationRequestId(origin+'/?mode=signIn#konto',origin),null);
 assert.equal(reauthenticationRequestId(origin+'/?bgReauth=deleteAccount',origin),null);
 const request={id,uid:'first',purpose:'deleteAccount',createdAt:1000};
 assert.equal(matchesReauthenticationRequest(request,id,'first',2000),true);
 assert.equal(matchesReauthenticationRequest(request,id,'second',2000),false);
 assert.equal(matchesReauthenticationRequest(request,'different','first',2000),false);
 assert.equal(matchesReauthenticationRequest(request,id,'first',1000+15*60*1000+1),false);
});

import {applicationDefault,deleteApp,initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';

const [projectId,action,uid,confirmation,...extra]=process.argv.slice(2);
const production=projectId==='bergedorf-gemeinsam';
const demo=projectId==='demo-bergedorf-gemeinsam';
const emulators=[process.env.FIREBASE_AUTH_EMULATOR_HOST,process.env.FIRESTORE_EMULATOR_HOST];
const localhost=/^(127\.0\.0\.1|localhost):[0-9]+$/u;
const validUid=uid&&uid.length<=128&&!/[\/\u0000-\u001f]/u.test(uid)&&uid!=='.'&&uid!=='..';
if ((!production&&!demo)||(production&&emulators.some(Boolean))||(demo&&!emulators.every(host=>localhost.test(host??'')))||
 !['inspect','grant','revoke'].includes(action)||!validUid||extra.length||
 (action==='inspect'?confirmation!==undefined:confirmation!=='--confirm='+uid)){
 throw Error('Aufruf: node scripts/account-consent-operator.mjs <Projekt-ID> <inspect|grant|revoke> <UID> [--confirm=<UID> bei Änderung]');
}
const app=initializeApp({projectId,...(production?{credential:applicationDefault()}:{})});
try{
 const auth=getAuth(app);
 const db=getFirestore(app),marker=db.doc('accountConsentOperators/'+uid);
 const [account,staff,access]=await Promise.all([auth.getUser(uid),db.doc('platformStaff/'+uid).get(),marker.get()]);
 const claims={...account.customClaims};
 if(action==='grant'){
  if(!account.emailVerified||account.disabled||!staff.exists||claims.notificationPublicationWriter===true)
   throw Error('Benötigt wird ein aktives, bestätigtes Betreiberkonto mit vorhandener Mitarbeiterrolle.');
  await auth.setCustomUserClaims(uid,{...claims,accountConsentOperator:true});
  await marker.set({enabled:true});
 }
 if(action==='revoke'){
  await marker.delete();
  delete claims.accountConsentOperator;
  await auth.setCustomUserClaims(uid,claims);
  await auth.revokeRefreshTokens(uid);
 }
 console.log(JSON.stringify({enabled:action==='grant'||(action==='inspect'&&claims.accountConsentOperator===true&&access.exists&&staff.exists&&account.emailVerified&&!account.disabled),staff:staff.exists,verified:account.emailVerified}));
}finally{
 await deleteApp(app);
}

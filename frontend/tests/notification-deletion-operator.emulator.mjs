import test from 'node:test';
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,Timestamp} from 'firebase-admin/firestore';
import {inspectNotificationDeletion,lockNotificationDeletion,reconcileNotificationDeletion} from '../server/notification-deletion.mjs';

const projectId = process.env.GCLOUD_PROJECT;
assert.equal(projectId,'demo-bergedorf-gemeinsam');
for (const host of [process.env.FIREBASE_AUTH_EMULATOR_HOST,process.env.FIRESTORE_EMULATOR_HOST]) {
  assert.match(host ?? '',/^(127\.0\.0\.1|localhost):[0-9]+$/u);
}
const app = initializeApp({projectId},'notification-deletion-operator-test');
const db = getFirestore(app);
const auth = getAuth(app);
test.after(()=>deleteApp(app));

test('Betreiberbereinigung wartet ab der bestätigten Auth-Abwesenheit und erhält unvollständige Löschungen',async()=>{
  const uid='notification-operator-test';
  const lock=db.doc('notificationDeletionLocks/'+uid);
  const preferences=db.doc('notificationAccounts/'+uid);
  const target={db,auth,uid};
  await auth.createUser({uid});
  await preferences.set({status:{test:'read'}});
  await lockNotificationDeletion(db,uid);
  assert.equal((await preferences.get()).exists,false);
  assert.equal(await reconcileNotificationDeletion(target),'auth-still-present');
  assert.deepEqual((await lock.get()).data(),{locked:true});
  await assert.rejects(reconcileNotificationDeletion({...target,auth:{getUser:async()=>{throw new Error('Backend nicht erreichbar');}}}),/Backend/);
  assert.deepEqual((await lock.get()).data(),{locked:true});
  await auth.deleteUser(uid);
  assert.equal(await reconcileNotificationDeletion(target),'waiting-started');
  const first=(await lock.get()).get('authAbsenceConfirmedAt');
  assert.ok(first instanceof Timestamp);
  assert.equal(await reconcileNotificationDeletion(target),'waiting');
  assert.ok(first.isEqual((await lock.get()).get('authAbsenceConfirmedAt')));
  assert.equal((await inspectNotificationDeletion(target)).authExists,false);

  await lock.update({authAbsenceConfirmedAt:Timestamp.fromMillis(Date.now()-66*60*1000)});
  // An Auth record must prevent cleanup even after the recorded window.
  await auth.createUser({uid});
  assert.equal(await reconcileNotificationDeletion(target),'auth-still-present');
  assert.deepEqual((await lock.get()).data(),{locked:true});
  await auth.deleteUser(uid);
  assert.equal(await reconcileNotificationDeletion(target),'waiting-started');
  await lock.update({authAbsenceConfirmedAt:Timestamp.fromMillis(Date.now()-63*60*1000)});
  assert.equal(await reconcileNotificationDeletion(target),'waiting');
  await lock.update({authAbsenceConfirmedAt:Timestamp.fromMillis(Date.now()-66*60*1000)});
  assert.equal(await reconcileNotificationDeletion(target),'cleaned');
  assert.equal((await lock.get()).exists,false);
  assert.equal(await reconcileNotificationDeletion(target),'nothing-to-clean');
});

test('eine administrative Auth-Löschung ohne Sperre wird nachträglich abgesichert',async()=>{
  const uid='notification-admin-legacy-deletion';
  await auth.createUser({uid});
  await db.doc('notificationAccounts/'+uid).set({status:{test:'read'}});
  await auth.deleteUser(uid);
  assert.equal(await reconcileNotificationDeletion({db,auth,uid}),'waiting-started');
  const result=await inspectNotificationDeletion({db,auth,uid});
  assert.equal(result.authExists,false);
  assert.equal(result.preferencesExist,false);
  assert.equal(result.lockExists,true);
  assert.ok(result.eligibleAfter);
});

test('administrative Auth-Löschung allein hinterlässt nach Bereinigung keine Einwilligungsnachweise',async()=>{
  const uid='consent-admin-legacy-deletion';
  const record=db.doc('accountConsentRecords/'+uid);
  const related=[record,record.collection('withdrawals').doc('advance-account-v1'),record.collection('corrections').doc('operator')];
  await auth.createUser({uid});
  for(const reference of related)await reference.set({test:true});
  await auth.deleteUser(uid);
  assert.equal(await reconcileNotificationDeletion({db,auth,uid}),'waiting-started');
  for(const reference of related)assert.equal((await reference.get()).exists,false);
  assert.equal((await inspectNotificationDeletion({db,auth,uid})).lockExists,true);
});

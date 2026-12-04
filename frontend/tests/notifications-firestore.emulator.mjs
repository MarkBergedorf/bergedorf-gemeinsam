import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc} from 'firebase/firestore';

test('Plattform-Benachrichtigungen bleiben privat und unabhängig von der Beteiligungssperre', async () => {
  const environment = await initializeTestEnvironment({
    projectId: 'demo-bergedorf-gemeinsam',
    firestore: {rules:readFileSync('firestore.rules','utf8')}
  });
  try {
    const client = (uid, verified) => environment.authenticatedContext(uid, {email_verified:verified}).firestore();
    const adminFreeOwner = client('notification-owner',true);
    const stranger = client('notification-stranger',true);
    const unverified = client('notification-owner',false);
    const path = 'notificationAccounts/notification-owner';
    const preferences = {mode:'all',consentVersion:'platform-v1',since:Date.now(),topicSince:{},status:{},updatedAt:serverTimestamp()};
    await assertFails(setDoc(doc(unverified,path),preferences));
    await assertSucceeds(setDoc(doc(adminFreeOwner,path),preferences));
    await assertSucceeds(getDoc(doc(adminFreeOwner,path)));
    await assertFails(getDoc(doc(environment.unauthenticatedContext().firestore(),path)));
    await assertFails(getDoc(doc(stranger,path)));
    await assertFails(getDocs(collection(adminFreeOwner,'notificationAccounts')));
    await assertFails(updateDoc(doc(stranger,path), {status:{},updatedAt:serverTimestamp()}));
    await assertFails(updateDoc(doc(adminFreeOwner,path), {email:'private@example.test',updatedAt:serverTimestamp()}));
    await assertFails(setDoc(doc(adminFreeOwner,'newsletterJobs/attempt'),{recipients:[]}));
    await assertFails(getDoc(doc(adminFreeOwner,'users/notification-owner/interests/projekt-einsamkeitslotsen')));
    await assertSucceeds(deleteDoc(doc(unverified,path)));
  } finally { await environment.cleanup(); }
});

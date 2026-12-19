import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {collection, deleteDoc, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc, writeBatch} from 'firebase/firestore';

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
    const writer = environment.authenticatedContext('publication-writer',{email_verified:true,notificationPublicationWriter:true}).firestore();
    const publicClient = environment.unauthenticatedContext().firestore();
    const record = {id:'rente',version:1,topics:['rente'],kind:'new',title:'Rente',summary:'Beitrag',href:'#rente',publishedAt:'2026-12-04T13:00:00.000Z',status:'published'};
    await assertFails(setDoc(doc(adminFreeOwner,'notificationPublications/rente:1'),record));
    await assertSucceeds(setDoc(doc(writer,'notificationPublications/rente:1'),record));
    await assertSucceeds(getDoc(doc(publicClient,'notificationPublications/rente:1')));
    await assertSucceeds(getDocs(query(collection(publicClient,'notificationPublications'),limit(250))));
    await assertFails(getDocs(collection(publicClient,'notificationPublications')));
    await assertFails(updateDoc(doc(writer,'notificationPublications/rente:1'),{title:'Überschrieben'}));
    await assertFails(getDoc(doc(writer,path)));
    await assertSucceeds(deleteDoc(doc(unverified,path)));
    await assertSucceeds(setDoc(doc(adminFreeOwner,path),preferences)); // A withdrawal alone permits new consent.
    const lockPath = 'notificationDeletionLocks/notification-owner';
    const lock = doc(adminFreeOwner,lockPath);
    await assertFails(setDoc(doc(stranger,lockPath),{locked:true}));
    await assertFails(setDoc(lock,{locked:true}));
    const combined = writeBatch(adminFreeOwner);
    combined.set(lock,{locked:true});
    combined.update(doc(adminFreeOwner,path),{updatedAt:serverTimestamp()});
    await assertFails(combined.commit());
    async function clearAndLock(db) {
      const batch = writeBatch(db);
      batch.set(doc(db,lockPath),{locked:true},{merge:true});
      batch.delete(doc(db,path));
      return batch.commit();
    }
    await assertSucceeds(clearAndLock(unverified));
    await assertSucceeds(clearAndLock(adminFreeOwner));
    const observed = new Date();
    await environment.withSecurityRulesDisabled(async context=>{
      await updateDoc(doc(context.firestore(),lockPath),{authAbsenceConfirmedAt:observed});
    });
    await assertSucceeds(clearAndLock(adminFreeOwner));
    await assertFails(setDoc(lock,{locked:true}));
    await assertFails(updateDoc(lock,{authAbsenceConfirmedAt:serverTimestamp()}));
    await assertFails(setDoc(doc(adminFreeOwner,path),preferences));
    await assertFails(setDoc(lock,{locked:false}));
    await assertFails(setDoc(lock,{locked:true,email:'private@example.test'}));
    await assertFails(deleteDoc(lock));
    await assertFails(getDoc(lock));
    await assertSucceeds(setDoc(doc(stranger,'notificationAccounts/notification-stranger'),preferences));
  } finally { await environment.cleanup(); }
});

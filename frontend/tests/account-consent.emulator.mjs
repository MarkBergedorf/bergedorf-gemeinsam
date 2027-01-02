import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {collection,doc,getDoc,getDocs,limit,query,serverTimestamp,setDoc,Timestamp,updateDoc,writeBatch} from 'firebase/firestore';

test('Vorabkonto: zustimmungseigene Schreibrechte, getrennter Betreiberzugang und Löschsperre',async()=>{
 const environment=await initializeTestEnvironment({projectId:'demo-bergedorf-gemeinsam',firestore:{rules:readFileSync('firestore.rules','utf8')}});
 try{
  const owner=environment.authenticatedContext('consent-owner',{email_verified:false}).firestore();
  const staff=environment.authenticatedContext('consent-staff',{email_verified:true}).firestore();
  const operator=environment.authenticatedContext('consent-operator',{email_verified:true,accountConsentOperator:true}).firestore();
  const anonymous=environment.unauthenticatedContext().firestore();
  await environment.withSecurityRulesDisabled(async context=>{
   for(const uid of ['consent-staff','consent-operator'])await setDoc(doc(context.firestore(),'platformStaff',uid),{role:'staff'});
  });
  const path='accountConsentRecords/consent-owner';
  const record={purpose:'advance-account',version:'advance-account-v1',source:'registration',grantedAt:serverTimestamp()};
  await assertFails(setDoc(doc(operator,path),record));
  await assertFails(setDoc(doc(owner,path),{...record,grantedAt:Timestamp.fromMillis(0)}));
  await assertFails(setDoc(doc(owner,path),{...record,email:'example@example.test'}));
  await assertSucceeds(setDoc(doc(owner,path),record));
  await assertFails(updateDoc(doc(owner,path),{source:'account'}));
  await assertFails(getDoc(doc(anonymous,path)));
  await assertFails(getDoc(doc(staff,path)));
  await assertSucceeds(getDoc(doc(operator,path)));
  await assertFails(getDocs(query(collection(owner,'accountConsentRecords'),limit(100))));
  await assertSucceeds(getDocs(query(collection(operator,'accountConsentRecords'),limit(100))));
  const corrections=path+'/corrections/operator';
  await assertFails(setDoc(doc(owner,corrections),{entries:['Test'],updatedAt:serverTimestamp()}));
  await assertSucceeds(setDoc(doc(operator,corrections),{entries:['Erster Vermerk'],updatedAt:serverTimestamp()}));
  await assertFails(updateDoc(doc(operator,corrections),{entries:['Überschrieben','Zweiter Vermerk'],updatedAt:serverTimestamp()}));
  await assertSucceeds(updateDoc(doc(operator,corrections),{entries:['Erster Vermerk','Zweiter Vermerk'],updatedAt:serverTimestamp()}));
  const withdraw=path+'/withdrawals/advance-account-v1';
  await assertSucceeds(setDoc(doc(owner,withdraw),{withdrawnAt:serverTimestamp()}));
  await assertFails(setDoc(doc(owner,withdraw),{withdrawnAt:serverTimestamp()}));
  const lock='notificationDeletionLocks/consent-owner';
  await assertFails(setDoc(doc(owner,lock),{locked:true}));
  const batch=writeBatch(owner);
  batch.set(doc(owner,lock),{locked:true});
  for(const entry of [path,withdraw,corrections])batch.delete(doc(owner,entry));
  await assertSucceeds(batch.commit());
  await assertFails(setDoc(doc(owner,path),record));
  await assertFails(setDoc(doc(operator,corrections),{entries:['Vermerk'],updatedAt:serverTimestamp()}));
 }finally{await environment.cleanup()}
});

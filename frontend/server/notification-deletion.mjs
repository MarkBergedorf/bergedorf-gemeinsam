import {FieldValue, Timestamp} from 'firebase-admin/firestore';

// Firebase ID tokens last one hour. Add five minutes of safety margin.
const quarantineMs = 65 * 60 * 1000;

function references(db, uid) {
  if (typeof uid !== 'string' || !uid || uid.length > 128 || /[/\u0000-\u001f]/u.test(uid) || uid === '.' || uid === '..') {
    throw new Error('Die interne Konto-ID ist ungültig.');
  }
  const consent = db.collection('accountConsentRecords').doc(uid);
  return {
    consent: [consent, consent.collection('withdrawals').doc('advance-account-v1'), consent.collection('withdrawals').doc('advance-account-v2'), consent.collection('corrections').doc('operator')],
    lock: db.collection('notificationDeletionLocks').doc(uid),
    preferences: db.collection('notificationAccounts').doc(uid)
  };
}

async function accountExists(auth, uid) {
  try {
    await auth.getUser(uid);
    return true;
  } catch (error) {
    if (error?.code === 'auth/user-not-found') return false;
    throw error;
  }
}

// Used before an authorized administrative Auth deletion.
export async function lockNotificationDeletion(db, uid) {
  const {lock, preferences, consent} = references(db, uid);
  const batch = db.batch();
  batch.set(lock, {locked:true});
  batch.delete(preferences);
  for (const reference of consent) batch.delete(reference);
  await batch.commit();
}

export async function inspectNotificationDeletion({db, auth, uid}) {
  const {lock,preferences} = references(db,uid);
  const [marker,data,authExists] = await Promise.all([lock.get(), preferences.get(), accountExists(auth,uid)]);
  const observed = marker.get('authAbsenceConfirmedAt');
  return {
    authExists, lockExists:marker.exists, preferencesExist:data.exists,
    eligibleAfter:!authExists && observed instanceof Timestamp ? new Date(observed.toMillis()+quarantineMs).toISOString() : null
  };
}

export async function reconcileNotificationDeletion({db, auth, uid}) {
  const {lock, preferences, consent} = references(db, uid);
  return db.runTransaction(async transaction => {
    const [marker, data, ...proofs] = await transaction.getAll(lock, preferences, ...consent);
    const storedProofs = proofs.filter(proof => proof.exists);
    if (!marker.exists && !data.exists && !storedProofs.length) return 'nothing-to-clean';
    const observed = marker.get('authAbsenceConfirmedAt');
    if (await accountExists(auth, uid)) {
      if (observed !== undefined) transaction.update(lock,{authAbsenceConfirmedAt:FieldValue.delete()});
      return 'auth-still-present';
    }
    const age = observed instanceof Timestamp ? marker.readTime.toMillis()-observed.toMillis() : -1;
    if (data.exists || storedProofs.length || marker.get('locked') !== true || age < 0) {
      // Also repairs an Auth-only deletion performed outside the coordinated workflow.
      transaction.set(lock,{locked:true,authAbsenceConfirmedAt:FieldValue.serverTimestamp()});
      if (data.exists) transaction.delete(preferences);
      for (const proof of storedProofs) transaction.delete(proof.ref);
      return 'waiting-started';
    }
    if (age < quarantineMs) return 'waiting';
    transaction.delete(lock);
    return 'cleaned';
  });
}

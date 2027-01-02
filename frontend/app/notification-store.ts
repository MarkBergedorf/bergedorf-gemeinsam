import type {User} from 'firebase/auth';
import {publicFirestore} from './participation/firestore-client';
import {canSaveNotificationSelection, currentNotificationStates, publicationKey, subscriptionDates, validatePublications} from '../lib/notifications.mjs';
import publications from '../lib/publications.json';
import {notificationTopics} from '../lib/site-topics';

const env = (import.meta as ImportMeta & {env: {VITE_PLATFORM_NOTIFICATIONS?: string}}).env;
export const platformNotificationsEnabled = env.VITE_PLATFORM_NOTIFICATIONS === 'true';
export type Publication = {
  id: string; version: number; topics: string[]; title: string; summary: string;
  kind: string; href: string; status: string; publishedAt: string;
};
export type NotificationMode = 'off' | 'selected' | 'all';
export type NotificationStatus = 'read' | 'unread' | 'removed';
export type NotificationPreferences = {
  mode: NotificationMode;
  consentVersion: 'platform-v1';
  since: number;
  topicSince: Record<string, number>;
  status: Record<string, NotificationStatus>;
};
const path = (user: User) => `notificationAccounts/${user.uid}`;

export async function observeNotifications(
  user: User, onValue: (value: NotificationPreferences | null) => void,
  onPublications: (entries: Publication[]) => void, onError: () => void
) {
  const {db,sdk} = await publicFirestore();
  const account = sdk.onSnapshot(sdk.doc(db, path(user)), snapshot => {
    onValue(snapshot.exists() ? snapshot.data() as NotificationPreferences : null);
  }, onError);
  const registry = sdk.query(sdk.collection(db,'notificationPublications'),sdk.orderBy('publishedAt','desc'),sdk.limit(250));
  const stop = sdk.onSnapshot(registry, snapshot => {
    const merged = new Map<string,Publication>(publications.map(entry => [publicationKey(entry),entry]));
    for (const document of snapshot.docs) {
      try {
        const entry = document.data() as Publication;
        if (document.id !== publicationKey(entry)) continue;
        validatePublications([entry],notificationTopics.map(topic => topic.id));
        merged.set(document.id,entry);
      } catch { /* malformed documents do not become notifications */ }
    }
    onPublications([...merged.values()]);
  }, onError);
  return () => { account(); stop(); };
}

export async function saveNotificationPreferences(user: User, mode: NotificationMode, topics: string[], entries: Publication[], expected: NotificationPreferences | null, explicitConsent: boolean) {
  const {db,sdk} = await publicFirestore();
  const ref = sdk.doc(db, path(user));
  if (mode === 'off') {
    await sdk.deleteDoc(ref);
    return;
  }
  await sdk.runTransaction(db, async transaction => {
    const previous = (await transaction.get(ref)).data() as NotificationPreferences | undefined;
    if (!canSaveNotificationSelection(expected, previous, explicitConsent)) {
      throw new Error('notification-selection-changed');
    }
    transaction.set(ref, {
      ...subscriptionDates(mode, mode === 'all' ? [] : topics, previous, Date.now()),
      consentVersion: 'platform-v1',
      status: currentNotificationStates(entries, previous?.status ?? {}),
      updatedAt: sdk.serverTimestamp()
    });
  });
}

export async function saveNotificationStatus(user: User, keys: string[], status: NotificationStatus, entries: Publication[]) {
  const {db,sdk} = await publicFirestore();
  await sdk.runTransaction(db, async transaction => {
    const ref = sdk.doc(db, path(user));
    const previous = (await transaction.get(ref)).data() as NotificationPreferences | undefined;
    if (!previous) return;
    const updated = currentNotificationStates(entries, previous.status);
    for (const key of keys) {
      if (updated[key] === 'removed') continue;
      if (status === 'unread') delete updated[key];
      else updated[key] = status;
    }
    transaction.update(ref, {status: updated, updatedAt: sdk.serverTimestamp()});
  });
}

export async function lockAndDeleteNotificationPreferences(user: User) {
  const {db,sdk} = await publicFirestore();
  const batch = sdk.writeBatch(db);
  batch.set(sdk.doc(db, 'notificationDeletionLocks/'+user.uid), {locked:true}, {merge:true});
  batch.delete(sdk.doc(db, path(user)));
  const consentPath = 'accountConsentRecords/'+user.uid;
  batch.delete(sdk.doc(db, consentPath));
  for (const version of ['advance-account-v1','advance-account-v2']) batch.delete(sdk.doc(db, consentPath+'/withdrawals/'+version));
  batch.delete(sdk.doc(db, consentPath+'/corrections/operator'));
  await batch.commit();
}

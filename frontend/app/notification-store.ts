import type {User} from 'firebase/auth';
import {publicFirestore} from './participation/firestore-client';
import {currentNotificationStates, subscriptionDates} from '../lib/notifications.mjs';
import publications from '../lib/publications.json';

const env = (import.meta as ImportMeta & {env: {VITE_PLATFORM_NOTIFICATIONS?: string}}).env;
export const platformNotificationsEnabled = env.VITE_PLATFORM_NOTIFICATIONS === 'true';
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

export async function observeNotifications(user: User, onValue: (value: NotificationPreferences | null) => void, onError: () => void) {
  const {db, sdk} = await publicFirestore();
  return sdk.onSnapshot(sdk.doc(db, path(user)), snapshot => {
    onValue(snapshot.exists() ? snapshot.data() as NotificationPreferences : null);
  }, onError);
}

export async function saveNotificationPreferences(user: User, mode: NotificationMode, topics: string[]) {
  const {db,sdk} = await publicFirestore();
  const ref = sdk.doc(db, path(user));
  if (mode === 'off') {
    await sdk.deleteDoc(ref);
    return;
  }
  await sdk.runTransaction(db, async transaction => {
    const previous = (await transaction.get(ref)).data() as NotificationPreferences | undefined;
    transaction.set(ref, {
      ...subscriptionDates(mode, mode === 'all' ? [] : topics, previous, Date.now()),
      consentVersion: 'platform-v1',
      status: currentNotificationStates(publications, previous?.status ?? {}),
      updatedAt: sdk.serverTimestamp()
    });
  });
}

export async function saveNotificationStatus(user: User, keys: string[], status: NotificationStatus) {
  const {db,sdk} = await publicFirestore();
  await sdk.runTransaction(db, async transaction => {
    const ref = sdk.doc(db, path(user));
    const previous = (await transaction.get(ref)).data() as NotificationPreferences | undefined;
    if (!previous) return;
    const updated = currentNotificationStates(publications, previous.status);
    for (const key of keys) {
      if (updated[key] === 'removed') continue;
      if (status === 'unread') delete updated[key];
      else updated[key] = status;
    }
    transaction.update(ref, {status: updated, updatedAt: sdk.serverTimestamp()});
  });
}

export async function deleteNotificationPreferences(user: User) {
  if (!platformNotificationsEnabled) return;
  const {db,sdk} = await publicFirestore();
  await sdk.deleteDoc(sdk.doc(db, path(user)));
}

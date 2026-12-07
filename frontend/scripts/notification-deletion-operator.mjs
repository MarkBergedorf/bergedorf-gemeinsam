import {initializeApp,deleteApp,applicationDefault} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {inspectNotificationDeletion,lockNotificationDeletion,reconcileNotificationDeletion} from '../server/notification-deletion.mjs';

const [projectId,action,uid,confirmation,...extra] = process.argv.slice(2);
const production = projectId === 'bergedorf-gemeinsam';
const demo = projectId === 'demo-bergedorf-gemeinsam';
const emulators = [process.env.FIREBASE_AUTH_EMULATOR_HOST,process.env.FIRESTORE_EMULATOR_HOST];
const localHost = /^(127\.0\.0\.1|localhost):[0-9]+$/u;
if ((!production && !demo) || (production && emulators.some(Boolean)) ||
    (demo && !emulators.every(host=>localHost.test(host ?? ''))) ||
    !['inspect','lock','reconcile'].includes(action) || !uid || extra.length ||
    (action === 'inspect' ? confirmation !== undefined : confirmation !== '--confirm='+uid)) {
  throw new Error('Aufruf: node scripts/notification-deletion-operator.mjs <Projekt-ID> <inspect|lock|reconcile> <UID> [--confirm=<UID> bei Schreibzugriff]');
}
const app = initializeApp({projectId,...(production ? {credential:applicationDefault()} : {})});
try {
  const db = getFirestore(app);
  const auth = getAuth(app);
  if (action === 'lock') {
    await lockNotificationDeletion(db,uid);
    console.log('locked-and-preferences-deleted');
  } else {
    const operation = action === 'inspect' ? inspectNotificationDeletion : reconcileNotificationDeletion;
    console.log(JSON.stringify(await operation({db,auth,uid})));
  }
} catch (error) {
  console.error('Betreiberprüfung abgebrochen. Fehlercode: '+(error.code ?? 'unbekannt'));
  process.exitCode = 1;
} finally {
  await deleteApp(app);
}

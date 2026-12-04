import {publicationKey} from '../lib/notifications.mjs';

function firestoreValue(value) {
  if (typeof value === 'string') return {stringValue:value};
  if (Number.isSafeInteger(value)) return {integerValue:String(value)};
  if (Array.isArray(value)) return {arrayValue:{values:value.map(firestoreValue)}};
  throw new Error('Unbekannter Datentyp im Veröffentlichungsregister.');
}

export async function publishVerifiedEntries({entries, projectId, apiKey, email, password, fetcher = fetch}) {
  if (!entries.length) return 0;
  if (projectId !== 'bergedorf-gemeinsam' || !apiKey || !email || !password) throw Error('Veröffentlichungskonto nicht konfiguriert.');
  const auth = new URL('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword');
  auth.searchParams.set('key',apiKey);
  const credentials = await fetcher(auth,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({email,password,returnSecureToken:true}),redirect:'error',signal:AbortSignal.timeout(15000)});
  if (!credentials.ok) throw Error('Anmeldung des Veröffentlichungskontos fehlgeschlagen (HTTP '+credentials.status+').');
  const {idToken} = await credentials.json();
  if (!idToken) throw Error('Firebase hat kein Zugriffstoken ausgestellt.');
  let count = 0;
  for (const entry of entries) {
    const url = new URL(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/notificationPublications`);
    url.searchParams.set('documentId',publicationKey(entry));
    const fields = Object.fromEntries(Object.entries(entry).map(([field,value])=>[field,firestoreValue(value)]));
    const response = await fetcher(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{authorization:'Bearer '+idToken,'content-type':'application/json'},body:JSON.stringify({fields})});
    const alreadyExists = response.status === 409;
    await response.body?.cancel();
    if (!response.ok && !alreadyExists) throw Error('Firestore hat die Veröffentlichung abgelehnt (HTTP '+response.status+').');

    const current = new URL(url.pathname+'/'+encodeURIComponent(publicationKey(entry)),url.origin);
    // Public readback deliberately omits the writer token.
    const published = await fetcher(current,{redirect:'error',signal:AbortSignal.timeout(15000)});
    if (!published.ok) throw Error('Registereintrag ist öffentlich nicht nachweisbar (HTTP '+published.status+').');
    const actual = (await published.json()).fields;
    for (const [field,value] of Object.entries(fields)) {
      // Proof time can change on retry, but the original date must still exist.
      const matches = alreadyExists && field === 'publishedAt'
        ? Number.isFinite(Date.parse(actual?.[field]?.stringValue))
        : JSON.stringify(actual?.[field]) === JSON.stringify(value);
      if (!matches) throw Error('Abweichender Inhalt unter gleicher Veröffentlichungskennung.');
    }
    if (!alreadyExists) count++;
  }
  return count;
}

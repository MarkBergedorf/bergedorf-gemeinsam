import {createHmac, randomUUID, timingSafeEqual} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {newsletterPeriod, newsletterPrivacyUrl, renderNewsletter} from '../lib/newsletter.mjs';
import {publicationKey} from '../lib/notifications.mjs';

const dayMs = 86400000;
const frequencies = new Set(['immediate','daily','weekly','monthly']);
const consentVersion = 'newsletter-v1';

export function createNewsletterService({
  database, tokenKey, provider, publicUrl, topicLabels, operator,
  dailyLimit = 300, monthlyLimit, contactLimit, now = Date.now, enabled = false
}) {
  if (!Buffer.isBuffer(tokenKey) || tokenKey.length < 32) throw new Error('Ein separater starker Tokenschlüssel ist erforderlich.');
  if (!Number.isInteger(dailyLimit) || dailyLimit < 1 || dailyLimit > 300) throw new Error('Ungültiges Tageskontingent.');
  for (const limit of [monthlyLimit,contactLimit]) {
    if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1)) throw new Error('Ungültiges Kontingent.');
  }
  const url = new URL(publicUrl);
  if (url.protocol !== 'https:' && url.hostname !== 'localhost') throw new Error('HTTPS-Adresse für Newsletter-Aktionen erforderlich.');
  const db = new DatabaseSync(database);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS subscriber (
      uid TEXT PRIMARY KEY, email TEXT NOT NULL, state TEXT NOT NULL, frequency TEXT NOT NULL, topics TEXT NOT NULL,
      nonce TEXT NOT NULL UNIQUE, requested INTEGER NOT NULL, consented INTEGER, revoked INTEGER,
      version TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS consent_events (
      nonce TEXT NOT NULL, action TEXT NOT NULL, version TEXT NOT NULL, happened INTEGER NOT NULL,
      PRIMARY KEY (nonce,action)
    );
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES subscriber(uid) ON DELETE CASCADE,
      nonce TEXT NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, state TEXT NOT NULL,
      created INTEGER NOT NULL, attempt_day TEXT
    );
    CREATE TABLE IF NOT EXISTS dispatch_quota (day TEXT PRIMARY KEY, used INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS assigned (
      uid TEXT NOT NULL REFERENCES subscriber(uid) ON DELETE CASCADE,
      nonce TEXT NOT NULL, publication TEXT NOT NULL,
      PRIMARY KEY(uid,nonce,publication)
    );
  `);
  const query = sql => db.prepare(sql);
  const sendingAllowed = () => enabled && query("SELECT value FROM settings WHERE key='dispatch'").get()?.value !== 0;
  const mac = (kind, nonce) => createHmac('sha256',tokenKey).update(kind+':'+nonce).digest('base64url');
  function transaction(work) {
    db.exec('BEGIN IMMEDIATE');
    try { const result = work(); db.exec('COMMIT'); return result; }
    catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  function recordConsent(nonce, action, at) {
    query('INSERT INTO consent_events VALUES (?,?,?,?)').run(nonce,action,consentVersion,at);
  }
  const link = (kind, nonce) => {
    const target = new URL(kind,url);
    target.searchParams.set('token',nonce+'.'+mac(kind,nonce));
    return target.href;
  };
  function expireQueue(time) {
    query(`UPDATE jobs SET state='cancelled',data='{}' WHERE state='queued' AND (
      (kind='confirmation' AND created<?) OR (kind='newsletter' AND created<?)
      OR NOT EXISTS (SELECT 1 FROM subscriber s WHERE s.uid=jobs.uid AND s.nonce=jobs.nonce AND
        ((jobs.kind='confirmation' AND s.state='pending') OR (jobs.kind='newsletter' AND s.state='active'))))`)
      .run(time-dayMs,time-90*dayMs);
  }
  function usedQuota(time) {
    const day = newsletterPeriod(time,'daily');
    const used = query('SELECT used FROM dispatch_quota WHERE day=?').get(day)?.used ?? 0;
    const month = newsletterPeriod(time,'monthly');
    const usedMonth = monthlyLimit === undefined ? 0 :
      query('SELECT COALESCE(SUM(used),0) AS used FROM dispatch_quota WHERE day>=? AND day<=?').get(month+'-01',month+'-31').used;
    return {day, used, month, usedMonth};
  }
  function capacityForQueue(time) {
    if (monthlyLimit === undefined) return Infinity;
    const {used,usedMonth} = usedQuota(time);
    const queued = query("SELECT COUNT(*) AS count FROM jobs WHERE state='queued'").get().count;
    return Math.max(0, Math.min(dailyLimit-used,monthlyLimit-usedMonth)-queued);
  }
  function addSubscription({uid, email, emailVerified, consent, frequency, topics}) {
    if (!uid || emailVerified !== true || consent !== true || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !frequencies.has(frequency) || (topics !== 'all' && (!Array.isArray(topics) || !topics.length ||
          topics.some(topic => !topicLabels.has(topic))))) throw new Error('Ungültige Newsletter-Anmeldung.');
    return transaction(() => {
      const current = query('SELECT * FROM subscriber WHERE uid=?').get(uid);
      const time = now();
      if (current?.state === 'active' && current.email === email) {
        query('UPDATE subscriber SET frequency=?, topics=? WHERE uid=?').run(frequency,JSON.stringify(topics),uid);
        return;
      }
      if (current?.state === 'pending' && time-current.requested < 15*60000) return;
      if (contactLimit !== undefined) {
        const contacts = query("SELECT COUNT(*) AS count FROM subscriber WHERE uid<>? AND (state='active' OR (state='pending' AND requested>=?))").get(uid,time-dayMs).count;
        if (contacts >= contactLimit) throw new Error('Kontaktkontingent ausgeschöpft.');
      }
      if (monthlyLimit !== undefined) {
        expireQueue(time);
        // Replacing an existing queued confirmation does not take a second slot.
        const existing = query("SELECT id FROM jobs WHERE uid=? AND state='queued'").get(uid);
        if (!existing && capacityForQueue(time) === 0) throw new Error('Versandkontingent ausgeschöpft.');
      }
      if (current?.state === 'active') recordConsent(current.nonce,'revoked',time);
      const nonce = randomUUID();
      query("UPDATE jobs SET state='cancelled', data='{}' WHERE uid=? AND state='queued'").run(uid);
      query(`INSERT INTO subscriber VALUES (?,?, 'pending',?,?,?,?,NULL,NULL,?)
        ON CONFLICT(uid) DO UPDATE SET email=excluded.email,state='pending',frequency=excluded.frequency,topics=excluded.topics,
        nonce=excluded.nonce,requested=excluded.requested,consented=NULL,revoked=NULL,version=excluded.version`)
        .run(uid,email,frequency,JSON.stringify(topics),nonce,time,consentVersion);
      recordConsent(nonce,'requested',time);
      query("INSERT INTO jobs VALUES (?,?,?,'confirmation','{}','queued',?,NULL)").run(nonce,uid,nonce,time);
    });
  }
  function changeConsent(kind, token) {
    if (!['confirm','unsubscribe'].includes(kind) || !/^[0-9a-f-]{36}\.[A-Za-z0-9_-]{43}$/.test(token ?? '')) return false;
    const [nonce,digest] = token.split('.');
    if (!timingSafeEqual(Buffer.from(mac(kind,nonce)),Buffer.from(digest))) return false;
    return transaction(() => {
      const row = query("SELECT * FROM subscriber WHERE nonce=? AND state IN ('pending','active')").get(nonce);
      if (!row) return false;
      const time = now();
      if (kind === 'confirm') {
        if (row.state !== 'pending' || time-row.requested > dayMs ||
            !query("SELECT id FROM jobs WHERE id=? AND state IN ('sending','accepted','unknown')").get(row.nonce)) return false;
        query("UPDATE subscriber SET state='active',consented=? WHERE uid=?").run(time,row.uid);
        recordConsent(row.nonce,'confirmed',time);
      } else {
        query("UPDATE subscriber SET state='revoked',revoked=?,email='',topics='[]' WHERE uid=?").run(time,row.uid);
        recordConsent(row.nonce,'revoked',time);
        query("UPDATE jobs SET state='cancelled', data='{}' WHERE uid=? AND state='queued'").run(row.uid);
      }
      return true;
    });
  }
  function enqueue(publications) {
    return transaction(() => {
      const time = now();
      if (monthlyLimit !== undefined) expireQueue(time);
      const remaining = capacityForQueue(time);
      let count = 0;
      for (const row of query("SELECT * FROM subscriber WHERE state='active' ORDER BY requested,uid").all()) {
        if (count >= remaining) break;
        const eligible = publications.filter(entry => {
          const published = Date.parse(entry.publishedAt);
          return entry.status === 'published' && published > row.consented && published <= time && published >= time-90*dayMs &&
            (row.frequency === 'immediate' || newsletterPeriod(published,row.frequency) !== newsletterPeriod(time,row.frequency));
        });
        const topics = JSON.parse(row.topics);
        const entries = [];
        for (const entry of eligible) {
          const selected = topics === 'all' ? entry.topics : entry.topics.filter(topic => topics.includes(topic));
          if (!selected.length) continue;
          if (!query('INSERT OR IGNORE INTO assigned VALUES (?,?,?)').run(row.uid,row.nonce,publicationKey(entry)).changes) continue;
          entries.push({...entry,topics:selected});
        }
        if (!entries.length) continue;
        query("INSERT INTO jobs VALUES (?,?,?,'newsletter',?,'queued',?,NULL)")
          .run(randomUUID(),row.uid,row.nonce,JSON.stringify(entries),time);
        count++;
      }
      return count;
    });
  }
  async function dispatch() {
    const work = transaction(() => {
      if (!sendingAllowed()) return 'disabled';
      const time = now();
      expireQueue(time);
      const {day,used,usedMonth} = usedQuota(time);
      if (used >= dailyLimit || (monthlyLimit !== undefined && usedMonth >= monthlyLimit)) return 'quota';
      const next = query("SELECT j.*,s.email,s.topics FROM jobs j JOIN subscriber s USING(uid) WHERE j.state='queued' ORDER BY j.created,j.id LIMIT 1").get();
      if (!next) return 'empty';
      let message;
      if (next.kind === 'confirmation') {
        message = {subject:'Newsletter-Anmeldung bestätigen',text:'Bestätige deine Anmeldung: '+link('confirm',next.nonce)+'\n\nDatenschutzerklärung: '+newsletterPrivacyUrl};
      } else {
        const topics = JSON.parse(next.topics);
        const entries = JSON.parse(next.data).map(entry => ({
          ...entry,topics:topics === 'all' ? entry.topics : entry.topics.filter(topic => topics.includes(topic))
        })).filter(entry => entry.topics.length && Date.parse(entry.publishedAt) >= time-90*dayMs);
        message = renderNewsletter({
          rows:entries, topicLabels, period:newsletterPeriod(time,'daily'), settingsUrl:new URL('settings',url).href,
          unsubscribeUrl:link('unsubscribe',next.nonce), operator
        });
        if (!message) {
          query("UPDATE jobs SET state='cancelled',data='{}' WHERE id=?").run(next.id);
          return 'cancelled';
        }
      }
      query("UPDATE jobs SET state='sending',attempt_day=? WHERE id=?").run(day,next.id);
      query('INSERT INTO dispatch_quota VALUES (?,1) ON CONFLICT(day) DO UPDATE SET used=used+1').run(day);
      return {id:next.id,email:next.email,message};
    });
    if (typeof work === 'string') return work;
    let state;
    try {
      const result = await provider.send({idempotencyKey:work.id,to:work.email,...work.message});
      state = result?.accepted === true ? 'accepted' : 'failed';
    } catch { state = 'unknown'; }
    query("UPDATE jobs SET state=?,data='{}' WHERE id=?").run(state,work.id);
    return state;
  }
  function operatorSummary() {
    const {day,used,month,usedMonth} = usedQuota(now());
    return {
      enabled:sendingAllowed(), day, used, dailyLimit, remaining:dailyLimit-used,
      ...(monthlyLimit === undefined ? {} : {month,usedMonth,monthlyLimit,remainingMonth:Math.max(0,monthlyLimit-usedMonth)}),
      ...(contactLimit === undefined ? {} : {contactLimit}),
      lastAcceptedNewsletterDay:query("SELECT MAX(attempt_day) AS day FROM jobs WHERE kind='newsletter' AND state='accepted'").get().day,
      subscriptions:query('SELECT state, COUNT(*) AS count FROM subscriber GROUP BY state').all(),
      topics:query(`SELECT t.value AS topic, COUNT(*) AS count FROM subscriber, json_each(
        CASE WHEN subscriber.topics='"all"' THEN '["all"]' ELSE subscriber.topics END
      ) t WHERE subscriber.state='active' GROUP BY t.value`).all(),
      queue:query('SELECT kind,state,COUNT(*) AS count FROM jobs GROUP BY kind,state').all()
    };
  }
  function setEnabled(value) {
    query("INSERT INTO settings VALUES ('dispatch',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(Number(value === true));
  }
  function deleteSubscription(uid) {
    return transaction(() => {
      const row = query('SELECT nonce FROM subscriber WHERE uid=?').get(uid);
      if (!row) return false;
      query('DELETE FROM consent_events WHERE nonce=?').run(row.nonce);
      return query('DELETE FROM subscriber WHERE uid=?').run(uid).changes===1;
    });
  }
  return {addSubscription, changeConsent, enqueue, dispatch, operatorSummary, setEnabled, deleteSubscription, close:()=>db.close()};
}

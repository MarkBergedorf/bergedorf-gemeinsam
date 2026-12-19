'use client';
import {useEffect, useState} from 'react';
import {Bell} from 'lucide-react';
import type {User} from 'firebase/auth';
import {notificationTopics} from '../lib/site-topics';
import {personalNotifications, publicationKinds} from '../lib/notifications.mjs';
import publications from '../lib/publications.json';
import {
  observeNotifications, platformNotificationsEnabled, saveNotificationPreferences, saveNotificationStatus,
  type NotificationMode, type NotificationPreferences, type NotificationStatus, type Publication
} from './notification-store';
import './notifications.css';
import {useRoute} from './navigation';

const topicLabels = new Map(notificationTopics.map(topic => [topic.id, topic.label]));
const berlinDate = new Intl.DateTimeFormat('de-DE', {dateStyle:'medium', timeStyle:'short', timeZone:'Europe/Berlin'});

function useNotifications(user: User) {
  const [preferences, setPreferences] = useState<NotificationPreferences | null | undefined>();
  const [failed, setFailed] = useState(false);
  const [entries, setEntries] = useState<Publication[]>(publications);
  useEffect(() => {
    if (!platformNotificationsEnabled) return;
    let active = true;
    let stop: (() => void) | undefined;
    const fail = () => { if (active) setFailed(true); };
    observeNotifications(user, value => {
      if (active) {
        setPreferences(value);
        setFailed(false);
      }
    }, value => { if (active) setEntries(value); }, fail).then(unsubscribe => {
      if (active) stop = unsubscribe;
      else unsubscribe();
    }, fail);
    return () => { active = false; stop?.(); };
  }, [user.uid]);
  return {preferences, failed, entries};
}

export function NotificationBell({user}: {user: User}) {
  const {preferences, failed, entries} = useNotifications(user);
  if (!platformNotificationsEnabled) return null;
  const count = failed ? 0 : personalNotifications(entries, preferences).filter(row => row.status === 'unread').length;
  return <a className="notification-bell" href="#konto/benachrichtigungen" aria-label={count ? `Benachrichtigungen, ${count} ungelesen` : 'Benachrichtigungen'}>
    <Bell size={20} aria-hidden="true"/>{count > 0 && <span aria-hidden="true">{count}</span>}
  </a>;
}

export function NotificationAccount({user}: {user: User}) {
  const {preferences, failed, entries} = useNotifications(user);
  const route = useRoute();
  if (!platformNotificationsEnabled || !user.emailVerified) return null;
  return <section className="auth-disclosure" aria-labelledby="notification-heading">
    <h2 id="notification-heading">Newsletter und Benachrichtigungen</h2>
    {failed ? <p role="alert">Die Benachrichtigungen konnten nicht geladen werden.</p> :
      preferences === undefined ? <p role="status">Benachrichtigungen werden geladen.</p> :
      route.tab === 'benachrichtigungen'
        ? <NotificationInbox user={user} preferences={preferences} entries={entries}/>
        : <NotificationSettings user={user} preferences={preferences} entries={entries}/>}
  </section>;
}

function NotificationSettings({user, preferences, entries}: {user: User, preferences: NotificationPreferences | null, entries: Publication[]}) {
  const savedMode = preferences?.mode ?? 'off';
  const savedTopics = notificationTopics.filter(topic => Object.hasOwn(preferences?.topicSince ?? {}, topic.id)).map(topic => topic.id);
  const [draft, setDraft] = useState<{mode: NotificationMode, topics: string[], expected: NotificationPreferences | null} | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const mode = draft?.mode ?? savedMode;
  const topics = draft?.topics ?? savedTopics;

  function changeSelection(selection: {mode: NotificationMode, topics: string[]}) {
    setDraft(current => ({...selection, expected: current ? current.expected : preferences}));
  }

  async function save() {
    if (!draft) return;
    setBusy(true);
    setMessage('');
    try {
      await saveNotificationPreferences(user, mode, topics, entries, draft.expected, consent);
      setDraft(null);
      setConsent(false);
      setMessage('Ihre Einstellungen wurden gespeichert.');
    } catch (error) {
      if (error instanceof Error && error.message === 'notification-selection-changed') {
        setDraft(null);
        setConsent(false);
        setMessage('Die Themenauswahl wurde in einer anderen Sitzung geändert. Bitte prüfen Sie Ihre aktuelle Auswahl.');
      } else setMessage('Die Einstellungen konnten nicht gespeichert werden.');
    } finally { setBusy(false); }
  }

  return <>
    <p><a href="#konto/benachrichtigungen">Persönliche Benachrichtigungen öffnen</a></p>
    <p>Der E-Mail-Newsletter ist derzeit nicht verfügbar.</p>
    <fieldset disabled={busy}>
      <legend>Über welche Themen möchten Sie informiert werden?</legend>
      <label className="auth-check"><input type="checkbox" checked={mode === 'all'}
        onChange={event => changeSelection({mode: event.target.checked ? 'all' : 'off', topics: []})}/>
        Alle Themen abonnieren, einschließlich künftig hinzukommender Themen
      </label>
      {notificationTopics.map(topic => <label key={topic.id} className="auth-check">
        <input type="checkbox" checked={mode === 'all' || topics.includes(topic.id)} onChange={event => {
          const selected = mode === 'all' ? notificationTopics.map(item => item.id) : topics;
          const next = event.target.checked ? [...selected, topic.id] : selected.filter(id => id !== topic.id);
          changeSelection({mode: next.length ? 'selected' : 'off', topics: next});
        }}/>{topic.label}
      </label>)}
      <div className="notification-actions">
        <button type="button" className="outline small" onClick={() => changeSelection({mode:'selected', topics:notificationTopics.map(topic => topic.id)})}>Alle aktuellen Themen auswählen</button>
        <button type="button" className="outline small" onClick={() => changeSelection({mode:'off', topics:[]})}>Alle Themen abwählen</button>
      </div>
      {savedMode === 'off' && mode !== 'off' && <label className="auth-check">
        <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/>
        Ich willige ausdrücklich ein, dass meine Themenauswahl und mein Lesestatus für persönliche Plattform-Benachrichtigungen gespeichert werden. Meine Auswahl kann auch Themen zu Politik oder sozialen Fragen umfassen. Ich kann die Einwilligung jederzeit durch Abwahl aller Themen widerrufen.
      </label>}
      <p><a href="#datenschutz">Datenschutzerklärung</a></p>
      <div className="notification-actions">
        <button type="button" className="outline small" disabled={!draft || (savedMode === 'off' && mode !== 'off' && !consent)} onClick={save}>Einstellungen speichern</button>
        {draft && <button type="button" className="text-button" onClick={() => {setDraft(null);setConsent(false);setMessage('');}}>Änderungen rückgängig machen</button>}
      </div>
    </fieldset>
    {message && <p role="status">{message}</p>}
  </>;
}

function NotificationInbox({user, preferences, entries}: {user: User, preferences: NotificationPreferences | null, entries: Publication[]}) {
  const [unread, setUnread] = useState(false);
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const rows = personalNotifications(entries, preferences);
  const visible = rows.filter(row => (!unread || row.status === 'unread') && (!topic || row.topics.includes(topic)));
  const unreadKeys = rows.filter(row => row.status === 'unread').map(row => row.key);

  async function change(keys: string[], status: NotificationStatus) {
    setBusy(true);
    setFailed(false);
    try { await saveNotificationStatus(user, keys, status, entries); }
    catch { setFailed(true); }
    finally { setBusy(false); }
  }

  return <>
    <p><a href="#konto">Persönliche Einstellungen öffnen</a></p>
    <label className="auth-check"><input type="checkbox" checked={unread} onChange={event => setUnread(event.target.checked)}/>Nur ungelesene Benachrichtigungen</label>
    <label>Themenbereich <select value={topic} onChange={event => setTopic(event.target.value)}>
      <option value="">Alle Themenbereiche</option>
      {notificationTopics.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
    </select></label>
    <button className="outline small" disabled={busy || !unreadKeys.length} onClick={() => change(unreadKeys, 'read')}>Alle als gelesen markieren</button>
    {failed && <p role="alert">Der Lesestatus konnte nicht gespeichert werden.</p>}
    {visible.length === 0 && <p>Für diese Auswahl liegen keine Benachrichtigungen vor.</p>}
    {visible.map(row => <article key={row.key} className="auth-disclosure">
      <h3><a href={row.href}>{row.title}</a></h3>
      <p>{row.topics.map(id => topicLabels.get(id)).join(', ')} · <time dateTime={row.publishedAt}>{berlinDate.format(new Date(row.publishedAt))}</time></p>
      <p>{publicationKinds[row.kind]} · {row.status === 'read' ? 'Gelesen' : 'Ungelesen'}</p>
      <p>{row.summary}</p>
      <div className="notification-actions">
        <button type="button" className="outline small" disabled={busy} onClick={() => change([row.key], row.status === 'read' ? 'unread' : 'read')}>{row.status === 'read' ? 'Als ungelesen markieren' : 'Als gelesen markieren'}</button>
        <button type="button" className="text-button" disabled={busy} onClick={() => change([row.key], 'removed')}>Aus meiner Übersicht entfernen</button>
      </div>
    </article>)}
  </>;
}

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {navigationItems} from '../lib/main-navigation.mjs';
import {currentNotificationStates, personalNotifications, subscriptionDates, validatePublications} from '../lib/notifications.mjs';
import {newsletterPeriod, newsletterPrivacyUrl, renderNewsletter} from '../lib/newsletter.mjs';

const sectionSource = readFileSync(new URL('../lib/data.ts', import.meta.url), 'utf8').split('\n')[0];
const sections = Array.from(sectionSource.matchAll(/\{id:'([^']+)',label:'[^']+',short:'([^']+)'/g), ([,id,short]) => ({id,short}));
const topics = navigationItems(sections).map(topic => topic.id);
const register = JSON.parse(readFileSync(new URL('../lib/publications.json', import.meta.url), 'utf8'));
const row = {id:'bericht',version:1,topics:['geschichte','einsamkeit'],kind:'new',status:'published',
  title:'Neue Fotos',summary:'Weitere Fotos veröffentlicht.',href:'#geschichte',publishedAt:'2026-12-04T10:00:00.000Z'};
const now = Date.parse('2026-12-04T12:00:00Z');
const published = Date.parse(row.publishedAt);
const prefs = (mode, list, since, status = {}) => ({...subscriptionDates(mode, list, null, since), status});

test('Veröffentlichungsregister nutzt die Themen der Hauptnavigation, interne Links und eindeutige Versionen', () => {
  assert.ok(topics.includes('rente') && topics.includes('start'));
  assert.doesNotThrow(() => validatePublications(register, topics));
  assert.throws(() => validatePublications([row,row], topics), /Doppelte/);
  for (const bad of [{href:'https://example.com'}, {status:'draft'}, {topics:['unbekannt']}, {publishedAt:'2026-02-31T10:00:00.000Z'}]) {
    assert.throws(() => validatePublications([{...row,...bad}], topics), /Ungültiger/);
  }
});

test('Persönliche Übersicht enthält pro Veröffentlichung eine Nachricht ab Abonnementbeginn', () => {
  assert.deepEqual(personalNotifications([row], null, now), []);
  assert.deepEqual(personalNotifications([row], prefs('all',[],published), now), []);
  assert.deepEqual(personalNotifications([row], prefs('all',[],published-1), published-1), []);
  assert.deepEqual(personalNotifications([row], prefs('selected',['rente'],published-1), now), []);
  const rows = personalNotifications([row], prefs('selected',row.topics,published-1), now);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].topics, row.topics);
  assert.equal(rows[0].status, 'unread');
});

test('Neue Themen sind nur im Modus alle rückwirkend zum Beginn des laufenden Abos berücksichtigt', () => {
  const previous = prefs('selected',['geschichte'],published-1);
  const updated = {...subscriptionDates('selected',['geschichte','einsamkeit'],previous,now), status:{}};
  assert.deepEqual(personalNotifications([row], updated, now)[0].topics, ['geschichte']);
  assert.deepEqual(personalNotifications([row], prefs('all',[],published-1), now)[0].topics, row.topics);
});

test('Lesestatus und Entfernung sind versionsbezogen und alte Einträge verfallen', () => {
  const preferences = prefs('all',[],published-1,{'bericht:1':'removed','bericht:2':'read'});
  assert.deepEqual(personalNotifications([row], preferences, now), []);
  assert.equal(personalNotifications([{...row,version:2}], preferences, now)[0].status, 'read');
  assert.deepEqual(currentNotificationStates([row], preferences.status, now), {'bericht:1':'removed'});
  assert.deepEqual(currentNotificationStates([row], preferences.status, now+91*86400000), {});
});

test('Zusammenfassungsgrenzen verwenden den Berliner Tag und Wochenbeginn am Montag', () => {
  const date = '2026-03-29T22:15:00Z';
  assert.equal(newsletterPeriod(date, 'daily'), '2026-03-30');
  assert.equal(newsletterPeriod(date, 'weekly'), '2026-03-30');
  assert.equal(newsletterPeriod('2026-03-31T22:15:00Z', 'monthly'), '2026-04');
});

test('Newsletter erzeugt Text und HTML, maskiert HTML und unterdrückt leere Ausgaben', () => {
  assert.equal(renderNewsletter({rows:[]}), null);
  const message = renderNewsletter({
    rows:[{...row,title:'<Fotos>'}], topicLabels:new Map([['geschichte','Geschichte']]),
    period:'2026-12-04', settingsUrl:'https://markbergedorf.github.io/bergedorf-gemeinsam/#konto',
    unsubscribeUrl:'https://example.org/abmelden', operator:'Bergedorf gemeinsam'
  });
  assert.ok(message.text.includes(newsletterPrivacyUrl));
  assert.ok(message.html.includes('href="'+newsletterPrivacyUrl+'"'));
  assert.match(message.html, /&lt;Fotos&gt;/);
  assert.match(message.html, /bergedorf-gemeinsam\/#geschichte/);
  assert.match(message.text, /https:\/\/example.org\/abmelden/);
  assert.match(message.text, /<Fotos>/);
});

test('eine veraltete Sitzung kann Themenänderungen oder einen Widerruf nicht überschreiben', async () => {
  const {canSaveNotificationSelection} = await import('../lib/notifications.mjs');
  const current = {mode:'selected',since:20,topicSince:{rente:20,politik:30},status:{}};
  assert.equal(canSaveNotificationSelection(null, undefined, true), true);
  assert.equal(canSaveNotificationSelection(null, undefined, false), false);
  assert.equal(canSaveNotificationSelection(current, undefined, false), false);
  assert.equal(canSaveNotificationSelection(current, undefined, true), false);
  assert.equal(canSaveNotificationSelection(null, current, true), false);
  assert.equal(canSaveNotificationSelection(current,{...current,topicSince:{rente:20}},false), false);
  assert.equal(canSaveNotificationSelection(current,{...current,topicSince:{politik:30,rente:20},status:{x:'read'}},false), true);
});

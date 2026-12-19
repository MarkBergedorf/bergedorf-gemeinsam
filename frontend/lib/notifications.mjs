export const notificationRetentionDays = 90;
const retentionMs = notificationRetentionDays * 86400000;
export const publicationKinds = {
  new: 'Neuer Inhalt',
  update: 'Wesentliche Aktualisierung',
  cancellation: 'Absage'
};

export function validatePublications(entries, topicIds) {
  const identities = new Set();
  for (const entry of entries) {
    if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(entry.id) ||
        !Number.isSafeInteger(entry.version) || entry.version < 1 ||
        !Array.isArray(entry.topics) || !entry.topics.length ||
        new Set(entry.topics).size !== entry.topics.length ||
        entry.topics.some(topic => !topicIds.includes(topic)) ||
        !Object.hasOwn(publicationKinds, entry.kind) ||
        entry.status !== 'published' ||
        !/^#(?:[a-z][a-z0-9-]*)(?:[/?][^\s<>]*)?$/.test(entry.href) ||
        typeof entry.title !== 'string' || entry.title.trim().length === 0 || entry.title.length > 180 ||
        typeof entry.summary !== 'string' || entry.summary.trim().length === 0 || entry.summary.length > 500 ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(entry.publishedAt) ||
        !Number.isFinite(Date.parse(entry.publishedAt)) ||
        new Date(entry.publishedAt).toISOString() !== entry.publishedAt) {
      throw new Error('Ungültiger Veröffentlichungseintrag: '+entry.id);
    }
    const identity = publicationKey(entry);
    if (identities.has(identity)) throw new Error('Doppelte Veröffentlichungskennung: '+identity);
    identities.add(identity);
  }
  return entries;
}

export function publicationKey(entry) {
  return `${entry.id}:${entry.version}`;
}

export function canSaveNotificationSelection(expected, actual, explicitConsent) {
  if (!actual) return !expected && explicitConsent === true;
  if (!expected || expected.mode !== actual.mode || expected.since !== actual.since) return false;
  const topics = Object.entries(expected.topicSince);
  return topics.length === Object.keys(actual.topicSince).length &&
    topics.every(([topic, since]) => Object.hasOwn(actual.topicSince, topic) && actual.topicSince[topic] === since);
}

export function subscriptionDates(mode, topics, previous, now) {
  const sameMode = previous?.mode === mode;
  const since = sameMode ? previous.since : now;
  const topicSince = Object.fromEntries(topics.map(topic => [
    topic,
    sameMode && Object.hasOwn(previous.topicSince, topic) ? previous.topicSince[topic] : now
  ]));
  return {mode, since, topicSince};
}

export function personalNotifications(entries, preferences, now = Date.now()) {
  if (!preferences || preferences.mode === 'off') return [];
  return entries.flatMap(entry => {
    const published = Date.parse(entry.publishedAt);
    const key = publicationKey(entry);
    const status = preferences.status[key] ?? 'unread';
    if (entry.status !== 'published' || published > now || published < now - retentionMs || status === 'removed') return [];
    const topics = entry.topics.filter(topic => {
      const since = preferences.mode === 'all' ? preferences.since : preferences.topicSince[topic];
      return Number.isFinite(since) && published > since;
    });
    return topics.length ? [{...entry, topics, key, status}] : [];
  }).sort((a,b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function currentNotificationStates(entries, status, now = Date.now()) {
  const retained = new Set(entries.filter(entry => Date.parse(entry.publishedAt) >= now - retentionMs).map(publicationKey));
  return Object.fromEntries(Object.entries(status).filter(([key]) => retained.has(key)));
}

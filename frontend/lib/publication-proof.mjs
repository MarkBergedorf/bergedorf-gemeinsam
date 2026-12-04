import {createHash} from 'node:crypto';
import {publicationKey, validatePublications} from './notifications.mjs';

export const publicSite = 'https://markbergedorf.github.io/bergedorf-gemeinsam/';
export const normalizeVisibleText = value => String(value).normalize('NFC').replace(/\s+/gu, ' ').trim();

export async function assertPublishedAsset(base, record, readAsset) {
  if (!record || !Number.isSafeInteger(record.bytes) || !/^[a-f0-9]{64}$/.test(record.sha256) ||
      !/^(?:index\.html|assets\/[A-Za-z0-9_.-]+\.js)$/.test(record.path)) {
    throw new Error('Ungültiger Eintrag im Integritätsmanifest.');
  }
  const bytes = await readAsset(new URL(record.path, base));
  if (bytes.length !== record.bytes || createHash('sha256').update(bytes).digest('hex') !== record.sha256) {
    throw new Error('Die öffentliche Fassung stimmt nicht mit dem Integritätsmanifest überein.');
  }
  return bytes;
}

export async function verifyPublicationCandidates({candidates, previous, topicIds, manifest, readAsset, readContent, now = new Date()}) {
  validatePublications(previous, topicIds);
  if (!candidates.length) return previous;
  const publishedAt = now.toISOString();
  const proposed = candidates.map(({proofText, id, version, topics, kind, title, summary, href}) => ({
    id, version, topics, kind, title, summary, href, status:'published', publishedAt
  }));
  validatePublications([...previous, ...proposed], topicIds);
  for (const [index, entry] of proposed.entries()) {
    const candidate = candidates[index];
    const expected = normalizeVisibleText(candidate.proofText ?? '');
    if (expected.length < 24 || expected.length > 240) throw new Error('Ungültiger sichtbarer Textnachweis für '+publicationKey(entry));
    const maximum = Math.max(0, ...previous.filter(record => record.id === entry.id).map(record => record.version));
    if (entry.version <= maximum) throw new Error('Veraltete Version für '+publicationKey(entry));
  }
  const source = await assertPublishedAsset(publicSite, manifest.assets.find(record => record.path === 'index.html'), readAsset);
  const script = source.toString('utf8').match(/<script\b[^>]*\bsrc="([^"]+\.js)"/u);
  const scriptUrl = script && new URL(script[1],publicSite);
  if (!scriptUrl || !scriptUrl.href.startsWith(publicSite)) {
    throw new Error('Das öffentliche HTML verweist nicht auf ein Bundle der Bürgerplattform.');
  }
  const scriptPath = scriptUrl.href.slice(publicSite.length);
  const mainScript = manifest.assets.find(record => record.path === scriptPath);
  await assertPublishedAsset(publicSite, mainScript, readAsset);
  for (const [index, entry] of proposed.entries()) {
    const expected = normalizeVisibleText(candidates[index].proofText);
    const content = normalizeVisibleText(await readContent(new URL(entry.href, publicSite), expected));
    if (!content.includes(expected)) {
      throw new Error('Öffentlicher Inhaltsnachweis fehlt für '+publicationKey(entry));
    }
  }
  // Reject a new deployment or rollback during candidate verification.
  await assertPublishedAsset(publicSite, manifest.assets.find(record => record.path === 'index.html'), readAsset);
  return [...previous, ...proposed];
}

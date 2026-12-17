import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {historicalMedia, historicalGalleryVariants, publishableGalleryVariants} from '../lib/loneliness-local.mjs';

const allowed = ['B006','B007','B020','B021','B022','B031','B035b','B085'];
const pathOf = url => url.replace('/bergedorf-gemeinsam/', '');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

test('Genau acht fotografische Freigaben werden in beiden Größen ausgeliefert', () => {
  const variants = historicalMedia.flatMap(publishableGalleryVariants);
  const knownAssets = variants.flatMap(variant => [variant.publicFile, variant.thumbnail].map(pathOf)).sort();
  const manifest = JSON.parse(readFileSync('../asset-integrity.json','utf8')).assets;
  assert.deepEqual(variants.map(variant => variant.number).sort(), allowed);
  for (const root of ['..','public']) {
    assert.deepEqual(readdirSync(root+'/assets/historical').sort(), knownAssets.map(path=>path.split('/').at(-1)).sort());
  }
  for (const path of knownAssets) {
    const bytes = readFileSync('public/'+path);
    assert.deepEqual(bytes, readFileSync('../'+path));
    assert.equal(manifest.find(asset=>asset.path===path).sha256, sha256(bytes));
  }
  for (const variant of variants) {
    assert.equal(variant.provenance.creator, 'Ronald Hartmann');
    assert.match(variant.provenance.individualPermissionEvidence, /11\. November 2026/);
  }
});

test('B035b erhält nur den unteren Ausschnitt; sämtliche blockierten Altpfade fehlen', () => {
  const composite = historicalMedia.find(item=>item.id==='B035');
  assert.deepEqual(historicalGalleryVariants(composite).map(variant=>variant.number), ['B035a','B035b']);
  const [cut] = publishableGalleryVariants(composite);
  assert.equal(cut.number, 'B035b');
  assert.notEqual(cut.publicFile, composite.publicFile);
  const allowedPaths = new Set(historicalMedia.flatMap(publishableGalleryVariants).flatMap(v=>[v.publicFile,v.thumbnail]));
  for (const variant of historicalMedia.flatMap(item=>item.variants)) {
    for (const path of [variant.publicFile, variant.thumbnail]) {
      if (!allowedPaths.has(path)) assert.ok(!existsSync('../'+pathOf(path)), path);
    }
  }
});

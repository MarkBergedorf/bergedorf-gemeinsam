import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {verifyPublicationCandidates} from '../lib/publication-proof.mjs';

const html = Buffer.from('<script src="/bergedorf-gemeinsam/assets/main.js"></script>');
const js = Buffer.from('/* veröffentlichtes Bundle */');
const record = (path, body) => ({path, bytes:body.length, sha256:createHash('sha256').update(body).digest('hex')});
const manifest = {assets:[record('index.html',html),record('assets/main.js',js)]};
const candidate = {
  id:'geschichte-fotos',version:1,topics:['geschichte'],kind:'new',title:'Historische Fotos',
  summary:'Fotos aus Bergedorf wurden ergänzt.',href:'#geschichte',proofText:'Historische Fotos aus dem Stadtteilarchiv'
};
const now = new Date('2026-12-04T13:30:00.000Z');
const params = {
  candidates:[candidate],previous:[],manifest,topicIds:['geschichte'],now,
  readAsset: async url => url.pathname.endsWith('.html') ? html : js,
  readContent: async url => {
    assert.equal(url.hash,'#geschichte');
    return 'Übersicht\nHistorische Fotos  aus dem Stadtteilarchiv';
  }
};

test('Nur bytegeprüfte und sichtbare Inhalte werden für das Register vorgeschlagen', async () => {
  const result = await verifyPublicationCandidates(params);
  assert.deepEqual(result,[{
    id:'geschichte-fotos',version:1,topics:['geschichte'],kind:'new',title:'Historische Fotos',
    summary:'Fotos aus Bergedorf wurden ergänzt.',href:'#geschichte',status:'published',publishedAt:now.toISOString()
  }]);
  await assert.rejects(verifyPublicationCandidates({...params,readContent:async ()=>'Startseite'}),/Inhaltsnachweis fehlt/);
  await assert.rejects(verifyPublicationCandidates({...params,readAsset:async () => Buffer.from('altes Deployment')}),/Integritätsmanifest/);
  await assert.rejects(verifyPublicationCandidates({...params,previous:result}),/Doppelte/);
});

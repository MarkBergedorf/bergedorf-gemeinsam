import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalDirectoryEntries} from '../lib/historical-directory.mjs';
import {historicalArticlePresentation} from '../lib/historical-article-presentation.mjs';

test('Historische Darstellung erhält sämtliche Phasenquellen und ordnet Nr. 105 chronologisch',()=>{
 for(const entry of historicalDirectoryEntries){
  const view=historicalArticlePresentation(entry);
  assert.deepEqual(new Set(view.phases.flatMap(phase=>phase.sources)),
    new Set(entry.phases.flatMap(phase=>phase.sources)),entry.id);
 }
 const entry=historicalDirectoryEntries.find(entry=>entry.id==='eldorado');
 const view=historicalArticlePresentation(entry);
 assert.deepEqual(view.phases.map(phase=>phase.name),[
  'Post, Luftpost und Café Kabuff','Übernahme durch T. Corleis','Eldorado und spätere Übernahme',
  'Spätere Wohnnutzung des Gebäudes','Abgleich der erinnerten Anschrift',
 ]);
 assert.equal(entry.phases.length,9);
 assert.equal(view.questions.length,4);
});

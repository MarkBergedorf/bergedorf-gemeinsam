import assert from 'node:assert/strict';
import test from 'node:test';
import state from '../pages/public-state.json' with {type:'json'};
import {editorialShareCatalog} from '../lib/editorial-sharing.mjs';
import {editorialBuildEntries} from '../scripts/editorial-coverage.mjs';

test('Private und moderierte Bürgerbeiträge verändern keinen redaktionellen Export',()=>{
  const draft={title:'Nicht öffentlicher Testentwurf',description:'Vertraulicher Testwert'};
  const published={title:'Moderierter Testbeitrag',description:'Öffentlicher Bürgertext',catalogRef:'schloss'};
  const withContributions={...state,documents:[
    {id:'private-test',kind:'geschichte',draft,published:null},
    {id:'public-test',kind:'organisation',draft:published,published},
  ]};
  assert.deepEqual(editorialShareCatalog(withContributions),editorialShareCatalog(state));
  assert.deepEqual(editorialBuildEntries(withContributions),editorialBuildEntries(state));
});

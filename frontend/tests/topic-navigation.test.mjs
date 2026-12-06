import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {topicMenus,pensionTopics} from '../lib/topic-navigation.mjs';
import {parseRoute} from '../lib/navigation.mjs';
import {rentTopics} from '../lib/rent-guide.mjs';
import {withoutTopicNavigation} from './fixtures/topic-navigation.mjs';

test('jedes Hauptthema hat auflösbare und eindeutige Unterseiten',()=>{
 assert.equal(Object.keys(topicMenus).length,13);
 const all=Object.values(topicMenus).flat();
 assert.equal(new Set(all.map(({href})=>href)).size,all.length);
 for(const {href,label} of all){
  assert.ok(label.trim());
  assert.ok(Object.hasOwn(topicMenus,parseRoute(href).page),href);
 }
 for(const [id] of pensionTopics)assert.ok(topicMenus.rente.some(link=>link.href==='#rente/'+id));
 for(const {id} of rentTopics)assert.ok(topicMenus.mietkosten.some(link=>link.href==='#mietkosten/thema/'+id));
});

test('Umbau der Rahmenansichten lässt die übrigen Bestandsbytes unverändert',()=>{
 const baseline='9539c56872be888cd967340b5e5bf9ca90daca3e';
 for(const file of ['app/platform.tsx','app/news.tsx','app/directory.tsx']){
  const before=execFileSync('git',['show',baseline+':frontend/'+file]);
  const after=withoutTopicNavigation(file,readFileSync(file));
  assert.deepEqual(after,before,file);
 }
});

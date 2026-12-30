import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {navigationTabRows} from '../lib/navigation-tab-layout.mjs';

test('Rotated rows fit the available viewport and preserve the tab order',()=>{
 const widths=[62,48,70,69,82,84,102,120,48,61];
 for(const viewport of [390,512,768,1024,1280,1440,1920]){
  const layout=navigationTabRows(widths,viewport-24);
  assert.deepEqual(layout.rows.flatMap(row=>row.indices),widths.map((_,index)=>index));
  assert.ok(layout.rows.every(row=>row.width<=viewport-24));
  assert.ok(layout.tabHeight>=44);
  assert.equal(layout.rows.length===1,viewport>=1280);
 }
});

test('The overflow is controlled by one disclosure button in document flow',async()=>{
 const component=await readFile(new URL('../app/site-header.tsx',import.meta.url),'utf8');
 const css=await readFile(new URL('../app/navigation-rows.css',import.meta.url),'utf8');
 assert.ok(component.includes("showMore?'Weniger Reiter':'Weitere Reiter'"));
 assert.ok(component.includes('aria-controls={navigationId} aria-expanded={showMore}'));
 assert.ok(component.includes('className="navigation-overflow" hidden={!showMore}'));
 assert.ok(component.includes('observer.observe(header)'));
 assert.match(css,/justify-content:center/);
 assert.match(css,/transform:rotate\(-30deg\)/);
});

test('mobile auth is available beside Alle Beiträge while the topic menu is closed',async()=>{
 const component=await readFile(new URL('../app/site-header.tsx',import.meta.url),'utf8');
 const css=await readFile(new URL('../app/globals.css',import.meta.url),'utf8');
 assert.ok(component.includes('className="mobile-header-auth"'));
 assert.ok(component.indexOf("districtId==='bergedorf'?'Alle Beiträge':'Beiträge im Bezirk'</a>")<component.indexOf('className="mobile-header-auth"'));
 assert.ok(!component.includes('mobile-auth-links'));
 assert.ok(component.includes('<a href="#konto">Mein Konto</a>'));
 assert.match(css,/@media\(max-width:1023px\)[\s\S]*\.site-header \.header-actions>\.mobile-header-auth\{display:flex/);
 assert.match(css,/mobile-header-auth>a,.site-header \.mobile-header-auth>button\{[^}]*min-height:44px/);
});

test('global history arrows stay in the app header and have accessible 44px targets',async()=>{
 const component=await readFile(new URL('../app/site-header.tsx',import.meta.url),'utf8');
 const css=await readFile(new URL('../app/globals.css',import.meta.url),'utf8');
 assert.ok(component.includes('className="history-nav" role="group" aria-label="Seitenverlauf"'));
 assert.ok(component.includes('aria-label="Zur vorherigen Seite"'));
 assert.ok(component.includes('aria-label="Zur nächsten Seite"'));
 assert.ok(component.includes('disabled={!historyNavigation.canGoBack}'));
 assert.ok(component.includes('disabled={!historyNavigation.canGoForward}'));
 assert.ok(component.includes('useBrowserHistory()'));
 assert.match(css,/\.site-header \.history-nav button\{[^}]*width:44px;min-width:44px;min-height:44px/);
 assert.ok(css.includes('.site-header .history-nav button{width:48px;min-width:48px;min-height:48px}'));
});

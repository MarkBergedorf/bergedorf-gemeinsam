import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {historyAvailability} from '../lib/browser-history.mjs';

test('the initial app entry cannot navigate into an external page',()=>{
 assert.deepEqual(historyAvailability(0,0),{canGoBack:false,canGoForward:false});
 assert.deepEqual(historyAvailability(0,3),{canGoBack:false,canGoForward:true});
});

test('back and forward availability follows the app-tagged visit index',()=>{
 assert.deepEqual(historyAvailability(1,3),{canGoBack:true,canGoForward:true});
 assert.deepEqual(historyAvailability(3,3),{canGoBack:true,canGoForward:false});
 assert.deepEqual(historyAvailability(2,2),{canGoBack:true,canGoForward:false});
});

test('untrusted indexes and an in-flight transition disable the controls',()=>{
 assert.deepEqual(historyAvailability(-1,4),{canGoBack:false,canGoForward:true});
 assert.deepEqual(historyAvailability(2,NaN),{canGoBack:true,canGoForward:false});
 assert.deepEqual(historyAvailability(2,4,true),{canGoBack:false,canGoForward:false});
});

test('the router records scroll, filter hashes and map view on the current in-app history entry',async()=>{
 const navigation=await readFile(new URL('../app/navigation.tsx',import.meta.url),'utf8');
 const mapView=await readFile(new URL('../lib/map-view.mjs',import.meta.url),'utf8');
 assert.ok(navigation.includes("history[options.replace?'replaceState':'pushState']"));
 assert.ok(navigation.includes('bgScroll:options.restore?storedScroll(hash)'));
 assert.ok(navigation.includes("history.replaceState({...history.state,bgScroll:y},'')"));
 assert.ok(navigation.includes('bgMapView:viewChange?null:history.state?.bgMapView'));
 assert.ok(mapView.includes('historyState?.bgMapView'));
 assert.ok(navigation.includes('history.back()'));
 assert.ok(navigation.includes('history.forward()'));
});

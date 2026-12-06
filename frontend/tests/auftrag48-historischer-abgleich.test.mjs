import test from 'node:test';
import assert from 'node:assert/strict';
import {historicalPlaceById,historicalSources} from '../lib/loneliness-local.mjs';

test('Nr. 026 verlinkt den Abendblatt-Quelleneintrag mit den Grenzen des Belegs',()=>{
 const place=historicalPlaceById('die-13');
 assert.ok(place.sources.includes('abendblatt13'));
 assert.ok(place.phases[0].sources.includes('abendblatt13'));
 assert.match(place.phases[0].statement,/38 Jahre Betriebsdauer/);
 assert.match(place.phases[0].statement,/30\. April 2013 bleibt berichtetes/);
 assert.equal(historicalSources.abendblatt13.verificationStatus,'fulltext_unavailable');
});

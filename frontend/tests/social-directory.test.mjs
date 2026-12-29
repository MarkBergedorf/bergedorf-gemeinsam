import test from 'node:test';
import assert from 'node:assert/strict';
import {socialOffers,socialFacilities,filterSocialOffers} from '../lib/social-directory.mjs';
import {transitDirections} from '../lib/transit-links.mjs';

test('Social directory links unique offers to sourced public facilities',()=>{
 assert.equal(new Set(socialFacilities.map(entry=>entry.id)).size,socialFacilities.length);
 assert.equal(new Set(socialOffers.map(entry=>entry.id)).size,socialOffers.length);
 for(const offer of socialOffers)assert.ok(socialFacilities.some(entry=>entry.id===offer.facilityId));
 for(const facility of socialFacilities){
  assert.equal(new URL(facility.source).protocol,'https:');
  if(facility.positionUrl){
   assert.match(facility.positionUrl,/^https:\/\/www\.openstreetmap\.org\/(node|way)\//u);
   assert.ok(Number.isFinite(facility.lat)&&Number.isFinite(facility.lon));
  }else assert.ok(facility.lat===undefined&&facility.lon===undefined);
 }
});

test('Social directory combines filters and preserves unknown costs',()=>{
 assert.deepEqual(filterSocialOffers({category:'Beratung',district:'Bergedorf',cost:'Kostenlos',query:'pflege angehörige'}).map(offer=>offer.id),['pflegeberatung']);
 assert.equal(filterSocialOffers({district:'Lohbrügge',cost:'Kostenlos'}).length,0);
 assert.equal(filterSocialOffers({district:'Lohbrügge',cost:'Unbekannt',category:'Psychosoziale Gesundheit'}).length,1);
});

test('Transit links encode the destination and transmit no origin',()=>{
 assert.equal(transitDirections('   '),null);
 const url=new URL(transitDirections('Weg 5 & Hof, Hamburg'));
 assert.equal(url.origin,'https://www.google.com');
 assert.equal(url.searchParams.get('api'),'1');
 assert.equal(url.searchParams.get('travelmode'),'transit');
 assert.equal(url.searchParams.get('destination'),'Weg 5 & Hof, Hamburg');
 assert.equal(url.searchParams.has('origin'),false);
});

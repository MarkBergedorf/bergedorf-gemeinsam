import test from 'node:test';
import assert from 'node:assert/strict';
import {berlinMarketDate,filterWeeklyMarkets,marketHoursOn,upcomingMarketExceptions,weeklyMarkets} from '../lib/week-markets.mjs';
import {resolveTourismPage,tourismItemHref,tourismCategoryItems} from '../lib/tourism-navigation.mjs';
import {tourismItems,tourismMapKinds} from '../lib/tourism-data.mjs';

const [vinhagen,lohbruegge,bio,werner,fleet,edith]=weeklyMarkets;

test('all six market links resolve independently and only those sites appear in the market category',()=>{
  assert.deepEqual(tourismCategoryItems(tourismItems,'wochenmaerkte'),weeklyMarkets);
  assert.equal(new Set(weeklyMarkets.map(({lat,lon})=>lat+','+lon)).size,6);
  for(const item of weeklyMarkets){
    assert.equal(resolveTourismPage('wochenmaerkte',item.id).item,item);
    assert.equal(tourismItemHref(item.id),'#tourismus/wochenmaerkte/'+item.id);
    assert.ok(tourismMapKinds(item).includes('weekly-markets'));
  }
});

test('Berlin day, regular schedule and market filters use a shared calendar',()=>{
  assert.equal(berlinMarketDate(new Date('2026-12-23T23:15:00Z')),'2026-12-24');
  assert.deepEqual(filterWeeklyMarkets(weeklyMarkets,{date:'2026-12-10',today:true}),[bio,werner]);
  assert.deepEqual(filterWeeklyMarkets(weeklyMarkets,{date:'2026-12-10',place:'Bergedorf',type:'organic',weekday:'4'}),[bio]);
  assert.deepEqual(filterWeeklyMarkets(weeklyMarkets,{date:'2026-12-10',today:true,weekday:'5'}),[]);
  assert.deepEqual(filterWeeklyMarkets(weeklyMarkets,{place:'Neuallermöhe',date:'2026-12-07'}),[fleet,edith]);
  assert.equal(marketHoursOn(edith,'2026-12-11'),null);
});

test('holiday replacements, cancellations, unconfirmed dates and expiry',()=>{
  for(const [shifted,cancelled] of [['2026-12-24','2026-12-25'],['2026-12-31','2027-01-01']]){
    assert.deepEqual(filterWeeklyMarkets(weeklyMarkets,{date:shifted,today:true}),[vinhagen,werner]);
    assert.deepEqual(marketHoursOn(vinhagen,shifted),['08:00','12:00']);
    assert.equal(marketHoursOn(vinhagen,cancelled),null);
    assert.equal(marketHoursOn(bio,shifted),null);
  }
  assert.deepEqual(filterWeeklyMarkets(weeklyMarkets,{date:'2026-12-23',weekday:'6'}),[]);
  assert.deepEqual(filterWeeklyMarkets(weeklyMarkets,{date:'2027-01-02',today:true}),[lohbruegge,fleet]);
  assert.ok(weeklyMarkets.every(market=>upcomingMarketExceptions(market,'2027-01-02').length===0));
});

test('Nettelnburg wird als Wochenmarkt geführt, veröffentlichte Zeiten bleiben unbestätigt',()=>{
 assert.equal(edith.name,'Wochenmarkt Nettelnburg – Edith-Stein-Platz');
 assert.equal(edith.address,'Edith-Stein-Platz 1, 21035 Hamburg');
 assert.deepEqual([edith.lat,edith.lon],[53.48688,10.18081]);
 assert.equal(edith.marketInfo.type,'weekly');
 assert.deepEqual(edith.marketInfo.publishedHours,['12:00','18:00']);
 assert.ok(filterWeeklyMarkets(weeklyMarkets,{weekday:'5',date:'2026-12-11'}).includes(edith));
 assert.ok(!filterWeeklyMarkets(weeklyMarkets,{today:true,date:'2026-12-11'}).includes(edith));
 assert.equal(marketHoursOn(edith,'2026-12-11'),null);
});

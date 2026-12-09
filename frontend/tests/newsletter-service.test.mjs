import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {newsletterPrivacyUrl} from '../lib/newsletter.mjs';
import {createNewsletterService} from '../server/newsletter-service.mjs';

const project = {uid:'test-user',email:'synthetic@example.test',emailVerified:true,consent:true,frequency:'immediate',topics:['rente']};
const start = Date.parse('2026-03-29T21:40:00Z');
const publication = (id, published) => ({
  id, version:1, title:'Neue Beiträge', summary:'Öffentliche Ergänzung', kind:'new', href:'#rente',
  topics:['rente'], publishedAt:new Date(published).toISOString(), status:'published'
});
const tokenFrom = value => new URL(value.match(/https?:\/\/[^\s]+/u)[0]).searchParams.get('token');

test('Simulation prüft Einwilligung, Tokenbindung, Nachrichtenlimit, Dubletten und Widerruf', async () => {
  let time = start;
  const messages = [];
  const service = createNewsletterService({
    database:':memory:', tokenKey:randomBytes(32), publicUrl:'http://localhost/', dailyLimit:2,
    topicLabels:new Map([['rente','Rente']]), operator:'Bergedorf gemeinsam', now:()=>time, enabled:true,
    provider:{send:async message => {messages.push(message);return {accepted:true};}}
  });
  try {
    assert.throws(()=>service.addSubscription({...project,consent:false}),/Anmeldung/);
    service.addSubscription(project);
    service.addSubscription(project);
    assert.equal(service.enqueue([publication('vorher',time)]),0);
    assert.equal(await service.dispatch(),'accepted');
    assert.equal(await service.dispatch(),'empty');
    assert.ok(messages[0].text.includes(newsletterPrivacyUrl));
    const confirmation = tokenFrom(messages[0].text);
    assert.equal(service.changeConsent('unsubscribe',confirmation),false);
    assert.equal(service.changeConsent('confirm',confirmation),true);
    assert.equal(service.changeConsent('confirm',confirmation),false);
    time += 1000;
    const first = publication('neu',time);
    assert.equal(service.enqueue([first,first]),1);
    assert.equal(service.enqueue([first]),0);
    assert.equal(await service.dispatch(),'accepted');
    assert.match(messages[1].html,/persönliche|Persönliche/);
    const unsubscribe = new URL(messages[1].text.match(/https?:\/\/localhost\/unsubscribe\?\S+/)[0]).searchParams.get('token');
    const second = publication('danach',time);
    assert.equal(service.enqueue([second]),1);
    assert.equal(await service.dispatch(),'quota');
    time += 60*60000; // Berlin has changed to the following calendar day.
    assert.equal(service.operatorSummary().used,0);
    service.setEnabled(false);
    assert.equal(await service.dispatch(),'disabled');
    assert.equal(service.changeConsent('unsubscribe',unsubscribe),true);
    assert.equal(service.changeConsent('unsubscribe',unsubscribe),false);
    service.setEnabled(true);
    assert.equal(await service.dispatch(),'empty');
    assert.equal(messages.length,2);
    assert.equal(service.operatorSummary().subscriptions[0].state,'revoked');
  } finally { service.close(); }
});

test('Versand mit unklarem Provider-Ausgang wird nicht automatisch wiederholt', async () => {
  let attempts=0;
  const service=createNewsletterService({
    database:':memory:',tokenKey:randomBytes(32),publicUrl:'http://localhost/',
    topicLabels:new Map([['rente','Rente']]),enabled:true,provider:{send:async()=>{attempts++;throw new Error('timeout');}}
  });
  try {
    service.addSubscription(project);
    assert.equal(await service.dispatch(),'unknown');
    assert.equal(await service.dispatch(),'empty');
    assert.equal(attempts,1);
    assert.equal(service.operatorSummary().used,1);
  } finally { service.close(); }
});

test('HTTP-Einwilligung verlangt eine POST-Bestätigung und schützt die Betreiberstatistik',async () => {
  const {createServer}=await import('node:http');
  const {createNewsletterHttpHandler}=await import('../server/newsletter-http.mjs');
  const messages=[];
  let handler;
  const server=createServer((request,response)=>handler(request,response));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://localhost:${server.address().port}/`;
  const service=createNewsletterService({database:':memory:',tokenKey:randomBytes(32),publicUrl:base,
    topicLabels:new Map([['rente','Rente']]),enabled:true,provider:{send:async value=>{messages.push(value);return {accepted:true};}}});
  handler=createNewsletterHttpHandler(service,{baseUrl:base,verifyIdentity:async token=>{
    if (!['reader','operator'].includes(token)) return null;
    return {uid:project.uid,email:project.email,email_verified:true,newsletterOperator:token==='operator'};
  }});
  try {
    assert.equal((await fetch(new URL('operator',base))).status,401);
    assert.equal((await fetch(new URL('operator',base),{headers:{authorization:'Bearer reader'}})).status,403);
    const settings=await fetch(new URL('settings',base),{method:'POST',
      headers:{authorization:'Bearer reader','content-type':'application/json'},
      body:JSON.stringify({email:'spoof@example.test',consent:true,topics:['rente'],frequency:'weekly'})});
    assert.equal(settings.status,202);
    await service.dispatch();
    assert.equal(messages[0].to,project.email);
    const action=new URL(messages[0].text.match(/http:\/\/localhost[^\s]+/u)[0]);
    const preview=await fetch(action);
    assert.match(await preview.text(),/method="post"/);
    assert.equal(service.operatorSummary().subscriptions[0].state,'pending');
    const confirmed=await fetch(new URL('confirm',base),{method:'POST',body:action.searchParams});
    assert.equal(confirmed.status,200);
    const overview=await fetch(new URL('operator',base),{headers:{authorization:'Bearer operator'}});
    const body=await overview.text();
    assert.match(body,/Newsletter-Betrieb/);
    assert.ok(!body.includes(project.email));
  } finally { service.close(); await new Promise(resolve=>server.close(resolve)); }
});

test('Tages-, Wochen- und Monatsausgaben warten auf das Ende des Berliner Zeitraums',async () => {
  for (const [frequency,finished] of [
    ['daily','2026-03-29T22:00:00Z'],
    ['weekly','2026-03-29T22:00:00Z'],
    ['monthly','2026-03-31T22:00:00Z']
  ]) {
    let time=start;
    let message;
    const service=createNewsletterService({database:':memory:',tokenKey:randomBytes(32),publicUrl:'http://localhost/',
      topicLabels:new Map([['rente','Rente']]),enabled:true,now:()=>time,
      provider:{send:async value=>{message=value;return {accepted:true};}}});
    try {
      service.addSubscription({...project,frequency});
      assert.equal(await service.dispatch(),'accepted');
      assert.equal(service.changeConsent('confirm',tokenFrom(message.text)),true);
      time += 1000;
      const item=publication('eintrag',time);
      assert.equal(service.enqueue([item]),0);
      time=Date.parse(finished);
      assert.equal(service.enqueue([item]),1);
      assert.equal(service.deleteSubscription(project.uid),true);
      assert.equal(await service.dispatch(),'empty');
    } finally {service.close();}
  }
});

test('optionale Kontingente begrenzen Kontakte, Einreihung und Versand auch am Monatswechsel',async()=>{
  let time=Date.parse('2026-03-30T09:00:00Z');
  const messages=[];
  const service=createNewsletterService({
    database:':memory:',tokenKey:randomBytes(32),publicUrl:'http://localhost/',
    topicLabels:new Map([['rente','Rente']]),enabled:true,now:()=>time,
    dailyLimit:2,monthlyLimit:2,contactLimit:1,
    provider:{send:async value=>{messages.push(value);return {accepted:true};}}
  });
  try {
    service.addSubscription(project);
    assert.throws(()=>service.addSubscription({...project,uid:'second'}),/Kontaktkontingent/);
    assert.equal(await service.dispatch(),'accepted');
    assert.equal(service.changeConsent('confirm',tokenFrom(messages[0].text)),true);
    time+=1000;
    const first=publication('erste',time);
    const second=publication('zweite',time);
    assert.equal(service.enqueue([first]),1);
    assert.equal(service.enqueue([second]),0);
    assert.equal(await service.dispatch(),'accepted');
    time=Date.parse('2026-03-31T09:00:00Z');
    assert.equal(service.enqueue([second]),0);
    assert.equal(await service.dispatch(),'quota');
    assert.equal(service.operatorSummary().remainingMonth,0);
    time=Date.parse('2026-04-01T09:00:00Z');
    assert.equal(service.enqueue([second]),1);
    assert.equal(await service.dispatch(),'accepted');
    assert.equal(service.operatorSummary().remainingMonth,1);
  } finally { service.close(); }
});

test('Mailjet-Entwurf enthält genau einen Empfänger, direkte Links und beide Abschaltoptionen',async()=>{
  const {mailjetProjectTestRequest,mailjetFreeLimits}=await import('../server/mailjet-preview.mjs');
  const {body}=mailjetProjectTestRequest('sender@example.test');
  assert.equal(body.Messages.length,1);
  const [message]=body.Messages;
  assert.deepEqual(message.To,[{Email:'bergedorf.gemeinsam@outlook.de'}]);
  assert.equal(message.TrackOpens,'disabled');
  assert.equal(message.TrackClicks,'disabled');
  assert.ok(message.TextPart.includes(newsletterPrivacyUrl));
  assert.ok(message.HTMLPart.includes('href="'+newsletterPrivacyUrl+'"'));
  assert.doesNotMatch(message.HTMLPart,/<img|<script|url\(/iu);
  assert.match(message.HTMLPart,/href="https:\/\/markbergedorf.github.io\/bergedorf-gemeinsam\/"/u);
  assert.match(message.TextPart,/https:\/\/markbergedorf.github.io\/bergedorf-gemeinsam\//u);
  assert.deepEqual(mailjetFreeLimits,{dailyLimit:200,monthlyLimit:6000,contactLimit:1000});
  assert.throws(()=>mailjetProjectTestRequest(),/Absenderadresse/);
});

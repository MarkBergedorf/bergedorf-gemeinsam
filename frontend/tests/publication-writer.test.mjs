import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publishVerifiedEntries} from '../server/publication-writer.mjs';

const entry={id:'rente',version:1,topics:['rente'],publishedAt:'2026-12-04T13:00:00.000Z'};
const config={projectId:'bergedorf-gemeinsam',apiKey:'synthetic',email:'synthetic@example.test',password:'synthetic',entries:[entry]};
test('Register schreibt mit einem Firebase-ID-Token genau unter der stabilen Veröffentlichungskennung', async () => {
  let written;
  const fetcher=async (url,options)=>{
    if(url.hostname==='identitytoolkit.googleapis.com') return new Response(JSON.stringify({idToken:'synthetic-token'}));
    if (options.method !== 'POST') {
      assert.match(url.pathname,/rente%3A1$/);
      assert.equal(options.headers,undefined);
      return new Response(JSON.stringify(written));
    }
    assert.equal(url.searchParams.get('documentId'),'rente:1');
    assert.equal(options.headers.authorization,'Bearer synthetic-token');
    written=JSON.parse(options.body);
    assert.deepEqual(written.fields.version,{integerValue:'1'});
    return new Response('{}',{status:200});
  };
  assert.equal(await publishVerifiedEntries({...config,fetcher}),1);
});
test('Wiederholung überschreibt nichts, abweichender Inhalt löst einen Fehler aus', async () => {
  const fetcher=async (url,options)=>{
    if(url.hostname==='identitytoolkit.googleapis.com') return new Response(JSON.stringify({idToken:'synthetic-token'}));
    if(options.method==='POST') return new Response('{}',{status:409});
    return new Response(JSON.stringify({fields:{
      id:{stringValue:'rente'},version:{integerValue:'1'},topics:{arrayValue:{values:[{stringValue:'geschichte'}]}}
    }}));
  };
  await assert.rejects(publishVerifiedEntries({...config,fetcher}),/Abweichender Inhalt/);
});
test('Ein angenommener Schreibzugriff ohne öffentlichen Lesezugriff gilt nicht als bestätigt', async () => {
  const fetcher=async (url,options)=>{
    if(url.hostname==='identitytoolkit.googleapis.com') return new Response(JSON.stringify({idToken:'synthetic-token'}));
    if(options.method==='POST') return new Response('{}',{status:200});
    return new Response('{}',{status:403});
  };
  await assert.rejects(publishVerifiedEntries({...config,fetcher}),/öffentlich nicht nachweisbar/);
});

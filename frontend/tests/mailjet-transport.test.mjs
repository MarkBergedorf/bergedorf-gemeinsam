import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createMailjetTransport,createPausedMailjetNewsletterService} from '../server/mailjet-transport.mjs';

const credentials={apiKey:'example-public',secretKey:'example-private'};
const ok=(sandbox=false)=>Response.json({Messages:[{Status:'success',To:sandbox?[]:[{MessageUUID:'test-id'}]}]});

test('Mailjet sandbox and live test have one fixed recipient, explicit tracking flags and direct links',async()=>{
  for(const sandbox of [true,false]){
    const transport=createMailjetTransport({...credentials,fetchImpl:async(url,request)=>{
      assert.equal(url,'https://api.mailjet.com/v3.1/send');
      assert.equal(request.redirect,'error');
      assert.equal(request.headers.authorization,'Basic '+Buffer.from('example-public:example-private').toString('base64'));
      const {SandboxMode,Messages}=JSON.parse(request.body);
      assert.equal(SandboxMode,sandbox);
      assert.equal(Messages.length,1);
      const [message]=Messages;
      assert.deepEqual(message.To,[{Email:'bergedorf.gemeinsam@outlook.de'}]);
      assert.equal(message.From.Name,'Bergedorf gemeinsam');
      assert.equal(message.TrackOpens,'disabled');
      assert.equal(message.TrackClicks,'disabled');
      assert.doesNotMatch(message.HTMLPart,/<img|utm_|https?:\/\/[^/]*mailjet/iu);
      return ok(sandbox);
    }});
    assert.deepEqual(await transport.testProject({sandbox}),{accepted:true,sandbox});
  }
});

test('Mailjet transport preserves text, HTML and correlation and refuses invalid recipients',async()=>{
  let posts=0;
  const transport=createMailjetTransport({...credentials,fetchImpl:async(_url,request)=>{
    posts++;
    const [message]=JSON.parse(request.body).Messages;
    assert.equal(message.CustomID,'queued-id');
    assert.equal(message.TextPart,'Text');
    assert.equal(message.HTMLPart,'<p>Text</p>');
    return ok();
  }});
  const message={idempotencyKey:'queued-id',subject:'Test',text:'Text',html:'<p>Text</p>'};
  assert.deepEqual(await transport.send({...message,to:'invalid'}),{accepted:false});
  assert.equal((await transport.send({...message,to:'person@example.test'})).accepted,true);
  assert.equal(posts,1);
});

test('Mailjet never reposts rejected or indeterminate requests and emits no provider bodies',async()=>{
  assert.throws(()=>createMailjetTransport({apiKey:'',secretKey:'missing'}),/Zugangsdaten/);
  for(const status of [400,401,403,422,429,503]){
    let posts=0;
    const transport=createMailjetTransport({...credentials,fetchImpl:async()=>{
      posts++;
      return new Response('private response body',{status});
    }});
    if(status===503)await assert.rejects(transport.testProject(),/Status unbekannt/);
    else assert.deepEqual(await transport.testProject(),{accepted:false,httpStatus:status});
    assert.equal(posts,1);
  }
  const rejected=createMailjetTransport({...credentials,fetchImpl:async()=>Response.json({Messages:[{Status:'error'}]})});
  assert.deepEqual(await rejected.testProject(),{accepted:false});
  const offline=createMailjetTransport({...credentials,fetchImpl:async()=>{throw Error('private response body')}});
  await assert.rejects(offline.testProject(),error=>/Status unbekannt/.test(error.message)&&!error.message.includes('private'));
});

test('project Mailjet factory enforces free limits and cannot be enabled through operator settings',async()=>{
  const service=createPausedMailjetNewsletterService({
    database:':memory:',tokenKey:randomBytes(32),publicUrl:'http://localhost/',
    topicLabels:new Map(),enabled:true,dailyLimit:300,
  },{...credentials,fetchImpl:()=>assert.fail('Network must stay disabled')});
  try{
    service.setEnabled(true);
    assert.equal(await service.dispatch(),'disabled');
    const {enabled,dailyLimit,monthlyLimit,contactLimit}=service.operatorSummary();
    assert.deepEqual({enabled,dailyLimit,monthlyLimit,contactLimit},{enabled:false,dailyLimit:200,monthlyLimit:6000,contactLimit:1000});
  }finally{service.close()}
});

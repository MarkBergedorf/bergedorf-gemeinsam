import {mailjetProjectTestRequest,mailjetFreeLimits} from './mailjet-preview.mjs';
import {createNewsletterService} from './newsletter-service.mjs';

const projectMailbox='bergedorf.gemeinsam@outlook.de';
const emailPattern=/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u;

export function createMailjetTransport({apiKey,secretKey,fetchImpl=fetch}){
  if(typeof apiKey!=='string'||typeof secretKey!=='string'||!apiKey||!secretKey||/[\s:]/u.test(apiKey)||/\s/u.test(secretKey)){
    throw Error('Mailjet-Zugangsdaten fehlen oder sind ungültig.');
  }
  const authorization='Basic '+Buffer.from(apiKey+':'+secretKey).toString('base64');

  async function submit(message,sandbox){
    let response,result;
    try{
      response=await fetchImpl('https://api.mailjet.com/v3.1/send',{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
        headers:{authorization,'content-type':'application/json',accept:'application/json'},
        body:JSON.stringify({SandboxMode:sandbox,Messages:[{...message,TrackOpens:'disabled',TrackClicks:'disabled'}]}),
      });
      if([400,401,403,422,429].includes(response.status))return {accepted:false,httpStatus:response.status};
      if(!response.ok)throw Error();
      result=await response.json();
    }catch{
      throw Error('Mailjet-Status unbekannt. Versand nicht erneut auslösen, bevor der Vorgang abgeglichen wurde.');
    }
    const submission=Array.isArray(result?.Messages)?result.Messages[0]:undefined;
    if(result?.Messages?.length===1&&submission?.Status==='error')return {accepted:false};
    if(result?.Messages?.length!==1||submission?.Status!=='success'||(!sandbox&&!submission.To?.[0]?.MessageUUID)){
      throw Error('Keine eindeutige Mailjet-Annahme. Versandstatus vor einer Wiederholung abgleichen.');
    }
    return {accepted:true,sandbox};
  }

  return {
    send({idempotencyKey,to,subject,text,html}){
      if(!emailPattern.test(to??'')||!idempotencyKey||!subject||(!text&&!html))return Promise.resolve({accepted:false});
      return submit({
        From:{Email:projectMailbox,Name:'Bergedorf gemeinsam'},To:[{Email:to}],
        Subject:subject,CustomID:idempotencyKey,
        ...(text?{TextPart:text}:{}),...(html?{HTMLPart:html}:{}),
      },false);
    },
    testProject({sandbox=true}={}){
      return submit(mailjetProjectTestRequest(projectMailbox).body.Messages[0],sandbox);
    },
  };
}

export function createPausedMailjetNewsletterService(options,credentials){
  return createNewsletterService({...options,...mailjetFreeLimits,provider:createMailjetTransport(credentials),enabled:false});
}

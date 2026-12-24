import {createMailjetTransport} from '../server/mailjet-transport.mjs';

const mode=process.env.MAILJET_TEST_MODE;
if(!['sandbox','project-mailbox'].includes(mode))throw Error('Testmodus fehlt.');
if(mode==='project-mailbox'&&process.env.MAILJET_TEST_ACCOUNT_READY!=='true'){
  throw Error('Verfügbarkeit und freies Versandkontingent müssen im Konto bestätigt sein.');
}

const transport=createMailjetTransport({
  apiKey:process.env.MAILJET_API_KEY,
  secretKey:process.env.MAILJET_API_SECRET,
});
const result=await transport.testProject({sandbox:mode==='sandbox'});
if(!result.accepted)throw Error('Mailjet hat die Anfrage abgelehnt'+(result.httpStatus?' (HTTP '+result.httpStatus+')':'.'));
console.log(result.sandbox?'Mailjet-Sandbox hat die Anfrage validiert.':'Mailjet hat die Testmail angenommen. Postfacheingang und Quelldaten separat prüfen.');

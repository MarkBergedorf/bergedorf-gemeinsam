const actionPaths = new Map([['/confirm','confirm'],['/unsubscribe','unsubscribe']]);

function escape(value) {
  return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
}
function html(response, status, title, body) {
  response.writeHead(status,{
    'content-type':'text/html; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer',
    'content-security-policy':"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    'x-content-type-options':'nosniff'
  });
  response.end(`<!doctype html><html lang="de"><meta charset="utf-8"><title>${escape(title)}</title><main><h1>${escape(title)}</h1>${body}</main></html>`);
}
function json(response,status,value) {
  response.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
  response.end(JSON.stringify(value));
}
async function requestBody(request) {
  const buffers = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 8192) throw Error('Zu große Anfrage.');
    buffers.push(chunk);
  }
  return Buffer.concat(buffers).toString('utf8');
}
const counts = (rows, label) => rows.map(row=>`<li>${escape(label(row))} – ${row.count}</li>`).join('');

export function createNewsletterHttpHandler(service,{baseUrl,verifyIdentity}) {
  const origin=new URL(baseUrl).origin;
  return async (request,response) => {
    try {
      const current=new URL(request.url,origin);
      const action=actionPaths.get(current.pathname);
      if (action) {
        const label=action==='confirm'?'Newsletter-Anmeldung bestätigen':'Newsletter abbestellen';
        if (request.method==='GET') {
          const token=current.searchParams.get('token') ?? '';
          return html(response,200,label,`<form method="post" action="${current.pathname}"><input type="hidden" name="token" value="${escape(token)}"><button>${label}</button></form>`);
        }
        if (request.method==='POST' && (!request.headers.origin || request.headers.origin===origin)) {
          const token=new URLSearchParams(await requestBody(request)).get('token');
          const changed=service.changeConsent(action,token);
          return html(response,changed?200:410,label,`<p>${changed?'Deine Auswahl wurde gespeichert.':'Dieser Link ist ungültig oder wurde bereits verwendet.'}</p>`);
        }
        return json(response,405,{error:'Unzulässige Methode'});
      }
      if (!['/settings','/operator'].includes(current.pathname)) return json(response,404,{error:'Pfad nicht gefunden'});
      const authorization=request.headers.authorization ?? '';
      if (!authorization.startsWith('Bearer ')) return json(response,401,{error:'Anmeldung erforderlich'});
      const identity=await verifyIdentity(authorization.slice(7));
      if (!identity?.uid || identity.email_verified!==true) return json(response,401,{error:'Bestätigte Anmeldung erforderlich'});
      if (current.pathname==='/settings') {
        if (request.method!=='POST' || request.headers['content-type']!=='application/json') return json(response,405,{error:'Unzulässige Methode'});
        const input=JSON.parse(await requestBody(request));
        service.addSubscription({uid:identity.uid,email:identity.email,emailVerified:true,consent:input.consent,frequency:input.frequency,topics:input.topics});
        return json(response,202,{status:'Einstellungen übernommen'});
      }
      if (identity.newsletterOperator!==true) return json(response,403,{error:'Betreiberberechtigung erforderlich'});
      if (request.method==='POST' && request.headers['content-type']==='application/json') {
        const input=JSON.parse(await requestBody(request));
        if (typeof input.enabled!=='boolean') return json(response,400,{error:'Versandstatus erforderlich'});
        service.setEnabled(input.enabled);
        return json(response,200,{enabled:service.operatorSummary().enabled});
      }
      if (request.method!=='GET') return json(response,405,{error:'Unzulässige Methode'});
      const stats=service.operatorSummary();
      if (request.headers.accept?.includes('application/json')) return json(response,200,stats);
      return html(response,200,'Newsletter-Betrieb',`
      <dl><dt>Versand</dt><dd>${stats.enabled?'aktiv':'pausiert'}</dd>
      <dt>Heutiges Versandkontingent (${escape(stats.day)})</dt><dd>${stats.used} von ${stats.dailyLimit} verbraucht, ${stats.remaining} verfügbar</dd>
      <dt>Letzter von der Schnittstelle angenommener Newsletter</dt><dd>${escape(stats.lastAcceptedNewsletterDay ?? "Keiner")}</dd></dl>
      <h2>Abonnements</h2><ul>${counts(stats.subscriptions,row=>row.state)}</ul>
      <h2>Themen</h2><ul>${counts(stats.topics,row=>row.topic)}</ul>
      <h2>Warteschlange und Versandstatus</h2><ul>${counts(stats.queue,row=>row.kind+' · '+row.state)}</ul>`);
    } catch { return json(response,400,{error:'Anfrage konnte nicht verarbeitet werden'}); }
  };
}

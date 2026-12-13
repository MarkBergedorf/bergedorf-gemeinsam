export function isDailyEmailLinkQuotaError(error){
 return ['auth/quota-exceeded','QUOTA_EXCEEDED'].includes(String(error?.code||error?.message||''));
}

export const dailyEmailLinkQuotaMessage='Das Tageskontingent für passwortlose Anmeldelinks ist ausgeschöpft. Sie können stattdessen die Registrierung oder Anmeldung mit E-Mail-Adresse und Passwort verwenden. Die passwortlose Anmeldung steht wieder zur Verfügung, sobald Firebase das Tageskontingent erneuert hat.';

const reauthenticationIdPattern=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function reauthenticationRequestId(emailLink, origin){
 try {
  const link=new URL(emailLink);
  const action=new URL(link.searchParams.get('link')||link.href);
  const destination=new URL(action.searchParams.get('continueUrl')||action.href);
  const id=destination.searchParams.get('bgReauth');
  return destination.origin===origin&&reauthenticationIdPattern.test(id||'')?id:null;
 } catch {
  return null;
 }
}

export function matchesReauthenticationRequest(request,id,uid,now=Date.now()){
 return Boolean(request&&id&&request.id===id&&request.uid===uid&&
  ['changePassword','changeEmail','deleteAccount'].includes(request.purpose)&&
  now>=request.createdAt&&now-request.createdAt<=15*60*1000);
}

import {newsletterPrivacyUrl} from '../lib/newsletter.mjs';

export const mailjetFreeLimits = Object.freeze({dailyLimit:200, monthlyLimit:6000, contactLimit:1000});

const projectMailbox = 'bergedorf.gemeinsam@outlook.de';
const projectUrl = 'https://markbergedorf.github.io/bergedorf-gemeinsam/';

// Offline request preview. No transport, credentials or runtime registration.
export function mailjetProjectTestRequest(sender) {
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u.test(sender ?? '')) {
    throw new Error('Eine von Mailjet bestätigte Absenderadresse ist erforderlich.');
  }
  return {
    url:'https://api.mailjet.com/v3.1/send',
    body:{Messages:[{
      From:{Email:sender,Name:'Bergedorf gemeinsam'},
      To:[{Email:projectMailbox}],
      Subject:'Bergedorf gemeinsam – Mailjet-Techniktest',
      TextPart:'Techniktest für das Projektpostfach. Direkte Plattformadresse: '+projectUrl+'\n\nDatenschutzerklärung: '+newsletterPrivacyUrl,
      HTMLPart:'<p>Techniktest für das Projektpostfach.</p><p><a href="'+projectUrl+'">Bergedorf gemeinsam öffnen</a></p><p><a href="'+newsletterPrivacyUrl+'">Datenschutzerklärung</a></p>',
      TrackOpens:'disabled',
      TrackClicks:'disabled'
    }]}
  };
}

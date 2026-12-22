import state from '../pages/public-state.json' with {type:'json'};
import {platformUrl} from '../lib/editorial-sharing.mjs';
import {editorialIndexPath} from '../lib/editorial-index-path.mjs';

const base=new URL(platformUrl).pathname;
const {src,alt}=state.settings.crest;
export const editorialStylesheet=base+'assets/editorial-index.css';
export const editorialHistoryScript=base+'assets/editorial-history.js';

export function editorialNavigation(escape,target) {
  const logo=new URL(src.replace(/^\//u,''),platformUrl);
  const links=target ?
    '<a href="'+base+editorialIndexPath+'">Zurück zum Inhaltsverzeichnis</a><a href="'+escape(target)+'" id="editorial-target">Interaktive Ansicht öffnen</a>' :
    '<a href="#themen">Zur Themenübersicht</a>';
  return `<header class="editorial-brand"><div class="page-width">
<a class="brand-name" href="${base}"><img width="40" height="48" src="${escape(logo.pathname)}" alt="${escape(alt)}"><span>Bergedorf gemeinsam<small>Unabhängige Bürgerplattform</small></span></a>
</div></header>
<nav class="editorial-sticky" aria-label="Seitennavigation"><div class="page-width">
<a href="${base}">Zur Startseite</a>${links}<a href="#oben">Nach oben</a>
<span class="editorial-history" hidden><button type="button" data-history="back">Zurück</button><button type="button" data-history="forward">Vorwärts</button></span>
</div></nav>`;
}

import {newsRoute} from './home-news.mjs';

export const navigationItems = sections => [
  ...sections.filter(s=>s.id!=='ueber'&&s.short!=='Über uns').map(s=>({id:s.id,label:s.id==='start'?'Startseite':s.short,lines:s.id==='anliegen'?['Anliegen &','Verbesserungen']:s.id==='geschichte'?['Geschichte und','Erinnerungen']:s.id==='organisation'?['Organisationen','stellen sich vor']:undefined,target:s.id})),
  ...[
   {id:'nachrichten',label:'Nachrichten aus Bergedorf',lines:['Nachrichten aus','Bergedorf'],target:newsRoute},
   {id:'veranstaltungen',label:'Aktuelle Veranstaltungen',lines:['Aktuelle','Veranstaltungen'],target:'#veranstaltungen'},
   {id:'einsamkeit',label:'Einsamkeit in Bergedorf',lines:['Einsamkeit in','Bergedorf'],target:'#einsamkeit'},
   {id:'rente',label:'Die Rente ist sicher',lines:['Die Rente','ist sicher'],target:'#rente'},
   {id:'mietkosten',label:'Mietkosten bei Grundsicherung',lines:['Mietkosten bei','Grundsicherung'],target:'#mietkosten'},
   {id:'soziales',label:'Soziales, Beratung & Hilfsangebote',lines:['Soziales, Beratung','& Hilfsangebote'],target:'#soziales'},
   {id:'tourismus',label:'Gäste und Tourismus',lines:['Gäste und','Tourismus'],target:'#tourismus'}
  ]
 ];

import content from './pension-editorial.json' with {type:'json'};
import {pensionCapital} from './pension-model.mjs';

export const pensionEditorialSources=content.sources;
export const pensionEditorialSections=content.sections;
const format=new Intl.NumberFormat('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
export const wealthAssessmentTable={
  title:'Erforderliche steuerpflichtige Bemessungsgrundlage · eigene Modellrechnung',
  headers:['Effektiver Satz auf das Vermögen nach Freibeträgen','Für das politische Ziel erforderliche Bemessungsgrundlage'],
  rows:[10,20,30,50].map(rate=>[rate+' %',format.format(pensionCapital/(rate/100)/1e9)+' Mrd. €']),
};

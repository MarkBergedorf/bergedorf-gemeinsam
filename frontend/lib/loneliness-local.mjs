import {historicalCanonicalId,places,sources as sourceRows} from './historical-register.mjs';
import mediaRows from './historical-media-4.json' with {type:'json'};
import imageProvenance from './historical-image-provenance.json' with {type:'json'};
import districts from './loneliness-districts-4.json' with {type:'json'};
import {historicalLocationPoints as mapPoints} from './historical-map-points.mjs';
const media=mediaRows.map(item=>({
 ...item,
 source:'Historische Bildsammlung Ronald Hartmann.',
 credit:'Sammlung Ronald Hartmann',
 variants:item.variants.map(variant=>({...variant,provenance:imageProvenance[variant.number]}))}));
const comparisonParts=['B035a','B035b'].map(number=>{
 const provenance=imageProvenance[number];
 return {number,provenance,publicFile:provenance.publicFile,thumbnail:provenance.thumbnail,alt:provenance.alt};
});
export const historicalGalleryVariants=item=>item.id==='B035'?comparisonParts:item.variants;
const sources=Array.isArray(sourceRows)?Object.fromEntries(sourceRows.map(s=>[s.id,s])):sourceRows;
export {places as historicalPlaces,media as historicalMedia,sources as historicalSources,districts as lonelinessDistricts,mapPoints as historicalMapPoints};
export const historicalBase='#einsamkeit/stadtteile/t10-6';
export const districtBase='#einsamkeit/stadtteile/t10-2';
export const historicalPlaceHref=id=>historicalBase+'?'+new URLSearchParams({ort:id});
export const historicalMapHref=id=>historicalBase+'?'+new URLSearchParams({ansicht:'karte',...(id?{ort:id}:{})});
export const hasHistoricalMapPoint=id=>mapPoints.some(p=>p.id===id);
export const districtHref=id=>districtBase+'?'+new URLSearchParams({stadtteil:id});
export const historicalPlaceById=id=>places.find(p=>p.id===historicalCanonicalId(id))||null;
export const districtById=id=>districts.find(p=>p.id===id)||null;
export const mediaByNumber=n=>media.find(m=>m.numbers.includes(n))||null;
const verifiedImageUse=new Set(['rightsholder_permission','public_domain','licensed','other_documented_basis']);
export const publishableGalleryVariants=item=>historicalGalleryVariants(item).filter(variant=>
 item.rightsStatus==='approved'&&item.alt&&item.sourceUrl&&item.credit&&
 verifiedImageUse.has(variant.provenance?.individualStatus)&&variant.provenance?.individualPermissionEvidence&&
 [variant.publicFile,variant.thumbnail].every(path=>path?.startsWith('/bergedorf-gemeinsam/assets/historical/')));
export const publishableMedia=items=>items.filter(item=>
 item.id!=='B035'&&publishableGalleryVariants(item).length===item.variants.length);
const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('de');
export function filterHistoricalPlaces({query='',includeResearch=false}={}){const words=normalize(query).trim().split(/\s+/).filter(Boolean);return places.filter(p=>(includeResearch||p.evidenceLevel==='independent')&&words.every(w=>normalize([p.name,...p.aliases,p.address,p.district,p.kind,p.socialFunction,...p.phases.map(phase=>phase.period)].join(' ')).includes(w)));}
export function historicalSearchText(id){return ['t10-6','t2-5','t2-5-1','t2-5-2','t2-5-3','t2-5-4','t2-5-5','t2-5-6'].includes(id)?places.map(p=>[p.name,...p.aliases,p.address,p.socialFunction].join(' ')).join(' '):'';}
export function districtSearchText(id){return id==='t10-2'?districts.map(d=>[d.title,d.intro,...d.sections.flatMap(s=>[s.title,...s.paragraphs.map(p=>p.text)])].join(' ')).join(' '):'';}
export const meetingCommentLimit=500;
export function validateMeetingComment(v){if(typeof v!=='string'||!v.trim())return 'Bitte geben Sie einen Kommentartext ein.';return v.length>meetingCommentLimit?'Bitte kürzen Sie den Text auf höchstens 500 Zeichen.':'';}
export function resolveLocalView(nodeId,params={}){const place=nodeId==='t10-6'&&params.ansicht!=='karte'?historicalPlaceById(params.ort):null,district=nodeId==='t10-2'?districtById(params.stadtteil):null,invalid=Boolean((nodeId==='t10-6'&&params.ort&&!historicalPlaceById(params.ort))||(nodeId==='t10-2'&&params.stadtteil&&!district));return {place,district,invalid,title:place?.name||district?.title,href:place?historicalPlaceHref(place.id):district?districtHref(district.id):'',parent:nodeId==='t10-6'?historicalBase:districtBase};}

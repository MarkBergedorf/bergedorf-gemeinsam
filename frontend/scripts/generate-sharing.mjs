import {editorialIndexLabel,editorialIndexPath} from '../lib/editorial-index-path.mjs';
import {editorialBuildEntries} from './editorial-coverage.mjs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import QRCode from 'qrcode';
import sharp from 'sharp';
import opentype from 'opentype.js';
import state from '../pages/public-state.json' with {type:'json'};
import {platformUrl, shareAsset, formats, sharePath, shareUrl, shareExcerpt} from '../lib/editorial-sharing.mjs';

import {buildEditorialIndex, editorialPage, escape, writeEditorialIndex} from './editorial-index.mjs';

const dist = resolve('dist');
const write = (target,data) => writeFile(resolve(dist,target),data);
const qrPath = 'assets/social/bergedorf-gemeinsam-qr';
const matrix = QRCode.create(platformUrl,{errorCorrectionLevel:'Q'}).modules;
const qrSize = matrix.size+8;
const qrData = Array.from({length:matrix.size},(_,row)=>Array.from({length:matrix.size},(_,col)=>
  matrix.get(row,col)?`M${col+4} ${row+4}h1v1h-1z`:'').join('')).join('');
const qr = `<rect width="${qrSize}" height="${qrSize}" fill="#fff"/><path d="${qrData}" fill="#132f26"/>`;
const qrSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${qrSize*32}" height="${qrSize*32}" viewBox="0 0 ${qrSize} ${qrSize}" shape-rendering="crispEdges">${qr}</svg>`;
await write(qrPath+'.svg',qrSvg);
await sharp(Buffer.from(qrSvg)).png().toFile(resolve(dist,qrPath+'.png'));

async function font(weight) {
  const file=await readFile(new URL(`../node_modules/@fontsource/noto-sans/files/noto-sans-latin-${weight}-normal.woff`,import.meta.url));
  return opentype.parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength));
}
const [regular,bold]=await Promise.all([font(400),font(700)]);
const ink='#16392d', green='#275746', pale='#d8e6d8', cream='#f6f5eb';
const textPath=(text,x,y,size,face,fill)=>`<path fill="${fill}" d="${face.getPath(text,x,y,size).toPathData(1)}"/>`;
function wrap(text,face,size,width) {
  const lines=[];
  let line='';
  for (const word of text.split(' ')) {
    const next=line?line+' '+word:word;
    if (line && face.getAdvanceWidth(next,size)>width) {
      lines.push(line);
      line=word;
    } else {
      line=next;
    }
  }
  if(line) lines.push(line);
  return lines;
}
function layout(text,face,initial,width,maxLines) {
  for(let size=initial;size>=15;size--) {
    const lines=wrap(text,face,size,width);
    if(lines.length<=maxLines && lines.every(line=>face.getAdvanceWidth(line,size)<=width)) return {size,lines};
  }
  throw Error('Text passt nicht in die Beitragsgrafik: '+text);
}
function artwork(entry,format) {
  const [width,height]=formats[format];
  const wide=format==='quer', tall=format==='hoch';
  const panel=entry.area.includes('Tourismus')?'#305b66':/histor|Geschichte/iu.test(entry.area)?'#765032':green;
  const drawText=wide?textPath:(text,x,y,size,face,fill)=>
    `<text x="${x}" y="${y}" font-size="${size}" font-family="system-ui,sans-serif" font-weight="${face===bold?700:400}" fill="${fill}">${escape(text)}</text>`;
  const x=wide?66:76;
  const titleY=wide?190:tall?310:241;
  const footer=wide?444:tall?1460:810;
  const brandY=wide?65:tall?133:100;
  const unit=wide?3:tall?7:4;
  const contentWidth=width-2*x;
  const title=layout(entry.href==='#start'?'Bergedorf entdecken':entry.title,bold,wide?51:tall?82:65,contentWidth,wide?3:4);
  const titleGap=title.size*1.14;
  const textLimit=wide?360:tall?1250:670;
  const desc=layout(shareExcerpt(entry.body,textLimit),regular,wide?31:tall?48:38,contentWidth,wide?4:tall?15:9);
  const descY=titleY+(title.lines.length-1)*titleGap+(wide?43:67);
  const titlePaths=title.lines.map((line,i)=>drawText(line,x,titleY+i*titleGap,title.size,bold,ink)).join('');
  const descStep=Math.min(desc.size*1.35,(footer-26-descY)/Math.max(1,desc.lines.length-1));
  const descPaths=desc.lines.map((line,i)=>drawText(line,x,descY+i*descStep,desc.size,regular,ink)).join('');
  const publicId=shareUrl(entry).replace(platformUrl,'');
  const shortLink=platformUrl.replace('https://','').slice(0,-1);
  const link=layout(publicId?'Beitrag: '+publicId:'Startseite der Bürgerplattform',regular,wide?19:22,width-2*x-qrSize*unit-28,3);
  const linkPaths=link.lines.map((line,i)=>drawText(line,x,footer+(wide?90:152)+i*link.size*1.2,link.size,regular,ink)).join('');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${escape(entry.title)}</title><rect width="${width}" height="${height}" fill="${cream}"/><rect width="${width}" height="${brandY+52}" fill="${panel}"/><path d="M${x} ${brandY+52}h132v4H${x}z" fill="#c7a361"/>${drawText('Bergedorf gemeinsam',x,brandY,wide?43:58,bold,'#fff')}${drawText('Unabhängige Bürgerplattform',x,brandY+35,wide?21:28,regular,pale)}${titlePaths}${descPaths}<path d="M${x} ${footer}H${width-x}" stroke="${green}" stroke-width="2"/><g transform="translate(${width-x-qrSize*unit} ${footer+12}) scale(${unit})" shape-rendering="crispEdges">${qr}</g>${drawText(shortLink,x,footer+(wide?49:94),wide?21:27,bold,ink)}${linkPaths}</svg>`);
}

const meta=(attr,key,value)=>`<meta ${attr}="${key}" content="${escape(value)}">`;
const entries=editorialBuildEntries(state);
const records=buildEditorialIndex(entries);
const home=entries.find(entry=>entry.href==='#start');
const links=new Map(entries.map(entry=>[entry.href,new URL(shareUrl(entry)).pathname]));
for (const record of records) {
  const {entry}=record;
  const page=editorialPage(record,home,links);
  const path=sharePath(entry);
  await mkdir(resolve(dist,path),{recursive:true});
  await Promise.all(Object.keys(formats).map(async format=>{
    const graphic=artwork(entry,format);
    if(format==='quer')await write(path+'quer.svg',graphic);
    await write(shareAsset(entry,format),format==='quer'?await sharp(graphic).png({palette:true,colours:48,effort:3}).toBuffer():graphic);
  }));
  const image=platformUrl+shareAsset(entry);
  const url=shareUrl(entry);
  const target='/bergedorf-gemeinsam/'+entry.href;
  const tags=[
    ['name','robots',page.robots],['name','description',entry.description],
    ['property','og:type','website'],['property','og:locale','de_DE'],['property','og:site_name','Bergedorf gemeinsam'],
    ['property','og:title',entry.title],['property','og:description',entry.description],['property','og:url',url],
    ['property','og:image',image],['property','og:image:secure_url',image],['property','og:image:type','image/png'],
    ['property','og:image:width','1200'],['property','og:image:height','630'],['property','og:image:alt',entry.title.includes('Bergedorf gemeinsam')?entry.title:entry.title+' · Bergedorf gemeinsam'],
    ['name','twitter:card','summary_large_image'],['name','twitter:title',entry.title],
    ['name','twitter:description',entry.description],['name','twitter:image',image],
  ].map(fields=>meta(...fields)).join('\n');
  await write(path+'index.html',`<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${tags}
<title>${escape(entry.title.includes('Bergedorf gemeinsam')?entry.title:entry.title+' | Bergedorf gemeinsam')}</title>
<link rel="canonical" href="${escape(page.canonical)}">
<script type="application/ld+json">${page.schema}</script>
<style>body{background:#f6f5eb;color:#16392d;font:1rem/1.6 system-ui,sans-serif}main{max-width:48rem;margin:10vh auto;padding:1.5rem}a{color:inherit}footer{max-width:48rem;margin:0 auto 2rem;padding:1.5rem;border-top:1px solid #dce3dc}</style>
</head>
<body><main>${page.html}
<p><a id="editorial-target" href="${escape(target)}">Interaktive Ansicht öffnen</a></p></main>
<footer><a href="/bergedorf-gemeinsam/${editorialIndexPath}">${editorialIndexLabel}</a></footer>
</body></html>
`);
}
await writeEditorialIndex(dist,records);
console.log(`${entries.length} redaktionelle Teilen-Einstiege und Vorlagen erstellt.`);

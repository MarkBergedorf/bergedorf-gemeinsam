import React, {useId, useRef, useState} from 'react';
import {Share2} from 'lucide-react';
import {editorialShareCatalog, formats, platformUrl, shareAsset, shareEntryForRoute, shareUrl, shareMessage, shareHeadline, shareExcerpt} from '../lib/editorial-sharing.mjs';
import publicState from '../pages/public-state.json';
import './editorial-share.css';

const catalog=editorialShareCatalog(publicState);
const base=import.meta.env.BASE_URL;
const qr=base+'assets/social/bergedorf-gemeinsam-qr';
const labels={quer:'Querformat',quadrat:'Quadrat',hoch:'Hochformat'};
type Format=keyof typeof labels;
type Entry=NonNullable<ReturnType<typeof shareEntryForRoute>>;

async function downloadPng(asset:string,name:string,width:number,height:number) {
  const image=new Image();
  image.src=asset;
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const context=canvas.getContext('2d');
  if(!context) throw Error('Bildverarbeitung nicht verfügbar');
  context.drawImage(image,0,0,width,height);
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('PNG nicht verfügbar')),'image/png'));
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=name+'.png';
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),2000);
}

function ShareDialog({entry}:{entry:Entry}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const linkField=useRef<HTMLInputElement>(null);
  const titleId=useId();
  const [message,setMessage]=useState('');
  const [graphicsOpen,setGraphicsOpen]=useState(false);
  const [qrOpen,setQrOpen]=useState(false);
  const url=shareUrl(entry), title=entry.title;
  const subject=shareHeadline(entry);
  const text=shareMessage(entry,shareExcerpt(entry.body,650));
  const mailText=shareMessage(entry,shareExcerpt(entry.body,850));
  const fullText=shareMessage(entry);
  const [imageFile,setImageFile]=useState<File|null>(null);
  const bodyField=useRef<HTMLTextAreaElement>(null);
  const imageName='bergedorf-gemeinsam-'+entry.slug+'.png';
  async function prepareImage() {
    if(typeof navigator.canShare!=='function'||imageFile)return;
    try {
      const response=await fetch(base+shareAsset(entry));
      if(!response.ok)return;
      const file=new File([await response.blob()],imageName,{type:'image/png'});
      if(navigator.canShare({files:[file]}))setImageFile(file);
    } catch { /* The direct download remains available. */ }
  }
  async function copyText() {
    try {
      await navigator.clipboard.writeText(fullText);
      setMessage('Vollständiger Beitragstext mit Direktlink kopiert.');
    } catch {
      bodyField.current?.focus();
      bodyField.current?.select();
      setMessage('Der Beitragstext ist markiert und kann kopiert werden.');
    }
  }
  const encode=encodeURIComponent;
  const links=[
    ['Facebook','https://www.facebook.com/sharer/sharer.php?u='+encode(url)],
    ['WhatsApp','https://wa.me/?text='+encode(text)],
    ['Threads','https://www.threads.net/intent/post?text='+encode(text)],
    ['Telegram','https://t.me/share/url?url='+encode(url)+'&text='+encode(shareExcerpt(entry.body,600))],
    ['X','https://twitter.com/intent/tweet?url='+encode(url)+'&text='+encode(shareExcerpt(subject+' · '+entry.description,210))],
  ];
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage('Direktlink kopiert.');
    } catch {
      linkField.current?.select();
      setMessage('Der Direktlink ist markiert und kann kopiert werden.');
    }
  }
  async function nativeShare(withImage=false) {
    try {
      const files=withImage&&imageFile?[imageFile]:undefined;
      await navigator.share({title:subject,text:fullText,...(files?{files}:{})});
    } catch(error) {
      if(!(error instanceof DOMException && error.name==='AbortError')) setMessage('System-Teilen ist derzeit nicht verfügbar. Der Direktlink kann kopiert werden.');
    }
  }
  return <div className="editorial-share">
    <button className="outline small" type="button" onClick={()=>{setMessage('');setGraphicsOpen(false);setQrOpen(false);dialog.current?.showModal();void prepareImage()}}><Share2 size={17} aria-hidden="true"/> Teilen</button>
    <dialog ref={dialog} className="editorial-share-dialog" aria-labelledby={titleId}>
      <div className="editorial-share-header"><h2 id={titleId}>Diesen Inhalt teilen</h2><form method="dialog"><button className="outline small">Schließen</button></form></div>
      <p className="editorial-share-title">{title}</p>
      <ul className="editorial-share-options">
        {links.map(([label,href])=><li key={label}><a href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{label}</a></li>)}
        <li><a href={'mailto:?subject='+encode(subject)+'&body='+encode(mailText)}>E-Mail</a></li>
        {typeof navigator.share==='function'&&<li><button type="button" onClick={()=>nativeShare()}>Weitere Apps</button></li>}
      </ul>
      <label className="editorial-share-link">Direktlink zum Beitrag<input ref={linkField} value={url} readOnly onFocus={event=>event.currentTarget.select()}/></label>
      <button className="outline small" type="button" onClick={copyLink}>Direktlink kopieren</button>
      <p className="editorial-share-content">{entry.description}</p>
      <label className="editorial-share-link">Vollständiger Beitragstext
        <textarea ref={bodyField} value={fullText} readOnly rows={5}/>
      </label>
      <div className="editorial-share-options">
        <button type="button" onClick={copyText}>Beitragstext kopieren</button>
        <a href={base+shareAsset(entry)} download={imageName}>Als Bild herunterladen (PNG)</a>
        <a href={base+'teilen/'+entry.slug+'/quer.svg'} download={imageName.replace('.png','.svg')}>Als Druckgrafik herunterladen (SVG)</a>
        {imageFile&&<button type="button" onClick={()=>nativeShare(true)}>Text und Bild per App teilen</button>}
      </div>
      <p>Für Signal, Instagram, TikTok oder einen E-Mail-Anhang kannst du den Text kopieren und das heruntergeladene PNG in der gewünschten App hinzufügen.</p>
      <div className="editorial-share-disclosure">
        <button type="button" aria-expanded={graphicsOpen} aria-controls={titleId+'-graphics'} onClick={()=>setGraphicsOpen(open=>!open)}>Beitragsgrafik herunterladen</button>
        <div id={titleId+'-graphics'} hidden={!graphicsOpen}>
        <p>Für Instagram, TikTok oder Storys die Grafik herunterladen und in der App auswählen. Den Direktlink kannst du separat hinzufügen, wenn die App es zulässt.</p>
        <ul className="editorial-share-formats">
          {(Object.keys(formats) as Format[]).map(format=>{
            const [width,height]=formats[format];
            const asset=base+shareAsset(entry,format);
            const name='bergedorf-gemeinsam-'+entry.slug+'-'+format;
            return <li key={format}><span>{labels[format]} · {width} × {height}</span>
              {format==='quer'?<a href={asset} download={name+'.png'} aria-label="Querformat als PNG herunterladen">Als Bild herunterladen (PNG)</a>:<>
                <button type="button" aria-label={labels[format]+' als PNG herunterladen'} onClick={()=>downloadPng(asset,name,width,height).catch(()=>setMessage('PNG konnte nicht erstellt werden. Die Grafik steht als SVG bereit.'))}>Als Bild herunterladen (PNG)</button>
                <a href={asset} download={name+'.svg'} aria-label={labels[format]+' als SVG herunterladen'}>Als Druckgrafik herunterladen (SVG)</a>
              </>}
            </li>;
          })}
        </ul></div>
      </div>
      <div className="editorial-share-disclosure">
        <button type="button" aria-expanded={qrOpen} aria-controls={titleId+'-qr'} onClick={()=>setQrOpen(open=>!open)}>QR-Code anzeigen und herunterladen</button>
        <div id={titleId+'-qr'} hidden={!qrOpen}>
        <div className="editorial-share-qr">
          <a href={platformUrl}><img src={qr+'.svg'} width="132" height="132" loading="lazy" alt="QR-Code zur Startseite von Bergedorf gemeinsam"/></a>
          <div><a href={platformUrl}>markbergedorf.github.io/bergedorf-gemeinsam/</a><div className="editorial-share-options">
            <a href={qr+'.png'} download aria-label="QR-Code als PNG herunterladen">Als Bild herunterladen (PNG)</a>
            <a href={qr+'.svg'} download aria-label="QR-Code als SVG herunterladen">Als Druckgrafik herunterladen (SVG)</a>
          </div></div>
        </div>
        </div>
      </div>
      <p className="editorial-share-status" role="status">{message}</p>
    </dialog>
  </div>;
}

export function EditorialShare({route,state}:{route:any,state:any}) {
  const entry=shareEntryForRoute(route,catalog,state);
  return entry?<ShareDialog key={entry.href} entry={entry}/>:null;
}

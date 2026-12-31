import {useId,useRef} from 'react';
import './politics-illustration.css';
import './politics-topic-illustration.css';
import {IllustrationQrDetail} from './illustration-qr-detail';

const illustrations={
 rathaus:{title:'Bergedorfer Rathaus',width:1024,height:1024},
 besuchertribuene:{title:'Besuchertribüne im Sitzungssaal',width:864,height:1152},
 buergerfragestunde:{title:'Redner am Rednerpult im Sitzungssaal',width:891,height:1120},
};

export function PoliticsIllustration({motif}:{motif:keyof typeof illustrations}){
 const {title,width,height}=illustrations[motif];
 const path=import.meta.env.BASE_URL+'assets/politik/'+motif;
 const dialog=useRef<HTMLDialogElement>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 const titleId=useId();
 const captionId=useId();

 return <>
  <button ref={trigger} className="politics-illustration-trigger" type="button" aria-label={title+' – Illustration vergrößern'} aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>
   <img src={path+'-klein.webp'} alt="" width={width} height={height}/>
  </button>
  <dialog ref={dialog} className="politics-illustration-dialog" aria-labelledby={titleId} aria-describedby={captionId} onClose={()=>trigger.current?.focus()}>
   <div className="politics-illustration-heading">
    <strong id={titleId}>{title}</strong>
    <button type="button" autoFocus onClick={()=>dialog.current?.close()}>Schließen</button>
   </div>
   <figure>
    <img src={path+'.webp'} alt={title} width={width} height={height} loading="lazy"/>
    <figcaption id={captionId}>
     KI-generierte, symbolische Illustration.
     {motif==='besuchertribuene'&&' Der abgebildete Kalender enthält künstlich erzeugte Angaben. Verbindliche Termine stehen im amtlichen Sitzungskalender.'}
    </figcaption>
    <IllustrationQrDetail src={path+'.webp'}/>
   </figure>
  </dialog>
 </>;
}

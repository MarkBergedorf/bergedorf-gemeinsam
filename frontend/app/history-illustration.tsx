import {useId,useRef} from 'react';
import './history-illustration.css';

const images={
 'bergedorf-buch':'Buch mit Bergedorfer Wappen und Schriftzug Bergedorf',
 'historische-gaststaetten':'Historisch anmutende Fußgängerzone mit Gaststätten',
 'persoenliche-erinnerungen':'Ein älterer Mann erzählt jüngeren Generationen seine Erinnerungen',
};

export function HistoryIllustration({motif}:{motif:keyof typeof images}){
 const dialog=useRef<HTMLDialogElement>(null),button=useRef<HTMLButtonElement>(null);
 const title=useId(),path=import.meta.env.BASE_URL+'assets/geschichte/'+motif;
 const label=images[motif];
 return <>
  <button ref={button} className="history-illustration" data-motif={motif} type="button" aria-haspopup="dialog" aria-label={label+' – Illustration vergrößern'} onClick={()=>dialog.current?.showModal()}>
   <img src={path+'-klein.webp'} alt="" loading="lazy"/>
  </button>
  <dialog ref={dialog} className="history-illustration-dialog" aria-labelledby={title} onClose={()=>button.current?.focus()} onClick={event=>{if(event.target===event.currentTarget)dialog.current?.close()}}>
   <figure>
    <button type="button" autoFocus aria-label="Bildansicht schließen" onClick={()=>dialog.current?.close()}>×</button>
    <img src={path+'.webp'} alt={label} loading="lazy"/>
    <figcaption id={title}>{label} · KI-generierte Illustration</figcaption>
   </figure>
  </dialog>
 </>;
}

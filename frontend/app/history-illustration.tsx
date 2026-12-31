import {useId,useRef} from 'react';
import './history-illustration.css';
import {IllustrationQrDetail} from './illustration-qr-detail';

const images={
 'bergedorf-buch':'Buch mit Bergedorfer Wappen und Schriftzug Bergedorf',
 'historische-gaststaetten':'Historisch anmutende Fußgängerzone mit Gaststätten',
 'persoenliche-erinnerungen':'Ein älterer Mann erzählt jüngeren Generationen seine Erinnerungen',
};

export function HistoryIllustration({motif}:{motif:keyof typeof images}){
 const dialog=useRef<HTMLDialogElement>(null),button=useRef<HTMLButtonElement>(null);
 const title=useId(),path=import.meta.env.BASE_URL+'assets/geschichte/'+motif;
 const label=images[motif];
 const restoreFocus=()=>button.current?.focus({preventScroll:true});
 function close(){
  dialog.current?.close();
  restoreFocus();
 }
 return <>
  <button ref={button} className="history-illustration" data-motif={motif} type="button" aria-haspopup="dialog" aria-label={label+' – Illustration vergrößern'} onClick={()=>dialog.current?.showModal()}>
   <img src={path+'-klein.webp'} alt="" loading="lazy"/>
  </button>
  <dialog ref={dialog} className="history-illustration-dialog" aria-labelledby={title} onClose={restoreFocus} onCancel={event=>{event.preventDefault();close()}} onClick={event=>{if(event.target===event.currentTarget)close()}}>
   <figure>
    <button type="button" autoFocus aria-label="Bildansicht schließen" onClick={close}>×</button>
    <img src={path+'.webp'} alt={label} loading="lazy"/>
    <figcaption id={title}>{label} · KI-generierte Illustration</figcaption>
    <IllustrationQrDetail src={path+'.webp'}/>
   </figure>
  </dialog>
 </>;
}

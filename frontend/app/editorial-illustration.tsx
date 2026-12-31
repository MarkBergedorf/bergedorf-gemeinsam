import {useRef} from 'react';
import './editorial-illustration.css';

type Props={
 label:string;
 path:string;
 triggerClass:string;
 motif?:string;
 imageSize?:{width:number;height:number};
 description?:string;
};

export function EditorialIllustration({label,path,triggerClass,motif,imageSize,description}:Props){
 const dialog=useRef<HTMLDialogElement>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 const restoreFocus=()=>trigger.current?.focus({preventScroll:true});
 function close(){
  dialog.current?.close();
  restoreFocus();
 }

 return <>
  <button ref={trigger} className={triggerClass} data-motif={motif} type="button" aria-haspopup="dialog" aria-label={label+' – Illustration vergrößern'} onClick={()=>dialog.current?.showModal()}>
   <img src={path+'-klein.webp'} alt="" loading="lazy" {...imageSize}/>
  </button>
  <dialog ref={dialog} className="editorial-illustration-dialog" aria-label={label} onClose={restoreFocus}
   onCancel={event=>{event.preventDefault();close()}}
   onClick={event=>{if(event.target===event.currentTarget)close()}}>
   <img src={path+'.webp'} alt={label+' – KI-generierte Illustration.'+(description?' '+description:'')} loading="lazy" {...imageSize}/>
   <button type="button" autoFocus aria-label="Bildansicht schließen" onClick={close}>×</button>
  </dialog>
 </>;
}

import './illustration-qr-detail.css';

export function IllustrationQrDetail({src}:{src:string}){
 return <details className="illustration-qr-detail">
  <summary>QR-Code im Bild vergrößern</summary>
  <a href={import.meta.env.BASE_URL} aria-label="Zur Startseite von Bergedorf gemeinsam">
   <span aria-hidden="true" className="illustration-qr-crop" style={{backgroundImage:'url('+src+')'}}/>
  </a>
 </details>;
}

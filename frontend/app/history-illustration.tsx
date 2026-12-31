import './history-illustration.css';
import {EditorialIllustration} from './editorial-illustration';

const images={
 'bergedorf-buch':'Buch mit Bergedorfer Wappen und Schriftzug Bergedorf',
 'historische-gaststaetten':'Historisch anmutende Fußgängerzone mit Gaststätten',
 'persoenliche-erinnerungen':'Ein älterer Mann erzählt jüngeren Generationen seine Erinnerungen',
};

export function HistoryIllustration({motif}:{motif:keyof typeof images}){
 const path=import.meta.env.BASE_URL+'assets/geschichte/'+motif;
 return <EditorialIllustration label={images[motif]} path={path} triggerClass="history-illustration" motif={motif}/>;
}

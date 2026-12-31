import './politics-illustration.css';
import './politics-topic-illustration.css';
import {EditorialIllustration} from './editorial-illustration';

const illustrations={
 rathaus:{title:'Bergedorfer Rathaus',width:1024,height:1024},
 besuchertribuene:{title:'Besuchertribüne im Sitzungssaal',width:864,height:1152},
 buergerfragestunde:{title:'Redner am Rednerpult im Sitzungssaal',width:891,height:1120},
};

export function PoliticsIllustration({motif}:{motif:keyof typeof illustrations}){
 const {title,width,height}=illustrations[motif];
 const path=import.meta.env.BASE_URL+'assets/politik/'+motif;
 const description=motif==='besuchertribuene'
  ?'Der abgebildete Kalender enthält künstlich erzeugte Angaben. Verbindliche Termine stehen im amtlichen Sitzungskalender.'
  :undefined;
 return <EditorialIllustration label={title} path={path} triggerClass="politics-illustration-trigger" imageSize={{width,height}} description={description}/>;
}

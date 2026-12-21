import sources from './rent-guide-sources.json' with {type:'json'};

const caseSources={
  17:['karlsruhe','karlsruheamt'],18:['lsghhumzug','karlsruhe'],
  26:['kassel','kasselvoll'],27:['stadeamt','stade'],
  28:['hamburgamt','hamburg','sgb45','sgb48'],29:['muenchen'],
  30:['bsgumzug','bsgrenovierung','bsgwohngeld','lsghhmiete','lsghhumzug'],
};
const byId=new Map(sources.map(source=>[source.id,source]));
export {sources as rentSources};

export function rentChapterSources(number) {
  const ids=caseSources[number] ??
    (number===37 ? ['sgb35','sgb35a','sgb42a','hh35pdf']
      : number>=35&&number<=36 ? ['sgb22','sgb39','sgg86b','sgg84','sgg87']
      : number>=10&&number<=25 ? ['sgb22','hh22pdf','hh35pdf']
      : ['sgb22','sgb35','hh22pdf']);
  return ids.map(id=>{
    const source=byId.get(id);
    if(!source)throw Error('Fehlender Mietratgeber-Quellenbeleg: '+id);
    return source;
  });
}

import assert from 'node:assert/strict';

const replacements=[
  [
    "import {PoliticsIllustration} from './politics-illustration';",
    "import {Building2,CalendarDays,Info} from 'lucide-react';"
  ],
  [
    "const partyLabels:Record<string,[string,string]>={\n 'AfD Bergedorf':['afd','AfD'],\n 'CDU Bergedorf':['cdu','CDU'],\n 'Die Linke Bergedorf':['linke','Die Linke'],\n 'FDP Bergedorf':['fdp','FDP'],\n 'Grüne Bergedorf':['gruene','Bündnis 90/Die Grünen'],\n 'SPD Bergedorf':['spd','SPD'],\n};\n",
    ""
  ],
  [
    "<PoliticsIllustration motif=\"rathaus\"/>",
    "<Building2 className=\"feature-icon\"/>"
  ],
  [
    "<PoliticsIllustration motif=\"besuchertribuene\"/>",
    "<CalendarDays className=\"feature-icon\"/>"
  ],
  [
    "<PoliticsIllustration motif=\"buergerfragestunde\"/>",
    ""
  ],
  [
    "parties.map(([name,url])=>{const [party,label]=partyLabels[name]??[undefined,name];return <External key={name} href={url}><span className=\"politics-party-name\" data-party={party}>{label}</span></External>})",
    "parties.map(([name,url])=><External key={name} href={url}>{name}</External>)"
  ]
];

export function withoutPoliticsIllustrations(path,value){
 if(!/(?:^|\/)app\/reference-pages\.tsx$/.test(path))return value;
 const source=value.toString();
 if(!source.includes('PoliticsIllustration'))return value;
 let restored=source;
 for(const [newText,oldText] of replacements){
  assert.equal(restored.split(newText).length,2,'Genau eine dokumentierte Änderung aus Auftrag 73');
  restored=restored.replace(newText,oldText);
 }
 return Buffer.isBuffer(value)?Buffer.from(restored):restored;
}

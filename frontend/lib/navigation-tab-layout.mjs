const angle=Math.PI/6;
const sin=Math.sin(angle),cos=Math.cos(angle);

export function navigationTabLayout(textWidths,availableWidth,{minFont=12,maxFont=14,tabHeight=40,gap=0,paddingFactor=.3}={}){
 if(!Array.isArray(textWidths)||!textWidths.length||!Number.isFinite(availableWidth)||availableWidth<=0)return null;
 for(let fontSize=maxFont;fontSize>=minFont;fontSize=Math.round((fontSize-.25)*100)/100){
  const scale=fontSize/maxFont;
  const baseWidths=textWidths.map(width=>Math.ceil(Math.max(0,width)*scale+fontSize*paddingFactor));
  const slotWidths=baseWidths.map(width=>Math.ceil(width*cos+tabHeight*sin+gap));
  const totalWidth=slotWidths.reduce((sum,width)=>sum+width,0);
  if(totalWidth<=availableWidth){
   const height=Math.ceil(Math.max(...baseWidths.map(width=>width*sin+tabHeight*cos))+8);
   return {fontSize,tabHeight,baseWidths,slotWidths,totalWidth,height};
  }
 }
 return null;
}

// A rotated button extends beyond its unrotated width. Reserve its full
// projected width so neighboring hit areas stay separate at every zoom.
export function navigationTabRows(textWidths,availableWidth){
 const tabHeight=44;
 const baseWidths=textWidths.map(width=>Math.ceil(width+20));
 const slotWidths=baseWidths.map(width=>Math.ceil(width*cos+tabHeight*sin+4));
 const rows=[];
 for(const [index,width] of slotWidths.entries()){
  let row=rows.at(-1);
  if(!row||row.width+width>availableWidth){
   row={indices:[],width:0,height:0};
   rows.push(row);
  }
  row.indices.push(index);
  row.width+=width;
  row.height=Math.ceil(Math.max(row.height,baseWidths[index]*sin+tabHeight*cos+10));
 }
 return {rows,baseWidths,slotWidths,tabHeight,availableWidth};
}

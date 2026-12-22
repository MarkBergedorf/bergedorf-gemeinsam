import {readFile} from 'node:fs/promises';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';

export const historyMapEditorialHref='#geschichte?view=map';

const componentPath=new URL('../app/history-map-legend.tsx',import.meta.url);
const source=await readFile(componentPath,'utf8');
const {outputText,diagnostics}=ts.transpileModule(source,{
  fileName:'history-map-legend.tsx',
  compilerOptions:{module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX},
  reportDiagnostics:true,
});
if(diagnostics.length){
  throw Error('Geschichtskartenlegende konnte nicht für die Leseansicht übersetzt werden.');
}
const moduleSource=outputText.replace('"react/jsx-runtime"',JSON.stringify(import.meta.resolve('react/jsx-runtime')));
const {HistoryMapLegend}=await import('data:text/javascript;base64,'+Buffer.from(moduleSource).toString('base64'));

// Make the same legend visible immediately in the static reading view.
export const historyMapLegendHtml=renderToStaticMarkup(createElement(HistoryMapLegend))
  .replace('<details ','<details open="" ');

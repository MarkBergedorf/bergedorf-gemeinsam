/**
 * Only entries created or tagged by the app participate in the header arrows.
 * An entry without an app index (such as the page that opened the site) is
 * never treated as an in-app destination.
 */
export function historyAvailability(index=0,maxIndex=index,pending=false){
 const current=Number.isSafeInteger(index)&&index>=0?index:0;
 const furthest=Number.isSafeInteger(maxIndex)&&maxIndex>=current?maxIndex:current;
 return {canGoBack:!pending&&current>0,canGoForward:!pending&&current<furthest};
}

export const hvvJourneyPlanner='https://www.hvv.de/de/fahrplaene/fahrplanauskunft';

export function transitDirections(destination){
  if(typeof destination!=='string'||!destination.trim())return null;
  const url=new URL('https://www.google.com/maps/dir/');
  url.search=new URLSearchParams({api:'1',destination:destination.trim(),travelmode:'transit'}).toString();
  return url.href;
}

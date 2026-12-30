import records from './social-directory-researched.json' with {type:'json'};

const providers={
 jgsz:'Jugendgruppen-Segelzentrum Dove-Elbe e.V.',
 seeyou:'Stiftung Familienorientierte Nachsorge Hamburg SeeYou',
 landfrauen:'LandFrauenverband Hamburg e.V. – Ortsverein Marschlande',
 amt:'Bezirksamt Bergedorf',
 alster:'alsterdorf assistenz ost',
 arbeit:'hamburger arbeit GmbH',
 awo:'AWO Landesverband Hamburg e.V.',
 begleiter:'Der Begleiter gGmbH',
 dolle:'Dolle Deerns e.V.',
 drk:'DRK Hamburg KiJu gGmbH',
 ensino:'ENSINO',
 frosch:'Froschfamilie',
 greenkids:'Greenkids Neuengamme',
 gsm:'gsm',
 ib:'Internationaler Bund e.V. – IB Nord',
 integ:'Integrationshilfen e.V.',
 invia:'IN VIA Hamburg e.V.',
 jhj:'Jugend hilft Jugend Hamburg e.V.',
 kap:'Ev.-Luth. Auferstehungskirchengemeinde Lohbrügge',
 kiju:'Hamburger Kinder- und Jugendhilfe e.V.',
 kiku:'KIKU Kinderkulturhaus',
 kooperation:'HaKiJu, Kirche und Leben mit Behinderung Hamburg',
 lmb:'Leben mit Behinderung Hamburg',
 marschkirche:'Ev.-luth. Kirchengemeinde Marschlande',
 vierkirche:'Kirche in Vierlanden',
 muetter:'Leben mit Kindern – Mütterzentrum Bergedorf e.V.',
 ngk:'Nummer gegen Kummer e.V.',
 oha:'OHA! Verstärker für Kinder- und Jugendrechte',
 perle:'Praxis Perlentaucher',
 pestalozzi:'Pestalozzi Stiftung Hamburg',
 pfiff:'PFIFF gGmbH',
 sprung:'Sprungbrett e.V.',
 tsg:'TSG Bergedorf von 1860 e.V.',
 unser:'unserHaus e.V.',
 vzhh:'Verbraucherzentrale Hamburg',
 wabe:'WABE e.V.',
 warwisch:'Haus Warwisch e.V.',
};

export const researchedSocialFacilities=records.map(record=>({
 id:record.id,name:record.name,provider:providers[record.providerId],source:record.source,
 address:record.address,routeDestination:record.routeDestination,district:record.district,access:record.access,checkedOn:record.checkedOn??'2026-12-29',additionalSources:record.additionalSources,
 lat:record.lat,lon:record.lon,positionUrl:record.positionUrl,externalLocation:record.externalLocation,
}));

export const researchedSocialOffers=records.map(({
 id,name,description,keywords=[],category,audiences,phone,email,areas=[],format,cost,minAge,maxAge,stepFree,registration,hours,languages=[],additionalFacilityIds,contactHint,contactAddress,contacts,fax,contactUrl,relatedFacilityId,
})=>({
 id,facilityId:id,name,description,keywords,category,audiences,phone,email,areas,format,cost,minAge,maxAge,stepFree,registration,hours,languages,additionalFacilityIds,contactHint,contactAddress,contacts,fax,contactUrl,relatedFacilityId,
}));

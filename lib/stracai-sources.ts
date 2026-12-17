// Fixed, reviewed destinations. Admin selects IDs, never arbitrary fetch URLs.
export const WEB_SOURCES=[
 {id:"carnevali",label:"Carnevali.ch",url:"https://www.carnevali.ch/index.php",terms:["carnevali","calendario","ticino","date","quando"]},
 {id:"rabadan",label:"Rabadan",url:"https://rabadan.ch/",terms:["rabadan","bellinzona"]},
 {id:"nebiopoli",label:"Nebiopoli",url:"https://www.nebiopoli.ch/",terms:["nebiopoli","chiasso"]},
 {id:"ticino",label:"Ticino Turismo",url:"https://www.ticino.ch/it/blog/carnevale-in-ticino",terms:["ticino","tradizion","turismo"]},
 {id:"swiss",label:"Svizzera Turismo",url:"https://www.myswitzerland.com/it-ch/scoprire-la-svizzera/manifestazioni/manifestazioni-ricerca/-/ticino/?rubrik=carnevali",terms:["calendario","ticino","svizzera","manifestazion"]},
 {id:"arsi",label:"ARSI Ticino",url:"https://arsiticino.ch/links/",terms:["arsi","regnant","guggen","associazion"]},
 {id:"stortason",label:"Stortason",url:"https://stortason.ch/elenco-uscite-guggen-stortason/",terms:["stortason","roré","roveredo"]}
] as const;
export const OFFICIAL_LINKS=[
 {label:"Sito ufficiale",url:"https://stracaganass.com/"},
 {label:"Instagram Stracaganass",url:"https://www.instagram.com/stracaganass/"},
 {label:"Facebook Stracaganass",url:"https://www.facebook.com/Stracaganass"},
 {label:"Stracaganass su Google Maps (ricerca)",url:"https://www.google.com/maps/search/?api=1&query=Stracaganass%20Bellinzona"}
] as const;
export const DEFAULT_SOURCE_IDS=WEB_SOURCES.map(s=>s.id);

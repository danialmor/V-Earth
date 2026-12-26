/* V-Earth additional data-backed bodies: standalone catalog; no existing view state is changed. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VEarthPlanetaryExtra=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const physical='https://ssd.jpl.nasa.gov/planets/phys_par.html';
const mercBase='https://trek.nasa.gov/tiles/Mercury/EQ/Mercury_MESSENGER_MDIS_Basemap_EnhancedColor_Mosaic_Global_665m/1.0.0';
const venBase='https://trek.nasa.gov/tiles/Venus/EQ/Venus_Magellan_C3-MDIR_Global_Mosaic_2025m/1.0.0';
const previewManifest={
  "mercury": {
    "body": "mercury",
    "size": 275073,
    "width": 512,
    "height": 256,
    "sha256": "6b55cd811ee1dd27d70fb2fca25448799dc1af47284d5f2b49ac015f332b6dec",
    "sources": [
      {
        "url": "https://trek.nasa.gov/tiles/Mercury/EQ/Mercury_MESSENGER_MDIS_Basemap_EnhancedColor_Mosaic_Global_665m/1.0.0/default/default028mm/0/0/0.jpg",
        "sha256": "cf6d1175bffe833c303e84193bb9372efe0e457e3052a5e5571392f7e043c168",
        "bytes": 70201,
        "cors": "*"
      },
      {
        "url": "https://trek.nasa.gov/tiles/Mercury/EQ/Mercury_MESSENGER_MDIS_Basemap_EnhancedColor_Mosaic_Global_665m/1.0.0/default/default028mm/0/0/1.jpg",
        "sha256": "0072a13a0ce63095faef13fafd6c8c80dcc500947b739c798d23b036792f4d60",
        "bytes": 70265,
        "cors": "*"
      }
    ]
  },
  "venus": {
    "body": "venus",
    "size": 160639,
    "width": 512,
    "height": 256,
    "sha256": "583ee72aba9cd8795769916969615f1abd0f5dd6ea14c970c5a7cefe6bb86556",
    "sources": [
      {
        "url": "https://trek.nasa.gov/tiles/Venus/EQ/Venus_Magellan_C3-MDIR_Global_Mosaic_2025m/1.0.0/default/default028mm/0/0/0.png",
        "sha256": "5b837aba24fbae0080f6a171d498596adf400783fcf7de6d12d8d21c89a0fbc5",
        "bytes": 59224,
        "cors": "*"
      },
      {
        "url": "https://trek.nasa.gov/tiles/Venus/EQ/Venus_Magellan_C3-MDIR_Global_Mosaic_2025m/1.0.0/default/default028mm/0/0/1.png",
        "sha256": "e73211662db3201c571434883f4801529c5ff30db147bf436f7725e83d636f6b",
        "bytes": 56976,
        "cors": "*"
      }
    ]
  },
  "saturn": {
    "body": "saturn",
    "size": 310171,
    "width": 874,
    "height": 437,
    "sha256": "fbb2265bb4bad9a6f75fd90063e7d705dfc520c1ac73cbd3be6335c970702722",
    "sources": [
      {
        "url": "https://atmos.nmsu.edu/PDS/data/PDS4/co_iss_global-maps/browse/Browse_Cassini_ISS_RGB_Saturn_global_color_map_original.png",
        "sha256": "0b572f70ddc6620fd11f3c39a2e38b62c9e0006aece82da1d1ed328db8736bd7",
        "bytes": 387085,
        "cors": null
      }
    ]
  }
};
const localPreviews={mercury:'data/planetary-extra-mercury-overview.png',venus:'data/planetary-extra-venus-overview.png',saturn:'data/planetary-extra-saturn-cloud-map.png'};
const bodies={
 mercury:{name:'Mercury',radius:2439.4,classification:'Rocky planet',radiusSource:physical,
  url:localPreviews.mercury,local:true,source:mercBase+'/WMTSCapabilities.xml',credit:'NASA/Johns Hopkins APL/Carnegie Science · USGS Astrogeology · NASA/JPL Mercury Trek',
  note:'MESSENGER MDIS enhanced-color global mosaic. Multispectral color enhancement, not human-eye color. Level-0 overview only (512 × 256), not the source product’s native 665 m/pixel. Spherical reference, no terrain or survey.',geo:true},
 venus:{name:'Venus',radius:6051.8,classification:'Rocky planet',radiusSource:physical,
  url:localPreviews.venus,local:true,source:venBase+'/WMTSCapabilities.xml',credit:'NASA Magellan SAR · USGS / NASA/JPL Venus Trek',
  note:'Magellan C3-MIDR radar mosaic. Radar backscatter, not visible-light photography; missing/transparent observations remain missing. Level-0 overview (512 × 256), not native 2,025 m/pixel.',geo:true},
 jupiter:{name:'Jupiter',radius:69911,classification:'Gas giant',radiusSource:physical,
  url:'https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia07/pia07782/PIA07782.jpg',
  source:'https://science.nasa.gov/photojournal/cassinis-best-maps-of-jupiter-cylindrical-map/',credit:'NASA/JPL/Space Science Institute · Cassini ISS · Dec 11–12, 2000 · PIA07782',
  note:'Cylindrical global cloud-top mosaic, not solid ground and not live weather. Near-infrared and blue images combined for near-visual color; poles less clear. Original 3601 × 1801 JPEG. Texture orientation is approximate; no geographic registration is asserted.',geo:false},
 saturn:{name:'Saturn',radius:58232,classification:'Gas giant',radiusSource:physical,url:localPreviews.saturn,local:true,
  source:'https://atmos.nmsu.edu/PDS/data/PDS4/co_iss_global-maps/browse/Browse_Cassini_ISS_RGB_Saturn_global_color_map_original.xml',
  credit:'NASA Planetary Data System Atmospheres · Li et al., Cassini ISS Global Maps of Jupiter and Saturn, DOI 10.17189/rkkb-6y30',
  note:'Cassini RGB atmosphere map, Aug 11, 2011. Lossless 874 × 437 crop of PDS browse plot, removing axes and labels only; black belts/polar strips are source coverage gaps and source equator guide remains. Not ground, not live, rings not represented by this map. Longitude center 180° west; no registered coordinates asserted here.',geo:false},
 pluto:{name:'Pluto',radius:1188.3,classification:'Dwarf planet',radiusSource:physical,
  url:'https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia20/pia20658/PIA20658.jpg',
  source:'https://science.nasa.gov/photojournal/pluto-a-global-perspective/',credit:'NASA/Johns Hopkins APL/Southwest Research Institute · New Horizons LORRI · PIA20658',
  note:'Panchromatic global map based on July 7–14, 2015 flyby imagery; encounter hemisphere near center ~235 m/pixel, far-side imagery ~30 km/pixel; gaps and unequal coverage remain. Original 2400 × 1200 JPEG. Charon-facing side at edges; center anti-Charon. Geographic coordinates are not asserted.',geo:false}
};
function liveTiles(body,base,ext,maxLevel,nativeMetres,crs){
 const b=bodies[body];return {...b,id:body+'-trek-live',label:body==='mercury'?'MESSENGER MDIS · global live overview':'Magellan SAR · global live overview',url:base,local:false,tiles:base+'/default/default028mm/0/{y}/{x}.'+ext,cols:2,rows:1,tileSize:256,tileLevel:0,maxLevel,nativeMetres,crs,fallbackUrl:b.url,previewUrl:b.url};
}
const sources={
 mercury:[liveTiles('mercury',mercBase,'jpg',7,665,'urn:ogc:def:crs:IAU2000::19900'),{...bodies.mercury,id:'mercury-local-preview',label:'MESSENGER MDIS · hosted overview'}],
 venus:[liveTiles('venus',venBase,'png',5,2025,'urn:ogc:def:crs:TREK::104902'),{...bodies.venus,id:'venus-local-preview',label:'Magellan SAR · hosted overview'}],
 jupiter:[{...bodies.jupiter,id:'jupiter-cassini-cloud',label:'Cassini global clouds (2000)'}],
 saturn:[{...bodies.saturn,id:'saturn-cassini-cloud',label:'Cassini RGB atmosphere (2011) · PDS browse'}],
 pluto:[{...bodies.pluto,id:'pluto-new-horizons',label:'New Horizons global mosaic (2015)'}]
};
const bodyInfo={
 mercury:{facts:'Smallest and innermost rocky planet. Impact-cratered terrain, a very thin exosphere, and extreme temperature variations. Mean spherical radius is a reference only.',factsUrl:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html',roverText:'No surface rover missions are listed.',rovers:[],milestones:[
 ['1974–1975','Mariner 10 · USA','Successful three Mercury flybys; first close-up imagery.','https://science.nasa.gov/mission/mariner-10/'],
 ['2011–2015','MESSENGER · USA','First Mercury orbiter, full mapping and surface composition; planned end-of-mission impact April 30, 2015.','https://science.nasa.gov/mission/messenger/']],failures:[]},
 venus:{facts:'Rocky planet beneath dense clouds and a thick predominantly carbon-dioxide atmosphere; radar reveals the solid surface.',factsUrl:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html',roverText:'No surface rover missions are listed; landers and probes are included under missions.',rovers:[],milestones:[
 ['1962-12-14','Mariner 2 · USA','First successful interplanetary science flyby.','https://science.nasa.gov/mission/mariner-2/'],
 ['1970','Venera 7 · USSR','Successful Venus surface landing and transmission.','https://science.nasa.gov/venus/exploration/'],
 ['1978','Pioneer Venus 1 · USA','First US Venus orbiter.','https://science.nasa.gov/venus/exploration/'],
 ['1990–1994','Magellan · USA','Successful SAR mapping and gravity science; planned atmospheric entry October 13, 1994.','https://science.nasa.gov/mission/magellan/']],failures:[['1962-07-22','Mariner 1 · USA','Launch failure; spacecraft did not reach Venus.','https://science.nasa.gov/mission/mariner-1/']]},
 jupiter:{facts:'Largest planet; hydrogen/helium gas giant with no solid surface for a rover. This map represents historical cloud-top appearance.',factsUrl:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html',roverText:'Gas giant; no ground rovers.',rovers:[],milestones:[
 ['1979-03-05','Voyager 1 · USA','Successful Jovian flyby and imagery of its moons.','https://science.nasa.gov/mission/voyager/voyager-1/'],
 ['1995–2003','Galileo · USA','First Jupiter orbiter and atmospheric descent probe; planned mission-end entry.','https://science.nasa.gov/mission/galileo/'],
 ['2000-12','Cassini · USA/ESA/ASI','Successful Jupiter flyby on its way to Saturn; image mosaic source.','https://science.nasa.gov/mission/cassini/quick-facts/'],
 ['2016-07-04','Juno · USA','Successful Jupiter orbit insertion; gravity, magnetic field and atmosphere science.','https://science.nasa.gov/mission/juno/']],failures:[]},
 saturn:{facts:'Gas giant with a prominent ring system and no solid surface. Colored bands represent clouds; this spherical map does not model its rings or oblateness.',factsUrl:'https://science.nasa.gov/saturn/facts/',roverText:'Gas giant; no surface rovers.',rovers:[],milestones:[
 ['1979-09-01','Pioneer 11 · USA','First successful Saturn flyby.','https://science.nasa.gov/mission/pioneer-11/'],
 ['1980–1981','Voyager 1 and 2 · USA','Successful flybys of Saturn and its ring system.','https://science.nasa.gov/saturn/exploration/'],
 ['2004–2017','Cassini-Huygens · USA/ESA/ASI','First Saturn orbiter; Huygens landed on Titan in 2005. Cassini planned atmospheric entry September 15, 2017.','https://science.nasa.gov/saturn/exploration/']],failures:[]},
 pluto:{facts:'Dwarf planet in the Kuiper Belt, with an icy surface and extremely thin atmosphere. Uneven flyby coverage must not be interpreted as complete high-resolution mapping.',factsUrl:'https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html',roverText:'No lander or rover missions are listed.',rovers:[],milestones:[
 ['2015-07-14','New Horizons · USA','Successful first close Pluto-system flyby; global mosaics are derived from those observations. No Pluto orbit or landing.','https://science.nasa.gov/mission/new-horizons/']],failures:[]}
};
const pending={
 uranus:{name:'Uranus',radius:25362,classification:'Ice giant',radiusSource:physical,reason:'No currently verified actual 2:1 full planetary global map available to this catalog; old JPL simulator illustrations must not be presented as imagery.'},
 neptune:{name:'Neptune',radius:24622,classification:'Ice giant',radiusSource:physical,reason:'No currently verified actual 2:1 full planetary global map available to this catalog; hemisphere images are not stretched as global textures.'}
};
const missions=Object.fromEntries(Object.entries(bodyInfo).map(([k,x])=>[k,{milestones:x.milestones,failures:x.failures}]));
return Object.freeze({bodies,sources,bodyInfo,missions,pending,previewManifest,localPreviews});
});

/* Separate spherical planetary viewer. No Earth geometry, storage or map provider is used. */
(function(){
'use strict';
const extra=typeof module==='object'&&module.exports?require('./planetary-extra-catalog.js'):globalThis.VEarthPlanetaryExtra;
const bodies={
moon:{name:'Moon',radius:1737.4,url:'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_2k.jpg',source:'https://science.nasa.gov/svs/cgi-moon-kit/',credit:'NASA Scientific Visualization Studio · LRO LROC / LOLA · December 2025 color mosaic · 2048 × 1024',note:'Visual color mosaic centered on 0° longitude; polar coverage filled using lower-resolution laser albedo. Spherical reference only, not a terrain or survey model.',geo:true},
mars:{name:'Mars',radius:3389.5,url:'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004400/a004436/mars_cyl_topo2.jpg',source:'https://svs.gsfc.nasa.gov/4436/',credit:'NASA Scientific Visualization Studio · Mars Global Surveyor MOLA · cylindrical elevation map',note:'False-color elevation texture, not optical natural color; spherical mean radius. Texture orientation is approximate and no geographic coordinates are asserted. No 3D terrain.',geo:false}};
const sourceSnapshotUrls={"lroc-color":"https://assets.science.nasa.gov/dynamicimage/assets/science/cds/svs/a000000/a004700/a004720/lroc_color_2k.jpg?fit=clip&w=512&h=256","lroc-color-hd":"https://assets.science.nasa.gov/dynamicimage/assets/science/cds/svs/a000000/a004700/a004720/lroc_color_16bit_srgb_4k.tif?fit=clip&w=512&h=256","lroc-2019":"https://assets.science.nasa.gov/dynamicimage/assets/science/cds/svs/a000000/a004700/a004720/lroc_color_poles_1k.jpg?fit=clip&w=512&h=256","lola-svs":"https://assets.science.nasa.gov/dynamicimage/assets/science/cds/svs/a000000/a004700/a004720/ldem_3_8bit.jpg?fit=clip&w=512&h=256","mola":"https://assets.science.nasa.gov/dynamicimage/assets/science/cds/svs/a000000/a004400/a004436/mars_cyl_topo2.jpg?fit=clip&w=512&h=256"};
const sources={
moon:[
 {id:'lroc-color',label:'LROC color (2025)',...bodies.moon},
 {id:'lroc-color-hd',label:'LROC color (2025) · 4K processed overview',...bodies.moon,url:'https://assets.science.nasa.gov/dynamicimage/assets/science/cds/svs/a000000/a004700/a004720/lroc_color_16bit_srgb_4k.tif?fit=clip&w=4096&h=2048',maxWidth:4096,credit:'NASA SVS · LROC/LOLA · December 2025 color mosaic · NASA 4096 × 2048 JPEG derivative',note:'Opt-in NASA processed 4K visual mosaic; original 2K may look sharper. Not a scientific survey or guaranteed increased surface detail. Source is NASA’s 4K TIFF derivative; color corrections and lower-resolution polar albedo fill apply. No native 8K or 3D terrain.'},
 {id:'lroc-2019',label:'LROC color (2019)',...bodies.moon,url:'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_poles_1k.jpg',credit:'NASA SVS · LROC / LOLA · 2019 color mosaic · 1024 × 512'},
 {id:'wac-gray',label:'LROC WAC grayscale',...trek('Moon','LRO_WAC_Mosaic_Global_303ppd_v02','jpg',256,'NASA/JPL Moon Trek · LRO WAC global mosaic v02','Grayscale optical imagery; overview plus live regional detail when zoomed. Up to 48× camera zoom, only visible tiles, WAC native resolution about 100 m/pixel; missing detail uses the same mosaic overview.')},
 {id:'kaguya',label:'Kaguya TC ortho',...trek('Moon','Kaguya_TCortho_Mosaic_Global_4096ppd','png',256,'JAXA SELENE/Kaguya Terrain Camera · NASA/JPL Moon Trek','Orthorectified optical grayscale mosaic; missing/transparent pixels may occur. Global overview, not native instrument resolution.')},
 {id:'lola-dem',label:'LOLA elevation',...trek('Moon','LRO_LOLA_DEM_Global_128ppd_v04','png',256,'NASA LRO LOLA · NASA/JPL Moon Trek','Grayscale elevation visualization, not optical imagery or a terrain model.')},
 {id:'nac-apollo17',label:'Apollo 17 · NAC local detail',geo:true,source:'https://trek.nasa.gov/tiles/Moon/EQ/M129086118.nd.gcs/1.0.0/WMTSCapabilities.xml',url:'https://trek.nasa.gov/tiles/Moon/EQ/M129086118.nd.gcs/1.0.0/WMTSCapabilities.xml',credit:'NASA LRO LROC Narrow Angle Camera · M129086118 · Apollo 17 region · NASA/JPL Moon Trek',note:'Local NAC image only: hosted exact L14/L15 tiles around Apollo 17 home (27 Dec 2026 UTC), live source for other covered cells. 30.68588°–30.84446°E, 20.02879°–20.36600°N. Level 15 nominal sample ~0.65 m/pixel (not guaranteed native resolution). Dark pixels outside source coverage or failed tiles mean no data; no global substitute shown.'},
 {id:'lola-svs',label:'LOLA elevation (SVS)',...bodies.moon,url:'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/ldem_3_8bit.jpg',credit:'NASA SVS · LRO LOLA elevation preview · 1024 × 512',note:'Grayscale elevation visualization centered at 0° longitude; no terrain geometry or quantitative elevation legend.'}],
mars:[
 {id:'mola',label:'MOLA elevation (false color)',...bodies.mars},
 {id:'viking',label:'Viking visible color mosaic',...trek('Mars','Mars_Viking_MDIM21_ClrMosaic_global_232m','jpg',256,'NASA Viking · USGS MDIM2.1 / NASA Ames colorized mosaic · NASA/JPL Mars Trek','Visible-light colorized mosaic; not exact human vision. Global level-1 overview, not native dataset resolution.')},
 {id:'themis',label:'THEMIS infrared day',...trek('Mars','Mars_MO_THEMIS-IR-Day_mosaic_global_100m_v12_clon0_ly','png',256,'NASA Mars Odyssey THEMIS · NASA/JPL Mars Trek','Daytime infrared mosaic, not visible-light photography or live temperature. Global level-1 overview.')}]};
function trek(body,layer,ext,tileSize,credit,note){
 const base='https://trek.nasa.gov/tiles/'+body+'/EQ/'+layer+'/1.0.0';
 return {url:base,tiles:base+'/default/default028mm/1/{y}/{x}.'+ext,tileSize,cols:4,rows:2,source:base+'/WMTSCapabilities.xml',credit,note,geo:true}
}
function tileUrls(def){if(!def.tiles)return [def.url];return Array.from({length:def.cols*def.rows},(_,i)=>def.tiles.replace('{x}',String(i%def.cols)).replace('{y}',String(Math.floor(i/def.cols))))}
const bodyInfo={
moon:{facts:'Earth’s only natural satellite. Rocky surface with impact craters and basaltic plains; surface gravity roughly one-sixth of Earth’s. Extremely thin exosphere.',factsUrl:'https://science.nasa.gov/moon/facts/',milestones:[
 ['1966','Luna 9 · USSR','First successful soft landing on another celestial body.','https://science.nasa.gov/image-article/apod-1997-september-07-luna-9-first-soft-lander/'],
 ['1970','Luna 16 · USSR','First robotic lunar sample return.','https://science.nasa.gov/photojournal/luna-16/'],
 ['1970','Lunokhod 1 · USSR','First robotic rover to explore a world beyond Earth.','https://science.nasa.gov/moon/missions/'],
 ['1973','Lunokhod 2 · USSR','Successful lunar surface rover.','https://science.nasa.gov/moon/missions/'],
 ['1994','Clementine · USA','Lunar orbiter and global mapping.','https://science.nasa.gov/moon/missions/'],
 ['2007','SELENE/Kaguya · Japan','Lunar orbiter and mapping mission.','https://science.nasa.gov/moon/missions/'],
 ['2009','Lunar Reconnaissance Orbiter · USA','High-resolution lunar mapping.','https://science.nasa.gov/moon/missions/'],
 ['2013','Chang’e 3 / Yutu · China','Successful rover delivery.','https://science.nasa.gov/moon/missions/'],
 ['2019','Chang’e 4 / Yutu-2 · China','First soft landing on the lunar far side.','https://science.nasa.gov/moon/missions/'],
 ['2020','Chang’e 5 · China','Successful lunar sample return.','https://science.nasa.gov/moon/missions/'],
 ['2023','Chandrayaan-3 · India','Successful landing and rover near the lunar south pole.','https://science.nasa.gov/moon/missions/'],
 ['2024','Chang’e 6 · China','First sample return from the lunar far side.','https://science.nasa.gov/moon/missions/']],failures:[
 ['2019','Beresheet · Israel (SpaceIL/IAI)','Landing attempt unsuccessful.','https://science.nasa.gov/moon/missions/'],
 ['2023','Hakuto-R Mission 1 · Japan','Lunar landing unsuccessful.','https://science.nasa.gov/moon/missions/'],
 ['2023','Luna 25 · Russia','Lunar landing unsuccessful.','https://science.nasa.gov/moon/missions/'],
 ['2024','IM-1 · USA','Commercial soft landing succeeded, but tipped over, affecting communications.','https://science.nasa.gov/moon/missions/']]},
mars:{facts:'Fourth planet from the Sun. Rocky, cold desert world with a thin atmosphere; iron-oxide dust gives its red appearance. Two moons: Phobos and Deimos.',factsUrl:'https://science.nasa.gov/mars/facts/',roverText:'Six rovers have successfully operated on the Martian surface. Two confirmed operating as of 26 December 2026: Curiosity and Perseverance. This count excludes stationary landers, unsuccessful rover payloads and the Ingenuity helicopter.',rovers:[
 ['1997','Sojourner · USA','Mission complete.','https://science.nasa.gov/mission/mars-pathfinder/'],
 ['2004','Spirit · USA','Mission complete.','https://science.nasa.gov/mission/mer-spirit/'],
 ['2004','Opportunity · USA','Mission complete.','https://science.nasa.gov/mission/mer-opportunity/'],
 ['2012','Curiosity · USA','Operating; NASA reports December 2026 milestone.','https://science.nasa.gov/mission/msl-curiosity/'],
 ['2021','Perseverance · USA','Operating; normal radio operations resumed December 2026.','https://science.nasa.gov/blogs/mars/2026/12/11/nasas-perseverance-returns-to-normal-radio-operations/'],
 ['2021','Zhurong · China','Dormant since May 2022; no resumed operation verified.','https://english.cas.cn/newsroom/news--archives/2023/cas-in-media/202311/t20231113_1128607.shtml']],milestones:[
 ['1976','Viking 1 and 2 · USA','Successful stationary landings and surface experiments.','https://science.nasa.gov/mission/viking/'],
 ['1997','Pathfinder / Sojourner · USA','Delivered the first successful Mars rover.','https://science.nasa.gov/mission/mars-pathfinder/'],
 ['2004','Spirit and Opportunity · USA','Twin robotic surface exploration missions.','https://science.nasa.gov/mission/mars-exploration-rovers-spirit-and-opportunity/'],
 ['2008','Phoenix · USA','Stationary polar lander.','https://science.nasa.gov/planetary-science/programs/mars-exploration/mission-timeline/how-we-land-on-mars/'],
 ['2012','Curiosity · USA','Rover investigating past habitable settings.','https://science.nasa.gov/mission/msl-curiosity/'],
 ['2018','InSight · USA','Stationary lander investigating interior structure.','https://science.nasa.gov/mission/insight/'],
 ['2021','Perseverance · USA','Rover collecting rock and regolith samples.','https://science.nasa.gov/mission/mars-2020-perseverance/'],
 ['2021','Ingenuity · USA','First powered, controlled flight on another planet; helicopter, not rover.','https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/'],
 ['2021','Tianwen-1 / Zhurong · China','Rover landed in Utopia Planitia.','https://science.nasa.gov/photojournal/the-zhurong-rover-explores-utopia-planitia/']],failures:[
 ['1999','Mars Climate Orbiter · USA','Lost during orbit insertion; navigation error involved incompatible measurement units.','https://science.nasa.gov/mission/mars-climate-orbiter/'],
 ['1999','Mars Polar Lander · USA','Lost during descent. Investigation identified probable premature engine shutdown, not a confirmed observed cause.','https://science.nasa.gov/mission/mars-polar-lander-deep-space-2/'],
 ['2016','Schiaparelli · ESA','Landing failed; inquiry identified erroneous altitude estimation after inertial data saturation.','https://www.esa.int/articles/schiaparelli-landing-investigation-completed']]}}
// Actual photographs: NASA Photojournal and public-domain HiRISE imagery. CNSA ground selfie linked without embedding.
const roverCards=[
 {
  "image": "https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia00/pia00638/PIA00638.jpg?fit=clip&h=480&w=640",
  "photo": "https://science.nasa.gov/photojournal/sojourner-near-barnacle-bill/",
  "credit": "NASA/JPL · PIA00638 · 1997 surface photograph",
  "power": "Solar array with non-rechargeable backup batteries.",
  "powerUrl": "https://www-robotics.jpl.nasa.gov/what-we-do/flight-projects/pathfinder/",
  "story": "The first successful mobile rover investigated rocks and soils around Pathfinder for 83 days. Contact ended in September 1997 when the lander relay stopped working; exact cause of the lander loss is uncertain. Mission closed March 1998.",
  "storyUrl": "https://science.nasa.gov/solar-system/mars-pathfinder-winds-down-after-phenomenal-mission/"
 },
 {
  "image": "https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia16/pia16442/PIA16442.jpg?fit=clip&h=480&w=640",
  "photo": "https://science.nasa.gov/photojournal/spirit-mars-rover-in-mcmurdo-panorama-polar-projection/",
  "credit": "NASA/JPL-Caltech/Cornell Univ./Arizona State Univ. · PIA16442 · 2006 polar self-portrait",
  "power": "Solar panels and rechargeable batteries.",
  "powerUrl": "https://science.nasa.gov/mission/mer-spirit/",
  "story": "Explored Gusev Crater for over six years, including evidence of ancient water. It became trapped in soft soil in 2009, could not tilt its solar panels toward the winter Sun and last communicated in March 2010. Recovery efforts ended in 2011.",
  "storyUrl": "https://science.nasa.gov/mission/mer-spirit/"
 },
 {
  "image": "https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia22/pia22222/PIA22222.jpg?fit=clip&h=480&w=640",
  "photo": "https://science.nasa.gov/photojournal/opportunitys-first-selfie/",
  "credit": "NASA/JPL-Caltech · PIA22222 · 2018 self-portrait (camera focus limited)",
  "power": "Solar panels and rechargeable batteries.",
  "powerUrl": "https://science.nasa.gov/missions/mer/six-things-to-know-about-nasas-opportunity-rover/",
  "story": "Explored Meridiani Planum and found mineral evidence of past water. A massive dust storm blocked sunlight; final contact was June 2018. NASA ended recovery efforts in February 2019 after nearly 15 years of surface exploration.",
  "storyUrl": "https://science.nasa.gov/missions/mer/nasas-opportunity-rover-mission-on-mars-comes-to-end/"
 },
 {
  "image": "https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia24/pia24543/PIA24543.jpg?fit=clip&h=480&w=640",
  "photo": "https://science.nasa.gov/photojournal/curiositys-selfie-at-mont-mercou/",
  "credit": "NASA/JPL-Caltech/MSSS · PIA24543 · 2021 stitched surface selfie",
  "power": "MMRTG converts heat from natural plutonium-238 decay into electricity and charges rechargeable batteries.",
  "powerUrl": "https://www.jpl.nasa.gov/news/press_kits/mars_2020/landing/mission/spacecraft/power/",
  "story": "Investigates whether ancient Mars could support microbial life in Gale Crater. It found evidence of past habitable settings and continues surface exploration (confirmed December 2026).",
  "storyUrl": "https://science.nasa.gov/mission/msl-curiosity/"
 },
 {
  "image": "https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia24/pia24542/PIA24542.jpg?fit=clip&h=480&w=640",
  "photo": "https://science.nasa.gov/photojournal/perseverances-selfie-with-ingenuity/",
  "credit": "NASA/JPL-Caltech/MSSS · PIA24542 · 2021 stitched selfie with Ingenuity",
  "power": "MMRTG (plutonium-238 decay heat converted to electricity) and two rechargeable lithium-ion batteries.",
  "powerUrl": "https://www.jpl.nasa.gov/news/press_kits/mars_2020/landing/mission/spacecraft/power/",
  "story": "Explores Jezero Crater, seeking signs of ancient microbial life and collecting rock and regolith samples. Deployed the Ingenuity helicopter. Confirmed operating December 2026.",
  "storyUrl": "https://science.nasa.gov/mission/mars-2020-perseverance/"
 },
 {
  "image": "https://static.uahirise.org/images/2021/details/cut/ESP_069665_2055-1.jpg",
  "photo": "https://www.uahirise.org/ESP_069665_2055",
  "credit": "NASA/JPL-Caltech/UArizona · HiRISE · 6 June 2021 orbital photograph; rover is the small feature south of lander",
  "power": "Four solar panels; no radioisotope electrical generator stated by CNSA.",
  "powerUrl": "https://www.cnsa.gov.cn/english/n6465652/n6465653/c6812005/content.html",
  "story": "China’s first successful Mars rover explored Utopia Planitia for nearly a year, including geology and potential water/ice. It entered dormancy in May 2022; dust on the solar panels was observed, but the cause of continued dormancy is unconfirmed.",
  "storyUrl": "https://english.cas.cn/newsroom/news--archives/2023/cas-in-media/202311/t20231113_1128607.shtml",
  "extraPhoto": "https://www.cnsa.gov.cn/english/n6465652/n6465653/c6840321/content.html"
 }
];
const lunarRoverRows=[["1970","Lunokhod 1 · USSR","Mission ended October 1971.","https://science.nasa.gov/image-article/apod-1999-january-09-lunokhod-moon-robot/"],["1973","Lunokhod 2 · USSR","Mission ended June 1973.","https://lroc.im-ldi.com/images/699?language=english"],["2013","Yutu · China","Mobility failed January 2014; data continued afterward.","https://www.cnsa.gov.cn/english/n6465652/n6465653/c6480085/content.html"],["2019","Yutu-2 · China","Operations confirmed in January 2023; latest current status not verified.","https://english.cas.cn/newsroom/news--archives/2023/cas-in-media/202301/t20230128_1126651.shtml"],["2023","Pragyan · India","One lunar-day mission completed; sleep mode September 2023.","https://www.isro.gov.in/ISRO_EN/Chandrayaan3.html?timeline=timeline"],["2024","LEV-1 · Japan","Surface demonstration completed.","https://darts.isas.jaxa.jp/en/missions/slim"],["2024","LEV-2 / SORA-Q · Japan","Surface demonstration completed.","https://www.ihub-tansa.jaxa.jp/english/LEV2_en.html"],["2024","Chang’e-6 mini rover · China","Autonomous photography demonstrated June 2024.","https://www.cnsa.gov.cn/english/n6465652/n6465653/c10546977/content.html"]];
const lunarRoverCards=[
 {
  "image": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/79/Soviet_moonrover.JPG/330px-Soviet_moonrover.JPG",
  "photo": "https://commons.wikimedia.org/wiki/File:Soviet_moonrover.JPG",
  "credit": "Design reference: museum mock-up photo (not flight rover) · Petar Milošević · CC BY-SA 3.0",
  "license": "https://creativecommons.org/licenses/by-sa/3.0/",
  "extraPhoto": "https://lroc.im-ldi.com/images/402",
  "extraLabel": "Actual rover orbital photograph ↗",
  "power": "Solar cells in the hinged lid supplied electricity.",
  "powerUrl": "https://ntrs.nasa.gov/api/citations/20000025059/downloads/20000025059.pdf",
  "story": "First successful uncrewed rover on another world. Explored Mare Imbrium over 322 Earth days; after September 1971 lunar night, communications failed. A retroreflector remains usable as a passive target.",
  "storyUrl": "https://lroc.im-ldi.com/images/402"
 },
 {
  "image": "https://upload.wikimedia.org/wikipedia/commons/0/0d/Lunokhod-2_model.jpg",
  "photo": "https://commons.wikimedia.org/wiki/File:Lunokhod.jpg",
  "credit": "Design reference: exhibition model photo (not flight rover) · HPH · CC BY-SA 3.0",
  "license": "https://creativecommons.org/licenses/by-sa/3.0/",
  "extraPhoto": "https://lroc.im-ldi.com/images/699?language=english",
  "extraLabel": "Actual rover orbital photograph ↗",
  "power": "Solar cells and rechargeable batteries.",
  "powerUrl": "https://ntrs.nasa.gov/api/citations/20220018433/downloads/Survive%20the%20Night%20Dust%20Presentation%20-dec2022%20-%20v4.pdf",
  "story": "Second Soviet rover explored the Le Monnier region and measured geology, soil properties and radiation. Operations ended June 1973 following rover failure; precise mechanism not asserted here.",
  "storyUrl": "https://lroc.im-ldi.com/images/699?language=english"
 },
 {
  "image": "https://upload.wikimedia.org/wikipedia/commons/5/55/Yutu_rover.jpg",
  "photo": "https://commons.wikimedia.org/wiki/File:Yutu_rover.jpg",
  "credit": "Actual surface photo · Science and Application Center for Moon and Deep Space Exploration / IHEP CAS · CC BY 4.0 · cropped from published figure",
  "license": "https://creativecommons.org/licenses/by/4.0/",
  "extraPhoto": "https://doi.org/10.1093/nsr/nwx141",
  "extraLabel": "Original research figure ↗",
  "power": "Solar panels supplied electrical energy.",
  "powerUrl": "https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/l/LROC_rovers_of_the_solar_system.pdf",
  "story": "China’s first lunar rover measured volcanic basalt and other surface materials. A mechanical abnormality stopped movement in January 2014; instruments continued sending data. Final mission-era communications were in 2016.",
  "storyUrl": "https://www.cnsa.gov.cn/english/n6465652/n6465653/c6480085/content.html"
 },
 {
  "image": "https://upload.wikimedia.org/wikipedia/commons/5/54/Yutu-2_leaving_Chang_e-4-iau1901a.jpg",
  "photo": "https://commons.wikimedia.org/wiki/File:Yutu-2_leaving_Chang_e-4-iau1901a.jpg",
  "credit": "Actual surface photo · CNSA via IAU · iau1901a cropped · CC BY 4.0",
  "license": "https://creativecommons.org/licenses/by/4.0/",
  "extraPhoto": "https://science.nasa.gov/image-article/apod-2019-january-5-yutu-2-on-the-farside/",
  "extraLabel": "NASA mission image source ↗",
  "power": "Solar panels; pauses during lunar night and excessive midday heat.",
  "powerUrl": "https://english.cas.cn/newsroom/news--archives/2023/cas-in-media/202301/t20230128_1126651.shtml",
  "story": "First rover on the lunar far side, operating in Von Kármán crater and studying subsurface layers. CAS reported more than four years of operations in January 2023. No newer active-state confirmation is asserted.",
  "storyUrl": "https://english.cas.cn/newsroom/cas_media/202002/t20200228_230272.shtml"
 },
 {
  "image": "https://www.isro.gov.in/media_isro/image/index/Chandrayaan3/Picture11.jpg.webp",
  "photo": "https://www.isro.gov.in/ISRO_EN/Chandrayaan3_Details.html",
  "credit": "ISRO official ground photograph · Chandrayaan-3 rover · ISRO copyright policy permits reproduction",
  "license": "https://www.isro.gov.in/Copyright_Policy.html",
  "extraPhoto": "https://www.isro.gov.in/ISRO_EN/Chandrayaan3.html?timeline=timeline",
  "extraLabel": "Actual lunar deployment imagery ↗",
  "power": "50 W solar power; designed for a lunar day (~14 Earth days).",
  "powerUrl": "https://www.isro.gov.in/ISRO_EN/Chandrayaan3_Details.html",
  "story": "India’s first successful lunar rover, deployed after Vikram’s August 2023 landing near the lunar south pole. Measured elemental composition and completed the planned mission; sleep mode began in September. Resumed operations not verified.",
  "storyUrl": "https://www.isro.gov.in/ISRO_EN/Release_of_Chandrayaan-3_science_data_to_the_Scientific_Community.html"
 },
 {
  "image": "https://upload.wikimedia.org/wikipedia/commons/8/8d/SLIM-LEV1-LEV2-JAXA-SagamiharaCampus-AdvancedFacilityForSpaceExploration-SpaceExplorationField.jpg",
  "photo": "https://commons.wikimedia.org/wiki/File:SLIM-LEV1-LEV2-JAXA-SagamiharaCampus-AdvancedFacilityForSpaceExploration-SpaceExplorationField.jpg",
  "credit": "Design reference: LEV-1 center, LEV-2 left; life-size display models at JAXA · テレストレラッソ · CC BY-SA 4.0",
  "license": "https://creativecommons.org/licenses/by-sa/4.0/",
  "power": "Electrical power architecture not verified in the cited JAXA source.",
  "powerUrl": "https://darts.isas.jaxa.jp/en/missions/slim",
  "story": "Small hopping robot deployed before SLIM landed. Demonstrated autonomous lunar operation and relayed the image data from LEV-2 to Earth. No ongoing operations asserted.",
  "storyUrl": "https://www.isas.jaxa.jp/en/topics/files/SLIM-press-briefing-20241226.pdf"
 },
 {
  "image": "https://upload.wikimedia.org/wikipedia/commons/b/b2/SORAQ-FrontView.jpg",
  "photo": "https://commons.wikimedia.org/wiki/File:SORAQ-FrontView.jpg",
  "credit": "Design reference: SORA-Q display model in deployed shape at JAXA · テレストレラッソ · CC BY-SA 4.0",
  "license": "https://creativecommons.org/licenses/by-sa/4.0/",
  "power": "Electrical power architecture not verified in the cited JAXA source.",
  "powerUrl": "https://www.ihub-tansa.jaxa.jp/english/LEV2_en.html",
  "story": "Palm-sized transforming wheeled rover, deployed before SLIM's landing. Autonomously navigated, photographed SLIM and sent the image via LEV-1. Confirmed successful short-duration demonstration, not ongoing.",
  "storyUrl": "https://www.ihub-tansa.jaxa.jp/english/LEV2_en.html"
 },
 {
  "image": null,
  "photo": "https://www.cnsa.gov.cn/n6758823/n6758838/c10583520/content.html",
  "credit": "CNSA mission report / design photographs (linked; reproduction license not verified)",
  "power": "Power source not verified in the cited CNSA report.",
  "powerUrl": "https://www.cnsa.gov.cn/n6758823/n6758838/c10583520/content.html",
  "story": "A small mobile camera robot deployed from the Chang’e-6 lander autonomously photographed the lander-ascender assembly on June 3, 2024. The mission achieved its first far-side sample return. No live rover operation asserted.",
  "storyUrl": "https://www.cnsa.gov.cn/english/n6465652/n6465653/c10546977/content.html"
 }
];
// Full-body close-up published under CC BY 3.0 in the Commons permanent file revision; the operational CNSA original is separately linked.
roverCards[5]={...roverCards[5],image:'https://upload.wikimedia.org/wikipedia/commons/d/d4/Zhurong-with-lander-selfie_%28cropped%29.png',photo:'https://commons.wikimedia.org/w/index.php?title=File:Zhurong-with-lander-selfie_(cropped).png&oldid=1000057328',credit:'Actual 2021 surface selfie (crop) · CNSA / China News Service via Wikimedia Commons · CC BY 3.0',license:'https://creativecommons.org/licenses/by/3.0/',extraLabel:'CNSA original ground selfie ↗',fallbackImage:'https://static.uahirise.org/images/2021/details/cut/ESP_069665_2055-1.jpg',fallbackPhoto:'https://www.uahirise.org/ESP_069665_2055',fallbackCredit:'NASA/JPL-Caltech/UArizona · HiRISE · orbital photo; rover is small feature south of lander'};
const galleryFeed='https://mars.nasa.gov/rss/api/';
const cameraSearchGroups=Object.freeze({
 mars2020:{navigation:'NAVCAM_LEFT|NAVCAM_RIGHT|FRONT_HAZCAM_LEFT_A|FRONT_HAZCAM_RIGHT_A|FRONT_HAZCAM_LEFT_B|FRONT_HAZCAM_RIGHT_B|REAR_HAZCAM_LEFT|REAR_HAZCAM_RIGHT',landscape:'MCZ_LEFT|MCZ_RIGHT',closeup:'SHERLOC_WATSON|SHERLOC_ACI|PIXL_MCC',remote:'SUPERCAM_RMI',atmosphere:'SKYCAM',engineering:'CACHECAM|LCAM|EDL_PUCAM1|EDL_PUCAM2|EDL_PUCAM3|EDL_DDCAM|EDL_RDCAM|EDL_RUCAM|PIXL_ENGINEERING'},
 msl:{navigation:'NAV_LEFT_A|NAV_LEFT_B|NAV_RIGHT_A|NAV_RIGHT_B|FHAZ_LEFT_A|FHAZ_LEFT_B|FHAZ_RIGHT_A|FHAZ_RIGHT_B|RHAZ_LEFT_A|RHAZ_LEFT_B|RHAZ_RIGHT_A|RHAZ_RIGHT_B',landscape:'MAST_LEFT|MAST_RIGHT',closeup:'MAHLI',remote:'CHEMCAM_RMI|CHEMCAM',engineering:'MARDI'}
});
function galleryUrl(category,page=0,type='all'){if(!['msl','mars2020'].includes(category)||!Number.isInteger(page)||page<0||page>49)throw new Error('Invalid gallery page');const q=Object.hasOwn(cameraSearchGroups[category],type)?cameraSearchGroups[category][type]:null;return galleryFeed+'?feed=raw_images&category='+category+'&feedtype=json&ver=1.2&num=20&page='+page+'&order=sol+desc'+(q?'&search='+encodeURIComponent(q):'')}
function officialMarsUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='mars.nasa.gov'&&!u.username&&!u.password?u.href:null}catch(_){return null}}
const galleryTypes=Object.freeze({all:'All cameras',navigation:'Navigation / hazard avoidance',landscape:'Landscape / Mastcam',closeup:'Close-up science instrument',remote:'Remote micro-imaging',atmosphere:'Atmosphere / SkyCam',engineering:'Engineering / sample / descent',unknown:'Unclassified'});
function classifyCamera(value){
 const k=String(value||'').trim().toUpperCase().replace(/[- ]+/g,'_');
 if(/^(NAV(?:CAM)?(?:_|$)|(?:FRONT_|REAR_)?HAZ(?:CAM)?(?:_|$)|FHAZ(?:_|$)|RHAZ(?:_|$))/.test(k))return 'navigation';
 if(/^(MAST(?:CAM)?(?:_|$)|MCZ(?:_|$)|ZCAM(?:_|$))/.test(k))return 'landscape';
 if(/^(MAHLI(?:_|$)|WATSON(?:_|$)|SHERLOC_(?:WATSON|ACI)(?:_|$)|PIXL_MCC(?:_|$))/.test(k))return 'closeup';
 if(/^(CHEMCAM(?:_RMI)?(?:_|$)|SUPERCAM_RMI(?:_|$)|RMI(?:_|$))/.test(k))return 'remote';
 if(/^SKYCAM(?:_|$)/.test(k))return 'atmosphere';
 if(/^(CACHECAM(?:_|$)|MARDI(?:_|$)|EDL(?:_|$)|LCAM(?:_|$)|PIXL_ENGINEERING(?:_|$)|HELI_(?:NAV|RTE)(?:_|$))/.test(k))return 'engineering';
 return 'unknown';
}
function filterGalleryRows(rows,type){return type==='all'?rows:rows.filter(p=>classifyCamera(p.camera)===type)}
const marsPhotojournal='https://science.nasa.gov/feed/photojournal/gallery/mars/';
function parsePhotoHighlights(xml,Parser=typeof DOMParser!=='undefined'?DOMParser:null){
 if(!Parser||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Unsupported NASA feed');
 const doc=new Parser().parseFromString(xml,'application/xml');if(doc.querySelector('parsererror')||doc.documentElement?.localName!=='rss')throw Error('Unexpected NASA Photojournal feed');
 return Array.from(doc.querySelectorAll('channel > item')).slice(0,20).flatMap(x=>{
  try{const u=new URL(x.querySelector('link')?.textContent?.trim());if(u.origin!=='https://science.nasa.gov'||!u.pathname.startsWith('/photojournal/'))return [];
  const title=x.querySelector('title')?.textContent?.trim().slice(0,180);if(!title)return [];const t=Date.parse(x.querySelector('pubDate')?.textContent||'');return [{title,url:u.href,published:Number.isFinite(t)?new Date(t).toISOString().slice(0,10):'Date not supplied'}]}catch(_){return []}
 }).slice(0,8);
}
function normalizePhotos(data){if(!Array.isArray(data?.images))throw new Error('Unexpected image feed');return data.images.slice(0,20).flatMap(x=>{const thumb=officialMarsUrl(x.image_files?.small||x.image_files?.medium),image=officialMarsUrl(x.image_files?.large||x.image_files?.medium),link=officialMarsUrl(x.link);if(!thumb||!image||!link)return [];return [{id:String(x.imageid||image),thumb,image,link,sol:Number.isInteger(x.sol)?x.sol:null,camera:String(x.camera?.instrument||'Not supplied'),captured:String(x.date_taken_utc||'Not supplied'),received:String(x.date_received||'Not supplied'),title:String(x.title||'Raw image'),credit:String(x.credit||'NASA/JPL-Caltech')} ]})}
const radians=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=n=>((n+180)%360+360)%360-180;
const view={lon:0,lat:0,zoom:1};
function renderMetrics(cssWidth,cssHeight,zoom=1,low=false,dpr=1){
 const cw=Math.max(1,cssWidth),ch=Math.max(1,cssHeight),cap=low?480:1200,pixelCap=low?180000:850000;
 // One scale factor for BOTH dimensions. Match CSS viewport aspect; never stretch a pre-cropped square.
 const scale=Math.min(low?.65:Math.min(dpr||1,1.5),cap/Math.max(cw,ch),Math.sqrt(pixelCap/(cw*ch)));
 const width=Math.max(1,Math.round(cw*scale)),height=Math.max(1,Math.round(ch*scale));
 return {width,height,cx:width/2,cy:height/2,radius:Math.min(width,height)*.46*zoom};
/* Fit is always circular; larger zoom uses the entire rectangular viewport. */
}
function pinchRatio(previous,current){if(previous<=4||current<=4)return 1;return current/previous}
function nextZoom(value,factor,max=6){return clamp(value*factor,.5,max)}

const $=id=>document.getElementById(id);
function pointAt(x,y,lon,lat){
 if(x*x+y*y>1)return null;
 const z=Math.sqrt(Math.max(0,1-x*x-y*y)),p=lat*radians,l=lon*radians,cl=Math.cos(l),sl=Math.sin(l),cp=Math.cos(p),sp=Math.sin(p);
 const a=z*cp*cl-x*sl-y*sp*cl,b=z*cp*sl+x*cl-y*sp*sl,c=z*sp+y*cp;
 return [wrap(Math.atan2(b,a)/radians),Math.asin(clamp(c,-1,1))/radians,z];
}
// Official EQ WMTS grid: 2:1, longitude -180..180, latitude north to south.
function wacTileAt(lon,lat,level){
 const cols=2**(level+1),rows=2**level,u=((lon+180)%360+360)%360/360*cols,v=clamp((90-lat)/180*rows,0,rows-1e-9);
 const x=Math.floor(u),y=Math.floor(v);
 return {level,x,y,key:level+'/'+y+'/'+x,px:Math.min(255,Math.floor((u-x)*256)),py:Math.min(255,Math.floor((v-y)*256))}
}
function wacTileUrl(tile){return 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/'+tile.key+'.jpg'}
function wacPlan(metrics,lon,lat,zoom,limit=12,rollDeg=0){
 const rotation=rollDeg*Math.PI/180,rc=Math.cos(rotation),rs=Math.sin(rotation);
 if(zoom<2)return {level:1,tiles:[]};
 // Approximate center pixels per degree. Source is ~100 m/pixel, not z8's ~83m native.
 const target=clamp(Math.ceil(Math.log2(metrics.radius*Math.PI/180*360/512)),2,8);
 // Sample actual orthographic screen footprint, not global atlas. Reduce level if too many cells.
 for(let level=target;level>=2;level--){
  const seen=new Map();
  for(let j=0;j<=16;j++)for(let i=0;i<=16;i++){
   const sx=(i/16*(metrics.width-1)+.5-metrics.cx)/metrics.radius,sy=(metrics.cy-(j/16*(metrics.height-1)+.5))/metrics.radius,x=sx*rc-sy*rs,y=sx*rs+sy*rc,p=pointAt(x,y,lon,lat);
   if(p){const t=wacTileAt(p[0],p[1],level);seen.set(t.key,t)}
  }
  if(seen.size<=limit)return {level,tiles:[...seen.values()]};
 }
 return {level:1,tiles:[]}
}
const nacBounds={west:30.6858768,east:30.8444586,south:20.0287908,north:20.3660048};
const nacHome={lon:30.7651677,lat:20.1973978,zoom:6000};
const nacHostedKeys=new Set(["14/6352/19182","14/6352/19183","14/6352/19184","14/6352/19185","14/6353/19182","14/6353/19183","14/6353/19184","14/6353/19185","14/6354/19182","14/6354/19183","14/6354/19184","14/6354/19185","15/12706/38367","15/12706/38368","15/12706/38369","15/12707/38367","15/12707/38368","15/12707/38369","15/12708/38367","15/12708/38368","15/12708/38369"]);
function nacHostedPath(key){return nacHostedKeys.has(key)?'data/nac-home/'+key.replaceAll('/','-')+'.png':''}
function isNacHostedPath(url){return [...nacHostedKeys].some(k=>nacHostedPath(k)===url)}
function inNacBounds(lon,lat){return lon>=nacBounds.west&&lon<=nacBounds.east&&lat>=nacBounds.south&&lat<=nacBounds.north}
function nacTileUrl(tile){return 'https://trek.nasa.gov/tiles/Moon/EQ/M129086118.nd.gcs/1.0.0/default/default028mm/'+tile.key+'.png'}
function nacPlan(metrics,lon,lat,zoom,limit=12){
 const target=clamp(Math.ceil(Math.log2(metrics.radius*Math.PI/180*360/512)),9,15);
 for(let level=target;level>=9;level--){
  const seen=new Map();
  for(let j=0;j<=16;j++)for(let i=0;i<=16;i++){
   const x=(i/16*(metrics.width-1)+.5-metrics.cx)/metrics.radius,y=(metrics.cy-(j/16*(metrics.height-1)+.5))/metrics.radius,p=pointAt(x,y,lon,lat);
   if(p&&inNacBounds(p[0],p[1])){const t=wacTileAt(p[0],p[1],level);seen.set(t.key,{...t,kind:'nac'})}
  }
  if(seen.size<=limit)return {level,tiles:[...seen.values()]};
 }
 return {level:9,tiles:[]}
}
function nacHostedVisible(metrics,lon,lat,level){
 const found=new Map();for(let j=0;j<=16;j++)for(let i=0;i<=16;i++){
  const x=(i/16*(metrics.width-1)+.5-metrics.cx)/metrics.radius,y=(metrics.cy-(j/16*(metrics.height-1)+.5))/metrics.radius,p=pointAt(x,y,lon,lat);
  if(p&&inNacBounds(p[0],p[1])){const t=wacTileAt(p[0],p[1],level);if(nacHostedPath(t.key))found.set(t.key,{...t,kind:'nac'})}
 }return [...found.values()]
}
function nacPreferredPlan(metrics,lon,lat,zoom,base,limit=12){
 const h14=nacHostedVisible(metrics,lon,lat,14),h15=base.level>=15?nacHostedVisible(metrics,lon,lat,15):[];
 // If broad/portrait view picks L13, available exact L14 home tiles still draw immediately.
 // At L15 keep primary L15 tile requests, but append lower hosted fallback only within cap.
 const order=base.level<14&&h14.length?[...h14,...base.tiles]:[...base.tiles,...h14];
 const seen=new Map();for(const t of order)if(!seen.has(t.key)&&seen.size<limit)seen.set(t.key,t);
 const tiles=[...seen.values()],level=Math.max(base.level,...tiles.map(t=>t.level));
 return {level,tiles,hostedVisible:[...h14,...h15].map(t=>t.key)}
}
function regionalSource(id){return id==='wac-gray'||id==='nac-apollo17'}
function regionalMaxZoom(id){return id==='nac-apollo17'?12000:id==='wac-gray'?48:6}
function nominalMeters(level){return 2*Math.PI*1737.4*1000/(512*2**level)}
function wacPixel(cache,level,lon,lat,availableLevels=null){
 // Each pixel is sampled from one deepest available same-source tile or global overview.
 for(let z=level;z>=2;z--){if(availableLevels&&!availableLevels.has(z))continue;const cols=2**(z+1),rows=2**z,u=((lon+180)%360+360)%360/360*cols,v=clamp((90-lat)/180*rows,0,rows-1e-9),x=Math.floor(u),y=Math.floor(v),data=cache.get(z+'/'+y+'/'+x);if(data)return [data,(Math.floor((v-y)*256)*256+Math.floor((u-x)*256))*4]}
 return null
}
if(extra){Object.assign(bodies,extra.bodies);Object.assign(sources,extra.sources);Object.assign(bodyInfo,extra.bodyInfo)}
if(typeof module==='object'&&module.exports){module.exports={pointAt,wrap,bodies,renderMetrics,pinchRatio,nextZoom,sources,tileUrls,bodyInfo,roverCards,lunarRoverRows,lunarRoverCards,galleryUrl,normalizePhotos,galleryTypes,classifyCamera,filterGalleryRows,cameraSearchGroups,parsePhotoHighlights,marsPhotojournal,boundedAttempt,validImageBytes,wacOverview,sourceOverview,snapshotDefinition,loadImage,textureWidth,trimTextureCache,wacTileAt,wacTileUrl,wacPlan,wacPixel,nacBounds,nacHome,inNacBounds,nacTileUrl,nacPlan,regionalSource,regionalMaxZoom,nominalMeters,nacHostedPath,isNacHostedPath,nacHostedVisible,nacPreferredPlan};return}
const dlg=$('planetaryDialog'),canvas=$('planetaryCanvas'),selector=$('bodySelector'),panel=$('planetaryPanel'),ctx=canvas.getContext('2d',{alpha:false});
dlg.open=false;const disabledBefore=new Map(),inertBefore=new Map();
let body=null,bodyKey=null,currentSource=null,texture=null,token=0,frame=0,settle=0;let sourceAbort=null,failedSource=null;const chosenByBody={};const pointers=new Map(),cache=new Map();
let earthFacing=null,earthViewBefore=null;const detailCache=new Map(),hostedDetailKeys=new Set();let detailAbort=null,detailEpoch=0,detailSignature='',detailLevel=1,detailText='',detailWanted=false,savedGlobalView=null;
function earthViewCandidate(){
 const api=globalThis.VEarthPlanetaryEarthView,key=dlg.open?bodyKey:'earth';if(!api)return {available:false,reason:'Earth-view predictions unavailable.'};
 if(key!=='earth'&&!currentSource)return {available:false,reason:'Select and load a supported global map first.'};
 return api.getView(key,currentSource,new Date())
}
function refreshEarthViewControls(){
 const candidate=earthViewCandidate(),active=!!earthFacing&&dlg.open,info=active?earthFacing:candidate;
 const note=active?info.displayNote+' Predicted pole angle '+info.polePA.toFixed(2)+'° CCW from celestial north; '+info.spinSense+' rotation. '+info.spinDirectionNote+' As of '+info.asOfUTC.slice(0,16).replace('T',' ')+' UTC. '+(info.interpolated?'Interpolated hourly JPL samples.':'Hourly JPL sample.'):'View from Earth: '+candidate.reason;
 for(const [button,status] of [['bodyEarthView','bodyEarthViewStatus'],['planetaryEarthView','planetaryEarthViewStatus']]){const b=$(button),p=$(status);if(b){b.disabled=!active&&!candidate.available;b.setAttribute('aria-pressed',String(active));b.title=active?'Click again to restore the previous camera orientation':candidate.reason}if(p)p.textContent=note}
}
function clearEarthView(restore=false){
 if(restore&&earthViewBefore){view.lon=earthViewBefore.lon;view.lat=earthViewBefore.lat}
 earthFacing=null;earthViewBefore=null;const axis=$('planetaryEarthAxis');if(axis){axis.setAttribute('hidden','');for(const k of ['mode','spin','roll','polePa','utc','longitude','latitude'])delete axis.dataset[k]}refreshEarthViewControls()
}
function applyEarthView(){
 if(earthFacing){clearEarthView(true);request();return false}
 const result=earthViewCandidate();if(!result.available){refreshEarthViewControls();return false}
 earthViewBefore={lon:view.lon,lat:view.lat};earthFacing=result;if(result.lon!==null)view.lon=result.lon;view.lat=result.lat;stopWacDetail(false);refreshEarthViewControls();request();return true
}
function drawEarthAxis(m){
 const axis=$('planetaryEarthAxis'),api=globalThis.VEarthPlanetaryEarthView;if(!axis||!earthFacing||!api){if(axis)axis.setAttribute('hidden','');return}
 const a=api.projectAxis(earthFacing,m.radius,{celestialNorthUp:true});if(!a){axis.setAttribute('hidden','');return}
 axis.setAttribute('viewBox','0 0 '+m.width+' '+m.height);axis.removeAttribute('hidden');axis.dataset.mode=earthFacing.mode;axis.dataset.spin=earthFacing.spinSense;axis.dataset.roll=String(earthFacing.rollDeg);axis.dataset.polePa=String(a.polePA);axis.dataset.utc=earthFacing.asOfUTC;axis.dataset.longitude=earthFacing.lon===null?'unregistered':String(earthFacing.lon);axis.dataset.latitude=String(earthFacing.lat);
 axis.setAttribute('aria-label','Predicted '+earthFacing.spinSense+' rotation, model north pole angle '+a.polePA.toFixed(2)+' degrees, '+earthFacing.spinDirectionNote);
 const nx=m.cx+a.north.x,ny=m.cy+a.north.y,sx=m.cx+a.south.x,sy=m.cy+a.south.y,line=(id,x1,y1,x2,y2)=>{const el=$(id);for(const [k,v] of Object.entries({x1,y1,x2,y2}))el.setAttribute(k,String(v));return el};
 const north=line('axisNorth',m.cx,m.cy,nx,ny),south=line('axisSouth',m.cx,m.cy,sx,sy);north.setAttribute('stroke-dasharray',a.northVisible?'none':'6 5');south.setAttribute('stroke-dasharray',a.northVisible?'6 5':'none');
 $('axisNorthLabel').setAttribute('x',String(nx+4));$('axisNorthLabel').setAttribute('y',String(ny-4));$('axisNorthLabel').textContent=a.northVisible?'N':'N (hidden)';
 $('axisSouthLabel').setAttribute('x',String(sx+4));$('axisSouthLabel').setAttribute('y',String(sy-4));$('axisSouthLabel').textContent=a.northVisible?'S (hidden)':'S';
 const tx=a.spinTangent.x,ty=a.spinTangent.y,delta=Math.min(45,Math.min(m.width,m.height)*.09),offset=Math.min(30,m.radius*.12),ax=m.cx-ty*offset,ay=m.cy+tx*offset,ex=ax+tx*delta,ey=ay+ty*delta;
 line('axisSpinLine',ax-tx*delta,ay-ty*delta,ex,ey);const head=Math.min(9,delta*.3);$('axisSpinHead').setAttribute('points',ex+','+ey+' '+(ex-tx*head-ty*head*.6)+','+(ey-ty*head+tx*head*.6)+' '+(ex-tx*head+ty*head*.6)+','+(ey-ty*head-tx*head*.6));
}
function readout(){
 const label=currentSource?.geo?'Center · '+Math.abs(view.lat).toFixed(2)+'° '+(view.lat<0?'S':'N')+' · '+Math.abs(view.lon).toFixed(2)+'° '+(view.lon<0?'W':'E'):'Texture center · geographic registration not verified';
 $('planetaryCoordinates').textContent=label+' · '+view.zoom.toFixed(2)+'×'+(regionalSource(currentSource?.id)&&detailText?' · '+detailText:'');
}
function draw(low=false){
 if(!dlg.open||!texture||!ctx)return;
 const rect=canvas.getBoundingClientRect();if(rect.width<2||rect.height<2)return;
 const m=renderMetrics(rect.width,rect.height,view.zoom,low,devicePixelRatio),{width,height,cx,cy,radius:r}=m;
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 const img=ctx.createImageData(width,height),buf=img.data,w=texture.width,h=texture.height,pixels=texture.data,roll=(earthFacing?.rollDeg||0)*radians,rc=Math.cos(roll),rs=Math.sin(roll);
 const detailLevels=new Set([...detailCache.keys()].map(k=>Number(k.split('/')[0]))),p=view.lat*radians,l=view.lon*radians,cl=Math.cos(l),sl=Math.sin(l),cp=Math.cos(p),sp=Math.sin(p);
 for(let j=0;j<height;j++){const sy=(cy-j-.5)/r;for(let i=0;i<width;i++){const sx=(i+.5-cx)/r,x=sx*rc-sy*rs,y=sx*rs+sy*rc,q=x*x+y*y,di=(j*width+i)*4;buf[di+3]=255;if(q>1){buf[di]=4;buf[di+1]=8;buf[di+2]=14;continue}
 const z=Math.sqrt(1-q),a=z*cp*cl-x*sl-y*sp*cl,b=z*cp*sl+x*cl-y*sp*sl,c=z*sp+y*cp;
 const longitude=Math.atan2(b,a)/radians,latitude=Math.asin(clamp(c,-1,1))/radians,u=Math.floor((longitude/360+.5)*w)%w,v=clamp(Math.floor((.5-latitude/180)*h),0,h-1);let si=(v*w+(u+w)%w)*4,srcPixels=pixels;
 if(detailWanted&&regionalSource(currentSource?.id)&&detailLevel>=2&&detailCache.size&&(currentSource.id!=='nac-apollo17'||inNacBounds(longitude,latitude))){const sub=wacPixel(detailCache,detailLevel,longitude,latitude,detailLevels);if(sub){srcPixels=sub[0];si=sub[1]}}
 // Subtle synthetic limb shading only; no simulated solar phase.
 if(srcPixels[si+3]<128){buf[di]=24;buf[di+1]=33;buf[di+2]=44;continue}const shade=.68+.32*z;buf[di]=srcPixels[si]*shade;buf[di+1]=srcPixels[si+1]*shade;buf[di+2]=srcPixels[si+2]*shade;
 }}ctx.putImageData(img,0,0);drawEarthAxis(m);readout();if(!low&&detailWanted&&regionalSource(currentSource?.id))updateWacDetail(m);
}
function request(low=false){if(low&&detailAbort)stopWacDetail(false);cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>draw(low));clearTimeout(settle);if(low)settle=setTimeout(()=>draw(false),140)}
function stopWacDetail(clear=false){++detailEpoch;detailAbort?.abort();detailAbort=null;detailSignature='';detailText='';if(clear){detailCache.clear();if(typeof hostedDetailKeys!=='undefined')hostedDetailKeys.clear();detailLevel=1}}
async function fetchWacTile(t,signal){
 let img,hosted=false;const local=t.kind==='nac'?nacHostedPath(t.key):'';
 if(local){try{img=await boundedAttempt(signal,5000,s=>loadImage(local,s));hosted=true}catch(e){if(signal.aborted)throw e}}
 if(!img)img=await loadImage(t.kind==='nac'?nacTileUrl(t):wacTileUrl(t),signal);
 if(img.naturalWidth!==256||img.naturalHeight!==256)throw Error('Incorrect regional tile dimensions');
 const off=document.createElement('canvas');off.width=off.height=256;const c=off.getContext('2d');if(!c)throw Error('Canvas unavailable');c.drawImage(img,0,0);const data=c.getImageData(0,0,256,256).data;off.width=off.height=1;return {data,hosted}
}
function updateWacDetail(m){
 const nac=currentSource?.id==='nac-apollo17',base=nac?nacPlan(m,view.lon,view.lat,view.zoom):wacPlan(m,view.lon,view.lat,view.zoom,12,typeof earthFacing!=='undefined'&&earthFacing?earthFacing.rollDeg:0),plan=nac?nacPreferredPlan(m,view.lon,view.lat,view.zoom,base):base;
 detailLevel=plan.level;
 const signature=plan.level+':'+plan.tiles.map(t=>t.key).sort().join(',');
 if(signature===detailSignature)return;
 stopWacDetail(false);detailSignature=signature;
 const missing=plan.tiles.filter(t=>!detailCache.has(t.key));let loaded=plan.tiles.length-missing.length,loading=missing.length>0;
 const update=()=>{const hosted=nac&&typeof hostedDetailKeys!=='undefined'?(plan.hostedVisible||[]).filter(k=>hostedDetailKeys.has(k)).length:0;detailText=plan.tiles.length?(nac?'NAC local up to L'+plan.level+' · ~'+nominalMeters(plan.level).toFixed(2)+' m/px nominal at that level':'WAC regional L'+plan.level)+' · '+loaded+'/'+plan.tiles.length+' tiles'+(loading?' · loading':'')+(hosted?' · '+hosted+' hosted NAC snapshot tiles (27 Dec 2026)':'')+' · '+(nac?'dark = no data':'overview where unavailable'):(nac?'Outside sampled NAC coverage · Reset to return':'');readout()};
 update();if(!missing.length)return;
 const epoch=detailEpoch,controller=new AbortController();detailAbort=controller;let index=0;
 boundedAttempt(controller.signal,60000,async signal=>{
  async function worker(){while(!signal.aborted&&index<missing.length){const tile=missing[index++];try{
   const result=await boundedAttempt(signal,20000,s=>fetchWacTile(tile,s)),data=result.data??result;
   if(epoch!==detailEpoch||signal.aborted||!regionalSource(currentSource?.id))return;
   detailCache.delete(tile.key);detailCache.set(tile.key,data);if(typeof hostedDetailKeys!=='undefined'){if(result.hosted)hostedDetailKeys.add(tile.key);else hostedDetailKeys.delete(tile.key)}while(detailCache.size>24){const oldest=detailCache.keys().next().value;detailCache.delete(oldest);if(typeof hostedDetailKeys!=='undefined')hostedDetailKeys.delete(oldest)}
   ++loaded;update();request()
  }catch(err){if(signal.aborted)return}}}
  await Promise.all(Array.from({length:Math.min(4,missing.length)},worker))
 }).catch(()=>{}).finally(()=>{if(epoch!==detailEpoch)return;detailAbort=null;loading=false;update();if(loaded<plan.tiles.length){detailText+=' · Retry for missing tiles';readout()}})
}
function reset(){clearEarthView(false);if(currentSource?.id==='nac-apollo17')Object.assign(view,nacHome);else{view.lon=view.lat=0;view.zoom=1}request()}
function zoom(f){view.zoom=nextZoom(view.zoom,f,regionalMaxZoom(currentSource?.id));request(true)}
function drag(dx,dy){if(earthFacing)clearEarthView(false);const scale=150/(Math.min(canvas.clientWidth,canvas.clientHeight)*view.zoom);view.lon=wrap(view.lon-dx*scale);view.lat=clamp(view.lat+dy*scale,-89,89);request(true)}
// Each attempt has a wall-clock deadline, including body and decode; a newer selection aborts it.
function boundedAttempt(parent,ms,work){
 return new Promise((resolve,reject)=>{
  const c=new AbortController();let done=false,timer;
  const finish=(err,value)=>{if(done)return;done=true;clearTimeout(timer);parent?.removeEventListener('abort',cancel);if(err){c.abort();reject(err)}else resolve(value)};
  const cancel=()=>finish(Error('Request cancelled'));
  if(parent?.aborted){cancel();return}
  parent?.addEventListener('abort',cancel,{once:true});timer=setTimeout(()=>finish(Error('Source timed out')),ms);
  Promise.resolve().then(()=>work(c.signal)).then(v=>finish(null,v),e=>finish(e instanceof Error?e:Error('Source unavailable')));
 })
}
function validImageBytes(bytes){
 return bytes.length>=8&&((bytes[0]===255&&bytes[1]===216&&bytes[2]===255)||(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71&&bytes[4]===13&&bytes[5]===10&&bytes[6]===26&&bytes[7]===10))
}
function textureWidth(def,w){return Math.min(w,def.maxWidth===4096?4096:2048)}
function trimTextureCache(cache){let total=0;for(const x of cache.values())total+=x.data.data.byteLength;while(cache.size>3||total>40*1024*1024){const key=cache.keys().next().value,x=cache.get(key);total-=x.data.data.byteLength;cache.delete(key)}}
// Every Trek dataset has an independently identified level-0 mosaic.
function sourceOverview(def){
 if(def.fallbackUrl)return {...def,tiles:undefined,url:def.fallbackUrl,local:true,credit:def.credit+' · hosted source overview (512 × 256)',note:def.note+' Same-product verified hosted overview; live source may be unavailable.'};
 if(def.tiles)return {...def,tiles:def.tiles.replace('/1/{y}/{x}.','/0/{y}/{x}.'),cols:2,rows:1,credit:def.credit+' · official level-0 (512 × 256)',note:def.note+' Same dataset lower-resolution overview.'};
 const url=sourceSnapshotUrls[def.id];if(!url)return null;
 return {...def,url,maxWidth:512,credit:def.credit+' · official 512 × 256 preview',note:def.note+' Same product NASA preview; not full resolution.'};
}
function wacOverview(def){return def.id==='wac-gray'?sourceOverview(def):null}
function snapshotDefinition(def){
 if(def.fallbackUrl)return sourceOverview(def);
 const fallback=sourceOverview(def);if(!fallback)return null;
 return {...fallback,credit:def.credit+' · hosted source overview (512 × 256)',note:def.note+' Same dataset, 512 × 256 snapshot retrieved 27 December 2026 UTC (WAC: 26 December UTC), delivered by V-Galaxy. Not a substitute map or full resolution.'};
}
async function loadImage(url,signal){
 const local=isNacHostedPath(url)||Object.values(extra?.localPreviews||{}).includes(url),resolved=local?new URL(url,document.baseURI).href:url;
 const r=await fetch(resolved,{signal,mode:'cors',credentials:'omit',cache:'default',redirect:local?'error':'follow'});
 if(!r.ok)throw Error('Source HTTP '+r.status);
 if(local?new URL(r.url||resolved).href!==resolved:!['https://trek.nasa.gov','https://assets.science.nasa.gov'].includes(new URL(r.url||resolved).origin))throw Error('Unexpected image host');
 const blob=await r.blob();if(blob.size<8||blob.size>16000000)throw Error('Unexpected image size');
 if(!validImageBytes(new Uint8Array(await blob.slice(0,8).arrayBuffer())))throw Error('Invalid image data');
 return decodeImage(blob,signal)
}
function decodeImage(blob,signal){
 return new Promise((resolve,reject)=>{
  const img=new Image(),object=URL.createObjectURL(blob);let done=false;
  const finish=(err)=>{if(done)return;done=true;signal.removeEventListener('abort',cancel);img.onload=img.onerror=null;URL.revokeObjectURL(object);if(err){img.removeAttribute('src');reject(err)}else resolve(img)};
  const cancel=()=>finish(Error('Request cancelled'));if(signal.aborted){cancel();return}
  signal.addEventListener('abort',cancel,{once:true});img.onload=()=>finish();img.onerror=()=>finish(Error('Image decode failed'));img.src=object
 })
}
async function composeTexture(def,signal){
 const off=document.createElement('canvas');
 if(def.tiles){
  const imgs=await Promise.all(tileUrls(def).map(url=>loadImage(url,signal)));
  off.width=def.cols*def.tileSize;off.height=def.rows*def.tileSize;const c=off.getContext('2d');if(!c)throw Error('Canvas unavailable');
  for(let i=0;i<imgs.length;i++){const img=imgs[i];if(img.naturalWidth!==def.tileSize||img.naturalHeight!==def.tileSize)throw Error('Incorrect tile dimensions');c.drawImage(img,(i%def.cols)*def.tileSize,Math.floor(i/def.cols)*def.tileSize)}
 }else{
  const img=await loadImage(def.url,signal);if(img.naturalWidth<100||Math.abs(img.naturalWidth/img.naturalHeight-2)>.02)throw Error('Unexpected image dimensions');
  if(def.maxWidth===4096&&img.naturalWidth!==4096)throw Error('HD source returned an unexpected resolution');
  off.width=textureWidth(def,img.naturalWidth);off.height=off.width/2;const c=off.getContext('2d');if(!c)throw Error('Canvas unavailable');c.drawImage(img,0,0,off.width,off.height)
 }
 const data=off.getContext('2d').getImageData(0,0,off.width,off.height);off.width=off.height=1;return data
}
async function composeSourceMirror(def,signal){
 const wac=def.id==='wac-gray',url=new URL(wac?'data/wac-overview-level0.json?v=1':'data/planetary-overviews/'+def.id+'.json?v=1',document.baseURI);
 const r=await fetch(url,{signal,credentials:'omit',cache:'default',redirect:'error'});if(!r.ok)throw Error('Source snapshot HTTP '+r.status);
 const raw=await r.text();if(raw.length>250000)throw Error('Unexpected snapshot size');
 const pack=JSON.parse(raw),count=def.tiles?2:1;
 if(!Array.isArray(pack.tiles)||pack.tiles.length!==count||(!wac&&pack.id!==def.id)|| (wac&&pack.dataset!=='LRO_WAC_Mosaic_Global_303ppd_v02'))throw Error('Invalid source snapshot');
 const imgs=await Promise.all(pack.tiles.map(async t=>{
  if(typeof t!=='string'||t.length>120000||!/^[A-Za-z0-9+/]+={0,2}$/.test(t))throw Error('Invalid snapshot encoding');
  const bytes=Uint8Array.from(atob(t),c=>c.charCodeAt(0));
  if(!validImageBytes(bytes))throw Error('Invalid snapshot image');
  return decodeImage(new Blob([bytes],{type:bytes[0]===137?'image/png':'image/jpeg'}),signal)
 }));
 const off=document.createElement('canvas');off.width=512;off.height=256;
 const c=off.getContext('2d');if(!c)throw Error('Canvas unavailable');
 for(let i=0;i<count;i++){const w=512/count;
  if(imgs[i].naturalWidth!==w||imgs[i].naturalHeight!==256)throw Error('Wrong snapshot dimensions');c.drawImage(imgs[i],i*w,0,w,256)}
 const data=c.getImageData(0,0,512,256);off.width=off.height=1;return data
}
async function loadTexture(def,signal,onFallback,retry=false){
 if(def.id==='nac-apollo17'){return {data:{width:1,height:1,data:new Uint8ClampedArray(4)},actual:def,overview:false}} // transparent no-data field only; detail loaded independently
 const cached=cache.get(def.id);if(!retry&&cached&&!cached.overview)return cached;
 const fallback=sourceOverview(def),snapshot=snapshotDefinition(def);
 let preview=cached?.overview?cached:null;
 // Hosted preview first, then upgrade to live; each step has its own hard deadline.
 if(!preview&&snapshot){try{const data=await boundedAttempt(signal,3500,s=>def.fallbackUrl?composeTexture(snapshot,s):composeSourceMirror(snapshot,s));preview={data,actual:snapshot,overview:true}}catch(err){if(signal.aborted)throw err}}
 if(preview){onFallback?.('preview',preview)}
 let result;
 try{const data=await boundedAttempt(signal,def.tiles?10000:18000,s=>composeTexture(def,s));result={data,actual:def,overview:false}}
 catch(err){
  if(signal.aborted)throw err;
  if(!fallback)throw err;
  if(preview)result=preview;
  else{onFallback?.('live');const data=await boundedAttempt(signal,5000,s=>composeTexture(fallback,s));result={data,actual:fallback,overview:true}}
 }
 if(signal.aborted)throw Error('Request cancelled');
 cache.delete(def.id);cache.set(def.id,result);trimTextureCache(cache);return result
}
function showSourceMetadata(def){
 $('planetaryCredit').textContent=def.credit;$('planetaryCredit').href=def.source;$('planetaryNote').textContent=def.note;
 $('planetarySource').value=def.id;refreshEarthViewControls();readout()
}
async function selectSource(id,initial=false,retry=false){
 const key=bodyKey,def=sources[key]?.find(x=>x.id===id);if(!def)return;if(typeof clearEarthView==='function'&&currentSource?.id!==id)clearEarthView(false);if(typeof regionalMaxZoom==='function'&&typeof view!=='undefined'){if(id==='nac-apollo17'&&currentSource?.id!=='nac-apollo17'){savedGlobalView={...view};Object.assign(view,nacHome)}else if(id!=='nac-apollo17'&&currentSource?.id==='nac-apollo17'&&savedGlobalView){Object.assign(view,savedGlobalView);savedGlobalView=null}view.zoom=Math.min(view.zoom,regionalMaxZoom(id))}
 if(typeof stopWacDetail==='function'){detailWanted=regionalSource(id);stopWacDetail(!detailWanted||currentSource?.id!==id)}sourceAbort?.abort();const abort=new AbortController();sourceAbort=abort;failedSource=null;
 const t=++token;$('planetaryStatus').textContent='Loading '+def.label+'…'+(texture?' Keeping current image.':'');$('planetaryStatus').hidden=false;
 try{if(!ctx)throw Error('Canvas unavailable');const result=await loadTexture(def,abort.signal,(stage,preview)=>{
  if(t!==token||!dlg.open||bodyKey!==key)return;
  if(preview){texture=preview.data;currentSource=preview.actual;chosenByBody[key]=id;showSourceMetadata(preview.actual);canvas.hidden=false;request()}
  $('planetaryStatus').textContent=stage==='preview'?def.fallbackUrl?'Hosted overview shown · checking official online source…':'Source overview shown · checking higher-resolution '+def.label+'…':'Primary source unavailable; loading official overview…';
 },retry);
  if(t!==token||!dlg.open||bodyKey!==key)return;const changed=texture!==result.data;texture=result.data;currentSource=result.actual;chosenByBody[key]=id;showSourceMetadata(result.actual);canvas.hidden=false;
  $('planetaryStatus').hidden=!result.overview;if(result.overview){failedSource=id;$('planetaryStatus').textContent=def.fallbackUrl?'Hosted source overview shown. Official online overview unavailable; Retry to reconnect.':'Source overview shown. Higher-resolution '+def.label+' unavailable; Retry to upgrade.'}
  if(changed)request()

 }catch(e){if(t!==token||bodyKey!==key||!dlg.open)return;failedSource=id;
  if(currentSource){if(typeof detailWanted!=='undefined')detailWanted=regionalSource(currentSource.id);showSourceMetadata(currentSource);$('planetaryStatus').textContent=def.label+' unavailable ('+e.message+'); previous image retained. Retry attempts '+def.label+'.'}
  else{$('planetaryStatus').textContent=def.label+' unavailable ('+e.message+'). Choose another source, retry or return to Earth. No substitute image is shown.'}
 }finally{if(sourceAbort===abort)sourceAbort=null}
}
function missionRows(list,rows){list.replaceChildren();for(const [year,title,desc,url] of rows){const row=document.createElement('li'),heading=document.createElement('strong'),p=document.createElement('p'),a=document.createElement('a');heading.textContent=year+' · '+title;p.textContent=desc;a.textContent='Source ↗';a.href=url;a.target='_blank';a.rel='noopener';row.append(heading,p,a);list.append(row)}}
function sourceLink(url,label){const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener';return a}
function roverRows(list,rows,cards){
 missionRows(list,rows);
 [...list.children].forEach((row,i)=>{
  const def=cards[i],figure=document.createElement('figure'),img=document.createElement('img'),cap=document.createElement('figcaption'),missing=document.createElement('span'),power=document.createElement('p'),story=document.createElement('p');
  if(!def)return;
  figure.className='rover-photo';img.loading='lazy';img.decoding='async';img.alt=rows[i][1]+' · '+def.credit;img.referrerPolicy='no-referrer';
  missing.hidden=true;missing.textContent='Official photograph unavailable. Open photo source below.';
  let fallback=false;img.addEventListener('error',()=>{if(def.fallbackImage&&!fallback){fallback=true;img.alt=def.fallbackCredit;img.src=def.fallbackImage;cap.replaceChildren(sourceLink(def.fallbackPhoto,def.fallbackCredit+' ↗'),document.createElement('br'),sourceLink(def.photo,def.credit+' ↗'))}else{img.hidden=true;missing.hidden=false}});if(def.image)img.src=def.image;else{img.hidden=true;missing.hidden=false;missing.textContent='Verified reusable robot photograph not available; see agency source.'}
  cap.append(sourceLink(def.photo,def.credit+' ↗'));if(def.license){cap.append(document.createElement('br'),sourceLink(def.license,'Image use terms ↗'))}if(def.extraPhoto){cap.append(document.createElement('br'),sourceLink(def.extraPhoto,def.extraLabel||'Additional photo ↗'))}
  figure.append(img,missing,cap);power.textContent='Power: '+def.power+' ';power.append(sourceLink(def.powerUrl,'Power source ↗'));story.textContent=def.story+' ';story.append(sourceLink(def.storyUrl,'Mission history ↗'));
  row.append(figure,power,story)
 })
}
function renderInfo(){
 const info=bodyInfo[bodyKey];$('planetaryInfoTitle').textContent=body.name+' · Info';$('planetaryInfoFacts').textContent=(body.classification?body.classification+' · ':'')+'Reference radius '+body.radius.toLocaleString('en-US')+' km. '+info.facts;$('planetaryInfoSource').href=info.factsUrl;
 $('planetaryRoversSection').hidden=!(bodyKey==='moon'||bodyKey==='mars');if(bodyKey==='moon'||bodyKey==='mars'){$('planetaryRoverHeading').textContent=bodyKey==='moon'?'Selected lunar surface robots':'Martian surface rovers';$('planetaryRoverCount').textContent=bodyKey==='moon'?'Selected documented successful robotic mobility missions. Not an exhaustive count; excludes human-driven Apollo vehicles. Status is dated and based on linked agency records.':info.roverText;roverRows($('planetaryRovers'),bodyKey==='moon'?lunarRoverRows:info.rovers,bodyKey==='moon'?lunarRoverCards:roverCards)}else{$('planetaryRovers').replaceChildren();$('planetaryRoverCount').textContent=''}missionRows($('planetaryMissions'),info.milestones);missionRows($('planetaryFailures'),info.failures);$('planetaryFailures').parentElement.hidden=!info.failures.length
}
let galleryPage=0,galleryToken=0,galleryAbort=null,galleryTimer=0,galleryRows=[],galleryCategory='mars2020',galleryType='all',galleryTotal=null,galleryRawCount=0,highlightToken=0,highlightAbort=null,highlightLast=0,highlightRows=[];
function clearPhoto(){const v=$('planetaryPhotoViewport');v.hidden=true;$('planetaryPhotoImage').removeAttribute('src');$('planetaryPhotoImage').hidden=false}
function stopGallery(){++galleryToken;galleryAbort?.abort();++highlightToken;highlightAbort?.abort();clearInterval(galleryTimer);galleryTimer=0;clearPhoto()}
function choosePhoto(photo){const v=$('planetaryPhotoViewport'),img=$('planetaryPhotoImage');v.hidden=false;img.hidden=false;$('planetaryPhotoError').hidden=true;$('planetaryPhotoCaption').textContent=photo.title+' · Sol '+(photo.sol??'unknown')+' · '+photo.camera+' · '+galleryTypes[classifyCamera(photo.camera)]+' · Captured UTC '+photo.captured+' · Received UTC '+photo.received+' · '+photo.credit;$('planetaryPhotoLink').href=photo.link;img.onload=()=>{img.hidden=false;$('planetaryPhotoError').hidden=true};img.onerror=()=>{img.hidden=true;$('planetaryPhotoError').hidden=false};img.src=photo.image}
function renderGallery(){
 const list=$('planetaryGalleryList');list.replaceChildren();const type=galleryType,filtered=filterGalleryRows(galleryRows,type),archiveSearch=Boolean(cameraSearchGroups[galleryCategory]?.[type]);
 $('planetaryGalleryFilterCount').textContent=filtered.length+' of '+galleryRows.length+' available photos on this loaded page match '+galleryTypes[type]+'. '+(archiveSearch?'NASA archive query; each result checked by instrument metadata. '+(galleryTotal!=null?'NASA search returned '+galleryTotal.toLocaleString('en-US')+' records.':''):'Local page filter only.');if(!filtered.length){const message=document.createElement('p');message.textContent=galleryRows.length?'No matching camera on this page. Try another category or browse the next page.':'No photos on this page.';list.append(message)}
 for(const photo of filtered){const button=document.createElement('button'),img=document.createElement('img'),label=document.createElement('span');button.type='button';button.className='gallery-card';img.loading='lazy';img.decoding='async';img.alt='';img.onerror=()=>{img.hidden=true};img.src=photo.thumb;label.textContent='Sol '+(photo.sol??'unknown')+' · '+photo.camera+' · '+galleryTypes[classifyCamera(photo.camera)]+' · '+photo.captured+' UTC';button.append(img,label);button.addEventListener('click',()=>choosePhoto(photo));list.append(button)}
}
async function loadGallery(page=0){
 const category=$('planetaryGalleryRover').value,type=$('planetaryGalleryCamera').value,t=++galleryToken;galleryAbort?.abort();const abort=new AbortController();galleryAbort=abort;const timeout=setTimeout(()=>abort.abort(),25000);$('planetaryGalleryStatus').textContent='Checking NASA raw image feed…';$('planetaryGalleryPrev').disabled=true;$('planetaryGalleryNext').disabled=true;
 try{const r=await fetch(galleryUrl(category,page,type),{signal:abort.signal,cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);const data=await r.json();const rows=normalizePhotos(data);if(t!==galleryToken)return;galleryRawCount=data.images.length;galleryRows=rows;galleryPage=page;galleryCategory=category;galleryType=type;galleryTotal=Number.isSafeInteger(data.total_results)?data.total_results:null;renderGallery();$('planetaryGalleryStatus').textContent=rows.length?rows.length+' images · page '+(page+1):'No images returned for this page.';$('planetaryGalleryChecked').textContent='Last successful check: '+new Date().toISOString();$('planetaryGalleryPrev').disabled=page===0;$('planetaryGalleryNext').disabled=galleryRawCount<20||page>=49}
 catch(e){if(t!==galleryToken)return;$('planetaryGalleryStatus').textContent='NASA feed unavailable. '+(galleryRows.length?'Previous results retained; see rover listed above.':'No photos to display. Retry.');$('planetaryGalleryRover').value=galleryCategory;$('planetaryGalleryCamera').value=galleryType;$('planetaryGalleryPrev').disabled=galleryPage===0;$('planetaryGalleryNext').disabled=galleryRawCount<20||galleryPage>=49}
 finally{clearTimeout(timeout)}
}
async function loadHighlights(force=false){
 if(!force&&highlightLast&&Date.now()-highlightLast<600000)return;
 highlightAbort?.abort();const abort=new AbortController(),t=++highlightToken;highlightAbort=abort;const timeout=setTimeout(()=>abort.abort(),15000);
 $('planetaryHighlightsStatus').textContent='Checking NASA Photojournal…';
 try{const r=await fetch(marsPhotojournal,{signal:abort.signal,cache:'no-store',credentials:'omit',redirect:'follow'});if(!r.ok||new URL(r.url).origin!=='https://science.nasa.gov')throw Error('Photojournal unavailable');const xml=window.VEarthNasaNews?.boundedBody?await window.VEarthNasaNews.boundedBody(r):await r.text();if(xml.length>1000000)throw Error('Feed too large');const rows=parsePhotoHighlights(xml);if(t!==highlightToken)return;highlightLast=Date.now();highlightRows=rows;const list=$('planetaryHighlightsList');list.replaceChildren();for(const item of rows){const li=document.createElement('li');li.append(sourceLink(item.url,item.published+' · '+item.title+' ↗'));list.append(li)}$('planetaryHighlightsStatus').textContent=rows.length?'NASA editorial release list · checked '+new Date().toISOString():'No compatible Mars editorial entries returned.'}
 catch(e){if(t!==highlightToken)return;$('planetaryHighlightsStatus').textContent='NASA editorial feed unavailable. '+(highlightRows.length?'Previous links retained.':'Use the official Photojournal and selected examples below.')}
 finally{clearTimeout(timeout)}
}
function setPlanetPanel(mode){
 if(mode==='map'||mode==='info')refreshEarthViewControls();
 if(mode==='gallery'&&bodyKey!=='mars')mode='map';const info=mode==='info',gallery=mode==='gallery';panel.hidden=mode!=='map';$('planetaryInfoPanel').hidden=!info;$('planetaryGalleryPanel').hidden=!gallery;
 if(!gallery)stopGallery();else{loadGallery(0);loadHighlights();clearInterval(galleryTimer);galleryTimer=setInterval(()=>{if(document.visibilityState==='visible'&&galleryPage===0)loadGallery(0)},300000)}
 document.documentElement.dataset.planetPanel=mode;$('mapPanelToggle').setAttribute('aria-expanded',String(mode==='map'));$('infoPanelToggle').setAttribute('aria-expanded',String(info));$('planetaryGalleryToggle').setAttribute('aria-expanded',String(gallery))
}
const panelAriaBefore=new Map();
async function open(key){
 if(!bodies[key])return;
 stopGallery();detailWanted=false;savedGlobalView=null;stopWacDetail(true);sourceAbort?.abort();failedSource=null;++token;body=bodies[key];bodyKey=key;texture=null;currentSource=null;reset();$('planetaryTitle').textContent=body.name+' · planetary globe';$('planetaryFacts').textContent=(body.classification?body.classification+' · ':'')+'Reference radius '+body.radius.toLocaleString('en-US')+' km';$('planetaryCredit').textContent='';$('planetaryCredit').removeAttribute('href');$('planetaryNote').textContent='';$('planetaryStatus').hidden=false;canvas.hidden=true;
 if(!dlg.open){
  dlg.open=true;dlg.hidden=false;panel.hidden=false;document.documentElement.classList.add('planetary-active');
  for(const el of document.querySelectorAll('.panel-tabs button, #export, #import')){disabledBefore.set(el,el.disabled);el.disabled=!(el.id==='bodiesPanelToggle'||el.id==='mapPanelToggle'||el.id==='infoPanelToggle'||el.id==='planetaryGalleryToggle'||el.id==='universePanelToggle'||el.id==='newsPanelToggle')}
  for(const el of [$('mapPanelToggle'),$('infoPanelToggle')])panelAriaBefore.set(el,el.getAttribute('aria-expanded'));
  for(const el of [...document.querySelectorAll('main > :not(#planetaryDialog):not(#globalUniverseViewport):not(#globalNewsViewport):not(#globalSpaceNewsViewport):not(.agency-news-viewport)'),...document.querySelectorAll('#sideDock aside:not(#planetaryPanel):not(#planetaryInfoPanel):not(#planetaryGalleryPanel):not(#universePanel):not(#nasaNewsPanel):not(#spaceNewsPanel):not(.agency-news-panel):not(#bodiesPanel):not(#newsPanel)')]){inertBefore.set(el,el.inert);el.inert=true}
  setPlanetPanel('map');
 }
 $('planetaryGalleryToggle').hidden=key!=='mars';$('planetaryGalleryToggle').disabled=key!=='mars';if(document.documentElement.dataset.planetPanel==='gallery')setPlanetPanel('map');
 $('planetaryBody').value=key;selector.value=key;window.VEarthGlobalTabs?.syncBodies();
 const pick=$('planetarySource');pick.replaceChildren();for(const def of sources[key]){const opt=document.createElement('option');opt.value=def.id;opt.textContent=def.label;pick.append(opt)}
 const first=chosenByBody[key]||sources[key][0].id;pick.value=first;renderInfo();await selectSource(first,true)
}
function close(){
 if(!dlg.open)return;
 stopGallery();sourceAbort?.abort();failedSource=null;$('planetaryGalleryPanel').hidden=true;$('planetaryGalleryToggle').hidden=true;$('planetaryGalleryToggle').setAttribute('aria-expanded','false');++token;pointers.clear();cancelAnimationFrame(frame);clearTimeout(settle);texture=null;dlg.open=false;dlg.hidden=true;panel.hidden=true;$('planetaryInfoPanel').hidden=true;document.documentElement.classList.remove('planetary-active');delete document.documentElement.dataset.planetPanel;
 for(const [el,v] of panelAriaBefore){if(v===null)el.removeAttribute('aria-expanded');else el.setAttribute('aria-expanded',v)}panelAriaBefore.clear();
 for(const [el,v] of disabledBefore)el.disabled=v;disabledBefore.clear();
 for(const [el,v] of inertBefore)el.inert=v;inertBefore.clear();
 selector.value='earth';$('planetaryBody').value='earth';clearEarthView(false);window.VEarthGlobalTabs?.syncBodies();$('bodiesPanelToggle').focus();
 // Give the existing Cesium viewer its original viewport back (no changed camera or Earth state).
 window.dispatchEvent(new Event('resize')); 
}
selector.addEventListener('change',()=>{if(selector.value==='earth')close();else open(selector.value)});
$('planetaryBody').onchange=()=>{if($('planetaryBody').value==='earth')close();else open($('planetaryBody').value)};
$('bodyEarthView').onclick=applyEarthView;$('planetaryEarthView').onclick=applyEarthView;$('planetaryClose').onclick=close;$('planetaryInfoClose').onclick=close;$('planetaryInfoMap').onclick=()=>setPlanetPanel('map');$('planetarySource').onchange=()=>selectSource($('planetarySource').value);$('planetaryReset').onclick=reset;$('planetaryPlus').onclick=()=>zoom(1.2);$('planetaryMinus').onclick=()=>zoom(1/1.2);$('planetaryRetry').onclick=()=>selectSource(failedSource||$('planetarySource').value,false,true);

canvas.addEventListener('pointerdown',e=>{try{canvas.setPointerCapture(e.pointerId)}catch(_){}pointers.set(e.pointerId,[e.clientX,e.clientY]);e.preventDefault()});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];pointers.set(e.pointerId,[e.clientX,e.clientY]);if(other){const a=Math.hypot(old[0]-other[0],old[1]-other[1]),b=Math.hypot(e.clientX-other[0],e.clientY-other[1]);zoom(pinchRatio(a,b))}else drag(e.clientX-old[0],e.clientY-old[1]);e.preventDefault()});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{pointers.delete(e.pointerId);request()});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015))},{passive:false});
canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')drag(24,0);else if(e.key==='ArrowRight')drag(-24,0);else if(e.key==='ArrowUp')drag(0,24);else if(e.key==='ArrowDown')drag(0,-24);else if(e.key==='+')zoom(1.2);else if(e.key==='-')zoom(1/1.2);else return;e.preventDefault();e.stopPropagation()});
dlg.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation()});
panel.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation()});$('planetaryInfoPanel').addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation()});
// Capture phase stops Earth panel handlers while a planetary view is selected.
for(const [id,mode] of [['mapPanelToggle','map'],['infoPanelToggle','info'],['planetaryGalleryToggle','gallery']])$(id).addEventListener('click',e=>{if(!dlg.open)return;e.preventDefault();e.stopImmediatePropagation();setPlanetPanel(mode)},true);
$('planetaryGalleryRover').onchange=()=>{clearPhoto();loadGallery(0)};$('planetaryGalleryCamera').onchange=()=>{clearPhoto();loadGallery(0)};$('planetaryGalleryRefresh').onclick=()=>{loadGallery(0);loadHighlights(true)};$('planetaryGalleryPrev').onclick=()=>loadGallery(Math.max(0,galleryPage-1));$('planetaryGalleryNext').onclick=()=>loadGallery(galleryPage+1);$('planetaryPhotoBack').onclick=clearPhoto;$('planetaryGalleryMap').onclick=()=>setPlanetPanel('map');$('planetaryGalleryPanel').addEventListener('keydown',e=>{if(e.key==='Escape')setPlanetPanel('map');e.stopPropagation()});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>request()).observe(dlg);
window.addEventListener('resize',()=>request());window.VertexPlanetary={open,close,applyEarthView,refreshEarthViewControls,getEarthView:()=>earthFacing?{...earthFacing}:null};
})();
/* V-Earth NASA News: public-feed reader, no third-party proxy. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VEarthNasaNews=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const ORIGINS=['www.nasa.gov','science.nasa.gov','assets.science.nasa.gov','images-assets.nasa.gov','photojournal.jpl.nasa.gov','www.jpl.nasa.gov','images.jpl.nasa.gov'];
const POSTS='?per_page=8&_embed=wp%3Afeaturedmedia&_fields=id,date_gmt,link,title,excerpt,_links,_embedded';
const SOURCES=[
 {label:'NASA',url:'https://www.nasa.gov/wp-json/wp/v2/posts'+POSTS,kind:'json'},
 {label:'NASA Science',url:'https://science.nasa.gov/wp-json/wp/v2/posts'+POSTS,kind:'json'},
 {label:'NASA News Releases',url:'https://www.nasa.gov/news-release/feed/',kind:'rss'}
];
const INTERVAL=24*60*60*1000, MAX_BYTES=1000000, MAX_ITEMS=24, ARCHIVE_MAX=200, PAGE_MAX=30;
const FEATURED_AT='2026-12-26';
const FEATURED_SOURCE='https://www.nasa.gov/news/';
const FEATURED=[{"source":"NASA","title":"NASA’s MoonFall Lunar Drones Taking Shape at JPL","url":"https://www.nasa.gov/missions/moonfall/nasas-moonfall-lunar-drones-taking-shape-at-jpl/","published":"2026-12-23T17:00:09Z","summary":"Inspired by the pioneering flights made across the Red Planet’s skies by NASA’s Ingenuity Mars Helicopter, a mission to send a group of flying drones to the Moon’s South Pole region is moving forward at the agency’s Jet Propulsion Laboratory in Southern California.","image":{"url":"https://www.nasa.gov/wp-content/uploads/2026/12/1-pia26786-moonfall-artwork-scouting.jpg?w=1024","credit":"NASA/JPL-Caltech","alt":"An illustration of a three-legged robotic lander firing glowing thrusters as it descends toward a cratered surface beneath a starry sky."}},{"title":"NASA Updates Exploration Architecture to Align with Space Policy","url":"https://www.nasa.gov/general/nasa-updates-exploration-architecture-to-align-with-space-policy/","published":"2026-12-17T16:52:46Z","summary":"NASA released key documents Thursdaythat align NASA’s human exploration architecture with National Space Policy priorities.","source":"NASA","image":{"url":"https://www.nasa.gov/wp-content/uploads/2026/12/geology-utilization-terrain-type-3.png?w=1024","credit":"NASA","alt":"Two astronauts walk between large lunar boulders."}},{"title":"Aqua Satellite Eyes Punjab Fires","url":"https://science.nasa.gov/earth/earth-observatory/aqua-satellite-eyes-punjab-fires/","published":"2026-12-16T05:01:00Z","summary":"The aging satellite’s changing orbit provided an unusual glimpse of late-afternoon crop fires in northern India.","source":"NASA Science","image":{"url":"https://assets.science.nasa.gov/dynamicimage/assets/science/esd/eo/images/iotd/2026/aqua-satellite-eyes-punjab-fires/indiacropburning_amo_20261108_th.jpg?w=720&h=480&fit=clip","credit":"NASA Earth Observatory/Michala Garrison","alt":"A long ribbon of gray smoke runs along the southern edge of the Himalayas above a flat, brown agricultural landscape."}},{"title":"Many Shades of Lake Magadi","url":"https://science.nasa.gov/earth/earth-observatory/many-shades-of-lake-magadi/","published":"2026-12-15T05:01:00Z","summary":"The hypersaline lake in southern Kenya displays various pinks, greens, and reds.","source":"NASA Science","image":{"url":"https://assets.science.nasa.gov/dynamicimage/assets/science/esd/eo/images/iotd/2026/many-shades-of-lake-magadi/lakemagadi_oli2_20261213_th.jpg?w=1024&h=960&fit=clip","credit":"NASA Earth Observatory / Lauren Dauphin","alt":"Portions of the lakebed of a V-shaped lake appear light pink to white, while segments along the edges are shades of green."}},{"title":"Record Heat in California’s Coastal Waters","url":"https://science.nasa.gov/earth/earth-observatory/record-heat-in-californias-coastal-waters/","published":"2026-12-14T05:01:00Z","summary":"El Niño’s arrival in the wake of a prolonged marine heat wave helped drive sea surface temperatures to record highs.","source":"NASA Science","image":{"url":"https://assets.science.nasa.gov/dynamicimage/assets/science/esd/eo/images/iotd/2026/record-heat-in-california’s-coastal-waters/marineheatwave_mur_20261209_th.jpg?w=1024&h=960&fit=clip","credit":"NASA Earth Observatory / Lauren Dauphin","alt":"A map depicts sea surface temperature anomalies off the West Coast of the U.S. and Baja California."}},{"title":"NASA Volunteers Tracked Artemis II, Could Help Future Missions","url":"https://www.nasa.gov/technology/space-comms/nasa-volunteers-tracked-artemis-ii-could-help-future-missions/","published":"2026-12-04T15:01:22Z","summary":"As NASA prepares for future Artemis missions and a sustained human presence on the Moon, the agency is evaluating new ways to expand the capabilities that keep spacecraft connected","source":"NASA","image":{"url":"https://www.nasa.gov/wp-content/uploads/2025/09/a2-orion-moon-earth.jpg?w=1024","credit":"NASA","alt":"NASA’s Orion spacecraft captures the Moon and the Earth in one frame during the Artemis II crew’s deep space journey."}},{"title":"NASA’s Dragonfly Gears Up to Probe Titan, Element by Element","url":"https://science.nasa.gov/directorates/smd/nasas-dragonfly-gears-up-to-probe-titan-element-by-element/","published":"2026-12-18T16:56:28Z","summary":"Science instruments for NASA’s Dragonfly continue to arrive at the Johns Hopkins Applied Physics Laboratory (APL), where the rotorcraft is being assembled","source":"NASA Science","image":null},{"title":"Evidence Stacks Up: NASA’s Webb Details Some of First Stars to Form","url":"https://science.nasa.gov/missions/webb/evidence-stacks-up-nasas-webb-details-some-of-first-stars-to-form/","published":"2026-12-18T13:00:00Z","summary":"NASA’s James Webb Space Telescope may have provided the first look at some of the earliest stars to form in the universe","source":"NASA Science","image":null}];
const FEATURED_TITLES='NASA editorial highlights';
function safeUrl(value,media=false){
 try{const u=new URL(String(value));if(u.protocol!=='https:'||u.port||u.username||u.password||!ORIGINS.includes(u.hostname))return '';
 if(media&&!/\.(?:jpe?g|png|webp)(?:\/|$)/i.test(u.pathname))return '';
 if(!media&&!['www.nasa.gov','science.nasa.gov','www.jpl.nasa.gov','photojournal.jpl.nasa.gov'].includes(u.hostname))return '';
 return u.href;}catch{return '';}
}
function plain(value,limit=280){
 return String(value??'').replace(/<(?:script|style|iframe)\b[^>]*>[\s\S]*?<\/(?:script|style|iframe)\s*>/gi,' ')
 .replace(/<[^>]*>/g,' ').replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi,(m,d,h,n)=>{
 if(d||h){const x=parseInt(d||h,d?10:16);return x>0&&x<=0x10ffff&&!(x>=0xd800&&x<=0xdfff)?String.fromCodePoint(x):' ';}
 return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',hellip:'…',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',mdash:'—',ndash:'–'})[n.toLowerCase()]??m;
 }).replace(/\s+/g,' ').trim().slice(0,limit);
}
function creditOkay(credit,articleUrl='',imageUrl=''){
 // Earth Observatory explicitly permits reuse except third-party material. Only the two verified EO staff credits on EO article+asset paths are added.
 if(/^NASA Earth Observatory\s*\/\s*(?:Michala Garrison|Lauren Dauphin)$/i.test(credit))return /^https:\/\/science\.nasa\.gov\/earth\/earth-observatory\//.test(articleUrl)&&/^https:\/\/assets\.science\.nasa\.gov\/dynamicimage\/assets\/science\/esd\/eo\//.test(imageUrl);
 // Only unmistakable NASA or NASA/JPL credit; omit partner-only and ambiguous copyright claims.
 return /^(?:image(?: credit)?|credit|photo(?: credit)?|artwork)\s*:\s*/i.test(credit)
 ?creditOkay(credit.replace(/^[^:]+:\s*/,''),articleUrl,imageUrl):
 /^NASA(?:\s*\/\s*JPL(?:-Caltech)?|\s*\/\s*(?:Goddard|GSFC|JSC|KSC|MSFC|LaRC|ARC|Glenn|Armstrong)|\s+Goddard(?: Space Flight Center)?|\s+Johnson Space Center|\s+Kennedy Space Center)?$/i.test(credit);
}
function mediaOf(p){
 const m=p?._embedded?.['wp:featuredmedia']?.[0];if(!m||m.media_type!=='image')return null;
 const credit=plain(m.credits||m.nasa_hds_core_meta_image_credit,200);
 const url=safeUrl(m.media_details?.sizes?.large?.source_url||m.media_details?.sizes?.medium_large?.source_url||m.source_url,true);
 if(!url||!creditOkay(credit,p.link,url))return null;return {url,credit,alt:plain(m.alt_text||m.caption?.rendered,200)};
}
function timestamp(v){const s=String(v??'');const t=Date.parse(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(s)?s+'Z':s);return Number.isFinite(t)?new Date(t).toISOString():'';}
function record(title,url,date,summary,source,image=null){
 const a={title:plain(title,220),url:safeUrl(url),published:timestamp(date),summary:plain(summary,280),source,image};
 return a.title&&a.url&&a.published?a:null;
}
function parsePosts(posts,source){
 if(!Array.isArray(posts))throw Error('Unexpected NASA JSON');
 return posts.slice(0,12).map(p=>record(p.title?.rendered,p.link,p.date_gmt,p.excerpt?.protected?'':p.excerpt?.rendered,source,mediaOf(p))).filter(Boolean);
}
function parseRSS(xml,source,Parser=typeof DOMParser!=='undefined'?DOMParser:null){
 if(!Parser||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Unsupported NASA feed');
 const doc=new Parser().parseFromString(xml,'application/xml');
 if(doc.querySelector('parsererror')||doc.documentElement?.localName!=='rss')throw Error('Invalid NASA RSS');
 return Array.from(doc.querySelectorAll('channel > item')).slice(0,12).map(p=>record(
 p.querySelector('title')?.textContent,p.querySelector('link')?.textContent,p.querySelector('pubDate')?.textContent,p.querySelector('description')?.textContent,source)).filter(Boolean);
}
function keyFor(item){const key=new URL(item.url);key.hash='';key.search='';return key.href.replace(/\/$/,'');}
function merge(groups,limit=MAX_ITEMS){
 const items=new Map();
 for(const group of groups)for(const item of group){
 const id=keyFor(item);
 const existing=items.get(id);if(!existing||(!existing.image&&item.image))items.set(id,item);
 }
 return [...items.values()].sort((a,b)=>b.published.localeCompare(a.published)).slice(0,limit);
}
async function boundedBody(response){
 const length=Number(response.headers?.get?.('Content-Length')||0);if(length>MAX_BYTES)throw Error('NASA feed too large');
 if(!response.body?.getReader){const text=await response.text();if(text.length>MAX_BYTES)throw Error('NASA feed too large');return text;}
 const reader=response.body.getReader(),decoder=new TextDecoder();let size=0,text='';
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){await reader.cancel();throw Error('NASA feed too large');}text+=decoder.decode(value,{stream:true});}return text+decoder.decode();}finally{reader.releaseLock();}
}
async function loadSource(source,fetcher,Parser){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 try{const response=await fetcher(source.url,{signal:controller.signal,credentials:'omit',cache:'default',redirect:'error',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('NASA feed unavailable');const body=await boundedBody(response);
 const list=source.kind==='json'?parsePosts(JSON.parse(body),source.label):parseRSS(body,source.label,Parser);
 if(!list.length)throw Error('NASA feed returned no valid stories');return list;
 }finally{clearTimeout(timeout);}
}

const CACHE_KEY='vearth-nasa-news-public-v1',CACHE_LIMIT=250000;
const SNAPSHOT_AT='2026-12-26T20:04:48.252Z';
// Official NASA WP feed records sampled at SNAPSHOT_AT; not live and only excerpts.
const SNAPSHOT=[{"source":"NASA","title":"NASA’s MoonFall Lunar Drones Taking Shape at JPL","url":"https://www.nasa.gov/missions/moonfall/nasas-moonfall-lunar-drones-taking-shape-at-jpl/","published":"2026-12-23T17:00:09Z","summary":"Inspired by the pioneering flights made across the Red Planet’s skies by NASA’s Ingenuity Mars Helicopter, a mission to send a group of flying drones to the Moon’s South Pole region is moving forward at the agency’s Jet Propulsion Laboratory in Southern California.","image":{"url":"https://www.nasa.gov/wp-content/uploads/2026/12/1-pia26786-moonfall-artwork-scouting.jpg?w=1024","credit":"NASA/JPL-Caltech","alt":"An illustration of a three-legged robotic lander firing glowing thrusters as it descends toward a cratered surface beneath a starry sky."}},{"source":"NASA","title":"NASA’s Curiosity Mars Rover Becomes Longest-Operating Surface Mission","url":"https://www.nasa.gov/missions/mars-science-laboratory/curiosity-rover/nasas-curiosity-mars-rover-becomes-longest-operating-surface-mission/","published":"2026-12-23T16:02:41Z","summary":"On Wednesday, NASA’s Curiosity rover broke the record for the longest-operating mission on the Martian surface, and it took a selfie in anticipation of the milestone.","image":null},{"source":"NASA","title":"NASA Odyssey’s Final Images of Mars Show Cratered Landscape","url":"https://www.nasa.gov/missions/odyssey/nasa-odysseys-final-images-of-mars-show-cratered-landscape/","published":"2026-12-21T16:36:57Z","summary":"For 25 years, NASA’s 2001 Mars Odyssey orbiter mapped the ice, chemical makeup, and elements of the Red Planet’s surface, providing data that scientists still use today when looking for potential landing sites.","image":null},{"source":"NASA Science","title":"NASA’s Hubble Telescope Spots Host Star Stripping Planet’s Atmosphere","url":"https://science.nasa.gov/missions/hubble/nasas-hubble-telescope-spots-host-star-stripping-planets-atmosphere/","published":"2026-12-24T10:00:00Z","summary":"Astronomers using Hubble found a planet whose atmosphere is being removed and funneled toward the star by the star’s magnetic field.","image":null},{"source":"NASA Science","title":"Curiosity Blog, Sols 5111-5124: Rover-Joyed This Holiday Season on Mars","url":"https://science.nasa.gov/blog/curiosity-blog-sols-5111-5124-rover-joyed-this-holiday-season-on-mars/","published":"2026-12-23T22:42:08Z","summary":"Written by Lucy Thompson, Senior Research Scientist, University of New Brunswick, Canada Earth planning date: Monday, Dec. 21, 2026","image":null},{"source":"NASA Science","title":"Curiosity Blog, Sols 5104-5110: Imaging Sedimentological Features at ‘Valle Grande’","url":"https://science.nasa.gov/blog/curiosity-blog-sols-5104-5110-imaging-sedimentological-features-at-valle-grande/","published":"2026-12-21T23:43:48Z","summary":"Written by Benjamin Tutolo, Professor, University of Calgary Earth planning date: Friday, Dec. 18, 2026","image":{"url":"https://assets.science.nasa.gov/dynamicimage/assets/science/missions/msl/2026/curiosity-rover-updates/december/https___mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_05109_opgs_edr_fcam_FRB_851049762EDR_F1271740FHAZ00302M_.JPG?w=1024&h=1024&fit=clip","credit":"Credit: NASA/JPL-Caltech","alt":"Black-and-white wide-angle Front Hazcam view from NASA’s Curiosity rover showing layered Martian bedrock, scattered rocks, and a rising ridge under a clear sky."}},{"source":"NASA Science","title":"NASA Learned How to Fly Spacecraft for Decades on Single Tank of Fuel","url":"https://science.nasa.gov/missions/lro/how-to-fly-moon-spacecraft-for-decades-on-single-tank-of-fuel/","published":"2026-12-21T20:28:21Z","summary":"LRO has virtually eliminated the need to fire its thrusters to perform a critical maneuver that previously accounted for most of the spacecraft’s fuel use.","image":null},{"source":"NASA Science","title":"NASA’s Hubble Data Helps Crack Egg-Shaped Dwarf Planet’s Interior","url":"https://science.nasa.gov/missions/hubble/nasas-hubble-data-helps-crack-egg-shaped-dwarf-planets-interior/","published":"2026-12-21T15:00:28Z","summary":"Haumea is a tough egg to crack, but data collected by Hubble is helping unscramble some of this dwarf planet’s perplexing nature.","image":null}];
function validatedCached(items,source){
 if(!Array.isArray(items))return [];
 return items.slice(0,12).map(x=>{
  if(!x||x.source!==source)return null;
  const pic=x.image,credit=plain(pic?.credit,200),url=safeUrl(pic?.url,true);
  return record(x.title,x.url,x.published,x.summary,source,url&&creditOkay(credit,x.url,url)?{url,credit,alt:plain(pic.alt,200)}:null);
 }).filter(Boolean);
}
function defaultStorage(){try{return globalThis.localStorage;}catch{return null;}}
function readCache(storage){
 try{const raw=storage?.getItem(CACHE_KEY);if(!raw||raw.length>CACHE_LIMIT)return null;const data=JSON.parse(raw);return Array.isArray(data)?{version:1,groups:data}:data?.version===2&&Array.isArray(data.groups)?data:null}catch{return null}
}
function initialGroups(storage){
 const result=new Map();
 for(const source of SOURCES){const entries=validatedCached(SNAPSHOT,source.label);if(entries.length)result.set(source.label,{items:entries,checkedAt:SNAPSHOT_AT,kind:'snapshot'});}
 try{
  const cache=readCache(storage)?.groups||[];
  for(const entry of cache.slice(0,SOURCES.length)){
   if(!entry||!SOURCES.some(s=>s.label===entry.source))continue;
   const checkedAt=timestamp(entry.checkedAt),entries=validatedCached(entry.items,entry.source),old=result.get(entry.source);
   if(entries.length&&checkedAt&&(!old||checkedAt>=old.checkedAt))result.set(entry.source,{items:entries,checkedAt,kind:'saved'});
  }
 }catch{/* disabled/malformed storage cannot block news */}
 return result;
}
function cachedArchive(rows){return !Array.isArray(rows)?[]:rows.slice(0,ARCHIVE_MAX).flatMap(x=>SOURCES.some(s=>s.label===x?.source)?validatedCached([x],x.source).map(y=>({...y,archived:true})):[])}
function persistGroups(storage,groups,meta={}){
 try{const cache=[...groups].filter(([,g])=>g.kind!=='snapshot').map(([source,g])=>({source,checkedAt:g.checkedAt,items:validatedCached(g.items,source)}));let data={version:2,...(readCache(storage)||{}),...meta,version:2,groups:cache};data.archive=cachedArchive(data.archive);let raw=JSON.stringify(data);while(raw.length>CACHE_LIMIT&&data.archive.length){data.archive.pop();raw=JSON.stringify(data)}if(raw.length<=CACHE_LIMIT)storage?.setItem(CACHE_KEY,raw);}catch{/* quota/privacy mode must not block news */}
}


function featuredRecords(includeTextOnly=false){
 return FEATURED.map(x=>record(x.title,x.url,x.published,x.summary,x.source,x.image&&safeUrl(x.image.url,true)&&creditOkay(x.image.credit,x.url,x.image.url)?{...x.image}:null)).filter(Boolean).map(x=>({...x,editorial:true})).filter(x=>includeTextOnly||x.image).slice(0,8);
}
function filterStories(entries,includeTextOnly=false){return entries.filter(x=>includeTextOnly||x.image);}
function archiveUrl(source,page){
 if(source?.kind!=='json'||!SOURCES.some(s=>s===source)||!Number.isInteger(page)||page<2||page>PAGE_MAX)throw Error('Invalid NASA archive page');
 return source.url+'&page='+page;
}
async function loadArchivePage(source,page,fetcher){
 const url=archiveUrl(source,page),controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
 try{
 const response=await fetcher(url,{signal:controller.signal,credentials:'omit',cache:'default',redirect:'error',referrerPolicy:'no-referrer'});
 if(!response.ok){if(response.status===400){const parsed=JSON.parse(await boundedBody(response));if(parsed?.code==='rest_post_invalid_page_number')return {items:[],done:true};}throw Error('NASA archive unavailable');}
 const raw=JSON.parse(await boundedBody(response));if(!Array.isArray(raw))throw Error('Unexpected NASA archive');
 const list=parsePosts(raw,source.label);if(raw.length&&!list.length)throw Error('No valid NASA archive records');
 const totalPages=Number(response.headers?.get?.('X-WP-TotalPages')||0);
 return {items:list,done:!raw.length||(totalPages>0&&page>=totalPages)||page>=PAGE_MAX};
 }finally{clearTimeout(timeout);}
}

function mount({panel,viewport,onClose=()=>{},fetcher=(...args)=>globalThis.fetch(...args),now=()=>Date.now(),storage=defaultStorage()}){
 if(!panel||!viewport)throw Error('NASA News needs panel and viewport');
 const doc=panel.ownerDocument,stored=readCache(storage),validTime=x=>Number.isFinite(x)&&x>=0&&x<=now();let active=false,destroyed=false,pending=null,lastAttempt=validTime(stored?.lastAttempt)?stored.lastAttempt:null,lastSuccess=validTime(stored?.lastSuccess)?stored.lastSuccess:0,failed=Array.isArray(stored?.failed)?stored.failed.filter(x=>SOURCES.some(s=>s.label===x)).slice(0,3):[],groups=initialGroups(storage),overlay=null,landing=null,landingStatus=null,landingItems=null,landingFeatured=null,landingCount=null,landingMore=null,resizeWatcher=null,requestGeneration=0,includeTextOnly=false,archive=cachedArchive(stored?.archive),archivePending=null,archiveFailure=[],archiveAutoBlocked=false,lastAuto=0;
 const pageState=new Map(SOURCES.filter(s=>s.kind==='json').map(s=>[s.label,{page:2,done:false}]));for(const [label,cursor] of Object.entries(stored?.pageState||{})){if(pageState.has(label)&&Number.isInteger(cursor?.page)&&cursor.page>=2&&cursor.page<=PAGE_MAX+1)pageState.set(label,{page:cursor.page,done:cursor.done===true})}const persist=()=>persistGroups(storage,groups,{lastAttempt,lastSuccess,failed,archive,pageState:Object.fromEntries(pageState)});const listKeys=new WeakMap();
 const el=(tag,text,className)=>{const node=doc.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
 const root=el('section',undefined,'ve-nasa');root.setAttribute('aria-label','NASA News');root.style.cssText='display:flex;flex-direction:column;gap:12px;color:inherit;';
 const header=el('div');header.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;';
 const title=el('strong','NASA News');const refreshButton=el('button','Refresh');refreshButton.type='button';refreshButton.style.cssText='min-height:44px;padding:8px 14px;cursor:pointer;';
 header.append(title);
 const imageLabel=el('label');imageLabel.style.cssText='display:flex;align-items:center;gap:8px;min-height:44px;';const includeCheckbox=el('input');includeCheckbox.type='checkbox';includeCheckbox.checked=false;includeCheckbox.addEventListener('change',()=>setIncludeTextOnly(includeCheckbox.checked));imageLabel.append(includeCheckbox,el('span','Include news without images'));let mainCheckbox=null;
 const status=el('p');status.setAttribute('role','status');status.style.cssText='font-size:12px;line-height:1.5;margin:0;';
 const items=el('div');items.style.cssText='display:grid;gap:12px;';
 const sourceLink=el('a','Official NASA RSS sources');sourceLink.href='https://www.nasa.gov/rss-feeds/';sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';const count=el('p');count.style.cssText='font-size:12px;margin:0;';const moreButton=el('button','Load older news');moreButton.type='button';moreButton.style.cssText='min-height:44px;';moreButton.addEventListener('click',()=>loadOlder());root.append(header,imageLabel,status,count,items,moreButton,sourceLink);panel.append(root);
 function format(t){return new Date(t).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});}
 function imageFigure(item){if(!item.image)return null;const fig=el('figure');fig.style.cssText='margin:0;';const img=el('img');img.src=item.image.url;img.alt=item.image.alt||item.title;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.style.cssText='display:block;width:100%;max-height:420px;object-fit:contain;background:#111827;border-radius:10px;';img.addEventListener('error',()=>{img.remove();fig.append(el('small','Verified source image temporarily unavailable.'));},{once:true});const credit=el('figcaption','Image: '+item.image.credit);credit.style.cssText='font-size:11px;margin-top:5px;';fig.append(img,credit);return fig;}
 function link(item){const a=el('a','Read original on NASA');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:inline-flex;align-items:center;min-height:44px;';return a;}
 function closeReader(notify=true){if(overlay){overlay.remove();overlay=null;}if(notify){closeLanding();onClose();}}
 function closeLanding(){if(landing)landing.hidden=true;}
 function destroyLanding(){if(resizeWatcher){resizeWatcher.disconnect();resizeWatcher=null;}landing?.remove();landing=null;}
 function setIncludeTextOnly(value){includeTextOnly=Boolean(value);includeCheckbox.checked=includeTextOnly;if(mainCheckbox)mainCheckbox.checked=includeTextOnly;render();}
 function updateColumns(){const cols=landing&&landing.clientWidth&&landing.clientWidth<520?'minmax(0,1fr)':'repeat(2,minmax(0,1fr))';if(landingFeatured)landingFeatured.style.gridTemplateColumns=cols;if(landingItems)landingItems.style.gridTemplateColumns=cols;}
 function showLanding(){if(destroyed)return;closeReader(false);if(!landing){landing=el('section');landing.setAttribute('aria-label','NASA News main viewport');landing.style.cssText='position:absolute;inset:0;z-index:999;overflow:auto;overscroll-behavior:contain;background:var(--panel-bg,#101a2b);color:var(--text,#f4f7fc);padding:clamp(12px,3vw,32px);box-sizing:border-box;touch-action:pan-y;pointer-events:auto;';const heading=el('div');heading.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;';const h=el('h1','NASA News');h.style.cssText='margin:0;font-size:clamp(20px,3vw,30px);';heading.append(h,refreshButton);landingStatus=el('p');landingStatus.setAttribute('role','status');landingStatus.style.cssText='font-size:13px;line-height:1.55;';const mainFilter=el('label');mainFilter.style.cssText='display:flex;align-items:center;gap:8px;min-height:44px;';mainCheckbox=el('input');mainCheckbox.type='checkbox';mainCheckbox.checked=includeTextOnly;mainCheckbox.addEventListener('change',()=>setIncludeTextOnly(mainCheckbox.checked));mainFilter.append(mainCheckbox,el('span','Include news without images'));
 const featuredHeading=el('h2',FEATURED_TITLES);featuredHeading.style.cssText='margin:20px 0 8px;';const editorialNote=el('p','Official editorial picks verified '+FEATURED_AT+'; NASA does not provide a verified public article-view ranking here.');editorialNote.style.cssText='font-size:13px;line-height:1.55;';
 const checkedSource=el('a','NASA featured/highlights source');checkedSource.href=FEATURED_SOURCE;checkedSource.target='_blank';checkedSource.rel='noopener noreferrer';
 landingFeatured=el('div');landingFeatured.setAttribute('aria-label','NASA editorial highlights');landingFeatured.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;';
 const listHeading=el('h2','Latest to older');listHeading.style.cssText='margin:24px 0 8px;';landingCount=el('p');landingCount.style.cssText='font-size:13px;line-height:1.55;';
 landingItems=el('div');landingItems.setAttribute('aria-label','Chronological NASA news');landingItems.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;';
 landingMore=el('button','Load older news');landingMore.type='button';landingMore.style.cssText='min-height:44px;padding:8px 18px;margin:18px auto;display:block;';landingMore.addEventListener('click',()=>loadOlder());
 landing.addEventListener('scroll',()=>{if(active&&landing&&!landing.hidden&&!archiveAutoBlocked&&now()-lastAuto>3000&&landing.scrollHeight-landing.scrollTop-landing.clientHeight<420){lastAuto=now();loadOlder(true);}}, {passive:true});
 landing.append(heading,landingStatus,mainFilter,featuredHeading,editorialNote,checkedSource,landingFeatured,listHeading,landingCount,landingItems,landingMore);viewport.append(landing);updateColumns();if(typeof ResizeObserver!=='undefined'){resizeWatcher=new ResizeObserver(updateColumns);resizeWatcher.observe(landing);}}landing.hidden=false;render();}
 function openReader(item){closeReader(false);if(landing)landing.hidden=true;const article=el('article');article.setAttribute('aria-label','NASA article preview');article.style.cssText='position:absolute;inset:0;z-index:1000;overflow:auto;overscroll-behavior:contain;background:var(--panel-bg,#101a2b);color:var(--text,#f4f7fc);padding:clamp(16px,4vw,48px);box-sizing:border-box;touch-action:pan-y;pointer-events:auto;';
 const inner=el('div');inner.style.cssText='max-width:820px;margin:auto;display:grid;gap:18px;';const back=el('button','← Back to news list');back.type='button';back.style.cssText='min-height:44px;justify-self:start;padding:8px 14px;';back.addEventListener('click',()=>showLanding());const h=el('h1',item.title);h.style.cssText='font-size:clamp(22px,3vw,34px);line-height:1.2;margin:0;';inner.append(back,h,el('div',item.source+' · '+format(item.published)+(item.editorial?' · editorial selection checked '+FEATURED_AT:item.archived?' · archive record':groups.get(item.source)?.kind!=='live'?' · saved source copy, checked '+format(groups.get(item.source)?.checkedAt):'')));
 const fig=imageFigure(item);if(fig)inner.append(fig);
 const p=el('p',item.summary||'No excerpt supplied by NASA.');p.style.cssText='font-size:18px;line-height:1.65;margin:0;';inner.append(p,link(item),el('small','Feed excerpt only. Open the original NASA story for the full article.'));
 article.append(inner);viewport.append(article);overlay=article;back.focus();
 }
 function render(){
 const oldFocus=doc.activeElement;const all=allStories();const featured=featuredRecords(includeTextOnly);const featuredKeys=new Set(featured.map(keyFor));const chronological=all.filter(x=>!featuredKeys.has(keyFor(x)));const visible=filterStories(chronological,includeTextOnly);
 const old=[...groups].filter(([,g])=>g.kind!=='live').map(([source,g])=>source+' ('+(g.kind==='snapshot'?'built-in snapshot':'saved copy')+', checked '+format(g.checkedAt)+')');
 const messages=[];if(pending)messages.push('Checking NASA feeds…');if(lastAttempt!==null)messages.push('Last check attempt: '+format(lastAttempt));if(lastSuccess)messages.push('Last successful live update: '+format(lastSuccess));if(old.length)messages.push('Showing previously downloaded news: '+old.join('; '));if(failed.length)messages.push('Unavailable on last attempt: '+failed.join(', ')+'. Retry with Refresh.');status.textContent=messages.join(' · ')||'NASA feed not loaded.';if(landingStatus)landingStatus.textContent=status.textContent;
 const countText='Showing '+visible.length+' of '+chronological.length+' loaded chronological stories · '+featured.length+' of '+featuredRecords(true).length+' editorial picks · '+(includeTextOnly?'Text-only stories included.':'Text-only stories hidden; enable checkbox to include them.')+' Archive coverage depends on the available sources.';count.textContent=countText;if(landingCount)landingCount.textContent=countText;
 
 function buildCard(item){
 const card=el('article');card.style.cssText='border:1px solid rgba(140,160,185,.3);border-radius:12px;padding:12px;display:grid;gap:8px;';
 const open=el('button',item.title);open.type='button';open.style.cssText='text-align:left;white-space:normal;line-height:1.35;min-height:44px;font-weight:600;cursor:pointer;padding:7px;';open.addEventListener('click',()=>openReader(item));card.append(open,el('small',item.source+' · '+format(item.published)+(item.editorial?' · editorial pick':item.archived?' · archive record':groups.get(item.source)?.kind!=='live'?' · saved source copy':'')));
 const fig=imageFigure(item);if(fig)card.append(fig);
 if(item.summary){const summary=el('p',item.summary);summary.style.cssText='font-size:13px;line-height:1.5;margin:0;';card.append(summary);}
 card.append(link(item));return card;
 }
 function updateList(container,rows,empty){if(!container)return;const key=JSON.stringify(rows.map(x=>[x,groups.get(x.source)?.kind]));if(listKeys.get(container)===key)return;listKeys.set(container,key);container.replaceChildren();for(const item of rows)container.append(buildCard(item));if(!rows.length)container.append(el('p',empty))}
 for(const c of [items,landingItems])updateList(c,visible,'No matching stories in the loaded archive. Change the image filter or Load older news.');updateList(landingFeatured,featured,'No verified reusable images on these editorial picks.');
 const ended=!canLoadMore();const buttonText=archivePending?'Loading older news…':ended?'Archive session limit / source end reached':archiveFailure.length?'Retry older news':'Load older news';for(const button of [moreButton,landingMore])if(button){button.textContent=buttonText;button.disabled=Boolean(archivePending)||ended;}
 if(archiveFailure.length){const message='Older pages unavailable from: '+archiveFailure.join(', ')+'. Previously loaded stories retained.';count.textContent+=' '+message;if(landingCount)landingCount.textContent+=' '+message;}
 updateColumns();
 refreshButton.disabled=Boolean(pending);
 if(oldFocus===refreshButton&&!refreshButton.disabled)refreshButton.focus();
 }

 function allStories(){return merge([...groups.values()].map(g=>g.items).concat([archive]),ARCHIVE_MAX);}
 function canLoadMore(){return allStories().length<ARCHIVE_MAX&&[...pageState.values()].some(p=>!p.done);}
 async function loadOlder(auto=false){
 if(destroyed||archivePending||!canLoadMore()||(auto&&archiveAutoBlocked))return archivePending;
 archiveFailure=[];if(!auto)archiveAutoBlocked=false;
 const sources=SOURCES.filter(s=>pageState.has(s.label)&&!pageState.get(s.label).done);
 const task=Promise.all(sources.map(async source=>{
  const cursor=pageState.get(source.label);
  try{
   const result=await loadArchivePage(source,cursor.page,fetcher);if(destroyed)return;
   archive=merge([archive,result.items.map(x=>({...x,archived:true}))],ARCHIVE_MAX);
   cursor.page++;cursor.done=result.done;persist();
  }catch{if(!destroyed)archiveFailure.push(source.label);}
  if(!destroyed)render();
 })).finally(()=>{if(!destroyed){archivePending=null;archiveAutoBlocked=archiveFailure.length>0;render();}});
 archivePending=task;render();return task;
 }

 async function refresh(){
 if(destroyed)return;if(pending)return pending;lastAttempt=now();const generation=++requestGeneration;
 failed=[];persist();
 const task=Promise.all(SOURCES.map(async source=>{
  try{const data=await loadSource(source,fetcher);if(destroyed||generation!==requestGeneration)return;
   lastSuccess=now();groups.set(source.label,{items:data,checkedAt:new Date(lastSuccess).toISOString(),kind:'live'});
   persist();
  }catch{if(!destroyed&&generation===requestGeneration)failed.push(source.label);}
  if(!destroyed&&generation===requestGeneration)render();
 })).finally(()=>{if(!destroyed&&generation===requestGeneration){pending=null;persist();render();}});
 pending=task;render();return task;
 }
 function activate(){if(destroyed||active)return;active=true;showLanding();if(lastAttempt===null||now()-lastAttempt>=INTERVAL)refresh();}
 function deactivate(){active=false;closeReader(false);closeLanding();}
 refreshButton.addEventListener('click',refresh);render();
 return {activate,deactivate,refresh,closeReader,showLanding,loadOlder,setIncludeTextOnly,destroy(){destroyed=true;requestGeneration++;deactivate();destroyLanding();root.remove();},getState(){return {active,lastAttempt,lastSuccess,failed:[...failed],items:allStories(),visibleItems:filterStories(allStories(),includeTextOnly),featured:featuredRecords(includeTextOnly),includeTextOnly,archiveFailure:[...archiveFailure],canLoadMore:canLoadMore(),sources:[...groups].map(([source,g])=>({source,kind:g.kind,checkedAt:g.checkedAt}))};}};

}
return Object.freeze({mount,safeUrl,plain,creditOkay,mediaOf,parsePosts,parseRSS,merge,boundedBody,loadSource,SOURCES,INTERVAL,initialGroups,persistGroups,CACHE_KEY,SNAPSHOT_AT,archiveUrl,loadArchivePage,featuredRecords,filterStories,ARCHIVE_MAX,PAGE_MAX});
});

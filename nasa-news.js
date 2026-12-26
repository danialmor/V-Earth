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
const INTERVAL=10*60*1000, MAX_BYTES=1000000, MAX_ITEMS=24;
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
function creditOkay(credit){
 // Only unmistakable NASA or NASA/JPL credit; omit partner-only and ambiguous copyright claims.
 return /^(?:image(?: credit)?|credit|photo(?: credit)?|artwork)\s*:\s*/i.test(credit)
 ?creditOkay(credit.replace(/^[^:]+:\s*/,'')):
 /^NASA(?:\s*\/\s*JPL(?:-Caltech)?|\s*\/\s*(?:Goddard|GSFC|JSC|KSC|MSFC|LaRC|ARC|Glenn|Armstrong)|\s+Goddard(?: Space Flight Center)?|\s+Johnson Space Center|\s+Kennedy Space Center)?$/i.test(credit);
}
function mediaOf(p){
 const m=p?._embedded?.['wp:featuredmedia']?.[0];if(!m||m.media_type!=='image')return null;
 const credit=plain(m.credits||m.nasa_hds_core_meta_image_credit,200);if(!creditOkay(credit))return null;
 const url=safeUrl(m.media_details?.sizes?.large?.source_url||m.media_details?.sizes?.medium_large?.source_url||m.source_url,true);
 if(!url)return null;return {url,credit,alt:plain(m.alt_text||m.caption?.rendered,200)};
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
function merge(groups){
 const items=new Map();
 for(const group of groups)for(const item of group){
 const key=new URL(item.url);key.hash='';key.search='';const id=key.href.replace(/\/$/,'');
 const existing=items.get(id);if(!existing||(!existing.image&&item.image))items.set(id,item);
 }
 return [...items.values()].sort((a,b)=>b.published.localeCompare(a.published)).slice(0,MAX_ITEMS);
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

const CACHE_KEY='vearth-nasa-news-public-v1',CACHE_LIMIT=100000;
const SNAPSHOT_AT='2026-12-26T20:04:48.252Z';
// Official NASA WP feed records sampled at SNAPSHOT_AT; not live and only excerpts.
const SNAPSHOT=[{"source":"NASA","title":"NASA’s MoonFall Lunar Drones Taking Shape at JPL","url":"https://www.nasa.gov/missions/moonfall/nasas-moonfall-lunar-drones-taking-shape-at-jpl/","published":"2026-12-23T17:00:09Z","summary":"Inspired by the pioneering flights made across the Red Planet’s skies by NASA’s Ingenuity Mars Helicopter, a mission to send a group of flying drones to the Moon’s South Pole region is moving forward at the agency’s Jet Propulsion Laboratory in Southern California.","image":{"url":"https://www.nasa.gov/wp-content/uploads/2026/12/1-pia26786-moonfall-artwork-scouting.jpg?w=1024","credit":"NASA/JPL-Caltech","alt":"An illustration of a three-legged robotic lander firing glowing thrusters as it descends toward a cratered surface beneath a starry sky."}},{"source":"NASA","title":"NASA’s Curiosity Mars Rover Becomes Longest-Operating Surface Mission","url":"https://www.nasa.gov/missions/mars-science-laboratory/curiosity-rover/nasas-curiosity-mars-rover-becomes-longest-operating-surface-mission/","published":"2026-12-23T16:02:41Z","summary":"On Wednesday, NASA’s Curiosity rover broke the record for the longest-operating mission on the Martian surface, and it took a selfie in anticipation of the milestone.","image":null},{"source":"NASA","title":"NASA Odyssey’s Final Images of Mars Show Cratered Landscape","url":"https://www.nasa.gov/missions/odyssey/nasa-odysseys-final-images-of-mars-show-cratered-landscape/","published":"2026-12-21T16:36:57Z","summary":"For 25 years, NASA’s 2001 Mars Odyssey orbiter mapped the ice, chemical makeup, and elements of the Red Planet’s surface, providing data that scientists still use today when looking for potential landing sites.","image":null},{"source":"NASA Science","title":"NASA’s Hubble Telescope Spots Host Star Stripping Planet’s Atmosphere","url":"https://science.nasa.gov/missions/hubble/nasas-hubble-telescope-spots-host-star-stripping-planets-atmosphere/","published":"2026-12-24T10:00:00Z","summary":"Astronomers using Hubble found a planet whose atmosphere is being removed and funneled toward the star by the star’s magnetic field.","image":null},{"source":"NASA Science","title":"Curiosity Blog, Sols 5111-5124: Rover-Joyed This Holiday Season on Mars","url":"https://science.nasa.gov/blog/curiosity-blog-sols-5111-5124-rover-joyed-this-holiday-season-on-mars/","published":"2026-12-23T22:42:08Z","summary":"Written by Lucy Thompson, Senior Research Scientist, University of New Brunswick, Canada Earth planning date: Monday, Dec. 21, 2026","image":null},{"source":"NASA Science","title":"Curiosity Blog, Sols 5104-5110: Imaging Sedimentological Features at ‘Valle Grande’","url":"https://science.nasa.gov/blog/curiosity-blog-sols-5104-5110-imaging-sedimentological-features-at-valle-grande/","published":"2026-12-21T23:43:48Z","summary":"Written by Benjamin Tutolo, Professor, University of Calgary Earth planning date: Friday, Dec. 18, 2026","image":{"url":"https://assets.science.nasa.gov/dynamicimage/assets/science/missions/msl/2026/curiosity-rover-updates/december/https___mars.nasa.gov_msl-raw-images_proj_msl_redops_ods_surface_sol_05109_opgs_edr_fcam_FRB_851049762EDR_F1271740FHAZ00302M_.JPG?w=1024&h=1024&fit=clip","credit":"Credit: NASA/JPL-Caltech","alt":"Black-and-white wide-angle Front Hazcam view from NASA’s Curiosity rover showing layered Martian bedrock, scattered rocks, and a rising ridge under a clear sky."}},{"source":"NASA Science","title":"NASA Learned How to Fly Spacecraft for Decades on Single Tank of Fuel","url":"https://science.nasa.gov/missions/lro/how-to-fly-moon-spacecraft-for-decades-on-single-tank-of-fuel/","published":"2026-12-21T20:28:21Z","summary":"LRO has virtually eliminated the need to fire its thrusters to perform a critical maneuver that previously accounted for most of the spacecraft’s fuel use.","image":null},{"source":"NASA Science","title":"NASA’s Hubble Data Helps Crack Egg-Shaped Dwarf Planet’s Interior","url":"https://science.nasa.gov/missions/hubble/nasas-hubble-data-helps-crack-egg-shaped-dwarf-planets-interior/","published":"2026-12-21T15:00:28Z","summary":"Haumea is a tough egg to crack, but data collected by Hubble is helping unscramble some of this dwarf planet’s perplexing nature.","image":null}];
function validatedCached(items,source){
 if(!Array.isArray(items))return [];
 return items.slice(0,12).map(x=>{
  if(!x||x.source!==source)return null;
  const pic=x.image,credit=plain(pic?.credit,200),url=safeUrl(pic?.url,true);
  return record(x.title,x.url,x.published,x.summary,source,url&&creditOkay(credit)?{url,credit,alt:plain(pic.alt,200)}:null);
 }).filter(Boolean);
}
function defaultStorage(){try{return globalThis.localStorage;}catch{return null;}}
function initialGroups(storage){
 const result=new Map();
 for(const source of SOURCES){const entries=validatedCached(SNAPSHOT,source.label);if(entries.length)result.set(source.label,{items:entries,checkedAt:SNAPSHOT_AT,kind:'snapshot'});}
 try{
  const raw=storage?.getItem(CACHE_KEY);if(!raw||raw.length>CACHE_LIMIT)return result;
  const cache=JSON.parse(raw);
  if(!Array.isArray(cache))return result;
  for(const entry of cache.slice(0,SOURCES.length)){
   if(!entry||!SOURCES.some(s=>s.label===entry.source))continue;
   const checkedAt=timestamp(entry.checkedAt),entries=validatedCached(entry.items,entry.source),old=result.get(entry.source);
   if(entries.length&&checkedAt&&(!old||checkedAt>old.checkedAt))result.set(entry.source,{items:entries,checkedAt,kind:'saved'});
  }
 }catch{/* disabled/malformed storage cannot block news */}
 return result;
}
function persistGroups(storage,groups){
 try{const cache=[...groups].filter(([,g])=>g.kind!=='snapshot').map(([source,g])=>({source,checkedAt:g.checkedAt,items:validatedCached(g.items,source)}));const raw=JSON.stringify(cache);if(raw.length<=CACHE_LIMIT)storage?.setItem(CACHE_KEY,raw);}catch{/* quota/privacy mode must not block news */}
}

function mount({panel,viewport,onClose=()=>{},fetcher=(...args)=>globalThis.fetch(...args),now=()=>Date.now(),storage=defaultStorage()}){
 if(!panel||!viewport)throw Error('NASA News needs panel and viewport');
 const doc=panel.ownerDocument;let active=false,destroyed=false,timer=null,pending=null,lastAttempt=0,lastSuccess=0,failed=[],groups=initialGroups(storage),overlay=null,landing=null,landingStatus=null,landingItems=null,requestGeneration=0;
 const el=(tag,text,className)=>{const node=doc.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
 const root=el('section',undefined,'ve-nasa');root.setAttribute('aria-label','NASA News');root.style.cssText='display:flex;flex-direction:column;gap:12px;color:inherit;';
 const header=el('div');header.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;';
 const title=el('strong','NASA News');const refreshButton=el('button','Refresh');refreshButton.type='button';refreshButton.style.cssText='min-height:44px;padding:8px 14px;cursor:pointer;';
 header.append(title,refreshButton);const browseButton=el('button','Browse in main view');browseButton.type='button';browseButton.style.cssText='min-height:44px;padding:8px 14px;cursor:pointer;';browseButton.addEventListener('click',showLanding);
 const status=el('p');status.setAttribute('role','status');status.style.cssText='font-size:12px;line-height:1.5;margin:0;';
 const items=el('div');items.style.cssText='display:grid;gap:12px;';
 const sourceLink=el('a','Official NASA RSS sources');sourceLink.href='https://www.nasa.gov/rss-feeds/';sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';root.append(header,browseButton,status,items,sourceLink);panel.append(root);
 function format(t){return new Date(t).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});}
 function imageFigure(item){if(!item.image)return null;const fig=el('figure');fig.style.cssText='margin:0;';const img=el('img');img.src=item.image.url;img.alt=item.image.alt||item.title;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.style.cssText='display:block;width:100%;max-height:420px;object-fit:contain;background:#111827;border-radius:10px;';img.addEventListener('error',()=>fig.remove(),{once:true});const credit=el('figcaption','Image: '+item.image.credit);credit.style.cssText='font-size:11px;margin-top:5px;';fig.append(img,credit);return fig;}
 function link(item){const a=el('a','Read original on NASA');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:inline-flex;align-items:center;min-height:44px;';return a;}
 function closeReader(notify=true){if(overlay){overlay.remove();overlay=null;}if(notify){closeLanding();onClose();}}
 function closeLanding(){if(landing)landing.remove();landing=null;landingStatus=null;landingItems=null;}
 function showLanding(){if(destroyed)return;closeReader(false);if(!landing){landing=el('section');landing.setAttribute('aria-label','NASA News main viewport');landing.style.cssText='position:absolute;inset:0;z-index:999;overflow:auto;overscroll-behavior:contain;background:var(--panel-bg,#101a2b);color:var(--text,#f4f7fc);padding:clamp(12px,3vw,32px);box-sizing:border-box;touch-action:pan-y;pointer-events:auto;';const heading=el('div');heading.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;';const h=el('h1','NASA News');h.style.cssText='margin:0;font-size:clamp(20px,3vw,30px);';const back=el('button','← Back to globe');back.type='button';back.style.cssText='min-height:44px;padding:8px 14px;';back.addEventListener('click',()=>{closeLanding();onClose();});heading.append(h,back);landingStatus=el('p');landingStatus.setAttribute('role','status');landingStatus.style.cssText='font-size:13px;line-height:1.55;';landingItems=el('div');landingItems.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px;';landing.append(heading,landingStatus,landingItems);viewport.append(landing);}landing.hidden=false;render();}
 function openReader(item){closeReader(false);if(landing)landing.hidden=true;const article=el('article');article.setAttribute('aria-label','NASA article preview');article.style.cssText='position:absolute;inset:0;z-index:1000;overflow:auto;overscroll-behavior:contain;background:var(--panel-bg,#101a2b);color:var(--text,#f4f7fc);padding:clamp(16px,4vw,48px);box-sizing:border-box;touch-action:pan-y;pointer-events:auto;';
 const inner=el('div');inner.style.cssText='max-width:820px;margin:auto;display:grid;gap:18px;';const back=el('button','← Back to globe');back.type='button';back.style.cssText='min-height:44px;justify-self:start;padding:8px 14px;';back.addEventListener('click',()=>closeReader());const h=el('h1',item.title);h.style.cssText='font-size:clamp(22px,3vw,34px);line-height:1.2;margin:0;';inner.append(back,h,el('div',item.source+' · '+format(item.published)+(groups.get(item.source)?.kind!=='live'?' · saved source copy, checked '+format(groups.get(item.source)?.checkedAt):'')));
 const fig=imageFigure(item);if(fig)inner.append(fig);
 const p=el('p',item.summary||'No excerpt supplied by NASA.');p.style.cssText='font-size:18px;line-height:1.65;margin:0;';inner.append(p,link(item),el('small','Feed excerpt only. Open the original NASA story for the full article.'));
 article.append(inner);viewport.append(article);overlay=article;back.focus();
 }
 function render(){
 const oldFocus=doc.activeElement;items.replaceChildren();if(landingItems)landingItems.replaceChildren();const all=merge([...groups.values()].map(g=>g.items));
 const old=[...groups].filter(([,g])=>g.kind!=='live').map(([source,g])=>source+' ('+(g.kind==='snapshot'?'built-in snapshot':'saved copy')+', checked '+format(g.checkedAt)+')');
 const messages=[];if(pending)messages.push('Checking NASA feeds…');if(lastSuccess)messages.push('Last successful live update: '+format(lastSuccess));if(old.length)messages.push('Showing previously downloaded news: '+old.join('; '));if(failed.length)messages.push('Currently unavailable: '+failed.join(', ')+'. Retry with Refresh.');status.textContent=messages.join(' · ')||'NASA feed not loaded.';if(landingStatus)landingStatus.textContent=status.textContent;
 if(!all.length){const message=pending?'Loading official NASA news…':'No verified stories available.';items.append(el('p',message));if(landingItems)landingItems.append(el('p',message));}
 function buildCard(item){
 const card=el('article');card.style.cssText='border:1px solid rgba(140,160,185,.3);border-radius:12px;padding:12px;display:grid;gap:8px;';
 const open=el('button',item.title);open.type='button';open.style.cssText='text-align:left;white-space:normal;line-height:1.35;min-height:44px;font-weight:600;cursor:pointer;padding:7px;';open.addEventListener('click',()=>openReader(item));card.append(open,el('small',item.source+' · '+format(item.published)+(groups.get(item.source)?.kind!=='live'?' · saved source copy':'')));
 const fig=imageFigure(item);if(fig)card.append(fig);
 if(item.summary){const summary=el('p',item.summary);summary.style.cssText='font-size:13px;line-height:1.5;margin:0;';card.append(summary);}
 card.append(link(item));return card;
 }
 for(const item of all){items.append(buildCard(item));if(landingItems)landingItems.append(buildCard(item));}
 refreshButton.disabled=Boolean(pending);
 if(oldFocus===refreshButton&&!refreshButton.disabled)refreshButton.focus();
 }
 async function refresh(){
 if(destroyed)return;if(pending)return pending;lastAttempt=now();const generation=++requestGeneration;
 failed=[];
 const task=Promise.all(SOURCES.map(async source=>{
  try{const data=await loadSource(source,fetcher);if(destroyed||generation!==requestGeneration)return;
   lastSuccess=now();groups.set(source.label,{items:data,checkedAt:new Date(lastSuccess).toISOString(),kind:'live'});
   persistGroups(storage,groups);
  }catch{if(!destroyed&&generation===requestGeneration)failed.push(source.label);}
  if(!destroyed&&generation===requestGeneration)render();
 })).finally(()=>{if(!destroyed&&generation===requestGeneration){pending=null;render();}});
 pending=task;render();return task;
 }
 function tick(){if(active&&!doc.hidden&&now()-lastAttempt>=INTERVAL)refresh();}
 function activate(){if(destroyed||active)return;active=true;showLanding();if(!lastAttempt||now()-lastAttempt>=INTERVAL)refresh();timer=setInterval(tick,60000);}
 function deactivate(){active=false;clearInterval(timer);timer=null;closeReader(false);closeLanding();}
 const visibility=()=>{if(!doc.hidden)tick();};doc.addEventListener('visibilitychange',visibility);refreshButton.addEventListener('click',refresh);render();
 return {activate,deactivate,refresh,closeReader,showLanding,destroy(){destroyed=true;requestGeneration++;deactivate();doc.removeEventListener('visibilitychange',visibility);root.remove();},getState(){return {active,lastSuccess,failed:[...failed],items:merge([...groups.values()].map(g=>g.items)),sources:[...groups].map(([source,g])=>({source,kind:g.kind,checkedAt:g.checkedAt}))};}};
}
return Object.freeze({mount,safeUrl,plain,creditOkay,mediaOf,parsePosts,parseRSS,merge,boundedBody,loadSource,SOURCES,INTERVAL,initialGroups,persistGroups,CACHE_KEY,SNAPSHOT_AT});
});

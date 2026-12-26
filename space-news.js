/* International official Space News; direct CORS only, no proxy. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VEarthSpaceNews=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const INTERVAL=24*60*60*1000,MAX_BYTES=400000,MAX_ITEMS=40,SNAPSHOT_AT='2026-12-26';
const SOURCES=[
 {id:'eso-news',label:'ESO',feed:'https://www.eso.org/public/news/feed/',official:'https://www.eso.org/public/news/',host:'www.eso.org',media:'https://cdn.eso.org/images/screen/',imagePage:'https://www.eso.org/public/images/',policy:'https://www.eso.org/public/copyright/'},
 {id:'eso-announcements',label:'ESO announcements',feed:'https://www.eso.org/public/announcements/feed/',official:'https://www.eso.org/public/announcements/',host:'www.eso.org',media:'https://cdn.eso.org/images/screen/',imagePage:'https://www.eso.org/public/images/',policy:'https://www.eso.org/public/copyright/'},
 {id:'esa-webb',label:'ESA/Webb (NASA–ESA–CSA partnership)',feed:'https://esawebb.org/news/feed/',official:'https://esawebb.org/news/',host:'esawebb.org',media:'https://cdn.esawebb.org/archives/images/screen/',imagePage:'https://esawebb.org/images/',policy:'https://esawebb.org/copyright/'},
 {id:'esa',label:'ESA',official:'https://www.esa.int/',host:'www.esa.int',note:'Official feed lacks cross-origin permission'},
 {id:'jaxa',label:'JAXA',official:'https://global.jaxa.jp/press/',host:'global.jaxa.jp',note:'Official feed lacks cross-origin permission'},
 {id:'csa',label:'CSA',official:'https://www.asc-csa.gc.ca/eng/news/',host:'www.asc-csa.gc.ca',note:'Official feed lacks cross-origin permission'},
 {id:'isro',label:'ISRO',official:'https://www.isro.gov.in/Archives.html',host:'www.isro.gov.in',note:'No compatible official feed verified'}
];
function safeURL(raw,host){try{let u=new URL(String(raw));return u.protocol==='https:'&&u.hostname===host&&!u.port&&!u.username&&!u.password?u.href:''}catch{return ''}}
function plain(raw,n=240){return String(raw??'').replace(/<(?:script|style|iframe)\b[^>]*>[\s\S]*?<\/(?:script|style|iframe)\s*>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi,(m,d,h,a)=>{if(d||h){let v=parseInt(d||h,d?10:16);return v>0&&v<=0x10ffff&&!(v>=0xd800&&v<=0xdfff)?String.fromCodePoint(v):' '}return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“',mdash:'—',ndash:'–',hellip:'…'})[a.toLowerCase()]??m}).replace(/\s+/g,' ').trim().slice(0,n)}
function excerpt(raw){let w=plain(raw,2000).split(/\s+/);return w.slice(0,20).join(' ')+(w.length>20?'…':'')}
function date(raw){let s=String(raw??'');if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;let t=Date.parse(s);return Number.isFinite(t)?new Date(t).toISOString():''}
function imageCandidate(raw,source){if(!source.media)return null;let u=String(raw);if(!u.startsWith(source.media))return null;let id=u.slice(source.media.length).match(/^([a-z0-9_-]{3,48})\.(?:jpg|jpeg|png)$/i);return id?{url:u,page:source.imagePage+id[1]+'/',policy:source.policy}:null}
function record(source,title,url,published,summary,candidate=null,image=null){let a={source:source.id,title:plain(title,220),url:safeURL(url,source.host),published:date(published),summary:plain(summary,300),candidate,image};return a.title&&a.url&&a.published?a:null}
function parseRSS(xml,source,Parser=typeof DOMParser!=='undefined'?DOMParser:null){
 if(!Parser||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Unsupported XML');
 let doc=new Parser().parseFromString(xml,'application/xml');if(doc.querySelector('parsererror')||doc.documentElement?.localName!=='rss')throw Error('Invalid RSS');
 return Array.from(doc.querySelectorAll('channel > item')).slice(0,8).map(x=>{
  let enclosure=x.querySelector('enclosure'),candidate=imageCandidate(enclosure?.getAttribute('url'),source);
  return record(source,x.querySelector('title')?.textContent,x.querySelector('link')?.textContent,x.querySelector('pubDate')?.textContent,excerpt(x.querySelector('description')?.textContent),candidate);
 }).filter(Boolean)
}
function verifiedCredit(html,candidate){
 if(!candidate)return null;
 // Only official image page, exact published full credit, explicit link to normal reuse policy.
 // Reject explicit non-CC/copyright restrictions or contradictory exceptions around credit.
 let match=String(html).match(/<div\s+class=["']credit["']\s*>([\s\S]{1,2500}?)<\/div>/i);
 if(!match)return null;let local=String(html).slice(Math.max(0,match.index-300),match.index+match[0].length+800);
 let credit=plain(match[1],2500);
 if(!credit||credit.length>1200||!/(?:href=["'][^"']*copyright[^"']*["'][^>]*>\s*Usage)/i.test(local)||/all rights reserved|not (?:licensed|released|available)|permission (?:required|needed)|copyright restrictions|non-commercial only/i.test(local))return null;
 return {...candidate,credit,license:'CC BY 4.0'};
}
async function request(url,fetcher,signal){
 let res=await fetcher(url,{credentials:'omit',cache:'default',redirect:'error',referrerPolicy:'no-referrer',signal});if(!res.ok)throw Error('Unavailable');
 let size=Number(res.headers?.get?.('Content-Length')||0);if(size>MAX_BYTES)throw Error('Response too large');
 if(!res.body?.getReader){let t=await res.text();if(t.length>MAX_BYTES)throw Error('Response too large');return t}
 let reader=res.body.getReader(),text='',decoder=new TextDecoder(),bytes=0;try{for(;;){let x=await reader.read();if(x.done)break;bytes+=x.value.byteLength;if(bytes>MAX_BYTES){await reader.cancel();throw Error('Response too large')}text+=decoder.decode(x.value,{stream:true})}return text+decoder.decode()}finally{reader.releaseLock()}
}
async function timed(url,fetcher){let c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{return await request(url,fetcher,c.signal)}finally{clearTimeout(t)}}
async function loadSource(source,fetcher,Parser,cache=new Map()){
 let rows=parseRSS(await timed(source.feed,fetcher),source,Parser);if(!rows.length)throw Error('Empty feed');
 await Promise.all(rows.map(async x=>{if(!x.candidate)return;let key=x.candidate.page;if(cache.has(key)){x.image=cache.get(key);return}
 try{x.image=verifiedCredit(await timed(key,fetcher),x.candidate);if(x.image&&cache.size<96)cache.set(key,x.image)}catch{ /* no verified credit, no embed */ }}));return rows;
}
function merge(groups){let m=new Map();for(let group of groups)for(let x of group){let old=m.get(x.url);if(!old||(!old.image&&x.image))m.set(x.url,x)}return [...m.values()].sort((a,b)=>b.published.localeCompare(a.published)).slice(0,MAX_ITEMS)}
const SNAPSHOT=[
 ['eso-news','Ancient star with unusual chemistry offers clues to early stars','https://www.eso.org/public/news/eso2616/','2026-12-18','Researchers studying DESI 1917 found exceptionally low iron alongside unusually abundant heavier elements.','eso2616a','DESI'],
 ['eso-news','Gas found in a young, inactive galaxy','https://www.eso.org/public/news/eso2615/','2026-12-10','ALMA observations reveal a gas reservoir in a galaxy where star formation had stopped.','eso2615a','ALMA(ESO/NAOJ/NRAO)/F. Valentino et al./NASA/ESA/CSA/J. Dunlop, A. Muzzin et al.'],
 ['esa-webb','Webb evidence for some of the first stars','https://esawebb.org/news/weic2623/','2026-12-18','Webb observations of the young galaxy Hebe provide clues to the first generation of stars.','weic2623a','NASA, ESA, CSA, STScI, B. Robertson (UC Santa Cruz), S. Tacchella (Cambridge), H. Übler (MPE), R. Maiolino (Cambridge), B. Johnson (CfA), M. Rieke (University of Arizona), D. Eisenstein (CfA), JADES Collaboration, GA-NIFS'],
 ['esa-webb','Webb studies supernova dust and stellar evolution','https://esawebb.org/news/weic2624/','2026-11-23','Infrared imagery of Cassiopeia A helps researchers investigate the star before its explosion.','weic2624a','NASA, ESA, CSA, T. Temim (Columbia University), R. Arendt (UMBC), D. Milisavljevic (Purdue University). Image Processing: J. DePasquale (STScI).'],
 ['esa','Hera images its asteroid targets in direct sunlight','https://www.esa.int/articles/about-us/directorates/operations/space-safety/hera/hera-s-asteroids-spotlit-in-sunlight','2026-12-23','Hera observed Didymos and Dimorphos from 13.8 km in a different lighting geometry.'],
 ['esa','Hera mission extension targets Benguella','https://www.esa.int/articles/about-us/directorates/operations/space-safety/hera/extended-hera-mission-will-go-on-to-unknown-asteroid','2026-12-22','ESA announced a future asteroid encounter after Hera completes its survey of the Didymos system.'],
 ['jaxa','Scientific findings from SLIM published','https://global.jaxa.jp/press/2026/12/20261221-1_e.html','2026-12-21','JAXA announced publications on the Smart Lander for Investigating Moon; release is Japanese only.'],
 ['csa','Joshua Kutryk to conduct another ISS spacewalk','https://www.asc-csa.gc.ca/eng/news/articles/2026/2026-12-23-joshua-kutryk-wil--head-outside-international-space-station-for-third-time.asp','2026-12-23','CSA announced that Kutryk and Anil Menon will support work on a failed cooling-system pump.'],
 ['csa','Canada advances lunar robotics','https://www.asc-csa.gc.ca/eng/news/articles/2026/2026-12-08-canada-advances-work-on-robotics-for-the-lunar-surface.asp','2026-12-08','Canada authorised additional work toward a robotic system for lunar surface operations.'],
 ['isro','Validation of new Gaganyaan parachute design','https://www.isro.gov.in/new_design_Parachute_for_Gaganyaan_Mission.html','2026-12-15','ISRO reported a successful test of a revised crew-module parachute design.']
].map(([id,title,url,dt,summary,imageId,credit])=>{let src=SOURCES.find(s=>s.id===id),candidate=imageId?imageCandidate(src.media+imageId+'.jpg',src):null;return record(src,title,url,dt,summary,candidate,candidate?{...candidate,credit,license:'CC BY 4.0'}:null)}).filter(Boolean);
const CACHE_KEY='vearth-space-news-public-v1',CACHE_LIMIT=160000;
function defaultStorage(){try{return globalThis.localStorage}catch{return null}}
function safeTime(raw){const n=Date.parse(raw);return Number.isFinite(n)?new Date(n).toISOString():''}
function cachedRows(items,source){
 if(!Array.isArray(items))return [];
 return items.slice(0,8).map(x=>{
  if(x?.source!==source.id)return null;let candidate=imageCandidate(x.image?.url,source),image=null;
  if(candidate&&x.image?.page===candidate.page&&x.image?.policy===candidate.policy&&x.image?.license==='CC BY 4.0'){
   const credit=plain(x.image.credit,1200);if(credit&&!/all rights reserved|permission required|non-commercial only/i.test(credit))image={...candidate,credit,license:'CC BY 4.0'}
  }
  return record(source,x.title,x.url,x.published,x.summary,null,image)
 }).filter(Boolean)
}
function readCache(storage,now){
 const groups=new Map(SOURCES.map(s=>[s.id,{kind:'snapshot',checkedAt:SNAPSHOT_AT,items:SNAPSHOT.filter(x=>x.source===s.id)}]));
 let lastAttempt=null,failed=[];
 try{const raw=storage?.getItem(CACHE_KEY);if(!raw||raw.length>CACHE_LIMIT)return {groups,lastAttempt,failed};
 const data=JSON.parse(raw);if(data?.version!==1||!Array.isArray(data.groups))return {groups,lastAttempt,failed};
 if(Number.isFinite(data.lastAttempt)&&data.lastAttempt>=0&&data.lastAttempt<=now)lastAttempt=data.lastAttempt;
 failed=Array.isArray(data.failed)?data.failed.filter(id=>SOURCES.some(s=>s.id===id&&s.feed)).slice(0,3):[];
 for(const g of data.groups.slice(0,SOURCES.length)){const source=SOURCES.find(s=>s.id===g?.id&&s.feed),checkedAt=safeTime(g?.checkedAt);if(!source||!checkedAt||Date.parse(checkedAt)>now)continue;const rows=cachedRows(g.items,source);if(rows.length&&checkedAt>=groups.get(source.id).checkedAt)groups.set(source.id,{items:rows,kind:'saved',checkedAt})}
 }catch{/* malformed / disabled storage must not block news */}
 return {groups,lastAttempt,failed}
}
function saveCache(storage,groups,lastAttempt,failed){
 try{const rows=[...groups].filter(([,g])=>g.kind!=='snapshot').map(([id,g])=>({id,checkedAt:g.checkedAt,items:cachedRows(g.items,SOURCES.find(s=>s.id===id))}));const raw=JSON.stringify({version:1,lastAttempt,failed,groups:rows});if(raw.length<=CACHE_LIMIT)storage?.setItem(CACHE_KEY,raw)}catch{/* quota/privacy mode must not block news */}
}
function mount({panel,viewport,onClose=()=>{},fetcher=(...a)=>globalThis.fetch(...a),now=()=>Date.now(),Parser,storage=defaultStorage()}){
 if(!panel||!viewport)throw Error('Space News requires panel and viewport');
 const doc=panel.ownerDocument,restored=readCache(storage,now()),groups=restored.groups;
 const cache=new Map([...groups.values()].flatMap(g=>g.items).filter(x=>x.image).map(x=>[x.image.page,x.image]));
 let active=false,destroyed=false,pending=null,lastAttempt=restored.lastAttempt,fail=restored.failed,include=false,landing=null,reader=null,views=[],selected='all';
 function e(tag,text,css){let n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(css)n.style.cssText=css;return n}
 function button(text,fn){let n=e('button',text,'min-height:44px;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;padding:8px 12px;cursor:pointer');n.type='button';n.addEventListener('click',fn);return n}
 function link(text,url){let a=e('a',text,'overflow-wrap:anywhere;display:inline-flex;align-items:center;min-height:44px');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
 const root=e('section',undefined,'display:grid;grid-template-columns:minmax(0,1fr);gap:10px;min-width:0;max-width:100%;overflow-wrap:anywhere');root.setAttribute('aria-label','Space News');panel.append(root);
 const fmt=x=>x?.slice(0,10)||'unknown';
 function sourceName(id){return SOURCES.find(s=>s.id===id)?.label||id}
 function buildControls(parent,wide){
  let h=e('div',undefined,'display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between');h.append(e(wide?'h1':'strong','Space News','margin:0'));const refreshControl=wide?button('Refresh',refresh):null;if(refreshControl)h.append(refreshControl);parent.append(h);
  let filters=e('div',undefined,'display:flex;flex-wrap:wrap;align-items:center;gap:12px;min-width:0');let label=e('label',undefined,'display:flex;align-items:center;min-height:44px;gap:8px');let cb=e('input');cb.type='checkbox';cb.checked=include;cb.addEventListener('change',()=>{include=cb.checked;render()});label.append(cb,e('span','Include news without images'));let sel=e('select',undefined,'max-width:100%;min-height:44px');sel.setAttribute('aria-label','Filter by agency');for(let s of [{id:'all',label:'All sources'},...SOURCES]){let opt=e('option',s.label);opt.value=s.id;sel.append(opt)}sel.value=selected;sel.addEventListener('change',()=>{selected=sel.value;render()});filters.append(label,sel);parent.append(filters);
  let status=e('p',undefined,'font-size:12px;line-height:1.55;margin:0');status.setAttribute('role','status');let list=e('div',undefined,wide?'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px;min-width:0':'display:grid;gap:12px;min-width:0');
  parent.append(status,list);
  let sources=e('details');sources.append(e('summary','Official sources and update availability'));for(let s of SOURCES){let row=e('div');row.append(link(s.label,s.official),e('small',s.feed?' · live feed when available':' · '+s.note));sources.append(row)}parent.append(sources);
  views.push({parent,cb,sel,status,list,refreshControl,key:null});return parent;
 }
 function figure(x,onFailure=()=>{}){if(!x.image)return null;let fig=e('figure',undefined,'margin:0;min-width:0'),img=e('img');img.src=x.image.url;img.alt=x.title;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.style.cssText='display:block;width:100%;max-height:58vh;object-fit:contain;background:#08121f;border-radius:8px';img.addEventListener('error',()=>{fig.remove();onFailure()},{once:true});let caption=e('figcaption',x.image.credit+' · '+x.image.license,'font-size:11px;line-height:1.5;overflow-wrap:anywhere');caption.append(e('br'),link('Image source',x.image.page),e('span',' · '),link('Reuse terms',x.image.policy));fig.append(img,caption);return fig}
 function preview(x){if(reader)reader.remove();if(landing)landing.hidden=true;reader=e('article',undefined,overlayCSS);reader.setAttribute('aria-label','Space News article preview');let inner=e('div',undefined,'display:grid;gap:14px;max-width:1000px;margin:auto;min-width:0');let b=button('← Back to news',()=>{reader?.remove();reader=null;if(landing)landing.hidden=false;else showLanding()});inner.append(b,e('h1',x.title,'margin:0;font-size:clamp(22px,3vw,34px);line-height:1.25'),e('small',sourceName(x.source)+' · '+fmt(x.published)+' · '+groups.get(x.source).kind));let f=figure(x);if(f)inner.append(f);inner.append(e('p',x.summary||'No short excerpt available.','font-size:17px;line-height:1.6'),link('Read original on '+sourceName(x.source),x.url),e('small','Brief preview only. Please visit the original source for the full article.'));reader.append(inner);viewport.append(reader);b.focus()}
 const overlayCSS='position:absolute;inset:0;z-index:1000;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;background:var(--panel-bg,#101a2b);color:var(--text,#f4f7fc);padding:clamp(12px,3vw,32px);box-sizing:border-box;touch-action:pan-y;pointer-events:auto;overflow-wrap:anywhere;min-width:0';
 function showLanding(){if(destroyed)return;if(reader){reader.remove();reader=null}if(!landing){landing=e('section',undefined,overlayCSS);landing.setAttribute('aria-label','Space News main viewport');viewport.append(landing);buildControls(landing,true)}landing.hidden=false;render()}
 function closeOverlays(){reader?.remove();reader=null;if(landing)landing.hidden=true}
 function closeAll(){closeOverlays();onClose()}
 function card(x){let c=e('article',undefined,'border:1px solid rgba(140,160,185,.3);border-radius:12px;padding:12px;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;overflow-wrap:anywhere');c.append(button(x.title,()=>preview(x)),e('small',sourceName(x.source)+' · '+fmt(x.published)+' · '+groups.get(x.source).kind));let f=figure(x,()=>{if(!include)c.remove()});if(f)c.append(f);if(x.summary)c.append(e('p',x.summary,'font-size:13px;line-height:1.55;margin:0'));c.append(link('Read original',x.url));return c}
 function render(){let rows=merge([...groups.values()].map(g=>g.items)).filter(x=>(selected==='all'||x.source===selected)&&(include||x.image));let messages=[pending?'Checking official live feeds…':''];if(lastAttempt!==null)messages.push('Last check attempt: '+new Date(lastAttempt).toLocaleString());for(let s of SOURCES.filter(s=>s.feed)){let g=groups.get(s.id);messages.push(s.label+': '+g.kind+' ('+fmt(g.checkedAt)+')'+(fail.includes(s.id)?', unavailable on last attempt':''))}messages.push('ESA, JAXA, CSA and ISRO: dated linked snapshots; no automatic live feed verified.');const key=JSON.stringify([include,selected,rows.map(x=>[x,groups.get(x.source).kind])]);for(let v of views){v.cb.checked=include;v.sel.value=selected;v.status.textContent=messages.filter(Boolean).join(' · ');if(v.refreshControl)v.refreshControl.disabled=Boolean(pending);if(v.key===key)continue;v.key=key;v.list.replaceChildren();if(!rows.length)v.list.append(e('p','No verified '+(include?'':'image-bearing ')+'stories. Try another source or include news without images.'));for(let x of rows)v.list.append(card(x))}}

 async function refresh(){if(destroyed)return;if(pending)return pending;lastAttempt=now();fail=[];saveCache(storage,groups,lastAttempt,fail);let task=Promise.all(SOURCES.filter(s=>s.feed).map(async s=>{try{let rows=await loadSource(s,fetcher,Parser,cache);if(!destroyed)groups.set(s.id,{items:rows,kind:'live',checkedAt:new Date(now()).toISOString()})}catch{if(!destroyed)fail.push(s.id)}})).finally(()=>{pending=null;if(!destroyed){saveCache(storage,groups,lastAttempt,fail);render()}});pending=task;render();return task}
 function activate(){if(destroyed||active)return;active=true;showLanding();if(lastAttempt===null||now()-lastAttempt>=INTERVAL)refresh()}
 function deactivate(){active=false;closeOverlays()}
 buildControls(root,false);render();
 return {activate,deactivate,refresh,showLanding,closeReader:closeAll,destroy(){destroyed=true;deactivate();landing?.remove();landing=null;views=[];root.remove()},getState(){return {active,lastAttempt,include,selected,failed:[...fail],items:merge([...groups.values()].map(g=>g.items)),sources:[...groups].map(([id,g])=>({id,kind:g.kind,checkedAt:g.checkedAt}))}}}

}
return Object.freeze({mount,SOURCES,SNAPSHOT_AT,SNAPSHOT,INTERVAL,safeURL,plain,excerpt,imageCandidate,verifiedCredit,parseRSS,loadSource,merge,request,CACHE_KEY,readCache,saveCache});
});

/* Individual agencies: official news references, explicit snapshot versus live status. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.VEarthAgencyNews=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const INTERVAL=86400000,MAX_BYTES=400000,MAX_ITEMS=40,SNAPSHOT_AT='2026-12-26';
const WEBB={id:'esa-webb',label:'ESA/Webb (NASA–ESA–CSA partnership)',feed:'https://esawebb.org/news/feed/',official:'https://esawebb.org/news/',host:'esawebb.org',media:'https://cdn.esawebb.org/archives/images/screen/',imagePage:'https://esawebb.org/images/',policy:'https://esawebb.org/copyright/'};
const AGENCIES=[
{id:'esa',label:'ESA',full:'European Space Agency',official:'https://www.esa.int/news-media/news',host:'www.esa.int',language:'English',note:'General ESA feed HTTP 200 without cross-origin permission. Dated ESA snapshots; separately, live joint Webb science feed.',partner:true},
{id:'roscosmos',label:'Roscosmos',full:'Russian State Space Corporation',official:'https://www.roscosmos.ru/',host:'www.roscosmos.ru',language:'Russian',note:'Official homepage and feed candidates returned HTTP 403. No current dated article verified; official website link only.'},
{id:'cnsa',label:'CNSA',full:'China National Space Administration',official:'https://www.cnsa.gov.cn/english/n6465652/n6465653/',host:'www.cnsa.gov.cn',language:'English (agency English site)',note:'Official English news index HTTP 200 without cross-origin permission; RSS candidate returned 404. Dated links only.'},
{id:'isro',label:'ISRO',full:'Indian Space Research Organisation',official:'https://www.isro.gov.in/Archives.html',host:'www.isro.gov.in',language:'English',note:'Official archive HTTP 200 without cross-origin permission; RSS candidates 404. Dated links only.'},
{id:'jaxa',label:'JAXA',full:'Japan Aerospace Exploration Agency',official:'https://global.jaxa.jp/press/',host:'global.jaxa.jp',language:'English; some releases Japanese only',note:'Official press RDF HTTP 200 without cross-origin permission. Dated JAXA records; licensed partner imagery where applicable.'},
{id:'csa',label:'CSA',full:'Canadian Space Agency',official:'https://www.asc-csa.gc.ca/eng/news/',host:'www.asc-csa.gc.ca',language:'English',note:'Official CSA Atom feed HTTP 200 without cross-origin permission. Dated CSA snapshots; separately, live joint Webb science feed.',partner:true}
];
const ESA_POLICY='https://photolibrary.esa.int/terms-and-conditions/';
const HERA={url:'https://media.esa.int/global/public/common/misc/2026/12/ds9-dec17.png?dl=',page:'https://www.esa.int/media/hera-image-of-didymos-and-dimorphos-from-17-km-away',credit:'ESA',license:'ESA Standard Licence (informational/editorial)',policy:ESA_POLICY};
const BEPI={url:'https://media.esa.int/global/public/common/misc/2026/12/403037/image-thumb__403037__fit_large/esa-bepicolombo-10122026-13x19cm-jmai-3127.4976aaee.webp',page:'https://www.esa.int/media/about-us/directorates/science/bepicolombo/esa-and-jaxa-celebrate-bepicolombo-s-orbiter-separation',credit:'ESA–J. Mai',license:'ESA Standard Licence (informational/editorial)',policy:ESA_POLICY};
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
 ['esa','Hera images asteroid targets in direct sunlight','https://www.esa.int/articles/about-us/directorates/operations/space-safety/hera/hera-s-asteroids-spotlit-in-sunlight','2026-12-23','Hera observed Didymos and Dimorphos in a geometry that reduced shadows.',null,true],
 ['esa','Hera mission extension targets Benguella','https://www.esa.int/articles/about-us/directorates/operations/space-safety/hera/extended-hera-mission-will-go-on-to-unknown-asteroid','2026-12-22','ESA plans another asteroid encounter after its current exploration of the Didymos system.'],
 ['esa','Hera closes in on its asteroid targets','https://www.esa.int/articles/about-us/directorates/operations/space-safety/hera/hera-closes-in-on-worldlet-in-motion','2026-12-17','The mission returned a more detailed image of the asteroid pair from approximately 17 km away.',HERA,true],
 ['esa','BepiColombo becomes first two-spacecraft mission at Mercury','https://www.esa.int/articles/about-us/directorates/science/bepicolombo/arrival-bepicolombo-becomes-first-two-spacecraft-mission-at-mercury','2026-12-10','The jointly operated mission confirmed separation of the ESA and JAXA orbiters.',BEPI,true],
 ['cnsa','Tianwen 2 collects asteroid samples','https://www.cnsa.gov.cn/english/n6465652/n6465653/c10820726/content.html','2026-12-05','CNSA reported the first successful collection of samples from asteroid 2016 HO3.',null,true],
 ['cnsa','International lunar sample loan applications announced','https://www.cnsa.gov.cn/english/n6465652/n6465653/c10806322/content.html','2026-11-09','The agency opened a further opportunity for international scientific study of returned lunar samples.'],
 ['cnsa','Two lunar minerals identified in Chang’e-5 samples','https://www.cnsa.gov.cn/english/n6465652/n6465653/c10743249/content.html','2026-04-24','Two minerals discovered in lunar material received formal recognition.'],
 ['isro','Gaganyaan crew-module uprighting system test','https://www.isro.gov.in/Successful_Development_of_CMUS_Gaganyaan_G1_mission.html','2026-12-20','A new system for safe recovery after crew-module splashdown passed functional validation.',null,true],
 ['isro','Validation of new Gaganyaan parachute design','https://www.isro.gov.in/new_design_Parachute_for_Gaganyaan_Mission.html','2026-12-15','ISRO reported a successful test of a revised crew-module parachute design.'],
 ['jaxa','Scientific findings from SLIM published','https://global.jaxa.jp/press/2026/12/20261221-1_e.html','2026-12-21','JAXA announced scientific publications about its lunar lander; the full release is Japanese only.',null,true,'Japanese only'],
 ['jaxa','MMX camera captures first Mars images of its journey','https://global.jaxa.jp/press/2026/12/20261216-1_e.html','2026-12-16','JAXA released early imagery from the camera aboard its spacecraft headed towards Mars and its moons.'],
 ['jaxa','Mercury orbiter Mio separates successfully','https://global.jaxa.jp/press/2026/12/20261214-1_e.html','2026-12-14','JAXA reported Mio had separated from ESA’s orbiter and restored communication. Image from the joint ESA–JAXA mission event on 10 December.',BEPI,true],
 ['jaxa','MMX mission completes initial critical operations','https://global.jaxa.jp/press/2026/10/20261021-1_e.html','2026-10-21','JAXA announced completion of initial spacecraft operations.'],
 ['csa','Joshua Kutryk to conduct another ISS spacewalk','https://www.asc-csa.gc.ca/eng/news/articles/2026/2026-12-23-joshua-kutryk-wil--head-outside-international-space-station-for-third-time.asp','2026-12-23','CSA announced that Kutryk and Anil Menon will support work on a failed cooling-system pump.',null,true],
 ['csa','Canada advances lunar robotics','https://www.asc-csa.gc.ca/eng/news/articles/2026/2026-12-08-canada-advances-work-on-robotics-for-the-lunar-surface.asp','2026-12-08','Canada authorised additional work toward a robotic system for lunar surface operations.'],
 ['csa','Canadian robotics flight controllers assist cargo capture','https://www.asc-csa.gc.ca/eng/news/articles/2026/2026-12-03-canadian-robotics-flight-controllers-assist-in-cygnus-cargo-vehicle-capture.asp','2026-12-03','CSA reported Canadarm2 operations supporting the capture of a resupply spacecraft.']
].map(([id,title,url,dt,summary,image,highlight,language])=>({...record(AGENCIES.find(a=>a.id===id),title,url,dt,summary,null,image||null),highlight:!!highlight,language:language||'English',kind:'snapshot'}));
const WEBB_SNAPSHOT=[
 ['Webb evidence for some of the first stars','weic2623','2026-12-18','Webb observations of the young galaxy Hebe provide clues to the first generation of stars.','NASA, ESA, CSA, STScI, B. Robertson (UC Santa Cruz), S. Tacchella (Cambridge), H. Übler (MPE), R. Maiolino (Cambridge), B. Johnson (CfA), M. Rieke (University of Arizona), D. Eisenstein (CfA), JADES Collaboration, GA-NIFS'],
 ['Webb studies supernova dust and stellar evolution','weic2624','2026-11-23','Infrared imagery of Cassiopeia A helps researchers investigate the star before its explosion.','NASA, ESA, CSA, T. Temim (Columbia University), R. Arendt (UMBC), D. Milisavljevic (Purdue University). Image Processing: J. DePasquale (STScI).']
].map(([title,id,dt,summary,credit])=>{let candidate=imageCandidate(WEBB.media+id+'a.jpg',WEBB);return {...record(WEBB,title,WEBB.official+id+'/',dt,summary,candidate,{...candidate,credit,license:'CC BY 4.0'}),language:'English',kind:'snapshot',highlight:false}});
function entriesFor(id){let agency=AGENCIES.find(a=>a.id===id);if(!agency)throw Error('Unknown agency');return SNAPSHOT.filter(x=>x.source===id).concat(agency.partner?WEBB_SNAPSHOT:[])}
const CACHE_KEY='vearth-agency-webb-public-v1',CACHE_LIMIT=75000;
function defaultStorage(){try{return globalThis.localStorage}catch{return null}}
function validSavedItems(items){if(!Array.isArray(items))return [];return items.slice(0,8).map(x=>{
 if(!x||x.source!==WEBB.id)return null;
 let candidate=imageCandidate(x.image?.url,WEBB),credit=plain(x.image?.credit,1200),image=candidate&&credit&&x.image.page===candidate.page&&x.image.policy===candidate.policy&&x.image.license==='CC BY 4.0'?{...candidate,credit,license:'CC BY 4.0'}:null;
 let r=record(WEBB,x.title,x.url,x.published,excerpt(x.summary),null,image);return r?{...r,language:'English',kind:'saved snapshot',highlight:false}:null;
 }).filter(Boolean)}
function readSaved(storage,at=Date.now()){try{let raw=storage?.getItem(CACHE_KEY);if(!raw||raw.length>CACHE_LIMIT)return null;let x=JSON.parse(raw),items=validSavedItems(x.items),checkedAt=date(x.checkedAt),lastAttempt=Number(x.lastAttempt);if(items.length&&checkedAt&&Number.isFinite(lastAttempt)&&lastAttempt>0&&lastAttempt<=at+60000)return {items,checkedAt,lastAttempt,failed:x.failed===true};return null}catch{return null}}
function saveState(storage,x){try{let raw=JSON.stringify({...x,items:validSavedItems(x.items)});if(raw.length<=CACHE_LIMIT)storage?.setItem(CACHE_KEY,raw)}catch{}}
function mount({agencyId,panel,viewport,onClose=()=>{},fetcher=(...a)=>globalThis.fetch(...a),now=()=>Date.now(),Parser,storage=defaultStorage()}){
 const agency=AGENCIES.find(s=>s.id===String(agencyId).toLowerCase());if(!agency||!panel||!viewport)throw Error('Agency News requires valid agency, panel and viewport');
 const defaultText=['roscosmos','cnsa','isro'].includes(agency.id);
 const doc=panel.ownerDocument;let active=false,destroyed=false,include=false,includePreference=null,pending=null,lastAttempt=0,checkedAt=SNAPSHOT_AT,live=false,failed=false,landing=null,reader=null,views=[],limit=6,failedImages=new Set();
 const own=SNAPSHOT.filter(x=>x.source===agency.id),cache=new Map(WEBB_SNAPSHOT.map(x=>[x.image.page,x.image]));let partner=agency.partner?WEBB_SNAPSHOT:[];
 const saved=agency.partner?readSaved(storage,now()):null;if(saved){partner=saved.items;lastAttempt=saved.lastAttempt;checkedAt=saved.checkedAt;live=false;failed=saved.failed;}
 const label=id=>id===WEBB.id?WEBB.label:agency.label, dateLabel=x=>x.published.length===10?x.published:x.published.replace('T',' ').replace(/:\d\d\.\d+Z$/,' UTC'),listAll=()=>merge([own,partner]);
 const e=(tag,text,css)=>{let n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(css)n.style.cssText=css;return n};
 function button(text,fn){let n=e('button',text,'min-height:44px;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;padding:8px 12px;cursor:pointer');n.type='button';n.addEventListener('click',fn);return n}
 function link(text,url){let a=e('a',text,'overflow-wrap:anywhere;display:inline-flex;align-items:center;min-height:44px');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
 const root=e('section',undefined,'display:grid;grid-template-columns:minmax(0,1fr);gap:10px;min-width:0;max-width:100%;overflow-wrap:anywhere');root.setAttribute('aria-label',agency.label+' News');panel.append(root);
 const overlayCss='position:absolute;inset:0;z-index:1000;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;background:var(--panel-bg,#101a2b);color:var(--text,#f4f7fc);padding:clamp(12px,3vw,32px);box-sizing:border-box;touch-action:pan-y;pointer-events:auto;overflow-wrap:anywhere;min-width:0';
 function controls(parent,wide){
  let h=e('div',undefined,'display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between');h.append(e(wide?'h1':'strong',agency.label+' News','margin:0'));
  if(wide&&agency.partner)h.append(button('Refresh',refresh));parent.append(h,e('p',agency.full+' · '+agency.language,'margin:0;font-size:13px'));
  let l=e('label',undefined,'display:flex;align-items:center;min-height:44px;gap:8px;flex-wrap:wrap');let cb=e('input');cb.type='checkbox';cb.checked=include;cb.addEventListener('change',()=>{includePreference=cb.checked;limit=6;render()});l.append(cb,e('span','Include news without images'));parent.append(l);
  let status=e('p',undefined,'font-size:12px;line-height:1.55;margin:0');status.setAttribute('role','status');let list=e('div',undefined,wide?'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px;min-width:0':'display:grid;gap:12px;min-width:0');
  let availability=e('div',undefined,'display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;padding:12px;border:1px solid rgba(140,160,185,.45);border-radius:12px;line-height:1.55');availability.setAttribute('role','status');let more=button('Show more loaded stories',()=>{limit+=6;render()});parent.append(availability,status,list,more);
  if(agency.partner)parent.append(link('Official Webb partnership releases',WEBB.official));
  views.push({parent,cb,status,list,more,availability});
 }
 function figure(x,fail){if(!x.image||failedImages.has(x.image.url))return null;let fig=e('figure',undefined,'margin:0;min-width:0'),img=e('img');img.src=x.image.url;img.alt=x.title;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.style.cssText='display:block;width:100%;max-height:58vh;object-fit:contain;background:#08121f;border-radius:8px';img.addEventListener('error',()=>{failedImages.add(x.image.url);fig.remove();fail?.()},{once:true});let caption=e('figcaption',x.image.credit+' · '+x.image.license,'font-size:11px;line-height:1.5;overflow-wrap:anywhere');caption.append(e('br'),link('Image source',x.image.page),e('span',' · '),link('Reuse terms',x.image.policy));fig.append(img,caption);return fig}
 function preview(x){if(reader)reader.remove();if(landing)landing.hidden=true;reader=e('article',undefined,overlayCss);reader.setAttribute('aria-label',agency.label+' article preview');let inner=e('div',undefined,'display:grid;gap:14px;max-width:1000px;margin:auto;min-width:0');let b=button('← Back to news',()=>{reader?.remove();reader=null;if(landing)landing.hidden=false;else showLanding()});inner.append(b,e('h1',x.title,'margin:0;font-size:clamp(22px,3vw,34px);line-height:1.25'),e('small',label(x.source)+' · '+dateLabel(x)+' · '+x.language+' · '+x.kind));let f=figure(x);if(f)inner.append(f);inner.append(e('p',x.summary||'No short excerpt available.','font-size:17px;line-height:1.6'),link('Read original on '+label(x.source),x.url),e('small','Brief preview only; open the source for the full article.'));reader.append(inner);viewport.append(reader);b.focus()}
 function showLanding(){if(destroyed)return;if(reader){reader.remove();reader=null}if(!landing){landing=e('section',undefined,overlayCss);landing.setAttribute('aria-label',agency.label+' News main viewport');viewport.append(landing);controls(landing,true)}landing.hidden=false;render()}
 function closeOverlays(){reader?.remove();reader=null;if(landing)landing.hidden=true}
 function closeReader(){closeOverlays();onClose()}
 function card(x){let c=e('article',undefined,'border:1px solid rgba(140,160,185,.3);border-radius:12px;padding:12px;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;overflow-wrap:anywhere');if(x.highlight)c.append(e('small','V-Galaxy editorial selection · not a popularity ranking','font-weight:600;color:inherit'));c.append(button(x.title,()=>preview(x)),e('small',label(x.source)+' · '+dateLabel(x)+' · '+x.language+' · '+x.kind));let f=figure(x,()=>{render()});if(f)c.append(f);if(x.summary)c.append(e('p',x.summary,'font-size:13px;line-height:1.55;margin:0'));c.append(link('Read original',x.url));return c}
 function render(){
  const all=listAll(),images=all.filter(x=>x.image&&!failedImages.has(x.image.url)),hasImages=images.length>0;
  // User-selected defaults: show text in Russia, China and India; other agencies stay image-first.
  include=includePreference===null?defaultText:includePreference;
  const rows=include?all:images;
  let message=agency.note+' Source checked '+SNAPSHOT_AT+'. ';
  if(agency.partner)message+=pending?'Checking joint Webb feed. ':('Webb partnership: '+(live?'live':'saved snapshot')+', checked '+checkedAt+(failed?'; currently unavailable. ':'. '));
  message+='Chronological order, newest first. '+(agency.partner?'Older loaded entries are shown locally; source archive links provide additional history.':'No live or complete historical archive claimed here.');
  for(let v of views){
   v.cb.checked=include;v.status.textContent=message;
   const contentKey=JSON.stringify([include,limit,all.length,images.length,rows]);if(v.contentKey===contentKey)continue;v.contentKey=contentKey;
   v.availability.replaceChildren();
   const heading=!all.length?'Official source only':(!hasImages?(include?'No reusable images available — showing text news':'Text news hidden by your filter'):images.length+' image-bearing '+(images.length===1?'story':'stories')+' · '+all.length+' verified '+(all.length===1?'entry':'entries'));
   v.availability.append(e('strong',heading));
   if(!all.length)v.availability.append(e('p',agency.note,'margin:0'));
   else if(!hasImages)v.availability.append(e('p',include?'All verified stories remain readable below. Images are not embedded without confirmed reuse rights or while unavailable.':'Enable “Include news without images” to show the verified articles.','margin:0'));
   v.availability.append(link('Official '+agency.label+' news / archive',agency.official));
   v.list.replaceChildren();
   if(!rows.length&&all.length)v.list.append(e('p','No image-bearing stories match this filter. Turn on text news to see available entries.'));
   for(let x of rows.slice(0,limit))v.list.append(card(x));
   v.more.hidden=rows.length<=limit;
  }
 }
 async function refresh(){if(destroyed||!agency.partner)return;if(pending)return pending;lastAttempt=now();failed=false;let task=loadSource(WEBB,fetcher,Parser,cache).then(rows=>{if(!destroyed){partner=rows.map(x=>({...x,language:'English',kind:'live',highlight:false}));live=true;checkedAt=new Date(now()).toISOString()}}).catch(()=>{if(!destroyed){failed=true;live=false;partner=partner.map(x=>({...x,kind:x.kind==='live'?'saved snapshot':x.kind}))}}).finally(()=>{pending=null;if(!destroyed){saveState(storage,{items:partner,lastAttempt,checkedAt,failed});render()}});pending=task;render();return task}
  function activate(){if(destroyed)return;if(active){showLanding();return}active=true;if(agency.partner){let latest=readSaved(storage,now());if(latest&&latest.lastAttempt>lastAttempt){partner=latest.items;lastAttempt=latest.lastAttempt;checkedAt=latest.checkedAt;failed=latest.failed;live=false}}showLanding();if(agency.partner&&(!lastAttempt||now()-lastAttempt>=INTERVAL))refresh()}
 function deactivate(){active=false;if(defaultText)includePreference=null;closeOverlays()}
 controls(root,false);render();
 return {activate,deactivate,refresh,showLanding,closeReader,destroy(){destroyed=true;deactivate();landing?.remove();landing=null;views=[];root.remove()},getState(){return {agencyId:agency.id,active,include,live,failed,items:listAll().map(x=>({...x,image:x.image?{...x.image}:null})),checkedAt}}}
}
return Object.freeze({mount,AGENCIES,entriesFor,WEBB,INTERVAL,SNAPSHOT_AT,CACHE_KEY,readSaved,validSavedItems,safeURL,parseRSS,verifiedCredit,loadSource,imageCandidate,request});
});

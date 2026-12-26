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
function mount({panel,viewport,onClose=()=>{},fetcher=globalThis.fetch,now=()=>Date.now()}){
 if(!panel||!viewport)throw Error('NASA News needs panel and viewport');
 const doc=panel.ownerDocument;let active=false,destroyed=false,timer=null,pending=null,lastAttempt=0,lastSuccess=0,failed=[],groups=new Map(),overlay=null,requestGeneration=0;
 const el=(tag,text,className)=>{const node=doc.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
 const root=el('section',undefined,'ve-nasa');root.setAttribute('aria-label','NASA News');root.style.cssText='display:flex;flex-direction:column;gap:12px;color:inherit;';
 const header=el('div');header.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;';
 const title=el('strong','NASA News');const refreshButton=el('button','Refresh');refreshButton.type='button';refreshButton.style.cssText='min-height:44px;padding:8px 14px;cursor:pointer;';
 header.append(title,refreshButton);
 const status=el('p');status.setAttribute('role','status');status.style.cssText='font-size:12px;line-height:1.5;margin:0;';
 const items=el('div');items.style.cssText='display:grid;gap:12px;';
 const sourceLink=el('a','Official NASA RSS sources');sourceLink.href='https://www.nasa.gov/rss-feeds/';sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';root.append(header,status,items,sourceLink);panel.append(root);
 function format(t){return new Date(t).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});}
 function imageFigure(item){if(!item.image)return null;const fig=el('figure');fig.style.cssText='margin:0;';const img=el('img');img.src=item.image.url;img.alt=item.image.alt||item.title;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.style.cssText='display:block;width:100%;max-height:420px;object-fit:contain;background:#111827;border-radius:10px;';img.addEventListener('error',()=>fig.remove(),{once:true});const credit=el('figcaption','Image: '+item.image.credit);credit.style.cssText='font-size:11px;margin-top:5px;';fig.append(img,credit);return fig;}
 function link(item){const a=el('a','Read original on NASA');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:inline-flex;align-items:center;min-height:44px;';return a;}
 function closeReader(notify=true){if(!overlay)return;overlay.remove();overlay=null;if(notify)onClose();}
 function openReader(item){closeReader(false);const article=el('article');article.setAttribute('aria-label','NASA article preview');article.style.cssText='position:absolute;inset:0;z-index:1000;overflow:auto;overscroll-behavior:contain;background:var(--panel-bg,#101a2b);color:var(--text,#f4f7fc);padding:clamp(16px,4vw,48px);box-sizing:border-box;touch-action:pan-y;';
 const inner=el('div');inner.style.cssText='max-width:820px;margin:auto;display:grid;gap:18px;';const back=el('button','← Back to globe');back.type='button';back.style.cssText='min-height:44px;justify-self:start;padding:8px 14px;';back.addEventListener('click',()=>closeReader());const h=el('h1',item.title);h.style.cssText='font-size:clamp(22px,3vw,34px);line-height:1.2;margin:0;';inner.append(back,h,el('div',item.source+' · '+format(item.published)));
 const fig=imageFigure(item);if(fig)inner.append(fig);
 const p=el('p',item.summary||'No excerpt supplied by NASA.');p.style.cssText='font-size:18px;line-height:1.65;margin:0;';inner.append(p,link(item),el('small','Feed excerpt only. Open the original NASA story for the full article.'));
 article.append(inner);viewport.append(article);overlay=article;back.focus();
 }
 function render(){
 const oldFocus=doc.activeElement;items.replaceChildren();const all=merge([...groups.values()]);
 status.textContent=pending?'Checking NASA feeds…':lastSuccess?'Last successful update: '+format(lastSuccess)+(failed.length?' · Cached entries retained for: '+failed.join(', '):''):failed.length?'NASA feed unavailable. Try Refresh.':'NASA feed has not been loaded.';
 if(!all.length)items.append(el('p',pending?'Loading official NASA news…':'No verified stories available.'));
 for(const item of all){
 const card=el('article');card.style.cssText='border:1px solid rgba(140,160,185,.3);border-radius:12px;padding:12px;display:grid;gap:8px;';
 const open=el('button',item.title);open.type='button';open.style.cssText='text-align:left;white-space:normal;line-height:1.35;min-height:44px;font-weight:600;cursor:pointer;padding:7px;';open.addEventListener('click',()=>openReader(item));card.append(open,el('small',item.source+' · '+format(item.published)));
 const fig=imageFigure(item);if(fig)card.append(fig);
 if(item.summary){const summary=el('p',item.summary);summary.style.cssText='font-size:13px;line-height:1.5;margin:0;';card.append(summary);}
 card.append(link(item));items.append(card);
 }
 refreshButton.disabled=Boolean(pending);
 if(oldFocus===refreshButton&&!refreshButton.disabled)refreshButton.focus();
 }
 async function refresh(){
 if(destroyed)return;if(pending)return pending;lastAttempt=now();const generation=++requestGeneration;
 const task=Promise.allSettled(SOURCES.map(s=>loadSource(s,fetcher))).then(results=>{
 if(destroyed||generation!==requestGeneration)return;
 failed=[];let success=false;results.forEach((result,i)=>{const name=SOURCES[i].label;if(result.status==='fulfilled'){groups.set(name,result.value);success=true;}else failed.push(name);});if(success)lastSuccess=now();
 }).finally(()=>{if(!destroyed&&generation===requestGeneration){pending=null;render();}});
 pending=task;render();return task;
 }
 function tick(){if(active&&!doc.hidden&&now()-lastAttempt>=INTERVAL)refresh();}
 function activate(){if(destroyed||active)return;active=true;if(!lastAttempt||now()-lastAttempt>=INTERVAL)refresh();timer=setInterval(tick,60000);}
 function deactivate(){active=false;clearInterval(timer);timer=null;closeReader(false);}
 const visibility=()=>{if(!doc.hidden)tick();};doc.addEventListener('visibilitychange',visibility);refreshButton.addEventListener('click',refresh);render();
 return {activate,deactivate,refresh,closeReader,destroy(){destroyed=true;requestGeneration++;deactivate();doc.removeEventListener('visibilitychange',visibility);root.remove();},getState(){return {active,lastSuccess,failed:[...failed],items:merge([...groups.values()])};}};
}
return Object.freeze({mount,safeUrl,plain,creditOkay,mediaOf,parsePosts,parseRSS,merge,boundedBody,loadSource,SOURCES,INTERVAL});
});

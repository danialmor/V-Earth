const assert=require('node:assert/strict');
const api=require('../nasa-news.js');
const p={title:{rendered:'NASA &amp; Science'},link:'https://science.nasa.gov/example/',date_gmt:'2026-12-24T10:00:00',excerpt:{rendered:'<p>Short <b>excerpt</b> &#8217; <script>alert(1)</script></p>'},_embedded:{'wp:featuredmedia':[{media_type:'image',credits:'NASA/JPL-Caltech',source_url:'https://www.nasa.gov/wp-content/uploads/photo.jpg',alt_text:'Image'}]}};
assert.equal(api.safeUrl('javascript:alert(1)'),'');
assert.equal(api.safeUrl('https://nasa.gov.evil.test/'),'');
assert.equal(api.safeUrl('https://www.nasa.gov@evil.test/'),'');
assert.equal(api.safeUrl('http://www.nasa.gov/x'),'');
assert.equal(api.safeUrl('https://www.nasa.gov:8080/x'),'');
assert.equal(api.safeUrl('https://www.nasa.gov/file.svg',true),'');
assert.equal(api.safeUrl('https://assets.science.nasa.gov/foo.jpg',true),'https://assets.science.nasa.gov/foo.jpg');
assert.equal(api.plain('<script>x</script><b>hello</b> &amp; &#x1F31D;'),'hello & 🌝');
assert.equal(api.plain('a'.repeat(1000)).length,280);
assert.equal(api.creditOkay('NASA/JPL-Caltech'),true);
assert.equal(api.creditOkay('Credit: NASA'),true);
assert.equal(api.creditOkay('NASA, ESA, Ralf Crawford (STScI)'),false);
assert.equal(api.creditOkay('Getty Images'),false);
const items=api.parsePosts([p],'NASA Science');
assert.equal(items.length,1);assert.equal(items[0].title,'NASA & Science');assert.equal(items[0].summary,'Short excerpt ’');
assert.equal(items[0].published,'2026-12-24T10:00:00.000Z');assert.equal(items[0].image.credit,'NASA/JPL-Caltech');
assert.equal(api.parsePosts([{...p,link:'https://www.nasa.gov.evil.test/'}],'NASA').length,0);
assert.equal(api.parsePosts([{...p,_embedded:{'wp:featuredmedia':[{...p._embedded['wp:featuredmedia'][0],credits:'NASA/ESA'}]}}],'NASA')[0].image,null);
assert.deepEqual(api.merge([[{...items[0],image:null}],[items[0]]]),items);
assert.equal(api.parsePosts([{...p,excerpt:{protected:true,rendered:'secret'}}],'NASA')[0].summary,'');
assert.throws(()=>api.parsePosts({},'NASA'));
assert.throws(()=>api.parseRSS('<!DOCTYPE x><rss/>','NASA',class{}));
(async()=>{
 const resp=new Response(JSON.stringify([p]));
 assert.equal((await api.boundedBody(resp)).startsWith('['),true);
 await assert.rejects(api.boundedBody(new Response('x'.repeat(1000001))),/too large/);
 assert.equal((await api.loadSource(api.SOURCES[0],async()=>new Response(JSON.stringify([p]))))[0].title,'NASA & Science');
 await assert.rejects(api.loadSource(api.SOURCES[0],async()=>new Response('fail',{status:503})),/unavailable/);

 // Minimal DOM fixture: verifies the mount renders cold snapshot before fetching,
 // then updates on the first successful source while the other sources remain pending.
 class Node{
  constructor(doc,tag){this.ownerDocument=doc;this.tagName=tag;this.children=[];this.style={};this.textContent='';this.listeners={};}
  setAttribute(){} addEventListener(type,fn){this.listeners[type]=fn;} removeEventListener(){} focus(){} remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
  append(...nodes){for(const node of nodes)node.parent=this;this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=[];this.append(...nodes);}
 }
 const doc={hidden:false,activeElement:null,createElement:t=>new Node(doc,t),addEventListener(){},removeEventListener(){}};
 const nodeText=n=>n.textContent+' '+n.children.map(nodeText).join(' ');
 const panel=doc.createElement('main'),viewport=doc.createElement('section');
 let stored='';
 const storage={getItem:()=>stored,setItem:(key,v)=>{assert.equal(key,api.CACHE_KEY);stored=v;}};
 const cold=api.mount({panel,viewport,storage,fetcher:async()=>{throw Error('offline');},now:()=>Date.parse('2026-12-27T00:00:00Z')});
 assert.equal(cold.getState().items.length,8);
 assert.match(nodeText(panel),/previously downloaded news/);
 assert.equal(cold.getState().includeTextOnly,false);
 assert.equal(cold.getState().featured.length,6);
 assert.ok(cold.getState().visibleItems.every(i=>i.image));
 assert.match(nodeText(panel),/Text-only stories hidden/);
 cold.showLanding();assert.match(nodeText(viewport),/NASA editorial highlights/);
 assert.match(nodeText(viewport),/previously downloaded news/);
 assert.doesNotMatch(nodeText(panel),/Hubble Telescope Spots Host Star/);
 cold.setIncludeTextOnly(true);
 assert.equal(cold.getState().featured.length,8);
 assert.match(nodeText(panel),/Hubble Telescope Spots Host Star/);
 assert.match(nodeText(viewport),/Hubble Telescope Spots Host Star/);
 assert.equal(cold.getState().canLoadMore,true);
 await cold.loadOlder();
 assert.equal(cold.getState().archiveFailure.length,2);
 assert.equal(cold.getState().items.length,8);
 assert.match(nodeText(panel),/Previously loaded stories retained/);
 assert.equal(cold.getState().lastSuccess,0);
 await cold.refresh();
 assert.equal(cold.getState().failed.length,3);
 assert.equal(cold.getState().items.length,8);
 assert.match(nodeText(panel),/Unavailable on last attempt/);
 cold.destroy();
 let finish;
 const blocked=new Promise(resolve=>{finish=resolve;});
 const panel2=doc.createElement('main');
 const progressive=api.mount({panel:panel2,viewport,storage,now:()=>Date.parse('2026-12-27T00:00:00Z'),
 fetcher:async url=>url===api.SOURCES[0].url?new Response(JSON.stringify([p])):blocked});
 const inProgress=progressive.refresh();
 for(let i=0;i<20&&progressive.getState().lastSuccess===0;i++)await new Promise(r=>setImmediate(r));
 assert.notEqual(progressive.getState().lastSuccess,0);
 assert.match(nodeText(panel2),/NASA & Science/);
 assert.match(nodeText(panel2),/Checking NASA feeds/);
 assert.equal(progressive.getState().sources.find(s=>s.source==='NASA').kind,'live');
 assert.ok(stored.length<100000);
 finish(new Response('fail',{status:503}));
 await inProgress;
 assert.equal(progressive.getState().failed.length,2);
 progressive.destroy();
 const restored=api.initialGroups(storage);
 assert.equal(restored.get('NASA').kind,'saved');
 assert.equal(restored.get('NASA').items[0].title,'NASA & Science');
 const unavailableStorage={getItem(){throw Error('blocked');},setItem(){throw Error('quota');}};
 assert.equal(api.initialGroups(unavailableStorage).get('NASA').kind,'snapshot');
 api.persistGroups(unavailableStorage,restored);
 
 assert.equal(api.featuredRecords(true).length,8);
 assert.equal(api.featuredRecords(false).length,6);
 assert.throws(()=>api.archiveUrl(api.SOURCES[0],0));
 assert.match(api.archiveUrl(api.SOURCES[0],31),/page=31$/);
 assert.equal(api.archiveUrl(api.SOURCES[0],2).endsWith('&page=2'),true);
 // A short page does not mean end; NASA returns fewer than requested.
 const pageResult=await api.loadArchivePage(api.SOURCES[0],2,async()=>new Response(JSON.stringify([p]),{headers:{'X-WP-TotalPages':'9'}}));
 assert.equal(pageResult.done,false);
 assert.equal((await api.loadArchivePage(api.SOURCES[0],3,async()=>new Response('[]',{headers:{'X-WP-TotalPages':'9983'}}))).done,false);
 assert.equal((await api.loadArchivePage(api.SOURCES[0],9983,async()=>new Response('[]',{headers:{'X-WP-TotalPages':'9983'}}))).done,true);
 assert.equal((await api.loadArchivePage(api.SOURCES[0],9984,async()=>new Response(JSON.stringify({code:'rest_post_invalid_page_number'}),{status:400}))).done,true);
 const calls=[];let firstFailure=true;
 const dated=(title,day)=>({...p,title:{rendered:title},date_gmt:'2026-12-'+day+'T10:00:00',link:'https://science.nasa.gov/'+title.replace(/ /g,'-')+'/',_embedded:{}});
 const archiveUI=api.mount({panel:doc.createElement('main'),viewport,storage:null,now:()=>Date.parse('2026-12-27T00:00:00Z'),fetcher:async url=>{
   calls.push(url);if(url.includes('www.nasa.gov'))return new Response(JSON.stringify([dated('Older NASA '+new URL(url).searchParams.get('page'),'18')]));
   if(firstFailure){firstFailure=false;throw Error('offline');}
   return new Response(JSON.stringify([dated('Older Science '+new URL(url).searchParams.get('page'),'17')]));
 }});
 await archiveUI.loadOlder();
 assert.equal(archiveUI.getState().archiveFailure.length,1);
 assert.ok(archiveUI.getState().items.find(i=>i.title==='Older NASA 1'));
 assert.ok(!archiveUI.getState().visibleItems.find(i=>i.title==='Older NASA 1'));
 await archiveUI.loadOlder(true);
 assert.equal(calls.length,2); // do not retry failed feeds on auto scroll
 await archiveUI.loadOlder();
 assert.equal(calls.length,3);
 assert.equal(new URL(calls[2]).searchParams.get('page'),'1');
 assert.ok(archiveUI.getState().items.find(i=>i.title==='Older NASA 1'));
 assert.ok(archiveUI.getState().items.find(i=>i.title==='Older Science 1'));
 archiveUI.setIncludeTextOnly(true);
 assert.ok(archiveUI.getState().visibleItems.find(i=>i.title==='Older NASA 1'));
 assert.deepEqual(archiveUI.getState().items.map(i=>i.published),[...archiveUI.getState().items.map(i=>i.published)].sort().reverse());
 archiveUI.destroy();
 const multi={...p,_embedded:{'wp:featuredmedia':[{...p._embedded['wp:featuredmedia'][0],media_details:{sizes:{large:{source_url:'https://www.nasa.gov/photo.jpg?w=1024'},medium:{source_url:'https://www.nasa.gov/photo.jpg?w=300'},medium_large:{source_url:'https://evil.test/photo.jpg'}}}}]}};
 const img=api.mediaOf(multi);assert.equal(img.url,'https://www.nasa.gov/photo.jpg?w=1024');assert.deepEqual(img.alternates,['https://www.nasa.gov/photo.jpg?w=300','https://www.nasa.gov/wp-content/uploads/photo.jpg']);
 const imagePanel=doc.createElement('main');const imageUI=api.mount({panel:imagePanel,viewport,storage:null,now:()=>Date.parse('2026-12-27T00:00:00Z'),fetcher:async url=>url===api.SOURCES[0].url?new Response(JSON.stringify([multi])):new Response('fail',{status:503})});
 await imageUI.refresh();const search=(n,predicate)=>predicate(n)?n:n.children.map(x=>search(x,predicate)).find(Boolean);const thumb=search(imagePanel,n=>n.tagName==='img'&&n.src===img.url);assert.ok(thumb);
 thumb.listeners.error();assert.equal(thumb.src,img.alternates[0]);thumb.listeners.error();assert.equal(thumb.src,img.alternates[1]);thumb.listeners.error();assert.ok(!imageUI.getState().visibleItems.some(x=>x.title==='NASA & Science'));imageUI.setIncludeTextOnly(true);assert.ok(imageUI.getState().visibleItems.some(x=>x.title==='NASA & Science'));assert.match(nodeText(imagePanel),/temporarily unavailable/);imageUI.destroy();
 const many=api.mount({panel:doc.createElement('main'),viewport,storage:null,now:()=>Date.parse('2026-12-27T00:00:00Z'),fetcher:async url=>{
   const page=Number(new URL(url).searchParams.get('page')),host=new URL(url).hostname;
   if(page===3)return new Response('[]',{headers:{'X-WP-TotalPages':'60'}});
   const list=Array.from({length:8},(_,i)=>({...p,link:'https://'+host+'/article-'+page+'-'+i+'/',date_gmt:new Date(Date.parse('2026-12-20T00:00:00Z')-(page*8+i)*3600000).toISOString()}));return new Response(JSON.stringify(list),{headers:{'X-WP-TotalPages':'60'}});
 }});
 for(let i=0;i<34;i++)await many.loadOlder();
 assert.ok(many.getState().archiveDiscarded>200);assert.ok(many.getState().items.length<=api.ARCHIVE_MAX+24);assert.equal(many.getState().canLoadMore,true);
 assert.ok(Object.values(many.getState().pageState).every(x=>x.page>30));
 assert.deepEqual(many.getState().items.map(i=>i.published),[...many.getState().items.map(i=>i.published)].sort().reverse());
 many.destroy();
 console.log('NASA news archive, image filter, featured editorial, offline fallback, progressive source and saved-cache tests passed');
})().catch(err=>{console.error(err);process.exitCode=1;});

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
  constructor(doc,tag){this.ownerDocument=doc;this.tagName=tag;this.children=[];this.style={};this.textContent='';}
  setAttribute(){} addEventListener(){} removeEventListener(){} focus(){} remove(){}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
 }
 const doc={hidden:false,activeElement:null,createElement:t=>new Node(doc,t),addEventListener(){},removeEventListener(){}};
 const nodeText=n=>n.textContent+' '+n.children.map(nodeText).join(' ');
 const panel=doc.createElement('main'),viewport=doc.createElement('section');
 let stored='';
 const storage={getItem:()=>stored,setItem:(key,v)=>{assert.equal(key,api.CACHE_KEY);stored=v;}};
 const cold=api.mount({panel,viewport,storage,fetcher:async()=>{throw Error('offline');},now:()=>Date.parse('2026-12-27T00:00:00Z')});
 assert.equal(cold.getState().items.length,8);
 assert.match(nodeText(panel),/previously downloaded news/);
 assert.match(nodeText(panel),/Hubble Telescope Spots Host Star/);cold.showLanding();assert.match(nodeText(viewport),/Hubble Telescope Spots Host Star/);assert.match(nodeText(viewport),/previously downloaded news/);
 assert.equal(cold.getState().lastSuccess,0);
 await cold.refresh();
 assert.equal(cold.getState().failed.length,3);
 assert.equal(cold.getState().items.length,8);
 assert.match(nodeText(panel),/Currently unavailable/);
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
 console.log('NASA news core, offline cold-start, progressive source and saved-cache tests passed');
})().catch(err=>{console.error(err);process.exitCode=1;});

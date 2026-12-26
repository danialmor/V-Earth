/* node tests/space-news.cjs: input validation, offline and UI behavior. */
const assert=require('node:assert/strict');
const api=require('../space-news.js');
const eso=api.SOURCES[0],webb=api.SOURCES.find(s=>s.id==='esa-webb');
assert.equal(api.SOURCES.filter(s=>s.feed).length,3);
assert.equal(api.SOURCES.length,7);
assert.equal(api.SNAPSHOT.length,10);
assert.equal(api.SNAPSHOT.filter(x=>x.image).length,4);
assert.ok(api.SNAPSHOT.every(x=>x.title&&x.published&&x.url.startsWith('https:')));
assert.equal(api.safeURL('https://www.eso.org.evil.test/x','www.eso.org'),'');
assert.equal(api.safeURL('https://evil@www.eso.org/x','www.eso.org'),'');
assert.equal(api.imageCandidate('https://cdn.eso.org/images/screen/foo.jpg?x=1',eso),null);
const x=api.imageCandidate('https://cdn.eso.org/images/screen/eso2616a.jpg',eso);
assert.ok(x.page.endsWith('/eso2616a/'));
assert.equal(api.verifiedCredit('<div class="credit">DESI</div>',x),null);
const html='<div class="credit"><p>DESI &amp; partner</p></div><div><a href="/public/copyright/">Usage of ESO images</a></div>';
assert.equal(api.verifiedCredit(html,x).credit,'DESI & partner');
assert.equal(api.verifiedCredit(html+' all rights reserved',x),null);
assert.equal(api.verifiedCredit(html.replace('DESI',''),null),null);
assert.equal(api.excerpt(Array(50).fill('word').join(' ')).split(' ').length,20);
assert.throws(()=>api.parseRSS('<!DOCTYPE rss>',eso,null));
const post={querySelector(q){return q==='enclosure'?{getAttribute:()=>x.url}:{textContent:({title:'Example article',link:'https://www.eso.org/public/news/test/',pubDate:'Fri, 18 Dec 2026 12:00:00 +0100',description:'<p>Short official feed excerpt</p>'})[q]}}};
class Parser{parseFromString(){return {documentElement:{localName:'rss'},querySelector:()=>null,querySelectorAll:()=>[post]}}}
assert.equal(api.parseRSS('<rss/>',eso,Parser).length,1);
class Element{constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.style={};this.events={};this.attrs={}}append(...els){els.forEach(el=>{el.parent=this;this.children.push(el)})}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.events[k]=f}replaceChildren(){this.children=[]}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}focus(){}}
const doc={createElement(tag){return new Element(tag,this)},addEventListener(){},removeEventListener(){},hidden:false};
const find=(e,p)=>p(e)?e:e.children.map(c=>find(c,p)).find(Boolean);
(async()=>{const panel=doc.createElement('aside'),viewport=doc.createElement('main');let closed=0;const globe=doc.createElement('canvas');viewport.append(globe);
const ctrl=api.mount({panel,viewport,fetcher:async()=>{throw Error('offline')},onClose:()=>closed++});assert.equal(ctrl.getState().include,false);ctrl.activate();await ctrl.refresh();assert.equal(ctrl.getState().failed.length,3);assert.equal(viewport.children[0],globe);let landing=viewport.children[1],checkbox=find(landing,e=>e.tagName==='input');checkbox.checked=true;checkbox.events.change();assert.equal(ctrl.getState().include,true);assert.ok(find(landing,e=>String(e.textContent).includes('ISRO')));let article=find(landing,e=>e.tagName==='button'&&e.textContent?.includes('Hera images'));assert.ok(article);article.events.click();assert.equal(viewport.children.length,3);ctrl.closeReader();assert.equal(closed,1);assert.equal(viewport.children.length,2);assert.equal(landing.hidden,true);ctrl.deactivate();ctrl.destroy();assert.equal(viewport.children.length,1);
const fakeFetch=async url=>({ok:true,headers:{get:()=>null},text:async()=>url===eso.feed?'<rss/>':html});const rows=await api.loadSource(eso,fakeFetch,Parser);assert.equal(rows[0].image.credit,'DESI & partner');assert.equal(rows[0].source,'eso-news');
await assert.rejects(api.request(eso.feed,async()=>({ok:true,headers:{get:()=>999999}})),/too large/);
console.log('Space News tests passed: official host policy, media credit, bounded input, fallback, filters, preview, close and live parsing.');})().catch(err=>{console.error(err);process.exitCode=1;});

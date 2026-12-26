'use strict';
const assert=require('node:assert/strict');
const space=require('../space-news.js'),nasa=require('../nasa-news.js');
class Node{constructor(doc,tag){this.ownerDocument=doc;this.tagName=tag;this.children=[];this.style={};this.events={};this.attrs={};this.hidden=false;this.textContent='';}set src(v){this._src=v;this.ownerDocument.imageSets++}get src(){return this._src}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.events[k]=f}removeEventListener(){}focus(){}append(...nodes){for(const x of nodes){if(x.parent)x.remove();x.parent=this;this.children.push(x)}}replaceChildren(...nodes){for(const x of this.children)x.parent=null;this.children=[];this.append(...nodes)}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}}
const makeDoc=()=>({imageSets:0,hidden:false,activeElement:null,createElement(t){return new Node(this,t)},addEventListener(){},removeEventListener(){}});
const all=(n,p)=>[...(p(n)?[n]:[]),...n.children.flatMap(x=>all(x,p))];
const flush=()=>new Promise(setImmediate);
(async()=>{
 const realInterval=global.setInterval;global.setInterval=()=>{throw Error('news must not schedule background interval')};
 for(const api of [space,nasa]){
  assert.equal(api.INTERVAL,86400000);
  const doc=makeDoc(),panel=doc.createElement('aside'),viewport=doc.createElement('main'),data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
  let time=Date.parse('2026-12-27T00:00:00Z'),calls=0;
  const opts={panel,viewport,storage,now:()=>time,fetcher:async()=>{calls++;throw Error('offline')}};
  let ctl=api.mount(opts);const cold=ctl.getState().items.length;assert(cold>0);
  ctl.activate();await flush();assert.equal(calls,3);assert.equal(ctl.getState().items.length,cold);assert.equal(ctl.getState().lastAttempt,time);
  const landing=viewport.children[0],images=all(landing,x=>x.tagName==='img'),sets=doc.imageSets;assert(images.length>0);
  assert.equal(all(panel,x=>x.tagName==='button'&&x.textContent==='Refresh').length,0);
  assert.equal(all(landing,x=>x.tagName==='button'&&x.textContent==='Refresh').length,1);
  assert.equal(all(panel,x=>x.textContent==='Browse in main view').length,0);
  ctl.deactivate();assert(landing.hidden);time+=23*3600000;ctl.activate();await flush();
  assert.equal(calls,3);assert.equal(viewport.children[0],landing);assert.equal(doc.imageSets,sets);assert.equal(all(landing,x=>x.tagName==='img')[0],images[0]);
  ctl.deactivate();ctl.destroy();
  // Reload within 24h even after failed automatic attempt: no new request.
  let panel2=doc.createElement('aside'),viewport2=doc.createElement('main');ctl=api.mount({...opts,panel:panel2,viewport:viewport2});ctl.activate();await flush();assert.equal(calls,3);assert.equal(ctl.getState().items.length,cold);
  ctl.deactivate();time+=3600000;ctl.activate();await flush();assert.equal(calls,6);
  // Manual Refresh always works within the 24h automatic throttle.
  const button=all(viewport2,x=>x.tagName==='button'&&x.textContent==='Refresh')[0];await button.events.click();assert.equal(calls,9);assert.equal(ctl.getState().lastAttempt,time);
  ctl.destroy();
 }
 // Stored public Space News rows and official attribution survive reload, untrusted image host rejected.
 const es=space.SNAPSHOT.find(x=>x.source==='eso-news'&&x.image),now=Date.parse('2026-12-27T10:00:00Z'),map=new Map([['eso-news',{kind:'live',checkedAt:new Date(now).toISOString(),items:[es,{...es,url:'https://www.eso.org/public/news/second/',image:{...es.image,url:'https://example.com/evil.jpg'}}]}]]);
 const storage={raw:'',getItem(){return this.raw},setItem(k,v){this.raw=v}};space.saveCache(storage,map,now,[]);const restored=space.readCache(storage,now);assert.equal(restored.groups.get('eso-news').kind,'saved');assert.equal(restored.groups.get('eso-news').items[0].image.url,es.image.url);assert.equal(restored.groups.get('eso-news').items[1].image,null);
 // NASA legacy public snapshots and cached older records remain available across reload.
 const nasaStorage={raw:'',getItem(){return this.raw},setItem(k,v){this.raw=v}};
 const nasaRow=nasa.featuredRecords(true)[0];const archived={...nasaRow,title:'Verified prior archive row',url:'https://www.nasa.gov/example-older/',archived:true};
 nasa.persistGroups(nasaStorage,new Map([['NASA',{kind:'live',checkedAt:new Date(now).toISOString(),items:[nasaRow]}]]),{lastAttempt:now,lastSuccess:now,archive:[archived],pageState:{NASA:{page:3,done:false}},failed:[]});
 const d=makeDoc(),nasaUI=nasa.mount({panel:d.createElement('aside'),viewport:d.createElement('main'),storage:nasaStorage,now:()=>now,fetcher:()=>{throw Error('should not fetch fresh cache')}});
 assert(nasaUI.getState().items.some(x=>x.title==='Verified prior archive row'));assert.equal(nasaUI.getState().lastAttempt,now);assert.equal(nasaUI.getState().lastSuccess,now);nasaUI.destroy();
 global.setInterval=realInterval;
 console.log('PASS 23h entry/no fetch/no image recreation, reload throttle, 24h automatic refresh, manual refresh, cold snapshots/failures, cache validation, one Refresh and no Browse')
})().catch(err=>{console.error(err);process.exitCode=1});

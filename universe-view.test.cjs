/* Standalone smoke/contract tests for universe-view.js; node universe-view.test.cjs */
const assert=require('node:assert/strict');
const api=require('./universe-view.js');
class Element {
 constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.attrs={};this.events={};this.hidden=false;this.isConnected=true;}
 appendChild(el){el.parentNode=this;this.children.push(el);return el;}
 replaceChildren(){this.children.forEach(el=>{el.parentNode=null;el.isConnected=false});this.children=[];}
 remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(el=>el!==this);this.parentNode=null;}this.isConnected=false;}
 setAttribute(k,v){this.attrs[k]=String(v)}
 removeAttribute(k){delete this.attrs[k];delete this[k]}
 addEventListener(k,f){this.events[k]=f}
 focus(){this.ownerDocument.focused=this}
 pause(){this.paused=true}
 load(){this.loaded=true}
 click(){this.events.click?.({})}
}
const doc={createElement(tag){return new Element(tag,this)}};
const find=(el,p)=>p(el)?el:el.children.map(x=>find(x,p)).find(Boolean);
let opened=0,closed=0;
const panel=doc.createElement('aside'), viewport=doc.createElement('main');
const globe=viewport.appendChild(doc.createElement('canvas'));
const catalog=api.catalog();
assert.equal(catalog.length,22);
assert.equal(new Set(catalog.flatMap(t=>t.assets.map(a=>a.url))).size,28);
assert.ok(catalog.every(t=>t.assets.length>=2));
assert.ok(catalog.find(t=>t.id==='black-hole-images').assets.some(a=>a.title.includes('Sagittarius A*')));
assert.ok(catalog.find(t=>t.id==='information-paradox').confidence.includes('Open theoretical'));
assert.equal(new Set(catalog.map(t=>t.id)).size,catalog.length);
for(const t of catalog){assert.ok(t.confidence&&t.summary&&t.evidence&&t.unknown&&t.sources.length&&t.assets.length);for(const m of t.assets){assert.ok(m.url.startsWith('https://')&&m.source.startsWith('https://')&&m.credit&&m.license.startsWith('https://')&&m.description&&m.type);}}
assert.ok(catalog.some(t=>t.id==='hawking'&&t.confidence==='Theoretical prediction'));
assert.ok(catalog.some(t=>t.id==='drake-fermi'&&t.formula&&t.unknown.includes('poorly known')));
catalog[0].title='mutated';assert.notEqual(api.catalog()[0].title,'mutated');
const c=api.mount({viewport,panel,onOpen:()=>opened++,onClose:()=>closed++});assert.equal(c.isOpen(),false);
const css=find(panel,x=>x.tagName==='style').textContent;
assert.ok(css.includes('.ve-universe-media-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))'));
assert.ok(css.includes('.ve-universe-group{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr))'));
assert.ok(css.includes('overflow-y:auto;overflow-x:hidden'));
assert.ok(css.includes('.ve-universe-media-nav{display:flex;flex-wrap:wrap'));
assert.ok(css.includes('.ve-universe-layout{display:grid;grid-template-columns:minmax(0,1fr)'));
assert.ok(css.includes('max-height:66vh;object-fit:contain'));
assert.ok(!css.includes('overflow-x:auto')&&!css.includes('scroll-snap'));
const overlay=find(viewport,x=>x.className==='ve-universe-view');assert.equal(overlay.hidden,true);
assert.equal(c.open('bad-id'),false);assert.equal(c.open('black-holes'),true);assert.equal(c.getTopic(),'black-holes');assert.equal(opened,1);
assert.equal(overlay.hidden,false);assert.equal(viewport.children[0],globe);
assert.equal(c.getMedia(),'M87* — first black hole image');
assert.equal(find(overlay,x=>x.className==='ve-universe-media-strip').children.length,6);
find(overlay,x=>x.tagName==='button'&&x.textContent==='Next ›').click();
assert.ok(c.getMedia().includes('Sagittarius A*'));
assert.ok(find(overlay,x=>x.textContent==='Visual 2 / 6'));
find(overlay,x=>x.tagName==='button'&&x.textContent==='‹ Previous').click();
assert.equal(c.getMedia(),'M87* — first black hole image');
find(overlay,x=>x.tagName==='button'&&x.textContent==='Black hole accretion disk').click();
find(overlay,x=>x.tagName==='button'&&x.textContent==='Load scientific animation').click();
const video=find(overlay,x=>x.tagName==='video');assert.ok(video.controls);assert.equal(video.preload,'none');assert.equal(video.autoplay,undefined);
assert.equal(c.open('cmb'),true);assert.equal(video.paused,true);assert.equal(video.src,undefined);assert.equal(opened,1);
assert.equal(c.close(),true);assert.equal(closed,1);assert.equal(overlay.hidden,true);assert.equal(viewport.children[0],globe);
for(const t of api.catalog()){assert.ok(c.open(t.id));assert.equal(c.getTopic(),t.id);const img=find(overlay,x=>x.tagName==='img');assert.ok(img.alt&&img.src);assert.ok(c.close());}
assert.equal(closed,1+catalog.length);
c.open('big-bang');const img=find(overlay,x=>x.tagName==='img');img.events.error();assert.ok(find(overlay,x=>x.className==='ve-universe-fail'));
overlay.events.keydown({key:'Escape',preventDefault(){},stopPropagation(){}});assert.equal(c.isOpen(),false);
c.destroy();assert.equal(viewport.children.length,1);assert.equal(panel.children.length,0);assert.equal(c.open('big-bang'),false);
console.log('Universe specification: passed catalog, media, switch/close, globe preservation, fallback, keyboard, and destruction checks.');

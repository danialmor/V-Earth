const assert=require('node:assert/strict');
const api=require('../agency-news.js');
assert.equal(api.AGENCIES.length,6);assert.equal(api.INTERVAL,86400000);
for(const a of api.AGENCIES){assert.ok(a.official.startsWith('https://'));assert.ok(a.note&&a.language);assert.ok(api.entriesFor(a.id).every(x=>x.title&&x.url&&x.published));}
assert.equal(api.entriesFor('roscosmos').length,0);
assert.equal(api.entriesFor('esa').filter(x=>x.image).length,4);
assert.equal(api.entriesFor('jaxa').filter(x=>x.image).length,1);
assert.equal(api.entriesFor('csa').filter(x=>x.image).length,2);
assert.equal(api.entriesFor('cnsa').filter(x=>x.image).length,0);
assert.equal(api.entriesFor('isro').filter(x=>x.image).length,0);
assert.equal(api.safeURL('https://www.cnsa.gov.cn.evil/x','www.cnsa.gov.cn'),'');
assert.equal(api.validSavedItems([{source:'esa-webb',title:'bad',url:'https://evil.test',published:'2026-12-26'}]).length,0);
assert.equal(api.verifiedCredit('<div class="credit">x</div>',api.imageCandidate('https://cdn.esawebb.org/archives/images/screen/a123.jpg',api.WEBB)),null);
const doc={createElement(tag){return new El(tag,this)}};
class El{constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.style={};this.events={};this.attrs={}}append(...els){els.forEach(el=>{el.parent=this;this.children.push(el)})}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.events[k]=f}replaceChildren(){this.children=[]}remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}focus(){}}
const find=(e,p)=>p(e)?e:e.children.map(c=>find(c,p)).find(Boolean);
const all=(e,p)=>[...(p(e)?[e]:[]),...e.children.flatMap(c=>all(c,p))];
(async()=>{let calls=0,t=Date.now(),data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},fetcher=async()=>{calls++;throw Error('offline')};const panel=doc.createElement('aside'),viewport=doc.createElement('main');let globe=doc.createElement('canvas');viewport.append(globe);
const ctrl=api.mount({agencyId:'esa',panel,viewport,fetcher,now:()=>t,storage});ctrl.activate();await ctrl.refresh();assert.equal(calls,1);assert.equal(ctrl.getState().failed,true);assert.equal(viewport.children[0],globe);let landing=viewport.children[1];assert.equal(all(landing,x=>x.tagName==='button'&&x.textContent==='Refresh').length,1);assert.equal(all(panel,x=>x.tagName==='button'&&x.textContent==='Refresh').length,0);assert.ok(!find(landing,x=>x.textContent==='Browse in main view'));let cb=find(landing,e=>e.tagName==='input');cb.checked=true;cb.events.change();assert.equal(ctrl.getState().include,true);ctrl.deactivate();ctrl.activate();assert.equal(calls,1);t+=api.INTERVAL+1;ctrl.deactivate();ctrl.activate();await ctrl.refresh();assert.equal(calls,2);ctrl.destroy();
const csa=api.mount({agencyId:'csa',panel,viewport,fetcher,now:()=>t,storage});csa.activate();assert.equal(calls,2);csa.destroy();
const cnsa=api.mount({agencyId:'cnsa',panel,viewport,fetcher,storage});cnsa.activate();assert.equal(calls,2);landing=viewport.children[1];assert.ok(find(landing,x=>String(x.textContent).includes('No stories with verified reusable images')));cb=find(landing,x=>x.tagName==='input');cb.checked=true;cb.events.change();assert.ok(find(landing,x=>String(x.textContent).includes('Tianwen 2 collects')));assert.ok(!find(landing,x=>x.textContent==='Refresh'));cnsa.destroy();assert.equal(viewport.children.length,1);
console.log('Agency News tests passed: source isolation, media restrictions, cache, 24-hour activation, one refresh, image toggle and globe preservation.');})().catch(err=>{console.error(err);process.exitCode=1;});

'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const {sources,sourceOverview,snapshotDefinition,validImageBytes,tileUrls}=require('../planetary-view.js');
(async()=>{
for(const def of [...sources.moon,...sources.mars]){
 if(def.id==='nac-apollo17'){assert.equal(sourceOverview(def),null);assert.equal(snapshotDefinition(def),null);continue}
 const live=sourceOverview(def),snap=snapshotDefinition(def); assert(live&&snap,def.id);assert.equal(snap.id,def.id);assert.equal(snap.geo,def.geo);assert.equal(snap.source,def.source);assert.match(snap.credit,/512 × 256/);
 const file=def.id==='wac-gray'?'wac-overview-level0.json':'planetary-overviews/'+def.id+'.json';
 const pack=JSON.parse(fs.readFileSync(path.join(__dirname,'../data',file),'utf8'));assert.equal(pack.tiles.length,def.tiles?2:1,def.id);
 for(let i=0;i<pack.tiles.length;i++){const bytes=Buffer.from(pack.tiles[i],'base64');assert(validImageBytes(bytes),def.id); if(pack.sha256)assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),pack.sha256[i]);}
 if(def.tiles){assert.equal(tileUrls(live).length,2);assert(tileUrls(live).every(x=>x.includes('/0/0/')))}
 else{assert.equal(live.maxWidth,512);assert(live.url.includes('w=512&h=256'))}
}
const code=fs.readFileSync(path.join(__dirname,'../planetary-view.js'),'utf8'),fn=code.slice(code.indexOf('async function selectSource('),code.indexOf('function missionRows'));
let pending=[],draws=[],els={planetaryStatus:{},planetarySource:{}};
const c={sources:{moon:[{id:'a',label:'A'},{id:'b',label:'B'}]},bodyKey:'moon',sourceAbort:null,failedSource:null,token:0,texture:null,currentSource:null,chosenByBody:{},ctx:{},canvas:{hidden:true},dlg:{open:true},AbortController,$:id=>els[id],loadTexture:(def,signal,progress)=>new Promise((resolve,reject)=>pending.push({signal,progress,resolve,reject})),showSourceMetadata:()=>{},request:()=>draws.push(c.texture)};
vm.createContext(c);vm.runInContext(fn,c);
let a=c.selectSource('a'),ap={data:'A preview',actual:{id:'a'},overview:true};pending[0].progress('preview',ap);assert.equal(c.texture,'A preview');assert.match(els.planetaryStatus.textContent,/checking higher-resolution/);
let b=c.selectSource('b'),bp={data:'B preview',actual:{id:'b'},overview:true};assert(pending[0].signal.aborted);pending[1].progress('preview',bp);pending[0].resolve({data:'A stale',actual:{id:'a'}});await a;assert.equal(c.texture,'B preview');pending[1].resolve(bp);await b;assert.equal(c.failedSource,'b');assert.match(els.planetaryStatus.textContent,/Retry to upgrade/);assert.deepEqual(draws,['A preview','B preview']);
let retry=c.selectSource('b',false,true);pending[2].resolve({data:'B HD',actual:{id:'b'},overview:false});await retry;assert.equal(c.texture,'B HD');assert(els.planetaryStatus.hidden);assert.deepEqual(draws,['A preview','B preview','B HD']);
console.log('PASS all source snapshot bytes, checksums, attribution, level geometry, no stale/double overlay, and retry upgrade');
})().catch(err=>{console.error(err);process.exitCode=1});

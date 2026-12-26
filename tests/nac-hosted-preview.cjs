'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const {sources,nacHome,nacPlan,nacPreferredPlan,nacHostedPath,isNacHostedPath,nacHostedVisible,nacTileUrl,wacPixel,renderMetrics,regionalSource,nominalMeters,boundedAttempt}=require('../planetary-view.js');
(async()=>{
 const def=sources.moon.find(x=>x.id==='nac-apollo17');assert.match(def.credit,/M129086118/);assert.match(def.note,/hosted exact L14\/L15/);
 const meta=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/nac-home/manifest.json'),'utf8'));
 assert.equal(meta.tiles.length,21);assert(meta.tiles.reduce((n,x)=>n+x.bytes,0)<1000000);
 for(const tile of meta.tiles){const file=nacHostedPath(tile.key);assert(file&&isNacHostedPath(file));assert.equal(tile.url,nacTileUrl(tile));const bytes=fs.readFileSync(path.join(__dirname,'..',file));assert.equal(bytes.length,tile.bytes);assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),tile.sha256);assert.deepEqual([...bytes.slice(0,8)],[137,80,78,71,13,10,26,10]);assert.equal(bytes.readUInt32BE(16),256);assert.equal(bytes.readUInt32BE(20),256)}
 assert.equal(nacHostedPath('14/0/0'),'');assert(!isNacHostedPath('https://example.com/data/nac-home/14-6352-19182.png'));
 const metric=renderMetrics(1024,768,6000,false,1.5),base=nacPlan(metric,nacHome.lon,nacHome.lat,6000),plan=nacPreferredPlan(metric,nacHome.lon,nacHome.lat,6000,base);
 assert.equal(plan.tiles.length,12);assert(plan.tiles.every(t=>nacHostedPath(t.key)));
 const wide=renderMetrics(1600,600,6000,false,1.5),wplan=nacPreferredPlan(wide,nacHome.lon,nacHome.lat,6000,nacPlan(wide,nacHome.lon,nacHome.lat,6000));assert(wplan.tiles.some(t=>nacHostedPath(t.key)));assert(wplan.tiles.length<=12);
 const high=renderMetrics(1024,768,12000,false,1.5),hp=nacPreferredPlan(high,nacHome.lon,nacHome.lat,12000,nacPlan(high,nacHome.lon,nacHome.lat,12000));assert(hp.tiles.some(t=>t.level===15&&nacHostedPath(t.key)));assert(hp.tiles.length<=12);
 assert.equal(nacHostedVisible(metric,0,0,14).length,0);
 const src=fs.readFileSync(path.join(__dirname,'../planetary-view.js'),'utf8'),fn=src.slice(src.indexOf('function stopWacDetail'),src.indexOf('function reset()'));
 let local=[],remote=[],draws=0;
 const env={detailCache:new Map(),hostedDetailKeys:new Set(),detailAbort:null,detailEpoch:0,detailSignature:'',detailLevel:1,detailText:'',currentSource:{id:'nac-apollo17'},view:{...nacHome},AbortController,boundedAttempt,nacPlan,nacPreferredPlan,nacHostedPath,nacTileUrl,wacPlan:()=>{throw Error('wrong dataset')},regionalSource,nominalMeters,readout:()=>{},request:()=>draws++,
 loadImage:async url=>{if(isNacHostedPath(url)){local.push(url);return {naturalWidth:256,naturalHeight:256}}remote.push(url);throw Error('NASA offline')},
 document:{createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(256*256*4).fill(255)})})})}};
 vm.createContext(env);vm.runInContext(fn,env);env.updateWacDetail(metric);for(let i=0;i<20&&env.detailAbort;i++)await new Promise(setImmediate);
 assert.equal(local.length,12);assert.equal(remote.length,0);assert.equal(env.detailCache.size,12);assert.equal(draws,12);assert.match(env.detailText,/12 hosted NAC snapshot tiles/);assert(wacPixel(env.detailCache,14,nacHome.lon,nacHome.lat));assert.equal(wacPixel(env.detailCache,14,0,0),null);
 env.view.zoom=12000;env.updateWacDetail(high);for(let i=0;i<20&&env.detailAbort;i++)await new Promise(setImmediate);assert.equal(local.length,21);assert.equal(remote.length,0);assert.equal(env.detailCache.size,21);assert(wacPixel(env.detailCache,15,nacHome.lon,nacHome.lat));assert.match(env.detailText,/L15/);
 env.stopWacDetail(true);assert.equal(env.detailCache.size,0);assert.equal(env.hostedDetailKeys.size,0);
 console.log('PASS exact 21 asset bytes and SHA, local-only cold NAC home, 0.65m nominal center L15, no NASA dependency at home, cache clearing and no outside fill')
})().catch(err=>{console.error(err);process.exitCode=1});

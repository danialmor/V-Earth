const assert=require('node:assert/strict');const {renderMetrics,pointAt,nextZoom,wacTileAt,wacTileUrl,wacPlan,wacPixel,boundedAttempt,regionalSource}=require('../planetary-view.js');
assert.equal(nextZoom(6,2),6);assert.equal(nextZoom(24,2,48),48);assert.equal(nextZoom(48,2,48),48);
assert.equal(wacTileAt(-180,90,8).key,'8/0/0');assert.equal(wacTileAt(180,-90,8).key,'8/255/0');assert.equal(wacTileAt(0,0,8).key,'8/128/256');
assert.equal(wacTileAt(179.99,0,8).x,511);assert.equal(wacTileAt(-179.99,0,8).x,0);
assert(wacTileUrl(wacTileAt(0,0,8)).endsWith('/8/128/256.jpg'));
for(const [lon,lat] of [[0,0],[179.9,0],[-179.9,89],[-40,-89],[45,65]])for(const zoom of [2,6,12,24,48]){const p=wacPlan(renderMetrics(1024,768,zoom,false,1.5),lon,lat,zoom);assert(p.tiles.length<=12);assert(p.level<=8);assert(p.tiles.every(t=>t.x>=0&&t.x<2**(p.level+1)&&t.y>=0&&t.y<2**p.level));if(zoom===48)console.log(lon,lat,p.level,p.tiles.length);}
const plan=wacPlan(renderMetrics(1024,768,48,false,1.5),0,0,48);assert(plan.level>=7);assert(plan.tiles.length>0);
const p=pointAt(0,0,43,20);assert(Math.abs(p[0]-43)<1e-10);assert(Math.abs(p[1]-20)<1e-10);
const base=new Uint8ClampedArray(256*256*4).fill(10),high=new Uint8ClampedArray(256*256*4).fill(20);const low=wacTileAt(0,0,3),highTile=wacTileAt(0,0,7),cache=new Map([[low.key,base],[highTile.key,high]]);
assert.equal(wacPixel(cache,8,0,0)[0],high);cache.delete(highTile.key);assert.equal(wacPixel(cache,8,0,0)[0],base);assert.equal(wacPixel(cache,8,-179,80),null);
console.log('PASS regional geometry, max zoom, antimeridian, poles, tile cap, source-only fallback');
(async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const code=fs.readFileSync(path.join(__dirname,'../planetary-view.js'),'utf8');
 const fn=code.slice(code.indexOf('function stopWacDetail'),code.indexOf('async function fetchWacTile'))+code.slice(code.indexOf('function updateWacDetail'),code.indexOf('function reset()'));
 let pending=[],draws=0,plan={level:5,tiles:Array.from({length:12},(_,i)=>({key:'5/0/'+i}))};
 const env={detailCache:new Map(),detailAbort:null,detailEpoch:0,detailSignature:'',detailLevel:1,detailText:'',currentSource:{id:'wac-gray'},view:{lon:0,lat:0,zoom:10},AbortController,boundedAttempt,regionalSource,wacPlan:()=>plan,readout:()=>{},request:()=>draws++,fetchWacTile:(tile,signal)=>new Promise(resolve=>pending.push({tile,signal,resolve}))};
 vm.createContext(env);vm.runInContext(fn,env);env.updateWacDetail({});await new Promise(setImmediate);assert.equal(pending.length,4,'max concurrent requests');
 env.stopWacDetail(true);for(const q of pending){assert(q.signal.aborted);q.resolve(new Uint8ClampedArray(4))}await new Promise(setImmediate);assert.equal(env.detailCache.size,0,'stale results never accepted');
 plan={level:6,tiles:[{key:'6/1/1'},{key:'6/1/2'}]};env.updateWacDetail({});await new Promise(setImmediate);assert.equal(pending.length,6);pending[4].resolve(new Uint8ClampedArray(4));pending[5].resolve(new Uint8ClampedArray(4));await new Promise(setImmediate);assert.equal(env.detailCache.size,2);assert.equal(draws,2);assert.match(env.detailText,/2\/2/);
 env.updateWacDetail({});await new Promise(setImmediate);assert.equal(pending.length,6,'same footprint not fetched repeatedly');
 console.log('PASS regional queue concurrency, cancellation, stale result rejection, and no repeated polling');
})().catch(err=>{console.error(err);process.exitCode=1});

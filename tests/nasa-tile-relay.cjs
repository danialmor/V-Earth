'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {makeHandler,resolveTile,tileDimensions}=await import('../workers/nasa-tile-relay/worker.mjs');
 // Tiny structural fixture for parser tests only; not a substitute image or real source asset.
 const jpg=Uint8Array.from([255,216,255,192,0,11,8,1,0,1,0,1,1,17,0,255,218,0,8,1,1,0,0,63,0,255,217]);
 assert.deepEqual(tileDimensions(jpg,'image/jpeg'),[256,256]);assert.equal(tileDimensions(jpg.slice(0,-2),'image/jpeg'),null);
 const w=resolveTile('/v1/wac/2/1/7.jpg');assert.equal(w.url,'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/2/1/7.jpg');
 const nac=resolveTile('/v1/nac/15/12708/38369.png');assert(nac?.url.endsWith('/15/12708/38369.png'));
 for(const path of ['/v1/wac/9/0/0.jpg','/v1/wac/2/4/0.jpg','/v1/wac/2/1/8.jpg','/v1/wac/02/1/7.jpg','/v1/wac/2/1/7.png','/v1/nac/15/0/0.png','/v1/nac/8/0/0.png','/v1/nac/15/12708/38369.jpg','/v1/https://example.com','/file','/v1/wac/2/1/%37.jpg'])assert.equal(resolveTile(path),null,path);
 const cacheMap=new Map(),cache={match:async q=>cacheMap.get(q.url)?.clone(),put:async(q,r)=>{cacheMap.set(q.url,r.clone())}};
 let upstream=0,misses=0,requests=0,allow=true,allowMiss=true,waits=[],mode='ok';
 const env={REQUEST_LIMITER:{limit:async({key})=>{assert.equal(key,'203.0.113.1');requests++;return {success:allow}}},MISS_LIMITER:{limit:async({key})=>{assert.equal(key,'nasa-trek');misses++;return {success:allowMiss}}}};
 const ctx={waitUntil:p=>waits.push(p)},base='https://worker.example/v1/wac/2/1/7.jpg';
 const handler=makeHandler({getCache:()=>cache,timeoutMs:15,fetcher:async(url,opt)=>{
  upstream++;assert(url.startsWith('https://trek.nasa.gov/tiles/Moon/EQ/'));assert.equal(opt.redirect,'error');assert.equal(opt.credentials,'omit');assert.equal(opt.headers.Accept,'image/jpeg');assert(!('Cookie' in opt.headers));
  if(mode==='hang')return new Promise(()=>{});if(mode==='limit')return new Response('limit',{status:429});if(mode==='redirect'){let r=new Response(jpg,{headers:{'Content-Type':'image/jpeg'}});Object.defineProperty(r,'url',{value:'https://example.com/'});return r}
  return new Response(mode==='big'?new Uint8Array(300000):mode==='html'?'<html>blocked':jpg,{headers:{'Content-Type':mode==='html'?'text/html':'image/jpeg'}})
 }});
 function req(url=base,headers={},method='GET'){return new Request(url,{method,headers:{Origin:'https://danialmor.github.io','CF-Connecting-IP':'203.0.113.1',...headers}})}
 let r=await handler(req(base,{Origin:'https://evil.example'}),env,ctx);assert.equal(r.status,403);assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);
 assert.equal((await handler(req(base+'?url=https://evil.example'),env,ctx)).status,400);assert.equal((await handler(req(base,{Range:'bytes=0-8'}),env,ctx)).status,400);assert.equal((await handler(req(base,{},'POST'),env,ctx)).status,405);assert.equal((await handler(req(base),{},ctx)).status,503);assert.equal(upstream,0);
 r=await handler(req(),env,ctx);assert.equal(r.status,200);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://danialmor.github.io');assert.equal(r.headers.get('X-VEarth-Source'),'NASA Trek wac');assert.deepEqual(new Uint8Array(await r.arrayBuffer()),jpg);
 await Promise.all(waits);r=await handler(req(),env,ctx);assert.equal(r.status,200);assert.equal(upstream,1);assert.equal(misses,1);
 allow=false;assert.equal((await handler(req(),env,ctx)).status,429);allow=true;cacheMap.clear();allowMiss=false;assert.equal((await handler(req(),env,ctx)).status,429);allowMiss=true;
 for(const [m,status] of [['html',502],['big',502],['redirect',502],['limit',503],['hang',504]]){mode=m;assert.equal((await handler(req(),env,ctx)).status,status,m);assert.equal(cacheMap.size,0,'never cache error')}
 console.log('PASS strict paths/matrices/bbox, CORS, rate enforcement, no arbitrary headers/redirects, bounded image/timeout, canonical cache, no error cache');
})().catch(err=>{console.error(err);process.exitCode=1});

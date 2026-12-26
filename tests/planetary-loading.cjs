'use strict';
const assert=require('node:assert/strict');
const {boundedAttempt,validImageBytes,wacOverview,sources,tileUrls,loadImage}=require('../planetary-view.js');
(async()=>{
 const wac=sources.moon.find(x=>x.id==='wac-gray'),fallback=wacOverview(wac);
 assert.equal(tileUrls(wac).length,8);assert.equal(tileUrls(fallback).length,2);
 assert(tileUrls(fallback).every(x=>x.includes('/0/0/')));assert(fallback.credit.includes('level-0'));
 assert(validImageBytes(Uint8Array.from([255,216,255,1,2,3,4,5])));
 assert(validImageBytes(Uint8Array.from([137,80,78,71,13,10,26,10])));
 assert(!validImageBytes(new TextEncoder().encode('<html>blocked')));
 const parent=new AbortController();let attemptSignal;
 assert.equal(await boundedAttempt(parent.signal,100,s=>{attemptSignal=s;return Promise.resolve('ok')}),'ok');
 assert(!attemptSignal.aborted);
 await assert.rejects(boundedAttempt(parent.signal,15,s=>{attemptSignal=s;return new Promise(()=>{})}),/timed out/);
 assert(attemptSignal.aborted,'deadline aborts hanging request and decode');
 const cancelled=new AbortController();const p=boundedAttempt(cancelled.signal,1000,()=>new Promise(()=>{}));cancelled.abort();
 await assert.rejects(p,/cancelled/);
 const original=global.fetch;
 try{global.fetch=async()=>({ok:false,status:403});await assert.rejects(loadImage(tileUrls(wac)[0],parent.signal),/HTTP 403/);
 global.fetch=async()=>({ok:true,url:tileUrls(wac)[0],blob:async()=>new Blob(['<html>not an image</html>'])});await assert.rejects(loadImage(tileUrls(wac)[0],parent.signal),/Invalid image data/);
 global.fetch=async()=>({ok:true,url:'https://example.com/image.jpg'});await assert.rejects(loadImage(tileUrls(wac)[0],parent.signal),/Unexpected image host/);
 }finally{global.fetch=original}
 // Exercise exact UI selection routine, with controlled decode completion order.
 const fs=require('node:fs'),vm=require('node:vm');const code=fs.readFileSync(require('node:path').join(__dirname,'../planetary-view.js'),'utf8');
 const mirror=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../data/wac-overview-level0.json'),'utf8'));
 assert.equal(mirror.dataset,'LRO_WAC_Mosaic_Global_303ppd_v02');assert.equal(mirror.tiles.length,2);assert.deepEqual(mirror.tiles.map(x=>Buffer.from(x,'base64').length),[49475,51335]);assert(mirror.tiles.every(x=>validImageBytes(Buffer.from(x,'base64'))));
 const fn=code.slice(code.indexOf('async function selectSource('),code.indexOf('function missionRows'));
 let pending=[],draws=[],metadata=[],els={planetaryStatus:{},planetarySource:{}};
 const c={sources:{moon:[{id:'wac-gray',label:'WAC'},{id:'lola-dem',label:'LOLA'}]},bodyKey:'moon',sourceAbort:null,failedSource:null,token:0,texture:null,currentSource:null,chosenByBody:{},ctx:{},canvas:{hidden:true},dlg:{open:true},AbortController,$:id=>els[id],loadTexture:(def,signal)=>new Promise((resolve,reject)=>pending.push({def,signal,resolve,reject})),showSourceMetadata:def=>{metadata.push(def.id);els.planetarySource.value=def.id},request:()=>draws.push(c.texture)};
 vm.createContext(c);vm.runInContext(fn,c);const start=c.selectSource('wac-gray');pending[0].resolve({data:{label:'WAC lower-resolution'},actual:{id:'wac-gray',label:'WAC fallback'}});await start;
 assert.equal(c.texture.label,'WAC lower-resolution');const stale=c.selectSource('wac-gray');const lola=c.selectSource('lola-dem');assert(pending[1].signal.aborted);pending[2].resolve({data:{label:'LOLA only'},actual:{id:'lola-dem'}});await lola;pending[1].resolve({data:{label:'stale WAC'},actual:{id:'wac-gray'}});await stale;
 assert.equal(c.texture.label,'LOLA only');assert.deepEqual(draws.map(x=>x.label),['WAC lower-resolution','LOLA only']);
 const fail=c.selectSource('wac-gray');pending[3].reject(Error('timed out'));await fail;assert.equal(c.texture.label,'LOLA only');assert.equal(c.failedSource,'wac-gray');assert.match(els.planetaryStatus.textContent,/Retry attempts WAC/);
 console.log('PASS: source fallback geometry, signature validation, timeout, cancellation, HTTP and invalid responses');
})().catch(e=>{console.error(e);process.exitCode=1});

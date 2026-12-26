'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../planetary-view.js'),'utf8');
const fn=src.slice(src.indexOf('function stopWacDetail'),src.indexOf('async function fetchWacTile'))+src.slice(src.indexOf('function updateWacDetail'),src.indexOf('function reset()'));
const flush=()=>new Promise(setImmediate);
(async()=>{
 let now=0,timers=[],pending=[],draws=[],calls=[];
 function boundedAttempt(parent,ms,work){
  calls.push(ms);
  return new Promise((resolve,reject)=>{
   const controller=new AbortController();let done=false;const finish=(error,value)=>{if(done)return;done=true;parent?.removeEventListener('abort',cancel);if(error){controller.abort();reject(error)}else resolve(value)};
   const cancel=()=>finish(Error('cancelled'));if(parent?.aborted)return cancel();parent?.addEventListener('abort',cancel,{once:true});timers.push({due:now+ms,expire:()=>finish(Error('timed out'))});
   Promise.resolve().then(()=>work(controller.signal)).then(v=>finish(null,v),finish)
  })
 }
 async function advance(to){now=to;const due=timers.filter(x=>x.due<=to);timers=timers.filter(x=>x.due>to);for(const x of due)x.expire();await flush()}
 const plan={level:2,tiles:['2/1/7','2/1/0','2/1/1','2/2/7','2/2/0','2/2/1'].map(key=>({key}))};
 const env={detailCache:new Map(),detailAbort:null,detailEpoch:0,detailSignature:'',detailLevel:1,detailText:'',currentSource:{id:'wac-gray'},view:{lon:-162.07,lat:9.20,zoom:2.21},AbortController,boundedAttempt,regionalSource:id=>id==='wac-gray',wacPlan:()=>plan,readout:()=>{},request:()=>draws.push(env.detailCache.size),fetchWacTile:(tile,signal)=>new Promise(resolve=>pending.push({tile,signal,resolve}))};
 vm.createContext(env);vm.runInContext(fn,env);env.updateWacDetail({});await flush();
 assert.deepEqual(calls,[60000,20000,20000,20000,20000]);assert.equal(pending.length,4);assert.match(env.detailText,/0\/6 tiles · loading/);
 await advance(12000);assert(pending.every(row=>!row.signal.aborted),'12s valid response should not time out');
 pending[0].resolve(new Uint8ClampedArray(4));await flush();assert.equal(env.detailCache.size,1);assert.deepEqual(draws,[1]);assert.match(env.detailText,/1\/6 tiles · loading/);assert.equal(pending.length,5);
 await advance(13220);pending[1].resolve(new Uint8ClampedArray(4));await flush();assert.equal(env.detailCache.size,2);assert.equal(pending.length,6);assert.deepEqual(draws,[1,2]);
 await advance(20000);assert(pending[2].signal.aborted&&pending[3].signal.aborted);assert(!pending[4].signal.aborted);
 await advance(32000);assert(pending[4].signal.aborted);await advance(33220);assert(pending[5].signal.aborted);await flush();
 assert.equal(env.detailCache.size,2);assert.match(env.detailText,/2\/6 tiles · overview where unavailable · Retry/);assert(!env.detailText.includes('loading'));
 env.updateWacDetail({});await flush();assert.equal(pending.length,6,'same failed footprint never retries automatically');
 env.stopWacDetail(false);env.updateWacDetail({});await flush();assert.equal(pending.length,10,'explicit retry only missing tiles');
 env.stopWacDetail(true);for(const x of pending.slice(6)){assert(x.signal.aborted);x.resolve(new Uint8ClampedArray(4))}await flush();assert.equal(env.detailCache.size,0,'stale completion discarded');
 console.log('PASS 12–13.22 second responses survive; progressive visible draw, bounded expiration, missing-only retry, and cancellation')
})().catch(err=>{console.error(err);process.exitCode=1});

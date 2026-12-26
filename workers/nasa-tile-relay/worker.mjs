/* Proposed V-Earth NASA Trek relay. Not deployed. Exact allowlist, no arbitrary URLs. */
const ORIGIN='https://danialmor.github.io';
const MAX_BYTES=256*1024,UPSTREAM_MS=18000;
const BASE='https://trek.nasa.gov/tiles/Moon/EQ/';
const DATASETS={
 wac:{layer:'LRO_WAC_Mosaic_Global_303ppd_v02',ext:'jpg',mime:'image/jpeg',min:0,max:8},
 nac:{layer:'M129086118.nd.gcs',ext:'png',mime:'image/png',min:9,max:15,bbox:{west:30.6858768,east:30.8444586,south:20.0287908,north:20.3660048}}
};
export function resolveTile(path){
 const m=/^\/v1\/(wac|nac)\/(0|[1-9]\d?)\/(0|[1-9]\d{0,4})\/(0|[1-9]\d{0,4})\.(jpg|png)$/.exec(path);if(!m)return null;
 const [,id,z0,y0,x0,ext]=m,d=DATASETS[id],z=Number(z0),y=Number(y0),x=Number(x0);
 if(ext!==d.ext||z<d.min||z>d.max)return null;const rows=2**z,cols=rows*2;if(y>=rows||x>=cols)return null;
 if(d.bbox){const west=-180+x*360/cols,east=-180+(x+1)*360/cols,north=90-y*180/rows,south=90-(y+1)*180/rows;
  if(east<d.bbox.west||west>d.bbox.east||north<d.bbox.south||south>d.bbox.north)return null}
 return {id,z,y,x,mime:d.mime,url:BASE+d.layer+'/1.0.0/default/default028mm/'+z+'/'+y+'/'+x+'.'+ext};
}
export function tileDimensions(bytes,mime){
 const b=bytes;if(b.length<24)return null;const u16=i=>(b[i]<<8)|b[i+1];
 if(mime==='image/png'){
  if(![137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v)||b[12]!==73||b[13]!==72||b[14]!==68||b[15]!==82||b[8]!==0||b[9]!==0||b[10]!==0||b[11]!==13)return null;
  const u32=i=>((b[i]*2**24)+(b[i+1]<<16)+(b[i+2]<<8)+b[i+3]);let p=8,idat=false;while(p+12<=b.length){const len=u32(p),end=p+12+len;if(end>b.length)return null;const tag=String.fromCharCode(...b.subarray(p+4,p+8));if(tag==='IDAT')idat=true;if(tag==='IEND')return len===0&&idat&&end===b.length?[u32(16),u32(20)]:null;p=end}return null
 }
 if(mime!=='image/jpeg'||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)return null;
 for(let p=2;p+3<b.length;){
  if(b[p++]!==255)return null;while(b[p]===255)p++;const marker=b[p++];if(marker===217||marker===218)return null;if(marker===1||marker>=208&&marker<=215)continue;
  const len=u16(p);if(len<2||p+len>b.length)return null;
  if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&len>=7)return [u16(p+5),u16(p+3)];p+=len
 }
 return null
}
function headers(cors=true){return {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...(cors?{'Access-Control-Allow-Origin':ORIGIN,'Vary':'Origin'}:{})}}
function error(status,message,cors=true,extra={}){return new Response(message,{status,headers:{...headers(cors),'Content-Type':'text/plain; charset=utf-8',...extra}})}
async function boundedBody(res,signal){
 const length=Number(res.headers.get('Content-Length')||0);if(length>MAX_BYTES)throw Error('oversize');
 if(!res.body?.getReader)throw Error('missing body');
 const reader=res.body.getReader(),out=new Uint8Array(MAX_BYTES);let total=0;
 try{for(;;){if(signal.aborted)throw Error('timeout');const {value,done}=await reader.read();if(done)break;if(!value||total+value.byteLength>MAX_BYTES){await reader.cancel();throw Error('oversize')}out.set(value,total);total+=value.byteLength}return out.slice(0,total)}finally{reader.releaseLock()}
}
async function retrieve(tile,fetcher,timeoutMs){
 const ctrl=new AbortController();let timer;
 try{
  return await Promise.race([new Promise((_,reject)=>{timer=setTimeout(()=>{ctrl.abort();reject(Error('timeout'))},timeoutMs)}),(async()=>{
   const r=await fetcher(tile.url,{method:'GET',redirect:'error',signal:ctrl.signal,headers:{Accept:tile.mime},credentials:'omit'});
   if(r.status===429)throw Error('upstream rate limited');if(r.status!==200||r.url&&r.url!==tile.url)throw Error('upstream unavailable');
   if(r.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!==tile.mime)throw Error('wrong content type');
   const b=await boundedBody(r,ctrl.signal);const d=tileDimensions(b,tile.mime);if(!d||d[0]!==256||d[1]!==256)throw Error('invalid image dimensions/signature');
   return b
  })()])
 }finally{clearTimeout(timer);ctrl.abort()}
}
export function makeHandler({fetcher=(...a)=>fetch(...a),getCache=()=>caches.default,timeoutMs=UPSTREAM_MS}={}){
 return async function handle(request,env,ctx){
  if(request.headers.get('Origin')!==ORIGIN)return error(403,'Origin not allowed',false);
  let u;try{u=new URL(request.url)}catch{return error(400,'Bad request')}
  if(u.protocol!=='https:'||request.url.includes('?')||u.hash||u.username||u.password||request.headers.has('Range'))return error(400,'Only exact whole-tile HTTPS paths allowed');
  const tile=resolveTile(u.pathname);if(!tile)return error(404,'Unknown or out-of-coverage tile');
  if(request.method!=='GET')return error(405,'GET only',true,{'Allow':'GET'});
  const ip=request.headers.get('CF-Connecting-IP');if(!ip||!env?.REQUEST_LIMITER?.limit||!env?.MISS_LIMITER?.limit)return error(503,'Rate limit binding unavailable');
  try{if(!(await env.REQUEST_LIMITER.limit({key:ip})).success)return error(429,'Request limit reached',true,{'Retry-After':'60'})}catch{return error(503,'Rate limit unavailable')}
  const key=new Request(u.href,{method:'GET'});let cache=null;
  try{cache=getCache();const hit=await cache.match(key);if(hit)return hit}catch{/* cache outage does not block bounded live source */}
  try{if(!(await env.MISS_LIMITER.limit({key:'nasa-trek'})).success)return error(429,'Upstream protection limit reached',true,{'Retry-After':'60'})}catch{return error(503,'Upstream protection unavailable')}
  try{
   const bytes=await retrieve(tile,fetcher,timeoutMs);
   const payload=new Response(bytes,{headers:{...headers(),'Content-Type':tile.mime,'Cache-Control':'public, max-age=86400, s-maxage=604800','X-VEarth-Source':'NASA Trek '+tile.id,'X-VEarth-Resolution':'256x256'}});
   if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(key,payload.clone()).catch(()=>{}));return payload
  }catch(e){if(e.message==='timeout')return error(504,'NASA tile request timed out');if(e.message==='upstream rate limited')return error(503,'NASA tile service rate limited',true,{'Retry-After':'60'});return error(502,'NASA tile unavailable or invalid')}
 }
}
export default {fetch:makeHandler()};

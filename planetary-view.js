/* Separate spherical planetary viewer. No Earth geometry, storage or map provider is used. */
(function(){
'use strict';
const bodies={
moon:{name:'Moon',radius:1737.4,url:'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_2k.jpg',source:'https://science.nasa.gov/svs/cgi-moon-kit/',credit:'NASA Scientific Visualization Studio · LRO LROC / LOLA · December 2025 color mosaic · 2048 × 1024',note:'Visual color mosaic centered on 0° longitude; polar coverage filled using lower-resolution laser albedo. Spherical reference only, not a terrain or survey model.',geo:true},
mars:{name:'Mars',radius:3389.5,url:'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004400/a004436/mars_cyl_topo2.jpg',source:'https://svs.gsfc.nasa.gov/4436/',credit:'NASA Scientific Visualization Studio · Mars Global Surveyor MOLA · cylindrical elevation map',note:'False-color elevation texture, not optical natural color; spherical mean radius. Texture orientation is approximate and no geographic coordinates are asserted. No 3D terrain.',geo:false}};
const radians=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=n=>((n+180)%360+360)%360-180;
const view={lon:0,lat:0,zoom:1};
function renderMetrics(cssWidth,cssHeight,zoom=1,low=false,dpr=1){
 const cw=Math.max(1,cssWidth),ch=Math.max(1,cssHeight),cap=low?480:1200,pixelCap=low?180000:850000;
 // One scale factor for BOTH dimensions. Match CSS viewport aspect; never stretch a pre-cropped square.
 const scale=Math.min(low?.65:Math.min(dpr||1,1.5),cap/Math.max(cw,ch),Math.sqrt(pixelCap/(cw*ch)));
 const width=Math.max(1,Math.round(cw*scale)),height=Math.max(1,Math.round(ch*scale));
 return {width,height,cx:width/2,cy:height/2,radius:Math.min(width,height)*.46*zoom};
/* Fit is always circular; larger zoom uses the entire rectangular viewport. */
}
function pinchRatio(previous,current){if(previous<=4||current<=4)return 1;return current/previous}
function nextZoom(value,factor){return clamp(value*factor,.5,6)}

const $=id=>document.getElementById(id);
function pointAt(x,y,lon,lat){
 if(x*x+y*y>1)return null;
 const z=Math.sqrt(Math.max(0,1-x*x-y*y)),p=lat*radians,l=lon*radians,cl=Math.cos(l),sl=Math.sin(l),cp=Math.cos(p),sp=Math.sin(p);
 const a=z*cp*cl-x*sl-y*sp*cl,b=z*cp*sl+x*cl-y*sp*sl,c=z*sp+y*cp;
 return [wrap(Math.atan2(b,a)/radians),Math.asin(clamp(c,-1,1))/radians,z];
}
if(typeof module==='object'&&module.exports){module.exports={pointAt,wrap,bodies,renderMetrics,pinchRatio,nextZoom};return}
const dlg=$('planetaryDialog'),canvas=$('planetaryCanvas'),selector=$('bodySelector'),panel=$('planetaryPanel'),ctx=canvas.getContext('2d',{alpha:false});
dlg.open=false;const disabledBefore=new Map(),inertBefore=new Map();
let body=null,texture=null,token=0,frame=0,settle=0;const pointers=new Map(),cache=new Map();
function readout(){
 const label=body.geo?'Center · '+Math.abs(view.lat).toFixed(2)+'° '+(view.lat<0?'S':'N')+' · '+Math.abs(view.lon).toFixed(2)+'° '+(view.lon<0?'W':'E'):'Texture center · geographic registration not verified';
 $('planetaryCoordinates').textContent=label+' · '+view.zoom.toFixed(2)+'×';
}
function draw(low=false){
 if(!dlg.open||!texture||!ctx)return;
 const rect=canvas.getBoundingClientRect();if(rect.width<2||rect.height<2)return;
 const m=renderMetrics(rect.width,rect.height,view.zoom,low,devicePixelRatio),{width,height,cx,cy,radius:r}=m;
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 const img=ctx.createImageData(width,height),buf=img.data,w=texture.width,h=texture.height,pixels=texture.data;
 const p=view.lat*radians,l=view.lon*radians,cl=Math.cos(l),sl=Math.sin(l),cp=Math.cos(p),sp=Math.sin(p);
 for(let j=0;j<height;j++){const y=(cy-j-.5)/r;for(let i=0;i<width;i++){const x=(i+.5-cx)/r,q=x*x+y*y,di=(j*width+i)*4;buf[di+3]=255;if(q>1){buf[di]=4;buf[di+1]=8;buf[di+2]=14;continue}
 const z=Math.sqrt(1-q),a=z*cp*cl-x*sl-y*sp*cl,b=z*cp*sl+x*cl-y*sp*sl,c=z*sp+y*cp;
 const u=Math.floor((Math.atan2(b,a)/(2*Math.PI)+.5)*w)%w,v=clamp(Math.floor((.5-Math.asin(clamp(c,-1,1))/Math.PI)*h),0,h-1),si=(v*w+(u+w)%w)*4;
 // Subtle synthetic limb shading only; no simulated solar phase.
 const shade=.68+.32*z;buf[di]=pixels[si]*shade;buf[di+1]=pixels[si+1]*shade;buf[di+2]=pixels[si+2]*shade;
 }}ctx.putImageData(img,0,0);readout();
}
function request(low=false){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>draw(low));clearTimeout(settle);if(low)settle=setTimeout(()=>draw(false),140)}
function reset(){view.lon=view.lat=0;view.zoom=1;request()}
function zoom(f){view.zoom=nextZoom(view.zoom,f);request(true)}
function drag(dx,dy){const scale=150/(Math.min(canvas.clientWidth,canvas.clientHeight)*view.zoom);view.lon=wrap(view.lon-dx*scale);view.lat=clamp(view.lat+dy*scale,-89,89);request(true)}
function loadTexture(def){
 if(cache.has(def.url))return Promise.resolve(cache.get(def.url));
 return new Promise((resolve,reject)=>{const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{try{if(img.naturalWidth<100||Math.abs(img.naturalWidth/img.naturalHeight-2)>.02)throw Error('Unexpected image dimensions');const off=document.createElement('canvas');off.width=Math.min(img.naturalWidth,2048);off.height=off.width/2;const c=off.getContext('2d');c.drawImage(img,0,0,off.width,off.height);const data=c.getImageData(0,0,off.width,off.height);cache.set(def.url,data);resolve(data)}catch(e){reject(e)}};img.onerror=()=>reject(Error('Source unavailable or blocked'));img.src=def.url});
}
async function open(key){
 if(!bodies[key])return;
 const t=++token;body=bodies[key];texture=null;reset();$('planetaryTitle').textContent=body.name+' · planetary globe';$('planetaryFacts').textContent='Reference radius '+body.radius.toLocaleString('en-US')+' km';$('planetaryCredit').textContent=body.credit;$('planetaryCredit').href=body.source;$('planetaryNote').textContent=body.note;$('planetaryStatus').textContent='Loading official surface data…';$('planetaryStatus').hidden=false;canvas.hidden=true;
 if(!dlg.open){
  dlg.open=true;dlg.hidden=false;panel.hidden=false;document.documentElement.classList.add('planetary-active');
  for(const el of document.querySelectorAll('.panel-tabs button, #export, #import')){disabledBefore.set(el,el.disabled);el.disabled=true}
  for(const el of [...document.querySelectorAll('main > :not(#planetaryDialog)'),...document.querySelectorAll('#sideDock aside:not(#planetaryPanel)')]){inertBefore.set(el,el.inert);el.inert=true}
 }
 $('planetaryBody').value=key;selector.value=key;
 try{if(!ctx)throw Error('Canvas unavailable');const data=await loadTexture(body);if(t!==token||!dlg.open)return;texture=data;canvas.hidden=false;$('planetaryStatus').hidden=true;request()}catch(e){if(t!==token)return;$('planetaryStatus').textContent='Official image unavailable. Retry or return to Earth. No substitute image is shown.'}
}
function close(){
 if(!dlg.open)return;
 ++token;pointers.clear();cancelAnimationFrame(frame);clearTimeout(settle);texture=null;dlg.open=false;dlg.hidden=true;panel.hidden=true;document.documentElement.classList.remove('planetary-active');
 for(const [el,v] of disabledBefore)el.disabled=v;disabledBefore.clear();
 for(const [el,v] of inertBefore)el.inert=v;inertBefore.clear();
 selector.value='earth';selector.focus();
 // Give the existing Cesium viewer its original viewport back (no changed camera or Earth state).
 window.dispatchEvent(new Event('resize')); 
}
selector.addEventListener('change',()=>{if(selector.value==='earth')close();else open(selector.value)});
$('planetaryBody').onchange=()=>{if($('planetaryBody').value==='earth')close();else open($('planetaryBody').value)};
$('planetaryClose').onclick=close;$('planetaryReset').onclick=reset;$('planetaryPlus').onclick=()=>zoom(1.2);$('planetaryMinus').onclick=()=>zoom(1/1.2);$('planetaryRetry').onclick=()=>open($('planetaryBody').value);

canvas.addEventListener('pointerdown',e=>{try{canvas.setPointerCapture(e.pointerId)}catch(_){}pointers.set(e.pointerId,[e.clientX,e.clientY]);e.preventDefault()});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];pointers.set(e.pointerId,[e.clientX,e.clientY]);if(other){const a=Math.hypot(old[0]-other[0],old[1]-other[1]),b=Math.hypot(e.clientX-other[0],e.clientY-other[1]);zoom(pinchRatio(a,b))}else drag(e.clientX-old[0],e.clientY-old[1]);e.preventDefault()});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{pointers.delete(e.pointerId);request()});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015))},{passive:false});
canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')drag(24,0);else if(e.key==='ArrowRight')drag(-24,0);else if(e.key==='ArrowUp')drag(0,24);else if(e.key==='ArrowDown')drag(0,-24);else if(e.key==='+')zoom(1.2);else if(e.key==='-')zoom(1/1.2);else return;e.preventDefault();e.stopPropagation()});
dlg.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation()});
panel.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation()});
if(typeof ResizeObserver==='function')new ResizeObserver(()=>request()).observe(dlg);
window.addEventListener('resize',()=>request());window.VertexPlanetary={open,close};
})();
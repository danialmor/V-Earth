/* Separate spherical planetary viewer. No Earth geometry, storage or map provider is used. */
(function(){
'use strict';
const bodies={
moon:{name:'Moon',radius:1737.4,url:'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_2k.jpg',source:'https://science.nasa.gov/svs/cgi-moon-kit/',credit:'NASA Scientific Visualization Studio · LRO LROC / LOLA · December 2025 color mosaic · 2048 × 1024',note:'Visual color mosaic centered on 0° longitude; polar coverage filled using lower-resolution laser albedo. Spherical reference only, not a terrain or survey model.',geo:true},
mars:{name:'Mars',radius:3389.5,url:'https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004400/a004436/mars_cyl_topo2.jpg',source:'https://svs.gsfc.nasa.gov/4436/',credit:'NASA Scientific Visualization Studio · Mars Global Surveyor MOLA · cylindrical elevation map',note:'False-color elevation texture, not optical natural color; spherical mean radius. Texture orientation is approximate and no geographic coordinates are asserted. No 3D terrain.',geo:false}};
const radians=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=n=>((n+180)%360+360)%360-180;
const view={lon:0,lat:0,zoom:1};
const $=id=>document.getElementById(id);
function pointAt(x,y,lon,lat){
 if(x*x+y*y>1)return null;
 const z=Math.sqrt(Math.max(0,1-x*x-y*y)),p=lat*radians,l=lon*radians,cl=Math.cos(l),sl=Math.sin(l),cp=Math.cos(p),sp=Math.sin(p);
 const a=z*cp*cl-x*sl-y*sp*cl,b=z*cp*sl+x*cl-y*sp*sl,c=z*sp+y*cp;
 return [wrap(Math.atan2(b,a)/radians),Math.asin(clamp(c,-1,1))/radians,z];
}
if(typeof module==='object'&&module.exports){module.exports={pointAt,wrap,bodies};return}
const dlg=$('planetaryDialog'),canvas=$('planetaryCanvas'),selector=$('bodySelector'),ctx=canvas.getContext('2d',{alpha:false});
let body=null,texture=null,token=0,frame=0,settle=0;const pointers=new Map(),cache=new Map();
function readout(){
 const label=body.geo?'Center · '+Math.abs(view.lat).toFixed(2)+'° '+(view.lat<0?'S':'N')+' · '+Math.abs(view.lon).toFixed(2)+'° '+(view.lon<0?'W':'E'):'Texture center · geographic registration not verified';
 $('planetaryCoordinates').textContent=label+' · '+view.zoom.toFixed(2)+'×';
}
function draw(low=false){
 if(!dlg.open||!texture||!ctx)return;
 const rect=canvas.getBoundingClientRect(),size=Math.max(100,Math.min(low?300:760,Math.floor(Math.min(rect.width,rect.height)*(low?0.65:Math.min(devicePixelRatio||1,1.35)))));
 if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size}
 const img=ctx.createImageData(size,size),buf=img.data,w=texture.width,h=texture.height,pixels=texture.data,r=size*.47*view.zoom,half=size/2;
 const p=view.lat*radians,l=view.lon*radians,cl=Math.cos(l),sl=Math.sin(l),cp=Math.cos(p),sp=Math.sin(p);
 for(let j=0;j<size;j++){const y=(half-j-.5)/r;for(let i=0;i<size;i++){const x=(i+.5-half)/r,q=x*x+y*y,di=(j*size+i)*4;buf[di+3]=255;if(q>1){buf[di]=4;buf[di+1]=8;buf[di+2]=14;continue}
 const z=Math.sqrt(1-q),a=z*cp*cl-x*sl-y*sp*cl,b=z*cp*sl+x*cl-y*sp*sl,c=z*sp+y*cp;
 const u=Math.floor((Math.atan2(b,a)/(2*Math.PI)+.5)*w)%w,v=clamp(Math.floor((.5-Math.asin(clamp(c,-1,1))/Math.PI)*h),0,h-1),si=(v*w+(u+w)%w)*4;
 // Subtle synthetic limb shading only; no simulated solar phase.
 const shade=.68+.32*z;buf[di]=pixels[si]*shade;buf[di+1]=pixels[si+1]*shade;buf[di+2]=pixels[si+2]*shade;
 }}ctx.putImageData(img,0,0);readout();
}
function request(low=false){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>draw(low));clearTimeout(settle);if(low)settle=setTimeout(()=>draw(false),140)}
function reset(){view.lon=view.lat=0;view.zoom=1;request()}
function zoom(f){view.zoom=clamp(view.zoom*f,.75,5);request(true)}
function drag(dx,dy){const scale=150/(Math.min(canvas.clientWidth,canvas.clientHeight)*view.zoom);view.lon=wrap(view.lon-dx*scale);view.lat=clamp(view.lat+dy*scale,-89,89);request(true)}
function loadTexture(def){
 if(cache.has(def.url))return Promise.resolve(cache.get(def.url));
 return new Promise((resolve,reject)=>{const img=new Image();img.crossOrigin='anonymous';img.onload=()=>{try{if(img.naturalWidth<100||Math.abs(img.naturalWidth/img.naturalHeight-2)>.02)throw Error('Unexpected image dimensions');const off=document.createElement('canvas');off.width=Math.min(img.naturalWidth,2048);off.height=off.width/2;const c=off.getContext('2d');c.drawImage(img,0,0,off.width,off.height);const data=c.getImageData(0,0,off.width,off.height);cache.set(def.url,data);resolve(data)}catch(e){reject(e)}};img.onerror=()=>reject(Error('Source unavailable or blocked'));img.src=def.url});
}
async function open(key){
 if(!bodies[key])return;
 const t=++token;body=bodies[key];texture=null;reset();$('planetaryTitle').textContent=body.name+' · planetary globe';$('planetaryFacts').textContent='Reference radius '+body.radius.toLocaleString('en-US')+' km';$('planetaryCredit').textContent=body.credit;$('planetaryCredit').href=body.source;$('planetaryNote').textContent=body.note;$('planetaryStatus').textContent='Loading official surface data…';$('planetaryStatus').hidden=false;canvas.hidden=true;
 if(!dlg.open)dlg.showModal();$('planetaryBody').value=key;selector.value=key;
 try{if(!ctx)throw Error('Canvas unavailable');const data=await loadTexture(body);if(t!==token||!dlg.open)return;texture=data;canvas.hidden=false;$('planetaryStatus').hidden=true;request()}catch(e){if(t!==token)return;$('planetaryStatus').textContent='Official image unavailable. Retry or return to Earth. No substitute image is shown.'}
}
selector.addEventListener('change',()=>{if(selector.value!=='earth')open(selector.value)});
$('planetaryBody').onchange=()=>{if($('planetaryBody').value==='earth')dlg.close();else open($('planetaryBody').value)};
$('planetaryClose').onclick=()=>dlg.close();$('planetaryReset').onclick=reset;$('planetaryPlus').onclick=()=>zoom(1.2);$('planetaryMinus').onclick=()=>zoom(1/1.2);$('planetaryRetry').onclick=()=>open($('planetaryBody').value);
dlg.addEventListener('close',()=>{++token;pointers.clear();cancelAnimationFrame(frame);clearTimeout(settle);texture=null;selector.value='earth';selector.focus()});
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);e.preventDefault()});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),other=[...pointers].find(([id])=>id!==e.pointerId)?.[1];pointers.set(e.pointerId,[e.clientX,e.clientY]);if(other){const a=Math.hypot(old[0]-other[0],old[1]-other[1]),b=Math.hypot(e.clientX-other[0],e.clientY-other[1]);if(a>5&&b>5)zoom(b/a)}else drag(e.clientX-old[0],e.clientY-old[1]);e.preventDefault()});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{pointers.delete(e.pointerId);request()});
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015))},{passive:false});
canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')drag(24,0);else if(e.key==='ArrowRight')drag(-24,0);else if(e.key==='ArrowUp')drag(0,24);else if(e.key==='ArrowDown')drag(0,-24);else if(e.key==='+')zoom(1.2);else if(e.key==='-')zoom(1/1.2);else return;e.preventDefault();e.stopPropagation()});
dlg.addEventListener('keydown',e=>e.stopPropagation());
window.addEventListener('resize',()=>request());window.VertexPlanetary={open};
})();
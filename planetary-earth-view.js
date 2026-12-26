/* V-Earth Earth-facing celestial orientation: offline NASA/JPL Horizons predictions. */
(function(root,factory){const table=typeof module==='object'&&module.exports?require('./data/planetary-earth-view-ephemeris.js'):root.VEarthPlanetaryEarthViewEphemeris;const api=factory(table);if(typeof module==='object'&&module.exports)module.exports=api;else root.VEarthPlanetaryEarthView=api;})(typeof globalThis!=='undefined'?globalThis:this,function(ephemeris){
'use strict';
const HOUR_MS=3600000, DEG=Math.PI/180;
const SOURCE='https://ssd.jpl.nasa.gov/horizons/manual.html';
const SPIN_SOURCE='https://ssd.jpl.nasa.gov/planets/phys_par.html';
const MODELS=Object.freeze({
 moon:{id:301,name:'Moon',sense:'prograde',eastSign:1,registered:['lroc-color','lroc-color-hd','lroc-2019','wac-gray','kaguya','lola-dem','lola-svs'],partial:[]},
 mercury:{id:199,name:'Mercury',sense:'prograde',eastSign:1,registered:['mercury-trek-live','mercury-local-preview'],partial:[]},
 venus:{id:299,name:'Venus',sense:'retrograde',eastSign:-1,registered:['venus-trek-live','venus-local-preview'],partial:[]},
 mars:{id:499,name:'Mars',sense:'prograde',eastSign:1,registered:['viking','themis'],partial:['mola']},
 jupiter:{id:599,name:'Jupiter',sense:'prograde',eastSign:1,registered:[],partial:['jupiter-cassini-cloud']},
 saturn:{id:699,name:'Saturn',sense:'prograde',eastSign:1,registered:[],partial:['saturn-cassini-cloud']},
 pluto:{id:999,name:'Pluto',sense:'retrograde',eastSign:1,registered:[],partial:['pluto-new-horizons']}
});
const wrap=x=>((x+180)%360+360)%360-180;
const angularLerp=(a,b,t)=>wrap(a+wrap(b-a)*t);
const lerp=(a,b,t)=>a+(b-a)*t;
const decodedCache=new WeakMap();
function decodeRecord(rec,count){
 if(!rec||![10,100,1000].includes(rec.offsetScale)||typeof rec.encoded!=='string'||!Number.isInteger(count)||count<=0)return null;
 if(decodedCache.has(rec))return decodedCache.get(rec);
 try{const b64=typeof atob==='function'?atob(rec.encoded):Buffer.from(rec.encoded,'base64').toString('binary');if(b64.length!==count*8)return null;
 const a=new Int16Array(count*4);for(let i=0;i<a.length;i++){a[i]=b64.charCodeAt(2*i)|(b64.charCodeAt(2*i+1)<<8);}
 decodedCache.set(rec,a);return a;}catch{return null;}
}
function sourceMode(body,source){
 const key=String(body||'').toLowerCase(),model=MODELS[key],id=typeof source==='string'?source:source?.id;
 if(key==='earth')return {mode:'unavailable',reason:'Earth is the observer reference; View from Earth is not applicable.'};
 if(!model)return {mode:'unavailable',reason:'No supported Earth-facing model.'};
 if(id==='nac-apollo17')return {mode:'unavailable',reason:'Local Apollo 17 image only. Switch to a global Moon map for the Earth-facing view.'};
 if(model.registered.includes(id)&&source?.geo!==false)return {mode:'registered',reason:'Earth-facing centre on a registered historic map; spherical latitude approximation.'};
 if(model.partial.includes(id))return {mode:'latitude-only',reason:'Longitude not registered; representative longitude only. Earth-facing latitude and predicted axis orientation; historic texture orientation approximate.'};
 return {mode:'unavailable',reason:'Current map longitude/pole registration is not verified. Select a supported global map.'};
}
function sample(body,date=new Date(),table=ephemeris){
 const key=String(body||'').toLowerCase(),model=MODELS[key];if(!model)return null;
 const t=new Date(date).getTime();if(!Number.isFinite(t))throw new RangeError('Invalid Earth-view date');
 const start=Date.parse(table?.start),end=Date.parse(table?.end),rec=table?.bodies?.[key],count=table?.count;
 if(table?.schema!==1||table.stepHours!==1||!Number.isInteger(count)||count!==(end-start)/HOUR_MS+1||rec?.id!==model.id||!['east','west'].includes(rec?.direction))return {status:'unavailable',reason:'No verified Earth-facing predictions.'};
 if(t<start||t>end)return {status:'stale',reason:'Outside prediction coverage ('+table.start+' – '+table.end+'); no current Earth-facing direction asserted.'};
 const data=decodeRecord(rec,count);if(!data)return {status:'unavailable',reason:'Earth-facing prediction table is unavailable.'};
 const hour=(t-start)/HOUR_MS,i=Math.min(Math.floor(hour),count-1),j=Math.min(i+1,count-1),f=hour-i;
 const a=Array.from(data.subarray(i*4,i*4+4),(n,k)=>n/(k===3?rec.offsetScale:100)),b=Array.from(data.subarray(j*4,j*4+4),(n,k)=>n/(k===3?rec.offsetScale:100));
 const rawLon=angularLerp(a[0],b[0],f),lat=lerp(a[1],b[1],f),polePA=angularLerp(a[2],b[2],f),poleOffsetArcsec=lerp(a[3],b[3],f);
 return {status:'prediction',asOfUTC:new Date(t).toISOString(),sampleStartUTC:new Date(start+i*HOUR_MS).toISOString(),sampleEndUTC:new Date(start+j*HOUR_MS).toISOString(),interpolated:f!==0,subEarthLongitudeEast:wrap(rec.direction==='east'?rawLon:-rawLon),lat,polePA:((polePA%360)+360)%360,poleOffsetArcsec,northVisible:poleOffsetArcsec===0?lat>0:poleOffsetArcsec>0,modelPole:rec.query?.poleModel||'',longitudeConvention:rec.direction};
}
function getView(body,source,date=new Date(),table=ephemeris){
 const key=String(body||'').toLowerCase(),model=MODELS[key],mode=sourceMode(key,source);
 if(mode.mode==='unavailable')return {available:false,mode:mode.mode,reason:mode.reason};
 const a=sample(key,date,table);if(a?.status!=='prediction')return {available:false,mode:'unavailable',reason:a?.reason||'No verified Earth-facing predictions.',status:a?.status};
 return {...a,available:true,mode:mode.mode,reason:mode.reason,lon:mode.mode==='registered'?a.subEarthLongitudeEast:null,rollDeg:wrap(-a.polePA),spinSense:model.sense,spinEastSign:model.eastSign,spinDirectionNote:key==='pluto'?'Retrograde relative orbital north; eastward relative to Horizons IAU Pluto positive rotation pole.':model.eastSign<0?'Westward relative to body north.':'Eastward relative to body north.',source:SOURCE,spinSource:SPIN_SOURCE,displayNote:'Predicted view from the centre of Earth · historical map, not a live image or phase simulation · '+(mode.mode==='latitude-only'?'longitude representative only.':'approximate spherical view.')};
}
function projectAxis(view,radius,{celestialNorthUp=false}={}){
 if(!view?.available||!Number.isFinite(radius)||radius<=0||!Number.isFinite(view.lat)||!Number.isFinite(view.polePA))return null;
 const p=celestialNorthUp?view.polePA*DEG:0,dx=-Math.sin(p),dy=-Math.cos(p),axialRadius=Math.cos(view.lat*DEG)*radius;
 const north={x:dx*axialRadius,y:dy*axialRadius},south={x:-north.x,y:-north.y};
 const sign=view.spinEastSign===-1?-1:1,spinTangent={x:Math.cos(p)*sign,y:-Math.sin(p)*sign};
 return {north,south,spinTangent,northVisible:view.northVisible,rollDeg:celestialNorthUp?view.rollDeg:0,polePA:view.polePA,spinSense:view.spinSense};
}
return Object.freeze({getView,sample,sourceMode,projectAxis,angularLerp,wrap,MODELS,SOURCE,SPIN_SOURCE,ephemeris});
});

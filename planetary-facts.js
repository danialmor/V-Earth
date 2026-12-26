/* V-Earth daily planetary facts. Static NASA/JPL Horizons predictions; no API calls. */
(function(root,factory){const ephemeris=typeof module==='object'&&module.exports?require('./data/planetary-facts-ephemeris.js'):root.VEarthPlanetaryFactsEphemeris;const api=factory(ephemeris);if(typeof module==='object'&&module.exports)module.exports=api;else root.VEarthPlanetaryFacts=api;})(typeof globalThis!=='undefined'?globalThis:this,function(ephemeris){
'use strict';
const AU_KM=149597870.7, DAY_MS=86400000;
const SOURCE=Object.freeze({horizons:'https://ssd.jpl.nasa.gov/horizons/',manual:'https://ssd.jpl.nasa.gov/horizons/manual.html',policy:'https://ssd-api.jpl.nasa.gov/doc/index.php',planetRadii:'https://ssd.jpl.nasa.gov/planets/phys_par.html',satelliteRadii:'https://ssd.jpl.nasa.gov/sats/phys_par/',units:'https://ssd-api.jpl.nasa.gov/doc/horizons.html'});
const BODIES=Object.freeze(Object.fromEntries(Object.entries({earth:{name:'Earth',radiusKm:6371.0084,id:399},moon:{name:'Moon',radiusKm:1737.4,id:301},mercury:{name:'Mercury',radiusKm:2439.4,id:199},venus:{name:'Venus',radiusKm:6051.8,id:299},mars:{name:'Mars',radiusKm:3389.50,id:499},jupiter:{name:'Jupiter',radiusKm:69911,id:599},saturn:{name:'Saturn',radiusKm:58232,id:699},pluto:{name:'Pluto',radiusKm:1188.3,id:999}}).map(([k,v])=>[k,Object.freeze(v)])));
const dayToMs=s=>Date.parse(s+'T00:00:00Z');
const kmFormat=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
const diameterFormat=new Intl.NumberFormat('en-US',{maximumFractionDigits:1});
const auFormat=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:4});
function validTable(t,key){return t?.schema===1&&t.units==='km'&&t.stepDays===1&&t.bodyIds?.[key]===BODIES[key]?.id&&t.bodyIds?.earth===399&&Array.isArray(t.data?.[key])&&Number.isFinite(dayToMs(t.start))&&Number.isFinite(dayToMs(t.end))&&t.data[key].length===(dayToMs(t.end)-dayToMs(t.start))/DAY_MS+1;}
function getFacts(id,date=new Date(),table=ephemeris){
 const key=String(id||'').toLowerCase(),body=BODIES[key];if(!body)return null;
 const when=new Date(date);if(!Number.isFinite(when.getTime()))throw new RangeError('Invalid facts date');
 const result={id:key,name:body.name,meanDiameterKm:body.radiusKm*2,diameterSource:key==='moon'?SOURCE.satelliteRadii:SOURCE.planetRadii,source:SOURCE.horizons,requestedDay:when.toISOString().slice(0,10),earthDistanceKm:key==='earth'?0:null,sunDistanceKm:null,asOfUTC:null,coverage:null,status:'unavailable'};
 if(!validTable(table,key))return result;
 const start=dayToMs(table.start),count=table.data[key].length,requested=Math.floor((when.getTime()-start)/DAY_MS),index=Math.max(0,Math.min(count-1,requested)),row=table.data[key][index];
 if(!Array.isArray(row)||row.length!==2||row.some(n=>!Number.isSafeInteger(n)||n<0)||row[1]<=0||(key==='earth'?row[0]!==0:row[0]===0))return result;
 return {...result,earthDistanceKm:row[0],sunDistanceKm:row[1],asOfUTC:new Date(start+index*DAY_MS).toISOString(),coverage:{start:table.start,end:table.end},generatedAt:table.generatedAt,status:requested<0?'before-coverage':requested>=count?'stale':'daily-prediction'};
}
function readouts(f){
 if(!f)return [];
 return [
 {label:'Distance to Earth',value:f.earthDistanceKm===null?'Unavailable':kmFormat.format(f.earthDistanceKm),unit:f.earthDistanceKm===null?'':'km',detail:f.id==='earth'?'Earth reference (centre to centre)':f.earthDistanceKm===null?'No ephemeris record':auFormat.format(f.earthDistanceKm/AU_KM)+' au'},
 {label:'Mean diameter',value:diameterFormat.format(f.meanDiameterKm),unit:'km',detail:f.id==='saturn'?'Planet only; excludes rings':'Twice the mean radius'},
 {label:'Distance to Sun',value:f.sunDistanceKm===null?'Unavailable':kmFormat.format(f.sunDistanceKm),unit:f.sunDistanceKm===null?'':'km',detail:f.sunDistanceKm===null?'No ephemeris record':auFormat.format(f.sunDistanceKm/AU_KM)+' au'}
 ];
}
function statusText(f){if(!f)return '';if(!f.asOfUTC)return 'Dated distance predictions are unavailable; mean diameter remains a reference value.';
 const stamp=f.asOfUTC.slice(0,10)+' 00:00 UTC';
 if(f.status==='stale')return 'Outside prediction coverage · last available reference '+stamp+' (not current).';
 if(f.status==='before-coverage')return 'Outside prediction coverage · first available reference '+stamp+' (not current).';
 return 'Daily geometric prediction · '+stamp+' · centre to centre, not real-time.';}
function render(container,id,date=new Date(),table=ephemeris){
 if(!container?.ownerDocument)throw new TypeError('Planetary facts require a dedicated container');
 const f=getFacts(id,date,table);container.replaceChildren();if(!f)return null;
 const doc=container.ownerDocument,el=(tag,txt,css)=>{const n=doc.createElement(tag);if(txt!==undefined)n.textContent=txt;if(css)n.style.cssText=css;return n;};
 const section=el('section',undefined,'display:grid;gap:8px;min-width:0;max-width:100%;width:100%;box-sizing:border-box;');section.setAttribute('aria-label',f.name+' planetary facts');
 const grid=el('dl',undefined,'margin:0;display:grid;grid-template-columns:minmax(0,1fr);gap:8px;min-width:0;width:100%;');
 for(const item of readouts(f)){
  const box=el('div',undefined,'min-width:0;width:100%;max-width:100%;box-sizing:border-box;container-type:inline-size;border:1px solid rgba(140,160,185,.35);border-radius:10px;padding:10px 12px;display:grid;grid-template-columns:minmax(0,1fr);gap:4px;');
  const label=el('dt',item.label,'font-size:12px;line-height:1.35;opacity:.85;');const value=el('dd',undefined,'margin:0;min-width:0;line-height:1.18;font-weight:700;letter-spacing:-.02em;white-space:nowrap;overflow-wrap:normal;word-break:normal;font-variant-numeric:tabular-nums;');value.append(el('span',item.value,'font-size:18px;font-size:clamp(12px,8cqi,27px);font-variant-numeric:tabular-nums;white-space:nowrap;'),el('span',item.unit?'\u00a0'+item.unit:'','font-size:11px;font-size:clamp(10px,4cqi,12px);font-weight:500;white-space:nowrap;'));box.append(label,value,el('small',item.detail,'font-size:11px;opacity:.8;'));if(item.label==='Mean diameter'){const comparison=el('div',undefined,'display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;line-height:1.35;opacity:.8;font-variant-numeric:tabular-nums;');comparison.setAttribute('aria-label','Mean diameter comparison');for(const reference of [BODIES.earth,BODIES.moon])comparison.append(el('span',reference.name+' · '+diameterFormat.format(reference.radiusKm*2)+'\u00a0km','white-space:nowrap;overflow-wrap:normal;word-break:normal;'));box.append(comparison);}grid.append(box);
 }
 const note=el('p',statusText(f),'margin:0;font-size:12px;line-height:1.45;');note.setAttribute('role','status');
 const links=el('p',undefined,'margin:0;font-size:11px;display:flex;gap:8px;flex-wrap:wrap;');
 for(const [label,url] of [['NASA/JPL Horizons',f.source],['JPL mean radius',f.diameterSource]]){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);}
 section.append(grid,note,links);container.append(section);return f;
}
return Object.freeze({getFacts,readouts,statusText,render,BODIES,SOURCE,AU_KM,DAY_MS,ephemeris});
});

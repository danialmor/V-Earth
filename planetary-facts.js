/* V-Earth daily planetary facts. Static NASA/JPL Horizons predictions; no API calls. */
(function(root,factory){const ephemeris=typeof module==='object'&&module.exports?require('./data/planetary-facts-ephemeris.js'):root.VEarthPlanetaryFactsEphemeris;const api=factory(ephemeris);if(typeof module==='object'&&module.exports)module.exports=api;else root.VEarthPlanetaryFacts=api;})(typeof globalThis!=='undefined'?globalThis:this,function(ephemeris){
'use strict';
const AU_KM=149597870.7, DAY_MS=86400000;
const SOURCE=Object.freeze({horizons:'https://ssd.jpl.nasa.gov/horizons/',manual:'https://ssd.jpl.nasa.gov/horizons/manual.html',policy:'https://ssd-api.jpl.nasa.gov/doc/index.php',planetRadii:'https://ssd.jpl.nasa.gov/planets/phys_par.html',satelliteRadii:'https://ssd.jpl.nasa.gov/sats/phys_par/',units:'https://ssd-api.jpl.nasa.gov/doc/horizons.html'});
const BODIES=Object.freeze(Object.fromEntries(Object.entries({earth:{name:'Earth',radiusKm:6371.0084,id:399},moon:{name:'Moon',radiusKm:1737.4,id:301},mercury:{name:'Mercury',radiusKm:2439.4,id:199},venus:{name:'Venus',radiusKm:6051.8,id:299},mars:{name:'Mars',radiusKm:3389.50,id:499},jupiter:{name:'Jupiter',radiusKm:69911,id:599},saturn:{name:'Saturn',radiusKm:58232,id:699},pluto:{name:'Pluto',radiusKm:1188.3,id:999}}).map(([k,v])=>[k,Object.freeze(v)])));
// Temperature contexts intentionally distinguish documented records/ranges from reference means.
const SOLAR_TEMP='https://science.nasa.gov/solar-system/temperatures-across-our-solar-system/';
const TEMPERATURES=Object.freeze(Object.fromEntries(Object.entries({
 earth:{kind:'Measured air-temperature records',lowC:-89.2,highC:56.7,lowLabel:'Lowest record',highLabel:'Highest record',referenceC:null,detail:'Near-surface air: Vostok, Antarctica (21 Jul 1983); Furnace Creek, California (10 Jul 1913). WMO records, not global mean.',sources:[['WMO lowest','https://wmo.int/asu-map?map=Temp_020'],['WMO highest','https://wmo.int/asu-map?map=Temp_001']]},
 moon:{kind:'Observed cold site and sunlit reference',lowC:-249,highC:127,lowLabel:'Hermite crater (measured)',highLabel:'Full sunlight (approx.)',referenceC:null,detail:'Diviner/LRO measured permanent shadow at Hermite crater in 2009. Ordinary lunar darkness is about −173°C; sunlight about +127°C, not a certified maximum.',sources:[['NASA Hermite crater','https://science.nasa.gov/image-detail/hermite/'],['NASA Moon facts','https://science.nasa.gov/moon/facts/']]},
 mercury:{kind:'Representative surface day/night extremes',lowC:-180,highC:430,lowLabel:'Night (approx.)',highLabel:'Day (approx.)',referenceC:null,detail:'Reported cold nights and hot sunlit surface. Polar permanent shadow can differ; not certified global records.',sources:[['NASA Mercury facts','https://science.nasa.gov/mercury/facts/']]},
 venus:{kind:'Surface mean; range unavailable',lowC:null,highC:null,lowLabel:'Lowest',highLabel:'Highest',referenceC:464,detail:'Mean surface temperature; dense greenhouse atmosphere. No verified comparable global surface minimum or maximum in these sources.',sources:[['NASA solar temperatures',SOLAR_TEMP],['NASA Venus facts','https://science.nasa.gov/venus/venus-facts/']]},
 mars:{kind:'Approximate reported temperature span',lowC:-153,highC:20,lowLabel:'Cold (approx.)',highLabel:'Warm (approx.)',referenceC:null,detail:'NASA described temperatures on Mars; locations, seasons and measurement height vary. Not certified global records.',sources:[['NASA Mars facts','https://science.nasa.gov/mars/facts/']]},
 jupiter:{kind:'Atmospheric mean; range unavailable',lowC:null,highC:null,lowLabel:'Lowest',highLabel:'Highest',referenceC:-110,detail:'Atmospheric mean near Earth sea-level pressure (~1 bar). No solid surface; deeper layers and upper atmosphere differ. Not a cloud-top or interior extreme.',sources:[['NASA solar temperatures',SOLAR_TEMP]]},
 saturn:{kind:'Atmospheric mean; range unavailable',lowC:null,highC:null,lowLabel:'Lowest',highLabel:'Highest',referenceC:-140,detail:'Atmospheric mean near Earth sea-level pressure (~1 bar). No solid surface; deeper layers and upper atmosphere differ. Not a cloud-top or interior extreme.',sources:[['NASA solar temperatures',SOLAR_TEMP]]},
 pluto:{kind:'Reported cold interval (not global extrema)',lowC:-240,highC:-226,lowLabel:'Colder endpoint',highLabel:'Warmer endpoint',referenceC:null,detail:'NASA describes this cold temperature interval; not an observed global minimum and maximum. Location and season affect surface conditions.',sources:[['NASA Pluto facts','https://science.nasa.gov/dwarf-planets/pluto/facts/']]}
}).map(([k,v])=>[k,Object.freeze({...v,sources:Object.freeze(v.sources.map(pair=>Object.freeze(pair)))})])));
function celsius(value){if(value===null)return 'Unavailable';return (value<0?'−':value>0?'+':'')+String(Math.abs(value))+'\u00a0°C'}
const dayToMs=s=>Date.parse(s+'T00:00:00Z');
const kmFormat=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
const diameterFormat=new Intl.NumberFormat('en-US',{maximumFractionDigits:1});
const auFormat=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:4});
function validTable(t,key){return t?.schema===1&&t.units==='km'&&t.stepDays===1&&t.bodyIds?.[key]===BODIES[key]?.id&&t.bodyIds?.earth===399&&Array.isArray(t.data?.[key])&&Number.isFinite(dayToMs(t.start))&&Number.isFinite(dayToMs(t.end))&&t.data[key].length===(dayToMs(t.end)-dayToMs(t.start))/DAY_MS+1;}
function getFacts(id,date=new Date(),table=ephemeris){
 const key=String(id||'').toLowerCase(),body=BODIES[key];if(!body)return null;
 const when=new Date(date);if(!Number.isFinite(when.getTime()))throw new RangeError('Invalid facts date');
 const result={id:key,name:body.name,meanDiameterKm:body.radiusKm*2,diameterSource:key==='moon'?SOURCE.satelliteRadii:SOURCE.planetRadii,temperature:TEMPERATURES[key],source:SOURCE.horizons,requestedDay:when.toISOString().slice(0,10),earthDistanceKm:key==='earth'?0:null,sunDistanceKm:null,asOfUTC:null,coverage:null,status:'unavailable'};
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
 {label:'Distance to Sun',value:f.sunDistanceKm===null?'Unavailable':kmFormat.format(f.sunDistanceKm),unit:f.sunDistanceKm===null?'':'km',detail:f.sunDistanceKm===null?'No ephemeris record':auFormat.format(f.sunDistanceKm/AU_KM)+' au'},
 {label:'Temperature',type:'temperature',...f.temperature}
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
  if(item.type==='temperature'){
   const label=el('dt','Temperature','font-size:12px;line-height:1.35;opacity:.85;');
   const value=el('dd',undefined,'margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;min-width:0;');
   const pair=(title,temp)=>{const col=el('div',undefined,'display:grid;gap:4px;min-width:0;');col.append(el('small',title,'font-size:11px;line-height:1.35;overflow-wrap:anywhere;opacity:.85;'),el('strong',celsius(temp),'font-size:18px;font-size:clamp(12px,6cqi,23px);line-height:1.18;font-variant-numeric:tabular-nums;white-space:nowrap;'));return col;};
   value.append(pair(item.lowLabel,item.lowC),pair(item.highLabel,item.highC));box.append(label,value,el('small',item.kind,'font-size:12px;font-weight:600;line-height:1.4;overflow-wrap:anywhere;'));
   if(item.referenceC!==null)box.append(el('strong','Reference mean: '+celsius(item.referenceC),'font-size:14px;line-height:1.4;overflow-wrap:normal;'));
   box.append(el('small',item.detail,'font-size:11px;line-height:1.45;overflow-wrap:anywhere;opacity:.85;'));
   const sources=el('div',undefined,'display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11px;line-height:1.4;overflow-wrap:anywhere;min-width:0;');
   for(const [text,url] of item.sources){const a=el('a',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';sources.append(a);}box.append(sources);grid.append(box);continue;
  }
  const label=el('dt',item.label,'font-size:12px;line-height:1.35;opacity:.85;');const value=el('dd',undefined,'margin:0;min-width:0;line-height:1.18;font-weight:700;letter-spacing:-.02em;white-space:nowrap;overflow-wrap:normal;word-break:normal;font-variant-numeric:tabular-nums;');value.append(el('span',item.value,'font-size:18px;font-size:clamp(12px,8cqi,27px);font-variant-numeric:tabular-nums;white-space:nowrap;'),el('span',item.unit?'\u00a0'+item.unit:'','font-size:11px;font-size:clamp(10px,4cqi,12px);font-weight:500;white-space:nowrap;'));box.append(label,value,el('small',item.detail,'font-size:11px;opacity:.8;'));if(item.label==='Mean diameter'){const comparison=el('div',undefined,'display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;line-height:1.35;opacity:.8;font-variant-numeric:tabular-nums;');comparison.setAttribute('aria-label','Mean diameter comparison');for(const reference of [BODIES.earth,BODIES.moon])comparison.append(el('span',reference.name+' · '+diameterFormat.format(reference.radiusKm*2)+'\u00a0km','white-space:nowrap;overflow-wrap:normal;word-break:normal;'));box.append(comparison);}grid.append(box);
 }
 const note=el('p',statusText(f),'margin:0;font-size:12px;line-height:1.45;');note.setAttribute('role','status');
 const links=el('p',undefined,'margin:0;font-size:11px;display:flex;gap:8px;flex-wrap:wrap;');
 for(const [label,url] of [['NASA/JPL Horizons',f.source],['JPL mean radius',f.diameterSource]]){const a=el('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);}
 section.append(grid,note,links);container.append(section);return f;
}
return Object.freeze({getFacts,readouts,statusText,render,BODIES,TEMPERATURES,celsius,SOURCE,AU_KM,DAY_MS,ephemeris});
});

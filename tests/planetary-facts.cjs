const assert=require('node:assert/strict');
const api=require('../planetary-facts.js');
const {ephemeris:table,BODIES,getFacts,readouts,statusText,AU_KM}=api;
assert.equal(AU_KM,149597870.7);assert.equal(table.start,'2026-12-26');assert.equal(table.end,'2027-12-26');assert.equal(table.stepDays,1);assert.equal(table.units,'km');assert.equal(table.timeScale,'UTC (Horizons UT)');
assert.equal(Object.keys(BODIES).length,8);
const radii={earth:6371.0084,moon:1737.4,mercury:2439.4,venus:6051.8,mars:3389.5,jupiter:69911,saturn:58232,pluto:1188.3};
for(const [id,b] of Object.entries(BODIES)){
 assert.equal(b.radiusKm,radii[id]);assert.equal(table.bodyIds[id],b.id);assert.equal(table.data[id].length,366);
 assert.equal(table.queries[id].status,200);assert.equal(table.queries[id].signature.source,'NASA/JPL Horizons API');
 const url=new URL(table.queries[id].url);assert.equal(url.origin,'https://ssd.jpl.nasa.gov');assert.equal(url.searchParams.get('COMMAND'),"'"+b.id+"'");assert.equal(url.searchParams.get('CENTER'),"'500@10'");assert.equal(url.searchParams.get('VEC_CORR'),"'NONE'");assert.equal(url.searchParams.get('TIME_TYPE'),"'UT'");assert.equal(url.searchParams.get('OUT_UNITS'),"'KM-S'");
 for(const [index,vector] of [[0,table.queries[id].first],[365,table.queries[id].last]]){
  const earthVector=index===0?table.queries.earth.first:table.queries.earth.last;
  assert.equal(table.data[id][index][0],Math.round(Math.hypot(...vector.map((v,i)=>v-earthVector[i]))));assert.equal(table.data[id][index][1],Math.round(Math.hypot(...vector)));
 }
 for(let i=0;i<366;i++){
  const [earth,sun]=table.data[id][i],earthSun=table.data.earth[i][1];
  assert.ok(Number.isSafeInteger(earth)&&Number.isSafeInteger(sun)&&sun>0);
  assert.ok(earth>=Math.abs(sun-earthSun)-2&&earth<=sun+earthSun+2,'triangle inequality: '+id);
  if(id==='moon'){assert.ok(earth>350000&&earth<410000);assert.ok(Math.abs(sun-earthSun)<410000);}
  if(id==='earth'){assert.equal(earth,0);assert.ok(sun>147000000&&sun<153000000);}
 }
 const f=getFacts(id,'2026-12-26T23:59:59Z');assert.equal(f.meanDiameterKm,2*radii[id]);assert.equal(f.asOfUTC,'2026-12-26T00:00:00.000Z');assert.equal(f.status,'daily-prediction');assert.equal(f.earthDistanceKm,table.data[id][0][0]);assert.equal(f.sunDistanceKm,table.data[id][0][1]);
 assert.equal(getFacts(id,'2026-12-27T00:00:00Z').sunDistanceKm,table.data[id][1][1]);assert.equal(getFacts(id,'2027-12-26T23:59:59Z').status,'daily-prediction');
 const stale=getFacts(id,'2027-12-27T00:00:00Z');assert.equal(stale.status,'stale');assert.match(statusText(stale),/not current/);assert.equal(stale.sunDistanceKm,table.data[id][365][1]);
 assert.equal(getFacts(id,'2026-12-25T23:59:59Z').status,'before-coverage');
 assert.equal(readouts(f).length,3);assert.match(statusText(f),/00:00 UTC.*not real-time/);
}
const direct=table.verification.moonGeocentric;assert.equal(direct.status,200);assert.equal(new URL(direct.url).searchParams.get('CENTER'),"'500@399'");assert.equal(new URL(direct.url).searchParams.get('VEC_TABLE'),"'3'");for(let i=0;i<2;i++){const c=direct.rows[i].split(',').map(x=>x.trim());assert.equal(Math.round(Number(c[9])),table.data.moon[i][0]);}
assert.equal(getFacts('earth',0,null).earthDistanceKm,0);
assert.equal(getFacts('moon',Date.now(),null).sunDistanceKm,null);
assert.equal(getFacts('planet-x'),null);assert.throws(()=>getFacts('moon','bad-date'),/Invalid facts date/);
const mk=tag=>({tag,ownerDocument:doc,children:[],style:{},textContent:'',append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(k,v){this[k]=v}});const doc={createElement:mk};
const c=mk('div');api.render(c,'moon','2026-12-26');assert.equal(c.children.length,1);assert.equal(c.children[0].children[0].children.length,3);api.render(c,'earth','2026-12-27');assert.equal(c.children.length,1);assert.equal(c.children[0]['aria-label'],'Earth planetary facts');
console.log('Planetary facts: 8 bodies × 366 UTC daily samples, geometry, source, rendering and stale states verified.');

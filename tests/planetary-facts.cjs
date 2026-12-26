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
// Three vertically stacked full-width rows, no wrap for longest Pluto digits + km.
for(const id of Object.keys(BODIES)){
 api.render(c,id,'2026-12-26');const [grid,note,links]=c.children[0].children;
 assert.equal(grid.tag,'dl');assert.match(grid.style.cssText,/grid-template-columns:minmax\(0,1fr\)/);assert.equal(grid.children.length,3);assert.equal(note.role,'status');assert.match(note.textContent,/00:00 UTC/);
 for(const row of grid.children){const [label,value]=row.children;assert.equal(label.tag,'dt');assert.equal(value.tag,'dd');assert.match(row.style.cssText,/width:100%/);assert.match(row.style.cssText,/container-type:inline-size/);assert.match(value.style.cssText,/white-space:nowrap/);assert.match(value.style.cssText,/overflow-wrap:normal/);assert.match(value.children[0].style.cssText,/clamp\(12px,8cqi,27px\)/);assert.match(value.children[0].style.cssText,/tabular-nums/);assert.equal(value.children[1].textContent,'\u00a0km');}
 const comparison=grid.children[1].children[3];assert.equal(comparison['aria-label'],'Mean diameter comparison');assert.deepEqual(comparison.children.map(x=>x.textContent),['Earth · 12,742\u00a0km','Moon · 3,474.8\u00a0km']);assert.ok(comparison.children.every(x=>/white-space:nowrap/.test(x.style.cssText)));
 assert.deepEqual(links.children.map(x=>x.tag),['a','a']);assert.equal(links.children[0].href,api.SOURCE.horizons);assert.ok(links.children.every(x=>x.rel==='noopener noreferrer'&&x.tabIndex===undefined));
}
const max=table.data.pluto.reduce((i,x,j,a)=>x[1]>a[i][1]?j:i,0);api.render(c,'pluto',new Date(Date.parse('2026-12-26')+max*api.DAY_MS));
const rows=c.children[0].children[0].children;assert.match(rows[2].children[1].children[0].textContent,/^\d,\d{3},\d{3},\d{3}$/);assert.equal(rows[2].children[1].children[1].textContent,'\u00a0km');
console.log('Planetary facts: 8 bodies × 366 UTC daily samples, geometry, source, rendering and stale states verified.');

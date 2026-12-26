const assert=require('node:assert/strict');
const api=require('../planetary-earth-view.js');
const {ephemeris:table,sample,getView,sourceMode,projectAxis,wrap,angularLerp,MODELS}=api;
assert.equal(table.count,745);assert.equal(table.stepHours,1);assert.equal(table.start,'2026-12-26T00:00:00Z');assert.equal(table.end,'2027-01-26T00:00:00Z');
const start=Date.parse(table.start),end=Date.parse(table.end),hour=3600000;
const close=(a,b,tol=.005001)=>assert.ok(Math.abs(a-b)<=tol, a+' ≠ '+b);
assert.equal(Object.keys(table.bodies).length,7);
for(const [id,m] of Object.entries(MODELS)){
 const rec=table.bodies[id];assert.equal(rec.id,m.id);assert.equal(rec.query.status,200);assert.equal(rec.query.signature.source,'NASA/JPL Horizons API');
 const url=new URL(rec.query.url);assert.equal(url.searchParams.get('COMMAND'),"'"+m.id+"'");assert.equal(url.searchParams.get('CENTER'),"'500@399'");assert.equal(url.searchParams.get('QUANTITIES'),"'14,17'");assert.equal(url.searchParams.get('STEP_SIZE'),"'1 h'");
 assert.match(rec.query.metadata.join(' '),/ObsSub-LON.*NP.ang/);
 for(const [stamp,raw] of [[start,rec.query.first],[end,rec.query.last]]){
  const v=sample(id,stamp);assert.equal(v.status,'prediction');assert.equal(v.interpolated,false);close(wrap(v.subEarthLongitudeEast-(rec.direction==='west'?-raw[0]:raw[0])),0);close(v.lat,raw[1]);close(wrap(v.polePA-raw[2]),0);close(v.poleOffsetArcsec,raw[3],.5/rec.offsetScale+.000001);
 }
 for(let i=0;i<744;i++){const a=sample(id,start+i*hour),b=sample(id,start+(i+1)*hour),mid=sample(id,start+(i+.5)*hour);assert.ok(Math.abs(wrap(b.subEarthLongitudeEast-a.subEarthLongitudeEast))<40);assert.ok(Math.abs(mid.lat)<=90);close(wrap(mid.subEarthLongitudeEast-angularLerp(a.subEarthLongitudeEast,b.subEarthLongitudeEast,.5)),0,1e-8);assert.equal(mid.interpolated,true);}
 const source=m.registered[0]||m.partial[0];const view=getView(id,source,start+.5*hour);assert.equal(view.available,true);assert.equal(view.lon===null,!m.registered.length);assert.equal(view.mode,m.registered.length?'registered':'latitude-only');assert.match(view.displayNote,/historical map, not a live image/);assert.equal(view.spinSense,m.sense);const axis=projectAxis(view,100);assert.ok(Math.abs(axis.north.x)<1e-10);assert.ok(axis.north.y<0);close(axis.south.y,-axis.north.y,1e-10);close(Math.abs(axis.spinTangent.x),1,1e-10);const celestial=projectAxis(view,100,{celestialNorthUp:true});close(celestial.north.x,-100*Math.sin(view.polePA*Math.PI/180)*Math.cos(view.lat*Math.PI/180),1e-9);close(celestial.north.y,-100*Math.cos(view.polePA*Math.PI/180)*Math.cos(view.lat*Math.PI/180),1e-9);close(celestial.spinTangent.x*celestial.north.x+celestial.spinTangent.y*celestial.north.y,0,1e-8);
 assert.equal(getView(id,source,start-1).available,false);assert.equal(getView(id,source,end+1).status,'stale');assert.match(getView(id,source,end+1).reason,/no current/);
}
assert.equal(getView('earth','earth',start).available,false);assert.equal(getView('moon','nac-apollo17',start).available,false);assert.match(sourceMode('moon','nac-apollo17').reason,/Switch to a global Moon map/);
assert.equal(getView('moon',{id:'lroc-color',geo:false},start).available,false);
assert.equal(getView('moon','unknown',start).available,false);assert.equal(getView('mars','mola',start).mode,'latitude-only');assert.equal(getView('mars','viking',start).mode,'registered');assert.equal(getView('jupiter','jupiter-cassini-cloud',start).lon,null);
assert.equal(getView('venus','venus-trek-live',start).spinEastSign,-1);
const pluto=getView('pluto','pluto-new-horizons',start);assert.equal(pluto.spinSense,'retrograde');assert.equal(pluto.spinEastSign,1);assert.match(pluto.spinDirectionNote,/IAU Pluto positive rotation pole/);assert.equal(pluto.northVisible,true);
close(angularLerp(179,-179,.5),-180,1e-9);close(angularLerp(-179,179,.5),-180,1e-9);
assert.equal(sample('moon',start,null).status,'unavailable');assert.throws(()=>sample('moon','bad'),/Invalid/);
console.log('Earth-facing geometry: 7 bodies × 745 hourly UTC records, map compatibility, axis, spin, wrap and coverage passed.');

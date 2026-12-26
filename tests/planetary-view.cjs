const assert=require('node:assert/strict'),fs=require('node:fs');
const {pointAt,wrap,bodies,renderMetrics,pinchRatio,nextZoom,sources,tileUrls,bodyInfo}=require('../planetary-view.js');
function near(a,b){assert(Math.abs(a-b)<1e-8)}
for(const [x,y,lon,lat,want] of [[0,0,0,0,[0,0]],[0,0,130,45,[130,45]],[1,0,0,0,[90,0]],[0,1,0,0,[0,90]],[0,0,180,0,[-180,0]]]){const v=pointAt(x,y,lon,lat);near(v[0],want[0]);near(v[1],want[1])}
assert.equal(pointAt(2,0,0,0),null);assert.equal(wrap(361),1);assert.equal(bodies.moon.radius,1737.4);assert.equal(bodies.mars.geo,false);
for(const [w,h,dpr] of [[1536,1152,2],[1180,760,2],[1121,920,2],[390,300,3]]){const m=renderMetrics(w,h,1,false,dpr);assert(Math.abs(m.width/m.height-w/h)<.01);assert(m.radius*2<Math.min(m.width,m.height));assert(renderMetrics(w,h,1.77,false,dpr).radius>m.radius)}
near(nextZoom(1,pinchRatio(100,177)),1.77);assert.equal(nextZoom(1,100),6);
const html=fs.readFileSync('index.html','utf8');for(const m of html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new Function(m[1]);
assert(html.indexOf('id="bodySelector"')<html.indexOf('id="mapPanelToggle"'));assert(html.indexOf('id="aboutPanelToggle"')>html.indexOf('id="weatherPanelToggle"'));assert(html.includes('id="planetaryDialog"'));assert(!html.includes('<dialog id="planetaryDialog"'));assert(html.indexOf('id="planetaryDialog"')<html.indexOf('</main>'));assert(html.includes('id="planetaryPanel"'));assert(html.includes('planetary-0538'));
console.log('PASS planetary projection, body metadata, selector order, dialog isolation, release entry and inline syntax');

assert.equal(sources.moon.length,6);assert.equal(sources.mars.length,3);for(const src of [...sources.moon,...sources.mars]){assert(src.credit&&src.source&&src.note);assert.equal(tileUrls(src).length,src.tiles?8:1)}assert.equal(bodyInfo.mars.rovers.length,6);assert.equal(bodyInfo.mars.rovers.filter(r=>r[2].startsWith('Operating')).length,2);assert(bodyInfo.moon.failures.length>=3&&bodyInfo.mars.failures.length>=3);console.log('PASS source inventory and dated planetary mission metadata');
const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const catalog=require('../planetary-extra-catalog.js');
const all=['mercury','venus','jupiter','saturn','pluto'];
assert.deepEqual(Object.keys(catalog.bodies),all);
const radii=[2439.4,6051.8,69911,58232,1188.3];
for(let i=0;i<all.length;i++){const k=all[i],b=catalog.bodies[k];assert.equal(b.radius,radii[i]);assert.ok(catalog.sources[k].length);assert.ok(b.source.startsWith('https://'));assert.ok(b.credit);assert.ok(b.note);assert.ok(catalog.bodyInfo[k].milestones.length);assert.equal(catalog.bodyInfo[k].rovers.length,0);assert.ok(Array.isArray(catalog.bodyInfo[k].failures));}
assert.equal(catalog.bodies.jupiter.geo,false);assert.equal(catalog.bodies.saturn.geo,false);assert.equal(catalog.bodies.pluto.geo,false);
assert.equal(catalog.bodies.pluto.classification,'Dwarf planet');
assert.match(catalog.bodies.venus.note,/Radar backscatter/);
assert.match(catalog.bodies.saturn.note,/coverage gaps/);
assert.deepEqual(Object.keys(catalog.pending),['uranus','neptune']);
for(const k of ['mercury','venus']){
 const live=catalog.sources[k][0];assert.equal(live.cols,2);assert.equal(live.rows,1);assert.equal(live.tileSize,256);assert.equal(live.tileLevel,0);assert.ok(live.tiles.includes('/0/{y}/{x}.'));assert.equal(live.fallbackUrl,catalog.localPreviews[k]);assert.ok(live.tiles.startsWith('https://trek.nasa.gov/'));
}
let bytes=0;
for(const k of ['mercury','venus','saturn']){
 const meta=catalog.previewManifest[k],file=path.join(__dirname,'..',catalog.localPreviews[k]),data=fs.readFileSync(file);
 assert.equal(data.readUInt32BE(0),0x89504e47);assert.equal(data.readUInt32BE(16),meta.width);assert.equal(data.readUInt32BE(20),meta.height);assert.equal(meta.width,meta.height*2);assert.equal(data.length,meta.size);assert.equal(crypto.createHash('sha256').update(data).digest('hex'),meta.sha256);assert.ok(meta.sources.every(x=>x.url.startsWith('https://')));bytes+=data.length;
}
assert.ok(bytes<1000000);
console.log('Additional planet catalog and exact preview integrity tests passed:',bytes,'bytes');

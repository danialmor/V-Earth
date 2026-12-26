'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {sources,nacHome,nacBounds,inNacBounds,nacTileUrl,nacPlan,wacTileAt,regionalMaxZoom,regionalSource,nominalMeters,renderMetrics}=require('../planetary-view.js');
(async()=>{
 const def=sources.moon.find(x=>x.id==='nac-apollo17');assert(def);assert.match(def.credit,/M129086118/);assert.match(def.note,/no data/);
 assert.equal(sources.moon[0].id,'lroc-color');assert.equal(regionalMaxZoom('nac-apollo17'),12000);assert.equal(regionalMaxZoom('wac-gray'),48);assert.equal(regionalMaxZoom('lroc-color'),6);
 assert(inNacBounds(nacHome.lon,nacHome.lat));assert(!inNacBounds(0,0));assert(!inNacBounds(nacBounds.east+.00001,nacHome.lat));assert(!inNacBounds(nacHome.lon,nacBounds.south-.00001));
 assert.equal(nacTileUrl(wacTileAt(30.7717,20.1908,15)),'https://trek.nasa.gov/tiles/Moon/EQ/M129086118.nd.gcs/1.0.0/default/default028mm/15/12708/38369.png');
 assert(Math.abs(nominalMeters(15)-.6506685)<.00001);
 for(const zoom of [100,1000,6000,12000]){const p=nacPlan(renderMetrics(1024,768,zoom,false,1.5),nacHome.lon,nacHome.lat,zoom);assert(p.tiles.length>0&&p.tiles.length<=12);assert(p.tiles.every(t=>t.kind==='nac'));if(zoom===12000)assert.equal(p.level,15)}
 assert.equal(nacPlan(renderMetrics(1024,768,12000,false,1.5),0,0,12000).tiles.length,0);
 const src=fs.readFileSync(path.join(__dirname,'../planetary-view.js'),'utf8'),fn=src.slice(src.indexOf('async function selectSource('),src.indexOf('function missionRows'));
 let p=[],els={planetaryStatus:{}},draws=[];
 const c={sources:{moon:[{id:'wac-gray',label:'WAC'},def]},bodyKey:'moon',sourceAbort:null,failedSource:null,token:0,texture:'WAC',currentSource:{id:'wac-gray'},chosenByBody:{},ctx:{},canvas:{hidden:false},dlg:{open:true},AbortController,view:{lon:42,lat:-10,zoom:12},savedGlobalView:null,nacHome,regionalSource,regionalMaxZoom,detailWanted:true,stopWacDetail:()=>{},$:id=>els[id],loadTexture:(def,signal)=>new Promise(resolve=>p.push({def,resolve,signal})),showSourceMetadata:()=>{},request:()=>draws.push(c.texture)};
 vm.createContext(c);vm.runInContext(fn,c);let select=c.selectSource(def.id);assert.equal(c.view.lon,nacHome.lon);assert.equal(c.view.zoom,nacHome.zoom);p[0].resolve({data:'transparent no-data field',actual:def,overview:false});await select;assert.equal(c.currentSource.id,def.id);
 c.view.zoom=12000;let retry=c.selectSource(def.id,false,true);assert.equal(c.view.zoom,12000);p[1].resolve({data:'no-data field',actual:def,overview:false});await retry;
 let back=c.selectSource('wac-gray');assert.equal(c.view.lon,42);assert.equal(c.view.lat,-10);assert.equal(c.view.zoom,12);p[2].resolve({data:'WAC real image',actual:{id:'wac-gray'},overview:false});await back;assert.equal(c.currentSource.id,'wac-gray');
 console.log('PASS NAC bounded source, home/restore, retry location, coverage and nominal L15 pixel scale')
})().catch(err=>{console.error(err);process.exitCode=1});

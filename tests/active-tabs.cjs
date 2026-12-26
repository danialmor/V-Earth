'use strict';
const assert=require('node:assert/strict');
const {derive,install}=require('../active-tabs.js');
const fixtures=[
 [{earth:false,mapReady:true,gridVisible:true,visibleGeometry:true,mode:'measure'},[]],
 [{earth:true,mapReady:true,gridVisible:true,mode:'navigate'},['map','grid']],
 [{earth:true,mapReady:true,visibleGeometry:true,mode:'navigate'},['map','tools','layers']],
 [{earth:true,mapReady:true,mode:'measure'},['map','tools']],
 [{earth:true,mapReady:true,mode:'gridX'},['map']],
 [{earth:true,infoVisible:true,obliqueVisible:true,countrySelected:true,weatherVisible:true},['info','oblique','countries','weather']]
];for(const [state,want] of fixtures)assert.deepEqual(Object.keys(derive(state)).filter(k=>derive(state)[k]),want);
function button(key){const attrs=new Map(),classes=new Set(key==='grid'?['active','release-tab-new']:['release-tab-new']);return {textContent:key,dataset:{},classes,getAttribute:k=>attrs.get(k)??null,setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),classList:{toggle:(k,on)=>on?classes.add(k):classes.delete(k)}}}
const buttons=Object.fromEntries(['map','grid','tools','layers','info','oblique','countries','weather','about'].map(k=>[k+'PanelToggle',button(k)]));
const doc={getElementById:id=>buttons[id]||null,createElement:()=>({}),head:{append(){}},addEventListener(){},removeEventListener(){}};
let s={earth:true,mapReady:true,gridVisible:true,visibleGeometry:true,mode:'navigate'};
const controller=install(()=>s,doc);assert(buttons.gridPanelToggle.classes.has('effect-active'));assert(buttons.gridPanelToggle.classes.has('active'));assert(buttons.gridPanelToggle.classes.has('release-tab-new'));
assert(buttons.toolsPanelToggle.classes.has('effect-active'));assert(buttons.layersPanelToggle.classes.has('effect-active'));
s={earth:true,mapReady:true,gridVisible:false,visibleGeometry:false,mode:'navigate'};controller.refresh();
assert(!buttons.gridPanelToggle.classes.has('effect-active'));assert(buttons.gridPanelToggle.classes.has('active'));assert(buttons.gridPanelToggle.classes.has('release-tab-new'));
assert(!buttons.toolsPanelToggle.classes.has('effect-active'));assert(!buttons.layersPanelToggle.classes.has('effect-active'));assert(buttons.mapPanelToggle.classes.has('effect-active'));
s={earth:false,mapReady:true,gridVisible:true,visibleGeometry:true};controller.refresh();assert(!buttons.mapPanelToggle.classes.has('effect-active'));assert.equal(buttons.mapPanelToggle.getAttribute('aria-label'),null);
controller.stop();console.log('PASS: active effects, independent selection and NEW marker, removal and Earth isolation');

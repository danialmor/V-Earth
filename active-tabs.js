/* V-Earth — state-driven, independent active-effect tab decorations. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 else root.VEActiveTabs=api;
})(typeof globalThis==='undefined'?this:globalThis,function(){
 'use strict';
 const keys=['map','grid','tools','layers','info','oblique','countries','weather','about'];
 const labels={map:'Map view active',grid:'Grid effect visible',tools:'Drawing or measure tool active',layers:'Saved geometry visible',info:'Temporary route example visible',oblique:'Oblique view visible',countries:'Country selection retained',weather:'Observation overlay visible'};
 const drawingModes=new Set(['segment','circle','rhumb','measure','editA','editB']);
 function derive(s){
  if(!s.earth)return Object.fromEntries(keys.map(k=>[k,false]));
  const g=!!s.gridVisible,shapes=!!s.visibleGeometry;
  return {map:!!s.mapReady,grid:g||!!s.gridModeActive,tools:shapes||drawingModes.has(s.mode),layers:shapes,info:!!s.infoVisible,oblique:!!s.obliqueVisible,countries:!!s.countrySelected,weather:!!s.weatherVisible,about:false};
 }
 function install(read,doc=document){
  const buttons=new Map(keys.map(k=>[k,doc.getElementById(k+'PanelToggle')]).filter(e=>e[1]));
  const initialLabels=new Map([...buttons].map(([key,b])=>[key,{aria:b.getAttribute('aria-label'),name:(b.getAttribute('aria-label')||b.textContent).trim()}]));
  const style=doc.createElement('style');style.id='active-tab-effects-style';style.textContent=`
:root{--effect-active-color:#46e0c3}
html[data-theme=light]{--effect-active-color:#007f70}
.panel-tabs button.effect-active{position:relative}
.panel-tabs button.effect-active::before{content:'';position:absolute;pointer-events:none}
.panel-tabs button.effect-active:not(.active)::before{inset:3px;border:2px solid var(--effect-active-color);border-radius:5px}
.panel-tabs button.effect-active.active::before{bottom:3px;left:3px;width:7px;height:7px;border-radius:50%;background:var(--effect-active-color);box-shadow:0 0 3px #0007}
#activeTabLegend{color:var(--muted);font-size:11px;line-height:1.4}
`;doc.head.append(style);
  const marker=doc.getElementById('releaseHighlightsPanel');if(marker&&!doc.getElementById('activeTabLegend')){const p=doc.createElement('p');p.id='activeTabLegend';p.textContent='Tab states: filled = open; teal outline/dot = feature still active; amber dot = new control. Active follows current map effects, not viewing history.';marker.before(p)}
  let last=null, scene=null, pending=false, stopped=false;
  function refresh(){
   pending=false;if(stopped)return;let s;
   try{s=read()}catch(e){return}
   if(s.scene!==scene){scene?.postRender?.removeEventListener(refresh);scene=s.scene;scene?.postRender?.addEventListener(refresh)}
   const flags=derive(s);const next=keys.map(k=>flags[k]?'1':'0').join('');if(next===last)return;last=next;
   for(const [k,b] of buttons){const active=flags[k];b.classList.toggle('effect-active',active);b.dataset.effectActive=String(active);const info=initialLabels.get(k);
    if(active)b.setAttribute('aria-label',info.name+' · '+labels[k]);
    else if(info.aria!==null)b.setAttribute('aria-label',info.aria);else b.removeAttribute('aria-label');
   }
  }
  function schedule(){if(stopped||pending)return;pending=true;(typeof requestAnimationFrame==='function'?requestAnimationFrame:setTimeout)(refresh)}
  const events=['click','input','change','pointerup','visibilitychange'];
  for(const name of events)doc.addEventListener(name,schedule,true);
  // Async source changes update these specific DOM outputs; Cesium postRender also
  // handles actual globe changes and picking. No periodic polling.
  let observer=null;if(typeof MutationObserver!=='undefined'){
   observer=new MutationObserver(schedule);
   for(const id of ['loading','hint','gridInfo','screenGrid','layers','infoStatus','obliqueView','obliqueNote','obliqueGridStatus','countryList','countryStatus','countryInfoPane','weatherCaption','weatherStatus','quakeList','mapStatus','mapViewStatus','planetaryView','planetaryModal','planetaryDialog','planetaryCanvas']){
    const n=doc.getElementById(id);if(n)observer.observe(n,{attributes:true,attributeFilter:['hidden','class','aria-hidden','open'],childList:true,characterData:true,subtree:true})
   }
   for(const b of buttons.values())observer.observe(b,{attributes:true,attributeFilter:['aria-expanded']});
  }
  refresh();return {refresh,stop(){stopped=true;observer?.disconnect();scene?.postRender?.removeEventListener(refresh);for(const name of events)doc.removeEventListener(name,schedule,true)}};
 }
 return {derive,install};
});

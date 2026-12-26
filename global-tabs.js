/* Global content tabs are independent overlays; no Earth or planetary state is changed. */
(function(){
'use strict';
const doc=document,$=id=>doc.getElementById(id),nav=$('sideDock').querySelector('.panel-tabs');
const defs={
 universe:{button:$('universePanelToggle'),panel:$('universePanel'),mount:$('universeMount'),viewport:$('globalUniverseViewport')},
 nasaNews:{button:$('nasaNewsPanelToggle'),panel:$('nasaNewsPanel'),mount:$('nasaNewsMount'),viewport:$('globalNewsViewport'),api:'VEarthNasaNews',prefix:'nasaNews',label:'NASA News'},
 spaceNews:{button:$('spaceNewsPanelToggle'),panel:$('spaceNewsPanel'),mount:$('spaceNewsMount'),viewport:$('globalSpaceNewsViewport'),api:'VEarthSpaceNews',prefix:'spaceNews',label:'Space News'}
};
for(const [id,label] of [['esa','ESA'],['roscosmos','Roscosmos'],['cnsa','CNSA'],['isro','ISRO'],['jaxa','JAXA'],['csa','CSA']]){
 const name=id+'News';defs[name]={button:$(name+'PanelToggle'),panel:$(name+'Panel'),mount:$(name+'Mount'),viewport:$(name+'Viewport'),api:'VEarthAgencyNews',prefix:name,label:label+' News',agencyId:id}
}
let current=null,aria=new Map(),opening=false;
function resize(){window.dispatchEvent(new Event('resize'));}
// Do not call Earth showPanel or planet setPlanetPanel when opening/closing global content.
// Underlying aside, active-effect classes, view transforms and Gallery photo remain in place.
function close(){
 if(!current)return false;const name=current,d=defs[name];current=null;
 if(name==='universe')d.instance?.close();else d.instance?.deactivate();
 d.panel.hidden=true;d.viewport.hidden=true;d.button.classList.remove('global-tab-selected');
 for(const [b,value] of aria){if(value===null)b.removeAttribute('aria-expanded');else b.setAttribute('aria-expanded',value)}aria.clear();
 doc.documentElement.classList.remove('global-tab-open');delete doc.documentElement.dataset.globalTab;resize();return true
}
function show(name){
 const d=defs[name];if(!d)return false;if(current===name){close();return true}if(current)close();
 current=name;for(const b of nav.querySelectorAll('button')){aria.set(b,b.getAttribute('aria-expanded'));b.setAttribute('aria-expanded',String(b===d.button))}
 d.button.classList.add('global-tab-selected');d.panel.hidden=false;d.viewport.hidden=false;doc.documentElement.classList.add('global-tab-open');doc.documentElement.dataset.globalTab=name;
 if(name==='universe'){if(!d.instance&&window.VEarthUniverse)d.instance=window.VEarthUniverse.mount({viewport:d.viewport,panel:d.mount,onClose:()=>{if(current==='universe'&&!opening)close()}});
  if(!d.instance)d.mount.textContent='Universe unavailable. Refresh to retry.';else{opening=true;const first=window.VEarthUniverse.catalog()[0]?.id;if(first)d.instance.open(first);opening=false}}
 else{const fallbacks=[d.prefix+'InitialFallback',d.prefix+'ViewportFallback'];try{if(!d.instance&&window[d.api])d.instance=window[d.api].mount({viewport:d.viewport,panel:d.mount,onClose:()=>{},...(d.agencyId?{agencyId:d.agencyId}:{})});
 if(d.instance){d.instance.activate();for(const id of fallbacks)$(id)?.remove()}else{for(const id of fallbacks){const f=$(id);if(f)f.querySelector('p').textContent=d.label+' module unavailable. Refresh the application or open an official source.'}}}
 catch(e){for(const id of fallbacks){const f=$(id);if(f)f.querySelector('p').textContent=d.label+' could not initialize. Refresh the application or open an official source.'}console.warn(d.label+' failed to initialize',e)}}

 resize();return true
}
for(const [name,d] of Object.entries(defs)){d.button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();show(name)});}
nav.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&current&&!Object.values(defs).some(d=>d.button===b))close()},true);
$('bodySelector').addEventListener('change',close,true);$('planetaryBody').addEventListener('change',close,true);
doc.addEventListener('keydown',e=>{if(current&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}},true);
window.VEarthGlobalTabs={show,close,getCurrent:()=>current};
})();
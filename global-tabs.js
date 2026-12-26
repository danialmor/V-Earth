/* Global content tabs are independent overlays; no Earth or planetary state is changed. */
(function(){
'use strict';
const doc=document,$=id=>doc.getElementById(id),nav=$('sideDock').querySelector('.panel-tabs');
const defs={
 universe:{button:$('universePanelToggle'),panel:$('universePanel'),mount:$('universeMount'),viewport:$('globalUniverseViewport'),back:$('universeBack')},
 nasaNews:{button:$('nasaNewsPanelToggle'),panel:$('nasaNewsPanel'),mount:$('nasaNewsMount'),viewport:$('globalNewsViewport'),back:$('nasaNewsBack')}
};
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
 else{try{if(!d.instance&&window.VEarthNasaNews){d.instance=window.VEarthNasaNews.mount({viewport:d.viewport,panel:d.mount,onClose:()=>{}});}if(d.instance){d.instance.activate();$('nasaNewsInitialFallback')?.remove();$('nasaNewsViewportFallback')?.remove()}else{for(const id of ['nasaNewsInitialFallback','nasaNewsViewportFallback']){const f=$(id);if(f)f.querySelector('p').textContent='NASA News module unavailable. Refresh the application or open NASA directly.'}}}catch(e){for(const id of ['nasaNewsInitialFallback','nasaNewsViewportFallback']){const f=$(id);if(f)f.querySelector('p').textContent='NASA News could not initialize. Refresh the application or open NASA directly.'}console.warn('NASA News failed to initialize',e)}}
 resize();return true
}
for(const [name,d] of Object.entries(defs)){d.button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();show(name)});d.back.addEventListener('click',close);}
nav.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&current&&!Object.values(defs).some(d=>d.button===b))close()},true);
$('bodySelector').addEventListener('change',close,true);$('planetaryBody').addEventListener('change',close,true);
$('nasaNewsViewportBack')?.addEventListener('click',close);
window.VEarthGlobalTabs={show,close,getCurrent:()=>current};
})();
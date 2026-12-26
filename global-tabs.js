/* Independent content panes and grouped News sources; preserve the underlying globe. */
(function(){
'use strict';
const doc=document,$=id=>doc.getElementById(id),nav=$('sideDock').querySelector('.panel-tabs'),newsPanel=$('newsPanel'),newsButton=$('newsPanelToggle'),bodySelector=$('bodySelector');
const defs={
 bodies:{button:$('bodiesPanelToggle'),panel:$('bodiesPanel')},
 universe:{button:$('universePanelToggle'),panel:$('universePanel'),mount:$('universeMount'),viewport:$('globalUniverseViewport')},
 nasaNews:{button:newsButton,sourceButton:$('nasaNewsPanelToggle'),panel:$('nasaNewsPanel'),mount:$('nasaNewsMount'),viewport:$('globalNewsViewport'),api:'VEarthNasaNews',prefix:'nasaNews',label:'NASA News'},
 spaceNews:{button:newsButton,sourceButton:$('spaceNewsPanelToggle'),panel:$('spaceNewsPanel'),mount:$('spaceNewsMount'),viewport:$('globalSpaceNewsViewport'),api:'VEarthSpaceNews',prefix:'spaceNews',label:'Space News'}
};
for(const [id,label] of [['esa','ESA'],['roscosmos','Roscosmos'],['cnsa','CNSA'],['isro','ISRO'],['jaxa','JAXA'],['csa','CSA']]){
 const name=id+'News';defs[name]={button:newsButton,sourceButton:$(name+'PanelToggle'),panel:$(name+'Panel'),mount:$(name+'Mount'),viewport:$(name+'Viewport'),api:'VEarthAgencyNews',prefix:name,label:label+' News',agencyId:id}
}
const isNews=name=>!!defs[name]?.sourceButton;
let current=null,lastNews='nasaNews',aria=new Map(),opening=false;
function resize(){window.dispatchEvent(new Event('resize'))}
function syncBodies(){
 const key=bodySelector.value||'earth',choice=doc.querySelector('#bodyChoices button[data-body="'+key+'"]'),name=choice?.querySelector('strong')?.textContent||'Earth',button=defs.bodies.button;
 for(const b of doc.querySelectorAll('#bodyChoices button'))b.setAttribute('aria-pressed',String(b===choice));
 $('selectedBodyStatus').textContent='Selected: '+name;$('bodyFactsHeading').textContent=name+' · body facts';const host=$('selectedBodyFacts');if(host)window.VEarthPlanetaryFacts?.render(host,key);window.VertexPlanetary?.refreshEarthViewControls?.();
 button.classList.add('effect-active');button.dataset.effectActive='true';button.setAttribute('aria-label','Bodies · selected '+name);
}
function setSources(name){for(const [key,d] of Object.entries(defs))if(d.sourceButton){const selected=key===name;d.sourceButton.setAttribute('aria-pressed',String(selected));d.sourceButton.setAttribute('aria-expanded',String(selected));d.sourceButton.classList.toggle('global-tab-selected',selected)}}
function hideCurrent(){
 if(!current)return;const name=current,d=defs[name];current=null;
 if(name==='universe')d.instance?.close();else if(isNews(name))d.instance?.deactivate();
 d.panel.hidden=true;if(d.viewport)d.viewport.hidden=true;d.button.classList.remove('global-tab-selected');
 if(isNews(name)){newsPanel.hidden=true;setSources(null)}
}
function close(){
 if(!current)return false;hideCurrent();
 for(const [b,value] of aria){if(value===null)b.removeAttribute('aria-expanded');else b.setAttribute('aria-expanded',value)}aria.clear();
 doc.documentElement.classList.remove('global-tab-open');delete doc.documentElement.dataset.globalTab;resize();return true
}
function show(request,toggle=true){
 if(request==='news'){if(isNews(current)){close();return true}request=lastNews}
 const name=request,d=defs[name];if(!d)return false;
 if(current===name){if(toggle&&!isNews(name))close();return true}
 const changingNews=isNews(current)&&isNews(name);
 if(changingNews)hideCurrent();else if(current)close();
 current=name;if(!changingNews)for(const b of nav.querySelectorAll('button'))aria.set(b,b.getAttribute('aria-expanded'));
 for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-expanded',String(b===d.button));
 d.button.classList.add('global-tab-selected');d.panel.hidden=false;if(d.viewport)d.viewport.hidden=false;
 doc.documentElement.classList.add('global-tab-open');doc.documentElement.dataset.globalTab=isNews(name)?'news':name;
 if(name==='bodies')syncBodies();
 else if(name==='universe'){if(!d.instance&&window.VEarthUniverse)d.instance=window.VEarthUniverse.mount({viewport:d.viewport,panel:d.mount,onClose:()=>{if(current==='universe'&&!opening)close()}});
  if(!d.instance)d.mount.textContent='Universe unavailable. Refresh to retry.';else{opening=true;const first=window.VEarthUniverse.catalog()[0]?.id;if(first)d.instance.open(first);opening=false}}
 else{lastNews=name;newsPanel.hidden=false;setSources(name);
  const fallbacks=[d.prefix+'InitialFallback',d.prefix+'ViewportFallback'];try{if(!d.instance&&window[d.api])d.instance=window[d.api].mount({viewport:d.viewport,panel:d.mount,onClose:()=>{},...(d.agencyId?{agencyId:d.agencyId}:{})});
  if(d.instance){d.instance.activate();for(const id of fallbacks)$(id)?.remove()}else{for(const id of fallbacks){const f=$(id);if(f)f.querySelector('p').textContent=d.label+' module unavailable. Refresh or open the official source.'}}}
  catch(e){for(const id of fallbacks){const f=$(id);if(f)f.querySelector('p').textContent=d.label+' could not initialize. Refresh or open the official source.'}console.warn(d.label+' failed to initialize',e)}}
 if(!changingNews)resize();return true
}
for(const name of ['bodies','universe'])defs[name].button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();show(name)});
newsButton.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();show('news')});
for(const [name,d] of Object.entries(defs))if(d.sourceButton)d.sourceButton.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();show(name,false)});
for(const b of doc.querySelectorAll('#bodyChoices button'))b.addEventListener('click',()=>{const key=b.dataset.body;if(key===bodySelector.value){syncBodies();return}
 close();bodySelector.value=key;bodySelector.dispatchEvent(new Event('change',{bubbles:true}));show('bodies',false);b.focus()});
nav.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&current&&!Object.values(defs).some(d=>d.button===b)){const alreadyOpen=aria.get(b)==='true';close();if(alreadyOpen){e.preventDefault();e.stopImmediatePropagation()}}},true);
bodySelector.addEventListener('change',close,true);bodySelector.addEventListener('change',syncBodies);
$('planetaryBody').addEventListener('change',close,true);
doc.addEventListener('keydown',e=>{if(current&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}},true);
window.VEarthGlobalTabs={show,close,getCurrent:()=>current,syncBodies,getNewsSource:()=>lastNews};
syncBodies();
})();
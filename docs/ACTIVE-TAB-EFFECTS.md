# Active-effect tab indicators

Integration with planetary branch: insert the following before `<script src="planetary-view.js?v=0.5.38"></script>` in index.html (after the main inline script). Add this release highlight after the existing 0.5.38 entry: `{id:'active-tabs-0538',version:'0.5.38',tab:'about',selector:'#activeTabLegend',label:'Active-effect tab indicators',mode:'tab'}` (note: the legend is inserted after prior highlight initialization, so use `selector:'#aboutPanel'` if desired for the highlight, or add legend static before release initialization). In About's changelog append the behavior to 0.5.38.

```html
<!-- Include after inline Earth script, before planetary-view script, or load active-tabs.js before inline Earth script and call VEActiveTabs.install at its end. -->
<script src="active-tabs.js?v=0.5.38"></script><script>
VEActiveTabs.install(()=>{
 const earth=($('bodySelector')?.value||'earth')==='earth'&&!$('planetaryDialog')?.open;
 const oblique=!$('obliqueView').hidden;
 const obliqueReady=oblique&&obliqueFrameState?.generation===obliqueGeneration;
 const saved=shapes.some(x=>x.visible);
 const routeSaved=obliqueReady&&shapes.some(x=>x.id===$('obliqueRoute').value&&x.kind==='segment');
 const visibleGeometry=oblique?obliqueReady&&(routeSaved||($('obliqueLayers').checked&&saved)):!!viewer&&saved;
 const gridNormal=grid.visible&&(screenMode()?(!$('screenGrid').hidden&&$('screenSvg').childElementCount>0):!!gridSource&&gridSource.show&&gridSource.entities.values.length>0);
 const gridInherited=obliqueReady&&$('obliqueGridType').value==='current'&&effectiveObliqueGrid('current',grid)!=='none';
 return {earth,scene:viewer?.scene,mapReady:!!viewer&&baseMapReady&&!oblique,gridVisible:oblique?gridInherited:gridNormal,visibleGeometry,mode:oblique?'navigate':mode,infoVisible:!oblique&&!!infoSource&&infoSource.show&&infoSource.entities.values.length>0,obliqueVisible:oblique,countrySelected:!!countrySelected,weatherVisible:!oblique&&((!!weatherLayer&&weatherLayer.show!==false&&weatherLayer.alpha>0)||(!!quakeSource&&quakeSource.show!==false&&quakeSource.entities.values.length>0))};
});
</script>
```

This is not a new selected state: open panel's existing class active and amber release marker remain untouched; only effect-active adds a teal inner border on a closed tab, a dot if open, and an accessible label. Derived state clears when effect is removed; Earth effects hidden on planetary modal. No storage. Map uses normal loaded globe/flat view, Oblique overrides it; Grid indicates normal geometry or inherited current Grid in Oblique; Tools indicates active drawing mode or visible geometry, Layers visible saved geometry; Info indicates actual temporary route; Countries retained selection, not boundary shading; Weather existing observation layer/earthquake markers. Existing behavior unchanged. Event and targeted mutation observation plus Cesium on-demand postRender, no interval polling.

Run `node tests/active-tabs.cjs`. Real WebGL/iPad acceptance remains untested by these synthetic fixture tests.

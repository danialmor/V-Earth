/* V-Earth Country Comparison — standalone, no persistence. */
(function(global){
'use strict';
const WDI='https://api.worldbank.org/v2/country/all/indicator/';
const groups={
 Economy:[['NY.GDP.MKTP.CD','GDP (current US$)','usd'],['NY.GDP.PCAP.CD','GDP per capita (current US$)','usd'],['NY.GDP.MKTP.KD.ZG','Real GDP growth (annual %)','percent']],
 Population:[['SP.POP.TOTL','Total population','number'],['EN.POP.DNST','Population density (people per km² of land)','number'],['SP.POP.GROW','Population growth (annual %)','percent']],
 Area:[['AG.SRF.TOTL.K2','Surface area (km²)','area'],['AG.LND.TOTL.K2','Land area (km²)','area']],
 'Natural resources':[['NY.GDP.TOTL.RT.ZS','Total natural resource rents (% of GDP)','percent'],['NY.GDP.MINR.RT.ZS','Mineral rents (% of GDP)','percent'],['NY.GDP.PETR.RT.ZS','Oil rents (% of GDP)','percent'],['NY.GDP.NGAS.RT.ZS','Natural gas rents (% of GDP)','percent'],['NY.GDP.COAL.RT.ZS','Coal rents (% of GDP)','percent'],['NY.GDP.FRST.RT.ZS','Forest rents (% of GDP)','percent']],
 Biodiversity:[['gbif:1','Animal occurrence records','number'],['gbif:6','Plant occurrence records','number']]
};
const mounts=new WeakMap();
const finite=v=>typeof v==='number'&&Number.isFinite(v);
function rank(countries,values){
 const rows=countries.map(c=>({code:c.code,name:c.name,value:values.has(c.code)?values.get(c.code):null})).sort((a,b)=>(finite(b.value)?1:0)-(finite(a.value)?1:0)||(finite(a.value)&&finite(b.value)?b.value-a.value:0)||a.name.localeCompare(b.name));
 let previous=null,r=0,n=0;
 for(const row of rows){if(!finite(row.value)){row.rank=null;continue}n++;if(previous!==row.value)r=n;row.rank=r;previous=row.value;}
 return rows;
}
function wdiValues(payload,countries,year){
 if(!Array.isArray(payload)||!Array.isArray(payload[1]))throw Error('World Bank did not return a valid dataset.');
 const meta=payload[0]||{};
 if(Number(meta.pages)>1)throw Error('World Bank returned an incomplete page.');
 const allowed=new Set(countries.map(c=>c.code)),out=new Map();
 for(const x of payload[1]){const code=x.country&&String(x.country.id).toUpperCase();if(allowed.has(code)&&String(x.date)===String(year)&&finite(x.value)){if(out.has(code)&&out.get(code)!==x.value)throw Error('Conflicting data for '+code);out.set(code,x.value);}}
 return out;
}
function gbifValues(payload,countries){
 if(!payload||!Array.isArray(payload.facets))throw Error('GBIF did not return country counts.');
 const facet=payload.facets.find(f=>String(f.field).toUpperCase()==='COUNTRY');
 if(!facet||!Array.isArray(facet.counts))throw Error('GBIF country facet is missing.');
 const allowed=new Set(countries.map(c=>c.code)),out=new Map();
 for(const x of facet.counts){const code=String(x.name).toUpperCase();if(allowed.has(code)&&finite(x.count)&&x.count>=0)out.set(code,x.count);}
 return out;
}
function format(value,unit){
 if(!finite(value))return 'Not available';
 if(unit==='usd')return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(value);
 if(unit==='percent')return value.toLocaleString('en-US',{maximumFractionDigits:3})+'%';
 return value.toLocaleString('en-US',{maximumFractionDigits:2})+(unit==='area'?' km²':'');
}
function element(tag,attributes,txt){
 const el=document.createElement(tag);for(const [k,v] of Object.entries(attributes||{})){if(k==='class')el.className=v;else el.setAttribute(k,v);}
 if(txt!==undefined)el.textContent=txt;return el;
}
function option(v,t){return element('option',{value:v},t);}
function mount(root,opts){
 opts=opts||{};if(!root||typeof root.replaceChildren!=='function')throw Error('Comparison requires a mount element.');
 if(mounts.has(root))mounts.get(root)();
 const countries=[...new Map((opts.countries||[]).filter(c=>c&&/^[A-Z]{2}$/.test(c.code)&&c.name).map(c=>[c.code,c])).values()].sort((a,b)=>a.name.localeCompare(b.name));
 if(!countries.length)throw Error('Country directory unavailable.');
 const fetchJSON=opts.fetchJSON||async function(url){const res=await fetch(url);if(!res.ok)throw Error('HTTP '+res.status);return res.json()};
 const scope=element('section',{class:'ec-view','aria-label':'Country comparison'});
 const style=element('style',{},'.ec-view{box-sizing:border-box;width:100%;height:100%;min-height:0;overflow:auto;padding:16px;display:block;color:inherit;font:inherit}.ec-view *{box-sizing:border-box}.ec-view h2,.ec-view h3{margin:0 0 8px;font-size:1.04em}.ec-view p{margin:8px 0;line-height:1.45}.ec-view .ec-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ec-view .ec-field{min-width:0;display:grid;gap:4px}.ec-view label{font-size:.82em;opacity:.85}.ec-view select,.ec-view input,.ec-view button{font:inherit;color:inherit;background:var(--panel,#15212d);border:1px solid #8796a650;padding:8px;min-height:40px;border-radius:6px;max-width:100%;width:100%;text-overflow:ellipsis}.ec-view select option{background:#15212d;color:#eef6ff}.ec-view .ec-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.ec-view .ec-card{padding:10px;border:1px solid #8796a650;border-radius:7px;min-width:0;overflow-wrap:anywhere}.ec-view .ec-value{font-size:clamp(16px,2.4vw,25px);font-weight:bold}.ec-view .ec-dim{font-size:.8em;opacity:.75}.ec-view .ec-table-wrap{overflow:auto;max-height:52vh;border:1px solid #8796a650;border-radius:6px;margin-top:8px}.ec-view table{border-collapse:collapse;width:100%;text-align:left;font-size:.92em}.ec-view th,.ec-view td{padding:9px 10px;border-bottom:1px solid #8796a633;white-space:nowrap}.ec-view th{position:sticky;top:0;background:#15212d;color:#eef6ff;z-index:1}.ec-view tr[data-chosen="yes"]{background:#01a2c926}.ec-view a{color:inherit;text-decoration:underline;text-underline-offset:2px}.ec-view .ec-actions{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end;margin-top:10px}.ec-view .ec-actions button{width:auto}.ec-view [hidden]{display:none!important}@media(max-width:560px){.ec-view{padding:9px}.ec-view .ec-grid{grid-template-columns:1fr}.ec-view .ec-pair{grid-template-columns:1fr}.ec-view .ec-table-wrap{max-height:48vh}}');
 scope.append(style,element('h2',{},'Country Comparison'),element('p',{class:'ec-dim'},'Compare two countries and see their worldwide ranking for the same indicator and reference year. No combined score.'));
 const fields=element('div',{class:'ec-grid'});
 function field(title,el){const f=element('label',{class:'ec-field'},title);f.append(el);fields.append(f);return el;}
 const a=field('Country A',element('select',{'aria-label':'Country A'})),b=field('Country B',element('select',{'aria-label':'Country B'}));
 for(const c of countries){a.append(option(c.code,c.name));b.append(option(c.code,c.name));}
 a.value=countries.some(c=>c.code==='IR')?'IR':countries[0].code;
 b.value=countries.some(c=>c.code==='US')?'US':countries[Math.min(1,countries.length-1)].code;
 const category=field('Category',element('select',{'aria-label':'Comparison category'}));
 for(const k of Object.keys(groups))category.append(option(k,k));
 const metric=field('Indicator',element('select',{'aria-label':'Comparison indicator'}));
 const year=field('Reference year',element('select',{'aria-label':'Reference year'}));
 const latest=new Date().getUTCFullYear()-1;for(let y=latest;y>=1990;y--)year.append(option(String(y),String(y)));year.value=String(latest);
 const yearField=year.parentElement;
 scope.append(fields);
 const actions=element('div',{class:'ec-actions'}),filter=element('input',{type:'search',placeholder:'Find a country in ranking','aria-label':'Filter ranking'}),refresh=element('button',{type:'button'},'Refresh');actions.append(filter,refresh);scope.append(actions);
 const status=element('p',{role:'status','aria-live':'polite',class:'ec-dim'}),source=element('p',{class:'ec-dim'}),note=element('p',{class:'ec-dim'}),pair=element('div',{class:'ec-pair'}),tableWrap=element('div',{class:'ec-table-wrap'}),table=element('table',{'aria-label':'Country ranking'}),thead=element('thead'),headRow=element('tr'),tbody=element('tbody');
 for(const name of ['Rank','Country','Value'])headRow.append(element('th',{scope:'col'},name));
 thead.append(headRow);table.append(thead,tbody);tableWrap.append(table);scope.append(status,source,note,pair,tableWrap);
 root.replaceChildren(scope);
 let dead=false,generation=0,rows=null,currentMetric=null,loadedStamp='';
 function selected(){return groups[category.value].find(m=>m[0]===metric.value)||groups[category.value][0]}
 function link(text,url){return element('a',{href:url,target:'_blank',rel:'noopener noreferrer'},text)}
 function explain(m){
 source.replaceChildren();note.replaceChildren();
 if(m[0].startsWith('gbif:')){
 source.append('Source: ',link('GBIF occurrence API','https://techdocs.gbif.org/en/openapi/v1/occurrence'),'. Latest indexed records, retrieved '+(loadedStamp||'when available')+'.');
 note.textContent='Counts are published occurrence records by country, not unique species, species richness, animal population, or plant abundance. Survey and reporting coverage vary widely. A missing country facet is unranked, not zero. No annual filter is applied.';
 }else{
 source.append('Source: ',link('World Bank WDI indicator '+m[0],'https://data.worldbank.org/indicator/'+m[0]),'. Reference year '+year.value+'.');
 note.textContent='Ranking is highest to lowest, with equal values tied. Only reported values in the selected year are eligible; missing countries are unranked. No substitution from earlier years.';
 if(category.value==='Natural resources'){note.append(' Rents are economic surplus from extraction or forest resources relative to GDP, not tonnes of ore, processed metal or alloy output, or geological reserves. For commodity-specific production and reserve data see ',link('USGS Mineral Commodity Summaries 2026','https://pubs.usgs.gov/publication/mcs2026'),'.');}
 }
 }
 function render(){
 tbody.replaceChildren();pair.replaceChildren();if(!rows)return;
 const m=currentMetric,known=rows.filter(r=>r.rank!==null).length;
 for(const [title,code] of [['Country A',a.value],['Country B',b.value]]){
 const row=rows.find(x=>x.code===code),card=element('article',{class:'ec-card'});card.append(element('div',{class:'ec-dim'},title),element('h3',{},row?row.name:'—'),element('div',{class:'ec-value'},format(row&&row.value,m[2])),element('p',{class:'ec-dim'},row&&row.rank!==null?'Rank '+row.rank+' of '+known+' reporting countries':'Unranked'));pair.append(card);
 }
 const query=filter.value.trim().toLowerCase(),frag=document.createDocumentFragment();for(const r of rows){if(query&&!r.name.toLowerCase().includes(query)&&r.code.toLowerCase()!==query)continue;const tr=element('tr',{'data-chosen':r.code===a.value||r.code===b.value?'yes':'no'});tr.append(element('td',{},r.rank===null?'—':String(r.rank)),element('td',{},r.name),element('td',{},format(r.value,m[2])));frag.append(tr);}
 tbody.append(frag);status.textContent=known+' of '+countries.length+' countries have ranked data; '+(countries.length-known)+' unranked.';
 }
 async function load(){
 const token=++generation,m=selected();currentMetric=m;loadedStamp='';rows=null;pair.replaceChildren();tbody.replaceChildren();status.textContent='Loading '+m[1]+'…';refresh.disabled=true;const gbif=m[0].startsWith('gbif:');yearField.hidden=gbif;explain(m);
 try{
 const y=year.value,url=gbif?'https://api.gbif.org/v1/occurrence/search?limit=0&facet=country&facetLimit=300&taxonKey='+m[0].slice(5):WDI+m[0]+'?date='+encodeURIComponent(y)+'&format=json&per_page=400';
 const payload=await fetchJSON(url);if(dead||token!==generation)return;
 const values=gbif?gbifValues(payload,countries):wdiValues(payload,countries,y);
 loadedStamp=new Date().toISOString().slice(0,10);rows=rank(countries,values);explain(m);render();
 }catch(e){if(!dead&&token===generation)status.textContent='Data unavailable. Retry with Refresh. '+(e&&e.message?e.message:'');}finally{if(!dead&&token===generation)refresh.disabled=false;}
 }
 function switchCategory(){metric.replaceChildren();for(const m of groups[category.value])metric.append(option(m[0],m[1]));load()}
 category.addEventListener('change',switchCategory);metric.addEventListener('change',load);year.addEventListener('change',load);refresh.addEventListener('click',load);a.addEventListener('change',render);b.addEventListener('change',render);filter.addEventListener('input',render);
 function cleanup(){if(dead)return;dead=true;++generation;if(mounts.get(root)===cleanup){mounts.delete(root);scope.remove();}}
 mounts.set(root,cleanup);switchCategory();return cleanup;
}
global.EarthCompare={mount,unmount(root){const fn=mounts.get(root);if(fn)fn()},_test:{rank,wdiValues,gbifValues,groups}};
})(typeof window!=='undefined'?window:globalThis);
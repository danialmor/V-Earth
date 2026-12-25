/* V-Earth Country Comparison — standalone, no persistence. */
(function(global){
'use strict';
const WDI='https://api.worldbank.org/v2/country/all/indicator/';
const groups={
 Economy:[['NY.GDP.MKTP.CD','GDP (current US$)','usd'],['NY.GDP.PCAP.CD','GDP per capita (current US$)','usd'],['NY.GDP.MKTP.KD.ZG','Real GDP growth (annual %)','percent']],
 Population:[['SP.POP.TOTL','Total population','number'],['EN.POP.DNST','Population density (people per km² of land)','number'],['SP.POP.GROW','Population growth (annual %)','percent']],
 Area:[['AG.SRF.TOTL.K2','Surface area (km²)','area'],['AG.LND.TOTL.K2','Land area (km²)','area']],
 'Natural resources':[['NY.GDP.TOTL.RT.ZS','Total natural resource rents (% of GDP)','percent'],['NY.GDP.MINR.RT.ZS','Mineral rents (% of GDP)','percent'],['NY.GDP.PETR.RT.ZS','Oil rents (% of GDP)','percent'],['NY.GDP.NGAS.RT.ZS','Natural gas rents (% of GDP)','percent'],['NY.GDP.COAL.RT.ZS','Coal rents (% of GDP)','percent'],['NY.GDP.FRST.RT.ZS','Forest rents (% of GDP)','percent']],
 Biodiversity:[['gbif:1','Animal occurrence records','number'],['gbif:6','Plant occurrence records','number'],['EN.BIR.THRD.NO','Threatened bird species','number'],['EN.MAM.THRD.NO','Threatened mammal species','number'],['EN.HPT.THRD.NO','Threatened higher plant species','number'],['EN.FSH.THRD.NO','Threatened fish species','number']]
};
const USGS_CSV='https://www.sciencebase.gov/catalog/file/get/69837e43b66b01367d7ec7c7?f=__disk__d3%2Fac%2F84%2Fd3ac8466552946c5e8caa2c2c6338d9e1aff655d';
const USGS_METRICS={"copper":["Copper","Mine production","thousand metric tons","Copper mine production · thousand t copper content"],"copperRefined":["Copper","Refinery production","thousand metric tons","Copper refinery production · thousand t"],"gold":["Gold","Mine production","metric tons","Gold mine production · t gold content"],"cobalt":["Cobalt","Mine production","metric tons","Cobalt mine production · t cobalt content"],"lithium":["Lithium","Mine production","metric tons","Lithium mine production · t lithium content"],"iron":["Iron Ore","Mine production: Usable ore","thousand metric tons","Iron ore mine production · thousand t usable ore"],"ironContent":["Iron Ore","Mine production: Iron content","thousand metric tons","Iron ore mine production · thousand t iron content"],"nickel":["Nickel","Mine production","metric tons","Nickel mine production · t nickel content"],"ferrosilicon":["Silicon","Ferrosilicon","thousand metric tons","Ferrosilicon alloy · thousand t silicon content"],"silicon":["Silicon","Silicon metal","thousand metric tons","Silicon metal · thousand t silicon content"]};
groups['Mineral production']=Object.entries(USGS_METRICS).map(([k,v])=>['usgs:'+k,v[3],'number']);
function csvRows(text){let rows=[],row=[],field='',quoted=false;for(let i=0;i<text.length;i++){let c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(!quoted&&c===','){row.push(field);field=''}else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);if(row.some(Boolean))rows.push(row);row=[];field=''}else field+=c}if(field||row.length){row.push(field);rows.push(row)}if(quoted)throw Error('Incomplete source CSV');return rows}
function usgsValues(text,countries,id){const [commodity,detail,unit]=USGS_METRICS[id],rows=csvRows(text);const headers=rows.shift().map(x=>x.replace(/^\uFEFF/,''));const col=n=>{const i=headers.indexOf(n);if(i<0)throw Error('USGS column missing: '+n);return i};const c=col('Commodity'),sec=col('Section'),co=col('Country'),st=col('Statistics'),de=col('Statistics_detail'),un=col('Unit'),yr=col('Year'),val=col('Value');const norm=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();const names=new Map(countries.map(x=>[norm(x.name),x.code]));for(const [k,v] of Object.entries({'congo (kinshasa)':'CD','russia':'RU','turkey':'TR','korea, republic of':'KR','united states':'US','iran':'IR','cuba':'CU'}))names.set(k,v);const allowed=new Set(countries.map(x=>x.code));const out=new Map();for(const r of rows){if(r[c]!==commodity||!String(r[sec]).startsWith('World')||r[st]!=='Production'||r[de]!==detail||r[un]!==unit||r[yr]!=='2025')continue;const code=names.get(norm(r[co]));if(!allowed.has(code))continue;const raw=String(r[val]).trim().replace(/,/g,'');if(!/^\d+(?:\.\d+)?$/.test(raw))continue;const n=Number(raw);if(!Number.isFinite(n))continue;if(out.has(code)&&out.get(code)!==n)throw Error('Conflicting USGS entries for '+code);out.set(code,n)}if(!out.size)throw Error('No matching USGS production records.');return out}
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
 for(const x of payload[1]){const code=x.country&&String(x.country.id).toUpperCase();if(allowed.has(code)&&String(x.date)===String(year)&&finite(x.value)&&x.obs_status!=='F'){if(out.has(code)&&out.get(code)!==x.value)throw Error('Conflicting data for '+code);out.set(code,x.value);}}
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
 const style=element('style',{},'.ec-view{box-sizing:border-box;width:100%;height:100%;min-height:0;overflow:auto;padding:16px;display:block;color:inherit;font:inherit}.ec-view *{box-sizing:border-box}.ec-view h2,.ec-view h3{margin:0 0 8px;font-size:1.04em}.ec-view p{margin:8px 0;line-height:1.45}.ec-view .ec-tabs{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0}.ec-view .ec-tabs button{width:auto;flex:1 1 125px}.ec-view .ec-tabs button[aria-pressed=true]{background:var(--accent,#5de9c6);color:#08241f;font-weight:700}.ec-view .ec-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.ec-view .ec-field{min-width:0;display:grid;gap:4px}.ec-view label{font-size:.82em;opacity:.85}.ec-view select,.ec-view input,.ec-view button{font:inherit;color:inherit;background:var(--panel,#15212d);border:1px solid #8796a650;padding:8px;min-height:44px;border-radius:6px;max-width:100%;width:100%;text-overflow:ellipsis}.ec-view select option{background:#15212d;color:#eef6ff}.ec-view .ec-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.ec-view .ec-card{padding:10px;border:1px solid #8796a650;border-radius:7px;min-width:0;overflow-wrap:anywhere}.ec-view .ec-value{font-size:clamp(16px,2.4vw,25px);font-weight:bold}.ec-view .ec-dim{font-size:.8em;opacity:.75}.ec-view .ec-table-wrap{overflow:auto;max-height:52vh;border:1px solid #8796a650;border-radius:6px;margin-top:8px}.ec-view table{border-collapse:collapse;width:100%;text-align:left;font-size:.92em}.ec-view th,.ec-view td{padding:9px 10px;border-bottom:1px solid #8796a633;white-space:nowrap}.ec-view th{position:sticky;top:0;background:#15212d;color:#eef6ff;z-index:1}.ec-view tr[data-chosen="yes"]{background:#01a2c926}.ec-view a{color:inherit;text-decoration:underline;text-underline-offset:2px}.ec-view .ec-actions{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end;margin-top:10px}.ec-view .ec-actions button{width:auto}.ec-view [hidden]{display:none!important}@media(max-width:560px){.ec-view{padding:9px}.ec-view .ec-grid{grid-template-columns:1fr}.ec-view .ec-pair{grid-template-columns:1fr}.ec-view .ec-table-wrap{max-height:48vh}}');
 scope.append(style,element('h2',{},'Country Comparison'),element('p',{class:'ec-dim'},'Compare two countries and see their worldwide ranking for the same indicator and reference year. No combined score.'));
 const fields=element('div',{class:'ec-grid'});
 function field(title,el){const f=element('label',{class:'ec-field'},title);f.append(el);fields.append(f);return el;}
 const a=field('Country A',element('select',{'aria-label':'Country A'})),b=field('Country B',element('select',{'aria-label':'Country B'}));
 for(const c of countries){a.append(option(c.code,c.name));b.append(option(c.code,c.name));}
 a.value=countries.some(c=>c.code==='IR')?'IR':countries[0].code;
 b.value=countries.some(c=>c.code==='US')?'US':countries[Math.min(1,countries.length-1)].code;
 const category=field('Category',element('select',{'aria-label':'Comparison category'}));
 for(const k of Object.keys(groups))category.append(option(k,k));category.parentElement.hidden=true;const categoryTabs=element('nav',{class:'ec-tabs','aria-label':'Ranking categories'});for(const k of Object.keys(groups)){const button=element('button',{type:'button','data-cat':k,'aria-pressed':String(k==='Economy')},k);button.addEventListener('click',()=>{category.value=k;switchCategory()});categoryTabs.append(button)}scope.append(categoryTabs);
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
 let dead=false,generation=0,rows=null,currentMetric=null,loadedStamp='',usgsPromise=null;
 async function usgsText(){if(usgsPromise)return usgsPromise;usgsPromise=(async()=>{const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),30000);try{const r=await fetch(USGS_CSV,{signal:ac.signal,credentials:'omit',cache:'no-store'});if(!r.ok)throw Error('USGS HTTP '+r.status);return new TextDecoder('windows-1252').decode(await r.arrayBuffer())}finally{clearTimeout(timer)}})().catch(e=>{usgsPromise=null;throw e});return usgsPromise}
 function selected(){return groups[category.value].find(m=>m[0]===metric.value)||groups[category.value][0]}
 function link(text,url){return element('a',{href:url,target:'_blank',rel:'noopener noreferrer'},text)}
 function explain(m){
 source.replaceChildren();note.replaceChildren();
 if(m[0].startsWith('usgs:')){source.append('Source: ',link('USGS Mineral Commodity Summaries 2026','https://www.usgs.gov/data/mineral-commodity-summaries-2026-data-release'),'. Calendar year 2025 estimated; retrieved '+(loadedStamp||'when available')+'.');note.textContent='Ranks named sovereign countries with numeric production only, in the stated units. Withheld values, dashes, unnamed countries, territories and world totals are unranked. Mine production, refinery output and ferrosilicon alloy silicon content are separate measures, not reserves or gross alloy weight.';}else if(m[0].startsWith('gbif:')){
 source.append('Source: ',link('GBIF occurrence API','https://techdocs.gbif.org/en/openapi/v1/occurrence'),'. Latest indexed records, retrieved '+(loadedStamp||'when available')+'.');
 note.textContent='Counts are openly licensed occurrence records by country, not unique species, species richness, animal population, or plant abundance. Survey and reporting coverage vary widely. A missing country facet is unranked, not zero. No annual filter is applied.';
 }else{
 source.append('Source: ',link('World Bank WDI indicator '+m[0],'https://data.worldbank.org/indicator/'+m[0]),'. Reference year '+year.value+'.');
 note.textContent='Ranking is highest to lowest, with equal values tied. Only reported values in the selected year are eligible; missing countries are unranked. No substitution from earlier years.';
 if(/^EN\..*\.THRD\.NO$/.test(m[0]))note.append(' Threatened species count is not total species richness or conservation quality.');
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
 tbody.append(frag);status.textContent=known+' of '+countries.length+' countries have ranked data; '+(countries.length-known)+' unranked.'+(known?'':' Choose an earlier reference year or another indicator.');
 }
 async function load(){
 const token=++generation,m=selected();currentMetric=m;loadedStamp='';rows=null;pair.replaceChildren();tbody.replaceChildren();status.textContent='Loading '+m[1]+'…';refresh.disabled=true;const gbif=m[0].startsWith('gbif:'),usgs=m[0].startsWith('usgs:');yearField.hidden=gbif||usgs;explain(m);
 try{
 const y=year.value,url=gbif?'https://api.gbif.org/v1/occurrence/search?limit=0&facet=country&facetLimit=300&license=CC0_1_0&license=CC_BY_4_0&taxonKey='+m[0].slice(5):WDI+m[0]+'?date='+encodeURIComponent(y)+'&format=json&source=2&per_page=400';
 const payload=usgs?await usgsText():await fetchJSON(url);if(dead||token!==generation)return;
 const values=usgs?usgsValues(payload,countries,m[0].slice(5)):gbif?gbifValues(payload,countries):wdiValues(payload,countries,y);
 loadedStamp=new Date().toISOString().slice(0,10);rows=rank(countries,values);explain(m);render();
 }catch(e){if(!dead&&token===generation)status.textContent='Data unavailable. Retry with Refresh. '+(e&&e.message?e.message:'');}finally{if(!dead&&token===generation)refresh.disabled=false;}
 }
 function switchCategory(){for(const btn of categoryTabs.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.cat===category.value));metric.replaceChildren();for(const m of groups[category.value])metric.append(option(m[0],m[1]));year.value=String(category.value==='Natural resources'?Math.min(latest,2021):latest);load()}
 category.addEventListener('change',switchCategory);metric.addEventListener('change',()=>{const m=selected();if(/^EN\..*\.THRD\.NO$/.test(m[0]))year.value=String(Math.min(latest,2022));load()});year.addEventListener('change',load);refresh.addEventListener('click',()=>{usgsPromise=null;load()});a.addEventListener('change',render);b.addEventListener('change',render);filter.addEventListener('input',render);
 function cleanup(){if(dead)return;dead=true;++generation;if(mounts.get(root)===cleanup){mounts.delete(root);scope.remove();}}
 mounts.set(root,cleanup);switchCategory();return cleanup;
}
global.EarthCompare={mount,unmount(root){const fn=mounts.get(root);if(fn)fn()},_test:{rank,wdiValues,gbifValues,usgsValues,csvRows,groups}};
})(typeof window!=='undefined'?window:globalThis);
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const root=process.cwd();
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');const f=path.join(root,u.pathname==='/'?'index.html':u.pathname);if(!f.startsWith(root)||!fs.existsSync(f)){res.writeHead(404);res.end();return}const ext=path.extname(f);res.setHeader('content-type',ext==='.js'?'application/javascript':ext==='.html'?'text/html':ext==='.svg'?'image/svg+xml':'application/octet-stream');fs.createReadStream(f).pipe(res)});
const fixture='<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1024"><rect width="2048" height="1024" fill="#b9b9b9"/></svg>';
async function run(engine,label){
 const executable=label==='Chromium'?['/usr/bin/google-chrome','/usr/bin/chromium'].find(f=>fs.existsSync(f)):undefined;
 const browser=await engine.launch({headless:true,args:label==='Chromium'?['--no-sandbox']:[],...(executable?{executablePath:executable}:{})});
 try{const ctx=await browser.newContext({viewport:{width:1536,height:1152},deviceScaleFactor:2,hasTouch:true});
 await ctx.route('https://**/*',route=>{if(/assets\.science\.nasa\.gov.*(lroc_color_2k|mars_cyl_topo2)\.jpg/.test(route.request().url()))return route.fulfill({status:200,contentType:'image/svg+xml',headers:{'access-control-allow-origin':'*'},body:fixture});return route.abort()});
 const page=await ctx.newPage();await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>window.VertexPlanetary!=null);
 const original=await page.evaluate(()=>({panel:document.querySelector('.panel-tabs button[aria-expanded=true]')?.id,side:document.querySelector('#sideDock').className,exportDisabled:document.querySelector('#export').disabled}));
 await page.locator('#bodySelector').selectOption('moon');
 await page.waitForFunction(()=>{const c=document.querySelector('#planetaryCanvas');if(c.hidden||c.width<200)return false;return c.getContext('2d').getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data[0]>80});
 assert(await page.locator('body > header').isVisible());assert(await page.locator('#sideDock').isVisible());assert(await page.locator('#planetaryPanel').isVisible());
 assert(await page.locator('#gridPanelToggle').isDisabled());assert(await page.locator('#export').isDisabled());
 const read=()=>page.evaluate(()=>{const c=document.querySelector('#planetaryCanvas'),r=c.getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect(),ctx=c.getContext('2d'),x=c.width/2,y=c.height/2,R=Math.min(c.width,c.height)*.46,px=(a,b)=>ctx.getImageData(Math.floor(a),Math.floor(b),1,1).data[0];
 return {aspect:c.width/c.height,css:r.width/r.height,rect:[r.width,r.height],main:[m.width,m.height],inside:[px(x+R*.92,y),px(x,y+R*.92)],outside:[px(x+Math.min(R*1.04,c.width/2-2),y),px(x,y+Math.min(R*1.04,c.height/2-2))]}});
 let a=await read();assert(Math.abs(a.aspect-a.css)<.012);assert(Math.abs(a.rect[0]-a.main[0])<2&&Math.abs(a.rect[1]-a.main[1])<2);assert(a.inside.every(v=>v>80));assert(a.outside.every(v=>v<20));console.log(label,'fit',a);
 await page.evaluate(()=>{const c=document.querySelector('#planetaryCanvas'),r=c.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;const ev=(k,id,p)=>c.dispatchEvent(new PointerEvent(k,{pointerId:id,pointerType:'touch',clientX:p,clientY:y,bubbles:true,cancelable:true}));ev('pointerdown',1,x-50);ev('pointerdown',2,x+50);ev('pointermove',2,x+127);ev('pointerup',2,x+127);ev('pointerup',1,x-50)});
 await page.waitForFunction(()=>document.querySelector('#planetaryCoordinates').textContent.includes('1.77×'));a=await read();assert(a.outside.every(v=>v>80));console.log(label,'pinch zoom',a);
 await page.locator('#planetaryReset').click();await page.waitForFunction(()=>document.querySelector('#planetaryCoordinates').textContent.includes('1.00×'));a=await read();assert(a.outside.every(v=>v<20));
 await page.setViewportSize({width:1180,height:760});await page.waitForTimeout(300);a=await read();assert(Math.abs(a.aspect-a.css)<.012);assert(a.outside.every(v=>v<20));
 await page.locator('#bodySelector').selectOption('mars');await page.waitForFunction(()=>document.querySelector('#planetaryTitle').textContent.includes('Mars')&&!document.querySelector('#planetaryCanvas').hidden&&document.querySelector('#planetaryCoordinates').textContent.includes('Texture center'));assert.match(await page.locator('#planetaryCoordinates').innerText(),/Texture center/);
 await page.locator('#bodySelector').selectOption('earth');assert(!(await page.locator('#planetaryDialog').isVisible()));assert(!(await page.locator('#planetaryPanel').isVisible()));assert(!(await page.locator('#gridPanelToggle').isDisabled()));
 const restored=await page.evaluate(()=>({panel:document.querySelector('.panel-tabs button[aria-expanded=true]')?.id,side:document.querySelector('#sideDock').className,exportDisabled:document.querySelector('#export').disabled}));assert.deepEqual(restored,original);
 console.log('PASS',label,'inline body selector, aspect, zoom, reset, resize, Mars and Earth restoration');await ctx.close();
 }finally{await browser.close()}}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));try{await run(chromium,'Chromium');if(process.env.TEST_WEBKIT==='1')await run(webkit,'WebKit')}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1;server.close()});

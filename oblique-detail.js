/* V-Earth Oblique detail renderer — visible viewport only.
 * Optional transparent viewport layer below projected routes/grids, above overview.
 * Source URLs must come from the app's approved map catalog. No prefetch, no bulk,
 * no persistence. OSM tile policy: https://operations.osmfoundation.org/policies/tiles/
 * Browser HTTP cache and Referer retained; map UI must show provider attribution.
 */
(function (root) {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI, MERCATOR_LIMIT = Math.atan(Math.sinh(PI));
  const jobs = new WeakMap(), tileCache = new Map(), MAX_CACHE = 48;
  const MAX_PIXELS = 850000, MAX_TILES = 16, MAX_PARALLEL = 4;
  const tick = () => new Promise(resolve => setTimeout(resolve, 0));
  const clip = (n, low, high) => Math.max(low, Math.min(high, n));
  const positive = n => Number.isFinite(n) && n > 0;
  function getContext(canvas) { return canvas.getContext('2d', {alpha:true}); }
  function clear(canvas) {
    const ctx = getContext(canvas);
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  function cancel(canvas, preserve) {
    if (!canvas) return;
    const job = jobs.get(canvas);
    if (job) { job.ctrl.abort(); jobs.delete(canvas); }
    if (!preserve) clear(canvas);
  }
  function current(canvas, job) { return jobs.get(canvas) === job && !job.ctrl.signal.aborted; }

  // Convert a visible CSS-pixel point to unrotated Web Mercator unit coordinates.
  // "left/top" anchor the whole displayed world in the canvas's local CSS space.
  function viewportToMercator(sx, sy, opts) {
    const ux = (sx - opts.left) / opts.worldWidthPx;
    const uy = (sy - opts.top) / opts.worldHeightPx;
    if (ux < 0 || ux >= 1 || uy < 0 || uy >= 1) return null;
    const lambda = (2 * ux - 1) * PI;
    const rotatedLat = opts.kind === 'mercator'
      ? Math.atan(Math.sinh((1 - 2 * uy) * PI))
      : (1 - 2 * uy) * PI / 2;
    const ca = Math.cos(rotatedLat), sa = Math.sin(rotatedLat);
    const a = ca * Math.cos(lambda), b = ca * Math.sin(lambda);
    const f = opts.frame;
    const x = a*f.x[0] + b*f.y[0] + sa*f.z[0];
    const y = a*f.x[1] + b*f.y[1] + sa*f.z[1];
    const z = a*f.x[2] + b*f.y[2] + sa*f.z[2];
    const latitude = Math.atan2(z, Math.hypot(x,y));
    if (Math.abs(latitude) > MERCATOR_LIMIT) return null;
    const longitude = Math.atan2(y,x);
    return [
      clip(longitude/TAU + 0.5, 0, 1 - 1e-10),
      clip((1 - Math.asinh(Math.tan(latitude))/PI)/2, 0, 1 - 1e-10)
    ];
  }
  // Estimate requested resolution from displayed world width; exact visible pixel
  // footprint below decides whether this level is supportable within the tile budget.
  function chooseEligibleLevel(opts, pixelRatio) {
    return clip(Math.ceil(Math.log2(opts.worldWidthPx * pixelRatio / 256)),
      0, Math.min(20, opts.maximumLevel ?? 18));
  }
  function tileNumber(u, v, n) {
    if (u < 0 || v < 0 || u >= 1 || v >= 1) return -1;
    return Math.min(n-1, Math.floor(v*n))*n + Math.min(n-1, Math.floor(u*n));
  }
  // Select exactly the tile IDs actually sampled by the viewport, rather than a
  // geographic bounding box (oblique poles can make that box nearly global).
  function tileSetAtLevel(us, vs, level, limit) {
    const n = 2**level, result = new Set();
    for (let i=0; i<us.length; i++) {
      const key = tileNumber(us[i], vs[i], n);
      if (key >= 0) result.add(key);
      if (result.size > limit) return null;
    }
    return result;
  }
  function selectTilePlan(us, vs, opts, pixelRatio) {
    const max = chooseEligibleLevel(opts, pixelRatio);
    const min = clip(Math.ceil(Number(opts.minimumLevel ?? 2)),0,20);
    const cap = clip(Math.floor(Number(opts.maxTiles ?? MAX_TILES)),1,MAX_TILES);
    for (let level=max; level>=min; level--) {
      const set = tileSetAtLevel(us, vs, level, cap);
      if (set && set.size) return {level, keys:[...set]};
    }
    return null;
  }

  function cacheGet(url) {
    const entry=tileCache.get(url);
    if (!entry || entry.expires <= Date.now()) {
      if (entry) tileCache.delete(url);
      return null;
    }
    tileCache.delete(url); tileCache.set(url,entry);
    return entry.pixels;
  }
  function cachePut(url, pixels, res) {
    // Honour no-store/no-cache. The browser remains responsible for HTTP cache
    // validators; decoded RAM entries expire at max-age or Expires when supplied.
    const cacheControl = res.headers.get('cache-control') || '';
    if (/\b(?:no-store|no-cache)\b/i.test(cacheControl)) return;
    const m = /(?:^|[,\s])max-age=(\d+)/i.exec(cacheControl);
    const age = Number(res.headers.get('age') || 0);
    let ttl = 15*60*1000;
    if (m) ttl = Math.max(0, Number(m[1])-Math.max(0,age))*1000;
    else {
      const expires=Date.parse(res.headers.get('expires') || '');
      if (Number.isFinite(expires)) ttl=Math.max(0,expires-Date.now());
    }
    if (!ttl) return;
    tileCache.set(url,{pixels,expires:Date.now()+Math.min(ttl,7*86400000)});
    while (tileCache.size>MAX_CACHE) tileCache.delete(tileCache.keys().next().value);
  }
  async function decodeTile(blob) {
    let source=null, url=null;
    try {
      if (typeof createImageBitmap==='function') {
        try { source=await createImageBitmap(blob); } catch (_) {}
      }
      if (!source) {
        url=URL.createObjectURL(blob);
        source=await new Promise((resolve,reject)=>{
          const image=new Image();
          image.onload=()=>resolve(image); image.onerror=reject; image.src=url;
        });
      }
      const c=document.createElement('canvas');
      c.width=c.height=256;
      const ctx=c.getContext('2d',{alpha:true,willReadFrequently:true});
      if(!ctx) return null;
      ctx.drawImage(source,0,0,256,256);
      return ctx.getImageData(0,0,256,256).data;
    } finally {
      if (source && typeof source.close==='function') source.close();
      if (url) URL.revokeObjectURL(url);
    }
  }
  async function getTile(url, signal) {
    const cached=cacheGet(url);
    if (cached) return cached;
    // Browser cache/default Referrer are intentional for OSM tile policy.
    const request=new AbortController(), abort=()=>request.abort();
    if(signal.aborted)return null;
    signal.addEventListener('abort',abort,{once:true});
    const timeout=setTimeout(abort,10000);
    try {
      const res=await fetch(url,{signal:request.signal,credentials:'omit',cache:'default'});
      if (!res.ok) return null;
      const blob=await res.blob();
      if (request.signal.aborted) return null;
      const pixels=await decodeTile(blob);
      if (pixels && !request.signal.aborted) cachePut(url,pixels,res);
      return request.signal.aborted?null:pixels;
    }finally{
      clearTimeout(timeout);signal.removeEventListener('abort',abort);
    }
  }
  async function getPlanTiles(plan, opts, job) {
    const n=2**plan.level, tiles=new Map();
    let next=0;
    const worker=async()=>{
      while(!job.ctrl.signal.aborted && next<plan.keys.length) {
        const key=plan.keys[next++], x=key%n, y=Math.floor(key/n);
        try {
          const url=opts.sourceURL(plan.level,x,y);
          if(typeof url!=='string' || !url.startsWith('https://')) continue;
          const tile=await getTile(url,job.ctrl.signal);
          if (tile && !job.ctrl.signal.aborted) tiles.set(key,tile);
        } catch (_) { /* Missing/CORS/network tiles stay transparent. */ }
      }
    };
    await Promise.all(Array.from({length:Math.min(MAX_PARALLEL,plan.keys.length)},worker));
    return tiles;
  }

  async function render(canvas, opts) {
    cancel(canvas);
    if (!canvas || !opts || !positive(opts.width) || !positive(opts.height) ||
        !positive(opts.worldWidthPx) || !positive(opts.worldHeightPx) ||
        !Number.isFinite(opts.left) || !Number.isFinite(opts.top) ||
        !opts.frame?.x || !opts.frame?.y || !opts.frame?.z ||
        typeof opts.sourceURL !== 'function') return {status:'unavailable'};
    const job={ctrl:new AbortController()};
    jobs.set(canvas,job);
    const width=opts.width,height=opts.height;
    const nominal=clip(opts.pixelRatio||1,0.5,2);
    const pixelRatio=Math.min(nominal,Math.sqrt(MAX_PIXELS/(width*height)));
    const W=Math.max(1,Math.floor(width*pixelRatio)),H=Math.max(1,Math.floor(height*pixelRatio));
    canvas.width=W; canvas.height=H;
    const ctx=getContext(canvas);
    if (!ctx) return {status:'unavailable'};
    const us=new Float32Array(W*H),vs=new Float32Array(W*H);
    // Precalculate the visible map projection once. Float32 rounding at the seam
    // is clipped on storage so longitude +180 never produces an invalid tile ID.
    for(let j=0;j<H;j++) {
      for(let i=0;i<W;i++) {
        const pos=viewportToMercator((i+0.5)*width/W,(j+0.5)*height/H,opts);
        const k=j*W+i;
        us[k]=pos?Math.min(pos[0],0.99999994):-1;
        vs[k]=pos?Math.min(pos[1],0.99999994):-1;
      }
      if(j%48===47) { await tick(); if(!current(canvas,job)) return {status:'cancelled'}; }
    }
    const plan=selectTilePlan(us,vs,opts,pixelRatio);
    if(!plan) return {status:'overview-only',reason:'tile-budget-or-min-level'};
    const tiles=await getPlanTiles(plan,opts,job);
    if(!current(canvas,job)) return {status:'cancelled'};
    if(!tiles.size) return {status:'overview-only',reason:'tiles-unavailable',level:plan.level,tiles:0};
    const out=ctx.createImageData(W,H),n=2**plan.level;
    let covered=0;
    for(let j=0;j<H;j++) {
      for(let i=0;i<W;i++) {
        const k=j*W+i,u=us[k],v=vs[k],key=tileNumber(u,v,n),pixels=tiles.get(key);
        if (!pixels) continue;
        const x=clip(Math.floor((u*n-Math.floor(u*n))*256),0,255);
        const y=clip(Math.floor((v*n-Math.floor(v*n))*256),0,255);
        const from=(y*256+x)*4,to=k*4;
        if(!pixels[from+3]) continue;
        out.data[to]=pixels[from];out.data[to+1]=pixels[from+1];
        out.data[to+2]=pixels[from+2];out.data[to+3]=pixels[from+3];
        covered++;
      }
      if(j%64===63) {await tick();if(!current(canvas,job))return {status:'cancelled'};}
    }
    if(!current(canvas,job)) return {status:'cancelled'};
    ctx.putImageData(out,0,0);
    jobs.delete(canvas);
    return {status:covered?'detail':'overview-only',level:plan.level,
      tiles:tiles.size,requested:plan.keys.length,coverage:covered/(W*H)};
  }
  root.ObliqueDetail = Object.freeze({render,cancel,viewportToMercator,selectTilePlan,tileSetAtLevel});
})(globalThis);

/* V-Earth Universe Library — isolated media viewport, no Earth geometry or persistent storage. */
(function(root){
  'use strict';
  const nasaLicense='https://www.nasa.gov/nasa-brand-center/images-and-media/';
  const svsLicense='https://science.nasa.gov/svs/svs-faq/';
  const esoLicense='https://www.eso.org/public/copyright/';
  const webbLicense='https://esawebb.org/copyright/';
  const base='https://assets.science.nasa.gov/';
  const media={
    timeline:{title:'Universe expansion funnel',type:'Scientific illustration',url:base+'content/dam/science/cds/svs/a010000/a012300/a012314/Universe_Expansion_Funnel_print.jpg',source:'https://science.nasa.gov/svs/universe-expansion-funnel/',credit:'NASA Scientific Visualization Studio / Scott Wiessinger / Britt Griswold',license:svsLicense,description:'A schematic time history of expansion, not a photograph of the Big Bang or a view of the entire universe from outside.'},
    cmb:{title:'Nine-year WMAP sky map',type:'Measured data · false-color map',url:base+'dynamicimage/assets/science/missions/wmap/ilc_9yr_moll4096.png?w=1024&fit=clip',source:'https://science.nasa.gov/mission/wmap/wmap-overview/',credit:'NASA / WMAP Science Team',license:nasaLicense,description:'Microwave measurements with foreground signal removed; the colors encode tiny temperature variations, not visible-light colors.'},
    web:{title:'The cosmic web',type:'Scientific simulation',url:base+'content/dam/science/cds/svs/a010000/a010100/a010118/CosmicWeb0013.jpg',source:'https://science.nasa.gov/svs/journey-through-the-cosmic-web-cosmic-cruising-2/',credit:'NASA / NCSA University of Illinois; visualization Frank Summers (STScI); simulation Martin White and Lars Hernquist',license:svsLicense,description:'Simulated galaxies and filaments of matter. Purple filaments are modeled dark matter, not directly photographed.'},
    lens:{title:'Webb’s first deep field — SMACS 0723',type:'Observation · infrared color composite',url:base+'dynamicimage/assets/science/missions/webb/science/2022/07/STScI-01G8H1K2BCNATEZSKVRN9Z69SR.png?w=1003&h=1024&fit=clip',source:'https://esawebb.org/images/weic2209a/',credit:'NASA, ESA, CSA, and STScI',license:webbLicense,description:'The elongated and repeated galaxy images are caused by gravitational lensing. Visible colors represent assigned infrared wavelength bands.'},
    dark:{title:'Cosmic shear and reconstructed mass',type:'Observation + inferred mass map',url:'https://cdn.eso.org/images/screen/eso0040a.jpg',source:'https://eso.org/public/images/eso0040a/',credit:'ESO',license:esoLicense,description:'Left: original near-infrared exposure. Right: reconstructed mass along the line of sight from weak lensing. Bright areas indicate inferred mass; this is not a dark matter photograph.'},
    eht:{title:'M87* — first black hole image',type:'Observation · reconstructed radio image',url:'https://cdn.eso.org/images/screen/eso1907a.jpg',source:'https://www.eso.org/public/images/eso1907a/',credit:'EHT Collaboration',license:esoLicense,description:'Released in 2019, this reconstruction from 2017 radio observations resolves bright material surrounding the black hole shadow. It is not a photo of what lies inside the horizon.'},
    disk:{title:'Black hole accretion disk',type:'Scientific simulation',url:base+'content/dam/science/cds/svs/a010000/a013300/a013326/Black_Hole_Accretion_Disk_Sim_4k_ProRes-00386_print.jpg',video:base+'content/dam/science/cds/svs/a010000/a013300/a013326/BH_AccretionDisk_Sim_Stationary_WebSize.mp4',source:'https://science.nasa.gov/svs/black-hole-accretion-disk-visualization/',credit:"NASA's Goddard Space Flight Center/Jeremy Schnittman",license:svsLicense,description:'The visual and optional animation show the appearance of gas distorted by extreme gravity. They are simulations, not telescope footage or a depiction of Hawking radiation.'},
    hz:{title:'TRAPPIST-1 habitable zone',type:'Scientific illustration · possible appearances',url:base+'dynamicimage/assets/science/psd/photojournal/pia/pia21/pia21424/PIA21424.jpg?w=1024&h=575&fit=clip',source:'https://science.nasa.gov/photojournal/the-trappist-1-habitable-zone/',credit:'NASA/JPL-Caltech',license:nasaLicense,description:'The orbital locations and habitable-zone example use scientific estimates. Planet surfaces are artist concepts, not observed details or confirmed life.'}
  };
  const topics=[
    {id:'big-bang',title:'Big Bang & cosmic expansion',group:'Cosmology',confidence:'Established model',summary:'The observable universe evolved from a much hotter, denser state roughly 13.8 billion years ago. Expansion means distances between sufficiently separated galaxies grow, rather than an explosion from a central point into pre-existing space.',evidence:'Galaxy redshifts, the cosmic microwave background and light-element abundances support the hot Big Bang model.',unknown:'The earliest instant and what, if anything, preceded it remain unresolved. Inflation is a proposed early phase, strongly motivated but not fully established.',assets:['timeline','cmb'],sources:[['NASA · Big Bang Q&A','https://science.nasa.gov/mission/webb/big-bang-q-and-a/'],['NASA · Big Bang and inflation','https://science.nasa.gov/astrophysics/programs/physics-of-the-cosmos/big-bang-and-the-evolution-of-the-universe/']]},
    {id:'cmb',title:'Cosmic microwave background',group:'Cosmology',confidence:'Measured observation',summary:'The oldest electromagnetic radiation we can observe freely traveling across space was released about 380,000 years after the hot Big Bang. Today it appears as a nearly uniform microwave glow.',evidence:'COBE, WMAP and Planck measured its spectrum and tiny temperature variations. Those variations constrain the cosmological model.',unknown:'The map is not a photograph of time zero. Earlier conditions are inferred rather than directly seen in visible light.',assets:['cmb','timeline'],sources:[['NASA · WMAP overview','https://science.nasa.gov/mission/wmap/wmap-overview/']]},
    {id:'structure',title:'Galaxies & cosmic structure',group:'Cosmology',confidence:'Observation + model',summary:'Gravity amplified small density variations in the early universe. Over cosmic time, matter formed galaxies, clusters and filaments separated by vast voids.',evidence:'Galaxy surveys, background radiation, weak lensing and distant galaxy images support a web-like distribution.',unknown:'Simulations depend on assumed cosmological parameters and matter physics; exact small-scale details remain an active research area.',assets:['web','lens'],sources:[['NASA · Large-scale structures','https://science.nasa.gov/universe/galaxies/large-scale-structures/']]},
    {id:'relativity',title:'General relativity & gravitational lensing',group:'Gravity',confidence:'Well-tested theory',summary:'Mass and energy curve spacetime. Light near a massive galaxy or cluster follows that curvature, stretching or multiplying images of distant objects.',evidence:'Lensed arcs, multiple images and measurable changes in star positions support Einstein’s theory.',unknown:'General relativity is not yet unified with quantum physics, and its behavior at singularities is unresolved.',assets:['lens','dark','disk'],sources:[['NASA · Hubble’s gravitational lenses','https://science.nasa.gov/mission/hubble/science/universe-uncovered/hubbles-gravitational-lenses/']]},
    {id:'dark-matter',title:'Dark matter',group:'Cosmology',confidence:'Strong indirect evidence',summary:'Many observations imply substantially more gravitating matter than can be accounted for by luminous or ordinary matter.',evidence:'Galaxy motions, cluster masses, lensing and the background radiation consistently constrain this unseen component.',unknown:'Its physical identity is unknown. A mapped mass distribution is an inference; it is not a direct detection of a dark-matter particle.',assets:['dark','web'],sources:[['NASA · Shining a light on dark matter','https://science.nasa.gov/missions/hubble/shining-a-light-on-dark-matter/']]},
    {id:'dark-energy',title:'Dark energy & accelerated expansion',group:'Cosmology',confidence:'Observed effect; unknown cause',summary:'The cosmic expansion is accelerating at late times. Dark energy names the unknown component or explanation associated with this acceleration.',evidence:'Type Ia supernova distance measurements, the microwave background and large-scale structure jointly support accelerated expansion.',unknown:'A cosmological constant is a leading model; whether dark energy evolves or gravity needs modification is not settled.',assets:['timeline','lens'],sources:[['NASA · What is dark energy?','https://science.nasa.gov/dark-energy/']]},
    {id:'black-holes',title:'Black holes & event horizons',group:'Gravity',confidence:'Strong observational evidence',summary:'General relativity predicts regions bounded by an event horizon, from which light cannot escape. Black holes are inferred from their effects on nearby stars, gas and gravitational waves.',evidence:'The Event Horizon Telescope resolved the shadow of M87* in 2019 and Sagittarius A* in 2022. These are reconstructed radio images of surrounding emission, not views inside the horizon.',unknown:'The interior and quantum description of black holes remain unresolved.',assets:['eht','disk'],sources:[['ESO · EHT first image','https://www.eso.org/public/news/eso1907/'],['ESO · M87* and Sagittarius A*','https://www.eso.org/public/images/eso2208-eht-mwd/']]},
    {id:'hawking',title:'Hawking radiation',group:'Gravity',confidence:'Theoretical prediction',summary:'Quantum field theory in curved spacetime predicts that black holes emit thermal radiation. In this calculation, smaller black holes radiate at higher temperatures.',evidence:'The prediction follows from a theoretical calculation linking quantum physics and gravity; analog experiments are not direct detections from astrophysical black holes.',unknown:'Hawking radiation from an astronomical black hole has not been directly observed. Accretion-disk light is a different phenomenon.',assets:['disk','eht'],sources:[['NASA · Black hole questions','https://science.nasa.gov/universe/10-questions-you-might-have-about-black-holes/'],['NASA · Universe glossary','https://science.nasa.gov/universe/glossary/']]},
    {id:'habitable-worlds',title:'Exoplanets & astrobiology',group:'Life beyond Earth',confidence:'Planets observed; life unconfirmed',summary:'Thousands of planets orbit other stars. Astrobiology studies the origins, conditions and possible signs of life. A habitable zone describes a range where surface liquid water may be possible under suitable atmospheric conditions.',evidence:'Transit measurements, radial velocities, spectroscopy and direct imaging reveal planets and some atmospheric properties.',unknown:'A potentially habitable world is not necessarily inhabited. No extraterrestrial life has been confirmed; the images are not evidence of organisms.',assets:['hz'],sources:[['NASA · Search for life','https://science.nasa.gov/exoplanets/search-for-life/'],['NASA · Finding and characterizing exoplanets','https://science.nasa.gov/exoplanets/how-we-find-and-characterize/']]},
    {id:'drake-fermi',title:'Drake equation & Fermi paradox',group:'Life beyond Earth',confidence:'Framework & open question',summary:'The Drake equation organizes unknown factors that might determine how many detectable technological civilizations exist in the Milky Way. The Fermi paradox asks why no confirmed signs have been found despite the immense number of stars and planets.',evidence:'Astronomers can constrain some astronomical factors; searches for biosignatures and technosignatures test possible evidence.',unknown:'The fractions for emergence of life, intelligence and detectable technology, and the detectable lifetime are poorly known. The equation supplies no verified probability of alien life; the paradox is not proof of absence.',formula:'N = R★ × fₚ × nₑ × fₗ × fᵢ × f꜀ × L',formulaText:'Star formation rate × fraction with planets × potentially suitable worlds per planetary system × fraction with life × fraction with intelligence × fraction with detectable technology × detectable lifetime.',assets:['hz','lens'],sources:[['NASA · Are we alone?','https://science.nasa.gov/exoplanets/search-for-life/'],['NASA · Revisiting the Drake equation','https://science.nasa.gov/universe/exoplanets/are-we-alone-in-the-universe-revisiting-the-drake-equation/']]}
  ];
  const css = '.ve-universe-panel{display:grid;gap:12px;padding:12px;color:inherit;font:inherit}.ve-universe-panel h2,.ve-universe-panel p{margin:0}.ve-universe-group{display:grid;gap:8px}.ve-universe-group h3{margin:8px 0 0;font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.8}.ve-universe-button{font:inherit;line-height:1.35;min-height:44px;background:rgba(127,151,179,.12);color:inherit;border:1px solid rgba(127,151,179,.35);border-radius:8px;padding:10px 12px;cursor:pointer;text-align:left;overflow-wrap:anywhere}.ve-universe-button:focus-visible,.ve-universe-view a:focus-visible{outline:2px solid #65d8ff;outline-offset:3px}.ve-universe-button[aria-pressed=true]{border-color:#65d8ff;background:rgba(36,169,214,.19)}.ve-universe-view{position:absolute;inset:0;z-index:45;background:#08121f;color:#e8f4ff;display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain;padding:clamp(12px,2vw,24px);box-sizing:border-box;font:inherit;isolation:isolate}.ve-universe-view[hidden]{display:none!important}.ve-universe-view *{box-sizing:border-box}.ve-universe-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;position:sticky;top:0;background:#08121f;z-index:2;padding:8px 0}.ve-universe-head h2{margin:0;font-size:clamp(20px,3vw,34px);line-height:1.1}.ve-universe-status{font-size:12px;font-weight:600;color:#9be2fc;display:inline-block;margin:8px 0}.ve-universe-layout{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:20px;align-items:start;min-width:0}.ve-universe-figure{margin:0;min-width:0;background:#101d2e;border:1px solid #33425a;border-radius:12px;overflow:hidden}.ve-universe-media{background:#02060a;display:grid;place-items:center;min-height:150px;min-width:0}.ve-universe-media img,.ve-universe-media video{display:block;width:100%;height:auto;max-height:58vh;object-fit:contain}.ve-universe-caption{padding:12px;overflow-wrap:anywhere;font-size:13px;line-height:1.6}.ve-universe-caption strong{display:block;color:#9be2fc}.ve-universe-view a{color:#8edfff;text-decoration:underline;text-underline-offset:2px;overflow-wrap:anywhere}.ve-universe-links,.ve-universe-media-buttons{display:flex;flex-wrap:wrap;gap:8px;padding:10px 0}.ve-universe-caption .ve-universe-links{padding:6px 0 0}.ve-universe-copy{min-width:0;line-height:1.6;overflow-wrap:anywhere}.ve-universe-copy h3{font-size:14px;color:#9be2fc;margin:14px 0 4px}.ve-universe-copy p{margin:0 0 10px}.ve-universe-formula{font-size:18px;padding:12px;background:#17283e;border:1px solid #35516d;border-radius:8px}.ve-universe-source-list{margin:0;padding-left:22px}.ve-universe-fail{padding:22px;color:#ffca9e;text-align:center}.ve-universe-note{font-size:12px;opacity:.8}@media(max-width:850px){.ve-universe-layout{grid-template-columns:minmax(0,1fr);gap:12px}.ve-universe-media img,.ve-universe-media video{max-height:45vh}}';
  function mount(opts){
    if(!opts || !opts.viewport || !opts.panel) throw new TypeError('Universe requires viewport and panel elements');
    const doc=opts.panel.ownerDocument||root.document;
    const panel=opts.panel, viewport=opts.viewport;
    const create=(tag,cls,value)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(value!==undefined)el.textContent=value;return el};
    const append=(el,tag,cls,value)=>{const node=create(tag,cls,value);el.appendChild(node);return node};
    const link=(el,label,url)=>{const a=append(el,'a','',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a};
    const button=(el,label,handler)=>{const b=append(el,'button','ve-universe-button',label);b.type='button';b.addEventListener('click',handler);return b};
    const wrapper=append(panel,'section','ve-universe-panel');
    const style=append(wrapper,'style','',css);
    append(wrapper,'h2','','Universe');
    append(wrapper,'p','ve-universe-note','Explore cosmology, gravity and the search for life. Each view separates measurements, theories, open questions and visualizations.');
    const overlay=append(viewport,'section','ve-universe-view');overlay.hidden=true;overlay.setAttribute('role','region');overlay.setAttribute('aria-label','Universe visual and scientific explanation');
    let active=null,currentMedia=null,destroyed=false,lastTrigger=null,video=null,mediaHost=null;
    const topicButtons=new Map();
    function stopVideo(){if(video){video.pause();video.removeAttribute('src');video.load();video.remove();video=null}}
    function close(){
      if(destroyed||!active)return false;
      stopVideo();overlay.hidden=true;overlay.replaceChildren();active=null;currentMedia=null;
      topicButtons.forEach(b=>b.setAttribute('aria-pressed','false'));
      if(typeof opts.onClose==='function')opts.onClose();
      if(lastTrigger&&lastTrigger.isConnected&&typeof lastTrigger.focus==='function')lastTrigger.focus();
      return true;
    }
    function open(id,trigger){
      if(destroyed)return false;
      const topic=topics.find(t=>t.id===id);
      if(!topic)return false;
      const first=!active;stopVideo();active=topic;lastTrigger=trigger||topicButtons.get(id)||null;
      topicButtons.forEach((b,key)=>b.setAttribute('aria-pressed',String(key===id)));
      overlay.replaceChildren();overlay.hidden=false;overlay.scrollTop=0;
      const header=append(overlay,'header','ve-universe-head');
      const heading=append(header,'div','');
      append(heading,'h2','',topic.title);append(heading,'span','ve-universe-status',topic.confidence);
      const back=button(header,'← Return to globe',close);
      const layout=append(overlay,'div','ve-universe-layout');
      const visual=append(layout,'div','');
      const figure=append(visual,'figure','ve-universe-figure');
      mediaHost=append(figure,'div','ve-universe-media');
      const caption=append(figure,'figcaption','ve-universe-caption');
      const selector=append(visual,'div','ve-universe-media-buttons');selector.setAttribute('aria-label','Choose illustration or observation');
      const assetButtons=new Map();
      function showAsset(key){
        stopVideo();currentMedia=media[key];const m=currentMedia;mediaHost.replaceChildren();caption.replaceChildren();
        const img=append(mediaHost,'img','','');img.alt=m.title+'. '+m.description;img.decoding='async';img.referrerPolicy='no-referrer';
        img.addEventListener('error',()=>{if(img.parentNode===mediaHost){img.remove();append(mediaHost,'p','ve-universe-fail','Media unavailable. Use the original source link below.')}},{once:true});img.src=m.url;
        append(caption,'strong','',m.type+' • '+m.title);
        append(caption,'div','',m.description);append(caption,'div','','Credit: '+m.credit);
        const links=append(caption,'div','ve-universe-links');link(links,'Original media',m.source);link(links,'Reuse terms',m.license);
        if(m.video){button(caption,'Load scientific animation',()=>{
          stopVideo();mediaHost.replaceChildren();video=append(mediaHost,'video','');video.controls=true;video.preload='none';video.playsInline=true;video.setAttribute('aria-label',m.title+' — simulation, not observed footage');video.poster=m.url;video.src=m.video;
          const element=video; video.addEventListener('error',()=>{if(video!==element||element.parentNode!==mediaHost)return;stopVideo();append(mediaHost,'p','ve-universe-fail','Video unavailable. Open the original media link.');},{once:true});
        })}
        assetButtons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===key)));
      }
      topic.assets.forEach(key=>assetButtons.set(key,button(selector,media[key].title,()=>showAsset(key))));
      showAsset(topic.assets[0]);
      const copy=append(layout,'article','ve-universe-copy');append(copy,'p','',topic.summary);
      if(topic.formula){append(copy,'p','ve-universe-formula',topic.formula);append(copy,'p','ve-universe-note',topic.formulaText)}
      append(copy,'h3','','What supports this?');append(copy,'p','',topic.evidence);
      append(copy,'h3','','What is still unknown?');append(copy,'p','',topic.unknown);
      append(copy,'h3','','Scientific sources');const ul=append(copy,'ul','ve-universe-source-list');topic.sources.forEach(([label,url])=>link(append(ul,'li',''),label,url));
      if(first&&typeof opts.onOpen==='function')opts.onOpen(topic.id);
      if(typeof back.focus==='function')back.focus();
      return true;
    }
    for(const group of [...new Set(topics.map(t=>t.group))]){
      const groupEl=append(wrapper,'div','ve-universe-group');append(groupEl,'h3','',group);
      topics.filter(t=>t.group===group).forEach(t=>{
        const b=button(groupEl,t.title,()=>open(t.id,b));b.setAttribute('aria-pressed','false');topicButtons.set(t.id,b);
      });
    }
    overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}});
    return {open,close,isOpen:()=>!!active,getTopic:()=>active?.id||null,getMedia:()=>currentMedia?.title||null,destroy(){if(destroyed)return;close();destroyed=true;wrapper.remove();overlay.remove()}};
  }
  // Expose an independent catalog without letting external code mutate the media or topics used in the view.
  function catalog(){return JSON.parse(JSON.stringify(topics.map(t=>({...t,assets:t.assets.map(key=>({...media[key]}))}))))}
  const api=Object.freeze({mount,catalog});
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root&&root.document)root.VEarthUniverse=api;
})(typeof globalThis!=='undefined'?globalThis:this);

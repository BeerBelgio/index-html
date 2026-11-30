/* Reuse the pinned QA-02.1 benchmark (scheduler, compositor, timer, history and cleanup).
   Temporarily supply a general source factory and retain the original CPU samples. */
(function(root){'use strict';const P=IndexGlobalProtocol;
 const fixturePath='labs/global-performance/fixture.png';
 const read=async path=>{const r=await fetch(path,{cache:'no-store'});P.check(r.ok,'HTTP '+r.status+' '+path);return r.arrayBuffer();};
 async function json(path){return JSON.parse(new TextDecoder().decode(await read(path)));}
 async function verify(){
  const provenance=await json('labs/global-performance/provenance.json');P.check(provenance.baseline===P.BASELINE&&provenance.version===P.VERSION,'Wrong baseline/version');
  P.check(provenance.tree==='0e4b19da1de287086b4ba5c33a16e409de33618e','Wrong baseline tree');
  const [gd,fd]=await Promise.all([json('data/tools.json'),json('data/fx.json')]);const g=gd.tools,f=fd.tools;P.validateCatalogues(g,f);
  const paths=[...new Set(['data/tools.json','data/fx.json','assets/js/playground-webgl2-lab.js','assets/js/playground-import-preflight.js','assets/js/index-numeric-controls.js','assets/js/index-fx-preview.js','labs/fx-qa-core.js','labs/fx-benchmark-core.js',fixturePath,...g.map(t=>t.file),...f.map(t=>t.file),...Object.keys(provenance.files).filter(p=>p.startsWith('labs/global-performance/')&&p!=='labs/global-performance/provenance.json')])];
  const hashes={};for(const path of paths){const h=await P.hash(await read(path));P.check(h===provenance.files[path],'Integrity mismatch: '+path);hashes[path]=h;}
  return {g,f,hashes,provenance};
 }
 async function environment(machine){
  P.check(machine.trim().length>0,'Specify a machine label (e.g. Intel or M5)');
  const c=document.createElement('canvas'),gl=c.getContext('webgl2');P.check(gl,'WebGL2 unavailable');let gpu;
  try{gpu=IndexFXQA.environment(gl);}finally{gl.getExtension('WEBGL_lose_context')?.loseContext();}
  let hints=null;try{hints=await navigator.userAgentData?.getHighEntropyValues?.(['architecture','bitness','platformVersion','fullVersionList','model'])||null;}catch(_){}
  return {machine:machine.trim(),userAgent:navigator.userAgent,platform:navigator.platform,hints,gpu,hardwareConcurrency:navigator.hardwareConcurrency??null,deviceMemory:navigator.deviceMemory??null,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},screen:{width:screen.width,height:screen.height},observedAt:new Date().toISOString(),temperature:'NOT_OBSERVED',systemLoad:'NOT_OBSERVED'};
 }
 function environmentIdentity(e){const {observedAt,temperature,systemLoad,...rest}=e;return rest;}
 function safeDefaults(m){P.check(Array.isArray(m.params)&&Array.isArray(m.colors),'Invalid generator manifest');return Object.fromEntries([...m.params,...m.colors].map(p=>[p.key,p.default]));}
 async function generator(tool,w,h,sha,metadata){
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
  const iframe=document.createElement('iframe');iframe.style.cssText='position:fixed;left:-10000px;top:0;width:320px;height:180px';iframe.src=tool.file+'?catalogue=1';let gen,canvas,gl;
  try{
   await new Promise((ok,bad)=>{const timeout=setTimeout(()=>bad(Error('Generator load timeout')),8000);iframe.onload=()=>{clearTimeout(timeout);ok();};iframe.onerror=()=>{clearTimeout(timeout);bad(Error('Generator load error'));};document.body.append(iframe);});
   gen=iframe.contentWindow;const m=gen.INDEX_TOOL||gen.SKETCH_TOOL;P.check(m,'Generator manifest unavailable');P.check(!m.toolId||m.toolId===tool.toolId,'Generator ID mismatch');const state=safeDefaults(m);canvas=iframe.contentDocument.querySelector('#sketch-canvas')||iframe.contentDocument.querySelector('canvas');P.check(canvas,'Generator canvas unavailable');
   const resize=gen.indexResize||gen.sketchResize,draw=gen.indexDraw||gen.sketchDraw;P.check(typeof resize==='function'&&typeof draw==='function','Generator entrypoints missing');
   const renderer=m.capabilities?.requires?.renderer||tool.renderer;const isGL=/webgl/i.test(renderer);if(isGL)gl=canvas.getContext('webgl')||canvas.getContext('webgl2');
   P.check(!isGL||gl,'Generator GL context unavailable');
   resize(w,h);P.check(canvas.width===w&&canvas.height===h,'Generator size differs from host target');
   Object.assign(metadata,{kind:'generator',toolId:tool.toolId,version:tool.version,sha256:sha,renderer,parameters:{...state},seed:Object.entries(state).filter(([k])=>/seed/i.test(k)).length?Object.fromEntries(Object.entries(state).filter(([k])=>/seed/i.test(k))):null,seedStatus:Object.keys(state).some(k=>/seed/i.test(k))?'EXPOSED_DEFAULT':'NOT_EXPOSED',determinism:'NOT_CERTIFIED',sourceGpuTiming:'NOT_MEASURED',fit:'native exact target',cleanup:'NOT_RUN'});
   return {async bitmap(frame,time){state.time=time;const output=draw(state);if(output&&typeof output.then==='function')await output;P.check(!gl||!gl.isContextLost(),'Generator context lost');ctx.clearRect(0,0,w,h);ctx.drawImage(canvas,0,0,w,h);return createImageBitmap(c);},dispose(){try{if(gl){const lose=gl.getExtension('WEBGL_lose_context');lose?.loseContext();metadata.sourceContextRelease=lose?'REQUESTED':'NOT_AVAILABLE';}}finally{iframe.remove();c.width=c.height=1;metadata.cleanup=iframe.isConnected?'FAIL':'PASS';}}};
  }catch(e){try{gl?.getExtension('WEBGL_lose_context')?.loseContext();}finally{iframe.remove();c.width=c.height=1;}throw e;}
 }
 async function image(w,h,sha,metadata){const img=new Image();img.src=fixturePath;await img.decode();P.check(img.naturalWidth===2048&&img.naturalHeight===1152,'Fixture dimensions mismatch');const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{colorSpace:'srgb'});ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,w,h);Object.assign(metadata,{kind:'image',sha256:sha,sourceSize:{width:2048,height:1152},colorSpace:'sRGB (embedded ICC)',fit:'exact 16:9 stretch, high smoothing; no crop',sourceGpuTiming:'NOT_MEASURED',cleanup:'NOT_RUN'});return {bitmap(){return createImageBitmap(c);},dispose(){c.width=c.height=1;metadata.cleanup='PASS';}};}
 let active=false;
 async function run(job,settings,hooks,inventory){
  P.check(!active,'Concurrent benchmark forbidden');active=true;
  const qa=IndexFXQA,b=IndexFXBench,oldSource=qa.source,oldSummary=qa.summary,metadata={};let adapter;
  const tool=job.family.startsWith('fx-')?inventory.f.find(t=>t.toolId===job.toolId):null;
  const sourceTool=job.source==='image'?null:inventory.g.find(t=>t.toolId===job.source);
  try{
   P.check(!!sourceTool||job.source==='image','Source not found');P.check(!job.family.startsWith('fx-')||tool,'FX not found');
   qa.source=async(kind,w,h)=>{P.check(!adapter,'Multiple source factories invoked');adapter=sourceTool?await generator(sourceTool,w,h,inventory.hashes[sourceTool.file],metadata):await image(w,h,inventory.hashes[fixturePath],metadata);return adapter;};
   // QA-02.1 computes the same percentiles; attach the actual CPU/rAF samples, without altering calculations.
   qa.summary=values=>({...oldSummary(values),samples:values.filter(Number.isFinite).slice()});
   const m=await b.benchmark(tool,{width:job.requested.width,height:job.requested.height,fps:job.targetFps,source:sourceTool?'generator':'image',durationSeconds:settings.durationSeconds},hooks);
   if(m.status==='NOT_RUN')return {status:'STOPPED',error:m.error||'Stopped',measurement:{...m,input:metadata}};
   if(m.status!=='PASS')return {status:'FAIL',error:m.error||'Benchmark failed',measurement:{...m,input:metadata}};
   P.check(!hooks.expectedRenderer||m.environment?.renderer===hooks.expectedRenderer,'GPU renderer changed during job');
   P.check(m.actual?.width===job.actual.width&&m.actual?.height===job.actual.height,'Wrong actual resolution');
   P.check(m.cadence?.targetFps===job.targetFps&&m.cadence.targetSlots===Math.round(settings.durationSeconds*job.targetFps),'Wrong cadence');
   P.check(m.cadence.completedInWindow+m.cadence.missedSlots===m.cadence.targetSlots,'Invalid cadence accounting');
   P.check(m.cadence.attempted===m.cadence.completedInWindow+m.cadence.overrun,'Invalid attempted slots');
   P.check(m.cleanup==='PASS'&&metadata.cleanup==='PASS'&&!hooks.surface.querySelector('#pg-gpu-lab'),'Cleanup failed');
   if(tool)P.check(m.exportSha256===inventory.hashes[tool.file],'FX runtime export hash mismatch');
   // Preserve original QA-02 summary including GPU query coverage; no per-query array exists in pinned runtime.
   const {preview,...rest}=m;
   return {status:'PASS',measurement:{...rest,input:metadata,previewSha256:preview?await P.hash(preview):null,...(settings.keepPreview&&preview?{preview}:{}),gpuInterpretation:m.gpuCompositeMs?.status==='SAMPLED'?'COMPOSITOR_SAMPLE':'UNKNOWN'}};
  }catch(e){return {status:hooks.stop?.()||document.hidden?'STOPPED':'BLOCKED',error:String(e.message||e),measurement:{input:metadata}};}
  finally{try{if(adapter&&metadata.cleanup!=='PASS')adapter.dispose();}finally{qa.source=oldSource;qa.summary=oldSummary;active=false;}}
 }
 root.IndexGlobalRuntime={verify,environment,environmentIdentity,run,fixturePath};
})(globalThis);

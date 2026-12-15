(() => {
'use strict';
const $=id=>document.getElementById(id);
const ui={stage:$('pg-stage'),surface:$('pg-surface'),frameHost:$('pg-frame-host'),composite:$('pg-composite'),empty:$('pg-empty'),placeholderArt:$('pg-placeholder-art'),layers:$('pg-layers'),loadTarget:$('pg-load-target'),params:$('pg-params'),colors:$('pg-colors'),paramsLayer:$('pg-params-layer'),colorsLayer:$('pg-colors-layer'),drop:$('pg-drop'),file:$('pg-file'),select:$('pg-select'),category:$('pg-category'),load:$('pg-load'),status:$('pg-status'),log:$('pg-log'),diagnostics:$('pg-diagnostics'),title:$('pg-title'),role:$('pg-role'),fpsTarget:$('pg-fps-target'),perf:$('pg-performance'),perfFps:$('pg-perf-fps'),perfCpu:$('pg-perf-cpu'),perfBudget:$('pg-perf-budget'),gaugeFps:$('pg-gauge-fps'),gaugeCpu:$('pg-gauge-cpu'),gaugeBudget:$('pg-gauge-budget'),play:$('pg-play'),reset:$('pg-reset')};
const idleArt='assets/branding/playground_NOTOOL.svg?v=0192';
const loadingArt='assets/branding/playground_LOADING-TOOL.svg?v=0194';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const layers=Array.from({length:5},(_,i)=>({id:i+1,token:0,frame:null,bitmap:null,fx:null,manifest:null,role:null,state:null,alpha:{},name:'',pending:false,visible:true,opacity:1,blend:'normal',loading:false,firstFrame:false,loadTimer:0,abort:null,drawCost:0,failedImport:null,lastImportToken:0,catalogueCategory:'generator',catalogueToolId:'',fxB:null,bPicker:''}));
let editorSlot='A';
let selected=0,catalogue=[],running=false,raf=0,last=0,clock=0,scheduledAt=0,dirty=true,canvasW=0,canvasH=0,frameCosts=[],paintCount=0,perfStart=0,autoTicks=[],previousTick=0,perfWindows=0;
const ctx=ui.composite.getContext('2d',{alpha:true});
const forceClassic=new URLSearchParams(window.location.search).get('renderer')==='canvas2d';
let gpuLab=null, gpuFrameId=0, importCounter=1000;
const stagedImports=new Map();
const background=window.IndexPlaygroundBackground.create({toggle:$('pg-bg-toggle'),picker:$('pg-bg-color'),controls:$('pg-bg-controls'),output:$('pg-bg-value'),onChange:()=>{dirty=true;placeholder();if(!running||!visibleReady())paint();}});
const compatGuidance=$('pg-compat-guidance');
const importErrorDialog=$('pg-import-error-dialog'),importErrorQueue=[];
let currentImportError=null;
const COMPACT_ERROR="WAIT, THERE'S AN ERROR! Check here for more info about it";
function nextImportError(){
 if(currentImportError||!importErrorQueue.length)return;
 currentImportError=importErrorQueue.shift();
 if(typeof importErrorDialog.showModal==='function'&&!importErrorDialog.open)importErrorDialog.showModal();
 else importErrorDialog.setAttribute('open','');
 $('pg-import-error-ok').focus();
}
function acknowledgeImportError(){
 const notice=currentImportError;if(!notice)return;
 currentImportError=null;
 if(typeof importErrorDialog.close==='function')importErrorDialog.close();
 else importErrorDialog.removeAttribute('open');
 const layer=layers[notice.layerId-1];
 if(layer&&layer.lastImportToken===notice.token){
  layer.failedImport={name:notice.name,reason:notice.reason};
  renderLayerRack();
 }
 nextImportError();
}
$('pg-import-error-ok').addEventListener('click',acknowledgeImportError);
importErrorDialog.addEventListener('cancel',e=>e.preventDefault());
function reportImportError(layer,name,reason,token,status='UNSUPPORTED'){
 compatGuidance.hidden=false;
 $('pg-compat-tool').textContent=status==='UNSUPPORTED'?'UNSUPPORTED IMPORT':'IMPORT FAILED';
 fail('Import rejected for '+name+': '+reason+' Previous layer preserved.',layer,false);
 importErrorQueue.push({layerId:layer.id,name,reason,token});
 nextImportError();
}
function invalidFile(layer,name,reason){
 const token=++importCounter;
 layer.lastImportToken=token;layer.failedImport=null;
 reportImportError(layer,name,reason,token,'FAILED');
}
const log=(m)=>{ui.log.textContent=(ui.log.textContent==='Awaiting tool…'?'':ui.log.textContent+'\n')+m;ui.log.scrollTop=ui.log.scrollHeight;const copy=$('pg-copy-log');if(copy){copy.textContent='COPY LOG';copy.title='Copy the complete event log';}};
const info=(m)=>{ui.status.textContent=m;ui.status.classList.remove('pg-status-error');};
const fail=(m,layer=null,expandDiagnostics=true)=>{if(layer)log('ERROR L'+layer.id+': '+m);else log('ERROR: '+m);ui.status.textContent=COMPACT_ERROR;ui.status.classList.add('pg-status-error');if(expandDiagnostics)ui.diagnostics.open=true;};
let gpuDisabled=forceClassic;
if(forceClassic)log('Canvas2D fallback selected explicitly. WebGL2 FX are unavailable in this mode.');
function ensureGPU(){
 if(gpuLab || gpuDisabled) return;
 try{
  if(!window.IndexWebGL2Lab)throw Error('WebGL2 renderer module unavailable.');
  gpuLab=window.IndexWebGL2Lab.create({
   surface:ui.surface,legacyCanvas:ui.composite,emptyElement:ui.empty,
   enableOriginalInput:true,enableAdvancedPasses:true,enableReplacement:true,enableClockBindings:true,enablePassHistory:true,enableChainHistory:true,enableTracking:true,
   onDiagnostic:(id,message)=>{
    if(message.startsWith('WebGL2 context restored:')){info(message);log('GPU '+message);if(!running&&(background.enabled||visibleReady()))paint();}
    else fail('FX '+id+': '+message);
   }
  });
  if(!$('pg-reset-fx-history')){
   const resetHistory=document.createElement('button');
   resetHistory.id='pg-reset-fx-history';
   resetHistory.type='button';
   resetHistory.textContent='RESET HISTORY';
   resetHistory.title='Reset only the selected FX instance history; keep current parameters';
   resetHistory.hidden=true;
   resetHistory.addEventListener('click',()=>{
    const layer=editor();
    if(layer.role!=='effect-webgl2'||!layer.fx)return;
    layer.fx.resetHistory();
    dirty=true;
    if(!running)paint();
    info('L'+layer.id+' FX history reset (parameters unchanged).');
   });
   ui.reset.after(resetHistory);
  }
  log('WebGL2 compositor available. Import a local HTML FX or load an INDEX generator.');
 }catch(e){
  gpuDisabled=true;gpuLab=null;
  log('WebGL2 unavailable; Canvas2D renderer retained: '+e.message);
 }
}
const active=()=>layers[selected];
const editor=()=>editorSlot==='B'?(active().fxB||{id:active().id,role:null,manifest:null,name:'',loading:false}):active();
const targetLabel=()=> 'L'+active().id+(active().role==='effect-webgl2'?' / FX '+editorSlot:'');
function updateLoadTarget(){ui.loadTarget.textContent=(editor().manifest?'REPLACE ':'LOAD TO ')+targetLabel();}
function dropB(layer){layer.fxB?.fx?.dispose();layer.fxB=null;layer.bPicker='';}
function removeB(layer){
 const c=stagedImports.get(layer.id);if(c?.slot==='B')cancelImport(c);
 dropB(layer);if(active()===layer){editorSlot='A';syncCataloguePicker();}
 renderLayerRack();renderEditor();placeholder();dirty=true;paint();info('L'+layer.id+' FX B removed; FX A preserved.');
}
function renderStack(){return layers.flatMap(l=>l.fxB?[l,{...l.fxB,visible:l.visible}]:[l]);}
const loaded=()=>layers.filter(l=>l.manifest&&!l.loading);
const visibleReady=()=>layers.some(l=>l.visible&&l.manifest&&l.firstFrame&&(l.role==='effect'||l.role==='effect-webgl2'||!!l.bitmap));
const fpsCap=()=>ui.fpsTarget.value==='auto'?0:Number(ui.fpsTarget.value);
function gauge(key,val,unit,ratio,health='idle'){
 const upper=key[0].toUpperCase()+key.slice(1),out=ui['perf'+upper],arc=ui['gauge'+upper];
 out.textContent=val===null?'—'+(unit?' '+unit:''):val+(unit?' '+unit:'');
 arc.style.strokeDashoffset=(100-100*clamp(ratio||0,0,1)).toFixed(1);
 arc.closest('.pg-mini-meter').dataset.health=health;
}
function resetPerf(){frameCosts=[];paintCount=0;perfStart=0;perfWindows=0;autoTicks=[];previousTick=0;scheduledAt=0;gauge('fps',null,'',0);gauge('cpu',null,'ms',0);gauge('budget',fpsCap()?(1000/fpsCap()).toFixed(1):null,'ms',0);ui.perf.dataset.health='idle';}
function updatePerf(now){if(!running)return;if(!perfStart){perfStart=now;return;}const elapsed=now-perfStart;if(elapsed<1050)return;
 const fps=paintCount*1000/elapsed, cpu=frameCosts.length?frameCosts.reduce((a,b)=>a+b,0)/frameCosts.length:0;
 const cap=fpsCap(),sorted=[...autoTicks].sort((a,b)=>a-b),auto=sorted[Math.floor(sorted.length/2)]||null;
 const budget=cap?1000/cap:auto,goal=cap||(auto?1000/auto:60),load=budget?cpu/budget:0;
 const health=cap&&perfWindows>0&&fps<cap*.7||load>.96?'critical':cap&&perfWindows>0&&fps<cap*.88||load>.78?'warning':'good';
 ui.perf.dataset.health=health;
 gauge('fps',fps.toFixed(1),'',fps/goal,health);gauge('cpu',frameCosts.length?cpu.toFixed(2):null,'ms',load,load>.96?'critical':load>.78?'warning':'good');
 gauge('budget',budget?budget.toFixed(1):null,'ms',Math.max(0,1-load),health);
 frameCosts=[];paintCount=0;perfStart=now;perfWindows++;
}
ui.fpsTarget.addEventListener('change',resetPerf);
function placeholder(){const any=background.enabled||visibleReady();const busy=layers.some(l=>l.loading)||stagedImports.size>0;ui.empty.hidden=any;ui.placeholderArt.src=busy?loadingArt:idleArt;ui.placeholderArt.alt=busy?'Loading tool':'Drop a tool to start';ui.empty.setAttribute('aria-busy',String(busy));ui.role.textContent=layers.filter(l=>l.manifest).length+' / 5 LAYERS';}
function normalize(raw){if(!raw||!Array.isArray(raw.params)||!Array.isArray(raw.colors))throw Error('Manifest needs params[] and colors[].');const seen=new Set();for(const x of [...raw.params,...raw.colors]){if(!x.key||seen.has(x.key))throw Error('Duplicate/missing control key: '+x.key);seen.add(x.key);}for(const p of raw.params)if(![p.min,p.max,p.step,p.default].every(n=>Number.isFinite(Number(n)))||Number(p.step)<=0||Number(p.min)>Number(p.max))throw Error('Invalid numeric parameter: '+p.key);for(const c of raw.colors)if(!/^#[0-9a-f]{6}$/i.test(c.default))throw Error('Invalid HEX color: '+c.key);return {...raw,role:raw.index?.role||raw.role||'generator',effect:raw.index?.effect||raw.effect||null};}
function safeHtml(html,layerId,token){
 const boot=`<script>(function(){const lid=${layerId},token=${token};const originalGetContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,options){if(/^(webgl2?|experimental-webgl)$/i.test(type))options={...(options||{}),preserveDrawingBuffer:true};return originalGetContext.call(this,type,options)};const send=(type,data,bitmap)=>{const msg={indexPlaygroundLayer:lid,token,type,data};if(bitmap){msg.bitmap=bitmap;parent.postMessage(msg,'*',[bitmap]);}else parent.postMessage(msg,'*');};addEventListener('error',e=>send('error',e.message));addEventListener('unhandledrejection',e=>send('error',String(e.reason)));let pending=false;addEventListener('message',async e=>{const m=e.data;if(e.source!==parent||!m||m.layerCommand!==lid||m.token!==token)return;try{if(m.action==='resize'){const fn=window.indexResize||window.sketchResize;if(fn)fn(m.width,m.height)}if(m.action==='draw'&&!pending){pending=true;const start=performance.now();try{const fn=window.indexDraw||window.sketchDraw;if(fn)await fn(m.state,m.context);const drawMs=performance.now()-start;const canvas=document.querySelector('#sketch-canvas')||document.querySelector('canvas');if(!canvas)throw Error('Generator canvas not found');const bitmap=await createImageBitmap(canvas);send('frame',{drawMs},bitmap);}finally{pending=false}}}catch(err){pending=false;send('error',String(err.stack||err))}});})();<\/script>`;
 const end=`<script>(function(){try{const raw=window.INDEX_TOOL||window.SKETCH_TOOL;if(!raw)throw Error('INDEX_TOOL/SKETCH_TOOL manifest not found');parent.postMessage({indexPlaygroundLayer:${layerId},token:${token},type:'ready',data:{manifest:JSON.parse(JSON.stringify(raw)),native:!!window.INDEX_TOOL,hasDraw:typeof(window.indexDraw||window.sketchDraw)==='function',hasResize:typeof(window.indexResize||window.sketchResize)==='function'}},'*');}catch(err){parent.postMessage({indexPlaygroundLayer:${layerId},token:${token},type:'error',data:String(err)},'*')}})();<\/script>`;
 const policy=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src blob: data:; font-src data:; media-src blob: data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`;
 if(/<head\b[^>]*>/i.test(html))html=html.replace(/<head\b[^>]*>/i,m=>m+policy+boot);else html=policy+boot+html;
 if(/<\/body>/i.test(html))return html.replace(/<\/body>/i,end+'</body>');return html+end;
}
function send(layer,action,more={}){layer.frame?.contentWindow?.postMessage({layerCommand:layer.id,token:layer.token,action,...more},'*');}
function cancelImport(candidate){
 if(!candidate||stagedImports.get(candidate.id)!==candidate)return;
 stagedImports.delete(candidate.id);
 clearTimeout(candidate.loadTimer);
 candidate.abort?.abort();candidate.frame?.remove();candidate.bitmap?.close();candidate.fx?.dispose();
 candidate.frame=null;candidate.bitmap=null;candidate.fx=null;
}
function rejectImport(candidate,error){
 if(stagedImports.get(candidate.id)!==candidate)return;
 const assessment=error?.assessment||candidate.compat;
 const name=assessment?.name||candidate.name;
 const reason=assessment?.status==='UNSUPPORTED'?assessment.reason:String(error?.message||error);
 cancelImport(candidate);
 reportImportError(layers[candidate.id-1],name,reason,candidate.token,assessment?.status==='UNSUPPORTED'?'UNSUPPORTED':'FAILED');
 placeholder();renderLayerRack();renderEditor();
}
function kill(layer){
 const staged=stagedImports.get(layer.id);if(staged)cancelImport(staged);
 clearTimeout(layer.loadTimer);layer.abort?.abort();layer.abort=null;
 layer.frame?.remove();layer.frame=null;layer.bitmap?.close();layer.bitmap=null;
 layer.fx?.dispose();layer.fx=null;dropB(layer);layer.pending=false;layer.firstFrame=false;
 layer.loading=false;layer.manifest=null;layer.role=null;layer.state=null;layer.alpha={};
 layer.name='';layer.drawCost=0;layer.failedImport=null;layer.lastImportToken=0;layer.token++;
}
function clearLayer(layer){
 kill(layer);if(active()===layer)editorSlot='A';layer.catalogueCategory='generator';layer.catalogueToolId='';if(active()===layer)syncCataloguePicker();if(!loaded().length){running=false;cancelAnimationFrame(raf);raf=0;ui.play.textContent='PAUSE';resetPerf();}
 dirty=true;renderLayerRack();renderEditor();placeholder();paint();info('Cleared L'+layer.id);
}
function beginLoad(layer,name){
 const prior=stagedImports.get(layer.id);if(prior)cancelImport(prior);
 const candidate={id:layer.id,slot:editorSlot,token:++importCounter,name,frame:null,bitmap:null,fx:null,
  manifest:null,role:null,state:null,alpha:{},abort:null,loadTimer:0,compat:null,loading:true};
 stagedImports.set(layer.id,candidate);
 layer.lastImportToken=candidate.token;layer.failedImport=null;renderLayerRack();
 candidate.loadTimer=setTimeout(()=>rejectImport(candidate,Error('No first frame after 16 seconds. This HTML may be blocking the browser.')),16000);
 compatGuidance.hidden=true;
 placeholder();info('Inspecting '+name+' for L'+layer.id+' (current layer preserved)…');
 log('L'+layer.id+' staging '+name);
 return candidate;
}
function openLayer(candidate,html,name){
 if(stagedImports.get(candidate.id)!==candidate)return;
 if(html.length>2*1024*1024)throw Error('Maximum HTML size is 2 MB.');
 const frame=document.createElement('iframe');frame.className='pg-layer-frame';frame.setAttribute('sandbox','allow-scripts');
 frame.setAttribute('referrerpolicy','no-referrer');frame.title='Staged isolated L'+candidate.id+' HTML renderer';
 frame.setAttribute('aria-hidden','true');frame.srcdoc=safeHtml(html,candidate.id,candidate.token);
 candidate.frame=frame;ui.frameHost.append(frame);
 info('Inspecting L'+candidate.id+' manifest (current layer retained)…');
}
async function local(file){
 const layer=active();if(!file)return;
 if(!/\.html?$/i.test(file.name)&&file.type!=='text/html'){invalidFile(layer,file.name,'Choose an HTML file.');return;}
 if(file.size>2*1024*1024){invalidFile(layer,file.name,'Maximum HTML size is 2 MB.');return;}
 const candidate=beginLoad(layer,file.name);
 try{const content=await file.text();if(stagedImports.get(candidate.id)===candidate)openLayer(candidate,content,file.name);}
 catch(e){rejectImport(candidate,e);}
}
ui.file.addEventListener('change',()=>{if(ui.file.files[0])local(ui.file.files[0]);ui.file.value='';});ui.file.previousElementSibling?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ui.file.click();}});
for(const evt of ['dragenter','dragover'])ui.drop.addEventListener(evt,e=>{e.preventDefault();ui.drop.classList.add('drag')});
for(const evt of ['dragleave','drop'])ui.drop.addEventListener(evt,e=>{e.preventDefault();ui.drop.classList.remove('drag')});
ui.drop.addEventListener('drop',e=>{if(e.dataTransfer.files[0])local(e.dataTransfer.files[0]);});
function syncCataloguePicker(){
 const layer=active(),isB=editorSlot==='B';ui.category.disabled=isB;ui.category.value=isB?'effect':layer.catalogueCategory;
 const empty=document.createElement('option');empty.value='';empty.textContent='Select a tool…';
 ui.select.replaceChildren(empty);
 for(const tool of catalogue.filter(t=>t.toolType===(isB?'effect':layer.catalogueCategory))){
  const opt=document.createElement('option');opt.value=tool.toolId;opt.textContent=tool.name+' · '+(tool.publicVersion||tool.version);ui.select.append(opt);
 }
 ui.select.value=isB?layer.bPicker:layer.catalogueToolId;
 if(ui.select.selectedIndex<0)ui.select.value='';
 ui.load.disabled=!ui.select.value;
}
window.IndexCatalogues.load().then(data=>{catalogue=data.tools||[];syncCataloguePicker();}).catch(e=>log('Catalogue unavailable: '+e.message));
ui.category.addEventListener('change',()=>{if(editorSlot==='B')return;active().catalogueCategory=ui.category.value;active().catalogueToolId='';syncCataloguePicker();});
ui.select.addEventListener('change',()=>{if(editorSlot==='B')active().bPicker=ui.select.value;else active().catalogueToolId=ui.select.value;ui.load.disabled=!ui.select.value;});
ui.load.addEventListener('click',async()=>{
 const item=catalogue.find(t=>t.toolId===ui.select.value);if(!item)return;
 const layer=active(),candidate=beginLoad(layer,item.name);candidate.catalogueToolId=item.toolId;ui.load.disabled=true;
 try{
  const ctrl=new AbortController();candidate.abort=ctrl;
  const r=await fetch(item.file,{cache:'no-store',signal:ctrl.signal});
  if(!r.ok)throw Error('HTTP '+r.status);
  const content=await r.text();
  if(stagedImports.get(candidate.id)===candidate)openLayer(candidate,content,item.name);
 }catch(err){rejectImport(candidate,err);}
 finally{ui.load.disabled=!ui.select.value;}
});
function paramsFrom(manifest){const state={time:clock},alpha={};for(const p of manifest.params)state[p.key]=Number(p.default);for(const c of manifest.colors){state[c.key]=c.default;alpha[c.key]=1;}return {state,alpha};}
function commitCandidate(candidate){
 if(stagedImports.get(candidate.id)!==candidate)return;
 const layer=layers[candidate.id-1];
 if(candidate.slot==='B'){
  if(layer.role!=='effect-webgl2'||candidate.role!=='effect-webgl2')throw Error('FX B requires an active WebGL2 FX A and a WebGL2 effect.');
  stagedImports.delete(candidate.id);clearTimeout(candidate.loadTimer);candidate.abort=null;
  const previous=layer.fxB;layer.fxB={id:layer.id,role:'effect-webgl2',manifest:candidate.manifest,fx:candidate.fx,state:candidate.state,alpha:candidate.alpha,name:candidate.manifest.name||candidate.name,opacity:previous?.opacity??1,blend:'normal',loading:false,visible:true};
  candidate.fx=null;candidate.frame?.remove();candidate.frame=null;previous?.fx?.dispose();
  layer.bPicker=candidate.catalogueToolId||'';layer.failedImport=null;layer.lastImportToken=candidate.token;
  if(active()===layer)syncCataloguePicker();renderLayerRack();renderEditor();placeholder();dirty=true;
  info('L'+layer.id+' FX B ready: '+layer.fxB.name);log('L'+layer.id+' FX B SUPPORTED · effect-webgl2');
  if(!running)paint();else if(!raf)raf=requestAnimationFrame(tick);
  return;
 }
 stagedImports.delete(candidate.id);clearTimeout(candidate.loadTimer);candidate.abort=null;
 // Preserve B only for a successful replacement by another WebGL2 FX.
 const retainedB=candidate.role==='effect-webgl2'?layer.fxB:null,retainedPicker=layer.bPicker;
 if(retainedB)layer.fxB=null;
 kill(layer);
 if(retainedB){layer.fxB=retainedB;layer.bPicker=retainedPicker;}
 if(active()===layer&&candidate.role!=='effect-webgl2')editorSlot='A';
 layer.token=candidate.token;layer.lastImportToken=candidate.token;layer.frame=candidate.frame;layer.bitmap=candidate.bitmap;
 layer.fx=candidate.fx;layer.manifest=candidate.manifest;layer.role=candidate.role;
 layer.state=candidate.state;layer.alpha=candidate.alpha;layer.name=candidate.manifest.name||candidate.name;
 if(layer.manifest.effect?.composition==='replace'&&layer.blend!=='normal'){layer.blend='normal';log('L'+layer.id+' Replacement FX A requires NORMAL; blend changed to NORMAL.');}
 layer.catalogueCategory=candidate.role==='generator'?'generator':'effect';layer.catalogueToolId=candidate.catalogueToolId||'';
 if(active()===layer)syncCataloguePicker();
 layer.firstFrame=true;layer.loading=false;layer.pending=false;layer.drawCost=candidate.drawCost||0;
 candidate.frame=null;candidate.bitmap=null;candidate.fx=null;
 if(layer.role==='effect'&&gpuLab){
  // Other WebGL2 FX were ruled out by the nonmutating preflight.
  gpuLab.dispose();gpuLab=null;gpuDisabled=true;
  log('Legacy FX enabled Canvas2D mode. Reload to reactivate WebGL2.');
 }
 renderLayerRack();if(active()===layer)renderEditor();placeholder();dirty=true;
 if(!running&&layers.filter(x=>x.manifest).length===1){running=true;ui.play.textContent='PAUSE';resetPerf();}
 const fallback=candidate.compat?.status==='SUPPORTED_WITH_FALLBACK';
 info('L'+layer.id+' ready: '+layer.name+(fallback?' · Numeric slider fallback: '+candidate.compat.reason:''));
 if(layer.role==='generator')log('L'+layer.id+' first frame displayed');
 log('L'+layer.id+' '+(fallback?'SUPPORTED_WITH_FALLBACK':'SUPPORTED')+' · '+layer.role+(candidate.native?' · INDEX_NATIVE':' · LEGACY'));
 if(!running)paint();else if(!raf)raf=requestAnimationFrame(tick);
}
function prepareCandidate(candidate,raw){
 const existing=layers[candidate.id-1];
 const assessment=window.IndexImportPreflight.assess(raw.manifest,{
  filename:candidate.name,native:raw.native,nativeControls:true,
  enableOriginalInput:true,enableAdvancedPasses:true,enableReplacement:true,enableClockBindings:true,enablePassHistory:true,enableChainHistory:true,enableTracking:true,hasDraw:raw.hasDraw,hasResize:raw.hasResize,forceClassic:gpuDisabled,
  otherGpuFX:layers.some(l=>l!==existing&&l.role==='effect-webgl2'&&l.fx)
 });
 candidate.compat=assessment;
 if(assessment.status==='UNSUPPORTED'){
  const e=Error(assessment.reason);e.assessment=assessment;throw e;
 }
 const manifest=normalize(raw.manifest),role=assessment.role;
 if(candidate.slot==='B'&&(existing.role!=='effect-webgl2'||role!=='effect-webgl2'))throw Error('FX B accepts WebGL2 effects only; FX A and B preserved.');
 candidate.manifest=manifest;candidate.role=role;candidate.native=raw.native;
 const defaults=paramsFrom(manifest);candidate.state=defaults.state;candidate.alpha=defaults.alpha;
 if(role==='generator'){
  ensureGPU(); // Preserve the existing default automatic WebGL2 mode for supported generators.
  // Candidate draws in an isolated iframe until its first ImageBitmap succeeds.
  send(candidate,'resize',{width:canvasW,height:canvasH});
  candidate.state.time=clock;
  send(candidate,'draw',{state:{...candidate.state},context:{colorOpacity:{...candidate.alpha}}});
  return;
 }
 if(role==='effect-webgl2'){
  ensureGPU();
  if(!gpuLab)throw Error('This FX requires an available WebGL2 renderer. Try a WebGL2-capable browser.');
  candidate.fx=gpuLab.createFX('L'+candidate.id+'-'+candidate.slot+'-IMPORT'+candidate.token,manifest.effect);
 }else{
  candidate.fx=makeFx(manifest.effect.fragment);
  candidate.fx.manifest=manifest;
  candidate.fx.resize(canvasW,canvasH);
 }
 commitCandidate(candidate);
}
window.addEventListener('message',event=>{
 const msg=event.data;
 if(!msg||!Number.isInteger(msg.indexPlaygroundLayer)||msg.indexPlaygroundLayer<1||msg.indexPlaygroundLayer>5)return;
 const id=msg.indexPlaygroundLayer;
 const candidate=stagedImports.get(id);
 if(candidate&&event.source===candidate.frame?.contentWindow&&msg.token===candidate.token){
  if(msg.type==='error'){rejectImport(candidate,Error(String(msg.data).slice(0,1300)));return;}
  if(msg.type==='ready'){try{prepareCandidate(candidate,msg.data)}catch(e){rejectImport(candidate,e);}return;}
  if(msg.type==='frame'){
   if(candidate.role!=='generator'){msg.bitmap?.close?.();rejectImport(candidate,Error('Unexpected generator frame before manifest preflight.'));return;}
   candidate.bitmap=msg.bitmap;candidate.drawCost=Number(msg.data?.drawMs)||0;
   if(!candidate.bitmap){rejectImport(candidate,Error('Generator did not produce a transferable frame.'));return;}
   commitCandidate(candidate);return;
  }
  msg.bitmap?.close?.();return;
 }
 const layer=layers[id-1];
 if(event.source!==layer.frame?.contentWindow||msg.token!==layer.token){msg.bitmap?.close?.();return;}
 if(msg.type==='error'){layer.pending=false;layer.loading=false;clearTimeout(layer.loadTimer);fail(String(msg.data).slice(0,1300),layer);renderLayerRack();placeholder();return;}
 if(msg.type==='ready'){/* Already activated through staging; ignore duplicate ready. */return;}
 if(msg.type==='frame'){
  if(layer.bitmap&&layer.bitmap!==msg.bitmap)layer.bitmap.close();
  layer.bitmap=msg.bitmap;layer.pending=false;layer.drawCost=Number(msg.data?.drawMs)||0;
  const wasFirst=!layer.firstFrame;
  if(wasFirst){layer.firstFrame=true;layer.loading=false;clearTimeout(layer.loadTimer);info('L'+layer.id+' first frame ready: '+layer.name);log('L'+layer.id+' first frame displayed');}
  if(wasFirst){placeholder();renderLayerRack();}dirty=true;if(!running)paint();
 }
});
function resizeOne(layer){if(layer.role==='generator')send(layer,'resize',{width:canvasW,height:canvasH});else if(layer.role==='effect')layer.fx?.resize(canvasW,canvasH);}
function resize(){const rect=ui.surface.getBoundingClientRect();const scale=Math.min(1.5,window.devicePixelRatio||1);const w=Math.max(1,Math.round(rect.width*scale)),h=Math.max(1,Math.round(rect.height*scale));
 if(w===canvasW&&h===canvasH)return;canvasW=w;canvasH=h;ui.composite.width=w;ui.composite.height=h;
 for(const l of layers)resizeOne(l);
 for(const c of stagedImports.values())if(c.role==='generator'){send(c,'resize',{width:canvasW,height:canvasH});send(c,'draw',{state:{...c.state},context:{colorOpacity:{...c.alpha}}});}
 dirty=true;if(!running)paint();}
const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(ui.surface);
function choose(index,slot='A'){selected=index;editorSlot=slot==='B'&&active().role==='effect-webgl2'?'B':'A';updateLoadTarget();
 syncCataloguePicker();renderLayerRack();renderEditor();}
function renderLayerRack(){const focus=document.activeElement,id=focus?.dataset?.focusKey;
 ui.layers.replaceChildren();for(const layer of layers){const failed=layer.failedImport;const card=document.createElement('div');card.className='pg-layer-card'+(selected===layer.id-1?' is-active':'')+(layer.loading?' is-loading':'')+(failed?' is-import-error':'');
 const top=document.createElement('div');top.className='pg-layer-top';
 const pick=document.createElement('button');pick.type='button';pick.className='pg-layer-pick';pick.dataset.focusKey='pick-'+layer.id;pick.setAttribute('aria-pressed',String(selected===layer.id-1));pick.setAttribute('aria-label','Select L'+layer.id+(failed?', failed import: '+failed.name+'; active: '+(layer.name||'none'):(layer.name?', '+layer.name:'')));pick.addEventListener('click',()=>choose(layer.id-1));
 const number=document.createElement('span');number.className='pg-layer-number';number.textContent='L'+layer.id;
 const tool=document.createElement('span');tool.className='pg-layer-name'+(failed?' pg-layer-name-failed':'');tool.title=failed?'Import failed: '+failed.name+' — '+failed.reason+'; active: '+(layer.name||'none'):(layer.name||'Empty');
 if(failed){
  const mark=document.createElement('span');mark.className='pg-layer-error-icon';mark.textContent='!';mark.setAttribute('aria-hidden','true');
  tool.append(mark,document.createTextNode(failed.name));
  const retained=document.createElement('span');retained.className='pg-layer-retained';retained.textContent=layer.name?'ACTIVE: '+layer.name:'NO ACTIVE TOOL';retained.title=layer.name||'No active tool';
  pick.append(number,tool,retained);
 }else{tool.textContent=layer.loading?'LOADING…':layer.name||'EMPTY LAYER';pick.append(number,tool);}
 const actions=document.createElement('div');actions.className='pg-layer-actions';
 const eye=document.createElement('button');eye.type='button';eye.className='pg-layer-visibility';eye.textContent=layer.visible?'ON':'OFF';eye.dataset.focusKey='vis-'+layer.id;eye.setAttribute('aria-pressed',String(layer.visible));eye.title='L'+layer.id+' visibility';eye.addEventListener('click',()=>{layer.visible=!layer.visible;dirty=true;renderLayerRack();placeholder();paint();});
 const clear=document.createElement('button');clear.type='button';clear.className='pg-layer-clear';clear.textContent='×';clear.dataset.focusKey='clear-'+layer.id;clear.disabled=!layer.manifest&&!layer.loading&&!failed;clear.title='Clear L'+layer.id;clear.setAttribute('aria-label','Clear L'+layer.id);clear.addEventListener('click',()=>clearLayer(layer));
 actions.append(eye,clear);top.append(pick,actions);
 const row=document.createElement('div');row.className='pg-opacity-row';
 const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.value=String(Math.round(layer.opacity*100));slider.className='pg-opacity-slider';slider.dataset.focusKey='opacity-'+layer.id;slider.setAttribute('aria-label','L'+layer.id+' opacity percentage');
 const numeric=document.createElement('input');numeric.type='number';numeric.min='0';numeric.max='100';numeric.step='1';numeric.value=slider.value;numeric.className='pg-opacity-number';numeric.dataset.focusKey='num-'+layer.id;numeric.setAttribute('aria-label','L'+layer.id+' opacity percentage');
 const updateOpacity=value=>{const num=Number(value);const current=Math.round(layer.opacity*100);const pct=value===''||!Number.isFinite(num)?current:Math.round(clamp(num,0,100));layer.opacity=pct/100;slider.value=String(pct);numeric.value=String(pct);dirty=true;if(!running){if(pct>0&&layer.role==='generator'&&!layer.bitmap)requestDraw(layer);paint();}};
 slider.addEventListener('input',()=>updateOpacity(slider.value));numeric.addEventListener('change',()=>updateOpacity(numeric.value));
 const perc=document.createElement('span');perc.textContent='%';row.append(slider,numeric,perc);
 const blend=document.createElement('select');blend.className='pg-blend-select';blend.dataset.focusKey='blend-'+layer.id;blend.setAttribute('aria-label','L'+layer.id+' blend mode');for(const [v,n] of [['normal','NORMAL'],['add','ADD'],['multiply','MULTIPLY'],['screen','SCREEN']]){const o=document.createElement('option');o.value=v;o.textContent=n;blend.append(o);}blend.value=layer.blend;if(layer.manifest?.effect?.composition==='replace'){blend.disabled=true;blend.title='Replacement FX A requires NORMAL blend';}blend.addEventListener('change',()=>{layer.blend=blend.value;dirty=true;if(!running)paint();});
 card.append(top);
 if(layer.role==='effect-webgl2'){
  row.title='FX A Dry/Wet';slider.setAttribute('aria-label','L'+layer.id+' FX A Dry/Wet percentage');numeric.setAttribute('aria-label','L'+layer.id+' FX A Dry/Wet numeric percentage');
  const dual=document.createElement('div');dual.className='pg-dual-fx';
  const a=document.createElement('button');a.type='button';a.textContent='FX A / '+layer.name;a.title=a.textContent;a.dataset.focusKey='fx-a-'+layer.id;a.setAttribute('aria-pressed',String(selected===layer.id-1&&editorSlot==='A'));a.addEventListener('click',()=>choose(layer.id-1,'A'));
  const b=document.createElement('button');b.type='button';b.textContent=layer.fxB?'FX B / '+layer.fxB.name:'+ FX B';b.dataset.focusKey='fx-b-'+layer.id;b.title=b.textContent;b.setAttribute('aria-pressed',String(selected===layer.id-1&&editorSlot==='B'));b.addEventListener('click',()=>choose(layer.id-1,'B'));
  const aSection=document.createElement('div');aSection.className='pg-fx-section';
  const aLabel=document.createElement('span');aLabel.className='pg-fx-wet-label';aLabel.textContent='DRY/WET A';
  aSection.append(a,aLabel,row);dual.append(aSection);
  const bSection=document.createElement('div');bSection.className='pg-fx-section';
  const bHeader=document.createElement('div');bHeader.className='pg-fx-heading';bHeader.append(b);bSection.append(bHeader);
  if(layer.fxB){
   const instance=layer.fxB;
   const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.className='pg-fx-remove';remove.setAttribute('aria-label','Remove L'+layer.id+' FX B');remove.addEventListener('click',()=>removeB(layer));bHeader.append(remove);
   const label=document.createElement('span');label.className='pg-fx-wet-label';label.textContent='DRY/WET B';
   const wetRow=document.createElement('div');wetRow.className='pg-opacity-row pg-fx-b-wet';
   const wet=document.createElement('input');wet.type='range';wet.min='0';wet.max='100';wet.step='1';wet.value=String(Math.round(instance.opacity*100));wet.className='pg-opacity-slider';wet.dataset.focusKey='wet-b-'+layer.id;wet.setAttribute('aria-label','L'+layer.id+' FX B Dry/Wet percentage');
   const value=document.createElement('input');value.type='number';value.min='0';value.max='100';value.step='1';value.value=wet.value;value.className='pg-opacity-number';value.dataset.focusKey='num-b-'+layer.id;value.setAttribute('aria-label','L'+layer.id+' FX B Dry/Wet numeric percentage');
   const pctMark=document.createElement('span');pctMark.textContent='%';
   const updateB=raw=>{if(layer.fxB!==instance)return;const n=Number(raw);const pct=raw===''||!Number.isFinite(n)?Math.round(instance.opacity*100):Math.round(clamp(n,0,100));instance.opacity=pct/100;wet.value=value.value=String(pct);dirty=true;if(!running)paint();};
   wet.addEventListener('input',()=>updateB(wet.value));value.addEventListener('change',()=>updateB(value.value));
   wetRow.append(wet,value,pctMark);bSection.append(label,wetRow);
  }
  dual.append(bSection);card.append(dual);
 }else card.append(row);
 card.append(blend);ui.layers.append(card);}
 if(id){const item=ui.layers.querySelector(`[data-focus-key="${id}"]`);item?.focus({preventScroll:true});}
 updateLoadTarget();
}
function renderEditor(){const l=editor();
 const historyReset=$('pg-reset-fx-history');
 if(historyReset)historyReset.hidden=!(l.role==='effect-webgl2'&&l.fx?.stats()?.history);
 ui.paramsLayer.textContent=targetLabel();ui.colorsLayer.textContent=targetLabel();ui.title.textContent=l.manifest?.name||l.name||'NO TOOL';ui.play.disabled=!layers.some(layer=>layer.manifest);ui.reset.disabled=!l.manifest;
 const build=(target,items,isColor)=>{target.replaceChildren();if(!items.length){const p=document.createElement('p');p.textContent=l.loading?'Loading tool…':'None exposed.';target.append(p);return;}
 for(const item of items){const row=document.createElement('div');row.className='pg-control'+(isColor?' pg-color':'');const head=document.createElement('div');head.className='pg-control-label';const label=document.createElement('span');label.textContent=item.label||item.key;const output=document.createElement('output');output.textContent=l.state[item.key];head.append(label,output);row.append(head);
 if(isColor){const picker=document.createElement('input');picker.type='color';picker.value=l.state[item.key];picker.setAttribute('aria-label',(item.label||item.key)+' color');picker.addEventListener('input',()=>{l.state[item.key]=picker.value;output.textContent=picker.value;dirty=true;if(!running)requestSingle(l);});row.append(picker);if(l.manifest.effect?.composition==='replace'&&l.manifest.capabilities?.supports?.colorOpacity===false){target.append(row);continue;}}
 const discrete=!isColor&&window.IndexNumericControls.create(item,l.state[item.key],value=>{l.state[item.key]=value;output.textContent=value;dirty=true;if(!running)requestSingle(l);});if(discrete){row.append(discrete);target.append(row);continue;}
 const range=document.createElement('input');range.type='range';range.min=isColor?0:item.min;range.max=isColor?1:item.max;range.step=isColor?.01:item.step;range.value=isColor?l.alpha[item.key]:l.state[item.key];range.setAttribute('aria-label',(item.label||item.key)+(isColor?' opacity':''));range.addEventListener('input',()=>{if(isColor)l.alpha[item.key]=Number(range.value);else{l.state[item.key]=Number(range.value);output.textContent=range.value;}dirty=true;if(!running)requestSingle(l);});row.append(range);target.append(row);}
 };
 build(ui.params,l.manifest?.params||[],false);build(ui.colors,l.manifest?.colors||[],true);
 requestAnimationFrame(matchParameterHeight);
}
function matchParameterHeight(){if(window.innerWidth<=900){ui.stage.style.minHeight='';return;}ui.stage.style.minHeight=Math.max(340,Math.ceil(ui.params.getBoundingClientRect().height))+'px';}
const obsParams=new ResizeObserver(matchParameterHeight);obsParams.observe(ui.params);window.addEventListener('resize',matchParameterHeight,{passive:true});
function requestSingle(l){if(l.role==='generator')requestDraw(l);else paint();}
function requestDraw(l){if(!l.manifest||l.pending||!l.visible||l.opacity<=0||l.role!=='generator'||!l.frame)return;
 l.pending=true;l.state.time=clock;send(l,'draw',{state:{...l.state},context:{colorOpacity:{...l.alpha}}});}
function blendOp(name){return {normal:'source-over',add:'lighter',multiply:'multiply',screen:'screen'}[name]||'source-over';}
function paint(){if(!canvasW||!canvasH)return;const started=performance.now();ctx.clearRect(0,0,canvasW,canvasH);
 background.fill(ctx,canvasW,canvasH);
 for(const l of layers){if(!l.visible||!l.manifest||l.loading||l.opacity<=0)continue;
  if(l.role==='generator'){if(!l.bitmap)continue;ctx.save();ctx.globalAlpha=l.opacity;ctx.globalCompositeOperation=blendOp(l.blend);ctx.drawImage(l.bitmap,0,0,canvasW,canvasH);ctx.restore();}
  else if(l.role==='effect'&&l.fx){try{const result=l.fx.draw(ui.composite,l.state,l.alpha);if(!result)continue;
   // Keep the lower composite while applying the effect as a strength-controlled layer.
   ctx.save();ctx.globalAlpha=l.opacity;ctx.globalCompositeOperation=blendOp(l.blend);ctx.drawImage(result,0,0,canvasW,canvasH);ctx.restore();
  }catch(e){fail('FX processing: '+e.message,l);l.visible=false;renderLayerRack();}}
 }
 if(gpuLab){
   try{gpuLab.render(background.stack(renderStack()),canvasW,canvasH,{running,time:clock,frameId:gpuFrameId});}
   catch(e){
    gpuLab.dispose();gpuLab=null;
    fail('WebGL2 lab disabled; legacy Canvas2D retained (GPU-only FX bypassed): '+e.message);
   }
  }
 dirty=false;paintCount++;const childCpu=layers.reduce((a,l)=>a+(l.visible&&l.role==='generator'?l.drawCost:0),0);frameCosts.push(Math.max(0,performance.now()-started)+childCpu);if(frameCosts.length>90)frameCosts.shift();
}
function tick(now){if(!running){raf=0;return;}if(previousTick){const d=now-previousTick;if(d>=4&&d<80){autoTicks.push(d);if(autoTicks.length>60)autoTicks.shift();}}previousTick=now;
 if(last)clock+=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
 const cap=fpsCap(),interval=cap?1000/cap:0;if(!cap||!scheduledAt||now-scheduledAt>=interval-.75){scheduledAt=now;
  for(const l of layers){if(l.state)l.state.time=clock;if(l.role==='generator')requestDraw(l);}if(visibleReady()){gpuFrameId++;paint();}}
 updatePerf(now);raf=requestAnimationFrame(tick);
}
ui.play.addEventListener('click',()=>{if(!loaded().length)return;running=!running;ui.play.textContent=running?'PAUSE':'PLAY';cancelAnimationFrame(raf);raf=0;last=0;previousTick=0;resetPerf();if(running){ui.perf.dataset.health='monitoring';raf=requestAnimationFrame(tick);}else{ui.perf.dataset.health='paused';gauge('fps','0.0','',0,'paused');}});
ui.reset.addEventListener('click',()=>{const l=editor();if(!l.manifest)return;const defaults=paramsFrom(l.manifest);l.state=defaults.state;l.state.time=clock;l.alpha=defaults.alpha;renderEditor();if(!running)requestSingle(l);info('L'+l.id+' reset to manifest defaults.');});
$('pg-copy-log').addEventListener('click',async()=>{
 const button=$('pg-copy-log'),content=ui.log.textContent;
 let copied=false;
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(content);copied=true;}}catch(_){}
 if(!copied){
  const textarea=document.createElement('textarea');textarea.value=content;textarea.style.cssText='position:fixed;left:-9999px;top:-9999px';
  document.body.append(textarea);textarea.focus();textarea.select();
  try{copied=document.execCommand('copy');}catch(_){}
  textarea.remove();
 }
 button.textContent=copied?'COPIED':'COPY FAILED';
 button.title=copied?'Full event log copied':'Select the log manually to copy';
});
$('pg-clear').addEventListener('click',()=>{ui.log.textContent='';$('pg-copy-log').textContent='COPY LOG';});
function makeFx(fragment){const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable.');
 try{
 const vertex='attribute vec2 aPos;attribute vec2 aUV;varying vec2 vUV;void main(){vUV=aUV;gl_Position=vec4(aPos,0.,1.);}';
 function compile(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error('GLSL: '+error);}return shader;}
 const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);const prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('Shader link: '+gl.getProgramInfoLog(prog));
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,0,0,1,-1,1,0,-1,1,0,1,1,1,1,1]),gl.STATIC_DRAW);
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const uniform=name=>gl.getUniformLocation(prog,name);
 return {canvas,resize(w,h){canvas.width=w;canvas.height=h;},draw(input,state,alpha){if(!canvas.width||!canvas.height)return null;gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  for(const [name,offset] of [['aPos',0],['aUV',8]]){const loc=gl.getAttribLocation(prog,name);if(loc>=0){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,16,offset);}}
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input);
  if(uniform('uInput')!==null)gl.uniform1i(uniform('uInput'),0);if(uniform('uResolution')!==null)gl.uniform2f(uniform('uResolution'),canvas.width,canvas.height);if(uniform('uTime')!==null)gl.uniform1f(uniform('uTime'),state.time||0);
  for(const p of this.manifest.params){const n=uniform('u_'+p.key);if(n!==null)gl.uniform1f(n,state[p.key]);}
  for(const c of this.manifest.colors){const n=uniform('u_'+c.key);if(n!==null){const hex=state[c.key],rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);gl.uniform4f(n,...rgb,alpha[c.key]??1);}}
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return canvas;
 },manifest:null,dispose(){gl.deleteTexture(tex);gl.deleteBuffer(buf);gl.deleteProgram(prog);}};
 }catch(e){try{gl.getExtension('WEBGL_lose_context')?.loseContext();}catch(_){}throw e;}
}
// Each effect uses the actual lower-layer composite as its uInput texture.
// The layer's own runtime is never allowed to make network requests.
// No page data is persisted or uploaded: reload starts a fresh five-layer session.
renderLayerRack();renderEditor();placeholder();resetPerf();resize();
// Optional local recorder. No coupling to the render loop.
try {
 window.IndexAFERecorder?.attach({snapshot:()=>{
  const slot=x=>x?{name:x.name,role:x.role,blend:x.blend,opacity:x.opacity,version:x.manifest?.version??null,token:x.token??null,toolId:x.manifest?.effect?.moduleId??x.catalogueToolId??null,state:x.state?Object.fromEntries(Object.entries(x.state).filter(([k])=>k!=='time')):null,alpha:{...x.alpha},fx:x.fx?.stats?.()??null}:null;
  return {running,clock,frameId:gpuFrameId,selected:active().id,editorSlot,fpsTarget:ui.fpsTarget.value,canvas:{width:canvasW,height:canvasH},background:{enabled:background.enabled,color:$('pg-bg-color').value},gpu:gpuLab?.getStats()??null,performance:{fps:ui.perfFps.textContent,cpu:ui.perfCpu.textContent,budget:ui.perfBudget.textContent},layers:layers.map(l=>({id:l.id,visible:l.visible,failedImport:l.failedImport?{...l.failedImport}:null,A:slot(l),B:slot(l.fxB)})),diagnostics:ui.log.textContent.slice(-12000)};
 }});
} catch(e){console.warn('Optional recorder unavailable',e);}
})();

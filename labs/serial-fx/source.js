/* Source adapters copied from frozen Performance Laboratory 0.3.0; no original changes. */
(function(){'use strict';const P=IndexGlobalProtocol,fixturePath='labs/global-performance/fixture.png';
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

window.IndexSerialSource={generator,image};
})();

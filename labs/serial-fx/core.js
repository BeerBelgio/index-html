/* QA-03: exercise two existing compositor layers, not a new FX-chain production contract. */
(function(root){'use strict';const P=IndexSerialPlan,Q=IndexFXQA,G=IndexGlobalProtocol;
 const ensure=h=>P.check(!h.stop?.()&&!document.hidden,'STOPPED');
 const sleep=()=>new Promise(r=>setTimeout(r,0));
 function nextRAF(h){ensure(h);return new Promise((ok,bad)=>{let raf,timer;const done=(err,ts)=>{clearTimeout(timer);cancelAnimationFrame(raf);err?bad(err):ok(ts);};raf=requestAnimationFrame(ts=>{try{ensure(h);done(null,ts);}catch(e){done(e);}});timer=setTimeout(()=>done(Error(document.hidden||h.stop?.()?'STOPPED':'RAF_TIMEOUT')),2500);});}
 const summarize=values=>({...Q.summary(values),samples:values.slice()});
 async function run(job,inv,h){let engine,gl,src,timer,canvas;const instances=[],checks=[],meta={},out={...job,status:'FAIL',checks};
  const check=(name,pass,details=null)=>{checks.push({name,pass:!!pass,details});P.check(pass,name);};
  let diagnostic=null,dryBytes=null,cleanupErrors=[];
  try{
   ensure(h);const tools=job.chain.map(id=>inv.f.find(t=>t.toolId===id));P.check(tools.every(Boolean),'Unknown FX');const mods=[];for(const tool of tools){const m=await Q.load(tool);P.check(m.sha256===inv.hashes[tool.file],'FX hash mismatch');mods.push(m);}
   const defs=mods.map(m=>m.manifest.effect),estimate=P.bytes(job.width,job.height,defs);P.check(estimate<=128*1024*1024,'Texture budget exceeded');
   out.modules=mods.map((m,i)=>({id:job.chain[i],instanceId:'serial-'+i,sha256:m.sha256,version:m.manifest.effect.moduleVersion,passes:m.manifest.effect.passes.length,history:m.manifest.effect.history,state:IndexFXPreview.defaults(m.manifest)}));
   const reference=inv.g.find(t=>t.toolId===G.REF);
   src=job.source==='moving'?await Q.source('moving',job.width,job.height):job.source==='generator'?await IndexSerialSource.generator(reference,job.width,job.height,inv.hashes[reference.file],meta):await IndexSerialSource.image(job.width,job.height,inv.hashes[IndexGlobalRuntime.fixturePath],meta);
   out.input=job.source==='moving'?{kind:'deterministic-moving-chart',protocol:'QA-01 original chart',sourceCoreHash:inv.hashes['labs/fx-qa-core.js']}:meta;
   engine=IndexWebGL2Lab.create({surface:h.surface,legacyCanvas:h.legacy,emptyElement:h.end,onDiagnostic:(id,m)=>{diagnostic=id+': '+m;}});canvas=h.surface.querySelector('#pg-gpu-lab');P.check(canvas,'Missing compositor canvas');gl=canvas.getContext('webgl2');P.check(gl,'WebGL2 unavailable');out.environment=Q.environment(gl);P.check(!h.expectedRenderer||out.environment.renderer===h.expectedRenderer,'GPU renderer changed');
   const gen={role:'generator',manifest:{},visible:true,opacity:1,blend:'normal'},layers=[];
   let frameId=0;
   function render(bitmap,selection,time,running,id,measure=false){ensure(h);gen.bitmap=bitmap;let q=null;try{if(measure)q=timer.begin();const start=performance.now();const ok=engine.render([gen,...selection],job.width,job.height,{time,running,frameId:id});const ms=performance.now()-start;P.check(ok&&!diagnostic&&!gl.isContextLost()&&instances.every(x=>!x.stats().error),diagnostic||'Render failure');return ms;}finally{if(q)timer.end(q);gen.bitmap=null;}}
   async function draw(frame,selection=layers,running=true,id=++frameId,measure=false){ensure(h);const start=performance.now(),time=frame/job.fps,bitmap=await src.bitmap(frame,time),sourceMs=performance.now()-start;try{const rendererMs=render(bitmap,selection,time,running,id,measure);return {sourceMs,rendererMs,pipelineMs:performance.now()-start};}finally{bitmap.close();}}
   await draw(0,[],false);P.check(canvas.width===job.width&&canvas.height===job.height,'Actual resolution mismatch');dryBytes=engine.getStats().textureBytesEstimate;out.actual={width:canvas.width,height:canvas.height};
   const begin=performance.now();for(let i=0;i<mods.length;i++){const m=mods[i].manifest,fx=engine.createFX('serial-'+i,m.effect);instances.push(fx);layers.push({role:'effect-webgl2',manifest:m,state:out.modules[i].state,visible:true,opacity:1,blend:'normal',alpha:{},fx});}out.compileAllocateCpuMs=performance.now()-begin;
   out.textureBytesEstimate=engine.getStats().textureBytesEstimate;out.fxTextureBytesEstimate=out.textureBytesEstimate-dryBytes;check('texture accounting',out.textureBytesEstimate===estimate,{estimated:estimate,actual:out.textureBytesEstimate});
   const stats=()=>instances.map(x=>x.stats());const frames=()=>stats().map(x=>x.frame);const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);const reset=()=>instances.forEach(x=>x.resetHistory());const pixels=()=>Q.sample(gl,canvas.width,canvas.height).pixels;
   if(job.kind==='benchmark'){
    for(let i=0;i<8;i++)await draw(i);reset();timer=Q.gpuTimer(gl);const n=Math.round(job.duration*job.fps),windowMs=n*1000/job.fps,source=[],renderer=[],pipeline=[],interval=[],attemptedSlots=[];let completed=0,overrun=0,late=0,last=-1,previous=null,stamp=await nextRAF(h),start=performance.now();
    while(true){const elapsed=performance.now()-start;if(previous!==null)interval.push(stamp-previous);previous=stamp;if(elapsed>=windowMs)break;const slot=P.slotAt(elapsed,job.fps);if(slot>last&&slot<n){last=slot;attemptedSlots.push(slot);const t=await draw(slot,layers,true,++frameId,true),end=performance.now()-start;source.push(t.sourceMs);renderer.push(t.rendererMs);pipeline.push(t.pipelineMs);if(end<=windowMs)completed++;else overrun++;if(end>(slot+1)*1000/job.fps)late++;if(end>=windowMs)break;}stamp=await nextRAF(h);}
    out.cadence={targetFps:job.fps,targetSlots:n,windowMs,completedInWindow:completed,missedSlots:n-completed,lateCompletions:late,overrun,attempted:attemptedSlots.length,attemptedSlots,completedPipelineFps:completed*1000/windowMs,observedElapsedMs:performance.now()-start,rafIntervalMs:summarize(interval)};
    out.sourceMs=summarize(source);out.rendererCpuMs=summarize(renderer);out.pipelineMs=summarize(pipeline);out.gpu=await timer.finish();check('cadence accounting',attemptedSlots.length>0&&attemptedSlots.length===completed+overrun&&attemptedSlots[0]===0&&attemptedSlots.every((s,i)=>i===0||s>attemptedSlots[i-1]));check('instance frame counts',frames().every(n=>n===attemptedSlots.length),frames());out.previewSha256=await Q.sha(pixels());out.finalStats=stats();
   }else if(job.kind==='functional'){
    reset();const n=180;for(let i=0;i<n;i++){await draw(i);if(i%12===0)await sleep();}const before=frames();check('both instances advance',eq(before,[n,n]),stats());const wet=pixels();out.wetSha256=await Q.sha(wet);out.finalSampleFrame=n-1;out.wetPreview=canvas.toDataURL('image/png');
    await draw(n-1,[],false);const dry=pixels();out.drySha256=await Q.sha(dry);out.dryWetDifference=P.difference(dry,wet);
    // Duplicate the last advancing ID, then pause. Drawing dry above increments local counter only.
    const duplicate=frameId-1;await draw(n-1,layers,true,duplicate);check('duplicate frame does not advance',eq(frames(),before),stats());await draw(n,layers,false);check('pause freezes both',eq(frames(),before),stats());
    layers[0].visible=false;await draw(n+1);check('hide A freezes only A',eq(frames(),[n,n+1]),stats());layers[0].visible=true;layers[1].visible=false;await draw(n+2);check('hide B freezes only B',eq(frames(),[n+1,n+1]),stats());layers[1].visible=true;
    layers.forEach(l=>l.opacity=0);await draw(n+3);const zero=pixels();check('zero wet advances both',eq(frames(),[n+2,n+2]),stats());await draw(n+3,[],false);check('zero wet equals dry',P.difference(zero,pixels()).changedPixelFraction===0);layers.forEach(l=>l.opacity=1);
    instances[0].resetHistory();check('reset A leaves B untouched',eq(frames(),[0,n+2]),stats());await draw(n+4);check('A resumes from reset; B continues',eq(frames(),[1,n+3]),stats());instances[1].resetHistory();check('reset B leaves A untouched',eq(frames(),[1,0]),stats());await draw(n+5);check('B resumes from reset; A continues',eq(frames(),[2,1]),stats());out.finalStats=stats();
   }else if(job.kind==='isolation'){
    // A runs with zero host wet; B receives the same chart as the B-only oracle.
    layers[0].opacity=0;reset();const trace=[];for(let i=0;i<24;i++){if(i===12)instances[0].resetHistory();await draw(i);if([0,11,12,23].includes(i))trace.push({frame:i,sha256:await Q.sha(pixels()),stats:stats()});if(i%6===0)await sleep();}check('independent history frame counts',eq(frames(),[12,24]),stats());
    reset();const oracle=[];for(let i=0;i<24;i++){await draw(i,[layers[1]]);if([0,11,12,23].includes(i))oracle.push({frame:i,sha256:await Q.sha(pixels()),stats:stats()});if(i%6===0)await sleep();}out.isolationTrace=trace;out.oracleTrace=oracle;check('B pixels match B-only oracle despite A reset',trace.every((x,i)=>x.sha256===oracle[i].sha256),{matched:trace.filter((x,i)=>x.sha256===oracle[i].sha256).length,total:trace.length});out.finalStats=stats();
   }else throw Error('Unknown job type');
   out.status='PASS';
  }catch(e){out.status=e.message==='STOPPED'?'STOPPED':'FAIL';out.error=String(e.message||e);}
  finally{
   function clean(label,fn){try{fn();}catch(e){cleanupErrors.push(label+': '+e.message);}}
   clean('timer',()=>timer?.dispose());for(const fx of [...instances].reverse())clean('FX dispose',()=>fx.dispose());
   if(engine&&dryBytes!==null)clean('texture release',()=>P.check(engine.getStats().textureBytesEstimate===dryBytes&&instances.every(x=>engine.getFxStats(x.instanceId)===null),'Resources not released to dry baseline'));
   clean('engine',()=>engine?.dispose());clean('context release',()=>gl?.getExtension('WEBGL_lose_context')?.loseContext());clean('source',()=>src?.dispose());if(h.surface.querySelector('#pg-gpu-lab'))cleanupErrors.push('Compositor canvas remains');if(meta.cleanup&&meta.cleanup!=='PASS')cleanupErrors.push('Source cleanup failed');out.cleanup=cleanupErrors.length?'FAIL':'PASS';out.cleanupErrors=cleanupErrors;if(cleanupErrors.length){out.status='FAIL';out.error=(out.error?out.error+'; ':'')+cleanupErrors.join('; ');}
  }return out;
 }
 root.IndexSerialCore={run};
})(globalThis);

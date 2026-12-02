/* INDEX-BG-001 B1: isolated paired compositor measurement, never acquisition evidence. */
(()=>{'use strict';
 const $=id=>document.getElementById(id),qa=IndexFXQA;
 const BASE='84a4f98e7d17ece7f05633d69984bac21523f828',ENGINE='b76950573e1261f9f4e49d169eb47a2a30b6c737b7e14cc2f095155509786258',MIRROR='9a9b81f53cdc3bdf9f598f2e09ecd5386b2a91fafa72ae851bcd55bc444391de';
 const order=[false,true,true,false],nativePlan=[...([1280,1920].flatMap(w=>[30,60].flatMap(fps=>['dry','mirror'].map(scene=>({w,h:w===1280?720:1080,fps,scene})))))];
 const check=(v,m)=>{if(!v)throw Error(m);};
 const local=()=>isSecureContext&&['127.0.0.1','localhost','[::1]'].includes(location.hostname);
 const read=async(path,pin)=>{const r=await fetch(path,{cache:'no-store'});check(r.ok,'HTTP '+path);const b=await r.arrayBuffer();check(await qa.sha(b)===pin,'SHA-256 mismatch '+path);return b;};
 const next=()=>new Promise((resolve,reject)=>{let r=0,t=setTimeout(()=>{cancelAnimationFrame(r);reject(Error('RAF_TIMEOUT'));},2500);r=requestAnimationFrame(ts=>{clearTimeout(t);resolve(ts);});});
 let stop=false,busy=false,ready=false,report=null,manifest=null;
 const stopped=()=>stop||document.hidden;
 const ensure=()=>check(!stopped(),'STOPPED');
 const say=s=>$('status').textContent=s;
 const source=(bitmap)=>({role:'generator',manifest:{},visible:true,loading:false,opacity:1,blend:'normal',bitmap});
 function buttons(){$('run').disabled=!ready||busy||!$('machine').value;$('stop').disabled=!busy;$('export').disabled=busy||!report;}
 async function bitmap(w,h,bg=false){
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  if(bg){x.fillStyle='#14508C';x.fillRect(0,0,w,h);}
  else{const g=x.createLinearGradient(0,0,w,h);g.addColorStop(0,'rgba(200,40,90,0.65)');g.addColorStop(1,'rgba(40,200,100,0.65)');x.fillStyle=g;x.fillRect(0,0,w,h);x.fillStyle='rgba(240,190,20,0.4)';x.fillRect(w*.1,h*.2,w*.4,h*.3);}
  const sha256=await qa.sha(x.getImageData(0,0,w,h).data);return {bitmap:await createImageBitmap(c),sha256};
 }
 async function verify(){
  check(local(),'Loopback HTTP only');await read('assets/js/playground-webgl2-lab.js',ENGINE);
  const bytes=await read('openmosh-fx/Mirror-v1.0.html',MIRROR);
  const m=new TextDecoder().decode(bytes).match(/window\.INDEX_TOOL\s*=\s*(\{[\s\S]*?\n\});/);
  check(m,'Manifest not found');manifest=JSON.parse(m[1]);check(manifest.effect.moduleId==='openmosh-mirror'&&manifest.effect.history===false&&manifest.effect.passes.length===1,'Mirror identity mismatch');
  ready=true;buttons();say('Integrity PASS — select machine.');
 }
 async function measure(engine,gl,stack,cfg,enabled,windowMs,phase){
  ensure();const cpu=[],timer=qa.gpuTimer(gl);let count=0,lastSlot=-1,late=0,overrun=0;
  const slots=Math.round(windowMs*cfg.fps/1000);let frameId=0;
  const draw=()=>{check(engine.render(stack,cfg.w,cfg.h,{running:true,time:0,frameId:++frameId})&&!gl.isContextLost(),'Render failed');};
  try{
   for(let i=0;i<8;i++){ensure();await next();draw();}
   // Drain warmups outside measurement; no readback or gl.finish within measured windows.
   gl.finish();ensure();const start=await next(),end=start+windowMs;
   let t=start;
   while(t<end){
    ensure();const slot=Math.min(slots-1,Math.floor((t-start)*cfg.fps/1000+0.000001));
    if(slot>lastSlot){
     lastSlot=slot;const q=timer.begin(),a=performance.now();try{draw();}finally{const b=performance.now();cpu.push(b-a);timer.end(q);if(b<=end){count++;if(b>start+(slot+1)*1000/cfg.fps)late++;}else overrun++;}
    }
    t=await next();
   }
   const gpu=await timer.finish();ensure();
   check(cpu.length===count+overrun&&count<=slots&&overrun<=1,'Cadence accounting');
   check(gpu.status!=='SAMPLED'||gpu.count+gpu.discarded+gpu.unresolved===gpu.issued,'GPU query accounting');
   return {phase,bg:enabled,windowMs,slots,completedInWindow:count,missedSlots:slots-count,late,overrun,fps:count/(windowMs/1000),cpuSubmitMs:qa.summary(cpu),gpuCompositeMs:gpu,textureBytesEstimate:engine.getStats().textureBytesEstimate};
  }finally{timer.dispose();}
 }
 async function config(cfg,windowMs){
  let engine,fg,bg,fx,gl,diagnostic='',rows=[];
  try{
   ensure();fg=await bitmap(cfg.w,cfg.h);bg=await bitmap(1,1,true);
   engine=IndexWebGL2Lab.create({surface:$('surface'),legacyCanvas:$('legacy'),emptyElement:$('end'),onDiagnostic:(_,m)=>{diagnostic=m;}});
   gl=$('surface').querySelector('#pg-gpu-lab').getContext('webgl2');const environment=qa.environment(gl);
   check(!/swiftshader|llvmpipe|software rasterizer/i.test(environment.renderer)||report.mode==='SMOKE','Software renderer: use native hardware acceleration');
   const gen=source(fg.bitmap),background=source(bg.bitmap),stack=[gen];
   check(engine.render(stack,cfg.w,cfg.h,{running:false}),'Initial render failed');
   const canvas=$('surface').querySelector('#pg-gpu-lab');check(canvas.width===cfg.w&&canvas.height===cfg.h,'Actual resolution mismatch');
   if(cfg.scene==='mirror'){fx=engine.createFX('bg-b1-mirror',manifest.effect);stack.push({role:'effect-webgl2',manifest,visible:true,loading:false,opacity:1,blend:'normal',state:Object.fromEntries(manifest.params.map(p=>[p.key,p.default])),alpha:{},fx});}
   const tex=engine.getStats().textureBytesEstimate;
   const rec={...cfg,environment,sourceSha256:fg.sha256,bgSha256:bg.sha256,windows:rows,status:'RUNNING',cleanup:'NOT_RUN'};
   report.configs.push(rec);
   try{
    for(let i=0;i<order.length;i++){
     ensure();say(cfg.w+'×'+cfg.h+' / '+cfg.fps+' / '+cfg.scene+' / BG '+(order[i]?'ON':'OFF')+' · '+(report.completed+1)+'/'+report.planned);
     const r=await measure(engine,gl,order[i]?[background,...stack]:stack,cfg,order[i],windowMs,i+1);
     check(!diagnostic&&!fx?.stats().error&&r.textureBytesEstimate===tex,'GPU diagnostic or texture delta '+diagnostic);
     rows.push(r);report.completed++;$('progress').value=report.completed;await new Promise(r=>setTimeout(r,150));
    }
    rec.status='PASS';return rec;
   }catch(e){rec.status=stopped()?'STOPPED':'FAIL';rec.error=String(e.message||e);throw e;}
   finally{fx?.dispose();engine.dispose();engine=null;rec.cleanup=$('surface').querySelector('#pg-gpu-lab')?'FAIL':'PASS';check(rec.cleanup==='PASS','Cleanup failed');}
  }finally{engine?.dispose();gl?.getExtension('WEBGL_lose_context')?.loseContext();fg?.bitmap.close();bg?.bitmap.close();}
 }
 async function run(smoke=false){
  check(ready&&!busy,'Pilot unavailable');check(smoke||$('machine').value,'Select machine');busy=true;stop=false;
  const plan=smoke?[{w:320,h:180,fps:30,scene:'mirror'}]:nativePlan,windowMs=smoke?400:3000;
  report={schema:'INDEX-BG-001-B1',mode:smoke?'SMOKE':'NATIVE_PILOT',baseline:BASE,engineSha256:ENGINE,mirrorSha256:MIRROR,machine:smoke?'CI software':$('machine').value,createdAt:new Date().toISOString(),method:'static semitransparent source, compositor only; not full pipeline; ABBA; 8 warmups per window; no readback',order:order.map(x=>x?'ON':'OFF'),windowMs,planned:plan.length*4,completed:0,configs:[],status:'RUNNING'};
  $('progress').max=report.planned;$('progress').value=0;$('results').textContent='';buttons();
  try{for(const cfg of plan)await config(cfg,windowMs);check(report.completed===report.planned,'Incomplete run');report.status='COMPLETE';say('COMPLETE — export JSON. Native performance acceptance is separate.');}
  catch(e){report.status=stopped()?'STOPPED':'FAIL';report.error=String(e.message||e);say(report.status+': '+report.error);}
  finally{busy=false;buttons();$('results').textContent=JSON.stringify(report,null,2);}
  return report;
 }
 function download(name,content){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:'text/plain'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 $('machine').onchange=buttons;$('run').onclick=()=>run(false).catch(e=>say(String(e)));$('stop').onclick=()=>{stop=true;say('STOP requested');};
 document.addEventListener('visibilitychange',()=>{if(busy&&document.hidden)stop=true;});
 $('export').onclick=async()=>{if(busy||!report)return;const data=JSON.stringify(report,null,2)+'\n',name='INDEX-BG-B1-'+report.machine.replace(/[^A-Za-z0-9]+/g,'-')+'-'+report.createdAt.replace(/[:.]/g,'-')+'.json';download(name,data);download(name+'.SHA256SUMS.txt',await qa.sha(new TextEncoder().encode(data))+'  '+name+'\n');};
 // Smoke is intentionally separate from UI/native evidence, allowed only inside exact local fixture.
 window.IndexBGPilot={smoke:async()=>{check(window.parent!==window&&new URL(document.referrer).pathname==='/tests/index-bg-pilot-smoke.html','Smoke fixture only');await initialized;return run(true);}};
 const initialized=verify().catch(e=>{say('BLOCKED: '+e.message);throw e;});initialized.catch(()=>{});
})();

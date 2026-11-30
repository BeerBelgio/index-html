/* INDEX Performance Laboratory 0.3.0 — lab-only; pure planning and validation. */
(function(root){'use strict';
 const VERSION='0.3.0', BASELINE='1bf0ad598471b7158ef76e836e0aa4dca0464b26', SCHEMA=3;
 const RES=[[320,180],[640,360],[1280,720],[1920,1080],[3840,2160]];
 const REF='IDX-001', PILOT_GEN=[REF,'IDX-005','IDX-015'], PILOT_FX=['openmosh-grain','openmosh-mirror','openmosh-feedback','openmosh-blur','openmosh-relief'];
 const check=(v,m)=>{if(!v)throw Error(m);};
 const canonical=v=>Array.isArray(v)?'['+v.map(x=>canonical(x??null)).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v??null);
 const hash=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof v==='string'?new TextEncoder().encode(v):v)),b=>b.toString(16).padStart(2,'0')).join('');
 const size=(w,h)=>{const s=Math.min(1,2048/Math.max(w,h));return {width:Math.max(1,Math.round(w*s)),height:Math.max(1,Math.round(h*s))};};
 function validateCatalogues(g,f){
  const all=[...g,...f];check(g.length>0&&f.length>0,'Empty catalogue');
  check(all.every(t=>typeof t.toolId==='string'&&t.toolId&&typeof t.file==='string'&&/^[\w. /-]+\.html$/.test(t.file)&&!t.file.split('/').includes('..')&&!t.file.startsWith('/')),'Invalid tool entry');
  check(new Set(all.map(t=>t.toolId)).size===all.length,'Duplicate ID');
  check(new Set(all.map(t=>t.file)).size===all.length,'Duplicate file');
  check(g.some(t=>t.toolId===REF),'Reference generator missing');
 }
 function plan(g,f,mode,opts={}){
  validateCatalogues(g,f);const jobs=[];
  const add=(family,id,fps,res,source)=>{const [w,h]=res;const requested={width:w,height:h};jobs.push({jobId:[fps,family,id,w+'x'+h].join(':'),family,toolId:id,targetFps:fps,requested,actual:size(w,h),source,dryJobId:family.startsWith('fx-')?[fps,family.replace('fx-','dry-'),'dry',w+'x'+h].join(':'):null});};
  const group=(fps,res,gens,fx)=>{
   for(const t of gens)add('generator',t.toolId,fps,res,t.toolId);
   add('dry-generator','dry',fps,res,REF);for(const t of fx)add('fx-generator',t.toolId,fps,res,REF);
   add('dry-image','dry',fps,res,'image');for(const t of fx)add('fx-image',t.toolId,fps,res,'image');
  };
  if(mode==='global'){
   for(const fps of [30,60]){
    // Family-major order within each cadence; dry directly precedes matching FX resolution block.
    for(const res of RES)for(const t of g)add('generator',t.toolId,fps,res,t.toolId);
    for(const res of RES){add('dry-generator','dry',fps,res,REF);for(const t of f)add('fx-generator',t.toolId,fps,res,REF);}
    for(const res of RES){add('dry-image','dry',fps,res,'image');for(const t of f)add('fx-image',t.toolId,fps,res,'image');}
   }
  }else if(mode==='pilot'||mode==='software'){
   const gens=PILOT_GEN.map(id=>g.find(t=>t.toolId===id)),fx=PILOT_FX.map(id=>f.find(t=>t.toolId===id));check(gens.every(Boolean)&&fx.every(Boolean),'Pilot tool missing');
   group(30,mode==='software'?RES[0]:RES[1],gens,fx);group(60,mode==='software'?RES[1]:RES[3],gens,fx);
  }else if(mode==='single'){
   const {family,id,fps,res}=opts;check([30,60].includes(fps)&&RES.some(r=>r.join()===res.join()),'Invalid single configuration');
   if(family==='generator'){check(g.some(t=>t.toolId===id),'Unknown generator');add(family,id,fps,res,id);}
   else{check(['fx-generator','fx-image'].includes(family)&&f.some(t=>t.toolId===id),'Unknown FX');const image=family==='fx-image';add(image?'dry-image':'dry-generator','dry',fps,res,image?'image':REF);add(family,id,fps,res,image?'image':REF);}
  }else throw Error('Invalid run mode');
  check(new Set(jobs.map(j=>j.jobId)).size===jobs.length,'Duplicate jobs');return jobs;
 }
 function latest(attempts){const map=new Map();for(const a of attempts){const old=map.get(a.jobId);if(!old||a.attempt>old.attempt)map.set(a.jobId,a);}return map;}
 function validateAttempts(jobs,attempts){const ids=new Set(jobs.map(j=>j.jobId)),seen=new Set(),last=new Map();for(const a of attempts){check(ids.has(a.jobId),'Unknown job');check(Number.isInteger(a.attempt)&&a.attempt>0&&['RUNNING','PASS','FAIL','STOPPED','BLOCKED'].includes(a.status),'Invalid attempt');const key=a.jobId+':'+a.attempt;check(!seen.has(key),'Duplicate attempt');seen.add(key);const old=last.get(a.jobId);check(a.attempt===(old?.attempt||0)+1,'Nonsequential attempt');check(!old||['STOPPED','RUNNING'].includes(old.status),'Attempt after terminal result');last.set(a.jobId,a);}return true;}
 function pending(jobs,attempts){const m=latest(attempts);return jobs.filter(j=>!m.has(j.jobId)||['RUNNING','STOPPED'].includes(m.get(j.jobId).status));}
 function counts(jobs,attempts){const m=latest(attempts),c={PASS:0,FAIL:0,BLOCKED:0,STOPPED:0,RUNNING:0,NOT_RUN:0};for(const j of jobs)c[m.get(j.jobId)?.status||'NOT_RUN']++;return c;}
 function rows(jobs,attempts){const m=latest(attempts);return jobs.map(j=>({...j,status:m.get(j.jobId)?.status||'NOT_RUN',attempt:m.get(j.jobId)?.attempt||null,measurement:m.get(j.jobId)?.measurement||null,error:m.get(j.jobId)?.error||null}));}
 function csv(jobs,attempts){const h=['jobId','family','toolId','targetFps','requestedWidth','requestedHeight','actualWidth','actualHeight','source','dryJobId','status','attempt','completedPipelineFps','missedSlots','lateCompletions','sourceP95Ms','rendererP95Ms','pipelineP50Ms','pipelineP95Ms','gpuStatus','gpuP95Ms','gpuSamples','textureBytesEstimate','fxTextureBytesEstimate','cleanup','error'];const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';return [h.join(','),...rows(jobs,attempts).map(j=>{const m=j.measurement||{};return [j.jobId,j.family,j.toolId,j.targetFps,j.requested.width,j.requested.height,m.actual?.width,m.actual?.height,j.source,j.dryJobId,j.status,j.attempt,m.cadence?.completedPipelineFps,m.cadence?.missedSlots,m.cadence?.lateCompletions,m.sourceMs?.p95,m.rendererCpuMs?.p95,m.pipelineMs?.p50,m.pipelineMs?.p95,m.gpuCompositeMs?.status,m.gpuCompositeMs?.p95,m.gpuCompositeMs?.count,m.textureBytesEstimate,m.fxTextureBytesEstimate,m.cleanup,j.error].map(q).join(',');})].join('\r\n')+'\r\n';}
 root.IndexGlobalProtocol={VERSION,BASELINE,SCHEMA,RES,REF,PILOT_GEN,PILOT_FX,canonical,hash,size,plan,validateCatalogues,validateAttempts,pending,counts,rows,csv,check};
})(globalThis);

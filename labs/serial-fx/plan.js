/* QA-03.1 lab only; approved ordered pairs, distinct instance IDs even for same module. */
(function(root){'use strict';
 const VERSION='0.1.0', PREFIX='openmosh-';
 const PAIRS=[['rgb-strobe','screen-jump'],['mirror','feedback'],['feedback','melt'],['feedback','feedback'],['grain','blur'],['relief','grain']].map(p=>p.map(x=>PREFIX+x));
 const PILOT=[PAIRS[1],PAIRS[3],PAIRS[4]];
 const check=(v,m)=>{if(!v)throw Error(m);};
 function orders(pairs){return [...new Map(pairs.flatMap(p=>[p,[...p].reverse()]).map(p=>[p.join('+'),p])).values()];}
 function bytes(w,h,defs){return w*h*4*(3+defs.reduce((n,d)=>n+d.passes.length+(d.history?2:0),0));}
 function plan(mode){check(['pilot','matrix'].includes(mode),'Invalid mode');const pairs=mode==='pilot'?PILOT:orders(PAIRS),ids=[...new Set(pairs.flat())],jobs=[];
  const add=(kind,chain,source,w,h,fps,duration)=>jobs.push({jobId:[kind,source,w+'x'+h,fps,chain.join('+')||'dry'].join(':'),kind,chain,source,width:w,height:h,fps,duration});
  for(const p of pairs)add('functional',p,'moving',320,180,60,0);
  add('isolation',[PREFIX+'feedback',PREFIX+'feedback'],'moving',320,180,60,0);
  const configs=mode==='pilot'?[[720,1280,60,'generator']]:[30,60].flatMap(fps=>['generator','image'].flatMap(source=>[[720,1280,fps,source],[1080,1920,fps,source]]));
  for(const [h,w,fps,source] of configs){add('benchmark',[],source,w,h,fps,8);for(const id of ids)add('benchmark',[id],source,w,h,fps,8);for(const p of pairs)add('benchmark',p,source,w,h,fps,8);}
  check(new Set(jobs.map(x=>x.jobId)).size===jobs.length,'Duplicate job');return jobs;
 }
 function slotAt(ms,fps){return Math.max(0,Math.floor((ms+.5)*fps/1000));}
 function difference(a,b){check(a.length===b.length,'Pixel length mismatch');let sum=0,changed=0;for(let i=0;i<a.length;i+=4){let d=0;for(let j=0;j<4;j++)d+=Math.abs(a[i+j]-b[i+j]);sum+=d;if(d)changed++;}return {meanAbsoluteRGBA:sum/a.length,changedPixelFraction:changed/(a.length/4)};}
 function csv(report){const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';let h=['jobId','kind','chain','source','width','height','targetFps','status','completedPipelineFps','missedSlots','sourceP95Ms','pipelineP95Ms','gpuStatus','gpuP95Ms','gpuSamples','textureBytesEstimate','cleanup','checksPassed','checksTotal','error'];return [h.join(','),...report.results.map(r=>[r.jobId,r.kind,r.chain.join(' > '),r.source,r.width,r.height,r.fps,r.status,r.cadence?.completedPipelineFps,r.cadence?.missedSlots,r.sourceMs?.p95,r.pipelineMs?.p95,r.gpu?.status,r.gpu?.p95,r.gpu?.count,r.textureBytesEstimate,r.cleanup,r.checks?.filter(c=>c.pass).length,r.checks?.length,r.error].map(q).join(','))].join('\r\n')+'\r\n';}
 root.IndexSerialPlan={VERSION,PAIRS,PILOT,orders,bytes,plan,slotAt,difference,csv,check};
})(globalThis);

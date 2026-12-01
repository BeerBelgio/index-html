/* UI orchestration only. The existing journal/controller owns plans, attempts and approval. */
(function(root){'use strict';
 const settings=(mode,duration,reference)=>{const seconds=mode==='software'?.5:Number(duration);if(mode!=='software'&&![3,8].includes(seconds))throw Error('Unsupported measurement window');return {durationSeconds:seconds,warmupFrames:8,protocol:'QA-02.1-rAF-slot-scheduler',preset:'defaults',fixtureFit:'exact16:9-sRGB',reference};};
 const passed=(result,run)=>result.reason==='COMPLETE'&&result.counts.PASS===run.plan.length;
 async function approvedPilot(controller,inventory,env,cfg,runs){
  const fp=await controller.fingerprint(inventory,env,cfg);
  return runs.filter(r=>r.mode==='pilot'&&r.fingerprint===fp&&r.approval?.approvedAt).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))[0]||null;
 }
 async function globalSequence({qualify,execute,stopped,start=3}){
  // Qualify both windows before starting the first matrix. Re-check each phase before creating it.
  for(const duration of [3,8])if(!await qualify(duration))throw Error('Approved matching '+duration+'s pilot required');
  if(stopped())return {reason:'STOPPED',phases:[]};
  const phases=[];
  for(const duration of start===8?[8]:[3,8]){
   if(stopped())return {reason:'STOPPED',phases};
   if(!await qualify(duration))throw Error('Pilot qualification became stale');
   if(stopped())return {reason:'STOPPED',phases};
   const phase=await execute(duration);if(!phase)return {reason:'STOPPED',phases};phases.push(phase);
   if(!passed(phase.result,phase.run)||stopped())return {reason:stopped()?'STOPPED':phase.result.reason==='COMPLETE'?'INCOMPLETE':phase.result.reason,phases};
  }
  return {reason:'COMPLETE',phases};
 }
 // Distinct UI lock spans both phases; the original controller still takes its own run lock.
 async function session(fn){if(!root.navigator?.locks?.request)throw Error('Web Locks unavailable; use Chromium');return root.navigator.locks.request('index-benchmark-040-ui-session',{ifAvailable:true},async lock=>{if(!lock)throw Error('Another benchmark is running on this origin');return fn();});}
 root.IndexCBFlow={settings,passed,approvedPilot,globalSequence,session};
 if(typeof module!=='undefined')module.exports=root.IndexCBFlow;
})(globalThis);

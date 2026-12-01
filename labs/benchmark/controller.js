/* Explicit pilot approval, immutable attempts, resumable job journal. */
(function(root){'use strict';const P=IndexGlobalProtocol,S=IndexGlobalStore,R=IndexGlobalRuntime;
 const stamp=()=>new Date().toISOString();
 async function fingerprint(inv,env,settings){return P.hash(P.canonical({version:P.VERSION,communityVersion:'0.4.0',cbProvenance:inv.cbProvenance,baseline:P.BASELINE,hashes:inv.hashes,environment:R.environmentIdentity(env),settings}));}
 async function planHash(jobs){return P.hash(P.canonical(jobs));}
 async function create(store,inv,env,settings,mode,opts={}){
  const jobs=P.plan(inv.g,inv.f,mode,opts);const run={schemaVersion:P.SCHEMA,harnessVersion:P.VERSION,communityVersion:'0.4.0',runId:crypto.randomUUID(),baseline:P.BASELINE,baselineTree:inv.provenance.tree,provenance:{...inv.provenance,verifiedFiles:inv.hashes,community:inv.cbProvenance},mode,options:opts,settings,environment:env,fingerprint:await fingerprint(inv,env,settings),plan:jobs,planSha256:await planHash(jobs),createdAt:stamp(),sessions:[],approval:null};
  if(['global','standard'].includes(mode)){
   P.check(opts.approvedPilotId,'Explicit approved pilot required');const pilot=(await store.runs()).find(r=>r.runId===opts.approvedPilotId);P.check(pilot?.mode==='pilot'&&pilot.fingerprint===run.fingerprint&&pilot.approval?.approvedAt,'Pilot missing, stale or not approved');const attempts=await store.attempts(pilot.runId);const n=P.counts(pilot.plan,attempts);P.check(n.PASS===pilot.plan.length,'Pilot incomplete');P.check(pilot.approval.reportSha256===await P.hash(P.canonical(attempts)),'Pilot evidence changed');run.pilotApproval={runId:pilot.runId,...pilot.approval};
  }
  await store.putRun(run);return run;
 }
 async function approve(store,run,inv,env,settings){P.check(run.mode==='pilot','Only native pilot can be approved');P.check(!/swiftshader|llvmpipe|software rasterizer/i.test(run.environment.gpu.renderer||''),'Software renderer cannot approve native pilot');P.check(run.fingerprint===await fingerprint(inv,env,settings),'Pilot environment/protocol mismatch');const a=await store.attempts(run.runId);P.validateAttempts(run.plan,a);P.check(P.counts(run.plan,a).PASS===run.plan.length,'Pilot did not pass');run.approval={approvedAt:stamp(),reportSha256:await P.hash(P.canonical(a)),decision:'LOCAL_PILOT_REVIEW_CONFIRMED'};await store.putRun(run);return run;}
 async function execute(store,run,inv,env,settings,hooks){return S.exclusive(async()=>{
  // Re-read after acquiring lock, reject stale plan/version/config and resume in matching environment.
  const current=(await store.runs()).find(r=>r.runId===run.runId);P.check(current,'Run not found');run=current;
  P.check(run.fingerprint===await fingerprint(inv,env,settings),'Resume rejected: environment, fixture, code or protocol changed');
  P.check(run.planSha256===await planHash(run.plan),'Plan hash mismatch');
  if(['global','standard'].includes(run.mode)){const pilot=(await store.runs()).find(r=>r.runId===run.pilotApproval?.runId);P.check(pilot?.approval?.reportSha256===run.pilotApproval?.reportSha256&&pilot?.fingerprint===run.fingerprint,'Global approval missing or stale');P.check(pilot.approval.reportSha256===await P.hash(P.canonical(await store.attempts(pilot.runId))),'Pilot evidence changed');}P.check(run.planSha256===await planHash(P.plan(inv.g,inv.f,run.mode,run.options)),'Plan does not match catalogues');
  let attempts=await store.attempts(run.runId);P.validateAttempts(run.plan,attempts);
  P.check(!attempts.some(a=>a.status==='BLOCKED'||(a.status==='FAIL'&&run.plan.find(j=>j.jobId===a.jobId)?.family.startsWith('dry-'))),'Blocked run cannot resume; preserve evidence and start a fresh run after diagnosis');
  // Interrupted RUNNING attempts are closed without inventing results. Retry only incomplete jobs.
  for(const a of attempts.filter(a=>a.status==='RUNNING')){a.status='STOPPED';a.finishedAt=stamp();a.error='Recovered uncommitted attempt after interruption';await store.finish(a);}
  const session={sessionId:crypto.randomUUID(),startedAt:stamp(),environment:env,endedAt:null,reason:null};run.sessions.push(session);await store.putRun(run);
  let reason='COMPLETE';
  try{
   for(const job of P.pending(run.plan,attempts)){
    if(hooks.stop()||document.hidden){reason='STOPPED';break;}
    const prior=attempts.filter(a=>a.jobId===job.jobId).length,attempt={runId:run.runId,jobId:job.jobId,attempt:prior+1,sessionId:session.sessionId,startedAt:stamp(),status:'RUNNING'};
    await store.begin(attempt);hooks.progress?.(job,P.counts(run.plan,attempts));
    const t=performance.now();let result;try{result=await R.run(job,{...settings,keepPreview:!['global','standard'].includes(run.mode)},{...hooks,expectedRenderer:env.gpu.renderer},inv);}catch(e){result={status:'BLOCKED',error:String(e.message||e)};}
    Object.assign(attempt,result,{finishedAt:stamp(),elapsedMs:performance.now()-t});await store.finish(attempt);attempts.push(attempt);hooks.result?.(job,attempt,P.counts(run.plan,attempts));
    if(attempt.status==='STOPPED'){reason='STOPPED';break;}
    if(attempt.status==='BLOCKED'||(attempt.status==='FAIL'&&(!['global','standard'].includes(run.mode)||job.family.startsWith('dry-')))){reason='BLOCKED';break;}
   }
  }catch(e){reason='JOURNAL_ERROR';throw e;}finally{session.endedAt=stamp();session.reason=reason;await store.putRun(run);}
  return {run,attempts,counts:P.counts(run.plan,attempts),reason};
 });}
 async function exportData(store,run){const fresh=(await store.runs()).find(r=>r.runId===run.runId);P.check(fresh,'Run missing');const a=await store.attempts(run.runId);P.validateAttempts(fresh.plan,a);const report={...fresh,attempts:a,completion:P.counts(fresh.plan,a),scope:'Technical measurement; pipeline completions not displayed FPS; GPU query whole compositor, source GPU unmeasured; no 4K native.'};const json=JSON.stringify(report,null,2)+'\n',csv=P.csv(fresh.plan,a),base='INDEX-GLOBAL-'+fresh.mode+'-'+fresh.runId;return {base,json,csv,manifest:(await P.hash(json))+'  '+base+'.json\n'+(await P.hash(csv))+'  '+base+'.csv\n'};}
 root.IndexGlobalController={fingerprint,create,approve,execute,exportData};
})(globalThis);

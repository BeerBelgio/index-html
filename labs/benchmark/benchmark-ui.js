/* Classic+ UI. The 0.3.0 runtime, 0.4.0 controller and report schemas are unchanged. */
(function(){'use strict';
 const P=IndexGlobalProtocol,S=IndexGlobalStore,R=IndexGlobalRuntime,C=IndexGlobalController,F=IndexCBFlow,$=id=>document.getElementById(id);
 let inv,store,current,attempts=[],runs=[],busy=false,loading=false,stop=false,epoch=0;
 const status=s=>{$('status').textContent=s;};
 const machine=()=>$('machine').value.trim();
 const cfg=(mode,duration=Number($('duration').value))=>F.settings(mode,duration,P.REF);
 const env=()=>{P.check(machine(),'Specify a machine label');return R.environment(machine());};
 const canResume=()=>current&&P.pending(current.plan,attempts).length&&!attempts.some(a=>a.status==='BLOCKED'||(a.status==='FAIL'&&current.plan.find(j=>j.jobId===a.jobId)?.family.startsWith('dry-')));
 const canApprove=()=>current?.mode==='pilot'&&!current.approval&&P.counts(current.plan,attempts).PASS===current.plan.length;
 const complete=()=>current&&P.counts(current.plan,attempts).PASS===current.plan.length;
 async function qualifiedPilot(e,config,list){const pilot=await F.approvedPilot(C,inv,e,config,list);if(!pilot)return null;const a=await store.attempts(pilot.runId);P.validateAttempts(pilot.plan,a);P.check(P.counts(pilot.plan,a).PASS===pilot.plan.length&&pilot.approval.reportSha256===await P.hash(P.canonical(a)),'Pilot evidence changed or incomplete');return pilot;}
 function tools(){const arr=$('family').value==='generator'?inv.g:inv.f;$('tool').replaceChildren(...arr.map(t=>new Option(t.name,t.toolId)));}
 function render(){
  if(!current){$('rows').replaceChildren();$('progress').value=0;$('counts').textContent='';$('environment').textContent='';$('current').textContent='No run selected.';return;}
  const counts=P.counts(current.plan,attempts);$('progress').max=current.plan.length;$('progress').value=counts.PASS+counts.FAIL+counts.BLOCKED;$('counts').textContent=Object.entries(counts).map(([k,v])=>k+' '+v).join(' · ');$('environment').textContent=current.environment.machine+' · '+current.environment.gpu.renderer+' · '+current.mode+' · '+current.settings.durationSeconds+'s · '+current.runId.slice(0,8);
  $('rows').replaceChildren(...P.rows(current.plan,attempts).filter(r=>r.status!=='NOT_RUN').map(j=>{const tr=document.createElement('tr'),m=j.measurement||{};[j.targetFps,j.family,j.toolId,j.actual.width+'×'+j.actual.height,j.status,m.cadence?.completedPipelineFps?.toFixed(2)??'—',m.cadence?.missedSlots??'—',m.gpuCompositeMs?.p95?.toFixed(2)??'—'].forEach((v,i)=>{const td=document.createElement('td');td.textContent=v;if(i===4)td.className=j.status;tr.append(td);});return tr;}));
 }
 async function refresh(){runs=await store.runs();runs.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));$('saved').replaceChildren(new Option('Select a run…',''),...runs.map(r=>new Option(r.mode+' · '+r.settings.durationSeconds+'s · '+r.environment.machine+' · '+r.createdAt+(r.approval?' · APPROVED':''),r.runId)));$('saved').value=current?.runId||'';await buttons();}
 function lockControls(){
  const locked=busy||loading,missing=!machine();
  for(const id of ['machine','duration','family','tool','resolution','fps','saved'])$(id).disabled=locked;
  for(const id of ['software','pilot','pilot-long','single','paired'])$(id).disabled=locked||missing;
  $('paired').disabled||= $('family').value==='generator';$('stop').disabled=!busy;
  $('export').disabled=locked||!current;$('compact').disabled=locked||!current;
  for(const id of ['resume','approve','global','standard','continue-global'])$(id).disabled=true;
  $('gate-note').textContent=locked?'Acquisition or review in progress.':missing?'Enter a local machine label.':'Checking duration-specific pilot qualification…';
 }
 function continuation(r){return r?.mode==='global'&&r.settings.durationSeconds===3&&r.options?.sequenceId&&r.options.sequencePhase===3&&!runs.some(x=>x.options?.sequenceId===r.options.sequenceId&&x.options.sequencePhase===8);}
 async function buttons(){
  const ticket=++epoch;lockControls();if(busy||loading||!machine()||!store)return;
  try{
   const e=await env();const [short,long]=await Promise.all([qualifiedPilot(e,cfg('pilot',3),runs),qualifiedPilot(e,cfg('pilot',8),runs)]);
   const matching=current?current.fingerprint===await C.fingerprint(inv,e,current.settings):false;
   if(ticket!==epoch||busy||loading)return;
   $('global').disabled=!(short&&long);$('standard').disabled=!(Number($('duration').value)===3?short:long);
   $('resume').disabled=!(matching&&canResume());$('approve').disabled=!(matching&&canApprove());$('continue-global').disabled=!(short&&long&&matching&&continuation(current)&&complete());
   $('gate-note').textContent='Pilot 3s: '+(short?'approved':'review required')+' · Pilot 8s: '+(long?'approved':'qualification required')+'. Global requires both. '+(current&&!matching?'Selected run: original environment or code differs; export remains available.':'');
  }catch(e){if(ticket===epoch&&!busy&&!loading)$('gate-note').textContent='Qualification unavailable: '+e.message;}
 }
 async function load(id){if(busy||loading)return;loading=true;++epoch;lockControls();try{current=runs.find(r=>r.runId===id)||null;attempts=current?await store.attempts(id):[];if(current){$('machine').value=current.environment.machine;if([3,8].includes(current.settings.durationSeconds))$('duration').value=String(current.settings.durationSeconds);}render();}catch(e){current=null;attempts=[];render();status('BLOCKED: '+e.message);}finally{loading=false;await buttons();}}
 function hooksFor(e){const initial=R.environmentIdentity(e);return {surface:$('screen'),legacy:$('legacy'),end:$('end'),stop:()=>stop||document.hidden||innerWidth!==initial.viewport.width||innerHeight!==initial.viewport.height||devicePixelRatio!==initial.viewport.dpr,progress:j=>{$('current').textContent=j.targetFps+' FPS · '+j.family+' · '+j.toolId+' · '+j.actual.width+'×'+j.actual.height;},result:(j,a)=>{attempts.push(a);render();}};}
 async function execute(e,config,mode,opts,resume,hooks){
  if(!resume){current=await C.create(store,inv,e,config,mode,opts);attempts=[];render();}
  status('Running '+mode+' · '+config.durationSeconds+'s — keep the tab visible.');
  const result=await C.execute(store,current,inv,e,config,hooks);current=result.run;attempts=result.attempts;render();status(result.reason+' · '+result.counts.PASS+'/'+current.plan.length+' PASS. Export and review.');return {run:current,result};
 }
 async function perform(mode,{resume=false,duration,continueLong=false}={}){
  if(busy||loading||!machine())return;busy=true;stop=false;++epoch;lockControls();
  try{await F.session(async()=>{
   inv=await R.verify();const e=await env(),hooks=hooksFor(e);
   if(resume){P.check(current&&canResume(),'No resumable run');const config=current.settings;P.check(current.fingerprint===await C.fingerprint(inv,e,config),'Resume rejected: original environment, code or protocol changed');await execute(e,config,current.mode,current.options,true,hooks);return;}
   if(mode==='global'){
    const previous=continueLong?current:null;if(continueLong)P.check(previous,'Select a completed short Global run first');
    if(previous){runs=await store.runs();P.check(continuation(previous)&&complete()&&previous.fingerprint===await C.fingerprint(inv,e,previous.settings),'No eligible completed 3s Global run');}
    const sequenceId=previous?.options.sequenceId||crypto.randomUUID();let priorRun=previous?.runId||null;
    const qualify=async seconds=>qualifiedPilot(e,cfg('global',seconds),await store.runs());
    const outcome=await F.globalSequence({qualify,stopped:hooks.stop,start:previous?8:3,execute:async seconds=>{
      const config=cfg('global',seconds),pilot=await qualify(seconds);P.check(pilot,'Approved matching pilot required');
      const freshEnv=await env();P.check(P.canonical(R.environmentIdentity(freshEnv))===P.canonical(R.environmentIdentity(e)),'Environment changed between phases');
      if(hooks.stop())return null;
      const opts={approvedPilotId:pilot.runId,sequenceId,sequencePhase:seconds};if(priorRun)opts.previousRunId=priorRun;
      const phase=await execute(freshEnv,config,'global',opts,false,hooks);priorRun=phase.run.runId;return phase;
    }});
    status('Global '+outcome.reason+' · '+outcome.phases.length+' phase(s) executed. Both reports are separately saved in the journal.');return;
   }
   const config=cfg(mode,mode==='pilot'?(duration||3):undefined),opts=['single','paired'].includes(mode)?{family:$('family').value,id:$('tool').value,fps:Number($('fps').value),res:$('resolution').value.split('x').map(Number)}:{};
   if(mode==='standard'){const pilot=await qualifiedPilot(e,config,await store.runs());P.check(pilot,'Approved matching pilot required');opts.approvedPilotId=pilot.runId;}
   if(!hooks.stop())await execute(e,config,mode,opts,false,hooks);
  });}catch(e){status('BLOCKED: '+e.message);if(current)attempts=await store.attempts(current.runId);render();}finally{busy=false;await refresh();}
 }
 function download(name,content,type){const u=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);}
 async function init(){try{P.check(IndexBenchmarkPolicy.allowed(location)&&isSecureContext,'Use INDEX HTTPS or a loopback HTTP server');P.check(window.IndexFXQA&&window.IndexFXBench,'Pinned QA-02 runtime missing');inv=await R.verify();store=await S.open();P.check(navigator.locks?.request,'Web Locks unavailable; use Chromium');$('app').hidden=false;tools();for(const [w,h] of P.RES)$('resolution').append(new Option(w+' × '+h+(w>2048?' → 2048 × 1152':''),w+'x'+h));$('resolution').value='640x360';const requested=new URLSearchParams(location.search).get('tool'),chosen=[...inv.g,...inv.f].find(t=>t.toolId===requested);if(chosen){$('family').value=inv.g.includes(chosen)?'generator':'fx-generator';tools();$('tool').value=chosen.toolId;$('resolution').value='1920x1080';$('fps').value='60';$('family').closest('details').open=true;}$('plan-count').textContent=P.plan(inv.g,inv.f,'global').length+' jobs per Global phase · 3s then 8s · '+inv.g.length+' generators · '+inv.f.length+' FX';await refresh();status('Integrity PASS — enter a machine label to start.');}catch(e){status('BLOCKED: '+e.message);$('app').hidden=true;}}
 $('family').onchange=()=>{tools();buttons();};$('duration').onchange=()=>buttons();let timer;$('machine').oninput=()=>{++epoch;lockControls();clearTimeout(timer);timer=setTimeout(()=>buttons(),180);};$('saved').onchange=()=>load($('saved').value);
 for(const id of ['software','pilot','single','paired','standard','global'])$(id).onclick=()=>perform(id);
 $('pilot-long').onclick=()=>perform('pilot',{duration:8});$('continue-global').onclick=()=>perform('global',{continueLong:true});$('stop').onclick=()=>{stop=true;status('Stopping between frames/jobs…');};$('resume').onclick=()=>perform(current?.mode,{resume:true});
 $('approve').onclick=async()=>{if(busy||loading||!canApprove()||!machine())return;if(!confirm('Have you reviewed the '+current.settings.durationSeconds+'s native pilot results?'))return;loading=true;++epoch;lockControls();try{const e=await env();current=await S.exclusive(()=>C.approve(store,current,inv,e,current.settings));status('Pilot review recorded locally for '+current.settings.durationSeconds+'s.');}catch(e){status('BLOCKED: '+e.message);}finally{loading=false;await refresh();}};
 $('export').onclick=async()=>{if(busy||loading||!current)return;try{const e=await C.exportData(store,current);download(e.base+'.json',e.json,'application/json');download(e.base+'.csv',e.csv,'text/csv');download(e.base+'.SHA256SUMS.txt',e.manifest,'text/plain');status('Export requested. Check that all three files downloaded.');}catch(e){status('EXPORT ERROR: '+e.message);}};
 $('compact').onclick=async()=>{if(busy||loading||!current)return;try{const e=await C.exportData(store,current),compact=await IndexCBData.project(JSON.parse(e.json),await P.hash(e.json));download('INDEX-BENCHMARK-'+compact.id.slice(0,12)+'.json',JSON.stringify(compact),'application/json');status('Compact results downloaded locally. Nothing transmitted.');}catch(e){status('EXPORT BLOCKED: '+e.message);}};init();
})();

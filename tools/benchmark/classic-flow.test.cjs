const assert=require('node:assert/strict');
const F=require('../../labs/benchmark/classic-flow.js');
let n=0;const ck=(ok,label)=>{assert(ok,label);n++;console.log('PASS '+label);};
(async()=>{
 ck(F.settings('software',8,{}).durationSeconds===.5,'software fixed at 0.5s');
 ck(F.settings('pilot',3,{}).durationSeconds===3&&F.settings('pilot',8,{}).durationSeconds===8,'separate native pilot windows');
 assert.throws(()=>F.settings('single',4,{}));ck(true,'unsupported window rejected');
 const complete={run:{plan:[1]},result:{reason:'COMPLETE',counts:{PASS:1}}};
 const partial={run:{plan:[1]},result:{reason:'COMPLETE',counts:{PASS:0}}};
 let called=[],stop=false;const execute=async s=>{called.push(s);return complete};
 await assert.rejects(F.globalSequence({qualify:async s=>s===3,execute,stopped:()=>false}));ck(called.length===0,'both approvals required before starting');
 let r=await F.globalSequence({qualify:async()=>true,execute,stopped:()=>false});ck(r.reason==='COMPLETE'&&called.join(',')==='3,8'&&r.phases.length===2,'two ordered global phases');
 called=[];r=await F.globalSequence({qualify:async()=>true,execute:async s=>{called.push(s);stop=true;return complete},stopped:()=>stop});ck(r.reason==='STOPPED'&&called.join(',')==='3','stop prevents long phase');
 called=[];r=await F.globalSequence({qualify:async()=>true,execute:async s=>{called.push(s);return partial},stopped:()=>false});ck(r.reason==='INCOMPLETE'&&called.join(',')==='3','incomplete short phase prevents long phase');
 called=[];r=await F.globalSequence({qualify:async()=>true,execute,stopped:()=>false,start:8});ck(r.reason==='COMPLETE'&&called.join(',')==='8','explicit long-phase continuation');
 console.log('TOTAL '+n+' PASS (orchestration doubles)');
})().catch(e=>{console.error(e);process.exitCode=1;});

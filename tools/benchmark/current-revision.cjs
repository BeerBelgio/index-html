/* Current Revision Only — deterministic, non-destructive projection of accepted evidence. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),{createHash,webcrypto}=require('node:crypto');
globalThis.crypto??=webcrypto;
require('../../labs/global-performance/protocol.js');require('../../labs/benchmark/data.js');
const P=IndexGlobalProtocol,D=IndexCBData,check=P.check;
const sha=b=>createHash('sha256').update(b).digest('hex'),equal=(a,b)=>P.canonical(a)===P.canonical(b);
function inventory(root){
 const tools=new Map(),files=new Set(),read=p=>{const parts=p.split('/');check(parts.every(x=>x&&x!=='.'&&x!=='..')&&!p.includes('\\'),'Unsafe catalogue path');let f=root;for(const x of parts){f=path.join(f,x);check(!fs.lstatSync(f).isSymbolicLink(),'Unexpected symlink '+p);}return fs.readFileSync(f);};
 for(const [catalogue,kind] of [['data/tools.json','generator'],['data/fx.json','effect']]){
  const cat=JSON.parse(read(catalogue));check(Array.isArray(cat.tools),'Missing catalogue');
  for(const t of cat.tools){check(typeof t.toolId==='string'&&typeof t.version==='string'&&typeof t.file==='string'&&t.toolType===kind&&!tools.has(t.toolId)&&!files.has(t.file),'Invalid or duplicate catalogue identity');files.add(t.file);tools.set(t.toolId,{id:t.toolId,version:t.version,sha256:sha(read(t.file))});}
 }
 return {tools,fixture:sha(read('labs/global-performance/fixture.png'))};
}
function dependencies(run,row,inv){
 if(row.status!=='PASS')return null;
 const keys=new Set();
 function add(k){const m=run.modules[k];if(!m||k!==m.id+'@'+m.sha256||!equal(m,inv.tools.get(m.id)))return false;keys.add(k);return true;}
 if(Array.isArray(row.modules)){
  if(!row.modules.every(add))return null;
  if(row.source?.kind==='generator'){if(!add(row.source.ref))return null;}
  else if(row.source?.kind==='image'){if(row.source.ref!==inv.fixture)return null;}
  else return null;
 }else if(['functional','isolation'].includes(row.kind)&&Array.isArray(row.chain)&&row.chain.length&&row.jobId.startsWith(row.kind+':moving:')){
  for(const id of row.chain){const refs=Object.keys(run.modules).filter(k=>run.modules[k].id===id);if(refs.length!==1||!add(refs[0]))return null;}
 }else return null;
 return keys;
}
async function projectCurrent(dataset,inv){
 await D.verifyDataset(dataset);const runs=[],report=[];
 for(const r of dataset.runs){const rows=[],keys=new Set();for(const x of r.rows){const dep=dependencies(r,x,inv);if(dep){rows.push(x);for(const k of dep)keys.add(k);}}
  const modules=Object.fromEntries(Object.entries(r.modules).filter(([k])=>keys.has(k)));
  report.push({sourceRunId:r.currentProjection?.sourceRunId||r.id,mode:r.mode,before:r.rows.length,retained:rows.length,removed:r.rows.length-rows.length});
  if(!rows.length)continue;
  if(rows.length===r.rows.length&&Object.keys(modules).length===Object.keys(r.modules).length){runs.push(r);continue;}
  const {id,trust,...payload}=r;
  // Original plan/report digests are retained as source provenance, not a claim of a new complete run.
  const currentProjection=r.currentProjection||{schema:'index-current-projection/1',sourceRunId:id,sourceRows:r.rows.length};
  const projected={...payload,modules,rows,currentProjection};
  runs.push({...projected,id:await P.hash(P.canonical(projected)),trust});
 }
 const next={...dataset,runs};await D.verifyDataset(next);return {dataset:next,report};
}
async function assertCurrent(dataset,inv){const result=await projectCurrent(dataset,inv);check(equal(dataset,result.dataset),'Dataset contains non-current or unresolved evidence');return true;}
async function main(){const [input,output]=process.argv.slice(2);check(input&&output,'Usage: node tools/benchmark/current-revision.cjs INPUT.json NEW.json');const root=path.resolve(__dirname,'../..');const {dataset,report}=await projectCurrent(JSON.parse(fs.readFileSync(input)),inventory(root));fs.writeFileSync(output,JSON.stringify(dataset)+'\n',{flag:'wx'});console.log(JSON.stringify({report,records:dataset.runs.reduce((a,r)=>a+r.rows.length,0)},null,2));}
module.exports={inventory,dependencies,projectCurrent,assertCurrent};if(require.main===module)main().catch(e=>{console.error('BLOCKED:',e.message);process.exit(1)});

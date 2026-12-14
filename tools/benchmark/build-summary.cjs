/* Offline derived summaries. No uploads; dataset stays authoritative. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
globalThis.crypto??=require('node:crypto').webcrypto;require('../../labs/global-performance/protocol.js');require('../../labs/benchmark/data.js');
const P=IndexGlobalProtocol,D=IndexCBData,C=require('./current-revision.cjs');
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const round=x=>x===null?null:Number(x.toFixed(4));
const valid=x=>Number.isFinite(x)&&x>=0;
const trustCount=xs=>({owner:xs.filter(x=>x.trust==='Owner Verified').length,community:xs.filter(x=>x.trust==='Community Submitted').length});
const envKey=x=>P.canonical(x);
const scope=(r,x)=>({protocol:r.protocol,baseline:r.baseline,runtime:r.runtime,settings:r.settings,state:x.stateSha256,source:x.source});
const identity=(r,x)=>r.modules[x.modules[0]];
const config=x=>({requested:x.requested,size:x.size,target:x.target});
const add=(m,k,x)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(x);};
function metric(xs){return {n:xs.length,...trustCount(xs),fps:round(mean(xs.map(x=>x.row.fps).filter(valid))),pipelineP95:round(mean(xs.map(x=>x.row.pipelineMs.p95).filter(valid))),sourceP95:round(mean(xs.map(x=>x.row.sourceMs.p95).filter(valid))),gpuP95:round(mean(xs.filter(x=>x.row.gpuMs.status==='SAMPLED').map(x=>x.row.gpuMs.p95).filter(valid))),gpuN:xs.filter(x=>x.row.gpuMs.status==='SAMPLED'&&valid(x.row.gpuMs.p95)).length};}
function classify(ms,target){const u=ms*target/1000;return u<=.35?'Light':u<=.65?'Moderate':u<=1?'Heavy':'Intensive';}
function build(d){D.validateDataset(d);const groups=new Map(),pairs=new Map();
 for(const r of d.runs){if(r.protocol!=='global-0.3.0-rAF'||!['global','standard','paired','single'].includes(r.mode)||r.settings.windowSeconds!==8||r.settings.warmupFrames!==8||r.settings.preset!=='defaults')continue;
 const members=new Map();for(const x of r.rows){if(x.status!=='PASS'||!['generator','fx-generator','fx-image'].includes(x.kind)||x.modules.length!==1||!valid(x.fps))continue;
 const mod=identity(r,x),cf=config(x),entry={row:x,trust:r.trust,env:r.environment};
 const group={module:mod,kind:x.kind,config:cf,scope:scope(r,x)};add(groups,P.canonical(group),entry);
 if(x.kind.startsWith('fx-')){const k=P.canonical({module:mod,config:cf,state:x.stateSha256});const p=members.get(k)||{};assert(!p[x.kind],'Duplicate pair');p[x.kind]=x;members.set(k,p);}}
 for(const p of members.values()){const a=p['fx-generator'],b=p['fx-image'];if(!a||!b)continue;const group={module:identity(r,a),kind:'fx-paired',config:config(a),scope:{...scope(r,a),sourceB:b.source}};const gpu=a.gpuMs.status==='SAMPLED'&&b.gpuMs.status==='SAMPLED'&&valid(a.gpuMs.p95)&&valid(b.gpuMs.p95)?Math.max(a.gpuMs.p95,b.gpuMs.p95):null;
 add(pairs,P.canonical(group),{trust:r.trust,env:r.environment,gpu,fps:(a.fps+b.fps)/2});}}
 const entries={};function record(key,summary,hardware){const g=JSON.parse(key),id=g.module.id+'@'+g.module.sha256,e=entries[id]||{...g.module,kind:g.kind==='generator'?'generator':'effect',details:[]};e.details.push({kind:g.kind,...g.config,scope:g.scope,...summary,hardware});entries[id]=e;}
 const byEnv=(xs,fn)=>{const m=new Map();for(const x of xs)add(m,envKey(x.env),x);return [...m].map(([k,v])=>({environment:JSON.parse(k),...fn(v)}));};
 for(const [k,xs] of groups)record(k,metric(xs),byEnv(xs,metric));
 function pairMetric(xs){const v=xs.filter(x=>valid(x.gpu));return {n:xs.length,...trustCount(xs),fps:round(mean(xs.map(x=>x.fps))),gpuP95:mean(v.map(x=>x.gpu)),gpuN:v.length};}
 for(const [k,xs] of pairs)record(k,pairMetric(xs),byEnv(xs,pairMetric));
 const index={schemaVersion:1,baseline:P.BASELINE,reference:{size:[1920,1080],target:60,windowSeconds:8,warmupFrames:8,preset:'defaults'},datasetRuns:d.runs.length,records:d.runs.reduce((a,r)=>a+r.rows.length,0),tools:{}};
 for(const [key,e] of Object.entries(entries)){e.details.sort((a,b)=>a.target-b.target||a.size[0]-b.size[0]||a.kind.localeCompare(b.kind)||P.canonical(a.scope).localeCompare(P.canonical(b.scope)));const refs=e.details.filter(x=>x.target===60&&x.size.join()==='1920,1080'&&x.requested.join()==='1920,1080'&&x.kind===(e.kind==='generator'?'generator':'fx-paired'));let primary=null;
 // Never silently pool multiple different protocols/source states.
 if(refs.length===1){const x=refs[0],value=e.kind==='effect'?x.gpuP95:x.pipelineP95;primary={n:x.n,owner:x.owner,community:x.community,fps:x.fps,costMs:value,metric:e.kind==='effect'?'gpu-paired-p95':'pipeline-p95',classification:valid(value)?classify(value,60):null,gpuN:x.gpuN};}
 const entry={id:e.id,version:e.version,sha256:e.sha256,kind:e.kind,primary,status:refs.length>1?'MULTIPLE_COHORTS':!primary?'NO_REFERENCE':'AVAILABLE',detailsFile:'performance/details/'+e.id+'-'+e.sha256+'.json'};index.tools[key]=entry;}
 return {index,entries};}
async function main(){const base=path.join(__dirname,'../../performance'),d=JSON.parse(fs.readFileSync(path.join(base,'dataset.json')));const inventory=C.inventory(path.resolve(base,'..'));await C.assertCurrent(d,inventory);const {index,entries}=build(d);index.datasetSha256=await P.hash(fs.readFileSync(path.join(base,'dataset.json')));const dir=path.join(base,'details');fs.mkdirSync(dir,{recursive:true});for(const e of Object.values(entries)){const f=path.join(dir,e.id+'-'+e.sha256+'.json'),scopes=[],map=new Map();const details=e.details.map(({scope,...x})=>{const k=P.canonical(scope);if(!map.has(k)){map.set(k,scopes.length);scopes.push(scope);}return {...x,cohort:map.get(k)+1};});fs.writeFileSync(f,JSON.stringify({...e,details,scopes})+'\n');}const expected=new Set(Object.values(entries).map(e=>e.id+'-'+e.sha256+'.json'));for(const name of fs.readdirSync(dir)){if(/^[a-zA-Z0-9_.-]+-[a-f0-9]{64}\.json$/.test(name)&&!expected.has(name))fs.unlinkSync(path.join(dir,name));}fs.writeFileSync(path.join(base,'current-tools.json'),JSON.stringify({schemaVersion:1,tools:[...inventory.tools.values()]})+'\n');fs.writeFileSync(path.join(base,'summary.json'),JSON.stringify(index)+'\n');console.log('Summary:',Object.keys(index.tools).length,'tool revisions,',index.records,'records');}
module.exports={build,classify};if(require.main===module)main().catch(e=>{console.error(e);process.exit(1)});

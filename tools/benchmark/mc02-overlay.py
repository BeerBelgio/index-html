"""Local-only A/B overlay; never changes frozen benchmark files/provenance."""
import hashlib,json
from pathlib import Path

def sha(raw):return hashlib.sha256(raw).hexdigest()
def require(ok,msg):
    if not ok:raise ValueError(msg)
def replace_once(text,old,new):
    require(text.count(old)==1,'Benchmark integration point changed: '+old[:60])
    return text.replace(old,new,1)

def install(root):
    root=Path(root);lab=root/'labs/benchmark'
    pin=json.loads((lab/'provenance.json').read_bytes())['files']
    js=(lab/'experiment.js').read_bytes();html=(lab/'experiment.html').read_bytes()
    require(sha(js)==pin['labs/benchmark/experiment.js'] and sha(html)==pin['labs/benchmark/experiment.html'],'Frozen A/B mismatch')
    s=js.decode('utf-8');h=html.decode('utf-8')
    s=replace_once(s,'let inv,v,report,busy=false','let inv,v,report,rawReport=null,mc02Started=false,busy=false')
    s=replace_once(s," function controls()",''' async function mc02Post(endpoint,body){
  const response=await fetch('/__mc02/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:typeof body==='string'?body:JSON.stringify(body)});
  const answer=await response.json();if(!response.ok||!answer.ok)throw Error(answer.error||'MC02 runner rejected');return answer;
 }
 function controls()''')
    s=replace_once(s,"report={schemaVersion:1,kind:'EXPERIMENTAL_LOCAL_ONLY'", "rawReport=null;report=null;mc02Started=false;const planSha256=await P.hash(P.canonical(plan));const start=await mc02Post('begin',{variant:v,plan,planSha256,canonicalPlan:P.canonical(plan),environment:env});if(start.mode==='REPLAY'){rawReport=start.raw;report=JSON.parse(rawReport);$('rows').replaceChildren();report.results.forEach(show);status('MC02 replay · immutable original report · no new run');return;}P.check(start.mode==='START','MC02 reservation missing');mc02Started=true;report={schemaVersion:1,kind:'EXPERIMENTAL_LOCAL_ONLY'")
    s=replace_once(s,"planSha256:await P.hash(P.canonical(plan)),results:[],startedAt:new Date().toISOString()", "planSha256,results:[],startedAt:start.startedAt,mc02:start.metadata")
    s=replace_once(s,"report.finishedAt=new Date().toISOString();status(","report.finishedAt=new Date().toISOString();rawReport=JSON.stringify(report,null,2)+'\\n';const end=await mc02Post('finish',rawReport);mc02Started=false;status('MC02 '+end.outcome+' / NO_CREDIT · '+")
    s=replace_once(s,"}catch(e){status('BLOCKED: '+e.message);}","}catch(e){if(mc02Started&&report){for(const j of report.plan.slice(report.results.length))report.results.push({...j,status:'NOT_RUN'});report.finishedAt=new Date().toISOString();rawReport=JSON.stringify(report,null,2)+'\\n';try{await mc02Post('interrupt',rawReport);mc02Started=false;}catch(_){} }status('BLOCKED: '+e.message+' · pending custody preserved');}")
    s=replace_once(s,"JSON.stringify(report,null,2)+'\\n'],{type:'application/json'}", "rawReport??JSON.stringify(report,null,2)+'\\n'],{type:'application/json'}")
    s=replace_once(s,"a.download='INDEX-BENCHMARK-EXPERIMENT-'+v.variantSha256.slice(0,12)+'.json'", "a.download='INDEX-MC02-'+report.mc02.native+'-'+report.mc02.host+'.json'")
    s=replace_once(s,"status('Staged variant verified. Run A/B.');", "status('MC02 candidate · approved reservation required · NO_CREDIT');")
    # The normal A/B page and JS retain their byte pins. The overlay has a distinct URL.
    h=replace_once(h,'src="labs/benchmark/experiment.js"','src="labs/benchmark/mc02-experiment.js"')
    h=replace_once(h,'Experimental results are not official evidence.', 'MC02 isolated preparation. Original raw report retained locally. No production credit.')
    h=replace_once(h,'>RUN A/B<','>RUN A/B / MC02<')
    for name,value in [('mc02-experiment.js',s),('mc02-experiment.html',h)]:
        p=lab/name
        with p.open('x',encoding='utf-8',newline='') as f:f.write(value)
    return {f'labs/benchmark/{n}':sha((lab/n).read_bytes()) for n in ('mc02-experiment.js','mc02-experiment.html')}

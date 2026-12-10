'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),cp=require('node:child_process');
const root=path.resolve(__dirname,'../..'),dir=__dirname,read=(p)=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p)),local=p=>JSON.parse(fs.readFileSync(path.join(dir,p))),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),gitblob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const rec=local('source-receipt.json'),old=[json('data/tools.json'),json('data/fx.json')],cand=[local('tools.candidate.json'),local('fx.candidate.json')];
const historical=json('labs/global-performance/provenance.json');
for(const [p,h] of Object.entries(rec.cataloguePins)){assert.equal(historical.files[p],h,p+' pin');assert.equal(sha(read(p)),h,p+' bytes');}
const protect=t=>Object.fromEntries(Object.entries(t).filter(([k])=>!['copy','parameters','development'].includes(k)));
const owner=local('owner-review.json');
for(const [p,h] of Object.entries(owner.candidateBlobs))assert.equal(gitblob(fs.readFileSync(path.join(dir,p))),h,'exact owner candidate '+p);
const tally={controls:0,numeric:0,color:0,toggle:0,choice:0,eligible:0,mappings:0,explanations:0,behaviours:0,blankNotes:0,legacyMappingExceptions:0};
const exceptions=[];
const ids=new Set();
for(let i=0;i<2;i++){
  const a=old[i],b=cand[i];assert.deepEqual({...a,tools:undefined},{...b,tools:undefined});assert.equal(b.tools.length,i?38:20);
  for(let n=0;n<b.tools.length;n++){
    const t=b.tools[n],o=a.tools[n],m=rec.tools.find(x=>x.id===t.toolId);
    assert.ok(m&&!ids.has(t.toolId));ids.add(t.toolId);assert.deepEqual(protect(t),protect(o));if(!i)assert.equal(t.copy.short,o.copy.short);
    for(const k of ['short','about'])assert.ok(typeof t.copy[k]==='string'&&t.copy[k].trim(),t.toolId+' '+k);
    assert.ok(t.copy.implementation===null||typeof t.copy.implementation==='string');
    const bytes=read(t.file);assert.equal(gitblob(bytes),m.blob,t.file+' blob');assert.equal(sha(bytes),m.sha256,t.file+' SHA');assert.equal(historical.files[t.file],m.sha256);
    const match=bytes.toString('utf8').match(/window\.INDEX_TOOL\s*=\s*(\{[\s\S]*?\n\s*\});/);
    assert.ok(match,t.file+' manifest');const raw=i?match[1]:match[1].replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g,'$1"$2":').replace(/,\s*([}\]])/g,'$1');const manifest=JSON.parse(raw);
    assert.deepEqual(manifest.params,m.params);assert.deepEqual(manifest.colors??[],m.colors);assert.deepEqual(manifest.audio??[],m.audio);assert.deepEqual(manifest.capabilities,m.capabilities);assert.equal(manifest.name,m.manifestName);
    if(i){assert.match(m.upstreamBlob,/^[0-9a-f]{40}$/);assert.ok(m.source.includes(rec.upstreamRevision));assert.equal(t.effect.provenance.source,m.source);}
    const ctr=[...m.params.map(p=>({...p,kind:p.type==='toggle'?'toggle':p.type==='choice'?'choice':'numeric'})),...m.colors.map(p=>({...p,kind:'color'}))];
    assert.equal(t.parameters.length,ctr.length);assert.equal(new Set(t.parameters.map(p=>p.key)).size,ctr.length);
    for(const p of ctr){const q=t.parameters.find(x=>x.key===p.key);assert.ok(q&&q.label===p.label,t.toolId+' '+p.key);for(const field of ['behaviour','explanation','mapping'])assert.ok(q[field]===null||typeof q[field]==='string',t.toolId+' '+p.key+' '+field);if(q.mapping&&!m.audio.includes(p.key)){exceptions.push({toolId:t.toolId,key:p.key,text:q.mapping});tally.legacyMappingExceptions++;}tally.behaviours+=+!!q.behaviour;tally.blankNotes+=+(!q.behaviour&&!q.explanation&&!q.mapping);tally.controls++;tally[p.kind]++;tally.eligible+=+m.audio.includes(p.key);tally.mappings+=+!!q.mapping;tally.explanations+=+!!q.explanation;}
  }
}
assert.equal(ids.size,58);assert.deepEqual(tally,owner.totals);assert.deepEqual(exceptions,owner.exceptions.map(({toolId,key,text})=>({toolId,key,text})));console.log('RECORDED REVIEW EXCEPTION (not a qualified modulation route)',JSON.stringify(exceptions));
for(const [p,h] of Object.entries(json('labs/benchmark/provenance.json').files))assert.equal(sha(read(p)),h,p+' current benchmark pin');
assert.equal(sha(read('assets/js/playground-webgl2-lab.js')),historical.files['assets/js/playground-webgl2-lab.js']);
assert.equal(sha(read('performance/dataset.json')),'f405f79715586f901cc4904ffbffae080c69a00859a8ae5b8f9ab07082c4dfb1');
assert.equal(gitblob(read('performance/summary.json')),'8d9ec1bc7a65a54dbe237e4857deb817cb73d5fd');
if(fs.existsSync(path.join(root,'.git'))){
  const diff=cp.execFileSync('git',['diff','--name-status',rec.baseline,'HEAD'],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(Boolean);
  for(const line of diff){const [s,p]=line.split('\t');assert.equal(s,'A',line);assert.ok(p.startsWith('labs/editorial-review/')||p==='tests/index-editorial-review-smoke.html'||p==='.github/workflows/index-editorial-review.yml',line);}
  console.log('PASS original tracked tree unchanged; additions only:',diff.length);
}else console.log('Git tree comparison unavailable in ZIP checkout; individual pinned byte checks performed.');
console.log('PASS exact owner text, reviewed control keys, protected metadata, manifests, bounded legacy exception and benchmark pins',JSON.stringify(tally));

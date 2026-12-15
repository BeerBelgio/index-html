/* Offline static checks; no native GPU claim. Run with Node 18+ from any cwd. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p)),sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const c=vm.createContext({console,TextEncoder,TextDecoder});c.window=c;
const run=p=>vm.runInContext(read(p),c,{filename:p});
const tracking=['vendor/typescript.js','sources.js','source-loader.js','analysis.js','gpu-simple.js','adaptive.js','sensitivity.js','host.js'];
for(const p of tracking)run('assets/tracking/'+p);
run('assets/js/playground-import-preflight-afe-i2.js');run('assets/js/index-numeric-controls.js');
const env={native:true,nativeControls:true,enableOriginalInput:true,enableAdvancedPasses:true,enableReplacement:true,enableClockBindings:true,enablePassHistory:true,enableChainHistory:true,enableTracking:true};
const gen=json('data/tools.json').tools,fx=json('data/fx-afe-i2.json').tools,base=json('data/fx.json').tools,all=[...gen,...fx];
assert.equal(gen.length,20);assert.equal(base.length,38);assert.equal(fx.length,42);assert.equal(new Set(all.map(t=>t.toolId)).size,62);assert.equal(new Set(all.map(t=>t.slug)).size,62);assert.deepEqual(fx.slice(0,38),base);
const ed=json('data/editorial.json'),bindings=json('data/editorial-bindings.json');const view=require(path.join(root,'assets/js/index-editorial.js')).reconcile(all,ed,bindings);assert.equal(view.diagnostics.length,0);assert.equal(ed.tools.length,62);assert.equal(bindings.tools.length,62);
for(const t of all){const b=bindings.tools.find(b=>b.toolId===t.toolId);assert.equal(sha(t.file),b.sha256,t.name);}
console.log('PASS 62 unique catalogue entries and editorial bindings; 62/62 HTML hashes');
const manifests=new Map();for(const t of fx){const m=JSON.parse(read(t.file).match(/window\.INDEX_TOOL\s*=\s*(\{[\s\S]*?\n\});/)[1]);manifests.set(t.toolId,m);const assessment=c.IndexImportPreflight.assess(m,env);assert.notEqual(assessment.status,'UNSUPPORTED',t.name+': '+assessment.reason);assert.equal(assessment.role,'effect-webgl2');assert.equal(m.version,t.version);assert.equal(m.effect.moduleVersion,t.effect?.moduleVersion??t.version);assert.equal(m.effect.moduleId,t.effect?.moduleId??t.toolId);}
console.log('PASS 42/42 FX identity and preflight with AFE opt-ins');
for(const t of fx.slice(-4)){const m=manifests.get(t.toolId);assert.equal(c.IndexImportPreflight.assess(m,{native:true,nativeControls:true}).status,'UNSUPPORTED',t.name);}
const trackingManifest=manifests.get('openmosh-tracking');for(const mutate of [m=>m.params[0].max=49,m=>m.effect.tracking='openmosh-tracking-v3',m=>m.effect.passes[0].fragment+='\n// modified']){const m=structuredClone(trackingManifest);mutate(m);assert.equal(c.IndexImportPreflight.assess(m,env).status,'UNSUPPORTED');}
console.log('PASS 7 negative preflight tests (4 missing opt-ins, 3 altered Tracking descriptors)');
const lib=c.AFE07Tracking.init();assert.equal(lib.compilerVersion,'5.8.3');assert.equal(Object.keys(lib.compiled).length,11);assert.equal(lib.definition.params.length,16);console.log('PASS pinned Tracking runtime closure: 11 modules, TypeScript '+lib.compilerVersion);
for(const pin of ['labs/benchmark/provenance.json','labs/benchmark/acquisition.json']){const p=json(pin);for(const [f,h] of Object.entries(p.files))assert.equal(sha(f),h,f);console.log('PASS '+pin+' '+Object.keys(p.files).length+' pinned files');}
// Check actual HTML routes and exact AFE script set, with no lab recorder.
for(const p of ['index.html','tool.html','playground.html']){const s=read(p);for(const name of ['playground-webgl2-afe-i2.js','playground-import-preflight-afe-i2.js','index-catalogues-afe-i2.js','assets/tracking/host.js'])assert(s.includes(name),p+' '+name);assert(!s.includes('afe-i2-recorder.js'));for(const m of s.matchAll(/<script\s+src="([^"?]+)(?:\?[^"\n]*)?"/g))assert(fs.existsSync(path.join(root,m[1])),p+' '+m[1]);}
console.log('PASS HOME / TOOL / PLAYGROUND AFE wiring and local script paths');
// Exercise the actual preview manifest reader and its rejection path with local bytes.
(async()=>{c.fetch=async p=>({ok:fs.existsSync(path.join(root,p)),text:async()=>read(p)});run('assets/js/index-fx-preview-afe.js');for(const t of fx)assert.equal((await c.IndexFXPreview.manifest(t)).effect.moduleId,t.effect?.moduleId??t.toolId);const t={...fx.at(-1),toolId:'negative-test',effect:{...fx.at(-1).effect,moduleId:'invalid'}};await assert.rejects(c.IndexFXPreview.manifest(t),/identity mismatch/);console.log('PASS actual AFE preview manifest reader 42/42, negative identity rejected');})().catch(e=>{console.error(e);process.exitCode=1;});

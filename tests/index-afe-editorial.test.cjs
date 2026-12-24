'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const json=p=>JSON.parse(fs.readFileSync(path.join(__dirname,'..',p),'utf8'));
const gen=json('data/tools.json').tools,fx=json('data/fx-afe-i2.json').tools,ed=json('data/editorial.json'),bindings=json('data/editorial-bindings.json'),expected=json('tests/fixtures/index-afe-v13.json');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,'..',p))).digest('hex');
assert.equal(ed.revision,'2026-12-15-v13-owner-approved');
const {reconcile}=require('../assets/js/index-editorial.js'),v=reconcile([...gen,...fx],ed,bindings);assert.equal(v.status,'approved');let n=0;
for(const x of expected.tools){const t=fx.find(t=>t.toolId===x.toolId),o=v.view(t);assert.equal(t.version,x.internalVersion);assert.equal(t.publicVersion,x.version);assert.equal(t.file,x.file);assert.equal(t.publicDownloadName,x.downloadName);assert.deepEqual(t.conceptTags,x.conceptTags);assert.deepEqual(o.copy,x.copy);assert.deepEqual(o.parameters,x.parameters);assert.deepEqual(o.development,x.development);assert.deepEqual(o.lineage,x.lineage);n+=o.parameters.length;assert.equal(sha(''+t.file),bindings.tools.find(b=>b.toolId===t.toolId).sha256);}
assert.equal(n,31);assert.equal(ed.tools.length,62);assert.equal(ed.tools.flatMap(t=>t.parameters).length,424);
for(const p of ['home-page.js','tool-page.js','playground-dual-fx-afe-i2.js'])assert(fs.readFileSync(path.join(__dirname,'../assets/js',p),'utf8').includes('tool.publicVersion'),p);
assert(fs.readFileSync(path.join(__dirname,'../playground.html'),'utf8').includes('playground-dual-fx-afe-i2.js?v=afe-rc2'));
console.log('PASS v13 frozen editorial expectations; 4/4 public versions, copy, tags, lineage, limitations; 31/31 notes; 424 total controls; 62 entries; live route label wiring');
require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'cellular-live.cjs')],{stdio:'inherit'});

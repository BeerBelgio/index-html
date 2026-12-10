/* Verify release metadata and generator-only ZIP entries without a browser or GPU. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p));
const version='0.25.0',bench='0.4.0 FINAL',hash=b=>createHash('sha256').update(b).digest('hex');
let n=0;const ck=(ok,name)=>{assert(ok,name);console.log('PASS '+name);n++;};
(async()=>{
 for(const page of ['index.html','about.html','tool.html','playground.html'])assert.equal((read(page).toString().match(/name="index-html-build" content="0\.25\.0"/g)||[]).length,1,page);
 ck(true,'all four platform build labels aligned');
 for(const page of ['index','benchmark','serial','experiment'])assert(read('labs/benchmark/'+page+'.html').toString().includes(bench),page);
 ck(true,'all four benchmark release labels aligned');
 const pin=json('labs/benchmark/provenance.json'),legacy=json('labs/global-performance/provenance.json'),serial=json('labs/serial-fx/provenance.json');
 for(const [p,h] of Object.entries(pin.files))assert.equal(hash(read(p)),h,p);
 ck(true,'current Benchmark pin matches all files');
 ck(hash(read('data/tools.json'))===legacy.files['data/tools.json']&&json('data/tools.json').project.releaseBuild==='0.22.1','historical generator catalogue bytes preserved');
 ck(hash(Buffer.from(JSON.stringify(Object.fromEntries(Object.entries(legacy.files).sort(([a],[b])=>a<b?-1:a>b?1:0)))))===serial.globalPinSha256,'historical serial/global canonical binding preserved');
 let calls=[];global.fetch=async p=>{calls.push(p);const b=read(p);return {ok:true,json:async()=>JSON.parse(b),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};};
 require('../../assets/js/download-all.js');
 global.document={querySelector:q=>{assert.equal(q,'meta[name="index-html-build"]');return {content:version}}};
 const bundle=await INDEX_DOWNLOAD_ALL.buildBundleEntries();
 const manifest=JSON.parse(new TextDecoder().decode(bundle.entries.find(e=>e.name.endsWith('/INDEX-HTML-MANIFEST.json')).bytes));
 ck(bundle.catalogue.project.releaseBuild===version&&manifest.project.build===version&&manifest.tools.length===20,'Download All metadata and generator count');
 ck(bundle.entries.length===24&&!calls.some(p=>p.startsWith('openmosh-fx/')),'generator-only ZIP contents');
 ck(new TextDecoder().decode(bundle.entries.find(e=>e.name.endsWith('/README.txt')).bytes).includes('Current bundle: '+version),'bundle README version');
 ck(hash(read('performance/dataset.json'))==='f405f79715586f901cc4904ffbffae080c69a00859a8ae5b8f9ab07082c4dfb1','reference dataset bytes unchanged');
 ck(read('README.md').toString().includes('labs/benchmark/wordmark.svg')&&read('CHANGELOG.md').toString().includes('## [0.25.0]'),'wordmark and changelog');
 console.log('TOTAL '+n+' PASS (release metadata, bundle and pins)');
})().catch(e=>{console.error(e);process.exitCode=1;});

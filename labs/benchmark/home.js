/* Presentation of the accepted, pinned reference summary. No reclassification or mutation. */
(function(root){'use strict';
 const CLASSES=['Light','Moderate','Heavy','Intensive'], KINDS=['generator','effect'];
 function model(summary,dataset,catalogues,current){
  const count=dataset.runs.reduce((n,r)=>n+r.rows.length,0);
  if(summary.records!==count||summary.datasetRuns!==dataset.runs.length)throw Error('Reference coverage mismatch');
  const entries=Object.values(summary.tools||{}),byId=new Map(catalogues.map(t=>[t.toolId,t])),ids=new Map(current.tools.map(t=>[t.id,t]));
  if(current.schemaVersion!==1||ids.size!==current.tools.length||byId.size!==catalogues.length||byId.size!==ids.size||new Set(entries.map(t=>t.id)).size!==entries.length)throw Error('Catalogue coverage mismatch');
  for(const [key,t] of Object.entries(summary.tools||{})){const cat=byId.get(t.id),i=ids.get(t.id);if(key!==t.id+'@'+t.sha256||!cat||!i||cat.toolType!==t.kind||cat.version!==t.version||i.version!==t.version||i.sha256!==t.sha256)throw Error('Non-current summary entry '+t.id);}
  const rows=catalogues.map(cat=>{const i=ids.get(cat.toolId);if(!i||i.version!==cat.version||!KINDS.includes(cat.toolType))throw Error('Current identity mismatch '+cat.toolId);const t=summary.tools[cat.toolId+'@'+i.sha256],p=t?.primary;
   if(t&&p&&p.metric!==(cat.toolType==='generator'?'pipeline-p95':'gpu-paired-p95'))throw Error('Invalid metric '+cat.toolId);
   const classified=t?.status==='AVAILABLE'&&p&&CLASSES.includes(p.classification)&&Number.isFinite(p.costMs)&&Number.isFinite(p.fps);
   return {id:cat.toolId,name:cat.name,slug:cat.slug,kind:cat.toolType,classification:classified?p.classification:null,cost:classified?p.costMs:null,fps:Number.isFinite(p?.fps)?p.fps:null,n:Number.isFinite(p?.n)?p.n:0};});
  const counts=Object.fromEntries(KINDS.map(k=>[k,CLASSES.map(c=>rows.filter(r=>r.kind===k&&r.classification===c).length)]));
  const hardware=[...new Set(dataset.runs.map(r=>r.environment.gpuFamily))];
  return {rows,counts,records:count,runs:dataset.runs.length,hardware,unclassified:rows.filter(r=>!r.classification).length};
 }
 function select(rows,{kind='all',classification='all',query='',sort='name'}={}){
  const q=query.trim().toLowerCase(),rank=r=>r.classification?CLASSES.indexOf(r.classification):CLASSES.length,desc=(a,b)=>a===null?(b===null?0:1):b===null?-1:b-a;
  return rows.filter(r=>(kind==='all'||r.kind===kind)&&(classification==='all'||r.classification===classification)&&(!q||(r.name+' '+r.id).toLowerCase().includes(q))).sort((a,b)=>{const d=sort==='class'?rank(a)-rank(b):sort==='fps'?desc(a.fps,b.fps):sort==='cost'?desc(a.cost,b.cost):0;return d||a.name.localeCompare(b.name)||a.id.localeCompare(b.id);});
 }
 root.IndexCBReference={model,select};if(typeof module!=='undefined')module.exports=root.IndexCBReference;
 if(typeof document==='undefined')return;
 const $=id=>document.getElementById(id),P=IndexGlobalProtocol;
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 let m,kind='all',classification='all';
 function chart(){
  const host=$('ref-chart');host.replaceChildren();const max=Math.max(1,...CLASSES.map((c,i)=>m.counts.generator[i]+m.counts.effect[i]));
  CLASSES.forEach((c,i)=>{
   const g=m.counts.generator[i],f=m.counts.effect[i],row=el('button','cb-chart-row');row.type='button';row.setAttribute('aria-pressed',String(classification===c));row.setAttribute('aria-label',`${c}: ${g} generators, ${f} FX. Filter by this class.`);
   row.append(el('span','cb-chart-label',c));const track=el('span','cb-chart-track');
   for(const [cls,n] of [['generator',g],['effect',f]]){const seg=el('span','cb-chart-segment '+cls,String(n));seg.style.width=(100*n/max)+'%';track.append(seg);}row.append(track,el('span','cb-chart-total',String(g+f)));row.onclick=()=>{classification=classification===c?'all':c;chart();render();};host.append(row);
  });
 }
 function render(){
  const rows=select(m.rows,{kind,classification,query:$('ref-search').value,sort:$('ref-sort').value});
  for(const k of KINDS){const selected=rows.filter(r=>r.kind===k),body=$(k==='generator'?'ref-generators':'ref-effects');body.replaceChildren();
   for(const r of selected){const tr=el('tr');const td=el('td');const a=el('a',null,r.name);a.href='tool.html?tool='+encodeURIComponent(r.slug||r.id);td.append(a);tr.append(td);for(const v of [r.id,r.classification||'NOT MEASURED',r.cost===null?'—':r.cost.toFixed(2),r.fps===null?'—':r.fps.toFixed(2),String(r.n)])tr.append(el('td',null,v));body.append(tr);}
   if(!selected.length){const tr=el('tr'),td=el('td',null,'No matching tools');td.colSpan=6;tr.append(td);body.append(tr);}
   $(k==='generator'?'ref-generator-panel':'ref-effect-panel').hidden=kind!=='all'&&kind!==k;
  }
  $('ref-filter-status').textContent=rows.length+' of '+m.rows.length+' tools'+(classification==='all'?'':' · '+classification);
  for(const b of document.querySelectorAll('[data-ref-kind]'))b.setAttribute('aria-pressed',String(b.dataset.refKind===kind));
  $('ref-clear-class').hidden=classification==='all';
 }
 async function read(path,digest){const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('Unavailable '+path);if(!digest)return r.json();const bytes=await r.arrayBuffer();if(await P.hash(bytes)!==digest)throw Error('Reference pin mismatch '+path);return JSON.parse(new TextDecoder().decode(bytes));}
 (async()=>{try{
  const pin=await IndexCBIntegrity.verify();if(!pin.files['performance/summary.json'])throw Error('Missing reference summary pin');const d=await read('performance/dataset.json',pin.files['performance/dataset.json']);await IndexCBData.verifyDataset(d);
  const s=await read('performance/summary.json',pin.files['performance/summary.json']);if(s.datasetSha256!==pin.files['performance/dataset.json']||s.baseline!==pin.baseline||s.reference.size.join()!=='1920,1080'||s.reference.target!==60||s.reference.windowSeconds!==8||s.reference.warmupFrames!==8||s.reference.preset!=='defaults')throw Error('Reference summary provenance mismatch');
  const acquisition=await read('labs/benchmark/acquisition.json',pin.files['labs/benchmark/acquisition.json']);const g=await read('data/tools.json',acquisition.files['data/tools.json']),f=await read('data/fx.json',acquisition.files['data/fx.json']);if(!pin.files['performance/current-tools.json'])throw Error('Missing current identity pin');const current=await read('performance/current-tools.json',pin.files['performance/current-tools.json']);const map=new Map(current.tools.map(t=>[t.id,t]));if(![...g.tools,...f.tools].every(t=>map.get(t.toolId)?.sha256===acquisition.files[t.file]))throw Error('Acquisition and reference identity mismatch');m=model(s,d,[...g.tools,...f.tools],current);
  $('ref-records').textContent=m.records.toLocaleString('en-US');$('ref-tools').textContent=String(m.rows.length);$('ref-machines').textContent=String(m.hardware.length);$('ref-hardware').textContent=m.hardware.join(' / ');$('ref-family-count').textContent=m.rows.filter(r=>r.kind==='generator').length+' generators / '+m.rows.filter(r=>r.kind==='effect').length+' FX';$('status').textContent=m.runs+' source runs · Owner Verified · Current Revision Only · '+m.unclassified+' unclassified · Full HD / 60 FPS';
  $('ref-content').hidden=false;chart();render();
  for(const b of document.querySelectorAll('[data-ref-kind]'))b.onclick=()=>{kind=b.dataset.refKind;render();};
  $('ref-search').oninput=render;$('ref-sort').onchange=render;$('ref-clear-class').onclick=()=>{classification='all';chart();render();};
 }catch(e){$('status').textContent='BLOCKED: '+e.message;$('ref-content').hidden=true;}})();
})(globalThis);

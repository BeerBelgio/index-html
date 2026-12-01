/* Presentation of the accepted, pinned reference summary. No reclassification or mutation. */
(function(root){'use strict';
 const CLASSES=['Light','Moderate','Heavy','Intensive'], KINDS=['generator','effect'];
 function model(summary,dataset,catalogues){
  const count=dataset.runs.reduce((n,r)=>n+r.rows.length,0);
  if(summary.records!==count||summary.datasetRuns!==dataset.runs.length)throw Error('Reference coverage mismatch');
  const entries=Object.values(summary.tools||{});if(!entries.length||new Set(entries.map(t=>t.id)).size!==entries.length)throw Error('Reference catalogue coverage mismatch');
  const byId=new Map(catalogues.map(t=>[t.toolId,t]));if(byId.size!==catalogues.length||byId.size!==entries.length)throw Error('Catalogue coverage mismatch');
  const rows=entries.map(t=>{
   const cat=byId.get(t.id),p=t.primary;
   if(!cat||cat.toolType!==t.kind||cat.version!==t.version||!KINDS.includes(t.kind)||t.status!=='AVAILABLE'||!p||!CLASSES.includes(p.classification)||!Number.isFinite(p.costMs)||!Number.isFinite(p.fps)||p.metric!==(t.kind==='generator'?'pipeline-p95':'gpu-paired-p95'))throw Error('Invalid accepted summary entry '+t.id);
   return {id:t.id,name:cat.name,slug:cat.slug,kind:t.kind,classification:p.classification,cost:p.costMs,fps:p.fps,n:p.n};
  });
  const counts=Object.fromEntries(KINDS.map(k=>[k,CLASSES.map(c=>rows.filter(r=>r.kind===k&&r.classification===c).length)]));
  const hardware=[...new Set(dataset.runs.map(r=>r.environment.gpuFamily))];if(!hardware.length)throw Error('Missing reference hardware');
  return {rows,counts,records:count,runs:dataset.runs.length,hardware};
 }
 function select(rows,{kind='all',classification='all',query='',sort='name'}={}){
  const q=query.trim().toLowerCase();return rows.filter(r=>(kind==='all'||r.kind===kind)&&(classification==='all'||r.classification===classification)&&(!q||(r.name+' '+r.id).toLowerCase().includes(q))).sort((a,b)=>{const d=sort==='class'?CLASSES.indexOf(a.classification)-CLASSES.indexOf(b.classification):sort==='fps'?b.fps-a.fps:sort==='cost'?b.cost-a.cost:0;return d||a.name.localeCompare(b.name)||a.id.localeCompare(b.id);});
 }
 root.IndexCBReference={model,select};if(typeof module!=='undefined')module.exports=root.IndexCBReference;
 if(typeof document==='undefined')return;
 const $=id=>document.getElementById(id),P=IndexGlobalProtocol;
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
 let m,kind='all',classification='all';
 function chart(){
  const host=$('ref-chart');host.replaceChildren();const max=Math.max(...CLASSES.map((c,i)=>m.counts.generator[i]+m.counts.effect[i]));
  CLASSES.forEach((c,i)=>{
   const g=m.counts.generator[i],f=m.counts.effect[i],row=el('button','cb-chart-row');row.type='button';row.setAttribute('aria-pressed',String(classification===c));row.setAttribute('aria-label',`${c}: ${g} generators, ${f} FX. Filter by this class.`);
   row.append(el('span','cb-chart-label',c));const track=el('span','cb-chart-track');
   for(const [cls,n] of [['generator',g],['effect',f]]){const seg=el('span','cb-chart-segment '+cls,String(n));seg.style.width=(100*n/max)+'%';track.append(seg);}row.append(track,el('span','cb-chart-total',String(g+f)));row.onclick=()=>{classification=classification===c?'all':c;chart();render();};host.append(row);
  });
 }
 function render(){
  const rows=select(m.rows,{kind,classification,query:$('ref-search').value,sort:$('ref-sort').value});
  for(const k of KINDS){const selected=rows.filter(r=>r.kind===k),body=$(k==='generator'?'ref-generators':'ref-effects');body.replaceChildren();
   for(const r of selected){const tr=el('tr');const td=el('td');const a=el('a',null,r.name);a.href='tool.html?tool='+encodeURIComponent(r.slug||r.id);td.append(a);tr.append(td);for(const v of [r.id,r.classification,r.cost.toFixed(2),r.fps.toFixed(2),String(r.n)])tr.append(el('td',null,v));body.append(tr);}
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
  const g=await read('data/tools.json'),f=await read('data/fx.json');m=model(s,d,[...g.tools,...f.tools]);
  $('ref-records').textContent=m.records.toLocaleString('en-US');$('ref-tools').textContent=String(m.rows.length);$('ref-machines').textContent=String(m.hardware.length);$('ref-hardware').textContent=m.hardware.join(' / ');$('ref-family-count').textContent=m.rows.filter(r=>r.kind==='generator').length+' generators / '+m.rows.filter(r=>r.kind==='effect').length+' FX';$('status').textContent=m.runs+' accepted runs · Owner Verified · Full HD / 60 FPS reference classification';
  $('ref-content').hidden=false;chart();render();
  for(const b of document.querySelectorAll('[data-ref-kind]'))b.onclick=()=>{kind=b.dataset.refKind;render();};
  $('ref-search').oninput=render;$('ref-sort').onchange=render;$('ref-clear-class').onclick=()=>{classification='all';chart();render();};
 }catch(e){$('status').textContent='BLOCKED: '+e.message;$('ref-content').hidden=true;}})();
})(globalThis);

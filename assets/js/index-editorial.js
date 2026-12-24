/* INDEX presentation-only overlay. No mutation of catalogue, manifest or runtime state. */
(function(root){
  'use strict';
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const own=(v,k)=>Object.hasOwn(v,k);
  const exact=(v,keys,optional=[])=>record(v)&&keys.every(k=>own(v,k))&&Object.keys(v).every(k=>keys.includes(k)||optional.includes(k));
  const nonempty=v=>typeof v==='string'&&v.trim().length>0;
  const note=v=>v===null||typeof v==='string';
  const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  const check=(v,m)=>{if(!v)throw Error(m);};
  function indexed(rows,known){
    check(Array.isArray(rows),'expected tools array');
    const map=new Map();
    for(const row of rows){
      check(record(row)&&nonempty(row.toolId)&&known.has(row.toolId)&&!map.has(row.toolId),'unknown or duplicate tool ID');
      map.set(row.toolId,row);
    }
    return map;
  }
  function reconcile(base,overlay,bindings){
    const known=new Set(base.map(t=>t.toolId)),views=new Map(),diagnostics=[];
    const result=()=>({view:t=>views.get(t.toolId)||t,diagnostics,status:diagnostics.length?'fallback':'approved'});
    let ed,rev;
    try{
      check(exact(overlay,['schema','revision','tools'])&&overlay.schema==='index-editorial/1'&&nonempty(overlay.revision),'editorial schema');
      check(exact(bindings,['schema','tools'])&&bindings.schema==='index-editorial-bindings/1','binding schema');
      ed=indexed(overlay.tools,known);rev=indexed(bindings.tools,known);
    }catch(e){diagnostics.push({toolId:null,reason:e.message});return result();}
    for(const t of base){
      try{
        const b=rev.get(t.toolId),o=ed.get(t.toolId);
        check(exact(b,['toolId','version','file','sha256','controls'])&&b.version===t.version&&b.file===t.file&&hash(b.sha256)&&Array.isArray(b.controls),'missing/stale technical binding');
        check(exact(o,['toolId','version','fileSha256','copy','parameters','development'])&&o.version===b.version&&o.fileSha256===b.sha256,'missing/stale editorial entry');
        check(exact(o.copy,['short','about','implementation'])&&nonempty(o.copy.short)&&nonempty(o.copy.about)&&note(o.copy.implementation),'invalid copy');
        check(exact(o.development,['limitations'],['nextIdeas'])&&note(o.development.limitations)&&(!own(o.development,'nextIdeas')||(Array.isArray(o.development.nextIdeas)&&o.development.nextIdeas.every(nonempty))),'invalid development');
        const controls=new Map();
        for(const c of b.controls){
          check(exact(c,['key','label','audioEligible'])&&nonempty(c.key)&&nonempty(c.label)&&typeof c.audioEligible==='boolean'&&!controls.has(c.key),'invalid technical control binding');
          controls.set(c.key,c);
        }
        check(Array.isArray(o.parameters)&&o.parameters.length===controls.size,'control coverage mismatch');
        const seen=new Set(),parameters=[];
        for(const p of o.parameters){
          check(exact(p,['key','behaviour','explanation','mapping'])&&controls.has(p.key)&&!seen.has(p.key),'unknown/duplicate/forbidden control field');
          check(note(p.behaviour)&&note(p.explanation)&&note(p.mapping),'invalid control note');
          const c=controls.get(p.key);check(!p.mapping||c.audioEligible,'mapping not declared in audio[]');
          seen.add(p.key);parameters.push({key:p.key,label:c.label,behaviour:p.behaviour,explanation:p.explanation,mapping:p.mapping});
        }
        // Only approved presentation fields are replaced; runtime metadata stays original.
        views.set(t.toolId,{...t,copy:{short:o.copy.short,about:o.copy.about,implementation:o.copy.implementation},parameters,development:{limitations:o.development.limitations,...(own(o.development,'nextIdeas')?{nextIdeas:o.development.nextIdeas.slice()}: {})}});
      }catch(e){diagnostics.push({toolId:t.toolId,reason:e.message});}
    }
    return result();
  }
  async function load(base,fetcher=root.fetch.bind(root)){
    let result;
    try{
      const read=async p=>{const r=await fetcher(p,{cache:'no-store'});if(!r.ok)throw Error(p+' HTTP '+r.status);return r.json();};
      const [o,b]=await Promise.all([read('data/editorial.json'),read('data/editorial-bindings.json')]);
      const revisions=root.IndexCatalogues?.editorial;
      result=reconcile(base,...(revisions ? revisions(base,o,b) : [o,b]));
    }catch(e){result={view:t=>t,diagnostics:[{toolId:null,reason:e.message}],status:'fallback'};}
    if(root.document){
      root.document.documentElement.dataset.editorialStatus=result.status;
      if(result.diagnostics.length){
        console.warn('[INDEX editorial] Original notes used for rejected entries.',result.diagnostics);
        const notice=root.document.getElementById('editorial-notice');
        if(notice){notice.hidden=false;notice.textContent='Some editorial notes could not be verified. Original catalogue notes are shown for affected tools.';}
      }
    }
    return result;
  }
  const api={reconcile,load};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.IndexEditorial=api;
})(globalThis);

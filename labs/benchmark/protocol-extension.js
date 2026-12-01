/* CB-01 plan extension; frozen original protocol remains untouched. */
(()=>{'use strict';const P=IndexGlobalProtocol,original=P.plan;
P.plan=(g,f,mode,opts={})=>{
 if(mode==='standard')return original(g,f,'global').filter(j=>j.requested.width===1920&&j.requested.height===1080);
 if(mode==='paired'){P.check(f.some(t=>t.toolId===opts.id),'Choose an FX for paired mode');return ['fx-generator','fx-image'].flatMap(family=>original(g,f,'single',{...opts,family}));}
 return original(g,f,mode,opts);
};})();

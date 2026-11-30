/* Transactional local journal. One run metadata record; one row per attempt. */
(function(root){'use strict';const P=IndexGlobalProtocol;
 function req(r){return new Promise((ok,bad)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);});}
 function done(t){return new Promise((ok,bad)=>{t.oncomplete=ok;t.onabort=t.onerror=()=>bad(t.error||Error('Transaction aborted'));});}
 async function open(){const r=indexedDB.open('index-global-performance-030',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('runs',{keyPath:'runId'});const a=d.createObjectStore('attempts',{keyPath:['runId','jobId','attempt']});a.createIndex('run','runId');};const db=await req(r);return {
  async putRun(run){const t=db.transaction('runs','readwrite'),end=done(t);t.objectStore('runs').put(run);await end;},
  async runs(){const t=db.transaction('runs','readonly');return req(t.objectStore('runs').getAll());},
  async attempts(runId){const t=db.transaction('attempts','readonly');const a=await req(t.objectStore('attempts').index('run').getAll(runId));return a.sort((x,y)=>x.jobId.localeCompare(y.jobId)||x.attempt-y.attempt);},
  async begin(a){const t=db.transaction('attempts','readwrite'),end=done(t);t.objectStore('attempts').add(a);await end;},
  async finish(a){const t=db.transaction('attempts','readwrite'),end=done(t),s=t.objectStore('attempts');const old=await req(s.get([a.runId,a.jobId,a.attempt]));if(!old||old.status!=='RUNNING'){t.abort();try{await end;}catch(_){}throw Error('Attempt already finalized or missing');}s.put(a);await end;},
  close(){db.close();}
 };}
 async function exclusive(fn){P.check(navigator.locks?.request,'Web Locks unavailable: cannot guarantee exclusive journal');return navigator.locks.request('index-global-performance-030-run',{ifAvailable:true},async lock=>{P.check(lock,'Another laboratory tab is running');return fn();});}
 root.IndexGlobalStore={open,exclusive};
})(globalThis);

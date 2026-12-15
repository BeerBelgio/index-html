/* INDEX AFE-07F: bounded target lifecycle around pinned OpenMosh HUD analysis.
 * OpenMosh detector, NCC matcher and frame resolver retained. MIT attribution in manifest. */
(function(root){'use strict';
const FADE=.15,WEAK_GRACE=.15,MOTION_GRACE=.18,MOTION_PEAK=.03,MIN_SEP=.045;
function create(lib){const h=lib.hud;let state,grid,last,analyses,signature,prior,latest,ghosts,weak,motion,nextKey,used,counters;
 function reset(){state={boxes:[],salPoints:[],lastAnalyze:-1,lastTick:-1,signature:'',prevLum:null,gridW:0,gridH:0,disturbance:0,primaryKey:-1};grid=null;last=-1;analyses=0;signature='';prior=null;latest=null;ghosts=[];weak=new Map();motion=new Map();nextKey=0;used=new Set();counters={retired:0,acquired:0,motionRejected:0,reconfigured:0};}
 reset();
 function peak(prev,lum,x,y){if(!prev||prev.length!==lum.length)return 0;const {w,h:gh}=grid,cx=Math.round(x*(w-1)),cy=Math.round(y*(gh-1));let m=0;for(let yy=Math.max(0,cy-4);yy<=Math.min(gh-1,cy+4);yy++)for(let xx=Math.max(0,cx-4);xx<=Math.min(w-1,cx+4);xx++){const i=yy*w+xx;m=Math.max(m,Math.abs(lum[i]-prev[i]));}return m;}
 function detect(p,lum,prev){const pts=h.computeSaliency(lum,grid.w,grid.h,p,prev);if(p.hudFollow!=='motion')return pts;const valid=pts.filter(pt=>peak(prev,lum,pt.x,pt.y)>=MOTION_PEAK/Math.max(1,p.sensitivity));counters.motionRejected+=pts.length-valid.length;return valid;}
 function expire(t){ghosts=ghosts.filter(g=>t-g.at<FADE-1e-8);}
 function fill(p,time,seed=false){expire(time);let slots=p.count-state.boxes.length-ghosts.length;if(slots<=0)return;
  const pts=[];for(const pt of state.salPoints){if([...state.boxes,...ghosts.map(g=>g.box),...pts.map(q=>({baseX:q.x,baseY:q.y}))].some(q=>Math.hypot(q.baseX-pt.x,q.baseY-pt.y)<MIN_SEP))continue;pts.push(pt);if(pts.length>=slots)break;}if(!pts.length)return;
  const tmp={boxes:[],salPoints:pts,signature:'',primaryKey:-1};h.syncBoxes(tmp,p,time);
  for(const box of tmp.boxes){const k=nextKey++;let id=box.hex;if(used.has(id)){let i=(0x4000+k)&65535;while(used.has(i.toString(16).toUpperCase().padStart(4,'0'))&&used.size<65536)i=(i+1)&65535;id=i.toString(16).toUpperCase().padStart(4,'0');}used.add(id);box.key=k;box.hex=id;box.acquiredAt=seed?time-.35:time;state.boxes.push(box);motion.set(k,time);counters.acquired++;}
  if(!state.boxes.some(b=>b.key===state.primaryKey))state.primaryKey=state.boxes[0]?.key??-1;
 }
 function retire(b,t){ghosts.push({box:{...b,state:'lost',drawX:b.drawX,drawY:b.drawY},at:t});weak.delete(b.key);motion.delete(b.key);counters.retired++;}
 function reseat(p,t,pts){state.boxes=[];ghosts=[];weak.clear();motion.clear();state.primaryKey=-1;state.lastEase=undefined;state.disturbance=0;state.salPoints=pts;signature=h.hudParamSignature(p);fill(p,t,true);}
 function analyze(rgba,w,height,p,time,aspect){if(!(rgba instanceof Uint8Array)||rgba.length!==w*height*4||!Number.isFinite(time))throw Error('Invalid adaptive sample');if(!grid||grid.w!==w||grid.h!==height||time<last)reset();grid={w,h:height};const lum=h.lumFromRGBA(rgba,w*height),prev=latest,sig=h.hudParamSignature(p),gap=last<0?Infinity:time-last;prior=gap>.4?null:prev;latest=lum;
  const points=detect(p,lum,gap>.4?null:prev);expire(time);
  if(sig!==signature||gap>.4){if(signature&&sig!==signature)counters.reconfigured++;reseat(p,time,points);state.prevLum=lum.slice();state.gridW=w;state.gridH=height;state.lastTick=time;}
  else{state.salPoints=points; // pass detail to disable the upstream Motion fallback/reacquire branch; policy below owns it.
   h.trackBoxes(state,lum,w,height,time,'detail');
   const keep=[];for(const b of state.boxes){if(b.quality<.30){if(!weak.has(b.key))weak.set(b.key,time);}else weak.delete(b.key);
    if(p.hudFollow==='motion'&&peak(prev,lum,b.baseX,b.baseY)>=MOTION_PEAK/Math.max(1,p.sensitivity))motion.set(b.key,time);
    const stale=p.hudFollow==='motion'&&time-(motion.get(b.key)??time)>=MOTION_GRACE-1e-8;
    if(b.state==='lost'||(weak.has(b.key)&&time-weak.get(b.key)>=WEAK_GRACE-1e-8)||stale)retire(b,time);else keep.push(b);
   }state.boxes=keep;fill(p,time);if(!keep.some(b=>b.key===state.primaryKey))state.primaryKey=keep[0]?.key??-1;
  }
  last=time;state.lastAnalyze=time;analyses++;
 }
 function resolve(p,time,w,height){if(!grid)return {boxes:[],disturbance:0};const sig=h.hudParamSignature(p);if(signature!==sig&&latest){counters.reconfigured++;reseat(p,time,detect(p,latest,prior));state.prevLum=latest.slice();state.lastTick=last;}
  expire(time);const f=h.resolveFrame(state,time,w,height,p);if(ghosts.length){const g=h.resolveFrame({boxes:ghosts.map(x=>({...x.box})),primaryKey:-1,disturbance:state.disturbance,lastEase:time},time,w,height,p);g.boxes.forEach((b,i)=>{b.alpha*=Math.max(0,1-(time-ghosts[i].at)/FADE);});f.boxes.push(...g.boxes.slice(0,Math.max(0,p.count-f.boxes.length)));}return f;
 }
 function data(){return {mode:grid?'hud':null,analyses,lastSampleTime:last,grid,disturbance:state.disturbance,targets:state.boxes.map(x=>({id:x.hex,x:x.baseX,y:x.baseY,vx:x.vx,vy:x.vy,w:x.w,h:x.h,quality:x.quality,state:x.state})),lifecycle:{...counters,retiring:ghosts.length,active:state.boxes.length}};}
 return {analyze,resolve,reset,data};
}
root.AFE07Adaptive={create,policy:{FADE,WEAK_GRACE,MOTION_GRACE,MOTION_PEAK,MIN_SEP}};
})(typeof window==='undefined'?globalThis:window);

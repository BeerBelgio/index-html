/* Local, fixed host implementation; no dynamic module selected by imported HTML. */
(function(root){'use strict';
const enums={"follow":["detail","light","motion"],"fill":["none","invert","heat","hue","mix"],"labels":["coords","minimal","full","off"]};
const expected={"apiVersion":2,"type":"fragment-webgl2","moduleId":"openmosh-tracking","moduleVersion":"1.3-afe07f-lab","history":false,"composition":"replace","tracking":"openmosh-tracking-v2","provenance":{"author":"OpenMosh","source":"zivavu/OpenMosh@7117aff5683bc74c870cc6c34b1f9cd7e2c80780 src/lib/tracking","adaptation":"INDEX Tracking unified HUD targets and selectable regional fills; direct native-orientation GPU render; compact label atlas; no ribbons; OpenMosh analysis and palette functions retained; bounded adaptive target retirement and reacquisition, Motion rejects static fallback; fixed-at-acquisition box geometry preserved; 48 target capacity, monotonic detection threshold, extended sensitivity","license":"MIT","notice":"Copyright (c) 2026 OpenMosh; MIT license in assets/tracking/upstream/LICENSE"},"passes":[{"fragment":"#version 300 es\nprecision highp float;\nin vec2 vUV;\nuniform sampler2D uInput;\nout vec4 fragColor;\nvoid main(){fragColor=texture(uInput,vUV);}"}]};
const controlSpec=[{"key":"count","label":"Targets","type":"range","min":1,"max":48,"step":1,"default":5},{"key":"follow","label":"Follows","type":"select","min":0,"max":2,"step":1,"default":0,"options":[{"value":0,"label":"Detail"},{"value":1,"label":"Light"},{"value":2,"label":"Motion"}]},{"key":"sensitivity","label":"Sensitivity","type":"range","min":0,"max":2,"step":0.01,"default":0.5},{"key":"size","label":"Box Size","type":"range","min":0.03,"max":0.3,"step":0.005,"default":0.12},{"key":"fill","label":"Fill","type":"select","min":0,"max":4,"step":1,"default":0,"options":[{"value":0,"label":"HUD / None"},{"value":1,"label":"Invert"},{"value":2,"label":"Heat"},{"value":3,"label":"Hue Shift"},{"value":4,"label":"Mix"}]},{"key":"thickness","label":"Line Width","type":"range","min":0,"max":10,"step":0.5,"default":2},{"key":"labels","label":"Labels","type":"select","min":0,"max":3,"step":1,"default":0,"options":[{"value":0,"label":"Coords"},{"value":1,"label":"IDs"},{"value":2,"label":"Telemetry"},{"value":3,"label":"Off"}]},{"key":"textSize","label":"Text Size","type":"range","min":0,"max":48,"step":1,"default":18}];
const colorSpec=[{"key":"color","label":"Color","default":"#ffffff"}];
function canonical(x){return Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;}
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
function validEffect(e){return same(e,expected);}
function validControls(m){return same(m.params,controlSpec)&&same(m.colors,colorSpec);}
let lib=null;
function init(){if(!lib){const candidate=root.AFE07Load(root.AFE07Sensitivity.patch(root.AFE07Source),root.ts);if(candidate.compilerVersion!=='5.8.3'||candidate.definition.params.length!==16)throw Error('Tracking source closure mismatch');lib=candidate;}return lib;}
function params(state){const values={};for(const p of controlSpec){const v=state[p.key];if(!Number.isFinite(v)||v<p.min||v>p.max||(enums[p.key]&&!Number.isInteger(v)))throw Error('Tracking invalid parameter '+p.key);values[p.key]=enums[p.key]?enums[p.key][v]:v;}if(!/^#[a-f0-9]{6}$/i.test(state.color))throw Error('Tracking invalid color');const p=init().hud.readTrackingParams({...values,mode:'hud',hudFollow:values.follow,hudStyle:'box',links:0,crosshair:0,opacity:1,labels:values.labels==='off'?'coords':values.labels});return {...p,fill:values.fill,labels:values.labels,color:state.color};}
// Small saliency FBO, one PBO, and a 320x1152 label atlas; host target counted separately.
function bytes(w,h){if(!w||!h)return 0;const gh=Math.max(24,Math.min(160,Math.round(128*h/w)));return 8*128*gh+320*1152*4;}
function create(gl,w,h){const L=init(),analysis=root.AFE07Adaptive.create(L),gpu=root.AFE07SimpleGPU.create(L,{gl,w,h});let mode=null,lastTime=-1,lastKick=-1,lastFrame=null,seeded=false,closed=false;
 function reset(){gpu.cancel();analysis.reset();mode=null;lastTime=-1;lastKick=-1;lastFrame=null;seeded=false;}
 function suspend(){gpu.cancel();}
 function render(input,dest,state,meta){const p=params(state),time=Number.isFinite(meta.time)?meta.time:0;const advance=!!meta.running&&meta.frameId!=null&&meta.frameId!==lastFrame;
  if(mode!==p.mode||time<lastTime){reset();mode=p.mode;}
  gpu.fromHost(input);
  if(!seeded){analysis.analyze(gpu.sync(mode),gpu.gw,gpu.gh,p,time,w/h);lastKick=time;seeded=true;}
  else if(advance){const sample=gpu.poll();if(sample){analysis.analyze(sample.bytes,gpu.gw,gpu.gh,p,sample.meta.time,w/h);}if(time-lastKick>=.05-1e-8&&gpu.kick(mode,{p,time})){lastKick=time;}}
  else if(!meta.running)gpu.cancel();
  const frame=analysis.resolve(p,time,w,h);gpu.render(p,frame,time,dest);lastTime=time;if(advance)lastFrame=meta.frameId;
 }
 function stats(){const d=analysis.data();return {mode:d.mode,analyses:d.analyses,targets:d.targets.length,lastSampleTime:d.lastSampleTime,grid:d.grid,lifecycle:d.lifecycle,readback:gpu.stats()};}
 function dispose(){if(!closed){closed=true;gpu.dispose();}}
 return {render,reset,suspend,stats,data:analysis.data,dispose};
}
root.AFE07Tracking={init,validEffect,validControls,bytes,create,params};
})(window);

/* Adapter for exact OpenMosh tracking algorithms; no direct audio input. */
(function(root){'use strict';
function create(lib){const h=lib.hud,b=lib.blocks;let state,mode,grid,last=-1,analyses=0;
 function reset(){state={boxes:[],salPoints:[],lastAnalyze:-1,lastTick:-1,signature:'',prevLum:null,gridW:0,gridH:0,disturbance:0,primaryKey:-1};mode=null;grid=null;last=-1;analyses=0;}
 reset();
 function analyze(rgba,w,height,p,time,aspect){if(!(rgba instanceof Uint8Array)||rgba.length!==w*height*4||!Number.isFinite(time))throw Error('Invalid analysis sample');if(mode!==p.mode||!grid||grid.w!==w||grid.h!==height||time<last)reset();mode=p.mode;grid={w,h:height};
  if(mode==='blocks')b.analyzeBlocks(state.blocks??=b.newBlocksState(),b.gridFromRGBA(rgba,w,height),aspect,p,time);
  else{const lum=h.lumFromRGBA(rgba,w*height);state.salPoints=h.computeSaliency(lum,w,height,p,state.prevLum);state.hudParamSig=h.hudParamSignature(p);h.trackBoxes(state,lum,w,height,time,p.hudFollow);}
  last=time;state.lastAnalyze=time;analyses++;
 }
 function resolve(p,time,w,height){if(mode!==p.mode||!grid)return {boxes:[],disturbance:0};if(mode==='blocks'){
   if(state.blocks.lastSig!==b.blocksParamSignature(p))b.reanalyzeBlocks(state.blocks,p,time);b.easeBlocks(state.blocks,time);return state.blocks;
  }if(state.prevLum&&state.hudParamSig!==h.hudParamSignature(p)){state.salPoints=h.computeSaliency(state.prevLum,state.gridW,state.gridH,p);state.hudParamSig=h.hudParamSignature(p);}h.syncBoxes(state,p,time);return h.resolveFrame(state,time,w,height,p);
 }
 function data(){return {mode,analyses,lastSampleTime:last,grid,disturbance:state.disturbance,targets:mode==='blocks'?(state.blocks?.blocks||[]).map(x=>({id:x.id,x0:x.dx0,y0:x.dy0,x1:x.dx1,y1:x.dy1,vx:x.vx,vy:x.vy,alpha:x.alpha})):(state.boxes||[]).map(x=>({id:x.hex,x:x.baseX,y:x.baseY,vx:x.vx,vy:x.vy,w:x.w,h:x.h,quality:x.quality,state:x.state}))};}
 return {analyze,resolve,reset,data};
}
root.AFE07Analysis={create};
})(typeof window==='undefined'?globalThis:window);

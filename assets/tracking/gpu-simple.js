/* INDEX Tracking unified prototype. OpenMosh analysis/palette functions (MIT),
 * direct host texture sampling, no full-frame staging, no ribbons. */
(function(root){'use strict';
const VERT=`#version 300 es
precision highp float;out vec2 v_uv;
void main(){vec2 p=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);v_uv=(p+1.0)*.5;gl_Position=vec4(p,0.,1.);}`;
const TOP=VERT.replace('v_uv=(p+1.0)*.5;','v_uv=vec2((p.x+1.0)*.5,(1.0-p.y)*.5);');
const SAL=`#version 300 es
precision highp float;uniform sampler2D u_texture;in vec2 v_uv;out vec4 outColor;
void main(){outColor=texture(u_texture,vec2(v_uv.x,1.-v_uv.y));}`;
const AW=320, RH=24, COUNT=48, AH=RH*COUNT, FONT=16;
function frag(lib){const original=lib.shaders.BLOCKS_FRAG;const end=original.indexOf('void main() {');if(end<0)throw Error('Missing palette anchor');let prefix=original.slice(0,end);if(!prefix.includes('texture(u_texture, uv)'))throw Error('Missing sampling anchor');prefix=prefix.replace('texture(u_texture, uv)','texture(u_texture, vec2(uv.x,1.-uv.y))');return prefix+`
uniform vec4 u_rects[48]; // logical pixel rect
uniform vec4 u_meta[48]; // alpha, label atlas width, label origin x/y
uniform sampler2D u_labels;
uniform float u_textScale;
vec4 overInk(vec4 src,float a){a=clamp(a,0.,1.);float oa=a+src.a*(1.-a);return oa>0.?vec4((u_ink*a+src.rgb*src.a*(1.-a))/oa,oa):src;}
void main(){
 vec4 src=texture(u_texture,vec2(v_uv.x,1.-v_uv.y)),col=src;vec2 px=v_uv*u_res;
 float hw=.5*u_lineWidth,sharp=dot(src.rgb,LUMA);bool hasField=false;float field=0.;
 for(int i=0;i<48;i++){
  if(i>=u_count)break;vec4 r=u_rects[i],m=u_meta[i];float a=m.x;if(a<=.005)continue;
  float edge=min(min(px.x-r.x,r.z-px.x),min(px.y-r.y,r.w-px.y));
  if(edge>=0.&&u_fill!=0){int mode=u_fill==4?1+i%3:u_fill;vec3 fill;
   if(mode==1)fill=invertFill(src.rgb,0.,0);else{if(!hasField){field=sampleLightField(sharp);hasField=true;}fill=mode==2?heatFill(sharp,field):hueFill(src.rgb,sharp,field);}col.rgb=mix(col.rgb,fill,a);
  }
  if(edge>=-hw-1.){float border=u_lineWidth>0.?1.-smoothstep(max(0.,hw-.5),hw+.5,abs(edge)):0.;float radius=max(1.,u_lineWidth*.75);float dotMask=1.-smoothstep(max(0.,radius-.5),radius+.5,length(px-(r.xy+r.zw)*.5));col=overInk(col,max(border,dotMask)*a);}
  if(u_textScale>0.&&m.y>0.){vec2 q=(px-m.zw)/u_textScale;if(q.x>=0.&&q.y>=0.&&q.x<m.y&&q.y<24.){float label=texture(u_labels,(q+vec2(0.,float(i)*24.))/vec2(320.,1152.)).a;col=overInk(col,label*a);}}
 }
 outColor=col;
}`;}
function create(lib,{gl,w,h}){const gw=128,gh=Math.max(24,Math.min(160,Math.round(gw*h/w))),owned=[];let disposed=false,pending=null,input=null;const stats={syncReads:0,asyncStarted:0,asyncCompleted:0,asyncCancelled:0,notReady:0,maxPending:0,labelUploads:0};
 function own(x,del){if(!x)throw Error('GL allocation failed');owned.push(()=>del.call(gl,x));return x;}
 function error(where){const e=gl.getError();if(e!==gl.NO_ERROR)throw Error(where+': GL 0x'+e.toString(16));}
 function compile(type,src){const s=gl.createShader(type);if(!s)throw Error('shader allocation');gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(log);}return s;}
 function program(f,v=VERT){const vs=compile(gl.VERTEX_SHADER,v);let fs;try{fs=compile(gl.FRAGMENT_SHADER,f);const p=own(gl.createProgram(),gl.deleteProgram);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}finally{gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}}
 function tex(width,height){const t=own(gl.createTexture(),gl.deleteTexture);gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v]of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);return t;}
 try{
 const vao=own(gl.createVertexArray(),gl.deleteVertexArray),sample=program(SAL),paint=program(frag(lib),TOP),sal=tex(gw,gh),fbo=own(gl.createFramebuffer(),gl.deleteFramebuffer),atlas=tex(AW,AH);gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,sal,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete tracking framebuffer');
 const rects=new Float32Array(COUNT*4),metas=new Float32Array(COUNT*4),widths=new Float32Array(COUNT),canvas=document.createElement('canvas');canvas.width=AW;canvas.height=AH;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Label canvas unavailable');let lastLabelTime=-Infinity,lastLabelKey='',lastTexts='',lastCount=-1;
 const uniforms={};for(const k of ['u_texture','u_labels','u_count','u_fill','u_res','u_lineWidth','u_ink','u_rects[0]','u_meta[0]','u_textScale'])uniforms[k]=gl.getUniformLocation(paint,k);const su=gl.getUniformLocation(sample,'u_texture');error('setup');
 function bind(t,u,loc){gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(loc,u);}
 function use(p,f,width,height){gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.SCISSOR_TEST);gl.bindVertexArray(vao);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,width,height);gl.useProgram(p);}
 function draw(){gl.drawArrays(gl.TRIANGLES,0,3);}
 function fromHost(t){input=t;}
 function salDraw(){if(!input)throw Error('Missing host input');use(sample,fbo,gw,gh);bind(input,0,su);draw();}
 function sync(){salDraw();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);const bytes=new Uint8Array(gw*gh*4);gl.readPixels(0,0,gw,gh,gl.RGBA,gl.UNSIGNED_BYTE,bytes);error('sync read');stats.syncReads++;return bytes;}
 function kick(mode,meta){if(pending)return false;salDraw();const pbo=gl.createBuffer();if(!pbo)throw Error('PBO allocation failed');let fence;try{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,gw*gh*4,gl.STREAM_READ);gl.readPixels(0,0,gw,gh,gl.RGBA,gl.UNSIGNED_BYTE,0);fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!fence)throw Error('Fence allocation failed');pending={pbo,fence,meta};stats.asyncStarted++;stats.maxPending=1;gl.flush();return true;}catch(e){if(fence)gl.deleteSync(fence);gl.deleteBuffer(pbo);throw e;}finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);}}
 function cancel(){if(!pending)return false;gl.deleteSync(pending.fence);gl.deleteBuffer(pending.pbo);pending=null;stats.asyncCancelled++;return true;}
 function poll(){if(!pending)return null;const p=pending,status=gl.clientWaitSync(p.fence,0,0);if(status===gl.TIMEOUT_EXPIRED){stats.notReady++;return null;}if(status!==gl.ALREADY_SIGNALED&&status!==gl.CONDITION_SATISFIED){cancel();throw Error('PBO fence failed');}const bytes=new Uint8Array(gw*gh*4);try{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,p.pbo);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,bytes);stats.asyncCompleted++;return {bytes,meta:p.meta};}finally{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.deleteSync(p.fence);gl.deleteBuffer(p.pbo);pending=null;}}
 function labels(p,boxes,time){const key=p.labels+'|'+p.textSize+'|'+boxes.map(b=>b.hex).join(',');if(p.labels==='off'||p.textSize===0){widths.fill(0);lastLabelKey='';lastTexts='';return;}if(time>=lastLabelTime&&time-lastLabelTime<.05&&key===lastLabelKey&&lastCount===boxes.length)return;
  const texts=boxes.map(b=>{const coords=Math.round(b.cx*w)+', '+Math.round(b.cy*h);return p.labels==='coords'?coords:p.labels==='minimal'?b.hex:b.hex+' '+b.state.toUpperCase()+' '+Math.round(b.quality*100)+'%';});const sig=JSON.stringify(texts);lastLabelTime=time;lastLabelKey=key;lastCount=boxes.length;if(sig===lastTexts)return;lastTexts=sig;ctx.clearRect(0,0,AW,AH);ctx.font=FONT+'px monospace';ctx.textBaseline='top';ctx.fillStyle='#fff';widths.fill(0);texts.forEach((s,i)=>{widths[i]=Math.min(AW,Math.ceil(ctx.measureText(s).width)+2);ctx.fillText(s,1,i*RH+2);});gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas);stats.labelUploads++;
 }
 function render(p,frame,time,dest){const boxes=(frame.boxes||[]).slice(0,COUNT),short=Math.min(w,h),scale=p.labels==='off'?0:p.textSize*short/720/FONT;labels(p,boxes,time);rects.fill(0);metas.fill(0);boxes.forEach((b,i)=>{const cx=b.cx*w,cy=b.cy*h,bw=b.w*short,bh=b.h*short,x=cx-bw/2,y=cy-bh/2,tw=widths[i]*scale,th=RH*scale;rects.set([x,y,x+bw,y+bh],4*i);metas.set([b.alpha,widths[i],Math.max(0,Math.min(w-tw,x)),y>=th+2?y-th-2:Math.min(Math.max(0,h-th),y+bh+2)],4*i);});
  use(paint,dest,w,h);bind(input,0,uniforms.u_texture);bind(atlas,1,uniforms.u_labels);gl.uniform1i(uniforms.u_count,boxes.length);gl.uniform1i(uniforms.u_fill,['none','invert','heat','hue','mix'].indexOf(p.fill));gl.uniform2f(uniforms.u_res,w,h);gl.uniform1f(uniforms.u_lineWidth,p.thickness*short/720);gl.uniform3f(uniforms.u_ink,...lib.color.hexToVec3(p.color,'#ffffff'));gl.uniform4fv(uniforms['u_rects[0]'],rects);gl.uniform4fv(uniforms['u_meta[0]'],metas);gl.uniform1f(uniforms.u_textScale,scale);draw();gl.activeTexture(gl.TEXTURE0);
 }
 function dispose(){if(disposed)return;disposed=true;cancel();for(const release of owned.reverse())release();}
 return {w,h,gw,gh,fromHost,sync,kick,poll,cancel,render,dispose,stats:()=>({...stats,pending:!!pending})};
 }catch(e){for(const release of owned.reverse())release();throw e;}
}
root.AFE07SimpleGPU={create,frag};
})(window);

/* Playground-owned solid base; not a creative layer or a tool manifest. */
(() => {
 'use strict';
 function create({toggle,picker,controls,output,onChange}){
  let enabled=false,color='#000000',source=null,sourceCtx=null;
  const descriptor={role:'generator',manifest:{},visible:true,loading:false,opacity:1,blend:'normal',bitmap:null};
  function sync(){
   toggle.textContent=enabled?'ON':'OFF';
   toggle.setAttribute('aria-pressed',String(enabled));
   toggle.setAttribute('aria-expanded',String(enabled));
   controls.hidden=!enabled;picker.value=color;output.textContent=color.toUpperCase();
  }
  function updateSource(){
   if(!source){
    source=document.createElement('canvas');source.width=source.height=1;
    sourceCtx=source.getContext('2d',{alpha:false});
    if(!sourceCtx)throw Error('Background source unavailable');
    descriptor.bitmap=source;
   }
   sourceCtx.fillStyle=color;sourceCtx.fillRect(0,0,1,1);
  }
  toggle.addEventListener('click',()=>{enabled=!enabled;sync();onChange();});
  picker.addEventListener('input',()=>{
   if(!/^#[0-9a-f]{6}$/i.test(picker.value))return;
   const next=picker.value.toLowerCase();if(next===color)return;
   color=next;if(source)updateSource();sync();onChange();
  });
  sync();
  return {
   get enabled(){return enabled;},
   fill(ctx,w,h){if(!enabled)return;ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle=color;ctx.fillRect(0,0,w,h);ctx.restore();},
   stack(layers){if(!enabled)return layers;if(!source)updateSource();return [descriptor,...layers];}
  };
 }
 window.IndexPlaygroundBackground={create};
})();

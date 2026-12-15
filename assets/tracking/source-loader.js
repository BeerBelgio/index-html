/* Only source-pinned modules from BUILD.py. No dynamic URL loads, no npm. */
(function(root){'use strict';
function load(bundle,compiler){
 if(!bundle||!compiler||typeof compiler.transpileModule!=='function')throw Error('Missing sealed source or compiler');
 const sources=bundle.sources, modules=new Map(),compiled=new Map();
 function resolve(from,spec){if(!spec.startsWith('.'))throw Error('External import forbidden: '+spec);const parts=from.split('/');parts.pop();for(const p of spec.split('/')){if(!p||p==='.')continue;if(p==='..'){if(!parts.length)throw Error('Outside closure');parts.pop();}else parts.push(p);}const key=parts.join('/');for(const candidate of [key,key+'.ts',key+'/index.ts'])if(Object.prototype.hasOwnProperty.call(sources,candidate))return candidate;throw Error('Unsealed module '+spec+' from '+from);}
 function requireModule(key){if(!Object.prototype.hasOwnProperty.call(sources,key))throw Error('Unsealed module: '+key);if(modules.has(key))return modules.get(key).exports;
  const result=compiler.transpileModule(sources[key],{fileName:key,reportDiagnostics:true,compilerOptions:{target:compiler.ScriptTarget.ES2020,module:compiler.ModuleKind.CommonJS,strict:true,esModuleInterop:false}});
  const errors=(result.diagnostics||[]).filter(d=>d.category===compiler.DiagnosticCategory.Error);if(errors.length)throw Error('TypeScript syntax: '+key+' '+errors.map(d=>compiler.flattenDiagnosticMessageText(d.messageText,' ')).join('; '));
  const module={exports:{}};modules.set(key,module);compiled.set(key,result.outputText.length);
  try{new Function('require','exports','module',result.outputText+'\n//# sourceURL=afe07/'+key)(spec=>requireModule(resolve(key,spec)),module.exports,module);}catch(e){modules.delete(key);throw e;}return module.exports;
 }
 for(const name of Object.keys(sources))requireModule(name);
 return {hud:requireModule('src/lib/tracking/index.ts'),blocks:requireModule('src/lib/tracking/blocks.ts'),shaders:requireModule('src/lib/tracking/blocks-shader.ts'),definition:requireModule('src/lib/effects/catalog/tracking.ts').definition,color:requireModule('src/lib/color.ts'),compilerVersion:compiler.version,compiled:Object.fromEntries(compiled)};
}
root.AFE07Load=load;
})(typeof window==='undefined'?globalThis:window);

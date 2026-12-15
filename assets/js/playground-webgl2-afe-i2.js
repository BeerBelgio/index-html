/* INDEX Playground WebGL2 Gate A LAB. Opt-in only; no generator/FX contract changes. */
(function () {
  'use strict';
  const VERT = `#version 300 es
precision highp float;
out vec2 vUV;
void main() {
  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  vUV = (p + 1.0) * 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;
  const COMPOSE = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uLower;
uniform sampler2D uUpper;
uniform float uOpacity;
uniform int uBlend;
uniform int uUpperPremultiplied;
uniform int uUpperIsBitmap;
out vec4 fragColor;
void main() {
  vec4 below = texture(uLower, vUV);
  // ImageBitmap upload ignores UNPACK_FLIP_Y_WEBGL: correct only bitmap sources here.
  // FX, multipass, and history textures already use GPU-native bottom-left UVs.
  vec2 upperUV = uUpperIsBitmap == 1 ? vec2(vUV.x, 1.0 - vUV.y) : vUV;
  vec4 above = texture(uUpper, upperUV);
  // Bitmap alpha handling is independent from the source orientation.
  if (uUpperPremultiplied == 1 && above.a > 0.0) above.rgb = clamp(above.rgb / above.a, 0.0, 1.0);
  float a = clamp(above.a * uOpacity, 0.0, 1.0);
  float b = clamp(below.a, 0.0, 1.0);
  float outA;
  vec3 premul;
  if (uBlend == 1) {
    // Canvas2D lighter/add: additive premultiplied channels and alpha.
    premul = min(vec3(1.0), below.rgb * b + above.rgb * a);
    outA = min(1.0, a + b);
  } else {
    vec3 mixed = above.rgb;
    if (uBlend == 2) mixed = below.rgb * above.rgb;
    if (uBlend == 3) mixed = 1.0 - (1.0 - below.rgb) * (1.0 - above.rgb);
    premul = (1.0 - a) * below.rgb * b
           + (1.0 - b) * above.rgb * a
           + a * b * mixed;
    outA = a + b * (1.0 - a);
  }
  fragColor = outA > 0.0 ? vec4(premul / outA, outA) : vec4(0.0);
}`;
  // AFE-03: straight-alpha targets, premultiplied interpolation of dry/wet.
  // Separate program preserves the exact legacy COMPOSE shader.
  const REPLACE = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uLower;
uniform sampler2D uUpper;
uniform float uOpacity;
out vec4 fragColor;
void main() {
  vec4 dry = texture(uLower, vUV);
  vec4 wet = texture(uUpper, vUV);
  float w = clamp(uOpacity, 0.0, 1.0);
  float a = mix(dry.a, wet.a, w);
  vec3 p = mix(dry.rgb * dry.a, wet.rgb * wet.a, w);
  fragColor = a > 0.0 ? vec4(p / a, a) : vec4(0.0);
}`;
  const COPY = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uInput;
out vec4 fragColor;
void main() { fragColor = texture(uInput, vUV); }
`;
  const RELAY = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uInput;
uniform vec2 uResolution;
uniform float u_shift_px;
uniform float u_strength;
out vec4 fragColor;
void main() {
  vec4 original = texture(uInput, vUV);
  vec2 delta = vec2(clamp(u_shift_px, 0.0, 24.0) / max(uResolution.x, 1.0), 0.0);
  vec4 red = texture(uInput, clamp(vUV + delta, vec2(0.0), vec2(1.0)));
  vec4 blue = texture(uInput, clamp(vUV - delta, vec2(0.0), vec2(1.0)));
  // Original stateless channel displacement, not Bridge source code or a parity claim.
  vec3 shifted = vec3(red.r, original.g, blue.b);
  fragColor = vec4(mix(original.rgb, shifted, clamp(u_strength, 0.0, 1.0)), original.a);
}`;

  function manifest() {
    return {
      name: 'Channel Relay [WebGL2 LAB]', role: 'effect-webgl2',
      params: [
        {key: 'shift_px', label: 'Channel shift (px)', min: 0, max: 24, step: 1, default: 8},
        {key: 'strength', label: 'Strength', min: 0, max: 1, step: 0.01, default: 0.8}
      ],
      colors: [],
      // Local lab marker, NOT part of INDEX_TOOL generator v1.0.
      labFx: {moduleId: 'index-lab-channel-relay', apiVersion: 'gate-a-prototype',
        origin: 'original synthetic laboratory shader', history: false},
      effect: {apiVersion: 2, type: 'fragment-webgl2', history: false,
        moduleId: 'index-lab-channel-relay', moduleVersion: '0.0.1-lab',
        passes: [{fragment: RELAY}],
        provenance: {author:'BeerBelgio / INDEX laboratory',
          source:'Original synthetic shader',adaptation:'None',
          license:'PolyForm Noncommercial 1.0.0',
          notice:'Not sourced from Bridge or OpenMosh'}}
    };
  }

  // AFE-02 LAB: bounded, stateless, explicit intermediate target descriptors.
  // AFE-06: exactly three full RGBA8 state passes and one full HDR state pass,
  // followed by a full RGBA8 presentation resolve. No cross-pass history access.
  function chainHistorySpec(effect, enabled) {
    if (effect.chainHistory === undefined) return false;
    const formats = ['RGBA8','RGBA8','RGBA8','RGBA16F','RGBA8'];
    if (!enabled || effect.chainHistory !== 'three-rgba8-one-hdr' || effect.history !== false ||
        effect.passHistory !== undefined || effect.advancedPasses !== true ||
        effect.originalInput !== true || effect.composition !== 'replace' ||
        !Array.isArray(effect.passes) || effect.passes.length !== 5 ||
        effect.passes.some((p,i)=>p.target?.scale!==1 || p.target?.format!==formats[i]))
      throw new Error('AFE-06 requires explicit four-history chain, 3 RGBA8 + 1 RGBA16F + RGBA8 resolve.');
    return true;
  }
  function passHistorySpec(effect, enabled) {
    if (effect.passHistory === undefined) return false;
    const first = effect.passes?.[0]?.target;
    if (!enabled || effect.passHistory !== 'first-rgba8' || effect.history !== false ||
        effect.advancedPasses !== true || effect.clockBindings !== undefined ||
        !Array.isArray(effect.passes) || effect.passes.length < 2 || effect.passes.length > 7 ||
        first?.scale !== 1 || first?.format !== 'RGBA8')
      throw new Error('AFE-05 requires explicit first-rgba8 history opt-in, 2–7 advanced passes, full-res RGBA8 first pass, no legacy history or rate clock.');
    return true;
  }
  function passLayout(effect, enabled) {
    const passes = effect.passes;
    const advanced = effect.advancedPasses === true;
    if (effect.advancedPasses !== undefined && (!advanced || !enabled))
      throw new Error('AFE-02 requires explicit laboratory opt-in.');
    if (!advanced && passes.some(p => p.target !== undefined))
      throw new Error('Pass targets require advancedPasses.');
    if (advanced && effect.history !== false)
      throw new Error('AFE-02 advanced passes are stateless; history is a later scope.');
    return passes.map((p, i) => {
      if (!advanced) return {scale:1, format:'RGBA8'};
      const t = p.target;
      if (!t || typeof t !== 'object' || Array.isArray(t) || Object.keys(t).length !== 2 ||
          ![0.5, 1].includes(t.scale) || !['RGBA8','RGBA16F'].includes(t.format))
        throw new Error('AFE-02 requires target {scale: 0.5|1, format: RGBA8|RGBA16F} for every pass.');
      if (i === passes.length - 1 && (t.scale !== 1 || t.format !== 'RGBA8'))
        throw new Error('AFE-02 final pass must be full-resolution RGBA8.');
      return {scale:t.scale, format:t.format};
    });
  }

  // AFE-04: declarative rate clock and affine numeric bindings. No executable expressions.
  function clockSpec(effect, enabled, manifest) {
    const spec = effect.clockBindings;
    if (spec === undefined) return null;
    const key = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/;
    const validKey = k => typeof k === 'string' && key.test(k) && k !== 'time';
    const fail = () => { throw new Error('AFE-04 invalid clock or affine binding descriptor.'); };
    if (!enabled || effect.history !== false || !spec || typeof spec !== 'object' || Array.isArray(spec) ||
        Object.keys(spec).length !== 3 || !validKey(spec.rateParam) || typeof spec.restsAtZeroRate !== 'boolean' ||
        !Array.isArray(spec.derived) || spec.derived.length > 8) fail();
    const targets = new Set();
    for (const b of spec.derived) {
      if (!b || typeof b !== 'object' || Array.isArray(b) || Object.keys(b).length !== 4 ||
          typeof b.uniform !== 'string' || !/^u_[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(b.uniform) ||
          !validKey(b.param) || !Number.isFinite(b.scale) || !Number.isFinite(b.offset) ||
          Math.abs(b.scale) > 1024 || Math.abs(b.offset) > 1024 || targets.has(b.uniform)) fail();
      targets.add(b.uniform);
    }
    if (manifest) {
      const params = new Map((manifest.params || []).map(p => [p.key,p]));
      const control = k => { const p = params.get(k); if (!p || !Number.isFinite(p.min) || !Number.isFinite(p.max) || p.min > p.max) fail(); return p; };
      const rate = control(spec.rateParam);
      if (rate.min < 0 || rate.max > 16) fail();
      for (const b of spec.derived) {
        const p = control(b.param);
        if ([...(manifest.params || []), ...(manifest.colors || [])].some(c => 'u_'+c.key === b.uniform) ||
            ![p.min,p.max].every(x => Number.isFinite(x*b.scale+b.offset) && Math.abs(x*b.scale+b.offset)<=65536)) fail();
      }
    }
    return {rateParam:spec.rateParam,restsAtZeroRate:spec.restsAtZeroRate,derived:spec.derived.map(b=>({...b}))};
  }
  function create({surface, legacyCanvas, emptyElement, onDiagnostic = () => {}, enableOriginalInput = false, enableAdvancedPasses = false, enableReplacement = false, enableClockBindings = false, enablePassHistory = false, enableChainHistory = false, enableTracking = false}) {
    const canvas = document.createElement('canvas');
    canvas.id = 'pg-gpu-lab';
    canvas.setAttribute('aria-label', 'Experimental WebGL2 composite');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none;';
    surface.insertBefore(canvas, emptyElement);
    let gl;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: true, premultipliedAlpha: false, antialias: false,
        depth: false, stencil: false, preserveDrawingBuffer: true
      });
      if (!gl) throw new Error('WebGL2 is not available on this browser/device.');
    } catch (error) { canvas.remove(); throw error; }
    let destroyed = false, contextReady = true;
    const resources = [];
    let width = 0, height = 0, pair = [], source = null;
    const fxInstances = new Map();
    const MAX_FX_PASSES = 3, MAX_BYTES = 128 * 1024 * 1024;
    let composeProgram, replaceProgram, copyProgram, chainCopyProgram, vao;
    const MAX_DIM = 2048;

    function track(obj, remove) { resources.push(() => remove(obj)); return obj; }
    function shader(type, code) {
      const s = gl.createShader(type);
      if (!s) throw new Error('WebGL2 shader allocation failed.');
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s) || 'unknown shader compilation error';
        gl.deleteShader(s); throw new Error('WebGL2 GLSL compile: ' + log);
      }
      return s;
    }
    function program(fragment, globalOwned = true) {
      const vert = shader(gl.VERTEX_SHADER, VERT);
      let frag;
      try { frag = shader(gl.FRAGMENT_SHADER, fragment); }
      catch (e) { gl.deleteShader(vert); throw e; }
      const p = gl.createProgram();
      gl.attachShader(p, vert); gl.attachShader(p, frag); gl.linkProgram(p);
      gl.deleteShader(vert); gl.deleteShader(frag);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(p); gl.deleteProgram(p);
        throw new Error('WebGL2 program link: ' + log);
      }
      return globalOwned ? track(p, x => gl.deleteProgram(x)) : p;
    }
    function texture(globalOwned = true) {
      const raw = gl.createTexture();
      const tex = globalOwned ? track(raw, x => gl.deleteTexture(x)) : raw;
      if (!tex) throw new Error('Texture allocation failed.');
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const [param, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
      ]) gl.texParameteri(gl.TEXTURE_2D, param, value);
      return tex;
    }
    function target(globalOwned = true, layout = {scale:1, format:'RGBA8'}) {
      const tex = texture(globalOwned), raw = gl.createFramebuffer();
      const fbo = globalOwned ? track(raw, x => gl.deleteFramebuffer(x)) : raw;
      if (!fbo) { if (!globalOwned) gl.deleteTexture(tex); throw new Error('Framebuffer allocation failed.'); }
      return {tex, fbo, ...layout};
    }
    function sizeAt(t, w = width, h = height) {
      return [Math.max(1, Math.round(w * t.scale)), Math.max(1, Math.round(h * t.scale))];
    }
    function hdrAvailable() {
      return !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    }
    function allocate(t) {
      const [tw,th] = sizeAt(t);
      const hdr = t.format === 'RGBA16F';
      if (hdr && !hdrAvailable()) throw new Error('AFE-02 RGBA16F render targets unavailable.');
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, tw, th, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
        throw new Error('WebGL2 framebuffer incomplete.');
      if (gl.getError() !== gl.NO_ERROR) throw new Error('WebGL2 texture allocation failed.');
    }
    function resize(w, h) {
      const scale = Math.min(1, MAX_DIM / Math.max(w, h));
      const nextW = Math.max(1, Math.round(w * scale));
      const nextH = Math.max(1, Math.round(h * scale));
      if (nextW === width && nextH === height) return;
      budgetAt(nextW, nextH);
      width = nextW; height = nextH;
      canvas.width = width; canvas.height = height;
      for (const t of pair) allocate(t);
      for(const inst of fxInstances.values()) {
        if(inst.tracker){inst.tracker.dispose();inst.tracker=null;}
        for(const t of allTargets(inst)) allocate(t);
        inst.seeded = false; inst.frame = 0; inst.lastFrameId = null; inst.suspended = true;
        if (inst.chainHistory) inst.historyIndex=0;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    function bindTexture(unit, tex, name, prog) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const location = gl.getUniformLocation(prog, name);
      if (location !== null) gl.uniform1i(location, unit);
    }
    function draw(targetFbo, w = width, h = height) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, targetFbo);
      gl.viewport(0, 0, w, h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function use(p) { gl.useProgram(p); gl.bindVertexArray(vao); }
    function upload(bitmap) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, source);
      // WebGL ignores unpack flip/premultiply flags for ImageBitmap inputs.
      // Keep the source pixels unchanged; COMPOSE handles only the bitmap Y direction.
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
      return source;
    }


    const allTargets = inst => [...inst.passTargets.filter(Boolean), ...inst.historyTargets];
    function setupTargets(inst) {
      inst.passTargets = [];
      inst.historyTargets = [];
      for (let i=0;i<inst.layout.length;i++) {
        const t=inst.layout[i];
        if (inst.chainHistory && i<4) {
          inst.passTargets.push(null);
          inst.historyTargets.push(target(false,t));
          inst.historyTargets.push(target(false,t));
        } else inst.passTargets.push(target(false,t));
      }
      if (inst.history || inst.privateHistory) {
        inst.historyTargets.push(target(false)); inst.historyTargets.push(target(false));
      }
    }
    function budgetAt(w = width, h = height, incoming = null) {
      const bytesAt = t => {
        const [tw,th] = sizeAt(t, w, h);
        return tw * th * (t.format === 'RGBA16F' ? 8 : 4);
      };
      let bytes = 3 * w * h * 4;
      if (w && h) {
        for (const inst of fxInstances.values()) {
          for (const t of allTargets(inst)) bytes += bytesAt(t);
          if(inst.definition.tracking) bytes += window.AFE07Tracking.bytes(w,h);
        }
        if (incoming) {
          if(incoming.tracking) bytes += window.AFE07Tracking.bytes(w,h);
          const chain = chainHistorySpec(incoming, enableChainHistory);
          for (const [i,t] of passLayout(incoming, enableAdvancedPasses).entries()) bytes += bytesAt(t)*(chain && i<4?2:1);
          if (incoming.history || passHistorySpec(incoming, enablePassHistory)) bytes += 2*w*h*4;
        }
      }
      if (bytes > MAX_BYTES) throw new Error('WebGL2 FX preview memory budget exceeded: ' + bytes + ' bytes; cap ' + MAX_BYTES);
      return bytes;
    }
    function validateFX(effect) {
      if(effect?.tracking !== undefined && (!enableTracking || !window.AFE07Tracking?.validEffect(effect))) throw new Error('AFE-07B requires fixed host Tracking descriptor and explicit opt-in.');
      if (!effect || effect.apiVersion !== 2 || effect.type !== 'fragment-webgl2')
        throw new Error('FX needs provisional apiVersion 2 and fragment-webgl2 type.');
      if (effect.originalInput !== undefined && (effect.originalInput !== true || !enableOriginalInput))
        throw new Error('AFE-01 original input requires explicit laboratory opt-in.');
      const privateHistory = passHistorySpec(effect, enablePassHistory);
      const chain = chainHistorySpec(effect, enableChainHistory);
      const limit = chain ? 5 : privateHistory ? 7 : MAX_FX_PASSES;
      if (!Array.isArray(effect.passes) || !effect.passes.length || effect.passes.length > limit)
        throw new Error('FX requires 1 to ' + limit + ' fragment passes.');
      if (typeof effect.history !== 'boolean') throw new Error('FX history must be explicitly true or false.');
      if (!/^[a-z][a-z0-9-]{2,63}$/.test(effect.moduleId || '') ||
          typeof effect.moduleVersion !== 'string' || !effect.moduleVersion.trim())
        throw new Error('FX requires a stable moduleId and nonempty moduleVersion.');
      const provenance = effect.provenance;
      if (!provenance || ['author','source','adaptation','license','notice'].some(k =>
          typeof provenance[k] !== 'string' || !provenance[k].trim()))
        throw new Error('FX provenance requires author, source, adaptation, license and notice.');
      for (const p of effect.passes) {
        if (!p || typeof p.fragment !== 'string' || p.fragment.length > 32768 ||
            !/^\s*#version 300 es\b/.test(p.fragment))
          throw new Error('FX pass must contain GLSL ES 3.00 fragment code under 32 KB.');
      }
      if (effect.composition !== undefined && (effect.composition !== 'replace' || !enableReplacement || effect.history !== false))
        throw new Error('AFE-03 replacement requires explicit laboratory opt-in and stateless FX.');
      clockSpec(effect, enableClockBindings);
      const layout = passLayout(effect, enableAdvancedPasses);
      if (layout.some(t => t.format === 'RGBA16F') && !hdrAvailable())
        throw new Error('AFE-02 RGBA16F render targets unavailable.');
      return layout;
    }
    function createFX(instanceId, effect) {
      if (destroyed || gl.isContextLost()) throw new Error('WebGL2 unavailable while allocating FX.');
      if (typeof instanceId !== 'string' || !instanceId || fxInstances.has(instanceId))
        throw new Error('FX instance ID missing or already in use.');
      const layout = validateFX(effect);
      budgetAt(width, height, effect);
      const inst = {
        id: instanceId, definition: effect, layout, clock:clockSpec(effect, enableClockBindings), phase:0, replacement: effect.composition === 'replace', history: effect.history, privateHistory: passHistorySpec(effect, enablePassHistory), chainHistory: chainHistorySpec(effect, enableChainHistory), programs: [], passTargets: [], historyTargets: [],
        historyIndex: 0, seeded: false, suspended: true, frame: 0, lastFrameId: null,
        lastTime: 0, lastDelta: 0, error: null, disposed: false
      };
      try {
        for (const p of effect.passes) inst.programs.push(program(p.fragment, false));
        if (enableOriginalInput) {
          let activeOriginal = false;
          for (const prog of inst.programs) {
            for (let i=0; i<gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) {
              const u = gl.getActiveUniform(prog, i);
              if (u && /^uOriginal(?:\[|$)/.test(u.name)) {
                if (!effect.originalInput || u.name !== 'uOriginal' || u.type !== gl.SAMPLER_2D || u.size !== 1)
                  throw new Error('AFE-01 requires declared scalar sampler2D uOriginal.');
                activeOriginal = true;
              }
            }
          }
          if (effect.originalInput && !activeOriginal)
            throw new Error('AFE-01 requires at least one active uOriginal sampler.');
        }
        // AFE-05: this sampler belongs exclusively to the first pass of a declared instance.
        let privateSampler = false;
        const chainSamplers = new Set();
        for (let j=0; j<inst.programs.length; j++) {
          const prog=inst.programs[j];
          for (let i=0; i<gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) {
            const u=gl.getActiveUniform(prog,i);
            if (u && /^uPassHistory(?:\[|$)/.test(u.name)) {
              if (!(inst.privateHistory && j===0 || inst.chainHistory && j<4) || u.name!=='uPassHistory' || u.type!==gl.SAMPLER_2D || u.size!==1)
                throw new Error('AFE-05 requires scalar sampler2D uPassHistory in the declared first pass only.');
              privateSampler=true; chainSamplers.add(j);
            }
            if ((inst.privateHistory || inst.chainHistory) && u && /^uHistory(?:\[|$)/.test(u.name))
              throw new Error('AFE-05 may not read legacy final-output history.');
          }
        }
        if (inst.chainHistory && chainSamplers.size!==4) throw new Error('AFE-06 requires an active own-history sampler on each state pass.');
        if (inst.privateHistory && !privateSampler) throw new Error('AFE-05 missing active uPassHistory.');
        if (inst.clock) {
          const required = new Set(['uTime', ...inst.clock.derived.map(b=>b.uniform)]);
          const found = new Set();
          for (const prog of inst.programs) for (let i=0;i<gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i++) {
            const u=gl.getActiveUniform(prog,i);
            if (u && required.has(u.name.replace(/\[.*$/, ''))) {
              if (!required.has(u.name) || u.type!==gl.FLOAT || u.size!==1) throw new Error('AFE-04 requires scalar float clock and binding uniforms.');
              found.add(u.name);
            }
          }
          if ([...required].some(k=>!found.has(k))) throw new Error('AFE-04 missing active clock or binding uniform.');
        }
        setupTargets(inst);
        if (width && height) for (const t of allTargets(inst)) allocate(t);
        if(effect.tracking){window.AFE07Tracking.init();if(width&&height)inst.tracker=window.AFE07Tracking.create(gl,width,height);}
        fxInstances.set(instanceId, inst);
      } catch (e) {
        inst.tracker?.dispose();
        for (const p of inst.programs) gl.deleteProgram(p);
        for (const t of allTargets(inst)) {
          gl.deleteFramebuffer(t.fbo); gl.deleteTexture(t.tex);
        }
        throw e;
      }
      function dispose() {
        if (inst.disposed) return;
        inst.disposed = true;
        fxInstances.delete(instanceId);
        inst.tracker?.dispose();inst.tracker=null;
        for (const p of inst.programs) gl.deleteProgram(p);
        for (const t of allTargets(inst)) {
          gl.deleteFramebuffer(t.fbo); gl.deleteTexture(t.tex);
        }
      }
      function resetHistory() {
        inst.tracker?.reset();
        inst.seeded = false; inst.frame = 0; inst.lastFrameId = null;
        inst.suspended = true; inst.lastTime = 0; inst.lastDelta = 0; inst.historyIndex = 0; inst.error = null; inst.phase = 0;
      }
      return {
        instanceId, dispose, resetHistory,
        suspend() { inst.suspended = true; inst.tracker?.suspend(); },
        trackingData() {return inst.tracker?.data()??null;},
        stats() { return {instanceId, frame:inst.frame, seeded:inst.seeded,
          suspended:inst.suspended, lastDelta:inst.lastDelta, error:inst.error, history:inst.history || inst.privateHistory || inst.chainHistory || !!inst.definition.tracking,...(inst.definition.tracking?{tracking:inst.tracker?.stats()??null}:{}),...(inst.chainHistory?{chainHistory:inst.definition.chainHistory,historyIndex:inst.historyIndex}:{}),...(inst.privateHistory?{passHistory:'first-rgba8',historyIndex:inst.historyIndex}:{}),...(inst.clock?{phase:inst.phase}:{})}; }
      };
    }
    function copyTo(sourceTexture, fbo) {
      use(copyProgram); bindTexture(0, sourceTexture, 'uInput', copyProgram); draw(fbo);
    }
    function processFX(layer, input, meta = {}) {
      const inst = fxInstances.get(layer.fx?.instanceId);
      if (!inst || inst.disposed || inst.error) return null;
      if ((inst.history || inst.privateHistory) && !inst.seeded) {
        for (const t of inst.historyTargets) copyTo(input, t.fbo);
        inst.seeded = true;
      }
      const advancing = !!meta.running && meta.frameId != null && meta.frameId !== inst.lastFrameId;
      const time = Number.isFinite(meta.time) ? meta.time : 0;
      const delta = advancing && !inst.suspended ? Math.min(0.05, Math.max(0, time - inst.lastTime)) : 0;
      let current = input;
      try {
        if(inst.definition.tracking){
          if(!window.AFE07Tracking.validControls(layer.manifest))throw Error('AFE-07B invalid tracking controls');
          inst.tracker??=window.AFE07Tracking.create(gl,width,height);
          inst.tracker.render(input,inst.passTargets[0].fbo,layer.state,meta);
          inst.seeded=true;
          if(advancing){inst.frame++;inst.lastFrameId=meta.frameId;inst.lastTime=time;inst.lastDelta=delta;inst.suspended=false;}else if(!meta.running)inst.suspended=true;
          return inst.passTargets[0].tex;
        }
        let shaderTime=time, shaderDelta=delta, bindings=[];
        if (inst.clock) {
          clockSpec({clockBindings:inst.clock,history:inst.history}, true, layer.manifest);
          const value = k => {
            const p=layer.manifest.params.find(p=>p.key===k), v=layer.state[k];
            if (!Number.isFinite(v) || v<p.min || v>p.max) throw new Error('AFE-04 invalid control state: '+k);
            return v;
          };
          const speed=value(inst.clock.rateParam);
          shaderDelta=advancing ? delta*speed : 0;
          shaderTime=advancing ? ((speed===0 && inst.clock.restsAtZeroRate ? 0 : inst.phase)+shaderDelta) : inst.phase;
          bindings=inst.clock.derived.map(b=>[b.uniform,value(b.param)*b.scale+b.offset]);
        }
        for (let i=0; i<inst.programs.length; i++) {
          const prog = inst.programs[i];
          const chained = inst.chainHistory && i<4;
          const previous = chained ? inst.historyTargets[2*i+inst.historyIndex] : null;
          const dest = chained ? inst.historyTargets[2*i+1-inst.historyIndex] : inst.passTargets[i];
          // Lazy seed from the preceding pass, as in OpenMosh, not always from dry.
          if (chained && !inst.seeded) {
            use(chainCopyProgram); bindTexture(0,current,'uInput',chainCopyProgram); draw(previous.fbo);
          }
          use(prog);
          bindTexture(0, current, 'uInput', prog);
          bindTexture(1, inst.history ? inst.historyTargets[inst.historyIndex].tex : input, 'uHistory', prog);
          if (inst.privateHistory && i===0) bindTexture(4, inst.historyTargets[inst.historyIndex].tex, 'uPassHistory', prog);
          if (chained) bindTexture(4, previous.tex, 'uPassHistory', prog);
          // AFE-01: input stays immutable until processFX returns. Unit 3 is distinct
          // from previous pass (0), history (1) and generator upload (2). No new target.
          if (enableOriginalInput && inst.definition.originalInput === true)
            bindTexture(3, input, 'uOriginal', prog);
          const resolution = gl.getUniformLocation(prog, 'uResolution');
          if (resolution !== null) gl.uniform2f(resolution, width, height);
          const t = gl.getUniformLocation(prog, 'uTime');
          if (t !== null) gl.uniform1f(t, shaderTime);
          const d = gl.getUniformLocation(prog, 'uDelta');
          if (d !== null) gl.uniform1f(d, shaderDelta);
          const frame = gl.getUniformLocation(prog, 'uFrame');
          if (frame !== null) gl.uniform1i(frame, inst.frame);
          for (const p of layer.manifest.params || []) {
            const u = gl.getUniformLocation(prog, 'u_' + p.key);
            if (u !== null) gl.uniform1f(u, Number(layer.state[p.key]) || 0);
          }
          for (const c of layer.manifest.colors || []) {
            const u = gl.getUniformLocation(prog, 'u_' + c.key);
            if (u !== null) {
              const hex = layer.state[c.key];
              const rgb = [1,3,5].map(k => parseInt(hex.slice(k,k+2),16) / 255);
              gl.uniform4f(u, ...rgb, layer.alpha[c.key] ?? 1);
            }
          }
          for (const [name,val] of bindings) {
            const loc=gl.getUniformLocation(prog,name);
            if(loc!==null) gl.uniform1f(loc,val);
          }
          const [pw,ph] = sizeAt(dest);
          draw(dest.fbo, pw, ph);
          current = dest.tex;
        }
        if (gl.getError() !== gl.NO_ERROR) throw new Error('FX GPU rendering failed.');
        if (inst.chainHistory) inst.seeded=true;
        if (advancing) {
          if (inst.chainHistory) inst.historyIndex=1-inst.historyIndex;
          if (inst.history || inst.privateHistory) {
            const next = 1 - inst.historyIndex;
            copyTo(inst.privateHistory ? inst.passTargets[0].tex : current, inst.historyTargets[next].fbo);
            if (inst.privateHistory && gl.getError() !== gl.NO_ERROR) throw new Error('AFE-05 history copy failed.');
            inst.historyIndex = next;
          }
          if (inst.clock) inst.phase=shaderTime;
          inst.frame++;
          inst.lastFrameId = meta.frameId;
          inst.lastTime = time;
          inst.lastDelta = delta;
          inst.suspended = false;
        } else if (!meta.running) inst.suspended = true;
        return current;
      } catch (e) {
        inst.error = String(e.message || e);
        onDiagnostic(inst.id, inst.error);
        return null;
      }
    }

    function render(layers, originalWidth, originalHeight, meta = {}) {
      if (destroyed) throw new Error('WebGL2 composer is disposed.');
      if (gl.isContextLost() || !contextReady) {fallback();return false;}
      if (!originalWidth || !originalHeight) return false;
      resize(originalWidth, originalHeight);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.SCISSOR_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pair[0].fbo);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      let read = 0, wrote = false;
      for (const layer of layers) {
        if (!layer.visible || !layer.manifest || layer.loading) {
          if (layer.role === 'effect-webgl2') layer.fx?.suspend?.();
          continue;
        }
        if (layer.opacity <= 0 && layer.role !== 'effect-webgl2') continue;
        let upper = null, isBitmap = false, replacement = false;
        if (layer.role === 'generator') {
          if (!layer.bitmap) continue;
          upper = upload(layer.bitmap); isBitmap = true;
        } else if (layer.role === 'effect-webgl2') {
          // The FX takes the already-composited lower layers as uInput.
          // FX history is processed even when host wet/opacity is zero.
          if (!wrote) { layer.fx?.suspend?.(); continue; }
          replacement = fxInstances.get(layer.fx?.instanceId)?.replacement === true;
          if (replacement && layer.blend !== 'normal') {
            layer.fx?.suspend?.();
            onDiagnostic(layer.fx.instanceId, 'AFE-03 replacement supports NORMAL blend only; FX bypassed.');
            continue;
          }
          upper = processFX(layer, pair[read].tex, meta);
          if (!upper) continue;
          if (layer.opacity <= 0) continue; // DRY output, history already advanced.
        } else {
          throw new Error('Unsupported fragment-webgl1 FX in WebGL2 Lab. Use normal Playground.');
        }
        if (replacement) {
          use(replaceProgram);
          bindTexture(0, pair[read].tex, 'uLower', replaceProgram);
          bindTexture(1, upper, 'uUpper', replaceProgram);
          const wet = gl.getUniformLocation(replaceProgram, 'uOpacity');
          if (wet !== null) gl.uniform1f(wet, layer.opacity);
          const next = 1 - read;
          draw(pair[next].fbo);
          read = next; wrote = true;
          continue;
        }
        use(composeProgram);
        bindTexture(0, pair[read].tex, 'uLower', composeProgram);
        bindTexture(1, upper, 'uUpper', composeProgram);
        const alpha = gl.getUniformLocation(composeProgram, 'uOpacity');
        if (alpha !== null) gl.uniform1f(alpha, layer.opacity);
        const mode = {normal: 0, add: 1, multiply: 2, screen: 3}[layer.blend];
        if (mode === undefined) throw new Error('Unsupported blend mode: ' + layer.blend);
        const blend = gl.getUniformLocation(composeProgram, 'uBlend');
        if (blend !== null) gl.uniform1i(blend, mode);
        const premul = gl.getUniformLocation(composeProgram, 'uUpperPremultiplied');
        if (premul !== null) gl.uniform1i(premul, isBitmap ? 1 : 0);
        const bitmapOrigin = gl.getUniformLocation(composeProgram, 'uUpperIsBitmap');
        if (bitmapOrigin !== null) gl.uniform1i(bitmapOrigin, isBitmap ? 1 : 0);
        const next = 1 - read;
        draw(pair[next].fbo);
        read = next; wrote = true;
      }
      use(copyProgram);
      bindTexture(0, pair[read].tex, 'uInput', copyProgram);
      draw(null);
      const error = gl.getError();
      if (error !== gl.NO_ERROR) throw new Error('WebGL2 rendering error 0x' + error.toString(16));
      canvas.style.display = '';
      legacyCanvas.style.visibility = 'hidden';
      return wrote;
    }

    function fallback() {
      canvas.style.display = 'none';
      legacyCanvas.style.visibility = '';
    }
    function dispose() {
      if (destroyed) return;
      destroyed = true;
      fallback();
      for(const inst of [...fxInstances.values()]) {
        inst.tracker?.dispose();inst.tracker=null;
        for(const p of inst.programs) gl.deleteProgram(p);
        for(const t of allTargets(inst)) {
          gl.deleteFramebuffer(t.fbo); gl.deleteTexture(t.tex);
        }
      }
      fxInstances.clear();
      for (const release of resources.reverse()) release();
      canvas.remove();
    }
    function rebuildGPU() {
      // Context-restored GPU objects belong to a new generation.
      resources.length = 0;
      vao = track(gl.createVertexArray(), x => gl.deleteVertexArray(x));
      gl.bindVertexArray(vao);
      composeProgram = program(COMPOSE);
      if (enableReplacement) replaceProgram = program(REPLACE);
      copyProgram = program(COPY);
      if (enableChainHistory) chainCopyProgram = program(`#version 300 es\nprecision highp float;\nuniform sampler2D uInput;\nout vec4 fragColor;\nvoid main(){fragColor=texelFetch(uInput,ivec2(gl_FragCoord.xy),0);}`);
      pair = [target(), target()];
      source = texture();
      for(const inst of fxInstances.values()) {
        inst.tracker?.dispose();inst.tracker=null;
        inst.programs = inst.definition.passes.map(p => program(p.fragment, false));
        setupTargets(inst);
        if (inst.chainHistory) inst.historyIndex=0;
        inst.seeded = false;inst.frame = 0;inst.lastFrameId = null;
        inst.suspended = true;inst.lastTime = 0;inst.lastDelta = 0;inst.error = null;inst.phase = 0;
      }
      width = 0;height = 0;
    }
    function contextLost(e) {
      e.preventDefault();
      contextReady = false;
      fallback();
      onDiagnostic('composer','WebGL2 context lost: Canvas2D fallback until context restoration.');
    }
    function contextRestored() {
      if(destroyed)return;
      try{
        rebuildGPU();contextReady = true;
        onDiagnostic('composer','WebGL2 context restored: resources rebuilt, FX histories reset.');
      }catch(e){
        contextReady = false;fallback();
        onDiagnostic('composer','WebGL2 context restore failed: '+e.message);
      }
    }
    canvas.addEventListener('webglcontextlost', contextLost, false);
    canvas.addEventListener('webglcontextrestored', contextRestored, false);
    try { rebuildGPU(); }
    catch (e) { dispose(); throw e; }

    return {
      render, fallback, dispose, createFX,
      getFxStats: id => {
        const inst = fxInstances.get(id);
        return inst ? {instanceId:id,frame:inst.frame,seeded:inst.seeded,
          suspended:inst.suspended,lastDelta:inst.lastDelta,history:inst.history || inst.privateHistory || inst.chainHistory || !!inst.definition.tracking,...(inst.definition.tracking?{tracking:inst.tracker?.stats()??null}:{}),...(inst.chainHistory?{chainHistory:inst.definition.chainHistory,historyIndex:inst.historyIndex}:{}),error:inst.error,...(inst.privateHistory?{passHistory:'first-rgba8',historyIndex:inst.historyIndex}:{}),...(inst.clock?{phase:inst.phase}:{})} : null;
      },
      getStats: () => ({
        width, height, maxDimension: MAX_DIM, textureBytesEstimate: budgetAt(),
        contexts: 1, mode: 'WebGL2 lab — not production validated'
      })
    };
  }

  window.IndexWebGL2Lab = {create, channelRelayManifest: manifest};
})();

/* INDEX Playground import capability gate — provisional host policy, not generator contract v1.0. */
(function () {
  'use strict';
  const SUPPORTED = 'SUPPORTED', FALLBACK = 'SUPPORTED_WITH_FALLBACK', UNSUPPORTED = 'UNSUPPORTED';
  const KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;
  const DOCUMENTATION = 'https://github.com/BeerBelgio/index-html/blob/main/docs/labs/FX-WEBGL2-PROVISIONAL-API.md';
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
  function assess(raw, env = {}) {
    const m = raw && typeof raw === 'object' ? raw : {};
    const name = (typeof m.name === 'string' && m.name.trim()) || env.filename || 'Unnamed HTML module';
    const reject = (reason, alternative = 'Read the compatibility documentation or contact BeerBelgio.') =>
      ({status: UNSUPPORTED, name, reason, alternative, documentation: DOCUMENTATION, warnings: []});
    const warnings = [];
    if (env.native && m.schemaVersion !== 1) return reject('Unsupported INDEX_TOOL schemaVersion ' + String(m.schemaVersion) + '; this Playground supports generator schema v1.');
    if (!Array.isArray(m.params) || !Array.isArray(m.colors)) return reject('Manifest must contain params[] and colors[] arrays.');
    const keys = new Set();
    for (const item of [...m.params, ...m.colors]) {
      if (!item || typeof item.key !== 'string' || !KEY.test(item.key) || item.key === 'time' || keys.has(item.key))
        return reject('Invalid or duplicate control key: ' + String(item?.key));
      keys.add(item.key);
    }
    for (const p of m.params) {
      const min = Number(p.min), max = Number(p.max), step = Number(p.step), def = Number(p.default);
      if (![min,max,step,def].every(Number.isFinite) || step <= 0 || min > max || def < min || def > max)
        return reject('Parameter ' + p.key + ' cannot be represented as a bounded numeric slider.');
      if (Math.abs((def-min)/step - Math.round((def-min)/step)) > 1e-5)
        return reject('Parameter ' + p.key + ' default is off the numeric step grid.');
      const type = typeof p.type === 'string' ? p.type.toLowerCase() : 'slider';
      if (type === 'toggle' || type === 'checkbox') {
        if (min !== 0 || max !== 1 || step !== 1 || ![0,1].includes(def))
          return reject(p.key + ' declares ' + type + ' but is not a valid numeric 0/1 control.');
        if (!env.nativeControls) warnings.push(p.key + ': ' + type + ' displayed as 0/1 slider.');
      } else if (['select','choice'].includes(type) || p.options !== undefined) {
        if (!Array.isArray(p.options) || !p.options.length)
          return reject(p.key + ' requires numeric select options but has no valid options array.');
        const options = p.options.map(o => Number(typeof o === 'object' && o !== null ? o.value : o));
        if (options.some(n => !Number.isFinite(n)) || new Set(options).size !== options.length)
          return reject(p.key + ' has nonnumeric or duplicate select options.');
        const steps = Math.round((max-min)/step);
        if (steps > 1000 || Math.abs(min+steps*step-max) > 1e-5 || options.length !== steps+1 ||
            options.some(n => n < min || n > max || Math.abs((n-min)/step-Math.round((n-min)/step))>1e-5) ||
            !options.includes(def))
          return reject(p.key + ' select options cannot be represented without extra invalid slider values.');
        if (!env.nativeControls || !['select','choice'].includes(type)) warnings.push(p.key + ': numeric select displayed as stepped slider.');
      } else if (!['slider','range','number'].includes(type)) {
        // Unknown type is descriptive; the numeric bounds remain canonical.
        warnings.push(p.key + ': unknown control type "' + String(p.type) + '" displayed as numeric slider.');
      }
    }
    for (const c of m.colors) if (typeof c.default !== 'string' || !/^#[0-9A-F]{6}$/i.test(c.default))
      return reject('Invalid HEX color default for ' + c.key + '.');
    const role = m.index?.role || m.role || (env.native ? null : 'generator');
    if (!['generator','effect'].includes(role)) return reject('Unsupported tool role: ' + String(role) + '. A/B compositors require a future contract.');
    const requires = m.capabilities?.requires;
    if (env.native && (!requires || typeof requires !== 'object'))
      return reject('Native INDEX_TOOL requires capabilities.requires.');
    for (const key of Object.keys(requires || {})) {
      if (!['renderer','visualInput','audioInput'].includes(key) &&
          !(key === 'originalInput' && env.enableOriginalInput === true) &&
          !(key === 'advancedPasses' && env.enableAdvancedPasses === true) &&
          !(key === 'composition' && env.enableReplacement === true) &&
          !(key === 'clockBindings' && env.enableClockBindings === true) &&
          !(key === 'passHistory' && env.enablePassHistory === true) &&
          !(key === 'chainHistory' && env.enableChainHistory === true) &&
          !(key === 'tracking' && env.enableTracking === true))
        return reject('Unknown mandatory capability: capabilities.requires.' + key + '.');
    }
    const renderer = requires?.renderer;
    const visualInput = requires?.visualInput, audioInput = requires?.audioInput;
    const isGpuFx = role === 'effect' && renderer === 'fragment-webgl2';
    if(requires?.tracking !== undefined || m.effect?.tracking !== undefined){
      if(!isGpuFx || env.enableTracking!==true || requires?.tracking!=='openmosh-tracking-v2' || !window.AFE07Tracking?.validEffect(m.effect) || !window.AFE07Tracking.validControls(m))return reject('AFE-07C fixed Tracking descriptor / controls or opt-in missing.');
    }
    if (requires?.originalInput !== undefined || m.effect?.originalInput !== undefined) {
      if (env.enableOriginalInput !== true || !isGpuFx || requires?.originalInput !== 'instance-input' || m.effect?.originalInput !== true)
        return reject('AFE-01 requires explicit laboratory opt-in and matching originalInput declarations.');
    }
    if (requires?.advancedPasses !== undefined || m.effect?.advancedPasses !== undefined || (Array.isArray(m.effect?.passes) && m.effect.passes.some(p=>p?.target !== undefined))) {
      if (env.enableAdvancedPasses !== true || !isGpuFx || requires?.advancedPasses !== 'scaled-targets' || m.effect?.advancedPasses !== true)
        return reject('AFE-02 requires explicit laboratory opt-in and matching advancedPasses declarations.');
    }
    if (requires?.composition !== undefined || m.effect?.composition !== undefined) {
      if (env.enableReplacement !== true || !isGpuFx || requires?.composition !== 'replace' || m.effect?.composition !== 'replace' || m.effect?.history !== false)
        return reject('AFE-03 requires explicit laboratory opt-in and matching stateless replacement declarations.');
    }
    if (requires?.chainHistory !== undefined || m.effect?.chainHistory !== undefined) {
      if (!isGpuFx || env.enableChainHistory !== true || requires?.chainHistory !== 'three-rgba8-one-hdr' || m.effect?.chainHistory !== 'three-rgba8-one-hdr')
        return reject('AFE-06 requires matching chainHistory and explicit opt-in.');
      try { chainHistorySpec(m.effect, true); } catch (e) { return reject(e.message); }
    }
    if (requires?.passHistory !== undefined || m.effect?.passHistory !== undefined) {
      if (!isGpuFx || env.enablePassHistory !== true || requires?.passHistory !== 'first-rgba8' || m.effect?.passHistory !== 'first-rgba8')
        return reject('AFE-05 requires matching first-rgba8 history declarations and explicit laboratory opt-in.');
      try { passHistorySpec(m.effect, true); } catch (e) { return reject(e.message); }
    }
    if (requires?.clockBindings !== undefined || m.effect?.clockBindings !== undefined) {
      if (env.enableClockBindings !== true || !isGpuFx || requires?.clockBindings !== 'rate-affine' || m.effect?.clockBindings === undefined)
        return reject('AFE-04 requires explicit laboratory opt-in and matching clockBindings declarations.');
      try { clockSpec(m.effect, true, m); } catch (e) { return reject(e.message); }
    }
    if (role === 'generator') {
      if (requires && !['canvas2d','webgl1'].includes(renderer))
        return reject('Unsupported generator renderer: ' + String(renderer) + '.');
      if (requires && (visualInput !== 'none' || audioInput !== 'none'))
        return reject('Generator requires unavailable visual or direct audio input.');
      if (!env.hasDraw || !env.hasResize)
        return reject('Generator is missing its draw/resize entrypoints.');
    } else if (isGpuFx) {
      if (env.forceClassic)
        return reject('This FX needs WebGL2 but the Playground is forced to Canvas2D.', 'Open the normal Playground URL in a WebGL2-capable browser.');
      if (visualInput !== 'lower-composite' || audioInput !== 'none')
        return reject('WebGL2 FX requires lower-composite image input and no direct audio input.');
      if (m.effect?.apiVersion !== 2 || m.effect?.type !== 'fragment-webgl2')
        return reject('FX requires provisional fragment-webgl2 API version 2.');
      if (typeof m.effect.history !== 'boolean')
        return reject('FX must explicitly declare history: true or false.');
      const limit = m.effect.chainHistory === 'three-rgba8-one-hdr' && env.enableChainHistory === true ? 5 : m.effect.passHistory === 'first-rgba8' && env.enablePassHistory === true ? 7 : 3;
      if (!Array.isArray(m.effect.passes) || m.effect.passes.length < 1 || m.effect.passes.length > limit)
        return reject('FX requires 1–' + limit + ' fragment shader passes.');
      if (!m.effect.passes.every(p => p && typeof p.fragment === 'string' && p.fragment.includes('#version 300 es')))
        return reject('FX shaders must use GLSL ES 3.00.');
      try { passLayout(m.effect, env.enableAdvancedPasses === true); } catch (e) { return reject(e.message); }
    } else {
      if (requires && renderer !== 'fragment-webgl1' && renderer !== 'webgl1')
        return reject('Unsupported FX renderer: ' + String(renderer) + '.');
      if (audioInput && audioInput !== 'none') return reject('Direct FX audio input is not supported.');
      if (visualInput && !['lower-composite','none'].includes(visualInput))
        return reject('Unsupported FX visual input: ' + String(visualInput) + '.');
      if (m.effect?.type !== 'fragment' || typeof m.effect.fragment !== 'string')
        return reject('Legacy FX requires a GLSL fragment shader.');
      if (env.otherGpuFX) return reject('Legacy WebGL1 FX cannot coexist with another active WebGL2 FX.', 'Use a separate Playground session or remove the other WebGL2 FX.');
    }
    return {status:warnings.length ? FALLBACK : SUPPORTED, name,
      reason:warnings.length ? warnings.join(' ') : 'Compatible with this Playground.',
      alternative:null, documentation:DOCUMENTATION, warnings, role: isGpuFx ? 'effect-webgl2' : role};
  }
  window.IndexImportPreflight = {assess, SUPPORTED, FALLBACK, UNSUPPORTED};
})();

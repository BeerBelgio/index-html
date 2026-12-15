(() => {
  'use strict';

  const els = {
    standardPage: document.getElementById('standard-page'),
    standalonePage: document.getElementById('standalone-page'),
    standaloneStage: document.getElementById('standalone-stage'),
    switcher: document.getElementById('tool-switcher'),
    pickerButton: document.getElementById('tool-picker-button'),
    category: document.getElementById('tool-category'),
    fxCanvas: document.getElementById('fx-preview-canvas'),
    fxHistory: document.getElementById('fx-preview-reset-history'),
    pickerCurrent: document.getElementById('tool-picker-current'),
    pickerMenu: document.getElementById('tool-picker-menu'),
    name: document.getElementById('tool-name'),
    version: document.getElementById('tool-version'),
    shortCopy: document.getElementById('short-copy'),
    meta: document.getElementById('meta-row'),
    frame: document.getElementById('tool-frame'),
    previewStage: document.getElementById('preview-stage'),
    controls: document.getElementById('controls'),
    colors: document.getElementById('colors'),
    reset: document.getElementById('reset-button'),
    description: document.getElementById('description'),
    implementation: document.getElementById('implementation'),
    parameters: document.getElementById('parameters'),
    lineage: document.getElementById('lineage'),
    development: document.getElementById('development'),
    standalone: document.getElementById('standalone-link'),
    download: document.getElementById('download-link'),
    fatal: document.getElementById('fatal-error')
  };

  const runtime = {
    data: null,
    editorial: {view: t => t},
    tool: null,
    manifest: null,
    frameWindow: null,
    state: null,
    requestedState: null,
    raf: 0,
    lastTime: 0,
    resizeObserver: null,
    loadToken: 0, pickerBound:false, fxRenderer:null, fxRendererPromise:null,
    standaloneMode: new URLSearchParams(window.location.search).get('view') === 'standalone'
  };

  const escapeHtml = (value) => String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  function setFatal(message) {
    els.fatal.textContent = message;
    els.fatal.hidden = false;
  }

  function clearFatal() {
    els.fatal.hidden = true;
    els.fatal.textContent = '';
  }

  function getRequestedSlug() {
    return new URLSearchParams(window.location.search).get('tool');
  }

  function readRequestedState() {
    const raw = new URLSearchParams(window.location.search).get('state');
    if (!raw) return null;
    try {
      const value = JSON.parse(raw);
      return value && typeof value === 'object' ? value : null;
    } catch (_) {
      return null;
    }
  }

  function setPickerOpen(open) {
    if (!els.pickerButton || !els.pickerMenu) return;
    els.pickerButton.setAttribute('aria-expanded', open ? 'true' : 'false');
    els.pickerMenu.hidden = !open;
  }

  function updatePickerSelection(slug) {
    if (!runtime.data || !els.pickerCurrent || !els.pickerMenu) return;
    const tool = runtime.data.tools.find((item) => item.slug === slug);
    if (tool) els.pickerCurrent.textContent = tool.name;
    for (const item of els.pickerMenu.querySelectorAll('[data-tool-slug]')) {
      const current = item.dataset.toolSlug === slug;
      item.classList.toggle('is-current', current);
      if (current) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    }
  }

  function setRequestedSlug(slug) {
    const url = new URL(window.location.href);
    url.searchParams.set('tool', slug);
    url.searchParams.delete('view');
    url.searchParams.delete('state');
    window.history.pushState({}, '', url);
    const selected = runtime.data.tools.find((tool) => tool.slug === slug);
    if (selected) loadTool(selected);
  }

  function pill(text) {
    const span = document.createElement('span');
    span.className = 'meta-pill';
    span.textContent = text;
    return span;
  }

  function populatePicker(tools, selectedSlug) {
    if (!els.pickerMenu || !els.pickerButton) return;
    els.pickerMenu.innerHTML = '';

    for (const tool of tools) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tool-picker-item';
      button.dataset.toolSlug = tool.slug;
      button.setAttribute('role', 'menuitem');
      button.textContent = tool.name;
      button.addEventListener('click', () => {
        setPickerOpen(false);
        setRequestedSlug(tool.slug);
      });
      els.pickerMenu.appendChild(button);
    }

    if(!runtime.pickerBound){
    runtime.pickerBound=true;
    els.pickerButton.addEventListener('click', () => {
      const open = els.pickerButton.getAttribute('aria-expanded') === 'true';
      setPickerOpen(!open);
    });

    document.addEventListener('click', (event) => {
      if (!els.switcher || els.switcher.contains(event.target)) return;
      setPickerOpen(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      setPickerOpen(false);
      els.pickerButton.focus();
    });

    }
    updatePickerSelection(selectedSlug);
  }

  function linkifyPublicText(item) {
    let text = escapeHtml(item.publicText || '');
    const replacements = [];
    if (item.specificReference && item.specificReferenceUrl) {
      replacements.push([item.specificReference, item.specificReferenceUrl]);
    }
    if (item.author && item.authorUrl) replacements.push([item.author, item.authorUrl]);

    for (const [label, url] of replacements) {
      const safeLabel = escapeHtml(label);
      if (!safeLabel || !text.includes(safeLabel)) continue;
      const anchor = `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${safeLabel}</a>`;
      text = text.replace(safeLabel, anchor);
    }
    return text;
  }

  function updateSearchMetadata(tool) {
    // Catalogue slug is the canonical identity; view/state are temporary display parameters.
    const canonicalUrl = new URL('tool.html', 'https://beerbelgio.github.io/index-html/');
    canonicalUrl.searchParams.set('tool', tool.slug);
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl.href;

    const description=tool.copy?.short||`Explore ${tool.name}, a standalone INDEX HTML creative coding tool.`;
    const title=`INDEX HTML - ${tool.name}`;
    for(const [selector,value] of [['meta[name="description"]',description],['meta[property="og:url"]',canonicalUrl.href],['meta[property="og:title"]',title],['meta[property="og:description"]',description],['meta[name="twitter:title"]',title],['meta[name="twitter:description"]',description]]){
      const meta=document.head.querySelector(selector);if(meta)meta.content=value;
    }
  }

  function renderEditorial(tool) {
    document.title = `INDEX HTML - ${tool.name}`;
    els.name.textContent = tool.name;
    els.version.textContent = tool.publicVersion || tool.version || '';
    els.shortCopy.textContent = tool.copy?.short || '';
    els.description.textContent = tool.copy?.about || '';

    const implementation = tool.copy?.implementation || '';
    els.implementation.textContent = implementation;
    els.implementation.hidden = !implementation;

    els.meta.innerHTML = '';
    els.meta.appendChild(pill(tool.toolType==='effect'?'FX':'GENERATOR'));
    els.meta.appendChild(pill(tool.renderer));
    for (const tag of tool.conceptTags || []) els.meta.appendChild(pill(tag));

    els.download.href = tool.file;
    els.download.setAttribute('download', tool.publicDownloadName || tool.file.split('/').pop());

    renderParameters(tool.parameters || []);
    renderLineage(tool.lineage || [],tool);
    document.querySelector('.collection-download-link').hidden=tool.toolType==='effect';
    renderDevelopment(tool.development || {}, tool);
    updatePickerSelection(tool.slug);
    updateStandaloneHref();
  }

  function sentenceCase(value) {
    const text = String(value || '').trim();
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function ensureTerminalPunctuation(value) {
    const text = String(value || '').trim();
    if (!text) return '';
    return /[.!?…]$/.test(text) ? text : `${text}.`;
  }

  function sameEditorialThought(a, b) {
    const normalise = (value) => String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    const aa = normalise(a);
    const bb = normalise(b);
    return aa && bb && (aa === bb || aa.includes(bb) || bb.includes(aa));
  }

  function renderParameters(items) {
    els.parameters.innerHTML = '';
    items = items.filter(item => [item.behaviour, item.explanation, item.mapping].some(value => typeof value === 'string' && value.trim()));
    const card = els.parameters.closest('.content-card');
    if (card) card.hidden = !items.length;
    if (!items.length) return;

    for (const item of items) {
      const article = document.createElement('div');
      article.className = 'parameter-item';

      const name = document.createElement('div');
      name.className = 'parameter-name';
      name.textContent = item.label;

      const copy = document.createElement('div');
      copy.className = 'parameter-copy';

      const behaviour = String(item.behaviour || '').trim();
      const explanation = String(item.explanation || '').trim();
      const combined = [];
      if (behaviour) combined.push(ensureTerminalPunctuation(behaviour));
      if (explanation && !sameEditorialThought(behaviour, explanation)) {
        combined.push(ensureTerminalPunctuation(sentenceCase(explanation)));
      }
      if (combined.length) {
        const p = document.createElement('p');
        p.className = 'parameter-description';
        p.textContent = combined.join(' ');
        copy.appendChild(p);
      }

      if (item.mapping) {
        const p = document.createElement('p');
        p.className = 'parameter-mapping';

        const label = document.createElement('span');
        label.className = 'modulation-label';
        const icon = document.createElement('span');
        icon.className = 'knob-icon';
        icon.setAttribute('aria-hidden', 'true');
        label.append(icon, document.createTextNode('MODULATION TIP'));

        const modulationCopy = document.createElement('span');
        modulationCopy.className = 'modulation-copy';
        modulationCopy.textContent = item.mapping;

        p.append(label, modulationCopy);
        copy.appendChild(p);
      }

      article.append(name, copy);
      els.parameters.appendChild(article);
    }
  }

  function renderLineage(items,tool) {
    els.lineage.innerHTML = '';
    if (!items.length) {
      els.lineage.innerHTML = '<p class="muted">No external lineage recorded.</p>';
      return;
    }

    for (const item of items) {
      const div = document.createElement('div');
      div.className = 'lineage-item';

      const copy = document.createElement('p');
      copy.className = 'lineage-text';
      copy.innerHTML = linkifyPublicText(item);
      div.appendChild(copy);

      if (item.spark) {
        const spark = document.createElement('p');
        spark.className = 'lineage-spark';
        spark.textContent = item.spark;
        div.appendChild(spark);
      }

      const source = document.createElement('p');
      source.className = 'lineage-source';
      if (item.projectUrl) {
        const link = document.createElement('a');
        link.href = item.projectUrl;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = item.project || 'Source project';
        source.appendChild(link);
      } else {
        source.appendChild(document.createTextNode(item.project || 'Lineage'));
      }

      const suffix = [item.relation, item.sourceLicence].filter(Boolean).join(' · ');
      if (suffix) source.appendChild(document.createTextNode(` · ${suffix}`));
      div.appendChild(source);

      els.lineage.appendChild(div);
    }

    const licence = document.createElement('p');
    licence.className = 'lineage-license';
    if(tool.toolType==='effect'){
      licence.textContent='Reuse: MIT. Retain the OpenMosh copyright and all upstream notices in the downloaded HTML. See ';
      const a=document.createElement('a');a.href='openmosh-fx/LICENSE.md';a.textContent='OpenMosh FX licence';licence.append(a,document.createTextNode('.'));
    }else licence.innerHTML = 'Reuse: non-commercial only under <a href="https://github.com/BeerBelgio/index-html/blob/main/LICENSE.md" target="_blank" rel="noopener">PolyForm Noncommercial 1.0.0</a> — keep the BeerBelgio copyright notice and any listed third-party credits; commercial use requires a separate agreement.';
    els.lineage.appendChild(licence);
  }

  function renderDevelopment(development, tool) {
    els.development.innerHTML = '';
    let count = 0;
    if (development.limitations) {
      const div = document.createElement('div');
      div.className = 'development-block';
      div.innerHTML = `<h3>Known limitations</h3><p>${escapeHtml(development.limitations)}</p>`;
      els.development.appendChild(div);
      count += 1;
    }
    if (Array.isArray(development.nextIdeas) && development.nextIdeas.length) {
      const div = document.createElement('div');
      div.className = 'development-block';
      const ideas = development.nextIdeas
        .map((idea) => `<p class="development-next-idea"><span class="development-next-marker" aria-hidden="true">&gt;</span><span>${escapeHtml(idea)}</span></p>`)
        .join('');
      div.innerHTML = `<h3>Next ideas</h3>${ideas}`;
      els.development.appendChild(div);
      count += 1;
    }
    if (!count) els.development.innerHTML = '<p class="muted">No public development notes yet.</p>';

    const contact = document.createElement('div');
    contact.className = 'development-contact';

    const copy = document.createElement('p');
    copy.className = 'development-contact-copy';
    copy.textContent = 'Bug? New implementation? Write me!';

    const subject = `INDEX HTML — ${tool?.name || 'Tool'} — Bug / implementation idea`;
    const pageUrl = window.location.href.split('#')[0];
    const body = [
      'Hi Matteo,',
      '',
      `TOOL: ${tool?.name || ''}`,
      `PAGE: ${pageUrl}`,
      '',
      'TYPE: BUG / IDEA / NEW IMPLEMENTATION',
      '',
      'BROWSER / HOST:',
      '',
      'WHAT HAPPENED / WHAT I HAVE IN MIND:',
      '',
      'STEPS / LINKS / NOTES:',
      ''
    ].join('\n');

    const link = document.createElement('a');
    link.className = 'write-me-button';
    link.id = 'tool-write-me';
    link.href = `mailto:matteo.sonodgtl@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    link.dataset.emailSubject = subject;
    link.dataset.emailBody = body;
    link.innerHTML = '<span>WRITE ME</span><span class="arrow-icon" aria-hidden="true"></span>';

    contact.append(copy, link);
    els.development.appendChild(contact);
  }

  function precisionForStep(step) {
    const s = String(step ?? 1);
    return s.includes('.') ? s.split('.')[1].length : 0;
  }

  function numericValue(value, param) {
    const number = Number(value);
    if (!Number.isFinite(number)) return Number(param.default);
    return Math.min(Number(param.max), Math.max(Number(param.min), number));
  }

  function formatControlBound(value, step) {
    const precision = precisionForStep(step);
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    if (Number.isInteger(n)) return String(n);
    return precision ? n.toFixed(precision) : String(n);
  }

  function createControlHeader(item, includeRange = false) {
    const top = document.createElement('div');
    top.className = 'control-top';
    const label = document.createElement('span');
    label.className = 'control-label';
    label.textContent = item.label;
    top.appendChild(label);
    if (includeRange) {
      const hint = document.createElement('span');
      hint.className = 'control-range-hint';
      hint.textContent = `${formatControlBound(item.min, item.step)} — ${formatControlBound(item.max, item.step)}`;
      top.appendChild(hint);
    }
    return top;
  }

  function setRangeProgress(range, param, value) {
    const min = Number(param.min);
    const max = Number(param.max);
    const v = Number(value);
    const progress = Number.isFinite(v) && max > min ? ((v - min) / (max - min)) * 100 : 0;
    range.style.setProperty('--range-progress', `${Math.max(0, Math.min(100, progress))}%`);
  }

  function updateStandaloneHref() {
    if (!els.standalone || !runtime.tool) return;
    const url = new URL(window.location.href);
    url.searchParams.set('tool', runtime.tool.slug);
    url.searchParams.set('view', 'standalone');
    const snapshot = {};
    if (runtime.state && runtime.manifest) {
      for (const item of [...(runtime.manifest.params || []), ...(runtime.manifest.colors || [])]) {
        snapshot[item.key] = runtime.state[item.key];
      }
    }
    if (Object.keys(snapshot).length) url.searchParams.set('state', JSON.stringify(snapshot));
    else url.searchParams.delete('state');
    els.standalone.href = url.toString();
  }

  function renderControls(manifest) {
    els.controls.innerHTML = '';
    els.colors.innerHTML = '';

    for (const param of manifest.params || []) {
      const row = document.createElement('div');
      row.className = 'control-row';
      row.appendChild(createControlHeader(param, true));

      const discrete=window.IndexNumericControls.create(param,runtime.state[param.key],value=>{runtime.state[param.key]=value;updateStandaloneHref();});
      if(discrete){row.append(discrete);els.controls.append(row);continue;}
      const wrap = document.createElement('div');
      wrap.className = 'number-control';

      const range = document.createElement('input');
      range.type = 'range';
      range.min = param.min;
      range.max = param.max;
      range.step = param.step;
      range.value = runtime.state[param.key];
      range.setAttribute('aria-label', param.label);

      const precision = precisionForStep(param.step);

      const number = document.createElement('input');
      number.type = 'number';
      number.className = 'number-input';
      number.min = param.min;
      number.max = param.max;
      number.step = param.step;
      number.value = runtime.state[param.key];
      number.setAttribute('aria-label', `${param.label} numeric value`);
      setRangeProgress(range, param, runtime.state[param.key]);
      const update = (raw, source) => {
        const value = numericValue(raw, param);
        runtime.state[param.key] = value;
        range.value = value;
        setRangeProgress(range, param, value);
        if (source !== 'number' || document.activeElement !== number) {
          number.value = precision ? value.toFixed(precision) : String(Math.round(value));
        }
        updateStandaloneHref();
      };

      range.addEventListener('input', () => update(range.value, 'range'));
      number.addEventListener('input', () => {
        const parsed = Number(number.value);
        if (Number.isFinite(parsed)) {
          runtime.state[param.key] = numericValue(parsed, param);
          range.value = runtime.state[param.key];
          setRangeProgress(range, param, runtime.state[param.key]);
          updateStandaloneHref();
        }
      });
      number.addEventListener('change', () => update(number.value, 'number'));
      number.addEventListener('blur', () => update(number.value, 'range'));

      wrap.append(range, number);
      row.appendChild(wrap);
      els.controls.appendChild(row);
    }

    const colors = manifest.colors || [];
    if (!colors.length) {
      els.colors.innerHTML = '<p class="muted color-empty">No color controls for this tool.</p>';
    }

    for (const color of colors) {
      const row = document.createElement('div');
      row.className = 'color-row';
      row.appendChild(createControlHeader(color));

      const wrap = document.createElement('div');
      wrap.className = 'color-control';

      const picker = document.createElement('input');
      picker.type = 'color';
      picker.value = runtime.state[color.key];
      picker.setAttribute('aria-label', color.label);

      const hex = document.createElement('input');
      hex.type = 'text';
      hex.className = 'hex-input';
      hex.value = String(runtime.state[color.key]).toUpperCase();
      hex.maxLength = 7;
      hex.setAttribute('aria-label', `${color.label} hex value`);

      const applyColor = (value) => {
        if (!/^#[0-9a-f]{6}$/i.test(value)) return false;
        const normalized = value.toUpperCase();
        runtime.state[color.key] = normalized;
        picker.value = normalized;
        hex.value = normalized;
        updateStandaloneHref();
        return true;
      };

      picker.addEventListener('input', () => applyColor(picker.value));
      hex.addEventListener('change', () => {
        if (!applyColor(hex.value.trim())) hex.value = runtime.state[color.key];
      });
      hex.addEventListener('blur', () => {
        if (!applyColor(hex.value.trim())) hex.value = runtime.state[color.key];
      });

      wrap.append(picker, hex);
      row.appendChild(wrap);
      els.colors.appendChild(row);
    }

    els.reset.disabled = false;
  }

  function stateFromManifest(manifest) {
    const state = { time: 0 };
    for (const item of manifest.params || []) state[item.key] = item.default;
    for (const item of manifest.colors || []) state[item.key] = item.default;
    return state;
  }

  function applyRequestedState(state, manifest, requested) {
    if (!requested) return state;
    for (const param of manifest.params || []) {
      if (!Object.prototype.hasOwnProperty.call(requested, param.key)) continue;
      state[param.key] = window.IndexNumericControls.coerce(param,requested[param.key]);
    }
    for (const color of manifest.colors || []) {
      const value = requested[color.key];
      if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) state[color.key] = value.toUpperCase();
    }
    return state;
  }

  function activeStage() {
    return runtime.standaloneMode ? els.standaloneStage : els.previewStage;
  }

  function resizeTool() {
    if(runtime.tool?.toolType==='effect')return;
    if (!runtime.frameWindow || typeof (runtime.frameWindow.indexResize || runtime.frameWindow.sketchResize) !== 'function') return;
    const stage = activeStage();
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    try {
      const doc = els.frame.contentDocument;
      const canvas = doc && doc.getElementById('sketch-canvas');
      if (canvas) {
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        canvas.style.maxWidth = 'none';
        canvas.style.maxHeight = 'none';
      }
      (runtime.frameWindow.indexResize || runtime.frameWindow.sketchResize)(
        Math.max(1, Math.floor(width * dpr)),
        Math.max(1, Math.floor(height * dpr))
      );
    } catch (error) {
      setFatal(`Preview resize failed: ${error.message}`);
    }
  }

  function stopRenderLoop() {
    if (runtime.raf) cancelAnimationFrame(runtime.raf);
    runtime.raf = 0;
    runtime.lastTime = 0;
  }

  function startRenderLoop() {
    stopRenderLoop();
    const tick = (now) => {
      if ((!runtime.frameWindow && !runtime.fxRenderer) || !runtime.state) return;
      if (!runtime.lastTime) runtime.lastTime = now;
      const dt = Math.min(0.05, Math.max(0, (now - runtime.lastTime) / 1000));
      runtime.lastTime = now;
      runtime.state.time += dt;
      try {
        if(runtime.tool?.toolType==='effect'){
          window.IndexFXPreview.copyCanvas(runtime.fxRenderer.draw(runtime.state,runtime.state.time,true),els.fxCanvas);
        }else (runtime.frameWindow.indexDraw || runtime.frameWindow.sketchDraw)(runtime.state);
      } catch (error) {
        stopRenderLoop();
        setFatal(`Tool render failed: ${error.message}`);
        return;
      }
      runtime.raf = requestAnimationFrame(tick);
    };
    runtime.raf = requestAnimationFrame(tick);
  }

  function resetState() {
    if (!runtime.manifest) return;
    runtime.state = stateFromManifest(runtime.manifest);
    renderControls(runtime.manifest);
    resizeTool();
    updateStandaloneHref();
  }

  function mountFrameForMode() {
    const stage = activeStage();
    if (stage && els.frame.parentElement !== stage) stage.appendChild(els.frame);
    if (stage && els.fxCanvas.parentElement !== stage) stage.appendChild(els.fxCanvas);
  }

  function handleFrameLoaded() {
    if(runtime.tool?.toolType==='effect')return;
    clearFatal();
    try {
      const win = els.frame.contentWindow;
      const manifest = win.INDEX_TOOL || win.SKETCH_TOOL;
      if (!manifest || !Array.isArray(manifest.params) || !Array.isArray(manifest.colors)) {
        throw new Error('INDEX_TOOL / SKETCH_TOOL manifest was not found or is invalid.');
      }
      if (typeof (win.indexResize || win.sketchResize) !== 'function' || typeof (win.indexDraw || win.sketchDraw) !== 'function') {
        throw new Error('Tool resize or draw entrypoint is missing.');
      }

      runtime.frameWindow = win;
      runtime.manifest = manifest;
      runtime.state = applyRequestedState(stateFromManifest(manifest), manifest, runtime.requestedState);

      if (!runtime.standaloneMode) renderControls(manifest);
      resizeTool();
      startRenderLoop();
      updateStandaloneHref();
    } catch (error) {
      setFatal(`Could not initialise this tool: ${error.message}`);
    }
  }

  function disposeFX(){
    runtime.fxRenderer?.dispose();runtime.fxRenderer=null;
    runtime.fxRendererPromise=null;
  }
  async function loadFX(tool,token){
    try{
      const m=await window.IndexFXPreview.manifest(tool);
      if(token!==runtime.loadToken)return;
      if(!runtime.fxRendererPromise){
        const promise=window.IndexFXPreview.create(960,540);
        runtime.fxRendererPromise=promise;
        promise.then(r=>{if(runtime.fxRendererPromise!==promise)r.dispose();}).catch(()=>{});
      }
      const renderer=await runtime.fxRendererPromise;
      if(token!==runtime.loadToken)return;
      runtime.fxRenderer=renderer;renderer.select(m);
      runtime.manifest=m;runtime.state=applyRequestedState(stateFromManifest(m),m,runtime.requestedState);
      if(!runtime.standaloneMode){renderControls(m);els.fxHistory.hidden=!(m.effect.history||m.effect.passHistory||m.effect.chainHistory||m.effect.clockBindings||m.effect.tracking);}
      window.IndexFXPreview.copyCanvas(renderer.draw(runtime.state,0,false),els.fxCanvas);
      els.fxCanvas.hidden=false;updateStandaloneHref();startRenderLoop();
    }catch(error){if(token===runtime.loadToken){disposeFX();setFatal('FX preview failed: '+error.message);}}
  }
  function loadTool(tool) {
    const token=++runtime.loadToken;
    const isFX=tool.toolType==='effect';
    const editorialTool = runtime.editorial.view(tool);
    updateSearchMetadata(editorialTool);
    runtime.tool = tool;
    runtime.manifest = null;
    runtime.frameWindow = null;
    runtime.state = null;
    runtime.requestedState = runtime.standaloneMode ? readRequestedState() : null;
    stopRenderLoop();
    clearFatal();
    els.fxCanvas.hidden=true;els.fxHistory.hidden=true;
    if(!isFX)disposeFX();else runtime.fxRenderer?.clear();
    els.frame.hidden=isFX;

    if (!runtime.standaloneMode) {
      els.reset.disabled = true;
      els.controls.innerHTML = '<p class="muted">Waiting for tool manifest…</p>';
      els.colors.innerHTML = '<p class="muted">Waiting for tool manifest…</p>';
      els.category.value=tool.toolType;
      els.category.parentElement.dataset.label=els.category.selectedOptions[0].textContent;
      populatePicker(runtime.data.tools.filter(t=>t.toolType===tool.toolType),tool.slug);
      renderEditorial(editorialTool);
      window.IndexToolPerformance?.show(tool);
    } else {
      document.title = `INDEX HTML - ${tool.name}`;
    }

    mountFrameForMode();
    els.frame.title = `${tool.name} live preview`;
    if(isFX){if(els.frame.getAttribute('src')!=='about:blank')els.frame.src='about:blank';void loadFX(tool,token);}
    else els.frame.src = `${tool.file}?detail=1&build=0210`;
  }

  const emailFallback = document.getElementById('email-fallback');
  const emailFallbackClose = document.getElementById('email-fallback-close');
  let emailFallbackTimer = 0;

  function closeEmailFallback() {
    if (!emailFallback) return;
    emailFallback.hidden = true;
    document.body.classList.remove('email-fallback-open');
  }

  function openEmailFallback(link) {
    if (!emailFallback || !link) return;
    const subject = link.dataset.emailSubject || '';
    const body = link.dataset.emailBody || '';
    const subjectField = document.getElementById('email-fallback-subject');
    const bodyField = document.getElementById('email-fallback-body');
    if (subjectField) subjectField.textContent = subject;
    if (bodyField) bodyField.textContent = body;
    emailFallback.hidden = false;
    document.body.classList.add('email-fallback-open');
  }

  async function copyFallbackField(id, button) {
    const target = document.getElementById(id);
    if (!target) return;
    const value = target.textContent || '';
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else {
        const area = document.createElement('textarea');
        area.value = value;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      if (button) {
        const old = button.textContent;
        button.textContent = 'COPIED';
        setTimeout(() => { button.textContent = old; }, 900);
      }
    } catch (_) {
      if (button) button.textContent = 'SELECT TEXT';
    }
  }

  function bindEmailFallback() {
    document.addEventListener('click', (event) => {
      const link = event.target.closest?.('.write-me-button');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (!href.startsWith('mailto:')) return;
      event.preventDefault();
      clearTimeout(emailFallbackTimer);
      let handedOff = false;
      const markHandedOff = () => {
        handedOff = true;
        clearTimeout(emailFallbackTimer);
        window.removeEventListener('blur', markHandedOff);
        document.removeEventListener('visibilitychange', onVisibility);
      };
      const onVisibility = () => { if (document.hidden) markHandedOff(); };
      window.addEventListener('blur', markHandedOff, { once: true });
      document.addEventListener('visibilitychange', onVisibility);
      window.location.href = href;
      emailFallbackTimer = window.setTimeout(() => {
        window.removeEventListener('blur', markHandedOff);
        document.removeEventListener('visibilitychange', onVisibility);
        if (!handedOff && !document.hidden) openEmailFallback(link);
      }, 900);
    });

    if (emailFallbackClose) emailFallbackClose.addEventListener('click', closeEmailFallback);
    emailFallback?.addEventListener('click', (event) => {
      if (event.target === emailFallback) closeEmailFallback();
      const button = event.target.closest?.('[data-copy-target]');
      if (button) copyFallbackField(button.dataset.copyTarget, button);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && emailFallback && !emailFallback.hidden) closeEmailFallback();
    });
  }

  async function boot() {
    clearFatal();
    try {
      if (runtime.standaloneMode) document.body.classList.add('is-standalone');
      if (!runtime.standaloneMode) bindEmailFallback();

      runtime.data = await window.IndexCatalogues.load();
      // The isolated owner-review page deliberately supplies its own candidate catalogue.
      if (window.IndexEditorial) runtime.editorial = await window.IndexEditorial.load(runtime.data.tools);

      const tools = Array.isArray(runtime.data.tools) ? runtime.data.tools : [];
      if (!tools.length) throw new Error('No tools are defined in data/tools.json.');

      const requested = getRequestedSlug();
      const selected = tools.find((tool) => tool.slug === requested) || tools[0];

      if (!runtime.standaloneMode) {
        els.category.addEventListener('change',()=>{const first=tools.find(t=>t.toolType===els.category.value);if(first)setRequestedSlug(first.slug);});
        els.fxHistory.addEventListener('click',()=>runtime.fxRenderer?.resetHistory());
        if (requested !== selected.slug) {
          const url = new URL(window.location.href);
          url.searchParams.set('tool', selected.slug);
          window.history.replaceState({}, '', url);
        }
        els.reset.addEventListener('click', resetState);
      }

      els.frame.addEventListener('load', handleFrameLoaded);
      runtime.resizeObserver = new ResizeObserver(() => resizeTool());
      runtime.resizeObserver.observe(activeStage());

      window.addEventListener('popstate', () => {
        if (runtime.standaloneMode) return;
        const slug = getRequestedSlug();
        const tool = tools.find((item) => item.slug === slug) || tools[0];
        loadTool(tool);
      });

      loadTool(selected);
    } catch (error) {
      setFatal(`INDEX HTML could not start: ${error.message}`);
    }
  }

  window.addEventListener('beforeunload',()=>{stopRenderLoop();disposeFX();});
  boot();
})();

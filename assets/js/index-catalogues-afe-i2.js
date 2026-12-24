/* The public catalogue can advance independently of the benchmark reference. */
(() => {
  'use strict';
  const id = 'IDX-004';
  const previous = 'cellular-field/Cellular_Field-v1.5.html';
  const previousHash = 'bd0e52e384df1edd2a266be4cde15367170a00322fcaee92187aa7b0e4157da1';
  const file = 'cellular-field/Cellular_Field-v1.6.html';
  const version = 'v1.6';
  const sha256 = '5e35dbf7860954c60ab357a894ae38e3301d793009a26acfa65617b256f6eab3';
  async function read(path) {
    const response = await fetch(path, {cache:'no-store'});
    if (!response.ok) throw Error(path + ' HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data.tools)) throw Error(path + ' missing tools[]');
    return data;
  }
  async function generators() {
    const data = await read('data/tools.json');
    const matches = data.tools.filter(t => t.toolId === id);
    if (matches.length !== 1 || matches[0].version !== 'v1.5' || matches[0].file !== previous)
      throw Error('Unexpected reference revision for ' + id);
    return {...data, tools:data.tools.map(t => t.toolId === id ? {...t, version, file} : t)};
  }
  // Reuse reviewed wording only for the exact predecessor and unchanged controls.
  // Any mismatch stays visible to the normal editorial fallback.
  function editorial(tools, overlay, bindings) {
    const t = tools.find(t => t.toolId === id);
    const b = bindings.tools.find(b => b.toolId === id);
    const o = overlay.tools.find(o => o.toolId === id);
    if (t?.file !== file || t.version !== version || b?.file !== previous ||
        b.version !== 'v1.5' || b.sha256 !== previousHash ||
        o?.version !== 'v1.5' || o.fileSha256 !== previousHash) return [overlay, bindings];
    return [
      {...overlay, tools:overlay.tools.map(x => x === o ? {...x, version, fileSha256:sha256} : x)},
      {...bindings, tools:bindings.tools.map(x => x === b ? {...x, version, file, sha256} : x)}
    ];
  }
  async function load() {
    const [gen, effects] = await Promise.all([generators(), read('data/fx-afe-i2.json')]);
    const tools = [...gen.tools, ...effects.tools];
    for (const field of ['slug','toolId']) {
      if (tools.some(t => !t[field]) || new Set(tools.map(t=>t[field])).size !== tools.length) throw Error('Duplicate/missing catalogue '+field);
    }
    return {...gen, tools};
  }
  const api = {load, generators, editorial};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.IndexCatalogues = api;
})();

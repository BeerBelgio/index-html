/* Isolated review adapter. Never used by production pages. */
(() => {
  'use strict';
  window.IndexCatalogues = {load: async () => {
    if (!['127.0.0.1','localhost','[::1]'].includes(location.hostname) || !isSecureContext) {
      throw Error('Editorial review is loopback-only. Download the candidate checkout and serve it locally.');
    }
    const read = async file => {
      const res = await fetch('labs/editorial-review/' + file, {cache:'no-store'});
      if (!res.ok) throw Error(file + ' HTTP ' + res.status);
      const data = await res.json();
      if (!Array.isArray(data.tools)) throw Error('Invalid candidate ' + file);
      return data;
    };
    const [g,f] = await Promise.all([read('tools.candidate.json'),read('fx.candidate.json')]);
    const tools = [...g.tools,...f.tools];
    if (g.tools.length !== 20 || f.tools.length !== 38) throw Error('Incomplete review catalogue');
    for (const key of ['toolId','slug']) if (tools.some(t=>!t[key]) || new Set(tools.map(t=>t[key])).size!==58) throw Error('Invalid review identity: '+key);
    return {...g,tools};
  }};
})();

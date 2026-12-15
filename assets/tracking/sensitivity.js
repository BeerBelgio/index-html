/* INDEX AFE-07F. Narrow, anchor-checked adaptation of pinned OpenMosh MIT saliency. */
(function(root){'use strict';
const key='src/lib/tracking/saliency.ts';
const edits=[
 ['const threshold = maxScore * (0.08 + params.sensitivity * 0.32);','const threshold = maxScore * (params.sensitivity <= 1 ? 0.08 + 0.32 * (1 - params.sensitivity) : 0.08 / params.sensitivity);'],
 ['if (lift < 0.04) continue;','if (lift < 0.04 / Math.max(1, params.sensitivity)) continue;'],
 ['if (maxScore < 0.004) {','if (maxScore < 0.004 / Math.max(1, params.sensitivity)) {'],
 ['0.055,','params.count > 16 ? 0.045 : 0.055,'],
 ['(0.155 - params.sensitivity * 0.095)','(0.155 - Math.min(1, params.sensitivity) * 0.095)']
];
function patch(bundle){let src=bundle?.sources?.[key];if(typeof src!=='string')throw Error('Missing pinned saliency source');for(const [a,b] of edits){if(src.split(a).length!==2)throw Error('AFE-07F saliency anchor mismatch: '+a);src=src.replace(a,b);}return {...bundle,sources:{...bundle.sources,[key]:src}};}
root.AFE07Sensitivity={patch,edits};
})(typeof window==='undefined'?globalThis:window);

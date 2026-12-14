#!/usr/bin/env python3
"""Explicit local pin regeneration after owner review; no Git/network actions."""
import hashlib,json
from pathlib import Path
root=Path(__file__).resolve().parents[2]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
base=root/'labs/benchmark'; pin=base/'provenance.json';p=json.loads(pin.read_text());summary=json.loads((root/'performance/summary.json').read_text())
if summary['datasetSha256']!=sha(root/'performance/dataset.json'):raise SystemExit('BLOCKED: regenerate summary first')
legacy=json.loads((root/'labs/global-performance/provenance.json').read_text())
serial=json.loads((root/'labs/serial-fx/provenance.json').read_text())
paths={'data/tools.json','data/fx.json','assets/js/playground-webgl2-lab.js','assets/js/playground-import-preflight.js','assets/js/index-numeric-controls.js','assets/js/index-fx-preview.js','labs/fx-qa-core.js','labs/fx-benchmark-core.js','labs/global-performance/fixture.png'}
paths.update(k for k in legacy['files'] if k.startswith('labs/global-performance/') and not k.endswith('/provenance.json'))
for k in paths-{'data/tools.json','data/fx.json'}:
 if sha(root/k)!=legacy['files'][k]:raise SystemExit('BLOCKED: unreviewed acquisition kernel '+k)
for k,h in serial['files'].items():
 if sha(root/k)!=h:raise SystemExit('BLOCKED: unreviewed serial kernel '+k)
for name in ('data/tools.json','data/fx.json'):
 for t in json.loads((root/name).read_text())['tools']:
  path=Path(t['file']);f=root/path
  if path.is_absolute() or '..' in path.parts or f.is_symlink() or not f.is_file():raise SystemExit('BLOCKED: invalid catalogue path')
  paths.add(t['file'])
current={'schema':'index-current-acquisition/1','baseline':legacy['baseline'],'historicalGlobalPinSha256':sha(root/'labs/global-performance/provenance.json'),'historicalSerialPinSha256':sha(root/'labs/serial-fx/provenance.json'),'files':{k:sha(root/k) for k in sorted(paths)}}
(base/'acquisition.json').write_text(json.dumps(current,indent=2)+'\n')
files={f.relative_to(root).as_posix():sha(f) for f in base.iterdir() if f.is_file() and f.name!='provenance.json'}
if 'variant.json' in [f.name for f in base.iterdir()]:raise SystemExit('BLOCKED: never repin an experiment')
for n in ('performance/README.md','performance/dataset.json','performance/summary.json','performance/current-tools.json'):files[n]=sha(root/n)
p['files']=files;pin.write_text(json.dumps(p,indent=2)+'\n');print('PASS: benchmark provenance regenerated; review diff manually')

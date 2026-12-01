#!/usr/bin/env python3
"""Explicit local pin regeneration after owner review; no Git/network actions."""
import hashlib,json
from pathlib import Path
root=Path(__file__).resolve().parents[2]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
base=root/'labs/benchmark'; pin=base/'provenance.json';p=json.loads(pin.read_text());summary=json.loads((root/'performance/summary.json').read_text())
if summary['datasetSha256']!=sha(root/'performance/dataset.json'):raise SystemExit('BLOCKED: regenerate summary first')
files={f.relative_to(root).as_posix():sha(f) for f in base.iterdir() if f.is_file() and f.name!='provenance.json'}
if 'variant.json' in [f.name for f in base.iterdir()]:raise SystemExit('BLOCKED: never repin an experiment')
for n in ('performance/README.md','performance/dataset.json','performance/summary.json'):files[n]=sha(root/n)
p['files']=files;pin.write_text(json.dumps(p,indent=2)+'\n');print('PASS: benchmark provenance regenerated; review diff manually')

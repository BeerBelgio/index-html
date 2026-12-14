#!/usr/bin/env python3
"""Create a fresh loopback-only experiment from a clean Git checkout."""
import argparse,hashlib,json,os,re,shutil,subprocess,tempfile
from pathlib import Path,PurePosixPath

def sha(b):return hashlib.sha256(b).hexdigest()
def check(x,m):
 if not x:raise ValueError(m)
def read(root,name):
 p=root
 parts=PurePosixPath(name).parts;check(parts and not name.startswith('/') and '..' not in parts,'Unsafe path')
 for k in parts:p=p/k;check(not p.is_symlink(),'Symlink not supported')
 check(p.is_file(),'Missing '+name);return p.read_bytes()
def stage(source,dest,tool_id,variant):
 check(not dest.exists() and not dest.is_symlink() and source!=dest and source not in dest.parents,'Fresh destination outside source required')
 def git(*args):return subprocess.check_output(['git','-C',str(source),*args])
 check(Path(git('rev-parse','--show-toplevel').decode().strip()).resolve()==source,'Use repository root')
 check(not git('status','--porcelain','--untracked-files=no'),'Tracked checkout must be clean')
 names=git('ls-files','-z').decode().rstrip('\x00').split('\x00');check('labs/benchmark/provenance.json' in names and 'labs/benchmark/variant.json' not in names,'Use consolidated benchmark checkout')
 pins=json.loads(read(source,'labs/global-performance/provenance.json'));serial=json.loads(read(source,'labs/serial-fx/provenance.json'));pin=json.loads(read(source,'labs/benchmark/provenance.json'))
 # The retired DES relay is historical provenance, not an experiment dependency.
 # Permit only its exact historical pin, and require it to remain absent.
 relay='.github/workflows/signal-des-growth.yml'
 check(relay not in names and not os.path.lexists(source/relay),'Retired DES relay must remain absent')
 check(pins['files'].get(relay)=='768547c165220ea2ba1ac7325e7aee35ce4ba8cfb49026bb092af75065784f3c','Unexpected historical DES relay pin')
 check(relay not in serial['files'] and relay not in pin['files'],'Unexpected active DES relay pin')
 # Match IndexGlobalProtocol.canonical over the files map (not the JSON file bytes).
 check(sha(json.dumps(pins['files'],sort_keys=True,separators=(',',':'),ensure_ascii=False).encode('utf-8'))==serial['globalPinSha256'],'Serial/global provenance mismatch')
 current=json.loads(read(source,'labs/benchmark/acquisition.json'))
 check(current['schema']=='index-current-acquisition/1' and current['baseline']==pins['baseline'],'Current acquisition pin mismatch')
 check(current['historicalGlobalPinSha256']==sha(read(source,'labs/global-performance/provenance.json')) and current['historicalSerialPinSha256']==sha(read(source,'labs/serial-fx/provenance.json')),'Historical provenance mismatch')
 check(pin['files'].get('labs/benchmark/acquisition.json')==sha(read(source,'labs/benchmark/acquisition.json')),'Unpinned current acquisition')
 for manifest in (current['files'],serial['files'],pin['files']):
  for name,digest in manifest.items():check(sha(read(source,name))==digest,'Pin mismatch '+name)
 # Require exact active acquisition dependencies and unchanged historical measurement kernels.
 cats=[json.loads(read(source,cat))['tools'] for cat in ('data/tools.json','data/fx.json')]
 kernels={'assets/js/playground-webgl2-lab.js','assets/js/playground-import-preflight.js','assets/js/index-numeric-controls.js','assets/js/index-fx-preview.js','labs/fx-qa-core.js','labs/fx-benchmark-core.js','labs/global-performance/fixture.png'}
 kernels.update(k for k in pins['files'] if k.startswith('labs/global-performance/') and not k.endswith('/provenance.json'))
 expected={'data/tools.json','data/fx.json'}|kernels|{t['file'] for cat in cats for t in cat}
 check(set(current['files'])==expected and all(current['files'][k]==pins['files'][k] for k in kernels),'Unreviewed acquisition dependencies')
 identities=json.loads(read(source,'performance/current-tools.json'))['tools'];expected_ids=[{'id':t['toolId'],'version':t['version'],'sha256':current['files'][t['file']]} for cat in cats for t in cat];check(identities==expected_ids,'Current tool identities mismatch')
 tools=[t for cat in ('data/tools.json','data/fx.json') for t in json.loads(read(source,cat))['tools']];t=next((x for x in tools if x['toolId']==tool_id),None);check(t,'Unknown tool ID');original=t['file'];old=sha(read(source,original));check(old==current['files'][original],'Original revision mismatch')
 if variant is None:b=read(source,original)+b'\n<!-- INDEX Benchmark identity probe: no intended behavior change -->\n'
 else:check(variant.suffix.lower()=='.html' and variant.is_file() and not variant.is_symlink(),'Trusted regular HTML required');b=variant.read_bytes()
 h=sha(b);check(h!=old,'Variant identical to original');version=t['version']
 if tool_id.startswith('openmosh-'):
  m=re.search(r'window\.INDEX_TOOL\s*=\s*(\{[\s\S]*?\n\});',b.decode('utf-8'));check(m,'FX JSON manifest missing');effect=json.loads(m.group(1)).get('effect',{});check(effect.get('moduleId')==tool_id and isinstance(effect.get('moduleVersion'),str) and re.fullmatch(r'[A-Za-z0-9_.-]{1,80}',effect['moduleVersion']),'FX identity/version invalid');version=effect['moduleVersion']
 vfile=str(Path(original).with_name('CB-variant-'+h[:16]+'.html'));check(vfile not in names,'Variant path collision')
 v={'kind':'EXPERIMENTAL_LOCAL_ONLY','toolId':tool_id,'originalFile':original,'originalSha256':old,'variantFile':vfile,'variantSha256':h,'variantVersion':version,'identityProbe':variant is None,'versionNote':'FX manifest version; generator catalogue version is reference only, revision identified by SHA-256'}
 dest.parent.mkdir(parents=True,exist_ok=True);temp=Path(tempfile.mkdtemp(prefix='.index-experiment-',dir=dest.parent))
 try:
  for name in names:
   data=read(source,name);p=temp/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(data)
  check(not git('status','--porcelain','--untracked-files=no'),'Source changed during copy');(temp/vfile).write_bytes(b);(temp/'labs/benchmark/variant.json').write_text(json.dumps(v,indent=2)+'\n');check(not dest.exists(),'Destination appeared');os.rename(temp,dest)
 finally:
  if temp.exists():shutil.rmtree(temp)
 print('PASS: trusted local variant staged, original unchanged. '+h,flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--source',required=True,type=Path);p.add_argument('--dest',required=True,type=Path);p.add_argument('--tool',required=True);c=p.add_mutually_exclusive_group(required=True);c.add_argument('--variant',type=Path);c.add_argument('--identity-probe',action='store_true');p.add_argument('--serve',action='store_true');p.add_argument('--port',type=int,default=8781);a=p.parse_args();dest=a.dest.expanduser().resolve()
 try:
  check(1024<=a.port<=65535 and a.port not in (8771,8773,8775,8779,8783),'Use separate experiment port');stage(a.source.expanduser().resolve(),dest,a.tool,a.variant.expanduser() if a.variant else None)
  if a.serve:
   from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
   from functools import partial
   print(f'Open http://127.0.0.1:{a.port}/labs/benchmark/experiment.html',flush=True)
   with ThreadingHTTPServer(('127.0.0.1',a.port),partial(SimpleHTTPRequestHandler,directory=str(dest))) as http:http.serve_forever()
 except (ValueError,OSError,subprocess.CalledProcessError) as e:raise SystemExit('BLOCKED: '+str(e))

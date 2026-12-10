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
def reverse_bg_html(data):
 new="<script src=\"assets/js/playground-background.js?v=bg001\"></script>\n<script src=\"assets/js/playground.js?v=bg001\"></script>".encode('utf-8');old="<script src=\"assets/js/playground.js?v=fx-int03\"></script>".encode('utf-8')
 check(data.count(new)==1,'Unexpected BG delta (reverse_bg_html)')
 data=data.replace(new,old,1)
 new=" <div class=\"pg-bg-row\"><span class=\"pg-bg-label\">BACKGROUND</span><button type=\"button\" class=\"pg-bg-toggle\" id=\"pg-bg-toggle\" aria-label=\"Background\" aria-pressed=\"false\" aria-expanded=\"false\" aria-controls=\"pg-bg-controls\">OFF</button><div class=\"pg-bg-controls\" id=\"pg-bg-controls\" hidden><label for=\"pg-bg-color\" class=\"pg-micro\">COLOR</label><input id=\"pg-bg-color\" type=\"color\" value=\"#000000\"><output id=\"pg-bg-value\" for=\"pg-bg-color\">#000000</output></div><span class=\"pg-bg-hint\">BASE / OUTSIDE THE 5 LAYERS</span></div>\n <div class=\"pg-layer-grid\" id=\"pg-layers\" aria-label=\"Five independent visual layers\"></div>".encode('utf-8');old=" <div class=\"pg-layer-grid\" id=\"pg-layers\" aria-label=\"Five independent visual layers\"></div>".encode('utf-8')
 check(data.count(new)==1,'Unexpected BG delta (reverse_bg_html)')
 data=data.replace(new,old,1)
 new="<link rel=\"stylesheet\" href=\"assets/css/playground.css?v=fx-int03\">\n<link rel=\"stylesheet\" href=\"assets/css/playground-bg.css?v=bg001\">".encode('utf-8');old="<link rel=\"stylesheet\" href=\"assets/css/playground.css?v=fx-int03\">".encode('utf-8')
 check(data.count(new)==1,'Unexpected BG delta (reverse_bg_html)')
 data=data.replace(new,old,1)
 return data
def reverse_bg_host(data):
 new="gpuLab.render(background.stack(layers),canvasW,canvasH,{running,time:clock,frameId:gpuFrameId});".encode('utf-8');old="gpuLab.render(layers,canvasW,canvasH,{running,time:clock,frameId:gpuFrameId});".encode('utf-8')
 check(data.count(new)==1,'Unexpected BG delta (reverse_bg_host)')
 data=data.replace(new,old,1)
 new="ctx.clearRect(0,0,canvasW,canvasH);\n background.fill(ctx,canvasW,canvasH);\n for(const l of layers)".encode('utf-8');old="ctx.clearRect(0,0,canvasW,canvasH);\n for(const l of layers)".encode('utf-8')
 check(data.count(new)==1,'Unexpected BG delta (reverse_bg_host)')
 data=data.replace(new,old,1)
 new="function placeholder(){const any=background.enabled||visibleReady();".encode('utf-8');old="function placeholder(){const any=visibleReady();".encode('utf-8')
 check(data.count(new)==1,'Unexpected BG delta (reverse_bg_host)')
 data=data.replace(new,old,1)
 new="if(message.startsWith('WebGL2 context restored:')){info(message);log('GPU '+message);if(background.enabled&&!running)paint();}".encode('utf-8');old="if(message.startsWith('WebGL2 context restored:')){info(message);log('GPU '+message);}".encode('utf-8')
 check(data.count(new)==1,'Unexpected BG delta (reverse_bg_host)')
 data=data.replace(new,old,1)
 new="const stagedImports=new Map();\nconst background=window.IndexPlaygroundBackground.create({toggle:$('pg-bg-toggle'),picker:$('pg-bg-color'),controls:$('pg-bg-controls'),output:$('pg-bg-value'),onChange:()=>{dirty=true;placeholder();if(!running||!visibleReady())paint();}});".encode('utf-8');old="const stagedImports=new Map();".encode('utf-8')
 check(data.count(new)==1,'Unexpected BG delta (reverse_bg_host)')
 data=data.replace(new,old,1)
 return data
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
 excluded=('tool.html','assets/js/tool-page.js','index.html','about.html','README.md','CHANGELOG.md','docs/ROADMAP.md',relay)
 for manifest in ({k:v for k,v in pins['files'].items() if k not in excluded},serial['files'],pin['files']):
  for name,digest in manifest.items():
   actual=read(source,name)
   if name=='playground.html' and sha(actual)!=digest and 'labs/benchmark/site-nav.css' in pin['files']:
    # Only the exact navigation-only delta may differ from the historical Playground shell.
    # Restore only the exact live dual-FX entrypoint and stylesheet delta.
    dual_script=b'<script src="assets/js/playground-dual-fx.js?v=dual001"></script>'
    dual_css=b'<link rel="stylesheet" href="assets/css/playground-dual-fx.css?v=dual001">\n'
    if dual_script in actual or dual_css in actual:
     check(actual.count(dual_script)==1 and actual.count(dual_css)==1,'Unexpected dual-FX shell delta')
     actual=actual.replace(dual_script,b'<script src="assets/js/playground.js?v=bg001"></script>',1).replace(dual_css,b'',1)
    if b'id="pg-bg-toggle"' in actual:actual=reverse_bg_html(actual)
    link=b'<a href="playground.html" aria-current="page">PLAYGROUND</a><a href="labs/benchmark/">BENCHMARK</a>'
    css=b'<link rel="stylesheet" href="labs/benchmark/site-nav.css">\n'
    check(actual.count(link)==1 and actual.count(css)==1,'Unexpected Playground navigation delta')
    restored=actual.replace(link,b'<a href="playground.html" aria-current="page">PLAYGROUND</a>',1).replace(css,b'',1)
    # The platform version is not a creative or acquisition change; reverse only the exact meta delta.
    old_meta=b'name="index-html-build" content="0.22.1"'
    current_meta=re.findall(rb'name="index-html-build" content="[0-9]+\.[0-9]+\.[0-9]+"',restored)
    check(len(current_meta)==1,'Unexpected Playground build metadata')
    restored=restored.replace(current_meta[0],old_meta,1)
    check(sha(restored)==digest,'Pin mismatch '+name)
   elif name=='assets/js/playground.js' and sha(actual)!=digest:
    check(sha(reverse_bg_host(actual))==digest,'Pin mismatch '+name)
   elif name=='assets/js/home-page.js' and sha(actual)!=digest:
    # Reverse only the three exact presentation adapter edits. The acquisition pin is unchanged.
    edits=(
     (b'  let heroPreview = null;\n  let editorial = {view: t => t};',b'  let heroPreview = null;'),
     (b"\x24{escapeHtml(editorial.view(tool).copy?.short || '')}",b"\x24{escapeHtml(tool.copy?.short || '')}"),
     (b'      const data = await window.IndexCatalogues.load();\n      editorial = await window.IndexEditorial.load(data.tools);',b'      const data = await window.IndexCatalogues.load();'),
    )
    restored=actual
    for new,old in edits:
     check(restored.count(new)==1,'Unexpected homepage editorial delta')
     restored=restored.replace(new,old,1)
    check(sha(restored)==digest,'Pin mismatch '+name)
   elif name=='assets/js/download-all.js' and sha(actual)!=digest:
    # Reverse exactly the site-build packaging adapter, not arbitrary executable changes.
    adapter="    // Site build metadata is independent of the byte-pinned reference catalogue.\n    const platformBuild = globalThis.document?.querySelector('meta[name=\"index-html-build\"]')?.content;\n    if (/^\\d+\\.\\d+\\.\\d+$/.test(platformBuild || '')) catalogue.project = {...catalogue.project, releaseBuild: platformBuild};\n"
    adapter=adapter.encode('utf-8');check(actual.count(adapter)==1 and sha(actual.replace(adapter,b'',1))==digest,'Pin mismatch '+name)
   else:check(sha(actual)==digest,'Pin mismatch '+name)
 tools=[t for cat in ('data/tools.json','data/fx.json') for t in json.loads(read(source,cat))['tools']];t=next((x for x in tools if x['toolId']==tool_id),None);check(t,'Unknown tool ID');original=t['file'];old=sha(read(source,original));check(old==pins['files'][original],'Original revision mismatch')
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

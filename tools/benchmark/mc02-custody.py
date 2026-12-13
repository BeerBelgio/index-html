"""Prospective INDEX producer boundary. No network authority or production writes."""
import hashlib, json, os, re, stat, tempfile, fcntl, platform, subprocess, sys, plistlib
from datetime import datetime, timezone
from pathlib import Path
from contextlib import contextmanager
import importlib.util

ADMISSION_SHA='447c01acddb3130ef6c89f49e55bfc380121ca6408f615f75fec213b910587b0'
LIMIT=16*1024*1024
SETTINGS={'durationSeconds':8,'warmupFrames':8,'preset':'defaults'}
BASELINE='1bf0ad598471b7158ef76e836e0aa4dca0464b26'
def require(ok,msg):
    if not ok:raise ValueError(msg)
def sha(raw):return hashlib.sha256(raw).hexdigest()
def canonical(d):return json.dumps(d,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode('utf-8')
def encode(d):return canonical(d)+b'\n'
def pin(d):return sha(encode(d))
def now():return datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00','Z')
def load_module(path,name):
    spec=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def admission(path):
    p=Path(path);require(p.is_file() and not p.is_symlink() and sha(p.read_bytes())==ADMISSION_SHA,'Exact DES admission adapter required')
    return load_module(p,'mc02_index_admission')

def private_dir(path,create=False):
    p=Path(path).absolute()
    require(not p.is_symlink() and p.resolve()==p,'Symlink custody path')
    if create and not p.exists():
        p.mkdir(mode=0o700,parents=False,exist_ok=False);fsync_dir(p.parent)
    s=p.stat();require(stat.S_ISDIR(s.st_mode) and s.st_uid==os.getuid() and stat.S_IMODE(s.st_mode)==0o700,'Private custody directory (0700) required: '+str(p))
    return p

def read_private(path):
    p=Path(path);s=p.lstat();require(stat.S_ISREG(s.st_mode) and s.st_uid==os.getuid() and stat.S_IMODE(s.st_mode)==0o600,'Private regular file (0600) required: '+p.name)
    require(s.st_size<=LIMIT,'Evidence too large');return p.read_bytes()

def fsync_dir(path):
    fd=os.open(path,os.O_RDONLY)
    try:os.fsync(fd)
    finally:os.close(fd)

def immutable(path,raw):
    """Publish complete bytes using a same-directory hard link; replay exact only."""
    p=Path(path);require(type(raw) is bytes and len(raw)<=LIMIT,'Evidence size')
    if p.exists() or p.is_symlink():
        require(read_private(p)==raw,'Immutable evidence conflict: '+p.name);return False
    fd,tmp=tempfile.mkstemp(prefix='.pending-',dir=p.parent)
    try:
        with os.fdopen(fd,'wb') as f:f.write(raw);f.flush();os.fsync(f.fileno())
        try:os.link(tmp,p)
        except FileExistsError:require(read_private(p)==raw,'Immutable evidence conflict: '+p.name);return False
        fsync_dir(p.parent);require(read_private(p)==raw,'Durable readback failed');return True
    finally:os.unlink(tmp)

@contextmanager
def lock(root):
    fd=os.open(root/'.mc02.lock',os.O_CREAT|os.O_RDWR|os.O_NOFOLLOW,0o600)
    try:
        s=os.fstat(fd);require(stat.S_ISREG(s.st_mode) and s.st_uid==os.getuid() and stat.S_IMODE(s.st_mode)==0o600,'Invalid lock')
        fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB);yield
    finally:os.close(fd)

def hash_file(path):
    h=hashlib.sha256()
    with Path(path).open('rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):h.update(chunk)
    return h.hexdigest()

def toolchain(chrome):
    require(platform.system()=='Darwin' and platform.machine() in ('arm64','x86_64'),'Native macOS required')
    translated=subprocess.run(['sysctl','-in','sysctl.proc_translated'],capture_output=True,text=True).stdout.strip()
    require(translated!='1','Rosetta is not a native host')
    app=Path(chrome).resolve();binary=app/'Contents/MacOS/Google Chrome'
    plist=plistlib.loads((app/'Contents/Info.plist').read_bytes())
    # Record real OS/architecture and exact local executable identities. No hostname/serial.
    return {'os':'Darwin','arch':platform.machine(),'os_build':subprocess.check_output(['sw_vers','-buildVersion'],text=True).strip(),'python_version':platform.python_version(),'python_sha256':hash_file(Path(sys.executable).resolve()),'git':subprocess.check_output(['git','--version'],text=True).strip(),'chrome_version':plist['CFBundleShortVersionString'],'chrome_sha256':hash_file(binary),'chrome_framework_sha256':hash_file(app/'Contents/Frameworks/Google Chrome Framework.framework/Versions'/plist['CFBundleShortVersionString']/'Google Chrome Framework')}

def native_id(mandate,ordinal):
    require(type(ordinal) is int and ordinal>=1,'Approved session ordinal required')
    return 'index-'+pin(['index-html','test',mandate,ordinal])

class Ticket:
    def __init__(self,a,raw,expected,proof_root,at):
        require(a.digest(expected) and sha(raw)==expected,'External approval pin mismatch')
        t=a.parse(raw);require(raw==a.encode(t),'Ticket canonical bytes required')
        a.keys(t,'schema epoch epoch_pin registry registry_pin reservation reservation_pin start start_pin ordinal previous prior_native prior_reports runner_files')
        require(t['schema']=='mc02-index-runner-ticket/1','Ticket schema')
        require(t['registry'].get('schema')=='mc02-project-registry/1' and pin(t['registry'])==t['registry_pin'],'Exact registry required')
        e=a.epoch(t['epoch'],t['epoch_pin'],t['registry_pin'],at);r=t['reservation'];s=t['start']
        require(e['adapter']==ADMISSION_SHA,'Epoch adapter mismatch')
        require(r['native']==native_id(r['mandate'],t['ordinal']) and r['previous']==t['previous'] and e['coordinator'] in r['plans'],'Stable logical identity / predecessor / coordinator mismatch')
        for k,fn in [('prior_native',a.ident),('prior_reports',a.digest)]:
            v=t[k];require(type(v) is list and all(fn(x) for x in v) and len(set(v))==len(v),'Invalid prior custody inventory')
        a.reservation(e,t['epoch_pin'],r,t['reservation_pin'],s,t['start_pin'],at,t['prior_native'],t['prior_reports'])
        # External independent evidence is mandatory, including all declared machine legs.
        for digest in [e['initial_inventory'],s['native_start_proof'],*[x['proof'] for x in s['legs'].values()]]:
            require(sha(read_private(Path(proof_root)/digest))==digest,'Missing or changed independent proof')
        require(type(t['runner_files']) is dict and t['runner_files'] and all(a.digest(x) for x in t['runner_files'].values()),'Runner pin inventory')
        self.a=a;self.t=t;self.e=e;self.r=r;self.s=s;self.raw=raw;self.expected=expected
    def recheck(self,at):
        t=self.t;self.a.epoch(self.e,t['epoch_pin'],t['registry_pin'],at);self.a.reservation(self.e,t['epoch_pin'],self.r,t['reservation_pin'],self.s,t['start_pin'],at,t['prior_native'],t['prior_reports'])
    def metadata(self,host):
        return dict(schema='mc02-index-export/1',epoch=self.t['epoch_pin'],reservation=self.t['reservation_pin'],native=self.r['native'],host=host,adapter=self.e['adapter'],source_head=self.r['source']['head'])

def verify_browser(env,host,tc):
    require(env.get('machine')==host,'Declared host label mismatch')
    require(env.get('platform')=='MacIntel' or (tc['arch']=='arm64' and env.get('platform')=='MacARM'),'Browser platform mismatch')
    hints=env.get('hints') or {};arch=hints.get('architecture');require(hints.get('platform')=='macOS' and arch==('arm' if tc['arch']=='arm64' else 'x86') and hints.get('bitness')=='64','Browser architecture mismatch')
    versions={x['brand']:x['version'] for x in hints.get('fullVersionList',[])};require(versions.get('Google Chrome')==tc['chrome_version'],'Browser toolchain mismatch')
    gpu=env.get('gpu') or {};renderer=gpu.get('renderer','');require(renderer and not re.search('swiftshader|llvmpipe|software|basic render',renderer,re.I) and 'WebGL 2' in gpu.get('webglVersion',''),'Native GPU required')

class Leg:
    def __init__(self,ticket,root,host,tc,variant,source_head,verify_artifacts):
        self.t=ticket;self.root=private_dir(root);self.host=host;self.tc=tc;self.variant=variant;self.verify_artifacts=verify_artifacts
        r=ticket.r;require(host in r['plans'] and ticket.e['hosts'][host]=={'os':tc['os'],'arch':tc['arch'],'toolchain':pin(tc)},'Native toolchain/host mismatch')
        require(source_head==r['source']['head'] and variant['originalSha256']==r['original'] and variant['variantSha256']==r['artifact'] and not variant.get('identityProbe'),'Staged artifact/head mismatch')
        self.session=private_dir(self.root/r['native'],True);self.path=private_dir(self.session/host,True)
        immutable(self.session/'ticket.json',ticket.raw)
    def begin(self,q,at):
        t=self.t;t.recheck(at);self.verify_artifacts();t.a.keys(q,'variant plan planSha256 canonicalPlan environment')
        require(q['variant']==self.variant and q['planSha256']==t.r['plans'][self.host] and q['canonicalPlan'].encode()==canonical(q['plan']) and sha(q['canonicalPlan'].encode())==q['planSha256'],'Predeclared native plan mismatch')
        require(type(q['plan']) is list and 0<len(q['plan'])<=10000,'Plan size');verify_browser(q['environment'],self.host,self.tc)
        if (self.path/'report.json').exists():
            raw=read_private(self.path/'report.json');self.verify_report(raw,at)
            term=t.a.parse(read_private(self.path/'terminal.json'));require(term['report']==sha(raw) and read_private(self.path/'SHA256SUMS.txt')==(sha(raw)+'  report.json\n').encode(),'Incomplete terminal custody HOLD')
            return {'mode':'REPLAY','raw':raw.decode('utf-8')}
        require(not (self.path/'interruption.json').exists(),'Excluded leg HOLD')
        require(not (self.path/'begin.json').exists(),'Pending reservation HOLD: no automatic retry')
        require(t.a.utc(at).replace(microsecond=0)>=t.a.utc(t.r['at']),'Whole-second receipt start envelope not yet available')
        require(not any(self.path.iterdir()),'Unexpected custody contents')
        record={'schema':'mc02-index-local-begin/1','ticket':t.expected,'metadata':t.metadata(self.host),'startedAt':at,'variant':self.variant,'plan':q['plan'],'planSha256':q['planSha256'],'environment':q['environment'],'toolchain':self.tc}
        immutable(self.path/'begin.json',encode(record))
        return {'mode':'START','startedAt':at,'metadata':record['metadata']}
    def verify_report(self,raw,at):
        t=self.t;t.recheck(at);self.verify_artifacts();q=t.a.parse(raw);b=t.a.parse(read_private(self.path/'begin.json'))
        require(b['ticket']==t.expected and b['metadata']==t.metadata(self.host) and b['toolchain']==self.tc,'Custody begin mismatch')
        require(q['kind']=='EXPERIMENTAL_LOCAL_ONLY' and q['schemaVersion']==1 and q['baseline']==BASELINE and q['settings']==SETTINGS and q['mc02']==b['metadata'],'Report scope mismatch')
        for k in ('variant','plan','planSha256','environment','startedAt'):require(q[k]==b[k],'Native report binding: '+k)
        require(t.a.utc(t.s['legs'][self.host]['at'])<=t.a.utc(q['startedAt'])<=t.a.utc(q['finishedAt'])<=t.a.utc(at)<t.a.utc(t.e['expires']),'Report chronology')
        require(len(q['results'])==len(q['plan']) and all(all(x.get(k)==v for k,v in j.items()) for j,x in zip(q['plan'],q['results'])),'Report job inventory')
        for x in q['results']:
            if x['status']=='PASS':
                m=x['measurement'];require(m['status']=='PASS' and m['cleanup']=='PASS' and m['input']['cleanup']=='PASS','PASS cleanup mismatch')
                expected=self.variant['variantSha256'] if x['label']=='B' else self.variant['originalSha256']
                if x['job']['family']=='generator':require(m['input']['sha256']==expected,'Measured generator identity mismatch')
                elif x['label']!='Dry':require(m.get('exportSha256')==expected,'Measured FX identity mismatch')
        return q
    def finish(self,raw,at,interrupted=False):
        require(not (self.path/'interruption.json').exists(),'Excluded leg HOLD')
        try:q=self.verify_report(raw,at)
        except Exception:
            if (self.path/'begin.json').exists():immutable(self.path/('rejected-'+sha(raw)+'.json'),raw)
            raise
        # Keep interrupted / inconclusive observations. Never relabel as FAIL.
        try:outcome=self.t.a.row_outcome(q,self.t.r['fail_fast']) if not interrupted else 'HOLD'
        except ValueError:outcome='HOLD'
        term={'schema':'mc02-index-local-terminal/1','report':sha(raw),'outcome':outcome,'production_credits':0}
        immutable(self.path/'report.json',raw);immutable(self.path/'terminal.json',encode(term));immutable(self.path/'SHA256SUMS.txt',(sha(raw)+'  report.json\n').encode())
        return term

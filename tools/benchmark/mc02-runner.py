#!/usr/bin/env python3
"""Opt-in A/B launcher for MC02 isolated candidate. Ordinary stage-experiment.py is unchanged."""
import argparse,sys,os,json,subprocess,threading
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from datetime import timedelta
from importlib.util import spec_from_file_location,module_from_spec
HERE=Path(__file__).resolve().parent

def module(name):
    s=spec_from_file_location(name,HERE/(name+'.py'));m=module_from_spec(s);s.loader.exec_module(m);return m
C=module('mc02-custody');O=module('mc02-overlay')
PINNED_FILES=('tools/benchmark/stage-experiment.py','labs/benchmark/experiment.js','labs/benchmark/experiment.html','labs/benchmark/controller.js','tools/benchmark/import-owner.cjs','labs/benchmark/provenance.json','tools/benchmark/mc02-runner.py','tools/benchmark/mc02-custody.py','tools/benchmark/mc02-overlay.py')

def checkout(source,t):
    source=source.resolve()
    def git(*args):return subprocess.check_output(['git','-C',str(source),*args],text=True).strip()
    C.require(Path(git('rev-parse','--show-toplevel')).resolve()==source and not git('status','--porcelain','--untracked-files=no'),'Clean exact checkout required')
    head=git('rev-parse','HEAD');C.require(head==t.r['source']['head'],'Tested checkout mismatch')
    C.require(set(t.t['runner_files'])==set(PINNED_FILES),'Complete runner pins required')
    for p,h in t.t['runner_files'].items():C.require(C.sha((source/p).read_bytes())==h,'Runner pin mismatch '+p)
    C.require(HERE==source/'tools/benchmark','Execute runner from approved checkout')
    return head

def load(a):
    root=C.private_dir(a.custody);proofs=C.private_dir(a.proofs)
    C.private_dir(a.ticket.absolute().parent)
    t=C.Ticket(C.admission(a.admission),C.read_private(a.ticket),a.ticket_pin,proofs,C.now())
    return root,proofs,t

def stored_artifacts(root,t):
    session=C.private_dir(root/t.r['native'],True)
    def verify():
        for name,key in [('original.html','original'),('artifact.html','artifact')]:C.require(C.sha(C.read_private(session/name))==t.r[key],'Retained artifact mismatch '+name)
    return session,verify

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,leg,port,**kw):self.leg=leg;self.port=port;super().__init__(*args,**kw)
    def log_message(self,*args):pass # no ticket or report material in logs
    def list_directory(self,path):self.send_error(403);return None
    def end_headers(self):self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');super().end_headers()
    def valid_host(self):return self.client_address[0]=='127.0.0.1' and self.headers.get('Host')==f'127.0.0.1:{self.port}'
    def do_GET(self):
        if not self.valid_host() or self.path.startswith('/__mc02/'):self.send_error(403);return
        # Integrity fetches still receive byte-pinned originals; navigation must use guarded A/B.
        if self.headers.get('Sec-Fetch-Mode')=='navigate' and self.headers.get('Sec-Fetch-Dest')=='document' and self.path.split('?')[0]!='/labs/benchmark/mc02-experiment.html':self.send_error(403,'Use the guarded MC02 A/B page');return
        super().do_GET()
    def do_HEAD(self):
        if not self.valid_host() or self.path.startswith('/__mc02/'):self.send_error(403);return
        super().do_HEAD()
    def do_POST(self):
        try:
            C.require(self.valid_host() and self.headers.get('Origin')==f'http://127.0.0.1:{self.port}' and self.headers.get('Sec-Fetch-Site')=='same-origin','Local same-origin request required')
            C.require(self.headers.get('Content-Type')=='application/json' and self.headers.get('Transfer-Encoding') is None,'JSON required')
            n=int(self.headers.get('Content-Length','0'));C.require(0<n<=C.LIMIT,'Invalid request size');raw=self.rfile.read(n);C.require(len(raw)==n,'Incomplete body')
            with self.server.mc02_mutex:
                if self.path=='/__mc02/begin':answer=self.leg.begin(self.leg.t.a.parse(raw),C.now())
                elif self.path in ('/__mc02/finish','/__mc02/interrupt'):answer=self.leg.finish(raw,C.now(),self.path.endswith('/interrupt'))
                else:raise ValueError('Unknown endpoint')
            code=200;out={'ok':True,**answer}
        except Exception as e:code=409;out={'ok':False,'error':str(e)[:200]}
        payload=C.encode(out);self.send_response(code);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload)

def serve(a):
    root,proofs,t=load(a);source=a.source.resolve();dest=a.dest.resolve()
    C.require(all(p!=dest and dest not in p.parents and p not in dest.parents for p in (root,proofs,a.ticket.resolve().parent,a.admission.resolve().parent)),'Keep private inputs and custody outside served tree')
    C.require(a.host in t.r['plans'] and 1024<=a.port<=65535 and a.port not in (8771,8773,8775,8779,8783),'Host/port invalid')
    with C.lock(root):
        head=checkout(source,t);tc=C.toolchain(a.chrome);C.require(t.e['hosts'][a.host]=={'os':tc['os'],'arch':tc['arch'],'toolchain':C.pin(tc)},'Native toolchain pin mismatch')
        C.require(C.sha(a.variant.read_bytes())==t.r['artifact'],'Variant bytes mismatch')
        module('stage-experiment').stage(source,dest,a.tool,a.variant.resolve());C.require(checkout(source,t)==head,'Source changed during stage')
        variant=json.loads((dest/'labs/benchmark/variant.json').read_bytes());C.require(variant['originalSha256']==t.r['original'] and variant['variantSha256']==t.r['artifact'],'Original/variant mismatch')
        overlay=O.install(dest);session,verify_retained=stored_artifacts(root,t)
        immutable=lambda p,b:C.immutable(session/p,b)
        immutable('original.html',(dest/variant['originalFile']).read_bytes());immutable('artifact.html',(dest/variant['variantFile']).read_bytes())
        def verify():
            t.recheck(C.now());verify_retained()
            pins={variant['originalFile']:t.r['original'],variant['variantFile']:t.r['artifact'],**overlay}
            for k,v in pins.items():C.require(C.sha((dest/k).read_bytes())==v,'Staged bytes changed '+k)
        leg=C.Leg(t,root,a.host,tc,variant,head,verify)
        C.immutable(leg.session/'runner-files.json',C.encode(t.t['runner_files']))
        print('NO_CREDIT · open http://127.0.0.1:'+str(a.port)+'/labs/benchmark/mc02-experiment.html',flush=True)
        with ThreadingHTTPServer(('127.0.0.1',a.port),partial(Handler,leg=leg,port=a.port,directory=str(dest))) as http:
            http.mc02_mutex=threading.Lock();http.serve_forever()

def review_doc(a,proofs,t):
    raw=C.read_private(a.review);C.require(C.sha(raw)==a.review_pin,'External independent review pin mismatch');d=t.a.parse(raw);C.require(raw==t.a.encode(d),'Canonical review required');C.require(t.a.digest(d['proof']) and C.sha(C.read_private(proofs/d['proof']))==d['proof'],'Independent review proof bytes missing');return d

def finalize(a):
    root,proofs,t=load(a);C.require(a.host==t.e['coordinator'],'Only declared coordinator can finalize')
    with C.lock(root):
        session,verify=stored_artifacts(root,t);verify()
        C.require(C.read_private(session/'ticket.json')==t.raw,'Shared ticket custody mismatch');raws={}
        for host in sorted(t.r['plans']):
            path=C.private_dir(session/host);b=t.a.parse(C.read_private(path/'begin.json'));tc=b['toolchain'];C.require(not (path/'interruption.json').exists(),'Interrupted leg HOLD')
            leg=C.Leg(t,root,host,tc,b['variant'],t.r['source']['head'],verify)
            raw=C.read_private(path/'report.json');q=leg.verify_report(raw,C.now());verify_browser=C.verify_browser;verify_browser(q['environment'],host,tc)
            C.require(C.sha(C.canonical(q['plan']))==t.r['plans'][host],'Plan digest mismatch');outcome=t.a.row_outcome(q,t.r['fail_fast']);term=t.a.parse(C.read_private(path/'terminal.json'));C.require(term=={'schema':'mc02-index-local-terminal/1','report':C.sha(raw),'outcome':outcome,'production_credits':0},'Terminal evidence mismatch')
            C.require(C.read_private(path/'SHA256SUMS.txt')==(C.sha(raw)+'  report.json\n').encode(),'Raw manifest mismatch');raws[host]=raw
        x=t.t;at=C.now();evidence=t.a.material(t.e,x['epoch_pin'],t.r,x['reservation_pin'],t.s,x['start_pin'],raws,at,prior_native=x['prior_native'],prior_reports=x['prior_reports']);evp=t.a.pin(evidence)
        C.immutable(session/'evidence.json',t.a.encode(evidence))
        if a.command=='prepare-review':
            print(json.dumps({'status':'REVIEW_REQUIRED','evidence':evp,'outcome':evidence['outcome'],'production_credits':0},indent=2));return
        review=review_doc(a,proofs,t)
        # Receipt uses exact whole-second envelope. No timestamp is created from a historical report.
        begin=min(t.a.utc(y['started_at']) for y in evidence['legs']);end=max(t.a.utc(y['completed_at']) for y in evidence['legs']);end=end.replace(microsecond=0)+(timedelta(seconds=1) if end.microsecond else timedelta())
        receipt=dict(schema='mc02-local-receipt/1',project='index-html',kind='test',native=t.r['native'],epoch=x['epoch_pin'],mandate=t.r['mandate'],role=t.e['role'],source=t.r['source'],artifact=t.r['artifact'],evidence=evp,before=None,started_at=begin.replace(microsecond=0).isoformat().replace('+00:00','Z'),completed_at=end.isoformat().replace('+00:00','Z'),outcome=evidence['outcome'],environment=t.e['hosts'][t.e['coordinator']])
        evidence,result=t.a.validate_session(t.e,x['epoch_pin'],x['registry_pin'],t.r,x['reservation_pin'],t.s,x['start_pin'],raws,review,a.review_pin,receipt,t.a.pin(receipt),at,expected_previous=x['previous'],prior_native=x['prior_native'],prior_reports=x['prior_reports'])
        # DataBrag owns event sequence, qualifier, anchor and reconcile. No local parallel ledger.
        for name,doc in [('evidence.json',evidence),('review.json',review),('receipt.json',receipt),('admission.json',result)]:C.immutable(session/name,t.a.encode(doc))
        print(json.dumps(result,indent=2))

def close_interruption(a):
    root,proofs,t=load(a);C.require(a.host==t.e['coordinator'],'Only coordinator can close interruption')
    with C.lock(root):
        session=C.private_dir(root/t.r['native']);C.require(C.read_private(session/'ticket.json')==t.raw,'Ticket mismatch');d=review_doc(a,proofs,t)
        t.a.keys(d,'schema epoch reservation native host authority verifier at proof verdict')
        C.require(d['schema']=='mc02-index-interruption-review/1' and d['epoch']==t.t['epoch_pin'] and d['reservation']==t.t['reservation_pin'] and d['native']==t.r['native'] and d['authority']==t.e['authority'] and d['verifier']==t.e['verifier'] and d['verdict']=='EXCLUDED' and d['host'] in t.r['plans'],'Independent interruption review binding')
        path=C.private_dir(session/d['host']);b=t.a.parse(C.read_private(path/'begin.json'));C.require(t.a.utc(b['startedAt'])<=t.a.utc(d['at'])<=t.a.utc(C.now()),'Interruption chronology')
        C.require(not (session/'receipt.json').exists(),'Concluded session cannot be relabelled');C.immutable(path/'interruption.json',t.a.encode(d));print('EXCLUDED / NO_CREDIT; preserve pending reservation and forward reviewed closure to DataBrag')

def recover_leg(a):
    root,proofs,t=load(a);C.require(a.host==t.e['coordinator'],'Only coordinator can review recovery')
    with C.lock(root):
        session,verify=stored_artifacts(root,t);verify();C.require(C.read_private(session/'ticket.json')==t.raw,'Ticket mismatch')
        d=review_doc(a,proofs,t);t.a.keys(d,'schema epoch reservation native host authority verifier at proof verdict report')
        C.require(d['schema']=='mc02-index-recovery-review/1' and d['epoch']==t.t['epoch_pin'] and d['reservation']==t.t['reservation_pin'] and d['native']==t.r['native'] and d['authority']==t.e['authority'] and d['verifier']==t.e['verifier'] and d['verdict']=='RECOVER_ORIGINAL' and d['host'] in t.r['plans'],'Independent recovery review binding')
        path=C.private_dir(session/d['host']);C.require(not (path/'interruption.json').exists(),'Excluded leg cannot recover');b=t.a.parse(C.read_private(path/'begin.json'));raw=C.read_private(path/'report.json')
        C.require(C.sha(raw)==d['report'],'Recovery original raw mismatch');leg=C.Leg(t,root,d['host'],b['toolchain'],b['variant'],t.r['source']['head'],verify)
        q=leg.verify_report(raw,C.now());C.require(t.a.utc(q['finishedAt'])<=t.a.utc(d['at'])<=t.a.utc(C.now()),'Recovery chronology');t.a.row_outcome(q,t.r['fail_fast'])
        C.immutable(path/'recovery-review.json',t.a.encode(d));print(json.dumps(leg.finish(raw,C.now()),indent=2))

def cli():
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='command',required=True)
    i=sub.add_parser('inspect-toolchain');i.add_argument('--chrome',type=Path,default=Path('/Applications/Google Chrome.app'))
    for cmd in ('serve','prepare-review','finalize','close-interruption','recover-leg'):
        x=sub.add_parser(cmd)
        for name in ('custody','ticket','proofs','admission'):x.add_argument('--'+name,required=True,type=Path)
        for name in ('ticket-pin','host'):x.add_argument('--'+name,required=True)
        if cmd=='serve':
            for name in ('source','dest','variant'):x.add_argument('--'+name,required=True,type=Path)
            x.add_argument('--tool',required=True);x.add_argument('--port',type=int,required=True);x.add_argument('--chrome',type=Path,default=Path('/Applications/Google Chrome.app'))
        elif cmd!='prepare-review':x.add_argument('--review',type=Path,required=True);x.add_argument('--review-pin',required=True)
    a=p.parse_args()
    if a.command=='inspect-toolchain':
        tc=C.toolchain(a.chrome);print(json.dumps({'toolchain':tc,'pin':C.pin(tc)},indent=2));return
    {'serve':serve,'prepare-review':finalize,'finalize':finalize,'close-interruption':close_interruption,'recover-leg':recover_leg}[a.command](a)
if __name__=='__main__':
    try:cli()
    except KeyboardInterrupt:print('Stopped; immutable custody preserved.',file=sys.stderr)
    except Exception as e:raise SystemExit('BLOCKED / NO_CREDIT: '+str(e))

"""Synthetic only. Never opens a real benchmark or issues authority. Run with supplied exact admission adapter."""
import argparse,tempfile,copy,unittest,os,json,subprocess
from pathlib import Path
from importlib.util import spec_from_file_location,module_from_spec
HERE=Path(__file__).resolve().parent
spec=spec_from_file_location('runner',HERE/'mc02-runner.py');R=module_from_spec(spec);spec.loader.exec_module(R);C=R.C
A=None
T0='2026-12-13T10:00:00Z';T1='2026-12-13T10:00:01.000Z';T2='2026-12-13T10:00:02.000Z';T3='2026-12-13T10:00:03.000Z';T4='2026-12-13T10:00:04.000Z';LATE='2026-12-14T00:00:00Z'
D=lambda x:C.sha(('SYNTHETIC ONLY '+x).encode())

class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);self.proofs=C.private_dir(self.root/'proofs',True);self.custody=C.private_dir(self.root/'custody',True)
        self.tc={h:{'os':'Darwin','arch':arch,'chrome_version':'158.0.0.0','synthetic':'NOT REAL NATIVE EVIDENCE'} for h,arch in [('intel','x86_64'),('m5','arm64')]}
        self.hosts={h:{'os':v['os'],'arch':v['arch'],'toolchain':C.pin(v)} for h,v in self.tc.items()}
        self.plan=[{'round':1,'label':'A','job':{'family':'generator','id':'synthetic'}},{'round':1,'label':'B','job':{'family':'generator','id':'synthetic'}}]
        self.ph=C.sha(C.canonical(self.plan));self.registry={'schema':'mc02-project-registry/1','synthetic':True};reg=C.pin(self.registry)
        self.e={'schema':'mc02-index-epoch-approval/1','scope':'ISOLATED_ONLY','owner':A.OWNER,'project':A.PROJECT,'kind':'test','producer':A.PRODUCER,'seal':A.SEAL,'archive':A.ARCHIVE,'registry':reg,'adapter':C.ADMISSION_SHA,'authority':D('authority'),'challenge':D('challenge'),'approved_at':'2026-12-13T09:00:00Z','start':'2026-12-13T09:30:00Z','expires':'2026-12-13T12:00:00Z','initial_inventory':self.proof('inventory'),'hosts':self.hosts,'coordinator':'intel','role':'OWNER','verifier':D('verifier')}
        self.ep=C.pin(self.e);self.r={'schema':'mc02-index-session-reservation/1','epoch':self.ep,'native':C.native_id(D('mandate'),1),'mandate':D('mandate'),'source':{'repository':A.REPO,'head':'a'*40},'original':D('original'),'artifact':D('artifact'),'plans':{h:self.ph for h in self.hosts},'fail_fast':True,'at':T0,'previous':None,'nonce':D('nonce')};self.rp=C.pin(self.r)
        self.s={'schema':'mc02-index-native-start/1','epoch':self.ep,'reservation':self.rp,'authority':self.e['authority'],'verifier':self.e['verifier'],'at':T0,'native_start_proof':self.proof('start'),'initial_inventory':self.e['initial_inventory'],'legs':{h:{'at':T0,'proof':self.proof(h)} for h in self.hosts}}
        self.doc={'schema':'mc02-index-runner-ticket/1','epoch':self.e,'epoch_pin':self.ep,'registry':self.registry,'registry_pin':reg,'reservation':self.r,'reservation_pin':self.rp,'start':self.s,'start_pin':C.pin(self.s),'ordinal':1,'previous':None,'prior_native':[],'prior_reports':[],'runner_files':{'synthetic':D('runner')}}
        self.t=self.ticket();self.v={'originalSha256':self.r['original'],'variantSha256':self.r['artifact'],'identityProbe':False,'toolId':'SYNTHETIC'}
    def tearDown(self):self.tmp.cleanup()
    def proof(self,x):
        b=('SYNTHETIC ONLY '+x).encode();h=C.sha(b);C.immutable(self.proofs/h,b);return h
    def ticket(self,doc=None,at=T1):
        raw=C.encode(doc or self.doc);return C.Ticket(A,raw,C.sha(raw),self.proofs,at)
    def leg(self,h='intel'):return C.Leg(self.t,self.custody,h,self.tc[h],self.v,'a'*40,lambda:None)
    def request(self,h='intel'):
        return {'variant':self.v,'plan':self.plan,'planSha256':self.ph,'canonicalPlan':C.canonical(self.plan).decode(),'environment':{'machine':h,'platform':'MacIntel','hints':{'architecture':'arm' if h=='m5' else 'x86','bitness':'64','platform':'macOS','fullVersionList':[{'brand':'Google Chrome','version':'158.0.0.0'}]},'gpu':{'renderer':'SYNTHETIC mock GPU','webglVersion':'WebGL 2.0'}}}
    def report(self,h='intel',statuses=('PASS','PASS')):
        q=self.request(h);return {'schemaVersion':1,'kind':'EXPERIMENTAL_LOCAL_ONLY','baseline':C.BASELINE,'variant':self.v,'settings':C.SETTINGS,'environment':q['environment'],'plan':q['plan'],'planSha256':self.ph,'startedAt':T1,'finishedAt':T2,'mc02':self.t.metadata(h),'results':[{**j,'status':s,'measurement':{'status':s,'cleanup':'PASS','input':{'cleanup':'PASS','sha256':self.r['artifact'] if j['label']=='B' else self.r['original']}}} for j,s in zip(self.plan,statuses)]}
    def complete(self,h='intel',statuses=('PASS','PASS')):
        l=self.leg(h);l.begin(self.request(h),T1);raw=C.encode(self.report(h,statuses));return l,raw,l.finish(raw,T3)
    def test_native_stable(self):self.assertEqual(C.native_id(D('mandate'),1),self.r['native']);self.assertNotEqual(C.native_id(D('mandate'),2),self.r['native'])
    def test_external_ticket_pin(self):
        with self.assertRaises(ValueError):C.Ticket(A,self.t.raw,'0'*64,self.proofs,T1)
    def test_prior_identity(self):
        d=copy.deepcopy(self.doc);d['prior_native']=[self.r['native']]
        with self.assertRaises(ValueError):self.ticket(d)
    def test_prior_previous(self):
        d=copy.deepcopy(self.doc);d['previous']=D('other')
        with self.assertRaises(ValueError):self.ticket(d)
    def test_stale_epoch(self):
        with self.assertRaises(ValueError):self.ticket(at=LATE)
    def test_missing_proof(self):
        (self.proofs/self.s['legs']['m5']['proof']).unlink()
        with self.assertRaises(OSError):self.ticket()
    def test_wrong_host_toolchain(self):
        with self.assertRaises(ValueError):C.Leg(self.t,self.custody,'intel',self.tc['m5'],self.v,'a'*40,lambda:None)
    def test_wrong_head(self):
        with self.assertRaises(ValueError):C.Leg(self.t,self.custody,'intel',self.tc['intel'],self.v,'b'*40,lambda:None)
    def test_wrong_plan(self):
        l=self.leg();q=self.request();q['planSha256']=D('other')
        with self.assertRaises(ValueError):l.begin(q,T1)
        self.assertFalse((l.path/'begin.json').exists())
    def test_wrong_canonical_plan(self):
        l=self.leg();q=self.request();q['canonicalPlan']='[]'
        with self.assertRaises(ValueError):l.begin(q,T1)
    def test_wrong_browser(self):
        l=self.leg();q=self.request();q['environment']['gpu']['renderer']='SwiftShader'
        with self.assertRaises(ValueError):l.begin(q,T1)
    def test_pending_no_retry(self):
        l=self.leg();self.assertEqual(l.begin(self.request(),T1)['mode'],'START')
        with self.assertRaises(ValueError):l.begin(self.request(),T2)
    def test_immutable_replay(self):
        l,raw,term=self.complete();self.assertEqual(term['outcome'],'PASS');self.assertEqual(l.begin(self.request(),T3)['raw'].encode(),raw);self.assertEqual(l.finish(raw,T3),term)
    def test_conflict_no_overwrite(self):
        l,raw,_=self.complete();q=self.report();q['results'][0]['measurement']['other']=1
        with self.assertRaises(ValueError):l.finish(C.encode(q),T3)
        self.assertEqual(C.read_private(l.path/'report.json'),raw)
    def test_missing_terminal_hold(self):
        l,raw,_=self.complete();(l.path/'terminal.json').unlink()
        with self.assertRaises(OSError):l.begin(self.request(),T3)
    def test_legacy_report_rejected(self):
        l=self.leg();l.begin(self.request(),T1);q=self.report();del q['mc02']
        with self.assertRaises(KeyError):l.finish(C.encode(q),T3)
        self.assertFalse((l.path/'report.json').exists());self.assertTrue(any(l.path.glob('rejected-*')))
    def test_wrong_artifact_rejected(self):
        l=self.leg();l.begin(self.request(),T1);q=self.report();q['results'][1]['measurement']['input']['sha256']=D('fake')
        with self.assertRaises(ValueError):l.finish(C.encode(q),T3)
    def test_interruption_not_fail(self):
        l,raw,t=self.complete(statuses=('STOPPED','NOT_RUN'));self.assertEqual(t['outcome'],'HOLD')
    def test_fail_fast(self):
        l,raw,t=self.complete(statuses=('FAIL','NOT_RUN'));self.assertEqual(t['outcome'],'FAIL')
    def test_fail_fast_not_approved(self):
        with self.assertRaises(ValueError):A.row_outcome(self.report(statuses=('FAIL','NOT_RUN')),False)
    def test_missing_leg(self):
        _,raw,_=self.complete();x=self.t.t
        with self.assertRaises(ValueError):A.material(self.e,self.ep,self.r,self.rp,self.s,x['start_pin'],{'intel':raw},T4)
    def test_two_hosts_one_receipt(self):
        _,raw1,_=self.complete();_,raw2,_=self.complete('m5',('FAIL','NOT_RUN'));raws={'intel':raw1,'m5':raw2};x=self.t.t
        ev=A.material(self.e,self.ep,self.r,self.rp,self.s,x['start_pin'],raws,T4);self.assertEqual(ev['outcome'],'FAIL');self.assertEqual(len(ev['legs']),2)
        review={'schema':'mc02-index-independent-review/1','epoch':self.ep,'reservation':self.rp,'evidence':A.pin(ev),'authority':self.e['authority'],'verifier':self.e['verifier'],'native':self.r['native'],'verdict':'VERIFIED','outcome':'FAIL','at':T3,'proof':D('synthetic review')}
        receipt={'schema':'mc02-local-receipt/1','project':A.PROJECT,'kind':'test','native':self.r['native'],'epoch':self.ep,'mandate':self.r['mandate'],'role':self.e['role'],'source':self.r['source'],'artifact':self.r['artifact'],'evidence':A.pin(ev),'before':None,'started_at':'2026-12-13T10:00:01Z','completed_at':'2026-12-13T10:00:02Z','outcome':'FAIL','environment':self.hosts['intel']}
        evidence,result=A.validate_session(self.e,self.ep,self.doc['registry_pin'],self.r,self.rp,self.s,x['start_pin'],raws,review,A.pin(review),receipt,A.pin(receipt),T4,expected_previous=None,prior_native=[],prior_reports=[]);self.assertEqual(evidence,ev);self.assertEqual(result['production_credits'],0)
        with self.assertRaises(ValueError):A.validate_session(self.e,self.ep,self.doc['registry_pin'],self.r,self.rp,self.s,x['start_pin'],raws,review,A.pin(review),receipt,A.pin(receipt),T4,expected_previous=None,prior_native=[],prior_reports=[C.sha(raw1)])
    def test_permissions(self):
        l,raw,_=self.complete();self.assertEqual(l.path.stat().st_mode&0o777,0o700);self.assertEqual((l.path/'report.json').stat().st_mode&0o777,0o600);os.chmod(l.path/'report.json',0o644)
        with self.assertRaises(ValueError):C.read_private(l.path/'report.json')
    def test_lock(self):
        with C.lock(self.custody):
            with self.assertRaises(BlockingIOError):
                with C.lock(self.custody):pass
    def cli_context(self):
        from types import SimpleNamespace
        from unittest.mock import patch
        session=C.private_dir(self.custody/self.r['native'],True)
        for n,b in [('original.html',b'SYNTHETIC ONLY original'),('artifact.html',b'SYNTHETIC ONLY artifact')]:C.immutable(session/n,b)
        C.immutable(session/'ticket.json',self.t.raw)
        a=SimpleNamespace(host='intel',command='prepare-review')
        return a,session,patch.object(R,'load',return_value=(self.custody,self.proofs,self.t)),patch.object(C,'now',return_value=T4)
    def test_cli_prepare_and_finalize(self):
        from contextlib import redirect_stdout
        import io
        self.complete();self.complete('m5');a,session,p1,p2=self.cli_context()
        with p1,p2,redirect_stdout(io.StringIO()):
            R.finalize(a);ev=A.parse(C.read_private(session/'evidence.json'));self.assertFalse((session/'receipt.json').exists())
            review={'schema':'mc02-index-independent-review/1','epoch':self.ep,'reservation':self.rp,'evidence':A.pin(ev),'authority':self.e['authority'],'verifier':self.e['verifier'],'native':self.r['native'],'verdict':'VERIFIED','outcome':'PASS','at':T3,'proof':self.proof('review')}
            a.review=self.root/'review.json';C.immutable(a.review,C.encode(review));a.review_pin=C.pin(review);a.command='finalize';R.finalize(a);raw=C.read_private(session/'receipt.json');R.finalize(a);self.assertEqual(raw,C.read_private(session/'receipt.json'));self.assertEqual(A.parse(C.read_private(session/'admission.json'))['production_credits'],0)
    def test_http_guard_and_durable_finish(self):
        import threading,http.client
        from functools import partial
        from unittest.mock import patch
        from http.server import ThreadingHTTPServer
        leg=self.leg();server=ThreadingHTTPServer(('127.0.0.1',0),partial(R.Handler,leg=leg,port=0,directory=str(self.root)));port=server.server_port
        # Handler's port is captured only when instantiated.
        server.RequestHandlerClass=partial(R.Handler,leg=leg,port=port,directory=str(self.root));server.mc02_mutex=threading.Lock();thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        def post(path,body,origin):
            conn=http.client.HTTPConnection('127.0.0.1',port,timeout=3);conn.request('POST',path,body,{'Content-Type':'application/json','Origin':origin,'Sec-Fetch-Site':'same-origin'});r=conn.getresponse();data=r.read();conn.close();return r.status,A.parse(data)
        try:
            with patch.object(C,'now',return_value=T1):
                self.assertEqual(post('/__mc02/begin',C.encode(self.request()),'https://invalid.example')[0],409);self.assertFalse((leg.path/'begin.json').exists())
                code,reply=post('/__mc02/begin',C.encode(self.request()),f'http://127.0.0.1:{port}');self.assertEqual(code,200);self.assertEqual(reply['mode'],'START');self.assertTrue((leg.path/'begin.json').exists())
            with patch.object(C,'now',return_value=T3):
                raw=C.encode(self.report());self.assertEqual(post('/__mc02/finish',raw,f'http://127.0.0.1:{port}')[1]['outcome'],'PASS');self.assertEqual(C.read_private(leg.path/'report.json'),raw)
        finally:server.shutdown();server.server_close();thread.join()
    def test_overlay_pin_and_markers(self):
        # When invoked from the exact checkout, verify overlay against original bytes.
        root=HERE.parent.parent;lab=root/'labs/benchmark'
        self.assertTrue((lab/'experiment.js').exists(),'Exact checkout fixture required')
        dest=self.root/'fixture';out=dest/'labs/benchmark';out.mkdir(parents=True)
        for n in ('experiment.js','experiment.html','provenance.json'):(out/n).write_bytes((lab/n).read_bytes())
        originals={n:(out/n).read_bytes() for n in ('experiment.js','experiment.html','provenance.json')};pins=R.O.install(dest)
        self.assertTrue(all((out/n).read_bytes()==b for n,b in originals.items()));js=(out/'mc02-experiment.js').read_text();self.assertLess(js.index("mc02Post('begin'"),js.index('await R.run('));self.assertIn("mc02Post('finish',rawReport)",js)
        self.assertEqual(len(pins),2)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--admission',type=Path,required=True);a=p.parse_args();A=C.admission(a.admission);unittest.main(argv=[__file__],verbosity=2)

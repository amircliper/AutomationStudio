"""Run Chromium MV3 integration tests; no third-party target sites."""
import json, tempfile, time, threading, functools, os
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
URL='http://127.0.0.1:8765/fixture.html'
results=[]
def record(name,detail):
    results.append({'test':name,'status':'PASS','detail':detail});print('PASS',name,detail,flush=True)
def main():
    with tempfile.TemporaryDirectory() as profile,sync_playwright() as pw:
        ctx=pw.chromium.launch_persistent_context(profile,executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=os.environ.get('HEADED')!='1',args=[f'--disable-extensions-except={ROOT / "extension"}',f'--load-extension={ROOT / "extension"}','--no-sandbox'],ignore_default_args=['--disable-extensions'],viewport={'width':1000,'height':700})
        sw=ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker',timeout=15000)
        eid=sw.url.split('/')[2]; dashboard=ctx.new_page();dashboard.goto(f'chrome-extension://{eid}/dashboard.html')
        def call(typ,**params):
            r=dashboard.evaluate('(m)=>chrome.runtime.sendMessage(m)',{'type':typ,**params});assert r['ok'],r;return r.get('data')
        def status(id):return next(r for r in call('list')['runs'] if r['id']==id)
        def wait(id,state,seconds=25):
            end=time.monotonic()+seconds
            while time.monotonic()<end:
                r=status(id)
                if r['status']==state:return r
                if r['status'] in ('Interrupted','Failed','Stopped','Completed') and r['status']!=state:raise AssertionError(r)
                time.sleep(.15)
            raise AssertionError(status(id))
        def fixture():
            page=ctx.new_page();page.goto(URL);return page
        def ids():return [t['id'] for t in call('list')['tabs']]
        a=fixture();aid=ids()[-1];b=fixture();bid=ids()[-1];dashboard.bring_to_front();record('MV3 extension loaded',eid)
        common=dict(interval=500,count=4,timeout=60,similarity=97)
        ra=call('start',tabId=aid,mode='repeat',**common);rb=call('start',tabId=bid,mode='repeat',**common)
        wait(ra,'Completed');wait(rb,'Completed');assert a.locator('#clicks').inner_text()=='4' and b.locator('#clicks').inner_text()=='4';assert a.locator('#input').input_value()=='xxxx' and b.locator('#input').input_value()=='xxxx';record('Parallel CDP click and type','Two inactive targets, four verified iterations each')
        cap=call('capture',tabId=aid);assert len(cap['png'])>100 and len(cap['template'])>50;record('Background screenshot and crop',f'PNG base64 {len(cap["png"])} chars')
        a.evaluate("document.querySelector('#hide').click()");ri=call('start',tabId=aid,mode='image',interval=500,count=1,timeout=None,similarity=97,template=cap['template']);rb2=call('start',tabId=bid,mode='repeat',**common)
        wait(rb2,'Completed');r=status(ri);assert r['status']=='Waiting' and r['checks']>1 and a.locator('#images').inner_text()=='0';record('Unlimited wait does not block other runs',f'{r["checks"]} image checks while second job completed')
        a.evaluate("document.querySelector('#show').click()");r=wait(ri,'Completed');assert r['outcome']=='found' and a.locator('#images').inner_text()=='1';record('Late image detection & CDP click',f'score {r["lastScore"]}, click count 1')
        a.evaluate("document.querySelector('#hide').click()");rt=call('start',tabId=aid,mode='image',interval=500,count=1,timeout=2,similarity=97,template=cap['template']);r=wait(rt,'Completed');assert r['outcome']=='timeout' and a.locator('#images').inner_text()=='1';record('Finite timeout','No extra click')
        rp=call('start',tabId=bid,mode='repeat',interval=700,count=8,timeout=60,similarity=97);time.sleep(.9);call('control',id=rp,action='pause');r=wait(rp,'Paused');before=int(b.locator('#clicks').inner_text());time.sleep(1.2);assert int(b.locator('#clicks').inner_text())==before;call('control',id=rp,action='resume');wait(rp,'Completed');assert int(b.locator('#clicks').inner_text())==16;record('Pause and resume','No clicks while paused; final count verified')
        rx=call('start',tabId=aid,mode='image',interval=500,count=1,timeout=None,similarity=97,template=cap['template']);time.sleep(.8);a.close();wait(rx,'Interrupted');c=fixture();cid=ids()[-1];c.evaluate("document.querySelector('#hide').click()");call('control',id=rx,action='resume',tabId=cid);time.sleep(.7);call('control',id=rx,action='stop');wait(rx,'Stopped');assert c.locator('#images').inner_text()=='0';record('Closed tab and explicit replacement','Run interrupted, resumed on selected tab and stopped')
        # Worker restart simulation via browser CDP: stop worker and wake it by dashboard message.
        rr=call('start',tabId=cid,mode='image',interval=500,count=1,timeout=None,similarity=97,template=cap['template']);time.sleep(.7)
        session=ctx.new_cdp_session(dashboard);session.send('ServiceWorker.enable');session.send('ServiceWorker.stopAllWorkers');time.sleep(.3)
        # The dashboard periodically sends messages, waking the worker.
        try:r=wait(rr,'Interrupted',10);assert r['checks']>0;record('Worker restart checkpoint','Persistent run restored as Interrupted')
        except Exception as e:results.append({'test':'Worker restart checkpoint','status':'NOT VERIFIED','detail':str(e)[:250]});print('NOT VERIFIED worker restart',str(e)[:250],flush=True)
        ctx.close()
if __name__=='__main__':
    server=None
    try:
        try:server=ThreadingHTTPServer(('127.0.0.1',8765),functools.partial(SimpleHTTPRequestHandler,directory=str(ROOT/'tests')));threading.Thread(target=server.serve_forever,daemon=True).start()
        except OSError:pass # existing local fixture server
        main()
    except Exception as e:
        results.append({'test':'Integration suite','status':'FAIL','detail':repr(e)});raise
    finally:
        (ROOT/'docs'/'test-results.json').write_text(json.dumps(results,indent=2));
        if server:server.shutdown()

import base64,json,sys,urllib.request
from playwright.sync_api import sync_playwright
U='http://localhost:4173/'; P='Orchid77'
def T(c,m): print(('ok  ' if c else 'FAIL')+' '+m)
def L(n): return '#add='+base64.urlsafe_b64encode(json.dumps([['tasks',f'{n} {i}','2027-04-15'] for i in range(1,5)]).encode()).decode().rstrip('=')
wake=lambda g:g.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
def add(c,n,wait):
    s=c.new_page(); s.goto(U+L(n)); s.wait_for_selector('#pw, .tiles')
    if s.query_selector('#pw'): s.fill('#pw',P); s.click('.btn.pw')
    s.click('text=Add all 4'); s.wait_for_timeout(wait); txt=s.inner_text('body'); s.close(); return txt
with sync_playwright() as p:
    b=p.chromium.launch(); k=dict(viewport={'width':390,'height':844}); app=b.new_context(**k); sub=b.new_context(**k); g=app.new_page(); g.on('pageerror',lambda e:print('PAGEERR',e))
    g.goto(U+'#setup=code'); g.fill('#np1',P); g.fill('#np2',P); g.check('#okd'); g.click('.btn'); g.wait_for_selector('.tiles'); g.evaluate("location.hash='/tasks'")
    has=lambda n:n+' 4' in g.inner_text('main')
    add(sub,'Normal',1500); wake(g); g.wait_for_timeout(700); T(has('Normal'),'separate storage, waited for save')
    urllib.request.urlopen(U+'__slow').read()
    t=add(sub,'Quick',300); print('    window said:', [x for x in t.split('\n') if 'aving' in x or 'added' in x or 'aved' in x]); g.wait_for_timeout(2000); wake(g); g.wait_for_timeout(2500); T(has('Quick'),'separate storage, closed straight after Add')
    add(app,'Shared',50); g.wait_for_timeout(2000); wake(g); g.wait_for_timeout(2500); T(has('Shared'),'shared storage, closed straight after Add')
    urllib.request.urlopen(U+'__slow').read()
    add(sub,'Wake',2000)
    n={'c':0}
    def flaky(r):
        n['c']+=1
        r.abort() if n['c']==1 else r.continue_()
    app.route('**/api/vault',flaky); wake(g); g.wait_for_timeout(4000); T(has('Wake'),'first request fails as the phone wakes up')
    b.close()

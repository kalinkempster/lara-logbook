import base64,json
from playwright.sync_api import sync_playwright
U='http://localhost:4173/'; P='Orchid77'
def T(c,m): print(('ok  ' if c else 'FAIL')+' '+m)
enc=lambda o:'#add='+base64.urlsafe_b64encode(json.dumps(o,ensure_ascii=False).encode()).decode().rstrip('=')
R=[['tasks',f'Sample task {i} of 4',d] for i,d in enumerate(['2027-04-15','2027-07-15','2027-10-15','2028-01-15'],1)]
print(enc(R))
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}); g=c.new_page(); g.on('pageerror',lambda e:print('PAGEERR',e)); g.clock.install(time='2026-12-26T20:00:00+11:00')
    g.goto(U+'#setup=code'); g.fill('#np1',P); g.fill('#np2',P); g.check('#okd'); g.click('.btn'); g.wait_for_selector('.tiles')
    g.click('[aria-label=Settings]'); g.click('text=Lock now'); g.wait_for_selector('#pw')
    g.goto('about:blank'); g.goto(U+enc(R)); g.wait_for_selector('#pw'); T('add=' not in g.url,'link cleared from address'); T('Sample task' not in g.content(),'nothing before unlock')
    g.fill('#pw',P); g.click('.btn.pw'); g.wait_for_selector('#sheet[open] .btn'); t=g.inner_text('#sheet'); T(all(x in t for x in['15/04/2027','15/07/2027','15/10/2027','15/01/2028']),'offers four'); g.wait_for_timeout(200); g.screenshot(path='test/link.png')
    g.click('text=Add all 4'); g.wait_for_selector('text=Saved online'); g.click('#sheet .btn'); g.evaluate("location.hash='/tasks'"); g.wait_for_timeout(200); T('4 open' in g.inner_text('main'),'added'); g.screenshot(path='test/link2.png')
    g.evaluate("h=>location.hash=h",enc(R)); g.wait_for_timeout(400); T('Already' in g.inner_text('#sheet'),'no duplicates'); g.click('#sheet .btn')
    g.reload(); g.wait_for_selector('.tiles'); T('4 open' in g.inner_text('.tiles'),'saved')
    for bad in([['log','x','']],[['followup','x','2027-01-01']],[['tasks','x','soon']],[['constructor','x','']],{'a':1}):
        g.evaluate("h=>location.hash=h",enc(bad)); g.wait_for_timeout(200); T('valid' in g.inner_text('#toast') and not g.evaluate("document.querySelector('#sheet').open"),'bad link refused')
    g.clock.set_fixed_time('2027-04-02T09:00:00+11:00'); g.evaluate("location.hash='/tasks'"); g.wait_for_timeout(100); g.evaluate("location.hash='/'"); g.wait_for_timeout(200); r=g.inner_text('main'); T('Sample task 1' in r and 'Sample task 2' not in r,'shows on home in April')
    b.close()

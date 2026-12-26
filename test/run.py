import json,urllib.request
from playwright.sync_api import sync_playwright
U='http://localhost:4173/'; P='Orchid7!'
def T(c,m): print(('ok  ' if c else 'FAIL')+' '+m)
with sync_playwright() as p:
    b=p.chromium.launch(); mk=lambda **k: b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,timezone_id='Australia/Melbourne',locale='en-AU',**k)
    def page(c,t='2027-01-28T10:00:00+11:00'):
        g=c.new_page(); g.clock.install(time=t); g.on('pageerror',lambda e:print('PAGEERR',e)); g.on('console',lambda m:m.type=='error' and print('CONSOLE',m.text)); return g
    c=mk(); g=page(c)
    g.goto(U+'#setup=wrong'); g.fill('#np1',P); g.fill('#np2',P); g.click('.btn'); T('Tick the box' in g.inner_text('.err'),'needs checkbox')
    g.check('#okd'); g.click('.btn'); g.wait_for_selector('.err:has-text("valid")'); T(True,'wrong setup code refused')
    g.goto('about:blank'); g.goto(U+'#setup=code'); g.fill('#np1',P); g.fill('#np2',P); g.check('#okd'); g.screenshot(path='test/setup.png'); g.click('.btn'); g.wait_for_selector('.tiles')
    T('Nothing due in January' in g.inner_text('.remind'),'empty reminders'); T('setup' not in g.url,'code cleared')
    def add(pg,*v):
        g.evaluate("p=>location.hash=p",pg); g.click('.btn.quiet')
        for s,x in v: g.fill(f'#sheet [name={s}]',x)
        g.click('#sheet .btn'); g.wait_for_timeout(100)
    add('/followup',('ur','7654321'),('result','MSU culture'),('context','Dysuria at 32 weeks, treated empirically'),('due','2027-01-20'))
    add('/followup',('ur','7654322'),('result','GTT'),('due','2027-01-21'))
    add('/tasks',('task','Book Fetal Surveillance workshop'),('due','2027-02-03'))
    add('/tasks',('task','Far away'),('due','2027-02-20')); add('/tasks',('task','Undated <img src=x onerror=alert(1)>'))
    g.evaluate("location.hash='/'"); g.wait_for_selector('.remind'); r=g.inner_text('.remind')
    T(all(x in r for x in['Results sent over 7 days ago','MSU','8 days since sent','In the next 7 days','Book Fetal']) and 'GTT' not in r and 'Overdue' not in r and 'Far away' not in r and 'Undated' not in r,'reminder buckets'); g.wait_for_timeout(300); g.screenshot(path='test/home.png',full_page=True)
    g.evaluate("location.hash='/logbook'"); g.click('.tile:has-text("Caesarean")'); g.click('form .btn'); T('Enter a UR' in g.inner_text('.err'),'UR required')
    g.fill('[name=ur]','1234567'); g.fill('[name=details]','Category 2, primary assist'); g.click('form .btn'); g.wait_for_timeout(200)
    T('UR 1234567' in g.inner_text('.list') and '1 case' in g.inner_text('.top'),'log saved'); T(g.input_value('[name=ur]')=='' and g.input_value('[name=date]')=='2027-01-28','form reset, date kept'); g.wait_for_timeout(400); g.screenshot(path='test/log.png',full_page=True)
    raw=urllib.request.urlopen(U+'__raw').read().decode(); T('1234567' not in raw and 'MSU' not in raw,'server holds ciphertext only')
    # second device
    c2=mk(color_scheme='dark'); g2=page(c2); g2.goto(U); g2.fill('#pw','wrong passphrase!!'); g2.click('.btn'); g2.wait_for_selector('.err:has-text("right")'); g2.fill('#pw',P); g2.click('.btn'); g2.wait_for_selector('.tiles'); T('MSU' in g2.inner_text('.remind'),'second device unlocks'); g2.screenshot(path='test/dark.png',full_page=True)
    g2.click('.tile:has-text("Assess")'); g2.wait_for_timeout(200); g2.screenshot(path='test/assess.png'); g2.evaluate("location.hash='/logbook'"); g2.wait_for_timeout(100); g2.screenshot(path='test/logdark.png')
    # concurrent edits merge
    add('/tasks',('task','From phone A')); g.wait_for_timeout(400)
    g2.evaluate("location.hash='/tasks'"); g2.click('.btn.quiet'); g2.fill('#sheet [name=task]','From phone B'); g2.click('#sheet .btn'); g2.wait_for_timeout(700); t=g2.inner_text('main'); T('From phone B' in t,'B kept'); g2.reload(); g2.wait_for_timeout(700); t=g2.inner_text('main'); T('phone A' in t and 'phone B' in t,'conflict merged, session survives reload')
    # offline
    c2.set_offline(True); g2.click('.btn.quiet'); g2.fill('#sheet [name=task]','Offline task'); g2.click('#sheet .btn'); g2.wait_for_timeout(400); g2.evaluate("location.hash='/'"); g2.wait_for_timeout(200); T('phone only' in g2.inner_text('.sync'),'offline flagged'); c2.set_offline(False); g2.wait_for_timeout(300); g2.click('.sync'); g2.wait_for_timeout(700); T('Saved' in g2.inner_text('.sync') and 'only' not in g2.inner_text('.sync'),'syncs again')
    g.evaluate("location.hash='/tasks'"); g.reload(); g.wait_for_timeout(800); T('Offline task' in g.inner_text('main'),'A sees it')
    # tick + delete
    g.evaluate("location.hash='/'"); g.wait_for_timeout(100); g.click('.remind .tick >> nth=0'); g.wait_for_timeout(200); T('MSU' not in g.inner_text('.remind'),'tick clears')
    # change pass
    g.click('[aria-label=Settings]'); g.screenshot(path='test/settings.png'); g.click('text=Change password'); N='velvet-9'; g.fill('#np1',N); g.fill('#np2',N); g.click('#sheet .btn'); g.wait_for_selector('#sheet:not([open])',state='attached'); g.wait_for_timeout(1500)
    g2.click('.sync'); g2.wait_for_selector('#pw'); T('changed on another' in g2.inner_text('.gate'),'B locked after change'); g2.fill('#pw',N); g2.click('.btn'); g2.wait_for_selector('.tiles'); T(True,'B unlocks with new')
    # autolock
    g.clock.fast_forward(16*60*1000); g.wait_for_selector('#pw'); T('inactivity' in g.inner_text('.gate') and '1234567' not in g.content(),'autolock')
    g.fill('#pw',N); g.click('.btn'); g.wait_for_selector('.tiles')
    for w in (320,390,1000):
        g.set_viewport_size({'width':w,'height':800})
        for h in('/','/logbook','/logbook/t-caesarean','/assessments','/followup'):
            g.evaluate("p=>location.hash=p",h); g.wait_for_timeout(60)
            if g.evaluate("document.documentElement.scrollWidth>innerWidth"): print('OVERFLOW',w,h)
    b.close()

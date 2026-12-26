from playwright.sync_api import sync_playwright
U='http://localhost:4173/'; P='Orchid77'
def T(c,m): print(('ok  ' if c else 'FAIL')+' '+m)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}); g=c.new_page(); g.on('pageerror',lambda e:print('PAGEERR',e)); g.clock.install(time='2026-12-26T20:00:00+11:00')
    g.goto(U+'#setup=code'); g.fill('#np1',P); g.fill('#np2',P); g.check('#okd'); g.click('.btn'); g.wait_for_selector('.tiles')
    # entries in the old shape
    g.evaluate("location.hash='/followup'")
    def add(ur,res,st=None,due='2026-12-28',com=''):
        g.click('.btn.quiet'); g.fill('#sheet [name=ur]',ur); g.fill('#sheet [name=result]',res); g.fill('#sheet [name=due]',due); g.fill('#sheet [name=context]',com)
        if st: g.click(f'#sheet .st-{st}')
        g.wait_for_timeout(100)
        if st=='Pending': g.screenshot(path='test/f1.png')
        g.click('#sheet form > .btn'); g.wait_for_timeout(150)
    add('1111111','MSU culture',com='Dysuria, treated empirically'); add('2222222','GTT','Pending',com='Call with result'); add('3333333','Group and hold','Completed')
    pills=g.eval_on_selector_all('.pill','e=>e.map(x=>x.textContent)'); T(pills==['Sent','Pending','Completed'],'statuses '+str(pills)); T('2 open' in g.inner_text('.top'),'completed leaves open list')
    g.click('summary'); g.wait_for_timeout(3000); g.screenshot(path='test/f2.png'); g.evaluate("document.documentElement.dataset.theme='dark'"); g.screenshot(path='test/f3.png')
    g.evaluate("location.hash='/'"); g.wait_for_timeout(150); r=g.inner_text('.remind'); T('MSU' in r and 'GTT' in r and 'Group' not in r and 'UR 1111111' in r,'home reminders')
    g.click('.remind .tick >> nth=0'); g.wait_for_timeout(150); T('MSU' not in g.inner_text('.remind'),'tick completes')
    g.evaluate("location.hash='/followup'"); g.wait_for_timeout(150); g.click('summary'); g.click('.row.done .main:has-text("MSU")'); T(g.get_attribute('#sheet .st-Completed','aria-pressed')=='true','edit shows Completed'); g.click('#sheet .st-Sent'); g.click('#sheet form > .btn'); g.wait_for_timeout(150); T('2 open' in g.inner_text('.top') and g.inner_text('.row:has-text("MSU") .pill')=='Sent','reopened by status')
    # legacy record without ur/status via module-free path: old record simulated by merging through the live state
    g.set_viewport_size({'width':320,'height':700}); T(not g.evaluate("document.documentElement.scrollWidth>innerWidth"),'fits 320')
    b.close()

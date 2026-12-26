from playwright.sync_api import sync_playwright
U='http://localhost:4173/'; P='Orchid77'
def T(c,m): print(('ok  ' if c else 'FAIL')+' '+m)
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); g.on('pageerror',lambda e:print('PAGEERR',e))
    g.goto(U+'#setup=code'); g.fill('#np1',P); g.fill('#np2',P); g.check('#okd'); g.click('.btn'); g.wait_for_selector('.tiles'); g.click('.tile:has-text("Tasks")'); g.wait_for_timeout(200)
    def paste(t): g.click('text=Paste a list'); g.fill('#pl',t); g.click('#sheet .btn')
    paste('Good one, 31/02/2027'); T('31/02/2027' in g.inner_text('.err'),'impossible date refused'); g.click('[aria-label=Close]')
    paste(''); T('at least one' in g.inner_text('.err'),'empty refused'); g.screenshot(path='test/p1.png'); g.click('[aria-label=Close]')
    paste('Fee, instalment 1 of 4 (auto-debit), 15/04/2027\n2. Fee, instalment 2 of 4 (auto-debit), 15/07/2027\n\n• Order <b>scrubs</b>'); t=g.inner_text('#sheet'); T('Fee, instalment 1 of 4 (auto-debit)\n' in t and '15/04/2027' in t and 'Order <b>scrubs</b>' in t and 'no date set' in t,'reads lines'); g.click('text=Add all 3'); g.wait_for_selector('text=Saved online'); g.click('text=Done'); g.wait_for_timeout(200); T('3 open' in g.inner_text('.top'),'added'); g.screenshot(path='test/p2.png')
    paste('Fee, instalment 1 of 4 (auto-debit), 15/04/2027'); g.wait_for_selector('text=Already in your logbook'); T(True,'duplicate skipped'); g.click('text=Done')
    g.evaluate("location.hash='/assessments'"); g.wait_for_timeout(200); paste('Extra mini-CEX, 01/06/2027'); g.click('text=Add it'); g.wait_for_selector('text=Saved online'); g.click('text=Done'); g.wait_for_timeout(200); T('17 open' in g.inner_text('.top'),'works for assessments')
    b.close()

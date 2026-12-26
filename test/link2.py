import base64,json
from playwright.sync_api import sync_playwright
U='http://localhost:4173/'; P='Orchid77'
def T(c,m): print(('ok  ' if c else 'FAIL')+' '+m)
L='#add='+base64.urlsafe_b64encode(json.dumps([['tasks',f'Sample {i}','2027-04-15'] for i in range(1,5)],separators=(',',':')).encode()).decode().rstrip('=')
def offered(g):
    g.wait_for_timeout(900); return 'Add these 4' in g.inner_text('body')
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844}); g=c.new_page(); g.on('pageerror',lambda e:print('PAGEERR',e))
    g.goto(U+'#setup=code'); g.fill('#np1',P); g.fill('#np2',P); g.check('#okd'); g.click('.btn'); g.wait_for_selector('.tiles')
    n=c.new_page(); n.goto(U+L); T(offered(n),'new tab while unlocked'); n.close()
    n=c.new_page(); n.goto(U+L); n.wait_for_timeout(500); n.reload(); T(offered(n),'reload before answering'); n.close()
    g.click('[aria-label=Settings]'); g.click('text=Lock now'); g.wait_for_selector('#pw')
    g.evaluate("h=>location.hash=h",L); g.wait_for_timeout(200); g.fill('#pw',P); g.click('.btn.pw'); g.wait_for_selector('.tiles'); T(offered(g),'link lands in the open but locked app')
    g.keyboard.press('Escape'); g.wait_for_timeout(100); g.click('[aria-label=Settings]'); g.click('text=Lock now'); g.wait_for_selector('#pw')
    n=c.new_page(); n.goto(U+L); n.wait_for_selector('#pw'); n.reload(); n.wait_for_selector('#pw'); n.fill('#pw',P); n.click('.btn.pw'); n.wait_for_selector('.tiles'); T(offered(n),'page reloads while fetching the password (switching apps)'); n.click('text=Don’t add'); n.click('[aria-label=Settings]'); n.click('text=Lock now'); n.wait_for_selector('#pw'); n.close(); g.reload(); g.wait_for_selector('#pw')
    n=c.new_page(); n.goto(U+L); n.wait_for_selector('#pw'); T('Unlock to add 4 items' in n.inner_text('body'),'lock screen says so'); n.close(); g.reload(); g.wait_for_selector('#pw'); g.fill('#pw',P); g.click('.btn.pw'); g.wait_for_selector('.tiles'); T(offered(g),'link opened in browser, then app opened from its icon')
    g.keyboard.press('Escape'); g.wait_for_timeout(200); T('4 items waiting' in g.inner_text('main'),'dismissed by accident: still on home'); g.screenshot(path='test/w.png'); g.click('text=Review and add')
    if True:
        g.click('text=Add all 4'); g.wait_for_selector('text=Saved online'); T('4 items added' in g.inner_text('#sheet'),'says saved'); g.screenshot(path='test/saved.png'); g.click('text=Done'); g.wait_for_timeout(200); T('4 open' in g.inner_text('.top'),'lands on Tasks'); g.goto('about:blank'); g.goto(U); g.wait_for_selector('.tiles'); T('4 open' in g.inner_text('.tiles') and not offered(g),'added once, not offered again')
    b.close()

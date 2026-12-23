from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':390,'height':844}); g.goto('http://localhost:4173/#setup=code'); g.wait_for_selector('#np1'); g.check('#okd')
    for a,c in [('abc','abc'),('Orchid77','Orchid77'),('1234567!','1234567!'),('Orchid7!','orchid7!'),('Orchid7!','Orchid7!')]:
        for i,v in(('#np1',a),('#np2',c)): g.fill(i,''); g.click(i); g.keyboard.type(v)
        hint=g.inner_text('#npn')
        if a!=c: g.check('#nps'); g.screenshot(path='test/pass.png')
        g.click('.btn'); g.wait_for_timeout(1500); print(repr(a),'|',hint,'|',g.inner_text('.err') if g.query_selector('.err') else 'LOGBOOK CREATED')

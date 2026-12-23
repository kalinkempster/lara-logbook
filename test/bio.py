import json,urllib.request
from playwright.sync_api import sync_playwright
U='http://localhost:4173/'; P='Orchid77'
def T(c,m): print(('ok  ' if c else 'FAIL')+' '+m)
with sync_playwright() as p:
    b=p.chromium.launch()
    def dev(prf=True):
        c=b.new_context(viewport={'width':390,'height':844}); g=c.new_page(); g.clock.install(); g.on('pageerror',lambda e:print('PAGEERR',e))
        s=c.new_cdp_session(g); s.send('WebAuthn.enable'); a=s.send('WebAuthn.addVirtualAuthenticator',{'options':{'protocol':'ctap2','ctap2Version':'ctap2_1','transport':'internal','hasResidentKey':True,'hasUserVerification':True,'hasPrf':prf,'isUserVerified':True,'automaticPresenceSimulation':True}})['authenticatorId']
        return c,g,s,a
    c,g,s,a=dev()
    g.goto(U+'#setup=code'); g.fill('#np1',P); g.fill('#np2',P); g.check('#okd'); g.click('.btn'); g.wait_for_selector('.tiles')
    T('Face ID' in g.inner_text('main'),'offer shown'); g.screenshot(path='test/b1.png'); g.click('text=Turn on'); T(g.query_selector('#bpw') is None,'no retyping after login'); g.wait_for_timeout(200); g.screenshot(path='test/b2.png'); g.click('#sheet .btn'); g.wait_for_selector('#sheet:not([open])',state='attached'); g.wait_for_timeout(200)
    T('Unlock with Face ID' not in g.inner_text('main'),'enabled, offer gone')
    lock=lambda:(g.click('[aria-label=Settings]'),g.click('text=Lock now'),g.wait_for_selector('.bio'))
    lock(); g.screenshot(path='test/b3.png')
    stored=g.evaluate("""()=>new Promise(r=>{const q=indexedDB.open('logbook');q.onsuccess=()=>{const t=q.result.transaction('kv').objectStore('kv').getAllKeys();t.onsuccess=()=>r(t.result)}})"""); T('session' not in stored,'no session key kept when locked')
    g.evaluate("()=>{const c=navigator.credentials,o=c.get.bind(c);c.get=()=>{c.get=o;return Promise.reject(new DOMException('no','NotAllowedError'))}}")
    g.click('.bio'); g.wait_for_selector('.err:has-text("cancelled")'); T(g.query_selector('.tiles') is None,'cancelled scan stays locked')
    g.click('.bio'); g.wait_for_selector('.tiles'); T(True,'retry unlocks')
    g.reload(); g.wait_for_selector('.tiles'); lock(); g.reload(); g.wait_for_selector('.bio'); g.click('.bio'); g.wait_for_selector('.tiles'); T(True,'works after reload')
    c.set_offline(True); lock(); g.click('.bio'); g.wait_for_selector('.tiles'); T(True,'works offline'); c.set_offline(False)
    lock(); g.fill('#pw',P); g.click('.btn.pw'); g.wait_for_selector('.tiles'); T(True,'password still works')
    # change password on this device
    g.click('[aria-label=Settings]'); g.click('text=Change password'); N='Velvet99'; g.fill('#np1',N); g.fill('#np2',N); g.click('#sheet .btn'); g.wait_for_selector('#sheet:not([open])',state='attached'); g.wait_for_timeout(300); T('Unlock with Face ID' in g.inner_text('main'),'re-offered after change')
    g.click('text=Turn on'); g.click('#sheet .btn'); g.wait_for_selector('#sheet:not([open])',state='attached'); lock(); g.click('.bio'); g.wait_for_selector('.tiles'); T(True,'works with new password')
    # change from another device
    c2,g2,s2,a2=dev(prf=False); g2.goto(U); g2.fill('#pw',N); g2.click('.btn.pw'); g2.wait_for_selector('.tiles'); g2.click('text=Turn on'); g2.click('#sheet .btn'); g2.wait_for_selector('#sheet .err:has-text("can’t do this securely")'); T(True,'unsupported phone told clearly'); g2.click('[aria-label=Close]')
    g2.click('[aria-label=Settings]'); g2.click('text=Change password'); g2.fill('#np1','Garnet55'); g2.fill('#np2','Garnet55'); g2.click('#sheet .btn'); g2.wait_for_selector('#sheet:not([open])',state='attached')
    lock2=(g.click('[aria-label=Settings]'),g.click('text=Lock now')); g.wait_for_selector('#pw'); g.wait_for_timeout(300); T(g.query_selector('.bio') is None,'stale biometric copy dropped'); g.fill('#pw','Garnet55'); g.click('.btn.pw'); g.wait_for_selector('.tiles')
    # reload then enable needs password
    g.reload(); g.wait_for_selector('.tiles'); g.click('[aria-label=Settings]'); g.wait_for_timeout(200); g.screenshot(path='test/b4.png'); g.click('text=Turn on Face'); g.fill('#bpw','wrong123'); g.click('#sheet .btn'); g.wait_for_selector('#sheet .err:has-text("right")'); T(True,'wrong password refused'); g.fill('#bpw','Garnet55'); g.click('#sheet .btn'); g.wait_for_selector('#sheet:not([open])',state='attached'); T(True,'enabled with password')
    g.click('[aria-label=Settings]'); g.click('text=Turn off Face'); g.click('text=Lock now'); g.wait_for_selector('#pw'); T(g.query_selector('.bio') is None,'turned off')
    b.close()

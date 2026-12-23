"""Verify the release bundle and normal entry with local bytes in the Pages URL layout."""
from pathlib import Path
import mimetypes
import sys
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
URL='https://deteco.github.io/SCPSurvivor/'

def serve(route):
    url=route.request.url
    if not url.startswith(URL):
        return route.abort()
    rel=url[len(URL):].split('?',1)[0] or 'index.html'
    file=(ROOT / rel).resolve()
    if not file.is_relative_to(ROOT) or not file.is_file():
        return route.fulfill(status=404)
    return route.fulfill(path=str(file),content_type=mimetypes.guess_type(file)[0] or 'application/octet-stream')

def snap(page,name):
    if len(sys.argv)>1:
        folder=Path(sys.argv[1])
        folder.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(folder / (name+'.png')))

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND'])
    p=browser.new_page(viewport={'width':390,'height':744},offline=True,service_workers='block',is_mobile=True,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/*',serve)
    p.goto(URL,wait_until='domcontentloaded')
    p.locator('.rigged canvas').wait_for()
    p.evaluate("""()=>{window.cues=[];const play=G.Audio.archiveCue;
      G.Audio.archiveCue=id=>{cues.push(id);play(id)};}""")
    for role,action in [('guard','draw'),('medic','kit')]:
        p.locator('button[data-role='+role+']:visible').click()
        p.wait_for_function("id=>cues.includes(id)",arg=action,timeout=7000)
        p.wait_for_timeout(380)
        snap(p,action)
    p.wait_for_function("()=>cues.includes('radio')",timeout=42000)
    p.wait_for_timeout(350)
    snap(p,'radio')
    p.wait_for_function("()=>cues.includes('thunder')",timeout=35000)
    snap(p,'rain')
    print(p.evaluate("()=>[G.Audio.track,cues]"),flush=True)
    p.locator('.operations-nav [data-open-screen=settings]').click()
    snap(p,'settings')
    p.locator('[data-setting=music]').fill('0')
    p.locator('[data-setting=ambient]').fill('65')
    p.wait_for_timeout(500)
    meter=p.evaluate("()=>{const m=G.Audio.debugMeter(600);G.Audio.archiveCue('radio');return m}")
    print('radio',meter,flush=True)
    assert meter['peak']>0
    p.locator('[data-setting=muted]').check()
    p.wait_for_timeout(650)
    assert p.evaluate("()=>{G.Audio.archiveCue('radio');return G.Audio.debugMeter(400)}")['peak']<.002
    p.locator('[data-setting=reduce]').check()
    p.reload(wait_until='domcontentloaded')
    p.locator('.archivo-scene.quiet').wait_for()
    assert p.evaluate("()=>JSON.parse(localStorage.getItem('scp-survivor.archivo.v1')).ambient===.65&&G.Audio.settings.muted")
    p.locator('#btn-technical-start').click()
    p.wait_for_function("()=>G.Game.state==='playing'&&G.Audio.track!=='village'")
    assert not errors,errors
    browser.close()
    print('OK')
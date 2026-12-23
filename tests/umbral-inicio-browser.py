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

def check(browser,width,height,software=False):
    errors=[]
    page=browser.new_page(viewport={'width':width,'height':height},has_touch=width<1000,
                          service_workers='block',is_mobile=width<1000)
    page.set_default_timeout(30000)
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.on('console',lambda m:errors.append(m.text) if '[Game] fallo' in m.text else None)
    page.route('**/*',serve)
    page.goto(URL,wait_until='domcontentloaded')
    btn=page.locator('#btn-technical-start:visible')
    btn.wait_for()
    page.evaluate('document.fonts.ready')
    assert 'UMBRAL' in page.locator('body').inner_text().upper()
    assert btn.inner_text().strip().lower()=='iniciar expedición'
    assert 'P1' not in page.locator('body').inner_text()
    assert page.locator('canvas.operations-main-preview:visible').get_attribute('data-painted')=='guard'
    snap(page,'menu-'+str(width))
    if software:
        page.locator('button[data-role="medic"]:visible').first.click()
    btn.click()
    page.wait_for_function("()=>G.Game.state==='playing' && G.Expedition.state.v2.mapTime>.8")
    page.wait_for_function("()=>document.querySelector('#corner-portrait.umbral-face')?.naturalWidth===128")
    snap(page,'m01-'+str(width))
    status=page.evaluate("""()=>({
      sector:G.World.fixture.p1full.id, renderer:G.Umbral.mode,
      operator:G.Game.player.soldierId, quality:G.TrialVisuals.mode,
      fog:G.World.fixture.p1full.fog.some(b=>G.Camera.sees(b.x,b.y,75)),
      seconds:G.Expedition.state.v2.mapTime,
      hasSurface:typeof G.SuelosUmbral.paint==='function'
    })""")
    print(width,height,status,errors,flush=True)
    assert status['sector']=='m01' and status['hasSurface']
    assert status['operator']==('medic' if software else 'guard')
    assert status['renderer'] in ('canvas','webgl')
    if software:
        assert status['renderer']=='canvas'
    assert not errors,errors
    page.close()

with sync_playwright() as pw:
    browser=pw.chromium.launch()
    check(browser,390,706)
    check(browser,1440,810)
    browser.close()
    browser=pw.chromium.launch(args=['--disable-webgl'])
    check(browser,375,667,True)
    browser.close()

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
    browser=pw.chromium.launch()
    for w,h in [(390,844),(1440,810),(320,568),(844,390),(390,706)]:
        p=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<1000,has_touch=w<1000)
        p.route('**/*',serve)
        p.set_default_timeout(8000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
        p.add_init_script("localStorage.setItem('archivo-qa','preservado')")
        p.goto(URL,wait_until='domcontentloaded')
        p.locator('#btn-technical-start:visible').wait_for()
        p.evaluate('document.fonts.ready')
        p.wait_for_timeout(460)
        snap(p,'archivo-'+str(w)+'-'+str(h))
        home=p.locator('#operations-menu .operations-screen[data-screen=home]')
        for b in home.locator('button:visible').all():
            box=b.bounding_box()
            assert box['x']>=-1 and box['y']>=-1 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,(b.inner_text(),box)
            assert b.evaluate("el=>{let r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}"),b.inner_text()
        home.locator('button[data-role=medic]:visible').click()
        snap(p,'medic-'+str(w))
        for screen in ['soldiers','weapons','guide','settings']:
            home.locator('.operations-nav [data-open-screen='+screen+']').click()
            p.locator('[data-armory-back]:visible,.operations-back:visible').first.click()
        p.locator('#gacha-trial-open').click()
        p.locator('#gacha-trial-close').click()
        assert p.locator('#field-role').input_value()=='medic'
        assert p.evaluate("localStorage.getItem('archivo-qa')")=='preservado'
        assert not errors,errors
        print(w,h,'OK',flush=True)
        p.close()
    browser.close()
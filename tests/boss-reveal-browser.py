"""Render actual boss reveals and verify safe input, pause and reduced motion.

The harness controls the presentation clock only while capturing the frames.
Invulnerability, the chest draw and player position are controlled for repeatability.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get("SCP_REVEAL_OUTPUT", ROOT / "tests/artifacts/boss-reveal"))
VIEW = "#boss-reveal"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start(page, url):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.goto(url, wait_until="domcontentloaded")
    page.locator("#btn-technical-start:visible").click()
    page.wait_for_function("() => G.Game.state === 'playing'")
    page.evaluate("""() => {
        const player = G.Game.player;
        player.invuln = 1e6;
        for (const weapon of player.fieldWeapons) weapon.shotWait = 1e6;
        window.revealStep = G.BossReveal.tick;
        G.BossReveal.tick = () => {};
    }""")
    return errors


def capture(page, prefix, title, classification):
    reveal = page.locator(VIEW)
    expect(reveal).to_be_visible()
    expect(reveal.locator("strong")).to_have_text(title)
    expect(reveal.locator("small")).to_contain_text(classification)
    page.wait_for_function("() => document.querySelector('#boss-reveal img')?.naturalWidth >= 280")
    assert reveal.evaluate("(element) => getComputedStyle(element).pointerEvents === 'none'")
    for name, advance in [("entrada", .20), ("aparicion", .63), ("rotulo", .95), ("salida", 1.26)]:
        page.evaluate("dt => {revealStep(dt);G.BossReveal.render(true);}", advance)
        assert page.locator("#btn-technical-pause").is_visible()
        assert page.locator("#field-weapons").is_visible()
        page.screenshot(path=str(OUT / f"{prefix}-{name}.png"), scale="device")
    page.evaluate("() => {revealStep(.30);G.BossReveal.render(true);}")
    expect(reveal).to_be_hidden()


def hungry(browser, base):
    page = browser.new_page(viewport={"width":390,"height":844}, has_touch=True,
                            is_mobile=True, device_scale_factor=3)
    errors = start(page, base)
    assert page.evaluate("""() => {
        const p=G.Game.player,h=G.Hungry;
        let seed=0;
        while(h.roll(seed,'qa:contained') >= .1) seed++;
        h.start(seed);
        h.consumed();
        h.map('qa:contained',2);
        const point=[{x:p.x+112,y:p.y},{x:p.x-112,y:p.y},{x:p.x,y:p.y+112}]
            .find(point=>G.World.isFree(point.x,point.y,18));
        return !!point&&h.wake(point,p);
    }""")
    page.wait_for_function("() => !document.querySelector('#boss-reveal').hidden")
    page.evaluate("() => {revealStep(.05);G.BossReveal.render(true);}")
    page.locator("#btn-technical-pause").click()
    expect(page.locator(VIEW)).to_be_hidden()
    page.evaluate("() => revealStep(2)")
    page.locator("#btn-technical-resume").click()
    expect(page.locator(VIEW)).to_be_visible()
    capture(page, "movil-hambriento", "Hambriento", "Amenaza de suministros")
    assert not errors, errors
    page.close()


def dimensional(browser, base):
    page = browser.new_page(viewport={"width":1440,"height":900})
    errors = start(page, base + "?prueba=combate-v2&ensayo=grietas&grado=D5&apoyo=no")
    page.evaluate("""() => {
        const { x,y }=G.RiftExpedition.state.portal;
        Object.assign(G.Game.player,{x,y,_px:x,_py:y});
        G.Expedition.update(1/60);
    }""")
    page.wait_for_function("() => G.RiftExpedition.state.status === 'combat'")
    enemy = "() => G.EnemyMgr.all().find(e=>e.dimensional)"
    assert page.evaluate(f"() => {{const boss=({enemy})();return G.BossReveal.holds(boss)&&boss.pt===1;}}")
    capture(page, "escritorio-huesped", "Huésped de Cuarentena", "D5 · Brecha anómala")
    assert page.evaluate(f"() => !G.BossReveal.holds(({enemy})())")
    assert not errors, errors
    page.close()


def reduced_motion(browser, base):
    page = browser.new_page(viewport={"width":844,"height":390}, has_touch=True,
                            is_mobile=True, reduced_motion="reduce")
    errors = start(page, base)
    page.evaluate("() => G.Expedition.update(180 - G.Expedition.state.v2.mapTime)")
    reveal = page.locator(VIEW)
    expect(reveal).to_be_visible()
    expect(reveal.locator("strong")).to_have_text("Custodio")
    expect(reveal.locator("small")).to_have_text("Jefe de sector")
    expect(reveal.locator(".boss-reveal-image")).to_be_visible()
    assert reveal.evaluate("node => node.getAnimations({subtree:true}).length === 0")
    boss = page.evaluate("() => ({cap:G.Expedition.enemyCap, time:G.Expedition.state.v2.mapTime})")
    assert boss == {"cap":80,"time":180}, boss
    page.screenshot(path=str(OUT / "horizontal-custodio-movimiento-reducido.png"))
    page.evaluate("() => revealStep(3.3)")
    expect(reveal).to_be_hidden()
    assert not errors, errors
    page.close()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with ThreadingHTTPServer(("127.0.0.1", 0),partial(Quiet,directory=ROOT)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}/"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("SCP_TEST_CHROMIUM"))
            hungry(browser, base)
            dimensional(browser, base)
            reduced_motion(browser, base)
            browser.close()
        server.shutdown()
    print(json.dumps({"status":"PASS","cases":["Hambriento, móvil y pausa",
            "Huésped, escritorio y protección de inicio","Custodio, horizontal y movimiento reducido"]},
            ensure_ascii=False))


if __name__ == "__main__":
    main()

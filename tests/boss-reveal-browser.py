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


def capture(page, prefix, title, classification, already_elapsed=0):
    reveal = page.locator(VIEW)
    expect(reveal).to_be_visible()
    expect(reveal.locator("strong")).to_have_text(title)
    expect(reveal.locator("small")).to_contain_text(classification)
    page.wait_for_function("() => document.querySelector('#boss-reveal img')?.naturalWidth >= 280")
    assert reveal.evaluate("(element) => getComputedStyle(element).pointerEvents === 'none'")
    for name, advance in [("entrada", .42 - already_elapsed), ("aparicion", .58), ("rotulo", .72), ("titulo-sostenido", 1.28), ("salida", .31)]:
        page.evaluate("dt => {revealStep(dt);G.BossReveal.render(true);}", advance)
        assert page.locator("#btn-technical-pause").is_visible()
        assert page.locator("#field-weapons").is_visible()
        if name in ("rotulo","titulo-sostenido"):
            assert reveal.locator(".boss-reveal-banner").evaluate("n=>Number(getComputedStyle(n).opacity)") == 1
            assert reveal.evaluate("""n=>{
                const title=n.querySelector('strong').getBoundingClientRect();
                const controls=document.querySelector('#field-weapons').getBoundingClientRect();
                const pause=document.querySelector('#btn-technical-pause').getBoundingClientRect();
                return title.top>pause.bottom&&title.bottom<controls.top;
            }""")
        page.screenshot(path=str(OUT / f"{prefix}-{name}.png"), scale="device")
    page.evaluate("() => {revealStep(.40);G.BossReveal.render(true);}")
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
    page.evaluate("() => {revealStep(.31);G.BossReveal.render(true);}")
    assert page.locator('#game').evaluate("n => Number(getComputedStyle(n).scale) > 1")
    page.locator("#btn-technical-pause").click()
    expect(page.locator(VIEW)).to_be_hidden()
    assert page.locator('#game').evaluate("n => getComputedStyle(n).scale === 'none'")
    page.evaluate("() => revealStep(2)")
    page.locator("#btn-technical-resume").click()
    expect(page.locator(VIEW)).to_be_visible()
    expect(page.locator(VIEW)).to_have_attribute("data-style","container")
    capture(page, "movil-hambriento", "Hambriento", "Amenaza de suministros", already_elapsed=.31)
    assert not errors, errors
    page.close()


def dimensional(browser, base, landscape=False):
    viewport={"width":844,"height":390} if landscape else {"width":390,"height":844}
    page = browser.new_page(viewport=viewport,has_touch=True,is_mobile=True)
    errors = start(page, base + "?prueba=combate-v2&ensayo=grietas&grado=D5&apoyo=no")
    page.evaluate("""() => {
        const { x,y }=G.RiftExpedition.state.portal;
        Object.assign(G.Game.player,{x,y,_px:x,_py:y});
        G.Expedition.update(1/60);
    }""")
    page.wait_for_function("() => G.RiftExpedition.state.status === 'combat'")
    enemy = "() => G.EnemyMgr.all().find(e=>e.dimensional)"
    assert page.evaluate(f"() => {{const boss=({enemy})();return G.BossReveal.holds(boss)&&boss.pt===1;}}")
    expect(page.locator(VIEW)).to_have_attribute("data-style","breach")
    assert page.evaluate("""() => {
        const t=G.RiftExpedition.state.time,h=G.Game.player.hp;
        G.Expedition.update(1);
        return G.RiftExpedition.state.time===t&&G.Game.player.hp===h;
    }""")
    capture(page, "horizontal-huesped" if landscape else "movil-huesped", "Huésped de Cuarentena", "D5 · Brecha anómala")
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
    page.evaluate("() => revealStep(3.65)")
    expect(reveal).to_be_hidden()
    assert not errors, errors
    page.close()


def sector_and_perimeter(browser, base):
    page = browser.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True)
    errors = start(page,base)
    page.evaluate("() => G.Expedition.update(180 - G.Expedition.state.v2.mapTime)")
    reveal=page.locator(VIEW)
    expect(reveal).to_have_attribute("data-style","scan")
    assert page.evaluate("""() => {
        const e=G.Expedition,p=G.Game.player;
        const t=e.state.v2.mapTime,x=p.x,y=p.y;
        G.Expedition.update(.8);
        return e.state.v2.mapTime===t&&p.x===x&&p.y===y&&e.enemyCap===80&&!e.state.v2.doorOpen;
    }""")
    capture(page,"movil-custodio","Custodio","Jefe de sector")
    page.evaluate("""() => {
        const e=G.Expedition, boss=G.EnemyMgr.all().find(enemy=>enemy.boss);
        boss.hurt(99999);
        e.update(.016);
        G.EnemyMgr.clear();
    }""")
    assert page.evaluate("()=>G.Expedition.state.v2.doorOpen&&G.MapTrial.allies.length===2&&G.MapTrial.radio.includes('por aquí')")
    page.evaluate("""() => {
        const {exit}=G.Expedition.state,p=G.Game.player;
        const point=[[0,145],[145,0],[-145,0],[0,-145],[0,90],[90,0],[-90,0],[0,-90]]
          .map(([dx,dy])=>({x:exit.x+dx,y:exit.y+dy}))
          .find(p=>G.World.isFree(p.x,p.y,18)&&G.Path.reachable(p.x,p.y,G.Game.player));
        if(!point)throw Error('No accessible perimeter approach');
        Object.assign(p,point,{_px:point.x,_py:point.y});
        Object.assign(G.Camera,point);
    }""")
    expect(page.locator('#map-alert')).to_contain_text('por aquí')
    page.screenshot(path=str(OUT / "movil-perimetro-llegada.png"))
    first=page.evaluate("()=>G.MapTrial.allies")
    page.wait_for_timeout(1020)
    second=page.evaluate("()=>G.MapTrial.allies")
    assert first!=second, (first,second)
    page.screenshot(path=str(OUT / "movil-perimetro-apertura.png"))
    expect(page.locator('#map-alert')).to_contain_text('Mantenemos la posición',timeout=11000)
    page.screenshot(path=str(OUT / "movil-perimetro-paso.png"))
    page.evaluate("""() => {
        const {exit}=G.Expedition.state,p=G.Game.player;
        Object.assign(p,exit,{_px:exit.x,_py:exit.y});
    }""")
    assert page.evaluate("""() => {
        const expedition=G.Expedition;
        for(let i=0;i<12 && expedition.state.sector===1;i++){
            if(expedition.phase==='armament')G.ArmamentRewards.choose(G.ArmamentRewards.state.pending.models[0]);
            else if(expedition.phase==='levelup')expedition.choose(0);
            else expedition.update(1/60);
        }
        return expedition.state.sector===2;
    }"""), page.evaluate("()=>({phase:G.Expedition.phase,sector:G.Expedition.state.sector})")
    assert page.evaluate("()=>G.MapTrial.allies.length===0&&!G.MapTrial.radio")
    assert not errors,errors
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
            dimensional(browser, base, landscape=True)
            reduced_motion(browser, base)
            sector_and_perimeter(browser, base)
            browser.close()
        server.shutdown()
    print(json.dumps({"status":"PASS","cases":["Hambriento, móvil y pausa",
            "Huésped, vertical/horizontal y protección de inicio","Custodio, horizontal y movimiento reducido", "Custodio y perímetro, móvil y cruce a M02"]},
            ensure_ascii=False))


if __name__ == "__main__":
    main()

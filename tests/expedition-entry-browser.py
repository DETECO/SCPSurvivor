"""Play the built game on loopback and exercise four sectors in one document."""
import os
import socket
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PAGES = 'https://deteco.github.io/SCPSurvivor/'
with socket.socket() as s:
    s.bind(('127.0.0.1',0))
    port=s.getsockname()[1]
local=f'http://127.0.0.1:{port}/'
server=subprocess.Popen(['node','tools/serve-local.js'],cwd=ROOT,stdout=subprocess.PIPE,
                        env={**os.environ,'SCP_PORT':str(port)})
try:
    assert local.encode() in server.stdout.readline()
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={'width':844,'height':390},has_touch=True,service_workers='block')
        errors=[]
        page.on('pageerror',lambda ex:errors.append(str(ex)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.set_default_timeout(25000)
        page.goto(local, wait_until='domcontentloaded')
        page.locator('#btn-technical-start:visible').wait_for()
        assert page.locator('#btn-technical-start:visible').count()==1
        assert page.locator('#btn-technical-start').inner_text().strip().lower()=='iniciar expedición'
        assert 'Umbral' in page.title()
        assert 'cuatro mapas p1' not in page.locator('body').inner_text().lower()
        assert page.locator('[data-practice],a[href*="prueba"]:visible').count()==0
        page.locator('[data-open-screen="guide"]:visible').first.click()
        page.locator('#operations-guide-title:visible').wait_for()
        page.locator('[data-screen="guide"] [data-open-screen="home"]:visible').first.click()
        page.locator('#btn-technical-start:visible').click()
        page.wait_for_function("()=>G.Game.state==='playing'")
        # QA advances the clock and neutralises bosses, then uses the actual exit and reward rules.
        maps=page.evaluate("""() => {
          const p=G.Game.player, e=G.Expedition, maps=[], seed=e.state.runSeed;
          const id=p.fieldWeapons[0].id;
          p.invuln=1e6;
          for(let i=1;i<=4;i++){
            const s=e.state;
            if(s.sector!==i||s.runSeed!==seed||p!==G.Game.player||p.fieldWeapons[0].id!==id)
              throw Error('Lost progression at '+i+' phase '+s.phase);
            maps.push(G.World.fixture.p1full.id);
            if(i===4)break;
            e.update(300);
            const boss=G.EnemyMgr.all().find(x=>x.boss);
            if(!boss||!e.state.v2.doorOpen)throw Error('Missing boss or door '+i);
            Object.assign(p,{x:s.exit.x,y:s.exit.y});
            if(e.useExit())throw Error('Crossed before clearing boss');
            boss.dead=true;boss.hp=0;
            for(let t=0;t<12&&e.state.sector===i;t++){
              const reward=G.ArmamentRewards.state.pending;
              if(reward)G.ArmamentRewards.choose(reward.models[0]);
              if(e.state.phase==='levelup')e.choose(0);
              Object.assign(p,{x:s.exit.x,y:s.exit.y});
              e.update(1/60);
            }
          }
          return maps;
        }""")
        print('One run:',maps,flush=True)
        assert maps[0]=='m01' and sorted(maps)==['m01','m02','m03','m04']
        assert page.url==local
        # Reproduce a public bookmark against local bytes, with no calls to the live site.
        def offline(route):
            url=route.request.url
            if not url.startswith(PAGES):
                route.abort()
                return
            route.fulfill(response=page.request.get(local+url[len(PAGES):]))
        page.route('**/*',offline)
        page.goto(PAGES+'?prueba=mapa-v2&rapida=1&ensayo=grietas&vistamapa=m03&graficos=16',wait_until='domcontentloaded')
        page.locator('#btn-technical-start:visible').click()
        page.wait_for_function("()=>G.Game.state==='playing'")
        assert page.url==PAGES+'?graficos=16'
        assert page.evaluate("()=>G.World.fixture.p1full.id==='m01' && G.Expedition.state.v2.mapTime<20 && !G.RiftExpedition.practice")
        assert not errors, errors
        print('Legacy bookmark opens the normal expedition. OK')
        browser.close()
finally:
    server.terminate()
    server.wait(timeout=5)

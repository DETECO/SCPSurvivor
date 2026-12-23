"""Exercise the normal expedition, including the map-specific common monsters.
Local server only. Headless. Stationary guard, ordinary damage and automatic fire.
"""
import json, os, socket, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
with socket.socket() as s:
    s.bind(('127.0.0.1',0)); port=s.getsockname()[1]
URL=f'http://127.0.0.1:{port}/'
server=subprocess.Popen(['node','tools/serve-local.js'],cwd=ROOT,stdout=subprocess.PIPE,
                        env={**os.environ,'SCP_PORT':str(port)})
folder=Path(sys.argv[1]) if len(sys.argv)>1 else None
if folder: folder.mkdir(parents=True,exist_ok=True)
try:
    assert URL.encode() in server.stdout.readline()
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        for seed in [17,42,99]:
            page=browser.new_page(viewport={'width':390,'height':744},has_touch=True)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.add_init_script(f"let rng={seed};Math.random=()=>((rng=Math.imul(1664525,rng)+1013904223>>>0)/4294967296)")
            page.goto(URL+'?graficos=32',wait_until='domcontentloaded')
            page.locator('#btn-technical-start:visible').click()
            page.wait_for_function("()=>G.Game.state==='playing'")
            data=page.evaluate("""()=>{
              const e=G.Expedition,p=G.Game.player;
              let peak=0,steps=0;
              for(;steps<9000&&!p.dead&&p.hp>0;steps++){
                if(e.state.phase==='levelup')e.choose(0);
                e.update(1/30);
                peak=Math.max(peak,G.EnemyMgr.count);
              }
              return {seconds:Math.round(steps/30),hp:p.hp,kills:p.kills,peak};
            }""")
            print(seed,json.dumps(data),flush=True)
            assert not errors and data['peak']>0 and data['peak']<=80,(data,errors)
            page.close()
        browser.close()
finally:
    server.terminate();server.wait(timeout=5)

"""Compare D2 builds at 30 simulated steps per second. Run from the repo root:
python tests/larva-challenge-browser.py > larva-results.json
Requires Chromium, Playwright and pilot commit 1f38bed in local Git history.
Only the served JS differs. Accelerate portal arrival and skip the cinematic.
The evasive driver reads displayed hazards every 200 ms, without sprint.
"""
import json
import shutil
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PILOT = "1f38bed69224f42fdf1c0608d072da251cd25941"
WARMUP = """()=>{
 const rand=Math.random;let seed=94;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 G.Game.toUI();G.Game.startTechnical({seed:1024});Math.random=rand;
 window.pl=G.Game.player;window.e=G.Expedition;window.r=G.RiftExpedition;
 G.FieldCombat.reset(pl,[{id:'pilot',model:'TE01',level:4,mods:[]}]);pl.level=4;
 r.updateOrigin(75,75,pl);const a=r.portal;
 pl.x=a.x;pl.y=a.y;e.update(.016);return [a.tier,r.state.anomalyId,pl.spd,pl.fieldWeapons[0].level,!!G.RiftCompanion.state]
 }"""
FIGHT = """([seed,w,mode])=>{
 const orig=Math.random;let n=seed;Math.random=()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296;
 G.Game.toUI();G.Game.startTechnical({seed});
 const pl=G.Game.player,r=G.RiftExpedition,e=G.Expedition;
 G.FieldCombat.reset(pl,[{id:'pilot',model:'TE01',level:4,mods:[]}]);pl.level=4;
 r.updateOrigin(75,75,pl);const a=r.portal;
 if(a?.tier!=='D2')throw Error('missing D2');
 pl.x=a.x;pl.y=a.y;e.update(.016);
 for(let i=0;i<60&&r.state.status!=='combat';i++)e.update(1/30);
 G.BossReveal.tick(4);
 const l=G.EnemyMgr.all().find(x=>x.dimensional),ally=!!G.RiftCompanion.state;
 if(!l||r.state.status!=='combat')throw Error('loading');
 const moves=[],stages=[],hits=[],prep=l.prepare.bind(l);
 l.prepare=p=>{prep(p);moves.push([+l.clock.toFixed(2),l.pattern])};
 let axis=[0,0],hp=pl.hp;
 G.Input.axis=()=>axis;
 for(let i=0;i<2700&&r.active&&!l.dead;i++){
  if(mode==='orbita')axis=[Math.cos(l.clock*w),Math.sin(l.clock*w)];
  if(mode==='evasion'&&i%6===0){
   let best=-Infinity;
   for(let j=0;j<16;j++){
    const u=Math.cos(j*Math.PI/8),v=Math.sin(j*Math.PI/8);
    let score=(u*axis[0]+v*axis[1])*16;
    for(const d of [30,60,90,120]){
     const f={x:pl.x+u*d,y:pl.y+v*d,r:pl.r};
     if(!G.World.isFree(f.x,f.y,f.r)){score-=1000;break}
     let danger=[...(l.acid||[]),...l.zones].some(z=>G.RiftAnomalies.contains(z,f));
     if(danger)score-=d>=60?260:70;
     score-=Math.abs(Math.hypot(l.x-f.x,l.y-f.y)-132)*.25;
    }
    if(score>best){best=score;axis=[u,v]}
   }
  }
  e.update(1/30);
  if(l.stage!==stages.at(-1)?.[0])stages.push([l.stage,+l.clock.toFixed(2)]);
  if(pl.hp<hp)hits.push([+l.clock.toFixed(2),l.pattern]);hp=pl.hp;
 }
 Math.random=orig;
 return {seed,w,mode,ally,t:+l.clock.toFixed(2),hp:pl.hp,boss:Math.round(l.hp),result:l.dead?'victoria':pl.hp<=0?'derrota':'limite',stages,hits,moves}
 }"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def sample(browser, url, pilot=None):
    page = browser.new_page(viewport={"width": 390, "height": 844},
                            is_mobile=True, has_touch=True)
    if pilot:
        page.route("**/app.min.js*", lambda route: route.fulfill(
            body=pilot, content_type="application/javascript"))
    page.goto(url, wait_until="domcontentloaded")
    page.locator("#btn-technical-start:visible").click(timeout=90000)
    page.wait_for_function("()=>G.Game.state==='playing'")
    page.evaluate(WARMUP)
    page.wait_for_function("()=>G.RiftExpedition.state.status==='combat'", timeout=90000)
    rows = []
    for seed, angular_speed in [(1024, 1.55), (1536, -1.25), (1970, 1.85)]:
        for mode in ["quieto", "orbita", "evasion"]:
            row = page.evaluate(FIGHT, [seed, angular_speed, mode])
            assert not row["ally"], "Unexpected companion"
            rows.append(row)
    page.close()
    return rows


if __name__ == "__main__":
    bundle = subprocess.check_output(["git", "show", PILOT + ":js/app.min.js"], cwd=ROOT)
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/"
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
            print(json.dumps({"pilot": sample(browser, url, bundle),
                              "candidate": sample(browser, url)}, indent=2))
            browser.close()
        server.shutdown()

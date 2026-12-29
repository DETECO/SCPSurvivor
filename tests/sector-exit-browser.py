"""Exercise the ordinary M01 route, with seeded encounter preparation for captures."""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=Path(os.environ.get("SCP_EXIT_OUTPUT",ROOT/"tests/artifacts/sector-exit"))
SETUP="""()=>{
 const game=G.Game,e=G.Expedition;
 game.toUI();game.startTechnical({seed:9});
 const p=game.player;
 p.invuln=1e6;p.atk=0;
 for(const w of p.fieldWeapons)w.shotWait=1e6;
 const {exit}=e.state;
 const approaches=[[0,145,'w'],[145,0,'a'],[-145,0,'d'],[0,-145,'s']];
 if(matchMedia('(orientation: landscape)').matches)approaches.push(approaches.shift());
 const approach=approaches
   .map(([dx,dy,key])=>({x:exit.x+dx,y:exit.y+dy,key}))
   .find(pt=>Array.from({length:13},(_,i)=>i/12).every(t=>
     G.World.isFree(exit.x+(pt.x-exit.x)*t,exit.y+(pt.y-exit.y)*t,p.r)));
 if(!approach)throw Error('No hay paso directo desde el fixture');
 window.exitKey=approach.key;
 window.place=()=>{
  Object.assign(p,{x:approach.x,y:approach.y,_px:approach.x,_py:approach.y});
  Object.assign(G.Camera,{x:approach.x,y:approach.y});
 };
 window.frames=[];window.lines=[];
 const target=document.querySelector('#map-alert');
 new MutationObserver(()=>{
   const line=target.textContent;
   if(line&&!target.hidden&&line!==lines.at(-1))lines.push(line);
 }).observe(target,{childList:true,subtree:true,characterData:true,attributes:true});
 const draw=G.EvacuationArt.draw;
 G.EvacuationArt.draw=(...args)=>{
  const [, , , ,open,time,calm, ,age]=args;
  frames.push({open,time,calm,age});
  draw(...args);
 };
 e.update(180-e.state.v2.mapTime);
 if(e.state.v2.doorOpen||e.enemyCap!==80)throw Error('Puerta anticipada o cap incorrecto');
 G.BossReveal.tick(4);
 window.defeat=()=>{
   G.EnemyMgr.all().find(a=>a.boss).hurt(99999);e.update(.016);G.EnemyMgr.clear();
 };
}"""

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

def scenario(browser,url,viewport,calm=False):
    page=browser.new_page(viewport=viewport,has_touch=True,is_mobile=True,
        reduced_motion="reduce" if calm else "no-preference")
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.goto(url)
    page.locator("#btn-technical-start:visible").click()
    page.wait_for_function("()=>G.Game.state==='playing'")
    page.evaluate(SETUP)
    page.evaluate("()=>{defeat();place()}")
    alert=page.locator("#map-alert")
    expect(alert).to_contain_text("por aquí")
    expect(page.locator("#map-locator")).to_contain_text("sigue a los guardias")
    assert page.evaluate("()=>frames.length===0||frames.every(f=>f.open===0)")
    prefix="horizontal" if viewport["width"]>viewport["height"] else "vertical"
    if calm:prefix+="-calma"
    if not calm:
        page.screenshot(path=str(OUT/f"{prefix}-cerrada.png"))
    expect(alert).to_contain_text("Abriendo esclusa",timeout=12000)
    if prefix=="vertical":
        page.locator("#btn-technical-pause").click()
        page.wait_for_function("()=>G.Game.state==='paused'")
        before=page.evaluate("()=>frames.at(-1)?.age")
        page.wait_for_timeout(230)
        assert page.evaluate("()=>frames.at(-1)?.age")==before
        page.locator("#btn-technical-resume").click()
    if not calm:
        expect(page.locator("#map-locator")).to_contain_text("ESCLUSA ABRIENDO")
        page.wait_for_function("()=>frames.some(f=>f.open>.15&&f.open<.82)")
    page.wait_for_function("()=>frames.at(-1)?.open===1")
    expect(alert).to_contain_text("Mantenemos la posición",timeout=12000)
    expect(page.locator("#map-locator")).to_contain_text("PUERTA ABIERTA")
    assert alert.evaluate("""n=>n.getBoundingClientRect().bottom<
        document.getElementById('field-weapons').getBoundingClientRect().top""")
    if calm:
        assert page.evaluate("()=>frames.every(f=>f.calm&&(f.open===0||f.open===1))")
    else:
        assert page.evaluate("()=>frames.filter(f=>f.open>0&&f.open<1).length>=3")
    page.screenshot(path=str(OUT/f"{prefix}-abierta.png"))
    key=page.evaluate("()=>exitKey")
    page.keyboard.down(key)
    page.wait_for_function("""()=>G.Expedition.state.sector===2||
        ['levelup','armament'].includes(G.Expedition.phase)""",timeout=12000)
    page.keyboard.up(key)
    assert page.evaluate("""()=>{
        const e=G.Expedition;
        for(let i=0;i<12&&e.state.sector===1;i++){
          if(e.phase==='armament')G.ArmamentRewards.choose(G.ArmamentRewards.state.pending.models[0]);
          else if(e.phase==='levelup')e.choose(0);
          else e.update(1/60);
        }
        return e.state.sector===2&&!G.MapTrial.radio&&G.MapTrial.allies.length===0;
    }""")
    lines=page.evaluate("()=>lines")
    assert len(lines)==3 and all(fragment in line for fragment,line in zip(
        ("por aquí","Abriendo esclusa","Mantenemos la posición"),lines)),lines
    assert not errors,errors
    page.screenshot(path=str(OUT/f"{prefix}-m02.png"))
    page.close()
    return {"viewport":viewport,"calma":calm,"radio":lines,"sector":2}

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    with ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=ROOT)) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        base=f"http://127.0.0.1:{server.server_port}/"
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=os.environ.get("SCP_TEST_CHROMIUM"))
            cases=[scenario(b,base,{"width":390,"height":844}),
                   scenario(b,base,{"width":844,"height":390}),
                   scenario(b,base,{"width":390,"height":844},calm=True)]
            b.close()
    print(json.dumps({"status":"PASS","cases":cases},ensure_ascii=False))

if __name__=="__main__":
    main()

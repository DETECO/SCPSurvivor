"""Exercise the normal expedition, including the map-specific common monsters.
Local server only. Headless. Boss/clock shortcuts are used strictly for automated QA.
"""
import os, socket, subprocess, sys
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
        for quality in [32,16]:
            page=browser.new_page(viewport={'width':390,'height':744},has_touch=True,service_workers='block')
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
            page.set_default_timeout(30000)
            page.goto(URL+'?graficos='+str(quality),wait_until='domcontentloaded')
            page.wait_for_function("()=>!!G.EnemyMgr && !!G.MonstruosUmbral")
            page.evaluate("""()=>{
              const add=G.EnemyMgr.add;
              window.qaLocalSpawns={};
              G.EnemyMgr.add=function(e){
                const result=add.call(this,e);
                const id=G.World.fixture?.p1full?.id;
                if(id&&e.def?.monsterId) (qaLocalSpawns[id]??=new Set()).add(e.def.monsterId);
                return result;
              };
            }""")
            page.locator('#btn-technical-start:visible').click()
            page.wait_for_function("()=>G.Game.state==='playing'")
            maps=[]
            seen=set()
            for sector in range(1,5):
                page.evaluate("""()=>{
                  const e=G.Expedition,p=G.Game.player,id=G.World.fixture.p1full.id;
                  p.invuln=10000;
                  // Advance the actual expedition director in short frames, never
                  // constructing an enemy here. Record successful spawns even if
                  // automatic fire kills them before the assertion.
                  for(let n=0;n<160&&(qaLocalSpawns[id]?.size||0)<4;n++){
                    if(e.state.phase==='levelup')e.choose(0);
                    e.update(.125);
                  }
                }""")
                page.wait_for_function("""()=>qaLocalSpawns[G.World.fixture.p1full.id]?.size===4""")
                data=page.evaluate("""()=>{
                  const e=G.Expedition, p=G.Game.player, f=G.World.fixture.p1full;
                  return {map:f.id,sector:e.state.sector,spawns:e.state.spawned,
                    locals:G.MonstruosUmbral.pools[f.id],
                    actual:[...qaLocalSpawns[f.id]],
                    alive:[...new Set(G.EnemyMgr.all().map(e=>e.def.monsterId).filter(Boolean))],
                    hp:p.hp,closed:e.state.v2.spawnClosed};
                }""")
                assert data['sector']==sector and not data['closed']
                assert set(data['actual'])==set(data['locals']),data
                page.wait_for_function("()=>Number.isFinite(G.Game.player._sceneFlashlight?.aim)")
                maps.append(data['map'])
                # Walk the clock for some seconds through actual simulation, without damage
                # to the player. This is not a scripted spawn or a separate test map.
                page.evaluate("""()=>{
                  const p=G.Game.player;p.invuln=10000;
                  for(let n=0;n<8;n++)G.Expedition.update(.25);
                }""")
                page.wait_for_timeout(1400)
                # Remove the QA invulnerability shimmer from the capture.
                page.evaluate("()=>{G.Game.player.invuln=0}")
                if folder:page.screenshot(path=str(folder/f"{quality}-{data['map']}.png"))
                page.evaluate("()=>{G.Game.player.invuln=10000}")
                check=page.evaluate("""()=>{
                  const map=G.World.fixture.p1full.id, ids=G.MonstruosUmbral.pools[map], canvas=document.createElement('canvas');
                  canvas.width=240;canvas.height=240;
                  const ctx=canvas.getContext('2d'), results=[];
                  for(const id of ids) {
                    const e=new G.Enemy(G.MonstruosUmbral.defs[id],0,0,{hp:1,spd:1,dmg:1});
                    e.anim.cur='Walk';e.monsterPhase='approach';
                    for(let i=0;i<10;i++){
                      e.stride=i*4;e.dead=false;
                      G.MonstruosUmbralArt.draw(ctx,e,120,120);
                      e.dead=true;e.fade=.9-i*.09;
                      G.MonstruosUmbralArt.draw(ctx,e,120,120);
                    }
                    e.dead=false;
                    for(let dir=0;dir<8;dir++) {
                      e.anim.dir=dir;
                      for(const phase of ['approach','warn','attack','recover']){
                        e.monsterPhase=phase;e.monsterProgress=.75;
                        if(!G.MonstruosUmbralArt.draw(ctx,e,120,120,{alpha:1,flash:false}))results.push([id,dir,phase]);
                      }
                    }
                  }
                  return results;
                }""")
                assert not check,check
                seen.update(data['actual'])
                print(quality,data,flush=True)
                if sector==4:break
                page.evaluate("""()=>{
                  const e=G.Expedition,p=G.Game.player,s=e.state;
                  e.update(300);
                  const boss=G.EnemyMgr.all().find(x=>x.boss);
                  if(!boss||!e.state.v2.doorOpen)throw Error('Missing boss');
                  boss.dead=true;boss.hp=0;
                  for(let t=0;t<18&&e.state.sector===s.sector;t++){
                    const reward=G.ArmamentRewards.state.pending;
                    if(reward)G.ArmamentRewards.choose(reward.models[0]);
                    if(e.state.phase==='levelup')e.choose(0);
                    Object.assign(p,{x:s.exit.x,y:s.exit.y});e.update(1/60);
                  }
                }""")
            assert maps[0]=='m01' and len(set(maps))==4 and len(seen)==10,(maps,seen)
            assert not errors,errors
            page.close()
        browser.close()
finally:
    server.terminate(); server.wait(timeout=5)

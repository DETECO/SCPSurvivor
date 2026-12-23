"""Run with Python + Playwright Chromium. Serve only the local build, never the live site."""
from pathlib import Path
import mimetypes
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "http://127.0.0.1:4173/"

def serve(route):
    url = route.request.url
    if not url.startswith(ORIGIN):
        route.abort()
        return
    file = (ROOT / (url[len(ORIGIN):].split("?", 1)[0] or "index.html")).resolve()
    if not file.is_relative_to(ROOT) or not file.is_file():
        route.fulfill(status=404)
        return
    route.fulfill(path=str(file), content_type=mimetypes.guess_type(file)[0] or "application/octet-stream")

def snap(page, suffix):
    if len(sys.argv)>1:
        folder = Path(sys.argv[1])
        folder.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(folder / (suffix+".png")))

CHECK = """() => {
 const $=id=>document.getElementById(id), bounds=id=>$(id).getBoundingClientRect();
 const errors=[];
 const controls=['btn-technical-pause','btn-ability','btn-field-weapon-0','btn-field-weapon-1'];
 const ids=[...controls,'corner-stick','corner-powers','corner-vitals','corner-hp-text','corner-xp-text','scene-time','radar-wrap','corner-objectives'];
 const box=bounds('viewport');
 for(const id of ids){
   const b=bounds(id);
   if(!b.width)continue;
   if(b.x<box.x-1||b.y<box.y-1||b.right>box.right+1||b.bottom>box.bottom+1)errors.push(id+' offscreen');
   if(controls.includes(id)&&(b.width<44||b.height<44))errors.push(id+' small');
   for(const other of ids.slice(ids.indexOf(id)+1)){
     const a=bounds(other);
     if(!a.width||[id,other].every(x=>['corner-vitals','corner-hp-text','corner-xp-text'].includes(x)))continue;
     if(b.left<a.right&&b.right>a.left&&b.top<a.bottom&&b.bottom>a.top)errors.push(id+' vs '+other);
   }
 }
 for(const el of document.querySelectorAll('.field-weapon, .field-weapon strong,.field-weapon small,#corner-powers strong,#corner-ability-label,#scene-time')){
   if(el.clientWidth && (el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1))errors.push(el.className+' overflow '+el.innerText);
 }
 for(const img of document.querySelectorAll('.corner-gun,#corner-portrait'))if(!img.naturalWidth)errors.push(img.src);
 return errors;
}"""

def check_umbral(page, width, arena):
    page.wait_for_function("()=>G.ArsenalWeaponArt.inspect().loaded===144")
    # Call the real rig in eight directions. Count rendered effects on a detached surface only.
    counts=page.evaluate("""() => {
      const p=G.Game.player, real=G.WeaponParticles, counts={};
      const ctx=document.createElement('canvas').getContext('2d');
      G.WeaponParticles={...real,draw(...args){
        const ok=real.draw(...args);
        if(ok)counts[args[1]]=(counts[args[1]]||0)+1;
        return ok;
      }};
      try {
        for(const model of G.PlayableArsenal.ids())for(let i=0;i<8;i++){
          const target={x:p.x+100*Math.cos(i*Math.PI/4),y:p.y+100*Math.sin(i*Math.PI/4),hp:1};
          G.PersonajesArt.drawWeapons(ctx,p,{},[{model,_aimTarget:target,flash:.06}]);
        }
      } finally {G.WeaponParticles=real;}
      return counts;
    }""")
    assert len(counts)==12 and set(counts.values())=={8}, counts
    page.evaluate("""() => {
      const p=G.Game.player, f=G.World.fixture.p1full;
      window.beforeFog=[p.x,p.y];
      const bank=f.fog[0];
      p.x=bank.x;p.y=bank.y;
      G.Camera.x=p.x;G.Camera.y=p.y;
    }""")
    page.wait_for_function("()=>document.querySelector('#corner-context[data-fog]')?.textContent.includes('300 u')")
    errors=page.evaluate(CHECK)
    snap(page,'niebla-'+arena+'-'+str(width))
    page.evaluate("""() => {
      const p=G.Game.player;
      [p.x,p.y]=window.beforeFog;
      G.Camera.x=p.x;G.Camera.y=p.y;
    }""")
    page.wait_for_function("()=>!document.querySelector('#corner-context[data-fog]')")
    return errors

def run(browser, width, height, mode, role, arena):
    page=browser.new_page(viewport={"width":width,"height":height},has_touch=width<1000, service_workers="block")
    page.set_default_timeout(10000)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda msg: errors.append(msg.text) if '[Game] fallo' in msg.text else None)
    page.route("**/*", serve)
    page.goto(ORIGIN+f"?prueba=combate-v2&vistamapa={arena}&graficos={mode}",wait_until='domcontentloaded')
    page.locator('#btn-technical-start:visible').wait_for(timeout=25000)
    page.select_option('#field-role',role,force=True)
    page.click("#btn-technical-start:visible")
    page.wait_for_function("() => G.Game.state==='playing' && document.body.dataset.cornerHud==='men-008-c'")
    page.wait_for_timeout(400)
    assert page.evaluate("() => G.World.fixture.p1full.id")==arena
    assert page.locator('#corner-portrait').get_attribute('data-role')==('medico' if role=='medic' else 'guardia')
    # Check every real selectable weapon in both existing slots, independently of the RNG.
    catalog_errors=page.evaluate("""() => {
      const ids=G.PlayableArsenal.ids(), issues=[], p=G.Game.player;
      if(ids.length!==12 || ids.includes('F24'))issues.push('initial arsenal changed');
      for(let i=0;i<ids.length;i+=2){
        const weapons=ids.slice(i,i+2).map(id=>G.FieldCatalog.makeWeapon(id,'hud:'+id,[]));
        G.FieldCombat.reset(p,weapons); G.ExpandedUI.tick(p,G.Expedition.state,G.FieldCombat.state);
        for(const [j,weapon] of weapons.entries()){
          const el=document.getElementById('btn-field-weapon-'+j);
          const name=el.querySelector('strong');
          if(name.textContent!==G.PlayableArsenal.get(weapon.model).name || name.scrollWidth>name.clientWidth+1 ||
             el.scrollHeight>el.clientHeight+1 || !el.querySelector('img'))issues.push(weapon.model);
        }
      }
      G.FieldCombat.reset(p,[G.FieldCatalog.makeWeapon('pistol','hud:guard',[])]); G.ExpandedUI.tick(p,G.Expedition.state,G.FieldCombat.state);
      return issues;
    }""")
    errors.extend(catalog_errors)
    page.wait_for_function("()=>document.querySelector('.corner-gun')?.naturalWidth>0")
    errors.extend(page.evaluate(CHECK))
    snap(page,arena+'-'+str(width))
    errors.extend(check_umbral(page,width,arena))
    page.evaluate("""() => {
     const p=G.Game.player;
     G.FieldCombat.reset(p,['FR07','PE04'].map(id=>G.FieldCatalog.makeWeapon(id,'qa:'+id,[])));
     p.hp=p.maxHp-37;p.xp=Math.floor(p.xpNext/2);
     for(const id of ['huesped','malla','portador']){
       G.RiftPowers.victory('qa:'+id,p,{rng:()=>0,anomalyId:id});
       G.RiftPowers.choose(id,p);
     }
     for(const c of p.fieldWeapons)c.shotWait=100;
     const w=p.fieldWeapons[1];w.ammo=0;w.reload=w.reloadTime;
    }""")
    page.wait_for_function("()=>document.querySelectorAll('#corner-powers strong').length===3")
    page.click('#btn-ability')
    page.wait_for_timeout(220)
    assert 'Recarga' in page.locator('#btn-field-weapon-1').inner_text()
    assert 'Rifle Tres Eslabones' in page.locator('#btn-field-weapon-0').text_content()
    assert page.locator('#btn-ability').is_disabled()
    errors.extend(page.evaluate(CHECK))
    snap(page,'equipo-'+str(width))
    page.click('#btn-technical-pause')
    page.wait_for_function("()=>G.Game.state==='paused'")
    page.set_viewport_size({"width":height,"height":width})
    if width==390:
        # Emulate the same insets applied to <main> by the viewport stylesheet.
        page.evaluate("()=>document.querySelector('main').style.inset='0px 44px 21px'")
    page.click('#btn-technical-resume')
    page.wait_for_function("()=>G.Game.state==='playing'")
    page.wait_for_timeout(250)
    if width<1000:
        errors.extend(page.evaluate(CHECK))
        snap(page,'giro-'+str(height))
    print(arena,width,mode,role,errors or 'OK',flush=True)
    page.close()
    return errors

with sync_playwright() as playwright:
    browser=playwright.chromium.launch()
    issues=[]
    for args in [(390,844,32,'medic','m02'),(1280,720,32,'guard','m01'),(320,568,16,'guard','m03'),(375,667,16,'medic','m04'),(430,932,32,'guard','m02')]:
        issues.extend(run(browser,*args))
    browser.close()
    assert not issues,issues

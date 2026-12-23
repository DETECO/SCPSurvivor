"""Source-renderer QA for player and ally weapon proportions. Use an explicit output folder."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64
import mimetypes
import sys

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'http://127.0.0.1:4128/'

def route(request):
    if not request.request.url.startswith(ORIGIN):
        return request.abort()
    path = (ROOT / (request.request.url[len(ORIGIN):].split('?', 1)[0] or 'index.html')).resolve()
    if not path.is_relative_to(ROOT) or not path.is_file():
        return request.fulfill(status=404)
    return request.fulfill(path=str(path),content_type=mimetypes.guess_type(path.name)[0] or 'application/octet-stream')

QA = r"""(mode) => {
 const p=G.Game.player, P=G.PersonajesArt, n=Number(mode), saved={anim:p.anim,x:p.x,y:p.y,weaponAim:p.weaponAim,aim:p.aim,flash:p.flash,invuln:p.invuln,walking:p.walking};
 const models=G.PlayableArsenal.ids(),dirs=['E','SE','S','SW','W','NW','N','NE'];
 const c=document.createElement('canvas');c.width=920;c.height=100+(models.length+2)*86;
 const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.fillStyle='#1c2e35';ctx.fillRect(0,0,c.width,c.height);
 ctx.fillStyle='#fff0c5';ctx.font='16px monospace';ctx.fillText('MONTAJE EN COMBATE | '+mode+' px',20,26);
 p.anim=new G.Sprites.Animator('guard01',1,false);p.anim.cur='Idle';p.flash=p.invuln=0;p.walking=false;
 for(let d=0;d<8;d++)ctx.fillText(dirs[d],130+d*96,54);
 const particleModule=G.WeaponParticles;let images=[],effects=[],rows=0;
 const draw=ctx.drawImage.bind(ctx);
 ctx.drawImage=(im,...args)=>{if(im.src?.includes('/armas-'))images.push([im.src,args]);return draw(im,...args)};
 G.WeaponParticles={...particleModule,draw(...args){effects.push(args.slice(1,5));return particleModule.draw(...args)}};
 function compare(x,y,angle,selected,ally=false){
  p.x=x;p.y=y;p.weaponAim=p.aim=angle;
  images=[];effects=[];
  const w=selected.map(model=>({model,flash:.07,reload:0}));
  p._sceneFlashlight=null;
  if(ally){
   G.PersonajesArt.drawAlly(ctx,{characterId:'apoyo',x,y,tx:x+5,ty:y,aim:angle,flash:.07,anim:p.anim,weapon:w[0]});
  }else{
   P.drawWeapons(ctx,p,{behind:true},w);P.draw(ctx,p.anim,x,y,{});P.drawWeapons(ctx,p,{behind:false},w);
  }
  if(!ally){
   const l=p._sceneFlashlight;
   if(!l||!Number.isFinite(l.x+l.y+l.aim)||Math.hypot(l.x-x,l.y-y)>75)throw Error('lens '+selected);
   const p0=effects.find(f=>f[0]===selected[0]);
   if(Math.abs(l.aim-p0[2])>1e-6)throw Error('lens aim '+selected);
  }
  if(images.length!==selected.length||effects.length!==selected.length)throw Error('draw/particle count '+selected);
  for(const model of selected){
   const index=selected.indexOf(model),artId=model==='pistol'?'AF01':model;
   const row=images.find(([url])=>url.includes('/'+mode+'/'+artId+'/')),effect=effects.find(f=>f[0]===model);
   if(!row||!effect||!Number.isFinite(effect[1].x)||!Number.isFinite(effect[1].y))throw Error('mount '+model);
   if(!['baton','CC04'].includes(model)&&!row[0].endsWith('/'+dirs[Math.round(angle/(Math.PI/4))]+'.png'))throw Error('direction '+row[0]);
   if(Math.abs(row[1][2]-n*P.weaponScale(model,n))>1e-8)throw Error('size '+row);
  }
  rows++;
 }
 try{
  for(let i=0;i<models.length;i++){
   ctx.fillStyle='#fff0c5';ctx.fillText(models[i],12,111+i*86);
   for(let d=0;d<8;d++)compare(140+d*96,122+i*86,d*Math.PI/4,[models[i]]);
  }
  ctx.fillText('dual',12,111+models.length*86);
  ctx.fillText('apoyo',12,111+(models.length+1)*86);
  for(let d=0;d<8;d++){
   compare(140+d*96,122+models.length*86,d*Math.PI/4,['pistol','FR07']);
   compare(140+d*96,122+(models.length+1)*86,d*Math.PI/4,['pistol'],true);
  }
 }finally{Object.assign(p,saved);G.WeaponParticles=particleModule;}
 return {rows,data:c.toDataURL()};
}"""

def main():
    out = Path(sys.argv[1]) if len(sys.argv)>1 else None
    if out:
        out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        for mode in ('16','32'):
            page = browser.new_page(viewport={'width':1200,'height':800},service_workers='block')
            errors=[]
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.route('**/*',route)
            page.goto(ORIGIN+'?graficos='+mode,wait_until='domcontentloaded')
            page.locator('#btn-technical-start:visible').click(timeout=30000)
            page.wait_for_function("()=>G.Game.state==='playing'")
            page.evaluate("()=>G.Game.togglePause()")
            page.wait_for_function("()=>G.ArsenalWeaponArt.inspect().loaded===144 && G.AF01ApprovedArt.inspect().loaded===16 && G.ApprovedFieldWeaponArt.inspect().loaded===48")
            page.evaluate("()=>G.PersonajesArt.preload()")
            result=page.evaluate(QA,mode)
            assert result['rows']==112 and not errors,(result['rows'],errors)
            if out:
                (out/('montajes-'+mode+'.png')).write_bytes(base64.b64decode(result['data'].split(',')[1]))
            print(mode,result['rows'],'poses OK',flush=True)
            page.close()
        browser.close()
if __name__=='__main__':
    main()

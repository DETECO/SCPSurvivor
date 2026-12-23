// Rendered weapon mount checks; no physical-device acceptance is inferred.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.SCP_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+path.sep))return res.writeHead(404).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json'})[path.extname(f)]||'application/octet-stream'});res.end(b);});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,channel:'msedge'});
 try{for(const mode of [16,32]){
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/dev.html?prueba=combate-v2&escenario=p1-cuatro&rapida=1&graficos=${mode}`);await page.locator('#btn-technical-start:visible').click();await page.waitForFunction(()=>G.Game.state==='playing');await page.evaluate(()=>G.Game.togglePause());
  for(const model of ['pistol','smg','shotgun','baton'])for(const aim of [0,Math.PI/2,Math.PI,-Math.PI/2]){
   const m=await page.evaluate(async({model,aim})=>{const p=G.Game.player;G.FieldCombat.reset(p,[G.FieldCatalog.makeWeapon(model,'qa:'+model,[])]);p.weaponAim=p.aim=aim;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const v=p._sceneFlashlight;return v&&{x:v.x-p.x,y:v.y-p.y,aim:v.aim,on:G.SceneDarkness.on()};},{model,aim});
   assert.ok(m?.on&&Number.isFinite(m.x)&&Number.isFinite(m.y),`${mode}/${model}/${aim}: falta montaje`);assert.ok(Math.hypot(m.x,m.y)<100,`${mode}/${model}: linterna fuera del personaje`);assert.ok(Math.abs(Math.atan2(Math.sin(m.aim-aim),Math.cos(m.aim-aim)))<.001,`${mode}/${model}: dirección incorrecta`);
  }
  assert.deepEqual(errors,[]);console.log('PASS cuatro armas, cuatro direcciones',mode);await page.close();
 }}finally{await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});

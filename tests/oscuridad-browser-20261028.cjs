const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),out=path.join(__dirname,'artifacts','oscuridad-local');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const f=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!f.startsWith(root+path.sep))return res.writeHead(404).end();fs.readFile(f,(e,b)=>{if(e)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json'})[path.extname(f)]||'application/octet-stream'});res.end(b)});});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,channel:'msedge'}),results=[];try{
 for(const mode of [16,32])for(const dark of ['si','no']){
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/dev.html?prueba=combate-v2&escenario=p1-cuatro&ensayo=grietas&grado=D3&apoyo=si&oscuridad=${dark}&graficos=${mode}`);
  await page.locator('#btn-technical-start:visible').click();await page.waitForFunction(()=>G.Game.state==='playing');
  const entry=await page.evaluate(()=>{const p=G.Game.player,r=G.RiftExpedition.state.portal;p.invuln=1e6;window.originLight=G.SceneDarkness.current();p.x=r.x;p.y=r.y;G.Expedition.update(1/60);window.originClock=G.Expedition.state.v2.mapTime;return !!G.RiftExpedition.state.active;});assert.ok(entry);await page.waitForFunction(()=>G.RiftExpedition.state.status==='combat'&&G.RiftExpedition.state.time>=.8);
  const data=await page.evaluate(()=>{G.Game.togglePause();document.getElementById('technical-pause').style.display='none';const s=G.RiftExpedition.state,g=G.RiftRooms.generate('malla'),b=g.structures[0],a=G.RiftRooms.point([b.box.left,(b.box.top+b.box.bottom)/2]),o={x:a.x-90,y:a.y},edges=G.SceneDarkness.segmentsFor(G.World.fixture,o,300);return{dark:s.darkness,amount:G.SceneDarkness.current(),lamp:G.SceneDarkness.on(),edges:edges.length,blockedDistance:G.SceneDarkness.rayDistance(o,0,300,edges),time:s.time};});
  assert.equal(data.dark,dark==='si');assert.equal(data.lamp,dark==='si');assert.equal(data.amount,dark==='si'?.82:0);assert.ok(data.edges>0);assert.ok(data.blockedDistance<100);
  if(dark==='si'){
   const pixels=await page.evaluate(()=>{const old=G.World.fixture,fake={minX:0,maxX:8,minY:0,maxY:8,walls:[],p1full:{boxes:[{x:100,y:70,w:20,h:40}]}},c=document.createElement('canvas');c.width=240;c.height=180;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,240,180);G.World.setFixture(fake);G.SceneDarkness.draw(x,{x:50,y:90,weaponAim:0},{w:240,h:180,left:()=>0,top:()=>0});G.World.setFixture(old);return{behind:x.getImageData(150,90,1,1).data[0],side:x.getImageData(150,140,1,1).data[0]};});
   assert.ok(pixels.side>pixels.behind+30,`el pilar debe proyectar sombra: ${JSON.stringify(pixels)}`);data.pillarPixels=pixels;
  }
  await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>G.RiftExpedition.state.time),data.time);
  if(dark==='si'){
   const mount=await page.evaluate(()=>{const p=G.Game.player,m=p._sceneFlashlight;return m&&{dx:m.x-p.x,dy:m.y-p.y,aim:m.aim};});
   assert.ok(mount&&Number.isFinite(mount.dx)&&Number.isFinite(mount.dy)&&Number.isFinite(mount.aim),'el haz debe partir de la linterna dibujada en el arma');
   assert.ok(Math.hypot(mount.dx,mount.dy)<100,'la linterna debe permanecer sobre el personaje');data.mount=mount;
  }
  await page.screenshot({path:path.join(out,`grieta-${dark}-${mode}.png`)});
  if(dark==='si'&&mode===32){
   await page.evaluate(()=>{G.Game.togglePause();G.EnemyMgr.all().find(e=>e.dimensional).hurt(1e6);G.Expedition.update(1/30);});
   await page.locator('#rift-power-choice button:visible').first().click();
   data.returned=await page.evaluate(()=>{G.Game.togglePause();const p=G.Game.player,exit=G.RiftExpedition.state.exit;p.x=exit.x;p.y=exit.y;G.Expedition.update(1/30);return{inactive:!G.RiftExpedition.state.active,clock:G.Expedition.state.v2.mapTime,light:G.SceneDarkness.current(),originClock,originLight};});
   assert.equal(data.returned.inactive,true);assert.equal(data.returned.clock,data.returned.originClock);assert.equal(data.returned.light,data.returned.originLight);
  }
  assert.deepEqual(errors,[]);results.push({mode,dark,...data});console.log('PASS',dark,mode);await page.close();
 }
 fs.writeFileSync(path.join(out,'resultados.json'),JSON.stringify({status:'PASS',method:'Grieta D3 forzada con y sin oscuridad, fuente local, navegador sin móvil físico',results},null,2));
 }finally{await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1});

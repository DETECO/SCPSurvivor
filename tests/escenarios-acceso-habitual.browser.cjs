// Browser smoke test served from this checkout at the exact Pages origin.
// Time, boss defeat and position are injected for transitions, not balance testing.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.SCP_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),artifacts=path.join(root,'tests','artifacts','escenarios-acceso-habitual');fs.mkdirSync(artifacts,{recursive:true});
const origin='http://127.0.0.1:4173/SCPSurvivor/';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.wav':'audio/wav','.mp3':'audio/mpeg'};
async function context(browser,viewport){const ctx=await browser.newContext({viewport,serviceWorkers:'block'});await ctx.route('**/*',async route=>{const url=new URL(route.request().url());if(url.origin!=='http://127.0.0.1:4173'||!url.pathname.startsWith('/SCPSurvivor/'))return route.abort();let rel=decodeURIComponent(url.pathname.slice('/SCPSurvivor/'.length));if(!rel||rel.endsWith('/'))rel+='index.html';const file=path.resolve(root,rel);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:'missing'});return route.fulfill({status:200,path:file,headers:{'content-type':mime[path.extname(file).toLowerCase()]||'application/octet-stream'}});});return ctx;}
async function start(page,query=''){await page.goto(origin+query,{waitUntil:'domcontentloaded'});await page.locator('#btn-technical-start:visible').click({timeout:30000});await page.waitForFunction(()=>G.Game.state==='playing');}
(async()=>{const browser=await chromium.launch({headless:true,channel:process.env.SCP_BROWSER_CHANNEL||'msedge'}),results=[];try{
 for(const viewport of [{width:390,height:844},{width:844,height:390}])for(const mode of [16,32]){
  const ctx=await context(browser,viewport),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await start(page,`?rapida=1&graficos=${mode}`);await page.waitForTimeout(200);
  const state=await page.evaluate(()=>({id:G.World.fixture?.p1full?.id||null,scene:G.SceneP1Full.active(),time:G.Expedition.state.v2.mapTime,dark:G.SceneDarkness.current(),torch:G.SceneDarkness.on(),demo:G.MapTrial.enabled&&G.MapTrial.infinite}));
  assert.equal(state.id,'m01');assert.equal(state.scene,true);assert.ok(state.time>=270);assert.ok(state.dark>.68);assert.equal(state.torch,true);assert.deepEqual(errors,[]);
  await page.screenshot({path:path.join(artifacts,`habitual-${viewport.width}-${mode}.png`)});results.push({viewport,mode,...state});console.log('PASS acceso habitual rápido',viewport.width,mode);await ctx.close();
 }
 {
  const ctx=await context(browser,{width:844,height:390}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page);
  const flow=await page.evaluate(()=>{
   G.Game.togglePause();const p=G.Game.player;p.invuln=1e8;G.EnemyMgr.update=()=>{};G.Combat.resolve=()=>{};
   const take=()=>({id:G.World.fixture.p1full?.id,time:G.Expedition.state.v2.mapTime,light:G.SceneDarkness.current()});
   const initial=take();G.Expedition.update(120-initial.time);const at120=take();G.Expedition.update(60);const at180=take();G.Expedition.update(120);const at300=take();
   const maps=[initial.id],resets=[];
   for(let n=0;n<3;n++){
    if(G.Expedition.state.v2.mapTime<300)G.Expedition.update(300-G.Expedition.state.v2.mapTime);
    const boss=G.EnemyMgr.all().find(e=>e.boss&&!e.dimensional&&!e.dead);if(!boss)throw Error('No apareció el jefe');boss.dead=true;boss.hp=0;G.Expedition.update(0);
    const exit=G.Expedition.state.exit;p.x=exit.x;p.y=exit.y;let crossed=G.Expedition.useExit();
    if(!crossed&&G.ArmamentRewards.state.pending){G.ArmamentRewards.choose(G.ArmamentRewards.state.pending.models[0]);crossed=G.Expedition.useExit();}
    if(!crossed)throw Error('No avanzó al siguiente mapa');const s=take();maps.push(s.id);resets.push(s);p.invuln=1e8;
   }return{initial,at120,at180,at300,maps,resets};
  });
  assert.equal(flow.initial.id,'m01');assert.equal(flow.at120.light,0);assert.ok(Math.abs(flow.at180.light-.82/3)<1e-6);assert.equal(flow.at300.light,.82);assert.equal(new Set(flow.maps).size,4);for(const s of flow.resets){assert.equal(s.time,0);assert.equal(s.light,0);}assert.deepEqual(errors,[]);results.push({case:'ciclo forzado',...flow});console.log('PASS rotación y luz del acceso habitual');await ctx.close();
 }
 {
  const ctx=await context(browser,{width:390,height:844}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page,'?escenario=m01p1-piloto');
  const state=await page.evaluate(()=>({pilot:!!G.World.fixture?.m01p1,p1:!!G.World.fixture?.p1full,light:G.SceneDarkness.enabled()}));assert.deepEqual(state,{pilot:true,p1:false,light:false});assert.deepEqual(errors,[]);console.log('PASS enlace explícito del piloto');await ctx.close();
 }
 {
  const ctx=await context(browser,{width:844,height:390}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await start(page,'?prueba=combate-v2&ensayo=grietas&grado=D3&oscuridad=si&graficos=32');
  const entered=await page.evaluate(()=>{const p=G.Game.player,portal=G.RiftExpedition.state.portal;if(!portal)throw Error('La práctica no generó su grieta');p.invuln=1e8;window.originFixture=G.World.fixture;p.x=portal.x;p.y=portal.y;G.Expedition.update(1/60);return G.RiftExpedition.state.active;});
  assert.equal(entered,true);await page.waitForFunction(()=>G.RiftExpedition.state.status==='combat');
  const inside=await page.evaluate(()=>({active:G.RiftExpedition.state.active,dark:G.RiftExpedition.state.darkness,anomaly:G.RiftExpedition.state.anomalyId}));assert.deepEqual(inside,{active:true,dark:true,anomaly:'malla'});
  await page.evaluate(()=>{G.EnemyMgr.all().find(e=>e.dimensional).hurt(1e6);G.Expedition.update(1/30);});await page.locator('#rift-power-choice button:visible').first().click({timeout:10000});
  const returned=await page.evaluate(()=>{const exit=G.RiftExpedition.state.exit,p=G.Game.player;p.x=exit.x;p.y=exit.y;G.Expedition.update(1/30);return !G.RiftExpedition.state.active&&G.World.fixture===originFixture;});
  assert.equal(returned,true);assert.deepEqual(errors,[]);results.push({case:'grieta D3 forzada',inside,returned});console.log('PASS práctica de grieta y retorno');await ctx.close();
 }
 {
  const ctx=await context(browser,{width:390,height:844}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'?cuentas=propias',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.G?.MapTrial&&G.SceneP1Full&&G.SceneDarkness);
  const state=await page.evaluate(()=>({trial:G.MapTrial.enabled,p1:G.SceneP1Full.active(),light:G.SceneDarkness.enabled()}));assert.deepEqual(state,{trial:false,p1:false,light:false});assert.deepEqual(errors,[]);console.log('PASS aislamiento con cuentas');await ctx.close();
 }
 fs.writeFileSync(path.join(artifacts,'resultado.json'),JSON.stringify({status:'PASS',origin:'Pages simulado; recursos servidos desde este checkout',results},null,2));
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});

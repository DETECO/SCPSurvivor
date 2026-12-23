// Capturas internas del montaje P1: recursos reales del checkout y posiciones inyectadas.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.SCP_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),mode=process.env.SCP_CAPTURE_MODE==='16'?'16':'32',out=path.join(root,'tests','artifacts',mode==='16'?'fidelidad-p1-16':'fidelidad-p1');
const origin='http://127.0.0.1:4173/SCPSurvivor/';
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.wav':'audio/wav','.mp3':'audio/mpeg'};
fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({headless:true,channel:'msedge'}),records=[];
try{for(const id of ['m01','m02','m03','m04']){
 const ctx=await browser.newContext({viewport:{width:1280,height:720},serviceWorkers:'block'});
 await ctx.route('**/*',async route=>{const url=new URL(route.request().url());if(url.origin!=='http://127.0.0.1:4173'||!url.pathname.startsWith('/SCPSurvivor/'))return route.abort();let rel=decodeURIComponent(url.pathname.slice('/SCPSurvivor/'.length));if(!rel||rel.endsWith('/'))rel+='index.html';const file=path.resolve(root,rel);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:'missing'});return route.fulfill({status:200,path:file,headers:{'content-type':mime[path.extname(file).toLowerCase()]||'application/octet-stream'}});});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
 await page.addInitScript(()=>{let n=913;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);});
 await page.goto(origin+'?prueba=combate-v2&escenario=p1-cuatro&vistamapa='+id+'&graficos='+mode,{waitUntil:'domcontentloaded'});
 await page.locator('#btn-technical-start:visible').click({timeout:30000});try{await page.waitForFunction(()=>G.Game.state==='playing');}catch(e){console.error('Diagnóstico:',JSON.stringify({errors,state:await page.evaluate(()=>({state:G.Game.state,body:document.body.innerText.slice(-1200)}))}));throw e;}
 const info=await page.evaluate(()=>{G.EnemyMgr.update=()=>{};G.Game.player.invuln=0;const f=G.World.fixture.p1full;return {id:f.id,runSeed:G.Expedition.state.runSeed,mapSeed:G.Expedition.state.mapSeed,wallSegments:f.blocks.length,props:f.props.length,pieces:[...new Set(f.props.map(p=>p.piece))]};});
 if(info.id!==id)throw Error('No cargó '+id+': '+info.id);
 for(const [label,tx,ty] of [['inicio',30,28],['zona',138,28],['centro',82,75]]){
  await page.evaluate(({tx,ty})=>{const p=G.Game.player;p.x=(tx+.5)*32;p.y=(ty+.5)*32;G.Camera.x=p.x;G.Camera.y=p.y;}, {tx,ty});
  await page.waitForTimeout(400);await page.screenshot({path:path.join(out,id+'-'+label+'.png')});
 }
 records.push({...info,errors});console.log(id,JSON.stringify(info),errors.length?'ERRORS '+errors.join(', '):'OK');await ctx.close();
}fs.writeFileSync(path.join(out,'resultado.json'),JSON.stringify({scope:'Comparación visual; mapas y posiciones forzadas; no prueba de juego',mode,records},null,2));}
finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});

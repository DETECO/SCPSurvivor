'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {create}=require('../js/systems/gacha-trial');
const src=name=>fs.readFileSync(path.join(__dirname,'../js/'+name+'.js'),'utf8');
function harness({rng=()=>.1,quiet=false,mute=false,preferences=null}={}){
  let now=0,frame=null;
  const cues=[],events={},els={};
  const G={GachaTrial:create({enabled:()=>true,rng}),
    Game:{state:'playing',togglePause(){this.state=this.state==='paused'?'playing':'paused'}},
    Audio:{settings:{muted:mute},archiveCue:k=>cues.push(k)}};
  if(preferences){G.Preferences={snapshot:()=>preferences};G.Settings={get:k=>preferences[k]};}
  class Element{
    constructor(){this.children=[];this.style={};this.dataset={};this.classList={toggle(){}};this.clientWidth=390;this.clientHeight=844}
    get id(){return this.key} set id(id){els[id]=this;this.key=id}
    setAttribute(k,v){this[k]=v}
    set innerHTML(s){this.html=s;this.children=[];this.groups=Array.from(s.matchAll(/<g id="([^"]+)"/g),m=>Object.assign(new Element(),{id:m[1]}))}
    append(...nodes){this.children.push(...nodes)}
    querySelectorAll(s){return s==='g[id]'?this.groups:s==='button:enabled'?this.children.filter(b=>!b.disabled):[]}
    querySelector(s){return this.children.find(n=>'#'+n.key===s)}
    addEventListener(k,f){events[k]=f}
    focus(){document.activeElement=this}
  }
  const host=new Element();
  const document={getElementById:()=>host,createElement:()=>new Element(),querySelector:()=>({checked:quiet}),addEventListener(k,f){events[k]=f}};
  const env=vm.createContext({G,document,window:{matchMedia:()=>({matches:false}),addEventListener(k,f){events[k]=f}},
    requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:()=>frame=null,performance:{now:()=>now}});
  for(const name of ['data/field-catalog','ui/gacha-chamber','ui/gacha-trial-ui'])vm.runInContext(src(name),env);
  const ui=G.GachaTrialUI;ui.init();ui.open();
  const frameBox=host.children[1].children[0],stage=frameBox.children[0];events.rotate=()=>{frameBox.clientWidth=844;frameBox.clientHeight=390;events.resize()};
  function click(id){
    const b=stage.querySelector('#gacha-trial-'+id);
    assert.ok(b&&!b.disabled,id);b.onclick();return b.onclick;
  }
  function advance(ms){now+=ms;const cb=frame;frame=null;cb?.(now)}
  return {document,ui,stage,G,trial:G.GachaTrial,click,advance,cues,events,animating:()=>!!frame};
}
test('Repetición, salto y reapertura conservan exactamente el mismo lote',()=>{
  const {ui,trial,click,advance,G,animating}=harness();
  click('add-gold');click('add-gold');const repeat=click('gold');
  const saved=trial.state;repeat();click('skip');assert.equal(saved.results.length,5);
  assert.equal(saved.wallet.gold,1);assert.deepEqual(trial.state,saved);
  advance(380);click('skip');click('release');assert.deepEqual(trial.state,saved);
  ui.close();assert.equal(G.Game.state,'playing');assert.ok(!animating());
  ui.open();assert.deepEqual(trial.state,saved);advance(400);click('release');repeat();
  assert.equal(trial.state.busy,false);assert.equal(trial.state.wallet.gold,1);
  advance(400);click('gold');advance(1200);click('close');const second=trial.state;
  ui.open();assert.deepEqual(trial.state,second);assert.equal(second.wallet.gold,0);click('release');
});
test('Cambio por riel, rotación y suspensión durante la apertura',()=>{
  const {click,advance,stage,trial,events,cues,animating,document}=harness();
  advance(0);click('characters');advance(250);advance(250);click('add-gray');click('gray');
  advance(1200);document.hidden=true;events.visibilitychange();advance(9000);document.hidden=false;events.visibilitychange();advance(0);events.rotate();assert.equal(stage.style.width,"844px");assert.match(stage.html,/Retirando seguros/);
  advance(700);assert.match(stage.html,/Abriendo/);advance(800);advance(400);
  assert.match(stage.html,/Personaje normal/i);assert.equal(trial.state.wallet.gray,0);
  assert.equal(cues.filter(x=>x==='gachaCommon').length,1);assert.ok(cues.includes('gachaOpen'));click('release');advance(400);
  click('ultimates');advance(500);assert.match(stage.html,/NÚCLEO/);
  events.keydown({key:'Escape',preventDefault(){},stopPropagation(){}});assert.ok(!animating());
});
test('Silencio y movimiento reducido muestran la recompensa directamente',()=>{
  const {click,trial,stage,animating,cues}=harness({mute:true,quiet:true,rng:()=>.99});
  for(let i=0;i<5;i++)click('add-gray');
  click('gray5');assert.equal(trial.state.results.length,5);
  assert.match(stage.html,/Arma excepcional/);assert.ok(!animating());assert.deepEqual(cues,[]);
});
test('70/25/5, garantías independientes en 10 y 40, saldo insuficiente',()=>{
  for(const [n,key] of [[0,'normal'],[.6999,'normal'],[.7,'rare'],[.949,'rare'],[.95,'exceptional']]){
    const t=create({enabled:()=>true,rng:()=>n});assert.ok(!t.pull('weapons','gray').ok);
    t.credit('x',{gray:1,gold:0});assert.equal(t.pull('weapons','gray').results[0].rarity,key);
  }
  const t=create({enabled:()=>true,rng:()=>.1});t.credit('x',{gray:40,gold:0});
  for(let i=1;i<=40;i++){
    assert.equal(t.pull('weapons','gray').results[0].rarity,i===40?'exceptional':i%10===0?'rare':'normal');t.release();
    assert.equal(t.state.counters.characters.rare,0);
  }
});
test('Cámara, controles y resultados sin superposición, IDs únicos, colores por rango',()=>{
  const C=harness().G.GachaChamber;
  for(const [w,h] of [[390,844],[844,390],[350,720],[750,360],[1440,900]]){
    const box=C.layout(w,h);
    for(const section of Object.keys(C.names))for(const stage of ['idle','pressure','open','result']){
      for(const rarity of Object.keys(C.rarity)){
        const busy=stage!=='idle',results=busy?Array(5).fill({rarity,item:'Prueba'}):[];
        const {svg,btns}=C.view(box,section,{results,busy,counters:{[section]:{rare:0,exceptional:0}},wallet:{gray:5,gold:1}},stage);
        assert.doesNotMatch(svg,/NaN|undefined/);
        if(stage==='result')assert.ok(svg.includes(C.rarity[rarity][1]));
        const ids=Array.from(svg.matchAll(/ id="([^"]+)"/g),m=>m[1]);assert.equal(new Set(ids).size,ids.length);
        for(const [,id] of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(id));
        for(const a of btns){
          assert.ok(a.bw>=44&&a.bh>=44&&a.x>=0&&a.y>=0&&a.x+a.bw<=box.w&&a.y+a.bh<=box.h);
          for(const b of btns)if(a!==b)assert.ok(a.x+a.bw<=b.x||b.x+b.bw<=a.x||a.y+a.bh<=b.y||b.y+b.bh<=a.y);
        }
      }
    }
  }
});

test('Excepcional cierra, ilumina y revela una sola vez sin alterar el lote',()=>{
  const {G,click,advance,stage,trial}=harness({rng:()=>.98});
  const C=G.GachaChamber;
  for(const n of [1,5]){
    click(n===1?'add-gray':'add-gold');click(n===1?'gray':'gold');
    const saved=trial.state;
    assert.equal(saved.results.length,n);
    advance(1500);assert.match(stage.html,/cg-sealL/);
    assert.equal(C.motion(1.5,1.5,0,false,true).sealL[0],'translate(0 0)');
    assert.equal(C.motion(2,1.98,0,false,true).flare[1],1);
    assert.equal(C.motion(2,1.98,0,true,true).flare[1],0);
    assert.equal(C.motion(2,1.98,0,true,true).sealR[1],0);
    advance(1200);assert.equal(C.motion(2.7,2.7,0,false,true).sealR[1],0);
    advance(900);assert.match(stage.html,/EXCEPCIONAL/);
    assert.equal(C.motion(4,4,0,true,true).badge[1],1);
    assert.deepEqual(trial.state,saved);click('release');advance(400);
  }
});
test('El cierre especial queda reservado al lote excepcional',()=>{
  for(const value of [.2,.8]){
    const {click,stage,advance}=harness({rng:()=>value});
    click('add-gray');click('gray');advance(1500);
    assert.doesNotMatch(stage.html,/cg-sealL/);
    click('skip');assert.doesNotMatch(stage.html,/cg-badge/);
  }
});

test('G1-UI | saldo vacío, importes, costes y estados habilitados',()=>{
  const {click,stage,trial}=harness();
  const control=id=>stage.querySelector('#gacha-trial-'+id);
  assert.match(stage.html,/añadir fichas de prueba/);
  for(const id of ['gray','gray5','gold'])assert.ok(control(id).disabled);
  click('add-gray');
  assert.equal(control('gray').disabled,false);
  assert.ok(control('gray5').disabled);
  assert.match(control('gray')['aria-label'],/1 ficha gris/);
  for(let i=1;i<5;i++)click('add-gray');
  click('add-gold');
  assert.match(control('gray5')['aria-label'],/5 fichas grises/);
  assert.match(control('gold')['aria-label'],/1 dorada/);
  assert.match(control('add-gray')['aria-label'],/^5 fichas/);
  const again=click('gray5');again();
  assert.deepEqual(trial.state.wallet,{gray:0,gold:1});
  assert.equal(trial.state.results.length,5);
});
test('G1-UI | garantías independientes, Escape, foco y navegación inversa',()=>{
  const {click,advance,stage,trial,events,document}=harness({quiet:true});
  const key=(key,shiftKey=false)=>events.keydown({key,shiftKey,preventDefault(){},stopPropagation(){}});
  const focus=()=>document.activeElement.dataset.action;
  const details=()=>stage.querySelector('#gacha-trial-details');
  click('add-gray');click('gray');advance(400);click('release');advance(400);
  assert.match(details()['aria-label'],/1 de 10.*1 de 40/);
  click('details');
  assert.equal(details()['aria-expanded'],'true');
  for(const txt of ['70 %','25 %','5 %','9 tiradas','39 o menos'])assert.ok(stage.html.includes(txt),txt);
  key('Escape');assert.equal(focus(),'details');assert.equal(details()['aria-expanded'],'false');
  click('characters');assert.match(details()['aria-label'],/0 de 10.*0 de 40/);
  click('ultimates');assert.match(details()['aria-label'],/0 de 10.*0 de 40/);
  click('weapons');assert.match(details()['aria-label'],/1 de 10.*1 de 40/);
  click('details');key('Tab');assert.equal(focus(),'close');key('Tab',true);assert.equal(focus(),'details');
  assert.deepEqual(trial.state.wallet,{gray:0,gold:0});
});
test('G1-UI | un fallo no cambia saldo, garantía ni foco',()=>{
  const {click,stage,trial,document}=harness({rng:()=>NaN});
  click('add-gray');const before=trial.state;click('gray');
  assert.deepEqual(trial.state,before);assert.match(stage.html,/Saldo sin cambios/);
  assert.equal(document.activeElement.dataset.action,'gray');
});
test('G1-UI | áreas utilizables tras reservar márgenes y controles de resultados',()=>{
  const C=harness().G.GachaChamber;
  for(const [w,h] of [[390,844],[390,763],[844,390],[750,335],[350,630],[1440,900]]){
    const box=C.layout(w,h);
    for(const key of Object.keys(C.names))for(const mode of ['idle','pressure','result']){
      const busy=mode!=='idle';
      const state={wallet:{gray:7,gold:1},busy,counters:{[key]:{rare:9,exceptional:39}},
        results:busy?Array(5).fill({item:'Muestra',rarity:'rare'}):[]};
      const {btns,svg}=C.view(box,key,state,mode,'',!busy);
      if(!busy)assert.match(svg,/Excepcional en 1 o menos/);
      for(const b of btns){
        assert.ok(b.hint&&b.bw*box.k>=44&&b.bh*box.k>=44,b.id);
        assert.ok(b.x*box.k+box.ox>=-.51&&b.y*box.k+box.oy>=-.51);
        assert.ok((b.x+b.bw)*box.k+box.ox<=w+.51&&(b.y+b.bh)*box.k+box.oy<=h+.51);
      }
    }
  }
});
test('G1-PREMIUM | local materials, independent refraction and reduced motion',()=>{
  const C=harness().G.GachaChamber;
  for(const [w,h] of [[390,844],[844,390]]){
    const {svg,btns}=C.view(C.layout(w,h),'weapons',create({enabled:()=>true}).state,'idle','',false);
    for(const name of ['laboratorio','drips','casing','steel']){
      const file='assets/ui/gacha-014/'+name+'.webp';
      assert.ok((name==='steel'?btns.map(b=>b.contents).join(''):svg).includes(file),file);
      assert.equal(fs.readFileSync(path.join(__dirname,'..',file)).toString('ascii',8,12),'WEBP');
    }
    assert.match(svg,/id="cg-caustic"/);
  }
  assert.notDeepEqual(C.motion(1,-1).caustic,C.motion(20,-1).caustic);
  assert.deepEqual(C.motion(1,-1,0,true),C.motion(20,-1,0,true));
});
test('G1-OBJECTS | los relieves siguen la proyección en cada actualización de malla',()=>{
  const C=harness().G.GachaChamber;
  const node=()=>({setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]}});
  const mesh={children:Array.from({length:220},node),nextElementSibling:node()};
  let previous;
  for(let i=0;i<=300;i++){
    const t=i/30;
    C.weapon(t,mesh);
    const serial=C.weapon(t),matrix=mesh.nextElementSibling.transform;
    assert.ok(serial.includes('transform="'+matrix+'"'));
    const values=matrix.slice(7,-1).split(' ').map(Number);
    assert.equal(values.length,6);
    assert.ok(values[0]*values[3]>.65);
    if(previous)assert.ok(Math.hypot(values[4]-previous[4],values[5]-previous[5])<.22);
    previous=values;
    const faces=mesh.children.filter(p=>p.d);
    assert.ok(faces.length>40);
    assert.deepEqual(faces.map(p=>p.d),Array.from(serial.split('</g>')[0].matchAll(/<path d="([^"]+)"/g),m=>m[1]));
    assert.doesNotMatch(serial,/NaN|undefined|Infinity/);
  }
});
test('G1-OBJECTS | referencias internas de las tres muestras y pausa visual',()=>{
  const C=harness().G.GachaChamber;
  for(const key of Object.keys(C.names)){
    const {svg}=C.view(C.layout(390,844),key,create({enabled:()=>true}).state,'idle');
    const ids=new Set(Array.from(svg.matchAll(/id="([^"]+)"/g),m=>m[1]));
    for(const [,id] of svg.matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.has(id),id);
    assert.match(svg,/url\(#cg-wear\)/);
    assert.equal(ids.has('cg-mesh'),key==='weapons');
    assert.equal(ids.has('cg-core'),key==='ultimates');
  }
  assert.notDeepEqual(C.motion(0,-1).core,C.motion(1,-1).core);
  assert.deepEqual(C.motion(0,-1,0,true),C.motion(4,-1,0,true));
});

test('F1B Gacha consumes persisted Sticker and reduced-motion preferences without legacy inputs',()=>{
 const {click,stage,animating,trial,advance}=harness({preferences:{reduce:true,sticker:true}});
 assert.ok(!animating());click('characters');assert.match(stage.html,/cg-sticker/);
 click('add-gray');click('gray');assert.equal(trial.state.wallet.gray,0);assert.match(stage.html,/Personaje normal/i);
 assert.ok(!animating());advance(400);click('release');assert.equal(trial.state.busy,false);
});

test('F2 sound follows actual exceptional reward once even without animation',()=>{
  const {click,trial,cues,ui,advance}=harness({quiet:true,rng:()=>.99});
  click('add-gray');click('gray');assert.equal(trial.state.results[0].rarity,'exceptional');
  assert.equal(cues.filter(x=>x==='gachaEpic').length,1);ui.close();ui.open();advance(400);assert.equal(cues.filter(x=>x==='gachaEpic').length,1);
});

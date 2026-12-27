'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(two=false){
 const s={phase:'combat',sector:1,elapsed:25};
 const p={x:0,y:0,hp:100,maxHp:100,baseMaxHp:100,training:{},tempStats:{},level:1,fieldMode:true};
 const G={Game:{state:'playing',player:p},MapTrial:{expanded:true,infinite:true},World:{isFree:()=>true},Path:{reachable:()=>true},
 Expedition:{state:s,awaitTerminal(){s.phase='terminal';return true},resolveTerminal(){s.phase='combat'},awaitArmament(){s.phase='armament';return true},resolveArmament(){s.phase='combat'}}};
 const env=vm.createContext({G,Math:Object.create(Math),URLSearchParams,performance,window:{location:{search:''}}});
 for(const name of ['data/playable-arsenal','data/field-catalog','systems/field-stats','systems/infinite-progression','systems/field-combat','systems/supply','systems/armament-rewards','systems/weapon-terminal','ui/supply']){
  vm.runInContext(fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8'),env,{filename:name});
 }
 G.FieldCombat.reset(p,(two?['pistol','baton']:['pistol']).map((model,i)=>({model,id:'w'+i,mods:[],level:3})));
 const t=G.WeaponTerminal,a=G.ArmamentRewards;
 t.reset({entry:{x:0,y:0}},{player:p,sector:1,seed:42});
 Object.assign(p,t.state.point);t.tick(.01,p);
 env.Math.random=()=>assert.fail('simulation RNG');
 return {G,p,t,a,s,env};
}
test('R1 | exact cumulative gates, no fusion or equipped copies, independent deterministic samples',()=>{
 const {G,p,s}=setup();
 for(const [sector,elapsed,level,n] of [[1,0,1,2],[4,89.99,99,2],[1,90,3,4],[3,600,2,2],[1,900,99,4],[2,299.99,6,4],[2,300,6,8],[2,700,99,8],[3,600,8,8],[3,599.99,9,8],[3,600,9,11],[3,Infinity,9,0]]){
  Object.assign(s,{sector,elapsed});p.level=level;
  const ids=G.Supply.pool(p,s);assert.equal(ids.length,n);
  assert.ok(!ids.includes('F24')&&!ids.includes('pistol'));
  if(!n)continue;
  const draws=new Set();
  for(let i=0;i<256;i++){const m=G.Supply.pick(p,i);assert.equal(m,G.Supply.pick(p,i));assert.ok(ids.includes(m));draws.add(m)}
  assert.equal(draws.size,n);
 }
 for(const id of G.PlayableArsenal.ids())assert.ok(fs.existsSync(G.Supply.art(G.PlayableArsenal.get(id))),id);
});
test('R1 | cancel preserves reward, acquire once and resume, deny remote and dead',()=>{
 const {G,p,t,s}=setup();
 p.x+=80;assert.equal(t.open(),false);p.x-=80;p.dead=true;assert.equal(t.open(),false);p.dead=false;
 assert.ok(t.open());assert.equal(s.phase,'terminal');assert.equal(t.open(),false);
 const [m]=t.state.models;assert.equal(t.state.models.length,1);
 assert.ok(t.close());p.level=10;s.elapsed=900;assert.ok(t.open());assert.equal(t.state.models[0],m);
 assert.equal(t.choose(0,m),false);assert.equal(t.choose(1,'FR07'),false);
 G.Game.state='paused';assert.equal(t.choose(1,m),false);G.Game.state='playing';
 assert.ok(t.choose(1,m));assert.equal(t.choose(1,m),false);assert.equal(p.fieldWeapons.length,2);
 assert.equal(p.fieldWeapons[1].level,1);assert.equal(s.phase,'combat');assert.equal(t.open(),false);assert.equal(t.state.point,null);
});
test('R1 | two slots, both choices, stale ID and discard',()=>{
 for(const slot of [0,1,2]){
  const {t,p}=setup(true);const prev=p.fieldWeapons.slice();assert.ok(t.open());
  assert.equal(t.state.models[0],'smg');p.fieldWeapons[0].id='changed';assert.equal(t.choose(slot,'smg'),false);p.fieldWeapons[0].id='w0';
  if(slot===2){assert.ok(t.discard());assert.deepEqual(p.fieldWeapons,prev);assert.equal(t.discard(),false)}
  else {assert.ok(t.choose(slot,'smg'));assert.equal(p.fieldWeapons[slot].level,1);assert.equal(p.fieldWeapons[1-slot],prev[1-slot])}
  assert.equal(p.fieldWeapons.length,2);assert.equal(t.open(),false);
 }
});
test('R1 | elite/boss fixed offer, receipts, crossing and automatic upgrades, no rift interception',()=>{
 for(const discard of [false,true]){
  const {a,p,s}=setup();
  const offer=kind=>a.offer({id:kind,seed:41,kind,player:p});
  assert.equal(offer('rift'),null);offer('elite');assert.equal(a.claimAll(p),false);
  assert.equal(s.phase,'armament');assert.equal(a.state.pending.models.length,1);
  const [m]=a.state.pending.models;assert.equal(a.choose('AN09'),false);
  assert.ok(discard?a.discard():a.choose(m));assert.equal(a.choose(m),false);
  assert.equal(s.phase,'combat');assert.ok(a.claimAll(p));assert.equal(a.claim('elite',p).ok,false);
  assert.equal(p.fieldWeapons.length,discard?1:2);
  offer('boss');assert.equal(a.claim('boss',p).outcome,discard?'choice':'upgraded');
 }
});
test('R1 | DOM adapter, reduced motion, skip, keyboard and stale double activation',()=>{
 for(const calm of [true,false]){
  const {G,p,s,t,env}=setup(true);let handler,sound=0,buttons=[];
  const doc=env.document={createElement:()=>({focus(){doc.activeElement=this},click(){this.onclick()}}),getElementById:id=>id==='supply'?root:{click:()=>t.open()}};
  const box={replaceChildren(){buttons=[]},append(b){buttons.push(b)},contains:b=>buttons.includes(b),querySelector:()=>buttons[0]};
  const root={setAttribute(){},set innerHTML(x){box.firstElementChild=doc.createElement()},querySelector:()=>box,querySelectorAll:()=>[],contains:b=>b===box.firstElementChild||box.contains(b),replaceChildren(){}};
  env.window.addEventListener=(_,fn)=>handler=fn;env.cancelAnimationFrame=()=>{};env.requestAnimationFrame=()=>1;
  G.Audio={sfx:()=>sound++};G.Settings={get:()=>calm};
  const key=(key,code)=>handler({key,code,preventDefault(){},stopImmediatePropagation(){}});
  G.SupplyUI.init();key('e','KeyE');G.SupplyUI.tick(s,t.state);G.SupplyUI.tick(s,t.state);
  assert.equal(sound,1);if(!calm){assert.equal(buttons.length,0);key('Enter')}
  assert.equal(buttons.length,4);buttons[0].click();assert.equal(p.fieldWeapons[0].model,'pistol');
  const confirm=buttons[1];confirm.click();confirm.click();assert.equal(p.fieldWeapons[0].model,'smg');assert.ok(root.hidden);
 }
});

test('R1 | event excludes reserved map offer, maxed pair keeps tactical support',()=>{
 const {G,p,t,a}=setup();t.open();const [reserved]=t.state.models;t.close();
 a.offer({id:'first',seed:17,kind:'elite',player:p});a.claimAll(p);
 const [event]=a.state.pending.models;assert.notEqual(event,reserved);assert.ok(a.choose(event));
 assert.ok(t.open());assert.equal(t.state.models[0],reserved);assert.ok(t.close());
 for(const w of p.fieldWeapons)w.level=6;
 a.offer({id:'last',seed:17,kind:'boss',player:p});
 assert.equal(a.claim('last',p).outcome,'tactical');
});
test('R1 | point reachable on 4 sectors x 16 seeds, no ticket candidates removed',()=>{
 const S=require('../js/world/scene-p1-maps'),{G,p,t,env}=setup();
 G.MapTrial.enabled=true;G.U={norm:(x,y)=>{const n=Math.hypot(x,y)||1;return [x/n,y/n]}};
 for(const f of ['core/camera','systems/pathing'])vm.runInContext(fs.readFileSync(require.resolve('../js/'+f+'.js'),'utf8'),env);
 for(const sector of [1,2,3,4])for(const seed of [1,7,1337,525676201,71,12,31,401,927,2468,8191,88421,9345,97,120,39]){
  const key='m0'+sector,m=S.generate(key,seed,require('../'+S.configs[key].file)),f=m.fixture.p1full;
  Object.assign(p,m.entry,{r:12});G.World={TS:32,fixture:m.fixture,walkable:(x,y)=>!S.blocked(f,(x+.5)*32,(y+.5)*32,12),isFree:(x,y,r)=>!S.blocked(f,x,y,r)};
  G.Path.clear();G.Path.update(1,[p]);t.reset(m,{player:p,seed,sector});
  const q=t.state.point;assert.ok(q&&G.Path.reachable(q.x,q.y,p)&&G.World.isFree(q.x,q.y,18),key+' '+seed);
  assert.equal(m.chestCandidates.length,6);
 }
});

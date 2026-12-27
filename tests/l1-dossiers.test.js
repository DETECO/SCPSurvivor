const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
function setup(){
 const nodes={},make=()=>({dataset:{},classList:{toggle(){}},children:[],setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},replaceChildren(...a){this.children=a},append(...a){this.children.push(...a)}});
 const document={getElementById:id=>nodes[id]??=make(),createElement:make};
 const G={MapTrial:{expanded:true,infinite:true},Settings:{get:()=>false,fx:2}};
 const env={G,document,URLSearchParams,Math:Object.create(Math)};
 for(const file of ['data/playable-arsenal','systems/field-stats','systems/field-upgrades','data/rift-power-tuning','systems/rift-powers','ui/dossiers'])vm.runInNewContext(read('js/'+file+'.js'),env);
 const player={fieldWeapons:[{id:'a',model:'shotgun',level:2}],tempStats:{}};
 return {G,player,env,nodes,document};
}
function isolate(env,s){
 const start=s.indexOf('    const showCards ='),end=s.indexOf('    const armament=',start);
 assert(start>0&&end>start);
 const check=s.includes('function levelChanged')?s.slice(s.indexOf('  function levelChanged'),s.indexOf('  function tick(player')):'';
 return vm.runInNewContext('(()=>{const el=id=>document.getElementById(id);let cardSignature=null;'+check+';return (s,player,w)=>{'+s.slice(start,end)+'}})()',env);
}
if(require.main===module){
 test('L1 | 12 models, 60 eligible ranks, actual art, MAX, excluded fusion and transparent draw',()=>{
  const {G,player,env}=setup(),A=G.PlayableArsenal,D=G.LevelFiles,card=G.FieldUpgrades.candidates(player)[0];
  env.Math.random=()=>{throw Error('presentation consumed RNG')};
  assert.equal(A.ids().length,12);
  for(const model of A.ids())for(let level=1;level<6;level++){
   const copy=Object.freeze({model,level,id:'A'}),v=D.describe(card,{fieldWeapons:[copy,{model:'F24',level:1}]});
   assert.equal(v.name,A.get(model).name);assert.equal(v.bars,level+1);assert(v.effect);assert(read(v.weapon).length);
   assert(!D.face(v,0).includes('undefined'));
   if(level===5)assert.equal(v.detail,A.get(model).extra);
  }
  player.fieldWeapons.push({id:'b',model:'shotgun',level:1});
  assert.equal(D.describe(card,player).name,'Arma al azar');
  player.fieldWeapons[0].level=6;assert.equal(D.describe(card,player).rank,'NV 1 → 2');
 });
 test('L1 | general increments, 5+extra, saturation fallback and 25 power upgrades',()=>{
  const {G,player}=setup(),D=G.LevelFiles;
  for(let i=0;i<6;i++){
   for(const k of G.FieldStats.temporaryKeys)player.tempStats[k]=i;
   const pool=G.FieldUpgrades.candidates(player).filter(c=>c.category==='general');assert.equal(pool.length,8);
   for(const c of pool){const v=D.describe(c,player);assert.equal(v.bars,i+1);assert.equal(v.rank,i===5?'EXTRA':(i+1)+'/5');assert(v.effect)}
  }
  for(const k of G.FieldStats.temporaryKeys)player.tempStats[k]=6;
  player.fieldWeapons[0].level=6;
  for(const c of G.FieldUpgrades.offer(player))assert.equal(D.describe(c,player).family,'aid');
  const catalog=G.RiftPowers.catalog;
  for(const p of catalog)for(let rank=1;rank<=5;rank++){
   G.RiftPowers={catalog,state:{owned:[{id:p.id,rank}]}};
   const v=D.describe({key:'rift-power:'+p.id},player);assert(v.effect.includes('→'));assert(!D.face(v,0).includes('undefined'));
  }
 });
 test('L1 | live UI block, repeated frame, queue, same-key stale closures, calm and low effects',()=>{
  const {G,player,env,nodes}=setup(),paint=isolate(env,read('js/ui/technical-ui.js'));
  const offer=()=>G.FieldUpgrades.candidates(player).slice(0,3);
  const s={phase:'levelup',pending:1,nextUpgradeLevel:2,cards:offer()};
  const calls=[];G.Expedition={state:s,choose(i){calls.push(i);s.cards=offer();s.nextUpgradeLevel++}};
  paint(s,player);const host=nodes['upgrade-cards'],first=host.children[0];
  assert.equal(host.children.length,3);assert(first['aria-label'].includes('Escopeta'));
  paint(s,player);assert.equal(host.children[0],first);
  first.onclick();first.onclick();assert.deepEqual(calls,[0]);
  G.Settings.get=()=>true;paint(s,player);assert.equal(nodes['field-upgrades'].dataset.motion,'off');
  const old=host.children[1];s.cards=offer();G.Settings.get=()=>false;G.Settings.fx=0;paint(s,player);
  assert.notEqual(old,host.children[1]);old.onclick();assert.deepEqual(calls,[0]);
  assert.equal(nodes['field-upgrades'].dataset.motion,'low');
  host.children[2].onclick();assert.deepEqual(calls,[0,2]);
  s.phase='combat';paint(s,player);assert(nodes['field-upgrades'].hidden);
 });
}
module.exports={setup,isolate,read};
if(require.main===module)test('L1 | 180 XP, two queued choices, stale click ignored, return to boss',()=>{
 const {G,env,nodes,player}=setup(),src=read('js/systems/expedition.js'),entity=read('js/entities/player.js');
 const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)};
 const controls=[];G.Touch={reset(){controls.push('touch')}};G.Input={reset(){controls.push('keys')}};
 env.Math.random=()=>0;
 env.pl=Object.assign(player,{level:1,xp:0,xpNext:62,xpMul:1,maxHp:100,hp:90});
 vm.runInNewContext('class Player{'+slice(entity,'static xpFor(','cy()')+slice(entity,'gainXp(amount','hasItem(id)')+'};pl.gainXp=Player.prototype.gainXp',env);
 G.Expedition=vm.runInNewContext("(()=>{let pending=0,pendingXp=0,phase='boss',resumePhase='',cards=[],upgradesApplied=0;"+
  slice(src,'function promptUpgrade()','function gather()')+slice(src,'function choose(index)','function ready()')+
  'return {get state(){return {cards,pending,pendingXp,phase,nextUpgradeLevel:pl.level}},collect,choose}})()',env);
 const tick=isolate(env,read('js/ui/technical-ui.js')),run=G.Expedition;
 run.collect({kind:'xp',value:180});assert.equal(run.state.pendingXp,118);assert.equal(run.state.phase,'levelup');
 tick(run.state,player);const b=nodes['upgrade-cards'].children[1];b.onclick();assert.equal(player.level,3);
 b.onclick();assert.equal(run.state.pendingXp,17);tick(run.state,player);
 assert.notEqual(nodes['upgrade-cards'].children[1],b);nodes['upgrade-cards'].children[1].onclick();
 assert.equal(player.xp,17);assert.equal(run.state.phase,'boss');assert.equal(run.state.pending,0);
 assert.equal(controls.length,8);tick(run.state,player);assert(nodes['field-upgrades'].hidden);
});

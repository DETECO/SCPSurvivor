'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const D=require('../js/systems/scene-darkness');
const pl={x:0,y:0};
function setup(){
 const items=[],props=[],models={gun:{family:'ranged'},club:{family:'melee'}};
 let checks=0;
 const block=(x,y)=>{checks++;return x>24&&x<32&&y>0?'wall':y<-30&&x<0?{destructible:true}:null};
 const G={MapTrial:{infinite:true},EnemyMgr:{all:()=>items},World:{projectileBlock:block,propsInCircle:()=>props},
 FieldCatalog:{models},FieldStats:{weapon:(p,c)=>({...models[c.model],range:320})}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../js/systems/field-combat'),'utf8'),{G});
 return {items,props,block,aim:c=>G.FieldCombat.targetFor(pl,c),checks:()=>checks};
}
test('clear horde: just one ray to the selected enemy, even with 80 targets',()=>{
 const {items,aim,checks}=setup();
 for(let i=79;i>=0;i--)items.push({x:40+3*i,y:0});
 assert.equal(aim({model:'gun'}),items[79]);assert.equal(checks(),5);
});
test('stable targeting, lock, obstructed enemies, props and melee match the exhaustive order',()=>{
 const {items,aim,block,props}=setup();
 let seed=1793;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const d=e=>Math.hypot(e.x,e.y),rank=e=>d(e)<=80?0:e.boss?1:2;
 props.push({x:15,y:5,hp:1,solid:true,destructible:true});
 for(let i=0;i<1000;i++){
  items.length=0;const melee=i%2;
  for(let j=0;j<i%81;j++)items.push({x:Math.floor(rand()*700)-350,y:Math.floor(rand()*700)-350,boss:rand()<.1,dead:rand()<.15});
  const old=items[Math.floor(rand()*items.length)];
  const c={model:melee?'club':'gun',_aimTarget:old};
  const list=items.filter(e=>{
   if(e.dead||d(e)>320)return false;
   for(let s=8;;s+=8){
    const f=s>=d(e)?1:s/d(e),b=block(e.x*f,e.y*f);
    if(b&&(melee||!b.destructible))return false;
    if(f===1)return true;
   }
  }).sort((a,b)=>rank(a)-rank(b)||d(a)-d(b));
  const best=list[0],locked=list.includes(old)&&rank(old)===rank(best)&&d(best)>.8*d(old);
  assert.equal(aim(c),locked?old:best||(melee?null:props[0]));
  assert.equal(c._aimTarget,locked?old:best||null);
 }
});
test('fixed lamp reuses only valid geometry and separates radii, maps, moving sources and rifts',()=>{
 const lamp={x:40,y:40}, f={p1full:{boxes:[{x:50,y:40,w:20,h:30}]},staticNavigation:true};
 const a=D.lampPolygon(f,lamp,110);
 assert.deepEqual(a,D.visibility(lamp,0,Math.PI,110,D.segmentsFor(f,lamp,110)));
 assert.equal(a,D.lampPolygon(f,lamp,110));
 assert.notEqual(a,D.lampPolygon(f,lamp,160));
 lamp.x++;assert.notEqual(a,D.lampPolygon(f,lamp,110));
 const b=D.lampPolygon(f,lamp,110);f.p1full.boxes=[];
 assert.notEqual(b,D.lampPolygon(f,lamp,110));
 assert.notEqual(D.lampPolygon(null,lamp,110),D.lampPolygon(null,lamp,110));
});

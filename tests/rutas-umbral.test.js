'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const scene=require('../js/world/scene-p1-maps.js');
const G={U:{norm(x,y){const n=Math.hypot(x,y)||1;return [x/n,y/n];}}};
for(const file of ['data/field-catalog','systems/pathing']){
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+file+'.js'),'utf8'),{G,performance});
}
const speed=Math.min(...Object.values(G.FieldCatalog.soldiers).map(s=>s.speed));
const W=240,H=160,T=32;
const center=({x,y})=>({x:(x+.5)*T,y:(y+.5)*T});
const at=p=>Math.floor(p.y/T)*W+Math.floor(p.x/T);
const make=(id,seed)=>scene.generate(id,seed,require('../'+scene.configs[id].file));

// Cardinal travel only. The path budget excludes shooting, sprint and pickups.
// A 30-pixel clearance grid is rechecked by walking each path with swept feet.
function navigatorFor(f){
  const open=new Uint8Array(W*H);
  for(let i=0;i<open.length;i++){
    open[i]=+!scene.blocked(f,(i%W+.5)*T,(Math.floor(i/W)+.5)*T,30);
  }
  return (start,goal,closure)=>{
    const from=at(start),to=at(goal),prev=new Int32Array(W*H).fill(-1),q=new Int32Array(W*H);
    let head=0,tail=1;
    q[0]=from;prev[from]=from;
    assert.ok(open[from]&&open[to],'anchor not clear');
    while(head<tail&&prev[to]===-1){
      const i=q[head++];
      for(const n of [i-1,i+1,i-W,i+W]){
        if(prev[n]!==-1||!open[n])continue;
        if(closure&&Math.abs(n%W-closure.x)<=5&&Math.abs(Math.floor(n/W)-closure.y)<=5)continue;
        prev[n]=i;q[tail++]=n;
      }
    }
    assert.notEqual(prev[to],-1,'no route around '+JSON.stringify(closure));
    const actor={...goal,r:18};
    let steps=0;
    for(let i=to;i!==from;i=prev[i]){
      const dx=prev[i]%W-i%W,dy=Math.floor(prev[i]/W)-Math.floor(i/W);
      assert.equal(scene.move(f,actor,dx*T,dy*T),false);
      steps++;
    }
    assert.equal(at(actor),from);
    return steps*T/speed;
  };
}

for(const [index,id] of scene.ids.entries()){
  test(id+' | approach, final run, bypasses and swept collision',()=>{
    let approach=0,retreat=0,bypass=0;
    for(const seed of [1,7,1337,525676201]){
      const m=make(id,seed),f=m.fixture.p1full,walk=navigatorFor(f);
      assert.equal(m.rooms.length,[8,7,6,9][index]);
      assert.equal(m.chestCandidates.length,6);
      assert.equal(new Set(m.chestCandidates.map(at)).size,6);
      assert.ok(f.crossings.length>=3);
      assert.ok(walk(m.entry,m.terminalAnchor)<3);
      // Test usable routes to the rewards, not just the empty anchor tile.
      for (const chest of m.chestCandidates) {
        walk(m.entry,chest);
        walk(chest,m.exit);
      }
      walk(m.terminalAnchor,m.routeAnchor);
      approach=Math.max(approach,walk(m.entry,m.bossSpawn));
      retreat=Math.max(retreat,walk(m.bossSpawn,m.exit));
      for(const p of f.crossings){
        assert.equal(scene.blocked(f,center(p).x,center(p).y,30),false);
        bypass=Math.max(bypass,walk(m.entry,m.exit,p));
      }
      const wall=f.blocks.find(b=>b.id.includes('-ruta-'));
      const vertical=wall.h>wall.w;
      const e=center({x:wall.x-(vertical?2:0),y:wall.y-(vertical?0:2)});
      e.r=12;
      assert.ok(!scene.blocked(f,e.x,e.y,e.r));
      assert.ok(scene.move(f,e,vertical?160:0,vertical?0:160));
      assert.ok((vertical?e.x:e.y)<=(vertical?wall.x:wall.y)*T-e.r);
    }
    assert.ok(approach<60&&retreat<15&&bypass<75);
    console.log(id,'max walking seconds, 4 seeds',JSON.stringify({approach,retreat,bypass}));
  });
  test(id+' | 80 pursuers can advance around a strategic crossing',()=>{
    const m=make(id,71),f=m.fixture.p1full;
    G.World={TS:T,fixture:m.fixture,walkable:(x,y)=>!scene.blocked(f,(x+.5)*T,(y+.5)*T,12)};
    const player={...center(f.crossings[0]),fieldMode:true};
    G.Path.clear();G.Path.update(1,[player]);
    const distance=e=>Math.hypot(player.x-e.x,player.y-e.y);
    const crowd=m.spawnPoints.filter(p=>distance(p)>220&&G.Path.reachable(p.x,p.y,player))
      .sort((a,b)=>distance(a)-distance(b)).slice(0,80).map(p=>({...p,r:12,start:distance(p)}));
    assert.equal(crowd.length,80);
    let detours=0;
    for(let tick=0;tick<20;tick++)for(const e of crowd){
      const vector=G.Path.dirFor(e,player);
      if(!tick&&vector)detours++;
      const [dx,dy]=vector||G.U.norm(player.x-e.x,player.y-e.y);
      scene.move(f,e,dx*6,dy*6);
      assert.equal(scene.blocked(f,e.x,e.y,e.r),false);
    }
    const closer=crowd.filter(e=>e.start-distance(e)>50).length;
    assert.ok(closer>=60&&detours>0,id+' '+closer+' closer, '+detours+' detouring');
    console.log(id,'closer',closer,'detours',detours);
  });
}

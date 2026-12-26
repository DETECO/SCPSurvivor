const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs');
const G={};
new Function('G',fs.readFileSync(require.resolve('../js/ui/archivo-operator.js'),'utf8'))(G);
const {pose,W,H,create}=G.ArchivoOperator;
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const actors=['guard','medic'];
function sprite(){
  const render=create(),ctx={
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData(img){this.color=new Uint32Array(img.data.buffer).slice()}
  };
  return (...args)=>({pose:render(ctx,...args),color:ctx.color});
}
test('both operators have finite joint positions throughout every clip',()=>{
  for(const role of actors)for(const clip of ['','draw','holster','reload','radio','kit','scan','lookBack']){
    for(let i=0;i<=125;i++){
      const p=pose(role,clip,i/125,i/30);
      for(const v of [p.breath,p.grip,...p.feet,...p.rainHits,...p.arms.flatMap(a=>[a.a,a.elbow,a.b]),...p.legs.map(l=>l.knee)])
        assert.ok(v.every(Number.isFinite),role+' '+clip);
      assert.ok(p.grip[0]>-74&&p.grip[0]<286&&p.grip[1]>0&&p.grip[1]<475);
      for(const arm of p.arms){
        assert.ok(distance(arm.a,arm.elbow)<83);
        assert.ok(distance(arm.b,arm.elbow)<81);
      }
    }
  }
});
test('weapon transfers at the holster without a position or orientation pop',()=>{
  for(const role of actors)for(const clip of ['draw','holster','reload','lookBack'])for(const t of [.18,.86]){
    const a=pose(role,clip,t-.0001,10),b=pose(role,clip,t+.0001,10);
    assert.notEqual(a.weaponInHand,b.weaponInHand);
    assert.ok(distance(a.grip,b.grip)<.3);
    assert.ok(distance(a.gun[0],b.gun[0])<.3);
    assert.ok(distance(a.gun[2],b.gun[2])<.01);
  }
  assert.ok(pose('guard','draw',.61,10).grip[1]<pose('guard','draw',0,10).grip[1]-50);
});
test('head leads chest and hips, feet step separately, and profile remains a solid volume',()=>{
  for(const role of actors){
    const get=t=>pose(role,'lookBack',t,t*4.15);
    const a=get(0),b=get(.14),back=get(.5),end=get(1);
    assert.ok(b.look-a.look>b.yaw-a.yaw&&b.yaw-a.yaw>b.pelvis-a.pelvis);
    assert.ok(back.back&&!back.breathVisible&&end.breathVisible&&!end.back);
    assert.equal(back.weaponInHand,true);
    let profile=0;
    for(let i=1;i<=125;i++){
      const p=get(i/125),prev=get((i-1)/125);
      for(const key of ['yaw','look','pelvis'])assert.ok(Math.abs(prev[key]-p[key])<.13);
      for(const joint of [p.torso,p.skull,p.belt]){
        for(const axis of joint.slice(1))assert.ok(Math.abs(Math.hypot(...axis)-1)<1e-6);
        assert.ok(Math.abs(joint[3][2])<=1);
      }
      if(Math.abs(p.torso[3][2])<.15)profile++;
      assert.ok(p.legs.some(l=>l.ankle[1]>434.6));
    }
    assert.ok(profile>=5);
    for(const i of [0,1]){
      assert.ok(distance(a.feet[i],back.feet[i])>60);
      assert.ok(distance(a.feet[i],end.feet[i])<.01);
    }
  }
});
test('actual pixels cover the body from all sides without clipping or a one-frame flip',()=>{
  const draw=sprite();
  for(const role of actors){
    let prev;
    for(let i=0;i<=125;i++){
      const {color}=draw(role,'lookBack',i/125,i/30);
      let count=0,change=0;
      for(let j=0;j<color.length;j++){
        if(color[j]){
          count++;
          assert.ok(j%W>0&&j%W<W-1&&j>=W&&j<W*(H-1),'clipped '+role+' '+i);
        }
        if(prev&&!!prev[j]!==!!color[j])change++;
      }
      assert.ok(count>12000&&change<count*.23,[i,count,change]);
      prev=color;
    }
  }
});
test('lamp and flash alter material response, not the silhouette or operator selection',()=>{
  const draw=sprite(),frame=(role,light)=>draw(role,'',0,0,light).color;
  const dark=frame('guard',{amber:.1}),lit=frame('guard',{amber:1}),flash=frame('guard',{flash:1}),medic=frame('medic',{});
  for(const b of [lit,flash,medic]){
    let n=0;
    for(let i=0;i<dark.length;i++){
      if(b!==medic)assert.equal(!!b[i],!!dark[i]);
      if(b[i]!==dark[i])n++;
    }
    assert.ok(n>3000);
  }
});

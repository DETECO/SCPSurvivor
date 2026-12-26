const test=require('node:test'),assert=require('node:assert/strict');
const G={};
new Function('G',require('node:fs').readFileSync(require.resolve('../js/ui/archivo-operator.js'),'utf8'))(G);
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
function local([o,...axes],point){
  return axes.map(axis=>axis.reduce((s,v,i)=>s+v*(point[i]-o[i]),0));
}
for(const role of ['guard','medic']){
  test(role+' | both tails stay behind the shoulder and clear of visor, pack and canvas',()=>{
    const draw=G.ArchivoOperator.create();
    let prev=null,margin=180;
    for(let i=0;i<=249;i++){
      const t=i/60;
      const body=draw(ctx,role,'lookBack',t/4.15,t,{wind:Math.sin(t*2.7),storm:.8});
      assert.equal(body.scarf.length,2);
      body.scarf.forEach((strip,k)=>strip.forEach((row,j)=>row.forEach((pt,r)=>{
        const [x,y,z]=local(body.torso,pt);
        const [fx,fy,fz]=local(body.skull,pt);
        margin=Math.min(margin,180-Math.abs(pt[0]));
        assert.ok(x<0 && z< -26 && (y< -20||z< -87),'back clearance');
        assert.ok(fy>14||fz<20||Math.abs(fx)>34,'visor');
        if(prev)assert.ok(Math.hypot(...pt.map((v,c)=>v-prev[k][j][r][c]))<9,'jump at '+i);
      })));
      prev=body.scarf;
    }
    console.log(role,'minimum horizontal margin (px)',margin*.6);
    assert.ok(margin>3);
  });
}
test('a gust reaches the two hems at different times and does not carry over across roles',()=>{
  const draw=G.ArchivoOperator.create(),still=G.ArchivoOperator.create();
  for(let i=0;i<38;i++){
    const a=draw(ctx,'guard','',0,i/60,{wind:i>=12?1:0});
    const b=still(ctx,'guard','',0,i/60);
    for(let k=0;k<2;k++){
      assert.deepEqual(a.scarf[k][0],b.scarf[k][0]);
      if(i<32||k&&i<37)assert.deepEqual(a.scarf[k][14],b.scarf[k][14]);
      if(!k&&i===36)assert.notDeepEqual(a.scarf[k][14],b.scarf[k][14]);
    }
  }
  assert.deepEqual(draw(ctx,'medic','',0,.7).scarf,still(ctx,'medic','',0,.7).scarf);
});

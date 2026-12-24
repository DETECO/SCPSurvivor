const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync(require.resolve('../js/ui/archivo-live.js'),'utf8');
// Isolate the production rig from the animation scheduler and DOM. Check
// every transformed piece and the emitted attachment coordinates; visual
// browser comparisons remain a separate integration check.
function fixture(){
  const start=code.indexOf('  function rig(img){');
  const end=code.indexOf('  function init(root,ready,operator){');
  assert.ok(start>=0&&end>start);
  function context(){
    let depth=0,draws=0;
    const numbers=args=>assert.ok(args.every(Number.isFinite),'invalid drawing coordinate');
    return {
      beginPath(){},lineTo(...args){numbers(args)},closePath(){},clip(){},
      drawImage(img,...args){assert.ok(img);numbers(args);draws++},
      clearRect(...args){numbers(args)},fillRect(...args){numbers(args)},
      translate(...args){numbers(args)},rotate(...args){numbers(args)},scale(...args){numbers(args)},transform(...args){numbers(args)},
      save(){depth++},restore(){assert.ok(depth>0);depth--},
      get depth(){return depth},get draws(){return draws}
    };
  }
  const document={createElement:()=>({getContext:context}),querySelector:()=>null};
  const render=vm.runInNewContext('(()=>{const clamp=x=>Math.max(0,Math.min(1,x));function ease(x){x=clamp(x);return x*x*(3-2*x);}'+code.slice(start,end)+'return rig({width:212,height:475});})()',{document});
  return {render,context:context()};
}
test('operator poses render finite coordinates and return balanced canvas transforms',()=>{
  const {render,context}=fixture();
  for(const role of ['guard','medic'])for(const action of ['','idle','draw','holster','reload','scan','radio','kit','alert','lookBack']){
    for(let i=0;i<=100;i++){
      const p=render(context,role,action,i/100,6*i/100);
      for(const k of ['breathX','breathY','gripX','gripY'])assert.ok(Number.isFinite(p[k]),k);
      assert.ok(p.gripX>=0&&p.gripX<=212&&p.gripY>=0&&p.gripY<=475);
      assert.equal(context.depth,0);
    }
  }
  assert.ok(context.draws>3000);
});
test('the pistol transfers between holster and hand at a continuous grip position',()=>{
  const {render,context}=fixture();
  for(const action of ['draw','holster','reload'])for(const t of [.18,.86]){
    const a=render(context,'guard',action,t-.0001,10);
    const b=render(context,'guard',action,t+.0001,10);
    assert.notEqual(a.weaponInHand,b.weaponInHand);
    assert.ok(Math.hypot(a.gripX-b.gripX,a.gripY-b.gripY)<.2);
  }
  const rest=render(context,'guard','draw',0,10),drawn=render(context,'guard','draw',.61,10);
  assert.equal(rest.weaponInHand,false);assert.equal(drawn.weaponInHand,true);
  assert.ok(drawn.gripY<rest.gripY-50);
});
test('lookBack presents the rear silhouette and hides the frontal breath anchor',()=>{
  const {render,context}=fixture();
  for(const role of ['guard','medic']){
    assert.equal(render(context,role,'lookBack',0,0).back,false);
    const back=render(context,role,'lookBack',.5,2);
    assert.equal(back.back,true);
    assert.equal(back.breathVisible,false);
    const front=render(context,role,'lookBack',1,4);
    assert.equal(front.back,false);
    assert.equal(front.breathVisible,true);
  }
});

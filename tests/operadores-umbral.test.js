const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function surface(){
  const pixels=new Array(48*48).fill(null);
  return {pixels,save(){},restore(){},fillRect(x,y,w,h) {
    assert([x,y,w,h].every(Number.isInteger));
    assert(x>=0 && y>=0 && x+w<=48 && y+h<=47,'art exceeds the foot anchor');
    for(let v=y;v<y+h;v++)pixels.fill(this.fillStyle,48*v+x,48*v+x+w);
  }};
}
function render(){
  const G={Sprites:{white:layer=>({white:layer})}};
  const document={createElement(){const ctx=surface();return {getContext:()=>ctx};}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/ui/operadores-umbral.js'),'utf8'),{G,document});
  return G.OperadoresUmbral;
}
test('Six distinct 48 px operators have eight views and grounded walk cycles',()=>{
  const art=render(),models=new Set();
  for(const id of ['guardia','medico','apoyo','apoyo_delgada','apoyo_fitness','apoyo_curvy']){
    const views=new Set();
    for(let dir=0;dir<8;dir++){
      const ctx=surface();
      assert(art.preview(ctx,id,dir));
      views.add(ctx.pixels.join(','));
      if(dir===0)models.add(ctx.pixels.join(','));
      if(dir===0&&id==='guardia')assert(ctx.pixels.includes('#ff9c36'));
      if(dir===0&&id==='medico')assert(ctx.pixels.includes('#3afadc'));
      for(let frame=0;frame<4;frame++){
        const moving=surface();
        art.preview(moving,id,dir,frame,true);
        assert(moving.pixels.slice(44*48,47*48).some(Boolean));
      }
    }
    assert.equal(views.size,8);
  }
  assert.equal(models.size,6);
});
test('Independent pose layers, cache, hurt mask, original size and fallback',()=>{
  const art=render(),calls=[];
  const ctx={drawImage(...args){calls.push(args);}};
  const pose={n:32,dir:2,move:1,step:1};
  assert.equal(art.draw(ctx,'unknown',pose,false),false);
  assert(art.draw(ctx,'guardia',pose,false));
  art.draw(ctx,'guardia',{...pose,dir:3},false);
  art.draw(ctx,'guardia',pose,true);
  assert.equal(calls.length,6);
  assert.equal(calls[0][0],calls[2][0]);
  assert.notEqual(calls[1][0],calls[3][0]);
  assert.equal(calls[4][0].white,calls[0][0]);
  assert.equal(calls[5][0].white,calls[1][0]);
  for(const [,x,y,w,h] of calls){
    assert.equal(w,32);assert.equal(h,32);assert.equal(x,0);assert.equal(y+47*h/48,31);
  }
});

'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(fx=2,calm=false){
 const G={Settings:{fx,get:key=>key==='calm'&&calm},Camera:{sees:()=>true}};
 const math=Object.create(Math);math.random=()=>assert.fail('visual RNG');
 vm.runInNewContext(fs.readFileSync(require.resolve('../js/systems/spawn-seam.js'),'utf8'),{G,Math:math});
 const trace=[];
 const ctx={save(){},restore(){},fillRect(...args){trace.push([this.fillStyle,this.globalAlpha,...args])}};
 const frame=t=>{trace.length=0;G.SpawnSeam.draw(ctx,t);return JSON.stringify(trace)};
 return {G,fx:G.SpawnSeam,frame};
}
test('fisura | sin anticipación, anclada al alta y congelada con el reloj',()=>{
 const {G,fx,frame}=fixture(),e={x:84,y:210};
 assert.equal(frame(0),'[]');fx.open(e,3);
 const a=frame(3.1);e.x=700;assert.equal(a,frame(3.1));assert.notEqual(a,'[]');
 assert.notEqual(a,frame(3.4));
 G.Camera.sees=()=>false;assert.equal(frame(3.42),'[]');
 G.Camera.sees=()=>true;assert.notEqual(frame(3.65),'[]');
 assert.equal(frame(4.5),'[]');assert.equal(fx.count,0);
 fx.open(e,7);fx.clear();assert.equal(frame(7.2),'[]');
});
test('fisura | ráfaga limitada, menos movimiento, coste acotado',()=>{
 for(const [q,calm,limit] of [[0,false,2],[1,false,4],[2,false,6],[2,true,2]]){
  const {fx,frame}=fixture(q,calm);
  for(let i=0;i<100;i++)fx.open(Object.freeze({x:i*50,y:60}),0);
  assert.equal(fx.count,limit);
  const commands=JSON.parse(frame(.32));
  assert.ok(commands.length>0&&commands.length<=limit*135);
  assert.equal(commands.some(a=>a[0]==='#ffc16d'),!calm&&q>0);
  assert.ok(commands.every(a=>a.slice(1).every(Number.isFinite)&&a[1]>=0&&a[1]<=1));
  assert.equal(frame(2),'[]');
  console.log('quality',q,'calm',calm,'max live',limit,'draws at .32 s',commands.length);
 }
});

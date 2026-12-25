const test=require('node:test'),assert=require('node:assert/strict');
const G={SceneDarkness:require('../js/systems/scene-darkness.js'),World:{}};
require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../js/world/scene-umbral.js'),'utf8'),{G});
function projection(x,y,aim,boxes=[]){
 G.World.fixture={p1full:{boxes}};
 let length=0,angle;
 const c={save(){},restore(){},translate(){},rotate(a){angle=a},scale(){},beginPath(){},lineTo(){},moveTo(){},fill(){},createLinearGradient(a,b,n){length=n;return {addColorStop(){}}}};
 G.Umbral.shadows(c,[{anim:{},def:{},hp:1,x,y:y+18,visualBodyH:40}],new Set(),{_sceneFlashlight:{x:0,y:0,aim}});
 return {length,angle};
}
test('la sombra sigue al haz en ocho direcciones',()=>{
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,s=projection(100*Math.cos(a),100*Math.sin(a),a);
  assert.ok(s.length>40&&Math.cos(a-s.angle)>.999);
 }
});
test('fuera del haz o tras un muro solo queda la sombra ambiental',()=>{
 assert.equal(projection(100,0,Math.PI).length,0);
 assert.equal(projection(100,0,0,[{x:40,y:-30,w:10,h:60}]).length,0);
});
test('el muro posterior corta la proyección',()=>{
 assert.equal(projection(100,0,0,[{x:120,y:-30,w:10,h:60}]).length,20);
});

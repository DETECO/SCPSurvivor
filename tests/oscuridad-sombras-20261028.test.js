const {test}=require('node:test'),assert=require('node:assert/strict');
const light=require('../js/systems/scene-darkness.js');
test('mapa: luz normal hasta 2:00 y oscuridad creciente hasta 5:00',()=>{
 assert.equal(light.mapDarkness(0),0);assert.equal(light.mapDarkness(120),0);
 assert.ok(light.mapDarkness(180)>0);assert.ok(light.mapDarkness(240)>light.mapDarkness(180));
 assert.ok(light.mapDarkness(300)>.7);assert.equal(light.mapDarkness(400),light.mapDarkness(300));
});
test('montaje de la linterna progresa con el reloj de juego',()=>{
 const start=120+180*.12/.82;
 assert.equal(light.equipProgress(start,false),0);assert.ok(light.equipProgress(start+.3,false)>0);assert.equal(light.equipProgress(start+1,false),1);
 assert.equal(light.equipProgress(0,true),0);assert.equal(light.equipProgress(1,true),1);
});
test('el pilar detiene el haz y no bloquea rayos que lo rodean',()=>{
 const edges=light.rectEdges({x:50,y:-10,w:20,h:20});
 assert.ok(Math.abs(light.rayDistance({x:0,y:0},0,200,edges)-50)<1e-8);
 assert.equal(light.rayDistance({x:0,y:0},Math.PI/3,200,edges),200);
 const points=light.visibility({x:0,y:0},0,.7,200,edges);
 assert.ok(points.some(p=>p.distance<55));assert.ok(points.some(p=>p.distance>150));
});
test('las luces cercanas del escenario se limitan a las visibles',()=>{
 const fixture={p1full:{lights:[{x:25,y:25},{x:70,y:30},{x:900,y:900}]}},camera={w:100,h:100,left:()=>0,top:()=>0};
 assert.equal(light.ambientLights(fixture,camera).length,2);
});
test('el 25 % se sortea una vez con una fuente independiente',()=>{
 assert.equal(light.rollRift(()=>.2499),true);assert.equal(light.rollRift(()=>.25),false);
 let count=0;light.rollRift(()=>{count++;return .1});assert.equal(count,1);
});

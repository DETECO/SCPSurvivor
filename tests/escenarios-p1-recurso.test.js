'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const dir=path.resolve(__dirname,'../assets/scenarios/p1-fidelidad');
test('los atlas de muros conservan transparencia, dimensiones, piezas y huellas declaradas',()=>{
 const c=JSON.parse(fs.readFileSync(path.join(dir,'muros-p1-fidelidad-001.json'),'utf8'));assert.deepEqual(c.piezas.map(p=>p.id),['m01','m02','m03','m04']);
 for(const [meta,key] of [[c.imagen,'rectPx'],[c.imagenLateral,'rectLateralPx']]){const b=fs.readFileSync(path.join(dir,meta.archivo));
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.readUInt32BE(16),meta.anchoPx);assert.equal(b.readUInt32BE(20),meta.altoPx);assert.equal(b[25],6,'el PNG debe conservar canal alfa RGBA');
  assert.equal(crypto.createHash('sha256').update(b).digest('hex'),meta.sha256);
  for(const p of c.piezas){const [x,y,w,h]=p[key];assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=meta.anchoPx&&y+h<=meta.altoPx,p.id);}
 }
});

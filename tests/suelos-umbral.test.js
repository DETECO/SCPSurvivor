const test = require('node:test');
const assert = require('node:assert/strict');
const {paint} = require('../js/world/suelos-umbral.js');

// Record pixel coverage, including repeated transparent paint, on the same
// world grid for both resolutions. Clip each chunk as the browser canvas does.
function coverage(id, N, T) {
  const size=N*16, k=T/16, out=new Uint32Array(512*512);
  for(let cy=0;cy<32/N;cy++)for(let cx=0;cx<32/N;cx++){
    const ctx={
      save(){},restore(){},
      fillRect(x,y,w,h) {
        x/=k;y/=k;w/=k;h/=k;
        assert.ok([x,y,w,h].every(Number.isInteger));
        const c=parseInt(this.fillStyle.slice(1),16) ^ Math.round(this.globalAlpha*255);
        for(let j=Math.max(0,y);j<Math.min(size,y+h);j++) {
          for(let i=Math.max(0,x);i<Math.min(size,x+w);i++){
            const at=(cy*size+j)*512+cx*size+i;
            out[at]=Math.imul(out[at],31)+c;
          }
        }
      }
    };
    paint(ctx,cx,cy,N,T,{p1full:{id}},9381,[[12,14,36,28]]);
  }
  return out;
}

test('Umbral floor markings meet across chunks at both pixel resolutions',()=>{
  for(const id of ['m01','m02','m03','m04']){
    const full=coverage(id,32,32);
    assert.ok(full.some(v=>v));
    assert.deepEqual(coverage(id,16,16),full,id);
  }
});

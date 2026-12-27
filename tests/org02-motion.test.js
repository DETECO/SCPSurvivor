const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const G={};
for(const name of ['archivo-operator','gacha-chamber'])
  new Function('G',fs.readFileSync(require.resolve('../js/ui/'+name+'.js'),'utf8'))(G);
const {pose,create,W,H}=G.ArchivoOperator;
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(img){this.img=img.data}};
test('Guardia | continuidad del pivote y contacto de los pies a 60 muestras/s',()=>{
  let last,max=0,acc=0,prev;
  for(let i=0;i<=249;i++){
    const p=pose('guard','lookBack',i/249,2+i/60);
    const points=p.arms.flatMap(a=>[a.b,a.elbow]).concat(p.legs.map(l=>l.knee));
    assert.ok(p.legs.some(l=>l.ankle[1]>=434.6));
    if(last){
      const v=points.map((a,j)=>a.map((x,k)=>x-last[j][k]));
      max=Math.max(max,...points.map((a,j)=>distance(a,last[j])));
      if(prev)acc=Math.max(acc,...v.map((a,j)=>distance(a,prev[j])));
      prev=v;
    }
    last=points;
  }
  assert.ok(max<9&&acc<1,'max '+max+' acc '+acc);
});
test('Guardia | clips completos dentro del lienzo, sin salto al volver a reposo',()=>{
  for(const [clip,d] of Object.entries({lookBack:4.15,draw:4.2,reload:3.8,radio:3.4,scan:3.2,holster:4.2})){
    const draw=create();
    for(let i=0;i<=Math.ceil(30*d);i++){
      const t=Math.min(i/30,d);
      const p=draw(ctx,'guard',clip,t/d,t+2,{wind:.6*Math.sin(4*t),storm:.8});
      const pixels=new Uint32Array(ctx.img.buffer);
      for(let x=0;x<W;x++)assert.ok(!pixels[x]&&!pixels[(H-1)*W+x],clip+' vertical '+t);
      for(let y=0;y<H;y++)assert.ok(!pixels[y*W]&&!pixels[y*W+W-1],clip+' horizontal '+t);
      if(t===0||t===d){
        const rest=pose('guard','',0,t+2);
        for(const k of ['torso','skull','belt','gun'])p[k].forEach((v,j)=>assert.ok(distance(v,rest[k][j])<1e-5,clip+k));
      }
    }
  }
});
test('Guardia | extremos de tela a igual tiempo, muestreo 30 y 60',()=>{
  const draws=[create(),create()];let max=0;
  for(let i=0;i<250;i++){
    const t=i/60,light={wind:.6*Math.sin(4*t),storm:.74};
    const sample=j=>draws[j](ctx,'guard','lookBack',t/4.15,t,light).scarf;
    const a=sample(0);
    if(i%2===0){
      const b=sample(1);
      for(const k of [0,1])max=Math.max(max,distance(a[k][14][2],b[k][14][2]));
    }
  }
  console.log('max scarf delta',max);assert.ok(max<1);
});
test('Nimbo | amplitud, cambios de fase y encuadre estable',()=>{
  const C=G.GachaChamber;
  for(const jackpot of [true,false]){
    let prev=1.09;
    for(let i=0;i<=200;i++){
      const t=i/50,tr=C.motion(t,t,0,false,jackpot).object[0],s=+tr.match(/scale\(([^)]+)/)[1];
      assert.ok(Math.abs(s-prev)<.021);prev=s;
    }
    assert.deepEqual(C.motion(0,4,0,true,jackpot),C.motion(100,4,0,true,jackpot));
  }
  for(const size of [[390,844],[844,390]]){
    const rects=['pressure','unlock','open','reveal','result'].map(stage=>{
      const s={busy:true,results:[{item:'prueba',rarity:'exceptional'}],wallet:{gray:1,gold:0}};
      return C.view(C.layout(...size),'weapons',s,stage).svg.match(/<svg [^>]+>/)[0];
    });
    assert.equal(new Set(rects).size,1);
  }
});

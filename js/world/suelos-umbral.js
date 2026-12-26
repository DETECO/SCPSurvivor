/* Ground paint is baked once into each world chunk, below fog, actors and lights.
 * Layout uses a 16-pixel tile grid at both resolutions. Every mark is anchored
 * in world space so the edge of one chunk exactly meets the next. */
(function (root, factory) {
  const api = factory();
  if (root.G) root.G.SuelosUmbral = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(globalThis, () => {
  'use strict';
  const palettes = {
    m01: {ink:'#342b1f', line:'#ffcf5d', pale:'#ffe5a3', accent:'#365950'},
    m02: {ink:'#121e23', line:'#ffab32', pale:'#d6eeeb', accent:'#24343b'},
    m03: {ink:'#263123', line:'#c4da7e', pale:'#e4e2aa', accent:'#285740'},
    m04: {ink:'#322b31', line:'#e2dcd0', pale:'#fff1cd', accent:'#8b3836'}
  };
  const digits = [
    [14,27,27,27,27,27,14], [6,14,6,6,6,6,15], [14,27,3,6,12,24,31],
    [30,3,3,14,3,3,30], [3,7,15,27,31,3,3], [31,24,30,3,3,27,14],
    [14,24,24,30,27,27,14], [31,3,6,6,12,12,12], [14,27,27,14,27,27,14]
  ];

  function stream(x,y,seed) {
    let n = Math.imul(x,73856093) ^ Math.imul(y,19349663) ^ Math.imul(seed,83492791);
    return max => {
      n = (Math.imul(n,1664525) + 1013904223) >>> 0;
      return Math.floor(n * max / 4294967296);
    };
  }

  function paint(ctx, cx, cy, N, T, fixture, seed, zones) {
    const id = fixture?.p1full?.id, p = palettes[id];
    if (!p) return;
    const S = T/16, size = N*16, x0 = cx*size, y0 = cy*size;
    const dock = id==='m02', garden = id==='m03', archive = id==='m04';
    const inView = (x,y,w,h) => x+w>x0 && y+h>y0 && x<x0+size && y<y0+size;
    function rect(x,y,w,h,color,a) {
      if (!inView(x,y,w,h)) return;
      ctx.globalAlpha=a;
      ctx.fillStyle=color;
      ctx.fillRect((x-x0)*S,(y-y0)*S,w*S,h*S);
    }
    function grate(x,y) {
      rect(x-1,y-1,23,11,p.ink,.33);
      rect(x,y,21,10,'#a3aea3',.55);
      rect(x,y,21,9,'#263136',.75);
      rect(x+1,y+1,19,7,'#737769',.83);
      for(let i=0;i<8;i++) {
        rect(x+3+i*2,y+2,1,5,'#111921',.85);
        rect(x+3+i*2,y+7,1,1,'#c6d2be',.36);
      }
      for(const dx of [1,19])for(const dy of [1,7])rect(x+dx,y+dy,1,1,p.pale,.55);
    }
    function papers(x,y,r) {
      const count=2+r(3);
      for(let i=0;i<count;i++) {
        const px=x+r(22)-11, py=y+r(14)-7, w=5+r(4), h=5+r(3);
        rect(px+1,py+1,w,h,p.ink,.36);
        rect(px,py,w,h,'#d5c7a4',.83);
        rect(px,py,w-1,1,p.pale,.75);
        rect(px+w-1,py+h-2,1,2,p.pale,.8);
        rect(px+1,py+1,w-3,1,archive?p.accent:'#554c38',.48);
        rect(px+1,py+3,w-2,1,p.ink,.38);
      }
    }
    function sprig(x,y,r) {
      for(let i=0;i<7;i++) {
        const xx=x+r(14)-7, yy=y+r(8)-4;
        rect(xx-1,yy,4,2,'#203423',.46);
        rect(xx,yy-1,2,2,'#4f732e',.86);
        rect(xx+r(2),yy-2,1,2,'#bfc66b',.78);
      }
    }
    function fracture(x,y,r) {
      const sign=r(2)?1:-1;
      for(let i=0;i<11;i++) {
        const w=1+r(3);
        rect(x,y+1,w,1,p.pale,.19);
        rect(x,y,w,1,p.ink,.50);
        if(i===4) {
          for(let k=0;k<4;k++)rect(x+k,y-k*sign,2,1,p.ink,.39);
          if(garden)sprig(x,y,r);
        }
        x+=w-1; y+=sign;
      }
    }

    // Long broken guide lines run through the reception halls. The two digits
    // identify the sector shown in the HUD, independently of the visit order.
    function lane(x,top,bottom) {
      if(!inView(x-6,top,12,bottom-top))return;
      rect(x-4,top,7,bottom-top,p.accent,.52);
      rect(x-5,top,1,bottom-top,p.ink,.46);
      rect(x+4,top,1,bottom-top,p.pale,.44);
      const step=dock?10:16;
      for(let y=top;y<bottom;y+=step) {
        const r=stream(x,y,seed);
        if(dock) {
          for(let j=0;j<7;j++)rect(x-4+j,y+6-j,1,4,p.line,.84);
        }else{
          rect(x-2,y,2,15,p.line,.71);
          rect(x+1,y,1,4,p.pale,.51);
          if(y%64===top%64)rect(x-6,y,11,1,p.pale,.39);
        }
        for(let j=0;j<6;j++)rect(x-4+r(7),y+r(step),1+r(2),1+r(2),p.ink,.36);
      }
    }
    function stencil(x,y) {
      const r=stream(x,y,seed);
      const number=Number(id[2]);
      for(const [offset,digit] of [[0,0],[18,number]]) {
        for(let j=0;j<7;j++)for(let i=0;i<5;i++) {
          if(!(digits[digit][j] & (16>>i))) continue;
          const xx=x+offset+i*3, yy=y+j*2;
          rect(xx,yy+1,3,2,p.ink,.25);
          rect(xx,yy,3,2,p.pale,.42+r(17)/100);
          if(r(5)===0)rect(xx+r(3),yy+r(2),1,1,p.ink,.32);
        }
      }
      for(const side of [-1,1]){
        const xx=x+16+side*24;
        rect(xx,y,1,14,p.ink,.39);
        for(let i=0;i<3;i++)rect(xx-2,y+i*5,5,2,p.line,.59);
      }
    }
    function chevron(x,y,dir) {
      for(let i=0;i<8;i++)for(const side of [-1,1]) {
        const xx=x+(side<0?-2-2*i:2*i), yy=y-dir*i;
        rect(xx,yy+1,2,3,p.ink,.22);
        rect(xx,yy,2,3,p.pale,.46);
      }
    }
    ctx.save();
    // Subtle block seams, chipped edges and stains remain under the markings.
    for(let y=y0;y<y0+size;y+=16)for(let x=x0;x<x0+size;x+=16){
      const r=stream(x,y,seed), joint=dock?48:64;
      if(x%joint===0){
        rect(x,y,1,16,p.ink,.25);rect(x+1,y,1,16,p.pale,.10);
        if(dock)rect(x+3,y+2,1,1,p.ink,.75);
      }
      if(y%joint===0){
        rect(x,y,16,1,p.ink,.25);rect(x,y+1,16,1,p.pale,.10);
      }
      if(r(4)===0)rect(x,y,16,16,p.ink,.055);
      for(let j=0;j<4;j++)rect(x+r(15),y+r(16),1+r(2),1,j===0?p.pale:p.ink,.14);
    }
    const guides=[];
    for(const [tx,ty,tw,th] of zones || []){
      const x=(tx+Math.floor(tw/2))*16+8, y=(ty+Math.floor(th/2))*16+8;
      guides.push({x,y,top:ty*16,bottom:(ty+th)*16});
      if(!inView(x-96,ty*16,192,th*16))continue;
      for(const side of [-1,1]){
        lane(x+side*49,(ty+1)*16,(ty+th-1)*16);
        chevron(x,y+side*79,side);
        if(garden)sprig(x+side*52,y-32,stream(x+side,y,seed));
        if(dock)grate(x+side*65-10,y+28);
        if(!dock&&!garden)papers(x+side*65,y+side*27,stream(x,y+side,seed));
      }
      stencil(x-16,y-56);
      for(let i=0;i<2;i++)chevron(x,y+33+i*6,1);
    }
    // Stencils follow actual traversable gaps, not the decorative furniture.
    // Both graphics modes paint the same world-space pixels into cached chunks.
    for (const {x:tx,y:ty} of fixture.p1full.crossings || []) {
      const x=tx*16+8, y=ty*16+8;
      if(!inView(x-65,y-65,130,130))continue;
      for(const side of [-1,1]){
        if(garden){
          // Moss traces the two banks of the winding paths.
          for(let j=-3;j<=3;j++){
            const r=stream(x+j,y+side,seed);
            sprig(x+side*47-Math.abs(j)*6,y+j*18,r);
          }
        }else if(dock){
          // Yellow loading-bay stripes run parallel to the north-south opening.
          lane(x+side*48,y-53,y+53);
          chevron(x,y+side*20,side);
        }else if(archive){
          // Paired red ticks indicate a pass-through between shelving runs.
          for(let j=-3;j<=3;j++){
            rect(x+16*j-5,y+side*33,10,4,p.accent,.82);
            rect(x+16*j-5,y+side*33,9,1,p.pale,.60);
          }
          papers(x+38*side,y-11*side,stream(tx,ty+side,seed));
        }else{
          // Four brackets frame a crossing without suggesting a one-way route.
          for(const near of [-1,1]){
            const xx=x+side*41,yy=y+near*41;
            rect(xx-(side>0?18:0),yy,21,3,p.line,.72);
            rect(xx,yy-(near>0?18:0),3,21,p.line,.72);
            rect(xx-side*7,yy-near*7,3,3,p.pale,.64);
          }
        }
      }
    }
    // One seed per world cell, including the neighbouring cells whose marks
    // cross the chunk boundary. No run RNG or gameplay state is touched.
    for(let gy=Math.floor((y0-40)/64);gy<=Math.floor((y0+size+40)/64);gy++)
      for(let gx=Math.floor((x0-40)/64);gx<=Math.floor((x0+size+40)/64);gx++){
        const r=stream(gx,gy,seed^0x51AB),x=gx*64+r(54),y=gy*64+r(54);
        if(!inView(x-32,y-32,72,64))continue;
        // Keep grates and litter off the painted directions and spawn point.
        if(guides.some(g=>y>=g.top-16 && y<=g.bottom+16 &&
          (Math.abs(g.x-x)<92 && Math.abs(g.y-y)<98 ||
           Math.abs(Math.abs(g.x-x)-49)<27)))continue;
        const style=r(14);
        if(style<3)fracture(x,y,r);
        else if(style===3||dock&&style===4)grate(x,y);
        else if(!dock&&!garden&&(style===5||archive&&style===6))papers(x,y,r);
        else if(garden&&style<9)sprig(x,y,r);
        else if(style<10){
          for(let j=0;j<13;j++)rect(x+r(14),y+r(7),2+r(8),1+r(3),p.ink,.10);
        }
      }
    ctx.restore();
  }
  return Object.freeze({paint});
});

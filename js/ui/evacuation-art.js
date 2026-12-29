/* The static lane and cover share one small cached surface. The gate and lights move on top. */
G.EvacuationArt = (() => {
  'use strict';

  let ground, mist;
  const lights = [[-39,-39],[43,-24],[-54,23],[57,39],[-73,80],[75,98]];

  function fill(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x,y,w,h);
  }
  function poly(ctx, points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i=0;i<points.length;i++) {
      const [x,y] = points[i];
      if (i) ctx.lineTo(x,y);
      else ctx.moveTo(x,y);
    }
    ctx.closePath();
    ctx.fill();
  }
  function cover(ctx, x, y, w, h) {
    poly(ctx, [[x,y],[x+w+11,y+5],[x+w+12,y+h+10],[x+6,y+h+12]], '#090f13b0');
    fill(ctx,x,y,w,h,'#394741');
    poly(ctx, [[x,y],[x+8,y-9],[x+w+5,y-9],[x+w,y]], '#58635a');
    fill(ctx,x,y+h-7,w,7,'#17272a');
    fill(ctx,x+3,y+3,w-6,2,'#7c8b75');
    fill(ctx,x+4,y+9,w-8,2,'#161e23');
    for (let i=8;i<w-4;i+=13) fill(ctx,x+i,y+13,3,h-22,'#283c39');
    for (const bx of [x+3,x+w-5]) fill(ctx,bx,y+h-11,2,2,'#9aaf9d');
  }
  function buildGround() {
    const surface = document.createElement('canvas');
    surface.width = 270; surface.height = 222;
    const ctx = surface.getContext('2d');
    ctx.translate(135,74);
    poly(ctx, [[-38,-53],[42,-53],[84,135],[-87,135]], '#0b1418ba');
    poly(ctx, [[-31,-53],[35,-53],[74,129],[-78,129]], '#66786c53');
    for (let y=-42;y<128;y+=11) {
      const left=-34-(y+42)*.23, right=37+(y+42)*.22;
      fill(ctx,left,y,right-left,1,'#080f1aa8');
      fill(ctx,left+2,y+1,right-left-4,1,'#81968548');
      if (y%3===0) {
        fill(ctx,left+7,y+4,3,2,'#a2a38c');
        fill(ctx,right-10,y+4,3,2,'#a2a38c');
      }
    }
    for (const y of [-25,15,54,96]) {
      poly(ctx,[[-12,y+5],[0,y-3],[12,y+5],[12,y+9],[0,y+1],[-12,y+9]],'#9fbdab9c');
    }
    cover(ctx,-104,-15,44,27);
    cover(ctx,62,-11,45,25);
    cover(ctx,-117,70,38,26);
    cover(ctx,82,74,33,30);
    for (const [x,y] of lights) {
      fill(ctx,x-5,y-3,12,7,'#101d21');
      fill(ctx,x-2,y-15,5,15,'#3b5853');
      fill(ctx,x-3,y-16,7,5,'#456a61');
    }
    cover(ctx,-55,34,13,20);
    cover(ctx,46,34,13,20);
    return surface;
  }

  function buildMist() {
    const surface=document.createElement('canvas');
    surface.width=72; surface.height=40;
    const ctx=surface.getContext('2d');
    ctx.scale(1,.55);
    const fog=ctx.createRadialGradient(36,36,0,36,36,36);
    fog.addColorStop(0,'#b4d3c8a0');
    fog.addColorStop(1,'#b4d3c800');
    fill(ctx,0,0,72,73,fog);
    return surface;
  }

  function draw(ctx, x, y, facing, open, time, calm, unlocked) {
    ground ||= buildGround();
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.rotate(facing);
    ctx.drawImage(ground,-135,-74);
    for (const [i,[bx,by]] of lights.entries()) {
      const pulse = calm ? .65 : .66 + .14 * Math.sin(time*3.5 + i*.9);
      ctx.globalAlpha = pulse;
      ctx.fillStyle = unlocked ? '#75edd037' : '#e69b4937';
      ctx.beginPath(); ctx.ellipse(bx,by-6,13,9,0,0,Math.PI*2); ctx.fill();
      ctx.globalAlpha = 1;
      fill(ctx,bx-2,by-16,5,3,unlocked ? '#a8f7e1' : '#f7bc6b');
    }
    ctx.save();
    ctx.translate(-48,45);
    ctx.rotate(-open * Math.PI * .48);
    fill(ctx,0,-2,94,7,'#131f22');
    fill(ctx,0,-5,94,6,'#787151');
    for (let i=2;i<91;i+=12) {
      poly(ctx,[[i,-5],[i+6,-5],[i+10,1],[i+4,1]],'#d8b66c');
    }
    ctx.restore();
    if (!calm) {
      mist ||= buildMist();
      for (let i=0;i<2;i++) {
        const drift=(time*.19+i*.5)%1;
        ctx.globalAlpha=.22*4*drift*(1-drift);
        ctx.drawImage(mist,-97+i*120+drift*30,24+i*24-drift*22);
      }
      ctx.fillStyle = '#b8d4cc2d';
      for (let i=0;i<5;i++) {
        const phase=(time*.45+i*.19)%1;
        ctx.globalAlpha=4*phase*(1-phase);
        ctx.fillRect(-46+i*25+phase*15,61-i*12-phase*23,2,2);
      }
    }
    ctx.restore();
  }

  return { draw };
})();

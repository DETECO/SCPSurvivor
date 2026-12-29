/* The static lane and cover share one small cached surface. The gate and lights move on top. */
G.EvacuationArt = (() => {
  'use strict';

  const terrain = new Map();
  let mist, gate;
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
    for (const bx of [x+3,x+w-5]) {
      fill(ctx,bx,y+h-11,2,2,'#9aaf9d');
      fill(ctx,bx,y+h-8,3,2,'#1c2426');
    }
    for (let i=0;i<9;i++) {
      const scar=x+4+(i*17)%Math.max(1,w-13);
      fill(ctx,scar,y+11+(i*7)%Math.max(1,h-13),2+i%3,1,i%3?'#81928845':'#94634675');
    }
  }
  function buildGround(unlocked) {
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
      for (let x=Math.ceil(left)+6;x<right-5;x+=7) {
        fill(ctx,x,y+5,3,1,'#10212882');
        fill(ctx,x+1,y+6,2,1,'#84938238');
        if ((x+y)%11===0) fill(ctx,x-2,y+8,5,1,'#ad977452');
      }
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
    if (unlocked) {
      const reflection=buildReflection();
      ctx.globalAlpha=.76;
      for (const [x,y] of lights) ctx.drawImage(reflection,x-22,y-11);
      ctx.globalAlpha=1;
    }
    for (const [x,y] of lights) {
      fill(ctx,x-5,y-3,12,7,'#101d21');
      fill(ctx,x-2,y-15,5,15,'#3b5853');
      fill(ctx,x-3,y-16,7,5,'#456a61');
      fill(ctx,x-4,y-18,9,3,'#293c3d');
      fill(ctx,x+4,y-5,1,4,'#80ada5');
      fill(ctx,x-2,y-16,5,4,unlocked ? '#84efed' : '#f7bc6b');
      fill(ctx,x-1,y-15,3,1,unlocked ? '#d1ffff' : '#ffe9be');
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

  function buildReflection() {
    const surface=document.createElement('canvas');
    surface.width=44; surface.height=30;
    const ctx=surface.getContext('2d');
    ctx.scale(1,.65);
    const light=ctx.createRadialGradient(22,22,0,22,22,22);
    light.addColorStop(0,'#a5fff38c');
    light.addColorStop(.38,'#50dfe348');
    light.addColorStop(1,'#50dfe300');
    fill(ctx,0,0,44,46,light);
    return surface;
  }

  function buildGate() {
    const surface=document.createElement('canvas');
    surface.width=98; surface.height=16;
    const ctx=surface.getContext('2d');
    fill(ctx,0,4,96,9,'#141b20');
    fill(ctx,1,2,94,7,'#716447');
    fill(ctx,2,2,92,1,'#b7a373');
    for (let i=4;i<88;i+=12) {
      poly(ctx,[[i,3],[i+5,3],[i+8,8],[i+3,8]],'#cfac69');
      fill(ctx,i+2,5,2,1,'#efe0a3');
      fill(ctx,i+6,9,3,1,'#394142');
    }
    fill(ctx,89,3,6,8,'#454d49');
    fill(ctx,92,4,2,2,'#eac782');
    return surface;
  }

  function drawGate(ctx, open, calm) {
    gate ||= buildGate();
    const release=Math.max(0,(open-.10)/.90);
    const settle=calm?0:Math.sin(release*Math.PI)*Math.sin(release*7)*.04;
    const angle=-release*Math.PI*.49+settle;
    const latch=calm?0:Math.sin(Math.min(1,open*5)*Math.PI)*3;
    ctx.save();
    ctx.translate(-48,45);
    ctx.save();
    ctx.translate(4,6);
    ctx.rotate(angle);
    fill(ctx,2,-2,96,10,'#080e14a0');
    ctx.restore();
    ctx.rotate(angle);
    ctx.drawImage(gate,latch,-7);
    ctx.restore();
    fill(ctx,-54,41,12,11,'#142226');
    fill(ctx,-53,40,10,7,'#505d57');
    fill(ctx,-51,41,5,2,'#91a098');
    fill(ctx,-50,45,4,3,'#252c29');
  }

  function draw(ctx, x, y, facing, open, time, calm, unlocked) {
    if (!terrain.has(unlocked)) terrain.set(unlocked,buildGround(unlocked));
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    ctx.rotate(facing);
    ctx.drawImage(terrain.get(unlocked),-135,-74);
    if (unlocked && !calm) {
      const [bx,by]=lights[Math.floor(time*1.66)%lights.length];
      ctx.globalAlpha=.24*Math.sin(time*1.66%1*Math.PI);
      fill(ctx,bx-2,by-17,5,5,'#e0ffff');
      ctx.globalAlpha=1;
    }
    drawGate(ctx,open,calm);
    if (!calm) {
      mist ||= buildMist();
      for (let i=0;i<2;i++) {
        const drift=(time*.19+i*.5)%1;
        ctx.globalAlpha=.29*4*drift*(1-drift);
        ctx.drawImage(mist,-97+i*120+drift*31,25+i*24-drift*19);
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

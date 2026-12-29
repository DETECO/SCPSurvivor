/* The static lane and cover share one small cached surface. The gate and lights move on top. */
G.EvacuationArt = (() => {
  'use strict';

  const terrain = new Map();
  let mist, portal;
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

  function surface(w,h) {
    const canvas=document.createElement('canvas');
    canvas.width=w;
    canvas.height=h;
    return canvas.getContext('2d');
  }

  function buildDoor() {
    const frame=surface(228,166), leaf=surface(62,96), field=surface(116,100), reflection=surface(154,68);
    frame.translate(114,146);
    const outline=[[-108,9],[-108,-104],[-83,-142],[83,-142],[108,-104],[108,9],
      [61,9],[61,-94],[48,-111],[-48,-111],[-61,-94],[-61,9]];
    poly(frame,[[-108,-104],[-83,-142],[83,-142],[109,-104],[113,11],[59,13],[57,-87],[-56,-87],[-59,13],[-112,11]],'#0b1218');
    poly(frame,outline,'#313c40');
    poly(frame,[[-103,-107],[-81,-139],[80,-139],[103,-107],[74,-108],[62,-123],[-63,-123],[-74,-108]],'#697779');
    poly(frame,[[-82,-135],[82,-135],[94,-117],[-94,-117]],'#414e52');
    poly(frame,[[-101,7],[-101,-103],[-71,-103],[-69,3]],'#4f5e62');
    poly(frame,[[101,7],[101,-103],[71,-103],[69,3]],'#4f5e62');
    cover(frame,-110,-29,39,28);
    cover(frame,71,-29,39,28);
    for (const x of [-101,74]) {
      fill(frame,x,-85,27,41,'#16252a');
      fill(frame,x+3,-81,20,29,'#26383b');
      for (let y=-76;y<=-58;y+=6) fill(frame,x+4,y,18,2,'#818c80');
      fill(frame,x+4,-48,18,3,'#0a1318');
      fill(frame,x,-34,23,4,'#7a8986');
      for (const y of [-101,-90,-33,-5]) {
        fill(frame,x+1,y,4,3,'#9da7a2');
        fill(frame,x+21,y,3,4,'#142228');
      }
    }
    fill(frame,-67,-114,134,5,'#0a1419');
    fill(frame,-66,-113,132,1,'#a6b6a7');
    fill(frame,-60,-136,120,15,'#152529');
    fill(frame,-58,-134,116,1,'#8c9e91');
    frame.fillStyle='#c4dbd0';frame.font='bold 11px monospace';frame.textAlign='center';
    frame.fillText('FUNDACIÓN  /  SALIDA',0,-125);
    fill(frame,-70,1,140,11,'#172327');
    fill(frame,-65,2,130,2,'#8fa194');
    for (let x=-63;x<63;x+=12) poly(frame,[[x,5],[x+6,5],[x+10,10],[x+4,10]],'#d5aa61');
    for (let i=0;i<36;i++) {
      const x=-99+(i*17)%173,y=-137+(i*29)%134;
      if(y<-117||Math.abs(x)>73)fill(frame,x,y,2+i%4,1,'#9aa9a154');
    }

    poly(leaf,[[0,2],[53,2],[61,10],[57,26],[61,42],[55,54],[61,71],[56,94],[0,94]],'#141f25');
    poly(leaf,[[2,4],[53,4],[58,11],[54,27],[58,42],[52,54],[58,71],[53,91],[2,91]],'#58696e');
    for (let i=6;i<85;i+=16) {
      fill(leaf,4,i,47,2,'#9ba99f');
      fill(leaf,4,i+2,47,11,'#3e4d53');
      fill(leaf,6,i+4,39,1,'#646f6b');
      fill(leaf,8,i+8,10,1,'#b5a58788');
    }
    fill(leaf,1,5,4,86,'#263337');

    const charge=field.createRadialGradient(58,54,8,58,54,70);
    charge.addColorStop(0,'#88f6eddc');
    charge.addColorStop(.44,'#245965e0');
    charge.addColorStop(1,'#0c1924');
    fill(field,0,0,116,100,charge);
    for(let y=6;y<96;y+=6)fill(field,0,y,116,1,y%3?'#b7ffff25':'#77eceb25');
    poly(field,[[12,100],[40,0],[52,0],[35,100]],'#c0ffff16');
    poly(field,[[57,100],[68,0],[77,0],[82,100]],'#aaffff16');

    reflection.scale(1,.46);
    const wash=reflection.createRadialGradient(77,73,7,77,73,73);
    wash.addColorStop(0,'#b6fffc81');
    wash.addColorStop(.38,'#64dde460');
    wash.addColorStop(1,'#2cd9eb00');
    fill(reflection,0,0,154,148,wash);
    const art={frame:frame.canvas,leaf:leaf.canvas,field:field.canvas,reflection:reflection.canvas};
    art.aperture=new Path2D();
    art.aperture.rect(-56,-104,112,105);
    art.shutters=new Path2D();
    art.shutters.rect(-59,-107,118,108);

    // At rest the effect still moves, but the illuminated steel and the field do not.
    const openUnderlay=surface(154,156),openForeground=surface(228,166);
    openUnderlay.translate(77,104);
    openForeground.translate(114,146);
    drawWash(openUnderlay,art,0);
    fill(openUnderlay,-58,-103,116,104,'#09141c');
    openUnderlay.save();
    openUnderlay.clip(art.aperture);
    drawField(openUnderlay,art,1);
    openUnderlay.restore();
    drawStructure(openForeground,art,1,112,0);
    art.openUnderlay=openUnderlay.canvas;
    art.openForeground=openForeground.canvas;
    return art;
  }

  function arc(ctx,time,band,alpha) {
    ctx.globalAlpha=alpha;
    ctx.strokeStyle=band===0?'#7de3eb':'#d0ffff';
    ctx.lineWidth=band===0?2:1;
    ctx.beginPath();
    for(let step=0;step<=8;step++){
      const x=step*14-56;
      const y=-57+band*22+Math.sin(step*2.8+time*6.2)*9+Math.cos(step*.8-time*3.1)*6;
      if(step===0)ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }

  function drawWash(ctx,art,surge) {
    ctx.globalAlpha=.41+surge*.38;
    ctx.drawImage(art.reflection,-77,-16);
    ctx.globalAlpha=1;
  }

  function drawField(ctx,art,charge) {
    ctx.globalAlpha=.46+charge*.43;
    ctx.drawImage(art.field,-58,-101);
    ctx.globalAlpha=1;
    fill(ctx,-55,-100,2,100,'#91dce594');
    fill(ctx,53,-100,2,100,'#91dce594');
  }

  function drawArcs(ctx,time,surge) {
    arc(ctx,time,0,.30+surge*.43);
    arc(ctx,time*.8,1,.24+surge*.47);
  }

  function drawStructure(ctx,art,open,gap,release) {
    ctx.save();
    ctx.clip(art.shutters);
    ctx.drawImage(art.leaf,-61-gap/2-release,-96,62,96);
    ctx.scale(-1,1);
    ctx.drawImage(art.leaf,-61-gap/2-release,-96,62,96);
    ctx.restore();
    ctx.drawImage(art.frame,-114,-146);
    for (const sign of [-1,1]) {
      const x=sign*72;
      fill(ctx,x-3,-101,6,19,'#101e24');
      fill(ctx,x-2,-99,4,15,open>.85?'#7ff5ed':'#edab56');
      fill(ctx,x-1,-98,2,12,open>.85?'#d2ffff':'#fce0a0');
      const piston=sign*(56+Math.round(open*10));
      fill(ctx,Math.min(x,piston),-67,Math.abs(x-piston)+1,7,'#293332');
      fill(ctx,Math.min(x,piston),-66,Math.abs(x-piston)+1,2,'#a9b8aa');
    }
  }

  function drawDoor(ctx,open,time,calm,age) {
    portal ||= buildDoor();
    const charge=calm?open:Math.max(0,Math.min(1,(age-.52)/.65));
    const surge=calm?0:Math.max(0,1-Math.abs(age-1.33)/.78);
    if (open===1 && charge===1 && surge===0) {
      ctx.drawImage(portal.openUnderlay,-77,-104);
      if (!calm) {
        ctx.save();
        ctx.clip(portal.aperture);
        drawArcs(ctx,time,0);
        ctx.restore();
      }
      ctx.drawImage(portal.openForeground,-114,-146);
    } else {
      const gap=Math.round(open*112);
      if (open>0) drawWash(ctx,portal,surge);
      fill(ctx,-58,-103,116,104,'#09141c');
      if (gap>0) {
        ctx.save();
        ctx.beginPath();ctx.rect(-gap/2,-104,gap,105);ctx.clip();
        drawField(ctx,portal,charge);
        if (!calm) drawArcs(ctx,time,surge);
        ctx.restore();
      }
      const release=calm?0:Math.sin(Math.min(1,age/.43)*Math.PI)*2;
      drawStructure(ctx,portal,open,gap,release);
    }
    if (!calm && open>.12) {
      if(surge>.03){
        ctx.globalAlpha=surge*.42;
        ctx.strokeStyle='#99ecf3';ctx.lineWidth=1;
        ctx.beginPath();
        for(const sign of [-1,1]){
          ctx.moveTo(sign*42,-76);
          ctx.lineTo(sign*(49+open*7),-48);
          ctx.lineTo(sign*(61+open*18),-27);
        }
        ctx.stroke();
      }
      for(let i=0;i<8;i++){
        const p=(time*(.48+(i%3)*.08)+i*.131)%1;
        ctx.globalAlpha=(.35+surge*.44)*4*p*(1-p);
        const x=(i%2?1:-1)*(8+(i*19)%43+p*(12+i%4*6));
        const y=-49+(i*23)%44-p*(18+i%3*9);
        fill(ctx,Math.round(x),Math.round(y),1+i%3,1+i%2,i%3?'#91f7ff':'#ffcf80');
      }
      ctx.globalAlpha=1;
    }
  }

  function draw(ctx, x, y, facing, open, time, calm, unlocked, age) {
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
    // The approach follows reachable floor; the upright pórtico remains legible from any side.
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    drawDoor(ctx,open,time,calm,age);
    ctx.restore();
  }

  return { draw };
})();

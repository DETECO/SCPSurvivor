/* Umbral. Fog belongs to the current map. Gameplay never samples the image or the graphics quality. */
(function (root, make) {
  const fog = make();
  if (root.G) root.G.SceneFog = fog;
  if (typeof module === 'object' && module.exports) module.exports = fog;
})(globalThis, () => {
  'use strict';
  const sensorRange = 300, speedFactor = .7;
  const inside = (bank, x, y) =>
    ((x - bank.x) / bank.rx) ** 2 + ((y - bank.y) / bank.ry) ** 2 <= 1;

  function contains(map, point) {
    if (!map?.fog || !point) return false;
    for (const b of map.fog) {
      if (Math.abs(b.x-point.x) <= b.rx && Math.abs(b.y-point.y) <= b.ry &&
          inside(b,point.x,point.y)) return true;
    }
    return false;
  }

  function mobility(map, actor) {
    if (actor.behavior !== 'pursuer' || actor.elite || actor.boss || actor.dimensional) return 1;
    return contains(map, actor) ? speedFactor : 1;
  }

  function place(map, rooms, entry, terminal, exit, tile, random) {
    const banks = [];
    function add(x,y,rx,ry) {
      const bank = {x,y,rx,ry};
      if ([entry,terminal,exit].some(p => inside({...bank,rx:rx+45,ry:ry+45},p.x,p.y))) return false;
      if (banks.some(b => Math.abs(x-b.x)<rx+b.rx && Math.abs(y-b.y)<ry+b.ry)) return false;
      // Test the closest point on every solid footprint so the bank cannot pass through a wall.
      if (map.boxes.some(b => inside(bank,Math.max(b.x,Math.min(x,b.x+b.w)),
        Math.max(b.y,Math.min(y,b.y+b.h))))) return false;
      bank.phase = random()*Math.PI*2;
      banks.push(bank);
      return true;
    }
    // A visible first encounter to one side of the spawn, leaving the way to the terminal clear.
    const side = random()<.5 ? -1 : 1;
    if(map.library)add(entry.x-4*tile,entry.y+.85*tile,86,42);
    else if(map.green)add(entry.x-2.5*tile,entry.y+2.25*tile,72,40);
    else if(map.reception)add(entry.x,entry.y-4*tile,85,58);
    else for (const [dx,dy] of [[6,-1],[-6,-1],[6,2],[-6,2],[0,-5],[0,-6]]) {
      if (add(entry.x+side*dx*tile,entry.y+dy*tile,108,68)) break;
    }
    // Short lateral bank fits between the staggered rows without intersecting cargo.
    if(map.dock&&!banks.length)add(24.5*tile,23.5*tile,98,40);
    // Only one doorway of each pair is foggy. The opposite entrance remains an alternative.
    for (const room of rooms) {
      const first = random()<.5 ? 0 : 1;
      for (const index of [first,1-first]) {
        const door = room.doors[index];
        if (add(door.x,door.y,3.25*tile,2.6*tile)) break;
      }
    }
    for (const x of [27,57,84,114,141,170,198]) {
      const sign = random()<.5 ? -1 : 1;
      for (const offset of [0,5*sign,-5*sign,10*sign,-10*sign]) {
        if (add(x*tile,(78+offset)*tile,156,90)) break;
      }
    }
    if(map.office){
      add(57.5*tile,16.5*tile,86,46);
      add(60.5*tile,30.5*tile,91,38);
    }
    return banks;
  }

  // Local value noise. Texture generation must never advance a run's random stream.
  function sample(x,y,layer) {
    const ix=Math.floor(x),iy=Math.floor(y);
    const smooth=t=>t*t*(3-2*t);
    const mix=(a,b,t)=>a+(b-a)*t;
    const value=(i,j)=>{
      let k=Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(layer+1,83492791);
      k=Math.imul(k^(k>>>16),0x45d9f3b);
      return ((k^(k>>>16))>>>0)/4294967296;
    };
    const tx=smooth(x-ix);
    return mix(mix(value(ix,iy),value(ix+1,iy),tx),
               mix(value(ix,iy+1),value(ix+1,iy+1),tx),smooth(y-iy));
  }
  // Two small precomputed textures drift independently. Only the wisps move at the edges.
  let layers;
  function texture(layer) {
    const w=112,h=68, canvas=document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(w,h);
    for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
      const dx=(2*x+1)/w-1,dy=(2*y+1)/h-1;
      const billows=sample(x/19,y/14,layer);
      const arc=y+billows*12+3*Math.sin(x*.09+layer*2);
      const vapor=.48*billows+.34*sample(x/13,arc/5,layer+5)+.18*sample(x/4,y/2,layer+8);
      const falloff=Math.min(1,Math.max(0,(1-dx*dx-dy*dy+.47*(vapor-.5))*3.3));
      const tone=Math.round(Math.max(0,Math.min(1,2*vapor-.47))*8)/8;
      const i=(x+y*w)*4;
      pixels.data[i]=97+tone*110; pixels.data[i+1]=164+tone*76; pixels.data[i+2]=194+tone*58;
      pixels.data[i+3]=Math.round(falloff*(18+tone*78)/6)*6;
    }
    ctx.putImageData(pixels,0,0);
    return canvas;
  }
  function draw(ctx,cam,map,time) {
    if (!map?.fog?.length) return;
    const left=cam.left(),top=cam.top();
    for (const b of map.fog) {
      if (b.x+b.rx+18<left || b.x-b.rx-18>left+cam.w ||
          b.y+b.ry+14<top || b.y-b.ry-14>top+cam.h) continue;
      const env=globalThis.G;
      if((map.reception||map.dock||map.green||map.library)&&
         env?.Reception01?.mist(ctx,b,time,env.Settings?.get('calm'),env.TrialVisuals?.mode==='16'))continue;
      if (!layers) layers=[texture(0),texture(1)];
      ctx.save();
      ctx.imageSmoothingEnabled=false;
      const t=time+b.phase,dx=Math.round(9*Math.sin(t*.65)),dy=Math.round(4*Math.cos(t*.73));
      ctx.globalAlpha=.28;
      ctx.drawImage(layers[0],Math.round(b.x-b.rx*1.22)+dx,Math.round(b.y-b.ry*.73)+dy,2.44*b.rx,b.ry*1.46);
      ctx.globalAlpha=.85;
      ctx.drawImage(layers[0],Math.round(b.x-b.rx)+dx,Math.round(b.y-b.ry)-dy,2*b.rx,2*b.ry);
      ctx.drawImage(layers[1],Math.round(b.x-b.rx)-dx,Math.round(b.y-b.ry)+dy,2*b.rx,2*b.ry);
      const player=globalThis.G?.Game?.player;
      if(player&&inside(b,player.x,player.y)){
        ctx.globalAlpha=.6;
        for(const side of [-1,1]){
          ctx.drawImage(layers[0],Math.round(player.x+side*(34+dx)-34),Math.round(player.y-17+side*dy),68,33);
        }
      }
      // Low horizontal ribbons outline the bank without painting over actors or attack warnings.
      for (let i=0;i<13;i++) {
        const u=((t*.105+i*.618)%1)*2-1,v=.65*Math.sin(i*4.5+t*.44);
        const x=b.x+u*b.rx*Math.sqrt(1-v*v), y=b.y+v*b.ry;
        ctx.globalAlpha=(1-u*u)*.35;
        ctx.fillStyle='#cefbff';
        ctx.fillRect(Math.round(x),Math.round(y),i%3===0?3:4+i/2,2);
        ctx.fillRect(Math.round(x)-5,Math.round(y)-3,2,2);
      }
      ctx.restore();
    }
  }
  return Object.freeze({place,contains,mobility,draw,sensorRange,speedFactor});
});

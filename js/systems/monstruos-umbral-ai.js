/* Ordinary Umbral monsters. Geometry, warnings and hit tests share a locked
 * attack direction. Never depend on sprite size or current graphics mode. */
G.MonstruosUmbralAI = (() => {
  'use strict';
  const PI = Math.PI;
  const profiles = Object.freeze(Object.fromEntries(Object.entries({
    'rastrero-moqueta': {kind:'dash',range:132,trigger:145,width:27,warn:.76,attack:.55,recover:1.00},
    'polilla-tubo': {kind:'dash',range:170,trigger:180,width:23,warn:.72,attack:.48,recover:1.25},
    'marco-ciego': {kind:'sector',range:58,trigger:47,lo:-.10,hi:1.30,warn:.69,attack:.23,recover:1.20},
    'caja-carga': {kind:'projectile',range:220,trigger:205,radius:10,speed:144,warn:.90,attack:.24,recover:2.0,color:'#ffbd7b'},
    'valvula-respirante': {kind:'pulse',range:70,trigger:56,warn:.88,attack:.27,recover:1.5},
    'archivista-grapas': {kind:'projectile',range:250,trigger:220,radius:4,speed:250,warn:.64,attack:.18,recover:1.9,color:'#f5dfb2'},
    'senalero-torcido': {kind:'double',range:57,trigger:44,lo:-1.20,hi:.12,warn:.68,attack:.20,recover:1.35},
    'ascensor-sin-puertas': {kind:'lane',range:57,trigger:45,width:21,warn:.82,attack:.22,recover:1.5},
    'babosa-cobre': {kind:'arc',range:94,trigger:80,width:12,warn:.75,attack:.22,recover:1.35},
    'casillero-cazador': {kind:'sector',range:84,trigger:65,lo:-.48,hi:.48,warn:.85,attack:.27,recover:1.7,push:24}
  }).map(([id,p])=>[id,Object.freeze(p)])));
  const clamp = (v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const view = e=>!G.Camera?.sees || G.Camera.sees(e.x,e.y,0);
  const get = e=>profiles[e.def?.monsterId];
  const norm = (x,y)=>{const d=Math.hypot(x,y);return d>1e-7?[x/d,y/d]:[1,0];};
  const angleDiff = a=>Math.atan2(Math.sin(a),Math.cos(a));
  function lineClear(a,b,r=2) {
    if(!G.World.projectileBlock)return true;
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),steps=Math.max(1,Math.ceil(d/6));
    for(let i=1;i<=steps;i++)if(G.World.projectileBlock(a.x+dx*i/steps,a.y+dy*i/steps,r))return false;
    return true;
  }
  // Clip the indicated path to the available space. A stopped dash or shot
  // cannot resume on the other side of a thin wall.
  function pathLength(e,s,p) {
    const r=p.kind==='dash'?e.r:p.kind==='projectile'?p.radius:2;
    const end=p.range, blocked=(x,y)=>p.kind==='dash'&&G.World.isFree
      ? !G.World.isFree(x,y,r) : !!G.World.projectileBlock?.(x,y,r);
    for(let d=4;d<end;d+=4)if(blocked(s.x+s.dx*d,s.y+s.dy*d))return Math.max(0,d-4);
    if(blocked(s.x+s.dx*end,s.y+s.dy*end))return Math.floor((end-1)/4)*4;
    return end;
  }
  function phase(e,name,elapsed=0,duration=1) {
    e.monsterPhase=name;
    e.monsterProgress=clamp(elapsed/Math.max(duration,1e-7),0,1);
  }
  function reset(e) {
    e.monsterState=null;
    phase(e,'approach');
  }
  function recovery(e,s,p) {
    s.phase='recover';s.t=0;s.duration=p.recover;
    phase(e,'recover');
    e.anim?.loop?.('Idle');
  }
  function aim(e,s) {
    if(e.anim)e.anim.dir=G.Sprites.dirFromAngle(Math.atan2(s.dy,s.dx));
    e.anim?.loop?.('Idle');
  }
  function lock(e,pl,s,p) {
    s.x=e.x;s.y=e.y;
    [s.dx,s.dy]=norm(pl.x-e.x,pl.y-e.y);
    s.angle=Math.atan2(s.dy,s.dx);s.hit=false;s.shot=0;s.travel=0;
    s.length=['dash','projectile','arc','lane'].includes(p.kind)?pathLength(e,s,p):p.range;
    if(s.length<Math.min(p.range,12))return false;
    s.phase='warn';s.t=0;s.duration=p.warn;
    aim(e,s);phase(e,'warn');return true;
  }
  function push(pl,s,p) {
    if(!p.push||pl.dead||!G.World.collide)return;
    const [dx,dy]=norm(pl.x-s.x,pl.y-s.y);
    for(let i=0;i<p.push;i+=4) {
      const len=Math.min(4,p.push-i),x=pl.x,y=pl.y;
      if(G.World.isFree&&!G.World.isFree(x+dx*len,y+dy*len,pl.r||12))break;
      pl.x+=dx*len;pl.y+=dy*len;
      if(G.World.collide(pl)){pl.x=x;pl.y=y;break;}
    }
  }
  function hurt(e,pl,s,p) {
    if(s.hit||pl.dead||!view(e)||!lineClear(e,pl))return false;
    // Mark even blocked-by-invulnerability hits. A single strike cannot
    // hit repeatedly once the player's invulnerability wears off.
    s.hit=true;
    const prev=pl.hp;
    pl.hurt(e.dmg);
    if(Number.isFinite(prev)&&Number.isFinite(pl.hp)&&pl.hp<prev)push(pl,s,p);
    return true;
  }
  function wedge(s,p) {
    if(p.kind==='double'&&s.shot===1)return [-p.hi,-p.lo];
    return [p.lo,p.hi];
  }
  function strike(e,pl,s,p) {
    const dx=pl.x-s.x,dy=pl.y-s.y,d=Math.hypot(dx,dy),r=pl.r||12;
    let inside=false;
    if(p.kind==='pulse')inside=d<=p.range+r;
    else if(p.kind==='lane'||p.kind==='arc') {
      const along=dx*s.dx+dy*s.dy,across=Math.abs(dx*s.dy-dy*s.dx);
      inside=along>=-r&&along<=s.length+r&&across<=p.width+r;
    } else {
      const [lo,hi]=wedge(s,p),a=angleDiff(Math.atan2(dy,dx)-s.angle);
      const pad=Math.asin(Math.min(1,r/Math.max(1,d)));
      inside=d<=p.range+r&&a>=lo-pad&&a<=hi+pad;
    }
    if(inside)hurt(e,pl,s,p);
  }
  function launch(e,pl,s,p) {
    // Geometry may have changed since the lock. Never release into a wall
    // or after the player retreated behind a wall during the warning.
    if(!view(e)||!lineClear(e,pl))return;
    s.length=Math.min(s.length,pathLength(e,s,p));
    if(s.length<rFor(p)+2)return;
    G.Projectiles.spawn({x:e.x,y:e.y,vx:s.dx*p.speed,vy:s.dy*p.speed,
      dmg:e.dmg,r:p.radius,life:s.length/p.speed,friendly:false,homing:0,color:p.color});
  }
  const rFor=p=>p.radius||2;
  function dash(e,pl,s,p,dt) {
    const wanted=Math.min(s.length-s.travel,dt*p.range/p.attack);
    for(let remaining=wanted;remaining>1e-7;) {
      const step=Math.min(remaining,4),x=e.x,y=e.y;
      if(G.World.isFree&&!G.World.isFree(x+s.dx*step,y+s.dy*step,e.r))return false;
      e.x+=s.dx*step;e.y+=s.dy*step;
      if(G.World.collide?.(e)){e.x=x;e.y=y;return false;}
      remaining-=step;s.travel+=step;
      if(Math.hypot(pl.x-e.x,pl.y-e.y)<=e.r+(pl.r||12))hurt(e,pl,s,p);
      if(!view(e))return false;
    }
    return s.travel<s.length-1e-6;
  }
  function approach(e,pl,p,dt,d) {
    let [dx,dy]=norm(pl.x-e.x,pl.y-e.y);
    const ranged=p.kind==='projectile';
    // Ranged enemies keep distance while recharging; melee enemies close in.
    if(ranged&&d<p.trigger*.43){dx=-dx;dy=-dy;}
    else if(ranged&&d<p.trigger*.82&&lineClear(e,pl)){dx=dy=0;}
    else {
      const path=G.Path?.dirFor?.(e,pl);
      if(path){[dx,dy]=norm(path[0],path[1]);}
    }
    const map=G.World.fixture?.p1full;
    const fog=G.SceneFog?.contains?.(map,e)&&!ranged?(G.SceneFog.speedFactor||.7):1;
    const pace=e.spd*fog, x=e.x,y=e.y;
    e.x+=dx*pace*dt;e.y+=dy*pace*dt;
    G.World.collide?.(e);
    const distance=Math.hypot(e.x-x,e.y-y),moving=distance>.01;
    e.stride=((e.stride||0)+distance)%1200;
    if(e.anim)e.anim.dir=G.Sprites.dirFromAngle(moving?Math.atan2(dy,dx):Math.atan2(pl.y-e.y,pl.x-e.x));
    e.anim?.loop?.(moving?'Walk':'Idle',moving?Math.max(.6,pace/70):1);
  }
  function tick(e,dt,pl) {
    const p=get(e);
    if(!p)return false;
    // Match the live game frame cap. Even a long resume from a background
    // tab cannot skip the warning or tunnel the charge through a wall.
    const delta=Math.min(Math.max(0,dt),1/15);
    if(e.flash>0)e.flash=Math.max(0,e.flash-delta);
    e.anim?.update?.(delta);
    if(e.dead){e.fade-=delta;return true;}
    e.bob=(e.bob||0)+delta*6;
    const s=e.monsterState||(e.monsterState={phase:'approach',t:0,duration:1});
    if(pl.dead){reset(e);return true;}
    if(s.phase==='approach') {
      const d=Math.hypot(pl.x-e.x,pl.y-e.y);
      if(view(e)&&d<=p.trigger&&lineClear(e,pl)&&lock(e,pl,s,p))return true;
      phase(e,'approach');approach(e,pl,p,delta,d);return true;
    }
    if(s.phase==='recover') {
      s.t+=delta;phase(e,'recover',s.t,s.duration);
      // Pursuit resumes only after the visible recovery.
      if(s.t>=s.duration){s.phase='approach';phase(e,'approach');}
      return true;
    }
    // Cancel attacks if the entity leaves the visible screen. Never carry a
    // locked aim across a teleport, map transition or recovery relocation.
    if(!view(e)){recovery(e,s,p);return true;}
    if(s.phase==='warn') {
      aim(e,s);s.t+=delta;phase(e,'warn',s.t,s.duration);
      if(s.t+1e-7>=s.duration) {
        s.phase='attack';s.t=0;s.duration=p.attack;phase(e,'attack');
        if(p.kind==='projectile')launch(e,pl,s,p);
        else if(p.kind!=='dash')strike(e,pl,s,p);
        e.anim?.play?.('Attack');
      }
      return true;
    }
    if(s.phase==='attack') {
      s.t+=delta;phase(e,'attack',s.t,s.duration);
      if(p.kind==='dash'&&!dash(e,pl,s,p,delta)){recovery(e,s,p);return true;}
      if(s.t+1e-7>=s.duration) {
        if(p.kind==='double'&&s.shot===0){
          s.shot=1;s.hit=false;s.phase='warn';s.t=0;s.duration=.58;phase(e,'warn');
        }else recovery(e,s,p);
      }
    }
    return true;
  }
  function draw(ctx,e) {
    const p=get(e),s=e.monsterState;
    if(!p||!s||e.dead||!view(e)||!['warn','attack'].includes(s.phase))return;
    const hit=s.phase==='attack', progress=e.monsterProgress||0;
    const width=p.kind==='projectile'?p.radius+12:p.width||10;
    ctx.save();
    ctx.translate(s.x,s.y);ctx.rotate(s.angle);
    ctx.strokeStyle=hit?'#fff0bc':'#ff5a5c';ctx.fillStyle='#fa424e';
    ctx.lineWidth=hit?2.5:1.5;ctx.globalAlpha=hit?.17:.13+progress*.16;
    ctx.beginPath();
    if(p.kind==='pulse')ctx.arc(0,0,p.range,0,2*PI);
    else if(['sector','double'].includes(p.kind)) {
      const [lo,hi]=wedge(s,p);ctx.moveTo(0,0);ctx.arc(0,0,p.range,lo,hi);ctx.closePath();
    } else ctx.rect(0,-width,s.length,width*2);
    ctx.fill();
    ctx.globalAlpha=hit?.85:.7+progress*.25;
    if(!hit)ctx.setLineDash([7,5]);
    ctx.stroke();ctx.setLineDash([]);
    ctx.globalAlpha=hit?.90:.65;
    ctx.strokeStyle=hit?'#fff7d2':'#ffc584';ctx.lineWidth=1;
    if(p.kind==='arc'&&hit) {
      ctx.beginPath();ctx.moveTo(0,0);
      for(let i=1;i<=7;i++)ctx.lineTo(i*s.length/7,i===7?0:(i%2?4:-4));
      ctx.stroke();
    } else if(p.kind==='pulse') {
      ctx.beginPath();ctx.arc(0,0,Math.max(1,p.range*(hit?progress:1-progress*.35)),0,2*PI);ctx.stroke();
    } else if(p.kind==='projectile'||p.kind==='dash'||p.kind==='lane') {
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s.length,0);ctx.stroke();
      const at=s.length-2;
      ctx.beginPath();ctx.moveTo(at-7,-6);ctx.lineTo(at,0);ctx.lineTo(at-7,6);ctx.stroke();
      if(p.kind==='lane'){
        const close=width*(hit?1-progress:.75);
        ctx.beginPath();ctx.moveTo(0,-close);ctx.lineTo(s.length,-close);ctx.moveTo(0,close);ctx.lineTo(s.length,close);ctx.stroke();
      }
    }
    ctx.restore();
  }
  return Object.freeze({tick,draw,reset,profiles});
})();

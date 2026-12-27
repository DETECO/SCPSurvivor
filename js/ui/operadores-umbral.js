/* Umbral. Independent 48 px torso and boot layers, anchored at (24,47).
 * Weapon mounts stay in the original atlas space. S, SE, E, NE, N, NW, W, SW. */
G.OperadoresUmbral=(()=>{
  'use strict';
  const ink='#0b131b', black='#142129', metal='#344951', steel='#5c747b', cold='#b9eff1';
  const guard=['#182e35','#2a4247','#49656a','#779892','#accfc4'];
  const medic=['#395362','#68888a','#a0b6b5','#caddd6','#f1fff8'];
  const rescue=['#57381f','#955522','#d48724','#ffbd38','#ffe786'];
  const gear={
    guardia:{coat:guard,width:9,visor:'#ff9c36'},
    medico:{coat:medic,width:8,visor:'#3afadc'},
    apoyo:{coat:rescue,width:9,visor:'#89f0e8'},
    apoyo_delgada:{coat:rescue,width:7,visor:'#89f0e8'},
    apoyo_fitness:{coat:rescue,width:8,visor:'#89f0e8'},
    apoyo_curvy:{coat:rescue,width:9,visor:'#89f0e8'}
  };
  const cache=new Map();
  function brush(ctx,dir) {
    // Mirror the geometry, keeping every edge on a whole pixel.
    return (x,y,w,h,tone)=>{
      ctx.fillStyle=tone;
      ctx.fillRect(dir>4?24-x-w:24+x,y,w,h);
    };
  }
  function legs(ctx,id,dir,step) {
    const paint=brush(ctx,dir), angle=Math.min(dir,8-dir);
    const side=angle===2, back=angle>2;
    const spread=side?2:angle===0||angle===4?5:4;
    const stride=[0,1,0,-1,0][step], width=gear[id].width<8?2:3;
    // Passing pose raises the trailing foot. Keep the planted sole at y=46.
    for(const s of [-1,1]){
      const far=s<0, lift=step===2&&far||step===4&&!far;
      const reach=angle===0||angle===4?0:side?6:4;
      const x=s*spread+s*stride*reach;
      const y=46-(lift?3:0)-(far&&(side||angle===1||angle===3)&&step===0?2:0)-
        (stride*s*(back?-1:1)<0&&!side?2:0);
      const hip=s*(spread-1);
      const knee=Math.round((x+hip)*.5)+(side?2:0)+(lift&&side?2:0);
      const col=far&&side?black:metal;
      // Hip, thigh, strapped kneecap and shin.
      for(let i=0;i<10;i++){
        const u=Math.round(hip+(knee-hip)*i/9);
        paint(u-width-1,27+i,width*2+2,1,ink);
        paint(u-width,27+i,width*2,1,col);
        paint(u-width,27+i,1,1,far?steel:'#58727d');
      }
      // Folds and outer cargo pocket under the belt.
      paint(hip-width,30,2*width,1,black);
      paint(hip-width+1,31,width,1,steel);
      paint(hip+width-1,32,1,3,black);
      if(!side||!far){
        const pouch=hip+(s<0?-width-2:width-2);
        paint(pouch,30,4,5,ink);paint(pouch+1,31,2,3,col);
        paint(pouch,30,3,1,steel);paint(pouch+1,32,1,1,gear[id].coat[2]);
      }
      for(let i=0;i<7;i++){
        const u=Math.round(knee+(x-knee)*i/6);
        const calf=width-(i>3&&width>2?1:0);
        paint(u-calf-1,y-9+i,calf*2+2,1,ink);
        paint(u-calf,y-9+i,calf*2,1,black);
        paint(u-calf,y-9+i,1,1,i===3?steel:metal);
        if(i===2)paint(u-calf,y-9+i,calf*2,1,ink);
      }
      paint(knee-width-1,y-11,width*2+2,4,ink);
      paint(knee-width,y-11,width*2,back?1:3,col);
      paint(knee-width+1,y-11,width,1,steel);
      paint(knee+width-2,y-10,2,2,black);
      paint(knee-width,y-10,1,1,gear[id].coat[3]);
      const boot=x-width-1+(side?1:0);
      paint(boot+1,y-4,2*width,5,ink);
      paint(boot+2,y-4,2*width-2,2,metal);
      paint(boot+1,y-4,width,1,steel);
      const toe=side?3:angle===1?2:s;
      paint(boot+toe,y-2,2*width+2,3,ink);
      paint(boot+toe+1,y-2,2*width,2,black);
      paint(boot+toe+1,y-2,width,1,far?metal:steel);
    }
  }
  function torso(ctx,id,dir,step,portrait) {
    const {coat:c,visor,width}=gear[id],a=Math.min(dir,8-dir);
    const back=a>=3,side=a===2,oblique=a===1||a===3;
    const doc=id==='medico',trooper=id==='guardia',support=c===rescue;
    const cap=id==='apoyo_delgada',climber=id==='apoyo',runner=id==='apoyo_fitness';
    const wide=id==='apoyo_curvy',bounce=step===2||step===4?1:0;
    const pixel=brush(ctx,dir);
    const box=(x,y,w,h,color)=>pixel(x,y-bounce,w,h,color);
    const plate=(x,y,w,h,p)=>{
      box(x+1,y,w-2,h,ink); box(x,y+1,w,h-2,ink);
      box(x+1,y+1,w-2,h-2,p[0]); box(x+1,y+1,w-3,h-3,p[1]);
      box(x+1,y+1,w-2,1,p[3]); box(x+1,y+2,2,h-4,p[2]);
      box(x+1,y+1,2,1,p[4]);
    };
    const pack=[black,metal,steel,'#86a1a4',cold];
    const cross=(x,y)=>{
      box(x-3,y-3,7,7,'#114548');
      box(x-1,y-3,3,7,visor);box(x-3,y-1,7,3,visor);
      box(x-1,y-1,2,2,'#d8fff2');
    };
    const w=width-(side?3:oblique?1:0), mid=side?4:oblique?2:0;
    const tail=step===1?1:step===3?-1:0;
    // Pack behind the profile, with projecting antenna or coiled cable.
    if(side||oblique)plate(-w-4,14,8,13,climber?rescue:pack);
    if(cap||climber){
      box(-w-2,6+tail,2,15,ink);box(-w-2,7+tail,1,10,steel);box(-w-2,6+tail,2,2,visor);
    }
    // Raised collar and fabric under the armor.
    box(-w,14,w*2,12,ink);box(-w+1,15,w*2-2,11,c[1]);
    box(-w+1,15,w*2-4,9,c[2]);box(-w+1,16,2,10,c[3]);
    box(-w+1,24,w*2-2,6,ink);box(-w+2,24,w*2-4,5,c[0]);
    box(-w+2,24,2,3,c[2]);box(-w+3,27,w*2-6,2,black);
    // Load-bearing vest and utility belt.
    const center=side?2:mid;
    plate(center-5,16,10,11,doc?medic:pack);
    box(center-3,19,6,1,black);box(center-3,21,6,1,black);
    box(center-3,23,6,1,black);box(center-2,19,3,1,steel);
    box(center-3,25,2,2,c[2]);box(center,25,3,2,c[3]);
    box(center-1,27,3,2,steel);box(center,28,2,1,ink);
    if(back){
      plate(center-6,16,12,12,climber?rescue:pack);
      box(center-4,20,8,1,ink);box(center-4,23,8,1,ink);
      box(center-4,24,2,2,c[3]);box(center+2,24,2,2,c[3]);
    }
    if(doc)cross(center,21);
    if(runner||climber)for(let i=0;i<10;i++){
      const x=center+4-i;
      box(x,16+i,3,2,ink);box(x+1,16+i,1,2,climber?'#df9b47':rescue[3]);
    }
    if(climber)for(let i=0;i<3;i++){
      box(center-3,19+i*2,6,1,'#d78b39');box(center-3,19+i*2,2,1,'#ffe492');
    }
    // Shoulder caps remain visible when the aimed weapon is drawn behind the actor.
    for(const s of [1,-1]){
      if(side&&s>0)continue;
      const x=side?-3:s<0?-w-3:w-3, y=side?15:s>0&&oblique?14:16;
      if(portrait){
        plate(x,y+2,6,9,c);plate(x,y+9,6,6,pack);
        box(x+1,y+13,4,3,ink);box(x+1,y+13,2,2,steel);
      }
      plate(x,y,trooper&&s<0?7:6,7,c);
      box(x+1,y+3,4,2,c[2]);box(x+1,y+5,4,1,black);
      if(s<0){
        box(x,y+1,1,4,cold);box(x+1,y+3,3,1,doc?'#0a686b':trooper?'#ed8c2f':ink);
      }
    }
    if(doc||wide||trooper){
      plate(-w-2,24+tail,6,7,doc?medic:pack);
      box(-w-1,26+tail,4,1,doc?'#0c5550':steel);
      if(wide)plate(w-3,24-tail,6,7,pack);
    }
    if(support){box(-w,25,5,3,ink);box(-w+1,26,3,1,visor);}
    if(cap){
      for(let i=0;i<10;i++)box(-w-1-Math.floor(i/3),16+i,5,1,i%4?c[2]:c[3]);
    }
    // Scarf, jacket collar and rescue hood.
    if(trooper){
      const off=side?-4:-6;
      for(let i=0;i<8;i++){
        const x=off-Math.floor(i/2)+tail;
        box(x,15+i,4,1,'#5c2c24');box(x,15+i,2,1,i%4?'#b34329':'#f48139');
      }
      box(-6,13,12,3,'#753226');box(-6,14,9,1,'#db552c');box(-6,14,3,1,'#ffab57');
    }else{
      box(-6,12,13,4,c[0]);box(-6,13,11,2,c[3]);box(-6,13,3,1,c[4]);
      if(wide)box(-6,15,11,2,c[2]);
    }
    // Helmet shell. The rear is armored, the side has a short visor and an earcup.
    const h=side?2:oblique?1:0, shell=runner?pack:c;
    const head=(x,y,w,height,col)=>box(h+x,y,w,height,col);
    head(-4,2,8,12,ink);head(-6,3,12,9,ink);head(-7,5,14,6,ink);
    head(-4,3,8,1,shell[4]);head(-5,4,10,2,shell[2]);head(-6,5,12,5,shell[1]);
    head(-4,4,6,1,shell[3]);head(-5,5,4,1,shell[3]);
    head(-6,5,1,4,cold);head(-5,6,9,1,shell[2]);head(3,4,2,2,shell[0]);
    head(-3,3,2,1,cold);
    if(cap){
      head(-6,5,12,3,c[3]);head(-5,7,side||oblique?14:10,1,ink);
    }else{
      head(-1,3,2,3,shell[1]);head(-1,3,1,2,shell[3]);
      head(-2,6,4,2,ink);head(-1,6,2,1,steel);
    }
    if(back){
      head(-5,7,10,4,shell[0]);head(-4,7,8,2,shell[2]);
      head(-4,9,8,2,black);head(-3,9,6,1,shell[3]);head(-3,11,6,2,metal);
      head(-2,10,4,1,visor);
    }else{
      const left=side?2:oblique?-2:-5, width=side?5:oblique?8:10;
      head(left-1,7,width+2,5,ink);head(left,8,width,3,doc?'#0b858a':'#894823');
      head(left,8,width,2,visor);head(left+1,8,2,1,'#fff9cd');
      const mask=side?4:oblique?2:0;
      head(mask-3,11,6,3,black);head(mask-2,11,4,1,steel);head(mask-2,13,4,1,metal);
      head(mask-3,11,1,2,metal);head(mask-1,11,1,2,ink);
    }
    if(oblique||side||trooper){
      const x=side?-5:-7;
      head(x,7,4,5,ink);head(x+1,7,2,4,metal);
      head(x+1,7,2,1,steel);head(x+1,9,2,1,visor);
      if(trooper){head(x-1,5,4,3,ink);head(x,6,3,1,'#fff1aa');}
    }
  }
  function preview(ctx,id,dir=1,phase=0,walking=false){
    if(!Object.hasOwn(gear,id))return false;
    const step=walking?1+phase%4:0;
    ctx.save();legs(ctx,id,dir,step);torso(ctx,id,dir,step,true);ctx.restore();
    return true;
  }
  function layer(id,dir,step,paint){
    const key=id+'/'+dir+'/'+step+'/'+(paint===legs?'legs':'torso');
    if(!cache.has(key)){
      const tile=document.createElement('canvas');
      tile.width=tile.height=48;
      paint(tile.getContext('2d'),id,dir,step,false);
      cache.set(key,tile);
    }
    return cache.get(key);
  }
  function draw(ctx,id,pose,flash){
    if(!Object.hasOwn(gear,id))return false;
    const {n,move,dir,step}=pose;
    const lower=layer(id,move,step,legs), upper=layer(id,dir,step,torso);
    const y=n-1-47*n/48;
    ctx.drawImage(flash?G.Sprites.white(lower):lower,0,y,n,n);
    ctx.drawImage(flash?G.Sprites.white(upper):upper,0,y,n,n);
    return true;
  }
  // H4-B. Three independent 48px layers, anchored to the original (24,47).
  const survivorLayers=new Map();
  function survivorLayer(part,dir,phase=part==='coat'?0:-1){
    const key=part+'/'+dir+'/'+phase;
    if(survivorLayers.has(key))return survivorLayers.get(key);
    const tile=document.createElement('canvas');
    tile.width=tile.height=48;
    const draw=brush(tile.getContext('2d'),dir),a=Math.min(dir,8-dir);
    const palette={k:'#15131f',b:'#2b2530',d:'#423441',m:'#66515a',s:'#957262',
      h:'#4d302b',r:'#855137',t:'#bd7750',f:'#eeae73',i:'#ffe3ae',
      o:'#663918',u:'#a65a1c',y:'#dc8c21',g:'#ffc444',l:'#ffe779'};
    function stamp(x,y,rows){
      for(const [j,row] of rows.entries())for(let i=0;i<row.length;i++){
        if(palette[row[i]])draw(x+i,y+j,1,1,palette[row[i]]);
      }
    }
    if(part==='head'){
      const hair=[
        '..kk.kkkk....','.kbhkhrbhkk..','kkhrhhbbbhkk.',
        'khhbbkbhbbkhk','kbhkbhkbbbhbk','kkbhkbkkbhbbk'
      ];
      const face=[
        ['.khtthftttbk.','.khrrtttrrhk.','.ktkftftkttk.','.krtttftrtrk.','..khtrrrthk..','...khrtrhk...'],
        ['.kbhbthtthtfk','.kbhhrttfrttk','.khtrtktffktk','.kbhhttttffrk','..kbhrrhrtrk.','....kkhrthk..'],
        ['.kbbbhhhttttk','.kbhbhhtrrrk.','.kbbtrhtfktk.','.kbhhhhttfftk','..khbhhrtrrk.','...kbbhhrhk..'],
        ['.kbhhbbbhbhk.','.kbbhbhbbhtk.','.khbbbhbhtrk.','.kbhbhbbhtrk.','..kbkbhbhhk..','...kkbbkkk...'],
        ['.kbhhbbbhbhk.','.kbbhbhbbbhk.','.khbbbhbhbbk.','.kbhbhbbhbhk.','..kbkbhbhbk..','...kkbbkkk...']
      ];
      stamp(-6+(a===2?2:a===1||a===3?1:0),2,hair.concat(face[a]));
    }else if(part==='coat'){
      const side=a===2,back=a>=3,w=side?8:a===1||a===3?10:11;
      for(let j=0;j<17;j++){
        const h=w-(j<3?3-j:j>13?1:j>8?2:0);
        draw(-h,13+j,h*2,1,palette.k);
        draw(1-h,13+j,2*h-2,1,palette[j>13?'u':'y']);
        draw(1-h,j+13,2,1,palette[j<7?'g':'u']);
        draw(h-4,j+13,3,1,palette[j%5===0?'y':'u']);
      }
      if(back||side){
        stamp((side?-10:-7)+phase,16+Math.abs(phase),['.kkkkkkkkkk.','kmmdddddddbk','kdbbbbbbbbdk','kdbggggggbdk','kbbyyyyyybkk','kbbbbbbbbbbk','kdmdddddddbk','kdbbbbkbbbdk','kbbddbkddbbk','kbbbbbkbbbbk','.kkkkkkkkkk.']);
      }else{
        const mid=a===1?3:0;
        stamp(mid-4,16,['ubbdddbbu','yobmmdboy','ygkbdbkgy','ygkbdbkgu','yukbdbkgu','yukddbkgu','ugkbbbkuy','yykddbkuy','uukbbbkuy','gykbbbkgu','uokmmmkou','uokbdbkou','okkkkkkko']);
        stamp(mid+3,18,['.k..','ksik','kffk','kddk','.kk.']);
        for(let j=0;j<10;j++)draw(mid+2-j,18+j,2,1,palette.b);
      }
      stamp(-w+1+phase,19,['gyu','uoy','yyu','gyo','uyo','uoy','yyo','goo','uyy','uoo','kkk']);
      stamp(-7+phase,12,['.kkk......kkk.','kmddkkkkkkddbk','kbsmmddddddbbk','.kbddmmmmdbbk.','..kbbddddbbk..','...kkbbbbkk...','.....kkkk.....']);
      stamp(-7+phase,16,['kbdk','kmdbk','.kbdbk','..kbk']);
      if(a!==2)stamp(-w+1,15,['.lg','ggy','gyu','yuo']);
    }else if(part==='fallen'){
      // Fold at the knee and let one sleeve fall across the chest.
      stamp(-9,25,[
        '..kkkkkkkkkkkkkkk','..kmdmdddkdbbbbbkk','.kmdddbbkbbdddbbk',
        '.kmdmddbkbbbkbbbk','kdmdddbbkbbbkbbbk','kdddbbbkkdbbkbbbk',
        'kmdbbbkkkdbbkkbbk','kddbbkk.kbbbk..kk','kdbbkk..kdbbkk...',
        'kdbbkk..kkdbbkk..','kkmmkk...kkdbbkk.','.kdbbkk...kkdbbk.',
        '.kkdbbkk..kmdmbk.','..kkdbbk..kbbbbk.','...kdbbk..kbbbdk.',
        '...kdmbk..kkbbdkk','...kbbbk...kbbbdk','..kkbbbk...kkkkkk',
        '..kdbbbk.........','..kkkkkk.........'
      ]);
      stamp(-10,15,['.kkk','kgyuk','kgyyk','kuyuk','kyyukk','kuyyukkk','.kuuggumkk','..kkkuyyukk','.....kkbbdmk','.......kkbbk','.........kk']);
    }else{
      const side=a===2,spread=side?2:a===0||a===4?5:4;
      // Eight half-strides bridge planted idle and the sixteen full strides.
      const t=(phase>=16?(phase-16)*2:phase)*Math.PI/8;
      const reach=phase<0?0:phase>=16 ? .5:1;
      for(const s of [-1,1]){
        const stride=reach*s*Math.cos(t),lift=reach*Math.max(0,s*Math.sin(t));
        const foot=s*spread+Math.round(stride*(side?6:spread===4?4:0));
        const sole=46-Math.round(lift*(side?3:4));
        for(let j=26;j<=sole;j++){
          const u=(j-26)/(sole-26),x=Math.round(s*(spread-1)*(1-u)+foot*u+Math.sin(Math.PI*u)*(side?1+lift*2:0));
          const b=j<33?4:j>sole-6?3:Math.abs(j-35)<=1?4:3;
          draw(x-b,j,b*2,1,palette.k);
          draw(x-b+1,j,b*2-2,1,palette[j>sole-5?'b':j===34?'k':s===1?'d':'b']);
          draw(x-b+1,j,j===32||j===36?3:1,1,palette[j===31?'u':j%4===0?'m':'d']);
        }
        const hip=s*(spread-1);
        stamp(hip-3,30,['kmmddk','kdbbbk','kdbmdk','kbbbdk']);
        stamp(foot-2,sole-5,['kmdkk','kbbbk','kmmmk']);
        stamp(foot-3+(side?2:a===1?1:0),sole-2,['kmdbbbk','kbbbbbk','kkkkkkk']);
      }
    }
    survivorLayers.set(key,tile);
    return tile;
  }
  // Render history is per object, never serialized or attached to NPC state.
  const motion=new WeakMap();
  const wrap=d=>((d+12)%8)-4;
  const octant=v=>(Math.round(v)+8)%8;
  const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
  function track(npc,p,t){
    let m=motion.get(npc);
    if(!m||(t===0&&m.face!==p.dir)||t<m.t||t-m.t>.25||m.down){
      m={t,face:p.dir,feet:p.move,weight:p.step?1:0,phase:0,trail:0,down:false};
      motion.set(npc,m);
    }
    const dt=t-m.t;
    if(dt>0){
      const delta=wrap(p.dir-m.face);
      m.face=(m.face+8+Math.sign(delta)*Math.min(Math.abs(delta),dt*22))%8;
      if(p.step){
        const turn=wrap(p.move-m.feet);
        m.feet=(m.feet+8+Math.sign(turn)*Math.min(Math.abs(turn),dt*18))%8;
      }
      m.weight+=((p.step?1:0)-m.weight)*(1-Math.exp(-dt*18));
      const drag=Math.sin(m.phase-.65)*m.weight+Math.max(-1,Math.min(1,delta));
      m.trail+=(drag-m.trail)*(1-Math.exp(-dt*14));
      m.t=t;
    }
    if(p.step)m.phase=2*Math.PI*(npc.anim.progress?.()??(p.step-1)/4);
    return m;
  }
  function fallen(ctx,npc,dir,quiet){
    let m=motion.get(npc);
    if(m&&!m.settled){
      // NPC age no longer advances. Sample the active simulation only during the fall.
      const room=G.RiftExpedition?.state;
      const now=room?.active?room.time:G.Game?.st?.time;
      if(!m.down){m.down=true;m.start=now;m.room=!!room?.active;m.facing=octant(m.face)}
      const u=(now-m.start)/.36;
      if(!quiet&&m.room===!!room?.active&&u>=0&&u<1){
        const f=ease(u),bend=ease(u*3),side=m.facing>4?-1:1;
        const tilt=1.48*ease((u-.12)/.88);
        ctx.translate(0,-21+8*f+2*bend*(1-f));
        ctx.rotate(side*tilt);ctx.translate(0,24);
        ctx.drawImage(survivorLayer('coat',m.facing),-24,-47);
        ctx.drawImage(survivorLayer('fallen',m.facing),-24,-47-2*(1-f));
        ctx.translate(0,-34);ctx.rotate(-.24*f+.14*Math.sin(Math.PI*u));
        ctx.drawImage(survivorLayer('head',m.facing),-24,-13);
        return;
      }
      m.settled=true;
    }
    dir=m?.facing??dir;
    ctx.translate(0,-13);ctx.rotate((dir>4?-1:1)*1.48);ctx.translate(0,24);
    ctx.drawImage(survivorLayer('coat',dir),-24,-47);
    ctx.drawImage(survivorLayer('fallen',dir),-24,-47);
    ctx.translate(0,-34);ctx.rotate(-.24);
    ctx.drawImage(survivorLayer('head',dir),-24,-13);
  }
  function survivor(ctx,p,npc){
    const {n,dir,move,step}=p,t=npc.age||0,quiet=!!G.Settings?.get?.('calm');
    ctx.save();ctx.translate(n/2,n-1);ctx.scale(n/48,n/48);
    if(npc.incapacitated){fallen(ctx,npc,dir,quiet);ctx.restore();return}
    const m=track(npc,p,t),phase=m.phase,walk=quiet?0:m.weight;
    const facing=quiet?dir:octant(m.face),feet=quiet?move:octant(m.feet);
    const turn=quiet?0:Math.max(-1,Math.min(1,wrap(dir-m.face)));
    const side=Math.cos(p.aim)<-1e-6?-1:1;
    const breathe=quiet?0:(1-walk)*Math.sin(t*2.75+.19*Math.sin(t*1.37));
    const stride=Math.sin(phase)*walk;
    const progress=1-(npc.reload||0)/(npc.weapon?.reloadTime||1);
    const load=ease(progress/.28)*ease((1-progress)/.3);
    const elapsed=.5-(npc.invuln||0);
    const hit=ease(elapsed/.075)*ease((.45-elapsed)/.375);
    const recoil=Math.min(1,(npc.flash||0)/.09);
    const energy=quiet ? .32:1;
    const lean=side*(load*.135-hit*.21-recoil*.04)*energy+.047*stride+.033*turn;
    const lift=-.94*Math.cos(phase)**2*walk-.66*breathe;
    const dip=energy*(load*1.45+hit*1.8);
    const x=.58*stride+side*energy*(load*.38-hit*.7),y=lift+dip;
    // Pull the trailing boot into its rest position before the last weight shift.
    const index=(Math.round(phase*8/Math.PI)+12)%16;
    const leg=m.weight<.16?-1:m.weight<.75?16+Math.round(index/2)%8:index;
    ctx.drawImage(survivorLayer('legs',feet,leg),-24,-47);
    ctx.translate(x,-20+y);ctx.rotate(lean);
    const lag=quiet?0:Math.round(Math.max(-1,Math.min(1,m.trail+.6*hit-.55*load)));
    ctx.drawImage(survivorLayer('coat',facing,lag),-24,-27);
    ctx.translate(-.42*stride,-14+.28*breathe+energy*(1.45*load+.45*hit));
    ctx.rotate(-lean*.53+side*energy*(.27*load-.22*hit)-.053*turn);
    ctx.drawImage(survivorLayer('head',quiet?dir:octant(m.face+turn*.6)),-24,-13);
    ctx.restore();
  }
  return Object.freeze({preview,draw,survivor});
})();

/* Archivo: independent character rig, weather and menu-only audio. */
G.ArchivoLive=(()=>{
  const key='scp-survivor.archivo.v1';
  const options={ambient:.52,interface:.6,weather:true,reduce:false};
  try{
    const v=JSON.parse(localStorage.getItem(key)||'{}');
    for(const k in options)if(typeof v[k]===typeof options[k])
      options[k]=typeof v[k]==='boolean'?v[k]:Math.max(0,Math.min(1,v[k]));
  }catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(options));}catch{}};
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>motion.matches||options.reduce;
  const clamp=x=>Math.max(0,Math.min(1,x));
  function ease(x){x=clamp(x);return x*x*(3-2*x);}
  const rand=(a,b)=>a+(b-a)*Math.random();
  // The pistol, glove, forearm, sleeve and helmet pivot independently.
  function rig(img){
    function layer(points){
      const c=document.createElement('canvas');c.width=212;c.height=475;
      const g=c.getContext('2d');g.beginPath();
      for(const [x,y] of points)g.lineTo(x,y);
      g.closePath();g.clip();g.drawImage(img,0,0);return c;
    }
    const torso=layer([[91,70],[151,66],[174,77],[212,91],[212,475],[0,475],[0,324],[43,304],[50,246],[62,203],[65,172],[71,150],[87,111],[66,84]]);
    const head=layer([[74,0],[170,0],[170,60],[156,78],[106,78],[78,64]]);
    const upper=layer([[0,75],[73,75],[82,101],[64,168],[62,192],[12,190]]);
    const fore=layer([[13,171],[60,171],[46,232],[42,247],[10,250],[6,238]]);
    const gun=layer([[4,236],[22,231],[31,243],[30,258],[22,274],[20,313],[0,313]]);
    // Medical rescue rig. Paint the extra parts once in a 2px grid, then pivot
    // them with the same skeleton as the animated operator.
    function medicalPart(draw){
      const canvas=document.createElement('canvas');canvas.width=212;canvas.height=475;
      const g=canvas.getContext('2d');g.scale(2,2);
      const ink='#0b141e',slate='#253947',steel='#526c78',mid='#899fa4',
        bone='#c3d0c8',edge='#fbebc9',teal='#137578',ice='#6efcf0';
      function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
      function plate(x,y,w,h,b,color){
        for(let i=0;i<h;i++){
          const d=Math.max(0,b-Math.min(i,h-1-i));box(x+d,y+i,w-d*2,1,color);
        }
      }
      function shell(x,y,w,h,b=3){
        plate(x,y,w,h,b,ink);plate(x+1,y+1,w-2,h-2,b-1,steel);
        plate(x+1,y+1,w-4,h-5,b-1,mid);plate(x+1,y+1,w-6,h-7,b-1,bone);
        box(x+b,y+1,w-b*2-1,1,edge);box(x+1,y+b,1,h-b*2-2,edge);
        box(x+w-4,y+b,1,h-b*2,slate);box(x+b,y+h-3,w-2*b,1,slate);
        box(x+3,y+h-5,2,1,steel);box(x+w-6,y+3,1,1,steel);
      }
      function mark(x,y,s,color){
        box(x+s,y,s,3*s,color);box(x,y+s,s*3,s,color);
      }
      draw({box,plate,shell,mark,ink,slate,steel,mid,bone,edge,teal,ice});return canvas;
    }
    const hood=medicalPart(({box,plate,shell,mark,ink,slate,steel,mid,bone,edge,teal,ice})=>{
      // Wide sealed face shield, twin respirator cartridges and task light.
      plate(38,4,39,32,9,ink);shell(39,0,39,31,9);
      plate(42,5,32,20,6,'#d8dfd4');box(50,2,13,2,edge);
      box(52,5,3,4,steel);box(61,3,3,7,teal);box(65,4,1,7,slate);
      plate(55,6,14,6,2,slate);box(57,7,10,3,ink);box(59,8,6,1,ice);
      plate(45,11,34,21,5,slate);plate(47,12,31,18,4,ink);
      plate(49,14,28,13,3,'#0e555f');plate(50,15,26,9,2,'#00a5aa');
      plate(52,16,23,5,1,'#14e2d6');box(53,16,17,1,'#e2ffff');
      box(56,17,3,5,ice);box(59,17,2,2,'#ecffff');box(72,17,1,4,ice);
      for(let i=0;i<4;i++)box(53+i,23-i,2,1,ice);
      box(65,23,9,1,'#08777f');box(51,27,22,1,steel);
      plate(54,27,21,14,4,ink);plate(56,28,17,11,3,steel);
      plate(58,29,13,9,2,slate);
      for(let i=0;i<3;i++)box(60,30+i*2,9,1,ink);
      shell(36,13,12,16,3);mark(38,16,2,teal);
      for(const x of [47,71]){
        plate(x,27,10,11,2,ink);plate(x+1,28,8,8,2,mid);box(x+2,29,4,1,bone);
        for(let i=0;i<3;i++)box(x+2+i*2,31,1,4,slate);
      }
    });
    const pack=medicalPart(({box,plate,shell,mark,ink,slate,steel,mid,bone,edge,teal,ice})=>{
      // Rescue pack with an insulated oxygen cylinder, valve and pressure gauge.
      plate(9,31,37,81,6,ink);shell(11,32,30,70,4);
      box(14,36,22,4,teal);box(17,37,8,1,ice);
      box(14,46,6,54,slate);box(12,43,25,3,steel);
      box(8,36,5,9,ink);box(6,37,8,2,steel);box(9,35,3,2,'#ffae48');
      plate(3,42,14,58,4,ink);plate(4,43,12,55,3,steel);
      plate(5,44,8,53,2,mid);box(5,47,3,47,bone);box(5,47,1,45,edge);
      box(4,49,12,7,teal);box(5,49,3,7,ice);
      for(const y of [61,85]){box(2,y,16,6,ink);box(3,y+1,13,2,slate);box(4,y+1,3,2,steel);}
      plate(8,102,17,11,3,slate);box(11,104,10,2,mid);
    });
    const vest=medicalPart(({box,plate,shell,mark,ink,slate,steel,mid,bone,edge,teal,ice})=>{
      shell(40,44,39,44,5);shell(79,50,14,29,4);
      box(43,49,31,2,edge);box(46,54,27,3,steel);
      for(const x of [44,69]){
        box(x,45,6,44,slate);box(x,47,2,36,steel);
        box(x-1,56,8,7,ink);box(x,57,6,4,mid);box(x+1,58,4,2,slate);
      }
      plate(51,59,17,17,2,teal);mark(53,61,4,'#edfff7');
      box(52,79,14,2,steel);box(52,79,6,1,ice);
      for(let i=0;i<3;i++){
        const x=79+i*5;box(x,82,5,17,ink);box(x+1,84,3,12,bone);
        box(x+1,89,3,5,i===1?'#f4a94d':'#16b0ac');box(x+1,81,3,3,steel);
      }
      shell(42,103,30,21);plate(46,107,20,11,1,slate);mark(51,108,3,ice);
      shell(68,149,18,23,4);shell(27,153,21,24,5);
      box(30,165,15,2,teal);box(70,161,13,2,teal);
      for(const [x,y] of [[25,187],[68,182]]){
        box(x,y,15,5,slate);box(x,y+1,13,2,bone);box(x,y+1,5,1,edge);
      }
    });
    const sleeve=medicalPart(({box,shell,mark,teal,slate,ice})=>{
      shell(21,44,17,24,4);mark(23,49,4,teal);
      box(19,68,16,5,slate);box(20,69,12,2,ice);
    });
    const cuff=medicalPart(({box,shell,teal,ice})=>{
      shell(11,97,13,20,3);box(12,105,9,5,teal);box(13,106,6,1,ice);
    });
    // Separate upper body and planted boots. The boots stay in place when
    // the hips shift, instead of rocking the entire image around its centre.
    function canvasCrop(source,y,h){
      const canvas=document.createElement('canvas');canvas.width=212;canvas.height=475;
      const ctx=canvas.getContext('2d');ctx.drawImage(source,0,y,212,h,0,y,212,h);
      return canvas;
    }
    const jacket=canvasCrop(torso,0,288),legs=canvasCrop(torso,274,201);
    const vestBody=canvasCrop(vest,0,288),vestLegs=canvasCrop(vest,274,201);
    // Back-facing armour for the reaction pose. Use the same silhouette and
    // outline/rim palette as the approved operator, with layered pack,
    // helmet plates, equipment straps and no visible visor.
    function rear(medic){
      return medicalPart(({box,plate,shell,mark,ink,slate,steel,mid,bone,edge,teal,ice})=>{
        const dark=medic?'#263943':'#212527',main=medic?'#627b81':'#343a3d',
          hi=medic?'#b2cbc8':'#697170',warm=medic?'#80f9ee':'#edaa4b';
        plate(39,3,43,34,9,ink);plate(40,3,40,28,8,dark);
        plate(42,4,36,22,7,main);box(48,4,22,2,hi);box(43,9,3,15,hi);
        box(48,10,26,4,dark);box(49,11,24,1,hi);
        box(47,18,29,8,ink);box(49,20,23,4,main);
        for(let i=0;i<6;i++)box(51+i*3,21,2,3,dark);
        box(58,27,7,3,warm);box(60,28,2,1,edge);
        plate(50,31,24,9,4,ink);box(53,33,18,3,dark);
        // Large back carrier / oxygen and medical supplies.
        plate(35,44,59,72,6,ink);plate(36,44,56,69,5,dark);
        plate(39,47,50,62,5,main);box(42,48,41,2,hi);
        for(let i=0;i<4;i++){
          const y=53+i*12;plate(43,y,42,10,2,ink);
          plate(44,y+1,40,7,1,main);box(46,y+2,36,1,hi);
          box(77,y+5,4,2,dark);
        }
        for(const x of [39,87]){
          box(x,49,5,62,dark);box(x,51,2,57,hi);
          box(x-1,71,7,6,ink);box(x,72,5,3,main);
        }
        plate(49,100,29,16,3,ink);box(51,103,25,9,main);
        if(medic){
          plate(53,61,25,25,3,teal);mark(57,65,5,'#eafff5');
          shell(83,50,13,56,4);box(85,58,8,12,teal);box(86,59,4,2,ice);
        }else{
          box(53,64,22,4,hi);box(53,69,16,1,warm);
          box(65,84,11,6,dark);box(67,85,7,3,main);
        }
        // Fabric segments around the hips help keep the silhouette instead
        // of drawing a solid square shape over the torso.
        for(let i=0;i<3;i++){box(42+i*12,119,10,9,dark);box(43+i*12,119,8,2,hi);}
      });
    }
    const rearGuard=rear(false),rearMedic=rear(true);
    // Reuse the exact helmet and equipment in a cropped portrait.
    const card=document.querySelector('#operations-menu .operations-main-actor');
    if(card&&!card.querySelector('.archivo-medic-face')){
      const face=document.createElement('canvas');face.className='archivo-medic-face';
      face.setAttribute('aria-hidden','true');face.width=156;face.height=146;
      const g=face.getContext('2d');g.imageSmoothingEnabled=false;
      for(const part of [pack,torso,vest,hood,upper,sleeve])g.drawImage(part,-25,4);
      card.append(face);
    }
    const gripRest=[21,247],gripHolster=[58,234],shoulder=[63,111],elbow=[37,180];
    const l1=Math.hypot(elbow[0]-shoulder[0],elbow[1]-shoulder[1]),
      l2=Math.hypot(gripRest[0]-elbow[0],gripRest[1]-elbow[1]);
    const armAngle=Math.atan2(elbow[1]-shoulder[1],elbow[0]-shoulder[0]),
      foreAngle=Math.atan2(gripRest[1]-elbow[1],gripRest[0]-elbow[0]);
    // Anatomical target positions. Draw and holster share the exact same
    // transfer points; the weapon cannot jump between the belt and hand.
    const routes={
      draw:[[0,...gripRest,0],[.18,...gripHolster,0],[.33,58,181,0],
        [.46,91,181,-1.33],[.61,103,174,-1.63],[.72,58,181,0],
        [.86,...gripHolster,0],[1,...gripRest,0]],
      reload:[[0,...gripRest,0],[.18,...gripHolster,0],[.31,59,181,0],
        [.42,104,174,-1.42],[.69,104,174,-1.42],[.76,57,181,0],
        [.86,...gripHolster,0],[1,...gripRest,0]],
      holster:[[0,...gripRest,0],[.18,...gripHolster,0],[.34,58,181,0],
        [.49,78,182,-1.12],[.68,58,181,0],[.86,...gripHolster,0],[1,...gripRest,0]],
      radio:[[0,...gripRest,0],[.28,111,110,-.2],[.72,111,110,-.2],[1,...gripRest,0]],
      kit:[[0,...gripRest,0],[.3,118,196,-.6],[.72,115,178,-.9],[1,...gripRest,0]],
      alert:[[0,...gripRest,0],[.36,...gripHolster,0],[.69,...gripHolster,0],[1,...gripRest,0]]
    };
    function interpolate(route,t){
      if(!route)return [...gripRest,0];
      for(let i=1;i<route.length;i++){
        const p=route[i-1],q=route[i];
        if(t<=q[0]){
          const f=ease((t-p[0])/(q[0]-p[0]));
          return [p[1]+(q[1]-p[1])*f,p[2]+(q[2]-p[2])*f,p[3]+(q[3]-p[3])*f];
        }
      }
      return route[route.length-1].slice(1);
    }
    function solve(tx,ty){
      let dx=tx-shoulder[0],dy=ty-shoulder[1],d=Math.hypot(dx,dy);
      d=Math.max(Math.abs(l1-l2)+.01,Math.min(l1+l2-.01,d));
      const angle=Math.atan2(dy,dx),angle1=angle+Math.acos((l1*l1+d*d-l2*l2)/(2*l1*d));
      const ex=shoulder[0]+l1*Math.cos(angle1),ey=shoulder[1]+l1*Math.sin(angle1);
      const gx=shoulder[0]+d*Math.cos(angle),gy=shoulder[1]+d*Math.sin(angle);
      return {ex,ey,gx,gy,a1:angle1,a2:Math.atan2(gy-ey,gx-ex)};
    }
    return function render(c,role,action,t,clock){
      t=clamp(t);
      const medic=role==='medic',radio=action==='radio',kit=action==='kit',
        reach=ease((t-.08)/.26)*(1-ease((t-.68)/.29)),
        weaponAction=['draw','holster','reload'].includes(action);
      const rotate=action==='lookBack'?ease((t-.05)/.29)*(1-ease((t-.73)/.25)):0;
      const back=rotate>.5;
      // Pivot the shoulders after the helmet. Keep the stance planted during the turn.
      const foreshorten=1-.34*Math.sin(Math.PI*rotate);
      const inhale=.5-.5*Math.cos(clock*1.85);
      const listen=action==='lookBack'?Math.sin(Math.PI*rotate):0;
      const shift=Math.round((weaponAction?2.7:action==='alert'?5:2)*reach+3*Math.sin(clock*.88)+2*listen);
      const bob=Math.round(-3*inhale+Math.sin(clock*.74)-reach*(action==='alert'?3:1));
      const headTurn=(action==='scan'?Math.sin(t*Math.PI*2)*.13:reach*.032)-
        (action==='alert'?.1*reach:0)+.022*Math.sin(clock*1.31)-.14*listen;
      const [tx,ty,weaponAngle]=interpolate(routes[action],t),arm=solve(tx,ty);
      const weaponInHand=weaponAction&&t>=.18&&t<=.86;
      const insideSheath=weaponInHand&&Math.abs(weaponAngle)<.18&&Math.abs(arm.gx-gripHolster[0])<10&&arm.gy>185;
      const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
      const cross=(x,y,col)=>{rect(x+7,y,8,22,col);rect(x,y+7,22,8,col);};
      function at(source,sx,sy,x,y,rotation){
        c.save();c.translate(x,y);c.rotate(rotation);c.drawImage(source,-sx,-sy);c.restore();
      }
      function pistol(x,y,a){
        at(gun,gripRest[0],gripRest[1],x,y,a);
      }
      function glove(x,y,angle){
        c.save();c.translate(x,y);c.rotate(angle);
        rect(-8,-10,19,19,'#090e12');rect(-7,-9,15,15,'#1c262a');
        rect(-5,-8,12,4,'#667073');rect(-6,-2,4,9,'#394447');
        rect(8,-5,3,9,'#11171a');rect(-4,6,12,2,'#343e3f');c.restore();
      }
      c.clearRect(0,0,212,475);c.imageSmoothingEnabled=false;
      c.save();

      // Keep the soles at the original coordinates. Only the top of each
      // leg follows the shifted hips and chest.
      c.save();
      c.transform(1,0,-shift/201,1-bob/201,shift*475/201,bob*475/201);
      c.drawImage(legs,0,0);
      if(medic)c.drawImage(vestLegs,0,0);
      c.restore();
      c.translate(106+shift,bob);c.scale(back?-foreshorten:foreshorten,1);c.translate(-106,0);
      if(medic&&!back)c.drawImage(pack,0,0);
      c.drawImage(jacket,0,0);
      if(medic&&!back)c.drawImage(vestBody,0,0);
      if(!weaponInHand)pistol(...gripHolster,0);
      else if(insideSheath)pistol(arm.gx,arm.gy,weaponAngle);
      // The sheath visually hides the same part of the weapon whether it
      // is being grasped, drawn vertically, or completely stowed.
      rect(45,248,33,49,'#090e12');rect(47,250,28,43,'#252e32');
      rect(49,252,23,3,'#646e70');rect(49,256,3,27,'#495355');
      rect(69,256,4,34,'#161d20');rect(53,287,16,3,'#11191d');
      rect(45,243,34,9,'#141a1e');rect(49,245,23,3,'#626367');
      if(back){
        // The far arm passes behind the backpack during the turn.
        at(upper,...shoulder,...shoulder,arm.a1-armAngle);
        at(fore,...elbow,arm.ex,arm.ey,arm.a2-foreAngle);
        if(medic){at(sleeve,...shoulder,...shoulder,arm.a1-armAngle);at(cuff,...elbow,arm.ex,arm.ey,arm.a2-foreAngle);}
        c.drawImage(medic?rearMedic:rearGuard,0,0);
      }else{
        at(medic?hood:head,116,72,116,72,headTurn);
        at(upper,...shoulder,...shoulder,arm.a1-armAngle);
        if(medic)at(sleeve,...shoulder,...shoulder,arm.a1-armAngle);
        at(fore,...elbow,arm.ex,arm.ey,arm.a2-foreAngle);
        if(medic)at(cuff,...elbow,arm.ex,arm.ey,arm.a2-foreAngle);
        const handAngle=arm.a2-foreAngle;
        if(weaponInHand){
          if(!insideSheath)pistol(arm.gx,arm.gy,weaponAngle);
          glove(arm.gx,arm.gy,weaponAngle);
        }else{
          glove(arm.gx,arm.gy,handAngle);
        }
        if(radio&&reach>.22){
          // Radio body and antenna remain attached to the closed hand.
          c.save();c.translate(arm.gx-6,arm.gy-12);
          rect(-9,-17,20,35,'#0d1519');rect(-6,-14,14,28,'#39484c');
          rect(6,-32,3,16,'#20292d');rect(-3,-10,8,4,'#80b9ba');
          rect(-3,-4,8,2,'#171b20');rect(-3,4,4,4,'#ffb133');
          c.restore();
        }
        if(kit&&reach>.22){
          c.save();c.translate(arm.gx-9,arm.gy-2);
          rect(-15,-14,42,35,'#18252d');rect(-11,-11,34,27,'#17787d');
          rect(-10,-11,28,3,'#9ae1ce');cross(-5,-10,'#fff');c.restore();
        }
        if(action==='reload'&&t>.41&&t<.71){
          // Support hand reaches under the grip; the magazine is carried
          // down and guided back, never floats detached from the hand.
          const f=ease((t-.41)/.08)*(1-ease((t-.63)/.08));
          const y=arm.gy+15+Math.sin(ease((t-.47)/.17)*Math.PI)*22;
          const x=arm.gx+25*(1-f);
          // The support sleeve is the same segmented armour seen from the
          // opposite side. Bend it toward the magazine instead of drawing
          // an unconnected second hand.
          const sx=175,sy=115,dx=x+3-sx,dy=y+6-sy,d=Math.min(l1+l2-.1,Math.hypot(dx,dy));
          const dir=Math.atan2(dy,dx),theta=dir-Math.acos((l1*l1+d*d-l2*l2)/(2*l1*d));
          const ex=sx+l1*Math.cos(theta),ey=sy+l1*Math.sin(theta);
          const angle2=Math.atan2(y+6-ey,x+3-ex);
          function mirrored(part,ox,oy,px,py,rotation){
            c.save();c.translate(px,py);c.rotate(rotation);c.scale(-1,1);
            c.drawImage(part,-ox,-oy);c.restore();
          }
          mirrored(upper,...shoulder,sx,sy,theta-(Math.PI-armAngle));
          mirrored(fore,...elbow,ex,ey,angle2-(Math.PI-foreAngle));
          c.save();c.translate(x,y);c.rotate(.2);
          rect(-5,-20,12,32,'#0c1115');rect(-3,-18,8,25,'#4e585b');
          rect(-3,-15,2,21,'#85918e');rect(-7,9,15,5,'#171b1d');c.restore();
          glove(x+3,y+6,-.4);
        }
      }
      c.restore();
      const muzzleX=116+29*Math.cos(headTurn)+7*Math.sin(headTurn);
      const muzzleY=72+29*Math.sin(headTurn)-7*Math.cos(headTurn);
      return {back,breathVisible:!back&&rotate<.25,
        breathX:106+shift+(muzzleX-106)*foreshorten,breathY:muzzleY+bob,
        gripX:106+shift+(arm.gx-106)*(back?-foreshorten:foreshorten),
        gripY:arm.gy+bob,weaponInHand};
    };
  }
  function init(root,ready,operator){
    const scene=root.querySelector('.archivo-scene');
    const agent=scene.querySelector('.archivo-agent');
    const actor=document.createElement('canvas');actor.width=212;actor.height=475;
    let paint;
    const env=G.ArchivoAmbiente?.create?.(scene,actor);
    const a=actor.getContext('2d');
    let elapsed=0,last=0,frame=0,action='',start=0,next=1.9,turn=0,phase=0;
    const lengths={draw:4.2,holster:4.2,reload:3.8,radio:3.4,kit:3.8,scan:3.2,lookBack:4.15};
    const role=()=>root.dataset.operator||'guard';
    const visible=()=>!document.hidden&&!ready.hidden&&!root.closest('[hidden]');
    const home=()=>visible()&&!scene.closest('[hidden]')&&!document.querySelector('#gacha-trial-overlay:not([hidden])');
    const sound=id=>{if(visible())G.Audio.archiveCue(id);};
    function still(){const pose=paint?.(a,role(),'',0,0);env?.still(pose);}
    function resetWeather(){G.Audio.archiveRain(0);}
    function tick(now){
      frame=0;if(!home()||reduced())return;
      frame=requestAnimationFrame(tick);
      if(now-last<31)return;
      const dt=last?Math.min(.12,(now-last)/1000):0;last=now;elapsed+=dt;
      const duration=lengths[action]||1;
      if(action&&elapsed-start>=duration){action='';next=elapsed+rand(1.5,3.2);}
      const atmosphere=env?.advance(dt,{weather:options.weather,idle:!action});
      if(atmosphere?.alert&&action!=='lookBack'){
        action='lookBack';start=elapsed-atmosphere.alertAge;phase=0;
      }else if(!action&&elapsed>=next&&!atmosphere?.silhouette){
        const list=role()==='medic'?['kit','scan','radio','draw','reload']:['draw','scan','radio','reload'];
        action=list[turn++%list.length];start=elapsed;phase=0;
      }
      const t=clamp((elapsed-start)/(lengths[action]||1));
      if(action&&t>.23&&!phase){phase=1;if(['draw','radio','kit'].includes(action))sound(action);else if(action==='reload')sound('draw');}
      if(action&&t>.83&&phase===1){phase=2;if(['draw','reload','holster'].includes(action))sound('click');}
      if(atmosphere?.thunder)sound('thunder');
      G.Audio.archiveRain(atmosphere?.storm||0);
      if(scene.dataset.action!==action)scene.dataset.action=action;
      const pose=paint?.(a,role(),action,t,elapsed);
      if(atmosphere)env.paint(atmosphere,pose,dt,action);
    }
    function sync(){
      if(!visible()&&G.Audio.track==='village')G.Audio.music(null);
      const live=home()&&!reduced();
      scene.classList.toggle('quiet',reduced());
      G.Audio.archiveMix(visible()?options.ambient:0,visible()?options.interface:0);
      if(!live){cancelAnimationFrame(frame);frame=last=0;resetWeather();env?.suspend();still();}
      else if(!frame)frame=requestAnimationFrame(tick);
    }
    root.addEventListener('click',e=>{
      const btn=e.target.closest('button');if(!btn)return;
      if(btn.dataset.role){
        turn=0;next=elapsed+.36;action='';still();
        if(!reduced())btn.animate?.([{filter:'brightness(1.8)',transform:'scale(.96)'},{filter:'brightness(1)',transform:'scale(1)'}],{duration:380});
        sound('select');
      }else sound('click');
    });
    const observer=new MutationObserver(sync);
    for(const el of [ready,scene.closest('[data-screen]')])observer.observe(el,{attributes:true,attributeFilter:['hidden']});
    queueMicrotask(()=>{const g=document.getElementById('gacha-trial-overlay');if(g)observer.observe(g,{attributes:true,attributeFilter:['hidden']});});
    document.addEventListener('visibilitychange',()=>{sync();if(ready.hidden)return;G.Audio.music(document.hidden?null:'village');});
    motion.addEventListener?.('change',sync);
    window.addEventListener?.('resize',()=>{if(reduced()&&home())still();});
    const panel=root.querySelector('.operations-settings-display');
    const controls=document.createElement('div');controls.className='archivo-controls';
    for(const [id,title] of [['music','Música'],['ambient','Ambiente del menú'],['interface','Botones del menú'],['sfx','Efectos de juego'],['weather','Tormentas en el menú'],['reduce','Reducir movimiento y destellos del menú'],['muted','Silenciar todo']]){
      const label=document.createElement('label'),input=document.createElement('input'),value=document.createElement('output');
      const shared=['music','sfx','muted'].includes(id),initial=(shared?G.Audio.settings:options)[id];
      input.dataset.setting=id;label.append(title,input,value);controls.append(label);
      if(typeof initial==='boolean'){input.type='checkbox';input.checked=initial;}
      else{input.type='range';input.min=0;input.max=100;input.value=Math.round(initial*100);value.value=input.value+'%';}
      input.oninput=()=>{
        const v=input.type==='checkbox'?input.checked:input.value/100;
        if(shared){if(id==='muted'){if(v!==G.Audio.settings.muted)G.Audio.toggleMute();}else G.Audio.setVolume(id,v);}
        else{options[id]=v;save();}
        if(input.type==='range')value.value=input.value+'%';
        if(id==='weather')resetWeather();
        sync();
      };
      input.onchange=()=>sound('click');
    }
    function mount(img){
      paint=rig(img);agent.append(actor);agent.classList.add('rigged');still();
    }
    if(operator)mount(operator);
    else {
      const img=new Image();
      img.onload=()=>mount(img);
      img.src='assets/archivo/guardia.png';
    }
    panel.append(controls);sync();
  }
  return {init};
})();

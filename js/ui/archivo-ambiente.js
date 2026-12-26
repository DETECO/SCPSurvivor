/* Checkpoint nocturno: simulacion independiente de la escena y sus capas. */
G.ArchivoAmbiente=(()=>{
  const assets=new Map(),W=653,H=433;
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
  const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
  const patterns=[
    {name:'calma',period:3.65,puffs:[{delay:0,duration:.68,count:6,size:1,speed:1}]},
    {name:'larga',period:4.8,puffs:[{delay:0,duration:1.12,count:10,size:1.36,speed:.9}]},
    {name:'entrecortada',period:2.7,puffs:[{delay:0,duration:.3,count:4,size:.78,speed:1.14},{delay:.48,duration:.28,count:4,size:.74,speed:1.2}]}
  ];
  function director(random=Math.random) {
    const rand=(a,b)=>a+(b-a)*random();
    let time=0,nextEntity=rand(8,11),event=-1,nextStorm=rand(18,27),stormEnd=-1,storm=0,
      flashAt=-100,stormStrike=Infinity,thunderAt=Infinity,alertAt=-100,lightningSeed=0,flashed=false,thunder=false;
    function advance(dt,{weather=true,idle=true}={}){
      dt=clamp(dt,0,.2);time+=dt;
      flashed=thunder=false;
      if(event<0&&time>=nextEntity&&idle){event=time;}
      const age=time-event;
      // The distant figure appears, a flash obscures it, then the operator turns.
      if(event>=0&&age>=2.45&&alertAt<event){
        flashAt=time;alertAt=time;thunderAt=weather?time+rand(.65,1.2):Infinity;lightningSeed=random();flashed=true;
      }
      if(event>=0&&age>=7){event=-1;nextEntity=time+rand(33,55);}
      if(weather&&time>=nextStorm){stormEnd=time+rand(15,24);nextStorm=stormEnd+rand(34,54);stormStrike=time+rand(4,8);}
      const wet=weather&&time<stormEnd;
      storm=clamp(storm+dt*(wet?.50:-.45));
      if(wet&&event<0&&time>=stormStrike){flashAt=time;thunderAt=time+rand(.65,1.4);lightningSeed=random();flashed=true;stormStrike=time+rand(7,14);}
      if(time>=thunderAt){thunder=true;thunderAt=Infinity;}
      const f=time-flashAt;
      const flash=f<.42?Math.pow(1-f/.42,2)*(f<.07?1:f<.17?.28:.64):0;
      const silhouette=event>=0&&age<2.45?ease(age/.48)*(0.74+.26*Math.sin(age*2.2)**2):0;
      return {time,storm,flash,flashed,thunder,lightningSeed,silhouette,
        alert:time-alertAt>=0&&time-alertAt<4.15,alertAge:time-alertAt,entityAge:event>=0?age:0};
    }
    return {advance};
  }
  function setAsset(name,img){assets.set(name,img);}
  function makeTexture(){
    // Real fog texture, converted from its dark background to translucent smoke.
    const texture=document.createElement('canvas');texture.width=224;texture.height=66;
    const x=texture.getContext('2d',{willReadFrequently:true});
    const img=assets.get('niebla');
    if(img){
      x.drawImage(img,0,0,224,66);
      try {
        const b=x.getImageData(0,0,224,66);for(let y=0;y<66;y++)for(let j=0;j<224;j++){
          const i=(y*224+j)*4,l=Math.max(b.data[i],b.data[i+1],b.data[i+2])/255,
            edge=Math.sin(Math.PI*j/223)**.38*Math.sin(Math.PI*y/65)**.42;
          b.data[i+3]=Math.round(b.data[i+3]*clamp((l-.055)*2.2)*edge);
          b.data[i]=166;b.data[i+1]=190;b.data[i+2]=204;
        }x.putImageData(b,0,0);return texture;
      }catch{}
    }
    for(let i=0;i<19;i++){
      const cx=14+i*10,cy=33+Math.sin(i*2.1)*10,r=19+9*Math.sin(i*.9);
      const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(173,198,210,.24)');g.addColorStop(1,'rgba(173,198,210,0)');
      x.fillStyle=g;x.fillRect(cx-r,cy-r,2*r,2*r);
    }return texture;
  }
  function sprite(){
    const c=document.createElement('canvas');c.width=c.height=48;
    const x=c.getContext('2d');
    for(const [cx,cy,r,a] of [[22,26,22,.54],[15,21,12,.38],[31,17,13,.33],[30,29,14,.28]]){
      const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(221,237,242,'+a+')');g.addColorStop(.46,'rgba(181,218,232,'+(a*.55)+')');g.addColorStop(1,'rgba(178,210,226,0)');
      x.fillStyle=g;x.fillRect(0,0,48,48);
    }return c;
  }
  function makeBeam(){
    // Soft, tapered participating-media light. The reusable texture is made only once.
    const c=document.createElement('canvas');c.width=416;c.height=276;
    const g=c.getContext('2d'),img=g.createImageData(c.width,c.height);
    for(let y=0;y<c.height;y++){
      const ny=y/(c.height-1),v=(ny-.118)/.742;
      if(v<0||v>1)continue;
      const center=.52-.15*v,half=.027+.285*v;
      for(let x=0;x<c.width;x++){
        const nx=x/(c.width-1),u=(nx-center)/half,a=Math.abs(u);
        if(a>=1)continue;
        const edge=ease(Math.min(1,(1-a)*2.9))*Math.exp(-1.25*u*u),
          fade=Math.pow(1-v,1.37)*(.82+.18*Math.exp(-v*8)),
          shaft=.77+.13*Math.cos(u*19+v*3)+.06*Math.cos(u*34-1.5),
          haze=.93+.04*Math.sin(nx*85+ny*47)+.03*Math.cos(nx*66-ny*92);
        const i=(y*c.width+x)*4;
        img.data[i]=255;img.data[i+1]=173+Math.round(28*(1-v));img.data[i+2]=86+Math.round(24*(1-v));
        img.data[i+3]=Math.round(255*clamp(.82*edge*fade*shaft*haze));
      }
    }
    g.putImageData(img,0,0);return c;
  }
  function create(scene,actor) {
    const canvas=(name)=>{const el=document.createElement('canvas');el.className='archivo-layer '+name;el.setAttribute('aria-hidden','true');scene.append(el);return el;};
    const depth=canvas('archivo-depth'),front=canvas('archivo-front'),floor=canvas('archivo-floor');
    const d=depth.getContext('2d'),f=front.getContext('2d'),r=floor.getContext('2d');
    const fog=makeTexture(),puff=sprite(),beamTexture=makeBeam(),sim=director();
    scene.classList.add('ambiente-real');
    const rand=(a,b)=>a+Math.random()*(b-a);
    const dust=Array.from({length:42},()=>({x:rand(0,1),y:rand(0,1),v:rand(.013,.043),s:rand(.7,1.6),p:rand(0,6.28)}));
    const drops=Array.from({length:145},()=>({x:rand(0,1),y:rand(0,1),v:rand(.42,1.18),p:rand(0,6.28)}));
    const wisps=Array.from({length:16},(_,i)=>{
      const layer=i<4?0:i<10?1:2;
      return {x:i/16,y:rand(-.037,.047),width:rand([.22,.32,.39][layer],[.39,.54,.64][layer]),
        height:rand([.065,.11,.12][layer],[.12,.18,.19][layer]),
        v:rand([.023,.045,.065][layer],[.04,.075,.11][layer])*(i%3===0?-1:1),phase:rand(0,6.28)};
    });
    let width=0,height=0,view,steam=[],breathCycle=-1,breathStart=0,breathType=0,lastEmission=-1;
    function resize(){
      const w=scene.clientWidth,h=scene.clientHeight;if(!w||!h)return false;
      const scale=Math.min(1.5,Math.max(1,window.devicePixelRatio||1),900/Math.max(w,h));
      const pw=Math.max(1,Math.round(w*scale)),ph=Math.max(1,Math.round(h*scale));
      if(pw===width&&ph===height&&view)return true;
      width=pw;height=ph;
      for(const c of [depth,front,floor]){c.width=pw;c.height=ph;}
      const landscape=window.matchMedia('(orientation:landscape)').matches;
      const k=landscape?Math.max(pw/W,ph/H):null;
      const ax=landscape?W*k:pw,ay=landscape?H*k:ph;
      view={ax,ay,ox:(pw-ax)*.5,oy:(ph-ay)*.5};
      return true;
    }
    const X=x=>view.ox+x*view.ax,Y=y=>view.oy+y*view.ay;
    function glow(c,x,y,radius,color,alpha){
      if(alpha<=.002)return;
      const g=c.createRadialGradient(x,y,0,x,y,Math.max(1,radius));g.addColorStop(0,'rgba('+color+','+alpha+')');
      g.addColorStop(.26,'rgba('+color+','+alpha*.54+')');g.addColorStop(1,'rgba('+color+',0)');
      c.fillStyle=g;c.fillRect(x-radius,y-radius,2*radius,2*radius);
    }
    function streak(c,x,y,w,h,rgb,a){
      if(h<=0||w<=0)return;
      const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'rgba('+rgb+',0)');g.addColorStop(.26,'rgba('+rgb+','+a+')');g.addColorStop(1,'rgba('+rgb+',0)');
      c.fillStyle=g;c.fillRect(x-w/2,y,w,h);
    }
    // Irregular, bounded power dropouts. Each lamp follows its own circuit.
    function intensity(t,phase,red=false){
      const u=(t+phase)%(red?3.45:7.9);
      const low=u<.11?.16:u<.21?.82:u<.37?.29:u<.44?.92:u<.59?.48:1;
      return low*(.94+.06*Math.sin(t*2.1+phase));
    }
    function lamp(c,nx,ny,rad,rgb,k,watt=1){
      const x=X(nx),y=Y(ny),pr=Math.max(4,view.ax*rad);
      glow(c,x,y,pr,rgb,.38*k*watt);glow(c,x,y,pr*.22,rgb,.7*k*watt);
      c.fillStyle='rgba('+rgb+','+(.88*k)+')';c.fillRect(x-pr*.044,y-pr*.023,pr*.088,Math.max(1,pr*.046));
    }
    function fogLayer(c,t,start,end,layer){
      c.save();c.globalCompositeOperation='source-over';
      const base=[.695,.805,.958][layer],opacity=[.32,.43,.38][layer];
      for(let i=start;i<end;i++){
        const p=wisps[i],w=view.ax*p.width,h=view.ay*p.height;
        const cycle=((p.x+t*p.v)%1+1)%1,xx=X(-.32+cycle*1.67),yy=Y(base+p.y+Math.sin(t*.63+p.phase)*.023);
        c.globalAlpha=opacity*(.70+.30*Math.sin(t*.78+p.phase));
        c.drawImage(fog,xx-w/2,yy-h*.55,w,h);
      }c.restore();
    }
    function figure(c,s){
      if(!s.silhouette)return;
      // Far beyond the barrier. A tall, unidentified humanoid gradually emerges.
      c.save();c.translate(X(.675+Math.sin(s.entityAge*.7)*.009),Y(.762));
      const unit=view.ay/433;c.scale(unit,unit);c.globalAlpha=s.silhouette*.91;
      const dark='#071118',edge='#41626c';c.fillStyle=dark;
      c.beginPath();c.moveTo(-12,-9);c.lineTo(-8,-54);c.lineTo(-17,-84);c.lineTo(-10,-123);c.lineTo(5,-127);c.lineTo(15,-100);c.lineTo(10,-68);c.lineTo(14,-5);c.lineTo(7,-5);c.lineTo(1,-50);c.lineTo(-2,-7);c.closePath();c.fill();
      c.fillRect(-8,-143,14,20);c.fillRect(-12,-137,18,8);
      c.fillRect(-20,-113,8,62);c.fillRect(13,-105,7,47);
      c.globalAlpha*=.58;c.fillStyle=edge;c.fillRect(-8,-142,2,13);c.fillRect(-17,-113,2,35);c.fillRect(9,-90,2,26);
      c.fillStyle='#a7c0c3';c.globalAlpha=s.silhouette*.54;c.fillRect(-5,-136,3,2);c.fillRect(1,-136,2,2);
      c.restore();
    }
    // Reuse a silhouette mask at native sprite resolution. The same lit pose
    // is reflected on the floor, including the equipment in the moving hand.
    const edge=document.createElement('canvas');
    edge.width=actor.width;edge.height=actor.height;
    const mask=edge.getContext('2d'),body=actor.getContext?.('2d');
    function lightOperator(k,blue,red,flash){
      if(!body)return;
      const w=edge.width,h=edge.height;
      body.save();
      body.globalCompositeOperation='source-atop';
      const wash=body.createLinearGradient(0,0,0,h);
      wash.addColorStop(0,'rgba(255,186,93,'+(.135*k)+')');
      wash.addColorStop(.48,'rgba(14,24,42,'+(.20*(1-k))+')');
      wash.addColorStop(1,'rgba(3,14,25,.14)');
      body.fillStyle=wash;body.fillRect(0,0,w,h);
      function rim(dx,dy,col,alpha){
        mask.clearRect(0,0,w,h);
        mask.globalCompositeOperation='source-over';
        mask.drawImage(actor,0,0);
        mask.globalCompositeOperation='destination-out';
        mask.drawImage(actor,dx,dy);
        mask.globalCompositeOperation='source-in';
        mask.fillStyle=col;mask.fillRect(0,0,w,h);
        body.globalAlpha=clamp(alpha);
        body.drawImage(edge,0,0);
      }
      rim(3,4,'#ffca79',.64*k);
      rim(-3,1,'#95eaff',.47*blue+.55*flash);
      rim(-2,-1,'#ff613c',.24*red);
      body.restore();
    }
    // The distant searchlight fans across mist behind the operator.
    function sweep(t,blue,still){
      const x=X(.695),y=Y(.21),phase=still?0:Math.sin(.47*t);
      d.save();d.translate(x,y);d.scale(view.ax,view.ay);d.rotate(.72+phase*.84);
      const haze=d.createLinearGradient(0,0,0,.58);
      haze.addColorStop(0,'rgba(141,224,255,.32)');
      haze.addColorStop(.38,'rgba(103,193,255,.105)');
      haze.addColorStop(1,'rgba(82,165,210,0)');
      d.globalAlpha=blue;d.fillStyle=haze;
      d.beginPath();d.moveTo(-.005,0);d.lineTo(-.083,.58);d.lineTo(.083,.58);d.lineTo(.005,0);d.closePath();d.fill();
      d.restore();
    }
    // Near motes move faster than distant ones. Fade at both ends of the
    // path so there is no visible wrap or bright particle over the face.
    function sparks(c,s,k){
      const t=s.time;
      for(const p of dust){
        const z=(p.s-.7)/.9,u=(p.y+t*p.v*(.6+z))%1;
        const nx=.10+p.x*.8+.038*Math.sin(p.p+t*(.6+z))+.018*Math.cos(t*1.8+p.p);
        const ny=.1+u*.82+Math.sin(p.p+t*.74)*.016;
        const dist=Math.abs(nx-(.52-(ny-.1)*.28));
        const beam=clamp(1-dist/(.1+ny*.25))*k;
        const x=Math.round(X(nx)),y=Math.round(Y(ny));
        const size=Math.max(1,Math.round((.55+z*z*1.85)*width/570));
        const alpha=Math.min(1,u*10,(1-u)*10)*(.38+.62*Math.sin(p.p+t*1.21)**2);
        const layer=z>.78&&Math.abs(nx-.5)>.14?f:c;
        if(beam>.26&&z>.5)glow(layer,x,y,size*3.2,'255,184,91',beam*alpha*.38);
        layer.globalAlpha=alpha*(.32+beam*.65);
        layer.fillStyle=beam>.2?'#ffdda1':'#b8edff';
        layer.fillRect(x,y,size,size);
        layer.globalAlpha=1;
      }
    }
    function background(s,still=false){
      d.clearRect(0,0,width,height);f.clearRect(0,0,width,height);r.clearRect(0,0,width,height);
      const t=s.time,k=still?.88:intensity(t,1.5),blue=still?.85:intensity(t,4.7),red=still?.9:intensity(t,2.35,true);
      lightOperator(k,blue,red,s.flash);
      // The fixture is already bright in the painted backdrop. Dim the
      // underlying pool of light when power cuts out, not just its halo.
      glow(d,X(.52),Y(.124),view.ax*.36,'8,15,23',.75*(1-k));
      glow(d,X(.831),Y(.568),view.ax*.112,'11,14,22',.7*(1-red));
      glow(d,X(.695),Y(.21),view.ax*.135,'6,18,28',.66*(1-blue));
      // Lighting is painted onto the environment, with an independently animated shaft.
      d.save();d.globalCompositeOperation='screen';
      d.globalAlpha=k;d.drawImage(beamTexture,view.ox,view.oy,view.ax,view.ay);d.globalAlpha=1;
      sweep(t,blue,still);
      lamp(d,.52,.117,.17,'255,181,72',k,1.4);
      d.fillStyle='rgba(255,221,137,'+k*.94+')';d.beginPath();d.ellipse(X(.52),Y(.124),view.ax*.047,view.ay*.009,0,0,Math.PI*2);d.fill();lamp(d,.695,.21,.11,'100,200,250',blue);
      lamp(d,.313,.49,.074,'125,218,255',blue);lamp(d,.576,.54,.075,'125,218,255',intensity(t,3.8));
      lamp(d,.435,.646,.045,'113,214,255',blue,.8);lamp(d,.587,.403,.049,'255,68,28',red);
      lamp(d,.77,.411,.062,'255,38,18',red);lamp(d,.831,.568,.103,'255,49,22',intensity(t,.8,true),1.15);
      for(const nx of [.278,.378,.643,.724])lamp(d,nx,.727,.041,'255,181,81',k,.88);
      for(const [nx,col,v] of [[.45,'255,174,75',k],[.61,'107,194,250',blue],[.79,'255,45,24',red]]){
        for(let i=0;i<14;i++){
          const y=.815+i*.012+(still?0:Math.sin(t*2.7+i*.72)*.0036),w=view.ax*(.025+.004*i)*(1+.26*Math.sin(i*4.1+t*1.8));
          streak(d,X(nx+Math.sin(i*1.9+t*.42)*.014),Y(y),w,Math.max(2,view.ay*(.035+s.storm*.016)),col,v*(.19+.22*Math.sin(i*2.1+t*2.2)**2));
        }
      }
      d.restore();
      // A tiny moving person in the observation booth, and a loose cable in the foreground.
      if(!still){
        d.save();d.globalAlpha=.68;d.fillStyle='#09151c';
        const q=X(.719+Math.sin(t*.68)*.018),qy=Y(.654),u=view.ay*.018;
        d.fillRect(q-u*.28,qy-u*1.3,u*.56,u*.66);d.fillRect(q-u*.62,qy-u*.66,u*1.24,u*1.4);
        d.strokeStyle='#11191d';d.lineWidth=Math.max(1,view.ax*.006);d.beginPath();d.moveTo(X(.258),Y(0));d.quadraticCurveTo(X(.244+Math.sin(t*.8)*.012),Y(.125),X(.222+Math.sin(t*.8)*.023),Y(.19));d.stroke();d.restore();
      }
      fogLayer(d,t,0,4,0);figure(d,s);fogLayer(d,t,4,10,1);
      if(!still)sparks(d,s,k);
      fogLayer(f,t,10,16,2);
      if(s.storm>.01){
        const count=Math.round(drops.length*(.4+.6*s.storm));f.save();f.lineWidth=Math.max(.75,view.ax/650);
        for(let i=0;i<count;i++){
          const p=drops[i],y=(p.y+t*p.v)%1,x=((p.x-y*.145)%1+1)%1;
          f.strokeStyle='rgba(169,213,242,'+(s.storm*(.21+.28*p.v))+')';
          f.beginPath();f.moveTo(x*width,y*height);f.lineTo(x*width-height*.012*p.v,y*height+height*.062*p.v);f.stroke();
          if(i%9===0&&y>.86){
            const radius=(1-y)*width*.08;f.strokeStyle='rgba(183,221,240,'+(s.storm*.30)+')';f.beginPath();f.ellipse(x*width,y*height,Math.max(1,radius),Math.max(.5,radius*.24),0,0,Math.PI*2);f.stroke();
          }
        }f.restore();
      }
      if(s.flash>0){
        d.fillStyle='rgba(187,217,255,'+s.flash*.34+')';d.fillRect(0,0,width,height);
        const bolt=X(.77+s.lightningSeed*.13),top=Y(.04);
        d.save();d.strokeStyle='rgba(217,239,255,'+s.flash*.97+')';d.lineWidth=Math.max(1,view.ax*.004);d.shadowColor='#c9eaff';d.shadowBlur=9;
        d.beginPath();d.moveTo(bolt,top);d.lineTo(bolt-view.ax*.038,Y(.102));d.lineTo(bolt-view.ax*.014,Y(.09));d.lineTo(bolt-view.ax*.073,Y(.185));d.lineTo(bolt-view.ax*.031,Y(.16));d.lineTo(bolt-view.ax*.083,Y(.243));d.stroke();d.restore();
        f.fillStyle='rgba(182,214,255,'+s.flash*.25+')';f.fillRect(0,0,width,height);
      }
    }
    function characterFrame(s,rig,dt,action,still=false){
      if(!resize())return;
      background(s,still);
      const ah=height*.70,aw=ah*212/475,ax=(width-aw)*.5,ay=height*.91-ah,feet=ay+ah;
      // Draw the actual animated operator, reversed and foreshortened onto wet ground.
      const ripple=still?0:.006+s.storm*.022;
      r.save();r.translate(ax,feet+ah*.32);r.scale(1,-.32);r.globalAlpha=.48;
      // Only the bottom portion falls inside the visible strip of water.
      // Disturb the reflected light, never the operator sprite itself.
      const step=12;
      for(let bottom=actor.height;bottom>actor.height*.55;bottom-=step){
        const i=(actor.height-bottom)/step;
        const shift=ripple*aw*(Math.sin(i*2.7+s.time*4)+.6*Math.sin(i*.8-s.time*6));
        r.drawImage(actor,0,bottom-step,actor.width,step,shift,(bottom-step)*ah/actor.height,aw,step*ah/actor.height+.45);
      }
      r.restore();
      r.globalCompositeOperation='destination-in';const fade=r.createLinearGradient(0,feet,0,height);
      fade.addColorStop(0,'rgba(255,255,255,.7)');fade.addColorStop(1,'rgba(255,255,255,0)');
      r.fillStyle=fade;r.fillRect(0,0,width,height);r.globalCompositeOperation='source-over';
      r.save();r.translate(width*.5,feet-1);r.scale(1,.13);
      glow(r,0,0,aw*.62,'1,8,14',.76);
      r.restore();
      // Move cold vapor from the animated respirator. Each sequence has a different rhythm.
      if(still){steam=[];return;}
      if(breathCycle<0||s.time-breathStart>=patterns[breathType].period){
        breathCycle++;breathStart=s.time;breathType=s.alert?2:breathCycle%3;lastEmission=-1;
      }
      const pattern=patterns[breathType],age=s.time-breathStart;
      if(rig?.breathVisible!==false){
        const ox=ax+aw*(rig?.breathX??145)/212,oy=ay+ah*(rig?.breathY??64)/475;
        for(let i=0;i<pattern.puffs.length;i++){
          const p=pattern.puffs[i],phase=(age-p.delay)/p.duration,index=Math.floor(clamp(phase)*p.count);
          if(phase>=0&&phase<=1.12&&index>0){
            const key=i*20+index;
            if(key>lastEmission){
              lastEmission=key;steam.push({x:ox,y:oy,life:0,max:rand(1.0,1.68),vx:aw*rand(.39,.72)*p.speed,vy:-ah*rand(.036,.093),size:aw*rand(.19,.31)*p.size,spin:rand(.2,1.7)});
            }
          }
        }
      }
      for(const p of steam){
        p.life+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-dt*.8);
        const v=clamp(p.life/p.max),sz=p.size*(.52+v*1.75);
        f.globalAlpha=.88*Math.min(1,p.life/.12)*(1-v)**1.2;
        f.drawImage(puff,p.x-sz/2,p.y-sz*.45,sz,sz*.87);
      }
      f.globalAlpha=1;steam=steam.filter(p=>p.life<p.max).slice(-32);
    }
    const idleState={time:0,storm:0,flash:0,silhouette:0,entityAge:0,alert:false};
    return {
      advance(dt,options){return sim.advance(dt,options)},
      paint(s,rig,dt,action){characterFrame(s,rig,dt,action);},
      still(rig){characterFrame(idleState,rig,0,'idle',true);},
      suspend(){steam=[];breathCycle=-1;}
    };
  }
  return {director,patterns,setAsset,create};
})();

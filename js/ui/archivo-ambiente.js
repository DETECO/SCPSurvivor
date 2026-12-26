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
  // Light the set and operator from the same three independent circuits.
  function intensity(t,phase,red=false){
    const u=(t+phase)%(red?3.45:7.9);
    const low=u<.11?.16:u<.21?.82:u<.37?.29:u<.44?.92:u<.59?.48:1;
    return low*(.94+.06*Math.sin(t*2.1+phase));
  }
  function director(random=Math.random) {
    const rand=(a,b)=>a+(b-a)*random();
    let time=0,nextEntity=rand(8,11),event=-1,nextStorm=rand(18,27),stormEnd=-1,storm=.68,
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
      // Light wind-driven rain from the opening frame. Storm cells briefly
      // reach full intensity. Do not carry delayed thunder across a mute.
      const wet=weather&&time<stormEnd;
      const wind=.49*Math.sin(time*.53)+.32*Math.cos(time*.83)+.19*Math.sin(time*1.55);
      const target=wet?1:.66+.13*wind+.075*Math.sin(time*.24);
      if(!weather){storm=0;thunderAt=Infinity;}
      else storm+=clamp(target-storm,-dt*.29,dt*.5);
      if(wet&&event<0&&time>=stormStrike){flashAt=time;thunderAt=time+rand(.65,1.4);lightningSeed=random();flashed=true;stormStrike=time+rand(7,14);}
      if(time>=thunderAt){thunder=true;thunderAt=Infinity;}
      const f=time-flashAt;
      const flash=f<.42?Math.pow(1-f/.42,2)*(f<.07?1:f<.17?.28:.64):0;
      const silhouette=event>=0&&age<2.45?ease(age/.50)*(.92+.08*Math.sin(age*2.2)**2):0;
      return {time,storm,flash,flashed,thunder,lightningSeed,silhouette,wind,weather,
        amber:intensity(time,1.5),blue:intensity(time,4.7),red:intensity(time,2.35,true),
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
    // Soft eddies and ragged edges. Rotate and advect copies of this tile.
    const image=x.createImageData(48,48);
    for(let j=0;j<48;j++)for(let i=0;i<48;i++){
      const waves=Math.sin(i*.45+Math.cos(j*.45)*1.7)+Math.sin(j*.51+Math.sin(i*.32)*2);
      const edge=clamp(1-Math.hypot(i-24,j-24)/24);
      const a=edge*(.63+.22*waves+.1*Math.sin(i*1.1-j*.9));
      const idx=(j*48+i)*4;
      image.data[idx]=201;image.data[idx+1]=223;image.data[idx+2]=239;
      image.data[idx+3]=Math.round(a*225);
    }
    x.putImageData(image,0,0);return c;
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
    const dust=Array.from({length:68},()=>({x:rand(0,1),y:rand(0,1),v:rand(.013,.043),s:rand(.7,1.6),p:rand(0,6.28)}));
    const drops=Array.from({length:186},()=>({x:rand(0,1),y:rand(0,1),v:rand(.85,1.15),p:rand(0,6.28)}));
    const wisps=Array.from({length:16},(_,i)=>{
      const layer=i<4?0:i<10?1:2;
      return {x:i/16,y:rand(-.037,.047),width:rand([.22,.32,.39][layer],[.39,.54,.64][layer]),
        height:rand([.065,.11,.12][layer],[.12,.18,.19][layer]),
        v:rand([.021,.039,.068][layer],[.033,.064,.10][layer])*(i%3===0?1:-1),phase:rand(0,6.28)};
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
    // Reuse small light cookies. Rebuilding every halo and reflected streak
    // each frame was particularly expensive during lightning on mobile.
    const halos=new Map(),bands=new Map();
    function lightTile(rgb,round){
      const cache=round?halos:bands;
      let tile=cache.get(rgb);
      if(tile)return tile;
      tile=document.createElement('canvas');tile.width=round?96:4;tile.height=96;
      const g=tile.getContext('2d');
      const wash=round?g.createRadialGradient(48,48,0,48,48,48):g.createLinearGradient(0,0,0,96);
      wash.addColorStop(0,'rgba('+rgb+','+(round?1:0)+')');
      wash.addColorStop(.26,'rgba('+rgb+','+(round?.54:1)+')');
      wash.addColorStop(1,'rgba('+rgb+',0)');
      g.fillStyle=wash;g.fillRect(0,0,tile.width,96);
      cache.set(rgb,tile);
      return tile;
    }
    function glow(c,x,y,radius,color,alpha){
      if(alpha<=.002)return;
      const old=c.globalAlpha;
      c.globalAlpha=clamp(old*alpha);
      c.drawImage(lightTile(color,true),x-radius,y-radius,2*radius,2*radius);
      c.globalAlpha=old;
    }
    function streak(c,x,y,w,h,rgb,a){
      if(h<=0||w<=0||a<=.005)return;
      const old=c.globalAlpha;
      c.globalAlpha=clamp(old*a);
      c.drawImage(lightTile(rgb,false),x-w/2,y,w,h);
      c.globalAlpha=old;
    }
    function lamp(c,nx,ny,rad,rgb,k,watt=1){
      const x=X(nx),y=Y(ny),pr=Math.max(4,view.ax*rad);
      glow(c,x,y,pr,rgb,.38*k*watt);glow(c,x,y,pr*.22,rgb,.7*k*watt);
      c.fillStyle='rgba('+rgb+','+(.88*k)+')';c.fillRect(x-pr*.044,y-pr*.023,pr*.088,Math.max(1,pr*.046));
    }
    function fogLayer(c,t,start,end,layer,s){
      c.save();c.globalCompositeOperation='source-over';
      const base=[.655,.795,.946][layer],opacity=[.27,.39,.33][layer];
      const wind=s.wind||0;
      for(let i=start;i<end;i++){
        const p=wisps[i],w=view.ax*p.width*(1+.14*Math.sin(t*.44+p.phase)),
          h=view.ay*p.height*(1+.18*Math.cos(t*.84+p.phase)+.2*s.storm);
        const cycle=((p.x+t*p.v)%1+1)%1,xx=X(-.32+cycle*1.67-wind*(.01+layer*.015)),
          yy=Y(base+p.y+Math.sin(t*.63+p.phase)*.028+wind*.017);
        if(xx+w/2<0||xx-w/2>width)continue;
        const pool=clamp(1-Math.abs(xx-X(.41))/(.39*view.ax));
        const envelope=ease(Math.min(cycle,1-cycle)*12);
        c.globalAlpha=opacity*envelope*(.73+.27*Math.sin(t*.78+p.phase))*(.78+.51*pool*(s.amber??1)+.7*s.flash);
        c.drawImage(fog,xx-w/2,yy-h*.55,w,h);
      }c.restore();
    }
    // Backlit apparition in the lane beyond the striped security gate.
    // Draw on the set's native pixel grid. Body parts share moving joints.
    const shade=document.createElement('canvas');
    shade.width=112;shade.height=188;
    const ink=shade.getContext('2d');
    function figure(c,s){
      if(!s.silhouette)return;
      const t=s.entityAge,lift=ease(t/.86),lean=ease((t-.28)/1.12),snap=ease((t-1.39)/.19);
      const hip=55-6*lean,neck=hip-6-10*lean+2*Math.sin(4*t),shoulder=66-19*lift+Math.cos(5*t)*2;
      const dark='#060c12',side='#132432',rim='#537385';
      ink.clearRect(0,0,112,188);
      function bone(points,thickness,col){
        ink.strokeStyle=col;ink.lineWidth=thickness;ink.lineJoin='round';ink.lineCap='round';
        ink.beginPath();ink.moveTo(points[0],points[1]);
        for(let i=2;i<points.length;i+=2)ink.lineTo(points[i],points[i+1]);
        ink.stroke();
      }
      // Knees bow out, one foot takes the weight as the upper body leans in.
      for(const sign of [-1,1]){
        const knee=hip+sign*10-3,ankle=55+sign*12;
        bone([hip+sign*4,104,knee,136,ankle,174,ankle-4,176],7,side);
        bone([hip+sign*4+1,104,knee+1,136,ankle+1,174,ankle-3,176],6,dark);
      }
      bone([neck,shoulder-12,neck+5,shoulder+16,hip,99,hip,106],13,dark);
      bone([neck-9,shoulder+6,neck+3,shoulder+4,neck+16,shoulder+6],14,dark);
      for(let i=0;i<5;i++){
        const cy=shoulder+10+i*5,x=neck+4+i*1.5;
        bone([x-10+i,cy,x,cy+4,x+10-i,cy-2],6,dark);
        bone([x-9+i,cy-2,x-2,cy+1,x+3,cy-1],1,side);
      }
      for(const sign of [-1,1]){
        const x=neck+4+sign*14,elbow=x+sign*9+Math.sin(t*3)*4,
          hand=x+sign*4+Math.sin(6*t+sign)*4-5,hy=shoulder+76+sign*4-8*snap;
        bone([x,shoulder+5,elbow,shoulder+40,hand,hy],7,side);
        bone([x+1,shoulder+5,elbow+1,shoulder+40,hand+1,hy],6,dark);
        bone([x-3,shoulder+1,elbow-3,shoulder+35],1,sign<0?rim:side);
        for(let j=-1;j<=1;j++)bone([hand,hy,hand+3*j,hy+8,hand+4*j-3,hy+16-Math.abs(j)*4],2,dark);
      }
      ink.save();ink.translate(neck-3,shoulder-14);ink.rotate(-.27-.57*snap+.08*Math.sin(5*t));
      ink.fillStyle=dark;ink.beginPath();ink.ellipse(0,0,8.5,13,0,0,Math.PI*2);ink.fill();
      bone([-8,1,-7,-7,-3,-12,2,-12],1.6,rim);
      ink.fillStyle='#819ca0';ink.fillRect(-7,-1,2,2);ink.fillRect(-1,-2,2,2);
      ink.restore();
      const scale=Math.min(view.ay/H,height/H*1.25),px=clamp(X(.735-.034*lean),width*.67,width*.84),py=Math.min(Y(.79),height*.83);
      c.save();c.globalAlpha=s.silhouette;
      glow(c,px,py-117*scale,67*scale,'99,181,211',.31);
      c.save();c.translate(px,py);c.scale(1,-.28);
      c.globalAlpha=.24*s.silhouette;
      c.drawImage(shade,-56*scale,-176*scale,112*scale,188*scale);
      c.restore();
      c.imageSmoothingEnabled=false;
      // Barrier covers the feet. Mist rolls over the shins.
      c.beginPath();c.rect(0,0,width,Math.min(Y(.738),height*.795));c.clip();
      c.drawImage(shade,Math.round(px-56*scale),Math.round(py-176*scale),112*scale,188*scale);
      c.restore();
    }
    function skyClip(c){
      c.beginPath();c.moveTo(X(.265),Y(.15));c.lineTo(X(.75),Y(.15));
      c.lineTo(X(.77),Y(.315));c.lineTo(X(.625),Y(.315));c.lineTo(X(.625),Y(.327));
      c.lineTo(X(.547),Y(.327));c.lineTo(X(.547),Y(.377));c.lineTo(X(.44),Y(.377));
      c.lineTo(X(.44),Y(.403));c.lineTo(X(.265),Y(.403));c.closePath();c.clip();
    }
    // A strike keeps exactly the same forks through the two return pulses.
    function sky(s){
      const t=s.time,k=s.flash;
      d.save();skyClip(d);
      d.globalAlpha=.16+.18*s.storm;d.globalCompositeOperation='screen';
      for(let i=0;i<3;i++){
        const u=(t*.024+i/3)%1;
        d.drawImage(fog,X(-.15+u*1.02),Y(.18+i*.058),view.ax*.40,view.ay*.16);
      }
      // When storms are off, the scripted encounter is a brief local
      // power surge without weather effects or a thunder cue.
      if(!k||s.weather===false){d.restore();return;}
      d.globalAlpha=1;
      const seed=s.lightningSeed??.5,origin=.335+seed*.26;
      let n=(seed*2147483647|0)+3;
      const noise=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296-.5);
      glow(d,X(origin),Y(.213),view.ax*.3,'159,215,255',k*.96);
      d.lineJoin='round';d.beginPath();
      function fork(x,y,dx,dy,count,branch){
        d.moveTo(X(x),Y(y));
        for(let i=0;i<count;i++){
          x+=dx+.028*noise();y+=dy+.012*noise();d.lineTo(X(x),Y(y));
          if(!branch&&i%5===2){
            fork(x,y,.019*(i%2?-1:1),.009,6,true);
            d.moveTo(X(x),Y(y));
          }
        }
      }
      fork(origin,.13,origin>.48?-.003:.003,.014,23,false);
      for(const [w,a] of [[8,.14],[3,.34],[1,.98]]){
        d.lineWidth=Math.max(1,w*view.ax/W);
        d.strokeStyle='rgba(195,231,255,'+k*a+')';d.stroke();
      }
      d.restore();
      glow(d,X(origin),Y(.29),view.ax*.51,'173,214,255',.38*k);
      glow(d,X(1),Y(.34),view.ax*.29,'156,206,245',.19*k);
      glow(d,X(.09),Y(.5),view.ax*.22,'152,207,255',.15*k);
      glow(d,X(origin),Y(.93),view.ax*.21,'159,212,251',.24*k);
    }
    function rain(s,rig,ax,ay,aw,ah){
      if(s.storm<=.01)return;
      const t=s.time,amt=s.storm,wind=s.wind||0;
      // The streak and the ring share a single trajectory. Position at
      // impact is stable until the next drop, including when the wind shifts.
      const scaled=view.ax/W;
      const slant=.205+.113*wind;
      for(let band=0;band<3;band++){
        const c=band===2?f:d,span=[.02,.044,.067][band];
        c.save();c.lineWidth=Math.max(.65,scaled*(.66+.38*band));
        c.strokeStyle='rgba(172,216,242,'+amt*(.29+.044*band+.39*s.flash)+')';
        c.beginPath();
        for(let i=band;i<drops.length;i+=3){
          const p=drops[i],cycle=p.p+t*(.7+band*.38)*p.v;
          const age=cycle%1,x=width*((p.x+Math.floor(cycle)*.618034)%1);
          const ground=height*(.79+band*.064+p.y*.079);
          const l=span*height*p.v;
          if(age>=.75){
            // Batch crests into the same stroke as their depth band.
            const u=(age-.75)*4;
            if(i%2||u>.86)continue;
            const radius=scaled*(1+u*(7+band*5));
            c.moveTo(x+radius,ground);
            c.ellipse(x,ground,radius,radius*.2,0,0,Math.PI*2*(1-u*u));
            if(u<.27){
              c.moveTo(x-2,ground);c.lineTo(x-5*scaled,ground-u*22*scaled);
              c.moveTo(x+2,ground);c.lineTo(x+4*scaled,ground-u*16*scaled);
            }
            continue;
          }
          const y=ground*age/.75,xx=x+(ground-y)*slant;
          if(band===2&&Math.abs(xx-width*.50)<aw*.36&&y>ay&&y<ay+ah*.38)continue;
          c.moveTo(xx+l*slant,y-l);c.lineTo(xx,y);
        }
        c.stroke();c.restore();
      }
      const hits=rig?.rainHits;
      if(!hits?.length)return;
      f.save();f.fillStyle='#d3f0ff';
      for(let i=0;i<hits.length;i++){
        const [x,y]=hits[i],p=drops[i%drops.length],age=(p.p+t*3*p.v)%1;
        if(age>.55)continue;
        f.globalAlpha=amt*.82*(1-age/.55);
        for(let k=-1;k<=1;k+=2){
          const size=Math.max(1,2*ah/475);
          f.fillRect(ax+aw*x/212+(k*.17-slant*.32)*age*aw,ay+ah*y/475-ah*.04*Math.sin(Math.PI*age/.55)*p.v,size,size);
        }
      }
      f.restore();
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
        const nx=.10+p.x*.8+.038*Math.sin(p.p+t*(.6+z))+.018*Math.cos(t*1.8+p.p)-.047*z*(s.wind||0);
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
    function background(s,still,rig){
      d.clearRect(0,0,width,height);f.clearRect(0,0,width,height);r.clearRect(0,0,width,height);
      const t=s.time,k=still?.88:(s.amber??intensity(t,1.5)),
        blue=still?.85:(s.blue??intensity(t,4.7)),red=still?.9:(s.red??intensity(t,2.35,true));
      if(!rig?.lit)lightOperator(k,blue,red,s.flash);
      sky(s);
      // The fixture is already bright in the painted backdrop. Dim the
      // underlying pool of light when power cuts out, not just its halo.
      glow(d,X(.52),Y(.124),view.ax*.36,'8,15,23',.75*(1-k));
      glow(d,X(.831),Y(.568),view.ax*.112,'11,14,22',.7*(1-red));
      glow(d,X(.695),Y(.21),view.ax*.135,'6,18,28',.66*(1-blue));
      // Lighting is painted onto the environment, with an independently animated shaft.
      d.save();d.globalCompositeOperation='screen';
      d.globalAlpha=k*(.82+.06*s.storm);d.drawImage(beamTexture,view.ox,view.oy,view.ax,view.ay);d.globalAlpha=1;
      sweep(t,blue,still);
      lamp(d,.52,.117,.17,'255,181,72',k,1.4);
      d.fillStyle='rgba(255,221,137,'+k*.94+')';d.beginPath();d.ellipse(X(.52),Y(.124),view.ax*.047,view.ay*.009,0,0,Math.PI*2);d.fill();lamp(d,.695,.21,.11,'100,200,250',blue);
      lamp(d,.313,.49,.074,'125,218,255',blue);lamp(d,.576,.54,.075,'125,218,255',intensity(t,3.8));
      lamp(d,.435,.646,.045,'113,214,255',blue,.8);lamp(d,.587,.403,.049,'255,68,28',red);
      lamp(d,.77,.411,.062,'255,38,18',red);lamp(d,.831,.568,.103,'255,49,22',intensity(t,.8,true),1.15);
      for(const nx of [.278,.378,.643,.724])lamp(d,nx,.727,.041,'255,181,81',k,.88);
      for(const [nx,col,v] of [[.45,'255,174,75',k],[.61,'107,194,250',blue],[.79,'255,45,24',red]]){
        for(let i=0;i<16;i++){
          const y=.813+i*.012+(still?0:Math.sin(t*2.7+i*.72)*.0036),w=view.ax*(.020+.003*i)*(1+.44*Math.sin(i*4.1+t*1.8));
          const x=X(nx+Math.sin(i*1.9+t*.42)*.011+Math.sin(t*3+i*.7)*.008*s.storm);
          const shimmer=v*(.12+.29*Math.sin(i*2.1+t*2.2)**2);
          streak(d,x,Y(y),w,Math.max(2,view.ay*(.03+s.storm*.012)),col,shimmer);
          if(i%2)streak(d,x,Y(y),w*1.65,view.ay*.007,col,shimmer*.88);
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
      fogLayer(d,t,0,4,0,s);figure(d,s);fogLayer(d,t,4,10,1,s);
      if(!still)sparks(d,s,k);
      fogLayer(f,t,10,16,2,s);
    }
    function characterFrame(s,rig,dt,action,still=false){
      if(!resize())return;
      background(s,still,rig);
      const ah=height*.70,aw=ah*212/475,ax=(width-aw)*.5,ay=height*.91-ah,feet=ay+ah;
      const reflectedWidth=rig?.lit?ah*actor.width/actor.height:aw;
      rain(s,rig,ax,ay,aw,ah);
      // Draw the actual animated operator, reversed and foreshortened onto wet ground.
      const ripple=still?0:.006+s.storm*.022;
      r.save();r.translate((width-reflectedWidth)*.5,feet+ah*.32);r.scale(1,-.32);r.globalAlpha=.48;
      // Only the bottom portion falls inside the visible strip of water.
      // Disturb the reflected light, never the operator sprite itself.
      const step=9,visibleBottom=actor.height*(1-(height-feet)/(.32*ah));
      for(let bottom=actor.height;bottom>visibleBottom;bottom-=step){
        const i=(actor.height-bottom)/step;
        const shift=ripple*aw*(Math.sin(i*2.7+s.time*4)+.6*Math.sin(i*.8-s.time*6))*(.29+Math.min(.71,i*.11));
        r.drawImage(actor,0,bottom-step,actor.width,step,shift,(bottom-step)*ah/actor.height,reflectedWidth,step*ah/actor.height+.45);
      }
      r.restore();
      r.globalCompositeOperation='destination-in';const fade=r.createLinearGradient(0,feet,0,height);
      fade.addColorStop(0,'rgba(255,255,255,.7)');fade.addColorStop(1,'rgba(255,255,255,0)');
      r.fillStyle=fade;r.fillRect(0,0,width,height);r.globalCompositeOperation='source-over';
      r.save();r.translate(width*.5,feet-1);r.scale(1,.13);
      glow(r,0,0,aw*.62,'1,8,14',.76);
      r.restore();
      for(const [x,y] of rig?.feet||[]){
        const planted=ease((y-446)/19);
        r.save();r.translate(ax+aw*x/212,ay+ah*Math.max(461,y)/475-1);
        // A roof lamp and the tower's sweeping light cast shadows away
        // from their respective sources. Lifted boots lose contact.
        const sweep=still?0:Math.sin(.47*s.time),key=s.amber??.88;
        r.save();r.rotate((x-106)*.002-.05*sweep);r.scale(1,.25);
        glow(r,aw*(-.18+.08*sweep),aw*.07,aw*.43,'0,4,11',(.25+.2*(s.blue??.85)+.41*s.flash)*(.6+.4*planted));
        r.restore();r.scale(1,.21);
        glow(r,0,0,aw*.27,'0,4,11',.45+.55*planted*key);
        r.restore();
      }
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
              lastEmission=key;
              const dir=rig?.breathDirection??1;
              steam.push({x:ox,y:oy,life:0,max:rand(.87,1.47),vx:dir*aw*rand(.41,.73)*p.speed,
                vy:-ah*rand(.026,.068),size:aw*rand(.16,.26)*p.size,spin:rand(-3,3),phase:rand(0,6.28)});
            }
          }
        }
      }
      for(const p of steam){
        p.life+=dt;
        const v=clamp(p.life/p.max),sz=p.size*(.28+v*1.97);
        p.x+=(p.vx+v*aw*(.11*Math.sin(s.time*2)-s.storm*(.23+.21*(s.wind||0))))*dt;
        p.y+=(p.vy+ah*(Math.sin(9*p.life+p.phase)*.034-v*.053))*dt;
        p.vx*=Math.exp(-dt*1.6);
        f.save();f.translate(p.x,p.y);f.rotate(p.spin*p.life);
        f.globalAlpha=.83*Math.min(1,p.life/.11)*(1-v)**1.36;
        f.drawImage(puff,-sz*.56,-sz*.45,sz*1.12,sz*.90);
        f.restore();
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

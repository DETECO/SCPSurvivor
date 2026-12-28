/* Orthographic, low-resolution 3D renderer for Archivo. World coordinates:
   Y down, Z toward camera. One pixel grid for every surface, including hands.
   Geometry is projected to a sprite and depth-tested before compositing. */
G.ArchivoOperator=(()=>{
  const {sin,cos,sqrt,max,min,abs,PI}=Math;
  const clamp=x=>max(0,min(1,x)),step=x=>(x=clamp(x),x*x*(3-2*x));
  const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
  const sub=(a,b)=>add(a,b,-1),mix=(a,b,t)=>add(a,sub(b,a),t);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
  const unit=a=>{const n=sqrt(dot(a,a))||1;return a.map(v=>v/n)};
  const axis=a=>[cos(a),0,-sin(a)],forward=a=>[sin(a),0,cos(a)];
  function frame(o,a,p=0,roll=0){
    const x=axis(a),z=forward(a),y=[0,1,0];
    const Y=add(y.map(v=>v*cos(p)),z,sin(p)),Z=add(z.map(v=>v*cos(p)),y,-sin(p));
    return [o,add(x.map(v=>v*cos(roll)),Y,sin(roll)),add(Y.map(v=>v*cos(roll)),x,-sin(roll)),Z];
  }
  function point([o,a,b,c],x,y,z){
    return [o[0]+a[0]*x+b[0]*y+c[0]*z,o[1]+a[1]*x+b[1]*y+c[1]*z,o[2]+a[2]*x+b[2]*y+c[2]*z];
  }
  function limb(a,b,front){
    const y=unit(sub(b,a)),x=unit(cross(y,front));
    return [mix(a,b,.5),x,y,cross(x,y)];
  }
  // Two bone IK with a pole vector for the outside of each elbow or the kneecap.
  function bend(a,b,pole,l,h){
    const v=sub(b,a),d=max(.1,sqrt(dot(v,v))),dir=unit(v);
    const q=min(l,(d*d+l*l-h*h)/(2*d));
    return add(add(a,dir,q),unit(add(pole,dir,-dot(pole,dir))),sqrt(max(0,l*l-q*q)));
  }
  const screen=([x,y,z])=>[106+x,y+.055*z];
  function pose(role,action,t,time,light={}){
    const medic=role==='medic',react=action==='lookBack',radio=action==='radio',kit=action==='kit',
      reload=action==='reload',scan=action==='scan',armed=react||reload||action==='draw'||action==='holster';
    // Blend cubic and quintic easing in clip space, never over frames.
    // Fixed endpoints preserve both hand-offs at 0.18 and 0.86.
    const ease=q=>{
      if(q<=0||q>=1)return clamp(q);
      const s=step(q);
      return s+.45*(q*q*q*(10+q*(-15+6*q))-s);
    };
    const rise=(a,b)=>medic?step((t-a)/(b-a)):ease((t-a)/(b-a)),pulse=(a,b,c,d)=>rise(a,b)-rise(c,d);
    // Vary breath depth and stagger hips, shoulders, hands and gear.
    const phase=time*1.72+.24*sin(time*.88);
    const breath=sin(phase-.46)+(medic?.15:.085)*sin(phase*2),wind=light.wind||0;
    const weight=sin(.77*time+.35)+.24*sin(1.65*time);
    const settle=react?sin((t-.41)*PI*7)*pulse(.32,.45,.47,.66):0;
    const tension=react?pulse(.04,.21,.72,.97):0;
    const head=react&&!medic?pulse(.005,.36,.64,.97):react?pulse(.015,.34,.69,.95):0,chest=react&&!medic?pulse(.047,.445,.56,.956):react?pulse(.075,.414,.625,.93):0;
    const hips=react&&!medic?pulse(.083,.46,.53,.923):react?pulse(.12,.44,.59,.896):0;
    const brace=react?pulse(.01,.155,.78,.99):0,check=scan?sin(t*PI*2)*sin(PI*t):0;
    const handle=armed||radio||kit?pulse(.02,.29,.7,.99):0;
    const notice=step(((light.entityAge||0)-1.22)/1.23)*(react?1-rise(0,.25):light.silhouette||0);
    const sway=sin(time*.77-.34)*(1-brace);
    const preload=react&&!medic?pulse(0,.095,.095,.235):0;
    const yaw=.50-.044*preload+chest*1.84+.042*sway+.042*settle+check*.18-handle*.085+.024*sin(time*1.1)+.075*notice;
    const pelvis=.35-.052*preload+hips*1.77-.037*sway,look=.62+head*1.88+.075*settle+check*.76+.21*notice+.055*sin(time*.81)
      +(react?(medic?.18:.095)*sin(t*PI*6)*pulse(.36,.47,.6,.75):0);
    const stride=react&&!medic?pulse(.075,.265,.727,.92):react?pulse(.12,.275,.74,.89):0,trail=react&&!medic?pulse(.265,.455,.536,.727):react?pulse(.26,.43,.602,.744):0;
    const lean=2.1*preload-10*(stride-trail)+4.1*weight*(1-brace)+3*(1-hips)+2*settle;
    const root=[lean,211+brace*9+handle*2+lean*lean*.018,1+brace*3],belt=frame(root,pelvis,0,.025*sway);
    const shoulder=[lean+3+chest*6-1.4*sway,root[1]-103-breath*(medic?2.65:2.05)-notice*2,3+brace*2];
    const torso=frame(shoulder,yaw,-.045-brace*.095+.014*breath,.026*sin(time*.92)-handle*.042+.045*(1-chest)+.03*settle);
    const neck=point(torso,0,-58,3);
    const skull=frame(neck,look,-.024+breath*.021-((reload||kit) ? .25*handle : brace*.075)+check*.055,.025*check);
    const legs=[-1,1].map(side=>{
      const f=side===1?stride:trail,angle=.39+side*.33+(1.83-side*.21)*f;
      const lift=(side>0?11:8)*sin(f*PI);
      const arc=sin(f*PI);
      const ankle=[side*(48-f*81)+arc*8,435-lift,side*(-19-f*31-arc*22)];
      const boot=frame(ankle,angle,lift*.009);
      const hip=point(belt,side*30,14,0),knee=bend(hip,ankle,forward(angle),112,108);
      return {side,ankle,boot,hip,knee,angle};
    });
    const right=point(torso,-62,6-6*handle,2+7*tension),left=point(torso,62,6-3*tension,1+7*tension);
    const rest=point(torso,-78+2*sway,154+breath,18+6*sin(time*1.1)),restL=point(torso,78,146-1.2*breath,33+5*sin(time*.87));
    const sheath=point(belt,-65,-1,19);
    const high=react&&!medic?pulse(.22,.47,.56,.825):react?pulse(.26,.46,.63,.81):0;
    const handUp=armed&&!medic?pulse(.18,.403,.636,.86):armed?pulse(.18,.37,.69,.86):0;
    const inHand=armed&&t>=.18&&t<.86;
    // At each transfer the trigger hand and weapon share the holster anchor.
    let hand=rest,support=restL,gunYaw=medic?yaw:pelvis,gunPitch=0,mag=0;
    if(armed){
      const reach=pulse(0,.18,.86,1),clear=medic?pulse(.18,.29,.77,.86):pulse(.18,.315,.732,.86);
      const pointAim=point(torso,reload?-9:-24,react?45-54*high+3*settle:reload?43:63+2*breath,react?106+22*high:reload?93:102);
      hand=mix(mix(rest,sheath,reach),point(belt,-73,-52,23),clear);
      hand=mix(hand,pointAim,medic?pulse(.255,.42,.635,.806):pulse(.222,.45,.568,.814));
      gunYaw=pelvis+(yaw-pelvis)*handUp+(react?-.085+.05*settle:reload?.52:.67)*handUp;
      gunPitch=handUp*(react?1.02+.54*high-.04*settle:reload?1.39:1.03+.044*breath);
      mag=reload?pulse(.46,.54,.565,.635):0;
      const meet=!medic?(reload?pulse(.225,.46,.584,.812):react?pulse(.19,.46,.555,.795):pulse(.27,.515,.57,.81)):reload?pulse(.26,.45,.65,.79):react?pulse(.235,.421,.65,.766):pulse(.31,.495,.635,.77);
      support=mix(restL,point(frame(hand,gunYaw,gunPitch),14,9,reload?-23-mag*26:-7),meet);
    }else if(radio||kit){
      hand=mix(rest,point(torso,-54,81,40),pulse(0,.2,.82,1));
      hand=mix(hand,radio?point(skull,-34,27,43):point(torso,-13,60,81),medic?pulse(.17,.365,.645,.86):pulse(.136,.408,.584,.893));
      if(kit)support=mix(restL,point(torso,29,58,82),pulse(.17,.41,.65,.84));
    }
    const arms=[-1,1].map(side=>{
      const a=side<0?right:left,b=side<0?hand:support;
      const pole=point(frame([0,0,0],yaw),side*(.42+.38*handle),.75+.2*handUp,-.74+.38*handUp);
      const elbow=bend(a,b,pole,82,78);
      const close=side<0?(armed?medic?pulse(.10,.185,.855,.94):pulse(.08,.18,.86,.963):handle):kit||armed?pulse(.32,.46,.64,.79):0;
      return {a,b,side,elbow,close};
    });
    const swing=.07*sin(phase-.8)+wind*.13+.24*(stride-trail)-.09*settle;
    return {medic,belt,torso,skull,legs,arms,yaw,look,pelvis,radio,kit,handle,mag,handUp,swing,
      gun:frame(inHand?hand:sheath,gunYaw,gunPitch),weaponInHand:inHand,
      back:cos(look)<0,lit:true,breathVisible:cos(look)>.04,
      feet:legs.map(l=>screen(point(l.boot,0,30,5))),
      rainHits:[screen(point(skull,0,-39,0)),...arms.map(({a})=>screen(add(a,[0,-22,0])))],
      breath:screen(point(skull,0,17,44)),grip:screen(hand)};
  }

  const W=216,H=285,S=W/360;
  // Fixed working set. Rasterize only the visible half of each convex surface.
  function create(){
    const depth=new Float32Array(W*H),color=new Uint32Array(W*H);
    let image,amber,blue,red,flash,wet,clock;
    function face(a,b,c,d,base,metal,seed){
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
      const vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
      let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const det=nz-.055*ny;
      if(det<=.01)return;
      const inv=1/sqrt(nx*nx+ny*ny+nz*nz);nx*=inv;ny*=inv;nz*=inv;
      const ax=(180+a[0])*S,ay=(a[1]+a[2]*.055)*S;
      const bx=(180+b[0])*S,by=(b[1]+b[2]*.055)*S;
      const cx=(180+c[0])*S,cy=(c[1]+c[2]*.055)*S;
      const dx=(180+d[0])*S,dy=(d[1]+d[2]*.055)*S;
      const left=max(0,Math.ceil(min(ax,bx,cx,dx))),right=min(W-1,max(ax,bx,cx,dx));
      const top=max(0,Math.ceil(min(ay,by,cy,dy))),bottom=min(H-1,max(ay,by,cy,dy));
      if(left>right||top>bottom)return;
      const lit=max(0,-nx*.52-ny*.82+nz*.22)*amber;
      const rim=max(0,nx*.88-ny*.42-nz*.09)*(blue*.88+flash*1.8);
      const spec=max(0,-.41*nx-.59*ny+.696*nz)**14*(metal+wet*.32)*amber;
      const fill=.30+.35*nz+.17*flash+.12*blue+lit*.73+rim*.36;
      const emit=metal<0;
      const R=emit?(base>>16):(base>>16)*fill+lit*32+rim*5+red*max(nx,0)*12+spec*131;
      const G=emit?((base>>8)&255):((base>>8)&255)*fill+lit*15+rim*28+spec*100;
      const B=emit?(base&255):(base&255)*fill+rim*47+spec*61+flash*13;
      const izx=-nx/det/inv/S,izy=-ny/det/inv/S;
      const uu=sqrt(ux*ux+uy*uy+uz*uz)/det/S*.33,vv=sqrt(vx*vx+vy*vy+vz*vz)/det/S*.33;
      for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
        const i=x+y*W,rx=x-ax,ry=y-ay,z=a[2]+rx*izx+ry*izy;
        if(z<=depth[i])continue;
        const u=(bx-ax)*ry-(by-ay)*rx,v=(dy-ay)*rx-(dx-ax)*ry;
        if(u<-.001||v<-.001||(cx-bx)*(y-by)-(cy-by)*(x-bx)<-.001||(dx-cx)*(y-cy)-(dy-cy)*(x-cx)<-.001)continue;
        depth[i]=z;
        // Surface-space weave, chipped edges and small wet specular highlights.
        const ix=(v*uu)|0,iy=(u*vv)|0;
        let h=Math.imul(ix+seed*197,374761393)^Math.imul(iy,668265263);
        h=Math.imul(h^(h>>>13),1274126177)>>>0;
        let grain=emit?((h&7)-3):((h&15)-7)+(h%47===1?metal*26:0);
        if(!emit&&metal<.24)grain+=((ix+iy)&1)?3:-3;
        if(!emit&&metal>.45&&wet>.18&&(h&127)<3)grain+=wet*(24+19*sin(clock*4+ix));
        color[i]=0xff000000|(min(255,max(0,B+grain))<<16)|(min(255,max(0,G+grain))<<8)|min(255,max(0,R+grain));
      }
    }
    // Chamfered horizontal rings. Top faces use a fan with duplicated last vertex.
    function box(f,x,y,z,w,h,d,base,cut=0,metal=.42,taper=1){
      const a=w*.5,b=d*.5,k=min(a*.92,b*.92,cut);
      const plan=k>0?[[-a+k,b],[a-k,b],[a,b-k],[a,-b+k],[a-k,-b],[-a+k,-b],[-a,-b+k],[-a,b-k]]:
        [[-a,b],[a,b],[a,-b],[-a,-b]];
      const m=plan.length,seed=(base+x*5+z*31)|0;
      const top=[],bot=[];
      for(let i=0;i<m;i++){
        const [u,v]=plan[i];
        top.push(point(f,x+u,y-h*.5,z+v));
        bot.push(point(f,x+u*taper,y+h*.5,z+v*taper));
      }
      for(let i=0;i<m;i++){
        const j=(i+1)%m;
        face(top[i],top[j],bot[j],bot[i],base,metal,seed+i);
      }
      for(let j=1;j<m-1;j++){
        face(top[0],top[j+1],top[j],top[j],base,metal,seed);
        face(bot[0],bot[j],bot[j+1],bot[j+1],base,metal,seed);
      }
    }
    const ink=0x11181e,rubber=0x171e24,cloth=0x293139,band=0x383f43,steel=0x626c70,slate=0x454e54;

    // Wet wool. A short history in seconds makes the tips follow the shoulders
    // with the same delay at 30 and 60 Hz. Reset across suspended scenes.
    const history=[];
    function scarf(p,time,wind,rain,role){
      const T=p.torso,prev=history.at(-1);
      if(prev&&(time<=prev.time||time-prev.time>.25||role!==prev.role))history.length=0;
      // Dampen gusts before propagation. A role switch or suspension clears the filter.
      if(role==='guard'&&history.length){
        const decay=Math.exp(-(time-prev.time)/.086);
        wind+=decay*(prev.wind-wind);
      }
      history.push({time,wind,rain,role,yaw:p.yaw});
      while(history.length>2&&history[1].time<time-.52)history.shift();
      function sample(at){
        let i=history.length-1;
        while(i>0&&history[i].time>at)i--;
        const a=history[i],b=history[i+1]||a,k=clamp((at-a.time)/(b.time-a.time||1));
        return [a.wind+(b.wind-a.wind)*k,a.rain+(b.rain-a.rain)*k,a.yaw+(b.yaw-a.yaw)*k];
      }
      function stitch(a,b,colors,seed,double=false){
        for(let j=0;j<colors.length;j++){
          const mat=j===0?.32:.16+rain*.34;
          face(a[j],b[j],b[j+1],a[j+1],colors[j],mat,seed+j);
          if(double)face(a[j+1],b[j+1],b[j],a[j],colors[j],mat,seed+j);
        }
      }
      // Draped overlapping folds. Their front edge drops below the mask.
      let last;
      for(let i=0;i<=18;i++){
        const a=i*PI/9,x=sin(a),z=cos(a),dip=max(0,z)**3;
        const y=-34+dip*13+x*4+sin(a*3+time*1.4)*.8;
        const row=[0,2,6,10,15,20,23].map((v,k)=>{
          const r=[44,46,48,45,51,52,47][k]+(role==='guard'?k*.43*sin(a*3+.25*sin(time*1.5-.6)):0);
          return point(T,x*r,y+v,z*(r+4+dip*6));
        });
        if(last)stitch(last,row,[0x97602b,0x505058,0x282934,0x383941,0x46464e,0x1c2029],30+i);
        last=row;
      }
      // The first span bridges above the shoulder. Both free spans run
      // aft of the pack, opposite the aerial, in torso space.
      p.scarf=[];
      for(let n=0;n<2;n++){
        let prevRow;
        const mesh=[];
        for(let i=0;i<=14;i++){
          const u=i/14,v=step(u/.36),f=step((u-.18)/.82);
          const [gust,wetness,heading]=sample(time-u*(.35+.1*n));
          const lag=heading-p.yaw,phase=time*(3.8-n*.55)-u*6+n*1.9;
          const wave=role==='guard'?
            (.86+.23*abs(gust))*sin(phase)+.22*sin(phase*1.57+.5)+.12*sin(time*1.36-u*3):
            sin(phase)+.38*sin(phase*1.73+.5);
          const turn=step((p.yaw-.65)/1.45);
          const x=-32-21*v-f*((n?52:34)*(1-turn)+gust*6+lag*16-turn*15);
          const z=-33-54*v-u*(n?28:18)-f*(turn*51+wave*4);
          const y=-29-7*v+u*(n?26:3)+f*((n?38:8)+wetness*9-13*gust+wave*(7-2*wetness)+lag*16);
          const width=(n?13:9)*(.24+.76*v)*(1-.32*f*f);
          const row=[-1,-.82,-.14,.56,1].map((edge,j)=>{
            const hem=i===14?[0,2,-3,1,3][j]:0;
            return point(T,x+hem,min(y+edge*width,-24+104*step((u-.36)/.43)),z+(edge*wave*3+[0,0,3,-2,0][j])*v);
          });
          mesh.push(row);
          if(prevRow)stitch(prevRow,row,[0xa96a28,0x393942,0x252731,0x45454c],80+i,true);
          prevRow=row;
        }
        p.scarf.push(mesh);
      }
    }
    // Each section carries height, lateral/depth radii, forward offset and fold bias.
    // Rings follow bone space, so creases and edge light travel with the joint.
    function shell(f,rows,base,metal=.18,x=0,n=12){
      let prev;
      for(let k=0;k<rows.length;k++){
        const [y,w,d,z=0,fold=0,tint=base]=rows[k],ring=[];
        for(let i=0;i<n;i++){
          const a=i*2*PI/n,u=sin(a),v=cos(a);
          ring.push(point(f,x+w*u,y+fold*(u*.75+v*.42),z+d*v));
        }
        if(prev)for(let i=0;i<n;i++){
          const j=(i+1)%n,seed=k*31+i;
          face(prev[i],prev[j],ring[j],ring[j],tint,metal,seed);
          face(prev[i],ring[j],ring[i],ring[i],tint,metal,seed);
        }
        if(!k||k===rows.length-1)for(let i=1;i<n-1;i++){
          const a=ring[k?i:i+1],b=ring[k?i+1:i];
          face(ring[0],a,b,b,tint,metal,17);
        }
        prev=ring;
      }
    }
    function guardHead(F,look){
      const carbon=0x242530,edge=0x4b505f;
      shell(F,[[-39,10,10],[-36,22,24],[-29,31,31,0,0,0x393f4c],[-18,35,37],[-13,36,39,2,0,edge],[-11,37,40,2,0,0x303541],[-7,36,39,2,0,ink],[13,32,34,0,0,ink],[27,26,27,4],[30,23,25,4]],carbon,.49,0,16);
      shell(F,[[-10,32,20,22],[-7,32,21,23],[5,30,19,24],[10,26,17,24]],ink,.3);
      shell(F,[[-6,29,18,26],[-3,29,19,26,0,0xb94d0b],[3,28,19,26,0,0xff9416],[6,25,17,27,0,0xffbf37]],0xe4730b,-1,0,16);
      const x=sin(look*2.3+clock*.4)*9;
      box(F,x,-1,46,4,7,2,0xffef9a,0,-1);
      shell(F,[[6,25,12,28],[11,26,16,28],[24,20,13,27],[31,13,9,25]],ink,.35);
      shell(F,[[10,12,5,40],[15,17,5,39],[26,11,5,34],[29,7,4,33]],carbon,.46);
      for(const s of [-1,1]){
        const ear=[point(F,s*33,0,-4),F[2],F[1],F[3].map(v=>-v)];
        for(const [y,r,c] of [[0,18,ink],[5*s,15,edge],[8*s,12,carbon],[10*s,7,ink]])
          shell(ear,[[y-3,r,r],[y+3,r,r]],c,.46);
        shell(F,[[-31,4,10,1],[-19,7,22,8],[-11,8,23,12]],edge,.48,s*22);
        box(F,s*20,16,34,4,10,4,band,1);
        box(F,s*14,19,39,3,10,2,slate,1);
      }
      box(F,0,-3,-35,24,4,5,0xe79537,1,-1);
    }
    function guardVest(T){
      shell(T,[[-23,31,31],[-9,57,39],[14,61,44],[45,54,40],[72,45,33],[99,47,34]],0x1e2029,.12);
      shell(T,[[-6,29,9,32],[7,48,15,31],[30,48,19,32],[40,39,17,32],[47,27,12,32]],0x424653,.45);
      for(let i=0;i<3;i++){
        const y=42+i*16;
        shell(T,[[y,32-i*2,13,30],[y+11,34-i*2,15,28],[y+16,29-i*2,11,27]],0x292c36,.27);
      }
      for(const s of [-1,1]){
        const sling=[point(T,s*37,0,0),...T.slice(1)];
        shell(sling,[[-14,8,33],[2,7,46],[17,7,45],[35,6,42]],ink,.1);
        box(T,s*37,9,45,12,7,4,slate,2);
        for(let i=0;i<2;i++){
          const x=s*(21+18*i);
          box(T,x,87,34,16,23,19,ink,4);
          box(T,x,82,36,17,11,20,band,3);
          box(T,x,88,46,4,5,2,steel);
        }
      }
      for(let j=0;j<12;j++){
        const a=j*PI/6;
        box(T,9*sin(a),23+9*cos(a),51,3,3,2,0xada494);
      }
      for(let j=0;j<3;j++)box(T,4*sin(j*2*PI/3),23-4*cos(j*2*PI/3),52,3,4,2,0xbdb7a3);
    }
    function guardLeg(A,B,L,s){
      shell(A,[[-60,22,24],[-34,28,29],[-12,26,28,0,6],[12,25,25,1,-6],[24,26,25,0,7],[30,23,22,0,8],[39,25,23,0,-4],[55,19,20]],0x343440,.08);
      for(const y of [-29,-9])shell(A,[[y,29,30],[y+7,29,30]],rubber);
      box(A,s*22,-16,4,15,35,29,band,4);
      box(A,s*25,-27,6,13,12,32,rubber,4);
      shell(B,[[-68,15,16],[-51,21,22],[-22,23,24,-2,4],[4,18,20,-2,-6],[13,21,22,0,6],[18,16,17,0,5],[25,19,19,0,-4],[44,15,16]],0x30313d,.08);
      shell(B,[[-74,12,8,17],[-63,19,14,18],[-43,17,14,17],[-26,11,10,16]],ink,.25);
      shell(B,[[-68,11,5,28],[-60,15,8,27],[-44,12,8,26],[-32,7,5,24]],0x41414c,.46);
      shell(L,[[-28,17,19],[-19,20,21],[-15,18,18],[2,18,21],[12,22,34,11],[23,22,36,12],[31,23,37,12,0,ink]],0x1d2029,.24);
      for(let j=0;j<4;j++)box(L,0,-13+j*6,20,22,2,5,band,1);
      box(L,0,15,39,31,7,14,band,4);
      for(let i=0;i<5;i++)box(L,0,30,-12+i*12,42,5,7,rubber);
    }
    function guardArm(A,B,s,swing){
      const drape=1.5*sin(clock*1.72-.84+s*.2)+swing*3;
      shell(A,[[-42,16,19],[-20,21,22],[2,18,21,0,4],[10+drape,20,20,1,-4],[17+drape,16,17],[27,18,19,0,4],[42,15,15]],0x24252c,.13);
      shell(A,[[-52,7,9],[-46,18,21],[-34,23,26],[-19,22,25,1,s*4],[-12,19,22,1,s*4,ink]],0x424657,.51,s*3);
      for(let i=0;i<12;i++)box(A,s*25,-31+9*sin(i*PI/6),9*cos(i*PI/6),3,3,3,0xa8a7a3);
      box(A,s*26,-31,0,3,6,6,steel,2);
      shell(B,[[-52,13,15],[-40,18,19],[-24,17,20],[9,14,15],[19,16,17],[24,14,15],[34,12,12]],0x1b1e27,.15);
      shell(B,[[-40,5,9],[-28,10,17],[-16,11,18],[12,6,12]],0x3a3e47,.48,s*10);
      shell(B,[[17,17,18],[25,16,18]],ink);
    }
    function equipment(p){
      const {medic:m,belt,torso:T,skull:F,yaw,pelvis}=p;
      const armor=m?0x9eb6b9:0x30383f,trim=m?0x507883:0x494f56,accent=m?0x24d5d8:0xff9a19;
      const mark=m?0xdefcf2:0xffd585,glass=m?0x00b4cd:0xe65708;
      function crossMark(f,x,y,z,s,side=false){
        box(f,x,y,z,side?3:s,s,side?s:3,m?0x13717a:ink,0);
        box(f,x,y,z,side?4:s*.68,s*.24,side?s*.68:4,mark,0,-1);
        box(f,x,y,z,side?4:s*.24,s*.68,side?s*.24:4,mark,0,-1);
      }
      // Ground contacts, boot tread, folded fabric, segmented knee guards.
      for(const {ankle,side:s,hip,knee,boot:L,angle} of p.legs){
        const A=limb(hip,knee,forward((angle+pelvis)/2)),B=limb(knee,ankle,forward(angle));
        if(!m){guardLeg(A,B,L,s);continue}
        box(A,0,-3,0,54,112,56,cloth,13,.08,.84);
        for(let j=0;j<3;j++)box(A,0,24+j*8,2,49-j,5,49,band,12,.05);
        for(const y of [-27,12]){
          box(A,0,y,0,55,9,55,rubber,11);
          box(A,0,y,28,14,7,4,steel,1);
        }
        box(A,s*18,-8,15,31,38,31,ink,5);
        box(A,s*18,-7,18,30,33,30,band,5);
        box(A,s*18,-17,20,32,13,30,trim,4);
        box(A,s*18,-11,35,7,8,3,rubber);
        box(B,0,-2,0,46,114,46,cloth,10,.03,.76);
        box(B,0,1,15,38,63,19,ink,6,.4,.85);
        box(B,0,-3,18,30,47,17,armor,5,.6,.7);
        for(const y of [-27,23,32])box(B,0,y,0,45,7,50,band,6);
        box(B,0,-52,4,47,47,54,rubber,11);
        box(B,0,-54,25,41,41,26,trim,8,.68,.84);
        box(B,0,-53,30,34,32,20,armor,7,.75,.75);
        box(B,0,-68,32,28,3,14,steel,2);
        box(B,0,-56,40,20,3,2,trim);
        for(const edge of [-1,1])box(B,edge*15,-60,38,3,4,4,steel);
        box(B,s*16,20,20,9,13,8,slate);
        box(B,s*16,19,24,5,6,4,ink);
        box(L,0,-5,0,39,49,43,rubber,9);
        box(L,0,14,12,42,26,69,ink,10);
        box(L,0,13,29,43,18,40,cloth,10);
        box(L,0,6,35,35,4,23,band,7);
        box(L,s*18,0,-4,7,15,19,band,3);
        box(L,s*20,0,-4,5,7,11,rubber);
        box(L,0,27,12,44,9,73,0x10161b,8);
        for(let i=0;i<3;i++)box(L,0,-12+i*8,21,24,4,6,slate);
        for(let i=0;i<5;i++)box(L,0,30,-12+i*12,45,5,7,band);
      }
      box(belt,0,8,1,103,62,70,cloth,16,.12,.92);
      box(belt,0,-4,0,118,21,86,rubber,15);
      box(belt,0,-4,44,25,16,5,steel,1);
      box(belt,0,-4,47,17,10,2,ink);
      box(belt,-65,28,19,26,48,46,ink,5);
      box(belt,-68,28,19,26,38,42,band,6);
      box(belt,-80,23,19,4,12,28,rubber);
      box(belt,55,9,12,23,44,47,m?trim:band,4);
      box(belt,55,-3,12,26,13,49,slate,4);
      // Front carrier and back plate, with webbing, buckles and radio pack.
      if(!m)guardVest(T);
      else {
        box(T,0,49,0,108,112,77,cloth,17,.1,.92);
        box(T,0,35,0,122,108,86,rubber,16,.22,.87);
        box(T,0,29,30,98,77,43,armor,9,.46,.91);
        box(T,0,29,-32,104,94,44,armor,9,.55,.91);
        for(const s of [-1,1]){
          box(T,s*38,25,0,16,90,107,band,4,.15);
          for(const z of [-54,54]){
            box(T,s*38,11,z,16,18,5,ink);
            box(T,s*38,8,z,14,5,6,steel);
            box(T,s*38,37,z,12,35,4,cloth);
          }
          for(let i=0;i<2;i++){
            const x=s*(15+i*23);
            box(T,x,70,45,21,43,31,ink,4);
            box(T,x,72,47,19,34,30,band,3,.13);
            box(T,x,60,49,20,11,30,trim,3);
            box(T,x,68,63,6,9,3,ink);
            box(T,x,65,65,4,3,2,steel);
          }
        }
        box(T,0,25,51,64,34,9,ink,3);
        for(let i=0;i<4;i++)box(T,0,14+i*7,56,59,5,3,trim);
        box(T,-10,14,59,25,4,2,accent,0,-1);
        for(const x of [-25,-17,-9,7,15,23])box(T,x,25,59,4,9,2,band);
        box(T,25,13,59,5,3,3,mark,0,-1);
        box(T,27,57,66,9,18,5,rubber);
        box(T,27,54,69,7,5,3,steel);
        if(m)crossMark(T,0,25,60,31);
      }
      box(T,0,32,-56,68,79,30,ink,7);
      box(T,0,31,-60,62,73,29,trim,7);
      box(T,0,29,-66,53,63,23,armor,5);
      for(let i=0;i<5;i++)box(T,0,9+i*11,-78,49,5,4,band);
      for(const s of [-1,1]){
        box(T,20*s,30,-78,7,58,5,rubber);
        box(T,20*s,43,-81,9,7,5,steel);
        box(T,s*42,73,-48,22,30,24,band,4);
        box(T,s*42,64,-49,23,8,26,trim,4);
        if(m){
          box(T,s*42,24,-59,17,60,18,0x8aa9ac,6);
          box(T,s*42,2,-59,19,11,19,0x13717a,6);
        }
      }
      if(m)crossMark(T,0,22,-82,29);
      else {
        box(T,0,17,-81,28,11,3,ink);
        for(let j=-1;j<=1;j++)box(T,j*7,17,-83,4,5,2,accent,0,-1);
      }
      box(T,48,1,-40,20,45,20,ink,3);
      const aerial=frame(point(T,48,-17,-40),yaw,.08,p.swing*.55);
      box(aerial,0,-32,0,4,64,4,band);
      box(aerial,0,-62,0,5,6,5,steel);
      for(const side of [-1,1]){
        const web=frame(point(T,side*47,84,59),yaw,.08,side*.075+p.swing);
        box(web,0,16,1,9,33,4,cloth,1,.08);
        box(web,0,28,1,11,7,6,trim,1,.6);
        box(web,0,31,4,6,2,2,rubber);
      }
      // Helmet crown, acoustic cups, face seal and luminous curved visor.
      box(T,0,-21,0,66,43,65,rubber,18);
      if(!m)guardHead(F,p.look);
      else {
        box(F,0,5,0,66,56,68,ink,17);
        box(F,0,-9,0,80,37,81,armor,20,.68);
        box(F,0,-30,0,58,15,61,trim,14,.7,1.3);
        box(F,0,-36,0,46,8,50,armor,12,.67,1.2);
        box(F,0,-13,0,82,10,84,ink,18);
        box(F,0,-18,0,84,5,86,trim,19);
        box(F,0,-22,38,24,13,14,ink,3);
        box(F,0,-21,44,14,4,3,accent,0,-1);
        box(F,0,1,34,64,27,25,ink,9);
        box(F,0,0,36,59,18,24,glass,9,-1);
        box(F,0,0,39,56,11,20,accent,7,-1);
        const glint=sin(p.look*2.3+clock*.4)*11;
        box(F,glint-6,2,49,21,5,2,mark,0,-1);
        box(F,glint-4,-2,49,8,5,3,m?0xd1ffff:0xffec95,0,-1);
        box(F,glint+5,-2,49,3,7,3,mark,0,-1);
        box(F,0,-27,-1,18,21,73,rubber,5);
        box(F,0,-36,-1,12,7,65,band,3);
        for(const side of [-1,1]){
          box(F,side*28,-25,11,9,5,28,band,3);
          box(F,side*28,-29,15,5,2,15,steel);
        }
        box(F,-14,-1,50,6,4,2,0xfff9d4,0,-1);
        box(F,0,21,31,37,27,31,rubber,8,.58,.81);
        box(F,0,23,45,20,19,10,slate,3,.66);
        for(let j=0;j<3;j++)box(F,0,18+j*5,50,14,3,3,ink);
        for(const s of [-1,1]){
          box(F,s*39,1,0,16,34,35,ink,6);
          box(F,s*42,0,-1,14,24,26,trim,6,.6);
          box(F,s*49,-1,0,3,12,11,cloth);
          box(F,s*27,19,24,14,19,24,band,4);
          box(F,s*28,19,34,12,9,6,ink);
        }
        box(F,0,-3,-37,46,21,11,rubber,3);
        box(F,0,-2,-43,24,5,3,accent,0,-1);
        box(F,0,17,-34,54,10,11,band,4);
      }
      const U=p.gun;
      // Barrel direction follows the wrist. Magazine rides the support hand.
      box(U,0,13,13,16,59,19,ink,3);
      box(U,0,13,16,17,57,14,slate,3,.8);
      for(let j=0;j<4;j++)box(U,0,-10+j*4,17,18,2,12,ink);
      box(U,0,13,21,17,38,6,band,2,.72);
      box(U,0,42,14,13,6,13,rubber,3);
      box(U,0,45,14,7,2,7,ink);
      box(U,0,34,24,6,6,4,accent,0,-1);
      box(U,0,21,3,12,19,11,band,2);
      box(U,0,29,3,9,3,8,mark,1,-1);
      box(U,0,0,-5,14,19,36,rubber,3);
      box(U,0,0,-16-26*p.mag,11,14,24,slate,2);
      box(U,0,0,-28-26*p.mag,14,18,5,ink);
      for(const {side:s,a,b,elbow:e,close} of p.arms){
        const A=limb(a,e,forward(yaw)),B=limb(e,b,forward(yaw));
        if(!m)guardArm(A,B,s,p.swing);
        else {
          box(A,0,1,0,38,84,41,cloth,12,.1,.79);
          box(A,0,-25,0,45,48,54,rubber,13);
          box(A,s*4,-27,1,44,40,54,armor,12,.64);
          box(A,s*5,-46,0,36,6,44,trim,8);
          box(A,s*25,-24,2,5,30,35,band,2);
          if(m)crossMark(A,s*28,-24,2,27,true);
          else{
            box(A,s*28,-33,2,3,5,19,accent,0,-1);
            for(let j=0;j<5;j++)box(A,s*28,-29+j*4,8-j*3,3,5,6,accent,0,-1);
          }
          for(const y of [3,17])box(A,0,y,0,39,7,43,band,8);
          box(A,0,36,0,37,28,42,ink,10);
          box(B,0,-5,0,34,70,39,cloth,9,.15,.71);
          box(B,s*10,-9,4,19,44,35,armor,6,.56,.84);
          for(const y of [-23,13,23])box(B,0,y,0,34,7,38,rubber,7);
        }
        // Knuckles roll with the wrist. Fingers curl around the grip before it moves.
        const H=s<0&&p.weaponInHand?p.gun:
          frame(b,yaw+s*(-.21+.1*close),s<0?p.handUp*1.24:.48*close,-s*.12);
        if(s<0&&!p.weaponInHand&&!p.kit&&!p.radio){
          for(let j=1;j<4;j++)H[j]=unit(mix(H[j],p.gun[j],close));
        }
        box(H,0,-3,0,21,24,26,ink,6);
        box(H,s*9,-3,0,8,19,24,band,3);
        for(let j=0;j<4;j++){
          const z=9-j*6,tip=10+sin(j*1.15)*3-5*close;
          box(H,s*4,6,z,13,12,5,rubber,1);
          box(H,s*10,4,z,5,7,5,trim,1,.28);
          box(H,-s*(2+close*3),tip,z,10+close*5,10,5,cloth,2);
        }
        box(H,-s*9,-5,10,11,16,10,slate,3);
        if(s<0&&(m?p.handle>.32:p.handle>.005)){
          if(p.radio){
            // Bring the radio out from the palm instead of popping a full silhouette.
            if(!m)H[1]=H[1].map(x=>x*step(p.handle/.89));
            box(H,0,-12,7,20,42,22,ink,4);
            box(H,0,-17,18,16,15,3,slate);
            box(H,0,-20,20,10,5,2,0x72f1ff,0,-1);
            box(H,-8,-47,6,4,35,4,ink);
          }
          if(p.kit){
            box(H,19,0,8,47,37,24,0x17656b,5);
            box(H,19,-15,8,49,10,26,trim,4);
            crossMark(H,19,2,21,22);
          }
        }
      }
    }
    function render(ctx,role,action,t,time,light={},sticker=false){
      const p=pose(role,action,t,time,light);
      amber=light.amber??.95;blue=light.blue??.9;red=light.red??.6;
      flash=light.flash||0;wet=light.storm||0;clock=time;
      depth.fill(-1000);color.fill(0);
      equipment(p);
      scarf(p,time,light.wind||0,wet,role);
      if(!image)image=ctx.createImageData(W,H);
      const out=new Uint32Array(image.data.buffer);
      // Depth discontinuities give a one-pixel contact shadow between surfaces.
      for(let i=0;i<color.length;i++){
        const c=color[i],z=depth[i];
        if(!c){
          // Exterior silhouette only: source depth, geometry and shaded body remain unchanged.
          // A two-pixel diamond with diagonal corners; never read across a row boundary.
          out[i]=0;
          if(sticker){
            const x=i%W,up=i>=W,down=i<color.length-W;
            if((x>0&&color[i-1])||(x<W-1&&color[i+1])||
               (x>1&&color[i-2])||(x<W-2&&color[i+2])||
               (up&&color[i-W])||(down&&color[i+W])||
               (i>=2*W&&color[i-2*W])||(i<color.length-2*W&&color[i+2*W])||
               (up&&x>0&&color[i-W-1])||(up&&x<W-1&&color[i-W+1])||
               (down&&x>0&&color[i+W-1])||(down&&x<W-1&&color[i+W+1]))out[i]=0xffcff0ff;
          }
          continue;
        }
        let k=0;
        if(depth[i-W]>z+10)k+=.27;
        if(depth[i-1]>z+13)k+=.14;
        if(depth[i+1]>z+13)k+=.1;
        const edge=depth[i-1]<z-26||depth[i-W]<z-30;
        const rim=edge?amber*max(0,1.16-i/color.length*.79):0;
        const cool=depth[i+1]<z-25?blue*.46+flash:0;
        const r=min(255,(c&255)*(1-k)+rim*146+cool*21);
        const g=min(255,((c>>8)&255)*(1-k)+rim*85+cool*68);
        const b=min(255,((c>>16)&255)*(1-k)+rim*21+cool*110);
        out[i]=0xff000000|(b<<16)|(g<<8)|r;
      }
      ctx.putImageData(image,0,0);
      return {...p,breathX:p.breath[0],breathY:p.breath[1],breathDirection:sin(p.look)<0?-1:1,
        gripX:p.grip[0],gripY:p.grip[1]};
    }
    return render;
  }
  return {create,pose,W,H};
})();

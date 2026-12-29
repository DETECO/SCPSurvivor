/* Umbral. Attach all lighting to world space. Only the floor is shaded, so attack cues stay readable. */
G.Umbral = (() => {
  'use strict';
  const styles = {
    m01: {ink:[8,21,29], sky:'158,225,235', bulb:'255,177,64', glass:'134,222,235'},
    m02: {ink:[4,16,28], sky:'97,195,238', bulb:'255,156,53', glass:'119,222,255'},
    m03: {ink:[3,27,25], sky:'142,241,190', bulb:'250,224,90', glass:'153,244,195'},
    m04: {ink:[19,19,34], sky:'180,203,245', bulb:'255,117,77', glass:'208,226,248'}
  };
  // Small, procedural light field. Never read back the game canvas or upload a frame to the GPU.
  const fragment = `
    precision highp float;
    uniform vec2 size, offset, span, hero;
    uniform vec3 ink;
    uniform float t, reception;
    float hash(vec2 p) {
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
      q+=dot(q,q.yzx+19.19);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p) {
      vec2 b=floor(p), a=fract(p);
      a=a*a*(3.-2.*a);
      return mix(mix(hash(b),hash(b+vec2(1.,0.)),a.x),
                 mix(hash(b+vec2(0.,1.)),hash(b+1.),a.x),a.y);
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/size; uv.y=1.-uv.y;
      vec2 p=offset+uv*span;
      vec2 delta=mod(p+vec2(224.,152.),vec2(448.,304.))-vec2(224.,152.);
      float lit=1.-smoothstep(.1,1.,length(delta/vec2(211.,152.)));
      float mist=noise(p*.012+vec2(-t*.09,t*.04))*.65+noise(p*.028+vec2(t*.12,0.))*.35;
      float bars=mod(p.x+p.y*.45+80.,448.);
      float shafts=(1.-smoothstep(40.,88.,abs(bars-80.)))*(.72+.28*smoothstep(1.,6.,abs(mod(bars,32.)-16.)));
      if(reception>.5){
        shafts=0.;
        lit=.33;
      }
      float nearHero=1.-smoothstep(8.,110.,distance(p,hero));
      float edge=smoothstep(.26,.76,length(uv-.5));
      float alpha=clamp(.77-.31*lit-.18*shafts-.13*nearHero+.16*edge+.20*(mist-.48),.19,.88);
      vec3 color=ink+vec3(.06,.105,.12)*mist*shafts+.012*hash(floor(p*.5));
      gl_FragColor=vec4(color,alpha);
    }`;
  let gpu, clock=0, mode='canvas', lamps=[], style, origin;
  function createGPU(){
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl',{alpha:true,depth:false,antialias:false,stencil:false,premultipliedAlpha:false,powerPreference:'low-power'});
    if(!gl)return null;
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}'],[gl.FRAGMENT_SHADER,fragment]]){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))return null;
      gl.attachShader(program,s);gl.deleteShader(s);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
    gl.useProgram(program);
    const v=gl.getAttribLocation(program,'v');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(v);gl.vertexAttribPointer(v,2,gl.FLOAT,false,0,0);
    const u={};
    for(const name of ['size','span','offset','t','ink','hero','reception'])u[name]=gl.getUniformLocation(program,name);
    canvas.addEventListener('webglcontextlost',()=>{gpu=null;mode='canvas';});
    const tile=document.createElement('canvas'),paint=tile.getContext('2d');
    let previous;
    return (ctx,cam,p,local)=>{
      if(gl.isContextLost())return false;
      const w=Math.ceil(cam.w*.36),h=Math.ceil(cam.h*.36);
      const x=cam.left(),y=cam.top();
      // The low-frequency ambience can reuse a raster until its inputs change.
      // Keep movement and every actionable effect on the live rendering path.
      const quantize=n=>Math.round(n*2)/2;
      const ox=quantize(x-origin.x),oy=quantize(y-origin.y);
      const hx=quantize(p.x-origin.x),hy=quantize(p.y-origin.y),t=Math.floor(clock*24)/24;
      const key=[cam.w,cam.h,ox,oy,hx,hy,t,style.ink.join(','),!!local].join(':');
      if(!paint||key!==previous){
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
        gl.uniform2f(u.size,w,h);gl.uniform2f(u.span,cam.w,cam.h);
        gl.uniform2f(u.offset,ox,oy);gl.uniform2f(u.hero,hx,hy);
        gl.uniform1f(u.t,t%4096);gl.uniform1f(u.reception,local?1:0);
        gl.uniform3f(u.ink,...style.ink.map(c=>c/255));
        gl.drawArrays(gl.TRIANGLES,0,3);
        if(paint){
          if(tile.width!==w||tile.height!==h){tile.width=w;tile.height=h;}
          paint.globalCompositeOperation='copy';paint.drawImage(canvas,0,0);
        }
        previous=key;
      }
      ctx.drawImage(paint?tile:canvas,x,y,cam.w,cam.h);
      return true;
    };
  }
  const glowTiles = new Map();
  function glow(c,x,y,rx,ry,rgb,power){
    let tile=glowTiles.get(rgb);
    if(!tile){
      tile=document.createElement('canvas');tile.width=tile.height=96;
      const paint=tile.getContext('2d');
      const g=paint.createRadialGradient(48,48,0,48,48,48);
      g.addColorStop(0,'rgb('+rgb+')');g.addColorStop(.46,'rgba('+rgb+',.42)');g.addColorStop(1,'rgba('+rgb+',0)');
      paint.fillStyle=g;paint.fillRect(0,0,96,96);
      glowTiles.set(rgb,tile);
    }
    c.save();c.globalAlpha*=power;c.imageSmoothingEnabled=true;
    c.drawImage(tile,x-rx,y-ry,rx*2,ry*2);c.restore();
  }
  function cells(cam,fn){
    const x=cam.left()-origin.x,y=cam.top()-origin.y;
    for(let i=Math.floor((x-12)/448);i<=Math.ceil((x+cam.w+12)/448);i++)
      for(let j=Math.floor((y-12)/304);j<=Math.ceil((y+cam.h+12)/304);j++)
        fn(origin.x+i*448,origin.y+j*304,i,j);
  }
  function floor(c,cam,fixture,p,time){
    const f=fixture.p1full;
    clock=time;style=styles[f.id];origin=f.entry;
    lamps=G.SceneDarkness.ambientLights(fixture,cam);
    c.save();
    if(gpu===undefined&&G.TrialVisuals.mode!=='16'){try{gpu=createGPU();}catch(_){gpu=null;}}
    if(gpu&&G.TrialVisuals.mode!=='16'&&gpu(c,cam,p,f.reception||f.green||f.library)){mode='webgl';}
    else {
      mode='canvas';
      c.fillStyle='rgba('+style.ink.join(',')+',.72)';
      c.fillRect(cam.left()-1,cam.top()-1,cam.w+2,cam.h+2);
      c.globalCompositeOperation='screen';
      cells(cam,(x,y)=>{if(!f.reception&&!f.green&&!f.library)glow(c,x,y,213,157,style.bulb,.22)});
      glow(c,p.x,p.y,95,90,style.sky,.12);
    }
    c.globalCompositeOperation='screen';
    cells(cam,(x,y,i,j)=>{
      if(!cam.sees(x,y,210))return;
      if(f.reception||f.dock||f.green||f.library)return;
      // Fluorescent ceiling panels cast oblique bars across the damp floor.
      const pane=(i*23+j*13)%5,slant=({m01:-.45,m02:.27,m03:-.66,m04:-.12})[f.id];
      c.save();c.translate(x-35+pane*12,y-13+pane*20);c.transform(1,0,slant,1,0,0);
      const col=(i+j)%2?style.bulb:style.sky;
      const a=.91+.07*Math.sin(time*2+x)+.02*Math.cos(time*19+y);
      glow(c,0,0,116,234,col,.14*a);
      const g=c.createLinearGradient(0,-155,0,160);
      g.addColorStop(0,'rgba('+col+',0)');g.addColorStop(.38,'rgba('+col+',.14)');g.addColorStop(1,'rgba('+col+',0)');
      c.fillStyle=g;c.globalAlpha=a;
      if(f.id==='m04'){
        c.fillRect(-108,-55,214,16);c.fillRect(-108,-33,214,7);
      }else if(f.id==='m02'){
        for(let k=0;k<5;k++)c.fillRect(-92,-95+k*40,184,14);
      }else{
        for(let k=0;k<4;k++)c.fillRect(-56+k*30,-155,23,315);
        if(f.id==='m03'){
          for(let k=-2;k<3;k++)c.fillRect(-65,k*58,129,10);
          c.globalCompositeOperation='source-over';
          for(let k=0;k<24;k++){
            const phase=x*.027+y*.022+k*2.4;
            c.fillStyle='rgba(0,22,13,.25)';
            c.beginPath();c.ellipse(Math.cos(phase)*49+Math.sin(time*.9+phase)*4,Math.sin(phase*3.2)*95,5,17,phase+.14*Math.sin(time),0,Math.PI*2);c.fill();
          }
        }
      }
      c.restore();
    });
    c.restore();
  }
  // A low broken waterline. Reflections use the active actor's actual animation frame.
  const shore=[[-21,9],[-29,22],[-26,33],[-38,39],[-45,34],[-42,45],[-31,41],[-36,37],[-26,21],[-13,26],[-18,11],[-5,7]];
  function pool(c,x,y,s,p,t,existing=false){
    c.save();c.translate(x,y);c.scale(s,s);
    const col=style.glass;
    c.beginPath();
    for(let i=0;i<shore.length;i++){
      const [l,r]=shore[i];c.rect(l,i*3-18,r-l,3);
    }
    if(!existing){c.fillStyle='rgba(9,35,42,.6)';c.fill();}
    c.clip();
    c.globalCompositeOperation='screen';
    glow(c,7,-3,43,24,col,.32);
    for(let i=0;i<22;i++){
      const dx=Math.round(3*Math.sin(i*1.84+t*1.95)+Math.sin(t+i*3)*3);
      c.globalAlpha=.26+.22*Math.cos(i*1.4+t*2);
      c.fillStyle='rgb('+col+')';
      c.fillRect(6+dx,i*2-20,4+(i%3)*3,1);
      c.fillRect(-24-dx,i*2-20,2+(i%5),1);
      if(i%3===0){c.fillStyle='#fff9d8';c.fillRect(8+dx,i*2-19,3,2);}
    }
    if(Math.abs(x-p.x)<52*s+17&&p.y<y+22*s&&p.y>y-70*s&&p.anim){
      c.save();c.globalCompositeOperation='source-over';c.globalAlpha=.50;
      c.scale(1/s,1/s);c.translate(p.x-x,p.y-y);c.transform(1,0,.05*Math.sin(t*9),-.73,0,0);
      G.PersonajesArt.draw(c,p.anim,0,0,{});c.restore();
    }
    const phase=(t*.88+(x%49)/49)%1;
    c.strokeStyle='rgb('+col+')';c.globalAlpha=.81*(1-phase);c.lineWidth=1;
    c.beginPath();c.ellipse(-9,1,phase*20+1,phase*6+1,0,0,Math.PI*2);c.stroke();c.restore();
  }
  let beamGeometry;
  function beam(c,fixture,p){
    const o=p._sceneFlashlight;if(!o)return;
    const a=o.aim;
    const light=G.SceneDarkness,range=258;
    const boxes=fixture.p1full?.boxes;
    const count=boxes?.length;
    // Match the stationary flashlight exactly. Moving lights still raycast from their live origin.
    if(!fixture.staticNavigation||!beamGeometry||beamGeometry.fixture!==fixture||beamGeometry.boxes!==boxes||
        beamGeometry.count!==count||beamGeometry.x!==o.x||beamGeometry.y!==o.y||beamGeometry.angle!==a){
      beamGeometry={fixture,boxes,count,x:o.x,y:o.y,angle:a,points:light.visibility(o,a,.44,range,light.segmentsFor(fixture,o,range))};
    }
    const points=beamGeometry.points;
    c.save();c.globalCompositeOperation='screen';c.beginPath();c.moveTo(o.x,o.y);
    c.globalAlpha*=1-light.progress();
    for(const point of points)c.lineTo(point.x,point.y);
    c.closePath();c.clip();c.translate(o.x,o.y);c.rotate(a);
    const rgb='255,230,161',active=p.fieldWeapons?.[0]?.flash>0;
    glow(c,62,0,207,99,rgb,active?.40:.26);
    glow(c,35,0,175,42,'255,253,215',.10);
    c.restore();
    if(active){c.save();c.globalCompositeOperation='screen';glow(c,o.x+24*Math.cos(a),o.y+24*Math.sin(a),79,63,style.bulb,.48);c.restore();}
  }
  function surface(c,cam,fixture,p,t){
    const f=fixture.p1full;
    cells(cam,(x,y,i,j)=>{
      if(!cam.sees(x,y,225))return;
      const seed=Math.sin(i*27.71+j*4.37);
      if(f.id!=='m02'&&Math.abs(seed)>.58)return;
      const px=x+(seed<0?-1:1)*(117+Math.round(seed*62)),py=y-61+Math.round(66*Math.sin(j*3+i));
      const scale=(f.id==='m02'?1.48:1.10)+seed*.28;
      if(f.reception||f.library||(f.dock&&px>256&&px<1600&&py>480&&py<1184))return;
      if(!G.SceneP1Full.blocked(f,px,py,42*scale))pool(c,px,py,scale,p,t);
    });
    for(const leak of f.leaks||[])if(cam.sees(leak.x,leak.y,95))pool(c,leak.x,leak.y,1,p,t,true);

  }
  function shadowVector(x,y){
    let d=310,ox=22,oy=14;
    for(const l of lamps){
      const dx=x-l.x,dy=y-l.y,n=Math.hypot(dx,dy);
      if(n<12||n>=d)continue;
      d=n;const s=(41-n*.066)/n;
      ox=dx*s;oy=dy*s*.64;
    }
    return [ox,oy];
  }
  function projected(e,o,fade,edges){
    if(!e.def||e.dead||e.hp<=0)return null;
    const h=Math.min(85,e.visualBodyH||40),x=e.x-o.x,y=e.y-h*.45-o.y;
    const d=Math.hypot(x,y),a=Math.atan2(y,x),angle=Math.abs(Math.atan2(Math.sin(a-o.aim),Math.cos(a-o.aim)));
    const weight=(half,r)=>Math.min(1,Math.max(0,(half-angle)*10))*Math.max(0,1-d/r);
    const power=(1-fade)*weight(.44,258)+fade*weight(.58,340);
    if(d<5||power<=0||G.SceneDarkness.rayDistance(o,a,d,edges)<d)return null;
    const length=Math.min(95,h*(.7+power*1.35)),foot={x:e.x,y:e.y};
    const n=G.SceneDarkness.rayDistance(foot,a,length,edges);
    return {a,n,power,width:Math.max(.7,Math.min(2.4,(e.r||11)/10))};
  }
  function shadows(c,entities,props,p){
    const o=p._sceneFlashlight,fade=o?G.SceneDarkness.progress():0;
    const edges=o?G.SceneDarkness.segmentsFor(G.World.fixture,o,435):[];
    c.save();
    for(const e of entities){
      if(!Number.isFinite(e.x)||!Number.isFinite(e.y))continue;
      if(props.has(e)){
        if(e.p1){
          const b=e.p1,x=b.x*32,y=b.y*32,w=b.w*32,h=b.h*32;
          c.fillStyle='rgba(2,8,12,.44)';c.beginPath();
          c.moveTo(x,y+h);c.lineTo(x+w,y+h);c.lineTo(x+w,y);c.lineTo(x+w+29,y+18);
          c.lineTo(x+w+29,y+h+18);c.lineTo(x+29,y+h+18);c.closePath();c.fill();
          glow(c,x+w/2,y+h,w*.64,20,'0,4,9',.66);
        }else if(e.spec){
          const w=e.spec.dibujoUnidades[0];
          glow(c,e.x+14,e.y-4,w*.52,w*.16,'1,6,9',.7);
        }
        continue;
      }
      if(e!==p&&!e.anim)continue;
      const cast=o&&projected(e,o,fade,edges);
      const [dx,dy]=cast?[0,0]:shadowVector(e.x,e.y);
      c.save();c.translate(e.x,e.y);c.rotate(cast?cast.a:Math.atan2(dy,dx));
      const n=cast?cast.n:Math.max(15,Math.hypot(dx,dy));
      if(cast){
        c.scale(1,cast.width);
        const shade=c.createLinearGradient(0,0,n,0);
        shade.addColorStop(0,'rgba(0,4,9,.88)');
        shade.addColorStop(.7,'rgba(0,4,9,.68)');
        shade.addColorStop(1,'rgba(0,4,9,0)');
        c.globalAlpha*=Math.min(1,cast.power*3);
        c.fillStyle=shade;
      }else c.fillStyle='rgba(0,6,11,.55)';
      c.beginPath();c.moveTo(0,-7);c.lineTo(n*.37,-5);c.lineTo(n*.56,-10);c.lineTo(n*.8,-9);
      c.lineTo(n*.81,-6);c.lineTo(n,-5);c.lineTo(n,5);c.lineTo(n*.8,6);c.lineTo(n*.72,9);
      c.lineTo(n*.46,8);c.lineTo(n*.35,4);c.lineTo(0,7);c.lineTo(Math.min(5,n),0);c.fill();
      c.restore();
    }
    c.restore();
  }
  function air(c,cam,fixture,p,t){
    if(!G.SceneDarkness.on()||G.SceneDarkness.progress()<1)beam(c,fixture,p);
    c.save();c.globalCompositeOperation='screen';
    for(const l of lamps){
      const rgb=l.rgb||style.bulb;
      const a=l.power??(.9+.06*Math.sin(5*t+l.x)+.04*Math.sin(10*t+l.y));
      glow(c,l.x,l.y-(l.phase?88:24),75,49,rgb,.22*a);
      glow(c,l.x,l.y+6,17,61,rgb,.21*a);
    }
    // Cold edge light separates the operator from the floor in dim corridors.
    glow(c,p.x-3,p.y-24,31,39,style.sky,.10);
    c.restore();
  }
  function leaves(c,x,y,w,h){
    c.save();
    for(let i=0;i<12;i++){
      const a=i*5.1+x,dx=Math.round(x+w*(.1+.8*i/11)),dy=Math.round(y+h*(.48+.08*Math.sin(a)));
      const d=Math.round(3*Math.sin(clock*1.6+a)+4*Math.sin(i*3.62));
      c.fillStyle=i%2?'#304a25':'#293b1f';c.fillRect(dx,dy,2,6);
      c.fillStyle=i%2?'#79983b':'#607b2d';c.fillRect(dx+Math.floor(d/2),dy-3,4,5);
      c.fillStyle='#a1ba4c';c.fillRect(dx+d,dy-6,4,4);
      c.fillStyle='#c1ce75';c.fillRect(dx+d+1,dy-7,2,2);
    }
    c.restore();
  }
  return Object.freeze({floor,surface,shadows,air,leaves,get mode(){return mode;}});
})();

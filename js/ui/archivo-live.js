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
    const torso=layer([[89,69],[150,69],[151,0],[212,0],[212,475],[0,475],[0,324],[43,304],[50,246],[62,203],[65,172],[71,150],[87,111],[66,84]]);
    const head=layer([[74,0],[149,0],[149,75],[106,75],[78,60]]);
    const upper=layer([[0,75],[73,75],[82,101],[64,168],[62,192],[12,190]]);
    const fore=layer([[13,171],[60,171],[43,260],[7,256]]);
    const gun=layer([[14,249],[36,261],[20,315],[0,315]]);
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
    // Reuse the exact helmet and equipment in a cropped portrait.
    const card=document.querySelector('#operations-menu .operations-main-actor');
    if(card&&!card.querySelector('.archivo-medic-face')){
      const face=document.createElement('canvas');face.className='archivo-medic-face';
      face.setAttribute('aria-hidden','true');face.width=156;face.height=146;
      const g=face.getContext('2d');g.imageSmoothingEnabled=false;
      for(const part of [pack,torso,vest,hood,upper,sleeve])g.drawImage(part,-25,4);
      card.append(face);
    }
    return function render(c,role,action,t,clock){
      const medic=role==='medic',radio=action==='radio',kit=action==='kit';
      const reach=ease((t-.08)/.26)*(1-ease((t-.68)/.29));
      const turn=action==='scan'?Math.sin(t*Math.PI*2)*.105:reach*.04;
      const breath=Math.round(1.7*Math.sin(clock*2.3));
      const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
      const cross=(x,y,col)=>{rect(x+7,y,8,22,col);rect(x,y+7,22,8,col);};
      function pivot(layer,x,y,a){
        c.save();c.translate(x,y);c.rotate(a);c.drawImage(layer,-x,-y);c.restore();
      }
      c.clearRect(0,0,212,475);c.imageSmoothingEnabled=false;
      if(medic)c.drawImage(pack,0,0);
      c.drawImage(torso,0,0);
      if(medic)c.drawImage(vest,0,0);
      c.save();c.translate(0,breath);
      pivot(medic?hood:head,116,72,turn);
      // Belt holster and a stowed sidearm when the hand is occupied.
      rect(52,247,29,47,'#090e12');rect(54,250,23,36,'#273035');
      rect(55,254,20,6,'#4d5050');rect(65,256,4,4,'#d0ae6c');
      const draw=action==='draw';
      if(!draw||t<.16||t>.91){rect(56,229,11,22,'#101519');rect(56,229,26,9,'#414750');}
      const shoulder=radio?-.58*reach:kit?-.35*reach:draw?-.32*reach:0;
      c.translate(63,111);c.rotate(shoulder);c.translate(-63,-111);
      c.drawImage(upper,0,0);
      if(medic)c.drawImage(sleeve,0,0);
      c.translate(37,180);
      const grab=draw?(ease(t/.16)-ease((t-.16)/.14)+ease((t-.78)/.13)-ease((t-.91)/.09)):0;
      c.rotate(radio?-2.53*reach:kit?-1.16*reach:draw?-1.54*reach-.46*grab:0);
      c.translate(-37,-180);
      c.drawImage(fore,0,0);
      if(medic)c.drawImage(cuff,0,0);
      rect(13,247,25,21,'#11191e');rect(14,248,20,6,'#363e40');
      if(draw&&t>=.16&&t<=.91){
        pivot(gun,24,252,-.32*reach);
        rect(19,246,11,23,'#141e25');
      }
      if(radio&&reach>.36){
        rect(8,254,27,36,'#101417');rect(12,260,18,19,'#39484c');
        rect(27,285,4,21,'#18212c');rect(14,273,5,4,'#ffb133');
      }
      if(kit&&reach>.25){
        rect(6,254,42,32,'#18252d');rect(9,257,36,26,'#17787d');cross(16,259,'#fff');
      }
      c.restore();
    };
  }
  function init(root,ready,operator){
    const scene=root.querySelector('.archivo-scene');
    const agent=scene.querySelector('.archivo-agent');
    const actor=document.createElement('canvas');actor.width=212;actor.height=475;
    const fx=document.createElement('canvas');fx.width=480;fx.height=360;fx.className='archivo-weather';
    let paint;
    scene.append(fx);
    const c=fx.getContext('2d'),a=actor.getContext('2d');
    let elapsed=0,last=0,frame=0,action='',start=0,next=2.7,turn=0;
    let storm=0,until=0,change=rand(9,19),strike=Infinity,flash=-10,thunder=Infinity,phase=0;
    const drops=Array.from({length:94},()=>[rand(0,520),rand(0,380),rand(170,360)]);
    const motes=Array.from({length:29},()=>[rand(54,423),rand(0,310),rand(4,17)]);
    const role=()=>root.dataset.operator||'guard';
    const visible=()=>!document.hidden&&!ready.hidden&&!root.closest('[hidden]');
    const home=()=>visible()&&!scene.closest('[hidden]')&&!document.querySelector('#gacha-trial-overlay:not([hidden])');
    const sound=id=>{if(visible())G.Audio.archiveCue(id);};
    function still(){paint?.(a,role(),'',0,0);}
    function resetWeather(){
      until=storm=0;strike=thunder=Infinity;flash=-10;change=elapsed+rand(9,19);
      c.clearRect(0,0,480,360);G.Audio.archiveRain(0);
    }
    function weather(dt){
      if(options.weather&&elapsed>=change){
        until=elapsed+rand(14,27);change=until+rand(26,55);strike=elapsed+rand(3,6);
      }
      const rain=elapsed<until;
      storm=clamp(storm+dt*(rain?.44:-.35));
      if(rain&&elapsed>=strike){
        flash=elapsed;thunder=elapsed+rand(.55,1.6);strike=elapsed+rand(7,13);
      }
      if(elapsed>=thunder){sound('thunder');thunder=Infinity;}
      G.Audio.archiveRain(storm);
      c.clearRect(0,0,480,360);
      for(const [x,y,v] of motes){
        const h=310-(y+elapsed*v)%310;
        c.fillStyle='rgba(255,198,106,'+(.3+.26*Math.sin(v*elapsed*.24))+')';
        c.fillRect(x+Math.sin(elapsed*.65+y)*14,h,1.6,1.6);
      }
      if(storm>0){
        c.strokeStyle='rgba(168,211,242,'+storm*.38+')';c.lineWidth=.95;c.beginPath();
        for(const [x,y,v] of drops){
          const yy=(y+elapsed*v)%380,xx=(x+520-yy*.14)%520;
          c.moveTo(xx,yy);c.lineTo(xx-2,yy+v*.044);
          if(yy>335){const r=(yy-335)*.16;c.moveTo(xx-r,336+y%22);c.lineTo(xx+r,336+y%22);}
        }
        c.stroke();
      }
      const d=elapsed-flash;
      if(d<.48){
        c.fillStyle='rgba(184,220,255,'+(.29*(1-d/.48)**2)+')';c.fillRect(0,0,480,360);
        c.strokeStyle='rgba(210,236,255,'+(.8*(1-d/.48))+')';c.beginPath();
        c.moveTo(329,0);c.lineTo(319,21);c.lineTo(326,19);c.lineTo(304,57);c.stroke();
      }
    }
    function tick(now){
      frame=0;if(!home()||reduced())return;
      frame=requestAnimationFrame(tick);
      if(now-last<40)return;
      const dt=last?Math.min(.09,(now-last)/1000):0;last=now;elapsed+=dt;
      if(elapsed>=next){
        action=[role()==='medic'?'kit':'draw','scan','radio'][turn++%3];
        start=elapsed;next=elapsed+rand(5.4,8.4);phase=0;
      }
      const t=clamp((elapsed-start)/(action==='radio'?3.1:2.5));
      if(action&&t>.28&&!phase){phase=1;if(action!=='scan')sound(action);}
      if(action&&t>.85&&phase===1){phase=2;if(action==='draw')sound('click');}
      if(t===1)action='';
      if(scene.dataset.action!==action)scene.dataset.action=action;
      paint?.(a,role(),action,t,elapsed);weather(dt);
    }
    function sync(){
      if(!visible()&&G.Audio.track==='village')G.Audio.music(null);
      const live=home()&&!reduced();
      scene.classList.toggle('quiet',reduced());
      G.Audio.archiveMix(visible()?options.ambient:0,visible()?options.interface:0);
      if(!live){cancelAnimationFrame(frame);frame=last=0;resetWeather();still();}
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

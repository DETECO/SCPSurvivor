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
      if(medic){
        rect(37,106,58,123,'#101c24');rect(40,111,48,110,'#927f60');
        rect(40,123,19,83,'#483a2e');rect(40,143,20,7,'#e3dbc5');
      }
      c.drawImage(torso,0,0);
      c.save();c.translate(0,breath);
      pivot(head,116,72,turn);
      if(medic){
        rect(81,121,75,42,'#302821');rect(83,122,71,33,'#a49d90');
        rect(84,123,69,6,'#ebeddc');rect(84,147,69,7,'#755e43');
        rect(101,120,8,42,'#514631');rect(138,120,8,42,'#514631');
        cross(113,129,'#fffbe9');
        rect(82,199,63,45,'#302616');rect(85,201,57,37,'#846844');
        rect(86,202,55,6,'#e4e6db');cross(101,212,'#fff');
        rect(143,205,8,29,'#d6f6fa');rect(143,214,8,14,'#f5a431');
      }
      // Belt holster and a stowed sidearm when the hand is occupied.
      rect(52,247,29,47,'#090e12');rect(54,250,23,36,'#273035');
      rect(55,254,20,6,'#4d5050');rect(65,256,4,4,'#d0ae6c');
      const draw=action==='draw';
      if(!draw||t<.16||t>.91){rect(56,229,11,22,'#101519');rect(56,229,26,9,'#414750');}
      const shoulder=radio?-.58*reach:kit?-.35*reach:draw?-.32*reach:0;
      c.translate(63,111);c.rotate(shoulder);c.translate(-63,-111);
      c.drawImage(upper,0,0);
      if(medic){rect(44,101,24,19,'#dddcc8');rect(52,103,7,15,'#3b6471');rect(47,107,17,6,'#3b6471');}
      c.translate(37,180);
      const grab=draw?(ease(t/.16)-ease((t-.16)/.14)+ease((t-.78)/.13)-ease((t-.91)/.09)):0;
      c.rotate(radio?-2.53*reach:kit?-1.16*reach:draw?-1.54*reach-.46*grab:0);
      c.translate(-37,-180);
      c.drawImage(fore,0,0);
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
        rect(6,254,42,32,'#18252d');rect(9,257,36,26,'#be9a65');cross(16,259,'#fff');
      }
      c.restore();
    };
  }
  function init(root,ready){
    const scene=root.querySelector('.archivo-scene');
    const agent=scene.querySelector('.archivo-agent');
    const actor=document.createElement('canvas');actor.width=212;actor.height=475;
    const fx=document.createElement('canvas');fx.width=480;fx.height=360;fx.className='archivo-weather';
    const img=new Image();let paint;
    img.onload=()=>{paint=rig(img);agent.append(actor);agent.classList.add('rigged');still();};
    img.src='assets/archivo/guardia.png';scene.append(fx);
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
    panel.append(controls);sync();
  }
  return {init};
})();

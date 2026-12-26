/* Archivo: independent character rig, weather and menu-only audio. */
G.ArchivoLive=(()=>{
  const key='scp-survivor.archivo.v1';
  const options={ambient:.52,interface:.6,weather:true,reduce:false};
  try{
    const v=JSON.parse(localStorage.getItem(key)||'{}');
    for(const k in options)if(typeof v[k]===typeof options[k])
      options[k]=typeof v[k]==='boolean'?v[k]:Math.max(0,Math.min(1,v[k]));
  }catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(options));return true;}catch{return false;}};
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>motion.matches||options.reduce;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const rand=(a,b)=>a+(b-a)*Math.random();
  function init(root,ready,operator){
    const scene=root.querySelector('.archivo-scene');
    const agent=scene.querySelector('.archivo-agent');
    const actor=document.createElement('canvas');actor.width=G.ArchivoOperator?.W||216;actor.height=G.ArchivoOperator?.H||285;
    let paint;
    const env=G.ArchivoAmbiente?.create?.(scene,actor);
    const a=actor.getContext('2d');
    let renderMs=10,fast=false;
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
      // Measure real render cost, with hysteresis. Keep the 30 Hz budget on slower devices.
      if(now-last<(fast?15:31))return;
      const started=performance.now();
      const dt=last?Math.min(.12,(now-last)/1000):0;last=now;elapsed+=dt;
      const duration=lengths[action]||1;
      if(action&&elapsed-start>=duration){action='';next=elapsed+rand(1.5,3.2);}
      const atmosphere=env?.advance(dt,{weather:options.weather,idle:!action});
      if(atmosphere?.alert&&action!=='lookBack'){
        action='lookBack';start=elapsed-atmosphere.alertAge;phase=0;
      }else if(!action&&elapsed>=next&&!atmosphere?.silhouette&&!atmosphere?.entityAge){
        const list=role()==='medic'?['kit','scan','radio','draw','reload']:['draw','scan','radio','reload'];
        action=list[turn++%list.length];start=elapsed;phase=0;
      }
      const t=clamp((elapsed-start)/(lengths[action]||1));
      if(action==='lookBack'&&t>.18&&!phase){phase=1;sound('draw');}
      if(action&&action!=='lookBack'&&t>.23&&!phase){phase=1;if(['draw','radio','kit'].includes(action))sound(action);else if(action==='reload')sound('draw');}
      if(action&&t>.83&&phase===1){phase=2;if(['draw','reload','holster','lookBack'].includes(action))sound('click');}
      if(atmosphere?.thunder)sound('thunder');
      G.Audio.archiveRain(atmosphere?.storm||0);
      if(scene.dataset.action!==action)scene.dataset.action=action;
      const pose=paint?.(a,role(),action,t,elapsed,atmosphere);
      if(atmosphere)env.paint(atmosphere,pose,dt,action);
      renderMs+=(performance.now()-started-renderMs)*.085;
      if(renderMs<8.6)fast=true;
      if(renderMs>12)fast=false;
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
        else{options[id]=v;const saved=save();value.title=saved?'Guardado en este dispositivo':'Solo esta sesión';}
        if(input.type==='range')value.value=input.value+'%';
        else if(!shared)value.value=value.title==='Solo esta sesión'?'Temporal':'';
        if(id==='weather')resetWeather();
        sync();
      };
      input.onchange=()=>sound('click');
    }
    function mount(){
      if(!G.ArchivoOperator)return;
      paint=G.ArchivoOperator.create();
      still();agent.append(actor);agent.classList.add('rigged');
    }
    if(operator)mount();
    else {
      const img=new Image();
      img.onload=mount;
      img.src='assets/archivo/guardia.png';
    }
    panel.append(controls);sync();
  }
  return {init};
})();

/* Presentation clock only. The session trial owns both the debit and the batch. */
G.GachaTrialUI=(()=>{
  const C=G.GachaChamber,trial=G.GachaTrial;
  let root,frame,stage,live,launcher,back,paused,media,quiet,raf,last,box,scene,nodes;
  let details=false,section='weapons',fixture=0,t=0,elapsed=-1,rail=null,guard=0,meshTime=-1,meshBudget=.016,meshCost=3,revealPlayed=false;
  const cue=id=>{if(!G.Audio?.settings?.muted)G.Audio?.archiveCue?.(id)};
  const revealCue=()=>{if(revealPlayed)return;revealPlayed=true;const results=trial.state.results;cue(results.some(r=>r.rarity==='exceptional')?'gachaEpic':results.some(r=>r.rarity==='rare')?'gachaRare':'gachaCommon');};
  const focus=id=>stage.querySelector('#gacha-trial-'+id)?.focus({preventScroll:true});
  function render(message='',target){
    const state=trial.state;
    scene=C.view(box,section,state,C.phase(elapsed),message,details,G.Settings?.get?.('sticker')===true);
    const current=document.activeElement?.dataset?.action;
    stage.innerHTML='<svg aria-hidden="true" width="'+box.w+'" height="'+box.h+'" viewBox="0 0 '+box.w+' '+box.h+'">'+scene.svg+'</svg>';
    nodes={};
    for(const el of stage.querySelectorAll('g[id]'))nodes[el.id.slice(3)]=el;
    meshTime=-1;
    for(const b of scene.btns){
      const el=document.createElement('button');
      el.id='gacha-trial-'+b.id;el.type='button';el.disabled=b.off;
      el.dataset.action=b.id;el.setAttribute('aria-label',b.hint);
      if(b.id==='details')el.setAttribute('aria-expanded',String(details));
      if(C.names[b.id]){
        el.dataset.section=b.id;el.setAttribute('aria-pressed',String(b.active));
      }else if(b.id.startsWith('add-'))el.dataset.fixture=b.id.slice(4);
      else if(['gray','gray5','gold'].includes(b.id))el.dataset.payment=b.id;
      Object.assign(el.style,{left:b.x+'px',top:b.y+'px',width:b.bw+'px',height:b.bh+'px'});
      el.innerHTML='<svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 '+b.bw+' '+b.bh+'">'+b.contents+'</svg>';
      el.onclick=()=>act(b.id);
      stage.append(el);
    }
    const labels=Array.from(stage.querySelectorAll(':scope > svg > text, :scope > svg > g text'),el=>el.textContent);
    live.textContent='Prueba. '+state.wallet.gray+' grises, '+state.wallet.gold+' doradas. '+labels.join('. ');
    const next=target||current;focus(next&&stage.querySelector('#gacha-trial-'+next)?next:'close');
    paint();
  }
  function paint(){
    const u=rail?2*Math.min(rail.x,1-rail.x):0;
    const slide=rail?rail.dir*(rail.x<.5?-1:1)*u*u*(3-2*u):0;
    const vals=C.motion(t,elapsed,slide,quiet,scene.jackpot);
    if(nodes.progress)vals.progress=['translate('+scene.origin+' '+(scene.top+92)+') scale('+Math.min(1,elapsed/2.65)+' 1)',1];
    if(nodes.item0)scene.rows.forEach((_,i)=>{
      const p=Math.min(1,Math.max(0,(elapsed-3-i*.065)*5));
      vals['item'+i]=['translate('+Math.round(220*(1-p)**2)/10+' 0)',p];
    });
    for(const [id,[tr,alpha]] of Object.entries(vals)){
      const n=nodes[id];if(!n)continue;
      if(tr)n.setAttribute('transform',tr);
      n.setAttribute('opacity',alpha.toFixed(3));
    }
    if(nodes.mesh&&!quiet&&t-meshTime>=meshBudget){
      const start=performance.now();
      C.weapon(t,nodes.mesh.firstElementChild);
      meshCost+=(performance.now()-start-meshCost)*.12;
      if(meshCost>5)meshBudget=.032;
      else if(meshCost<2.8)meshBudget=.016;
      meshTime=t;
    }
  }
  function tick(now){
    raf=0;if(root.hidden||document.hidden||quiet)return;
    const dt=last==null?0:Math.max(0,(now-last)/1000);last=now;t+=dt;
    if(elapsed>=0)elapsed=Math.min(4,elapsed+dt);
    if(rail){
      rail.x+=dt/.46;
      if(rail.x>=.5&&section!==rail.to){section=rail.to;render('',section)}
      if(rail.x>=1)rail=null;
    }
    const next=C.phase(elapsed);
    if(scene.stage!==next){
      if(next==='reveal'||next==='result')revealCue();else{const effect=({unlock:'gachaScan',open:'gachaOpen'})[next];if(effect)cue(effect);}
      render('',next==='result'?'release':'skip');
    }else paint();
    schedule();
  }
  function schedule(){
    if(!raf&&!root.hidden&&!document.hidden&&!quiet)raf=requestAnimationFrame(tick);
  }
  function freeze(){cancelAnimationFrame(raf);raf=0;last=null}
  function resize(){
    if(root.hidden)return;
    const {clientWidth:w,clientHeight:h}=frame;if(!w||!h)return;
    box=C.layout(w,h);
    Object.assign(stage.style,{width:box.w+'px',height:box.h+'px',transform:'translate('+box.ox+'px,'+box.oy+'px) scale('+box.k+')'});
    quiet=media.matches||(G.Preferences?G.Preferences.snapshot().reduce:!!document.querySelector('[data-setting="reduce"]')?.checked);
    stage.classList.toggle('quiet',quiet);
    if(quiet){freeze();if(elapsed>=0)elapsed=4;if(rail)section=rail.to;rail=null}
    render();schedule();
  }
  function act(id){
    if(root.hidden)return;
    if(id==='close'){close();return}
    const now=performance.now();
    if(now<guard)return;
    if(trial.state.busy){
      if(id==='skip'&&elapsed<3){elapsed=4;guard=now+350;revealCue();render('','release')}
      else if(id==='release'&&elapsed>=3){
        trial.release();elapsed=-1;guard=now+350;cue('click');render('',section);
      }
      return;
    }
    if(id==='details'&&!rail){details=!details;cue('click');render('','details');return}
    if(C.names[id]){
      if(id===section||rail)return;
      details=false;cue('draw');
      if(quiet){section=id;render('',id)}
      else rail={to:id,x:0,dir:Math.sign(Object.keys(C.names).indexOf(id)-Object.keys(C.names).indexOf(section))};
      return;
    }
    if(rail)return;
    if(id==='add-gray'||id==='add-gold'){
      const gray=Number(id==='add-gray');
      const r=trial.credit('fixture:'+ ++fixture,{gray,gold:1-gray});
      cue('click');render(r.ok?'Ticket ficticio añadido · Solo esta sesión':'Saldo sin cambios',id);
    }else if(['gray','gray5','gold'].includes(id)){
      details=false;const r=trial.pull(section,id);
      if(!r.ok){render('Tirada no disponible. Saldo sin cambios.',id);return}
      guard=now+350;elapsed=quiet?4:0;last=now;revealPlayed=false;
      if(quiet)revealCue();else cue('gachaScan');render('',quiet?'release':'skip');
    }
  }
  function open(){
    if(!root||!root.hidden||!trial.enabled)return false;
    back=document.activeElement===document.body?launcher:document.activeElement;
    paused=G.Game.state==='playing';if(paused)G.Game.togglePause();
    elapsed=trial.state.busy?4:-1;revealPlayed=trial.state.busy;
    root.hidden=false;launcher.hidden=true;resize();focus('close');return true;
  }
  function close(){
    if(!root||root.hidden)return;
    freeze();rail=null;details=false;root.hidden=true;launcher.hidden=false;
    if(paused&&G.Game.state==='paused')G.Game.togglePause();
    (back?.isConnected?back:launcher).focus();back=null;
  }
  function init(){
    if(root||!trial?.enabled)return;
    const host=document.getElementById('viewport');
    launcher=document.createElement('button');launcher.id='gacha-trial-open';launcher.type='button';
    launcher.textContent='GACHA · prueba';launcher.onclick=open;
    root=document.createElement('section');root.id='gacha-trial-overlay';root.hidden=true;
    root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Gacha de prueba');
    frame=document.createElement('div');frame.className='cg-frame';
    stage=document.createElement('div');stage.className='cg-stage';
    live=document.createElement('div');live.className='cg-live';live.setAttribute('role','status');live.setAttribute('aria-atomic','true');
    frame.append(stage);root.append(frame,live);host.append(launcher,root);
    media=window.matchMedia('(prefers-reduced-motion: reduce)');
    media.addEventListener?.('change',resize);
    if(window.ResizeObserver)new ResizeObserver(resize).observe(frame);
    else window.addEventListener('resize',resize);
    document.addEventListener('visibilitychange',()=>document.hidden?freeze():schedule());
    root.addEventListener('keydown',e=>{
      if(root.hidden)return;
      if(e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();return}
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(details){details=false;render('','details')}else close();return}
      if(e.key!=='Tab')return;
      const list=Array.from(stage.querySelectorAll('button:enabled'));
      if(document.activeElement===(e.shiftKey?list[0]:list.at(-1))){
        e.preventDefault();(e.shiftKey?list.at(-1):list[0]).focus();
      }
    });
  }
  return {init,open,close};
})();

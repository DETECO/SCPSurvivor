G.SupplyUI=(()=>{
 let root,current,frame=0;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 // The back edge stays fixed. Project the rotating lid onto the floor and up axis.
 function pose(t){
  const swing=smooth((t-.08)/.55),light=smooth((t-.19)/.37),rise=smooth((t-.36)/.60);
  const a=1.87*swing+.07*Math.sin(Math.PI*smooth((t-.43)/.29));
  const x=42*Math.cos(a),y=24*Math.cos(a)-103*Math.sin(a);
  const hinge='matrix(1 0 '+x/100+' '+y/100+' 21 177)';
  return {
   lid:[hinge,y<=0?1:0],cover:[hinge,y>0?1:0],
   latch:['translate(0 '+(7*smooth(t/.14))+')',1],
   beam:['translate(0 0)',light*(1-.42*smooth((t-.61)/.39))],
   dust:['translate('+(-7*t)+' '+(-93*t)+')',light*(1-.68*t)],
   sparks:['translate('+(9*t)+' '+(-65*t)+')',light*(1-.87*t)],
   prize:['translate(0 '+(112*(1-rise)-13*rise-5*Math.sin(Math.PI*rise))+') rotate('+(-7*rise)+' 174 80)',rise]
  };
 }
 let template;
 function material(){
  // Fixed procedural scratches. Cache markup once. Only seven groups move.
  let seed=715;
  const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};
  function flecks(n,w,h){
   return ['#180f09','#fee2a4','#6b471e'].map((c,i)=>{
    let path='';
    for(let k=0;k<n;k++)path+='M'+rand(w)+' '+rand(h)+'h'+(1+rand(i?4:7));
    return `<path stroke="${c}" opacity="${i===1?.22:.46}" d="${path}"/>`;
   }).join('');
  }
  const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const plate=`<path d="M0 0H230V92L221 100H8L0 92Z" fill="url(#r1gold)" stroke="#24190f" stroke-width="5"/>
   <path d="M6 5H224V94H6Z" stroke="#ffdd84" stroke-width="2" fill="#422a16"/>
   <path fill="url(#r1rubber)" d="M11 9H219V90H11Z"/>
   ${[15,183].map(x=>`<path d="M${x} 94h30v7h-30Z" fill="#201b16" stroke="#997148"/>`).join('')}`;
  const motes=()=>run(10,()=>`<rect x="${60+rand(226)}" y="${114+rand(82)}" width="${1+rand(2)}" height="${1+rand(4)}" fill="#ffdd86"/>`);
  return `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 340 320">
  <defs>
   <linearGradient id="r1gold" x2=".16" y2="1"><stop stop-color="#ffe59a"/><stop offset=".07" stop-color="#b77620"/><stop offset=".35" stop-color="#e0a438"/><stop offset=".76" stop-color="#ae701c"/><stop offset="1" stop-color="#543011"/></linearGradient>
   <linearGradient id="r1steel" x2="1" y2=".1"><stop stop-color="#110e0b"/><stop offset=".24" stop-color="#80674c"/><stop offset=".34" stop-color="#382c20"/><stop offset=".73" stop-color="#211b16"/><stop offset=".82" stop-color="#68513c"/><stop offset="1" stop-color="#100e0a"/></linearGradient>
   <linearGradient id="r1shaft" x2="0" y2="1"><stop stop-color="#ffbe59" stop-opacity="0"/><stop offset=".77" stop-color="#ffa52c" stop-opacity=".25"/><stop offset="1" stop-color="#ffffd8"/></linearGradient>
   <radialGradient id="r1halo"><stop stop-color="#fff4cc"/><stop offset=".36" stop-color="#ffa524" stop-opacity=".74"/><stop offset="1" stop-color="#e57d11" stop-opacity="0"/></radialGradient>
   <pattern id="r1rubber" patternUnits="userSpaceOnUse" width="10" height="8"><path fill="#211b17" d="M0 0h10v8H0Z"/><path stroke="#463525" d="M0 4l5-3 5 3"/></pattern>
   <pattern id="r1wear" patternUnits="userSpaceOnUse" width="113" height="71">${flecks(77,113,71)}</pattern>
  </defs>
  <path fill="#121314" d="M0 0H340V320H0Z"/>
  <path fill="#292522" d="M0 0H340V221H0Z"/>
  <path fill="#181919" d="M0 0L94 36V206L0 244ZM340 0L248 38V210L340 249Z"/>
  <path stroke="#0a0c0c" stroke-width="8" fill="none" d="M0 12L83 49H254L340 9M84 0V180M250 0V180M15 0V206M330 0V220M9 13Q135 79 166 0"/>
  ${run(4,i=>`<path fill="#66675e" opacity=".54" d="M${i*15+4} ${50+i*6}l12 5v40l-12 -3Z"/>`)}
  <g transform="matrix(1 -.32 0 1 266 57)"><path fill="#413b33" d="M0 0h55v111H0Z"/><text x="5" y="35" fill="#151310" font-family="monospace" font-weight="bold" font-size="23">SCP<tspan x="5" dy="23">A-03</tspan></text></g>
  <path stroke="#090a0c" stroke-width="2" d="M0 275L340 254M0 308L340 284M128 222L48 320M217 218L310 320"/>
  <path fill="url(#r1wear)" opacity=".34" d="M0 0h340v320H0Z"/>
  <ellipse cx="174" cy="258" rx="172" ry="24" fill="#080707"/>
  <g transform="matrix(1 -.048 0 1 0 8)">
   <path fill="#211a12" stroke="#a47635" stroke-width="4" d="M21 177H251L293 201H63Z"/>
   <g @cover>${plate}<path fill="url(#r1gold)" d="M8 7H222V94H8Z"/>
    <path stroke="#32261b" stroke-width="17" d="M37 0V100M194 0V100"/>
    <path fill="url(#r1wear)" d="M0 0H230V99H0Z"/></g>
   <g @lid>${plate}<path fill="#130f0b" stroke="#67482e" stroke-width="2" d="M24 18H206V81H24Z"/>
    <path fill="url(#r1rubber)" d="M31 24h167v50H31Z"/>
    <path stroke="url(#r1gold)" stroke-width="4" d="M15 0V87M215 0V87"/></g>
   <g @beam>
    <ellipse cx="164" cy="193" rx="165" ry="78" fill="url(#r1halo)"/>
    <ellipse cx="169" cy="99" rx="107" ry="168" fill="url(#r1halo)" opacity=".8"/>
    <path fill="url(#r1shaft)" d="M83 201L46 0H277L245 201Z"/>
    ${run(14,i=>`<path fill="url(#r1shaft)" opacity=".68" d="M${75+i*14} 196l${(i-7)*4} -${55+rand(141)}l${1+rand(7)} 0Z"/>`)}
    <ellipse cx="166" cy="195" rx="112" ry="5" fill="#fff3b6"/>
    ${run(27,i=>`<path stroke="#ffbc60" opacity=".67" stroke-width="${1+rand(2)}" d="M${114+rand(103)} ${271+i*1.63}h${3+rand(49)}"/>`)}
   </g>
   <g @dust>${motes()}</g><g @sparks>${motes()}</g>
   <path fill="#724311" stroke="#130e09" stroke-width="4" d="M21 177L63 201V267L21 240Z"/>
   <path fill="#af721e" stroke="#37220d" stroke-width="3" d="M26 184L57 202V257L26 237Z"/>
   <path stroke="#15120f" stroke-width="6" fill="none" d="M24 199L59 218M30 209v13l21 13v-14"/>
   <g transform="translate(63 201)">
    <path fill="url(#r1gold)" stroke="#1c130c" stroke-width="4" d="M0 0H230V58L223 66H6L0 60Z"/>
    <path stroke="#573215" stroke-width="3" d="M0 16H230M0 58H230"/>
    <path stroke="#ffda81" d="M4 2H227M7 18H223"/>
    ${[2,29,179,214].map((x,i)=>`<g transform="translate(${x} 0)">
     <path fill="url(#r1steel)" stroke="#21180f" stroke-width="2" d="M0 0h14v65H0Z"/>
     <path fill="#2f2419" stroke="#17120d" stroke-width="2" d="M-2 50h18v16H-2Z"/>
     <path stroke="#947359" d="M0 51H15M1 56H13"/>
     ${i===1||i===2?'':'<path stroke="#ffe2a1" d="M4 9H7M4 41H7"/>'}</g>`).join('')}
    <g @latch>${[26,176].map(x=>`<g transform="translate(${x} -3)">
     <path fill="url(#r1steel)" stroke="#100d09" stroke-width="3" d="M0 0h21v26H0Z"/>
     <path stroke="#e7c698" stroke-width="2" d="M2 2H19M4 8H16M5 20H15"/>
     <path fill="#100e0d" d="M5 10H16V18H5Z"/></g>`).join('')}</g>
    <path stroke="#704411" fill="none" d="M54 19V54H162V19M66 19V54M152 19V54"/>
    <circle cx="111" cy="36" r="16" fill="none" stroke="#271b10" stroke-width="4"/>
    <path stroke="#271b10" stroke-width="5" d="M111 14v17m-19 16 15-9m24 9-15-9"/>
    <path fill="url(#r1wear)" d="M0 0H229V64H0Z"/>
    ${run(11,i=>`<path fill="#261c11" d="M${5+i*21} 11h3v3h-3Z"/>`)}
   </g>
  </g>
  <g @prize><g class="r1-float"><ellipse cx="175" cy="79" rx="91" ry="64" fill="url(#r1halo)" opacity=".88"/><image xlink:href="@art" x="103" y="7" width="144" height="144" style="image-rendering:pixelated"/></g></g>
  </svg>`;
 }
 function scene(d,t=0){
  const state=pose(t);
  template ||= material();
  return template.replace('@art',G.Supply.art(d)).replace(/@(cover|lid|beam|dust|sparks|latch|prize)/g,(_,k)=>
   `data-part="${k}" transform="${state[k][0]}" opacity="${state[k][1]}"`);
 }
 function hide(){
  if(!root||!current)return;
  cancelAnimationFrame(frame);current=null;root.hidden=true;root.replaceChildren();
 }
 function tick(s,terminal){
  const field=s.phase==='terminal'&&terminal.open;
  const offer=field?terminal:s.phase==='armament'&&G.ArmamentRewards.state.pending;
  if(!offer)return hide();
  if(current)return;
  const controller=field?G.WeaponTerminal:G.ArmamentRewards;
  const model=offer.models[0],d=G.PlayableArsenal.get(model);
  const token=current={},full=field&&offer.slots.length===2;
  root.hidden=false;root.setAttribute('data-float','no');
  root.innerHTML=`<article><h2 id="supply-title">Nueva arma · NV 1</h2>${scene(d)}
   <div class="s-actions" aria-live="polite"><button type="button">Omitir</button></div></article>`;
  const box=root.querySelector('.s-actions'),skip=box.firstElementChild;
  const parts=Array.from(root.querySelectorAll('[data-part]'));
  let done=false;
  root.setAttribute('data-full',String(full));
  function button(label,fn,kind=''){
   const b=document.createElement('button');b.type='button';b.textContent=label;b.className=kind;
   b.onclick=()=>{if(current===token&&box.contains(b))fn();};box.append(b);
  }
  function title(text){
   const line=document.createElement('strong');line.textContent=text;
   box.replaceChildren(line);
  }
  function act(fn){
   if(fn())hide();
   else {title('Equipo incompatible');button(field?'Volver':'Descartar',()=>act(field?controller.close:controller.discard));}
  }
  function confirm(slot){
   const old=offer.slots[slot];
   title('¿Retirar '+G.PlayableArsenal.get(old.model).name+' '+G.PlayableArsenal.label(old)+' por '+d.name+' NV 1?');
   button('Volver',choices);
   button('Reemplazar',()=>act(()=>controller.choose(slot,model)),'equip');
   box.querySelector('button').focus();
  }
  function choices(){
   title(d.name+' · NV 1 · '+d.tier+(full?' · Elige qué sustituir':''));
   if(full)offer.slots.forEach((w,i)=>button('Ranura '+(i+1)+' · '+G.PlayableArsenal.get(w.model).name+' '+G.PlayableArsenal.label(w),()=>confirm(i),'equip'));
   else button('Equipar',()=>act(()=>field?controller.choose(1,model):controller.choose(model)),'equip');
   button('Descartar',()=>act(controller.discard));
   if(field)button('Dejar en el mapa',()=>act(controller.close),'later');
   box.querySelector('button').focus({preventScroll:true});
  }
  function paint(t){
   const state=pose(t);
   for(const el of parts){
    const [tr,alpha]=state[el.dataset.part];
    if(el.lastTransform!==tr){el.setAttribute('transform',tr);el.lastTransform=tr;}
    if(el.lastAlpha!==alpha){el.setAttribute('opacity',alpha);el.lastAlpha=alpha;}
   }
  }
  function finish(){
   if(done||current!==token)return;
   done=true;cancelAnimationFrame(frame);paint(1);choices();if(!quiet)root.setAttribute('data-float','yes');
  }
  skip.onclick=finish;
  const start=performance.now();
  function step(now){
   if(done||current!==token)return;
   const t=Math.max(0,(now-start)/850);
   if(t>=1)return finish();
   paint(t);frame=requestAnimationFrame(step);
  }
  G.Audio?.sfx?.('supply');
  const quiet=!!(G.Settings?.get?.('calm')||G.Settings?.fx===0||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  root.setAttribute('data-quiet',String(quiet));
  if(quiet)finish();
  else {skip.focus();frame=requestAnimationFrame(step);}
 }
 function init(){
  if(root)return;
  root=document.getElementById('supply');
  window.addEventListener('keydown',e=>{
   if(G.Game?.state!=='playing')return;
   if(!current){
    if(e.code==='KeyE'&&!e.repeat&&G.WeaponTerminal.state.canOpen)document.getElementById('btn-terminal').click();
    return;
   }
   if(e.key==='Tab'){
    const buttons=Array.from(root.querySelectorAll('button')),i=buttons.indexOf(document.activeElement);
    buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus();
   }else if(e.key==='Escape'){
    if(!e.repeat&&G.WeaponTerminal.state.open&&G.WeaponTerminal.close())hide();
   }else if(e.key==='Enter'||e.key===' '){
    if(!e.repeat&&root.contains(document.activeElement))document.activeElement.click();
   }else return;
   e.preventDefault();e.stopImmediatePropagation();
  },true);
 }
 return {init,tick,hide,scene,pose};
})();

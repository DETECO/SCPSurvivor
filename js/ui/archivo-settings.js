/* Terminal de contención. Editing is local until a single durable commit. */
G.ArchivoSettings = (() => {
  const cats=[
    ['graphics','Gráficos','◈','Ajusta el aspecto y el rendimiento.',[
      ['quality','Partículas','Calidad adaptativa','select',[['auto','Automática'],['high','Alta'],['mid','Media'],['low','Baja']]],
      ['resolution','Resolución de personajes','Se recarga al guardar si cambia','select',[['32','32 × 32'],['16','16 × 16']]],
      ['sticker','Estilo Sticker','Contorno marfil de combatientes','bool'],
      ['gore','Gore','Efectos de desmembramiento','bool'],
      ['fps','Mostrar FPS','Contador de rendimiento','bool'],
      ['dmgNumbers','Mostrar daño','Números de impacto','bool'],
      ['weather','Clima del menú','Tormentas ambientales','bool']]],
    ['sound','Sonido','♪','Preescucha los ajustes sin guardarlos.',[
      ['music','Música','','range'],['sfx','Efectos de juego','','range'],
      ['ambient','Ambiente del menú','','range'],['interface','Botones del menú','','range'],
      ['muted','Silenciar todo','','bool']]],
    ['controls','Controles','✥','Configura el joystick de este dispositivo.',[
      ['stick','Tamaño del joystick','','select',[[.8,'Pequeño'],[1,'Normal'],[1.25,'Grande']]],
      ['stickAlpha','Visibilidad','','select',[[.4,'40 %'],[.7,'70 %'],[1,'100 %']]]]],
    ['access','Accesibilidad','◉','Reduce estímulos sin perder información.',[
      ['calm','Reducir sacudidas','Combate y destellos','bool'],
      ['reduce','Reducir movimiento','Animaciones y destellos del menú','bool']]]
  ];
  let root,panel,session,category=0,status,save,cancel,tablist,content,preview,heading,detail,canvas,joystick,dialog,leave;
  let resolutionSelector,previewKey='',source,mask,shell,exitButton;
  let pauseContext=null;
  const node=(tag,cls,txt)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;};
  function button(text,cls,fn){const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;}
  function restorePreview(){
    const values=G.Preferences.snapshot();
    G.Audio?.previewPreferences?.(values);G.ArchivoLive?.preview?.(values);
  }
  function syncAudio(){
    const values=session.draft;
    G.Audio?.previewPreferences?.(values);
    // Only audio controls are live previews; weather/motion are not changed until Save.
    G.ArchivoLive?.preview?.({...G.Preferences.snapshot(),ambient:values.ambient,interface:values.interface});
  }
  function setStatus(message){
    if(!session)return;
    status.textContent=message||(session.dirty?'Cambios pendientes · sin guardar':'Sin cambios pendientes');
    status.classList.toggle('pending',session.dirty);
    save.disabled=cancel.disabled=!session.dirty;
  }
  function picture(values){
    const key=String(values.sticker);
    if(previewKey===key)return;
    previewKey=key;const ctx=canvas.getContext('2d'),s=source.getContext('2d'),m=mask.getContext('2d');
    if(!ctx||!s||!m)return;
    s.clearRect(0,0,48,48);
    G.OperadoresUmbral?.preview?.(s,'guardia',1,0,false);
    ctx.clearRect(0,0,56,56);ctx.imageSmoothingEnabled=false;
    if(values.sticker){
      m.clearRect(0,0,48,48);m.drawImage(source,0,0);m.globalCompositeOperation='source-in';m.fillStyle='#fff0cf';m.fillRect(0,0,48,48);m.globalCompositeOperation='source-over';
      for(const [x,y] of [[-1,0],[1,0],[0,-1],[0,1]])ctx.drawImage(mask,4+x,4+y);
    }
    ctx.drawImage(source,4,4);
  }
  function refresh(){
    const v=session.draft;picture(v);
    canvas.hidden=category===2;joystick.hidden=category!==2;
    joystick.style.setProperty('--joy-size',v.stick);joystick.style.opacity=v.stickAlpha;
    heading.textContent=category===2?'Vista previa · joystick':category===1?'Mezcla de audio':category===3?'Accesibilidad':'Vista previa · '+(v.sticker?'Sticker':'Bastión');
    detail.textContent=category===2?'Tamaño '+Math.round(v.stick*100)+'% · visibilidad '+Math.round(v.stickAlpha*100)+'%':
      category===1?(v.muted?'Silencio activado':'Música '+Math.round(v.music*100)+'% · efectos '+Math.round(v.sfx*100)+'%'):
      category===3?(v.calm||v.reduce?'Movimiento reducido seleccionado':'Movimiento normal'):
      'Partículas '+cats[0][4][0][4].find(a=>a[0]===v.quality)[1].toLowerCase()+' · muestra Bastión 32×32';
  }
  function makeRow([k,title,help,kind,opts]){
    const row=node('div','f1-setting');const label=node('label','',title);
    label.htmlFor='f1-'+k;if(help)label.append(node('small','',pauseContext&&k==='resolution'?'Disponible desde el menú principal (requiere recarga).':help));
    const el=node(kind==='select'?'select':'input');el.id='f1-'+k;el.name=k;
    const val=session.draft[k];let output;
    if(pauseContext&&k==='resolution')el.disabled=true;
    if(kind==='select'){for(const [v,t] of opts){const opt=node('option','',t);opt.value=String(v);el.append(opt);}el.value=String(val);}
    else if(kind==='bool'){el.type='checkbox';el.checked=val;}
    else{el.type='range';el.min='0';el.max='100';el.step='1';el.value=Math.round(val*100);output=node('output','',''+el.value+'%');output.htmlFor=el.id;}
    const input=()=>{
      if(pauseContext&&k==='resolution')return;
      session.set(k,kind==='bool'?el.checked:kind==='range'?Number(el.value)/100:opts.find(a=>String(a[0])===el.value)?.[0]);
      if(output)output.value=el.value+'%';
      if(category===1)syncAudio();setStatus();refresh();
    };
    el.addEventListener(kind==='range'?'input':'change',input);
    row.append(label);
    if(output){const wrap=node('div','f1-range');wrap.append(el,output);row.append(wrap);}else row.append(el);
    return row;
  }
  function render(){
    if(!session)return;
    const [id,title,_,sub,fields]=cats[category];
    for(const [i,b] of Array.from(tablist.children).entries()){b.setAttribute('aria-selected',String(i===category));b.tabIndex=i===category?0:-1;}
    content.id='f1-tabpanel';content.setAttribute('aria-labelledby','f1-tab-'+id);
    content.replaceChildren(node('h3','',title),node('p','f1-sub',sub),...fields.map(makeRow));
    if(category===1)content.append(button('Probar sonido','f1-test',()=>{syncAudio();G.Audio?.sfx?.('coin');G.Audio?.archiveCue?.('click');}));
    content.scrollTop=0;setStatus();refresh();
  }
  function open(){
    if(!panel)return;
    const actual=G.TrialVisuals?.mode;
    session=G.Preferences.edit(['16','32'].includes(actual)?{resolution:actual}:{});
    category=0;previewKey='';render();
  }
  function abandon(){
    if(!session)return;
    session=null;restorePreview();leave=null;
    if(dialog?.open)dialog.close();
  }
  function canLeave(next){
    if(!session?.dirty){abandon();return true;}
    if(!dialog.open){leave=next;dialog.showModal();}
    return false;
  }
  function persist(){
    if(!session?.dirty)return;
    if(pauseContext)session.set('resolution',session.saved.resolution);
    const changeResolution=session.draft.resolution!==session.saved.resolution;
    if(!session.save()){setStatus('No se pudo guardar. Comprueba el almacenamiento e inténtalo de nuevo.');return;}
    restorePreview();setStatus('Guardado en este dispositivo');
    if(changeResolution){
      if(resolutionSelector)resolutionSelector.value=session.draft.resolution;
      const url=new URL(window.location.href);url.searchParams.set('graficos',session.draft.resolution);
      window.location.assign(url.href);
    }
  }
  function init(host){
    root=host;panel=root.querySelector('.operations-settings-display');
    if(!panel||panel.querySelector('.f1-terminal'))return;
    resolutionSelector=panel.querySelector('#character-resolution');
    const oldGraphics=panel.querySelector('#character-graphics');
    if(oldGraphics)oldGraphics.hidden=true;
    shell=node('div','f1-terminal');
    const header=node('header','f1-header');
    const title=node('div','f1-title');const logo=node('img');logo.src='assets/brand/apple-touch-icon-ambar.png';logo.alt='';
    const words=node('div');words.append(node('small','','ARCHIVO CLASIFICADO'),node('h2','','Terminal de contención'));words.lastChild.id='f1-terminal-title';
    exitButton=button('Salir','f1-exit',()=>pauseContext?requestPauseExit():G.OperationsMenu.showScreen('home'));
    title.append(logo,words,exitButton);
    status=node('output','f1-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');header.append(title,status);
    tablist=node('div','f1-tabs');tablist.setAttribute('role','tablist');tablist.setAttribute('aria-label','Categorías de ajustes');
    cats.forEach(([id,label,icon],i)=>{
      const b=button('','',()=>{category=i;render();});b.id='f1-tab-'+id;b.setAttribute('role','tab');b.setAttribute('aria-controls','f1-tabpanel');
      const glyph=node('span','f1-glyph',icon);glyph.setAttribute('aria-hidden','true');b.append(glyph,node('span','',label));tablist.append(b);
    });
    tablist.addEventListener('keydown',e=>{
      const n=cats.length;let i=category;
      if(e.key==='ArrowRight'||e.key==='ArrowLeft')i=(i+(e.key==='ArrowRight'?1:-1)+n)%n;else if(e.key==='Home')i=0;else if(e.key==='End')i=n-1;else return;
      e.preventDefault();category=i;render();tablist.children[i].focus();
    });
    const body=node('div','f1-scroll');content=node('div','f1-fields');content.setAttribute('role','tabpanel');
    preview=node('aside','f1-preview');preview.setAttribute('aria-label','Vista previa');
    canvas=node('canvas');canvas.width=canvas.height=56;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Muestra del Guardia Bastión con casco y bufanda');
    source=node('canvas');source.width=source.height=48;mask=node('canvas');mask.width=mask.height=48;
    joystick=node('div','f1-joy');joystick.setAttribute('aria-hidden','true');joystick.append(node('i'));
    const caption=node('div');heading=node('strong');detail=node('p');caption.append(heading,detail,node('small','','Previsualización local · no es una medición de FPS.'));
    preview.append(canvas,joystick,caption);body.append(preview,content);
    const footer=node('footer','f1-footer'),actions=node('div','f1-actions');
    save=button('Guardar cambios','f1-primary',persist);
    cancel=button('Cancelar','',()=>{session.cancel();restorePreview();render();setStatus('Cambios descartados');});
    actions.append(button('Restablecer','',()=>{session.reset();if(pauseContext)session.set('resolution',session.saved.resolution);syncAudio();render();setStatus(session.dirty?'Valores iniciales preparados · guarda para confirmar':'Ya estás en valores iniciales');}),cancel,save);
    footer.append(actions,node('small','','Preferencias de este dispositivo · sin afectar a tu progreso'));
    dialog=node('dialog','f1-dialog');dialog.setAttribute('aria-labelledby','f1-dialog-title');
    const dh=node('h3','','Cambios sin guardar');dh.id='f1-dialog-title';
    const da=node('div','f1-actions');da.append(button('Seguir editando','',()=>{leave=null;dialog.close();}),button('Descartar y salir','f1-primary',()=>{const next=leave;abandon();next?.();}));
    dialog.append(dh,node('p','','¿Quieres salir descartando las modificaciones?'),da);
    dialog.addEventListener('cancel',()=>{leave=null;});
    dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
    shell.append(header,tablist,body,footer,dialog);panel.append(shell);
    panel.closest('[data-screen=settings]').setAttribute('aria-labelledby','f1-terminal-title');
    window.addEventListener('beforeunload',e=>{if(session?.dirty){e.preventDefault();e.returnValue='';}});
  }
  // Move the one existing Terminal, rather than creating duplicate IDs or stores.
  function openPause(){
    if(pauseContext||G.Game?.state!=='paused')return false;
    const host=document.getElementById('f1-pause-host'),menu=document.getElementById('technical-pause');
    const target=host?.querySelector('.operations-settings-display'),previous=menu?.querySelector('.panel');
    if(!target||!previous)return false;
    if(!shell)init(host);
    if(!shell)return false;
    abandon();
    pauseContext={host,previous,returnPanel:panel};
    target.append(shell);previous.hidden=true;host.hidden=false;
    menu.setAttribute('aria-label','Ajustes de expedición');
    exitButton.setAttribute('aria-label','Volver a pausa');
    open();exitButton.focus();return true;
  }
  function closePause(restoreFocus=true){
    if(!pauseContext)return;
    const ctx=pauseContext;
    abandon();pauseContext=null;
    ctx.returnPanel.append(shell);ctx.host.hidden=true;ctx.previous.hidden=false;
    document.getElementById('technical-pause')?.setAttribute('aria-label','Pausa');
    exitButton.setAttribute('aria-label','Salir');
    if(restoreFocus)document.getElementById('btn-technical-settings')?.focus();
  }
  function requestPauseExit(){
    if(!pauseContext)return false;
    if(canLeave(()=>closePause()))closePause();
    return true;
  }
  function pauseState(value){if(value!=='paused'&&pauseContext)closePause(false);}
  return {init,open,canLeave,abandon,openPause,requestPauseExit,pauseState};
})();

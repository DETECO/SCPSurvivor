'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const run=(name,ctx)=>vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8'),ctx);
const plain=x=>JSON.parse(JSON.stringify(x));
function fixture(data={},mobile=true){
 const writes=[],G={U:{clamp:(x,a,b)=>Math.max(a,Math.min(b,x))}},storage={fail:false,getItem:k=>data[k]??null,setItem(k,v){if(this.fail)throw new Error('quota');writes.push(k);data[k]=v;}};
 const context={G,localStorage:storage,matchMedia:()=>({matches:mobile}),window:{},addEventListener(){},setInterval(){return 1}};
 run('core/preferences',context);run('core/settings',context);run('core/audio',context);
 return {G,context,storage,writes,data};
}
test('migration: all three former keys and resolution survive, progress untouched and no automatic write',()=>{
 const f=fixture({'scp-survivor.settings':JSON.stringify({quality:'high',gore:true,stick:1.25,stickAlpha:.4}),
 'scp-survivor.audio':JSON.stringify({music:.17,sfx:.3,muted:true}),'scp-survivor.archivo.v1':JSON.stringify({ambient:.2,interface:.4,weather:false,reduce:true}),'scp.graphics':'16',progress:'keep'});
 const v=f.G.Preferences.snapshot();
 assert.equal(v.resolution,'16');assert.equal(v.weather,false);assert.equal(v.reduce,true);assert.equal(v.ambient,.2);assert.equal(v.interface,.4);assert.equal(f.G.Settings.get('gore'),true);assert.equal(f.G.Settings.get('stick'),1.25);assert.equal(f.G.Settings.get('stickAlpha'),.4);assert.equal(f.G.Audio.settings.music,.17);assert.equal(f.G.Audio.settings.sfx,.3);assert.equal(f.G.Audio.settings.muted,true);assert.equal(v.quality,'high');assert.equal(f.writes.length,0);assert.equal(f.data.progress,'keep');
});
test('single write commits all changed categories, reload preserves, previous keys retained',()=>{
 const f=fixture({'scp.graphics':'16',progress:'keep'}),s=f.G.Preferences.edit();
 s.set('quality','low');s.set('music',.1);s.set('stick',.8);s.set('calm',true);s.set('resolution','32');
 assert.equal(f.G.Settings.fx,1);assert.equal(s.dirty,true);assert.equal(f.writes.length,0);
 assert.equal(s.save(),true);assert.equal(f.writes.length,1);assert.equal(s.dirty,false);assert.equal(f.G.Settings.fx,0);assert.equal(f.G.Audio.settings.music,.1);assert.equal(f.G.Settings.get('calm'),true);
 const next=fixture(f.data);assert.equal(next.G.Preferences.snapshot().resolution,'32');assert.equal(next.G.Preferences.snapshot().stick,.8);assert.equal(next.G.Audio.settings.music,.1);assert.equal(f.data['scp.graphics'],'16');assert.equal(f.data.progress,'keep');
});
test('cancel and restore defaults are reversible until saved; no rerender persistence',()=>{
 const f=fixture({'scp-survivor.settings':'{"gore":true,"quality":"high"}'}),s=f.G.Preferences.edit();
 s.reset();assert.equal(s.draft.gore,false);assert.equal(f.G.Settings.get('gore'),true);s.cancel();assert.equal(s.draft.gore,true);assert.equal(s.dirty,false);assert.equal(f.writes.length,0);
 s.reset();assert.equal(s.save(),true);assert.equal(f.G.Settings.get('gore'),false);assert.equal(f.G.Settings.get('quality'),'auto');assert.equal(f.writes.length,1);
});
test('failed storage write cannot partially apply graphics, audio or baseline; retry succeeds',()=>{
 const f=fixture(),s=f.G.Preferences.edit();s.set('quality','low');s.set('music',.2);f.storage.fail=true;
 assert.equal(s.save(),false);assert.equal(s.dirty,true);assert.equal(f.G.Settings.get('quality'),'auto');assert.equal(f.G.Audio.settings.music,.55);assert.equal(f.writes.length,0);
 f.storage.fail=false;assert.equal(s.save(),true);assert.equal(f.G.Audio.settings.music,.2);
});
test('malformed legacy data is validated, defaults retained, new store takes priority',()=>{
 const f=fixture({'scp-survivor.settings':'{"quality":"bad","gore":"yes","stick":5}','scp-survivor.audio':'{"music":100,"sfx":"x"}','scp-survivor.archivo.v1':'bad','scp.graphics':'weird'});
 assert.equal(f.G.Preferences.snapshot().quality,'auto');assert.equal(f.G.Settings.get('gore'),false);assert.equal(f.G.Settings.get('stick'),1);assert.equal(f.G.Audio.settings.music,1);assert.equal(f.G.Audio.settings.sfx,.7);assert.equal(f.G.Preferences.snapshot().resolution,'32');
 f.G.Settings.set('fps',true);f.G.Audio.setVolume('sfx',.44);f.G.Audio.toggleMute();assert.equal(f.writes.length,3);
 const n=fixture(f.data);assert.equal(n.G.Settings.get('fps'),true);assert.equal(n.G.Audio.settings.muted,true);assert.equal(n.G.Audio.settings.sfx,.44);
});
test('audio preview does not persist, cancels back to authoritative values',()=>{
 const f=fixture();f.G.Audio.previewPreferences({music:.11,sfx:.22,muted:true});assert.equal(f.G.Audio.settings.music,.11);assert.equal(f.G.Audio.settings.muted,true);assert.equal(f.writes.length,0);
 f.G.Audio.previewPreferences(f.G.Preferences.snapshot());assert.equal(f.G.Audio.settings.music,.55);assert.equal(f.G.Audio.settings.muted,false);
});
test('explicit mode overrides edit baseline without silently changing stored resolution',()=>{
 const f=fixture({'scp.graphics':'32'}),s=f.G.Preferences.edit({resolution:'16'});
 assert.equal(s.dirty,false);s.set('fps',true);assert.equal(s.save(),true);assert.equal(f.G.Preferences.snapshot().resolution,'32');
 assert.equal(s.draft.resolution,'16');s.set('resolution','32');assert.equal(s.dirty,true);assert.equal(s.save(),true);
});
test('untouched save does not write; updates in legacy UI share authoritative store',()=>{
 const f=fixture(),s=f.G.Preferences.edit();assert.equal(s.save(),true);assert.equal(f.writes.length,0);
 f.G.Audio.setVolume('music',.25);s.set('fps',true);s.save();assert.equal(f.G.Audio.settings.music,.25);
});
function uiFixture(){
 const f=fixture(),all=[],navigations=[];
 class Node {
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.listeners={};this.style={setProperty(){}};this.classList={toggle(){}};this.textContent='';this.value='';this.disabled=false;this.hidden=false;all.push(this);}
  append(...kids){for(const kid of kids){if(kid.parent)kid.parent.children=kid.parent.children.filter(x=>x!==kid);kid.parent=this;this.children.push(kid);}}
  replaceChildren(...kids){this.children=kids;}
  get lastChild(){return this.children.at(-1);}
  setAttribute(k,v){this.attributes[k]=v;}
  addEventListener(k,fn){this.listeners[k]=fn;}
  closest(){return this;}
  querySelector(sel){const match=n=>sel[0]==='#'?n.id===sel.slice(1):n.className===sel.slice(1);return this.children.find(match)||this.children.map(c=>c.querySelector(sel)).find(Boolean)||null;}
  getContext(){return {clearRect(){},drawImage(){},fillRect(){}};}
  focus(){}
  showModal(){this.open=true;}
  close(){this.open=false;}
  fire(event){this.listeners[event]?.({target:this});}
  click(){if(!this.disabled)this.onclick?.();}
 }
 const root=new Node('section'),panel=new Node('div');panel.className='operations-settings-display';root.append(panel);
 const paused=new Node('section'),pausePanel=new Node('div'),mount=new Node('div'),pauseTarget=new Node('div'),pauseButton=new Node('button');
 pausePanel.className='panel';pauseTarget.className='operations-settings-display';mount.hidden=true;
 paused.append(pausePanel,mount);mount.append(pauseTarget);
 const ids={'technical-pause':paused,'f1-pause-host':mount,'btn-technical-settings':pauseButton};
 f.context.document={createElement:t=>new Node(t),getElementById:id=>ids[id]};
 f.G.Game={state:'paused'};
 f.context.URL=URL;f.context.window={location:{href:'https://example.invalid/?prueba=combate-v2',assign:u=>navigations.push(u)},addEventListener(){}};
 f.G.TrialVisuals={mode:'32'};
 f.G.ArchivoLive={preview(){}};
 f.G.OperationsMenu={showScreen(){}};
 run('ui/archivo-settings',f.context);f.G.ArchivoSettings.init(root);f.G.ArchivoSettings.open();
 const find=sel=>root.querySelector(sel),btn=text=>{function walk(n){return n.tagName==='BUTTON'&&n.textContent===text?n:n.children.map(walk).find(Boolean)}return walk(root);};
 return {...f,root,find,btn,navigations,paused,pausePanel,mount,pauseTarget,pauseButton,dialog:find('.f1-dialog')};
}
test('terminal UI: dirty exit warning, stay/escape, discard, save and restoration on reopen',()=>{
 const f=uiFixture(),ui=f.G.ArchivoSettings;let exited=0;
 const sticker=f.find('#f1-sticker');sticker.checked=true;sticker.fire('change');
 assert.equal(f.G.Settings.get('sticker'),false);assert.equal(f.btn('Guardar cambios').disabled,false);
 assert.equal(ui.canLeave(()=>exited++),false);assert.equal(f.dialog.open,true);
 f.btn('Seguir editando').click();assert.equal(f.dialog.open,false);assert.equal(exited,0);
 assert.equal(ui.canLeave(()=>exited++),false);f.btn('Descartar y salir').click();assert.equal(exited,1);assert.equal(f.writes.length,0);
 ui.open();assert.equal(f.find('#f1-sticker').checked,false);
 f.find('#f1-sticker').checked=true;f.find('#f1-sticker').fire('change');f.btn('Guardar cambios').click();
 assert.equal(f.G.Settings.get('sticker'),true);assert.equal(f.writes.length,1);assert.equal(ui.canLeave(()=>exited++),true);
 ui.open();assert.equal(f.find('#f1-sticker').checked,true);
 f.btn('Restablecer').click();assert.equal(f.find('#f1-sticker').checked,false);assert.equal(f.G.Settings.get('sticker'),true);f.btn('Cancelar').click();assert.equal(f.find('#f1-sticker').checked,true);
});
test('terminal UI: audio is previewed and canceled, resolution reload cannot precede successful write',()=>{
 const f=uiFixture();f.find('#f1-tab-sound').click();const music=f.find('#f1-music');music.value=11;music.fire('input');
 assert.equal(f.G.Audio.settings.music,.11);assert.equal(f.writes.length,0);f.btn('Cancelar').click();assert.equal(f.G.Audio.settings.music,.55);
 f.find('#f1-tab-graphics').click();const resolution=f.find('#f1-resolution');resolution.value='16';resolution.fire('change');assert.equal(f.navigations.length,0);
 f.storage.fail=true;f.btn('Guardar cambios').click();assert.equal(f.navigations.length,0);assert.match(f.find('.f1-status').textContent,/No se pudo guardar/);
 f.storage.fail=false;f.btn('Guardar cambios').click();assert.equal(f.navigations.length,1);assert.match(f.navigations[0],/graficos=16/);assert.equal(f.G.Preferences.snapshot().resolution,'16');
});

test('pause uses same Terminal, no reload, shared values and explicit return without resume',()=>{
 const f=uiFixture(),ui=f.G.ArchivoSettings,shell=f.find('.f1-terminal');
 f.G.TrialVisuals.mode='16';
 assert.equal(ui.openPause(),true);assert.equal(f.pauseTarget.querySelector('.f1-terminal'),shell);
 assert.equal(f.find('.f1-terminal'),null);assert.equal(f.pausePanel.hidden,true);assert.equal(f.mount.hidden,false);
 const resolution=f.pauseTarget.querySelector('#f1-resolution');assert.equal(resolution.disabled,true);
 resolution.value='32';resolution.fire('change');
 const findText=(n,t)=>n.tagName==='BUTTON'&&n.textContent===t?n:n.children.map(c=>findText(c,t)).find(Boolean);
 findText(shell,'Restablecer').click();
 assert.equal(f.pauseTarget.querySelector('#f1-resolution').value,'16');
 const sticker=f.pauseTarget.querySelector('#f1-sticker');sticker.checked=true;sticker.fire('change');
 findText(shell,'Guardar cambios').click();assert.equal(f.G.Settings.get('sticker'),true);assert.equal(f.navigations.length,0);
 assert.equal(ui.requestPauseExit(),true);assert.equal(f.G.Game.state,'paused');assert.equal(f.mount.hidden,true);assert.equal(f.pausePanel.hidden,false);
 assert.equal(f.find('.f1-terminal'),shell);ui.open();assert.equal(f.find('#f1-sticker').checked,true);
});
test('pause dirty exit confirms, forced state change abandons audio preview and restores shell',()=>{
 const f=uiFixture(),ui=f.G.ArchivoSettings,shell=f.find('.f1-terminal');
 assert.equal(ui.openPause(),true);f.pauseTarget.querySelector('#f1-tab-sound').click();
 const music=f.pauseTarget.querySelector('#f1-music');music.value=5;music.fire('input');assert.equal(f.G.Audio.settings.music,.05);
 assert.equal(ui.requestPauseExit(),true);assert.equal(f.dialog.open,true);assert.equal(f.mount.hidden,false);assert.equal(f.G.Game.state,'paused');
 ui.pauseState('playing');assert.equal(f.dialog.open,false);assert.equal(f.G.Audio.settings.music,.55);assert.equal(f.writes.length,0);
 assert.equal(f.find('.f1-terminal'),shell);assert.equal(f.mount.hidden,true);
 f.G.Game.state='playing';assert.equal(ui.openPause(),false);
});

const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync(require.resolve('../js/ui/archivo-live.js'),'utf8');
function setup(store){
 const inputs={},observers=[],sounds=[],mixes=[],rain=[];
 const scene={querySelector:()=>node(),closest:()=>null,append(){},classList:{toggle(_,value){scene.quiet=value;}}};
 function node(){return {dataset:{},append(...children){for(const el of children)if(el?.dataset?.setting)inputs[el.dataset.setting]=el;},getContext:()=>({clearRect(){}})};}
 const root={querySelector:s=>s==='.archivo-scene'?scene:node(),closest:()=>null,addEventListener(){}};
 const ready={hidden:false};
 const G={Audio:{settings:{music:.55,sfx:.7,muted:false},track:'village',music:k=>sounds.push(k),archiveMix:(...v)=>mixes.push(v),archiveRain:v=>rain.push(v),archiveCue(){},toggleMute(){this.settings.muted=!this.settings.muted;}}};
 const doc={hidden:false,createElement:node,querySelector:()=>null,addEventListener(){},getElementById:()=>null};
 vm.runInNewContext(code,{G,document:doc,window:{matchMedia:()=>({matches:false})},Image:class{},MutationObserver:class{constructor(fn){observers.push(fn);}observe(){}},queueMicrotask:f=>f(),requestAnimationFrame:()=>1,cancelAnimationFrame(){},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v}});
 G.ArchivoLive.init(root,ready);
 return {inputs,ready,scene,G,refresh:observers[0],sounds,mixes,rain};
}
test('menu options survive reinitialization and leave unrelated progress intact',()=>{
 const store={progress:'kept'},a=setup(store);
 a.inputs.ambient.value='65';a.inputs.ambient.oninput();
 a.inputs.reduce.checked=true;a.inputs.reduce.oninput();
 a.inputs.weather.checked=false;a.inputs.weather.oninput();
 const b=setup(store);
 assert.equal(b.inputs.ambient.value,65);assert.equal(b.scene.quiet,true);
 assert.equal(b.inputs.weather.checked,false);assert.equal(store.progress,'kept');
});
test('leaving the menu stops rain and music, silences both menu buses and preserves combat tracks',()=>{
 const a=setup({});a.ready.hidden=true;a.refresh();
 assert.deepEqual(a.mixes.at(-1),[0,0]);assert.equal(a.rain.at(-1),0);assert.deepEqual(a.sounds,[null]);
 a.G.Audio.track='boss';a.refresh();assert.equal(a.sounds.length,1);
 a.inputs.muted.checked=true;a.inputs.muted.oninput();assert.equal(a.G.Audio.settings.muted,true);
});

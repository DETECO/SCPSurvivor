const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync(require.resolve('../js/ui/archivo-live.js'),'utf8');
function setup(store){
 const inputs={},observers=[],sounds=[],mixes=[],rain=[],poses=[];let nextFrame;
 const scene={dataset:{},querySelector:()=>node(),closest:()=>null,append(){},classList:{toggle(_,value){scene.quiet=value;}}};
 function node(){return {dataset:{},classList:{add(){}},append(...children){for(const el of children)if(el?.dataset?.setting)inputs[el.dataset.setting]=el;},getContext:()=>({clearRect(){}})};}
 const root={dataset:{operator:'guard'},querySelector:s=>s==='.archivo-scene'?scene:node(),closest:()=>null,addEventListener(){}};
 const ready={hidden:false};
 const G={ArchivoOperator:{W:216,H:285,create:()=>((ctx,role,action,t,time,light,style)=>{poses.push([role,action,style]);return {lit:true};})},Audio:{settings:{music:.55,sfx:.7,muted:false},track:'village',music:k=>sounds.push(k),archiveMix:(...v)=>mixes.push(v),archiveRain:v=>rain.push(v),archiveCue(){},toggleMute(){this.settings.muted=!this.settings.muted;}}};
 const doc={hidden:false,createElement:node,querySelector:()=>null,addEventListener(){},getElementById:()=>null};
 const ctx={G,document:doc,window:{matchMedia:()=>({matches:false})},Image:class{},MutationObserver:class{constructor(fn){observers.push(fn);}observe(){}},queueMicrotask:f=>f(),requestAnimationFrame:f=>{nextFrame=f;return 1;},cancelAnimationFrame(){nextFrame=null;},performance:{now:()=>0},matchMedia:()=>({matches:false}),localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../js/core/preferences.js'),'utf8'),ctx);
 vm.runInNewContext(fs.readFileSync(require.resolve('../js/core/settings.js'),'utf8'),ctx);
 vm.runInNewContext(code,ctx);
 G.ArchivoLive.init(root,ready,true);
 return {inputs,ready,scene,G,refresh:observers[0],sounds,mixes,rain,poses,root,advance(now){const f=nextFrame;nextFrame=null;f?.(now);}};
}
test('menu preferences restore from the authoritative store and live sound can preview without writing',()=>{
 const store={progress:'kept','scp-survivor.archivo.v1':JSON.stringify({ambient:.65,weather:false,reduce:true})},a=setup(store);
 assert.equal(a.scene.quiet,true);assert.deepEqual(a.mixes.at(-1),[.65,.6]);
 a.G.ArchivoLive.preview({ambient:.3,interface:.4,weather:false,reduce:true});
 assert.deepEqual(a.mixes.at(-1),[.3,.4]);assert.equal(store.progress,'kept');
 assert.equal(JSON.parse(store['scp-survivor.archivo.v1']).ambient,.65);assert.equal(store['scp-survivor.preferences.v1'],undefined); a.G.Preferences.commit({ambient:.9,weather:true,reduce:false});assert.equal(a.scene.quiet,false);assert.deepEqual(a.mixes.at(-1),[.9,.6]);
});
test('leaving the menu stops rain and music, silences both menu buses and preserves combat tracks',()=>{
 const a=setup({});a.ready.hidden=true;a.refresh();
 assert.deepEqual(a.mixes.at(-1),[0,0]);assert.equal(a.rain.at(-1),0);assert.deepEqual(a.sounds,[null]);
 a.G.Audio.track='boss';a.refresh();assert.equal(a.sounds.length,1);
});

test('F1B actual live controller passes committed Sticker into rig, reduced motion and resumed animation',()=>{
 const a=setup({'scp-survivor.archivo.v1':JSON.stringify({reduce:true})});
 assert.equal(a.poses.at(-1)[2],false);
 a.G.Preferences.commit({sticker:true});assert.equal(a.poses.at(-1)[2],true);
 a.G.Preferences.commit({reduce:false});a.advance(100);assert.equal(a.poses.at(-1)[2],true);
 a.root.dataset.operator='medic';a.advance(150);assert.deepEqual(a.poses.at(-1),['medic','',true]);
 a.G.Preferences.commit({sticker:false});a.advance(200);assert.equal(a.poses.at(-1)[2],false);
});

'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const nodes=[],store=new Map();
let reduced=false;
function node(tag){const n={tag,selectedIndex:0,style:{},append(){},add(){},querySelector(){return null},getContext(){return Object.assign(context(),{canvas:n})}};nodes.push(n);return n}
function context(){return {calls:[],save(){},restore(){},translate(...a){this.calls.push(['T',...a])},rotate(){},clearRect(){},fillRect(){this.calls.push(['drop'])},beginPath(){},ellipse(){},fill(){},drawImage(...a){this.calls.push(['draw',a.length])}}}
function load(){
 const G={MapTrial:{expanded:true}},env=vm.createContext({G,matchMedia:()=>({get matches(){return reduced}}),Option:class{},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},document:{createElement:node}});
 for(const name of ['core/preferences','core/settings','ui/estilo-combate'])vm.runInContext(fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8'),env);
 return G;
}
const G=load(),S=G.Settings,P=G.CombatStyle,pl={x:0,y:0};
assert.equal(S.get('sticker'),false);assert.equal(S.get('gore'),false);
const edit=G.Preferences.edit();
for(const key of ['sticker','gore']){
 edit.set(key,true);assert.equal(load().Settings.get(key),false);
}
assert.equal(edit.save(),true);
for(const key of ['sticker','gore'])assert.equal(load().Settings.get(key),true);
console.log('PASS settings: default off, transactional storage and independent values');
const actor={x:123,y:215,hp:1,r:12},paint=(human=false,h=56)=>{
 const c=context(),painted=P.paint(c,actor,ctx=>ctx.fillRect(1,1,10,8),h,human);
 return {c,painted,n:c.calls.filter(a=>a[0]==='draw').length}
};
P.tick(.1,pl);const before=JSON.stringify(actor);
for(const h of [26,40,56,68,128,160])assert.equal(paint(false,h).n,5);
assert.equal(paint(true).n,5);assert.equal(JSON.stringify(actor),before);
S.set('sticker',false);assert.equal(paint(true).n,1);assert(!paint().painted);
console.log('PASS sticker draws four edges + one body, toggles without touching actor');
actor.dead=true;actor.hp=0;const end=JSON.stringify(actor);
for(const human of [true,false]){
 const first=paint(human);assert.equal(first.n,6);assert(first.c.calls.some(a=>a[0]==='drop'));
 P.tick(0,pl);assert.deepEqual(paint(human).c.calls,first.c.calls);
 P.tick(.18,pl);assert.notDeepEqual(paint(human).c.calls,first.c.calls);
}
assert.equal(JSON.stringify(actor),end);
console.log('PASS six visual pieces after death, frozen clock, both actor families, unchanged HP/radius');
P.tick(.01,pl);S.set('quality','low');P.tick(.01,pl);
for(let i=0;i<3;i++)assert(paint().c.calls.some(a=>a[0]==='drop'));
assert(!paint().c.calls.some(a=>a[0]==='drop'));
P.tick(.01,pl);reduced=true;assert(!paint().c.calls.some(a=>a[0]==='drop'));reduced=false;S.set('calm',true);assert(!paint().c.calls.some(a=>a[0]==='drop'));
S.set('gore',false);assert(!paint(true).painted);assert(!paint().painted);
console.log('PASS particle cap, calm, reduced motion and gore off');
S.set('gore',true);S.set('sticker',true);const reset=G.Preferences.edit();reset.reset();assert.equal(reset.save(),true);assert(!load().Settings.get('gore'));assert(!load().Settings.get('sticker'));
console.log('PASS reset restores default preferences');

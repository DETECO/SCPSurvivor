// DOM and canvas adapters only. Rectangles are fixtures, not browser layout.
'use strict';
const assert=require('node:assert/strict'),nodes=new Map(),noop=()=>{};
const id='hambriento_resguardo',pixels=Buffer.alloc(16*16*4);
const ctx={fillRect(x,y,w,h){assert.equal(w*h,1);pixels.writeUInt32BE(parseInt(this.fillStyle.slice(1)+'ff',16),4*(16*y+x))}};
class Element{
 constructor(tag){this.tag=tag;this.style={};this.classList={add:noop};this.children=[];this.dataset={};this.textContent=''}
 set id(k){nodes.set(k,this)}
 setAttribute(k,v){this[k]=v}
 toggleAttribute(){}
 getContext(){return ctx}
 replaceChildren(...a){this.children=a}
 append(...a){this.children.push(...a)}
 focus(){}
 contains(n){return this===n||this.children.some(c=>c.contains(n))}
 querySelectorAll(t){return this.children.flatMap(c=>c.tag===t?[c]:c.querySelectorAll(t))}
 querySelector(t){return this.querySelectorAll(t)[0]}
 getClientRects(){return this.rect?[this.rect]:[]}
 getBoundingClientRect(){return this.rect}
}
const el=k=>{if(!nodes.has(k))new Element('div').id=k;return nodes.get(k)};
global.Image=class {set src(p){assert(require('node:fs').existsSync(p))}};
global.document={getElementById:el,createElement:t=>new Element(t),createElementNS:(ns,t)=>new Element(t),body:new Element('body')};
const player={hp:100,maxHp:100,xpNext:62,xp:1,level:1,fieldMode:true};
const G=global.G={Game:{player,state:'playing'},MapTrial:{enabled:true,expanded:true,infinite:true},Touch:{},World:{},RiftPowerAssets:[]};
for(const f of ['data/rift-power-tuning','systems/infinite-progression','systems/rift-powers','ui/hungry'])require('../js/'+f);
require('../js/ui/corner-hud');
const A=G.RiftPowers,C=G.CornerHUD,host=el('hungry-prize');
C.init();
const tick=()=>C.tick(player,{phase:'combat',sector:2},{currentability:{kind:'sprint'}});
let claims=0;
G.Hungry={resolve(token,action,replaceId){
 const ok=action==='reject'?A.reject():A.choose(token.card.id,player,{replaceId}).accepted;
 if(ok)claims++;return ok;
}};
function take(key,text){
 const token={card:A.supplyPower(key)};
 G.HungryArt.reward(token);G.HungryArt.reward(token);
 const buttons=host.querySelectorAll('button');assert.equal(buttons.length,2);
 const b=buttons.find(x=>x.textContent===text);assert(b);
 const n=claims;b.onclick();b.onclick();assert.equal(claims,n+1);assert(host.hidden);tick();
}
take('first','Adquirir poder');
const label=()=>el('corner-power-state-'+id).textContent;
const icon=nodes.get('corner-icon-'+id);
console.log('initial',label(),'icon',!!icon);
A.afterHit(player);tick();console.log('at hit',label());

assert(icon&&pixels.some(Boolean));assert.match(label(),/2,5 s/);
assert.match(el('corner-power-state-'+id)['aria-label'],/activa/);
A.tick(.5,player);tick();assert.match(label(),/2 s/);assert.equal(icon,el('corner-icon-'+id));
A.tick(2,player);tick();assert.match(label(),/12 s/);console.log('PASS active, cooldown, stable icon',label());
A.tick(11.5,player);tick();assert.match(label(),/Listo/);
for(const k of ['larva','malla']){A.victory(k,player,{anomalyId:k,rng:()=>0});A.choose(k,player)}
for(let n=1;n<6;n++)take('repeat'+n,'Mejorar poder');
assert.match(label(),/MAX/);take('max','Activar protección');
assert.equal(player.infiniteTactical.remaining,15);assert.equal(A.state.owned.length,3);assert.equal(el('corner-powers').children.length,3);
console.log('PASS reward DOM first, repeat, full, MAX protection, stale double activation');
for(const [width,height] of [[390,844],[844,390]]){
 const top=height-175;
 el('game').rect={left:0,top:0,width,height};
 el('corner-hints').rect={left:10,top,width:width-20,height:76};
 const cam={left:()=>0,top:()=>0,scale:1};
 const p=C.placeBubble(30,top,170,36,cam);
 assert(p&&(p.y+36<=top||p.y>=top+76));
 el('rift-alert').rect={left:0,top:0,width,height:20};
 assert.equal(C.placeBubble(30,top,170,36,cam),null);el('rift-alert').rect=null;
 console.log('PASS fixture',width,height,'bubble avoids hints and yields to alert');
}
if(process.argv.includes('--pixels'))console.log(pixels.toString('base64'));

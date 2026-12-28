'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const G={MapTrial:{expanded:true},Game:{state:'playing'},Camera:{scale:1},Settings:{get:()=>false},RiftCompanion:{entity:null},CornerHUD:{placeBubble:(x,y)=>({x,y})}};
const lines=[],noop=()=>{},ctx={globalAlpha:1,save:noop,restore:noop,translate:noop,scale:noop,fillRect:noop,fillText:t=>lines.push(t)};
vm.runInNewContext(fs.readFileSync('js/ui/soldados-s1.js','utf8'),{G});
const S=G.SoldadosS1,w={reload:0},p={x:0,y:0,fieldWeapons:[w]};
function step(dt){S.update(p,dt);S.bubble(ctx,p)}
step(.1);assert.equal(lines.length,0);
w._aimTarget={};step(.1);assert.equal(lines.pop(),'¡Contacto!');
w.reload=1;step(.05);assert.equal(lines.pop(),'¡Contacto!');
p.flash=.1;step(.05);assert.equal(lines.pop(),'¡Cuidado!');
G.Game.state='paused';S.bubble(ctx,p);assert.equal(lines.length,0);
G.Game.state='playing';G.RiftCompanion.entity={bubbleTime:3,x:0,y:0};step(.1);assert.equal(lines.length,0);
p.flash=w.reload=0;step(6);G.RiftCompanion.entity.bubbleTime=0;step(.1);assert.equal(lines.pop(),'Te sigo');
step(6);w.reload=1;step(.1);assert.equal(lines.pop(),'Recargando');
G.CornerHUD.placeBubble=()=>null;step(.2);assert.equal(lines.length,0);
assert.equal(S.draw(ctx,'apoyo',{},p,false),false);
console.log('PASS 4 cues, competing priorities, NPC speech, pause, HUD veto and ally fallback');

'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=name=>fs.readFileSync(path.join(__dirname,'../js/'+name+'.js'),'utf8');
const G={};new Function('G',src('ui/archivo-operator'))(G);
const {W,H,create}=G.ArchivoOperator,rim=0xffcff0ff;
function rig(){
 const paint=create(),ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(img){this.pixels=new Uint32Array(img.data.buffer).slice();}};
 return (...args)=>{const pose=paint(ctx,...args);return {pose,pixels:ctx.pixels};};
}
const offsets=[[-1,0],[1,0],[0,-1],[0,1],[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,-1],[-1,1],[1,1]];
test('F1B: both animated bodies, all clips: pose and shaded pixels exact, contour only on transparent neighbors',()=>{
 const normal=rig(),sticker=rig();let extra=0,frames=0;
 for(const role of ['guard','medic'])for(const action of ['','draw','holster','reload','radio','kit','scan','lookBack'])for(const t of [0,.25,.5,.75,1]){
  const args=[role,action,t,t*4.2,{amber:.7,blue:.8,wind:.5,storm:.65}];
  const a=normal(...args,false),b=sticker(...args,true);assert.deepEqual(b.pose,a.pose);
  let added=0;for(let i=0;i<a.pixels.length;i++){
   if(a.pixels[i]){assert.equal(b.pixels[i],a.pixels[i]);continue;}
   const x=i%W,y=Math.floor(i/W),near=offsets.some(([dx,dy])=>x+dx>=0&&x+dx<W&&y+dy>=0&&y+dy<H&&a.pixels[(y+dy)*W+x+dx]);
   assert.equal(b.pixels[i],near?rim:0);
   if(near)added++;
  }
  assert.ok(added>200&&added<4000,role+action+added);extra+=added;frames++;
 }
 console.log('F1B exact mask validation:',frames,'frames, mean added pixels',Math.round(extra/frames));
});
test('F1B: toggled off in the same renderer removes every previous contour pixel',()=>{
 const a=rig(),b=rig();const args=['medic','radio',.4,1.1,{}];a(...args,true);
 const off=a(...args,false),original=b(...args,false);assert.deepEqual(off.pixels,original.pixels);
});
test('F1B: Gacha outlines only operators, preserves all labels, controls and state',()=>{
 const g={};new Function('G',src('ui/gacha-chamber'))(g);const C=g.GachaChamber;
 for(const [w,h] of [[390,844],[844,390],[1440,900]])for(const section of Object.keys(C.names)){
  const box=C.layout(w,h),state={results:[],busy:false,wallet:{gray:5,gold:1},counters:{[section]:{rare:0,exceptional:0}}};
  const before=JSON.stringify(state),base=C.view(box,section,state,'idle'),styled=C.view(box,section,state,'idle','',false,true);
  assert.equal(JSON.stringify(state),before);assert.deepEqual(styled.btns,base.btns);
  if(section==='characters'){
   assert.match(styled.svg,/id="cg-sticker"/);assert.match(styled.svg,/<g filter="url\(#cg-sticker\)">/);
   assert.doesNotMatch(base.svg,/cg-sticker/);
  }else assert.equal(styled.svg,base.svg);
 }
});
test('F1B: main/HUD portrait uses actual helmet rig, caches role/style, and normal returns to original drawing',()=>{
 let selected=true,calls=0;const paints=[];
 const G={Settings:{get:()=>selected},ArchivoOperator:{W,H,create(){calls++;return(ctx,role,action,t,time,light,sticker)=>paints.push([role,sticker]);}}};
 function node(){
  const ctx={clearRect(){},fillRect(){},drawImage(...args){this.last=args;},imageSmoothingEnabled:true};
  return {dataset:{},getContext(){return ctx;}};
 }
 vm.runInNewContext(src('ui/operations-menu'),{G,document:{createElement:node,getElementById:()=>null}});
 const canvas=node();
 G.OperationsMenu.portrait(canvas,'guard');assert.equal(calls,1);assert.deepEqual(paints,[['guard',true]]);
 G.OperationsMenu.portrait(canvas,'guard');G.OperationsMenu.portrait(node(),'guard');assert.equal(calls,1);
 G.OperationsMenu.portrait(canvas,'medic');assert.equal(calls,2);assert.deepEqual(paints[1],['medic',true]);
 selected=false;G.OperationsMenu.portrait(canvas,'medic');assert.equal(canvas.dataset.painted,'medic:false');assert.equal(calls,2);
 selected=true;G.OperationsMenu.portrait(canvas,'medic');assert.equal(canvas.dataset.painted,'medic:true');assert.equal(calls,2);
});

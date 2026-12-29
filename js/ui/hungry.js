// Pixel rig, coordinates relative to the floor contact. No simulation writes.
G.HungryArt=(()=>{
 const clamp=t=>Math.min(1,Math.max(0,t)),ease=t=>{t=clamp(t);return t*t*(3-2*t)};
 const ink='#100e12',steel='#413638',edge='#907567',gold='#b87420',sun='#ffd078',rust='#734018',tooth='#fff0c2';
 function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
 function poly(c,color,...v){
  c.fillStyle=color;c.beginPath();c.moveTo(v[0],v[1]);
  for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
  c.closePath();c.fill();
 }
 function pose(e,still){
  const drop=e.dead?ease(1-e.fade/.55):0;
  const up=still?1:ease((e.age-.12)/.78);
  const swing=still?0:Math.sin(e.stride)*clamp(Math.hypot(e.vx,e.vy)/40);
  const breath=still?0:Math.sin(e.age*3.6+.35);
  const warn=e.wind>0?ease((.82-e.wind)/.62):0;
  const snap=e.cool>1?1-ease((1.48-e.cool)/.44):0;
  // Sample delayed stride and recovery from the same game clock, including pause.
  const lag=still?0:Math.sin(e.stride-.78)*clamp(Math.hypot(e.vx,e.vy)/40);
  const recoil=still||e.cool<=.98?0:Math.sin(Math.PI*ease((1.48-e.cool)/.50));
  const settle=still?0:Math.sin(2*Math.PI*ease((e.age-.55)/.83));
  return {drop,up,swing,breath,warn,snap,lag,recoil,settle,jaw:(.71+.08*breath+.21*warn-.62*snap)*up*(1-drop)};
 }
 function foot(c,side,s){
  const step=s.swing*side,raise=Math.max(0,step)*5;
  c.save();c.scale(side,1);c.translate(10+step*2+side,-raise);
  poly(c,ink,-8,-21,6,-23,11,-14,9,-9,15,-6,16,0,-7,0,-8,-7,-6,-14);
  poly(c,steel,-5,-18,4,-20,9,-13,6,-10,-5,-10);
  poly(c,rust,-5,-15,8,-16,10,-11,6,-8,-4,-9);
  poly(c,gold,-4,-15,6,-16,8,-13,-2,-11);
  rect(c,0,-15,6,1,sun);rect(c,4,-11,2,2,ink);
  poly(c,steel,-4,-6,5,-8,11,-5,13,-2,-5,-2);
  poly(c,'#231c20',-5,-7,4,-9,0,-2,-6,-1);
  poly(c,'#745039',4,-14,9,-15,10,-11,5,-9);
  rect(c,-4,-14,5,1,'#eca94b');
  if(side<0)c.globalAlpha*=.76;
  for(let x=1;x<11;x+=4){
   poly(c,edge,x,-6,x+2,-6,x+4,-2,x,-2);
   rect(c,x,-6,2,1,tooth);
  }
  c.restore();
 }
 function arm(c,side,s){
  c.save();c.scale(side,1);
  const near=side>0;
  c.translate(near?17:18,-25+side*(s.swing*1.5+1.2)+s.settle);
  c.rotate((s.lag*side*.16+s.snap*.37+s.recoil*.23-s.warn*(near?.42:.54)+.04*s.breath)*s.up+.95*s.drop);
  if(!near)c.scale(.93,.95);
  poly(c,ink,-3,-4,5,-9,12,-6,18,3,12,10,1,6);
  poly(c,steel,0,-3,6,-7,10,-4,15,3,10,7,3,3);
  poly(c,gold,1,-4,6,-8,11,-5,14,-1,9,1,5,-3);
  poly(c,sun,1,-4,6,-8,11,-5,6,-6);
  rect(c,5,0,5,3,ink);rect(c,6,0,3,1,edge);
  poly(c,'#261e20',3,-2,10,-3,14,3,8,6,6,3,10,2);
  rect(c,5,-6,3,1,'#fff2ba');
  c.translate(13,3+s.settle*.7);c.rotate(.065*s.breath+.28*s.warn-.29*s.snap-.21*s.recoil+.12*s.lag*side);
  c.rotate(near?.06:-.1);
  poly(c,ink,-7,0,4,-6,11,-1,13,10,3,14,-6,9);
  poly(c,rust,-5,0,4,-4,10,0,11,8,2,11,-5,8);
  poly(c,gold,-5,0,4,-4,9,0,9,4,2,7,-4,5);
  poly(c,sun,-5,0,4,-4,10,0,4,-2,-3,2);
  rect(c,1,1,3,3,ink);rect(c,2,1,1,1,tooth);
  poly(c,steel,-4,7,10,4,11,9,1,12,-4,10);
  poly(c,'#503019',4,-3,10,0,11,6,7,7,5,4);
  poly(c,'#231e21',-4,7,8,5,4,10,0,11);
  rect(c,-3,4,4,1,'#f4b553');rect(c,6,0,2,2,'#36241c');
  rect(c,6,6,3,1,edge);rect(c,-2,8,2,2,'#72645d');
  if(!near)poly(c,'#130f1a66',-6,0,4,-4,10,0,11,8,0,12,-5,9);
  for(let i=0;i<3;i++){
   c.save();c.translate(9-i*6,8+i%2);c.rotate(.19*i-.15*s.warn+.09*side*s.recoil);c.scale(1,i===1?1.06:i===2?.75:.93);
   poly(c,ink,-4,-1,1,-2,3,5,1,10,-6,15,-3,6);
   poly(c,edge,-3,0,0,0,2,5,0,9,-5,13,-1,6);
   poly(c,'#553e32',-3,0,0,0,-1,6,-4,11);
   poly(c,near?tooth:'#e7be92',0,1,2,5,0,9,-5,13,0,7);
   rect(c,-2,0,3,2,'#271b18');
   c.restore();
  }
  c.restore();
 }
 const upper=[[-18,4,5,1],[-14,6,9,2],[-8,4,5,2],[-4,5,7,1],[1,4,4,2],[5,6,9,4],[11,3,5,2],[14,4,7,3]];
 const lower=[[-17,5,5,2],[-12,4,7,1],[-8,5,3,3],[-3,4,6,3],[1,6,4,4],[7,4,7,4],[12,5,5,4]];
 function teeth(c,sign,open){
  c.save();c.scale(1,sign);c.scale(1,Math.min(1,open*1.85));
  for(const [x,w,h,k] of sign===1?upper:lower){
   const tip=x+k;
   poly(c,'#612616',x,0,x+w,0,tip,h+1);
   poly(c,'#ba8056',x+.4,.6,x+w-.3,.4,tip,h);
   poly(c,sign===1?'#ffdfa7':'#fff2ce',x+.6,1.2,x+w*.62,1.7,tip,h);
  }
  c.restore();
 }
 function jaw(c,s){
  const y=-25-19*s.jaw;
  poly(c,ink,-21,-22,-21,y,19,y-1,21,-23,14,-14,-13,-14);
  poly(c,'#50201c',-19,-23,-18,y+1,17,y+1,19,-22,9,-18,-9,-18);
  poly(c,'#0b080d',-17,-24,-15,y+2,14,y+1,16,-23);
  if(s.jaw>.16){
   poly(c,'#8c3220',-19,y,-15,y+4,-14,-24,-16,-29,-17,-22);
   poly(c,'#82341e',16,y,20,y-1,17,-21,13,-23,17,-29);
   poly(c,'#872619',-14,-24,-7,-29,3,-28,10,-30,16,-22);
   poly(c,'#e75d18',-10,-23,-6,-26,-3,-25,2,-30,3,-26,9,-27,12,-23);
   rect(c,-4,-26,9,2,'#ffad34');rect(c,2,-29,1,2,sun);
   c.save();c.translate(0,-23);teeth(c,-1,s.jaw);c.restore();
  }
  c.save();c.translate(-3*s.jaw,y+.9*s.settle);c.rotate(.04*s.breath-.09*s.warn+.045*s.recoil+.052);
  teeth(c,1,s.jaw);
  poly(c,ink,-24,1,-22,-6,-15,-12,14,-12,22,-8,24,1);
  poly(c,'#56331c',-22,0,-21,-6,-15,-10,16,-10,21,-6,22,-1);
  poly(c,gold,-20,-4,-15,-10,15,-10,20,-6,17,-4);
  poly(c,'#ecaa44',-21,-5,-15,-11,14,-11,19,-8,-11,-8);
  poly(c,'#ffda83',-21,-5,-15,-11,9,-11,-14,-10);
  poly(c,'#442917',14,-10,21,-6,22,-1,15,-3);
  poly(c,'#a25a16',-10,-6,8,-6,10,-3,-10,-2);
  rect(c,-18,-6,3,1,sun);rect(c,7,-6,2,1,ink);rect(c,-7,-6,2,1,rust);
  rect(c,-8,-8,10,1,'#ffe192');rect(c,-3,-5,3,1,'#43291e');
  rect(c,3,-7,2,2,'#78421b');rect(c,16,-6,2,1,edge);
  for(const x of [-15,10]){
   rect(c,x,-11,5,11,ink);rect(c,x+1,-10,3,7,steel);rect(c,x+1,-9,3,1,edge);
   rect(c,x+1,-4,3,2,'#bb9773');
  }
  c.restore();
  poly(c,ink,-22,-25,22,-25,20,-13,15,-10,-16,-10,-22,-14);
  poly(c,rust,-20,-23,20,-23,18,-14,14,-12,-15,-12,-20,-15);
  rect(c,-17,-23,34,8,gold);
  rect(c,-19,-22,4,7,'#80450d');rect(c,-9,-17,18,2,'#ab5f13');rect(c,6,-21,2,1,sun);
  rect(c,-8,-20,2,2,rust);rect(c,16,-18,2,1,rust);rect(c,-19,-24,38,2,sun);
  for(const x of [-15,10]){
   rect(c,x,-24,5,13,ink);rect(c,x+1,-23,3,9,steel);rect(c,x,-22,5,2,edge);
   rect(c,x+1,-20,2,1,tooth);
  }
  poly(c,'#422817',-21,-22,-14,-20,-13,-12,-19,-15);
  poly(c,'#603613',-9,-18,-5,-16,6,-17,10,-15,9,-12,-9,-12);
  poly(c,'#f4a93f',-9,-22,10,-22,6,-20,-9,-21);
  for(const x of [-15,10]){
   rect(c,x,-21,5,3,'#181315');rect(c,x+1,-22,3,1,'#f1bd73');
   rect(c,x+1,-16,3,2,edge);
  }
  rect(c,16,-20,2,2,'#392520');rect(c,-7,-17,2,1,ink);
  rect(c,-4,-21,8,7,ink);rect(c,-3,-20,6,5,gold);rect(c,-1,-22,2,5,ink);
  rect(c,-5,-16,3,2,ink);rect(c,2,-16,3,2,ink);
 }
 // One small reusable surface per pixel mode. Feet and reach remain in world units.
 const buffers=new Map();
 function sprite(c,e,still){
  const scale=G.TrialVisuals?.mode==='16' ? .75 : 1;
  if(typeof document==='undefined'||!c.drawImage)return body(c,e,still);
  let b=buffers.get(scale);
  if(!b){
   const sheet=document.createElement('canvas');sheet.width=112*scale;sheet.height=88*scale;
   b=sheet.getContext('2d');if(!b)return body(c,e,still);
   buffers.set(scale,b);
  }
  b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,b.canvas.width,b.canvas.height);
  b.setTransform(scale,0,0,scale,(56-Math.round(e.x))*scale,(72-Math.round(e.y))*scale);
  body(b,e,still);
  c.save();c.imageSmoothingEnabled=false;c.drawImage(b.canvas,Math.round(e.x)-56,Math.round(e.y)-72,112,88);c.restore();
 }
 function body(c,e,still){
  const s=pose(e,still);
  c.save();c.translate(Math.round(e.x),Math.round(e.y));c.globalAlpha*=1-s.drop;
  if(!still&&e.age<.25){G.Supply.draw(c,true);c.restore();return;}
  c.scale(e.face*(.49+.51*s.up),(.42+.58*s.up)*(1-.64*s.drop));
  rect(c,-23,-4,46,6,'#09070888');
  foot(c,-1,s);foot(c,1,s);
  c.translate(s.swing*1.3+1.4,-3+s.breath*1.15+Math.abs(s.swing)*1.7+3.7*s.snap+1.3*s.recoil+s.settle);
  c.rotate(.035*s.lag+.28*s.drop-.04*s.recoil);
  arm(c,-1,s);jaw(c,s);arm(c,1,s);
  if(e.flash>0&&!still){c.globalAlpha*=.47;rect(c,-18,-24,36,8,tooth);}
  c.restore();
 }
 function ring(c,r,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
 }
 function intro(c,e,still,name,showName=true){
  c.save();c.translate(e.x,e.y);
  if(e.wind>0){
   ring(c,e.reach,'#ff8d39',2);ring(c,still?61:e.reach*(1-e.wind/.82),'#ffcc77',1.5);
  }
  const t=e.age;
  if(t<1.5&&!still){
   c.save();c.globalAlpha*=Math.sin(Math.PI*t/1.5);
   const r=21+92*ease(t/1.5);
   // Broken wave, separate from the circular gameplay warning.
   c.scale(1,.58);c.rotate(.17*t);
   for(let i=0;i<11;i++){
    c.rotate(Math.PI*2/11);
    const x=r+(i*7%9)-4,h=x*(i%3===0?.16:.23),k=i%2?2:-1;
    poly(c,'#ff8d2d38',x-8,-h,x+2,-h,x+5,k,x,h,x-8,h,x-2,0);
    poly(c,i%3?'#ffac39':'#ffda82',x-3,-h,x+2,k,x-2,h,x-1,k);
    if(i%2)poly(c,'#ff942e',x+1,k,x+9,k-4,x+7,k,x+16,4,x+4,1,x+6,-2);
    rect(c,x*.82,-h+3,3,2,sun);
    rect(c,x+5+t*8,-h*.7,1.5,3,'#ffb045');
   }
   c.restore();
  }
  if(!showName){c.restore();return;}
  const banner=t<1.5;
  if(!still)c.globalAlpha*=banner?ease(t/.21)*ease((1.5-t)/.16):.4+.6*ease((t-1.5)/.16);
  c.translate(0,banner?30:-82);
  const w=banner?150:110;
  rect(c,-w/2,-13,w,24,'#160f0bf2');rect(c,-w/2,-13,w,1,sun);
  rect(c,-w/2,10,w,1,gold);
  if(banner){
   poly(c,'#69331988',-75,-11,-55,-11,-62,9,-75,9);
   rect(c,-51,9,32,1,'#fff0ba');rect(c,23,-12,37,1,'#ffb442');
  }
  if(banner)for(const side of [-1,1]){
   c.save();c.scale(side,1);rect(c,w/2-2,-10,2,18,gold);rect(c,w/2-6,-12,5,3,sun);
   rect(c,w/2-7,8,6,2,sun);rect(c,w/2+3,-2,7,2,sun);c.restore();
  }
  c.save();c.translate(-w/2+12,0);poly(c,gold,-8,-2,-5,-7,5,-7,8,-2,7,5,-7,5);
  rect(c,-6,-3,12,6,ink);rect(c,-4,-6,7,1,sun);
  if(banner)for(const side of [-1,1]){
   c.save();c.scale(side,1);poly(c,sun,6,-1,10,0,11,5,8,8,9,4,6,3);c.restore();
  }
  for(let x=-5;x<6;x+=4)rect(c,x,-3,2,2,tooth);c.restore();
  c.fillStyle=tooth;c.textAlign='center';c.font='bold '+(banner?15:12)+'px monospace';
  c.fillText(name,9,banner?5:2);
  if(!banner){rect(c,-w/2+4,5,w-8,4,'#482727');rect(c,-w/2+4,5,(w-8)*clamp(e.hp/e.maxHp),4,'#ff5948');}
  c.restore();
 }
 let opened=null;
 function hide(){
  if(!opened)return;
  const host=document.getElementById('hungry-prize');host.hidden=true;host.replaceChildren();opened=null;
 }
 function reward(token){
  if(!token)return hide();
  if(opened===token)return;
  const host=document.getElementById('hungry-prize'),card=token.card,owned=G.RiftPowers.state.owned;
  opened=token;host.hidden=false;
  const panel=document.createElement('article');
  host.replaceChildren(panel);
  function add(tag,text,fn){
   const node=document.createElement(tag);node.textContent=text;
   if(fn){node.type='button';node.onclick=()=>{if(opened===token&&panel.contains(node))fn();};}
   panel.append(node);return node;
  }
  function finish(action,id){if(G.Hungry.resolve(token,action,id))hide();}
  function show(old){
   panel.replaceChildren();
   add('small','HAMBRIENTO  /  PODER DE EXPEDICIÓN');
   add('h2',card.title);add('p',card.desc);
   if(old){
    add('p','¿Sustituir '+old.name+' (NV '+old.rank+')?');
    add('button','Volver',()=>show());add('button','Confirmar sustitución',()=>finish('take',old.id));
   }else{
    if(card.id==='supply_protection')add('button','Activar protección',()=>finish('take'));
    else if(owned.length===3&&!owned.some(o=>o.id===card.id)){
     add('p','Tres poderes activos. Elige cuál sustituir.');
     for(const o of owned)add('button',o.name+' · NV '+o.rank,()=>show(o));
    }else add('button',owned.some(o=>o.id===card.id)?'Mejorar poder':'Adquirir poder',()=>finish('take'));
    add('button','Rechazar y continuar',()=>finish('reject'));
   }
   panel.querySelector('button').focus({preventScroll:true});
  }
  host.onkeydown=ev=>{
   if(ev.key!=='Tab')return;
   const list=Array.from(panel.querySelectorAll('button')),i=list.indexOf(document.activeElement);
   list[(i+list.length+(ev.shiftKey?-1:1))%list.length].focus();ev.preventDefault();
  };
  show();
 }
 return {pose,body,sprite,intro,reward,hide};
})();

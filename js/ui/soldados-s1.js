// S1 · Umbral. Local artwork in the 48px operator space. Feet at 24,47.
G.SoldadosS1=(()=>{
 'use strict';
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const cache=new Map(),actors=new WeakMap(),tau=Math.PI*2;
 const colors={
  '#':'#141318',k:'#211f22',b:'#322c2a',c:'#53413a',d:'#80563d',s:'#b97b54',h:'#ecad78',
  t:'#373336',u:'#524a45',v:'#827564',w:'#b6a68c',x:'#ede3cc',
  a:'#77401e',o:'#bd681f',g:'#eb9d31',y:'#ffd678',r:'#c34d19',z:'#ff802b'
 };
 function stamp(ctx,x,y,rows,pal=colors){
  for(const row of rows){
   for(let j=0;j<row.length;){
    const ch=row[j],l=j++;
    while(row[j]===ch)j++;
    if(pal[ch]){ctx.fillStyle=pal[ch];ctx.fillRect(x+l,y,j-l,1)}
   }
   y++;
  }
 }
 const coat=['..##ttvtt####..','. #vvwuvuuttt#.','.#vuuutkbktuu#.','#vuttkbbbbbktv#',
 '#utkkbtttttbbt#','#tbbkvuuuvuttb#','#tbkbtbttbtbtb#','#kbkbbkkkbbkkk#',
 '#k#uwvt#vuvtt##','##bttbt#ttbttk#','#kbcbkk#bkkbbk#','#ttbbbk#bbkbbk#',
 '#tk###kkk#####.','#bkkkutvtkbkt#.','.#btttukkkttb#.','..###########..'];
 const pack=['...######..','..#vutttk#.','.#ukbbbbtk#','#vtuuutttk#','#utbbbbkbk#',
 '#tbtvtuttt#','#tkbtbbkbb#','#bkttkkktk#','#btvutttkb#','#ktbbbbktk#',
 '#kuutttktk#','#ttbbbbkkk#','#bkkttkkk#.','.########..'];
 const olive={...colors,t:'#30333e',u:'#535767',v:'#808491',w:'#cac2af'};
 const pale={...colors,t:'#787c83',u:'#a6adb3',v:'#d6d4c9',w:'#fff2d7'};
 const jacket=['...####...','..#wvvv##.','.#vvuuuut#','#vuuttttt#','#uuttkkkt#','#uttttttk#','#tkbbbbb##','.#######..'];
 const badge=['.rrr.','rrxrr','rxxxr','rrxrr','.rrr.'];
 function tile(part,doc,a){
  const sticker=G.Settings?.get?.('sticker')===true;
  const key=part+(doc?5:0)+a+(sticker?10:0);
  if(cache.has(key))return cache.get(key);
  const surface=document.createElement('canvas');surface.width=surface.height=48;
  const ctx=surface.getContext('2d'),pal=doc?pale:olive,side=a===2,back=a>=3;
  const put=(x,y,rows,p=colors)=>stamp(ctx,24+x,y,rows,p);
  if(part==='head'){
   const shell={...pal,l:doc?'#40faff':'#ffbf27',m:doc?'#079fbf':'#e9690a',n:doc?'#c6ffff':'#fff5a0'};
   put(-8,0,[
    '.....#######....','...##wvvvuuu##..','..#wvvvuuutttu#.','.#vvuuuuttktutt#',
    '.#vuuuttttttttk#','#uttk###########','#tkkkbbbbbbbbbk#',
    '#kukttttttttttk#','#ktukkkkkkkkkkk#','.#ktubbbtttttk#.','..#ktkkkkvvuk#..',
    '...#kktttkkk#...','....########....'],shell);
   if(!back){
    put(a===0?-6:a===1?-4:-1,5,a===0?[
     '#############','knnllllllllmk','kmmlllllllmmk','#kkmmlllmmkk#','..#########..'
    ]:a===1?['#############','knnlllllllmm#','#mmlllllllm#.', '.#kmmllllmk#.','..#########..']:
     ['##########','knnlllllm#','#mllllllm#','.#kmmllm#.','..######..'],shell);
    put(a===0?-3:a===1?0:2,10,['#tktkt#','#kkkkk#','.####..'],pal);
   }else put(-5,5,['#uuttvvutt#','#ttttttttk#','#kkkkkbkkk#','#utktllktk#','#ktktmmktk#'],shell);
   if(sticker&&!back){
    put(a===0?-7:a===1?-4:-1,5,a===0?
     ['###############','#nnnllllllllll#','#llllllllllllm#','.mllllllllllmm.','..mmmmllllmmm..','...#########...']:
     ['#############','#nnnllllllll#','#llllllllllm#','.mlllllllmm#.','..mmllllmm#..','...#######...'],shell);
   }
   if(a!==0&&a!==4)put(a===3?3:-8,5,['.###.','#vtu#','#tkt#','#tut#','.###.'],pal);
  }else if(part==='pack'){
   put(-5,14,pack);
   put(-3,12,['..#..','.#u#.','#tbk#']);
   if(doc&&back)put(-2,19,badge);
  }else{
   put(-7,14,coat,pal);
   put(-7,16,['#vuuuuttuuuuut#','#utttkkkkttttk#','#tttuvvvvuutkt#','#kkttttttttukk#','#tukkkkkkkktkt#','#kukttttttkukb#','#tuktuktukttkb#','#tktktktktktkk#','#kkbbkkkkkbbkk#'],pal);
   if(side)put(-6,16,['#tuuub#','#uuttb#','#btkkk#','ttkbbb#','kbtttb#','bbbkuk#'],pal);
   const edge=side?0:a===1||a===3?5:7;
   for(const x of (side?[-3]:[-edge-3,edge-3])){
    put(x-2,15,jacket,pal);
    if(doc&&!back&&x<=0)put(x,17,badge);
    else if(!doc)put(x+1,18,['.ttt.','tuvu.','tvkt.','tuvu.'],olive);
   }
   put(-7,26,['#utb#kktvtkbbb#','#tbk#bkktkttbk#','#bbk####kkbbkk#']);
   if(!back)put(side?2:-3,17,['#wvvvt#','#vuutt#','#utttt#','#tkktk#','#tvvuk#','#kkktk#'],pal);
   if(doc)put(2,22,['rrr','zoz','raa']);
   put(-8,12,['.##############.','#uttkkttttttttk#','#ttuuuuuuttkkkt#','.ktoooggggggook.','..############..'],pal);
  }
  cache.set(key,surface);return surface;
 }
 const smooth=(v,t,d)=>v+(t-v)*(1-Math.exp(-d));
 function update(p,dt){
  if(!p||p.dead||!G.MapTrial?.expanded||!Number.isFinite(dt)||dt<=0)return;
  let s=actors.get(p);
  if(!s){
   s={x:p.x,y:p.y,t:0,gait:0,drive:0,angle:p.moveAngle??0,lag:0,kick:0,tilt:0,
    next:0,until:0,priority:0,seen:new WeakSet(),npc:null,cd:{}};
   actors.set(p,s);
  }
  const dx=p.x-s.x,dy=p.y-s.y,d=Math.hypot(dx,dy),run=!!p.walking&&d>0&&d<36;
  s.x=p.x;s.y=p.y;s.t+=dt;
  const dir=run?Math.atan2(dy,dx):s.angle,turn=Math.atan2(Math.sin(dir-s.angle),Math.cos(dir-s.angle));
  s.angle+=turn*(1-Math.exp(-dt*18));
  s.drive=smooth(s.drive,run?1:0,dt*(run?15:19));
  if(run)s.gait=(s.gait+d/39)%1;
  else if(s.drive<.025)s.gait=0;
  s.lag=smooth(s.lag,Math.max(-1,Math.min(1,turn)),dt*7);
  const guns=p.fieldWeapons||[],w=guns.find(g=>g.reload>0),target=guns[0]?._aimTarget;
  const flash=guns.some(g=>g.flash>0);
  s.kick=flash&&!s.flash?1:s.kick*Math.exp(-dt*17);
  s.flash=flash;
  s.tilt=smooth(s.tilt,w?Math.sin(Math.PI*Math.min(1,w.reload/(w.reloadTime||1))):0,dt*15);
  s.quiet=!!G.Settings?.get?.('calm')||!!reduced?.matches;
  const npc=G.RiftCompanion?.entity;
  const say=(key,text,rank,anchor=p)=>{
   if(s.t<(s.cd[key]||0)||s.t<s.next&&rank<=s.priority||npc?.bubbleTime>0)return;
   Object.assign(s,{key,text,priority:rank,anchor,until:s.t+1.25,next:s.t+4.5,placed:null});
   s.cd[key]=s.t+11;
  };
  if(p.flash>0&&!s.hit)say('danger','¡Cuidado!',4);
  if(npc&&!npc.dead&&!npc.incapacitated&&npc!==s.npc&&npc.bubbleTime<=0){
   say('follow','Te sigo',2,npc);if(s.anchor===npc)s.npc=npc;
  }
  if(target&&!target.dead&&!s.seen.has(target)){s.seen.add(target);say('contact','¡Contacto!',3)}
  if(w&&!s.reload)say('reload','Recargando',1);
  s.hit=p.flash>0;s.reload=!!w;
 }
 function leg(ctx,doc,s,sign,drive){
  const u=(s.gait+(sign<0?.5:0))%1;
  const swing=u>.5?(u-.5)*2:0,lift=Math.sin(Math.PI*swing)*drive;
  // Stance travels one half-stride opposite the runner. The return clears the floor.
  const reach=(u<.5?1-4*u:-Math.cos(swing*Math.PI))*8.35*drive;
  const dx=Math.cos(s.angle),dy=Math.sin(s.angle);
  const hip=sign*(4-1.5*Math.abs(dx)),x=Math.round(hip+reach*dx);
  const y=46-Math.round(lift*4+Math.max(0,-reach*dy)*.38);
  const knee=Math.round(.5*(hip+x)+dx*(1+lift*4)),k=35-Math.round(2*lift);
  const dark=sign===-1,cloth=doc?'#74747b':'#373945';
  function segment(ax,ay,bx,by,w){
   for(let j=ay;j<=by;j++){
    const mid=Math.round(ax+(bx-ax)*(j-ay)/(by-ay));
    ctx.fillStyle='#17161a';ctx.fillRect(mid-w-1,j,w*2+2,1);
    ctx.fillStyle=dark?'#302f2d':cloth;ctx.fillRect(mid-w,j,w*2-1,1);
    ctx.fillStyle=dark?cloth:doc?'#cbc4b4':'#757482';ctx.fillRect(mid-w,j,j%4===1?3:1,1);
   }
  }
  segment(hip,27,knee,k,3);segment(knee,k,x,y-3,2);
  stamp(ctx,hip-3,29,['tuttu#','tbbbk#','tubbk#'],doc?pale:olive);
  stamp(ctx,knee-3,k-1,['#vvuut#','#uttuk#','#tkkkb#','.#####.'],doc?pale:olive);
  stamp(ctx,x-3,y-4,['#utbb#','#bbkk#','#tbbk#']);
  stamp(ctx,x-4+Math.round(dx*1.7),y-2,['.tttbbk.','#tbbbkk#','########']);
 }
 function draw(ctx,id,p,actor,flash){
  const doc=id==='medico',s=actors.get(actor);
  if(!s||(!doc&&id!=='guardia')||typeof document==='undefined')return false;
  const q=s.quiet,drive=s.drive,beat=Math.cos(s.gait*tau*2),breath=Math.sin(s.t*2.35);
  if(s.facing==null)s.facing=p.dir;
  if(s.last!==s.t){
   const delta=(p.dir-s.facing+12)%8-4;
   if(q||Math.abs(delta)<=1)s.facing=p.dir;
   else if(s.t>=(s.turnAt||0)){s.facing=(s.facing+Math.sign(delta)+8)%8;s.turnAt=s.t+.032}
   s.last=s.t;
  }
  const dir=s.facing,a=Math.min(dir,8-dir),mirror=dir>4?-1:1;
  const side=Math.sin(a*Math.PI/4),back=a>2;
  const bob=q?0:drive*(beat*.62-.45)+(1-drive)*breath*.54;
  const recoil=q?0:s.kick,lean=drive*Math.cos(s.angle)*mirror*1.5+side*(s.tilt-recoil);
  ctx.save();ctx.translate(p.n/2,p.n-1);ctx.scale(p.n/48,p.n/48);ctx.translate(0,-47);
  if(!q&&!flash&&drive>.6&&G.Settings?.fx!==0){
   const age=(s.gait*2)%1;
   ctx.save();ctx.globalAlpha*=.42*(1-age);ctx.fillStyle='#d4bc92';
   const x=-Math.cos(s.angle)*(6+age*8);
   ctx.fillRect(x,45-age*4,2,1);ctx.fillRect(x-3,45-age*2,1,1);ctx.restore();
  }
  leg(ctx,doc,s,-1,drive);leg(ctx,doc,s,1,drive);
  ctx.scale(mirror,1);
  const layer=(part,x,y)=>{
   const im=tile(part,doc,a);if(part==='head'&&G.Settings?.get?.('sticker')===true){
    ctx.save();ctx.translate(x,y+13);ctx.scale(1.18,1.15);ctx.drawImage(flash?G.Sprites.white(im):im,-24,-13);ctx.restore();
   }else ctx.drawImage(flash?G.Sprites.white(im):im,x-24,y);
  };
  const trail=q?0:Math.sin(tau*s.gait-.8)*drive*.7+s.lag*1.5;
  if(!back)layer('pack',-side*9+lean*.35,bob*.55+trail);
  // Two fabric strips. Disturbances arrive later at the loose ends.
  const tailX=lean-(a===0?6:Math.max(3,side*5)),tailY=13+bob;
  const phase=q?0:s.t;
  for(const strand of [1,0]){
   const n=strand?15:19;
   for(let j=n;j>=0;j--){
    const u=j/n,wave=phase*4.1-u*4-strand*1.4;
    const wind=q?0:Math.sin(wave)*(1.6+drive)+.8*Math.sin(phase*2-u*2)+s.lag*3;
    const x=Math.round(tailX-j*(a===0?.74:.96)),y=Math.round(tailY+u*(8-10*drive+strand*4+wind)+strand*2-2*Math.sin(u*3));
    const width=j===n?2:strand?3:4;
    ctx.fillStyle='#14131a';ctx.fillRect(x,y-1,2,width+2);
    ctx.fillStyle=doc?(Math.cos(wave)>0?'#e4ded0':'#958f89'):(Math.cos(wave)>0?'#636373':'#34303b');
    ctx.fillRect(x,y,2,width);
    ctx.fillStyle=doc?'#f07526':strand?'#bd6c22':'#ffc55e';ctx.fillRect(x,y+width-1,2,1);
   }
  }
  layer('coat',lean*.55,bob+recoil*.55+s.tilt*.6);
  if(back)layer('pack',-side*3+lean*.45,bob*.5+trail);
  layer('head',lean+side*(1.3+s.tilt)-recoil*.4,bob+s.tilt*2-recoil*.45);
  ctx.restore();return true;
 }
 const symbols={
  danger:['..g..','..g..','..g..','.....','..g..'],reload:['g.g.g','g.g.g','g.g.g','g.g.g','g.g.g'],
  contact:['..g..','.ggg.','gg.gg','.ggg.','..g..'],follow:['g.g..','.g.g.','..g.g','.g.g.','g.g..']
 };
 function bubble(ctx,p){
  const s=actors.get(p),cam=G.Camera;
  if(!s||p.dead||s.t>=s.until||!s.anchor||s.anchor.dead||G.RiftCompanion?.entity?.bubbleTime>0||
     G.MapTrial.alertTime>0||G.Game.state!=='playing'||!G.CornerHUD?.placeBubble)return;
  if(s.anchor!==p&&s.anchor!==G.RiftCompanion?.entity)return;
  const scale=cam.scale||1,w=112/scale,h=26/scale;
  const x=s.anchor.x-w/2,y=s.anchor.y-66-h;
  if(s.placed==null||s.t>=s.check||s.scale!==scale){
   s.placed=G.CornerHUD.placeBubble(x,y,w,h+5/scale,cam)||false;
   s.check=s.t+.12;s.scale=scale;
  }
  if(!s.placed)return;
  ctx.save();ctx.translate(s.placed.x,s.placed.y);ctx.scale(1/scale,1/scale);
  if(!s.quiet)ctx.globalAlpha*=Math.min(1,(s.until-s.t)*6);
  ctx.fillStyle='#b89a70';ctx.fillRect(0,0,112,26);ctx.fillRect(48,25,7,3);ctx.fillRect(51,28,3,2);
  ctx.fillStyle='#16161a';ctx.fillRect(1,1,110,24);
  ctx.scale(2,2);stamp(ctx,4,4,symbols[s.key]);ctx.scale(.5,.5);
  ctx.fillStyle='#fff0d5';ctx.font='bold 12px monospace';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(s.text,24,13);
  ctx.restore();
 }
 // Move only the proximal joints. Grip, support, muzzle and lamp are authoritative.
 function shoulders(actor,p,points){
  const s=actors.get(actor);
  if(!s||s.quiet)return;
  const twist=Math.sin(tau*s.gait)*s.drive*.85,ratio=p.n/48;
  for(let i=0;i<2;i++){
   const side=i===0?1:-1;
   points[i].x+=ratio*(side*twist-s.kick*Math.cos(p.aim)+s.drive*Math.cos(s.angle));
   points[i].y+=ratio*(side*twist*.55+s.tilt*(i?3:1)-s.kick*.7);
  }
 }
 return {draw,update,bubble,shoulders};
})();

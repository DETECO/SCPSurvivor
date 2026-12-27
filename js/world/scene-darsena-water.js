/* Water dressing for M02. The map footprint, collision and combat stay in SceneP1Full. */
(function (root, create) {
  const water = create();
  if (typeof module === 'object' && module.exports) module.exports = water;
  if (root.G) root.G.SceneDarsenaWater = water;
})(globalThis, () => {
  const rows = [
    [-18, 20], [-32, 32], [-48, 34], [-50, 48], [-58, 56],
    [-54, 52], [-48, 58], [-37, 54], [-28, 44], [-21, 28], [-8, 20]
  ];
  const stripeHeight = 6;
  const firstRowY = -30;
  const movement = new WeakMap();
  const stepDistance = 17;
  const wetDuration = 1.1;
  const markDuration = 1.05;

  function placeLeaks(blocks, rooms, tileSize, clear) {
    const leaks = [];
    for (const room of rooms) {
      const center = (room.x + room.w / 2) * tileSize;
      const candidates = [];
      for (const wall of blocks) {
        if (wall.y !== room.y || wall.h !== 1 || !wall.id.startsWith(room.id + '-n')) continue;
        for (let tx = wall.x + 2; tx <= wall.x + wall.w - 2; tx++) {
          candidates.push({x: tx * tileSize, wall});
        }
      }
      candidates.sort((a, b) => Math.abs(a.x - center) - Math.abs(b.x - center));
      const site = candidates.find(({x}) => clear({
        x: x - 62, y: (room.y + 1) * tileSize + 12, w: 124, h: 67
      }));
      if (site) {
        const wallBase = (room.y + 1) * tileSize;
        leaks.push({...site, wallBase, y: wallBase + 48});
      }
    }
    return leaks;
  }

  function contains(leak, x, y) {
    const row = rows[Math.floor((y - leak.y - firstRowY) / stripeHeight)];
    return Boolean(row && x >= leak.x + row[0] && x < leak.x + row[1]);
  }

  function update(fixture, player, time) {
    let state = movement.get(fixture);
    if (!state || time < state.time) {
      state = {x: player.x, y: player.y, time, distance: 0, wetUntil: 0, marks: [], foot: 1};
      movement.set(fixture, state);
      return state;
    }
    if (time === state.time) return state;
    const dx = player.x - state.x, dy = player.y - state.y;
    const traveled = Math.hypot(dx, dy);
    state.x = player.x;
    state.y = player.y;
    state.time = time;
    state.marks = state.marks.filter(mark => time - mark.time < markDuration);
    if (traveled > 120) {
      state.wetUntil = 0;
      state.distance = 0;
      return state;
    }
    if (!traveled) return state;

    const leak = fixture.leaks.find(item => contains(item, player.x, player.y));
    if (leak) state.wetUntil = time + wetDuration;
    state.distance += traveled;
    if (state.distance < stepDistance) return state;
    state.distance %= stepDistance;
    if (time >= state.wetUntil) return state;

    const offset = state.foot * 4 / traveled;
    state.foot = -state.foot;
    state.marks.push({
      x: player.x - dy * offset, y: player.y + dx * offset, angle: Math.atan2(dy, dx), time, leak
    });
    return state;
  }

  function drawPipe(ctx, leak) {
    const {x, wallBase: y} = leak;
    ctx.save();
    ctx.translate(x, y - 18);
    ctx.fillStyle = '#15272b';
    ctx.fillRect(-33, -7, 43, 11);
    ctx.fillRect(-4, -3, 12, 13);
    ctx.fillStyle = '#62797a';
    ctx.fillRect(-32, -6, 41, 6);
    ctx.fillRect(0, -2, 6, 11);
    ctx.fillStyle = '#a3b7b1';
    ctx.fillRect(-30, -6, 34, 2);
    ctx.fillStyle = '#297b88';
    ctx.fillRect(-26, -8, 4, 11);
    ctx.fillStyle = '#9aeaff';
    ctx.fillRect(-3, 8, 10, 2);
    ctx.restore();
  }

  function outline(ctx, leak) {
    const {x, y} = leak;
    const top = y + firstRowY;
    ctx.beginPath();
    for (let i = 0; i < rows.length; i++) {
      const [left, right] = rows[i];
      ctx.rect(x + left, top + i * stripeHeight, right - left, stripeHeight);
    }
  }

  function ring(ctx, x, y, age, width) {
    if (age >= 1) return;
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + age * width, 1 + age * width * .34, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#a1e9f2';
    ctx.globalAlpha = (1 - age) * .69;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawPuddle(ctx, leak, time, marks) {
    const {x, y} = leak;
    const phase = (time + x / 241) % 1.18;
    ctx.save();
    outline(ctx, leak);
    ctx.fillStyle = '#255364';
    ctx.globalAlpha = .49;
    ctx.fill();
    ctx.clip();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#153740';
    ctx.globalAlpha = .25;
    ctx.fillRect(x - 45, y - 30, 91, 60);
    ctx.globalAlpha = 1;
    for (let i = 0; i < 12; i++) {
      const wave = Math.sin(time * 3.3 + i * 1.4);
      const width = 8 + (i % 4) * 5;
      ctx.fillStyle = i % 3 === 0 ? '#93d9e1' : '#508d9c';
      ctx.globalAlpha = .33 + wave * .17;
      ctx.fillRect(Math.round(x + 3 + wave * 7 - width / 2), y - 28 + i * 5, width, i % 3 === 0 ? 3 : 2);
      if (i % 3 === 0) ctx.fillRect(Math.round(x + wave * 8 + 16), y - 29 + i * 5, 4, 1);
    }
    ctx.globalAlpha = 1;
    if (phase >= .55) ring(ctx, x + 3, y, (phase - .55) / .58, 26);
    for (const mark of marks) {
      if (mark.leak === leak) ring(ctx, mark.x, mark.y, (time - mark.time) / .55, 24);
    }
    ctx.restore();
    if (phase < .55) {
      ctx.fillStyle = '#b8eaf2';
      const start = leak.wallBase - 8;
      const dy = Math.round((y - start) * (phase / .55) ** 2);
      ctx.fillRect(x + 2, start + dy, 2, 4);
    }
  }

  function drawGround(ctx, cam, fixture, player, time) {
    if (!fixture.leaks?.length || !player) return;
    const state = update(fixture, player, time);
    ctx.save();
    for (const leak of fixture.leaks) {
      if (cam.sees(leak.x, leak.y, 100)) drawPuddle(ctx, leak, time, state.marks);
    }
    for (const mark of state.marks) {
      if (mark.leak || !cam.sees(mark.x, mark.y, 12)) continue;
      ctx.save();
      ctx.translate(Math.round(mark.x), Math.round(mark.y));
      ctx.rotate(mark.angle);
      ctx.globalAlpha = .65 * (1 - (time - mark.time) / markDuration);
      ctx.fillStyle = '#233c42';
      ctx.fillRect(-5, -2, 9, 4);
      ctx.fillStyle = '#6a979b';
      ctx.fillRect(-1, -2, 3, 1);
      ctx.restore();
    }
    ctx.restore();
  }

  // The loading apron is outside. The north hall, machine shop and
  // repair hall are roofed, along with the cutaway service gallery.
  const gallery=[34,18,40,34];
  const roofs=[gallery,[132,14,176,37],[12,112,62,139],[84,108,126,142]];
  function covered(f,x,y){
    return roofs.some(b=>x>=b[0]*32&&x<b[2]*32&&y>=b[1]*32&&y<b[3]*32);
  }
  function inspection(f,addBox,place,mid){
    const lamps=f.dock=[];
    function lamp(x,y,amber=false){
      const l={x:x*32,y:y*32,amber,rgb:amber?'255,172,68':'130,225,255',index:lamps.length};
      lamps.push(l);f.lights.push(l);return l;
    }
    function unit(kind,x,y,w,h,rise,paint){
      const W=w*32,H=h*32,B=H+rise;
      const spec={rectPx:[0,0,W,B],anclajePx:[W/2,B],dibujoUnidades:[W,B],
        huellaPropuesta:{cajasXYWH:[[-W/2,-H,W,H]]}};
      const p={type:kind==='cargo'?'p1-island':'p1-object',dock:kind,piece:'inspeccion-'+kind,
        paint,spec,x:x*32+W/2,y:y*32+H,r:0,solid:false};
      f.props.push(p);addBox(f,{x:x*32,y:y*32,w:W,h:H,owner:p});
      return p;
    }
    for(const [x,y,w,tone] of [[20,19,6,0],[21,25,5.5,1],[19,31,6,2],[32.5,19,3,1],[32,31,3.5,0]]){
      const p=unit('cargo',x,y,w,3,49,tone);
      p.beacon=lamp(x+(x<28?w-.45:.45),y+3.06,tone===1);
    }
    f.railLight=lamp(33.5,28.1,true);
    for(const y of [19,25,32])unit('post',38,y,.75,.75,88,0).beacon=lamp(37.75,y+.8);
    f.gates=[lamp(mid,16.1),lamp(mid,37.1)];
    for(const [name,x,y] of [['paleta_cajas',13,20],['consola',12,31],['pilar',46,19],['paleta_cajas',44,30]])place(name,x,y);
  }
  const rect=(c,x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
  const rand=n=>{const a=Math.sin(n*13.732)*47333;return a-Math.floor(a)};
  const steel=['#34536b','#86483b','#42596a'];
  const cache=new Map();
  // Corrugated lids, cast corner locks and recessed ribs, baked per size.
  function cargo(c,w,h,t){
    const k=steel[t],edge=t===1?'#ce8361':'#7695a8',shade=t===1?'#3a2522':'#0e202e';
    rect(c,0,0,w,h,'#091219');
    rect(c,2,3,w-4,h-6,shade);
    rect(c,3,2,w-6,53,k);
    for(let i=9;i<w-8;i+=10){
      rect(c,i,4,5,49,'#060e1852');rect(c,i+5,4,1,49,edge);
      rect(c,i,62,6,h-70,'#040a1290');rect(c,i+6,62,2,h-70,k);
      rect(c,i+8,62,1,13+rand(i)*36,edge);
    }
    const wash=c.createLinearGradient(0,61,0,h);
    wash.addColorStop(0,'#02080da6');wash.addColorStop(.3,'#15273300');wash.addColorStop(1,'#020609a0');
    rect(c,3,61,w-6,h-62,wash);
    for(const y of [1,54,h-8]){
      rect(c,0,y,w,7,'#0d131b');rect(c,1,y+1,w-2,4,k);rect(c,2,y+1,w-4,1,edge);
      for(const x of [1,w-11]){
        rect(c,x,y,10,7,edge);rect(c,x+1,y+1,8,5,shade);rect(c,x+3,y+2,4,3,'#070d15');
      }
    }
    for(let n=0;n<210;n++)rect(c,3+Math.floor(rand(n+7)*(w-9)),3+Math.floor(rand(n+90)*(h-7)),1+n%4,1,n%4?'#0205083a':'#e8d7ae50');
    const digits=t===1?['010101111101101','111001010010010']:['111101101101111','111001111001111'];
    digits.forEach((s,j)=>{for(let i=0;i<s.length;i++)if(s[i]==='1')rect(c,15+14*j+i%3*3,76+Math.floor(i/3)*4,3,4,'#c1c3b384')});
    rect(c,w-26,79,14,10,'#ceaa58');rect(c,w-25,81,12,3,'#322e24');
    for(let i=0;i<3;i++)rect(c,w-26,92+i*3,12-i*2,1,'#aea892');
  }
  function drawUnit(c,p,opacity){
    const [w,h]=p.spec.dibujoUnidades,x=p.x-w/2,y=p.y-h;
    c.save();c.translate(x,y);c.globalAlpha=opacity;
    if(p.dock==='cargo'){
      const key=w+'-'+p.paint;
      let art=cache.get(key);
      if(!art&&typeof document!=='undefined'){
        const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
        if(g?.createLinearGradient){
          canvas.width=w;canvas.height=h;cargo(g,w,h,p.paint);cache.set(key,art=canvas);
        }
      }
      if(art)c.drawImage(art,0,0,w,h);else cargo(c,w,h,p.paint);
    }else{
      rect(c,0,0,w,h,'#07151e');rect(c,3,3,w-6,h-7,'#304554');
      rect(c,4,3,3,h-12,'#79949a');rect(c,w-8,4,6,h-6,'#162630');
      for(let j=0;j<h-16;j+=32){
        rect(c,2,j,w-4,4,'#11212b');rect(c,3,j+1,w-6,1,'#83999c');
      }
      rect(c,0,h-13,w,9,'#162029');rect(c,1,h-12,w-2,2,'#be8636');
    }
    const l=p.beacon,dx=Math.max(3,l.x-x-9);
    rect(c,dx-2,h-28,21,10,'#101719');
    c.globalAlpha=opacity*(l.power??1);
    rect(c,dx,h-26,17,5,l.amber?'#ffae3c':'#71d5fa');rect(c,dx+1,h-25,15,2,'#fffce7');
    c.restore();
  }

  function pavement(c,cx,cy,n,T){
    c.save();
    const u=T/32;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=cx*n+i,y=cy*n+j,k=x*379+y*41;
      const bay=x>=8&&x<50&&y>=15&&y<=36;
      const box=(a,b,w,h,col)=>rect(c,i*T+a*u,j*T+b*u,w*u,h*u,col);
      const wet=rand(k);
      box(0,0,32,32,bay?(wet>.69?'#344751':'#374851'):'#142a3950');
      if(!(x%2))box(0,0,1,32,'#111b2377');
      if(!(y%3))box(0,0,32,1,'#121f2a80');
      if(bay){
        if(x>=27&&x<=31){
          box(0,0,32,32,'#699da931');
          for(let a=0;a<7;a++)box(2+Math.floor(rand(k+a)*17),Math.floor(rand(k-a)*29),3+rand(k+a)*9,1,'#bcecf839');
        }
        for(let a=0;a<8;a++)box(Math.floor(rand(k+a)*23),Math.floor(rand(k-a)*30),2+a,1,a%3?'#111a2855':'#b0cecf36');
        for(const line of [27,31])if(x===line&&y%4!==0)box(line===27?6:22,0,3,31,'#cad7cb99');
        if(x===29&&[18,22,29,34].includes(y)){
          for(let a=0;a<10;a++)box(15-a,3+a,2+a*2,1,'#cadcdb96');
          box(13,13,6,12,'#cadcdb96');
        }
        if((x===27||x===31)&&[25,27].includes(y)){
          box(x===27?12:0,y===25?0:29,20,3,'#dbab51');
          box(x===27?12:17,y===25?0:14,3,18,'#dbab51');
        }
        if((x===31&&y%7===6)||(x===27&&y%7===2)){
          box(2,8,28,17,'#73818a');box(3,9,26,15,'#0c1922');
          for(let a=0;a<6;a++)box(5+4*a,10,1,12,'#52616a');
        }
        if((x===34||x===39)&&y>=18&&y<34)box(0,0,3,32,'#b88a3c');
        if(x===36&&[23,29].includes(y))for(let a=0;a<14;a++)
          for(const d of [3,12])box(d+Math.min(a,13-a),8+a,4,1,'#afc4be');
        if([16,35].includes(y)&&x>=27&&x<=31)for(let a=0;a<8;a++)
          for(let b=0;b<2;b++)box(7-a+b*16,5+a,8,1,'#dba33d');
      }
    }
    c.restore();
  }
  const pools=new WeakMap();
  function reach(l,f){
    if(pools.has(l))return pools.get(l);
    let d=132;
    for(const b of f.boxes)if(b.x<l.x+32&&b.x+b.w>l.x-32&&b.y+b.h>l.y)d=Math.min(d,b.y-l.y);
    pools.set(l,d);return d;
  }
  function surface(c,cam,f,time,low,calm){
    const t=calm?0:time;
    c.save();
    for(const p of f.props)if(p.dock&&cam.sees(p.x,p.y,220)){
      const [w,h]=p.spec.huellaPropuesta.cajasXYWH[0].slice(2);
      const x=p.x-w/2,y=p.y;
      c.fillStyle='#03091064';c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);
      c.lineTo(x+w+22,y+15);c.lineTo(x+22,y+15);c.closePath();c.fill();
      rect(c,x-2,y-3,w+4,7,'#04091098');
    }
    rect(c,34*32,18*32,192,512,'#020b184f');
    for(const l of f.lights){
      if(!cam.sees(l.x,l.y,190))continue;
      const x=l.x,y=l.y,k=l.index??Math.floor(x/32+y),a=l.index!==undefined;
      const warm=a?l.amber:Math.floor(x/192)%3!==0;
      const power=calm ? .88:.9+.07*Math.sin(2.1*t+k)-.24*Math.max(0,Math.sin(3*t+k))**24;
      if(a)l.power=power;
      const d=reach(l,f);
      if(d<26)continue;
      const g=c.createRadialGradient(x,y,0,x,y,Math.min(84,d));
      g.addColorStop(0,warm?'#ff9d3944':'#4ad9ff51');g.addColorStop(1,'#30587100');
      c.globalAlpha=power;rect(c,x-75,y,150,Math.min(84,d),g);
      const step=a?(low?3:2):(low?8:5);
      for(let i=1;i<d-3;i+=step){
        const q=rand(k+i),w=2+q*18;
        c.globalAlpha=power*(a ? .72:.39)*(1-i/d)*(.52+.45*Math.sin(t*2.5+i*.41+k));
        const u=x-w/2+Math.floor((rand(i+k*7)-.5)*18+3*Math.sin(t+i*.3));
        rect(c,u,y+i,w,q>.7?2:1,warm?'#ffc170':'#8cecff');
        if(a){
          c.globalAlpha*=.57;
          rect(c,x-29+rand(i)*49,y+i+1,2+rand(i-3)*6,1,warm?'#ffb851':'#c6f6ff');
          rect(c,x-12+rand(i+2)*19,y+i-1,3,2,warm?'#ffd188':'#ceffff');
        }
      }
    }
    c.restore();
  }
  // Expose the walkable portion of the gallery by cutting back its roof.
  function canopy(c,player,f){
    // Suspended inspection tubes. Fade the beam over a crossing actor.
    for(const l of f.gates){
      const x=l.x-128,y=l.y-62;
      c.save();
      if(player&&Math.abs(player.x-l.x)<150&&Math.abs(player.y-y-24)<66)c.globalAlpha=.16;
      rect(c,x,y,256,20,'#06101a');rect(c,x,y+2,256,3,'#476076');
      for(let i=4;i<247;i+=16)rect(c,x+i,y+7,11,9,'#162936');
      rect(c,x+89,y+12,78,15,'#07151d');rect(c,x+94,y+16,68,7,'#4eb7cf');
      rect(c,x+98,y+17,60,4,'#dfffff');
      const g=c.createRadialGradient(l.x,y+20,0,l.x,y+20,93);
      g.addColorStop(0,'#6bdfff9e');g.addColorStop(1,'#3ebaff00');
      rect(c,x+35,y-73,186,186,g);c.restore();
    }
    c.save();
    const x=37*32+6,y=18*32;
    if(player&&player.x>x-24&&player.x<x+124&&player.y>y-99&&player.y<y+545)c.globalAlpha=.18;
    rect(c,x,y-87,92,513,'#0a141f');rect(c,x+4,y-84,85,505,'#203346');
    for(let i=0;i<501;i+=9){
      rect(c,x+4,y-82+i,85,4,'#0e1f31');rect(c,x+4,y-81+i,85,1,'#45586a');
    }
    rect(c,x+2,y-87,2,512,'#557589');
    for(const v of [19,25,32]){
      const Y=v*32-65;
      rect(c,x-18,Y,26,8,'#111b27');rect(c,x-16,Y,18,4,'#9ef6ff');
    }
    c.restore();
  }
  function rain(c,cam,f,t,low,calm){
    if(calm)return;
    c.save();c.fillStyle='#bddff2';
    const X=cam.left(),Y=cam.top(),n=low?4:6;
    for(let j=Math.floor(Y/192);j<=Math.floor((Y+cam.h)/192);j++)
      for(let i=Math.floor(X/192);i<=Math.floor((X+cam.w)/192);i++)
        for(let a=0;a<n;a++){
          const k=i*711+j*173+a,s=(rand(k)*192+t*(153+rand(k+4)*104))%192;
          const x=Math.floor(i*192+(rand(k+11)*160)+28-s*.13),y=Math.floor(j*192+s);
          if(x<X||x>=X+cam.w||y<Y||y>=Y+cam.h||covered(f,x,y)||covered(f,x-1,y+9))continue;
          c.globalAlpha=(.16+.23*rand(k+7))*Math.min(1,s/22,(192-s)/22);
          c.fillRect(x,y,1,4+a%5);
        }
    c.restore();
  }


  return {inspection,covered,pavement,drawUnit,surface,canopy,rain,placeLeaks, contains, update, drawGround, drawPipe};
});

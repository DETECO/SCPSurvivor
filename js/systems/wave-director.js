// R3. Local sector telemetry only. Entries are sampled from the existing navigation field.
G.WaveDirector=(()=>{
 const events=[[48,'Cruce',5],[65,'Columna',5],[82,'Cruce',6],
  [93,'Flancos',8],[108,'Cerco',9],[123,'Flancos',9],
  [138,'Cruce',10],[149,'Cerco',12],[161,'Flancos',11],[173,'Cerco',12]];
 let cursor,seed,time,gap,stats;
 function reset(n){
  seed=n>>>0;cursor=time=0;gap=null;
  stats={peak:0,blocked:0,recovered:0,events:[]};
 }
 const phase=t=>Math.min(3,Math.floor(t/45));
 const cap=t=>[24,38,56,80][phase(t)];
 const rate=(t,sector)=>[1.05,1.55,2.05,2.65][phase(t)]+Math.min(.45,.1*(sector-1));
 const reserve=t=>events[cursor]&&events[cursor][0]-t<=9?events[cursor][2]:0;
 function clear(x,y,r,p,ignore){
  if(G.Camera.sees(x,y,42)||Math.hypot(x-p.x,y-p.y)<170||!G.Path.reachable(x,y,p))return false;
  if(gap&&time<gap.until&&Math.cos(Math.atan2(y-p.y,x-p.x)-gap.a)>.64)return false;
  return G.World.isFree(x,y,r)&&!G.EnemyMgr.all().some(e=>e!==ignore&&!e.dead&&(e.x-x)**2+(e.y-y)**2<(r+(e.r||15)+6)**2);
 }
 // Choose an open direction at the player instead of leaving a gap facing a wall.
 function escape(p,start){
  let best=-1,a=start;
  for(let j=0;j<16;j++){
   const b=start+j*Math.PI/8,dx=Math.cos(b),dy=Math.sin(b);
   let d=8;
   while(d<=144&&G.World.isFree(p.x+d*dx,p.y+d*dy,p.r||12))d+=8;
   if(d>best){best=d;a=b;}
  }
  return a;
 }
 function tick(t,p,spawn){
  time=t;stats.peak=Math.max(stats.peak,G.EnemyMgr.count);
  if(!events[cursor]||t<events[cursor][0])return;
  const [due,kind,size]=events[cursor++];
  if(t-due>2)return; // never dump several missed waves in a single update
  const start=((seed%16)+cursor*5)*Math.PI/8;
  const a=escape(p,start);
  gap={a,until:t+4};
  const record={due,kind,size,placed:0,gap:a};
  stats.events.push(record);
  const C=G.Camera;
  // Probe a bounded fan just beyond the view, then one deeper row.
  for(let row=0;row<3&&record.placed<size;row++){
   for(let j=0;j<size&&record.placed<size;j++){
    const spread=(j/(size-1)-.5);
    const angle=a+Math.PI+(kind==='Cerco'?spread*4.25:kind==='Flancos'?
     (j%2?1:-1)*(1.52+spread*.82):spread*(kind==='Cruce'?1.04:.52))+(row-1)*.10;
    const dx=Math.cos(angle),dy=Math.sin(angle),pad=50+row*49;
    const distance=Math.min((C.w/2+pad)/Math.abs(dx),(C.h/2+pad)/Math.abs(dy));
    const x=C.x+dx*distance,y=C.y+dy*distance;
    if(spawn({x,y,kind,dx:-dx,dy:-dy,until:t+12}))record.placed++;
   }
  }
  stats.blocked+=size-record.placed;
 }
 // A crossing retains its heading only on an unobstructed lane. Collision, attack
 // telegraphs and movement speed remain owned by the original enemy controllers.
 function lane(e,p){
  const q=e.waveEntry,r=e.r||14;
  if(time<q.until&&time<180&&Math.hypot(e.x-p.x,e.y-p.y)>72){
   let d=4;
   while(d<=24&&G.World.isFree(e.x+d*q.dx,e.y+d*q.dy,r))d+=4;
   if(d>24)return [q.dx,q.dy];
  }
  e.waveEntry=null;return null;
 }
 return {reset,cap,rate,reserve,clear,tick,lane,get stats(){return stats},
  get warning(){const ev=events[cursor];return ev&&ev[0]-time<=2?'⚠ '+ev[1]:''}};
})();

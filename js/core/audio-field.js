/* F2: original, non-musical procedural game sound effects. No gameplay RNG. */
G.AudioField=(()=>{
 const RATE=22050, TAU=2*Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 // duration, body frequency, ending body, noise, body, metallic resonance, decay
 const profiles=Object.freeze({
  pistol:[.21,185,74,.57,.49,1200,15],smg:[.13,260,110,.62,.27,1650,24],shotgun:[.43,104,42,.71,.65,740,10],
  baton:[.18,170,64,.24,.65,330,17],AR01:[.29,310,95,.38,.32,800,11],CC04:[.31,535,195,.56,.17,2630,9],
  IN03:[.31,112,61,.77,.17,470,7],FR07:[.52,155,39,.69,.58,1140,12],PE04:[.48,194,48,.66,.55,510,8],
  RU04:[.29,385,92,.31,.29,1880,13],TE01:[.28,760,1220,.14,.47,3200,8],AN09:[.72,148,43,.18,.57,860,5],F24:[.33,525,174,.32,.52,2180,8],
  reload:[.28,170,100,.39,.13,1950,11],reloadDone:[.18,260,105,.38,.12,1360,15],impact:[.15,138,51,.28,.47,780,21],explosion:[.68,83,31,.72,.58,430,6],
  hurt:[.27,128,41,.24,.51,320,10],faint:[.25,156,52,.37,.32,620,11],hungryBreath:[.86,66,42,.49,.45,292,3.2],
  hungryOpen:[1.05,99,41,.63,.56,490,3.4],hungrySnap:[.38,140,43,.66,.49,1100,9],hungryDown:[.82,88,26,.44,.53,345,4],
  supply:[.79,170,70,.32,.28,1250,5.4],riftOpen:[1.18,184,55,.42,.51,1180,3.1],rift:[.91,120,275,.31,.48,780,4],
  boss:[1.3,96,33,.49,.61,365,2.8],bossDown:[1.12,132,43,.38,.58,960,3],levelup:[.48,510,1050,.12,.35,2100,6.5],
  click:[.075,520,180,.26,.18,1920,32],select:[.18,440,720,.17,.26,1720,12],back:[.12,400,220,.18,.18,1430,21],
  confirm:[.27,440,860,.11,.29,1800,8],error:[.22,160,74,.19,.36,550,9],pause:[.21,300,120,.15,.27,890,10],
  xp:[.09,1000,1480,.04,.19,2730,32],coin:[.23,720,1450,.13,.29,2280,13],heal:[.43,280,750,.07,.35,1490,6],
  chest:[.51,235,88,.41,.28,1550,6],gachaScan:[.53,420,980,.13,.31,2500,5],gachaOpen:[.73,160,70,.44,.35,1180,5],
  gachaCommon:[.48,390,570,.11,.37,1300,6],gachaRare:[.71,440,920,.13,.42,1840,4.7],gachaEpic:[1.22,280,1170,.23,.48,2400,3],
  breath:[.78,72,52,.35,.21,420,4],creature:[.93,53,34,.42,.34,280,3],sentinel:[.59,122,73,.24,.38,940,5],radio:[.35,460,320,.43,.16,1430,8],
  step1:[.14,107,43,.26,.35,460,16],step2:[.17,142,45,.28,.43,1270,14],step3:[.19,95,40,.47,.23,650,12],step4:[.14,123,48,.23,.32,685,16]
 });
 const alias={AF01:'pistol',shot:'pistol',hit:'impact',break:'impact',shiny:'gachaRare',shinyGet:'gachaEpic',legend:'gachaEpic',biome:'rift',buy:'confirm',surge:'explosion',grass:'step3',ball:'impact',shake:'click'};
 function hash(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
 function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296*2-1;};}
 function key(name,opts={}){if(name==='shot')return profiles[opts.model]?opts.model:alias[opts.model]||(opts.kind==='melee'?'baton':'pistol');return profiles[name]?name:alias[name]||null;}
 function render(id){
  const [dur,f0,f1,nv,bv,metal,decay]=profiles[id],n=Math.round(dur*RATE),data=new Float32Array(n),rng=random(hash(id));
  let slow=0,fast=0,phase=0;let peak=0;
  for(let i=0;i<n;i++){
   const t=i/RATE,u=i/n,r=rng();slow+=.065*(r-slow);fast+=.51*(r-fast);
   phase+=TAU*(f1+(f0-f1)*Math.exp(-u*7))/RATE;
   const edge=Math.min(1,t/.003)*Math.min(1,(dur-t)/.032),env=Math.exp(-decay*t)*edge;
   const body=(Math.sin(phase)+.22*Math.sin(phase*2.03))*bv;
   const texture=(fast-slow)*nv*(.72+.28*Math.sin(TAU*17*t));
   const ring=Math.sin(TAU*metal*t+.19*Math.sin(TAU*metal*.31*t))*.095*Math.exp(-t*19);
   const tail=(.32*slow+.17*Math.sin(phase*.48))*bv*Math.exp(-t*4.4)*edge;
   const v=(body+texture+ring)*env+tail;data[i]=v;peak=Math.max(peak,Math.abs(v));
  }
  const scale=.74/Math.max(.74,peak);for(let i=0;i<n;i++)data[i]*=scale;
  return data;
 }
 // Four continuous, non-musical acoustic textures, plus dimensional room.
 const ambientProfiles=[[60,120,0.11,.014],[44,88,.15,.022],[31,67,.035,.12],[55,109,.08,.037],[37,73,.12,.09]];
 function ambientRender(map){
  const rate=12000,seconds=4,n=rate*seconds,data=new Float32Array(n),rng=random(0x51fc+map*17),p=ambientProfiles[map-1]||ambientProfiles[0];let lp=0,hp=0;
  for(let i=0;i<n;i++){const t=i/rate,r=rng();lp+=.019*(r-lp);hp+=.22*(r-hp);const mod=.63+.23*Math.sin(TAU*.5*t)+.14*Math.sin(TAU*.75*t);data[i]=(.15*lp+.065*(hp-lp))*mod + p[2]*(Math.sin(TAU*p[0]*t)+.21*Math.sin(TAU*p[1]*t))*.35 + p[3]*(hp-lp)*(.55+.45*Math.sin(TAU*.25*t));}
  // Crossfade tail into head, then natively loop from the overlap boundary.
  const seam=rate/4;for(let i=1;i<seam-1;i++){const u=i/(seam-1);data[n-seam+i]=data[n-seam+i]*(1-u)+data[i]*u;}data[n-1]=data[seam-1];
  return {data,rate,loopStart:.25};
 }
 function create(ctx,bus){
  const cache=new Map(),ambientCache=new Map(),voices=new Set(),rng=random(0x8ac318),last=new Map();let current=null,retiring=null,clock=0,px=null,py=null,walk=0,scan=0,creatureGap=0,sector=0;
  const get=id=>{if(!cache.has(id)){const d=render(id),b=ctx.createBuffer(1,d.length,RATE);b.getChannelData(0).set(d);cache.set(id,b);}return cache.get(id);};
  const priority=new Set(['boss','bossDown','riftOpen','hungryOpen','supply','levelup','gachaEpic','gachaRare','hurt','confirm','error']);
  const gap=id=>id==='impact'?0.055:id==='xp'?0.075:id==='smg'||id==='IN03'?0.09:id.startsWith('step')?.19:.07;
  function play(name,opts={}){
   const id=key(name,opts);if(!id)return false;
   if(ctx.state!=='running')return true;
   const t=ctx.currentTime,important=priority.has(id);
   if(t-(last.get(id)??-100)<gap(id))return true;
   if(voices.size>=(important?14:10))return true;
   last.set(id,t);const source=ctx.createBufferSource(),gain=ctx.createGain(),nodes=[source,gain];source.buffer=get(id);
   source.playbackRate.value=1+rng()*.065;gain.gain.value=clamp(opts.volume??.36,0,1);source.connect(gain);let out=gain;
   if(opts.occluded&&ctx.createBiquadFilter){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=850;f.Q.value=.6;out.connect(f);out=f;nodes.push(f);}
   if(Number.isFinite(opts.pan)&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=clamp(opts.pan,-.85,.85);out.connect(p);out=p;nodes.push(p);}
   out.connect(opts.bus||bus);voices.add(source);source.onended=()=>{voices.delete(source);for(const n of nodes)n.disconnect();};source.start();return true;
  }
  function stopAmbient(){if(!current)return;const old=current;current=null;if(retiring){try{retiring.source.stop();}catch{}retiring.source.disconnect();retiring.gain.disconnect();}retiring=old;const t=ctx.currentTime;old.gain.gain.setTargetAtTime(.0001,t,.055);try{old.source.stop(t+.32);}catch{};}
  function getAmbient(map){
   let entry=ambientCache.get(map);if(!entry){const a=ambientRender(map),b=ctx.createBuffer(1,a.data.length,a.rate);b.getChannelData(0).set(a.data);entry={b,loopStart:a.loopStart};ambientCache.set(map,entry);}
   return entry;
  }
  // Warm one buffer per idle slot in the lobby to reduce first-use frame spikes.
  const warmQueue=[1,'pistol','impact','reload','reloadDone','xp','levelup',2,'smg','shotgun',3,'gachaCommon','gachaRare',4,'gachaEpic',5];
  let warming=false;
  function warm(allowed){
   if(warming||!warmQueue.length||!allowed())return;
   warming=true;
   const reserve=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:350}):setTimeout(()=>fn({didTimeout:true}),45);
   function job(deadline){
    if(!allowed()){warming=false;return;}
    if(!deadline.didTimeout&&deadline.timeRemaining()<12){reserve(job);return;}
    const key=warmQueue.shift();try{typeof key==='number'?getAmbient(key):get(key);}catch{}
    if(warmQueue.length)reserve(job);else warming=false;
   }
   reserve(job);
  }
  function environment(map){if(current?.map===map)return;stopAmbient();if(!map||ctx.state!=='running')return;
   const entry=getAmbient(map);
   const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=entry.b;source.loop=true;source.loopStart=entry.loopStart;source.loopEnd=entry.b.duration;gain.gain.value=0;source.connect(gain).connect(bus);gain.gain.setTargetAtTime(.18,ctx.currentTime,.35);const state={map,source,gain};current=state;source.onended=()=>{source.disconnect();gain.disconnect();if(retiring===state)retiring=null;if(current===state)current=null;};source.start(0,entry.loopStart);
  }
  function scene({active,map,sector:serial,player,enemies,blocked,dt}){
   if(!active||!player||ctx.state!=='running'){environment(0);px=py=null;walk=scan=creatureGap=0;return;}
   environment(map);if(sector!==serial){sector=serial;px=py=null;walk=scan=creatureGap=0;}
   dt=clamp(dt||0,0,.1);clock+=dt;creatureGap=Math.max(0,creatureGap-dt);scan+=dt;
   if(px!==null){const moved=Math.hypot(player.x-px,player.y-py);walk=moved<40?walk+moved:0;if(walk>40){walk%=40;play('step'+Math.min(map,4),{volume:.19,pan:0});}}px=player.x;py=player.y;
   if(scan<.45||creatureGap>0)return;scan=0;let nearest=null,dist=230;
   for(const e of enemies||[]){if(!e||e.dead||!Number.isFinite(e.x)||!Number.isFinite(e.y))continue;const d=Math.hypot(e.x-px,e.y-py);if(d<dist){nearest=e;dist=d;}}
   if(!nearest)return;const dx=nearest.x-px,dy=nearest.y-py;let occluded=false;
   if(blocked)for(let i=1;i<8;i++)if(blocked(px+dx*i/8,py+dy*i/8)){occluded=true;break;}
   const id=nearest.boss?'sentinel':nearest.def?.monsterId||nearest.def?.behavior==='hungry'?'creature':'breath';
   play(id,{pan:dx/180,volume:(1-dist/260)*(occluded?.28:.49),occluded});creatureGap=2.1;
  }
  return {play,scene,stopAmbient,warm,debug:()=>({voices:voices.size,cached:cache.size,ambient:current?.map||0,ambientCached:ambientCache.size})};
 }
 return Object.freeze({profiles,key,render,ambientRender,create});
})();

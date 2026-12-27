// A transient visual at a confirmed admission. No actors, timers or RNG.
G.SpawnSeam=(()=>{
  const active=[],life=1.18,TAU=Math.PI*2;
  const core='#090611',rim='#efe7ff',violet='#be94ef',amber='#ffc16d';
  const calm=()=>!!G.Settings?.get?.('calm');
  const quality=()=>G.Settings?.fx??1;
  const limit=()=>calm()?2:quality()===0?2:quality()===1?4:6;
  function clear(){active.length=0}
  function prune(t,n){
    while(active.length&&(active.length>n||t-active[0].at>=life))active.shift();
  }
  function open(e,t){
    prune(t,limit()-1);
    active.push({x:Math.round(e.x),y:Math.round(e.y),at:t,phase:(e.x*3+e.y*7)%43});
  }
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  function paint(c,s,age,q,quiet){
    const {x,y,phase}=s,clock=quiet?0:age;
    const brightness=smooth((age+.035)/.16)*smooth((life-age)/.43)*(quiet ? .48:1);
    const spread=quiet ? .23:smooth(age/.34)*smooth((1.04-age)/.54);
    const height=quiet?53:Math.round(62*(.68+.32*smooth(age/.18))*smooth((life-age)/.48));
    const box=(dx,dy,w,h,color,alpha)=>{
      c.globalAlpha=brightness*alpha;c.fillStyle=color;
      c.fillRect(x+Math.round(dx),y+Math.round(dy),w,h);
    };
    // Reflected fragments break up towards the bottom of the wet patch.
    for(let i=0;i<(q?9:4);i++){
      const u=i*1.7+phase,half=Math.round((2+spread*6)*(1-i*.06));
      box(-half+Math.sin(u+clock*2.4)*3,2+i*2,half*2,1,i%3? violet:rim,.38-i*.035);
    }
    const rows=q===2?19:q?14:11;
    for(let i=0;i<rows&&height>0;i++){
      const v=i/rows,k=Math.sin(Math.PI*v),u=clock*4+phase+i;
      const dy=-height+Math.floor(height*v),h=Math.floor(height*(i+1)/rows)-Math.floor(height*v);
      if(!h)continue;
      const j=Math.round(1.4*Math.sin(v*12+phase)+k*1.2*Math.cos(i*1.67+clock*2));
      const w=Math.round(spread*k*(1+8*v)*1.7);
      if(q)box(j-w-6,dy,2*w+13,h,violet,.10*k);
      box(j-w-2,dy,2*w+5,h,violet,.25+.17*k);
      box(j-w,dy,2*w+1,h,core,.98);
      box(j-w-1,dy,1,h,rim,.68+.20*Math.sin(u));
      box(j+w+1,dy,1,h,violet,.72+.20*Math.cos(u));
      if(q&&!quiet&&i%3===1){
        const side=i%2?1:-1;
        box(j+side*(w+3+2*k),dy-1,1,3,rim,.56*k);
        box(j+side*(w+5+2*k),dy-3,2,2,violet,.42*k);
      }
    }
    if(!quiet&&q)for(let i=0;i<(q===2?9:4);i++){
      const a=i*2.4+phase,rise=(age*.83+i*.37)%1;
      const u=Math.cos(a+rise*TAU*.15)*(7+rise*16);
      box(u,-2-rise*(13+i%4*10),i%3?1:2,2,amber,.87*Math.sin(rise*Math.PI));
    }
  }
  function draw(ctx,t){
    if(!active.length)return;
    prune(t,limit());
    const quiet=calm(),q=quiet?0:quality();
    for(const s of active){
      if(t<s.at||!G.Camera.sees(s.x,s.y-22,43))continue;
      ctx.save();paint(ctx,s,t-s.at,q,quiet);ctx.restore();
    }
  }
  return {open,draw,clear,get count(){return active.length}};
})();

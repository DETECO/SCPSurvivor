/* Render-only pixels. All movement is derived from the existing copy flash timer. */
G.WeaponParticles=(()=>{
 'use strict';
 const styles=Object.freeze({
  pistol:{kind:'spark',colors:['#fff1b3','#ffac52','#d46d36'],count:5,life:.16},
  smg:{kind:'spark',colors:['#fff1ba','#f6ba62','#b77541'],count:4,life:.16},
  shotgun:{kind:'fan',colors:['#fff1b6','#f8a750','#aa6841'],count:8,life:.16},
  baton:{kind:'glint',colors:['#edf3dc','#aebeb2'],count:4,life:.16},
  AR01:{kind:'smoke',colors:['#f3ce83','#aa8e68','#718080'],count:5,life:.16},
  CC04:{kind:'glint',colors:['#e4f1ff','#9fbad4'],count:6,life:.16},
  IN03:{kind:'fan',colors:['#ffe39b','#ff943e','#c75029'],count:8,life:.16},
  FR07:{kind:'spark',colors:['#f4e2ff','#c799ec','#9474b7'],count:5,life:.16},
  PE04:{kind:'smoke',colors:['#ffe3a3','#e99950','#809090'],count:7,life:.16},
  RU04:{kind:'chip',colors:['#dfebbc','#a5bf84'],count:4,life:.16},
  TE01:{kind:'ion',colors:['#ddffff','#65e6f1','#259eae'],count:6,life:.12},
  AN09:{kind:'clock',colors:['#e9d9ff','#b79be8','#8464b4'],count:12,life:.16},
  F24:{kind:'glint',colors:['#e2ffff','#8adce9','#609eae'],count:6,life:.16}
 });
 function draw(ctx,model,origin,angle,flash,n){
  const s=styles[model];if(!s||!origin||!Number.isFinite(origin.x)||!Number.isFinite(origin.y)||!Number.isFinite(angle)||!(flash>0)||!(n>0))return false;
  const remaining=Math.min(1,flash/s.life),age=1-remaining,u=n/32;
  ctx.save();ctx.translate(origin.x,origin.y);ctx.rotate(angle);ctx.scale(u,u);
  ctx.globalAlpha*=Math.min(1,remaining*2.5);
  if(s.kind==='clock'){
   const r=2+age*9;
   for(let i=0;i<12;i++){
    ctx.save();ctx.rotate(i*Math.PI/6);ctx.fillStyle=s.colors[i%3];
    ctx.fillRect(r,-.5,i%3===0?2:1,1);ctx.restore();
   }
  }else{
   for(let i=0;i<s.count;i++){
    // Fixed offsets keep rendering independent of gameplay randomness.
    const k=(i*7%11)/10,sign=i%2?1:-1;
    ctx.fillStyle=s.colors[i%s.colors.length];
    if(s.kind==='glint'){
     ctx.fillRect(-2+age*4,sign*(1+k*3+age*3),2,1);
    }else if(s.kind==='ion'){
     ctx.fillRect(1+age*(3+k*8),sign*(1+k*2),2,1);
    }else if(s.kind==='smoke'){
     ctx.fillRect(1+age*(3+k*6),sign*(1+k*3),1+k*2,1+k*2);
    }else{
     const spread=s.kind==='fan'?5:2.5;
     ctx.fillRect(1+age*(2+k*9),sign*k*spread*(.5+age),s.kind==='chip'?1:2,1);
    }
   }
  }
  ctx.restore();return true;
 }
 return Object.freeze({draw,styles});
})();

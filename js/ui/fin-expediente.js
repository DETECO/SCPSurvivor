/* Fin de expedición — presentation only; never mutates the result or gameplay RNG. */
G.FinExpediente=(()=>{
 'use strict';
 const el=id=>document.getElementById(id),photos=['caida-1.webp','caida-2.webp','caida-3.webp'];
 const path='assets/ui/fin-expediente/';
 const fields=[['result-time','elapsed',true],['result-kills','kills'],['result-level','level'],['result-waves','wavesCompleted'],['result-bosses','bossesDefeated'],['result-evaded','bossesEvaded']];
 let active=false,lastPhoto=-1,clock=0,revision=0,observed=null,visualState=(Date.now()>>>0)||1;
 const reduced=()=>G.Settings?.get?.('calm')===true||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 function randomVisual(){
  if(globalThis.crypto?.getRandomValues){const b=new Uint32Array(1);globalThis.crypto.getRandomValues(b);return b[0]/4294967296;}
  visualState^=visualState<<13;visualState^=visualState>>>17;visualState^=visualState<<5;return (visualState>>>0)/4294967296;
 }
 function selectPhoto(){
  const available=photos.map((_,i)=>i).filter(i=>i!==lastPhoto);
  lastPhoto=available[Math.min(available.length-1,Math.floor(randomVisual()*available.length))];return photos[lastPhoto];
 }
 function mapId(){
  const raw=String(G.World?.fixture?.p1full?.id??'').trim();
  const m=raw.match(/^(?:M)?0?([1-4])$/i);return m?'M0'+m[1]:null;
 }
 function context(player,s){
  return {map:mapId(),sector:s.sector,soldier:player?.soldierId,
   rift:!!(s.dimension||s.dimensional||G.RiftExpedition?.state?.active||G.RiftExpedition?.practice||G.DimensionalRifts?.directTest)};
 }
 function number(v){return Number.isFinite(v)?Math.max(0,Math.floor(v)):null;}
 function time(v){if(v===null)return '—';return String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0');}
 function label(v,isTime){return isTime?time(v):v===null?'—':String(v);}
 function cancel(){
  revision++;if(clock&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(clock);clock=0;
 }
 function close(){
  if(!active)return;
  active=false;cancel();const panel=el('field-result'),image=el('result-photo');
  panel.hidden=true;image.removeAttribute('src');image.hidden=true;image.onerror=null;image.onload=null;
 }
 function setPhoto(eligible,photo,version){
  const im=el('result-photo'),frame=el('result-evidence'),status=el('result-photo-status'),cap=el('result-photo-caption');
  im.hidden=true;im.removeAttribute('src');im.onerror=null;im.onload=null;
  frame.dataset.photo='none';status.hidden=false;cap.hidden=true;
  if(!eligible)return;
  im.onerror=()=>{if(version!==revision||!active)return;im.hidden=true;frame.dataset.photo='none';status.hidden=false;cap.hidden=true;};
  im.onload=()=>{if(version!==revision||!active)return;im.hidden=false;frame.dataset.photo='ready';status.hidden=true;cap.hidden=false;};
  frame.dataset.photo='loading';im.src=path+photo;
 }
 function renderNumbers(r,animate){
  const vals=fields.map(([id,key,isTime])=>({node:el(id),value:number(r[key]),isTime}));
  for(const x of vals){x.node.textContent=label(x.value,x.isTime);x.node.parentElement.setAttribute('aria-label',label(x.value,x.isTime));}
  if(!animate||typeof requestAnimationFrame!=='function')return;
  const token=revision;let start=null;
  function frame(now){
   if(!active||token!==revision)return;
   if(start===null)start=now;const u=Math.min(1,(now-start)/440),e=1-(1-u)*(1-u)*(1-u);
   for(const x of vals)if(x.value!==null)x.node.textContent=label(Math.floor(x.value*e),x.isTime);
   if(u<1)clock=requestAnimationFrame(frame);
   else {clock=0;for(const x of vals)x.node.textContent=label(x.value,x.isTime);}
  }
  for(const x of vals)if(x.value!==null)x.node.textContent=label(0,x.isTime);
  clock=requestAnimationFrame(frame);
 }
 function show(player,s){
  if(active||!s.result)return;
  active=true;cancel();const r=s.result,here=context(player,s),prev=observed;
  const map=here.map,death=r.reason==='death',success=r.reason==='extracted';
  const eligible=death&&here.soldier==='guard'&&map==='M01'&&!here.rift&&
   !!prev&&prev.map===map&&prev.sector===r.sector&&prev.soldier==='guard'&&!prev.rift;
  const panel=el('field-result'),title=el('result-title');
  panel.dataset.outcome=death?'death':success?'success':'other';panel.dataset.motion=reduced()?'off':'on';
  title.textContent=death?'Has caído':success?'Extracción completada':'Expedición terminada';
  el('result-map').textContent=map||'—';el('result-sector').textContent='Sector '+(number(r.sector)??'—');
  el('result-photo-status').textContent=success?'Extracción registrada':'Sin registro fotográfico del incidente';
  el('result-time-label').textContent=death?'Tiempo de supervivencia':'Tiempo de expedición';
  // This technical expedition has no persistent reward grant, as in the previous panel.
  el('result-note').hidden=false;
  setPhoto(eligible,eligible?selectPhoto():null,revision);
  renderNumbers(r,!reduced());panel.hidden=false;
  title.focus?.({preventScroll:true});
 }
 function tick(player,s){
  if(s.phase==='finished'){show(player,s);return;}
  close();observed=context(player,s);
 }
 function reset(){close();observed=null;}
 return {tick,reset,close};
})();

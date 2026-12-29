/* Fin de expedición — presentation only; never mutates the result or gameplay RNG. */
G.FinExpediente=(()=>{
 'use strict';
 const el=id=>document.getElementById(id),photos=['caida-1.webp','caida-2.webp','caida-3.webp'];
 const path='assets/ui/fin-expediente/';
 const fields=[['result-time','elapsed',true],['result-kills','kills'],['result-level','level'],['result-waves','wavesCompleted'],['result-bosses','bossesDefeated'],['result-evaded','bossesEvaded']];
 let lastFrame=null,incident=null;
 let active=false,lastPhoto=-1,clock=0,revision=0,visualState=(Date.now()>>>0)||1;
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
 function recordFrame(canvas,fixture){
  if(lastFrame?.canvas!==canvas||lastFrame?.fixture!==fixture)lastFrame={canvas,fixture};
 }
 function capture(){
  incident=null;
  const fixture=G.World?.fixture;
  if(!lastFrame||lastFrame.fixture!==fixture)return;
  const source=lastFrame.canvas;
  if(!source.width||!source.height)return;
  try {
   const photo=document.createElement('canvas');
   photo.width=576;photo.height=324;
   const sw=Math.min(source.width,source.height*16/9);
   const sh=Math.min(source.height,source.width*9/16);
   const ctx=photo.getContext('2d');
   if(!ctx)return;
   ctx.drawImage(source,(source.width-sw)/2,(source.height-sh)/2,sw,sh,0,0,photo.width,photo.height);
   const url=photo.toDataURL('image/jpeg',.85);
   if(url.startsWith('data:image/'))incident={url,map:mapId(),rift:!!G.RiftExpedition?.active};
  } catch (_) {
   // Restricted or unavailable canvas export uses an approved illustration.
  }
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
 function setPhoto(death,photo,version){
  const im=el('result-photo'),frame=el('result-evidence'),status=el('result-photo-status'),cap=el('result-photo-caption');
  im.hidden=true;im.removeAttribute('src');im.onerror=null;im.onload=null;
  frame.dataset.photo='none';status.hidden=false;cap.hidden=true;
  if(!death)return;
  const activePhoto=photo?{src:photo.url,caption:'Último fotograma de la partida',type:'capture'}:null;
  let fallback=null,attempts=0;
  function load(source){
   frame.dataset.photo='loading';
   im.onload=()=>{
    if(version!==revision||!active)return;
    im.hidden=false;frame.dataset.photo=source.type;status.hidden=true;
    cap.textContent=source.caption;cap.hidden=false;
   };
   im.onerror=()=>{
    if(version!==revision||!active)return;
    if(attempts<photos.length){loadFallback();return;}
    im.hidden=true;frame.dataset.photo='none';status.hidden=false;
   };
   im.src=source.src;
  }
  function loadFallback(){
   fallback??=photos.indexOf(selectPhoto());
   const selected=photos[(fallback+attempts++)%photos.length];
   load({src:path+selected,caption:'Ilustración de soldado caído',type:'illustration'});
  }
  if(activePhoto)load(activePhoto);else loadFallback();
 }
 function renderNumbers(r,animate){
  const directed=G.MapTrial?.directed===true;
  el('result-wave-label').textContent=directed?'Sectores superados':'Oleadas';
  const vals=fields.map(([id,key,isTime])=>({node:el(id),value:number(r[directed&&key==='wavesCompleted'?'sectorsCompleted':key]),isTime}));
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
  active=true;cancel();const r=s.result,photo=incident;
  incident=null;
  const map=photo?.rift?'Recinto':photo?.map||mapId();
  const death=r.reason==='death',success=r.reason==='extracted';
  const panel=el('field-result'),title=el('result-title');
  panel.dataset.outcome=death?'death':success?'success':'other';panel.dataset.motion=reduced()?'off':'on';
  title.textContent=death?'Has caído':success?'Extracción completada':'Expedición terminada';
  el('result-map').textContent=map||'—';el('result-sector').textContent='Sector '+(number(r.sector)??'—');
  el('result-photo-status').textContent=success?'Extracción registrada':'Sin registro fotográfico del incidente';
  el('result-time-label').textContent=death?'Tiempo de supervivencia':'Tiempo de expedición';
  // This technical expedition has no persistent reward grant, as in the previous panel.
  el('result-note').hidden=false;
  setPhoto(death,photo,revision);
  renderNumbers(r,!reduced());panel.hidden=false;
  title.focus?.({preventScroll:true});
 }
 function tick(player,s){
  if(s.phase==='finished'){show(player,s);return;}
  close();
 }
 function reset(){close();lastFrame=null;incident=null;}
 return {tick,reset,close,capture,recordFrame};
})();

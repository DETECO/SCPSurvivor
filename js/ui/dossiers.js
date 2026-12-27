/* L1. Presentation only. No card factories, selection, RNG or stat mutations. */
G.LevelFiles=(()=>{
 const base='assets/ui/dossiers/';
 const families={arms:['Armamento','#ffbc54'],tech:['Tecnología','#64ebec'],life:['Supervivencia','#b5eb79'],rift:['Anomalía','#d4aeff'],aid:['Apoyo táctico','#ff966d']};
 const stats={
  health:['Vitalidad','life','+20 vida','+40 vida'],
  protection:['Protección','life','+6 pts protección','+12 pts protección'],
  recovery:['Recuperación','life','+0,6 vida/s','+1,5 vida/s'],
  power:['Potencia','arms','+10% daño','+20% daño'],
  mobility:['Movilidad','tech','+7% velocidad','+10% velocidad'],
  cadence:['Cadencia','tech','−8% intervalo','−12% intervalo'],
  learning:['Aprendizaje','tech','+12% XP','+30% XP'],
  collection:['Recolección','tech','+20% radio','+50% radio']
 };
 const extras={
  pistol:'Tras recarga, tiro extra al 40%',smg:'6.º tiro, −50% dispersión',shotgun:'3.er tiro, +1 perdigón',
  baton:'4.º golpe, +1 blanco',AR01:'3.ª granada, radio 64 → 80',CC04:'4.º corte, 180° y 5 blancos',
  IN03:'6.ª emisión, +1 blanco',FR07:'3.er tiro, +1 perforación',PE04:'2.º misil, radio 80 → 96',
  RU04:'3.er tiro, recarga al impactar',TE01:'4.º haz, +1 blanco en línea',AN09:'3.er pulso, +2 blancos'
 };
 const fmt=n=>String(+n.toFixed(2)).replace('.',',');
 function describe(card,pl){
  const [type,key]=card.key.split(':'),A=G.PlayableArsenal;
  if(card.key==='weapon:arsenal'){
   const list=(pl.fieldWeapons||[]).filter(A.canUpgrade);
   if(list.length!==1)return list.length?{family:'arms',icon:'arsenal',name:'Arma al azar',rank:list.length+' elegibles',effect:'+1 nivel a una copia'}:null;
   const w=list[0],n=A.rank(w),d=A.get(w.model),next=n+1;
   const pic=['smg','shotgun','baton'].includes(d.id)?'assets/ui/armory-014/'+d.id:'assets/menus/approved-weapons-arm-vis-r1/'+d.artId;
   const change=['','','+15% daño base','−10% intervalo','+15% alcance','Daño base +15% → +30%',extras[d.id]||d.extra];
   return {family:'arms',icon:'arsenal',name:d.name,rank:'NV '+n+' → '+(next===6?'MAX':next),bars:next,weapon:pic+'-32.png',effect:change[next],detail:next===6?d.extra:''};
  }
  if(type==='general'&&stats[key]){
   const [name,family,normal,extra]=stats[key],rank=(pl.tempStats?.[key]||0)+1;
   return {name,family,icon:key,rank:rank===6?'EXTRA':rank+'/5',bars:rank,effect:rank===6?extra:normal};
  }
  if(type==='tactical'&&stats[key])return {name:stats[key][0],family:'aid',icon:key,rank:'15 s · Reemplaza',effect:{power:'+25% daño',mobility:'+15% velocidad',protection:'+15 pts protección'}[key],detail:card.desc};
  if(type==='rift-power'){
   const p=G.RiftPowers.catalog.find(x=>x.id===key),i=G.RiftPowers.state.owned.find(x=>x.id===key)?.rank;
   if(!p||!i||i>=6)return null;
   const lines=[];
   for(const [field,label] of Object.entries({damage:'Daño base',interval:'Intervalo (s)',radius:'Radio',range:'Alcance',maxTargets:'Blancos',duration:'Duración (s)',projectiles:'Proyectiles',pushDistance:'Empuje'})){
    const a=p[field+'ByRank'];if(a&&a[i]!==a[i-1])lines.push(label+' '+fmt(a[i-1])+' → '+fmt(a[i]));
   }
   return {name:p.name,family:'rift',icon:'rift',rank:i===5?'EXTRA':(i+1)+'/5',bars:i+1,effect:lines.join(' · ')||'Efecto especial',detail:card.desc};
  }
  return null;
 }
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const svg=(h,body)=>'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 360 '+h+'" aria-hidden="true" focusable="false" font-family="Arial, sans-serif">'+body+'</svg>';
 const image=(src,x,y,w,h)=>'<image xlink:href="'+esc(src)+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none" style="image-rendering:pixelated"/>';
 const texture=id=>'<pattern id="'+id+'" width="104" height="104" patternUnits="userSpaceOnUse">'+image(base+'grain.png',0,0,104,104)+'</pattern>';
 function label(text,x,y,size,color,weight=700){
  return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'">'+esc(text)+'</text>';
 }
 function lines(text,limit){
  const a=[''];for(const word of text.split(' ')){const i=a.length-1;if(a[i]&&a[i].length+word.length+1>limit)a.push(word);else a[i]+=(a[i]?' ':'')+word}return a;
 }
 function header(level){
  return svg(118,'<defs>'+texture('lvPaper')+'</defs><g fill="none" stroke="#d2b28a" stroke-width="1.7"><circle cx="33" cy="25" r="15"/><circle cx="33" cy="25" r="7"/><path d="M33 6v14m-4 -4 4 4 4 -4M16 35l12 -7 -2 6m2 -6 -6 -1M50 35l-12 -7 6 -1m-6 1 2 6M58 12v25"/></g>'+
    label('EXPEDIENTES',68,23,11,'#d8ba96')+label('ANÓMALOS',68,36,11,'#d8ba96')+
    '<path fill="#c27132" d="M163 32l8 -13h5l-8 13zm8 0 8 -13h5l-8 13zm8 0 8 -13h5l-8 13z"/>'+
    '<g transform="rotate(-2 140 65)"><path id="lvTape" d="M7 47l5 2 2 -3 247 -1 -4 40 -244 2 -4 -4 2 -6 -3 -2 3 -8 -4 -6 3 -5z" fill="#dfbc8b"/><path d="M15 48H250V84H15Z" fill="url(#lvPaper)" opacity=".2"/><path stroke="#984326" stroke-width="2" d="M22 81h65"/>'+
    '<g transform="translate(19 0) scale(.84 1)">'+label('NIVEL '+level+' ALCANZADO',0,74,Math.max(15,22-String(level).length),'#201912',900)+'</g>'+'</g>'+
    '<g transform="rotate(9 301 49)"><rect x="259" y="11" width="88" height="76" fill="#100e0c"/><rect x="257" y="8" width="88" height="75" fill="#a88964"/>'+image(base+'photo.png',261,12,80,64)+
    '<path d="M288 7v21a6 6 0 0 0 12 0V4a8 8 0 0 0 -16 0v21" fill="none" stroke="#342118" stroke-width="4"/><path d="M288 7v21a6 6 0 0 0 12 0V4a8 8 0 0 0 -16 0v21" fill="none" stroke="#ebbb7c" stroke-width="1.5"/></g>'+
    '<path stroke="#98764d" d="M42 103h51m174 0h51"/><text x="180" y="108" text-anchor="middle" letter-spacing="2" font-size="13" font-weight="700" fill="#ffe0b7">ELIGE UNA MEJORA</text>');
 }
 function face(v,i){
  const [family,color]=families[v.family],id='lv'+i;
  const names=lines(v.name.toUpperCase(),16),effects=lines(v.effect,21);
  const h=108+Math.max(0,names.length+effects.length-3)*16;
  const rankY=names.length===1?64:73;
  let s='<defs>'+texture(id+'grain')+'<radialGradient id="'+id+'lit"><stop stop-color="'+color+'" stop-opacity=".46"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient></defs>'+
    '<path d="M8 1H352L359 8V'+(h-9)+'L351 '+(h-1)+'H8L1 '+(h-8)+'V9Z" fill="#101113" stroke="'+color+'" stroke-width="1.4"/>'+
    '<ellipse cx="72" cy="54" rx="99" ry="88" fill="url(#'+id+'lit)"/><rect x="2" y="3" width="356" height="'+(h-6)+'" fill="url(#'+id+'grain)" opacity=".075"/>'+
    '<path fill="'+color+'" opacity=".34" d="M2 9L10 2H50L2 28Z"/><path d="M139 14V'+(h-14)+'M151 '+(rankY+7)+'H341" stroke="'+color+'" opacity=".46"/>'+
    image(base+v.icon+'.png',4,(h-84)/2,128,84);
  if(v.weapon)s+='<g transform="rotate(-12 70 52)">'+image(v.weapon,13,(h-110)/2,110,110)+'</g>';
  s+=label('///  '+family.toUpperCase(),151,18,11,color)+label('0'+(i+1),329,18,11,'#c9beae');
  names.forEach((line,j)=>s+=label(line,151,(names.length===1?43:36)+j*16,names.length===1&&line.length<14?19:15,'#ffedd0',900));
  s+=label(v.rank,151,rankY,14,'#f4deb9');
  if(v.bars)for(let k=0;k<5;k++)s+='<path fill="'+(v.bars>k?color:'#535354')+'" d="M'+(258+k*17)+' '+(rankY-9)+'h14l-5 9h-14Z"/>';
  effects.forEach((line,j)=>s+=label(line,151,rankY+(effects.length===1?26:22)+j*15,line.length>18?13:14,'#fff0d7'));
  return svg(h,s);
 }
 function mount(panel,host,level,cards,pl,choose){
  const values=cards.map(c=>describe(c,pl));
  if(!values.every(Boolean))return false;
  panel.dataset.motion=G.Settings?.get?.('calm')?'off':G.Settings?.fx===0?'low':'full';
  const title=document.getElementById('upgrade-title');
  title.setAttribute('aria-label','Nivel '+level+' alcanzado');
  title.innerHTML=header(level);
  document.getElementById('upgrade-count').textContent='Elige una mejora';
  const buttons=values.map((v,i)=>{
   const b=document.createElement('button');b.type='button';b.className='upgrade-card';
   b.setAttribute('aria-label',[i+1,families[v.family][0],v.name,v.rank,v.effect,v.detail].filter(Boolean).join('. '));
   b.innerHTML=face(v,i);
   b.onclick=()=>choose(i,cards[i]);return b;
  });
  host.replaceChildren(...buttons);
  return true;
 }
 return Object.freeze({describe,header,face,mount});
})();

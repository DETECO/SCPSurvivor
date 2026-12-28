/* G1. Vector scene in physical layers. The controller advances the clock only
   while visible. Buttons and the offline contact sheet share one layout. */
G.GachaChamber=(()=>{
  const {sin,cos,PI}=Math,round=x=>Math.round(x*10)/10;
  const ramp=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const amber='#ffbb57',white='#edfaff',ice='#67ddff',ink='#080f16';
  const rarity={normal:['Normal',white],rare:['Rara','#4ebaff'],exceptional:['Excepcional',amber]};
  const names={weapons:'Armas',characters:'Operadores',ultimates:'Ultimates'};
  const group=(key,html)=>'<g id="cg-'+key+'">'+html+'</g>';
  const rect=(x,y,w,h,c,attr='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${attr}/>`;
  const path=(d,c,a='')=>`<path d="${d}" fill="${c}" ${a}/>`;
  const ellipse=(x,y,rx,ry,c,a='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${a}/>`;
  const label=(x,y,s,size=12,c=white,align='middle',bold=700)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-family="Arial,sans-serif" font-weight="${bold}" text-anchor="${align}">${s}</text>`;
  const url=id=>'url(#cg-'+id+')';
  const grad=(id,colors,vertical=false)=>`<linearGradient id="cg-${id}" x2="${vertical?0:1}" y2="${vertical?1:0}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c.slice(0,7)}" stop-opacity="${c.length>7?parseInt(c.slice(7),16)/255:1}"/>`).join('')}</linearGradient>`;
  const glow=(id,c)=>`<radialGradient id="cg-${id}"><stop stop-color="${c}" stop-opacity=".84"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  function defs(color,sticker=false){
    return '<defs>'+(sticker?'<filter id="cg-sticker" x="-15%" y="-15%" width="130%" height="130%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="edge"/><feFlood flood-color="#fff0cf"/><feComposite in2="edge" operator="in" result="rim"/><feMerge><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge></filter>':'')+exhibitDefs()+grad('alloy',['#05080d','#58646d','#242e38','#101621','#44515a','#07101a'])+
      grad('brushed',['#0c131b','#364653','#1b2631','#101820','#384754','#121921'],true)+
      grad('prize',['#291a10','#724621','#3c2715','#211810'])+
      glow('white','#fff8e1')+
      '<pattern id="cg-grain" width="43" height="17" patternUnits="userSpaceOnUse">'+
        repeat(10,i=>rect(i*13%39,i*7%17,4+i*13%28,.6,i%3?'#ffffff':'#040909','opacity=".11"'))+'</pattern>'+
      '<clipPath id="cg-window"><rect x="75" y="78" width="240" height="226"/></clipPath>'+
      grad('plate',['#576372','#242f3c','#101a25','#080c11'],true)+
      grad('wall',['#05090f','#1c303f','#080e17'],true)+
      grad('glass-fill',['#aaecff56','#24577852','#66ddff09','#439aff11','#296b9845','#dffaff63'])+
      grad('beam',[color+'00',color+'bb','#ffffff',color+'bb',color+'00'])+
      grad('cone',[color+'68',color+'00'],true)+glow('light-fill',color)+glow('fire',amber)+glow('mist-fill','#9edbf0')+
      '<pattern id="cg-vents" width="7" height="6" patternUnits="userSpaceOnUse">'+rect(0,0,7,6,'#0b1016')+rect(0,1,7,1,'#40505c')+'</pattern>'+
      '<pattern id="cg-warning" width="14" height="12" patternUnits="userSpaceOnUse">'+rect(0,0,14,12,'#141619')+path('M0 12L7 0H14L7 12Z','#db9036')+'</pattern></defs>';
  }

  // Nimbo is an exhibit only. Profiles in local art units share one projection.
  // Shells are ordered back to front. Each inlay is attached to its own plane.
  const carbon='#252834',rim='#838fa4',shade='#121523',steel='#515464',lit='#ffb346';
  const panel=(depth,fill,outline,back=null)=>[depth,fill,outline.split(' ').map(p=>p.split(',').map(Number)),back];
  const profiles=[
    panel(5,carbon,'-31,1 -23,2 -15,11 -8,14 4,14 12,5 18,6 12,15 6,19 -11,19 -23,15',-5),
    panel(6,shade,'-53,-8 -24,1 -19,12 -26,27 -29,34 -26,39 -40,36 -44,31 -41,25 -33,14 -33,9 -38,5 -53,3',-6),
    panel(7,carbon,'-38,29 -27,14 -26,8 -21,12 -30,32 -29,35 -38,32'),
    panel(7,steel,'-44,29 -39,33 -27,37 -25,40 -31,41 -44,36 -46,33'),
    panel(6,carbon,'17,8 37,8 35,18 35,24 37,31 42,40 30,45 24,35 20,25',-6),
    panel(7,steel,'20,13 23,13 29,35 34,43 30,44 24,32'),
    panel(7,shade,'28,15 33,15 33,24 39,40 36,41 30,27'),
    panel(8,steel,'27,44 43,38 46,41 44,44 31,49 28,47',3),
    panel(6,carbon,'-89,14 -89,-4 -87,-10 -83,-14 -78,-16 -69,-16 -57,-15 -45,-12 -38,-4 -58,-6 -75,-7 -80,-4 -82,12 -80,21 -87,25 -89,23',-6),
    panel(7,steel,'-89,4 -88,-8 -82,-14 -62,-14 -52,-12 -71,-11 -81,-10 -86,-5'),
    panel(6,shade,'-86,20 -76,14 -67,1 -58,-6 -40,-8 -44,-2 -56,0 -64,6 -74,21 -83,25 -88,24',-4),
    panel(6,carbon,'-25,-15 -23,-23 -17,-26 -13,-35 -10,-37 3,-37 6,-34 7,-19 15,-16',-6),
    panel(7,steel,'-22,-22 -17,-25 -12,-35 -8,-35 -10,-27 -15,-23'),
    panel(7,lit,'-3,-33 3,-32 4,-24 -2,-23'),
    panel(6,shade,'54,-15 79,-14 88,-12 91,-7 90,-2 86,2 58,2',-6),
    panel(7,rim,'66,-13 85,-12 88,-10 71,-10'),
    panel(7,lit,'84,-10 87,-9 88,-5 86,0 83,0 85,-5'),
    panel(9,carbon,'-59,-4 -49,-11 -38,-15 -31,-20 -22,-21 7,-22 40,-22 52,-21 60,-19 66,-15 68,-11 69,-7 68,2 62,6 43,6 38,13 15,15 11,9 -10,8 -17,12 -23,10 -32,5 -43,1 -57,1',-9),
    panel(10,steel,'-58,-4 -48,-10 -38,-13 -32,-9 -24,-8 -7,-10 -18,-2 -23,7 -33,2 -42,-1 -56,0'),
    panel(10,shade,'-33,-15 -27,-18 47,-18 57,-15 12,-15 -15,-11 -28,-11'),
    panel(11,rim,'-31,-19 49,-21 58,-18 64,-14 56,-14 47,-17 -30,-17'),
    panel(11,steel,'-21,5 -11,-6 -4,-10 11,-14 39,-14 55,-8 66,-8 65,1 39,0 32,3 14,3 9,7 -9,6 -17,10'),
    panel(12,shade,'12,-9 15,-11 36,-11 39,-8 37,-4 14,-4 12,-6'),
    ...Array.from({length:5},(_,i)=>{
      const x=16+i*4;
      return panel(13,i===2?'#fff7b8':lit,x+',-9 '+(x+3)+',-9 '+(x+3)+',-6 '+x+',-6');
    }),
    ...Array.from({length:3},(_,i)=>{
      const x=45+i*6;
      return panel(12,shade,x+',-6 '+(x+3)+',-5 '+(x+5)+',1 '+(x+2)+',1');
    }),
    panel(12,carbon,'-10,-1 -5,-8 3,-8 8,-1 3,5 -5,5'),
    panel(13,lit,'-6,-1 -1,-6 4,-1 -1,3'),
    panel(14,shade,'-3,-1 -1,-3 1,-1 -1,1'),
    panel(10,rim,'15,12 19,9 37,7 37,10 16,14')
  ];
  function weapon(t,mesh){
    const a=.78*sin(t*.72),pitch=-.25+.07*sin(.64*t-.12),ca=cos(a),sa=sin(a),cp=cos(pitch),sp=sin(pitch);
    const project=([x,y],z)=>[round(x*ca+z*sa),round(y*cp-(z*ca-x*sa)*sp)];
    const trace=pts=>'M'+pts.map(p=>p.join(' ')).join('L')+'Z';
    const faces=[];
    const spec=Math.exp(-15*(sa+.24)**2);
    const sky='#'+(0x608596+Math.round(78*spec)*0x010101).toString(16);
    const matrix='matrix('+[ca,sa*sp,0,cp,11*sa,-11*ca*sp].map(x=>Math.round(x*10000)/10000).join(' ')+')';
    for(const [z,fill,points,back] of profiles){
      const front=points.map(p=>project(p,z));
      if(back!==null){
        const rear=points.map(p=>project(p,back));
        const winding=Math.sign(points.reduce((v,[x,y],i)=>{const q=points[(i+1)%points.length];return v+x*q[1]-y*q[0]},0));
        faces.push([0,trace(rear),shade]);
        for(let i=0;i<points.length;i++){
          const j=(i+1)%points.length,A=rear[i],B=rear[j],D=front[i];
          if(winding*((B[0]-A[0])*(D[1]-A[1])-(B[1]-A[1])*(D[0]-A[0]))<=0)continue;
          const dx=winding*(B[0]-A[0]),dy=winding*(B[1]-A[1]);
          faces.push([0,trace([A,B,front[j],D]),dx>Math.abs(dy)*.5?sky:dy>0?'#394750':'#0b1420']);
        }
      }
      const material=fill===rim?url('edge'):fill===carbon?url('shell'):
        fill===steel?url('facet'):fill===shade&&back!==null?url('rubber'):fill;
      faces.push([0,trace(front),material]);
      if(fill===steel||fill===carbon){
        // Broken highlights follow the object in local coordinates.
        for(let j=0;j<front.length;j+=3){
          const [x,y]=front[j],[u,v]=front[(j+1)%front.length];
          if(u-x<5)continue;
          faces.push([0,trace([[x,y],[round(x+(u-x)*.48),round(y+(v-y)*.48)],[x+1,y+1.2]]),j%2?'#97aabc':'#c5b593']);
        }
      }
    }

    // Reuse SVG paths. Only the projected coordinates and visible material change.
    if(mesh){
      const paths=mesh.children;
      mesh.nextElementSibling.setAttribute('transform',matrix);
      for(let i=0;i<faces.length;i++){
        const p=paths[i]||mesh.appendChild(document.createElementNS('http://www.w3.org/2000/svg','path'));
        p.setAttribute('d',faces[i][1]);
        if(p.getAttribute('fill')!==faces[i][2])p.setAttribute('fill',faces[i][2]);
      }
      for(let i=faces.length;i<paths.length;i++)paths[i].setAttribute('d','');
      return;
    }
    return '<g stroke="#071019" stroke-width=".48" stroke-linejoin="round">'+faces.map(f=>path(f[1],f[2])).join('')+'</g><g transform="'+matrix+'">'+inlay()+'</g>';
  }
  // Exhibit materials. Small irregular chips are anchored to the local surface.
  function exhibitDefs(){
    return grad('shell',['#bdeff5','#617c88','#354553','#182633','#0b121d','#273849','#87603d'],true)+
      grad('facet',['#b5e9ef','#63879a','#344959','#233444','#111b28','#526675'],true)+
      grad('edge',['#da9959','#ffe0a2','#586a77','#93dbeb','#e1fbff','#617c89'])+
      grad('rubber',['#060c11','#364453','#101b25','#050910','#28404c'])+
      grad('visor',['#64331d','#ff952b','#ffec9a','#ffb127','#b65e1e','#431f14'])+
      grad('hoop',['#121f2e','#94d8e4','#3e576b','#111c2b','#856345','#ffda89','#344959'])+
      '<radialGradient id="cg-sphere" cx=".34" cy=".25" r=".79">'+
      '<stop stop-color="#c0eff1"/><stop offset=".24" stop-color="#567789"/><stop offset=".67" stop-color="#142638"/><stop offset=".88" stop-color="#060d16"/><stop offset="1" stop-color="#866443"/></radialGradient>'+
      '<pattern id="cg-wear" width="31" height="23" patternUnits="userSpaceOnUse">'+
      repeat(44,i=>rect((17*i+i*i)%31,(13*i+i*i*3)%23,i%6===0?3.2:1,.55+i%2*.35,i%3?'#bdedf9':'#02050a','opacity="'+(i%4===0?.38:.19)+'"'))+
      path('M3 7l6 -2 -3 1.5ZM20 17l4 -1 -2 1.3Z','#ffebc0','opacity=".38"')+'</pattern>';
  }
  const wear=d=>path(d,url('wear'),'stroke="none"');
  // Attached relief on the near plane. One affine update per frame, no new DOM.
  function inlay(){
    const wing='M-18 5Q-5 -14 31 -13L54 -7 62 -7 62 -1 39 -1 31 2 12 3 6 5Z';
    return wear(wing+'M-55 -4L-39 -12 -23 -6 -25 4 -39 -1Z M-37 29L-26 13 -24 14 -31 31Z M22 15L32 14 36 38 31 40Z')+
      stroke('M-53 -5Q-44 -13 -37 -11L-29 -8M-17 3Q-6 -12 11 -13L33 -13','#a2e6ef',1.1)+
      stroke('M-14 7Q-9 3 0 5L10 5 15 2 30 2M-44 -4L-31 -1 -25 3','#09141e',1.4)+
      stroke('M-25 -18L-9 -18M23 -19L36 -19M54 -17L59 -15M17 12L24 11','#ffe3a5',1.1)+
      path('M10 -10Q11 -13 17 -13H35L42 -8 38 -2H14L10 -5Z','#09131e')+
      stroke('M11 -7L15 -3H36L40 -7','#507280')+
      repeat(5,i=>place(15+i*4.3,-10,path('M0 0L2.6 0 4 4H1Z',i===2?'#fff4c1':amber)))+
      path('M-8 0L-3 -7H2L7 -1 2 4H-4Z',url('rubber'))+
      stroke('M-4 -1L-1 -4 2 -1 0 1',amber,1.5)+
      [-36,9,61].map((x,i)=>place(x,[-5,0,-4][i],ellipse(0,0,1.6,1.6,ink)+ellipse(.2,-.5,.8,.7,'#8cb6c5'))).join('');
  }
  function profileBust(){
    const helm='M-27 -10Q-26 -37 -4 -39Q18 -41 25 -21L28 -11 23 -7 16 -13Q-8 -17 -27 -10Z';
    const shoulder=path('M-8 14Q-23 12 -40 21Q-51 25 -52 38L-30 43 -13 39Z',url('shell'))+
      path('M-49 33Q-47 20 -27 20L-22 25 -29 37 -32 40 -49 36Z',url('facet'))+
      wear('M-48 34Q-46 21 -29 21L-24 26 -32 39Z')+
      stroke('M-50 33Q-46 21 -32 21M-29 24L-34 33','#96dfe8',1.5)+
      stroke('M-44 29L-38 27',amber,2)+stroke('M-28 19L-19 38','#080e17',4);
    return '<g stroke="#071521" stroke-width="1.3" stroke-linejoin="round">'+
      shoulder+'<g transform="scale(-1 1)">'+shoulder+'</g>'+
      path('M-28 18L-18 6 18 7 27 18 16 39 0 43 -17 39Z',url('rubber'))+
      path('M-26 17Q-13 26 25 16L20 25Q4 37 -20 27Z',url('shell'))+
      stroke('M-18 30Q-1 37 16 29','#795b40',1.5)+
      path('M-25 -15L-22 4 -12 16 8 20 20 11 25 -11Z',url('shell'))+
      path(helm,url('facet'))+wear(helm)+
      path('M-21 -18Q-18 -35 -3 -37L12 -35 17 -25 7 -22 -7 -23Z',url('shell'))+
      stroke('M-25 -15Q-21 -36 -6 -38M-17 -19L-8 -22','#b2f5ff',1.7)+
      path('M-30 -10Q-17 -21 25 -17L29 -11 -4 -11 -27 -5Z',url('shell'))+
      path('M-16 -9Q-6 -14 25 -11L20 0 7 4 -12 0Z','#040b13')+
      path('M-13 -8Q1 -12 23 -9L19 -2 9 1 -10 -2Z',url('visor'))+
      stroke('M-8 -7L11 -8','#fff5c6',1.5)+
      path('M-27 -5L-20 -10 -14 -8 -13 4 -19 10 -26 5Z',url('facet'))+
      path('M-12 9L1 0 12 0 19 10 10 20 -3 17Z',url('shell'))+
      repeat(4,i=>stroke('M'+(1+i*3)+' 6l1 8',ink,1.7))+
      ellipse(-10,11,7,7,url('hoop'))+ellipse(-10,11,4,4,ink)+
      stroke('M-12 10L-8 10','#6da5b4',1.4)+stroke('M-4 36H5',amber,2)+'</g>';
  }
  function nucleus(){
    // Split each orbit around the sphere so its rear disappears behind it.
    const orbit=front=>repeat(3,i=>{
      const arc='M-43 0A43 17 0 0 '+(front?0:1)+' 43 0';
      return place(0,0,stroke(arc,ink,6)+stroke(arc,url('hoop'),4)+
        stroke(arc,i===1?amber:ice,1)+place(0,front?17:-17,ellipse(0,0,6,4,url('shell'))+
        rect(-3,-1,6,2,i===1?amber:ice)),1,60*i);
    });
    return group('core',orbit(false)+ellipse(0,0,26,26,ink)+ellipse(0,0,24,24,url('sphere'))+
      ellipse(0,0,23,23,url('wear'))+orbit(true))+
      ellipse(0,0,15,15,url('hoop'))+ellipse(0,0,13,13,ink)+
      ellipse(0,0,10,10,url('light-fill'))+path('M0 -8L5 0 0 8 -5 0Z',ice)+ellipse(0,0,2,4,white);
  }
  function sample(section,sticker=false){
    if(section==='weapons')return group('mesh',weapon(0));
    return section==='characters'?(sticker?'<g filter="url(#cg-sticker)">'+profileBust()+'</g>':profileBust()):nucleus();
  }
  const surface=(name,x,y,w,h,opacity=1)=>'<image href="assets/ui/gacha-014/'+name+'.webp" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" opacity="'+opacity+'" preserveAspectRatio="none"/>';
  function chamber(section,color,jackpot,sticker=false){
    const bolt=(x,y)=>ellipse(x,y,2.1,2.1,ink)+ellipse(x,y-.6,1.35,1.35,'#747a80')+rect(x-1,y-.7,2,.65,ink);

    const metal=url('alloy'),plate=url('plate'),beam=url('beam'),light=url('light-fill');
    const sides=fn=>[1,-1].map(s=>`<g transform="translate(${s===1?0:390} 0) scale(${s} 1)">${fn(s)}</g>`).join('');
    // The cladding retracts with the lid. The emitter sits under its front lip.
    const cap=ellipse(195,49,140,21,ink)+ellipse(195,78,139,25,'#090f16','stroke="#59606b"')+
      ellipse(195,80,116,21,light)+ellipse(195,85,67,12,'none','stroke="'+color+'" stroke-width="2"')+
      ellipse(195,85,44,7,light)+ellipse(195,85,25,3,white)+
      surface('casing',54,4,282,80)+
      sides(()=>path('M60 38L80 43L76 79L57 73Z',metal,'stroke="#111720"')+
        stroke('M80 44L76 75','#8c8075',1)+bolt(68,55)+
        path('M94 56L145 62L145 74L92 68Z',ink,'stroke="#585658"')+
        stroke('M98 62L141 68','#f5912f',5)+stroke('M98 62L141 68','#ffe3a1',1.6)+
        ellipse(119,65,45,15,url('fire'),'opacity=".65"'))+
      path('M151 26L239 26L231 78H159Z',plate,'stroke="#080c11" stroke-width="3"')+
      surface('steel',158,28,74,47,.48)+seal(195,51,20,silver)+
      sides(()=>bolt(161,33)+bolt(165,70));
    const glass=rect(77,85,236,221,url('glass-fill'),'opacity=".63"')+
      surface('drips',77,85,236,220,.92)+
      sides(()=>rect(77,86,2,217,'#b8ebff')+rect(81,90,4,205,light)+
        path('M86 88L90 90L93 299L85 295Z','#8dbecb','opacity=".27"')+
        rect(88,119,1,99,'#fff7dc','opacity=".8"')+rect(91,108,2,50,amber,'opacity=".36"')+
        repeat(8,i=>rect(81+i*17%18,95+i*25,1,5+i*13%22,white,'opacity=".48"')));
    const beads=repeat(24,i=>{
      const x=i%2?86+(i*17)%27:302-(i*19)%29,y=96+(i*47)%161,r=.8+(i*5%8)*.22;
      return '<g transform="translate('+x+' '+y+') scale('+r+')">'+
        path('M0 -3Q2 1 0 1.5Q-2 1 0 -3','#153646','opacity=".78" stroke="#a1eafa" stroke-width=".38"')+
        ellipse(-.25,.48,.43,.6,white)+rect(0,-6,.33,4,white,'opacity=".45"')+'</g>';
    });
    const sheen=sides(()=>path('M81 95L116 99L98 280L81 292Z',white,'opacity=".065"')+
      path('M95 103L100 104L87 255Z',white,'opacity=".26"'));
    const shutter=jackpot?'<g clip-path="url(#cg-window)">'+sides(sign=>group(sign===1?'sealL':'sealR',
      rect(74,78,121,226,url('brushed'))+rect(74,78,121,226,url('grain'))+
      path('M80 91H164L181 108V276L164 293H80Z','#101821','stroke="#62727c"')+
      rect(88,103,65,10,url('warning'))+rect(88,271,65,10,url('warning'))+
      repeat(5,i=>rect(86,134+i*23,67,10,url('vents')))+
      rect(185,79,10,223,metal)+rect(191,81,4,220,amber)+
      ellipse(195,189,48,48,ink,'stroke="#859399" stroke-width="3"')+
      ellipse(195,189,38,38,ink,'stroke="#ecae56" stroke-width="2" stroke-dasharray="17 3"')+
      path('M195 168L174 189L195 210Z',amber)+rect(193,141,2,96,white)))+'</g>':'';
    // Fixed contact patch on the wet floor, independent of the sliding channel.
    const cover=ellipse(195,343,187,23,'#030608','opacity=".8"')+
      ellipse(195,344,167,18,'#020307')+ellipse(195,364,131,24,light,'opacity=".36"');
    const behind=rect(77,78,236,230,'#0a1c24','opacity=".46"')+
      sides(()=>rect(82,75,13,230,metal)+rect(96,75,2,230,color,'opacity=".6"')+
        rect(128,80,2,224,'#7ca3af','opacity=".23"'))+
      group('rays',ellipse(195,123,125,106,light)+
        path('M139 84H250L310 306H81Z',url('cone'))+
        path('M155 84H179L121 285H97ZM215 84H220L268 303H245Z',url('cone'),'opacity=".64"')+
        ellipse(195,177,129,112,light)+ellipse(195,183,114,68,url('white'),'opacity=".62"'))+
      ellipse(195,277,87,10,'#000711','opacity=".44"')+
      group('halo',ellipse(195,186,85,85,'none','stroke="'+color+'" stroke-dasharray="1 8 1 22" opacity=".48"'));
    const rail=sides(()=>rect(64,75,11,229,metal)+
      rect(68,81,2,209,'#8e989b','opacity=".48"')+rect(71,93,2,198,ink)+
      repeat(6,i=>rect(63,96+i*34,13,4,plate)));
    const floor=ellipse(195,304,148,21,ink,'stroke="#70787a" stroke-width="2"')+
      ellipse(195,303,128,17,light)+ellipse(195,302,115,13,'none','stroke="'+color+'" stroke-width="2"')+
      surface('casing',41,298,308,59)+
      sides(()=>path('M73 292Q48 287 42 310L38 332H29L31 305Q34 275 74 282Z',metal,'stroke="#0d1012" stroke-width="3"')+
        stroke('M36 309Q38 283 62 286','#b07340',2)+
        path('M82 288L114 291L122 351L74 348Z',metal,'stroke="#05070b" stroke-width="3"')+
        path('M89 293H106L112 343H84Z',plate,'stroke="#49545a"')+
        rect(89,304,17,6,amber)+rect(91,305,13,2,white)+ellipse(98,308,22,20,url('fire'),'opacity=".53"')+
        rect(90,319,17,14,url('vents'))+bolt(97,338)+
        rect(47,320,5,16,amber)+ellipse(51,328,19,35,url('fire'),'opacity=".55"'))+
      path('M119 351L125 315L134 308H256L265 315L271 351Z',plate,'stroke="#060b0e" stroke-width="3"')+
      surface('steel',128,312,134,36,.55)+stroke('M124 318L135 309H256','#89949d')+
      sides(()=>rect(139,330,4,13,amber)+bolt(132,321))+
      label(184,339,'SCP',19,silver)+label(222,339,'///',17,amber);
    const particles=repeat(26,i=>rect(85+(i*97)%218,80+(i*83)%188,1+i%3,1+i%3,i%4?white:amber));
    const fog=repeat(7,i=>ellipse(-18+i*80,0,82,19+15*sin(i*8),url('mist-fill')));
    return cover+group('light',ellipse(195,189,192,194,light))+
      group('rig',behind+group('dust',particles)+group('object',sample(section,sticker))+
        floor+group('glass',glass+sheen+group('caustic',sides(()=>path('M101 92L116 96L100 272Z',white)))+group('drops',beads))+
        group('scanner',rect(72,-13,246,26,beam,'opacity=".13"')+rect(70,0,250,2,beam)+rect(71,-3,7,8,white)+rect(312,-3,7,8,white))+
        shutter+rail+group('lid',cap)+sides(s=>group(s===1?'west':'east',path('M53 52H78L74 103L56 100Z',metal,'stroke="#121519"')+bolt(64,91)+rect(58,68,14,4,amber))))+
      group('reflection',ellipse(195,377,42,68,light)+
        repeat(25,i=>rect(147+(i*59)%52,354+i*2.55,21+i*11%64,.6+i%3*.5,beam))+
        sides(()=>ellipse(95,369,19,39,url('fire'))+repeat(11,i=>rect(69+i*23%24,355+i*4,21+i*17%20,1.2,url('line')))))+
      group('mist',fog)+group('vent',fog)+
      group('burst',repeat(26,i=>path(`M0 -50L${i%3+1} -${66+i*13%46}H-1Z`,i%4?color:white,`transform="rotate(${i*360/26})"`)))+
      group('flare',ellipse(195,184,190,174,light)+(jackpot?
        ellipse(195,188,58,153,url('white'))+ellipse(195,188,194,25,url('white'))+rect(12,187,366,2,beam):''))+
      (jackpot?group('badge',path('M62 262L78 245H312L328 262L312 279H78Z',ink,'stroke="#ffc769"')+
        rect(74,245,242,2,beam)+rect(74,277,242,2,beam)+
        label(195,268,'EXCEPCIONAL',18,'#ffdb8a')+
        sides(()=>path('M89 262L97 254L105 262L97 270Z',amber))):'');
  }
  function motion(t,elapsed,slide=0,reduce=false,jackpot=false){
    const x=elapsed,active=x>=0,opened=jackpot?ramp(x,1.92,2.57):ramp(x,1.48,2.25),bolt=ramp(x,1.13,1.54);
    const load=ramp(x,0,1.4)*(1-opened),pulse=reduce?0:jackpot?ramp(x,1.73,1.98)*(1-ramp(x,1.98,2.39)):ramp(x,1.72,2.05)*(1-ramp(x,2.05,2.62));
    const move=(x,y)=>'translate('+round(x)+' '+round(y)+')';
    if(reduce)t=0;
    const scan=190+89*sin(t*1.45+x*load*2.6);
    const shift=slide*395;
    const seal=jackpot&&!reduce?ramp(x,.72,1.47)*(1-ramp(x,1.98,2.55)):0;
    const accent=jackpot?ramp(x,2.08,2.55)*(1-ramp(x,2.55,3.04)):0;
    const door=[move(-123*(1-seal),0),seal>0?1:0];
    return {
      sealL:door,sealR:door,
      badge:[move(0,12*(1-ramp(x,2.52,2.89))),ramp(x,2.52,2.89)],
      rays:[move(3*sin(t*.85),0),.59+.09*sin(t*1.3)+.26*opened],
      rig:[move(shift,0),1],light:['',.13+.05*sin(t*3)+load*.42],
      glass:[move(0,-218*opened),1-opened],lid:[move(0,-40*opened),1],
      west:[move(-33*bolt,0),1],east:[move(-33*bolt,0),1],
      dust:[move(3*sin(t),-19*sin(t*.7)),.44+.21*sin(t*1.3)],
      object:[move(195,183+sin(t*1.47)*4.6-opened*(jackpot?30:8))+' rotate('+Math.round(100*(-10+sin(t*.79)*3.5))/100+') scale('+Math.round(1000*(1.09+opened*(jackpot ? .34 : .23)+accent*.043))/1000+')',1],
      core:['rotate('+round(t*28)+')',1],
      scanner:[move(0,scan),reduce?0:.66*(1-opened)+.27*load],
      halo:['rotate('+round(t*14+x*load*60)+' 195 188)',.64],
      caustic:[move(3*sin(t*.68),0),.07+.04*sin(t*1.42)],drops:[move(0,10+9*sin(t*.71-.6)),.68],reflection:[move(9*sin(t*1.6),sin(t*2)),.38+.1*sin(t*2)+load*.3],
      mist:[move(-75+75*sin(t*.52),339+sin(t)*6),.24+load*.28],
      vent:[move(-75-75*sin(t*.64),286-102*pulse),.26+.58*pulse],
      flare:['',pulse*(jackpot?1:.72)],burst:[move(195,183)+' scale('+round(10*(.4+ramp(x,jackpot?2:1.77,2.65)*1.44))/10+')',active&&!reduce?ramp(x,jackpot?2.05:1.77,jackpot?2.25:1.98)*(1-ramp(x,2.27,2.65)):0]
    };
  }
  function layout(width,height){
    const landscape=width>height*1.18;
    const scale=landscape?Math.min(width/700,height/330,1.5):Math.min(width/350,height/600,1.38);
    const k=Math.min(scale,Math.max(1,landscape?Math.max(width/844,height/470):Math.max(width/390,height/844)));
    const w=Math.round(Math.min(width/k,landscape?1000:490)),h=Math.round(Math.min(height/k,landscape?570:900));
    const left=landscape?Math.round(w*.49):0;
    return {w,h,left,k,ox:(width-w*k)/2,oy:(height-h*k)/2};
  }
  const phase=x=>x<0?'idle':x<1.14?'pressure':x<1.76?'unlock':x<2.65?'open':x<3?'reveal':'result';
  const status={pressure:'Presurizando',unlock:'Retirando seguros',open:'Abriendo cápsula',reveal:'Identificando'};
  const rank=rows=>rows.some(r=>r.rarity==='exceptional')?'exceptional':rows.some(r=>r.rarity==='rare')?'rare':'normal';
  // Shared vector materials for the scene and the native, focusable control faces.
  const silver='#c5cdd2',paper='#f5f1e8',muted='#a9b7c0';
  const place=(x,y,html,s=1,angle=0)=>'<g transform="translate('+x+' '+y+') scale('+s+') rotate('+angle+')">'+html+'</g>';
  const stroke=(d,c,w=1)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round"');
  const line=(a,y,b,c='#45515b')=>rect(a,y,b-a,1,c);
  function materials(){
    return '<defs>'+
      grad('deck',['#14202a','#111519','#080b0f','#101114'],true)+
      grad('key',['#555e68','#383e47','#2b3037','#22262c','#15191f'],true)+
      grad('brass',['#986220','#65431f','#543418','#38220c','#241606'],true)+
      grad('chrome',['#34383c','#adb3b7','#454d57','#d8dde1','#454c53','#242930'])+
      grad('foil',['#956128','#ffe8a1','#b07931','#ffe19a','#b37c31'])+
      grad('rail-glow',['#ffab3100','#ffab313b'],true)+
      grad('horizon',['#090f1300','#090e13f5'],true)+
      grad('line',['#b19c7000','#f59d2a','#fff3cd','#f59d2a','#b19c7000'])+
      grad('cold',['#10151a','#213040','#0d141a'])+
      '<pattern id="cg-scuff" width="61" height="41" patternUnits="userSpaceOnUse">'+
        repeat(18,i=>path('M'+(i*29%61)+' '+(i*19%41)+'l'+(1+i%6)+' -1', 'none','stroke="'+(i%3?'#effaff':'#000')+'" opacity=".075" stroke-width=".7"'))+'</pattern></defs>';
  }
  function seal(x,y,r,c){
    return place(x,y,ellipse(0,0,13,13,'none','stroke="'+c+'" stroke-width="2"')+
      repeat(3,i=>place(0,0,stroke('M-5 -12L-4 -16H4L5 -12M0 -13V-5M-3 -8L0 -4L3 -8',c,2),1,i*120)),r/16);
  }
  function ticket(x,y,gold,s=1){
    const face=gold?url('foil'):url('chrome');
    const d='M-14 -8H14V-3Q10 0 14 3V8H-14V3Q-10 0 -14 -3Z';
    return place(x,y,place(0,2,path(d,ink))+path(d,face,'stroke="#101317" stroke-width="1.4"')+
      rect(-11,-5,22,10,gold?'#ffc347':'#cdd4d9','opacity=".84"')+rect(-11,-7,22,2,'#fff','opacity=".42"')+rect(-11,5,22,2,'#32240e','opacity=".27"')+
      stroke('M-8 -6V6M8 -6V6','#635134',.7)+seal(0,0,5,'#242126'),s,-18);
  }
  function glyph(id,x,y,c){
    const art={
      weapons:path('M-12 -5H12L10 0H4L2 4H-3L-5 9H-11L-8 0H-11Z',c)+stroke('M-2 0V2H1L2 0',ink,1.5),
      characters:path('M-8 -1L-7 -7L-4 -10H4L7 -7L8 -1L5 4H-5ZM-11 10V7L-6 4L0 8L6 4L11 7V10Z',c)+rect(-5,-4,10,3,ink),
      ultimates:repeat(6,i=>place(0,0,path('M0 -12L2 -5L0 -2L-2 -5Z',c),1,i*60)),
      details:ellipse(0,0,9,9,'none','stroke="'+c+'" stroke-width="1.5"')+label(0,5,'i',14,c)
    };
    return place(x,y,art[id]);
  }
  function bevel(w,h,p=1){
    const n=Math.min(12,h/4);
    return 'M'+n+' '+p+'H'+(w-n)+'L'+(w-p)+' '+n+'V'+(h-n)+'L'+(w-n)+' '+(h-p)+'H'+n+'L'+p+' '+(h-n)+'V'+n+'Z';
  }
  function keyFace(w,h,gold,off){
    const edge=off?'#555e64':gold?'#ffc464':'#aab5bf',lamp=off?'#62696e':amber;
    return path(bevel(w,h),url(gold?'foil':'chrome'))+
      path(bevel(w,h,3),ink)+path(bevel(w,h,5),url(off?'brushed':gold?'brass':'key'),'stroke="'+edge+'" stroke-width=".8"')+
      surface('steel',11,6,w-22,h-12,off?.38:.73)+
      path(bevel(w,h,6),url('scuff'))+line(17,6,w-17,gold?'#e2a860':'#818991')+
      [0,1].map(i=>'<g transform="translate('+(i?w:0)+' 0) scale('+(i?-1:1)+' 1)">'+
        stroke('M14 3H26L30 7H60L65 3H76',off?'#616467':'#d4d6ce',1)+
        ellipse(12,14,2,2,ink)+ellipse(12,13.5,1,1,edge)+
        ellipse(14,h-13,14,14,url('fire'),'opacity="'+(off?0:.6)+'"')+
        stroke('M7 '+(h-18)+'l11 11',lamp,3)+'</g>').join('')+
      (gold&&!off?rect(20,h-4,w-40,3,url('line')):'');
  }
  function view(box,section,state,stage,message='',details=false,sticker=false){
    const {w,h,left}=box,wide=left>0,area=w-left,mid=left+area/2;
    const {results:rows,busy,wallet}=state,done=stage==='result',best=rank(rows);
    const hot=['open','reveal','result'].includes(stage),jackpot=best==='exceptional';
    const tone=hot?rarity[best][1]:ice,btns=[],c=busy?null:state.counters[section];
    function button(id,x,y,bw,bh,contents,hint,off=false,active=false){
      btns.push({id,x,y,bw,bh,contents,hint,off,active});
    }
    const head=56,railY=56,railH=46,short=wide&&h<355;
    const deckH=short?226:248,origin=left+12,bottom=h-8,top=wide?102+(h-102-deckH)/2:h-deckH;
    const bayW=wide?left:w,bayY=wide?head:102,bayH=wide?h-head:top-bayY;
    const title={weapons:'NIMBO',characters:'PERFIL TÁCTICO',ultimates:'NÚCLEO'}[section];
    const channel=names[section].toUpperCase();
    let svg=defs(tone,sticker&&section==='characters')+materials()+rect(0,0,w,h,'#090d11')+
      rect(0,0,w,head,url('deck'))+rect(0,0,w,head,url('scuff'))+line(44,head-1,w)+rect(43,10,1,36,'#687079')+
      seal(65,27,15,silver)+label(87,24,'SCP SURVIVOR',w<370?14:16,paper,'start')+
      label(87,42,'ARCHIVO  /  CONTENCIÓN',w<370?9:10,silver,'start')+
      label(w-12,48,'MODO PRUEBA   //',11,amber,'end');
    button('close',0,3,44,49,stroke('M27 14L16 25L27 36',paper,3),'Volver al menú');
    const walletW=w<370?66:74;
    for(const [i,key] of ['gray','gold'].entries()){
      const gold=i===1,count=wallet[key],col=gold?amber:paper;
      const str=String(count);
      button('add-'+key,w-4-(2-i)*walletW,0,walletW,44,
        ticket(15,20,gold,.87)+label(walletW*.55,25,str,str.length>3?10:15,col)+
        (busy?'':label(walletW-9,25,'+',17,col)),
        count+(gold?' fichas doradas':' fichas grises')+'. Añadir una '+(gold?'dorada':'gris')+' de prueba',busy);
    }
    svg+=rect(left,railY,area,railH,'#10151a')+line(left,101,w);
    const widths=[.29,.38,.33];let tx=left;
    Object.keys(names).forEach((key,i)=>{
      const bw=i===2?w-tx:Math.round(area*widths[i]),active=key===section,fg=active?'#ffe1aa':silver;
      const paint=(i?rect(0,13,1,20,'#64717a'):'')+(active?rect(0,0,bw,railH,url('rail-glow'))+
        ellipse(bw/2,43,bw*.48,7,url('fire'))+rect(5,43,bw-10,2,url('line')):'')+
        glyph(key,bw/2-(i===0?31:i===1?46:39),23,fg)+
        label(bw/2+14,28,names[key].toUpperCase(),area<368?11.5:13,fg);
      button(key,tx,railY,bw,railH,paint,names[key]+' de prueba',busy,active);tx+=bw;
    });
    const s=Math.min(bayW/375,bayH/392);
    svg+=rect(0,bayY,bayW,bayH,url('wall'))+
      repeat(14,i=>rect(i*bayW/14,bayY,2,bayH,ink))+
      '<svg x="0" y="'+bayY+'" width="'+bayW+'" height="'+bayH+'" viewBox="0 0 '+bayW+' '+bayH+'" overflow="hidden">'+
      surface('laboratorio',0,0,bayW,bayH)+
      ellipse(bayW*.5,bayH*.49,bayW*.49,bayH*.41,url('light-fill'),'opacity=".14"')+
      place(bayW/2-195*s,bayH*.857-343*s,chamber(section,tone,jackpot,sticker),s)+
      rect(0,bayH-44,bayW,44,url('horizon'))+'</svg>';
    const y=top;
    svg+=rect(left,y,area,h-y,url('deck'))+rect(left,y,area,h-y,url('scuff'))+line(left,y,w,'#60727d');

    function longKey(id,txt,gold=false){
      const bw=area-36,bh=48;
      button(id,left+18,bottom-bh,bw,bh,keyFace(bw,bh,gold,false)+label(bw/2,30,txt,16,paper),txt);
    }
    if(!busy){
      const empty=wallet.gray===0&&wallet.gold===0;
      const detailY=y+(short?46:53);
      const ty=detailY+48,kh=short?51:60,bw=(area-30)/2;
      const hint=message||(empty?'Usa + para añadir fichas de prueba':'Solo exhibición · Rareza al revelar');
      svg+=rect(origin,y+9,3,short?30:36,amber)+
        label(origin+10,y+23,title+'  /  MUESTRA',section==='characters'?15:19,paper,'start')+
        label(w-14,y+22,'///',16,amber,'end')+
        label(origin+10,y+(short?39:42),hint,12,message||empty?amber:silver,'start',500);
      const d=area-24;
      button('details',origin,detailY,d,44,line(0,0,d)+line(0,43,d)+glyph('details',12,22,details?amber:silver)+
        label(28,27,details?'Cerrar detalles':'Probabilidades',13,paper,'start')+
        label(d-4,27,'Garantías  '+c.rare+'/10  ·  '+c.exceptional+'/40  '+(details?'−':'+'),area<370?12:13,amber,'end'),
        (details?'Cerrar':'Abrir')+' probabilidades y garantías. Rara o mejor '+c.rare+' de 10. Excepcional '+c.exceptional+' de 40',false,details);
      for(const [i,id] of ['gray','gray5','gold'].entries()){
        const gold=i===2,one=i===0,off=gold?wallet.gold<1:wallet.gray<(one?1:5);
        const b=gold?area-48:bw,bh=gold?(short?47:51):kh;
        const cost=gold?'1 dorada':one?'1 ficha gris':'5 fichas grises';
        const txt=one?'1 TIRADA':'5 TIRADAS',fg=off?'#bcc4cc':paper;
        const art=keyFace(b,bh,gold,off)+(gold?
          ticket(b/2-103,bh/2,true,1.04)+label(b/2+19,bh/2+6,'5 TIRADAS  ·  1 DORADA',16,off?fg:'#ffe6a9'):
          ticket(30,bh/2,false,1.05)+label(b/2+15,bh/2-1,txt,b<165?14:17,fg)+label(b/2+15,bh/2+16,cost,13,fg,'middle',500));
        button(id,gold?left+24:origin+i*(bw+6),gold?ty+kh+5:ty,b,bh,art,txt+' por '+cost+' de prueba'+(off?'. Saldo insuficiente':''),off);
      }
      svg+=label(mid,y+(short?218:239),'Premios de prueba   ·   Sin dinero real',12,silver,'middle',500);
      if(details){
        const x=bayW/2,dy=bayY+bayH/2-121,range=Math.min(bayW-20,396);
        svg+=rect(0,bayY,bayW,bayH,'#03070b','opacity=".77"')+
          place(x-range/2,dy,path(bevel(range,242),url('deck'),'stroke="#b69057"')+
          label(range/2,27,channel+'   /   PROBABILIDADES',14,amber)+
          repeat(3,i=>{
            const key=['normal','rare','exceptional'][i],col=rarity[key][1],cy=58+i*29;
            return label(21,cy,rarity[key][0],14,col,'start')+label(range-21,cy,[70,25,5][i]+' %',15,col,'end')+
              rect(132,cy-8,(range-205)*[.7,.25,.05][i],6,col);
          })+line(19,129,range-19)+label(20,152,c.rare===9?'Rara o mejor en la próxima tirada':'Rara o mejor en '+(10-c.rare)+' tiradas o menos',14,paper,'start')+
          label(20,176,'Excepcional en '+(40-c.exceptional)+' o menos',14,paper,'start')+
          label(20,202,'Cada categoría lleva su propia cuenta.',12,silver,'start',500)+
          label(20,221,'Solo esta sesión. No se añade al equipo.',12,silver,'start',500));
      }
    }else if(!done){
      svg+=label(mid,y+29,channel+'   /   PRUEBA',12,silver)+
        label(mid,y+65,status[stage],21,tone)+rect(origin,y+92,area-24,4,'#35414e')+
        group('progress',rect(0,0,area-24,4,tone))+
        label(mid,y+125,rows.length+(rows.length===1?' tirada':' tiradas')+'   ·   Resultado reservado',13,paper);
      longKey('skip','Omitir animación');
    }else{
      svg+=label(origin,y+21,'RESULTADO   /   '+channel,14,amber,'start')+label(w-13,y+21,'PRUEBA ×'+rows.length,12,silver,'end');
      const rowH=Math.min(32,(bottom-y-80)/5);
      rows.forEach(({item,rarity:key,isNew},i)=>{
        const col=rarity[key][1],name=item.replace(' de muestra','').replace('Arma raro','Arma rara');
        const cy=y+29+i*rowH,tag=isNew?'NUEVO':'REPETIDO';
        const diamond=(x,v,r)=>place(x,v,path('M0 -8L8 0L0 8L-8 0Z',col)+path('M0 -5L5 0L0 5L-5 0Z',ink)+rect(-2,-2,4,4,col),r);
        svg+=group('item'+i,rows.length===1?
          ellipse(mid,y+97,area/2,78,url('light-fill'),'opacity=".31"')+
          rect(mid-106,y+53,212,2,url('beam'))+ellipse(mid,y+55,39,27,url('light-fill'))+
          diamond(mid,y+55,1.6)+label(mid,y+96,name.toUpperCase(),20,col)+
          label(mid,y+122,tag+'  /  SOLO ESTA SESIÓN',12,paper):
          rect(origin,cy,area-24,rowH-2,key==='exceptional'?url('prize'):url('cold'))+
          rect(origin,cy,3,rowH-2,col)+ellipse(origin+19,cy+rowH/2,27,14,key==='exceptional'?url('fire'):url('white'),'opacity=".24"')+diamond(origin+19,cy+rowH/2-1,.83)+
          label(origin+36,cy+rowH/2+4,name,14,col,'start')+label(w-22,cy+rowH/2+3,tag,11,paper,'end'));
      });
      longKey('release','Continuar',true);
    }
    return {svg,btns,top,origin,stage,section,rows,jackpot,details};
  }
  return {layout,view,phase,motion,weapon,rank,names,rarity};
})();

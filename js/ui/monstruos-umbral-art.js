/* Atlas of the ten original approved creatures (2026-10-28).
 * Each sheet contains 8 directions x 5 action poses; these are keyframes,
 * not full walk/hurt/death animations. The renderer interpolates movement
 * and collapse around the ground anchor without inventing extra frames.
 */
G.MonstruosUmbralArt = (() => {
  const heights = Object.freeze({
    'rastrero-moqueta': 36, 'polilla-tubo': 38, 'marco-ciego': 62,
    'caja-carga': 48, 'valvula-respirante': 56, 'archivista-grapas': 54,
    'senalero-torcido': 58, 'ascensor-sin-puertas': 64,
    'babosa-cobre': 32, 'casillero-cazador': 60
  });
  const sheets = new Map();
  let loading = null;
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const key = (size, id) => size + '/' + id;
  const monsterId = (enemy) => enemy?.def?.monsterId;
  const direction = (enemy) => ((Math.round(Number(enemy.anim?.dir) || 0) % 8) + 8) % 8;
  const currentSize = () => G.TrialVisuals?.mode === '16' ? 16 : 32;
  const valid = (id) => Object.prototype.hasOwnProperty.call(heights, id);

  // Measure the opaque bounds in each cell to keep each creature's feet
  // stationary through its 5 poses, preserving a common vertical scale.
  function measure(img, size) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0);
    const { data } = cx.getImageData(0, 0, c.width, c.height);
    const frames = [];
    const standingHeights = [];
    for (let row = 0; row < 8; row++) {
      const poses = [];
      for (let col = 0; col < 5; col++) {
        let left = size, right = -1, top = size, bottom = -1;
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const i = ((row * size + y) * c.width + col * size + x) * 4;
            if (data[i + 3] < 32) continue;
            left = Math.min(left, x); right = Math.max(right, x);
            top = Math.min(top, y); bottom = Math.max(bottom, y);
          }
        }
        const height = bottom >= top ? bottom - top + 1 : size;
        poses.push({
          ax: right >= left ? (left + right + 1) * 0.5 : size * 0.5,
          ay: bottom >= 0 ? bottom + 1 : size, height
        });
        if (!col) standingHeights.push(height);
      }
      // The actor's x anchor remains fixed while its shape extends through
      // the various attack poses. Each row is calibrated from its first pose.
      for (let col = 1; col < 5; col++) poses[col].ax = poses[0].ax;
      frames.push(poses);
    }
    standingHeights.sort((a, b) => a - b);
    const baseHeight = (standingHeights[3] + standingHeights[4]) * 0.5;
    return { frames, baseHeight };
  }

  function load(size, id) {
    return new Promise(resolve => {
      const img = new Image();
      let finished = false;
      const finish = (ok) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), 4000);
      img.onload = () => {
        if (img.naturalWidth !== size * 5 || img.naturalHeight !== size * 8) {
          finish(false); return;
        }
        try {
          const metrics = measure(img, size);
          sheets.set(key(size, id), { img, size, ...metrics });
          finish(true);
        } catch (_) { finish(false); }
      };
      img.onerror = () => finish(false);
      img.src = 'assets/monstruos-umbral/' + size + '/' + id + '/Attack.png';
    });
  }

  function preload() {
    if (!loading) {
      const size = currentSize();
      const other = size === 16 ? 32 : 16;
      const active = Promise.all(Object.keys(heights).map(id => load(size, id)));
      // Keep the second resolution available too for in-session setting changes.
      Promise.all(Object.keys(heights).map(id => load(other, id)));
      loading = active.then(results => results.every(Boolean));
    }
    return loading;
  }

  function visualHeight(enemy) {
    const id = monsterId(enemy);
    if (!valid(id)) return undefined;
    const configured = Number(enemy.def.visualHeight);
    const base = configured > 0 ? configured : heights[id];
    return base * (Number(enemy.scale) > 0 ? enemy.scale : 1);
  }

  function frameFor(enemy) {
    const p = clamp(Number(enemy.monsterProgress) || 0, 0, 1);
    if (enemy.dead) return 4;
    switch (enemy.monsterPhase) {
      case 'warn': return p < 0.58 ? 1 : 2;
      case 'attack': return p < 0.16 ? 2 : 3;
      case 'recover': return p < 0.78 ? 4 : 0;
      default: return 0;
    }
  }

  // Quantized motion driven by distance. Stationary monsters keep their feet planted.
  const motion={
    'rastrero-moqueta':['crawl',20], 'babosa-cobre':['crawl',30],
    'polilla-tubo':['flutter',15], 'caja-carga':['hop',24],
    'marco-ciego':['step',30], 'senalero-torcido':['step',20],
    'archivista-grapas':['step',24], 'valvula-respirante':['hop',30],
    'ascensor-sin-puertas':['slide',40], 'casillero-cazador':['step',40]
  };
  const walkStep=(e,id)=>Math.floor((e.stride||0)*8/motion[id][1])%8;
  const walkingPose=e=>e.anim?.cur==='Walk'&&(!e.monsterPhase||e.monsterPhase==='approach');
  function stickerKey(e) {
    if(e.dead||e.boss||e.flash>0||(e.monsterPhase&&e.monsterPhase!=='approach'))return null;
    const id=monsterId(e);
    if(!valid(id))return null;
    const name=key(currentSize(),id);
    if(!sheets.has(name))return null;
    return name+':'+direction(e)+':'+visualHeight(e)+':'+(walkingPose(e)?walkStep(e,id):-1);
  }
  function draw(ctx, enemy, x, y, opts = {}) {
    const id = monsterId(enemy);
    if (!valid(id)) return false;
    const size = currentSize();
    const sheet = sheets.get(key(size, id)) || sheets.get(key(size === 16 ? 32 : 16, id));
    if (!sheet) return false;
    const dir = direction(enemy), frame = frameFor(enemy);
    const bounds = sheet.frames[dir][frame];
    const unit = visualHeight(enemy) / sheet.baseHeight;
    let sx = 1, sy = 1, lift = 0;

    // Movement presentation is subtle, anchored to the opaque baseline.
    // The actual mechanics live in Enemy, independent from the artwork.

    const progress = clamp(Number(enemy.monsterProgress) || 0, 0, 1);
    const kind=motion[id][0],step=walkStep(enemy,id);
    const beat=[0, .7,1,.7,0,-.7,-1,-.7][step];
    const walking=walkingPose(enemy);
    let lean=0;
    if (enemy.dead) {
      const fall=clamp((.9-enemy.fade)/.42,0,1);
      const k=Math.floor(fall*7)/7;
      sy=1-.77*k*k;sx=1+.13*k;
      lean=(dir>4?-1:1)*k*(kind==='crawl'?.14:.83);
      lift=kind==='flutter'?6*(1-k):0;
    } else if (walking) {
      if(kind==='flutter'){lift=4+3*beat;sx=1-.18*Math.abs(beat);}
      if(kind==='hop'){lift=Math.round(5*Math.max(0,beat));sy=1+.07*beat;}
      if(kind==='slide'){lift=2+beat;lean=.025*beat;}
      if(kind==='step'){lift=0;lean=.055*beat;}
      if(kind==='crawl'){sx=1+.09*beat;sy=1-.08*beat;}
    } else if (enemy.monsterPhase === 'warn') {
      sy = 1 - 0.045 * Math.sin(progress * Math.PI);
    } else if (enemy.monsterPhase === 'attack') {
      sx = 1 + 0.04 * Math.sin(progress * Math.PI);
    } else if (enemy.monsterPhase === 'recover') {
      sy = 0.96 + 0.04 * progress;
    }

    const scaleX = unit * sx, scaleY = unit * sy;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Outer Enemy.draw already sets opacity. Do not fade a second time.
    if (opts.alpha != null) ctx.globalAlpha = Math.min(ctx.globalAlpha, clamp(opts.alpha, 0, 1));
    const img = opts.flash && G.Sprites?.white ? G.Sprites.white(sheet.img) : sheet.img;
    if(lean){ctx.translate(x,y);ctx.rotate(lean);ctx.translate(-x,-y);}
    if(walking&&(kind==='step'||kind==='crawl'||kind==='flutter')&&!enemy.dead){
      const n=sheet.size,left=Math.round(x-bounds.ax*scaleX),top=Math.round(y-lift-bounds.ay*scaleY);
      const split=kind==='step'?Math.max(0,Math.floor(bounds.ay-n*.18)):0;
      const part=(u,v,w,h,dx,dy)=>{
        if(h<=0)return;
        ctx.drawImage(img,frame*n+u,dir*n+v,w,h,left+Math.round(u*scaleX)+dx,top+Math.round(v*scaleY)+dy,
          Math.round((u+w)*scaleX)-Math.round(u*scaleX),Math.round((v+h)*scaleY)-Math.round(v*scaleY));
      };
      if(kind==='crawl'){
        for(let i=0;i<4;i++)part(i*n/4,0,n/4,n,0,-Math.round(1.6*Math.sin((step+i)*Math.PI/4)));
      }else{
        part(0,0,n,split,0,0);
        for(const side of [-1,1]){
          const dx=kind==='step'?Math.round(1.5*side*beat):0;
          const dy=kind==='step'?Math.round(lift-2*Math.max(0,beat*side)):0;
          part(side<0?0:n/2,split,n/2,n-split,dx,dy);
        }
      }
    }else ctx.drawImage(img, frame * sheet.size, dir * sheet.size, sheet.size, sheet.size,
      Math.round(x - bounds.ax * scaleX),
      Math.round(y - lift - bounds.ay * scaleY),
      Math.max(1, Math.round(sheet.size * scaleX)),
      Math.max(1, Math.round(sheet.size * scaleY)));
    ctx.restore();
    return true;
  }

  return { preload, draw, visualHeight, stickerKey };
})();

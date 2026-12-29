/* ============ audio.js — música, sintetizador y efectos de sonido ============
 * La música de menú usa su WAV aprobado; el resto se genera con Web Audio.
 *
 *   G.Audio.music('village')   usa el ambiente WAV del menú; otros temas usan data/music.js
 *   G.Audio.sfx('coin')        efecto de sonido (con límite de repetición)
 *   G.Audio.setVolume('music' | 'sfx', 0..1) · toggleMute()
 *
 * Los navegadores no dejan sonar nada hasta el primer clic o tecla, así que
 * el contexto se crea entonces y arranca la música que estuviera pedida.
 * El volumen se guarda en localStorage (es del navegador, no de la cuenta).
 */
G.Audio = (() => {
  const KEY = 'scp-survivor.audio';
  const MENU_TRACK = 'village';
  const MENU_TRACK_URL = 'assets/audio/menu/presencia-en-la-oscuridad-loop-60s-v1.wav';
  const MENU_PACK_URL = MENU_TRACK_URL.replace('.wav','.scpd');
  let ctx = null, master, outNode, musicBus, sfxBus, reverb, wet, field;
  let settings = { music: 0.55, sfx: 0.7, muted: false };
  try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* nada */ }
  function adopt(values){for(const k of ['music','sfx','muted'])if(k in values)settings[k]=values[k];}
  if(G.Preferences)adopt(G.Preferences.snapshot());
  const MENU_OVERLAP_SECONDS = 2.5;
  let noiseBuf = null, menuLoopPromise = null;

  function save() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* nada */ } }

  // ---------------- arranque ----------------

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -14; master.ratio.value = 4;
    const out = outNode = ctx.createGain(); out.gain.value = 0.9;
    master.connect(out).connect(ctx.destination);

    musicBus = ctx.createGain(); sfxBus = ctx.createGain();
    musicBus.connect(master); sfxBus.connect(master);
    field=G.AudioField?.create(ctx,sfxBus);

    // Reverb: respuesta al impulso generada (ruido que se apaga en 1,8 s).
    // Se rellena un momento después, a trozos: hacerlo de golpe bloqueaba la
    // carga de la página (~75 ms). Hasta entonces la música suena sin eco.
    reverb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.8);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    let ch = 0;
    const fill = () => {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) { const g = 1 - i / len; d[i] = (Math.random() * 2 - 1) * g * g * Math.sqrt(g); }
      if (++ch < 2) setTimeout(fill, 30); else reverb.buffer = ir;
    };
    setTimeout(fill, 300);
    wet = ctx.createGain(); wet.gain.value = 0.3;
    reverb.connect(wet).connect(musicBus);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    applyVolumes();
    return true;
  }

  function unlock() {
    if (!init()) return;
    field?.warm?.(()=>!settings.muted&&settings.sfx>0&&(!G.Game||G.Game.state==='ui'));
    // 'suspended' o 'interrupted' (iPhone al volver de otra app): se reanuda.
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (wanted === MENU_TRACK) startMenuTrack();
    else if (wanted && !current) startSong(wanted);
  }
  // En móvil, tocar la pantalla (pointerdown) no cuenta como gesto para el
  // sonido: sí levantar el dedo (pointerup / touchend). Se escuchan todos.
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(ev, unlock, { capture: true });

  let mix=[0,0],ambience,buttons,rainSource,rainGain,rainLevel=0;
  function archiveMix(env,ui){
    mix=[env,ui];if(!ctx)return;
    if(!ambience){
      ambience=ctx.createGain();buttons=ctx.createGain();
      ambience.connect(master);buttons.connect(master);
      ambience.gain.value=buttons.gain.value=0;
    }
    ambience.gain.setTargetAtTime(settings.muted?0:env,ctx.currentTime,.035);
    buttons.gain.setTargetAtTime(settings.muted?0:ui,ctx.currentTime,.025);
  }
  function archiveRain(level){
    if(!ctx||!ambience)return;
    if(level<=0){
      if(rainSource){rainGain.gain.setTargetAtTime(0,ctx.currentTime,.03);rainSource.stop(ctx.currentTime+.14);rainSource=null;}
      rainLevel=0;return;
    }
    if(!rainSource){
      rainGain=ctx.createGain();rainGain.gain.value=0;rainGain.connect(ambience);
      rainSource=ctx.createBufferSource();rainSource.buffer=noiseBuf;rainSource.loop=true;
      rainSource.connect(filt('bandpass',2300,.55,rainGain));rainSource.start();
    }
    if(level!==rainLevel){rainLevel=level;rainGain.gain.setTargetAtTime(level*.105,ctx.currentTime,.12);}
  }
  function archiveCue(id){
    if(!ctx||!buttons||settings.muted)return;
    const isUI=['click','select','back','confirm','error','gachaScan','gachaOpen','gachaCommon','gachaRare','gachaEpic'].includes(id);
    const bus=isUI?buttons:ambience;
    try{if((isUI||id==='radio')&&field?.play(id,{bus,volume:.29}))return;}catch(e){/* preserve legacy cues */}
    function burst(freq,dur,vol,delay=0,q=1){
      const t=ctx.currentTime+delay;
      noise(t,dur,filt('bandpass',freq,q,gainEnv(bus,t,.005,vol,dur*.37,dur*.55)));
    }
    const note=(f,end,dur,vol,delay=0)=>tone('sine',f,end,dur,vol,delay,bus);
    switch(id){
      case 'thunder':
        for(let i=0;i<5;i++){burst(115-i*13,.92,.66/(i+1),i*.32,.7);note(74-i*6,31,.85,.13/(1+i),i*.31);}
        break;
      case 'radio':
        burst(1650,.84,.14,0,3);note(940,920,.08,.048);
        burst(1100,.19,.14,.23,6);burst(1480,.26,.12,.44,5);note(710,680,.1,.04,.86);break;
      case 'draw':burst(850,.21,.21);burst(3700,.11,.16,.18);note(455,183,.13,.06,.19);break;
      case 'kit':burst(2600,.35,.14);burst(1200,.15,.28,.34);note(760,880,.12,.04,.42);break;
      case 'select':note(330,540,.13,.066);note(660,645,.12,.04,.075);burst(1800,.11,.18);break;
      case 'click':burst(2100,.068,.18);note(300,102,.08,.055);break;
    }
  }
  function applyVolumes() {
    archiveMix(...mix);
    if (!ctx) return;
    const t = ctx.currentTime;
    musicBus.gain.setTargetAtTime(settings.muted ? 0 : settings.music * 0.7, t, 0.05);
    // Los efectos se generan bajitos: ×2,4 los pone a la par de la música (medido).
    sfxBus.gain.setTargetAtTime(settings.muted ? 0 : settings.sfx * 2.4, t, 0.05);
    if (wanted === MENU_TRACK && !current && !settings.muted && settings.music > 0) startMenuTrack();
  }

  function previewPreferences(values){adopt(values);applyVolumes();}
  if(G.Preferences)G.Preferences.on(previewPreferences);
  function setVolume(which, v) { if(G.Preferences)return G.Preferences.commit({[which]:G.U.clamp(v,0,1)}); settings[which] = G.U.clamp(v, 0, 1); save(); applyVolumes(); }
  function toggleMute() { if(G.Preferences){G.Preferences.commit({muted:!G.Preferences.snapshot().muted});return settings.muted;} settings.muted = !settings.muted; save(); applyVolumes(); return settings.muted; }

  // ---------------- piezas básicas ----------------

  const midiFreq = m => 440 * Math.pow(2, (m - 69) / 12);

  function osc(type, f, t, end, dest) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t);
    o.connect(dest); o.start(t); o.stop(end + 0.05);
    return o;
  }

  function gainEnv(dest, t, a, peak, dur, rel, sus = 0.7) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(peak * sus, t + a, Math.max(0.02, dur * 0.4));
    g.gain.setTargetAtTime(0.0001, t + dur, rel / 3);
    g.connect(dest);
    return g;
  }

  function noise(t, dur, dest) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
    return s;
  }

  function filt(type, f, q, dest) {
    const b = ctx.createBiquadFilter();
    b.type = type; b.frequency.value = f; b.Q.value = q;
    b.connect(dest);
    return b;
  }

  function send(node, amount) {
    const s = ctx.createGain(); s.gain.value = amount;
    node.connect(s).connect(reverb);
  }

  // ---------------- instrumentos ----------------

  const INST = {
    flute(t, f, d, v, bus) {
      const lp = filt('lowpass', 3600, 0.5, bus);
      const g = gainEnv(lp, t, 0.045, 0.2 * v, d, 0.14, 0.82);
      send(g, 0.35);
      const o1 = osc('triangle', f, t, t + d + 0.3, g);
      const g2 = ctx.createGain(); g2.gain.value = 0.18; g2.connect(g);
      const o2 = osc('sine', f * 2, t, t + d + 0.3, g2);
      // Vibrato que entra poco a poco, como un flautista.
      const lfo = ctx.createOscillator(); lfo.frequency.value = 5.3;
      const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.35, d));
      lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
      lfo.start(t); lfo.stop(t + d + 0.35);
      // Soplo al atacar la nota.
      const bp = filt('bandpass', f * 2.2, 2, g);
      const ng = ctx.createGain(); ng.gain.setValueAtTime(0.25, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      ng.connect(bp); noise(t, 0.09, ng);
    },
    bell(t, f, d, v, bus) {
      const g = ctx.createGain(); g.connect(bus); send(g, 0.3);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22 * v, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, t + Math.min(d, 0.45) + 0.45);
      osc('sine', f, t, t + 1, g);
      const g2 = ctx.createGain(); g2.connect(g);
      g2.gain.setValueAtTime(0.35, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc('sine', f * 4, t, t + 0.12, g2);
    },
    pluck(t, f, d, v, bus) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
      lp.frequency.setValueAtTime(3200, t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 1.8), t + 0.22);
      const g = ctx.createGain(); g.connect(bus); send(g, 0.2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11 * v, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0008, t + Math.min(d, 0.35) + 0.25);
      lp.connect(g);
      osc('sawtooth', f, t, t + 0.7, lp);
    },
    bass(t, f, d, v, bus) {
      const lp = filt('lowpass', 900, 0.7, bus);
      const g = gainEnv(lp, t, 0.008, 0.34 * v, d * 0.9, 0.08, 0.65);
      osc('triangle', f, t, t + d + 0.2, g);
      const g2 = ctx.createGain(); g2.gain.value = 0.25; g2.connect(g);
      osc('square', f, t, t + d + 0.2, g2);
    },
    pad(t, f, d, v, bus) {
      const lp = filt('lowpass', 1100, 0.6, bus);
      const g = gainEnv(lp, t, 0.35, 0.05 * v, d, 0.7, 0.9);
      send(g, 0.5);
      osc('sawtooth', f * 1.004, t, t + d + 1, g);
      osc('sawtooth', f * 0.996, t, t + d + 1, g);
    },
    lead(t, f, d, v, bus) {
      const lp = filt('lowpass', 2600, 1, bus);
      const g = gainEnv(lp, t, 0.01, 0.075 * v, d, 0.08, 0.75);
      send(g, 0.2);
      const o1 = osc('square', f, t, t + d + 0.2, g);
      const o2 = osc('square', f * 1.006, t, t + d + 0.2, g);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 6;
      const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(f * 0.008, t + 0.2);
      lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
      lfo.start(t); lfo.stop(t + d + 0.25);
    },
    kick(t, v, bus) {
      const g = ctx.createGain(); g.connect(bus);
      g.gain.setValueAtTime(0.55 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      const o = osc('sine', 150, t, t + 0.25, g);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    },
    snare(t, v, bus) {
      const hp = filt('highpass', 1300, 0.7, bus);
      const g = ctx.createGain(); g.connect(hp); send(g, 0.15);
      g.gain.setValueAtTime(0.22 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      noise(t, 0.15, g);
      const g2 = ctx.createGain(); g2.connect(bus);
      g2.gain.setValueAtTime(0.12 * v, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc('triangle', 190, t, t + 0.1, g2);
    },
    hat(t, v, bus) {
      const hp = filt('highpass', 7500, 0.7, bus);
      const g = ctx.createGain(); g.connect(hp);
      g.gain.setValueAtTime(0.08 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      noise(t, 0.05, g);
    },
    shaker(t, v, bus) {
      const bp = filt('bandpass', 5200, 1.2, bus);
      const g = ctx.createGain(); g.connect(bp);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.07 * v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      noise(t, 0.08, g);
    }
  };

  // ---------------- secuenciador ----------------

  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midiOf(name) {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    if (!m) return null;
    return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }

  /** Acorde "F", "Dm", "C/E", "F#m"... -> { root (0-11), minor, bass (0-11) } */
  function parseChord(c) {
    const m = /^([A-G])(#|b)?(m?)(?:\/([A-G])(#|b)?)?$/.exec(c);
    const pc = (l, a) => (NOTE[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12) % 12;
    const root = pc(m[1], m[2]);
    return { root, minor: m[3] === 'm', bass: m[4] ? pc(m[4], m[5]) : root };
  }

  /**
   * Compila una canción de data/music.js a una lista de eventos por paso
   * (semicorchea). Melodías: "A4:4 C5:2 -:2" (nota:duración en semicorcheas).
   * Bajo y arpegios salen de los acordes con patrones de 16 caracteres.
   */
  function compile(song) {
    const bars = song.bars || song.chords.length;
    const steps = bars * 16;
    const ev = Array.from({ length: steps }, () => []);

    for (const tr of song.melody || []) {
      tr.bars.forEach((bar, bi) => {
        let s = 0;
        for (const tok of bar.trim().split(/\s+/)) {
          const [n, len] = tok.split(':');
          const L = +len || 1;
          if (n !== '-') {
            const midi = midiOf(n) + (tr.shift || 0);
            ev[(bi * 16 + s) % steps].push({ inst: tr.inst, f: midiFreq(midi), len: L, v: tr.vel || 1 });
          }
          s += L;
        }
      });
    }

    const chords = song.chords.map(parseChord);
    const chordTone = (ch, i, base) => {
      const third = ch.minor ? 3 : 4;
      const iv = [0, third, 7, 12, 12 + third, 19][i] || 0;
      return base + ch.root + iv;
    };
    for (let b = 0; b < bars; b++) {
      const ch = chords[b % chords.length];
      for (const tr of song.parts || []) {
        const pat = tr.pattern;
        const base = 12 * (tr.octave + 1);
        for (let s = 0; s < 16; s++) {
          const c = pat[s];
          if (!c || c === '.' || c === '-') continue;
          let len = 1;
          while (s + len < 16 && pat[s + len] === '-') len++;
          let midi;
          if (c === 'R') midi = base + (tr.useBass ? ch.bass : ch.root);
          else if (c === 'F') midi = base + ch.root + 7;
          else if (c === 'O') midi = base + ch.root + 12;
          else if (c === 'T') midi = base + ch.root + (ch.minor ? 3 : 4);
          else if (c === 'C') {           // acorde entero (pad)
            for (let i = 0; i < 3; i++) ev[b * 16 + s].push({ inst: tr.inst, f: midiFreq(chordTone(ch, i, base)), len, v: tr.vel || 1 });
            continue;
          } else midi = chordTone(ch, +c, base);
          ev[b * 16 + s].push({ inst: tr.inst, f: midiFreq(midi), len, v: tr.vel || 1 });
        }
      }
      for (const [inst, pat] of Object.entries(song.drums || {})) {
        for (let s = 0; s < 16; s++) {
          const c = pat[s];
          if (c && c !== '.') ev[b * 16 + s].push({ inst, drum: true, v: c === 'X' ? 1 : c === 'x' ? 0.75 : 0.45 });
        }
      }
    }
    return { steps, ev, bpm: song.bpm, swing: song.swing || 0 };
  }

  let wanted = null, current = null;
  const compiled = {};
  const fadingSongs = new Set();

  // Equal-power overlap joins the end to the head of the decoded WAV.
  // Keep the original artwork/audio file intact. The last sample of the
  // buffer is exactly the sample immediately preceding the loop start.
  function prepareMenuLoop(buffer) {
    const overlap = Math.min(Math.round(buffer.sampleRate * MENU_OVERLAP_SECONDS), Math.floor(buffer.length / 3));
    if (overlap < 2 || !buffer.numberOfChannels) throw new Error('Invalid menu audio');
    const endOffset = buffer.length - overlap;
    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
      const pcm = buffer.getChannelData(channel);
      for (let i = 1; i < overlap - 1; i++) {
        const theta = i / (overlap - 1) * Math.PI / 2;
        pcm[endOffset + i] = pcm[endOffset + i] * Math.cos(theta) + pcm[i] * Math.sin(theta);
      }
      pcm[buffer.length - 1] = pcm[overlap - 1];
    }
    return { buffer, loopStart: overlap / buffer.sampleRate, loopEnd: buffer.duration };
  }

  function ensureMenuLoop() {
    // Shared in-flight promise and decoded PCM survive navigation. Retry if
    // network/decode fails. The native WebAudio loop needs no JS timer or seek.
    if (!menuLoopPromise) {
      const fetchBytes = url => fetch(url).then(response => {
        if (!response.ok) throw new Error('Menu audio unavailable');
        return response.arrayBuffer();
      });
      const wav = () => fetchBytes(MENU_TRACK_URL).then(data => new Promise((resolve,reject) => {
        const pending = ctx.decodeAudioData(data,resolve,reject);
        pending?.then(resolve,reject);
      }));
      const packed = G.AudioPack?.supported?.() ? fetchBytes(MENU_PACK_URL).then(data => G.AudioPack.decode(ctx,data)).catch(wav) : wav();
      menuLoopPromise = packed.then(prepareMenuLoop).catch(error => {
        menuLoopPromise = null;
        throw error;
      });
    }
    return menuLoopPromise;
  }

  function stopFadingSongs() {
    if (!ctx) return;
    for (const bus of fadingSongs) {
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setValueAtTime(0.0001, ctx.currentTime);
      bus.disconnect();
    }
    fadingSongs.clear();
  }

  function stopMenuTrack() {
    if (!current || current.kind !== 'menu') return;
    const stopped = current;
    current = null;
    // Pending download or decode: its completion sees the replaced state.
    if (!stopped.source) return;
    const t = ctx.currentTime, node = stopped.gain.gain;
    node.cancelScheduledValues(t);
    node.setValueAtTime(node.value, t);
    node.linearRampToValueAtTime(0.0001, t + 0.12);
    try { stopped.source.stop(t + 0.13); } catch (e) {
      stopped.source.disconnect(); stopped.gain.disconnect();
    }
  }

  function startMenuTrack() {
    if (!ctx || current?.kind === 'menu' || settings.muted || settings.music <= 0) return;
    if (current) stopCurrent(true);
    const state = current = { name: MENU_TRACK, kind: 'menu', source: null };
    ensureMenuLoop().then(loop => {
      if (current !== state || wanted !== MENU_TRACK) return;
      const source = state.source = ctx.createBufferSource();
      const gain = state.gain = ctx.createGain(), t = ctx.currentTime;
      source.buffer = loop.buffer;
      source.loop = true;
      source.loopStart = loop.loopStart;
      source.loopEnd = loop.loopEnd;
      source.onended = () => {
        source.disconnect(); gain.disconnect();
        if (current === state) current = null;
      };
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(1, t + 0.8);
      source.connect(gain).connect(musicBus);
      source.start(t, loop.loopStart);
    }).catch(() => {
      // A later user gesture may retry. No state from a cancelled request
      // is allowed to interfere with the new track.
      if (current === state) current = null;
      state.source?.disconnect(); state.gain?.disconnect();
    });
  }

  function startSong(name) {
    if (!ctx || !G.MUSIC[name]) return;
    const song = compiled[name] || (compiled[name] = compile(G.MUSIC[name]));
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.8);
    bus.connect(musicBus);
    current = { name, kind: 'synth', song, bus, step: 0, next: ctx.currentTime + 0.1 };
  }

  function stopCurrent(immediate = false) {
    if (!current || current.kind === 'menu') return;
    const stopped = current;
    current = null;
    if (immediate) {
      stopped.bus.gain.cancelScheduledValues(ctx.currentTime);
      stopped.bus.gain.setValueAtTime(0.0001, ctx.currentTime);
      stopped.bus.disconnect();
      return;
    }
    const b = stopped.bus;
    b.gain.cancelScheduledValues(ctx.currentTime);
    b.gain.setValueAtTime(b.gain.value, ctx.currentTime);
    b.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.7);
    fadingSongs.add(b);
    setTimeout(() => { b.disconnect(); fadingSongs.delete(b); }, 900);
  }

  /** Cambia de tema (con fundido). null = silencio. */
  function music(name) {
    if (wanted === name) {
      if (name === MENU_TRACK && ctx && (!current || current.kind !== 'menu')) startMenuTrack();
      return;
    }
    wanted = name;
    if (!ctx) return;                    // arrancará al primer clic
    if (name === MENU_TRACK) {
      stopFadingSongs();
      stopCurrent(true);
      startMenuTrack();
      return;
    }
    stopMenuTrack();
    stopCurrent();
    if (name) startSong(name);
  }

  // Planificador: programa con 150 ms de antelación.
  setInterval(() => {
    if (!ctx || !current || current.kind !== 'synth' || ctx.state !== 'running') return;
    const c = current, sd = 60 / c.song.bpm / 4;
    while (c.next < ctx.currentTime + 0.15) {
      const i = c.step % c.song.steps;
      // Swing: retrasa las corcheas a contratiempo.
      const t = c.next + (i % 4 === 2 ? c.song.swing * sd : 0);
      for (const e of c.song.ev[i]) {
        if (e.drum) INST[e.inst](t, e.v, c.bus);
        else INST[e.inst](t, e.f, e.len * sd, e.v, c.bus);
      }
      c.next += sd;
      c.step++;
    }
  }, 25);

  // ---------------- efectos de sonido ----------------

  const last = {};
  let xpCombo = 0, xpT = 0, voices = 0;

  const SHOT_PITCH = {
    fire: 520, water: 700, electric: 1100, psychic: 800, grass: 640, ice: 900, poison: 400,
    ghost: 350, dragon: 300, fairy: 1200, normal: 600, fighting: 450, rock: 260, ground: 240,
    steel: 750, bug: 980, dark: 330, flying: 820
  };

  function tone(type, f0, f1, dur, vol, at = 0, bus = sfxBus) {
    const t = ctx.currentTime + at;
    const g = ctx.createGain(); g.connect(bus);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    const o = osc(type, f0, t, t + dur, g);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  }

  function hiss(dur, vol, type, f0, f1, at = 0, q = 1) {
    const t = ctx.currentTime + at;
    const b = ctx.createBiquadFilter(); b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f0, t);
    if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); b.connect(g); g.connect(sfxBus);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    noise(t, dur, b);
  }

  function arp(type, freqs, gap, dur, vol) { freqs.forEach((f, i) => tone(type, f, f, dur, vol, i * gap)); }

  const SFX = {
    hungryBreath(){tone('triangle',84,49,.39,.095);tone('sine',65,96,.27,.07,.22);},
    hungryOpen(){tone('square',119,43,.14,.06);tone('triangle',55,163,.42,.14,.14);tone('sine',128,36,.7,.23,.39);},
    hungrySnap(){tone('triangle',190,41,.16,.26);tone('square',350,59,.08,.04,.04);},
    hungryDown(){tone('triangle',165,29,.44,.21);tone('sine',466,698,.22,.08,.28);},
    supply(){
      tone('triangle',280,65,.09,.22);
      tone('square',840,270,.035,.04,.09);
      tone('triangle',165,54,.19,.26,.19);
      tone('sine',510,1020,.28,.09,.32);
    },
    hover:   () => tone('square', 1400, 1400, 0.025, 0.025),
    click:   () => { tone('square', 660, 990, 0.05, 0.06); },
    back:    () => tone('square', 880, 520, 0.07, 0.05),
    confirm: () => arp('triangle', [784, 988, 1319], 0.05, 0.12, 0.09),
    select:  () => tone('square', 990, 1180, 0.04, 0.045),
    error:   () => arp('square', [330, 262], 0.08, 0.09, 0.05),
    shot(o) {
      const f = SHOT_PITCH[o.type] || 600;
      if (o.kind === 'melee') hiss(0.12, 0.13, 'bandpass', 600, 2800, 0, 1.4);
      else if (o.kind === 'beam') { tone('sawtooth', f * 0.6, f * 0.35, 0.3, 0.05); hiss(0.25, 0.04, 'bandpass', f * 2, f, 0, 3); }
      else if (o.kind === 'nova') { hiss(0.2, 0.1, 'lowpass', 2400, 300); tone('sine', 140, 60, 0.16, 0.12); }
      else if (o.kind === 'aura') { tone('sine', f * 0.5, f * 0.55, 0.25, 0.04); tone('sine', f * 0.75, f * 0.8, 0.25, 0.03); }
      else if (o.kind === 'buff') arp('sine', [f, f * 1.25, f * 1.5], 0.05, 0.12, 0.05);
      else if (o.kind === 'orbit') tone('triangle', f, f * 1.5, 0.15, 0.04);
      else { tone('triangle', f * 1.5, f * 0.5, 0.09, 0.05); if (o.type === 'fire' || o.type === 'electric') hiss(0.06, 0.03, 'highpass', 3000); }
    },
    hit:     () => tone('triangle', 230, 90, 0.045, 0.045),
    faint:   () => tone('sine', 720, 240, 0.08, 0.04),
    bossDown() { hiss(0.7, 0.18, 'lowpass', 1500, 100); arp('triangle', [262, 330, 392, 523], 0.09, 0.4, 0.08); },
    xp() {
      const now = ctx.currentTime;
      xpCombo = now - xpT < 0.45 ? Math.min(xpCombo + 1, 24) : 0; xpT = now;
      tone('sine', 880 * Math.pow(2, xpCombo / 12), 0, 0.06, 0.035);
    },
    coin:    () => { tone('square', 1320, 1320, 0.05, 0.035); tone('square', 1760, 1760, 0.14, 0.035, 0.05); },
    heal:    () => arp('triangle', [523, 659, 784, 1047], 0.06, 0.18, 0.06),
    levelup: () => { arp('square', [523, 659, 784, 1047], 0.07, 0.14, 0.05); arp('triangle', [1047, 1319, 1568], 0.07, 0.3, 0.05); },
    hurt:    () => { tone('square', 150, 70, 0.14, 0.06); hiss(0.1, 0.06, 'lowpass', 900); },
    boss:    () => { [82, 123, 165].forEach(f => tone('sawtooth', f, f * 0.98, 1.3, 0.05)); INST.kick(ctx.currentTime, 1, sfxBus); },
    // Aviso provisional P09: apertura dimensional, separado de la música.
    riftOpen: () => { hiss(0.6,0.07,'bandpass',400,1800,0,1.2); arp('triangle',[220,440,220],0.18,0.24,0.07); },
    surge:   () => hiss(0.7, 0.12, 'lowpass', 500, 120),
    shiny:   () => [2093, 2637, 3136, 2349, 3520, 4186].forEach((f, i) => INST.bell(ctx.currentTime + i * 0.07, f, 0.3, 0.8, sfxBus)),
    shinyGet() { SFX.shiny(); arp('square', [784, 988, 1175, 1568], 0.1, 0.35, 0.05); },
    break:   () => { hiss(0.16, 0.12, 'lowpass', 1100, 200); tone('triangle', 140, 60, 0.12, 0.08); },
    chest:   () => { SFX.break(); arp('square', [1047, 1319, 1568, 2093], 0.06, 0.12, 0.04); },
    grass:   () => hiss(0.06, 0.03, 'highpass', 2600),
    ball:    () => { tone('triangle', 220, 70, 0.12, 0.12); hiss(0.08, 0.06, 'lowpass', 800); },
    shake:   () => tone('square', 420, 380, 0.04, 0.05),
    burst(o) {
      hiss(0.5, 0.14, 'bandpass', 400, 4000, 0, 0.8);
      const r = (o && o.rarity) || 1;
      const chord = [[523, 659, 784], [587, 740, 880], [659, 831, 988], [698, 880, 1047], [784, 988, 1175, 1568]][r - 1];
      chord.forEach(f => tone('triangle', f, f, 0.6 + r * 0.15, 0.04));
    },
    reveal(o) { INST.bell(ctx.currentTime, [523, 659, 784, 988, 1319][((o && o.rarity) || 1) - 1], 0.3, 0.8, sfxBus); },
    rift:    () => { [196, 233, 277, 330].forEach((f, i) => INST.pad(ctx.currentTime + i * 0.08, f, 1.4, 1.2, sfxBus)); hiss(0.9, 0.08, 'bandpass', 900, 300); },
    legend:  () => { arp('square', [523, 659, 784, 1047, 1319, 1568], 0.08, 0.3, 0.05); SFX.shiny(); },
    gameover: () => arp('triangle', [523, 440, 349, 262], 0.2, 0.35, 0.08),
    biome:   () => [392, 494, 587, 784].forEach(f => INST.pad(ctx.currentTime, f, 1.2, 1.4, sfxBus)),
    pause:   () => arp('square', [784, 523], 0.06, 0.07, 0.04),
    buy:     () => { SFX.coin(); arp('triangle', [659, 784, 1047], 0.05, 0.12, 0.06); }
  };

  // Separación mínima entre repeticiones del mismo efecto (ms).
  const MIN_GAP = { hit: 45, faint: 60, xp: 35, coin: 50, grass: 70, shot: 70, hover: 40, break: 60 };

  function sfx(name, opts) {
    if (!ctx || settings.muted || settings.sfx <= 0 || ctx.state !== 'running') return;
    try { if(field?.play(name,opts||{})) return; } catch(e) { /* fall back to the known legacy effect */ }
    const fn = SFX[name];
    if (!fn) return;
    const now = performance.now();
    const key = name === 'shot' && opts ? 'shot' + opts.kind : name;
    if (now - (last[key] || 0) < (MIN_GAP[name] || 0)) return;
    if (voices > 24) return;                    // tope de voces simultáneas
    last[key] = now;
    voices++; setTimeout(() => voices--, 150);
    try { fn(opts); } catch (e) { /* un efecto nunca debe romper el juego */ }
  }

  /** Para pruebas: mide pico y RMS de la salida durante `ms` milisegundos. */
  function debugMeter(ms = 2000) {
    if (!ctx) return Promise.resolve(null);
    const an = ctx.createAnalyser();
    an.fftSize = 2048;
    master.connect(an);
    const buf = new Float32Array(an.fftSize);
    let peak = 0, sum = 0, n = 0;
    return new Promise(res => {
      const t0 = performance.now();
      const id = setInterval(() => {
        an.getFloatTimeDomainData(buf);
        for (const v of buf) { const a = Math.abs(v); if (a > peak) peak = a; sum += v * v; n++; }
        if (performance.now() - t0 > ms) {
          clearInterval(id); master.disconnect(an);
          res({ peak: +peak.toFixed(3), rms: +Math.sqrt(sum / n).toFixed(4) });
        }
      }, 40);
    });
  }

  /** Para grabar vídeos: la salida final como MediaStream (MediaRecorder). */
  /**
   * Para grabar vídeos: el sonido del juego como MediaStream.
   * @param solo  sólo a la grabación (deja de sonar por los altavoces)
   */
  function debugStream(solo = false) {
    if (!ctx) return null;
    const d = ctx.createMediaStreamDestination();
    outNode.connect(d);
    if (solo) { try { outNode.disconnect(ctx.destination); } catch (e) { /* ya estaba */ } }
    return d.stream;
  }

  function scene(options){
    if(!field)return;
    try{field.scene({...options,active:options.active&&!settings.muted&&settings.sfx>0});}catch(e){/* sound cannot interrupt gameplay */}
  }
  return {
    archiveMix, archiveRain, archiveCue, music, sfx, scene, setVolume, toggleMute, previewPreferences, unlock, debugMeter, debugStream,
    /** ¿Ya puede sonar? (el navegador sólo deja tras tocar algo, salvo excepciones) */
    canPlay() { return !!ctx && ctx.state === 'running'; },
    get settings() { return settings; },
    get running() { return !!ctx && ctx.state === 'running'; },
    get track() { return current && current.name; }
  };
})();

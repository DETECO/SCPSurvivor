const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const sourcePath = path.join(root, 'js', 'core', 'audio.js');
const approvedTrack = 'assets/audio/menu/presencia-en-la-oscuridad-loop-60s-v1.wav';
const seamSeconds = 2.5;
const settled = () => new Promise(resolve => setImmediate(resolve));

function audioBuffer(channels, sampleRate) {
  return {
    numberOfChannels: channels.length,
    sampleRate,
    length: channels[0].length,
    duration: channels[0].length / sampleRate,
    getChannelData(channel) { return channels[channel]; },
  };
}
function mockBuffer() {
  const rate = 100, n = rate * 10;
  return audioBuffer([Float32Array.from({length:n}, (_, i) => .2 * Math.cos(i / 20)), Float32Array.from({length:n}, (_, i) => .2 * Math.sin(i / 20))], rate);
}

function loadAudio({ rejectFirstFetch = false, holdFetch = null, decodedBuffer = null, fieldBank = false, packed = null } = {}) {
  const connections = [], sources = [], contexts = [], requests = [];
  let decodeAttempts = 0;
  function makeNode(kind) {
    const node = {
      kind,
      connections: [],
      gain: {
        value: 1,
        calls: [],
        setValueAtTime(value, time) { this.value = value; this.calls.push(['set', value, time]); },
        setTargetAtTime(value, time, constant) { this.value = value; this.calls.push(['target', value, time, constant]); },
        linearRampToValueAtTime(value, time) { this.value = value; this.calls.push(['ramp', value, time]); },
        exponentialRampToValueAtTime(value, time) { this.value = value; this.calls.push(['exponential', value, time]); },
        cancelScheduledValues(time) { this.calls.push(['cancel', time]); },
      },
      connect(target) { this.connections.push(target); connections.push([this, target]); return target; },
      disconnect(target) { this.disconnected = true; this.disconnectTarget = target || null; },
    };
    return node;
  }

  class MockAudioContext {
    constructor() {
      this.state = 'suspended';
      this.currentTime = 1;
      this.sampleRate = 44100;
      this.destination = makeNode('destination');
      this.gainCount = 0;
      contexts.push(this);
    }
    createDynamicsCompressor() { const n = makeNode('compressor'); n.threshold = { value: 0 }; n.ratio = { value: 0 }; return n; }
    createGain() {
      const node = makeNode('gain-' + this.gainCount++);
      if (this.gainCount === 2) this.musicBus = node;
      return node;
    }
    createConvolver() { const n = makeNode('convolver'); n.buffer = null; return n; }
    createBuffer(channels, length, rate) { return audioBuffer(Array.from({length:channels},()=>new Float32Array(length)), rate); }
    createBufferSource() {
      const n = makeNode('buffer-source');
      n.started = []; n.stopped = []; n.playbackRate={value:1};
      n.start = (...args) => n.started.push(args);
      n.stop = time => n.stopped.push(time);
      sources.push(n);
      return n;
    }
    decodeAudioData(_data, ok) {
      decodeAttempts++;
      const buffer = decodedBuffer || mockBuffer();
      if(ok) queueMicrotask(() => ok(buffer));
      return Promise.resolve(buffer);
    }
    resume() { this.state = 'running'; return Promise.resolve(); }
  }

  const G = {
    U: { clamp(value, min, max) { return Math.max(min, Math.min(max, value)); } },
    MUSIC: { forest: { bars: 1, chords: ['C'], bpm: 120, melody: [], parts: [], drums: {} } },
  };
  const context = {
    G,
    window: { AudioContext: MockAudioContext },
    fetch: async url => {
      requests.push(url);
      if(rejectFirstFetch && requests.length===1) throw new Error('red');
      if(holdFetch) await holdFetch;
      return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)};
    },
    localStorage: {getItem(){return null},setItem(){}},
    addEventListener(){}, setTimeout(){return 1}, setInterval(){return 1},
    performance: {now:() => 1000}, Math, Float32Array,
  };
  if(fieldBank)vm.runInNewContext(fs.readFileSync(path.join(root,'js/core/audio-field.js'),'utf8'),context);
  if(packed)G.AudioPack={supported:()=>true,decode:async()=>{if(packed==='reject')throw Error('invalid pack');return decodedBuffer||mockBuffer();}};
  vm.runInNewContext(fs.readFileSync(sourcePath, 'utf8'), context, {filename:sourcePath});
  return {audio:G.Audio, connections, sources, contexts, requests, get decodeAttempts(){return decodeAttempts}};
}

test('el WAV aprobado espera gesto de usuario y usa un bucle nativo por el bus musical', async () => {
  const {audio, connections, contexts, requests, sources} = loadAudio();
  audio.music('village');
  assert.equal(requests.length, 0, 'no descarga ni inicia audio antes del gesto');
  audio.unlock();
  await settled();
  assert.deepEqual(requests,[approvedTrack]);
  assert.equal(sources.length,1);
  const source=sources[0];
  assert.equal(source.loop,true);
  assert.equal(source.loopStart,seamSeconds);
  assert.equal(source.loopEnd,source.buffer.duration);
  assert.equal(source.started[0][1],source.loopStart);
  assert.equal(audio.track,'village');
  const route=connections.find(([from])=>from===source);
  assert.notEqual(route[1],contexts[0].musicBus);
  assert.ok(connections.some(([from,to])=>from===route[1]&&to===contexts[0].musicBus));
  assert.equal(contexts.length,1);
});

test('mute y volumen actuan sobre el bus existente', async () => {
  const {audio, contexts, sources}=loadAudio();
  audio.music('village');audio.unlock();await settled();
  assert.ok(sources[0]);
  audio.setVolume('music',.3);
  const musicBus=contexts[0].musicBus;
  assert.equal(musicBus.gain.value,.21);
  assert.equal(audio.toggleMute(),true);assert.equal(musicBus.gain.value,0);
  assert.equal(audio.toggleMute(),false);assert.equal(musicBus.gain.value,.21);
});

test('partida, pausa y regreso usan una sola fuente activa y conservan PCM decodificado', async () => {
  const qa=loadAudio(),{audio,sources,requests}=qa;
  audio.music('village');audio.unlock();await settled();
  const first=sources[0];
  audio.music('forest');
  assert.equal(first.stopped.length,1);
  first.onended();
  assert.equal(first.disconnected,true);
  assert.equal(audio.track,'forest');
  audio.unlock();assert.equal(audio.track,'forest');
  assert.equal(sources.length,1);
  audio.music('village');await settled();
  assert.equal(audio.track,'village');
  assert.equal(sources.length,2);
  assert.equal(sources[1].buffer,first.buffer,'reutiliza PCM ya mezclado');
  assert.equal(requests.length,1);assert.equal(qa.decodeAttempts,1);
  audio.unlock();audio.music('village');await settled();
  assert.equal(sources.length,2,'desbloqueos sucesivos no duplican fuentes');
  audio.music(null);
  assert.equal(sources[1].stopped.length,1);assert.equal(audio.track,null);
});

test('si la descarga falla, el gesto siguiente puede reintentar', async () => {
  const qa=loadAudio({rejectFirstFetch:true});
  qa.audio.music('village');qa.audio.unlock();await settled();
  assert.equal(qa.audio.track,null);assert.equal(qa.sources.length,0);
  qa.audio.unlock();await settled();
  assert.equal(qa.audio.track,'village');assert.equal(qa.requests.length,2);assert.equal(qa.sources.length,1);
});

test('salir durante la descarga impide reproducir el menu sobre la partida', async () => {
  let release;
  const holdFetch=new Promise(resolve=>{release=resolve});
  const qa=loadAudio({holdFetch});
  qa.audio.music('village');qa.audio.unlock();qa.audio.unlock();
  assert.equal(qa.requests.length,1);
  assert.equal(qa.audio.track,'village','un tema pendiente permite que el menu lo cancele');
  qa.audio.music('forest');
  release();await settled();
  assert.equal(qa.audio.track,'forest');
  assert.equal(qa.sources.length,0);
  qa.audio.music('village');await settled();
  assert.equal(qa.sources.length,1);assert.equal(qa.requests.length,1);
});

test('el empalme PCM real continua la forma de onda original sin paso por silencio', async () => {
  const wav=fs.readFileSync(path.join(root,approvedTrack));
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.toString('ascii',36,40),'data');
  const rate=wav.readUInt32LE(24), channels=wav.readUInt16LE(22), frameBytes=wav.readUInt16LE(32);
  assert.equal(wav.readUInt16LE(34),16);
  const frames=wav.readUInt32LE(40)/frameBytes, seam=Math.round(rate*seamSeconds);
  const original=(ch,i)=>wav.readInt16LE(44+i*frameBytes+ch*2)/32768;
  const pcm=audioBuffer(Array.from({length:channels},(_,ch)=>Float32Array.from({length:frames},(_,i)=>original(ch,i))),rate);
  const {audio,sources}=loadAudio({decodedBuffer:pcm});
  audio.music('village');audio.unlock();await settled();
  const source=sources[0],n=source.buffer.length;
  assert.equal(source.loopStart,seam/rate);
  assert.equal(source.loopEnd,frames/rate);
  assert.equal(source.buffer,pcm);
  for(let ch=0;ch<channels;ch++){
    const data=source.buffer.getChannelData(ch);
    assert.equal(data[n-1],original(ch,seam-1),'la ultima muestra es la anterior al punto de repeticion');
    assert.equal(data[seam],original(ch,seam));
    assert.equal(data[n-seam],original(ch,n-seam),'entrada del cruce intacta');
    assert.equal(data[n-1]-data[seam],original(ch,seam-1)-original(ch,seam),'sin salto artificial en la junta');
    const w=Math.floor(rate*.125);
    for(let i=n-seam;i+w<=n;i+=w){
      let sum=0;for(let j=i;j<i+w;j++)sum+=data[j]*data[j];
      assert.ok(Math.sqrt(sum/w)>.035,'sin silencio en ventanas de 125 ms');
    }
  }
});


test('F2 prefers the compact audio and preserves a single loop; WAV remains a functional fallback',async()=>{
 const a=loadAudio({packed:'ok'});a.audio.music('village');a.audio.unlock();await settled();
 assert.deepEqual(a.requests,[approvedTrack.replace('.wav','.scpd')]);assert.equal(a.sources.length,1);assert.equal(a.decodeAttempts,0);assert.equal(a.audio.track,'village');
 const b=loadAudio({packed:'reject'});b.audio.music('village');b.audio.unlock();await settled();await settled();
 assert.deepEqual(b.requests,[approvedTrack.replace('.wav','.scpd'),approvedTrack]);assert.equal(b.sources.length,1);assert.equal(b.decodeAttempts,1);assert.equal(b.audio.track,'village');
});
test('F2 real field bank follows separate volume routes and stops the room in pause or mute',()=>{
 const {audio,contexts,sources,connections}=loadAudio({fieldBank:true});audio.unlock();audio.archiveMix(.5,.4);
 const ctx=contexts[0];audio.sfx('shot',{model:'pistol'});audio.archiveCue('gachaEpic');
 assert.equal(sources.length,2);
 const route=s=>connections.find(([from])=>from===connections.find(([n])=>n===s)[1])[1];
 const weapons=route(sources[0]),ui=route(sources[1]);assert.notEqual(weapons,ui);assert.equal(ui.gain.value,.4);
 audio.setVolume('sfx',0);ctx.currentTime=2;audio.sfx('shot',{model:'smg'});assert.equal(sources.length,2);assert.equal(weapons.gain.value,0);
 audio.archiveCue('click');assert.equal(sources.length,3);
 audio.setVolume('sfx',.5);audio.scene({active:true,map:1,sector:1,player:{x:0,y:0},enemies:[],dt:1/60});const room=sources.at(-1);assert.equal(room.loop,true);
 audio.scene({active:true,map:1,sector:1,player:{x:0,y:0},enemies:[],dt:1/60});assert.equal(sources.at(-1),room);
 audio.scene({active:false});assert.equal(room.stopped.length,1);
 audio.scene({active:true,map:1,sector:1,player:{x:0,y:0},enemies:[],dt:1/60});const room2=sources.at(-1);assert.notEqual(room2,room);
 audio.toggleMute();audio.scene({active:true,map:1,sector:1,player:{x:0,y:0},enemies:[],dt:1/60});assert.equal(room2.stopped.length,1);assert.equal(ui.gain.value,0);assert.equal(weapons.gain.value,0);
 const n=sources.length;ctx.currentTime=3;audio.archiveCue('gachaRare');audio.sfx('shot',{model:'AN09'});assert.equal(sources.length,n);
});

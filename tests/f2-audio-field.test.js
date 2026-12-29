'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
function load(){
 const G={},ctx={G,DecompressionStream,Blob,Response,setTimeout};vm.createContext(ctx);
 vm.runInContext(read('js/core/audio-field.js'),ctx);vm.runInContext(read('js/core/audio-pack.js'),ctx);return G;
}
function context(){
 const nodes=[],sources=[],param=value=>({value,setTargetAtTime(v){this.value=v;}});
 const node=kind=>{const n={kind,connections:[],gain:param(1),frequency:param(0),Q:param(0),pan:param(0),playbackRate:param(1),connect(to){this.connections.push(to);return to;},disconnect(){this.disconnected=true;}};nodes.push(n);return n;};
 const audio={currentTime:0,state:'running',createBuffer(ch,n,rate){const d=Array.from({length:ch},()=>new Float32Array(n));return{duration:n/rate,length:n,sampleRate:rate,getChannelData:i=>d[i]};},
 createBufferSource(){const n=node('source');n.start=()=>{n.started=true;};n.stop=()=>{n.stopped=true;};n.finish=()=>n.onended?.();sources.push(n);return n;},createGain:()=>node('gain'),createBiquadFilter:()=>node('filter'),createStereoPanner:()=>node('pan')};
 return {audio,nodes,sources,bus:node('bus')};
}
test('all weapon and event profiles are original finite bounded distinct samples',()=>{
 const f=load().AudioField,models=['pistol','smg','shotgun','baton','AR01','CC04','IN03','FR07','PE04','RU04','TE01','AN09','F24','AF01'];
 const ids=models.map(model=>f.key('shot',{model}));assert.equal(new Set(ids).size,13);assert.equal(ids.at(-1),'pistol');
 for(const id of Object.keys(f.profiles)){
  const a=f.render(id),b=f.render(id);assert.ok(a.length>1000);assert.equal(a.length,b.length);
  let max=0,energy=0;for(let i=0;i<a.length;i++){assert.ok(Number.isFinite(a[i]));max=Math.max(max,Math.abs(a[i]));energy+=a[i]*a[i];assert.equal(a[i],b[i]);}
  assert.ok(max<=.741&&max>.02&&energy>0,id);assert.ok(Math.abs(a[0])<1e-6&&Math.abs(a.at(-1))<.002,id);
 }
});
test('sound field limits voices, rate-limits hits, caches samples and routes UI to its own bus',()=>{
 const f=load().AudioField,c=context(),a=f.create(c.audio,c.bus);
 a.play('impact');a.play('impact');assert.equal(c.sources.length,1);
 c.audio.currentTime=.2;a.play('impact');assert.equal(a.debug().cached,1);assert.equal(c.sources.length,2);
 for(const name of ['shotgun','pistol','smg','baton','CC04','TE01','reload','radio','FR07','RU04','AR01','IN03'])a.play(name);
 assert.equal(a.debug().voices,10);
 for(const name of ['boss','levelup','gachaEpic','hurt','riftOpen'])a.play(name);assert.equal(a.debug().voices,14);
 c.sources.forEach(s=>s.finish());assert.equal(a.debug().voices,0);
 c.audio.currentTime=2;const ui={name:'interface'};a.play('gachaRare',{bus:ui,volume:.3});assert.ok(c.nodes.some(n=>n.connections.includes(ui)));
});
test('five ambient loops have continuous seam and stop on pause; footsteps and occluded enemies bounded',()=>{
 const f=load().AudioField,c=context(),a=f.create(c.audio,c.bus);
 for(let map=1;map<=5;map++){const v=f.ambientRender(map),start=Math.round(v.loopStart*v.rate);assert.ok(Math.abs(v.data.at(-1)-v.data[start-1])<1e-7);}
 const p={x:0,y:0},enemy={x:80,y:0,def:{monsterId:'m'}};
 for(let i=0;i<90;i++){p.x=i*.7;c.audio.currentTime=i/60;a.scene({active:true,player:p,map:2,sector:1,dt:1/60,enemies:[enemy],blocked:()=>true});}
 assert.equal(a.debug().ambient,2);assert.ok(c.nodes.some(n=>n.kind==='filter'));assert.ok(a.debug().voices<=10);
 a.scene({active:false});assert.equal(a.debug().ambient,0);assert.ok(c.sources.some(n=>n.loop&&n.stopped));
 a.scene({active:true,player:p,map:4,sector:2,dt:.016,enemies:[]});assert.equal(a.debug().ambient,4);assert.equal(a.debug().ambientCached,2);
});
test('native deflate decoder preserves all 5,292,000 PCM samples and rejects corrupt payload',async()=>{
 const f=load().AudioPack,c=context(),dir=path.join(root,'assets/audio/menu'),name='presencia-en-la-oscuridad-loop-60s-v1',wav=fs.readFileSync(path.join(dir,name+'.wav')),packed=fs.readFileSync(path.join(dir,name+'.scpd'));
 let offset=12;while(wav.toString('ascii',offset,offset+4)!=='data'){const n=wav.readUInt32LE(offset+4);offset+=8+n+(n&1);}offset+=8;
 assert.ok(packed.length/wav.length<.27);const b=await f.decode(c.audio,packed,async()=>{});assert.equal(b.length,2646000);
 const left=b.getChannelData(0),right=b.getChannelData(1);for(let i=0;i<b.length;i++){if(left[i]!==wav.readInt16LE(offset+4*i)/32768||right[i]!==wav.readInt16LE(offset+4*i+2)/32768)assert.fail('sample '+i);}
 await assert.rejects(f.decode(c.audio,Uint8Array.from([1,2,3]),async()=>{}));
});
test('both source and production entry point use the intended sound paths, and game state gates audio',()=>{
 const dev=read('dev.html'),audio=read('js/core/audio.js'),game=read('js/game.js'),gacha=read('js/ui/gacha-trial-ui.js');
 assert.ok(dev.indexOf('js/core/audio-pack.js')<dev.indexOf('js/core/audio.js'));assert.ok(dev.indexOf('js/core/audio-field.js')<dev.indexOf('js/core/audio.js'));
 assert.match(audio,/AudioPack\.decode\(ctx,data\)\)\.catch\(wav\)/);assert.match(audio,/field\?\.play\(name,opts\|\|\{\}\)/);
 assert.match(game,/state==='playing'&&!!pl&&!!e/);assert.match(game,/requestPauseExit/);
 assert.match(gacha,/revealPlayed\)return/);assert.match(gacha,/rarity==='exceptional'\)\?'gachaEpic'/);
 for(const p of ['js/systems/arsenal-attacks.js','js/systems/field-combat.js'])assert.match(read(p),/model:copy\.model/);
});

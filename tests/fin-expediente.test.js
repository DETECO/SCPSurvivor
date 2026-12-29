'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const source=fs.readFileSync('js/ui/fin-expediente.js','utf8');
function fixture({calm=false,reduced=false}={}){
 let seq=0,now=0,randoms=0;const nodes=new Map(),frames=new Map();
 const make=id=>({id,hidden:id==='field-result',dataset:{},textContent:'',src:'',parentElement:{attrs:{},setAttribute(k,v){this.attrs[k]=v}},removeAttribute(k){if(k==='src')this.src=''},focus(){this.focused=true}});
 const el=id=>{if(!nodes.has(id))nodes.set(id,make(id));return nodes.get(id);};
 const G={Settings:{get:k=>k==='calm'&&calm},World:{fixture:{p1full:{id:'m01'}}},RiftExpedition:{state:{active:false}},DimensionalRifts:{}};
 const env={G,document:{getElementById:el},matchMedia:()=>({matches:reduced}),crypto:{getRandomValues(a){a[0]=0;randoms++;return a}},requestAnimationFrame(fn){frames.set(++seq,fn);return seq},cancelAnimationFrame(id){frames.delete(id)}};
 vm.runInNewContext(source,env);let player={soldierId:'guard'},s={phase:'combat',sector:1};
 const r={reason:'death',sector:1,elapsed:26,kills:10,level:2,wavesCompleted:0,bossesDefeated:0,bossesEvaded:0,runSeed:4};
 const tick=()=>G.FinExpediente.tick(player,s);
 const live=()=>{s={phase:'combat',sector:1};tick()};
 const result=(changes={})=>{s={phase:'finished',sector:1,result:{...r,...changes}};tick()};
 const pump=ms=>{now+=ms;const f=[...frames.values()];frames.clear();for(const fn of f)fn(now);};
 const read=()=>Object.fromEntries(['result-map','result-sector','result-title','result-time','result-kills','result-level','result-waves','result-bosses','result-evaded'].map(id=>[id,el(id).textContent]));
 return {G,doc:env.document,el,live,result,tick,pump,read,player,randoms:()=>randoms,frames:()=>frames.size};
}
test('a single actual eligible photo, stable across ticks, no consecutive duplicate',()=>{
 const f=fixture();f.live();f.result();const img=f.el('result-photo');assert.match(img.src,/caida-[123]\.webp$/);
 const first=img.src;img.onload();assert.equal(img.hidden,false);assert.equal(f.el('result-photo-caption').hidden,false);
 for(let i=0;i<30;i++)f.tick();assert.equal(img.src,first);assert.equal(f.randoms(),1);
 f.live();assert.equal(f.el('field-result').hidden,true);assert.equal(img.src,'');f.result();assert.notEqual(img.src,first);assert.equal(f.randoms(),2);
});
test('death in M03 falls back to an approved illustration; extraction has no death image',()=>{
 const f=fixture({calm:true});f.G.World.fixture.p1full.id='m03';f.player.soldierId='medic';
 f.live();f.result({sector:2});const image=f.el('result-photo');assert.match(image.src,/caida-[123]\.webp$/);
 image.onload();assert.equal(f.el('result-photo-caption').textContent,'Ilustración de soldado caído');
 assert.equal(f.el('result-map').textContent,'M03');
 f.live();f.result({reason:'extracted'});assert.equal(image.src,'');
});
test('directed mode reads the completed-sector stat without adjusting the results',()=>{
 const f=fixture({calm:true});f.G.MapTrial={directed:true};f.live();
 f.result({sector:2,wavesCompleted:0,sectorsCompleted:1});
 assert.equal(f.el('result-sector').textContent,'Sector 2');
 assert.equal(f.el('result-wave-label').textContent,'Sectores superados');
 assert.equal(f.el('result-waves').textContent,'1');
});
test('the actual canvas is preferred, and export or decode errors fall back to the illustrations',()=>{
 const f=fixture({calm:true});
 f.doc.createElement=()=>({
   getContext:()=>({drawImage:(source)=>assert.equal(source,canvas)}),
   toDataURL:()=> 'data:image/jpeg;base64,frame'
 });
 const canvas={width:1140,height:2300};
 const exhibit=f.G.FinExpediente;
 f.live();exhibit.recordFrame(canvas,f.G.World.fixture);exhibit.capture();f.result();
 const image=f.el('result-photo');assert.match(image.src,/^data:image\/jpeg/);
 image.onerror();const first=image.src;assert.match(first,/caida-[123]\.webp$/);
 image.onerror();assert.notEqual(image.src,first);image.onload();
 assert.equal(f.el('result-evidence').dataset.photo,'illustration');
});
test('real stats, animated once, accessible final values, time never overflows minutes, cancellation',()=>{
 const f=fixture();f.live();f.result();
 assert.equal(f.el('result-time').parentElement.attrs['aria-label'],'00:26');assert.equal(f.el('result-kills').parentElement.attrs['aria-label'],'10');
 f.pump(16);f.pump(220);assert.ok(+f.el('result-kills').textContent>0&&+f.el('result-kills').textContent<10);
 f.pump(300);assert.deepEqual(f.read(),{'result-map':'M01','result-sector':'Sector 1','result-title':'Has caído','result-time':'00:26','result-kills':'10','result-level':'2','result-waves':'0','result-bosses':'0','result-evaded':'0'});
 f.live();f.result({elapsed:3723,kills:143,level:17,bossesDefeated:2});f.pump(1);f.pump(500);assert.equal(f.el('result-time').textContent,'62:03');assert.equal(f.el('result-kills').textContent,'143');
 f.live();f.result();assert.ok(f.frames()>0);f.G.FinExpediente.reset();assert.equal(f.frames(),0);assert.equal(f.el('field-result').hidden,true);
});
test('quiet/reduced motion show final values immediately and stale image callback cannot reopen',()=>{
 for(const opts of [{calm:true},{reduced:true}]){
  const f=fixture(opts);f.live();f.result();assert.equal(f.frames(),0);assert.equal(f.el('result-time').textContent,'00:26');assert.equal(f.el('field-result').dataset.motion,'off');const cb=f.el('result-photo').onload;
  f.G.FinExpediente.reset();cb();assert.equal(f.el('result-photo').hidden,true);
 }
});
test('missing value is not invented while fallback retries',()=>{
 const f=fixture({calm:true});f.live();f.result({kills:undefined});assert.equal(f.el('result-kills').textContent,'—');f.el('result-photo').onerror();assert.equal(f.el('result-photo-status').hidden,false);
});
test('HTML has unique result IDs, source wiring preserves both real actions and no reward changes',()=>{
 const html=fs.readFileSync('dev.html','utf8'),tech=fs.readFileSync('js/ui/technical-ui.js','utf8');
 for(const id of ['field-result','result-title','result-photo','result-info','result-time','result-kills','result-level','result-waves','result-bosses','result-evaded','btn-result-restart','btn-result-menu'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.match(html,/fin-expediente\.css\?v=1/);assert.ok(html.indexOf('js/ui/fin-expediente.js')<html.indexOf('js/ui/technical-ui.js'));
 assert.match(tech,/el\('btn-result-restart'\)\.onclick = start/);assert.match(tech,/el\('btn-result-menu'\)\.onclick = \(\) => G\.Game\.toUI\(\)/);assert.match(tech,/G\.FinExpediente\?\.tick\(player,s\)/);
 assert.doesNotMatch(source,/Math\.random|localStorage|FieldCombat|Expedition\.finish|RunContinuity/);
});
test('responsive CSS contract and safe-area budget; anchored action footer in both orientations',()=>{
 const css=fs.readFileSync('css/fin-expediente.css','utf8');
 assert.match(css,/grid-template-rows:auto minmax\(0,1fr\) auto/);
 assert.match(css,/result-file-body[^}]*overflow:auto/);assert.match(css,/result-file-head[^}]*position:relative;inset:auto;height:auto/);
 assert.match(css,/min-height:45px/);assert.match(css,/orientation:landscape/);assert.match(css,/prefers-reduced-motion:reduce/);
 for(const [w,h,l,r,t,b] of [[390,844,0,0,47,34],[844,390,47,47,0,21],[844,320,47,47,0,21]]){
  const usableW=w-l-r-24,usableH=h-t-b-16;const footer=h<w?45:96,body=usableH-footer-58-24;
  assert.ok(usableW>=320&&body>=95);console.log('Geometry budget (not browser layout)',w,h,usableW,body);
 }
});

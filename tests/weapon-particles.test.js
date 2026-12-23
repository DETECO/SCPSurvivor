const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function setup(){
 const G={};vm.runInNewContext(fs.readFileSync(path.join(root,'js/ui/weapon-particles.js'),'utf8'),{G,Math:Object.assign(Object.create(Math),{random(){throw Error('random used')}}),Number,Object});return G.WeaponParticles;
}
function canvas(){
 const calls=[];return {calls,globalAlpha:1,save(){},restore(){},translate(...v){calls.push(['translate',...v])},rotate(...v){calls.push(['rotate',...v])},scale(...v){calls.push(['scale',...v])},fillRect(...v){calls.push(['rect',...v])}};
}
test('all playable models and fusion have bounded deterministic effects',()=>{
 const p=setup(),ids=['pistol','smg','shotgun','baton','AR01','CC04','IN03','FR07','PE04','RU04','TE01','AN09','F24'];
 for(const id of ids)for(const n of [16,32]){
  const c=canvas(),d=canvas();assert(p.draw(c,id,{x:13,y:8},Math.PI/4,.06,n));p.draw(d,id,{x:13,y:8},Math.PI/4,.06,n);
  assert.deepEqual(c.calls,d.calls);assert.deepEqual(c.calls[0],['translate',13,8]);assert.deepEqual(c.calls[2],['scale',n/32,n/32]);
  assert(c.calls.filter(x=>x[0]==='rect').length<=12);
 }
});
test('clock has twelve marks, emitter is cyan, pistol warm, and idle draws nothing',()=>{
 const p=setup(),c=canvas();p.draw(c,'AN09',{x:0,y:0},0,.16,32);
 assert.equal(c.calls.filter(x=>x[0]==='rect').length,12);
 assert.equal(p.styles.TE01.kind,'ion');assert.equal(p.styles.pistol.colors[1],'#ffac52');
 const idle=canvas();assert.equal(p.draw(idle,'pistol',{x:1,y:2},0,0,16),false);
 assert.equal(p.draw(idle,'unknown',{x:1,y:2},0,1,16),false);
 assert.equal(p.draw(idle,'pistol',{x:NaN,y:2},0,1,16),false);assert.equal(idle.calls.length,0);
});
test('the flash clock drives motion and fade without mutating the origin',()=>{
 const p=setup(),origin=Object.freeze({x:4,y:9}),a=canvas(),b=canvas();
 p.draw(a,'TE01',origin,0,.12,32);p.draw(b,'TE01',origin,0,.01,32);
 assert.notDeepEqual(a.calls,b.calls);assert(b.globalAlpha<a.globalAlpha);
});
test('character rendering uses the mounted tip or muzzle and tolerates absent module',()=>{
 const src=fs.readFileSync(path.join(root,'js/ui/personajes-art.js'),'utf8');
 assert.match(src,/approved\.tip\|\|approved\.muzzle/);assert.match(src,/particles\?\.draw\(ctx,w\.model,origin,wa,w\.flash,n\)/);
});

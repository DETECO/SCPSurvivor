const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const run=(name,ctx)=>vm.runInNewContext(fs.readFileSync(require.resolve('../js/'+name+'.js'),'utf8'),ctx);
test('terminal waits for the last decode before mounting and uses the same operator',async()=>{
  const el={},values=[],byId=id=>el[id]??={};
  el['access-progress']={set value(v){values.push(v)}};
  let release,guard,received;
  const barrier=new Promise(r=>release=r);
  class Image {
    decode(){
      assert.ok(fs.existsSync(require.resolve('../'+this.src)));
      if(this.src.endsWith('/guardia.png')){guard=this;return barrier}
      return Promise.resolve();
    }
  }
  const unit={init(){},install(){},preload(){},active(){return true},initUI(){},fail(e){throw e}};
  const G=new Proxy({LOCAL_TECHNICAL_MODE:true,ENABLE_CLOUD:false,ENABLE_MULTIPLAYER:false,ENABLE_SOCIAL:false,ENABLE_SIGNUPS:false,FIREBASE_CONFIG:null,
    OperationsMenu:{init(img){received=img},render(){}}},{get:(o,k)=>o[k]===undefined?unit:o[k]});
  run('main',{Image,document:{getElementById:byId},G,window:{G},requestAnimationFrame:f=>f()});
  await new Promise(setImmediate);
  assert.ok(values.at(-1)>0&&values.at(-1)<100);assert.equal(received,undefined);
  release();await new Promise(setImmediate);
  assert.ok(guard);assert.equal(received,guard);assert.equal(el.boot.hidden,true);
  assert.equal(values.at(-1),100);assert.equal(el['access-percent'].textContent,'100%');
  assert.ok(values.every((v,i)=>!i||v>values[i-1]));
});

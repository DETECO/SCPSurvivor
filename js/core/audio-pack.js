/* F2: lossless PCM stereo pack; native inflate, cooperative reconstruction. */
G.AudioPack=(()=>{
 const supported=()=>typeof DecompressionStream==='function'&&typeof Blob==='function'&&typeof Response==='function';
 async function decode(ctx,encoded,yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0))){
  if(!supported())throw Error('SCPD unsupported');
  const stream=new Blob([encoded]).stream().pipeThrough(new DecompressionStream('deflate'));
  const data=new Uint8Array(await new Response(stream).arrayBuffer());
  if(data.length<16||data[0]!==83||data[1]!==67||data[2]!==80||data[3]!==68||data[4]!==1||data[5]!==2||data[6]!==3||data[7]!==0)throw Error('Invalid SCPD header');
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength),rate=view.getUint32(8,true),frames=view.getUint32(12,true);
  if(rate!==44100||frames!==rate*60||data.length!==16+frames*4)throw Error('Invalid SCPD dimensions');
  const out=ctx.createBuffer(2,frames,rate);
  for(let ch=0;ch<2;ch++){
   const dest=out.getChannelData(ch),lo=16+ch*2*frames,hi=lo+frames;let a=0,b=0,c=0;
   for(let start=0;start<frames;start+=131072){
    const end=Math.min(start+131072,frames);
    for(let i=start;i<end;i++){a=(a+data[lo+i]+256*data[hi+i])&65535;b=(b+a)&65535;c=(c+b)&65535;dest[i]=(c<32768?c:c-65536)/32768;}
    if(end<frames)await yieldFrame();
   }
  }
  return out;
 }
 return Object.freeze({supported,decode});
})();

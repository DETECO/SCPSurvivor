/* Unified device preferences. One durable write for an entire settings transaction.
 * Legacy keys are read as migration sources, never removed; no account data touched. */
G.Preferences = (() => {
  const KEY='scp-survivor.preferences.v1';
  const defaults=Object.freeze({quality:'auto',dmgNumbers:true,calm:false,sticker:false,gore:false,fps:false,stick:1,stickAlpha:1,
    music:.55,sfx:.7,muted:false,ambient:.52,interface:.6,weather:true,reduce:false,resolution:'32'});
  const choices={quality:['auto','high','mid','low'],stick:[.8,1,1.25],stickAlpha:[.4,.7,1],resolution:['16','32']};
  const volume=new Set(['music','sfx','ambient','interface']);
  const listeners=new Set();
  function read(key){try{return localStorage.getItem(key);}catch{return null;}}
  function parse(raw){try{const x=JSON.parse(raw);return x&&typeof x==='object'&&!Array.isArray(x)?x:{};}catch{return {};}}
  function clean(obj,base=defaults){
    const result={...base};
    for(const k of Object.keys(defaults)){
      if(!obj||!Object.prototype.hasOwnProperty.call(obj,k))continue;
      const v=obj[k];
      if(choices[k]){if(choices[k].includes(v))result[k]=v;}
      else if(volume.has(k)){if(typeof v==='number'&&Number.isFinite(v))result[k]=Math.max(0,Math.min(1,v));}
      else if(typeof v==='boolean')result[k]=v;
    }
    return result;
  }
  const old={...parse(read('scp-survivor.settings')),...parse(read('scp-survivor.audio')),...parse(read('scp-survivor.archivo.v1')),resolution:read('scp.graphics')};
  const persisted=parse(read(KEY));
  let current=clean(persisted.version===1?persisted.values:{},clean(old));
  const snapshot=()=>({...current});
  function notify(){for(const fn of listeners){try{fn(snapshot());}catch{}}}
  function commit(patch){
    const next=clean(patch,current);
    try{localStorage.setItem(KEY,JSON.stringify({version:1,values:next}));}
    catch{return false;}
    current=next;notify();return true;
  }
  function edit(overrides={}){
    let saved=clean(overrides,current),draft={...saved};
    const dirty=()=>Object.keys(defaults).some(k=>draft[k]!==saved[k]);
    return {
      get saved(){return {...saved};},get draft(){return {...draft};},get dirty(){return dirty();},
      set(k,v){draft=clean({[k]:v},draft);},
      reset(){draft={...defaults};},
      cancel(){draft={...saved};},
      save(){
        const delta={};for(const k of Object.keys(defaults))if(draft[k]!==saved[k])delta[k]=draft[k];
        if(!dirty())return true;
        if(!commit(delta))return false;
        saved=clean(draft,current);draft={...saved};return true;
      }
    };
  }
  return {KEY,defaults,snapshot,commit,edit,on(fn){listeners.add(fn);return()=>listeners.delete(fn);}};
})();

/* Cliente común de juego P2P para Mar de Vidrio.
   En la ventana principal usa mdvP2P. En un iframe habla con el padre por
   postMessage; la clave E2E nunca entra en el juego. */
(function(W){
  'use strict';
  const listeners=new Map();
  function emit(channel,data,meta){for(const k of [channel,'*']){const set=listeners.get(k);if(set)for(const fn of [...set])try{fn(data,meta||{})}catch(_){}}}
  function on(channel,fn){channel=String(channel||'*');if(typeof fn!=='function')return()=>{};let set=listeners.get(channel);if(!set)listeners.set(channel,set=new Set());set.add(fn);return()=>set.delete(fn)}
  async function send(channel,data){
    channel=String(channel||'game');
    if(W.parent!==W){W.parent.postMessage({type:'mdv:p2p:send',channel,data},'*');return true}
    if(!W.mdvP2P?.connected)throw new Error('No hay sala P2P conectada');
    await W.mdvP2P.send(channel,data);return true;
  }
  W.addEventListener('message',ev=>{const d=ev.data||{};if(d.type==='mdv:p2p:recv')emit(String(d.channel||'game'),d.data,{peer:d.peer||''});});
  if(W.parent===W && W.mdvP2P?.on) W.mdvP2P.on('*',(data,meta)=>emit(meta?.channel||'game',data,meta));
  W.MDVP2PGame={send,on,get connected(){return W.parent!==W?true:!!W.mdvP2P?.connected},get peers(){return W.parent!==W?null:(W.mdvP2P?.peers||0)}};
})(window);

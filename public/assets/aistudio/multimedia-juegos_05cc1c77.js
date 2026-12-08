(()=>{
const KEY='mdv_multimedia_juegos_v1';
const roles=new Set(['intro','cinematica','dialogo','tutorial','carga','creditos','final']);
const triggers=new Set(['inicio','manual','victoria','gameover','nivel','evento']);
const destinos=new Set(['videojuegos','ultraforge','ambos']);
function leer(){try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function guardar(v){localStorage.setItem(KEY,JSON.stringify(v))}
function limpio(x={}){return {id:String(x.id||crypto.randomUUID()),uid:String(x.uid||''),rol:roles.has(x.rol)?x.rol:'intro',trigger:triggers.has(x.trigger)?x.trigger:'inicio',destino:destinos.has(x.destino)?x.destino:'ambos',volver:x.volver!==false,titulo:String(x.titulo||''),narrativaIds:Array.isArray(x.narrativaIds)?x.narrativaIds.map(String):[],creado:Number(x.creado)||Date.now()}}
function registrar(x){const m=limpio(x);if(!m.uid)throw Error('El activo no tiene referencia de Galería Multimedia.');const lista=leer().filter(v=>v.id!==m.id);lista.push(m);guardar(lista);return m}
function pieza(uid){return (globalThis.galeriaItems||[]).find(x=>x.uid===uid)||null}
function mediaInfo(m){const p=pieza(m.uid);return p?{uid:p.uid,nombre:p.nombre||m.titulo||p.uid,kind:p.kind||p.blob?.type?.split('/')[0]||'file',mime:p.blob?.type||'',url:p.url||'',blob:p.blob||null}:null}
async function overlay(m,host){const p=mediaInfo(m);if(!p)throw Error('El activo multimedia ya no está disponible en la Galería Multimedia.');host=host||document.body;const wrap=document.createElement('div');wrap.className='mdv-game-media-overlay';wrap.style.cssText='position:absolute;inset:0;z-index:90;background:#05070beF;color:#fff;display:grid;place-items:center;padding:18px;text-align:center';if(getComputedStyle(host).position==='static')host.style.position='relative';
 let node;if(p.kind==='video'){node=document.createElement('video');node.src=p.url;node.controls=true;node.autoplay=true;node.playsInline=true;node.style.cssText='max-width:100%;max-height:100%'}else if(p.kind==='audio'){node=document.createElement('audio');node.src=p.url;node.controls=true;node.autoplay=true;const box=document.createElement('div');box.innerHTML='<strong></strong><p>Audio de juego</p>';box.querySelector('strong').textContent=p.nombre;box.append(node);node=box}else if(p.kind==='image'){node=document.createElement('img');node.src=p.url;node.alt=p.nombre;node.style.cssText='max-width:100%;max-height:100%;object-fit:contain'}else{const pre=document.createElement('pre');pre.style.cssText='white-space:pre-wrap;max-width:70ch;max-height:80%;overflow:auto';pre.textContent=p.blob?await p.blob.text():p.nombre;node=pre}
 const cerrar=document.createElement('button');cerrar.type='button';cerrar.textContent=m.volver?'Continuar':'Cerrar';cerrar.style.cssText='position:absolute;right:12px;bottom:12px;padding:8px 14px';wrap.append(node,cerrar);host.append(wrap);
 return new Promise(ok=>{let done=false;const fin=()=>{if(done)return;done=true;wrap.remove();ok(true)};cerrar.onclick=fin;if((p.kind==='video'||p.kind==='audio')&&m.volver)node.addEventListener?.('ended',fin,{once:true});});}
async function disparar(juego,evento,host){const lista=(juego?.multimedia||[]).map(limpio).filter(m=>m.trigger===evento||m.rol===evento);for(const m of lista)await overlay(m,host);return lista.length}
async function inicio(juego,host){for(const rol of ['carga','intro','cinematica','tutorial']){const lista=(juego?.multimedia||[]).map(limpio).filter(m=>m.trigger==='inicio'&&m.rol===rol);for(const m of lista)await overlay(m,host)}return true}
window.mdvMultimediaJuegoRegistrar=registrar;
window.mdvMultimediaJuegoResolver=mediaInfo;
window.mdvJuegoMultimediaDisparar=disparar;
window.mdvJuegoMultimediaInicio=inicio;
window.mdvMultimediaJuegoDesdeCompositor=async cfg=>{const exp=typeof mdvCompositorUltimaExportada==='function'&&mdvCompositorUltimaExportada();if(!exp?.uid)throw Error('Exporta primero el montaje a la Galería Multimedia.');const m=registrar({...cfg,uid:exp.uid,titulo:exp.nombre||'Montaje',narrativaIds:exp.narrativaIds||[]});let usados=0;if((m.destino==='videojuegos'||m.destino==='ambos')&&typeof vgAdjuntarActivoMultimedia==='function'){vgAdjuntarActivoMultimedia(m);usados++}if((m.destino==='ultraforge'||m.destino==='ambos')&&typeof ufAdjuntarActivoMultimedia==='function'){await ufAdjuntarActivoMultimedia(m);usados++}if(!usados)throw Error('No hay un motor de juego abierto para recibir el activo.');toast('Activo de juego conectado sin duplicar el archivo: '+m.rol+' · '+m.titulo);return m};
})();

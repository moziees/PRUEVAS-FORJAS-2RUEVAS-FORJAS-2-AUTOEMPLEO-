(()=>{
const el=id=>document.getElementById('mt'+id);
const panel=document.getElementById('montaje'), canvas=el('Canvas'), ctx=canvas.getContext('2d');
const escenas=[];
let sel=0,pistas=[],pistaSel=0,activo=null,busy=false,ultimaExportada=null;
// randomUUID requiere un contexto seguro; getRandomValues también funciona en contextos locales no seguros.
function montajeUuid(){
 if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
 const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
 const h=Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
function montajeLeerLocal(k){try{return localStorage.getItem(k)}catch(_){return null}}
let proyectoId=montajeLeerLocal('mdv_montaje_id_v1')||('montaje-'+montajeUuid()),proyectoCreado=montajeLeerLocal('mdv_montaje_creado_v1')||new Date().toISOString();
const MONTAJE_EXPORT_LS='mdv_montaje_export_v1';
function mdvMontajeExportEstado(next){try{if(next===undefined)return JSON.parse(localStorage.getItem(MONTAJE_EXPORT_LS)||'null');if(next===null)localStorage.removeItem(MONTAJE_EXPORT_LS);else localStorage.setItem(MONTAJE_EXPORT_LS,JSON.stringify(next));}catch(_){return null}}
function mdvMontajeExportCheckpoint(estadoExport,t=0,extra={}){const d={schema:'mdv-montaje-export-v1',proyectoId,proyectoNombre:el('ProyectoNombre')?.value?.trim()||'Mi montaje',estado:estadoExport,tiempo:Math.max(0,Number(t)||0),duracion:total(),actualizado:new Date().toISOString(),...extra};mdvMontajeExportEstado(d);return d}
window.mdvMontajeExportEstado=mdvMontajeExportEstado;
try{localStorage.setItem('mdv_montaje_id_v1',proyectoId);localStorage.setItem('mdv_montaje_creado_v1',proyectoCreado)}catch(_){}
const pistaPrincipal=()=>pistas[pistaSel]||pistas[0]||null;
const durAudio=()=>pistas.reduce((m,p)=>Math.max(m,(p.offset||0)+(p.media?.duration||p.dur||0)),0);
const total=()=>escenas.reduce((n,s)=>n+s.dur,0);
const inicio=i=>escenas.slice(0,i).reduce((n,s)=>n+s.dur,0);
const estado=t=>el('Estado').textContent=t;
function gal(){
 const select=el('Gal'), anterior=select.value;
 select.replaceChildren(...galeriaItems.filter(g=>['audio','video','image','img','imagen'].includes(g.kind)||/^(image|audio|video)\//.test(g.blob?.type)).map(g=>new Option(g.nombre,g.uid)));
 if([...select.options].some(o=>o.value===anterior))select.value=anterior;
}
panel.addEventListener('toggle',()=>{if(panel.open)gal()});el('Gal').onfocus=gal;
function dibujar(s){
 ctx.fillStyle='#111';ctx.fillRect(0,0,canvas.width,canvas.height);
 if(!s)return;
 const m=s.media,w=m.videoWidth||m.naturalWidth,h=m.videoHeight||m.naturalHeight;
 if(!w||!h)return;const k=Math.min(canvas.width/w,canvas.height/h);
 ctx.drawImage(m,(canvas.width-w*k)/2,(canvas.height-h*k)/2,w*k,h*k);
}
function punto(t){
 let pos=0;
 for(const s of escenas){if(t<pos+s.dur||s===escenas.at(-1))return {s,offset:Math.min(s.dur,t-pos)};pos+=s.dur}
 return {};
}
function reloj(t){el('Tiempo').value=t;el('Reloj').textContent=t.toFixed(1)+' / '+total().toFixed(1)+' s'}
function ver(t){
 const {s,offset}=punto(t);reloj(t);
 if(s?.video){const m=s.media;m.onseeked=()=>{if(!activo&&punto(+el('Tiempo').value).s===s)dibujar(s)};m.currentTime=Math.min(s.inicio+offset,m.duration-.001)}
 dibujar(s);
}
let recuperando=true, baseProyecto=null, ultimaFirma='', conflicto=false;
const originales=new Map();
const solicitud=req=>new Promise((ok,fail)=>{req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)});
const finalTransaccion=tx=>new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(tx.error||Error('Transacción interrumpida'))});
let revision=0, colaGuardado=Promise.resolve();
function guardarProyecto(){
 if(recuperando||!baseProyecto||conflicto)return;
 const describir=s=>({id:s.id,nombre:s.nombre,inicio:s.inicio,dur:s.dur,origen:s.origen});
 const proyecto={proyectoId,proyectoNombre:el('ProyectoNombre')?.value?.trim()||'Mi montaje',proyectoCreado,escenas:escenas.map(describir),pistas:pistas.map(p=>({...describir(p),offset:p.offset||0,volumen:Number.isFinite(p.volumen)?p.volumen:1,mute:!!p.mute})),sel,pistaSel};
 const firma=JSON.stringify(proyecto);
 if(firma===ultimaFirma)return;
 ultimaFirma=firma;
 const recursos=[...escenas,...pistas].map(s=>[s.id,s.blob]);
 el('Guardado').textContent='Guardando montaje…';
 colaGuardado=colaGuardado.then(async()=>{
   if(conflicto)return;
   const tx=baseProyecto.transaction(['estado','medios'],'readwrite'),fin=finalTransaccion(tx);
   const estados=tx.objectStore('estado'),medios=tx.objectStore('medios');
   const anterior=await solicitud(estados.get('actual'));
   if((anterior?.revision||0)!==revision){conflicto=true;await fin;throw Error('Otra pestaña cambió el proyecto. Vuelve a abrir esta página para recuperar esa versión.')}
   const ids=new Set(recursos.map(([id])=>id));
   for(const [id,blob] of recursos)if(originales.get(id)!==blob)medios.put(blob,id);
   for(const id of originales.keys())if(!ids.has(id))medios.delete(id);
   estados.put({...proyecto,revision:revision+1},'actual');await fin;
   revision++;originales.clear();for(const [id,blob] of recursos)originales.set(id,blob);
   if(firma===ultimaFirma)el('Guardado').textContent='Montaje guardado en este navegador';
 }).catch(e=>{ultimaFirma='';el('Guardado').textContent='No se guardó el montaje. '+e.message});
}
async function recuperarProyecto(){
 busy=true;bloquear(true);
 try{
   const req=indexedDB.open('mar-de-vidrio-editor',1);
   req.onupgradeneeded=()=>{req.result.createObjectStore('estado');req.result.createObjectStore('medios')};
   baseProyecto=await solicitud(req);
   const p=await solicitud(baseProyecto.transaction('estado').objectStore('estado').get('actual'));
   if(p){
     revision=p.revision;
     if(p.proyectoId){proyectoId=p.proyectoId;try{localStorage.setItem('mdv_montaje_id_v1',proyectoId)}catch(_){}}
     if(p.proyectoCreado){proyectoCreado=p.proyectoCreado;try{localStorage.setItem('mdv_montaje_creado_v1',proyectoCreado)}catch(_){}}
     if(el('ProyectoNombre'))el('ProyectoNombre').value=p.proyectoNombre||'Mi montaje';if(el('ProyectoId'))el('ProyectoId').textContent=proyectoId;
     const pistaEstado=Array.isArray(p.pistas)?p.pistas:(p.pista?[p.pista]:[]);
   for(const v of [...p.escenas,...pistaEstado]){
       const blob=await solicitud(baseProyecto.transaction('medios').objectStore('medios').get(v.id));
       if(!blob)throw Error('Falta el archivo '+v.nombre);
       await incorporar(blob,v.nombre,v.id,v.origen);originales.set(v.id,blob);
       if(blob.type.split('/')[0]!=='audio')Object.assign(escenas.at(-1),{dur:v.dur,inicio:v.inicio});
       else Object.assign(pistas.at(-1),{offset:v.offset||0,volumen:Number.isFinite(v.volumen)?v.volumen:1,mute:!!v.mute});
     }
     sel=Math.min(p.sel,Math.max(0,escenas.length-1));pistaSel=Math.min(p.pistaSel||0,Math.max(0,pistas.length-1));el('Guardado').textContent='Montaje recuperado';
   }
 }catch(e){baseProyecto=null;el('Guardado').textContent='Guardado local no disponible. '+e.message}
 finally{busy=false;bloquear(false);actualizar();recuperando=false;const exp=mdvMontajeExportEstado();if(exp?.proyectoId===proyectoId&&['interrumpida','exportando'].includes(exp.estado))estado('Último punto registrado de exportación: '+Number(exp.tiempo||0).toFixed(1)+' s. Si no sigue activa en otra pestaña, puedes volver a exportar el proyecto. El archivo no se considera terminado.');}
}
function actualizar(){
 if(el('ProyectoId'))el('ProyectoId').textContent=proyectoId;
 const s=escenas[sel];el('Escenas').replaceChildren(...escenas.map((v,i)=>{const b=document.createElement('button');b.textContent=(i+1)+' · '+v.nombre;b.title=v.nombre;b.setAttribute('aria-pressed',String(i===sel));b.onclick=()=>{sel=i;actualizar()};return b}));
 el('Inicio').disabled=!s?.video;el('Inicio').value=s?.inicio||0;el('Dur').value=s?.dur||'';el('Tiempo').max=total();
 const ps=el('Pistas'); if(ps) ps.replaceChildren(...pistas.map((p,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',String(i===pistaSel));b.textContent=(i+1)+' · '+p.nombre+(p.mute?' · silenciada':'');b.title=p.nombre;b.onclick=()=>{pistaSel=i;actualizar()};return b}));
 const pp=pistaPrincipal();el('Pista').textContent=pistas.length?(pistas.length+' pista(s) · seleccionada: '+(pp?.nombre||'')):'Sin pistas de audio';if(el('AudioOffset')){el('AudioOffset').disabled=!pp;el('AudioOffset').value=pp?.offset||0}if(el('AudioVol')){el('AudioVol').disabled=!pp;el('AudioVol').value=Number.isFinite(pp?.volumen)?pp.volumen:1}if(el('AudioMute')){el('AudioMute').disabled=!pp;el('AudioMute').checked=!!pp?.mute}ver(inicio(sel));guardarProyecto();
}
async function prepararMedio(blob,nombre,id=montajeUuid(),origen){
 const tipo=blob.type.split('/')[0];if(!['image','video','audio'].includes(tipo))throw Error('Formato desconocido: '+nombre);
 const media=document.createElement(tipo==='image'?'img':tipo),url=URL.createObjectURL(blob);
 try{await new Promise((ok,fail)=>{media[tipo==='image'?'onload':'onloadeddata']=ok;media.onerror=()=>fail(Error('No se pudo abrir '+nombre));media.preload='auto';media.src=url});
 if(tipo!=='image'&&!(Number.isFinite(media.duration)&&media.duration>0))throw Error('Duración desconocida: '+nombre);
 media.muted=tipo==='video';
 return {media,url,nombre,id,blob,origen,video:tipo==='video',inicio:0,dur:tipo==='image'?5:media.duration};
 }catch(e){URL.revokeObjectURL(url);throw e}
}
async function incorporar(...args){
 const item=await prepararMedio(...args);
 if(item.blob.type.startsWith('audio/')){item.offset=0;item.volumen=1;item.mute=false;pistas.push(item);pistaSel=pistas.length-1}
 else{escenas.push(item);sel=escenas.length-1}
 actualizar();
}
function bloquear(si){for(const c of panel.querySelectorAll('input,button,select'))c.disabled=si;el('Stop').disabled=!activo}
async function cargar(items){if(busy||activo)return;busy=true;bloquear(true);try{for(const item of items)await incorporar(...item)}catch(e){estado(e.message)}finally{busy=false;bloquear(false);actualizar()}}
for(const id of ['Arch','Wav'])el(id).onchange=e=>{const files=[...e.target.files];e.target.value='';cargar(files.map(f=>[f,f.name]))};
el('Add').onclick=()=>{const g=galeriaItems.find(g=>g.uid===el('Gal').value);if(g)cargar([[g.blob,g.nombre]])};
window.montarDesdeGaleria=async uid=>{
 if(busy||activo||recuperando||conflicto){toast('El editor está ocupado o requiere recargar el montaje.');return}
 const item=galeriaItems.find(g=>g.uid===uid);
 if(!item?.blob){toast('Este archivo ya no está disponible.');return}
 
 openPanel('estudio');panel.open=true;
 await cargar([[item.blob,item.nombre,montajeUuid(),{kind:'gallery',uid:item.uid,sourceRef:item.sourceRef||{kind:'gallery',uid:item.uid},narrativaId:item.narrativaId||null,schema:item.schema||'',prov:item.prov||''}]]);
};
el('Dividir').onclick=async()=>{
 if(busy||activo||recuperando||conflicto)return;
 const {s,offset}=punto(Number(el('Tiempo').value));
 if(!s||offset<.1||s.dur-offset<.1){estado('Coloca el cursor dentro de la escena, al menos a 0,1 s de sus extremos.');return}
 busy=true;bloquear(true);
 try{
   const segunda=await prepararMedio(s.blob,s.nombre,undefined,s.origen);
   segunda.inicio=s.video?s.inicio+offset:0;
   segunda.dur=s.dur-offset;
   sel=escenas.indexOf(s)+1;
   escenas.splice(sel,0,segunda);
   s.dur=offset;
   estado('Escena dividida.');
 }catch(e){estado(e.message)}
 finally{busy=false;bloquear(false);actualizar()}
};
el('Sin').onclick=()=>{const p=pistaPrincipal();if(!p)return;URL.revokeObjectURL(p.url);pistas.splice(pistaSel,1);pistaSel=Math.max(0,Math.min(pistaSel,pistas.length-1));actualizar()};
el('Quitar').onclick=()=>{if(!escenas.length)return;URL.revokeObjectURL(escenas.splice(sel,1)[0].url);sel=Math.max(0,Math.min(sel,escenas.length-1));actualizar()};
for(const [id,d] of [['Antes',-1],['Despues',1]])el(id).onclick=()=>{const j=sel+d;if(j<0||j>=escenas.length)return;[escenas[j],escenas[sel]]=[escenas[sel],escenas[j]];sel=j;actualizar()};
for(const id of ['Inicio','Dur'])el(id).onchange=()=>{const s=escenas[sel];if(!s)return;const v=el(id).valueAsNumber;if(Number.isFinite(v)){if(id==='Inicio'&&s.video)s.inicio=Math.max(0,Math.min(v,s.media.duration-.1));else if(id==='Dur')s.dur=Math.max(.1,v);if(s.video)s.dur=Math.min(s.dur,s.media.duration-s.inicio)}actualizar()};
el('Ajustar').onclick=()=>{const fotos=escenas.filter(s=>!s.video),resto=durAudio()-escenas.filter(s=>s.video).reduce((n,s)=>n+s.dur,0);if(!fotos.length||resto<=0){estado('Añade audio con tiempo disponible para las fotos.');return}for(const s of fotos)s.dur=resto/fotos.length;actualizar()};
for(const id of ['AudioOffset','AudioVol'])el(id).onchange=()=>{const p=pistaPrincipal();if(!p)return;const v=el(id).valueAsNumber;if(Number.isFinite(v)){if(id==='AudioOffset')p.offset=Math.max(0,v);else p.volumen=Math.max(0,v)}actualizar()};
el('AudioMute').onchange=()=>{const p=pistaPrincipal();if(!p)return;p.mute=el('AudioMute').checked;actualizar()};
el('Tiempo').oninput=e=>ver(+e.target.value);
el('Stop').onclick=()=>activo?.abort();
if(el('ProyectoNombre')){if(!el('ProyectoNombre').value)el('ProyectoNombre').value='Mi montaje';el('ProyectoNombre').addEventListener('change',()=>{ultimaFirma='';guardarProyecto()})}if(el('ProyectoId'))el('ProyectoId').textContent=proyectoId;

function mdvMontajeNombreSeguro(s){return String(s||'medio').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,120)||'medio'}
function mdvMontajeProyectoPortable(){
 const id=proyectoId;const lista=[];
 const describe=(m,tipo,i)=>{const ext=(m.nombre||'').includes('.')?(m.nombre||'').split('.').pop().slice(0,10):((m.blob?.type||'').split('/')[1]||'bin');const archivo='media/'+String(i+1).padStart(3,'0')+'-'+mdvMontajeNombreSeguro((m.nombre||tipo).replace(/\.[^.]*$/,''))+'.'+mdvMontajeNombreSeguro(ext);lista.push({m,archivo});return {id:m.id,nombre:m.nombre,tipo,mime:m.blob?.type||'',archivo,inicio:m.inicio||0,dur:m.dur||0,offset:m.offset||0,volumen:Number.isFinite(m.volumen)?m.volumen:1,mute:!!m.mute,origen:m.origen||null}};
 const capitulos=escenas.map((m,i)=>({indice:i+1,inicio:inicio(i),duracion:m.dur||0,titulo:m.origen?.etiqueta||m.nombre,texto:m.origen?.texto||'',actoId:m.origen?.actoId||null,narrativaId:m.origen?.narrativaId||null}));
 const proyecto={schema:'mdv-montaje-v1',id,nombre:el('ProyectoNombre')?.value?.trim()||'Mi montaje',creado:proyectoCreado,actualizado:new Date().toISOString(),escenas:escenas.map((m,i)=>describe(m,'escena',i)),pistas:pistas.map((m,i)=>describe(m,'audio',escenas.length+i)),capitulos,sel,pistaSel,narrativaIds:referenciasMontaje().narrativas};
 return {proyecto,lista};
}
async function mdvMontajeProyectoPC(){
 if(typeof wsHandle==='undefined'||!wsHandle)throw Error('Conecta «Archivos del PC» primero.');
 const {proyecto,lista}=mdvMontajeProyectoPortable(),base='mdv_montajes/'+proyecto.id+'/';
 for(let i=0;i<lista.length;i++){await wsRawWrite(base+lista[i].archivo,lista[i].m.blob);estado('Guardando proyecto '+(i+1)+'/'+lista.length+'…');if((i&3)===3)await new Promise(r=>setTimeout(r,0))}
 await wsRawWrite(base+'proyecto.mdvmontaje.json',JSON.stringify(proyecto,null,2));estado('Proyecto completo guardado en '+base);return proyecto;
}
async function mdvMontajeProyectoP2P(){
 if(typeof mdvRedEnviarArchivoP2P!=='function')throw Error('P2P no disponible.');
 const {proyecto,lista}=mdvMontajeProyectoPortable();
 await mdvRedEnviarArchivoP2P(new Blob([JSON.stringify(proyecto,null,2)],{type:'application/json'}),proyecto.id+'.mdvmontaje.json','application/json',{sourceRef:{kind:'montaje',id:proyecto.id}});
 for(let i=0;i<lista.length;i++){const x=lista[i];await mdvRedEnviarArchivoP2P(x.m.blob,proyecto.id+'-'+x.archivo.replace('media/',''),x.m.blob.type||'application/octet-stream',{sourceRef:{kind:'montaje-media',id:x.m.id,proyecto:proyecto.id}});estado('Enviando proyecto P2P '+(i+1)+'/'+lista.length+'…')}
 estado('Proyecto multimedia enviado por P2P/E2E: '+proyecto.id);return proyecto;
}
async function mdvMontajeImportarArchivos(files){
 if(busy||activo||recuperando||conflicto)throw Error('El editor está ocupado o requiere recargar el montaje.');
 busy=true;bloquear(true);
 const nuevas=[],audios=[];let aplicado=false;
 try{
 const arr=[...files],manifestFile=arr.find(f=>/\.mdvmontaje\.json$/i.test(f.name));if(!manifestFile)throw Error('Selecciona el manifiesto .mdvmontaje.json junto con sus medios.');
 const p=JSON.parse(await manifestFile.text());if(p.schema!=='mdv-montaje-v1'||!Array.isArray(p.escenas)||!Array.isArray(p.pistas))throw Error('Proyecto multimedia no válido.');
 const id=String(p.id||('montaje-'+montajeUuid()));if(!/^[a-zA-Z0-9_-]+$/.test(id))throw Error('Identificador de montaje no válido.');
 const media=arr.filter(f=>f!==manifestFile),buscar=entry=>{const base=String(entry.archivo||'').split('/').pop();return media.find(f=>f.name===base||f.name===id+'-'+base||String(f.webkitRelativePath||'').endsWith('/'+entry.archivo)||String(f.webkitRelativePath||'').endsWith('/'+base))};
 const ids=new Set();
 for(const [entries,esAudio] of [[p.escenas,false],[p.pistas,true]])for(const e of entries){
  if(!e||typeof e.id!=='string'||!e.id||ids.has(e.id))throw Error('Identificador de medio ausente o repetido.');ids.add(e.id);
  const f=buscar(e);if(!f)throw Error('Falta el medio '+e.archivo);
  const tipo=(f.type||'').split('/')[0];if(esAudio?tipo!=='audio':!['image','video'].includes(tipo))throw Error('Tipo de medio incompatible: '+f.name);
  const m=await prepararMedio(f,e.nombre||f.name,e.id,e.origen);(esAudio?audios:nuevas).push(m);
  const finito=(v,d,min=0)=>Number.isFinite(v)&&v>=min?v:d;
  m.inicio=m.video?Math.min(finito(e.inicio,0),Math.max(0,m.media.duration-.001)):0;
  m.dur=m.video?Math.min(finito(e.dur,m.dur,.001),m.media.duration-m.inicio):finito(e.dur,m.dur,.001);
  m.offset=finito(e.offset,0);m.volumen=finito(e.volumen,1);m.mute=!!e.mute;
 }
 await colaGuardado;if(conflicto)throw Error('Otra pestaña cambió el proyecto. Recarga antes de importar.');
 for(const m of [...escenas,...pistas])URL.revokeObjectURL(m.url);
 proyectoId=id;proyectoCreado=p.creado||new Date().toISOString();try{localStorage.setItem('mdv_montaje_id_v1',proyectoId);localStorage.setItem('mdv_montaje_creado_v1',proyectoCreado)}catch(_){}if(el('ProyectoNombre'))el('ProyectoNombre').value=p.nombre||'Mi montaje';
 escenas.splice(0,escenas.length,...nuevas);pistas=audios;sel=Math.max(0,Math.min(Number.isInteger(p.sel)?p.sel:0,Math.max(0,escenas.length-1)));pistaSel=Math.max(0,Math.min(Number.isInteger(p.pistaSel)?p.pistaSel:0,Math.max(0,pistas.length-1)));aplicado=true;
 // Aun con el mismo manifiesto, los bytes pueden haber cambiado.
 ultimaFirma='';actualizar();await colaGuardado;estado('Proyecto importado: '+escenas.length+' escenas · '+pistas.length+' pistas.');return true;
 }finally{if(!aplicado)for(const m of [...nuevas,...audios])URL.revokeObjectURL(m.url);busy=false;bloquear(false)}
}
async function mdvMontajeProyectoGaleria(){
 const {proyecto}=mdvMontajeProyectoPortable();if(typeof galGuardar!=='function')throw Error('Galería no disponible.');
 const blob=new Blob([JSON.stringify(proyecto,null,2)],{type:'application/json'});
 return galGuardar({kind:'text',blob,nombre:mdvMontajeNombreSeguro(proyecto.nombre)+'-'+proyecto.id.slice(0,8)+'.mdvmontaje.json',prov:'Compositor Multimedia · proyecto editable',schema:'mdv-montaje-v1',sourceRef:{kind:'montaje',id:proyecto.id},montajeRef:proyecto.id,proyectoNombre:proyecto.nombre,narrativaIds:proyecto.narrativaIds||[],sourceRefs:[...(proyecto.escenas||[]),...(proyecto.pistas||[])].map(x=>x.origen).filter(Boolean)});
}
async function mdvMontajeProyectoRedes(){
 const pieza=await mdvMontajeProyectoGaleria(),{proyecto}=mdvMontajeProyectoPortable();
 const texto='🎬 Proyecto de montaje · '+proyecto.nombre+'\n'+proyecto.escenas.length+' escenas · '+proyecto.pistas.length+' pistas · '+proyecto.capitulos.length+' capítulos';
 if(typeof redPublicarCreacion==='function')return redPublicarCreacion(texto,pieza,'Montaje',(typeof redSocialSala!=='undefined'&&redSocialSala?.id)||'',true,'',(typeof redSocialSala!=='undefined'&&redSocialSala?.canal)||'');
 if(typeof redAbrirConPieza==='function'){redAbrirConPieza(pieza.uid);return true;}
 throw Error('Redes no disponibles.');
}
window.mdvMontajeImportarArchivos=mdvMontajeImportarArchivos;window.mdvMontajeProyectoPortable=mdvMontajeProyectoPortable;window.mdvMontajeProyectoPC=mdvMontajeProyectoPC;window.mdvMontajeProyectoP2P=mdvMontajeProyectoP2P;window.mdvMontajeProyectoGaleria=mdvMontajeProyectoGaleria;window.mdvMontajeProyectoRedes=mdvMontajeProyectoRedes;
const btnPC=el('ProyectoPC'),btnP2P=el('ProyectoP2P'),btnGal=el('ProyectoGaleria'),btnRed=el('ProyectoRedes'),btnImp=el('ProyectoImportBtn'),inpImp=el('ProyectoImport');
if(btnPC)btnPC.onclick=()=>mdvMontajeProyectoPC().catch(e=>estado(e.message));if(btnP2P)btnP2P.onclick=()=>mdvMontajeProyectoP2P().catch(e=>estado(e.message));if(btnGal)btnGal.onclick=()=>mdvMontajeProyectoGaleria().then(()=>estado('Proyecto editable guardado en Galería.')).catch(e=>estado(e.message));if(btnRed)btnRed.onclick=()=>mdvMontajeProyectoRedes().then(()=>estado('Proyecto preparado en Redes/Perfil.')).catch(e=>estado(e.message));if(btnImp&&inpImp){btnImp.onclick=()=>inpImp.click();inpImp.onchange=()=>{const f=[...inpImp.files];inpImp.value='';mdvMontajeImportarArchivos(f).catch(e=>estado(e.message))}}

// Salida secuencial opcional: mismo grabador y formato; no acumula el vídeo completo.
function mdvMontajeDiskSink(writer,onChange,onError){
 let cola=Promise.resolve(),error=null,pendiente=0,bytes=0,cerrado=false;
 return {
  get pendiente(){return pendiente},get bytes(){return bytes},
  agregar(blob){
   if(cerrado||error||!blob?.size)return;
   pendiente+=blob.size;
   cola=cola.then(async()=>{if(!error){await writer.write(blob);bytes+=blob.size}}).catch(e=>{if(!error){error=e;onError(e)}}).finally(()=>{pendiente-=blob.size;onChange()});
   onChange();
  },
  async cerrar(){cerrado=true;await cola;if(error)throw error;if(!bytes)throw Error('Grabación vacía');await writer.close()},
  async cancelar(){cerrado=true;await cola;try{await writer.abort()}catch(_){}},
 };
}
function mdvMontajeTipoGrabacion(){return ['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>window.MediaRecorder?.isTypeSupported(t))}
async function mdvMontajeExportarDisco(){
 if(activo||busy||!escenas.length)return;
 if(typeof window.showSaveFilePicker!=='function'){estado('Este navegador no ofrece guardado directo a disco. La exportación a Galería sigue disponible.');return}
 const mime=mdvMontajeTipoGrabacion();if(!mime||!canvas.captureStream){estado('El navegador no dispone de un grabador compatible.');return}
 const ext=mime.includes('mp4')?'mp4':'webm',tipo='video/'+ext;
 let destino;busy=true;bloquear(true);
 try{destino=await window.showSaveFilePicker({suggestedName:'montaje-'+Date.now()+'.'+ext,types:[{description:'Vídeo '+ext.toUpperCase(),accept:{[tipo]:['.'+ext]}}]})}
 catch(e){if(e.name!=='AbortError')estado(e.message);return}
 finally{busy=false;bloquear(false)}
 if(destino)await reproducir(true,false,{destino,mime});
}
async function reproducir(exportar,_mdvDirect=false,opciones={}){
 if(!_mdvDirect && window.mdvCarga){const clase=exportar?'pesada':'media';return mdvCarga.ejecutar(exportar?'Montaje · exportación de vídeo':'Montaje · previsualización',clase,()=>reproducir(exportar,true,opciones));}
 if(activo||busy||!escenas.length)return;
 const control=new AbortController();activo=control;bloquear(true);
 let rec,stream,audioCtx,frame,fallo,visibilidad,disco,parada,discoCerrado=false,paradaEsperada=false;const chunks=[],audios=[];
 try{
 const dur=total(),desde=exportar||+el('Tiempo').value>=dur?0:+el('Tiempo').value;
 const datosExport={inicio:new Date().toISOString(),destino:opciones.destino?'disco':'galeria',archivo:opciones.destino?.name||''};
 if(exportar)mdvMontajeExportCheckpoint('exportando',0,datosExport);
 if(exportar){
   const mime=opciones.mime||mdvMontajeTipoGrabacion();
   if(!mime||!canvas.captureStream)throw Error('El navegador no dispone de un grabador compatible.');
   stream=canvas.captureStream(24);
   if(pistas.length){
     audioCtx=new AudioContext();const dest=audioCtx.createMediaStreamDestination();
     for(const p of pistas){if(p.mute)continue;const a=p.media.cloneNode();a.volume=1;const src=audioCtx.createMediaElementSource(a),gain=audioCtx.createGain();gain.gain.value=Number.isFinite(p.volumen)?p.volumen:1;src.connect(gain).connect(dest);audios.push({audio:a,pista:p})}
     const track=dest.stream.getAudioTracks()[0];if(track)stream.addTrack(track);await audioCtx.resume();
   }
   rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2000000});
   if(opciones.destino){const writer=await opciones.destino.createWritable();disco=mdvMontajeDiskSink(writer,()=>visibilidad?.(),e=>{fallo=e;control.abort()})}
 }else for(const p of pistas){if(!p.mute)audios.push({audio:p.media.cloneNode(),pista:p})}
 let previa;
 const posicionar=t=>{const {s,offset}=punto(t);if(previa!==s){previa?.media.pause?.();previa=s;if(s?.video){s.media.currentTime=s.inicio+offset;s.media.play().catch(e=>{if(!control.signal.aborted&&previa===s){fallo=e;control.abort()}})}}dibujar(s);reloj(t)};
 const sincronizarAudio=async t=>{for(const x of audios){const rel=t-(x.pista.offset||0),a=x.audio;if(rel<0||rel>=a.duration){a.pause();continue}if(Math.abs((a.currentTime||0)-rel)>.35)a.currentTime=Math.max(0,rel);if(a.paused)await a.play().catch(e=>{fallo=e;control.abort()})}};
 posicionar(desde);await sincronizarAudio(desde);control.signal.throwIfAborted();
 if(rec){parada=new Promise(ok=>rec.onstop=()=>{if(!paradaEsperada&&!control.signal.aborted){fallo=fallo||Error('La grabación terminó antes de completar el montaje.');control.abort()}ok()});rec.ondataavailable=e=>{if(e.data.size){if(disco)disco.agregar(e.data);else chunks.push(e.data)}};rec.onerror=e=>{fallo=e.error||Error('Error de grabación');control.abort()};rec.start(1000)}
 estado(exportar?'Exportando mezcla multimedia en tiempo real…':'Previsualizando mezcla…');
 let base=performance.now(),pausa=null,volviendo=false,ultimoCheckpoint=-1,presionDisco=false;
 visibilidad=()=>{
   if(control.signal.aborted||paradaEsperada)return;
   // La presión de escritura pausa el reloj, no descarta datos ni limita el tamaño final.
   if(disco)presionDisco=disco.pendiente>(presionDisco?2:8)*1024*1024;
   const suspender=document.hidden||presionDisco;
   if(suspender&&pausa===null){pausa=performance.now();if(rec?.state==='recording')rec.pause();audios.forEach(x=>x.audio.pause());previa?.media.pause?.();estado(document.hidden?'En pausa · vuelve a esta pestaña para continuar.':'En pausa · esperando escritura de disco…')}
   else if(!suspender&&pausa!==null){volviendo=true;base+=performance.now()-pausa;pausa=null;previa=null;if(rec?.state==='paused')rec.resume();estado(exportar?'Exportando mezcla…':'Previsualizando mezcla…')}
 };
 document.addEventListener('visibilitychange',visibilidad);visibilidad();
 let ultimo=performance.now();
 await new Promise(ok=>{control.signal.addEventListener('abort',ok,{once:true});const tick=()=>{const ahora=performance.now();if(pausa===null&&ahora-ultimo>5000&&!document.hidden&&ahora-base>5000&&!volviendo){fallo=Error('La grabación se interrumpió. El montaje sigue disponible para exportar.');control.abort();return}volviendo=false;ultimo=ahora;const t=desde+(ahora-base)/1000;if(control.signal.aborted||pausa===null&&t>=dur){ok();return}if(pausa===null){posicionar(t);sincronizarAudio(t);if(exportar&&Math.floor(t/2)!==ultimoCheckpoint){ultimoCheckpoint=Math.floor(t/2);mdvMontajeExportCheckpoint('exportando',t,{...datosExport,bytes:disco?.bytes||0})}}frame=requestAnimationFrame(tick)};tick()});
 if(rec){paradaEsperada=true;if(rec.state!=='inactive')rec.stop();await parada}if(fallo)throw fallo;control.signal.throwIfAborted();
 if(disco){await disco.cerrar();discoCerrado=true;estado('Vídeo guardado en disco · '+opciones.destino.name+' · '+disco.bytes+' bytes');mdvMontajeExportCheckpoint('completada',dur,{...datosExport,bytes:disco.bytes});}
 else if(rec){const blob=new Blob(chunks,{type:rec.mimeType}),ext=rec.mimeType.includes('mp4')?'mp4':'webm';if(!blob.size)throw Error('Grabación vacía');const nombre='montaje-'+Date.now()+'.'+ext;const copia=await archivarRevision().catch(()=>null);const refs=referenciasMontaje();const pieza=await galGuardar({kind:'video',blob,nombre,prov:'Compositor Multimedia · '+escenas.length+' escenas · '+pistas.length+' pistas',schema:'mdv-video-obra-v1',sourceRef:{kind:'montaje',id:proyectoId},montajeRef:proyectoId,proyectoNombre:el('ProyectoNombre')?.value?.trim()||'Mi montaje',revisionMontaje:copia,narrativaIds:refs.narrativas,sourceRefs:refs.origenes});ultimaExportada=pieza;downloadBlob(blob,nombre);estado(pieza.temporal?'Descarga preparada · Galería Multimedia temporal':'Guardado en Galería Multimedia · '+nombre+(copia?'':' · sin revisión editable'));gal();mdvMontajeExportCheckpoint('completada',dur,{archivo:nombre});setTimeout(()=>{const e=mdvMontajeExportEstado();if(e?.proyectoId===proyectoId&&e.estado==='completada')mdvMontajeExportEstado(null)},1500)}
 else estado('Vista previa terminada.');
 }catch(e){if(exportar)mdvMontajeExportCheckpoint('interrumpida',+el('Tiempo').value,{destino:opciones.destino?'disco':'galeria',archivo:opciones.destino?.name||'',bytes:disco?.bytes||0,error:String(e?.message||e)});estado(e.name==='AbortError'?'Montaje detenido.':e.message)}finally{if(visibilidad)document.removeEventListener('visibilitychange',visibilidad);visibilidad=null;cancelAnimationFrame(frame);if(rec&&rec.state!=='inactive'){paradaEsperada=true;rec.stop();if(parada)await parada}if(disco&&!discoCerrado)await disco.cancelar();audios.forEach(x=>x.audio.pause());escenas.forEach(s=>s.media.pause?.());stream?.getTracks().forEach(t=>t.stop());if(audioCtx)await audioCtx.close().catch(()=>{});activo=null;bloquear(false);actualizar()}
}
function fichaRevision(s){return {id:s.id,nombre:s.nombre,dur:s.dur,inicio:s.inicio,origen:s.origen,blob:s.blob}}
function referenciasMontaje(){const narrativas=[...new Set(escenas.map(s=>s.origen?.narrativaId).filter(Boolean))];return {narrativas,origenes:escenas.map(s=>s.origen).filter(Boolean)}}
async function archivarRevision(){
 if(!baseProyecto)throw Error('Almacenamiento no disponible');
 const clave='edicion-'+montajeUuid();
 const tx=baseProyecto.transaction('estado','readwrite'),fin=finalTransaccion(tx);
 tx.objectStore('estado').put({escenas:escenas.map(fichaRevision),pistas:pistas.map(p=>({...fichaRevision(p),offset:p.offset||0,volumen:Number.isFinite(p.volumen)?p.volumen:1,mute:!!p.mute})),sel,pistaSel},clave);
 await fin;return clave;
}
window.abrirRevisionMontaje=async clave=>{
 if(busy||activo||!baseProyecto||conflicto){toast('El editor está ocupado o el guardado no está disponible.');return}
 if((escenas.length||pistas.length)&&!confirm('¿Abrir la edición de este vídeo en lugar del montaje actual?'))return;
 busy=true;bloquear(true);const nuevos=[];
 try{
   await colaGuardado;
   const p=await solicitud(baseProyecto.transaction('estado').objectStore('estado').get(clave));
   if(!p)throw Error('Revisión no disponible en este navegador');
   const pistaEstado=Array.isArray(p.pistas)?p.pistas:(p.pista?[p.pista]:[]);
   for(const v of [...p.escenas,...pistaEstado]){
     const m=await prepararMedio(v.blob,v.nombre,v.id,v.origen);m.inicio=v.inicio;m.dur=v.dur;nuevos.push(m);
   }
   for(const m of [...escenas,...pistas])URL.revokeObjectURL(m.url);
   const nAudio=pistaEstado.length?pistaEstado.length:0;const audios=nAudio?nuevos.splice(nuevos.length-nAudio,nAudio):[];
   pistas=audios;for(let i=0;i<pistas.length;i++){const v=pistaEstado[i]||{};Object.assign(pistas[i],{offset:v.offset||0,volumen:Number.isFinite(v.volumen)?v.volumen:1,mute:!!v.mute})}
   escenas.splice(0,escenas.length,...nuevos);nuevos.length=0;sel=p.sel;pistaSel=Math.min(p.pistaSel||0,Math.max(0,pistas.length-1));
   openPanel('estudio');panel.open=true;actualizar();
 }catch(e){toast(e.message)}finally{for(const m of nuevos)URL.revokeObjectURL(m.url);busy=false;bloquear(false);actualizar()}
};
window.montarLeccion=async(curso,mi,li)=>{
 if(busy||activo||recuperando||conflicto){toast('El editor está ocupado.');return}
 const leccion=curso.modulos[mi].lecciones[li],key=curso.id+'_'+mi+'_'+li;
 const encontrada=escenas.findIndex(s=>s.origen?.key===key);
 if(encontrada>=0){sel=encontrada;openPanel('estudio');panel.open=true;actualizar();return}
 busy=true;bloquear(true);const nuevas=[];
 try{
   const partes=[['Lección',leccion.titulo],['Desarrollo',leccion.contenido],['Ejercicio',leccion.ejercicio]].filter(p=>p[1]);
   for(const [i,[etiqueta,texto]] of partes.entries()){
     const lienzo=document.createElement('canvas');lienzo.width=960;lienzo.height=540;
     const x=lienzo.getContext('2d');x.fillStyle=['#17384b','#283452','#214a45'][i];x.fillRect(0,0,960,540);
     x.fillStyle='#b7e5da';x.font='24px sans-serif';x.fillText(curso.titulo,50,60,860);
     x.fillStyle='#fff';x.font='bold 38px sans-serif';x.fillText(etiqueta,50,130);
     let filas=[],tam=30;
     do{
       tam--;x.font=tam+'px sans-serif';filas=[''];
       for(const palabra of texto.trim().split(/\s+/)){
         const j=filas.length-1, completa=filas[j]+' '+palabra;
         if(filas[j]&&x.measureText(completa).width>850)filas.push(palabra);
         else filas[j]=completa.trim();
       }
     }while(filas.length*tam*1.25>330&&tam>10);
     filas.forEach((fila,j)=>x.fillText(fila,50,179+j*Math.min(tam*1.25,330/filas.length),860));
     const blob=await new Promise((ok,fail)=>lienzo.toBlob(b=>b?ok(b):fail(Error('No se pudo crear la carta')),'image/png'));
     nuevas.push(await prepararMedio(blob,leccion.titulo+' · '+etiqueta,montajeUuid(),{key,curso:curso.id,titulo:leccion.titulo,parte:i+1,texto}));
   }
   sel=escenas.length;escenas.push(...nuevas);nuevas.length=0;
   openPanel('estudio');panel.open=true;actualizar();await colaGuardado;
 }catch(e){toast(e.message)}finally{for(const m of nuevas)URL.revokeObjectURL(m.url);busy=false;bloquear(false);actualizar()}
};
window.mdvGaleriaChat = async function(text,signal){
 const orden=text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 const crear=/\b(crea(?:me|r)?|haz(?:me)?|monta(?:me|r)?|genera(?:me|r)?|compon(?:me|er)?)\b/.test(orden)&&/\bvideo\b/.test(orden)&&/\b(galeria|fotos|audios|cartas|imagenes)\b/.test(orden);
 const listar=/\b(galeria|galerias)\b/.test(orden)&&(/\b(mira|muestra(?:me)?|lista|dime|revisa|hay|tengo|busca)\b/.test(orden)||/^galeria\b/.test(orden));

 const decir=t=>{appendMsg('assistant',t,{modelName:'Estudio local'});history.push({role:'assistant',content:t});saveCurrentChat()};
 const buscarPieza=text.trim().match(/^busca en (?:mi |la )?galer[ií]a\s+(.+)$/i);
 const montarPiezas=text.trim().match(/^monta estas piezas\s+(.+)$/i);
 if(buscarPieza||montarPiezas){
   const normal=v=>String(v||'').normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
   try{
     await mdvGalleryReady;signal.throwIfAborted();
     const disponibles=galeriaItems.filter(g=>g.uid&&g.blob&&['image','video','audio'].includes(g.kind));
     if(buscarPieza){
       const q=normal(buscarPieza[1]),hits=disponibles.filter(g=>normal(g.nombre).includes(q));
       decir(hits.length?hits.map(g=>g.nombre+' · '+g.kind+' · '+g.uid).join('\n'):'No encuentro ese nombre en la galería.');
       return true;
     }
     if(activo||busy||recuperando||conflicto)throw Error('El editor está ocupado.');
     const medios=montarPiezas[1].split('|').map(v=>{
       const q=normal(v),hits=disponibles.filter(g=>normal(g.uid)===q||normal(g.nombre)===q);
       if(hits.length!==1)throw Error(hits.length?'Hay varias piezas llamadas «'+v.trim()+'». Usa el identificador que muestra la búsqueda.':'Falta la pieza «'+v.trim()+'».');
       return hits[0];
     });
     const sonidos=medios.filter(g=>g.kind==='audio');
     
     if(wsMode==='ask'&&!confirm('¿Añadir al montaje estas piezas?\n'+medios.map(g=>g.nombre).join('\n'))){decir('Operación cancelada.');return true}
     busy=true;bloquear(true);const preparados=[];
     try{
       for(const g of medios){signal.throwIfAborted();preparados.push(await prepararMedio(g.blob,g.nombre,montajeUuid(),{galeriaUid:g.uid}))}
       signal.throwIfAborted();
       for(const m of preparados){if(m.blob.type.startsWith('audio/')){m.offset=0;m.volumen=1;m.mute=false;pistas.push(m);pistaSel=pistas.length-1}else{escenas.push(m);sel=escenas.length-1}}
       preparados.length=0;openPanel('estudio');panel.open=true;actualizar();await colaGuardado;
       decir('Añadido al montaje: '+medios.map(g=>g.nombre).join(' · ')+'. '+el('Guardado').textContent);
     }finally{for(const m of preparados)URL.revokeObjectURL(m.url);busy=false;bloquear(false);actualizar()}
   }catch(e){decir(e.message)}
   return true;
 }
 const porOrigen=orden.match(/^pon la carta (\d+) de la leccion (.+?) a (\d+(?:[.,]\d+)?) segundos?[.!]?$/);
 let porIndice=null;
 if(porOrigen){
   const normal=t=>t.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
   const candidatas=escenas.filter(s=>s.origen?.parte===Number(porOrigen[1])&&normal(s.origen.titulo)===porOrigen[2]);
   if(candidatas.length!==1){decir('Se encontraron '+candidatas.length+' cartas con ese origen. Consulta «Muestra mi montaje» y elige el número de escena.');return true}
   porIndice=['',String(escenas.indexOf(candidatas[0])+1),porOrigen[3]];
 }
 const duracion=porIndice||orden.match(/^(?:pon|ajusta|cambia|alarga|acorta)\s+(?:la\s+)?(?:escena|carta|foto)\s+(\d+)\s+a\s+([\d]+(?:[.,]\d+)?)\s*(?:s|segundos?)\b/);
 const mover=orden.match(/^mueve\s+(?:la\s+)?(?:escena|carta|foto)\s+(\d+)\s+a(?:l| la)?\s+(?:puesto |posicion |lugar )?(\d+)\b/);
 const consultar=/^(?:muestra(?:me)?|dime|describe|revisa) (?:el |mi )?montaje[.!? ]*$/.test(orden);
 const exportar=/^exporta (?:el |mi )?montaje[.!? ]*$/.test(orden);
 if(duracion||mover||consultar||exportar){
   if(busy||activo){decir('El editor está ocupado.');return true}
   if(!escenas.length){decir('El montaje está vacío.');return true}
   if(consultar){decir(escenas.map((s,i)=>(i+1)+'. '+s.nombre+' · '+s.dur.toFixed(1)+' s').join('\n')+'\nAudio · '+(pistas.length?pistas.map((p,i)=>(i+1)+'. '+p.nombre).join(' · '):'ninguno'));return true}
   const m=duracion||mover, i=m?Number(m[1])-1:0, valor=m?Number(m[2].replace(',','.')):0;
   if(!escenas[i]||(mover&&!escenas[valor-1])||(duracion&&(valor<.1||!Number.isFinite(valor)||escenas[i].video&&valor>escenas[i].media.duration-escenas[i].inicio))){decir('Comprueba el número de escena y la duración disponible.');return true}
   if(wsMode==='ask'&&!confirm('¿Aplicar al montaje esta orden?\n'+text)){decir('Orden cancelada.');return true}
   if(exportar){openPanel('estudio');panel.open=true;const detener=()=>activo?.abort();signal.addEventListener('abort',detener,{once:true});try{await reproducir(true);decir(el('Estado').textContent)}finally{signal.removeEventListener('abort',detener)}return true}
   if(duracion){escenas[i].dur=valor;sel=i}
   if(mover){escenas.splice(valor-1,0,escenas.splice(i,1)[0]);sel=valor-1}
   actualizar();await colaGuardado;decir(escenas[sel].nombre+' · escena '+(sel+1)+' · '+escenas[sel].dur.toFixed(1)+' s. '+el('Guardado').textContent);return true;
 }
 if(!crear&&!listar)return false;
 if(activo||busy){decir('El editor está ocupado.');return true}
 try{
 await mdvGalleryReady;signal.throwIfAborted();
 const hoy=/\bhoy\b/.test(orden), fecha=new Date().toDateString();
 const recursos=galeriaItems.slice();
 if(wsHandle){
   let dir;try{dir=await wsHandle.getDirectoryHandle('mdv_galeria')}catch(e){if(e.name!=='NotFoundError')throw e}
   if(dir)for await(const h of dir.values()){
     signal.throwIfAborted();if(h.kind!=='file')continue;
     const f=await h.getFile(),kind=f.type.split('/')[0];
     if(['image','video','audio'].includes(kind)&&!recursos.some(g=>g.nombre===f.name&&g.blob.size===f.size))recursos.push({kind,nombre:f.name,blob:f,t:f.lastModified})
   }
 }
 const piezas=recursos.filter(g=>!hoy||new Date(g.t).toDateString()===fecha).sort((a,b)=>a.t-b.t);
 if(!crear){decir(piezas.length?'Galería'+(hoy?' de hoy':'')+' · '+piezas.length+' archivos\n'+piezas.slice(0,80).map(g=>g.kind+' · '+g.nombre).join('\n')+(piezas.length>80?'\nSe muestran los primeros 80.':''):'La galería consultada está vacía'+(hoy?' para hoy.':'.'));return true}
 const fotos=piezas.filter(g=>g.kind==='image'), audios=piezas.filter(g=>g.kind==='audio');
 const cartas=fotos.filter(g=>/^carta-/i.test(g.nombre));
 const imagenes=/\bcartas\b/.test(orden)&&cartas.length?cartas:fotos;
 if(!imagenes.length||!audios.length){decir('He encontrado '+imagenes.length+' imágenes y '+audios.length+' audios'+(hoy?' de hoy':'')+' en la galería accesible. Abre esta versión en el navegador donde los guardaste o conecta la carpeta que contiene mdv_galeria.');return true}
 const completas=audios.filter(g=>/complet[oa]/i.test((g.prov||'')+' '+g.nombre));
 const audio=completas.at(-1)||(audios.length===1?audios[0]:null);
 openPanel('estudio');panel.open=true;
 if(!audio||escenas.length||pistas.length){gal();decir(!audio?'Hay varias pistas y ninguna está identificada como narración completa. Elige las pistas en el compositor.':'Hay un montaje abierto. Se conserva para que puedas terminarlo antes de iniciar otro.');return true}
 if(wsMode==='ask'&&!confirm('¿Montar '+imagenes.length+' imágenes con '+audio.nombre+' y exportar el vídeo?')){decir('Montaje cancelado.');return true}
 busy=true;bloquear(true);
 try{for(const g of [...imagenes,audio]){signal.throwIfAborted();await incorporar(g.blob,g.nombre)}
 for(const s of escenas)s.dur=(pistaPrincipal()?.media.duration||total())/escenas.length;
 actualizar()
 }finally{busy=false;bloquear(false)}
 signal.throwIfAborted();
 const detener=()=>activo?.abort();signal.addEventListener('abort',detener,{once:true});
 try{await reproducir(true);decir(el('Estado').textContent)}finally{signal.removeEventListener('abort',detener)}
 }catch(e){decir(e.name==='AbortError'?'Montaje detenido.':'Estudio · '+e.message)}
 return true;
};

window.mdvCompositorDesdeNarra=async relato=>{
 if(!relato)return false;const titulo=relato.titulo||'NarraForge',narrativaId=relato.id||('narra_'+montajeUuid());const bloques=[];
 if(relato.premisa)bloques.push({etiqueta:'Premisa',texto:relato.premisa,actoId:'premisa'});
 for(const [i,a] of (relato.actos||[]).entries())bloques.push({etiqueta:'Acto '+(i+1),texto:a.texto||a.resumen||a.nombre||'',actoId:a.id||('acto-'+(i+1))});
 if(!bloques.length&&relato.texto)bloques.push({etiqueta:'Relato',texto:relato.texto,actoId:'relato'});
 const nuevas=[];try{for(const bloque of bloques){const {etiqueta,texto,actoId}=bloque;const c=document.createElement('canvas');c.width=960;c.height=540;const x=c.getContext('2d');x.fillStyle='#13202b';x.fillRect(0,0,960,540);x.fillStyle='#9ee7d7';x.font='24px sans-serif';x.fillText(titulo,48,60,860);x.fillStyle='#fff';x.font='bold 34px sans-serif';x.fillText(etiqueta,48,120,860);x.font='24px sans-serif';const palabras=String(texto||'').split(/\s+/),lineas=[''];for(const palabra of palabras){const j=lineas.length-1,t=(lineas[j]+' '+palabra).trim();if(lineas[j]&&x.measureText(t).width>850)lineas.push(palabra);else lineas[j]=t}lineas.slice(0,12).forEach((l,j)=>x.fillText(l,48,175+j*30,860));const blob=await new Promise((ok,fail)=>c.toBlob(b=>b?ok(b):fail(Error('No se pudo crear escena')),'image/png'));nuevas.push(await prepararMedio(blob,titulo+' · '+etiqueta,montajeUuid(),{kind:'narraforge',narraforge:true,narrativaId,actoId,titulo,etiqueta,texto:String(texto||''),schema:'mdv-narrativa-v1'}))}escenas.push(...nuevas);sel=Math.max(0,escenas.length-nuevas.length);nuevas.length=0;openPanel('estudio');panel.open=true;actualizar();return true}finally{for(const m of nuevas)URL.revokeObjectURL(m.url)}};
window.mdvCompositorPublicar=()=>{if(!ultimaExportada){toast('Exporta primero el montaje a la Galería Multimedia.');return false}if(typeof redAbrirConPieza==='function'){redAbrirConPieza(ultimaExportada.uid);return true}if(typeof abrirModuloSocial==='function')abrirModuloSocial('videos');return true};
window.mdvCompositorUltimaExportada=()=>ultimaExportada;
const nbtn=el('Narra');if(nbtn)nbtn.onclick=()=>{if(typeof nf==='object'&&nf.relato)window.mdvCompositorDesdeNarra(nf.relato).catch(e=>toast(e.message,'err'));else toast('Abre NarraForge y prepara un relato primero.')};
const rbtn=el('Red');if(rbtn)rbtn.onclick=()=>window.mdvCompositorPublicar();
const jbtn=el('Juego');if(jbtn)jbtn.onclick=()=>{if(typeof mdvMultimediaJuegoDesdeCompositor!=='function'){toast('El puente de multimedia para juegos no está disponible.','err');return}mdvMultimediaJuegoDesdeCompositor({rol:el('JuegoRol')?.value||'intro',trigger:el('JuegoTrigger')?.value||'inicio',destino:el('JuegoDestino')?.value||'ambos',volver:!!el('JuegoVolver')?.checked}).catch(e=>toast(e.message,'err'));};
el('Play').onclick=()=>reproducir(false);el('Export').onclick=()=>reproducir(true);if(el('ExportDisco'))el('ExportDisco').onclick=()=>mdvMontajeExportarDisco().catch(e=>estado(e.message));
recuperarProyecto();
})();


function pfPFStat(txt, err) {
  const s = document.getElementById('pfIAStat');
  if (!s) return;
  s.textContent = txt || '';
  s.classList.toggle('err', !!err);
}
async function pfMontar(panel) {
  const raiz = document.getElementById('pfRaiz'); if (!raiz || raiz.dataset.listo) return;
  let fuente = '';
  try { fuente = await mdvCargarEstudio("pfEstudioHTML"); } catch (e) { console.error(e); }
  if (raiz.dataset.listo) return;
   if (!fuente) { pfPFStat('No se pudo cargar el estudio.', true); return; }
  const marco = document.createElement('iframe');
  marco.setAttribute('allow', 'fullscreen; pointer-lock; gamepad; autoplay');
  marco.setAttribute('title', 'PixelForge');
  if (fuente && typeof fuente === 'object' && fuente.type === 'iframe-src' && fuente.src) marco.setAttribute('src', fuente.src);
  else marco.setAttribute('srcdoc', String(fuente || ''));
  raiz.appendChild(marco); raiz.dataset.listo = '1';
}
let pfIACtl=null;
function pfCancelarIA(){pfIACtl?.abort();}
async function pfCrearIA(_mdvDirect=false, control=null) {
  if(!_mdvDirect){
    if(pfIACtl)return;
    const ctl=new AbortController();pfIACtl=ctl;
    const start=document.getElementById('pfCrearBtn'),stop=document.getElementById('pfCancelarBtn');
    if(start)start.disabled=true;if(stop)stop.hidden=false;
    try{
      if(window.mdvCarga){let mm=null;try{mm=forjaModeloActual()}catch(_){};const c=mm?mdvCarga.claseIA(mm):'media';return await mdvCarga.ejecutar('PixelForge · IA',c,()=>pfCrearIA(true,ctl),{signal:ctl.signal});}
      return await pfCrearIA(true,ctl);
    }catch(e){pfPFStat(ctl.signal.aborted?'Encargo cancelado.':String(e.message||e),!ctl.signal.aborted);}
    finally{if(pfIACtl===ctl)pfIACtl=null;if(start)start.disabled=false;if(stop)stop.hidden=true;}
  }
  if(control?.signal.aborted)return;
  const orden = (document.getElementById('pfOrden') || {}).value || '';
  if (!orden.trim()) { pfPFStat('Escribe tu orden.', true); return; }
  const marco = document.querySelector('#pfRaiz iframe');
  if (!marco) { pfPFStat('Abre PixelForge primero.', true); return; }
  let m = null;
  try { m = forjaModeloActual(); } catch (e) { }
  if (!m) { pfPFStat('Elige un modelo activo en Motores y modelos.', true); return; }
  let temas = '';
  try { temas = Object.keys(marco.contentWindow.PF.PALETTES).join('|'); } catch (e) { temas = 'bosque'; }
  const prompt = 'Eres diseñador de videojuegos. Responde SOLO con un JSON válido, sin texto ni cercas de código, con este esquema exacto: '
    + '{"titulo":"texto","genero":"texto","descripcion":"texto","modo":"platformer" o "topdown","dificultad":1-3,"tema":"' + temas + '","ancho":32-96,"monedas":0-40,"enemigos":0-12,"vidas":1-9,"bpm":60-180}. '
    + 'Respeta esta orden del usuario: ' + orden.slice(0, 1200);
  pfPFStat('Creando con ' + (m.nombre || m.model || 'el modelo') + '…');
  try {
    const sig = control?.signal || new AbortController().signal;
    let txt = await chatCall(m, [{ role: 'user', content: prompt }], false, false, sig);
    sig.throwIfAborted();
    txt = stripThinking(txt || '');
    const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
    if (a < 0 || b <= a) throw new Error('el modelo no devolvió JSON');
    const plan = JSON.parse(txt.slice(a, b + 1));
    marco.contentWindow.postMessage({ tipo: 'pf-ia', plan: plan }, '*');
    pfPFStat('Montando el encargo…');
  } catch (e) { pfPFStat(control?.signal.aborted?'Encargo cancelado.':'No se pudo crear: ' + ((e && e.message) || e), !control?.signal.aborted); }
}
window.addEventListener('message', function (e) {
  const marco=document.querySelector('#pfRaiz iframe'); if(!marco || e.source!==marco.contentWindow) return;
  const d = e.data || {};
  if (d.tipo === 'pf-ia-ok') {
    const r = d.res || {};
    pfPFStat('Listo: «' + (r.nombre || 'encargo') + '» · ' + r.monedas + ' monedas · ' + r.enemigos + ' enemigos. Pulsa ▶ Jugar.');
  } else if (d.tipo === 'pf-ia-err') {
    pfPFStat('El estudio no pudo montarlo: ' + d.error, true);
  }
});

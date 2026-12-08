
async function e3dMontar(panel) {
  var raiz = document.getElementById('e3dRaiz'); if (!raiz || raiz.dataset.listo) return;
  var fuente = '';
  try { fuente = await mdvCargarEstudio("e3dEstudioHTML"); } catch (e) { console.error(e); }
  if (raiz.dataset.listo) return;
   if (!fuente) { raiz.insertAdjacentHTML('beforeend', '<p class="panel-note err">No se pudo cargar el Estudio 3D.</p>'); return; }
  var marco = document.createElement('iframe');
  marco.setAttribute('allow', 'autoplay; fullscreen');
  marco.setAttribute('title', 'Estudio 3D');
  if (fuente && typeof fuente === 'object' && fuente.type === 'iframe-src' && fuente.src) marco.setAttribute('src', fuente.src);
  else marco.setAttribute('srcdoc', String(fuente || ''));
  raiz.appendChild(marco); raiz.dataset.listo = '1';
}

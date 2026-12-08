
/* Openverse en el Estudio: port de forge-imagenes (buscador libre, sin clave) */
async function estudioOpenverse(){
  const q = (document.getElementById('ovBusca').value || '').trim();
  const caja = document.getElementById('ovRes');
  if(!q){ toast('Escribe qué imagen buscar'); return; }
  caja.innerHTML = '<div style="font-size:12px;color:var(--text-muted)">Buscando «' + q.replace(/</g,'&lt;') + '» en Openverse…</div>';
  try{
    const r = await fetch('https://api.openverse.org/v1/images/?q=' + encodeURIComponent(q) + '&page_size=8');
    if(!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    caja.innerHTML = '';
    if(!d.results || !d.results.length){ caja.innerHTML = '<div class="nf-vacio" style="font-size:12px;color:var(--text-muted);border:1px dashed var(--border);border-radius:9px;padding:10px;text-align:center">Sin resultados para «' + q.replace(/</g,'&lt;') + '».</div>'; return; }
    d.results.forEach(im => {
      const fila = document.createElement('div'); fila.className = 'tf-ev';
      const img = document.createElement('img');
      img.src = im.thumbnail || im.url; img.style.cssText = 'width:52px;height:40px;object-fit:cover;border-radius:6px;flex-shrink:0;background:var(--bg-hover)';
      img.onerror = () => { img.style.display = 'none'; };
      const info = document.createElement('div');
      info.style.cssText = 'flex:1;min-width:0;font-size:11.5px;line-height:1.35';
      info.innerHTML = '<b>' + String(im.title || 'Sin título').slice(0,50).replace(/</g,'&lt;') + '</b><br><small style="color:var(--text-muted)">' + String(im.creator || '—').slice(0,30).replace(/</g,'&lt;') + ' · ' + String(im.license || '').toUpperCase().slice(0,20) + '</small>';
      fila.appendChild(img); fila.appendChild(info);
      const b = document.createElement('button'); b.className = 'nf-mini'; b.type = 'button'; b.textContent = '⬇ Galería';
      b.addEventListener('click', async () => {
        try{
          const blob = await (await fetch(im.url)).blob();
          await galGuardar({ kind: 'image', blob, nombre: 'Openverse · '+String(q).slice(0,100), prov: 'openverse', tags: ['openverse', q] });
          toast('Imagen guardada en la galería');
        }catch(e){ toast('No se pudo guardar: ' + ((e && e.message) || e), 'err'); }
      });
      fila.appendChild(b);
      caja.appendChild(fila);
    });
  }catch(e){
    caja.innerHTML = '<div class="nf-vacio" style="font-size:12px;color:var(--text-muted);border:1px dashed var(--border);border-radius:9px;padding:10px;text-align:center">Openverse no respondió: ' + String(e && e.message || e).replace(/</g,'&lt;') + '</div>';
  }
}


const mdvEstudioPromesas = new Map();
function mdvCargarEstudio(id){
  const rutas = {pfEstudioHTML:'estudios/pixelforge.js',e3dEstudioHTML:'estudios/estudio3d.js',ufEstudioHTML:'estudios/ultraforge.js'};
  if(!Object.prototype.hasOwnProperty.call(rutas,id)) return Promise.reject(Error('Estudio desconocido'));
  if(window.MDV_ESTUDIOS && window.MDV_ESTUDIOS[id]) return Promise.resolve(window.MDV_ESTUDIOS[id]);
  if(mdvEstudioPromesas.has(id)) return mdvEstudioPromesas.get(id);
  const prom = new Promise((resolve,reject)=>{
    const s=document.createElement('script'); s.src=rutas[id];
    s.onload=()=>{ const html=window.MDV_ESTUDIOS && window.MDV_ESTUDIOS[id]; if(html) resolve(html); else reject(Error('Estudio vacío: '+id)); };
    s.onerror=()=>{s.remove();reject(Error('No se encuentra '+rutas[id]));};document.head.appendChild(s);
  });
  mdvEstudioPromesas.set(id,prom);prom.catch(()=>mdvEstudioPromesas.delete(id));return prom;
}

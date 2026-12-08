/* ===================================================================
   ULTRAFORGE · ui.js — arranque, navegación, ayuda, estado del sistema
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF, P = W.UFPanels, AG = W.UFAgents, Au = W.UFAudio, Art = W.UFArt, R = W.UFRender, M = W.UFModes, X = W.UFExport;

  const MODULES = ['util.js', 'store.js', 'nlp.js', 'art.js', 'audio.js', 'render.js', 'physics.js', 'modes.js', 'agents.js', 'panels.js', 'panels2.js', 'modeler.js', 'ui.js', 'exporter.js'];

  function sourceFromFactory(f) {
    const fn = W.__UF_MODULE_FACTORIES && W.__UF_MODULE_FACTORIES[f];
    if (typeof fn !== 'function') return '';
    return "(()=>{const __f=" + fn.toString() + ";(globalThis.__UF_MODULE_FACTORIES||={})[" + JSON.stringify(f) + "]=__f;__f(typeof window!=='undefined'?window:globalThis);})();";
  }

  async function loadSources() {
    const out = {};
    for (const f of MODULES) {
      const src = sourceFromFactory(f);
      if (src) out[f] = src;
    }
    const cs = document.querySelector('style[data-src="app.css"]');
    if (cs) out['app.css'] = cs.textContent;
    UF.src = out;
    return out;
  }

  function chip(id, text, cls) { const c = document.getElementById(id); if (c) { c.textContent = text; c.className = 'chip ' + (cls || ''); } }

  function webglOK() {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
    } catch (e) { return false; }
  }

  /* ---------------- AYUDA ---------------- */
  function help() {
    const body = H.el('div');
    body.innerHTML = `
    <h4>🧠 Flujo de trabajo</h4>
    <ol style="padding-left:20px;line-height:1.8">
      <li><b>Mesa redonda</b> — escribe tu idea (4 frases bastan). Siete agentes la analizan, proponen parches, se critican y consensúan un <b>GameSpec</b>.</li>
      <li><b>Mundo 3D</b> — el spec se compila en un mundo jugable: terreno procedural, cielo, agua, estructuras voxel, decorado, enemigos y coleccionables.</li>
      <li><b>Creador / Objetos</b> — ajusta a mano cualquier parámetro del juego.</li>
      <li><b>Arte · Efectos · Música</b> — todo el contenido se genera por código y puedes editarlo o descargarlo.</li>
      <li><b>Jugar / TV</b> — prueba el juego; en TV con mando y pantalla completa.</li>
      <li><b>Exportar</b> — juego HTML autónomo, carpeta web, proyecto Electron, ZIP de assets, WAV, PNG, GLB.</li>
    </ol>
    <h4>🎮 Controles</h4>
    <table>
      <tr><th>Acción</th><th>Teclado</th><th>Mando</th><th>Táctil</th></tr>
      <tr><td>Mover</td><td>WASD / Flechas</td><td>Stick izquierdo</td><td>D-pad en pantalla</td></tr>
      <tr><td>Saltar / confirmar</td><td>Espacio · W</td><td>A / Cruceta ↑</td><td>Botón A</td></tr>
      <tr><td>Disparar / lanzar</td><td>Clic · K</td><td>RT / X</td><td>Botón B</td></tr>
      <tr><td>Cambiar de arma</td><td>Q · rueda del ratón</td><td>LB/RB</td><td>—</td></tr>
      <tr><td>Cámara</td><td>Arrastrar · Q/E · rueda</td><td>Stick derecho</td><td>arrastrar</td></tr>
      <tr><td>Pausa</td><td>P · ESC</td><td>Start</td><td>—</td></tr>
      <tr><td>Reiniciar</td><td>R</td><td>—</td><td>—</td></tr>
      <tr><td>Silenciar música</td><td>M</td><td>—</td><td>—</td></tr>
    </table>
    <h4>🐿️ Tirachinas (modo física)</h4>
    <p>Arrastra <b>hacia atrás y abajo</b> desde cualquier punto de la pantalla: verás la trayectoria punteada y la barra de potencia. Suelta para lanzar. También vale con teclado: ← → apuntan, ↑ ↓ elevan, mantén ESPACIO para cargar y suelta para disparar.</p>
    <h4>📦 Formatos de entrega</h4>
    <p><b>Juego:</b> HTML autónomo · carpeta web (index.html + assets) · ZIP · proyecto Electron (Win/macOS/Linux/Android TV) · PWA instalable.<br>
    <b>Proyecto:</b> JSON editable.<br>
    <b>Audio:</b> WAV 44,1 kHz (música y cada efecto).<br>
    <b>Imagen:</b> PNG (personajes, iconos HUD, texturas, fondos, hoja de sprites).<br>
    <b>3D:</b> GLB/GLTF de la escena completa.</p>
    <h4>⌨️ Atajos del estudio</h4>
    <p><kbd>F1</kbd> ayuda · <kbd>Alt</kbd>+<kbd>1…9</kbd> cambiar de pestaña · <kbd>Alt</kbd>+<kbd>G</kbd> generar desde la idea · <kbd>Alt</kbd>+<kbd>P</kbd> jugar · <kbd>Alt</kbd>+<kbd>E</kbd> exportar</p>
    <h4>🛰️ Conectar tu IA local</h4>
    <p>Pestaña <b>IA local</b>: Ollama (<code>http://127.0.0.1:11434</code>), LM Studio (<code>:1234</code>) o cualquier API compatible con OpenAI. Recuerda arrancar Ollama con <code>OLLAMA_ORIGINS=*</code> para que el navegador pueda llamarlo. Si no hay servidor, los agentes responden con su lógica interna: la mesa redonda funciona siempre.</p>`;
    H.modal('ULTRAFORGE · manual rápido', body, [{ label: 'A crear', cls: 'primary' }]);
  }

  /* ---------------- ARRANQUE ---------------- */
  async function boot() {
    UF.load();
    P.buildTabs();

    /* vistas */
    P.buildTable(document.getElementById('view-table'));
    P.buildCreate(document.getElementById('view-create'));
    P.buildWorld(document.getElementById('view-world'));
    P.buildObjects(document.getElementById('view-objects'));
    P.buildArt(document.getElementById('view-art'));
    P.buildSfx(document.getElementById('view-sfx'));
    P.buildVoices(document.getElementById('view-voices'));
    P.buildMusic(document.getElementById('view-music'));
    P.buildTV(document.getElementById('view-tv'));
    P.buildServer(document.getElementById('view-server'));

    /* construir "Jugar" y "Exportar" de forma perezosa */
    const built = {};
    function ensure(id) {
      if (built[id]) return;
      if (id === 'play') { P.buildPlay(document.getElementById('view-play'), false); built[id] = 1; }
      if (id === 'model') { P.buildModeler(document.getElementById('view-model')); built[id] = 1; }
      if (id === 'export') { X.build(document.getElementById('view-export')); built[id] = 1; }
    }
    P.onView = id => { ensure(id); };

    P.nav('table');

    /* estado */
    chip('chipGL', webglOK() ? '✔ WebGL 3D' : '✖ sin WebGL', webglOK() ? 'ok' : 'err');
    chip('chipSave', '● guardado', 'ok');
    UF.ev.on('save', () => chip('chipSave', '● guardado ' + new Date().toLocaleTimeString('es'), 'ok'));

    document.getElementById('btnHelp').addEventListener('click', help);

    /* fuentes para el exportador */
    const src = await loadSources();
    if (!src['modes.js']) {
      H.toast('⚠️ El exportador necesita servirse por HTTP (abre el proyecto con un servidor local)', 'warn', 6000);
    }

    /* atajos */
    addEventListener('keydown', e => {
      if (e.key === 'F1') { e.preventDefault(); help(); }
      if (e.altKey && /^[1-9]$/.test(e.key)) { e.preventDefault(); const t = P.TABS[parseInt(e.key, 10) - 1]; if (t) P.nav(t.id); }
      if (e.altKey && (e.key === '0')) { e.preventDefault(); const t = P.TABS[9]; if (t) P.nav(t.id); }
      if (e.altKey && e.key.toLowerCase() === 'g') { e.preventDefault(); P.nav('table'); if (P.tableRun) P.tableRun(); }
      if (e.altKey && e.key.toLowerCase() === 'p') { e.preventDefault(); P.nav('play'); P.ev.emit('play'); }
      if (e.altKey && e.key.toLowerCase() === 'e') { e.preventDefault(); P.nav('export'); }
    });

    /* desbloqueo de audio con el primer clic */
    const unlock = () => { Au.resume(); Au.setMaster(0.9); removeEventListener('pointerdown', unlock); };
    addEventListener('pointerdown', unlock);

    document.getElementById('statusRight').textContent = 'ULTRAFORGE v1.0 · three.js r' + (T_REVISION()) + ' · ' + Object.keys(src).length + ' módulos';
    function T_REVISION() { try { return W.THREE.REVISION || '160'; } catch (e) { return '?'; } }

    console.log('%c ULTRAFORGE ', 'background:linear-gradient(90deg,#00e5ff,#ff3d81);color:#04121a;font-weight:900;font-size:14px;border-radius:4px', 'estudio listo ·', src);
    H.toast('🚀 <b>ULTRAFORGE</b> listo. Escribe tu idea en la Mesa Redonda o pulsa <kbd>Alt+G</kbd>.', 'ok', 6000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["ui.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

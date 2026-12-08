/* ===================================================================
   ULTRAFORGE · exporter.js — formatos de entrega
   HTML autónomo · carpeta web · Electron · ZIP · WAV · PNG · GLB · JSON
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF, P = W.UFPanels, Art = W.UFArt, Au = W.UFAudio, R = W.UFRender, M = W.UFModes, T = W.THREE;
  const X = {};
  W.UFExport = X;

  const MODULES = ['util.js', 'store.js', 'nlp.js', 'art.js', 'audio.js', 'render.js', 'physics.js', 'modes.js', 'modeler.js'];

  /* ---------------- fuentes ---------------- */
  async function src() {
    if (!UF.src || !UF.src['modes.js']) {
      UF.src = UF.src || {};
      for (const f of MODULES) {
        if (UF.src[f]) continue;
        const el = document.querySelector('script[data-src="js/' + f + '"]');
        if (el && el.textContent) UF.src[f] = el.textContent;
      }
    }
    const missing = MODULES.filter(f => !UF.src[f]);
    if (missing.length) throw new Error('No se pudo leer el código fuente (' + missing.join(', ') + '). Sirve el proyecto por HTTP.');
    return UF.src;
  }
  async function vendorThree() {
    if (X._three) return X._three;
    const el = document.querySelector('script[data-src="vendor/three.min.js"]');
    if (!el || !el.textContent) throw new Error('No se encuentra three.js incrustado');
    X._three = el.textContent;
    return X._three;
  }

  const safe = s => String(s).replace(/<\/script/gi, '<\\/script').replace(/\x3c!--/g, '<\\!--');

  /* ---------------- CSS del juego exportado ---------------- */
  const GAME_CSS = `
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:#04060b;overflow:hidden;font:14px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#e8eefc}
#root{position:fixed;inset:0}
#game{position:absolute;inset:0}
canvas{display:block;image-rendering:auto}
.hudc{position:absolute;inset:0;pointer-events:none}
#overlay{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(900px 500px at 50% 20%,#16224a,#04060b 70%);z-index:20;transition:opacity .7s;text-align:center;padding:20px}
#overlay.hide{opacity:0;pointer-events:none}
#overlay .logo{font-size:clamp(30px,7vw,72px);font-weight:900;letter-spacing:2px;background:linear-gradient(90deg,#00e5ff,#7c5cff 55%,#ff3d81);-webkit-background-clip:text;background-clip:text;color:transparent;animation:pop 1s cubic-bezier(.2,1.4,.4,1) both}
#overlay .studio{font-size:clamp(10px,1.6vw,15px);letter-spacing:8px;text-transform:uppercase;color:#7b8aa8;margin-top:6px}
#overlay .play{margin-top:28px;padding:14px 30px;border-radius:40px;border:2px solid #00e5ff;background:#00e5ff18;color:#bff6ff;font-size:clamp(14px,2.2vw,20px);font-weight:800;letter-spacing:2px;cursor:pointer;animation:blink 1.6s ease-in-out infinite}
#overlay .keys{margin-top:22px;font-size:clamp(10px,1.5vw,13px);color:#7b8aa8;line-height:1.9}
#overlay kbd{background:#0d1422;border:1px solid #2e3b58;border-radius:5px;padding:1px 6px;font-family:ui-monospace,monospace;color:#cfe0ff}
#overlay .bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.34;z-index:-1}
@keyframes pop{from{opacity:0;transform:scale(.72) translateY(24px);filter:blur(8px)}}
@keyframes blink{0%,100%{box-shadow:0 0 0 0 #00e5ff55}50%{box-shadow:0 0 34px 4px #00e5ff44}}
#credits{position:absolute;right:10px;bottom:8px;font:11px ui-monospace,monospace;color:#ffffff55;z-index:9;pointer-events:none;text-align:right}
#toast{position:absolute;left:50%;top:14px;transform:translateX(-50%);background:#121b2bf2;border:1px solid #2e3b58;border-left:3px solid #00e5ff;padding:8px 14px;border-radius:9px;font-size:13px;z-index:40;opacity:0;transition:.3s;pointer-events:none}
#toast.on{opacity:1}
.touchpad{position:absolute;inset:auto 0 0 0;display:flex;justify-content:space-between;padding:16px;pointer-events:none;z-index:15}
.touchpad .g{display:flex;gap:12px;pointer-events:auto}
.touchpad button{width:62px;height:62px;border-radius:50%;background:#ffffff20;border:2px solid #ffffff40;color:#fff;font-size:22px;touch-action:none;user-select:none;-webkit-user-select:none;backdrop-filter:blur(4px)}
.touchpad button:active{background:#00e5ff55}
.err{padding:40px;text-align:center;color:#ff8a8a}
`;

  /* ---------------- runtime del juego exportado ---------------- */
  function runtimeJS(spec) {
    return `
(function(){
'use strict';
var SPEC = ${JSON.stringify(spec)};
SPEC = window.UF.defaultSpec(SPEC);
window.UF.project = { spec: SPEC, history: [], songs: (window.__UF_SONGS__||null) };
window.UF.config = { quality: ${JSON.stringify((UF.config && UF.config.quality) || 'alta')} };
window.UF.save = function(){}; window.UF.touch = function(){};
var root = document.getElementById('root');
var gameHost = document.getElementById('game');
var overlay = document.getElementById('overlay');
var toastEl = document.getElementById('toast');
var G = null, started = false;

function toast(m, ms){ toastEl.innerHTML = m; toastEl.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function(){ toastEl.classList.remove('on'); }, ms||2600); }

function sizeAll(){
  var w = root.clientWidth, h = root.clientHeight;
  var cvs = gameHost.querySelectorAll('canvas');
  cvs.forEach(function(c){ if(c.__hud){ c.style.width=w+'px'; c.style.height=h+'px'; } });
}
addEventListener('resize', function(){ if(G){ G.resize(); } sizeAll(); });

function buildIntroBg(){
  try{
    var c = window.UFArt.background(SPEC.theme, 1024, 576, SPEC.world.seed||7);
    var img = document.createElement('img'); img.className='bgimg'; img.src = c.toDataURL('image/png');
    overlay.insertBefore(img, overlay.firstChild);
  }catch(e){}
}

function start(){
  if(started) return; started = true;
  overlay.classList.add('hide');
  setTimeout(function(){ overlay.style.display='none'; }, 800);
  try{ window.UFAudio.resume(); }catch(e){}
  G = window.UFModes.create(gameHost, SPEC, {});
  if(!G){ gameHost.innerHTML = '<div class="err">⚠️ Este navegador no puede iniciar WebGL.</div>'; return; }
  G.ev.on('end', function(res){
    toast(res.win ? ('🏆 ¡Victoria! ' + res.score + ' puntos · pulsa R para jugar otra vez') : ('💀 Game Over · ' + res.score + ' puntos · pulsa R'), 5200);
  });
  toast('🎮 ' + SPEC.meta.name + ' · ' + (window.UF.MODES[SPEC.mode]||{}).label, 3400);
}

addEventListener('keydown', function(e){
  if(e.code==='Space' || e.code==='Enter'){ if(!started) { e.preventDefault(); start(); } }
  if(e.code==='KeyF'){ if(document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); }
});
overlay.addEventListener('click', start);
overlay.addEventListener('touchstart', function(e){ e.preventDefault(); start(); }, {passive:false});
buildIntroBg();
document.getElementById('ovTitle').textContent = (SPEC.intro && SPEC.intro.title) || SPEC.meta.name;
document.getElementById('ovStudio').textContent = ((SPEC.intro && SPEC.intro.studio) || 'ULTRAFORGE') + ' · ' + (SPEC.meta.author||'');
document.getElementById('credits').innerHTML = SPEC.meta.name + ' · creado con ULTRAFORGE';
})();
`;
  }

  /* ---------------- HTML autónomo ---------------- */
  X.buildGameHTML = async function (spec, opts) {
    opts = opts || {};
    const s = await src();
    const three = await vendorThree();
    const song = (UF.project.songs && UF.project.songs.main) ? UF.project.songs.main : null;
    const title = spec.meta.name || 'Mi juego';
    const parts = [];
    parts.push('<!DOCTYPE html>');
    parts.push('<html lang="es"><head><meta charset="utf-8">');
    parts.push('<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">');
    parts.push('<meta name="theme-color" content="#04060b">');
    parts.push('<meta name="description" content="' + H.esc((spec.meta.desc || title).slice(0, 160)) + '">');
    parts.push('<title>' + H.esc(title) + ' · ULTRAFORGE</title>');
    /* icono SVG embebido */
    const icon = Art.icon(spec.mode === 'fisica' ? 'target' : spec.mode === 'fps' ? 'skull' : 'star', 64, (Art && UF.PLAYERS[spec.player.type] || {}).color || '#00e5ff');
    parts.push('<link rel="icon" href="' + icon.toDataURL('image/png') + '">');
    parts.push('<style>' + GAME_CSS + '</style></head><body>');
    parts.push('<div id="root"><div id="game"></div>');
    parts.push('<div id="overlay"><div><div class="logo" id="ovTitle">' + H.esc(title) + '</div><div class="studio" id="ovStudio">ULTRAFORGE</div>' +
      '<div class="play">▶ JUGAR</div>' +
      '<div class="keys">' + controlsHelp(spec) + '</div></div></div>');
    parts.push('<div id="credits"></div><div id="toast"></div></div>');
    if (song) parts.push('<script>window.__UF_SONGS__=' + JSON.stringify(song).replace(/</g, '\\u003c') + ';<\/script>');
    parts.push('<script>' + safe(three) + '<\/script>');
    MODULES.forEach(m => parts.push('<script>' + safe(s[m]) + '<\/script>'));
    parts.push('<script>' + safe(runtimeJS(spec)) + '<\/script>');
    parts.push('</body></html>');
    return parts.join('\n');
  };

  function controlsHelp(spec) {
    if (spec.mode === 'fps') return '<kbd>WASD</kbd> mover · <kbd>ratón</kbd> mirar · <kbd>clic</kbd> disparar · <kbd>Q</kbd> arma · <kbd>ESPACIO</kbd> saltar · <kbd>P</kbd> pausa · <kbd>R</kbd> reiniciar · <kbd>F</kbd> pantalla completa';
    if (spec.mode === 'fisica') return '<kbd>arrastrar</kbd> apuntar y lanzar · <kbd>← →</kbd> apuntar · <kbd>↑ ↓</kbd> elevación · <kbd>ESPACIO</kbd> cargar/soltar · <kbd>R</kbd> reiniciar · <kbd>F</kbd> pantalla completa';
    return '<kbd>WASD</kbd>/<kbd>←→</kbd> mover · <kbd>ESPACIO</kbd> saltar · <kbd>ratón</kbd> cámara · <kbd>P</kbd> pausa · <kbd>R</kbd> reiniciar · <kbd>F</kbd> pantalla completa';
  }

  /* ---------------- carpeta web ---------------- */
  X.buildWebFolder = async function (spec) {
    const s = await src();
    const three = await vendorThree();
    const files = {};
    const title = spec.meta.name;
    files['index.html'] = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${H.esc(title)}</title>
<link rel="stylesheet" href="assets/game.css">
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#04060b">
</head><body>
<div id="root"><div id="game"></div>
<div id="overlay"><div><div class="logo" id="ovTitle">${H.esc(title)}</div><div class="studio" id="ovStudio">ULTRAFORGE</div>
<div class="play">▶ JUGAR</div><div class="keys">${controlsHelp(spec)}</div></div></div>
<div id="credits"></div><div id="toast"></div></div>
<script src="vendor/three.min.js"><\/script>
${MODULES.map(m => '<script src="js/' + m + '"><\/script>').join('\n')}
<script src="assets/spec.js"><\/script>
<script src="assets/runtime.js"><\/script>
</body></html>`;
    files['assets/game.css'] = GAME_CSS;
    files['assets/spec.js'] = 'window.__UF_SPEC__ = ' + JSON.stringify(spec, null, 1) + ';';
    files['assets/runtime.js'] = runtimeJS(spec).replace('var SPEC = ' + JSON.stringify(spec) + ';', 'var SPEC = window.__UF_SPEC__;');
    files['vendor/three.min.js'] = three;
    MODULES.forEach(m => files['js/' + m] = s[m]);
    files['manifest.webmanifest'] = JSON.stringify({
      name: title, short_name: title.slice(0, 12), start_url: '.', display: 'fullscreen',
      background_color: '#04060b', theme_color: '#04060b', orientation: 'landscape',
      icons: [{ src: 'assets/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png' }]
    }, null, 1);
    files['README.md'] = readmeWeb(spec);
    /* iconos */
    const ic = Art.icon(spec.mode === 'fps' ? 'skull' : 'star', 512, (UF.PLAYERS[spec.player.type] || {}).color || '#00e5ff');
    files['assets/icon-512.png'] = await blobOf(ic);
    files['assets/icon-192.png'] = await blobOf(scaleCanvas(ic, 192));
    return files;
  };

  function readmeWeb(spec) {
    return `# ${spec.meta.name}

Juego generado con **ULTRAFORGE** (mesa redonda agénica + estudio 3D).

- **Modo:** ${(UF.MODES[spec.mode] || {}).label}
- **Ambientación:** ${(UF.THEMES[spec.theme] || {}).label}
- **Autor:** ${spec.meta.author}

## Cómo publicarlo
1. Sube **toda esta carpeta** a cualquier hosting estático: itch.io, Netlify Drop, Vercel, GitHub Pages, Cloudflare Pages, tu propio nginx…
2. No necesita backend ni conexión a internet: todo (motor 3D, arte, música y sonido) va incluido y se genera en el navegador.
3. En itch.io marca *"This file will be played in the browser"* y pon el viewport en tamaño completo.

## Estructura
\`\`\`
index.html          punto de entrada
assets/             CSS, spec del juego, runtime e iconos
js/                 módulos del motor (arte, audio, física, modos…)
vendor/three.min.js motor 3D
manifest.webmanifest  instalación como PWA
\`\`\`

## Controles
${controlsHelp(spec)}

## Compatibilidad
Windows · macOS · Linux · Android · iOS · navegadores de Smart TV (Samsung/LG/Android TV) · Steam (con Electron).
Requisito: navegador con WebGL (Chrome, Edge, Firefox, Safari 15+).
`;
  }

  function blobOf(canvas) { return new Promise(r => canvas.toBlob(r, 'image/png')); }
  function scaleCanvas(c, size) { const o = H.canvas(size, size); o.getContext('2d').drawImage(c, 0, 0, size, size); return o; }

  /* ---------------- proyecto Electron ---------------- */
  X.buildElectron = async function (spec) {
    const files = await X.buildWebFolder(spec);
    const out = {};
    const slug = H.slug(spec.meta.name);
    out['package.json'] = JSON.stringify({
      name: slug, productName: spec.meta.name, version: '1.0.0',
      description: spec.meta.desc || 'Juego creado con ULTRAFORGE',
      author: spec.meta.author || 'ULTRAFORGE', license: 'MIT', main: 'main.js',
      scripts: {
        start: 'electron .',
        'dist:win': 'electron-builder --win --x64',
        'dist:mac': 'electron-builder --mac',
        'dist:linux': 'electron-builder --linux AppImage deb',
        'dist:android': 'echo "Usa capacitor: npx cap add android && npx cap sync && npx cap open android"'
      },
      devDependencies: { electron: '^31.0.0', 'electron-builder': '^24.13.3' },
      build: {
        appId: 'com.ultraforge.' + slug, productName: spec.meta.name,
        files: ['main.js', 'preload.js', 'www/**/*'],
        win: { target: ['nsis', 'portable'] }, mac: { target: ['dmg', 'zip'], category: 'public.app-category.games' },
        linux: { target: ['AppImage', 'deb'], category: 'Game' }
      }
    }, null, 2);
    out['main.js'] = `const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const path = require('path');
let win;
function create() {
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 640, minHeight: 360,
    backgroundColor: '#04060b', autoHideMenuBar: true, fullscreen: ${spec.mode === 'fps' ? 'true' : 'false'},
    title: ${JSON.stringify(spec.meta.name)},
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, webSecurity: true }
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join('www', 'index.html'));
  win.webContents.on('new-window', (e, url) => { e.preventDefault(); shell.openExternal(url); });
  win.on('closed', () => win = null);
}
app.whenReady().then(create);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (win === null) create(); });
`;
    out['preload.js'] = `const { contextBridge } = require('electron');
contextBridge.exposeInMainWorld('ultraforge', { platform: 'electron', version: '1.0.0' });
`;
    out['README.md'] = `# ${spec.meta.name} · build de escritorio (Electron)

## Ejecutar en desarrollo
\`\`\`bash
npm install
npm start
\`\`\`

## Crear instaladores
\`\`\`bash
npm run dist:win      # Windows (NSIS + portable)
npm run dist:mac      # macOS (dmg + zip)
npm run dist:linux    # Linux (AppImage + deb)
\`\`\`
Los binarios aparecen en \`dist/\`.

## Android / Android TV
\`\`\`bash
npm i -D @capacitor/cli @capacitor/core @capacitor/android
npx cap init "${spec.meta.name}" com.ultraforge.${slug} --web-dir www
npx cap add android && npx cap sync && npx cap open android
\`\`\`
En Android TV añade en el \`AndroidManifest.xml\` el intent-filter \`LEANBACK_LAUNCHER\` y \`<uses-feature android:name="android.hardware.touchscreen" android:required="false"/>\`.

## Estructura
\`www/\` contiene el juego completo (HTML + motor + arte). \`main.js\` abre la ventana a pantalla completa y sin menús — pensado para salón/TV con mando.
`;
    Object.keys(files).forEach(k => out['www/' + k] = files[k]);
    return out;
  };

  /* ---------------- GLB ---------------- */
  X.exportGLB = async function () {
    let scene = P.world && P.world.game && P.world.game.r ? P.world.game.r.scene : null;
    let temp = null;
    if (!scene) {
      const host = H.el('div', { style: { position: 'fixed', left: '-9999px', width: '320px', height: '200px' } });
      document.body.appendChild(host);
      const r = R.build(host, H.deepCopy(UF.spec()), { skipIntro: true });
      if (!r) { host.remove(); H.toast('No se pudo construir la escena', 'err'); return null; }
      scene = r.scene; temp = { r, host };
    }
    try {
      if (typeof W.GLTFExporter !== 'function') throw new Error('exportador GLB no disponible');
      const exporter = new W.GLTFExporter();
      const clean = scene.clone();
      clean.traverse(o => { if (o.isPoints || o.isLine) o.visible = false; });
      const buf = await new Promise((res, rej) => exporter.parse(clean, res, rej, { binary: true, onlyVisible: false }));
      return new Blob([buf], { type: 'model/gltf-binary' });
    } catch (e) {
      console.error(e);
      H.toast('No se pudo exportar GLB: ' + e.message, 'err', 6000);
      return null;
    } finally {
      if (temp) { R.dispose(temp.r); temp.host.remove(); }
    }
  };
  /* ---------------- ZIP maestro ---------------- */
  async function zipOf(files, name) {
    const zip = new JSZip();
    for (const k in files) {
      const v = files[k];
      if (v instanceof Blob) zip.file(k, v);
      else zip.file(k, v);
    }
    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    H.downloadBlob(name, blob);
    return blob;
  }

  /* ===================================================================
     VISTA EXPORTAR
     =================================================================== */
  X.build = function (host) {
    H.clear(host);
    host.classList.add('scroll');
    const wrap = H.el('div', { class: 'wrap', style: { maxWidth: '1200px' } });
    host.appendChild(wrap);
    const spec = UF.spec();

    wrap.appendChild(H.el('div', { class: 'card glow', style: { marginBottom: '14px' } }, [
      H.el('h1', { html: '📦 Entrega de <span class="grad">' + H.esc(spec.meta.name) + '</span>' }),
      H.el('p', { class: 'mut', html: 'Todo el contenido (motor 3D, texturas, modelos, iconos, música y efectos) se <b>genera por código</b>, así que el juego exportado funciona <b>sin conexión</b> en cualquier navegador con WebGL. Elige el formato que necesites.' })
    ]));

    const g = H.el('div', { class: 'grid g3' });
    wrap.appendChild(g);

    /* --- juego --- */
    const c1 = H.el('div', { class: 'card' });
    c1.appendChild(H.el('h3', { html: '🎮 Juego jugable' }));
    c1.appendChild(H.el('p', { class: 'mut small', text: 'Un único archivo .html con three.js incrustado. Doble clic y a jugar. Vale para PC, móvil, tablet y Smart TV.' }));
    const nameInp = H.el('input', { type: 'text', value: H.slug(spec.meta.name) || 'mi-juego' });
    c1.appendChild(P.ctl('Nombre del archivo', nameInp));
    c1.appendChild(H.el('div', { class: 'btns col' }, [
      P.btn('⬇️ Descargar juego (.html)', 'primary block', async () => {
        const btn = event.target; btn.disabled = true; btn.textContent = '⏳ Compilando…';
        try {
          const html = await X.buildGameHTML(spec);
          H.downloadText((nameInp.value || 'mi-juego') + '.html', html, 'text/html;charset=utf-8');
          H.toast('Juego exportado · ' + H.bytes(new Blob([html]).size), 'ok', 5000);
        } catch (e) { H.toast('Error: ' + e.message, 'err', 6000); }
        btn.disabled = false; btn.textContent = '⬇️ Descargar juego (.html)';
      }),
      P.btn('👁 Vista previa en pestaña', 'block', async () => {
        const html = await X.buildGameHTML(spec);
        const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
        W.open(url, '_blank');
      }),
      P.btn('🗂️ Carpeta web (.zip)', 'block', async () => {
        const f = await X.buildWebFolder(spec);
        await zipOf(f, (nameInp.value || 'juego') + '-web.zip');
        H.toast('Carpeta web lista para subir a itch.io / Netlify / GitHub Pages', 'ok', 5000);
      }),
      P.btn('🖥️ Proyecto Electron (.zip)', 'block', async () => {
        const f = await X.buildElectron(spec);
        await zipOf(f, (nameInp.value || 'juego') + '-electron.zip');
        H.toast('Proyecto Electron listo: npm install && npm run dist:win', 'ok', 6000);
      })
    ]));
    g.appendChild(c1);

    /* --- audio --- */
    const c2 = H.el('div', { class: 'card' });
    c2.appendChild(H.el('h3', { html: '🎵 Audio (WAV 44,1 kHz)' }));
    c2.appendChild(H.el('p', { class: 'mut small', text: 'La banda sonora compuesta y todos los efectos sintetizados, listos para tu DAW o para Unity/Godot.' }));
    c2.appendChild(H.el('div', { class: 'btns col' }, [
      P.btn('⬇️ Música del juego (.wav)', 'block', () => {
        H.toast('Renderizando música…', 'warn', 1500);
        setTimeout(() => {
          const song = (UF.project.songs && UF.project.songs.main) || Au.compose(spec.music, { steps: 64 });
          H.downloadBlob(H.slug(spec.meta.name) + '-musica.wav', Au.renderSong(song, 2));
          H.toast('Música exportada (2 loops, estéreo)', 'ok');
        }, 80);
      }),
      P.btn('⬇️ Todos los efectos (.zip de WAV)', 'block', async () => {
        const zip = new JSZip();
        const lib = Object.assign({}, Au.PRESETS, spec.sfx.lib || {});
        Object.entries(lib).forEach(([k, p]) => zip.file('sfx/' + k + '.wav', Au.sfxWav(p)));
        H.downloadBlob(H.slug(spec.meta.name) + '-sfx.zip', await zip.generateAsync({ type: 'blob' }));
        H.toast(Object.keys(lib).length + ' efectos exportados', 'ok');
      }),
      P.btn('⬇️ Pack audio completo (.zip)', 'block', async () => {
        const zip = new JSZip();
        const song = (UF.project.songs && UF.project.songs.main) || Au.compose(spec.music, { steps: 64 });
        zip.file('music/' + H.slug(spec.meta.name) + '.wav', Au.renderSong(song, 2));
        Object.entries(Object.assign({}, Au.PRESETS, spec.sfx.lib || {})).forEach(([k, p]) => zip.file('sfx/' + k + '.wav', Au.sfxWav(p)));
        zip.file('music/README.txt', 'Estilo: ' + song.styleLabel + ' · ' + song.bpm + ' BPM · tono ' + H.NOTES[song.key % 12] + ' ' + song.scale + '\nAcordes: ' + (song.chords || []).join(' - ') + '\nPistas: ' + song.tracks.map(t => t.name).join(', '));
        H.downloadBlob(H.slug(spec.meta.name) + '-audio.zip', await zip.generateAsync({ type: 'blob' }));
      })
    ]));
    g.appendChild(c2);

    /* --- imagen --- */
    const c3 = H.el('div', { class: 'card' });
    c3.appendChild(H.el('h3', { html: '🖼️ Imagen (PNG)' }));
    c3.appendChild(H.el('p', { class: 'mut small', text: 'Personajes, iconos HUD, texturas tileables, fondos por ambientación y hoja de sprites.' }));
    c3.appendChild(H.el('div', { class: 'btns col' }, [
      P.btn('⬇️ TODO el arte (.zip)', 'primary block', async () => {
        H.toast('Generando arte…', 'warn', 2000);
        await new Promise(r => setTimeout(r, 60));
        const zip = new JSZip();
        Object.values(UF.PLAYERS).forEach(d => zip.file('characters/player_' + d.id + '.png', dataURL(Art.billboardCanvas(d, d.id, 256).toDataURL('image/png'))));
        Object.values(UF.ENEMIES).forEach(d => zip.file('characters/enemy_' + d.id + '.png', dataURL(Art.billboardCanvas(d, d.id, 256).toDataURL('image/png'))));
        ['coin', 'heart', 'star', 'acorn', 'ammo', 'key', 'skull', 'gem', 'bomb', 'shield', 'clock', 'trophy', 'target', 'flag', 'mushroom', 'apple', 'battery', 'ring', 'fish', 'spike'].forEach(k => zip.file('icons/' + k + '.png', dataURL(Art.icon(k, 128).toDataURL('image/png'))));
        ['grass', 'stone', 'brick', 'wood', 'metal', 'sand', 'snow', 'ice', 'glass', 'lava', 'tech', 'rock', 'crystal', 'marble', 'gold', 'concrete'].forEach(k => {
          const col = { grass: '#4f9a3c', stone: '#8b8b93', brick: '#b0563c', wood: '#a9713c', metal: '#9aa6b4', sand: '#e0bd7c', snow: '#eef5fb', ice: '#9fe4ff', glass: '#bfe8ff', lava: '#ff5a1e', tech: '#2a3a5a', rock: '#6b6152', crystal: '#7c5cff', marble: '#e8e8f0', gold: '#ffc247', concrete: '#6a6a72' }[k];
          zip.file('textures/' + k + '.png', dataURL(Art.texCanvas(k, col, H.shade(col, -30), 7, 256).toDataURL('image/png')));
        });
        Object.keys(UF.THEMES).forEach(t => zip.file('backgrounds/' + t + '.png', dataURL(Art.background(t, 1280, 720, spec.world.seed).toDataURL('image/png'))));
        const sh = Art.spriteSheet(spec);
        zip.file('spritesheet.png', dataURL(sh.canvas.toDataURL('image/png')));
        zip.file('icons/app-512.png', dataURL(Art.icon('star', 512, '#00e5ff').toDataURL('image/png')));
        H.downloadBlob(H.slug(spec.meta.name) + '-arte.zip', await zip.generateAsync({ type: 'blob' }));
        H.toast('Pack de arte generado', 'ok');
      }),
      P.btn('⬇️ Fondo de pantalla (PNG 1920×1080)', 'block', () => {
        const c = Art.background(spec.theme, 1920, 1080, spec.world.seed);
        c.toBlob(b => H.downloadBlob(H.slug(spec.meta.name) + '-fondo.png', b), 'image/png');
      }),
      P.btn('⬇️ Hoja de sprites', 'block', () => {
        const c = Art.spriteSheet(spec).canvas;
        c.toBlob(b => H.downloadBlob(H.slug(spec.meta.name) + '-spritesheet.png', b), 'image/png');
      }),
      P.btn('⬇️ Icono de la app (512)', 'block', () => {
        Art.icon(spec.mode === 'fps' ? 'skull' : spec.mode === 'fisica' ? 'target' : 'star', 512, (UF.PLAYERS[spec.player.type] || {}).color || '#00e5ff')
          .toBlob(b => H.downloadBlob('icono-512.png', b), 'image/png');
      }),
      P.btn('📸 Captura del mundo 3D', 'block', () => {
        const g = P.world && P.world.game;
        if (!g) { P.nav('world'); return H.toast('Abre primero la pestaña Mundo 3D', 'warn'); }
        const url = R.screenshot(g.r);
        if (url) H.downloadBlob(H.slug(spec.meta.name) + '-captura.png', H.dataURLtoBlob(url));
      })
    ]));
    g.appendChild(c3);

    /* --- 3D --- */
    const c4 = H.el('div', { class: 'card' });
    c4.appendChild(H.el('h3', { html: '🧊 Escena 3D' }));
    c4.appendChild(H.el('p', { class: 'mut small', text: 'El mundo completo (terreno, estructuras, decorado, personajes) en formato estándar para Blender, Unity, Godot o Unreal.' }));
    c4.appendChild(H.el('div', { class: 'btns col' }, [
      P.btn('⬇️ Escena (.glb)', 'block', async () => {
        const btn = event.target; btn.disabled = true; btn.textContent = '⏳ Exportando…';
        const blob = await X.exportGLB();
        if (blob) { H.downloadBlob(H.slug(spec.meta.name) + '-escena.glb', blob); H.toast('GLB exportado · ' + H.bytes(blob.size), 'ok'); }
        btn.disabled = false; btn.textContent = '⬇️ Escena (.glb)';
      }),
      P.btn('⬇️ Especificación del nivel (.json)', 'block', () => H.downloadText(H.slug(spec.meta.name) + '-level.json', JSON.stringify(spec, null, 1), 'application/json'))
    ]));
    c4.appendChild(H.el('h4', { text: 'Nota' }));
    c4.appendChild(H.el('p', { class: 'mut small', html: 'El exportador GLB se descarga la primera vez (76 KB) y se queda en caché. Los personajes son <i>billboards</i>: se exportan como planos con textura PNG.' }));
    g.appendChild(c4);

    /* --- proyecto --- */
    const c5 = H.el('div', { class: 'card' });
    c5.appendChild(H.el('h3', { html: '💾 Proyecto ULTRAFORGE' }));
    c5.appendChild(H.el('p', { class: 'mut small', text: 'El proyecto editable: spec, canción y efectos personalizados. Para seguir trabajando o compartirlo.' }));
    c5.appendChild(H.el('div', { class: 'btns col' }, [
      P.btn('⬇️ Descargar proyecto (.json)', 'block', () => H.downloadText(H.slug(spec.meta.name) + '-ultraforge.json', JSON.stringify(UF.project, null, 1), 'application/json')),
      P.btn('⬆️ Importar proyecto', 'block', () => fileInp.click()),
      P.btn('📋 Copiar GameSpec al portapapeles', 'ghost block', () => { navigator.clipboard && navigator.clipboard.writeText(JSON.stringify(spec, null, 1)); H.toast('Copiado', 'ok'); })
    ]));
    const fileInp = H.el('input', { type: 'file', accept: '.json,application/json', hidden: 'hidden' });
    fileInp.addEventListener('change', () => {
      const f = fileInp.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const j = JSON.parse(rd.result);
          UF.project = j.spec ? j : { spec: UF.defaultSpec(j), history: [], songs: {} };
          UF.save();
          H.toast('Proyecto importado: ' + UF.spec().meta.name, 'ok');
          setTimeout(() => location.reload(), 900);
        } catch (e) { H.toast('JSON inválido: ' + e.message, 'err'); }
      };
      rd.readAsText(f);
    });
    c5.appendChild(fileInp);
    g.appendChild(c5);

    /* --- plataformas --- */
    const c6 = H.el('div', { class: 'card' });
    c6.appendChild(H.el('h3', { html: '🌐 Plataformas de destino' }));
    c6.appendChild(H.el('table', { class: 'tbl', html: `
      <tr><th>Plataforma</th><th>Formato</th><th>Cómo</th></tr>
      <tr><td>Windows / macOS / Linux</td><td>.html o Electron</td><td>doble clic · <code>npm run dist:win</code></td></tr>
      <tr><td>Android / Android TV</td><td>APK (Capacitor)</td><td>carpeta web + <code>npx cap add android</code></td></tr>
      <tr><td>iOS / iPadOS</td><td>Safari o Capacitor</td><td>sube la carpeta web</td></tr>
      <tr><td>Smart TV (Samsung/LG)</td><td>URL en el navegador</td><td>pestaña <b>TV / Cine</b> + mando</td></tr>
      <tr><td>itch.io</td><td>carpeta web .zip</td><td>"This file will be played in the browser"</td></tr>
      <tr><td>Netlify / Vercel / GH Pages</td><td>carpeta web</td><td>arrastra la carpeta</td></tr>
      <tr><td>Steam</td><td>Electron</td><td><code>dist:win</code> + Steamworks</td></tr>
      <tr><td>Unity / Godot / Blender</td><td>.glb + .wav + .png</td><td>importa los assets generados</td></tr>` }));
    g.appendChild(c6);

    /* --- todo en uno --- */
    const c7 = H.el('div', { class: 'card', style: { gridColumn: '1/-1' } });
    c7.appendChild(H.el('h3', { html: '🚀 Entrega completa (todo en un ZIP)' }));
    c7.appendChild(H.el('p', { class: 'mut small', text: 'Juego HTML + carpeta web + proyecto Electron + proyecto editable + música y efectos WAV + todo el arte PNG + especificación del nivel.' }));
    const bar = H.el('div', { class: 'bar', style: { margin: '10px 0' } });
    const fill = H.el('i'); bar.appendChild(fill); c7.appendChild(bar);
    const status = H.el('div', { class: 'mut small', text: 'Listo.' });
    c7.appendChild(status);
    c7.appendChild(P.btn('📦 Generar entrega completa', 'lg magic', async e => {
      const btn = e.target; btn.disabled = true;
      const steps = [
        ['Leyendo módulos del motor…', async z => { const s = await src(); MODULES.forEach(m => z.file('source/js/' + m, s[m])); z.file('source/app.css', UF.src['app.css'] || ''); }],
        ['Compilando juego HTML…', async z => { z.file('game/' + (nameInp.value || 'juego') + '.html', await X.buildGameHTML(spec)); }],
        ['Empaquetando carpeta web…', async z => { const f = await X.buildWebFolder(spec); Object.keys(f).forEach(k => z.file('web/' + k, f[k])); }],
        ['Generando proyecto Electron…', async z => { const f = await X.buildElectron(spec); Object.keys(f).forEach(k => z.file('electron/' + k, f[k])); }],
        ['Renderizando música a WAV…', async z => { const song = (UF.project.songs && UF.project.songs.main) || Au.compose(spec.music, { steps: 64 }); z.file('audio/musica.wav', Au.renderSong(song, 2)); }],
        ['Sintetizando efectos a WAV…', async z => { Object.entries(Object.assign({}, Au.PRESETS, spec.sfx.lib || {})).forEach(([k, p]) => z.file('audio/sfx/' + k + '.wav', Au.sfxWav(p))); }],
        ['Generando personajes e iconos…', async z => {
          Object.values(UF.PLAYERS).concat(Object.values(UF.ENEMIES)).forEach(d => z.file('art/characters/' + d.id + '.png', dataURL(Art.billboardCanvas(d, d.id, 256).toDataURL('image/png'))));
          ['coin', 'heart', 'star', 'acorn', 'ammo', 'key', 'skull', 'gem', 'bomb', 'shield', 'target', 'flag'].forEach(k => z.file('art/icons/' + k + '.png', dataURL(Art.icon(k, 128).toDataURL('image/png'))));
        }],
        ['Generando texturas y fondos…', async z => {
          ['grass', 'stone', 'brick', 'wood', 'metal', 'sand', 'snow', 'ice', 'glass', 'lava', 'tech', 'rock', 'crystal', 'marble', 'gold'].forEach(k => {
            const col = { grass: '#4f9a3c', stone: '#8b8b93', brick: '#b0563c', wood: '#a9713c', metal: '#9aa6b4', sand: '#e0bd7c', snow: '#eef5fb', ice: '#9fe4ff', glass: '#bfe8ff', lava: '#ff5a1e', tech: '#2a3a5a', rock: '#6b6152', crystal: '#7c5cff', marble: '#e8e8f0', gold: '#ffc247' }[k];
            z.file('art/textures/' + k + '.png', dataURL(Art.texCanvas(k, col, H.shade(col, -30), 7, 256).toDataURL('image/png')));
          });
          Object.keys(UF.THEMES).forEach(t => z.file('art/backgrounds/' + t + '.png', dataURL(Art.background(t, 1280, 720, spec.world.seed).toDataURL('image/png'))));
          z.file('art/spritesheet.png', dataURL(Art.spriteSheet(spec).canvas.toDataURL('image/png')));
        }],
        ['Escribiendo proyecto y documentación…', async z => {
          z.file('project/' + H.slug(spec.meta.name) + '-ultraforge.json', JSON.stringify(UF.project, null, 1));
          z.file('project/level.json', JSON.stringify(spec, null, 1));
          z.file('README.md', readmeWeb(spec));
          z.file('CREDITOS.md', '# ' + spec.meta.name + '\n\nGenerado con **ULTRAFORGE** — mesa redonda agénica + estudio de videojuegos 3D.\n\nAutor: ' + spec.meta.author + '\nModo: ' + (UF.MODES[spec.mode] || {}).label + '\nAmbientación: ' + (UF.THEMES[spec.theme] || {}).label + '\nMúsica: ' + spec.music.style + ' a ' + spec.music.bpm + ' BPM\n');
        }]
      ];
      const zip = new JSZip();
      for (let i = 0; i < steps.length; i++) {
        status.textContent = steps[i][0];
        fill.style.width = Math.round((i / steps.length) * 100) + '%';
        await new Promise(r => setTimeout(r, 30));
        try { await steps[i][1](zip); } catch (err) { console.error(err); status.textContent = '⚠️ ' + steps[i][0] + ' falló: ' + err.message; }
      }
      fill.style.width = '100%';
      status.textContent = 'Comprimiendo…';
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
      H.downloadBlob(H.slug(spec.meta.name) + '-ENTREGA-COMPLETA.zip', blob);
      status.textContent = '✅ Entrega completa lista · ' + H.bytes(blob.size);
      btn.disabled = false;
      H.toast('📦 Entrega completa descargada (' + H.bytes(blob.size) + ')', 'ok', 6000);
    }));
    g.appendChild(c7);

    function dataURL(u) { return H.dataURLtoBlob(u); }
  };
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["exporter.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

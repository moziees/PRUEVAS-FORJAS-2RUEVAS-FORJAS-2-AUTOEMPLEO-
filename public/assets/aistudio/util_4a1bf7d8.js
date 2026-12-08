/* ===================================================================
   ULTRAFORGE · util.js  — utilidades compartidas (editor + juego exportado)
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const U = {};

  /* ---------- DOM ---------- */
  U.$ = (s, r) => (r || document).querySelector(s);
  U.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  U.el = (tag, attrs, kids) => {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === undefined) continue;
      if (k === 'class') n.className = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
      else if (k.slice(0, 2) === 'on' && typeof v === 'function') n.addEventListener(k.slice(2), v, k === 'onChange' ? undefined : undefined);
      else n.setAttribute(k, v);
    }
    (kids || []).forEach(c => { if (c == null) return; n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  };
  U.clear = n => { while (n && n.firstChild) n.removeChild(n.firstChild); return n; };
  U.on = (n, ev, fn, opt) => n && n.addEventListener(ev, fn, opt);

  /* ---------- matemáticas ---------- */
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.inv = (a, b, v) => (v - a) / (b - a || 1);
  U.smooth = t => t * t * (3 - 2 * t);
  U.approach = (cur, tgt, step) => cur < tgt ? Math.min(cur + step, tgt) : Math.max(cur - step, tgt);
  U.TAU = Math.PI * 2;
  U.dist2 = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  U.deg = r => r * 180 / Math.PI;
  U.rad = d => d * Math.PI / 180;
  U.uid = p => (p || 'id') + Math.random().toString(36).slice(2, 9);
  U.round = (v, d) => { const m = Math.pow(10, d || 0); return Math.round(v * m) / m; };

  /* ---------- ruido con semilla (determinista) ---------- */
  U.mulberry = seed => function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  U.hash2 = (x, y, s) => {
    let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (s | 0) * 1442695040888963407 % 2147483647;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  U.valueNoise = (x, y, s) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = U.smooth(xf), v = U.smooth(yf);
    const a = U.hash2(xi, yi, s), b = U.hash2(xi + 1, yi, s), c = U.hash2(xi, yi + 1, s), d = U.hash2(xi + 1, yi + 1, s);
    return U.lerp(U.lerp(a, b, u), U.lerp(c, d, u), v);
  };
  U.fbm = (x, y, oct, s, lac, gain) => {
    oct = oct || 4; lac = lac || 2; gain = gain === undefined ? 0.5 : gain;
    let amp = 1, fr = 1, sum = 0, nrm = 0;
    for (let i = 0; i < oct; i++) { sum += amp * U.valueNoise(x * fr, y * fr, (s | 0) + i * 17); nrm += amp; amp *= gain; fr *= lac; }
    return sum / nrm;
  };
  U.ridged = (x, y, oct, s) => {
    let amp = 1, fr = 1, sum = 0, nrm = 0;
    for (let i = 0; i < (oct || 4); i++) {
      const n = 1 - Math.abs(U.valueNoise(x * fr, y * fr, (s | 0) + i * 31) * 2 - 1);
      sum += amp * n * n; nrm += amp; amp *= 0.5; fr *= 2;
    }
    return sum / nrm;
  };

  /* ---------- colores ---------- */
  U.hexToRgb = h => {
    h = String(h || '#000').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  U.rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => U.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  U.rgb = h => { const [r, g, b] = U.hexToRgb(h); return { r, g, b }; };
  U.shade = (hex, amt) => { const [r, g, b] = U.hexToRgb(hex); return U.rgbToHex(r + amt, g + amt, b + amt); };
  U.mix = (a, b, t) => { const A = U.hexToRgb(a), B = U.hexToRgb(b); return U.rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
  U.lum = hex => { const [r, g, b] = U.hexToRgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  U.hsl = (h, s, l) => {
    h = ((h % 360) + 360) % 360; s = U.clamp(s, 0, 1); l = U.clamp(l, 0, 1);
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return U.rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  };

  /* ---------- arrays / objetos ---------- */
  U.range = (a, b, s) => { const o = []; s = s || 1; for (let i = a; i < b; i += s) o.push(i); return o; };
  U.shuffle = (a, rnd) => { const r = rnd || Math.random, b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; };
  U.pick = (a, rnd) => a[((rnd || Math.random)() * a.length) | 0];
  U.by = (arr, k, v) => arr.find(o => o && o[k] === v);
  U.uniq = a => Array.from(new Set(a));
  U.deepCopy = o => (o === undefined ? o : JSON.parse(JSON.stringify(o)));
  U.merge = function (base, patch) {
    if (patch === null || patch === undefined) return base;
    if (Array.isArray(patch)) return patch;
    if (typeof patch !== 'object') return patch;
    const out = Object.assign({}, base);
    for (const k in patch) {
      if (patch[k] && typeof patch[k] === 'object' && !Array.isArray(patch[k]) && base && typeof base[k] === 'object' && base[k] !== null && !Array.isArray(base[k])) out[k] = U.merge(base[k], patch[k]);
      else out[k] = patch[k];
    }
    return out;
  };
  U.get = (o, path, dflt) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o) === undefined ? dflt : path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  U.set = (o, path, v) => { const ks = path.split('.'); let t = o; for (let i = 0; i < ks.length - 1; i++) { if (typeof t[ks[i]] !== 'object' || t[ks[i]] === null) t[ks[i]] = {}; t = t[ks[i]]; } t[ks[ks.length - 1]] = v; return o; };

  /* ---------- cadenas ---------- */
  U.slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'ultraforge';
  U.title = s => String(s || '').replace(/\w\S*/g, t => t[0].toUpperCase() + t.slice(1));
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.bytes = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB';

  /* ---------- canvas ---------- */
  U.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  U.ctx2d = c => c.getContext('2d', { willReadFrequently: true });
  U.downloadBlob = (name, blob) => {
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
    /* la descarga del navegador es efímera: el estudio deja copia en su espacio */
    try { if (W.UltraForge && W.UltraForge.ws) W.UltraForge.ws.entregaArchivo(name, blob); } catch (e) { }
  };
  U.downloadText = (name, text, mime) => U.downloadBlob(name, new Blob([text], { type: mime || 'text/plain;charset=utf-8' }));
  U.canvasBlob = c => new Promise(res => c.toBlob(res, 'image/png'));
  U.dataURLtoBlob = d => {
    const [h, b] = d.split(','), mime = h.match(/:(.*?);/)[1], bin = atob(b), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  };

  /* ---------- UI: toasts y modales ---------- */
  U.toast = (msg, kind, ms) => {
    const root = document.getElementById('toastRoot');
    if (!root) { console.log('[toast]', msg); return; }
    const t = U.el('div', { class: 'toast ' + (kind || ''), html: msg });
    root.appendChild(t);
    const life = ms || 3000;
    setTimeout(() => { t.style.transition = '.3s'; t.style.opacity = '0'; t.style.transform = 'translateX(26px)'; }, life - 300);
    setTimeout(() => t.remove(), life);
  };
  U.modal = (title, body, buttons, opts) => {
    const root = document.getElementById('modalRoot');
    if (!root) return null;
    root.innerHTML = '';
    const m = U.el('div', { class: 'modal' });
    if (title) m.appendChild(U.el('h3', { html: title }));
    if (typeof body === 'string') m.appendChild(U.el('div', { html: body }));
    else if (body) m.appendChild(body);
    const bar = U.el('div', { class: 'btns' });
    const close = () => { root.classList.add('hidden'); root.innerHTML = ''; if (opts && opts.onClose) opts.onClose(); };
    (buttons || [{ label: 'Cerrar' }]).forEach(b => {
      bar.appendChild(U.el('button', { class: 'btn ' + (b.cls || ''), html: b.label, onclick: () => { if (!b.onClick || b.onClick(m) !== false) close(); } }));
    });
    m.appendChild(bar);
    root.appendChild(m); root.classList.remove('hidden');
    root.onclick = e => { if (e.target === root && (!opts || opts.dismissable !== false)) close(); };
    return { close, node: m };
  };
  U.confirm = (msg, onYes, title) => U.modal(title || 'Confirmar', '<p>' + msg + '</p>', [
    { label: 'Cancelar', cls: 'ghost' }, { label: 'Sí, adelante', cls: 'danger', onClick: onYes }
  ]);

  /* ---------- eventos ---------- */
  U.Emitter = () => {
    const m = {};
    return {
      on(k, f) { (m[k] = m[k] || []).push(f); return this; },
      off(k, f) { if (m[k]) m[k] = m[k].filter(x => x !== f); return this; },
      emit(k, d) { (m[k] || []).slice().forEach(f => { try { f(d); } catch (e) { console.error('[emit ' + k + ']', e); } }); return this; }
    };
  };

  /* ---------- audio helpers ---------- */
  U.midiToFreq = m => 440 * Math.pow(2, (m - 69) / 12);
  U.NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  U.midiName = m => U.NOTES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  U.SCALES = {
    mayor: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10],
    dorica: [0, 2, 3, 5, 7, 9, 10], frigia: [0, 1, 3, 5, 7, 8, 10],
    mixolidia: [0, 2, 4, 5, 7, 9, 10], lidia: [0, 2, 4, 6, 7, 9, 11],
    pentMayor: [0, 2, 4, 7, 9], pentMenor: [0, 3, 5, 7, 10],
    blues: [0, 3, 5, 6, 7, 10], armonica: [0, 2, 3, 5, 7, 8, 11],
    cromatica: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
  };

  /* ---------- entrada ---------- */
  U.keys = {};
  U.installKeys = (blockList) => {
    const block = blockList || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Space'];
    addEventListener('keydown', e => {
      U.keys[e.code] = true; U.keys[e.key.toLowerCase()] = true;
      if (block.indexOf(e.key) >= 0 && U.blockKeys) e.preventDefault();
    });
    addEventListener('keyup', e => { U.keys[e.code] = false; U.keys[e.key.toLowerCase()] = false; });
    addEventListener('blur', () => { U.keys = {}; });
  };
  U.blockKeys = false;
  U.down = (...codes) => codes.some(c => U.keys[c]);
  U.axis = (neg, pos) => (U.down(pos) ? 1 : 0) - (U.down(neg) ? 1 : 0);
  U.gamepad = () => { try{ const g = navigator.getGamepads ? navigator.getGamepads() : []; return g[0] || g[1] || g[2] || g[3] || null; }catch(e){ return null; } };
  U.gpAxis = (gp, i, dz) => { if (!gp) return 0; const v = gp.axes[i] || 0; return Math.abs(v) < (dz || 0.22) ? 0 : v; };
  U.gpBtn = (gp, i) => !!(gp && gp.buttons[i] && gp.buttons[i].pressed);

  /* ---------- misc ---------- */
  U.now = () => performance.now();
  U.aabb = (a, b) => a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY && a.minZ < b.maxZ && a.maxZ > b.minZ;
  U.boxFrom = (x, y, z, sx, sy, sz) => ({ minX: x - sx / 2, maxX: x + sx / 2, minY: y, maxY: y + sy, minZ: z - sz / 2, maxZ: z + sz / 2 });

  W.H = U;
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["util.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

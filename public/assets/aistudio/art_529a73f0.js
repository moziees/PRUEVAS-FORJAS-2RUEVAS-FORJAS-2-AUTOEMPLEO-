/* ===================================================================
   ULTRAFORGE · art.js — arte 100% procedural
   texturas · billboards · iconos · fondos · modelos 3D · estructuras voxel
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF;
  const T = W.THREE;
  const cache = { tex: {}, bill: {}, icon: {}, bg: {}, mat: {}, geo: {} };

  const Art = {};
  W.UFArt = Art;

  /* utilidades de pintura */
  function px(g, x, y, s, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, s, s); }
  function rr(g, x, y, w, h, r, fill, stroke) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
  }
  function circ(g, cx, cy, r, fill, stroke, lw) {
    g.beginPath(); g.arc(cx, cy, r, 0, H.TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke(); }
  }
  function ell(g, cx, cy, rx, ry, fill, rot) {
    g.beginPath(); g.ellipse(cx, cy, rx, ry, rot || 0, 0, H.TAU); g.fillStyle = fill; g.fill();
  }
  function tri(g, pts, fill, stroke) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
  }
  function star(g, cx, cy, R, r, n, fill, stroke) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * H.TAU - Math.PI / 2, rad = i % 2 ? r : R;
      g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    }
    g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
  }

  /* ===================================================================
     TEXTURAS
     =================================================================== */
  function makeTex(kind, base, base2, seed, size) {
    const key = kind + '|' + base + '|' + base2 + '|' + seed + '|' + (size || 128);
    if (cache.tex[key]) return cache.tex[key];
    size = size || 128;
    const c = H.canvas(size, size), g = H.ctx2d(c);
    const rnd = H.mulberry(seed || 1);
    const cell = size / 8;
    const B = base, B2 = base2 || H.shade(base, -26);

    /* base con ruido */
    for (let y = 0; y < size; y += 2) for (let x = 0; x < size; x += 2) {
      const n = H.fbm(x / 26, y / 26, 3, seed || 1);
      g.fillStyle = H.mix(B, B2, H.clamp(n * 1.25, 0, 1));
      g.fillRect(x, y, 2, 2);
    }
    switch (kind) {
      case 'grass': {
        for (let i = 0; i < 420; i++) {
          const x = rnd() * size, y = rnd() * size, h = 2 + rnd() * 5;
          g.strokeStyle = H.mix(B, rnd() > .5 ? '#ffffff' : '#0a2a08', 0.16 + rnd() * 0.14);
          g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 2, y - h); g.stroke();
        }
        break;
      }
      case 'stone': case 'brick': case 'marble': case 'concrete': {
        const rows = kind === 'brick' ? 8 : 4, cols = kind === 'brick' ? 4 : 2;
        const rh = size / rows, rw = size / cols;
        g.fillStyle = H.shade(B, -48);
        for (let r = 0; r < rows; r++) {
          g.fillRect(0, r * rh, size, Math.max(1.5, rh * 0.09));
          const off = (r % 2) * rw / 2;
          for (let cI = -1; cI <= cols; cI++) g.fillRect(cI * rw + off, r * rh, Math.max(1.5, rw * 0.07), rh);
        }
        for (let r = 0; r < rows; r++) for (let cI = 0; cI < cols; cI++) {
          const off = (r % 2) * rw / 2, x = cI * rw + off, y = r * rh;
          g.fillStyle = H.mix(B, '#ffffff', 0.05 + rnd() * 0.08);
          g.fillRect(x + 2, y + 2, rw - 4, rh * 0.22);
          g.fillStyle = '#00000022';
          g.fillRect(x + 2, y + rh - 4, rw - 4, 2);
        }
        if (kind === 'marble') {
          for (let i = 0; i < 26; i++) {
            g.strokeStyle = H.mix(B, '#8a90b0', 0.35); g.lineWidth = 0.6 + rnd();
            g.beginPath(); let x = rnd() * size, y = rnd() * size; g.moveTo(x, y);
            for (let s = 0; s < 8; s++) { x += (rnd() - .5) * 30; y += (rnd() - .5) * 30; g.lineTo(x, y); }
            g.stroke();
          }
        }
        break;
      }
      case 'wood': {
        for (let y = 0; y < size; y += 3) {
          g.fillStyle = H.mix(B, y % 12 < 6 ? '#ffffff' : '#2a1608', 0.05 + rnd() * 0.07);
          g.fillRect(0, y, size, 3);
        }
        for (let i = 0; i < 7; i++) {
          const y = rnd() * size;
          g.strokeStyle = '#00000044'; g.lineWidth = 1 + rnd();
          g.beginPath(); g.moveTo(0, y);
          for (let x = 0; x <= size; x += 16) g.lineTo(x, y + Math.sin(x / 22 + i) * 3);
          g.stroke();
        }
        g.fillStyle = H.shade(B, -60); g.fillRect(0, 0, size, 3); g.fillRect(0, size - 3, size, 3);
        break;
      }
      case 'metal': {
        for (let y = 0; y < size; y += 4) { g.fillStyle = y % 8 ? '#ffffff0d' : '#00000018'; g.fillRect(0, y, size, 4); }
        g.strokeStyle = H.shade(B, -50); g.lineWidth = 3;
        g.strokeRect(2, 2, size - 4, size - 4);
        for (let i = 0; i < 4; i++) {
          const x = 10 + i * (size - 20) / 3;
          [10, size - 10].forEach(y => { circ(g, x, y, 3.4, H.shade(B, 40), H.shade(B, -60), 1); });
        }
        g.fillStyle = '#ffffff10'; g.fillRect(6, 6, size - 12, 8);
        break;
      }
      case 'sand': {
        for (let i = 0; i < 2600; i++) { const x = rnd() * size, y = rnd() * size; g.fillStyle = rnd() > .5 ? '#ffffff22' : '#00000018'; g.fillRect(x, y, 1.4, 1.4); }
        for (let i = 0; i < 12; i++) {
          g.strokeStyle = '#00000012'; g.lineWidth = 2 + rnd() * 3;
          g.beginPath(); const y0 = rnd() * size; g.moveTo(0, y0);
          for (let x = 0; x <= size; x += 12) g.lineTo(x, y0 + Math.sin(x / 34 + i) * 5); g.stroke();
        }
        break;
      }
      case 'snow': {
        for (let i = 0; i < 1200; i++) { const x = rnd() * size, y = rnd() * size; g.fillStyle = rnd() > .6 ? '#ffffff' : '#cfe4f8'; g.fillRect(x, y, 1.6, 1.6); }
        for (let i = 0; i < 8; i++) { g.strokeStyle = '#9fc0e044'; g.lineWidth = 6; g.beginPath(); const y0 = rnd() * size; g.moveTo(0, y0); g.bezierCurveTo(size * .3, y0 - 12, size * .6, y0 + 12, size, y0); g.stroke(); }
        break;
      }
      case 'ice': case 'glass': {
        g.fillStyle = kind === 'ice' ? '#bfeeff' : '#d8f0ff'; g.fillRect(0, 0, size, size);
        for (let i = 0; i < 20; i++) {
          g.strokeStyle = kind === 'ice' ? '#ffffffaa' : '#ffffff66'; g.lineWidth = 1 + rnd() * 2;
          g.beginPath(); let x = rnd() * size, y = rnd() * size; g.moveTo(x, y);
          for (let s = 0; s < 4; s++) { x += (rnd() - .5) * 60; y += (rnd() - .5) * 60; g.lineTo(x, y); }
          g.stroke();
        }
        g.fillStyle = '#ffffff30'; g.fillRect(0, 0, size * .4, size * .25);
        g.strokeStyle = '#ffffff55'; g.lineWidth = 4; g.strokeRect(2, 2, size - 4, size - 4);
        break;
      }
      case 'lava': {
        for (let i = 0; i < 90; i++) {
          const x = rnd() * size, y = rnd() * size, r = 4 + rnd() * 20;
          const grd = g.createRadialGradient(x, y, 0, x, y, r);
          grd.addColorStop(0, rnd() > .5 ? '#fff0a0' : '#ff8a1e'); grd.addColorStop(1, '#8c1a0000');
          g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, H.TAU); g.fill();
        }
        g.fillStyle = '#2a0800'; for (let i = 0; i < 40; i++) { const x = rnd() * size, y = rnd() * size; g.fillRect(x, y, 3 + rnd() * 8, 2 + rnd() * 4); }
        break;
      }
      case 'tech': {
        g.fillStyle = '#0a0f1c'; g.fillRect(0, 0, size, size);
        g.strokeStyle = '#00e5ff33'; g.lineWidth = 1;
        for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, size); g.stroke(); g.beginPath(); g.moveTo(0, i * cell); g.lineTo(size, i * cell); g.stroke(); }
        for (let i = 0; i < 26; i++) {
          const x = ((rnd() * 8) | 0) * cell, y = ((rnd() * 8) | 0) * cell;
          g.fillStyle = rnd() > .6 ? '#00e5ff' : '#7c5cff'; g.fillRect(x + cell * .3, y + cell * .3, cell * .4, cell * .4);
        }
        g.strokeStyle = '#ff3d8155'; g.lineWidth = 2;
        for (let i = 0; i < 6; i++) { const x = ((rnd() * 8) | 0) * cell, y = ((rnd() * 8) | 0) * cell; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cell * (rnd() > .5 ? 2 : 0), y + cell * (rnd() > .5 ? 0 : 2)); g.stroke(); }
        break;
      }
      case 'rock': {
        for (let i = 0; i < 40; i++) {
          const x = rnd() * size, y = rnd() * size, r = 6 + rnd() * 22;
          g.fillStyle = H.mix(B, rnd() > .5 ? '#ffffff' : '#000000', 0.08);
          g.beginPath();
          for (let a = 0; a < 7; a++) { const ang = a / 7 * H.TAU, rad = r * (0.7 + rnd() * 0.5); g[a ? 'lineTo' : 'moveTo'](x + Math.cos(ang) * rad, y + Math.sin(ang) * rad); }
          g.closePath(); g.fill();
        }
        break;
      }
      case 'crystal': {
        g.fillStyle = '#1a0a3a'; g.fillRect(0, 0, size, size);
        for (let i = 0; i < 30; i++) {
          const x = rnd() * size, y = rnd() * size, w = 3 + rnd() * 12, h = 10 + rnd() * 34;
          const grd = g.createLinearGradient(x, y, x, y + h);
          grd.addColorStop(0, '#ffffff'); grd.addColorStop(.5, base); grd.addColorStop(1, '#2a0a5a');
          g.fillStyle = grd; tri(g, [[x, y], [x + w / 2, y + h], [x - w / 2, y + h]], null); g.fill();
        }
        break;
      }
      case 'gold': {
        for (let i = 0; i < 500; i++) { const x = rnd() * size, y = rnd() * size; g.fillStyle = rnd() > .5 ? '#fff3b0' : '#c9971a'; g.fillRect(x, y, 2, 2); }
        g.fillStyle = '#fff8d0'; g.fillRect(0, 0, size, 4);
        break;
      }
      case 'obsidian': {
        g.fillStyle = '#151020'; g.fillRect(0, 0, size, size);
        for (let i = 0; i < 26; i++) {
          const x = rnd() * size, y = rnd() * size, r = 8 + rnd() * 26;
          const grd = g.createRadialGradient(x, y, 0, x, y, r);
          grd.addColorStop(0, 'rgba(120,90,200,0.34)'); grd.addColorStop(1, 'rgba(10,6,20,0)');
          g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, H.TAU); g.fill();
        }
        g.strokeStyle = '#6a4ab888'; g.lineWidth = 1;
        for (let i = 0; i < 14; i++) {
          const x = rnd() * size, y = rnd() * size;
          g.beginPath(); g.moveTo(x, y);
          for (let s = 0; s < 3; s++) { x += (rnd() - .5) * 40; y += (rnd() - .5) * 40; g.lineTo(x, y); }
          g.stroke();
        }
        break;
      }
      case 'brickred': {
        const rows = 6, cols = 3, rh = size / rows, rw = size / cols;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * rw / 2;
          for (let cI = -1; cI <= cols; cI++) {
            const x = cI * rw + off, y = r * rh;
            g.fillStyle = H.mix(B, rnd() > .5 ? '#ffffff' : '#000000', 0.04 + rnd() * 0.12);
            g.fillRect(x + 1.5, y + 1.5, rw - 3, rh - 3);
            g.fillStyle = '#00000030'; g.fillRect(x + 1.5, y + rh - 5, rw - 3, 3);
          }
        }
        g.fillStyle = '#d8c8b4'; g.fillRect(0, 0, size, Math.max(1.5, rh * .12));
        for (let r = 1; r < rows; r++) g.fillRect(0, r * rh, size, Math.max(1.5, rh * .1));
        break;
      }
      case 'straw': {
        for (let i = 0; i < 1400; i++) {
          const x = rnd() * size, y = rnd() * size, l = 4 + rnd() * 10, a = (rnd() - .5) * 1.1;
          g.strokeStyle = H.mix(B, rnd() > .5 ? '#fff0a0' : '#8a6420', 0.1 + rnd() * 0.3);
          g.lineWidth = 1 + rnd();
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
        }
        g.fillStyle = '#00000022'; g.fillRect(0, size * .45, size, 3);
        break;
      }
      case 'moss': {
        for (let i = 0; i < 900; i++) {
          const x = rnd() * size, y = rnd() * size, r = 1.5 + rnd() * 4.5;
          g.fillStyle = H.mix(B, rnd() > .5 ? '#9fd06a' : '#1e3a14', 0.1 + rnd() * 0.4);
          g.beginPath(); g.arc(x, y, r, 0, H.TAU); g.fill();
        }
        for (let i = 0; i < 60; i++) {
          const x = rnd() * size, y = rnd() * size;
          g.strokeStyle = '#c8e09055'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 6, y - 3 - rnd() * 5); g.stroke();
        }
        break;
      }
      case 'coral': {
        g.fillStyle = H.shade(B, -50); g.fillRect(0, 0, size, size);
        for (let i = 0; i < 60; i++) {
          const x = rnd() * size, y = rnd() * size, h = 8 + rnd() * 30, w = 4 + rnd() * 10;
          g.fillStyle = H.mix(B, rnd() > .5 ? '#ffffff' : '#8a3a5a', 0.1 + rnd() * 0.3);
          rr(g, x, y, w, h, w * .4, g.fillStyle);
          g.fillStyle = H.shade(B, -30); g.beginPath(); g.arc(x + w * .5, y + h, w * .55, 0, Math.PI); g.fill();
        }
        for (let i = 0; i < 40; i++) {
          const x = rnd() * size, y = rnd() * size;
          g.fillStyle = '#ffffff33'; g.beginPath(); g.arc(x, y, 1.6 + rnd() * 2.4, 0, H.TAU); g.fill();
        }
        break;
      }
      case 'copper': {
        for (let y = 0; y < size; y += 6) {
          for (let x = 0; x < size; x += 6) {
            g.fillStyle = H.mix(B, rnd() > .5 ? '#f0a060' : '#6a3018', 0.06 + rnd() * 0.18);
            g.fillRect(x, y, 6, 6);
          }
        }
        for (let i = 0; i < 40; i++) {
          const x = rnd() * size, y = rnd() * size;
          g.fillStyle = '#3fa07a55'; g.beginPath(); g.arc(x, y, 2 + rnd() * 5, 0, H.TAU); g.fill();
        }
        break;
      }
      case 'neon': {
        g.fillStyle = '#0a0a14'; g.fillRect(0, 0, size, size);
        g.strokeStyle = base; g.lineWidth = 3;
        g.strokeRect(4, 4, size - 8, size - 8);
        for (let i = 0; i < 5; i++) {
          const x = 12 + i * (size - 30) / 4;
          g.strokeStyle = i % 2 ? '#ffffffaa' : base; g.lineWidth = 2;
          g.beginPath(); g.moveTo(x, size * .25); g.lineTo(x, size * .75); g.stroke();
        }
        g.fillStyle = '#ffffff22'; g.fillRect(0, 0, size, size * .18);
        break;
      }
      case 'tile': {
        const rows = 5, cols = 4, rh = size / rows, rw = size / cols;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * rw / 2;
          for (let cI = -1; cI <= cols; cI++) {
            const x = cI * rw + off, y = r * rh;
            g.fillStyle = H.mix(B, rnd() > .5 ? '#e08a68' : '#6a2a1a', 0.06 + rnd() * 0.2);
            rr(g, x + 1, y + 1, rw - 2, rh - 2, 3, g.fillStyle);
            g.fillStyle = '#00000026'; g.fillRect(x + 1, y + rh - 4, rw - 2, 3);
          }
        }
        break;
      }
      default: break;
    }
    /* viñeteado sutil */
    const vg = g.createRadialGradient(size / 2, size / 2, size * .2, size / 2, size / 2, size * .75);
    vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#00000033');
    g.fillStyle = vg; g.fillRect(0, 0, size, size);

    const tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.NearestFilter; tex.minFilter = T.NearestMipmapLinearFilter;
    tex.generateMipmaps = true;
    if ('colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    cache.tex[key] = tex;
    Art._canvases = Art._canvases || {}; Art._canvases[key] = c;
    return tex;
  }
  Art.tex = makeTex;
  /* Textura de detalle neutra para superficies que llevan el color por
     vértice (el terreno): si el mapa ya trae el color del tema, al
     multiplicarlo por el color del vértice el suelo queda casi negro. */
  Art.detailTex = (kind, seed, size) => {
    const k = (kind === 'tech' || kind === 'crystal' || kind === 'lava' || kind === 'gold') ? 'rock' : (kind || 'grass');
    return makeTex(k, '#ffffff', '#dcdcdc', seed, size);
  };
  Art.texCanvas = (kind, base, base2, seed, size) => { makeTex(kind, base, base2, seed, size); return Art._canvases[kind + '|' + base + '|' + base2 + '|' + seed + '|' + (size || 128)]; };

  /* materiales con cache */
  Art.mat = (kind, color, opts) => {
    const key = kind + color + JSON.stringify(opts || {});
    if (cache.mat[key]) return cache.mat[key];
    const o = opts || {};
    const m = new T.MeshStandardMaterial({
      map: o.noTex ? null : makeTex(o.tex || kind, color, o.color2 || H.shade(color, -30), o.seed || 3, o.size || 128),
      color: o.noTex ? new T.Color(color) : 0xffffff,
      roughness: o.rough === undefined ? 0.85 : o.rough,
      metalness: o.metal === undefined ? 0.05 : o.metal,
      emissive: new T.Color(o.emissive || '#000000'),
      emissiveIntensity: o.emissiveInt === undefined ? 1 : o.emissiveInt,
      transparent: !!o.transparent, opacity: o.opacity === undefined ? 1 : o.opacity,
      flatShading: !!o.flat, side: o.side || T.FrontSide
    });
    cache.mat[key] = m; return m;
  };

  /* ===================================================================
     BILLBOARDS (personajes con estilo)
     =================================================================== */
  function billCanvas(def, kind, size) {
    size = size || 128;
    const c = H.canvas(size, size), g = H.ctx2d(c);
    const S = size / 128;
    const col = def.color || '#ff5a5a', acc = def.accent || H.shade(col, 60);
    const dark = H.shade(col, -60);
    g.save(); g.scale(S, S);
    g.lineJoin = 'round'; g.lineCap = 'round';
    const OL = '#0b0d14';

    function outline(fn, w) { g.lineWidth = w || 5; g.strokeStyle = OL; fn(); g.fillStyle = col; fn(); }

    if (kind === 'hero' || kind === 'player') {
      const sk = '#f4c39a';
      /* piernas */
      g.fillStyle = dark; rr(g, 46, 92, 14, 30, 5, H.shade(col, -70)); rr(g, 68, 92, 14, 30, 5, H.shade(col, -70));
      g.fillStyle = '#2a2a34'; rr(g, 44, 116, 18, 10, 4, '#2a2a34'); rr(g, 66, 116, 18, 10, 4, '#2a2a34');
      /* torso */
      rr(g, 40, 56, 48, 42, 10, col, OL, 5);
      g.fillStyle = acc; rr(g, 56, 58, 16, 38, 5, acc);
      /* brazos */
      rr(g, 26, 60, 13, 34, 6, col, OL, 4); rr(g, 89, 60, 13, 34, 6, col, OL, 4);
      circ(g, 32, 96, 7, sk, OL, 3); circ(g, 95, 96, 7, sk, OL, 3);
      /* cabeza */
      circ(g, 64, 34, 22, sk, OL, 5);
      /* pelo/casco */
      g.beginPath(); g.arc(64, 32, 22, Math.PI * 1.02, Math.PI * 1.98); g.closePath();
      g.fillStyle = def.hair || H.shade(acc, -40); g.fill(); g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      /* ojos */
      circ(g, 56, 36, 3.6, '#fff'); circ(g, 72, 36, 3.6, '#fff');
      circ(g, 57, 37, 1.9, '#101820'); circ(g, 73, 37, 1.9, '#101820');
      g.strokeStyle = '#a05a3a'; g.lineWidth = 2; g.beginPath(); g.arc(64, 43, 6, .2, Math.PI - .2); g.stroke();
    } else if (kind === 'slime') {
      g.beginPath(); g.moveTo(20, 112); g.quadraticCurveTo(18, 44, 64, 40); g.quadraticCurveTo(110, 44, 108, 112);
      g.closePath(); g.fillStyle = col; g.globalAlpha = .92; g.fill(); g.globalAlpha = 1; g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      circ(g, 48, 74, 9, '#fff', OL, 3); circ(g, 80, 74, 9, '#fff', OL, 3);
      circ(g, 50, 76, 4.4, '#101820'); circ(g, 82, 76, 4.4, '#101820');
      g.fillStyle = '#ffffff55'; ell(g, 44, 56, 14, 7, '#ffffff66');
      g.strokeStyle = OL; g.lineWidth = 3; g.beginPath(); g.arc(64, 90, 9, .2, Math.PI - .2); g.stroke();
    } else if (kind === 'imp' || kind === 'demon' || kind === 'demonio') {
      /* alas */
      g.fillStyle = dark; tri(g, [[36, 60], [4, 40], [22, 92]], dark, OL); tri(g, [[92, 60], [124, 40], [106, 92]], dark, OL);
      rr(g, 42, 62, 44, 48, 10, col, OL, 5);
      circ(g, 64, 42, 21, col, OL, 5);
      tri(g, [[46, 26], [40, 6], [56, 22]], dark, OL); tri(g, [[82, 26], [88, 6], [72, 22]], dark, OL);
      circ(g, 55, 42, 5.5, '#ffe066', OL, 2); circ(g, 73, 42, 5.5, '#ffe066', OL, 2);
      circ(g, 55, 42, 2.4, '#3a0000'); circ(g, 73, 42, 2.4, '#3a0000');
      g.fillStyle = '#fff'; tri(g, [[54, 54], [60, 54], [57, 62]], '#fff'); tri(g, [[68, 54], [74, 54], [71, 62]], '#fff');
      rr(g, 30, 68, 12, 32, 5, col, OL, 4); rr(g, 86, 68, 12, 32, 5, col, OL, 4);
      rr(g, 46, 108, 14, 16, 4, dark, OL, 4); rr(g, 68, 108, 14, 16, 4, dark, OL, 4);
    } else if (kind === 'zombie') {
      rr(g, 44, 62, 40, 46, 8, '#6a7a4a', OL, 5);
      circ(g, 64, 38, 21, col, OL, 5);
      circ(g, 55, 38, 5, '#ffe0a0', OL, 2); circ(g, 74, 38, 5, '#ffe0a0', OL, 2);
      circ(g, 55, 38, 2.2, '#300'); circ(g, 74, 38, 2.2, '#300');
      g.strokeStyle = '#3a2a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(52, 52); g.lineTo(76, 50); g.stroke();
      g.fillStyle = '#8a2a2a'; g.fillRect(58, 22, 4, 12);
      rr(g, 26, 66, 18, 12, 5, col, OL, 4); rr(g, 84, 66, 18, 12, 5, col, OL, 4);
      rr(g, 46, 106, 14, 18, 4, '#4a5a34', OL, 4); rr(g, 68, 106, 14, 18, 4, '#4a5a34', OL, 4);
    } else if (kind === 'robot') {
      rr(g, 40, 58, 48, 52, 8, col, OL, 5);
      g.fillStyle = acc; rr(g, 50, 68, 28, 16, 4, acc, OL, 3);
      rr(g, 44, 26, 40, 30, 7, col, OL, 5);
      circ(g, 56, 41, 6, '#00e5ff', OL, 3); circ(g, 72, 41, 6, '#00e5ff', OL, 3);
      g.strokeStyle = OL; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 26); g.lineTo(64, 12); g.stroke();
      circ(g, 64, 9, 5, '#ff3d81', OL, 3);
      rr(g, 24, 62, 14, 34, 5, H.shade(col, -30), OL, 4); rr(g, 90, 62, 14, 34, 5, H.shade(col, -30), OL, 4);
      rr(g, 44, 110, 16, 14, 3, H.shade(col, -40), OL, 4); rr(g, 68, 110, 16, 14, 3, H.shade(col, -40), OL, 4);
    } else if (kind === 'pig' || kind === 'cerdo') {
      circ(g, 64, 68, 42, col, OL, 5);
      tri(g, [[34, 34], [30, 12], [52, 28]], col, OL); tri(g, [[94, 34], [98, 12], [76, 28]], col, OL);
      circ(g, 50, 60, 8, '#fff', OL, 3); circ(g, 78, 60, 8, '#fff', OL, 3);
      circ(g, 52, 61, 3.6, '#101820'); circ(g, 80, 61, 3.6, '#101820');
      ell(g, 64, 82, 17, 12, H.shade(col, -25), 0); g.strokeStyle = OL; g.lineWidth = 3; g.stroke();
      circ(g, 58, 82, 2.8, dark); circ(g, 70, 82, 2.8, dark);
      g.strokeStyle = OL; g.lineWidth = 3; g.beginPath(); g.arc(64, 98, 10, .3, Math.PI - .3); g.stroke();
    } else if (kind === 'bird' || kind === 'pajaro') {
      circ(g, 62, 70, 38, col, OL, 5);
      tri(g, [[92, 62], [124, 46], [100, 88]], H.shade(col, -30), OL);
      circ(g, 74, 54, 13, '#fff', OL, 3); circ(g, 78, 55, 6, '#101820');
      g.strokeStyle = OL; g.lineWidth = 5; g.beginPath(); g.moveTo(60, 40); g.lineTo(52, 26); g.stroke();
      tri(g, [[92, 72], [118, 78], [92, 86]], '#ffc247', OL);
      g.strokeStyle = '#ffc247'; g.lineWidth = 5; g.beginPath(); g.moveTo(50, 104); g.lineTo(46, 120); g.moveTo(72, 104); g.lineTo(76, 120); g.stroke();
      ell(g, 48, 78, 20, 12, H.shade(col, -40), -.4);
      g.strokeStyle = OL; g.lineWidth = 3; g.stroke();
    } else if (kind === 'squirrel' || kind === 'ardilla') {
      g.beginPath(); g.moveTo(96, 100); g.bezierCurveTo(130, 92, 124, 34, 96, 40); g.bezierCurveTo(112, 56, 108, 82, 88, 90);
      g.closePath(); g.fillStyle = H.shade(col, 20); g.fill(); g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      ell(g, 62, 84, 30, 26, col, 0); g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      circ(g, 54, 46, 24, col, OL, 5);
      tri(g, [[36, 28], [32, 8], [50, 22]], col, OL); tri(g, [[72, 28], [76, 8], [58, 22]], col, OL);
      circ(g, 46, 46, 6, '#fff', OL, 2); circ(g, 64, 46, 6, '#fff', OL, 2);
      circ(g, 47, 47, 3, '#20140a'); circ(g, 65, 47, 3, '#20140a');
      circ(g, 55, 58, 4.5, '#20140a');
      ell(g, 56, 96, 16, 10, H.shade(col, 40), 0);
      g.strokeStyle = OL; g.lineWidth = 4; g.beginPath(); g.moveTo(44, 108); g.lineTo(40, 120); g.moveTo(74, 108); g.lineTo(78, 120); g.stroke();
    } else if (kind === 'ghost' || kind === 'fantasma') {
      g.beginPath(); g.moveTo(24, 116); g.lineTo(24, 56); g.arc(64, 56, 40, Math.PI, 0); g.lineTo(104, 116);
      for (let i = 0; i < 4; i++) g.quadraticCurveTo(96 - i * 20, i % 2 ? 104 : 124, 84 - i * 20, 116);
      g.closePath(); g.fillStyle = col; g.globalAlpha = .9; g.fill(); g.globalAlpha = 1; g.lineWidth = 4; g.strokeStyle = OL; g.stroke();
      ell(g, 50, 60, 8, 11, '#101820'); ell(g, 78, 60, 8, 11, '#101820');
      ell(g, 64, 86, 9, 12, '#101820');
    } else if (kind === 'bat' || kind === 'murcielago') {
      g.fillStyle = col;
      g.beginPath(); g.moveTo(64, 56); g.quadraticCurveTo(20, 30, 6, 66); g.quadraticCurveTo(30, 62, 40, 88); g.quadraticCurveTo(52, 68, 64, 76);
      g.quadraticCurveTo(76, 68, 88, 88); g.quadraticCurveTo(98, 62, 122, 66); g.quadraticCurveTo(108, 30, 64, 56); g.closePath();
      g.fill(); g.lineWidth = 4; g.strokeStyle = OL; g.stroke();
      ell(g, 64, 66, 15, 18, H.shade(col, 25), 0); g.strokeStyle = OL; g.lineWidth = 4; g.stroke();
      tri(g, [[54, 50], [50, 34], [62, 46]], col, OL); tri(g, [[74, 50], [78, 34], [66, 46]], col, OL);
      circ(g, 58, 64, 3.6, '#ff3d81'); circ(g, 70, 64, 3.6, '#ff3d81');
    } else if (kind === 'dragon') {
      tri(g, [[40, 60], [2, 26], [22, 92]], dark, OL); tri(g, [[88, 60], [126, 26], [106, 92]], dark, OL);
      ell(g, 64, 78, 30, 28, col, 0); g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      ell(g, 64, 88, 18, 14, H.shade(col, 45), 0);
      circ(g, 64, 42, 20, col, OL, 5);
      tri(g, [[50, 26], [44, 8], [58, 22]], '#fff0c0', OL); tri(g, [[78, 26], [84, 8], [70, 22]], '#fff0c0', OL);
      circ(g, 56, 42, 5.6, '#ffe066', OL, 2); circ(g, 72, 42, 5.6, '#ffe066', OL, 2);
      circ(g, 56, 42, 2.4, '#3a1a00'); circ(g, 72, 42, 2.4, '#3a1a00');
      g.fillStyle = '#fff'; tri(g, [[56, 54], [62, 54], [59, 62]], '#fff'); tri(g, [[66, 54], [72, 54], [69, 62]], '#fff');
    } else if (kind === 'soldier' || kind === 'soldado') {
      rr(g, 42, 60, 44, 48, 8, col, OL, 5);
      circ(g, 64, 38, 20, '#e8c39a', OL, 5);
      g.beginPath(); g.arc(64, 34, 21, Math.PI, 0); g.closePath(); g.fillStyle = H.shade(col, -20); g.fill(); g.lineWidth = 4; g.strokeStyle = OL; g.stroke();
      circ(g, 56, 40, 3.6, '#101820'); circ(g, 72, 40, 3.6, '#101820');
      rr(g, 26, 64, 14, 34, 5, H.shade(col, -20), OL, 4); rr(g, 88, 64, 14, 34, 5, H.shade(col, -20), OL, 4);
      g.fillStyle = '#222'; rr(g, 92, 74, 30, 7, 2, '#222', OL, 2);
      rr(g, 46, 106, 14, 18, 4, H.shade(col, -40), OL, 4); rr(g, 68, 106, 14, 18, 4, H.shade(col, -40), OL, 4);
    } else if (kind === 'spider' || kind === 'arana') {
      g.strokeStyle = OL; g.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        const y = 56 + i * 14;
        g.beginPath(); g.moveTo(50, y); g.quadraticCurveTo(16, y - 14, 10, y + 16); g.stroke();
        g.beginPath(); g.moveTo(78, y); g.quadraticCurveTo(112, y - 14, 118, y + 16); g.stroke();
      }
      ell(g, 64, 74, 26, 22, col, 0); g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      circ(g, 64, 52, 15, H.shade(col, 20), OL, 4);
      for (let i = 0; i < 4; i++) circ(g, 56 + (i % 2) * 16, 46 + ((i / 2) | 0) * 8, 3, '#ff3d81');
    } else if (kind === 'wolf' || kind === 'lobo') {
      ell(g, 64, 84, 40, 24, col, 0); g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      circ(g, 36, 60, 20, col, OL, 5);
      tri(g, [[24, 46], [18, 26], [36, 40]], col, OL); tri(g, [[48, 46], [54, 26], [38, 40]], col, OL);
      circ(g, 30, 58, 4, '#ffe066', OL, 2); circ(g, 44, 58, 4, '#ffe066', OL, 2);
      ell(g, 22, 68, 8, 6, H.shade(col, -30), 0); g.strokeStyle = OL; g.lineWidth = 3; g.stroke();
      g.strokeStyle = OL; g.lineWidth = 6;
      [[46, 104], [60, 106], [76, 106], [90, 104]].forEach(p => { g.beginPath(); g.moveTo(p[0], 96); g.lineTo(p[0], p[1] + 12); g.stroke(); });
      g.beginPath(); g.moveTo(102, 78); g.quadraticCurveTo(124, 66, 118, 92); g.lineWidth = 9; g.strokeStyle = col; g.stroke();
    } else if (kind === 'boss' || kind === 'jefe') {
      g.fillStyle = '#00000044'; circ(g, 64, 70, 56, '#00000033');
      tri(g, [[30, 56], [0, 20], [22, 96]], dark, OL); tri(g, [[98, 56], [128, 20], [106, 96]], dark, OL);
      rr(g, 34, 48, 60, 66, 12, col, OL, 6);
      circ(g, 64, 34, 22, H.shade(col, 20), OL, 6);
      star(g, 64, 12, 16, 7, 5, '#ffc247', OL);
      circ(g, 55, 34, 6, '#ff3d81', OL, 2); circ(g, 73, 34, 6, '#ff3d81', OL, 2);
      circ(g, 55, 34, 2.6, '#200'); circ(g, 73, 34, 2.6, '#200');
      g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) tri(g, [[46 + i * 8, 46], [50 + i * 8, 46], [48 + i * 8, 56]], '#fff');
    } else if (kind === 'astronaut') {
      rr(g, 42, 62, 44, 46, 10, '#e8eef6', OL, 5);
      g.fillStyle = acc; rr(g, 54, 68, 20, 34, 5, acc);
      rr(g, 26, 64, 13, 30, 6, '#d8e0ea', OL, 4); rr(g, 89, 64, 13, 30, 6, '#d8e0ea', OL, 4);
      rr(g, 44, 108, 16, 16, 4, '#c8d0dc', OL, 4); rr(g, 68, 108, 16, 16, 4, '#c8d0dc', OL, 4);
      /* mochila */
      rr(g, 30, 70, 14, 30, 5, '#c8d0dc', OL, 4);
      /* casco */
      circ(g, 64, 38, 24, '#e8eef6', OL, 5);
      g.fillStyle = '#1a2a3a'; g.beginPath(); g.ellipse(64, 40, 17, 13, 0, 0, H.TAU); g.fill();
      g.fillStyle = '#7fd8ff88'; g.beginPath(); g.ellipse(59, 36, 7, 4, -.4, 0, H.TAU); g.fill();
      circ(g, 55, 41, 3.2, '#fff'); circ(g, 73, 41, 3.2, '#fff');
      circ(g, 56, 42, 1.7, '#101820'); circ(g, 74, 42, 1.7, '#101820');
    } else if (kind === 'pirate') {
      rr(g, 42, 64, 44, 44, 9, col, OL, 5);
      g.fillStyle = '#f0e0c8'; rr(g, 40, 78, 48, 14, 4, '#f0e0c8');
      rr(g, 26, 66, 13, 30, 6, col, OL, 4); rr(g, 89, 66, 13, 30, 6, col, OL, 4);
      rr(g, 44, 108, 16, 16, 4, '#2a2a34', OL, 4); rr(g, 68, 108, 16, 16, 4, '#2a2a34', OL, 4);
      circ(g, 64, 38, 21, '#f4c39a', OL, 5);
      /* sombrero de pirata */
      g.beginPath(); g.ellipse(64, 24, 30, 9, 0, 0, H.TAU); g.fillStyle = '#2a2a34'; g.fill(); g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      g.beginPath(); g.moveTo(44, 22); g.quadraticCurveTo(64, -4, 84, 22); g.closePath(); g.fillStyle = '#2a2a34'; g.fill(); g.stroke();
      circ(g, 56, 38, 3.4, '#fff'); circ(g, 74, 38, 3.4, '#fff');
      circ(g, 57, 39, 1.8, '#101820'); circ(g, 75, 39, 1.8, '#101820');
      /* parche */
      g.fillStyle = '#2a2a34'; g.beginPath(); g.ellipse(74, 38, 7, 5, 0, 0, H.TAU); g.fill();
      g.strokeStyle = '#2a2a34'; g.lineWidth = 3; g.beginPath(); g.moveTo(56, 38); g.lineTo(90, 34); g.stroke();
    } else if (kind === 'ninja') {
      rr(g, 44, 62, 40, 46, 9, col, OL, 5);
      g.fillStyle = acc; rr(g, 48, 72, 32, 12, 4, acc);
      rr(g, 26, 64, 13, 30, 6, H.shade(col, -25), OL, 4); rr(g, 89, 64, 13, 30, 6, H.shade(col, -25), OL, 4);
      rr(g, 44, 108, 16, 16, 4, '#1a1a24', OL, 4); rr(g, 68, 108, 16, 16, 4, '#1a1a24', OL, 4);
      /* capucha y antifaz */
      circ(g, 64, 38, 22, col, OL, 5);
      g.fillStyle = H.shade(col, -45); rr(g, 46, 34, 36, 15, 5, H.shade(col, -45), OL, 3);
      circ(g, 56, 39, 3.4, '#ffe066'); circ(g, 72, 39, 3.4, '#ffe066');
      circ(g, 57, 39, 1.7, '#101820'); circ(g, 73, 39, 1.7, '#101820');
      /* faja */
      g.fillStyle = acc; rr(g, 42, 88, 44, 9, 4, acc);
      /* espada al hombro */
      g.strokeStyle = '#c8d0dc'; g.lineWidth = 5; g.beginPath(); g.moveTo(100, 46); g.lineTo(74, 100); g.stroke();
      g.strokeStyle = OL; g.lineWidth = 2; g.beginPath(); g.moveTo(100, 46); g.lineTo(74, 100); g.stroke();
    } else if (kind === 'druid') {
      rr(g, 42, 64, 44, 44, 9, col, OL, 5);
      g.fillStyle = H.shade(col, -20); rr(g, 48, 72, 32, 30, 4, H.shade(col, -20));
      rr(g, 26, 66, 13, 30, 6, col, OL, 4); rr(g, 89, 66, 13, 30, 6, col, OL, 4);
      rr(g, 44, 108, 16, 16, 4, '#5a4a30', OL, 4); rr(g, 68, 108, 16, 16, 4, '#5a4a30', OL, 4);
      circ(g, 64, 38, 21, '#f4c39a', OL, 5);
      /* barba y capucha */
      g.fillStyle = '#e8e0d0'; g.beginPath(); g.ellipse(64, 52, 13, 12, 0, 0, H.TAU); g.fill(); g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      g.beginPath(); g.arc(64, 34, 24, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fillStyle = H.shade(col, -25); g.fill(); g.stroke();
      circ(g, 56, 38, 3.4, '#fff'); circ(g, 72, 38, 3.4, '#fff');
      circ(g, 57, 39, 1.8, '#101820'); circ(g, 73, 39, 1.8, '#101820');
      /* cayado con hojas */
      g.strokeStyle = '#6a4a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(106, 106); g.lineTo(102, 44); g.stroke();
      g.strokeStyle = OL; g.lineWidth = 2; g.beginPath(); g.moveTo(106, 106); g.lineTo(102, 44); g.stroke();
      circ(g, 102, 40, 9, acc, OL, 3);
    } else if (kind === 'fairy') {
      /* alas */
      g.fillStyle = '#ffffffaa'; ell(g, 26, 58, 18, 24, '#ffffffaa', -.4); ell(g, 102, 58, 18, 24, '#ffffffaa', .4);
      rr(g, 48, 66, 32, 34, 8, col, OL, 5);
      g.fillStyle = acc; rr(g, 54, 72, 20, 20, 5, acc);
      rr(g, 50, 100, 12, 14, 4, col, OL, 4); rr(g, 66, 100, 12, 14, 4, col, OL, 4);
      circ(g, 64, 40, 19, '#f4c39a', OL, 5);
      /* pelo rubio */
      g.beginPath(); g.arc(64, 38, 21, Math.PI * 1.0, Math.PI * 2.0); g.closePath(); g.fillStyle = '#ffe066'; g.fill(); g.stroke();
      circ(g, 56, 41, 3.2, '#fff'); circ(g, 72, 41, 3.2, '#fff');
      circ(g, 57, 42, 1.7, '#101820'); circ(g, 73, 42, 1.7, '#101820');
      /* varita */
      g.strokeStyle = '#c8a86a'; g.lineWidth = 4; g.beginPath(); g.moveTo(104, 100); g.lineTo(108, 52); g.stroke();
      star(g, 108, 46, 8, 4, 5, '#ffe066', OL);
    } else if (kind === 'witch') {
      rr(g, 42, 64, 44, 44, 9, col, OL, 5);
      g.fillStyle = H.shade(col, -25); rr(g, 50, 76, 28, 26, 4, H.shade(col, -25));
      rr(g, 26, 66, 13, 30, 6, col, OL, 4); rr(g, 89, 66, 13, 30, 6, col, OL, 4);
      rr(g, 44, 108, 16, 16, 4, '#2a2030', OL, 4); rr(g, 68, 108, 16, 16, 4, '#2a2030', OL, 4);
      circ(g, 64, 38, 20, '#f4c39a', OL, 5);
      /* sombrero de bruja */
      g.beginPath(); g.moveTo(44, 26); g.quadraticCurveTo(50, -6, 64, -6); g.quadraticCurveTo(78, -6, 84, 26); g.closePath();
      g.fillStyle = H.shade(col, -35); g.fill(); g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      g.beginPath(); g.ellipse(64, 27, 28, 8, 0, 0, H.TAU); g.fillStyle = H.shade(col, -35); g.fill(); g.stroke();
      circ(g, 56, 40, 3.4, '#fff'); circ(g, 72, 40, 3.4, '#fff');
      circ(g, 57, 41, 1.8, '#101820'); circ(g, 73, 41, 1.8, '#101820');
      /* varita con calavera */
      g.strokeStyle = '#5a4a30'; g.lineWidth = 4; g.beginPath(); g.moveTo(106, 108); g.lineTo(104, 46); g.stroke();
      circ(g, 104, 40, 8, '#e8e8f0', OL, 3); circ(g, 101, 40, 1.8, '#2a2a34'); circ(g, 107, 40, 1.8, '#2a2a34');
    } else if (kind === 'serpent') {
      /* cuerpo en espiral */
      g.strokeStyle = col; g.lineWidth = 13; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(30, 108); g.bezierCurveTo(96, 116, 104, 84, 60, 82);
      g.bezierCurveTo(24, 80, 28, 52, 62, 54); g.stroke();
      g.strokeStyle = OL; g.lineWidth = 2;
      g.beginPath();
      g.moveTo(30, 108); g.bezierCurveTo(96, 116, 104, 84, 60, 82);
      g.bezierCurveTo(24, 80, 28, 52, 62, 54); g.stroke();
      /* cabeza */
      circ(g, 64, 40, 20, col, OL, 5);
      g.fillStyle = acc; ell(g, 64, 34, 12, 8, acc);
      circ(g, 56, 36, 4, '#ffe066', OL, 2); circ(g, 72, 36, 4, '#ffe066', OL, 2);
      circ(g, 56, 36, 2, '#101820'); circ(g, 72, 36, 2, '#101820');
      g.strokeStyle = '#ff3d81'; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 56); g.lineTo(64, 66); g.moveTo(64, 66); g.lineTo(59, 71); g.moveTo(64, 66); g.lineTo(69, 71); g.stroke();
    } else if (kind === 'golem') {
      rr(g, 42, 66, 44, 42, 6, col, OL, 5);
      rr(g, 48, 74, 32, 12, 3, H.shade(col, -25));
      rr(g, 26, 66, 15, 34, 6, H.shade(col, -12), OL, 4); rr(g, 87, 66, 15, 34, 6, H.shade(col, -12), OL, 4);
      rr(g, 40, 108, 18, 16, 4, H.shade(col, -18), OL, 4); rr(g, 70, 108, 18, 16, 4, H.shade(col, -18), OL, 4);
      /* cabeza de piedra */
      rr(g, 48, 26, 32, 32, 6, H.shade(col, -6), OL, 5);
      g.fillStyle = acc; rr(g, 54, 36, 8, 6, 2, acc); rr(g, 66, 36, 8, 6, 2, acc);
      g.strokeStyle = OL; g.lineWidth = 3; g.beginPath(); g.moveTo(52, 54); g.lineTo(60, 50); g.moveTo(76, 54); g.lineTo(68, 50); g.stroke();
    } else if (kind === 'spectre') {
      g.fillStyle = col; g.globalAlpha = .92;
      g.beginPath();
      g.moveTo(64, 14);
      g.bezierCurveTo(96, 24, 100, 68, 88, 96);
      g.quadraticCurveTo(80, 112, 70, 102);
      g.quadraticCurveTo(62, 116, 54, 102);
      g.quadraticCurveTo(44, 112, 40, 96);
      g.bezierCurveTo(28, 68, 32, 24, 64, 14);
      g.closePath(); g.fill();
      g.globalAlpha = 1; g.lineWidth = 5; g.strokeStyle = OL; g.stroke();
      circ(g, 54, 44, 8, '#101820'); circ(g, 76, 44, 8, '#101820');
      circ(g, 54, 42, 3.4, acc); circ(g, 76, 42, 3.4, acc);
    } else if (kind === 'turret' || kind === 'torreta') {
      rr(g, 40, 76, 48, 34, 6, H.shade(col, -20), OL, 5);
      circ(g, 64, 62, 22, col, OL, 5);
      g.fillStyle = '#222'; rr(g, 60, 40, 9, 30, 3, '#222', OL, 3);
      circ(g, 64, 62, 8, '#ff3d81', OL, 3);
    } else {
      /* genérico */
      circ(g, 64, 64, 44, col, OL, 6);
      circ(g, 50, 54, 8, '#fff', OL, 3); circ(g, 78, 54, 8, '#fff', OL, 3);
      circ(g, 52, 56, 4, '#101820'); circ(g, 80, 56, 4, '#101820');
      g.strokeStyle = OL; g.lineWidth = 4; g.beginPath(); g.arc(64, 78, 14, .2, Math.PI - .2); g.stroke();
    }
    g.restore();
    return c;
  }

  const KIND_ALIAS = {
    slime: 'slime', goblin: 'imp', dragon: 'dragon', robot: 'robot', fantasma: 'ghost', zombie: 'zombie',
    demonio: 'demon', imp: 'imp', caco: 'demon', soldadoE: 'soldier', soldado: 'soldier', cerdoE: 'pig', cerdo: 'pig',
    pajaroE: 'bird', pajaro: 'bird', ardillaE: 'squirrel', ardilla: 'squirrel', murcielago: 'bat', arana: 'spider',
    lobo: 'wolf', jefe: 'boss', torreta: 'turret', bomba: 'robot', cangrejo: 'slime', calabaza: 'pig',
    heroe: 'hero', soldadoP: 'soldier', mago: 'hero', ninja: 'hero', robotP: 'robot', ardillaP: 'squirrel',
    pajaroP: 'bird', cerdoP: 'pig', gato: 'squirrel', perro: 'wolf', dragonP: 'dragon', alien: 'imp',
    caballero: 'hero', coche: 'robot', nave: 'robot', fantasmaP: 'ghost', mono: 'squirrel', bola: 'slime',
    /* personajes y enemigos añadidos */
    astronauta: 'astronaut', exploradora: 'hero', pirata: 'pirate', robotico: 'robot', nininja: 'ninja',
    druida: 'druid', hechicera: 'fairy', magoP: 'witch',
    robote: 'robot', serpiente: 'serpent', brujaE: 'witch', centinela: 'golem', fantasmaE: 'spectre', ningun: 'spectre'
  };

  Art.billboardCanvas = (def, kind, size) => {
    const k = KIND_ALIAS[kind] || kind || 'hero';
    const key = k + (def.color || '') + (def.accent || '') + (size || 128);
    if (cache.bill[key]) return cache.bill[key];
    const c = billCanvas(def || {}, k, size || 128);
    cache.bill[key] = c; return c;
  };

  Art.billboardTex = (def, kind, size) => {
    const c = Art.billboardCanvas(def, kind, size);
    const key = 'B' + (KIND_ALIAS[kind] || kind) + (def.color || '') + (size || 128);
    if (cache.tex[key]) return cache.tex[key];
    const t = new T.CanvasTexture(c);
    if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
    t.minFilter = T.LinearFilter; t.magFilter = T.LinearFilter;
    cache.tex[key] = t; return t;
  };

  Art.spriteMat = (def, kind, size) => new T.SpriteMaterial({
    map: Art.billboardTex(def, kind, size), transparent: true, alphaTest: 0.35,
    depthWrite: false, side: T.DoubleSide
  });

  /* ===================================================================
     ICONOS (HUD / menús)
     =================================================================== */
  Art.icon = (name, size, color) => {
    size = size || 64;
    const key = name + size + (color || '');
    if (cache.icon[key]) return cache.icon[key];
    const c = H.canvas(size, size), g = H.ctx2d(c);
    const s = size / 64, C = color || '#ffc247';
    g.save(); g.scale(s, s); g.lineJoin = 'round';
    const OL = '#0b0d14';
    switch (name) {
      case 'coin': case 'moneda':
        circ(g, 32, 32, 25, C, OL, 4); circ(g, 32, 32, 18, H.shade(C, -30), OL, 2);
        g.fillStyle = H.shade(C, 50); g.font = 'bold 26px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 32, 33);
        break;
      case 'heart': case 'corazon': case 'hp':
        g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(4, 38, 8, 12, 24, 12); g.bezierCurveTo(30, 12, 32, 18, 32, 20);
        g.bezierCurveTo(32, 18, 34, 12, 40, 12); g.bezierCurveTo(56, 12, 60, 38, 32, 56); g.closePath();
        g.fillStyle = C; g.fill(); g.lineWidth = 4; g.strokeStyle = OL; g.stroke();
        circ(g, 24, 24, 5, '#ffffff88');
        break;
      case 'star': case 'estrella':
        star(g, 32, 33, 27, 11, 5, C, OL); circ(g, 24, 24, 4, '#ffffff99');
        break;
      case 'acorn': case 'bellota':
        ell(g, 32, 40, 15, 18, '#c98b4a', 0); g.lineWidth = 4; g.strokeStyle = OL; g.stroke();
        g.beginPath(); g.arc(32, 28, 17, Math.PI, 0); g.closePath(); g.fillStyle = '#7a4a1e'; g.fill(); g.stroke();
        g.strokeStyle = OL; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 12); g.lineTo(32, 5); g.stroke();
        break;
      case 'ammo': case 'bala':
        rr(g, 22, 20, 20, 32, 4, '#d8b45a', OL, 4);
        g.beginPath(); g.moveTo(22, 20); g.lineTo(32, 6); g.lineTo(42, 20); g.closePath(); g.fillStyle = '#c0563a'; g.fill(); g.lineWidth = 4; g.strokeStyle = OL; g.stroke();
        break;
      case 'key': case 'llave':
        circ(g, 22, 22, 12, C, OL, 4); circ(g, 22, 22, 5, '#0b0d14');
        g.fillStyle = C; g.strokeStyle = OL; g.lineWidth = 4;
        g.beginPath(); g.rect(30, 28, 24, 8); g.fill(); g.stroke();
        g.beginPath(); g.rect(44, 34, 6, 10); g.fill(); g.stroke();
        break;
      case 'skull': case 'calavera':
        circ(g, 32, 28, 20, '#e8e8f0', OL, 4); rr(g, 22, 40, 20, 16, 5, '#e8e8f0', OL, 4);
        circ(g, 25, 27, 6, '#101820'); circ(g, 39, 27, 6, '#101820');
        tri(g, [[32, 33], [28, 41], [36, 41]], '#101820');
        break;
      case 'gem': case 'gema':
        g.beginPath(); g.moveTo(32, 6); g.lineTo(54, 26); g.lineTo(32, 58); g.lineTo(10, 26); g.closePath();
        g.fillStyle = C; g.fill(); g.lineWidth = 4; g.strokeStyle = OL; g.stroke();
        g.beginPath(); g.moveTo(10, 26); g.lineTo(54, 26); g.moveTo(32, 6); g.lineTo(24, 26); g.lineTo(32, 58); g.lineTo(40, 26); g.closePath();
        g.strokeStyle = '#ffffff77'; g.lineWidth = 2; g.stroke();
        break;
      case 'bomb': case 'bomba':
        circ(g, 30, 38, 20, '#222', OL, 4);
        g.strokeStyle = '#a08050'; g.lineWidth = 4; g.beginPath(); g.moveTo(42, 24); g.quadraticCurveTo(54, 14, 50, 6); g.stroke();
        star(g, 52, 6, 8, 3, 5, '#ffc247');
        break;
      case 'shield': case 'escudo':
        g.beginPath(); g.moveTo(32, 6); g.lineTo(54, 16); g.lineTo(50, 42); g.quadraticCurveTo(46, 56, 32, 60);
        g.quadraticCurveTo(18, 56, 14, 42); g.lineTo(10, 16); g.closePath();
        g.fillStyle = C; g.fill(); g.lineWidth = 4; g.strokeStyle = OL; g.stroke();
        break;
      case 'clock': case 'timer':
        circ(g, 32, 34, 24, '#e8eefc', OL, 4);
        g.strokeStyle = OL; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 34); g.lineTo(32, 18); g.moveTo(32, 34); g.lineTo(44, 38); g.stroke();
        break;
      case 'trophy': case 'copa':
        g.fillStyle = C; g.strokeStyle = OL; g.lineWidth = 4;
        g.beginPath(); g.moveTo(18, 10); g.lineTo(46, 10); g.lineTo(42, 30); g.quadraticCurveTo(32, 42, 22, 30); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.rect(28, 40, 8, 12); g.fill(); g.stroke();
        g.beginPath(); g.rect(20, 52, 24, 6); g.fill(); g.stroke();
        break;
      case 'target': case 'objetivo':
        circ(g, 32, 32, 26, '#fff', OL, 4); circ(g, 32, 32, 18, '#ff3d81', OL, 3);
        circ(g, 32, 32, 9, '#fff', OL, 3); circ(g, 32, 32, 3, '#ff3d81');
        break;
      case 'flag': case 'bandera':
        g.strokeStyle = OL; g.lineWidth = 5; g.beginPath(); g.moveTo(18, 6); g.lineTo(18, 60); g.stroke();
        g.fillStyle = C; g.strokeStyle = OL; g.lineWidth = 4;
        g.beginPath(); g.moveTo(20, 8); g.lineTo(56, 18); g.lineTo(20, 30); g.closePath(); g.fill(); g.stroke();
        break;
      case 'mushroom': case 'seta':
        g.beginPath(); g.arc(32, 30, 24, Math.PI, 0); g.closePath(); g.fillStyle = '#ff4a4a'; g.fill(); g.lineWidth = 4; g.strokeStyle = OL; g.stroke();
        circ(g, 22, 22, 6, '#fff'); circ(g, 42, 24, 5, '#fff'); circ(g, 32, 14, 4, '#fff');
        rr(g, 22, 30, 20, 26, 8, '#ffe8c8', OL, 4);
        break;
      case 'apple': case 'manzana':
        circ(g, 32, 36, 22, '#ff4a4a', OL, 4);
        g.strokeStyle = '#6a4a1e'; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 16); g.lineTo(34, 6); g.stroke();
        ell(g, 44, 12, 9, 5, '#4dffa0', .5);
        break;
      case 'battery': case 'bateria':
        rr(g, 12, 22, 36, 22, 4, '#4dffa0', OL, 4); rr(g, 48, 28, 6, 10, 2, '#4dffa0', OL, 3);
        g.fillStyle = '#0b0d14'; g.font = 'bold 16px system-ui'; g.textAlign = 'center'; g.fillText('⚡', 30, 38);
        break;
      case 'ring': case 'anillo':
        g.strokeStyle = C; g.lineWidth = 8; circ(g, 32, 38, 18, null, C, 8); g.strokeStyle = OL; g.lineWidth = 3; circ(g, 32, 38, 22, null, OL, 3); circ(g, 32, 38, 14, null, OL, 3);
        star(g, 32, 14, 9, 4, 5, '#bfe8ff', OL);
        break;
      case 'fish': case 'pescado':
        ell(g, 30, 32, 22, 14, C, 0); g.lineWidth = 4; g.strokeStyle = OL; g.stroke();
        tri(g, [[50, 32], [64, 20], [64, 44]], C, OL);
        circ(g, 20, 28, 4, '#fff', OL, 2); circ(g, 20, 28, 2, '#101820');
        break;
      case 'spike': case 'pinchos':
        g.fillStyle = '#c8d0dc'; g.strokeStyle = OL; g.lineWidth = 3;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(6 + i * 20, 56); g.lineTo(16 + i * 20, 12); g.lineTo(26 + i * 20, 56); g.closePath(); g.fill(); g.stroke(); }
        break;
      case 'play':
        tri(g, [[18, 10], [56, 32], [18, 54]], C, OL); break;
      case 'pause':
        rr(g, 18, 12, 10, 40, 3, C, OL, 4); rr(g, 36, 12, 10, 40, 3, C, OL, 4); break;
      case 'sound':
        g.fillStyle = C; g.strokeStyle = OL; g.lineWidth = 4;
        g.beginPath(); g.moveTo(12, 26); g.lineTo(24, 26); g.lineTo(38, 12); g.lineTo(38, 52); g.lineTo(24, 38); g.lineTo(12, 38); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.arc(42, 32, 10, -.9, .9); g.stroke(); g.beginPath(); g.arc(42, 32, 18, -.9, .9); g.stroke();
        break;
      default:
        circ(g, 32, 32, 24, C, OL, 4);
    }
    g.restore();
    cache.icon[key] = c; return c;
  };
  Art.iconURL = (name, size, color) => Art.icon(name, size, color).toDataURL('image/png');

  /* proyectiles */
  Art.projCanvas = (kind, color) => {
    const c = H.canvas(48, 48), g = H.ctx2d(c);
    const C = color || '#ffd24a';
    if (kind === 'acorn' || kind === 'stone' || kind === 'egg') {
      if (kind === 'acorn') { ell(g, 24, 28, 12, 14, '#c98b4a'); g.beginPath(); g.arc(24, 18, 13, Math.PI, 0); g.closePath(); g.fillStyle = '#7a4a1e'; g.fill(); }
      else if (kind === 'stone') { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * H.TAU, r = 12 + (i % 3) * 4; g[i ? 'lineTo' : 'moveTo'](24 + Math.cos(a) * r, 24 + Math.sin(a) * r); } g.closePath(); g.fillStyle = '#8b8b93'; g.fill(); g.strokeStyle = '#0b0d14'; g.lineWidth = 3; g.stroke(); }
      else { ell(g, 24, 25, 12, 15, '#fff6e8'); g.strokeStyle = '#c8b8a0'; g.lineWidth = 2; g.stroke(); }
    } else {
      const grd = g.createRadialGradient(24, 24, 1, 24, 24, 22);
      grd.addColorStop(0, '#ffffff'); grd.addColorStop(.35, C); grd.addColorStop(1, '#00000000');
      g.fillStyle = grd; g.beginPath(); g.arc(24, 24, 22, 0, H.TAU); g.fill();
    }
    return c;
  };

  /* ===================================================================
     FONDOS (menús / título / parallax)
     =================================================================== */
  Art.background = (themeId, w, h, seed) => {
    w = w || 1024; h = h || 576; seed = seed || 7;
    const key = themeId + w + h + seed;
    if (cache.bg[key]) return cache.bg[key];
    const th = UF.THEMES[themeId] || UF.THEMES.bosque;
    const c = H.canvas(w, h), g = H.ctx2d(c), rnd = H.mulberry(seed);
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, th.sky[0]); sky.addColorStop(0.62, th.sky[1]); sky.addColorStop(1, th.horizon);
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    /* sol / luna */
    const sx = w * 0.72, sy = h * 0.22;
    const sg = g.createRadialGradient(sx, sy, 2, sx, sy, h * 0.3);
    sg.addColorStop(0, '#ffffffee'); sg.addColorStop(.18, th.sun + 'bb'); sg.addColorStop(1, '#00000000');
    g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, h * 0.3, 0, H.TAU); g.fill();
    /* estrellas si es oscuro */
    if (H.lum(th.sky[0]) < 0.3) for (let i = 0; i < 240; i++) {
      const x = rnd() * w, y = rnd() * h * .7, r = rnd() * 1.6 + .3;
      g.fillStyle = 'rgba(255,255,255,' + (0.25 + rnd() * 0.7) + ')'; g.beginPath(); g.arc(x, y, r, 0, H.TAU); g.fill();
    }
    /* nubes */
    if (H.lum(th.sky[0]) > 0.25) for (let i = 0; i < 7; i++) {
      const cx = rnd() * w, cy = h * (0.1 + rnd() * 0.3), s = 30 + rnd() * 70;
      g.fillStyle = '#ffffff' + (H.lum(th.sky[1]) > .6 ? '55' : '22');
      for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(cx + k * s * .5, cy + Math.sin(k) * s * .18, s * (.4 + rnd() * .3), 0, H.TAU); g.fill(); }
    }
    /* capas de montañas */
    const layers = [[0.62, th.horizon, 0.5], [0.72, H.mix(th.horizon, '#000000', 0.35), 0.75], [0.84, H.mix(th.ground2, '#000000', 0.45), 1]];
    layers.forEach((L, li) => {
      g.fillStyle = L[1]; g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        const n = H.fbm(x / (180 + li * 90), li * 3.7, 4, seed + li);
        g.lineTo(x, h * L[0] - n * h * 0.22 * L[2]);
      }
      g.lineTo(w, h); g.closePath(); g.fill();
    });
    /* silueta de vegetación */
    g.fillStyle = H.mix(th.ground2, '#000000', 0.6);
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = h * (0.86 + rnd() * 0.1), s = 16 + rnd() * 40;
      if (th.props.indexOf('pine') >= 0 || th.props.indexOf('tree') >= 0) {
        tri(g, [[x, y - s * 2], [x - s * .6, y], [x + s * .6, y]]);
      } else { g.fillRect(x - s * .12, y - s, s * .24, s); circ(g, x, y - s * 1.1, s * .5); }
    }
    /* niebla inferior */
    const fg = g.createLinearGradient(0, h * .7, 0, h);
    fg.addColorStop(0, '#00000000'); fg.addColorStop(1, H.mix(th.fog, '#000000', .3) + 'cc');
    g.fillStyle = fg; g.fillRect(0, h * .7, w, h * .3);
    /* grano */
    for (let i = 0; i < 4000; i++) { g.fillStyle = rnd() > .5 ? '#ffffff08' : '#00000008'; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
    cache.bg[key] = c; return c;
  };
  Art.backgroundURL = (t, w, h, s) => Art.background(t, w, h, s).toDataURL('image/png');

  /* skybox (6 caras) */
  Art.skyCanvas = (themeId, size, face) => {
    const th = UF.THEMES[themeId] || UF.THEMES.bosque;
    size = size || 256;
    const c = H.canvas(size, size), g = H.ctx2d(c), rnd = H.mulberry(face * 91 + 7);
    const grad = g.createLinearGradient(0, 0, 0, size);
    if (face === 'top') { grad.addColorStop(0, th.sky[0]); grad.addColorStop(1, th.sky[0]); }
    else if (face === 'bottom') { grad.addColorStop(0, th.horizon); grad.addColorStop(1, H.mix(th.horizon, '#000', .4)); }
    else { grad.addColorStop(0, th.sky[0]); grad.addColorStop(.55, th.sky[1]); grad.addColorStop(1, th.horizon); }
    g.fillStyle = grad; g.fillRect(0, 0, size, size);
    if (face !== 'bottom' && H.lum(th.sky[0]) < 0.32) {
      for (let i = 0; i < 200; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.2 + rnd() * .7) + ')'; g.fillRect(rnd() * size, rnd() * size, 1.6, 1.6); }
    }
    if (face !== 'top' && face !== 'bottom') {
      g.fillStyle = H.mix(th.horizon, '#000', .25) + 'aa';
      g.beginPath(); g.moveTo(0, size);
      for (let x = 0; x <= size; x += 6) g.lineTo(x, size * .78 - H.fbm(x / 60 + face * 10, face, 3, 5) * size * .16);
      g.lineTo(size, size); g.closePath(); g.fill();
    }
    return c;
  };

  /* ===================================================================
     MODELOS 3D (procedurales, low-poly con carácter)
     =================================================================== */
  const geoCache = {};
  function geo(key, fn) { if (!geoCache[key]) geoCache[key] = fn(); return geoCache[key]; }
  function jitterGeometry(g, amt, seed) {
    const p = g.attributes.position, rnd = H.mulberry(seed || 3);
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, p.getX(i) + (rnd() - .5) * amt, p.getY(i) + (rnd() - .5) * amt, p.getZ(i) + (rnd() - .5) * amt);
    }
    g.computeVertexNormals(); return g;
  }

  function group(...kids) { const g = new T.Group(); kids.forEach(k => k && g.add(k)); return g; }
  function mesh(g, m, x, y, z) { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; return o; }

  Art.model = function (kind, theme, opts) {
    opts = opts || {};
    const th = UF.THEMES[theme] || UF.THEMES.bosque;
    const S = opts.scale || 1;
    let m;
    switch (kind) {
      case 'tree': {
        const trunkM = Art.mat('wood', '#7a4a22', { rough: .95 });
        const leafM = Art.mat('grass', th.id === 'halloween' ? '#4a6a2a' : '#2f8f34', { rough: .9, flat: true });
        const t = mesh(geo('trunk', () => new T.CylinderGeometry(.22, .34, 2.6, 7)), trunkM, 0, 1.3, 0);
        const c1 = mesh(geo('leaf1', () => jitterGeometry(new T.IcosahedronGeometry(1.5, 1), .22, 5)), leafM, 0, 3.1, 0);
        const c2 = mesh(geo('leaf2', () => jitterGeometry(new T.IcosahedronGeometry(1.05, 1), .18, 9)), leafM, .5, 4.1, .3);
        const c3 = mesh(geo('leaf3', () => jitterGeometry(new T.IcosahedronGeometry(.8, 1), .14, 13)), leafM, -.5, 3.9, -.3);
        m = group(t, c1, c2, c3);
        break;
      }
      case 'pine': {
        const trunkM = Art.mat('wood', '#6a4420', { rough: 1 });
        const leafM = Art.mat('grass', '#1f6a3a', { rough: .95, flat: true });
        m = group(mesh(geo('ptrunk', () => new T.CylinderGeometry(.2, .3, 1.6, 6)), trunkM, 0, .8, 0),
          mesh(geo('pc1', () => new T.ConeGeometry(1.5, 2.2, 8), ), leafM, 0, 2.4, 0),
          mesh(geo('pc2', () => new T.ConeGeometry(1.15, 1.9, 8)), leafM, 0, 3.7, 0),
          mesh(geo('pc3', () => new T.ConeGeometry(.75, 1.5, 8)), leafM, 0, 4.9, 0));
        if (th.id === 'nieve') m.children.slice(1).forEach(c => { c.material = Art.mat('snow', '#eaf4ff', { rough: .8, flat: true }); });
        break;
      }
      case 'tree_dead': {
        const wm = Art.mat('wood', '#4a3a2a', { rough: 1 });
        m = group(mesh(geo('dt1', () => new T.CylinderGeometry(.16, .34, 3.4, 6)), wm, 0, 1.7, 0),
          mesh(geo('dt2', () => new T.CylinderGeometry(.07, .13, 1.5, 5)), wm, .5, 2.9, 0),
          mesh(geo('dt3', () => new T.CylinderGeometry(.07, .13, 1.3, 5)), wm, -.45, 3.1, .1));
        m.children[1].rotation.z = -.8; m.children[2].rotation.z = .9;
        break;
      }
      case 'bush': {
        const lm = Art.mat('grass', '#3a9a3a', { rough: .95, flat: true });
        m = group(mesh(geo('b1', () => jitterGeometry(new T.IcosahedronGeometry(.75, 1), .12, 3)), lm, 0, .5, 0),
          mesh(geo('b2', () => jitterGeometry(new T.IcosahedronGeometry(.55, 1), .1, 8)), lm, .55, .42, .2),
          mesh(geo('b3', () => jitterGeometry(new T.IcosahedronGeometry(.5, 1), .1, 12)), lm, -.5, .4, -.15));
        break;
      }
      case 'rock': {
        const rm = Art.mat('rock', th.rock, { rough: .95, flat: true });
        m = group(mesh(geo('r1', () => jitterGeometry(new T.DodecahedronGeometry(1, 0), .3, 4)), rm, 0, .5, 0),
          mesh(geo('r2', () => jitterGeometry(new T.DodecahedronGeometry(.55, 0), .2, 11)), rm, .9, .3, .5));
        break;
      }
      case 'crystal': {
        const cm = Art.mat('crystal', '#7c5cff', { emissive: '#5a2ae0', emissiveInt: .9, rough: .25, metal: .1, flat: true });
        m = group(mesh(geo('cr1', () => new T.ConeGeometry(.45, 2.4, 5)), cm, 0, 1.2, 0),
          mesh(geo('cr2', () => new T.ConeGeometry(.3, 1.5, 5)), cm, .55, .75, .2),
          mesh(geo('cr3', () => new T.ConeGeometry(.24, 1.1, 5)), cm, -.5, .55, -.2));
        m.children[1].rotation.z = .3; m.children[2].rotation.z = -.35;
        break;
      }
      case 'flower': {
        const pm = opts.color ? Art.mat('grass', opts.color, { noTex: true, rough: .8 }) : Art.mat('grass', H.pick(['#ff5a8a', '#ffd24a', '#ff8a3c', '#c86aff', '#ff4a4a'], H.mulberry(opts.seed || 2)), { noTex: true, rough: .8 });
        const stem = Art.mat('grass', '#3a8a3a', { noTex: true, rough: .9 });
        m = group(mesh(geo('fs', () => new T.CylinderGeometry(.04, .05, .6, 4)), stem, 0, .3, 0));
        for (let i = 0; i < 5; i++) {
          const p = mesh(geo('fp', () => new T.SphereGeometry(.14, 6, 5)), pm, Math.cos(i / 5 * H.TAU) * .18, .62, Math.sin(i / 5 * H.TAU) * .18);
          m.add(p);
        }
        m.add(mesh(geo('fc', () => new T.SphereGeometry(.1, 6, 5)), Art.mat('grass', '#ffe066', { noTex: true, emissive: '#7a5a00', emissiveInt: .4 }), 0, .64, 0));
        break;
      }
      case 'mushroom': {
        const capM = Art.mat('grass', '#e03a3a', { noTex: true, rough: .7 });
        m = group(mesh(geo('ms', () => new T.CylinderGeometry(.16, .22, .6, 8)), Art.mat('snow', '#f4e8d0', { noTex: true }), 0, .3, 0),
          mesh(geo('mc', () => new T.SphereGeometry(.5, 10, 7, 0, H.TAU, 0, Math.PI / 2)), capM, 0, .58, 0));
        break;
      }
      case 'cactus': {
        const cm = Art.mat('grass', '#3f8a4a', { rough: .9 });
        m = group(mesh(geo('ca1', () => new T.CylinderGeometry(.32, .38, 2.6, 9)), cm, 0, 1.3, 0),
          mesh(geo('ca2', () => new T.CylinderGeometry(.18, .2, 1.1, 8)), cm, .5, 1.6, 0),
          mesh(geo('ca3', () => new T.CylinderGeometry(.18, .2, .9, 8)), cm, -.48, 1.9, 0));
        m.children[1].rotation.z = -1.1; m.children[2].rotation.z = 1.15;
        break;
      }
      case 'palm': {
        const tm = Art.mat('wood', '#8a6a3a', { rough: 1 });
        const lm = Art.mat('grass', '#2f9a4a', { rough: .9, side: T.DoubleSide });
        m = group(mesh(geo('pt', () => new T.CylinderGeometry(.16, .28, 4, 7)), tm, 0, 2, 0));
        for (let i = 0; i < 6; i++) {
          const leaf = mesh(geo('pl', () => new T.PlaneGeometry(2.4, .55)), lm, Math.cos(i / 6 * H.TAU) * 1.1, 4.1, Math.sin(i / 6 * H.TAU) * 1.1);
          leaf.rotation.y = -i / 6 * H.TAU; leaf.rotation.z = -.35; m.add(leaf);
        }
        break;
      }
      case 'coral': {
        const cm = Art.mat('crystal', H.pick(['#ff5a8a', '#ffa03c', '#c86aff'], H.mulberry(opts.seed || 4)), { noTex: true, emissive: '#220022', emissiveInt: .5, rough: .6 });
        m = new T.Group();
        for (let i = 0; i < 5; i++) {
          const b = mesh(geo('cob', () => new T.CylinderGeometry(.06, .16, 1, 5)), cm, (Math.random() - .5) * .8, .5, (Math.random() - .5) * .8);
          b.rotation.z = (Math.random() - .5) * .6; m.add(b);
        }
        break;
      }
      case 'seaweed': {
        const sm = Art.mat('grass', '#2a8a5a', { rough: .9, side: T.DoubleSide });
        m = new T.Group();
        for (let i = 0; i < 3; i++) {
          const p = mesh(geo('sw', () => new T.PlaneGeometry(.35, 2.2, 1, 4)), sm, (i - 1) * .3, 1.1, 0);
          m.add(p);
        }
        break;
      }
      case 'building': {
        const hgt = 4 + (opts.seed % 7) * 2.2;
        const bm = Art.mat('concrete', H.pick(['#6a7080', '#7a6a5a', '#5a6a7a', '#8a7a6a'], H.mulberry(opts.seed || 6)), { rough: .9 });
        const wm = Art.mat('tech', '#1a2438', { emissive: '#ffd24a', emissiveInt: .5, rough: .4 });
        m = group(mesh(geo('bd' + Math.round(hgt), () => new T.BoxGeometry(3.4, hgt, 3.4)), bm, 0, hgt / 2, 0),
          mesh(geo('bw' + Math.round(hgt), () => new T.BoxGeometry(3.5, hgt * .8, 3.5)), wm, 0, hgt / 2, 0));
        m.children[1].material = new T.MeshStandardMaterial({ map: makeTex('tech', '#2a3a5a', '#0a1020', 8), emissive: new T.Color('#ffc247'), emissiveIntensity: .35, roughness: .5 });
        break;
      }
      case 'tower': {
        const sm = Art.mat('stone', th.rock, { rough: .95 });
        const rm = Art.mat('wood', '#8a2a2a', { rough: .8 });
        m = group(mesh(geo('tw1', () => new T.CylinderGeometry(1.1, 1.35, 5.4, 10)), sm, 0, 2.7, 0),
          mesh(geo('tw2', () => new T.CylinderGeometry(1.35, 1.35, .5, 10)), sm, 0, 5.5, 0),
          mesh(geo('tw3', () => new T.ConeGeometry(1.5, 2.1, 10)), rm, 0, 6.7, 0));
        break;
      }
      case 'ruin': {
        const sm = Art.mat('marble', '#c8c8d0', { rough: .9 });
        m = new T.Group();
        for (let i = 0; i < 3; i++) {
          const h = 1.4 + (opts.seed + i) % 3;
          m.add(mesh(geo('ru' + i, () => new T.CylinderGeometry(.34, .4, h, 8)), sm, (i - 1) * 1.3, h / 2, 0));
        }
        m.add(mesh(geo('rub', () => new T.BoxGeometry(4.4, .4, 1.2)), sm, 0, .2, 0));
        break;
      }
      case 'fence': {
        const wm = Art.mat('wood', '#9a7040', { rough: 1 });
        m = group(mesh(geo('fe1', () => new T.BoxGeometry(.14, 1.1, .14)), wm, -.8, .55, 0),
          mesh(geo('fe2', () => new T.BoxGeometry(.14, 1.1, .14)), wm, .8, .55, 0),
          mesh(geo('fe3', () => new T.BoxGeometry(1.9, .13, .09)), wm, 0, .82, 0),
          mesh(geo('fe4', () => new T.BoxGeometry(1.9, .13, .09)), wm, 0, .45, 0));
        break;
      }
      case 'crate': case 'barrel': {
        const wm = Art.mat('wood', '#a9713c', { rough: .95 });
        if (kind === 'crate') m = group(mesh(geo('cr', () => new T.BoxGeometry(1, 1, 1)), wm, 0, .5, 0));
        else m = group(mesh(geo('ba', () => new T.CylinderGeometry(.45, .45, 1.1, 10)), Art.mat('metal', '#7a3a2a', { rough: .7, metal: .3 }), 0, .55, 0));
        break;
      }
      case 'torch': case 'lamp': {
        const pm = Art.mat('metal', '#3a3a44', { rough: .6, metal: .5 });
        const fm = new T.MeshBasicMaterial({ color: 0xffb03c });
        m = group(mesh(geo('to1', () => new T.CylinderGeometry(.07, .09, 1.6, 6)), pm, 0, .8, 0),
          mesh(geo('to2', () => new T.SphereGeometry(.22, 8, 6)), fm, 0, 1.7, 0));
        const l = new T.PointLight(0xff9a3c, 6, 12, 2); l.position.set(0, 1.8, 0); m.add(l);
        m.userData.flame = m.children[1]; m.userData.light = l;
        break;
      }
      case 'skull': {
        const bm = Art.mat('snow', '#e8e8dc', { rough: .8 });
        m = group(mesh(geo('sk1', () => new T.SphereGeometry(.42, 9, 7)), bm, 0, .4, 0),
          mesh(geo('sk2', () => new T.BoxGeometry(.44, .26, .34)), bm, 0, .16, .08));
        break;
      }
      case 'tomb': {
        const sm = Art.mat('stone', '#8a8a94', { rough: .95 });
        m = group(mesh(geo('tb', () => new T.BoxGeometry(1.1, 1.4, .26)), sm, 0, .7, 0),
          mesh(geo('tb2', () => new T.CylinderGeometry(.55, .55, .26, 10, 1, false, 0, Math.PI)), sm, 0, 1.4, 0));
        m.children[1].rotation.x = Math.PI / 2;
        break;
      }
      case 'pumpkin': {
        const pm = Art.mat('grass', '#ff8a1e', { rough: .7, flat: true });
        m = group(mesh(geo('pu', () => new T.SphereGeometry(.62, 12, 9)), pm, 0, .6, 0),
          mesh(geo('pu2', () => new T.CylinderGeometry(.08, .1, .3, 5)), Art.mat('wood', '#3a5a2a', { noTex: true }), 0, 1.25, 0));
        m.children[0].scale.set(1, .85, 1);
        break;
      }
      case 'cloud': {
        const cm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .92, flatShading: true });
        m = new T.Group();
        for (let i = 0; i < 4; i++) m.add(mesh(geo('cl' + i, () => new T.IcosahedronGeometry(.9 - i * .12, 1)), cm, (i - 1.5) * .9, Math.sin(i) * .2, (i % 2) * .4));
        break;
      }
      case 'antenna': {
        const mm = Art.mat('metal', '#9aa6b4', { rough: .4, metal: .8 });
        m = group(mesh(geo('an1', () => new T.CylinderGeometry(.06, .12, 4, 6)), mm, 0, 2, 0),
          mesh(geo('an2', () => new T.SphereGeometry(.28, 8, 6)), new T.MeshBasicMaterial({ color: 0xff3d81 }), 0, 4.1, 0));
        break;
      }
      case 'meteor': {
        const rm = Art.mat('rock', '#5a4a44', { rough: 1, flat: true });
        m = group(mesh(geo('me', () => jitterGeometry(new T.IcosahedronGeometry(.9, 1), .25, 21)), rm, 0, .8, 0));
        break;
      }
      case 'candy': case 'lollipop': {
        const cm = Art.mat('grass', H.pick(['#ff5ac8', '#5affd0', '#ffd24a', '#7c5cff'], H.mulberry(opts.seed || 3)), { noTex: true, rough: .35, emissive: '#220033', emissiveInt: .4 });
        if (kind === 'candy') m = group(mesh(geo('cd', () => new T.SphereGeometry(.4, 10, 8)), cm, 0, .4, 0));
        else m = group(mesh(geo('lp1', () => new T.CylinderGeometry(.05, .05, 1.4, 5)), Art.mat('snow', '#fff', { noTex: true }), 0, .7, 0),
          mesh(geo('lp2', () => new T.TorusGeometry(.42, .14, 8, 14)), cm, 0, 1.6, 0));
        break;
      }
      case 'hay': {
        const hm = Art.mat('sand', '#d8b45a', { rough: 1 });
        m = group(mesh(geo('hy', () => new T.CylinderGeometry(.8, .8, 1.2, 12)), hm, 0, .6, 0));
        m.children[0].rotation.z = Math.PI / 2;
        break;
      }
      case 'barn': {
        const wm = Art.mat('wood', '#a83a2a', { rough: .9 });
        const rm = Art.mat('wood', '#5a4a3a', { rough: .9 });
        m = group(mesh(geo('bn1', () => new T.BoxGeometry(4, 2.6, 3.2)), wm, 0, 1.3, 0),
          mesh(geo('bn2', () => new T.ConeGeometry(2.9, 1.6, 4)), rm, 0, 3.3, 0));
        m.children[1].rotation.y = Math.PI / 4;
        break;
      }
      case 'sandbag': {
        const sm = Art.mat('sand', '#8a7a4a', { rough: 1 });
        m = new T.Group();
        for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++)
          m.add(mesh(geo('sb', () => new T.CapsuleGeometry(.24, .7, 4, 8)), sm, (i - (2 - r) / 2) * .8, .26 + r * .46, 0));
        break;
      }
      case 'pipe': {
        const mm = Art.mat('metal', '#7a8290', { rough: .5, metal: .6 });
        m = group(mesh(geo('pp', () => new T.CylinderGeometry(.3, .3, 3.4, 10)), mm, 0, .3, 0));
        m.children[0].rotation.z = Math.PI / 2;
        break;
      }
      case 'boat': {
        const wm = Art.mat('wood', '#8a5a2a', { rough: .9 });
        m = group(mesh(geo('bt', () => new T.BoxGeometry(3, .6, 1.2)), wm, 0, .3, 0),
          mesh(geo('bt2', () => new T.CylinderGeometry(.06, .06, 2.6, 5)), wm, 0, 1.6, 0),
          mesh(geo('bt3', () => new T.PlaneGeometry(1.5, 1.2)), Art.mat('snow', '#f0f0f0', { noTex: true, side: T.DoubleSide }), .7, 1.9, 0));
        break;
      }
      case 'snowman': {
        const sm = Art.mat('snow', '#f4fbff', { rough: .85 });
        m = group(mesh(geo('sn1', () => new T.SphereGeometry(.75, 12, 9)), sm, 0, .75, 0),
          mesh(geo('sn2', () => new T.SphereGeometry(.52, 12, 9)), sm, 0, 1.75, 0),
          mesh(geo('sn3', () => new T.SphereGeometry(.36, 12, 9)), sm, 0, 2.5, 0),
          mesh(geo('sn4', () => new T.ConeGeometry(.28, .5, 8)), Art.mat('grass', '#ff8a1e', { noTex: true }), 0, 2.5, .38));
        m.children[3].rotation.x = Math.PI / 2;
        break;
      }
      case 'crow': {
        const bm = Art.mat('grass', '#1a1a22', { rough: .8 });
        m = group(mesh(geo('cw1', () => new T.SphereGeometry(.34, 9, 7)), bm, 0, .5, 0),
          mesh(geo('cw2', () => new T.SphereGeometry(.22, 9, 7)), bm, .26, .8, 0),
          mesh(geo('cw3', () => new T.ConeGeometry(.28, .8, 4)), bm, -.4, .55, 0));
        m.children[2].rotation.z = Math.PI / 2.4;
        break;
      }
      case 'gear': {
        const mm = Art.mat('metal', '#8a929e', { rough: .4, metal: .8 });
        m = group(mesh(geo('gr1', () => new T.CylinderGeometry(.8, .8, .22, 12)), mm, 0, .8, 0));
        m.children[0].rotation.x = Math.PI / 2;
        for (let i = 0; i < 8; i++) {
          const t = mesh(geo('gr2', () => new T.BoxGeometry(.22, .3, .2)), mm, Math.cos(i / 8 * H.TAU) * .88, .8, Math.sin(i / 8 * H.TAU) * .88);
          m.add(t);
        }
        break;
      }
      case 'car': {
        const bm = Art.mat('metal', H.pick(['#e02a2a', '#2a6ae0', '#e0c02a', '#2ae07a'], H.mulberry(opts.seed || 9)), { rough: .35, metal: .5 });
        const gm = Art.mat('glass', '#bfe8ff', { rough: .1, metal: .2, transparent: true, opacity: .8 });
        m = group(mesh(geo('ca_b', () => new T.BoxGeometry(2.2, .6, 1.1)), bm, 0, .55, 0),
          mesh(geo('ca_t', () => new T.BoxGeometry(1.2, .5, 1)), gm, -.1, 1.05, 0));
        break;
      }
      case 'hologram': case 'neon_tower': {
        const nm = new T.MeshBasicMaterial({ color: new T.Color('#00e5ff'), transparent: true, opacity: .55 });
        m = group(mesh(geo('ho', () => new T.BoxGeometry(1.2, 4.5, 1.2)), nm, 0, 2.25, 0));
        break;
      }
      case 'stalactite': {
        const sm = Art.mat('rock', th.rock, { rough: 1, flat: true });
        m = group(mesh(geo('st', () => new T.ConeGeometry(.4, 2.2, 7)), sm, 0, -1.1, 0));
        break;
      }
      case 'bubble': {
        const bm = new T.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: .35, roughness: .1 });
        m = group(mesh(geo('bu', () => new T.SphereGeometry(.3, 10, 8)), bm, 0, 1, 0));
        break;
      }
      case 'banner': {
        const bm = Art.mat('grass', '#c8342a', { rough: .9, side: T.DoubleSide });
        m = group(mesh(geo('ba1', () => new T.CylinderGeometry(.05, .05, 3, 5)), Art.mat('wood', '#6a4a2a', { noTex: true }), 0, 1.5, 0),
          mesh(geo('ba2', () => new T.PlaneGeometry(.9, 1.5)), bm, .5, 2.2, 0));
        break;
      }
      case 'spike': {
        const sm = Art.mat('metal', '#c8d0dc', { rough: .4, metal: .6, flat: true });
        m = new T.Group();
        for (let i = -1; i <= 1; i++) m.add(mesh(geo('sp', () => new T.ConeGeometry(.2, .9, 5)), sm, i * .42, .45, 0));
        break;
      }
      case 'lava_fountain': {
        m = group(mesh(geo('lf', () => new T.ConeGeometry(.6, 1.4, 8)), new T.MeshBasicMaterial({ color: 0xff5a1e }), 0, .7, 0));
        break;
      }
      case 'star_prop': {
        m = group(mesh(geo('sp1', () => new T.OctahedronGeometry(.5)), new T.MeshBasicMaterial({ color: 0xffe066 }), 0, 1, 0));
        break;
      }
      default: {
        m = group(mesh(geo('dflt', () => new T.IcosahedronGeometry(.6, 0)), Art.mat('rock', th.rock, { flat: true }), 0, .6, 0));
      }
    }
    m.scale.setScalar(S);
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    m.userData.kind = kind;
    return m;
  };

  /* ---------- coleccionables 3D ---------- */
  Art.collectible = function (type, def) {
    const C = def.color || '#ffc247';
    const em = new T.MeshStandardMaterial({ color: new T.Color(C), emissive: new T.Color(C), emissiveIntensity: .55, roughness: .3, metalness: .35, flatShading: true });
    let m;
    switch (def.mesh || 'coin') {
      case 'coin': m = mesh(geo('coin', () => new T.CylinderGeometry(.42, .42, .1, 18)), em, 0, 0, 0); m.rotation.x = Math.PI / 2; m = group(m); break;
      case 'gem': m = group(mesh(geo('gem', () => new T.OctahedronGeometry(.45)), em, 0, 0, 0)); break;
      case 'star': m = group(mesh(geo('star3', () => new T.ExtrudeGeometry(new T.Shape(starShape(.5, .22, 5)), { depth: .14, bevelEnabled: false })), em, 0, 0, 0)); break;
      case 'bigstar': m = group(mesh(geo('bstar3', () => new T.ExtrudeGeometry(new T.Shape(starShape(1.6, .7, 5)), { depth: .4, bevelEnabled: false })), em, 0, 0, 0)); break;
      case 'heart': m = group(mesh(geo('heart3', () => new T.ExtrudeGeometry(new T.Shape(heartShape(.55)), { depth: .2, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 })), em, 0, 0, 0)); break;
      case 'key': m = group(mesh(geo('key1', () => new T.TorusGeometry(.22, .07, 6, 12)), em, 0, .3, 0), mesh(geo('key2', () => new T.BoxGeometry(.09, .6, .09)), em, 0, -.1, 0), mesh(geo('key3', () => new T.BoxGeometry(.2, .08, .08)), em, .1, -.3, 0)); break;
      case 'acorn': m = group(mesh(geo('ac1', () => new T.SphereGeometry(.3, 10, 8)), Art.mat('wood', '#c98b4a', { rough: .8 }), 0, -.08, 0), mesh(geo('ac2', () => new T.SphereGeometry(.32, 10, 6, 0, H.TAU, 0, Math.PI / 2)), Art.mat('wood', '#7a4a1e', { rough: .9 }), 0, .12, 0)); break;
      case 'apple': m = group(mesh(geo('ap1', () => new T.SphereGeometry(.34, 12, 9)), em, 0, 0, 0), mesh(geo('ap2', () => new T.CylinderGeometry(.03, .04, .22, 5)), Art.mat('wood', '#6a4a2a', { noTex: true }), 0, .4, 0)); break;
      case 'mushroom': m = group(mesh(geo('mu1', () => new T.CylinderGeometry(.13, .17, .34, 8)), Art.mat('snow', '#f4e8d0', { noTex: true }), 0, -.16, 0), mesh(geo('mu2', () => new T.SphereGeometry(.34, 12, 8, 0, H.TAU, 0, Math.PI / 2)), em, 0, 0, 0)); break;
      case 'battery': m = group(mesh(geo('bt1', () => new T.BoxGeometry(.5, .3, .3)), em, 0, 0, 0), mesh(geo('bt2', () => new T.BoxGeometry(.08, .16, .16)), Art.mat('metal', '#c8d0dc', { metal: .7 }), .3, 0, 0)); break;
      case 'skull': m = group(mesh(geo('sk_1', () => new T.SphereGeometry(.34, 10, 8)), em, 0, .06, 0), mesh(geo('sk_2', () => new T.BoxGeometry(.34, .2, .26)), em, 0, -.2, .05)); break;
      case 'ring': m = group(mesh(geo('rg', () => new T.TorusGeometry(.32, .1, 8, 18)), em, 0, 0, 0)); break;
      case 'fish': m = group(mesh(geo('fi1', () => new T.SphereGeometry(.3, 10, 8)), em, 0, 0, 0), mesh(geo('fi2', () => new T.ConeGeometry(.22, .34, 4)), em, -.36, 0, 0)); m.children[0].scale.set(1.3, .8, .8); m.children[1].rotation.z = Math.PI / 2; break;
      default: m = group(mesh(geo('col_d', () => new T.IcosahedronGeometry(.35, 0)), em, 0, 0, 0));
    }
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
    m.userData.spin = true;
    return m;
  };
  function starShape(R, r, n) {
    const p = [];
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * H.TAU - Math.PI / 2, rad = i % 2 ? r : R; p.push(new T.Vector2(Math.cos(a) * rad, Math.sin(a) * rad)); }
    return p;
  }
  function heartShape(s) {
    const p = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40 * H.TAU;
      const x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      p.push(new T.Vector2(x * s / 16, y * s / 16));
    }
    return p;
  }

  /* ---------- peligros ---------- */
  Art.hazard = function (def, size) {
    size = size || 1;
    const C = def.color;
    switch (def.mesh) {
      case 'spike': {
        const g = new T.Group();
        const m = Art.mat('metal', '#c8d0dc', { rough: .35, metal: .7, flat: true });
        const n = Math.max(1, Math.round(size * 2));
        for (let i = 0; i < n; i++) g.add(mesh(geo('hz_sp', () => new T.ConeGeometry(.22, .95, 5)), m, (i - (n - 1) / 2) * .5, .47, 0));
        return g;
      }
      case 'lava': case 'water': case 'goo': {
        const mat = def.mesh === 'lava'
          ? new T.MeshStandardMaterial({ map: makeTex('lava', '#ff5a1e', '#8c1a00', 4), emissive: new T.Color('#ff3a00'), emissiveIntensity: .9, roughness: .8 })
          : new T.MeshStandardMaterial({ color: new T.Color(C), transparent: true, opacity: .82, roughness: .15, metalness: .1 });
        const m2 = mesh(geo('hz_plane', () => new T.PlaneGeometry(size * 2, size * 2, 1, 1)), mat, 0, .06, 0);
        m2.rotation.x = -Math.PI / 2; m2.receiveShadow = true; m2.castShadow = false;
        const g = group(m2); g.userData.liquid = true; return g;
      }
      case 'saw': {
        const g = group(mesh(geo('hz_saw', () => new T.CylinderGeometry(size * .9, size * .9, .16, 18)), Art.mat('metal', '#b8c4d8', { rough: .3, metal: .9 })), 0, .9, 0);
        g.children[0].rotation.x = Math.PI / 2; g.userData.spinZ = true; return g;
      }
      case 'fire': case 'zap': {
        const mat = new T.SpriteMaterial({ color: new T.Color(C), transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false });
        const s = new T.Sprite(mat); s.scale.set(size * 1.6, size * 2.2, 1); s.position.y = size; return group(s);
      }
      default: {
        const mat = new T.MeshBasicMaterial({ color: new T.Color(C || '#000'), transparent: true, opacity: .35 });
        return group(mesh(geo('hz_v', () => new T.BoxGeometry(size * 2, .2, size * 2)), mat, 0, -.1, 0));
      }
    }
  };

  /* ---------- meta ---------- */
  Art.goal = function (def) {
    const C = def.color;
    const em = new T.MeshStandardMaterial({ color: new T.Color(C), emissive: new T.Color(C), emissiveIntensity: .5, roughness: .4, metalness: .3 });
    let g;
    switch (def.mesh) {
      case 'door':
        g = group(mesh(geo('g_d1', () => new T.BoxGeometry(2.4, 3.4, .4)), Art.mat('wood', '#7a4a22', { rough: .9 }), 0, 1.7, 0),
          mesh(geo('g_d2', () => new T.BoxGeometry(1.7, 2.7, .5)), em, 0, 1.5, .06),
          mesh(geo('g_d3', () => new T.SphereGeometry(.14, 8, 6)), Art.mat('gold', '#ffc247', { metal: .8, rough: .25 }), .6, 1.5, .3));
        break;
      case 'flag':
        g = group(mesh(geo('g_f1', () => new T.CylinderGeometry(.08, .1, 5, 7)), Art.mat('metal', '#c8d0dc', { metal: .7, rough: .35 }), 0, 2.5, 0),
          mesh(geo('g_f2', () => new T.PlaneGeometry(1.8, 1.1)), new T.MeshStandardMaterial({ color: new T.Color(C), side: T.DoubleSide, roughness: .8 }), .95, 4.2, 0));
        g.userData.wave = g.children[1];
        break;
      case 'portal':
        g = group(mesh(geo('g_p1', () => new T.TorusGeometry(1.7, .26, 12, 30)), em, 0, 2, 0),
          mesh(geo('g_p2', () => new T.CircleGeometry(1.6, 26)), new T.MeshBasicMaterial({ color: new T.Color('#00e5ff'), transparent: true, opacity: .45, side: T.DoubleSide }), 0, 2, 0));
        g.userData.spinY = g.children[0];
        break;
      case 'castle':
        g = group(mesh(geo('g_c1', () => new T.BoxGeometry(4, 3, 3)), Art.mat('stone', '#c8c8d0', { rough: .95 }), 0, 1.5, 0),
          mesh(geo('g_c2', () => new T.CylinderGeometry(.7, .8, 3.6, 8)), Art.mat('stone', '#c8c8d0', { rough: .95 }), -2, 1.8, 0),
          mesh(geo('g_c3', () => new T.CylinderGeometry(.7, .8, 3.6, 8)), Art.mat('stone', '#c8c8d0', { rough: .95 }), 2, 1.8, 0),
          mesh(geo('g_c4', () => new T.ConeGeometry(.95, 1.4, 8)), em, -2, 4.2, 0),
          mesh(geo('g_c5', () => new T.ConeGeometry(.95, 1.4, 8)), em, 2, 4.2, 0));
        break;
      case 'bigstar':
        g = group(mesh(geo('g_s', () => new T.ExtrudeGeometry(new T.Shape(starShape(1.5, .65, 5)), { depth: .5, bevelEnabled: false })), em, 0, 2.4, 0));
        g.userData.spinY = g.children[0];
        break;
      case 'ship':
        g = group(mesh(geo('g_sh1', () => new T.ConeGeometry(1, 3.2, 10)), Art.mat('metal', '#c0d0e8', { metal: .6, rough: .3 }), 0, 2.4, 0),
          mesh(geo('g_sh2', () => new T.CylinderGeometry(.5, .8, .6, 10)), em, 0, .6, 0));
        break;
      default:
        g = group(mesh(geo('g_x', () => new T.TorusKnotGeometry(.9, .28, 60, 8)), em, 0, 1.6, 0));
        g.userData.spinY = g.children[0];
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.userData.goal = true;
    return g;
  };

  /* ---------- jugador / enemigo como billboard + sombra ---------- */
  Art.actor = function (def, kind, h) {
    h = h || 1.7;
    const g = new T.Group();
    const sp = new T.Sprite(Art.spriteMat(def, kind, 160));
    sp.scale.set(h * .95, h * .95, 1);
    sp.position.y = h * .5;
    sp.center.set(.5, .5);
    g.add(sp);
    const sh = new T.Mesh(geo('shadowDisc', () => new T.CircleGeometry(.45, 18)),
      new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .3, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
    g.userData.sprite = sp; g.userData.shadow = sh; g.userData.height = h;
    return g;
  };

  /* ---------- proyectil 3D ---------- */
  Art.projectile = function (kind, color) {
    const C = color || '#ffd24a';
    if (kind === 'acorn') return group(mesh(geo('p_ac1', () => new T.SphereGeometry(.22, 9, 7)), Art.mat('wood', '#c98b4a', { rough: .8 }), 0, 0, 0), mesh(geo('p_ac2', () => new T.SphereGeometry(.24, 9, 5, 0, H.TAU, 0, Math.PI / 2)), Art.mat('wood', '#7a4a1e', { rough: .9 }), 0, .1, 0));
    if (kind === 'stone') return group(mesh(geo('p_st', () => jitterGeometry(new T.DodecahedronGeometry(.26, 0), .07, 5)), Art.mat('rock', '#8b8b93', { flat: true, rough: 1 }), 0, 0, 0));
    if (kind === 'egg') return group(mesh(geo('p_eg', () => new T.SphereGeometry(.24, 10, 8)), Art.mat('snow', '#fff6e8', { rough: .6 }), 0, 0, 0));
    if (kind === 'rocket') { const g = group(mesh(geo('p_ro', () => new T.CapsuleGeometry(.16, .5, 4, 8)), Art.mat('metal', '#c8d0dc', { metal: .6, rough: .3 }), 0, 0, 0), mesh(geo('p_ro2', () => new T.ConeGeometry(.16, .3, 8)), new T.MeshBasicMaterial({ color: 0xff5a1e }), 0, .45, 0)); return g; }
    if (kind === 'arrow') { const g = group(mesh(geo('p_ar', () => new T.CylinderGeometry(.04, .04, 1, 5)), Art.mat('wood', '#9a7040', { noTex: true }), 0, 0, 0)); g.children[0].rotation.x = Math.PI / 2; return g; }
    /* energía */
    const m = new T.MeshBasicMaterial({ color: new T.Color(C), transparent: true, opacity: .95, blending: T.AdditiveBlending, depthWrite: false });
    const g = group(mesh(geo('p_en', () => new T.SphereGeometry(.2, 10, 8)), m, 0, 0, 0));
    const l = new T.PointLight(new T.Color(C), 3, 6, 2); g.add(l);
    return g;
  };

  /* ===================================================================
     ESTRUCTURAS VOXEL (destructibles)
     =================================================================== */
  function ring(arr, cx, cz, y, w, d, mat, skipDoor) {
    const x0 = -(w - 1) / 2, z0 = -(d - 1) / 2;
    for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) {
      const edge = x === 0 || z === 0 || x === w - 1 || z === d - 1;
      if (!edge) continue;
      if (skipDoor && z === d - 1 && Math.abs(x - (w - 1) / 2) < 1 && y < 3) continue;
      arr.push({ x: cx + x0 + x, y: y, z: cz + z0 + z, m: mat });
    }
  }
  function boxV(arr, cx, cz, y0, w, h, d, mat, hollow) {
    for (let y = 0; y < h; y++) {
      if (hollow) ring(arr, cx, cz, y0 + y, w, d, mat, true);
      else {
        const x0 = -(w - 1) / 2, z0 = -(d - 1) / 2;
        for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) arr.push({ x: cx + x0 + x, y: y0 + y, z: cz + z0 + z, m: mat });
      }
    }
  }

  Art.voxels = function (type, mat, seed) {
    const def = UF.STRUCTURES[type] || UF.STRUCTURES.torre;
    mat = mat && mat !== 'mixed' ? mat : def.block;
    if (mat === 'mixed') mat = H.pick(['wood', 'stone', 'ice', 'brick'], H.mulberry(seed || 1));
    const a = [], rnd = H.mulberry(seed || 7);
    const W = def.w, Hh = def.h, D = def.d;
    switch (def.pattern) {
      case 'tower':
        for (let y = 0; y < Hh; y++) ring(a, 0, 0, y, W, D, y % 4 === 3 ? 'wood' : mat, y < 3);
        for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) a.push({ x, y: Hh, z, m: mat });
        break;
      case 'wall':
        boxV(a, 0, 0, 0, W, Hh, D, mat, false);
        for (let i = 0; i < 3; i++) a.push({ x: -W / 2 + 1 + i * (W - 2) / 2, y: Hh, z: 0, m: 'wood' });
        break;
      case 'castle':
        for (let y = 0; y < Hh - 4; y++) ring(a, 0, 0, y, W, D, mat, y < 3);
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => {
          for (let y = 0; y < Hh; y++) { a.push({ x: c[0] * (W / 2 - .5), y, z: c[1] * (D / 2 - .5), m: mat }); }
          a.push({ x: c[0] * (W / 2 - .5), y: Hh, z: c[1] * (D / 2 - .5), m: 'brick' });
          a.push({ x: c[0] * (W / 2 - .5), y: Hh + 1, z: c[1] * (D / 2 - .5), m: 'brick' });
        });
        for (let y = Hh - 4; y < Hh - 1; y++) ring(a, 0, 0, y, W - 2, D - 2, 'wood', false);
        break;
      case 'house':
        for (let y = 0; y < 3; y++) ring(a, 0, 0, y, W, D, mat, y < 2);
        for (let i = 0; i < Math.ceil(W / 2); i++) {
          const w = W - i * 2; if (w <= 0) break;
          const x0 = -(w - 1) / 2;
          for (let x = 0; x < w; x++) for (let z = -(D - 1) / 2; z <= (D - 1) / 2; z += (D - 1)) a.push({ x: x0 + x, y: 3 + i, z, m: 'brick' });
          if (i === Math.ceil(W / 2) - 1) for (let x = 0; x < w; x++) for (let z = 0; z < D; z++) a.push({ x: x0 + x, y: 3 + i, z: z - (D - 1) / 2, m: 'brick' });
        }
        break;
      case 'pyramid':
        for (let y = 0; y < Hh; y++) { const s = W - y * 2; if (s <= 0) break; boxV(a, 0, 0, y, s, 1, s, mat, false); }
        break;
      case 'bridge':
        for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) a.push({ x: x - (W - 1) / 2, y: 3, z: z - (D - 1) / 2, m: 'wood' });
        for (let x = 0; x < W; x += 2) { a.push({ x: x - (W - 1) / 2, y: 0, z: 0, m: mat }); a.push({ x: x - (W - 1) / 2, y: 1, z: 0, m: mat }); a.push({ x: x - (W - 1) / 2, y: 2, z: 0, m: mat }); }
        for (let x = 0; x < W; x++) { a.push({ x: x - (W - 1) / 2, y: 4, z: -(D - 1) / 2, m: 'wood' }); a.push({ x: x - (W - 1) / 2, y: 4, z: (D - 1) / 2, m: 'wood' }); }
        break;
      case 'temple':
        boxV(a, 0, 0, 0, W, 1, D, mat, false);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
          const x = (i % 2 ? 1 : -1) * (W / 2 - 1), z = (j - 1) * (D / 2 - 1);
          for (let y = 1; y < Hh - 1; y++) a.push({ x, y, z, m: mat });
        }
        boxV(a, 0, 0, Hh - 1, W, 1, D, mat, false);
        break;
      case 'hut':
        for (let y = 0; y < 2; y++) ring(a, 0, 0, y, W, D, mat, y < 2);
        for (let i = 0; i < 3; i++) { const s = W - i * 2; if (s <= 0) break; boxV(a, 0, 0, 2 + i, s, 1, s, 'wood', false); }
        break;
      case 'factory':
        boxV(a, 0, 0, 0, W, Hh - 2, D, mat, true);
        boxV(a, 0, 0, Hh - 2, W, 2, D, mat, false);
        for (let y = 0; y < 4; y++) { a.push({ x: W / 2 - 1, y: Hh + y, z: -D / 2 + 1, m: 'metal' }); }
        break;
      case 'nest':
        for (let y = 0; y < Hh; y++) {
          const r = W / 2 - y * .25;
          for (let i = 0; i < 14; i++) {
            const ang = i / 14 * H.TAU + y * .2;
            a.push({ x: Math.round(Math.cos(ang) * r), y, z: Math.round(Math.sin(ang) * r), m: 'wood' });
          }
        }
        break;
      case 'mountain':
        for (let y = 0; y < Hh; y++) { const s = Math.max(1, W - y * 1.4) | 0; boxV(a, 0, 0, y, s, 1, s, y > Hh - 3 ? 'nieve' : mat, false); }
        break;
      case 'fortress':
        for (let y = 0; y < Hh; y++) ring(a, 0, 0, y, W, D, mat, y < 3);
        for (let x = -(W - 1) / 2; x <= (W - 1) / 2; x += 2) { a.push({ x, y: Hh, z: -(D - 1) / 2, m: mat }); a.push({ x, y: Hh, z: (D - 1) / 2, m: mat }); }
        for (let z = -(D - 1) / 2; z <= (D - 1) / 2; z += 2) { a.push({ x: -(W - 1) / 2, y: Hh, z, m: mat }); a.push({ x: (W - 1) / 2, y: Hh, z, m: mat }); }
        break;
      case 'skyscraper':
        boxV(a, 0, 0, 0, W, Hh, D, 'glass', true);
        for (let y = 0; y < Hh; y += 3) boxV(a, 0, 0, y, W, 1, D, 'metal', false);
        break;
      case 'barn':
        boxV(a, 0, 0, 0, W, Hh - 2, D, 'wood', true);
        for (let y = 0; y < 2; y++) boxV(a, 0, 0, Hh - 2 + y, W - y * 2, 1, D - y * 2, 'brick', false);
        for (let x = -(W - 1) / 2; x <= (W - 1) / 2; x++) a.push({ x, y: Hh - 3, z: (D - 1) / 2, m: 'wood' });
        break;
      case 'silo':
        for (let y = 0; y < Hh; y++) {
          const s = y > Hh - 3 ? 1 : 2;
          for (let x = -s; x <= s; x++) for (let z = -s; z <= s; z++) {
            if (Math.abs(x) === s && Math.abs(z) === s) continue;
            a.push({ x, y, z, m: 'metal' });
          }
        }
        a.push({ x: 0, y: Hh, z: 0, m: 'metal' });
        break;
      case 'windmill':
        for (let y = 0; y < Hh - 2; y++) ring(a, 0, 0, y, W, D, 'wood', y < 3);
        for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) a.push({ x, y: Hh - 2, z, m: 'wood' });
        for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) {
          if (Math.abs(x) + Math.abs(z) > 3) continue;
          a.push({ x, y: Hh - 1, z, m: 'wood' });
        }
        for (let i = 0; i < 4; i++) {
          const ang = i / 4 * H.TAU;
          a.push({ x: Math.round(Math.cos(ang) * 3), y: Hh, z: Math.round(Math.sin(ang) * 3), m: 'wood' });
          a.push({ x: Math.round(Math.cos(ang) * 2), y: Hh + 1, z: Math.round(Math.sin(ang) * 2), m: 'wood' });
        }
        break;
      case 'lighthouse':
        for (let y = 0; y < Hh - 2; y++) {
          const s = y % 3 === 2 ? 1 : 2;
          for (let x = -s; x <= s; x++) for (let z = -s; z <= s; z++) {
            if (Math.abs(x) === s && Math.abs(z) === s) continue;
            a.push({ x, y, z, m: y % 3 === 2 ? 'ladrillo' : 'brick' });
          }
        }
        for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) a.push({ x, y: Hh - 2, z, m: 'glass' });
        a.push({ x: 0, y: Hh - 1, z: 0, m: 'neon' });
        a.push({ x: 0, y: Hh, z: 0, m: 'metal' });
        break;
      case 'volcano':
        for (let y = 0; y < Hh; y++) {
          const s = Math.max(2, Math.round(W * (1 - y / (Hh + 2))));
          for (let x = -s; x <= s; x++) for (let z = -s; z <= s; z++) {
            const d = Math.sqrt(x * x + z * z);
            if (d > s) continue;
            if (d > s - 1.4 && y > Hh - 4) continue;
            a.push({ x, y, z, m: y > Hh - 3 ? 'obsidiana' : 'roca' });
          }
        }
        for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) a.push({ x, y: Hh - 1, z, m: 'lava' });
        break;
      case 'pier':
        for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) a.push({ x: x - (W - 1) / 2, y: 2, z: z - (D - 1) / 2, m: 'wood' });
        for (let x = 0; x < W; x += 3) for (let y = 0; y < 2; y++) a.push({ x: x - (W - 1) / 2, y, z: 0, m: 'stone' });
        break;
      case 'arcade':
        boxV(a, 0, 0, 0, W, 1, D, mat, false);
        for (let x = -(W - 1) / 2; x <= (W - 1) / 2; x += 3) {
          for (let y = 1; y < Hh; y++) a.push({ x, y, z: 0, m: mat });
        }
        for (let x = -(W - 1) / 2; x <= (W - 1) / 2; x += 3) {
          for (let y = 1; y < Hh; y++) a.push({ x, y, z: 0, m: mat });
          a.push({ x, y: Hh, z: 0, m: 'brick' });
        }
        break;
      case 'cabin':
        for (let y = 0; y < 2; y++) ring(a, 0, 0, y, W, D, 'wood', y < 2);
        for (let i = 0; i < 3; i++) { const s = W - i * 2; if (s <= 0) break; boxV(a, 0, 0, 2 + i, s, 1, s, 'teja', false); }
        a.push({ x: 0, y: 1, z: (D - 1) / 2, m: 'wood' });
        break;
      case 'watertower':
        for (let y = 0; y < Hh - 3; y++) {
          const s = y % 2 === 0 ? 1 : 2;
          for (let x = -s; x <= s; x++) for (let z = -s; z <= s; z++) {
            if (Math.abs(x) === s && Math.abs(z) === s) continue;
            a.push({ x, y, z, m: 'metal' });
          }
        }
        boxV(a, 0, 0, Hh - 3, W, 3, D, 'metal', true);
        a.push({ x: 0, y: Hh, z: 0, m: 'neon' });
        break;
      case 'fountain':
        ring(a, 0, 0, 0, W, D, 'marble', true);
        for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
          const dx = x - (W - 1) / 2, dz = z - (D - 1) / 2;
          if (Math.sqrt(dx * dx + dz * dz) > W / 2 - .6) continue;
          a.push({ x, y: 0, z, m: 'agua' });
        }
        a.push({ x: 0, y: 0, z: 0, m: 'marble' });
        a.push({ x: 0, y: 1, z: 0, m: 'marble' });
        break;
      default: {
        const h = Hh;
        for (let y = 0; y < h; y++) {
          const w = Math.max(1, W - ((rnd() * 2) | 0)), d = Math.max(1, D - ((rnd() * 2) | 0));
          ring(a, ((rnd() * 2) | 0) - 1, ((rnd() * 2) | 0) - 1, y, w, d, H.pick(['wood', 'stone', 'ice', 'brick', 'glass'], rnd), y < 2);
        }
      }
    }
    /* dedupe */
    const seen = {}, out = [];
    a.forEach(v => { const k = v.x + ',' + v.y + ',' + v.z; if (!seen[k]) { seen[k] = 1; out.push(v); } });
    return out;
  };

  Art.blockMat = (matId) => {
    const def = UF.BLOCKS[matId] || UF.BLOCKS.wood;
    const o = {
      rough: matId === 'metal' ? .45 : matId === 'glass' || matId === 'ice' ? .12 : .85,
      metal: matId === 'metal' ? .65 : .05,
      transparent: matId === 'glass' || matId === 'ice',
      opacity: matId === 'glass' ? .55 : matId === 'ice' ? .82 : 1
    };
    if (def.emissive) { o.emissive = def.emissive; o.emissiveInt = .7; }
    return Art.mat(def.tex || 'wood', def.color, o);
  };

  /* hoja de sprites (export PNG) */
  Art.spriteSheet = (spec) => {
    const items = [];
    const th = UF.THEMES[spec.theme] || UF.THEMES.bosque;
    items.push({ name: 'jugador_' + spec.player.type, c: Art.billboardCanvas(UF.PLAYERS[spec.player.type], KIND_ALIAS[spec.player.type] || 'hero', 128) });
    (spec.enemies || []).forEach(e => { const d = UF.ENEMIES[e.type]; if (d) items.push({ name: 'enemigo_' + e.type, c: Art.billboardCanvas(d, KIND_ALIAS[e.type] || 'imp', 128) }); });
    (spec.collectibles || []).forEach(c => { const d = UF.COLLECTIBLES[c.type]; if (d) items.push({ name: 'icono_' + c.type, c: Art.icon(d.mesh || 'coin', 128, d.color) }); });
    (spec.hazards || []).forEach(h => { const d = UF.HAZARDS[h.type]; if (d) items.push({ name: 'peligro_' + h.type, c: Art.icon('spike', 128, d.color) }); });
    items.push({ name: 'fondo_' + spec.theme, c: Art.background(spec.theme, 256, 144, 3) });
    const cols = 6, cell = 128;
    const rows = Math.ceil(items.length / cols);
    const c = H.canvas(cols * cell, rows * cell), g = H.ctx2d(c);
    g.fillStyle = '#0a0d14'; g.fillRect(0, 0, c.width, c.height);
    items.forEach((it, i) => { g.drawImage(it.c, (i % cols) * cell, ((i / cols) | 0) * cell, cell, cell); g.strokeStyle = '#22304a'; g.strokeRect((i % cols) * cell + .5, ((i / cols) | 0) * cell + .5, cell - 1, cell - 1); });
    return { canvas: c, items: items };
  };

  Art.clearCache = () => { cache.tex = {}; cache.bill = {}; cache.icon = {}; cache.bg = {}; };
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["art.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

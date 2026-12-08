/* ===================================================================
   ULTRAFORGE · modeler.js — modelador 3D paramétrico real
   Núcleo (UFModel): operaciones, geometría, materiales, OBJ/MTL/STL/JSON.
   El núcleo corre también en el juego exportado (sin paneles).
   Panel (P.buildModeler): taller con vista 3D, inspector y biblioteca.
   Topes del portátil (8 GB): 64 piezas · 200.000 triángulos por modelo.
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, T = W.THREE;
  const M = {};
  W.UFModel = M;

  M.MAX_PARTS = 64;
  M.MAX_TRIS = 200000;
  M.VERSION = 1;

  /* ===================================================================
     ESQUEMAS DE PARÁMETROS (generan el inspector automáticamente)
     =================================================================== */
  const TEX_KINDS = [
    { id: '', label: 'Liso (sin textura)' }, { id: 'grass', label: 'Hierba' },
    { id: 'wood', label: 'Madera' }, { id: 'brick', label: 'Ladrillo' },
    { id: 'concrete', label: 'Hormigón' }, { id: 'metal', label: 'Metal' },
    { id: 'sand', label: 'Arena' }, { id: 'snow', label: 'Nieve' },
    { id: 'rock', label: 'Roca' }, { id: 'tech', label: 'Tecnología' },
    { id: 'lava', label: 'Lava' }, { id: 'gold', label: 'Oro' }, { id: 'ice', label: 'Hielo' }
  ];
  M.TEX_KINDS = TEX_KINDS;

  const LATHE_PRESETS = {
    vaso: [[0, 0], [.55, 0], [.6, .05], [.65, .5], [.7, 1], [.72, 1.05], [.62, 1.05], [.58, .5], [.5, .1], [0, .1]],
    botella: [[0, 0], [.5, 0], [.55, .05], [.55, .9], [.45, 1.1], [.2, 1.3], [.18, 1.6], [.22, 1.65], [.22, 1.8], [.16, 1.85], [0, 1.85]],
    jarron: [[0, 0], [.45, 0], [.6, .1], [.75, .5], [.7, .9], [.45, 1.2], [.35, 1.35], [.4, 1.5], [.5, 1.55], [.45, 1.6], [.3, 1.58]],
    peon: [[0, 0], [.6, 0], [.6, .08], [.35, .15], [.25, .5], [.3, .7], [.45, .85], [.45, 1], [.2, 1.05], [.32, 1.15], [.35, 1.35], [.25, 1.55], [0, 1.65]],
    plato: [[0, 0], [.7, 0], [.9, .05], [1, .15], [1, .2], [.9, .22], [.75, .12], [0, .1]]
  };
  M.LATHE_PRESETS = LATHE_PRESETS;

  /* cada schema: {k, label, min, max, step, def, int?, kind?: 'sel'|'text', opts?} */
  M.OPS = {
    box: {
      label: 'Caja', icon: '🧊',
      params: [
        { k: 'w', label: 'Ancho', min: .1, max: 20, step: .1, def: 2 },
        { k: 'h', label: 'Alto', min: .1, max: 20, step: .1, def: 2 },
        { k: 'd', label: 'Fondo', min: .1, max: 20, step: .1, def: 2 }
      ],
      build: p => new T.BoxGeometry(p.w, p.h, p.d)
    },
    sphere: {
      label: 'Esfera', icon: '🔮',
      params: [
        { k: 'r', label: 'Radio', min: .1, max: 10, step: .1, def: 1.2 },
        { k: 'ws', label: 'Segmentos horiz.', min: 6, max: 64, step: 1, def: 24, int: true },
        { k: 'hs', label: 'Segmentos vert.', min: 4, max: 48, step: 1, def: 16, int: true }
      ],
      build: p => new T.SphereGeometry(p.r, p.ws, p.hs)
    },
    cylinder: {
      label: 'Cilindro', icon: '🛢️',
      params: [
        { k: 'rt', label: 'Radio superior', min: 0, max: 10, step: .1, def: 1 },
        { k: 'rb', label: 'Radio inferior', min: .05, max: 10, step: .1, def: 1 },
        { k: 'h', label: 'Alto', min: .1, max: 20, step: .1, def: 2.5 },
        { k: 'seg', label: 'Lados', min: 3, max: 64, step: 1, def: 24, int: true }
      ],
      build: p => new T.CylinderGeometry(p.rt, p.rb, p.h, p.seg)
    },
    cone: {
      label: 'Cono', icon: '🔺',
      params: [
        { k: 'r', label: 'Radio', min: .1, max: 10, step: .1, def: 1.2 },
        { k: 'h', label: 'Alto', min: .1, max: 20, step: .1, def: 2.5 },
        { k: 'seg', label: 'Lados', min: 3, max: 64, step: 1, def: 24, int: true }
      ],
      build: p => new T.ConeGeometry(p.r, p.h, p.seg)
    },
    torus: {
      label: 'Toro / anillo', icon: '🍩',
      params: [
        { k: 'R', label: 'Radio mayor', min: .2, max: 10, step: .1, def: 1.5 },
        { k: 'r', label: 'Grosor tubo', min: .05, max: 4, step: .05, def: .5 },
        { k: 'seg', label: 'Segmentos anillo', min: 8, max: 96, step: 1, def: 40, int: true },
        { k: 'tub', label: 'Segmentos tubo', min: 6, max: 32, step: 1, def: 14, int: true },
        { k: 'arc', label: 'Arco (grados)', min: 30, max: 360, step: 5, def: 360 }
      ],
      build: p => new T.TorusGeometry(p.R, p.r, p.tub, p.seg, H.rad(p.arc))
    },
    capsule: {
      label: 'Cápsula', icon: '💊',
      params: [
        { k: 'r', label: 'Radio', min: .1, max: 6, step: .1, def: .8 },
        { k: 'len', label: 'Largo central', min: .1, max: 12, step: .1, def: 1.6 },
        { k: 'seg', label: 'Lados', min: 6, max: 32, step: 1, def: 16, int: true },
        { k: 'rings', label: 'Anillos casquete', min: 2, max: 16, step: 1, def: 6, int: true }
      ],
      build: p => new T.CapsuleGeometry(p.r, p.len, p.rings, p.seg)
    },
    plane: {
      label: 'Plano', icon: '🟦',
      params: [
        { k: 'w', label: 'Ancho', min: .1, max: 40, step: .1, def: 4 },
        { k: 'h', label: 'Alto', min: .1, max: 40, step: .1, def: 4 },
        { k: 'seg', label: 'Subdivisiones', min: 1, max: 48, step: 1, def: 1, int: true }
      ],
      build: p => new T.PlaneGeometry(p.w, p.h, p.seg, p.seg)
    },
    extrude: {
      label: 'Extruir forma', icon: '⭐',
      params: [
        { k: 'shape', label: 'Forma', kind: 'sel', def: 'star', opts: [{ id: 'star', label: 'Estrella' }, { id: 'heart', label: 'Corazón' }, { id: 'polygon', label: 'Polígono' }, { id: 'cross', label: 'Cruz' }] },
        { k: 'size', label: 'Tamaño', min: .2, max: 8, step: .1, def: 1.5 },
        { k: 'points', label: 'Puntas / lados', min: 3, max: 12, step: 1, def: 5, int: true },
        { k: 'depth', label: 'Grosor', min: .05, max: 8, step: .05, def: .6 },
        { k: 'bevel', label: 'Bisel', min: 0, max: .8, step: .02, def: .08 }
      ],
      build: p => {
        const g = new T.ExtrudeGeometry(shape2D(p.shape, p.size, p.points), {
          depth: p.depth, bevelEnabled: p.bevel > 0, bevelThickness: p.bevel,
          bevelSize: p.bevel * .8, bevelSegments: 2, curveSegments: 10
        });
        g.center(); return g;
      }
    },
    lathe: {
      label: 'Torno (revolución)', icon: '🏺',
      params: [
        { k: 'preset', label: 'Perfil', kind: 'sel', def: 'jarron', opts: [{ id: 'vaso', label: 'Vaso' }, { id: 'botella', label: 'Botella' }, { id: 'jarron', label: 'Jarrón' }, { id: 'peon', label: 'Peón' }, { id: 'plato', label: 'Plato' }, { id: 'custom', label: 'Personalizado' }] },
        { k: 'profile', label: 'Perfil propio (r,y; r,y…)', kind: 'text', def: '0,0; 1,0; 1.2,.5; .8,1.5; .5,2; 0,2.1' },
        { k: 'scale', label: 'Escala', min: .2, max: 6, step: .1, def: 1.6 },
        { k: 'seg', label: 'Segmentos', min: 6, max: 96, step: 1, def: 32, int: true }
      ],
      build: p => {
        let pairs = LATHE_PRESETS[p.preset];
        if (p.preset === 'custom' || !pairs) pairs = parseProfile(p.profile) || LATHE_PRESETS.jarron;
        const pts = pairs.map(q => new T.Vector2(Math.max(0, q[0]) * p.scale, q[1] * p.scale));
        return new T.LatheGeometry(pts, p.seg);
      }
    },
    gear: {
      label: 'Engranaje', icon: '⚙️',
      params: [
        { k: 'teeth', label: 'Dientes', min: 5, max: 40, step: 1, def: 12, int: true },
        { k: 'radius', label: 'Radio', min: .3, max: 8, step: .1, def: 1.6 },
        { k: 'toothH', label: 'Alto diente', min: .05, max: 2, step: .05, def: .35 },
        { k: 'thickness', label: 'Grosor', min: .05, max: 4, step: .05, def: .5 },
        { k: 'holeR', label: 'Agujero central', min: 0, max: 6, step: .05, def: .5 }
      ],
      build: p => {
        const shape = new T.Shape(), R = p.radius, w = H.TAU / p.teeth;
        for (let i = 0; i < p.teeth; i++) {
          const a = i * w;
          const seq = [[a, R], [a + w * .3, R], [a + w * .38, R + p.toothH], [a + w * .62, R + p.toothH], [a + w * .7, R], [a + w, R]];
          seq.forEach((q, j) => { const x = Math.cos(q[0]) * q[1], y = Math.sin(q[0]) * q[1]; (i === 0 && j === 0) ? shape.moveTo(x, y) : shape.lineTo(x, y); });
        }
        shape.closePath();
        if (p.holeR > .02) { const hole = new T.Path(); hole.absarc(0, 0, Math.min(p.holeR, R * .85), 0, H.TAU, true); shape.holes.push(hole); }
        const g = new T.ExtrudeGeometry(shape, { depth: p.thickness, bevelEnabled: false, curveSegments: 4 });
        g.center(); return g;
      }
    },
    spring: {
      label: 'Muelle / hélice', icon: '🌀',
      params: [
        { k: 'R', label: 'Radio espira', min: .2, max: 5, step: .1, def: 1 },
        { k: 'wire', label: 'Grosor alambre', min: .04, max: 1, step: .02, def: .16 },
        { k: 'turns', label: 'Vueltas', min: 1, max: 20, step: 1, def: 6, int: true },
        { k: 'h', label: 'Alto', min: .2, max: 15, step: .1, def: 3 }
      ],
      build: p => {
        const n = Math.max(24, (p.turns | 0) * 24), pts = [];
        for (let i = 0; i <= n; i++) { const t = i / n, a = t * p.turns * H.TAU; pts.push(new T.Vector3(Math.cos(a) * p.R, t * p.h - p.h / 2, Math.sin(a) * p.R)); }
        return new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, p.wire, 8, false);
      }
    },
    terrain: {
      label: 'Terreno', icon: '⛰️',
      params: [
        { k: 'size', label: 'Lado', min: 2, max: 60, step: 1, def: 16 },
        { k: 'seg', label: 'Resolución', min: 8, max: 128, step: 4, def: 48, int: true },
        { k: 'height', label: 'Altura máx.', min: 0, max: 20, step: .5, def: 4 },
        { k: 'rough', label: 'Rugosidad', min: .2, max: 3, step: .1, def: 1 },
        { k: 'seed', label: 'Semilla', min: 0, max: 99999, step: 1, def: 7, int: true }
      ],
      build: p => {
        const g = new T.PlaneGeometry(p.size, p.size, p.seg, p.seg);
        g.rotateX(-Math.PI / 2);
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), z = pos.getZ(i);
          pos.setY(i, H.fbm(x * .08 * p.rough + 10, z * .08 * p.rough + 10, 4, p.seed | 0) * p.height);
        }
        g.computeVertexNormals(); return g;
      }
    },
    rock: {
      label: 'Roca', icon: '🪨',
      params: [
        { k: 'r', label: 'Radio', min: .2, max: 8, step: .1, def: 1.2 },
        { k: 'detail', label: 'Detalle', min: 0, max: 3, step: 1, def: 1, int: true },
        { k: 'jitter', label: 'Irregularidad', min: 0, max: 1, step: .05, def: .4 },
        { k: 'seed', label: 'Semilla', min: 0, max: 99999, step: 1, def: 3, int: true }
      ],
      build: p => {
        const g = new T.IcosahedronGeometry(p.r, p.detail | 0);
        const pos = g.attributes.position, seen = {}, jit = p.jitter * p.r * .45;
        /* los poliedros duplican vértices: se jitteriza por posición única para
           que la malla quede cerrada (watertight) y sirva para imprimir en 3D */
        for (let i = 0; i < pos.count; i++) {
          const key = pos.getX(i).toFixed(4) + ',' + pos.getY(i).toFixed(4) + ',' + pos.getZ(i).toFixed(4);
          if (!seen[key]) {
            const rnd = H.mulberry((p.seed | 0) + strHash(key));
            seen[key] = [(rnd() - .5) * 2 * jit, (rnd() - .5) * 2 * jit, (rnd() - .5) * 2 * jit];
          }
          const d = seen[key];
          pos.setXYZ(i, pos.getX(i) + d[0], pos.getY(i) + d[1], pos.getZ(i) + d[2]);
        }
        g.computeVertexNormals(); return g;
      }
    }
  };
  M.OP_LIST = Object.keys(M.OPS).map(k => Object.assign({ id: k }, M.OPS[k]));

  function strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h | 0; }
  function parseProfile(txt) {
    const out = [];
    String(txt || '').split(';').forEach(chunk => {
      const m = chunk.split(',').map(v => parseFloat(v));
      if (m.length >= 2 && isFinite(m[0]) && isFinite(m[1])) out.push([m[0], m[1]]);
    });
    return out.length >= 2 ? out : null;
  }
  function shape2D(kind, size, points) {
    const s = new T.Shape(), n = Math.max(3, points | 0);
    if (kind === 'heart') {
      const k = size / 25;
      s.moveTo(5 * k, 5 * k);
      s.bezierCurveTo(5 * k, 5 * k, 4 * k, 0, 0, 0);
      s.bezierCurveTo(-6 * k, 0, -6 * k, 7 * k, -6 * k, 7 * k);
      s.bezierCurveTo(-6 * k, 11 * k, -3 * k, 15.4 * k, 5 * k, 19 * k);
      s.bezierCurveTo(12 * k, 15.4 * k, 16 * k, 11 * k, 16 * k, 7 * k);
      s.bezierCurveTo(16 * k, 7 * k, 16 * k, 0, 10 * k, 0);
      s.bezierCurveTo(7 * k, 0, 5 * k, 5 * k, 5 * k, 5 * k);
    } else if (kind === 'cross') {
      const a = size, b = size * .35;
      [[-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b]].forEach((q, i) => i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]));
      s.closePath();
    } else if (kind === 'polygon') {
      for (let i = 0; i < n; i++) { const a = i / n * H.TAU - Math.PI / 2, x = Math.cos(a) * size, y = Math.sin(a) * size; i ? s.lineTo(x, y) : s.moveTo(x, y); }
      s.closePath();
    } else { /* star */
      for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * H.TAU - Math.PI / 2, r = i % 2 ? size * .45 : size, x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
      s.closePath();
    }
    return s;
  }

  /* ===================================================================
     MODELO / PIEZAS
     =================================================================== */
  M.defaultParams = function (op) {
    const def = (M.OPS[op] || M.OPS.box).params, out = {};
    def.forEach(s => { out[s.k] = s.def; });
    return out;
  };
  M.newModel = function (name) {
    return { v: M.VERSION, id: H.uid('mdl'), name: name || 'Modelo', parts: [], created: Date.now(), modified: Date.now() };
  };
  M.newPart = function (op, name) {
    op = M.OPS[op] ? op : 'box';
    return {
      id: H.uid('p'), name: name || (M.OPS[op].label), op: op,
      params: M.defaultParams(op), pos: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1],
      mat: { color: '#7c8aa0', rough: .75, metal: .1, emissive: '#000000', emissiveInt: 0, opacity: 1, flat: false, tex: '' },
      visible: true, _rev: 1
    };
  };
  M.validateParams = function (op, params) {
    const schema = (M.OPS[op] || M.OPS.box).params, src = params || {}, out = {};
    schema.forEach(s => {
      let v = src[s.k];
      if (s.kind === 'sel') { out[s.k] = s.opts.some(o => o.id === v) ? v : s.def; }
      else if (s.kind === 'text') { out[s.k] = v === undefined ? s.def : String(v).slice(0, 2000); }
      else {
        v = parseFloat(v); if (!isFinite(v)) v = s.def;
        v = H.clamp(v, s.min, s.max);
        out[s.k] = s.int ? Math.round(v) : H.round(v, 4);
      }
    });
    return out;
  };
  M.validate = function (model) {
    const m = model && typeof model === 'object' ? H.deepCopy(model) : M.newModel();
    m.v = M.VERSION;
    if (!m.id) m.id = H.uid('mdl');
    m.name = String(m.name || 'Modelo').slice(0, 80);
    m.created = m.created || Date.now(); m.modified = Date.now();
    const ids = {};
    m.parts = (Array.isArray(m.parts) ? m.parts : []).slice(0, M.MAX_PARTS).map(p => {
      p = p && typeof p === 'object' ? p : {};
      const op = M.OPS[p.op] ? p.op : 'box';
      let id = p.id && !ids[p.id] ? p.id : H.uid('p'); ids[id] = 1;
      const vec = (a, d) => [0, 1, 2].map(i => { const v = parseFloat(a && a[i]); return isFinite(v) ? v : d[i]; });
      return {
        id: id, name: String(p.name || M.OPS[op].label).slice(0, 60), op: op,
        params: M.validateParams(op, p.params),
        pos: vec(p.pos, [0, 0, 0]), rot: vec(p.rot, [0, 0, 0]), scale: vec(p.scale, [1, 1, 1]).map(v => H.clamp(v, .01, 50)),
        mat: Object.assign({ color: '#7c8aa0', rough: .75, metal: .1, emissive: '#000000', emissiveInt: 0, opacity: 1, flat: false, tex: '' }, p.mat || {}),
        visible: p.visible !== false, _rev: (p._rev | 0) || 1
      };
    });
    return m;
  };

  /* ===================================================================
     CONSTRUCCIÓN THREE
     =================================================================== */
  M.applyTransform = function (mesh, part) {
    mesh.position.set(part.pos[0], part.pos[1], part.pos[2]);
    mesh.rotation.set(H.rad(part.rot[0]), H.rad(part.rot[1]), H.rad(part.rot[2]));
    mesh.scale.set(part.scale[0], part.scale[1], part.scale[2]);
  };
  function partMaterial(part) {
    const m = part.mat || {}, opacity = m.opacity === undefined ? 1 : H.clamp(m.opacity, 0, 1);
    const opts = {
      rough: m.rough === undefined ? .75 : m.rough, metal: m.metal === undefined ? .1 : m.metal,
      emissive: m.emissive || '#000000', emissiveInt: m.emissiveInt || 0,
      flat: !!m.flat, transparent: opacity < 1, opacity: opacity
    };
    if (part.op === 'plane') opts.side = T.DoubleSide;
    if (m.tex && W.UFArt) return W.UFArt.mat(m.tex, m.color || '#7c8aa0', opts);
    return new T.MeshStandardMaterial({
      color: new T.Color(m.color || '#7c8aa0'), roughness: opts.rough, metalness: opts.metal,
      emissive: new T.Color(opts.emissive), emissiveIntensity: opts.emissiveInt,
      transparent: opts.transparent, opacity: opacity, flatShading: opts.flat, side: opts.side || T.FrontSide
    });
  }
  M.buildPart = function (part) {
    const op = M.OPS[part.op] || M.OPS.box;
    const geo = op.build(M.validateParams(part.op, part.params));
    const mesh = new T.Mesh(geo, partMaterial(part));
    mesh.name = part.name || part.op;
    mesh.userData.partId = part.id;
    mesh.userData.ownMat = !(part.mat && part.mat.tex && W.UFArt);
    mesh.castShadow = true; mesh.receiveShadow = true;
    M.applyTransform(mesh, part);
    return mesh;
  };
  M.build = function (model) {
    const g = new T.Group(); g.name = model.name || 'modelo';
    (model.parts || []).forEach(p => { if (p.visible !== false) g.add(M.buildPart(p)); });
    return g;
  };
  M.geoTris = function (geo) { return Math.round((geo.index ? geo.index.count : geo.attributes.position.count) / 3); };
  M.partTris = function (part) {
    const op = M.OPS[part.op] || M.OPS.box;
    const g = op.build(M.validateParams(part.op, part.params));
    const n = M.geoTris(g); g.dispose(); return n;
  };
  M.stats = function (model) {
    let tris = 0, parts = 0;
    (model.parts || []).forEach(p => { if (p.visible !== false) { tris += M.partTris(p); parts++; } });
    return { parts: parts, tris: tris };
  };

  /* ===================================================================
     EXPORTADORES (sin dependencias externas, funcionan offline)
     =================================================================== */
  const fnum = v => { const s = Number(v).toFixed(5); return s.replace(/\.?0+$/, '') || '0'; };
  const matId = p => 'm_' + String(p.id).replace(/[^a-zA-Z0-9_]/g, '_');

  M.toOBJ = function (model) {
    const group = M.build(model); group.updateMatrixWorld(true);
    const vL = [], nL = [], fL = [];
    let vOff = 1, nOff = 1;
    const v = new T.Vector3(), n = new T.Vector3();
    group.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal;
      const nm = o.matrixWorld, nmat = new T.Matrix3().getNormalMatrix(nm);
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(nm); vL.push('v ' + fnum(v.x) + ' ' + fnum(v.y) + ' ' + fnum(v.z)); }
      if (nor) for (let i = 0; i < nor.count; i++) { n.fromBufferAttribute(nor, i).applyMatrix3(nmat).normalize(); nL.push('vn ' + fnum(n.x) + ' ' + fnum(n.y) + ' ' + fnum(n.z)); }
      fL.push('usemtl ' + matId({ id: o.userData.partId }));
      const idx = g.index, tris = M.geoTris(g), hasN = !!nor;
      for (let t = 0; t < tris; t++) {
        const a = (idx ? idx.getX(t * 3) : t * 3), b = (idx ? idx.getX(t * 3 + 1) : t * 3 + 1), c = (idx ? idx.getX(t * 3 + 2) : t * 3 + 2);
        const fa = a + vOff, fb = b + vOff, fc = c + vOff;
        fL.push(hasN ? ('f ' + fa + '//' + (a + nOff) + ' ' + fb + '//' + (b + nOff) + ' ' + fc + '//' + (c + nOff)) : ('f ' + fa + ' ' + fb + ' ' + fc));
      }
      vOff += pos.count; nOff += nor ? nor.count : 0;
    });
    M.disposeGroup(group);
    return '# ULTRAFORGE modeler · ' + model.name + '\nmtllib ' + H.slug(model.name) + '.mtl\n' +
      vL.join('\n') + '\n' + nL.join('\n') + '\n' + fL.join('\n') + '\n';
  };
  M.toMTL = function (model) {
    let out = '# ULTRAFORGE modeler · ' + model.name + '\n';
    (model.parts || []).forEach(p => {
      const m = p.mat || {}, c = H.hexToRgb(m.color || '#7c8aa0').map(x => (x / 255).toFixed(4));
      const rough = m.rough === undefined ? .75 : m.rough;
      out += 'newmtl ' + matId(p) + '\nKd ' + c.join(' ') + '\nKa 0 0 0\nKs ' + (m.metal || 0).toFixed(3) + ' ' + (m.metal || 0).toFixed(3) + ' ' + (m.metal || 0).toFixed(3) +
        '\nNs ' + Math.round((1 - rough) * 900 + 10) + '\nd ' + (m.opacity === undefined ? 1 : m.opacity) + '\nillum 2\n';
      if (m.emissiveInt > 0) { const e = H.hexToRgb(m.emissive || '#000').map(x => (x / 255 * m.emissiveInt).toFixed(4)); out += 'Ke ' + e.join(' ') + '\n'; }
    });
    return out;
  };
  M.toSTL = function (model) {
    const group = M.build(model); group.updateMatrixWorld(true);
    const tris = [];
    const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), ab = new T.Vector3(), ac = new T.Vector3(), nrm = new T.Vector3();
    group.traverse(o => {
      if (!o.isMesh) return;
      const g = o.geometry, pos = g.attributes.position, idx = g.index, nm = o.matrixWorld, cnt = M.geoTris(g);
      for (let t = 0; t < cnt; t++) {
        const ia = idx ? idx.getX(t * 3) : t * 3, ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        a.fromBufferAttribute(pos, ia).applyMatrix4(nm);
        b.fromBufferAttribute(pos, ib).applyMatrix4(nm);
        c.fromBufferAttribute(pos, ic).applyMatrix4(nm);
        ab.subVectors(b, a); ac.subVectors(c, a); nrm.crossVectors(ab, ac).normalize();
        tris.push([nrm.x, nrm.y, nrm.z, a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z]);
      }
    });
    M.disposeGroup(group);
    const buf = new ArrayBuffer(84 + tris.length * 50), dv = new DataView(buf);
    const head = 'ULTRAFORGE modeler · ' + String(model.name || '').slice(0, 60);
    for (let i = 0; i < Math.min(80, head.length); i++) dv.setUint8(i, head.charCodeAt(i) & 0x7f);
    dv.setUint32(80, tris.length, true);
    let off = 84;
    tris.forEach(t => { for (let i = 0; i < 12; i++) { dv.setFloat32(off, t[i], true); off += 4; } dv.setUint16(off, 0, true); off += 2; });
    return buf;
  };
  M.toJSON = function (model) { return JSON.stringify(M.validate(model), null, 1); };
  M.disposeGroup = function (group) {
    group.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      if (o.userData.ownMat && o.material) o.material.dispose();
    });
  };

  /* ===================================================================
     PANEL DEL TALLER (sólo en el editor; el juego exportado no trae paneles)
     =================================================================== */
  if (W.UFPanels) {
    const P = W.UFPanels, UF = W.UF;
    const LS_KEY = 'ultraforge.modeler.v1', LS_LIB = 'ultraforge.modeler.lib';
    const LIB_PROYECTO = 'biblioteca-modelos';

    P.buildModeler = function (host) {
      H.clear(host);
      const wrap = H.el('div', { style: { display: 'flex', flexDirection: 'column', height: '100%', gap: '8px' } });
      host.appendChild(wrap);

      /* ---------- estado ---------- */
      let model = loadLS() || M.newModel('Mi modelo');
      if (!model.parts.length) model.parts.push(M.newPart('box'));
      let selId = model.parts[0].id;
      const undo = [], redo = [];
      let gestSnap = null;
      const meshMap = {};
      let dirty = true, libEntries = [];

      const snap = () => JSON.stringify(model);
      const selPart = () => model.parts.find(p => p.id === selId) || null;
      function pushUndo(s) { undo.push(s); if (undo.length > 60) undo.shift(); redo.length = 0; updateUndoBtns(); }
      function restore(s) { model = M.validate(JSON.parse(s)); if (!model.parts.some(p => p.id === selId)) selId = (model.parts[0] || {}).id; refresh(); renderOutliner(); renderInspector(); }
      function commit(fn) { const before = snap(); fn(); model.modified = Date.now(); if (overCap()) { model = M.validate(JSON.parse(before)); H.toast('⚠️ Tope de ' + M.MAX_TRIS.toLocaleString('es') + ' triángulos: cambio revertido', 'warn', 4000); } else pushUndo(before); refresh(); renderOutliner(); renderInspector(); }
      function live(fn, geo) { fn(); model.modified = Date.now(); if (geo) { const p = selPart(); if (p) p._rev = (p._rev | 0) + 1; } refresh(); }
      function beginGesture() { if (gestSnap === null) gestSnap = snap(); }
      function endGesture() { if (gestSnap === null) return; const before = gestSnap; gestSnap = null; if (before === snap()) return; if (overCap()) { model = M.validate(JSON.parse(before)); H.toast('⚠️ Tope de ' + M.MAX_TRIS.toLocaleString('es') + ' triángulos: cambio revertido', 'warn', 4000); refresh(); renderInspector(); } else pushUndo(before); }
      function overCap() { let t = 0; for (const id in meshMap) { const m = meshMap[id]; if (m.visible) t += M.geoTris(m.geometry); } return t > M.MAX_TRIS; }
      function saveLS() { try { localStorage.setItem(LS_KEY, JSON.stringify(model)); } catch (e) { } }
      function loadLS() { try { const s = localStorage.getItem(LS_KEY); return s ? M.validate(JSON.parse(s)) : null; } catch (e) { return null; } }

      /* ---------- barra superior ---------- */
      const bar = H.el('div', { class: 'row', style: { flexWrap: 'wrap', gap: '6px', alignItems: 'center' } });
      const nameInput = H.el('input', { type: 'text', value: model.name, style: { width: '180px', fontWeight: '700' } });
      nameInput.addEventListener('change', () => commit(() => { model.name = nameInput.value.slice(0, 80) || 'Modelo'; }));
      bar.appendChild(nameInput);
      bar.appendChild(P.btn('✨ Nuevo', 'xs', () => H.confirm('¿Empezar un modelo vacío? El actual queda en el taller hasta que lo guardes en la biblioteca.', () => { pushUndo(snap()); model = M.newModel('Modelo'); model.parts.push(M.newPart('box')); selId = model.parts[0].id; nameInput.value = model.name; refresh(); renderOutliner(); renderInspector(); })));
      const undoBtn = P.btn('↩', 'xs ghost', () => { if (!undo.length) return; redo.push(snap()); restore(undo.pop()); updateUndoBtns(); });
      const redoBtn = P.btn('↪', 'xs ghost', () => { if (!redo.length) return; undo.push(snap()); restore(redo.pop()); updateUndoBtns(); });
      bar.appendChild(undoBtn); bar.appendChild(redoBtn);
      function updateUndoBtns() { undoBtn.disabled = !undo.length; redoBtn.disabled = !redo.length; }
      bar.appendChild(P.btn('💾 Guardar en biblioteca', 'xs primary', saveToLibrary));
      const expSel = P.select([{ id: 'objzip', label: 'OBJ + MTL (ZIP)' }, { id: 'obj', label: 'OBJ' }, { id: 'stl', label: 'STL (impresión 3D)' }, { id: 'json', label: 'JSON (modelo)' }, { id: 'png', label: 'PNG (vista)' }], 'objzip', null);
      expSel.style.width = '160px';
      bar.appendChild(expSel);
      bar.appendChild(P.btn('⬇ Exportar', 'xs', doExport));
      bar.appendChild(P.btn('🌍 Colocar en el mundo', 'xs primary', placeInWorld));
      wrap.appendChild(bar);

      /* ---------- columnas ---------- */
      const cols = H.el('div', { class: 'cols', style: { flex: '1', minHeight: '0' } });
      wrap.appendChild(cols);
      const left = H.el('div', { class: 'pane', style: { flex: '0 0 250px', display: 'flex', flexDirection: 'column' } });
      const center = H.el('div', { style: { flex: '1', display: 'flex', flexDirection: 'column', minWidth: '0' } });
      const right = H.el('div', { class: 'pane right', style: { flex: '0 0 280px', display: 'flex', flexDirection: 'column' } });
      cols.appendChild(left); cols.appendChild(center); cols.appendChild(right);

      /* ---------- izquierda: piezas + añadir + biblioteca ---------- */
      left.appendChild(H.el('div', { class: 'pane-head', html: '<span>Piezas</span>' }));
      const outliner = H.el('div', { class: 'pane-body', style: { flex: '0 1 auto', maxHeight: '34%', overflow: 'auto' } });
      left.appendChild(outliner);
      left.appendChild(H.el('div', { class: 'pane-head', html: '<span>Añadir pieza</span>' }));
      const addGrid = H.el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', padding: '8px', overflow: 'auto', flex: '1' } });
      M.OP_LIST.forEach(op => addGrid.appendChild(P.btn(op.icon + ' ' + op.label, 'xs block', () => addPart(op.id))));
      left.appendChild(addGrid);
      left.appendChild(H.el('div', { class: 'pane-head', html: '<span>Biblioteca</span><span class="spacer"></span><button class="btn xs ghost" id="mdlLibRefresh" title="Recargar">⟳</button>' }));
      const libList = H.el('div', { class: 'pane-body', style: { flex: '0 1 30%', overflow: 'auto' } });
      left.appendChild(libList);
      const libWhere = H.el('div', { class: 'mut small', style: { padding: '4px 8px' } });
      left.appendChild(libWhere);

      /* ---------- centro: vista 3D ---------- */
      const viewport = H.el('div', { style: { flex: '1', position: 'relative', minHeight: '200px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--line)' } });
      center.appendChild(viewport);
      const status = H.el('div', { class: 'mut small', style: { padding: '4px 2px', display: 'flex', justifyContent: 'space-between' } });
      center.appendChild(status);
      center.appendChild(H.el('div', { class: 'mut small', style: { padding: '0 2px 4px' }, text: 'Arrastrar: orbitar · Shift/der: desplazar · Rueda: zoom · Clic: seleccionar. Tope: ' + M.MAX_PARTS + ' piezas · ' + M.MAX_TRIS.toLocaleString('es') + ' triángulos (portátil 8 GB).' }));

      /* ---------- derecha: inspector ---------- */
      right.appendChild(H.el('div', { class: 'pane-head', html: '<span>Inspector</span>' }));
      const inspector = H.el('div', { class: 'pane-body', style: { overflow: 'auto', flex: '1' } });
      right.appendChild(inspector);

      /* ===================================================================
         VISTA 3D propia (contexto ligero: sin sombras, pixelRatio ≤ 1.5)
         =================================================================== */
      let renderer = null, scene, camera, boxHelper, raycaster;
      const orb = { yaw: .7, pitch: .5, dist: 12, target: new T.Vector3(0, 1, 0) };
      try {
        renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      } catch (e) {
        viewport.appendChild(H.el('div', { class: 'err', text: '⚠️ Este navegador no soporta WebGL: el taller necesita 3D.' }));
      }
      if (renderer) {
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
        renderer.shadowMap.enabled = false;
        /* Mismas unidades de luz que el resto del estudio (three.js r155+ usa
           intensidades físicas y las del proyecto son las antiguas). */
        if ('_useLegacyLights' in renderer) renderer._useLegacyLights = true;
        if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
        viewport.appendChild(renderer.domElement);
        renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none';
        scene = new T.Scene(); scene.background = new T.Color(0x0b0f16);
        camera = new T.PerspectiveCamera(50, 1, .05, 500);
        scene.add(new T.HemisphereLight(0xbfd4ff, 0x2a2620, 1.15));
        const dl = new T.DirectionalLight(0xffffff, 1.7); dl.position.set(6, 10, 4); scene.add(dl);
        const grid = new T.GridHelper(40, 40, 0x2a3550, 0x1a2236); grid.position.y = -.001; scene.add(grid);
        scene.add(new T.AxesHelper(2));
        raycaster = new T.Raycaster();
        const ro = new ResizeObserver(() => { const w = viewport.clientWidth || 300, h = viewport.clientHeight || 200; renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); dirty = true; });
        ro.observe(viewport);
        applyCam();
        bindOrbit();
        requestAnimationFrame(loop);
      }
      function applyCam() {
        if (!camera) return;
        const cp = Math.cos(orb.pitch), sp = Math.sin(orb.pitch);
        camera.position.set(orb.target.x + Math.sin(orb.yaw) * cp * orb.dist, orb.target.y + sp * orb.dist, orb.target.z + Math.cos(orb.yaw) * cp * orb.dist);
        camera.lookAt(orb.target);
      }
      function loop() {
        requestAnimationFrame(loop);
        if (!renderer || P.current !== 'model' || !dirty) return;
        dirty = false;
        if (boxHelper) boxHelper.update();
        renderer.render(scene, camera);
      }
      function bindOrbit() {
        const el = renderer.domElement;
        let down = null;
        el.addEventListener('contextmenu', e => e.preventDefault());
        el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, btn: e.button, pan: e.button === 2 || e.shiftKey, moved: 0 }; el.setPointerCapture(e.pointerId); });
        el.addEventListener('pointermove', e => {
          if (!down) return;
          const dx = e.clientX - down.x, dy = e.clientY - down.y;
          down.x = e.clientX; down.y = e.clientY; down.moved += Math.abs(dx) + Math.abs(dy);
          if (down.pan) {
            const right = new T.Vector3().setFromMatrixColumn(camera.matrix, 0);
            const up = new T.Vector3().setFromMatrixColumn(camera.matrix, 1);
            orb.target.addScaledVector(right, -dx * orb.dist * .0016).addScaledVector(up, dy * orb.dist * .0016);
          } else { orb.yaw -= dx * .008; orb.pitch = H.clamp(orb.pitch + dy * .008, -1.45, 1.45); }
          applyCam(); dirty = true;
        });
        el.addEventListener('pointerup', e => {
          if (down && down.moved < 5 && down.btn === 0) pick(e);
          down = null;
        });
        el.addEventListener('wheel', e => { e.preventDefault(); orb.dist = H.clamp(orb.dist * (1 + e.deltaY * .001), 1.5, 150); applyCam(); dirty = true; }, { passive: false });
      }
      function pick(e) {
        const rect = renderer.domElement.getBoundingClientRect();
        const nd = new T.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
        raycaster.setFromCamera(nd, camera);
        const hits = raycaster.intersectObjects(Object.values(meshMap).filter(m => m.visible), false);
        if (hits.length) { selId = hits[0].object.userData.partId; renderOutliner(); renderInspector(); updateBox(); dirty = true; }
      }
      function updateBox() {
        if (!scene) return;
        if (boxHelper) { scene.remove(boxHelper); boxHelper.geometry.dispose(); boxHelper = null; }
        const mesh = meshMap[selId];
        if (mesh && mesh.visible) { boxHelper = new T.BoxHelper(mesh, 0x00e5ff); scene.add(boxHelper); }
      }
      function disposeMesh(mesh) { mesh.geometry.dispose(); if (mesh.userData.ownMat && mesh.material) mesh.material.dispose(); }
      function refresh() {
        if (scene) {
          const seen = {};
          model.parts.forEach(p => {
            seen[p.id] = 1;
            let mesh = meshMap[p.id];
            if (!mesh || mesh.userData.rev !== p._rev) {
              if (mesh) { disposeMesh(mesh); scene.remove(mesh); }
              mesh = M.buildPart(p); mesh.userData.rev = p._rev; meshMap[p.id] = mesh; scene.add(mesh);
            }
            mesh.visible = p.visible !== false;
            M.applyTransform(mesh, p);
          });
          Object.keys(meshMap).forEach(id => { if (!seen[id]) { disposeMesh(meshMap[id]); scene.remove(meshMap[id]); delete meshMap[id]; } });
          updateBox();
        }
        dirty = true; updateStatus(); saveLS();
      }
      function updateStatus() {
        let tris = 0; for (const id in meshMap) if (meshMap[id].visible) tris += M.geoTris(meshMap[id].geometry);
        status.innerHTML = '<span>' + model.parts.length + ' piezas · ' + tris.toLocaleString('es') + ' triángulos</span><span>' + (W.obWorkspace && W.obWorkspace.disponible() ? 'disco + navegador' : 'navegador') + '</span>';
      }

      /* ---------- outliner ---------- */
      function renderOutliner() {
        H.clear(outliner);
        if (!model.parts.length) outliner.appendChild(H.el('div', { class: 'mut small', text: '(sin piezas: añade una abajo)' }));
        model.parts.forEach((p, i) => {
          const row = H.el('div', { class: 'item', style: { background: p.id === selId ? 'var(--bg3, #1a2236)' : '', cursor: 'pointer' } });
          const eye = H.el('button', { class: 'btn xs ghost', text: p.visible !== false ? '👁' : '–', title: 'Visible', onclick: e => { e.stopPropagation(); commit(() => { p.visible = p.visible === false; }); } });
          row.appendChild(eye);
          row.appendChild(H.el('span', { class: 'nm', text: (M.OPS[p.op] || {}).icon + ' ' + p.name, style: { flex: '1' } }));
          const up = H.el('button', { class: 'btn xs ghost', text: '↑', title: 'Subir', onclick: e => { e.stopPropagation(); if (i === 0) return; commit(() => { model.parts.splice(i - 1, 0, model.parts.splice(i, 1)[0]); }); } });
          const dn = H.el('button', { class: 'btn xs ghost', text: '↓', title: 'Bajar', onclick: e => { e.stopPropagation(); if (i === model.parts.length - 1) return; commit(() => { model.parts.splice(i + 1, 0, model.parts.splice(i, 1)[0]); }); } });
          const dup = H.el('button', { class: 'btn xs ghost', text: '⧉', title: 'Duplicar', onclick: e => { e.stopPropagation(); duplicatePart(p); } });
          const del = H.el('button', { class: 'btn xs danger', text: '✕', title: 'Eliminar', onclick: e => { e.stopPropagation(); commit(() => { model.parts.splice(i, 1); if (selId === p.id) selId = (model.parts[0] || {}).id; }); } });
          row.appendChild(up); row.appendChild(dn); row.appendChild(dup); row.appendChild(del);
          row.addEventListener('click', () => { selId = p.id; renderOutliner(); renderInspector(); updateBox(); dirty = true; });
          outliner.appendChild(row);
        });
      }
      function addPart(op) {
        if (model.parts.length >= M.MAX_PARTS) { H.toast('⚠️ Tope de ' + M.MAX_PARTS + ' piezas por modelo', 'warn'); return; }
        commit(() => { const p = M.newPart(op); model.parts.push(p); selId = p.id; });
      }
      function duplicatePart(p) {
        if (model.parts.length >= M.MAX_PARTS) { H.toast('⚠️ Tope de ' + M.MAX_PARTS + ' piezas por modelo', 'warn'); return; }
        commit(() => { const c = H.deepCopy(p); c.id = H.uid('p'); c.name = p.name + ' copia'; c.pos[0] += 1; c._rev = 1; model.parts.push(c); selId = c.id; });
      }

      /* ---------- inspector ---------- */
      function renderInspector() {
        H.clear(inspector);
        const p = selPart();
        if (!p) { inspector.appendChild(H.el('p', { class: 'mut', text: 'Selecciona una pieza (clic en la vista o en la lista).' })); return; }
        const op = M.OPS[p.op] || M.OPS.box;
        inspector.appendChild(H.el('h3', { text: op.icon + ' ' + op.label }));
        const nameI = P.text(p.name, v => commit(() => { p.name = v.slice(0, 60) || op.label; }));
        inspector.appendChild(P.ctl('Nombre', nameI));
        inspector.appendChild(H.el('h4', { text: 'Parámetros' }));
        op.params.forEach(s => {
          const target = p.params;
          if (s.kind === 'sel') {
            inspector.appendChild(P.ctl(s.label, P.select(s.opts, target[s.k], v => commit(() => { target[s.k] = v; p._rev++; }))));
          } else if (s.kind === 'text') {
            const ta = H.el('textarea', { style: { width: '100%', height: '54px', font: '12px ui-monospace,monospace' } });
            ta.value = target[s.k];
            ta.addEventListener('change', () => commit(() => { target[s.k] = ta.value; p._rev++; }));
            inspector.appendChild(P.ctl(s.label, ta));
          } else {
            const wrapR = P.range(target[s.k], s.min, s.max, s.step, v => live(() => { target[s.k] = s.int ? Math.round(v) : v; p._rev++; }, true), v => s.int ? String(Math.round(v)) : Number(v).toFixed(2));
            const inp = wrapR.querySelector('input');
            inp.addEventListener('pointerdown', beginGesture);
            inp.addEventListener('focus', beginGesture);
            inp.addEventListener('change', endGesture);
            inp.addEventListener('blur', endGesture);
            inspector.appendChild(P.ctl(s.label, wrapR));
          }
        });
        inspector.appendChild(H.el('h4', { text: 'Transformación' }));
        const vecRow = (label, arr, geo) => {
          const row = H.el('div', { class: 'row', style: { gap: '4px' } });
          ['X', 'Y', 'Z'].forEach((ax, i) => {
            const n = P.num(arr[i], v => commit(() => { arr[i] = v; }), undefined, undefined, .1);
            n.style.width = '62px'; n.title = ax;
            row.appendChild(n);
          });
          inspector.appendChild(P.ctl(label, row));
        };
        vecRow('Posición', p.pos);
        vecRow('Rotación (°)', p.rot);
        vecRow('Escala', p.scale);
        inspector.appendChild(H.el('h4', { text: 'Material' }));
        const m = p.mat;
        const colorI = H.el('input', { type: 'color', value: m.color || '#7c8aa0' });
        colorI.addEventListener('input', () => live(() => { m.color = colorI.value; p._rev++; }, true));
        colorI.addEventListener('change', () => { pushUndo(snap()); });
        inspector.appendChild(P.ctl('Color', colorI));
        inspector.appendChild(P.ctl('Textura', P.select(TEX_KINDS, m.tex || '', v => commit(() => { m.tex = v; p._rev++; }))));
        [['Rugosidad', 'rough', 0, 1, .05], ['Metalizado', 'metal', 0, 1, .05], ['Emisión', 'emissiveInt', 0, 3, .1], ['Opacidad', 'opacity', .05, 1, .05]].forEach(q => {
          const wrapR = P.range(m[q[1]] === undefined ? .5 : m[q[1]], q[2], q[3], q[4], v => live(() => { m[q[1]] = v; p._rev++; }, true), v => Number(v).toFixed(2));
          const inp = wrapR.querySelector('input');
          inp.addEventListener('pointerdown', beginGesture); inp.addEventListener('focus', beginGesture);
          inp.addEventListener('change', endGesture); inp.addEventListener('blur', endGesture);
          inspector.appendChild(P.ctl(q[0], wrapR));
        });
        const emI = H.el('input', { type: 'color', value: m.emissive || '#000000' });
        emI.addEventListener('change', () => commit(() => { m.emissive = emI.value; p._rev++; }));
        inspector.appendChild(P.ctl('Color emisión', emI));
        inspector.appendChild(P.chk('Sombreado plano (low-poly)', m.flat, v => commit(() => { m.flat = v; p._rev++; })));
        const st = M.partTris(p);
        inspector.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Triángulos de la pieza' }), H.el('b', { text: st.toLocaleString('es') })]));
      }

      /* ===================================================================
         BIBLIOTECA (disco vía puente; si no, localStorage del navegador)
         =================================================================== */
      const hasDisk = () => !!(W.obWorkspace && W.obWorkspace.disponible() && W.obWorkspace.modeloGuardar);
      function libFile(name) { return 'modelo-' + H.slug(name); }
      async function refreshLibrary() {
        H.clear(libList);
        libWhere.textContent = hasDisk() ? 'Disco: ~/Documentos/OBERON/estudios/ultraforge/' + LIB_PROYECTO : 'Biblioteca local del navegador (sin puente de disco)';
        libEntries = [];
        if (hasDisk()) {
          const r = await W.obWorkspace.modeloDetalle();
          if (r && r.ok && r.archivos) libEntries = r.archivos.filter(a => /^modelo-.*\.json$/.test(a.ruta.split('/').pop())).map(a => ({ file: a.ruta.split('/').pop().replace(/\.json$/, ''), bytes: a.bytes }));
          else if (r && r.ok === false && !/no existe/.test(r.error || '')) { libList.appendChild(H.el('div', { class: 'mut small', text: 'Error: ' + r.error })); }
        } else {
          try { const lib = JSON.parse(localStorage.getItem(LS_LIB) || '{}'); libEntries = Object.keys(lib).map(k => ({ file: k })); } catch (e) { }
        }
        libEntries.sort((a, b) => a.file.localeCompare(b.file));
        if (!libEntries.length) libList.appendChild(H.el('div', { class: 'mut small', text: '(vacía: guarda tu primer modelo)' }));
        libEntries.forEach(en => {
          const row = H.el('div', { class: 'item' });
          row.appendChild(H.el('span', { class: 'nm', text: '📦 ' + en.file.replace(/^modelo-/, ''), style: { flex: '1' } }));
          row.appendChild(H.el('button', { class: 'btn xs ghost', text: '📂', title: 'Cargar en el taller', onclick: () => loadFromLibrary(en.file) }));
          row.appendChild(H.el('button', { class: 'btn xs danger', text: '✕', title: 'Borrar de la biblioteca', onclick: () => deleteFromLibrary(en.file) }));
          libList.appendChild(row);
        });
      }
      async function saveToLibrary() {
        const base = libFile(model.name);
        if (hasDisk()) {
          const r = await W.obWorkspace.modeloDetalle();
          const existing = (r && r.ok && r.archivos) ? r.archivos.map(a => a.ruta.split('/').pop().replace(/\.json$/, '')) : [];
          let file = base, n = 2;
          while (existing.includes(file)) file = base + '-' + (n++);
          const w = await W.obWorkspace.modeloGuardar(file, M.toJSON(model));
          if (w && w.ok) H.toast('💾 Guardado «' + file + '.json» en la biblioteca del disco', 'ok', 4000);
          else H.toast('⚠️ No se pudo guardar: ' + ((w && w.error) || 'sin respuesta'), 'err', 5000);
        } else {
          try {
            const lib = JSON.parse(localStorage.getItem(LS_LIB) || '{}');
            let file = base, n = 2; while (lib[file]) file = base + '-' + (n++);
            lib[file] = JSON.parse(M.toJSON(model));
            localStorage.setItem(LS_LIB, JSON.stringify(lib));
            H.toast('💾 Guardado «' + file + '» en la biblioteca del navegador', 'ok');
          } catch (e) { H.toast('⚠️ No se pudo guardar: ' + e.message, 'err'); }
        }
        refreshLibrary();
      }
      async function loadFromLibrary(file) {
        let data = null;
        if (hasDisk()) { const r = await W.obWorkspace.modeloLeer(file); if (r && r.ok) { try { data = JSON.parse(r.texto); } catch (e) { } } }
        else { try { data = (JSON.parse(localStorage.getItem(LS_LIB) || '{}'))[file]; } catch (e) { } }
        if (!data) { H.toast('⚠️ No se pudo leer «' + file + '»', 'err'); return; }
        pushUndo(snap());
        model = M.validate(data); selId = (model.parts[0] || {}).id; nameInput.value = model.name;
        refresh(); renderOutliner(); renderInspector();
        H.toast('📂 Cargado «' + model.name + '» (' + model.parts.length + ' piezas)', 'ok');
      }
      function deleteFromLibrary(file) {
        H.confirm('¿Borrar «' + H.esc(file) + '» de la biblioteca? No se puede deshacer.', async () => {
          if (hasDisk()) { const r = await W.obWorkspace.modeloBorrar(file); if (!r || !r.ok) { H.toast('⚠️ ' + ((r && r.error) || 'no se pudo borrar'), 'err'); return; } }
          else { try { const lib = JSON.parse(localStorage.getItem(LS_LIB) || '{}'); delete lib[file]; localStorage.setItem(LS_LIB, JSON.stringify(lib)); } catch (e) { } }
          refreshLibrary();
        }, 'Borrar modelo');
      }

      /* ===================================================================
         EXPORTAR / COLOCAR
         =================================================================== */
      function doExport() {
        const slug = H.slug(model.name), kind = expSel.value;
        if (kind === 'png') {
          if (!renderer) { H.toast('Sin WebGL no hay vista que capturar', 'err'); return; }
          dirty = false; renderer.render(scene, camera);
          renderer.domElement.toBlob(b => { if (b) H.downloadBlob(slug + '.png', b); }, 'image/png');
          return;
        }
        if (kind === 'json') { H.downloadText(slug + '.json', M.toJSON(model), 'application/json'); return; }
        if (kind === 'stl') { H.downloadBlob(slug + '.stl', new Blob([M.toSTL(model)], { type: 'model/stl' })); return; }
        if (kind === 'obj') { H.downloadText(slug + '.obj', M.toOBJ(model), 'text/plain'); return; }
        /* objzip */
        if (W.JSZip) {
          const zip = new W.JSZip();
          zip.file(slug + '.obj', M.toOBJ(model)); zip.file(slug + '.mtl', M.toMTL(model));
          zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }).then(b => H.downloadBlob(slug + '-obj.zip', b));
        } else { H.downloadText(slug + '.obj', M.toOBJ(model)); H.downloadText(slug + '.mtl', M.toMTL(model)); }
      }
      function placeInWorld() {
        const spec = UF.spec();
        spec.models = spec.models || { lib: {}, placed: [] };
        spec.models.lib = spec.models.lib || {}; spec.models.placed = spec.models.placed || [];
        spec.models.lib[model.id] = JSON.parse(M.toJSON(model));
        const t = (P.world && P.world.target) ? P.world.target : { x: 8, z: 8 };
        spec.models.placed.push({ id: H.uid('md'), model: model.id, x: Math.round(t.x || 0), z: Math.round(t.z || 0), y: 0, rotY: 0, scale: 1 });
        UF.touch(); P.ev.emit('rebuild'); P.ev.emit('specChanged');
        H.toast('🌍 «' + H.esc(model.name) + '» colocado en el mundo. Es decorativo (sin colisión), como el decorado. Ajústalo en Objetos.', 'ok', 5000);
      }
      P.ev.on('modelerEdit', id => {
        const spec = UF.spec(), lib = (spec.models && spec.models.lib) || {};
        if (!lib[id]) return;
        pushUndo(snap());
        model = M.validate(lib[id]); selId = (model.parts[0] || {}).id; nameInput.value = model.name;
        refresh(); renderOutliner(); renderInspector();
      });

      /* ---------- arranque ---------- */
      const lr = left.querySelector('#mdlLibRefresh');
      if (lr) lr.addEventListener('click', refreshLibrary);
      refresh(); renderOutliner(); renderInspector(); updateUndoBtns(); refreshLibrary();
    };
  }
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["modeler.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

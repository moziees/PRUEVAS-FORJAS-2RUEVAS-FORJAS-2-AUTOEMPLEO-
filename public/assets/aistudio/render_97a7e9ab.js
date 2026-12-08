/* ===================================================================
   ULTRAFORGE · render.js — motor de escena (Three.js)
   Terreno procedural · cielo · agua · estructuras voxel · partículas · intro
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF, Art = W.UFArt, T = W.THREE;

  const R = {};
  W.UFRender = R;
  R.ready = false;
  R.data = null;

  /* ---------------- calidad ---------------- */
  function quality() { return (UF.config && UF.config.quality) || 'alta'; }
  function shadowsOn() { return quality() !== 'baja'; }
  function pixelRatio() { return quality() === 'alta' ? Math.min(devicePixelRatio || 1, 2) : quality() === 'media' ? 1 : 0.75; }

  /* ---------------- INIT ---------------- */
  R.init = function (host, opts) {
    opts = opts || {};
    if (!T) { host.innerHTML = '<div style="padding:30px;color:#ff5d5d">THREE no cargado</div>'; return null; }
    const r = { host: host, objects: [], anim: [], particles: null, time: 0, shake: 0 };
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: quality() === 'alta', alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.shot });
    } catch (e) {
      host.innerHTML = '<div style="padding:30px;color:#ff5d5d;font:14px system-ui">⚠️ Tu navegador no soporta WebGL.<br><small>' + e.message + '</small></div>';
      return null;
    }
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(host.clientWidth || 800, host.clientHeight || 500);
    /* El three.js empaquetado es r155+: las intensidades de luz pasaron a
       unidades físicas y las del proyecto se escribieron en las antiguas, así
       que el mundo salía ~π más oscuro de lo diseñado. */
    if ('_useLegacyLights' in renderer) renderer._useLegacyLights = true;
    renderer.shadowMap.enabled = shadowsOn();
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    host.appendChild(renderer.domElement);
    r.renderer = renderer;
    r.scene = new T.Scene();
    r.camera = new T.PerspectiveCamera(62, 1, 0.1, 1400);
    r.camera.position.set(0, 8, 14);
    /* ResizeObserver es global, no lo exporta three.js: con T.ResizeObserver el
       arranque del estudio revienta y se lleva por delante toda la interfaz. */
    const RO = (typeof ResizeObserver !== 'undefined' ? ResizeObserver : (T && T.ResizeObserver));
    if (RO) {
      r.ro = new RO(() => R.resize(r));
      r.ro.observe(host);
    }
    R.resize(r);
    r.frame = (dt) => {
      r.time += dt;
      for (let i = 0; i < r.anim.length; i++) { try { r.anim[i](dt, r.time); } catch (e) { console.error(e); } }
      if (r.particles) r.particles.update(dt);
      if (r.shake > 0) {
        r.shake = Math.max(0, r.shake - dt * 2.6);
        const s = r.shake * r.shakeAmt;
        r.camera.position.x += (Math.random() - .5) * s;
        r.camera.position.y += (Math.random() - .5) * s;
      }
      renderer.render(r.scene, r.camera);
    };
    R.ready = true;
    return r;
  };

  R.resize = function (r) {
    if (!r || !r.renderer || r.grabando) return;
    const w = r.host.clientWidth || 800, h = r.host.clientHeight || 500;
    r.renderer.setSize(w, h);
    r.camera.aspect = w / Math.max(1, h);
    r.camera.updateProjectionMatrix();
  };

  R.dispose = function (r) {
    if (!r) return;
    if (r.ro) r.ro.disconnect();
    if (r.renderer) { r.renderer.dispose(); if (r.renderer.domElement && r.renderer.domElement.parentNode) r.renderer.domElement.parentNode.removeChild(r.renderer.domElement); }
    if (r.scene) r.scene.traverse(o => { if (o.isMesh || o.isSprite) { if (o.geometry && !o.userData.shared) o.geometry.dispose && o.geometry.dispose(); } });
    r.scene = null; r.objects = []; r.anim = [];
    if (R.data === r) R.data = null;
  };

  R.addShake = (r, amt) => { if (!r || !(UF.spec().camera.shake !== false)) return; r.shake = Math.min(1.4, (r.shake || 0) + amt); r.shakeAmt = amt; };

  /* ===================================================================
     CIELO
     =================================================================== */
  function buildSky(r, th, spec) {
    const abierto = spec.world.open === true;
    const size = Math.max(900, (spec.world.size || 120) * (abierto ? (UF.LIMITS.openFactor) : 1) * 0.95);
    const c = H.canvas(8, 256), g = H.ctx2d(c);
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, th.sky[0]);
    /* en mundo abierto el horizonte usa el mismo color que la niebla: así el
       borde del terreno se disuelve en el cielo y no se ve la costura */
    grd.addColorStop(abierto ? .5 : .55, th.sky[1]);
    grd.addColorStop(1, abierto ? th.sky[1] : th.horizon);
    g.fillStyle = grd; g.fillRect(0, 0, 8, 256);
    const tex = new T.CanvasTexture(c);
    if ('colorSpace' in tex) tex.colorSpace = T.SRGBColorSpace;
    const sky = new T.Mesh(new T.SphereGeometry(size, 24, 16), new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false }));
    sky.name = 'sky'; r.scene.add(sky); r.sky = sky;

    /* sol / luna */
    const sunVis = new T.Sprite(new T.SpriteMaterial({ map: (() => {
      const cc = H.canvas(128, 128), gg = H.ctx2d(cc);
      const rg = gg.createRadialGradient(64, 64, 2, 64, 64, 62);
      rg.addColorStop(0, '#ffffff'); rg.addColorStop(.25, th.sun); rg.addColorStop(1, '#00000000');
      gg.fillStyle = rg; gg.beginPath(); gg.arc(64, 64, 62, 0, H.TAU); gg.fill();
      const t = new T.CanvasTexture(cc); if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace; return t;
    })(), transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending }));
    sunVis.scale.setScalar(th.id === 'espacio' ? 60 : 130);
    sunVis.position.set(260, 200, -380);
    r.scene.add(sunVis);

    /* estrellas */
    if (H.lum(th.sky[0]) < 0.34) {
      const N = quality() === 'baja' ? 500 : 1600;
      const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), rnd = H.mulberry(11);
      for (let i = 0; i < N; i++) {
        const a = rnd() * H.TAU, y = rnd() * 0.9 + 0.05, rr = 700;
        pos[i * 3] = Math.cos(a) * rr * Math.sqrt(1 - y * y) * (rnd() > .5 ? 1 : -1);
        pos[i * 3 + 1] = y * rr * .8;
        pos[i * 3 + 2] = Math.sin(a) * rr * Math.sqrt(1 - y * y);
        const b = .4 + rnd() * .6;
        col[i * 3] = b; col[i * 3 + 1] = b * (.9 + rnd() * .1); col[i * 3 + 2] = b;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      const pts = new T.Points(geo, new T.PointsMaterial({ size: 2.4, vertexColors: true, sizeAttenuation: false, fog: false, transparent: true }));
      pts.name = 'stars'; r.scene.add(pts);
      r.anim.push((dt, t) => { pts.rotation.y += dt * 0.004; });
    }
    /* planetas lejanos en espacio */
    if (th.id === 'espacio') {
      const p1 = new T.Mesh(new T.SphereGeometry(60, 20, 16), new T.MeshStandardMaterial({ color: 0xc86a3a, roughness: 1, fog: false }));
      p1.position.set(-320, 120, -420); r.scene.add(p1);
      const ring = new T.Mesh(new T.TorusGeometry(90, 8, 2, 40), new T.MeshBasicMaterial({ color: 0xe8c090, transparent: true, opacity: .35, fog: false }));
      ring.position.copy(p1.position); ring.rotation.x = 1.2; r.scene.add(ring);
    }
    /* nubes billboard */
    if (th.props.indexOf('cloud') >= 0 || H.lum(th.sky[0]) > 0.4) {
      const cc = H.canvas(128, 64), gg = H.ctx2d(cc);
      gg.fillStyle = '#ffffff';
      for (let i = 0; i < 7; i++) { gg.globalAlpha = .5 + Math.random() * .4; gg.beginPath(); gg.arc(18 + i * 15, 34 + Math.sin(i) * 9, 15 + Math.random() * 12, 0, H.TAU); gg.fill(); }
      const ct = new T.CanvasTexture(cc); if ('colorSpace' in ct) ct.colorSpace = T.SRGBColorSpace;
      const clouds = new T.Group();
      const rnd = H.mulberry(spec.world.seed + 3);
      for (let i = 0; i < (quality() === 'baja' ? 6 : 16); i++) {
        const s = new T.Sprite(new T.SpriteMaterial({ map: ct, transparent: true, opacity: .55, depthWrite: false, fog: false }));
        const a = rnd() * H.TAU, d = 160 + rnd() * 260;
        s.position.set(Math.cos(a) * d, 45 + rnd() * 55, Math.sin(a) * d);
        s.scale.set(60 + rnd() * 70, 26 + rnd() * 26, 1);
        clouds.add(s);
      }
      r.scene.add(clouds);
      r.anim.push((dt) => { clouds.rotation.y += dt * 0.006; });
    }
  }

  /* ---------------- luces ---------------- */
  function buildLights(r, th, spec) {
    const hemi = new T.HemisphereLight(new T.Color(th.sky[1]), new T.Color(th.ground2), 0.55 * (th.light || 1));
    r.scene.add(hemi);
    const amb = new T.AmbientLight(new T.Color(th.ambient), th.ambInt);
    r.scene.add(amb);
    const sun = new T.DirectionalLight(new T.Color(th.sun), th.sunInt);
    sun.position.set(60, 90, 40);
    if (shadowsOn()) {
      sun.castShadow = true;
      const S = quality() === 'alta' ? 2048 : 1024;
      sun.shadow.mapSize.set(S, S);
      const area = 46;
      sun.shadow.camera.left = -area; sun.shadow.camera.right = area;
      sun.shadow.camera.top = area; sun.shadow.camera.bottom = -area;
      sun.shadow.camera.near = 1; sun.shadow.camera.far = 320;
      sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.03;
    }
    r.scene.add(sun); r.scene.add(sun.target);
    r.sun = sun;
    /* niebla */
    if (spec.world.fog !== false) {
      if (spec.world.open === true) {
        /* mundo abierto: niebla lineal. Cerca se ve el núcleo jugable y
           lejos todo se funde con el horizonte, así el terreno no tiene borde. */
        const core = (spec.world.size || 120) / 2;
        const ext = core * UF.LIMITS.openFactor;
        r.scene.fog = new T.Fog(new T.Color(th.sky[1]), core * .8, ext * .96);
      } else {
        r.scene.fog = new T.FogExp2(new T.Color(th.fog), th.fogDensity);
      }
    }
    r.scene.background = new T.Color(th.sky[1]);
  }

  /* ===================================================================
     TERRENO
     =================================================================== */
  function heightAt(spec, th, x, z, S, half, opt) {
    opt = opt || {};
    const abierto = opt.abierto === true;
    const coreHalf = opt.coreHalf || half;
    const nx = x / S, nz = z / S;
    const s = spec.world.seed;
    const hs = spec.world.heightScale;
    const t = spec.world.terrain || th.terrain;
    let h = 0;
    switch (t) {
      case 'plains': h = H.fbm(nx * 4, nz * 4, 3, s) * 0.55 * hs; break;
      case 'hills': h = (H.fbm(nx * 3.2, nz * 3.2, 4, s) - .45) * hs * 1.5 + H.ridged(nx * 1.4, nz * 1.4, 2, s) * hs * .35; break;
      case 'dunes': h = (Math.abs(H.fbm(nx * 3, nz * 3, 3, s) * 2 - 1)) * hs * 1.15; break;
      case 'craters': {
        h = (H.fbm(nx * 3, nz * 3, 3, s) - .5) * hs * .7;
        const cr = Math.sin(nx * 9 + s) * Math.cos(nz * 8 - s);
        if (cr > .82) h -= (cr - .82) * hs * 7;
        break;
      }
      case 'island': {
        /* en mundo abierto la isla vive en el núcleo jugable: el resto es mar */
        const d = Math.min(1, Math.hypot(x, z) / (coreHalf * .92));
        h = (1 - d * d) * hs * 1.5 + H.fbm(nx * 5, nz * 5, 3, s) * hs * .45 - hs * .55;
        break;
      }
      case 'rough': h = H.ridged(nx * 2.6, nz * 2.6, 4, s) * hs * 1.7 - hs * .3; break;
      case 'cave': h = (H.fbm(nx * 4, nz * 4, 3, s) - .5) * hs * .5; break;
      case 'seabed': h = -hs * .5 + H.fbm(nx * 5, nz * 5, 3, s) * hs * .5; break;
      case 'grid': {
        const cell = 9;
        const gx = Math.round(x / cell) * cell, gz = Math.round(z / cell) * cell;
        const inside = Math.abs(x - gx) < cell * .42 && Math.abs(z - gz) < cell * .42;
        h = inside ? ((Math.abs(gx / cell) + Math.abs(gz / cell)) % 3 === 0 ? 2.2 : 0) : -14;
        break;
      }
      default: h = (H.fbm(nx * 3, nz * 3, 3, s) - .5) * hs;
    }
    /* aplanar bordes: en mundo abierto NO, el terreno tiene que continuar */
    if (!abierto) {
      const edge = Math.max(Math.abs(x), Math.abs(z)) / half;
      if (edge > 0.86 && t !== 'grid') h = H.lerp(h, 0.4, H.clamp((edge - .86) / .14, 0, 1));
    }
    /* zonas aplanadas para estructuras/jugador */
    if (spec._flats) {
      for (const f of spec._flats) {
        const d = Math.hypot(x - f.x, z - f.z);
        if (d < f.r) h = H.lerp(f.y, h, H.smooth(H.clamp(d / f.r, 0, 1)));
      }
    }
    return h;
  }

  function buildTerrain(r, spec, th) {
    const S = spec.world.size, half = S / 2;
    const abierto = spec.world.open === true;
    /* en modo abierto el terreno y la rejilla de física se extiende más allá
       del núcleo jugable: no hay muro, el borde se pierde en la niebla */
    const M = abierto ? S * UF.LIMITS.openFactor : S;
    const halfM = M / 2;
    const ctx = { abierto: abierto, coreHalf: half };
    spec._flats = spec._flats || [];
    const seg = H.clamp(Math.round(M / (quality() === 'baja' ? 2.4 : quality() === 'media' ? 1.7 : 1.25)), 24, quality() === 'baja' ? 90 : 190);
    const geo = new T.PlaneGeometry(M, M, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cLow = new T.Color(th.water), cSand = new T.Color(th.ground), cGrass = new T.Color(th.ground), cGrass2 = new T.Color(th.ground2), cRock = new T.Color(th.rock), cSnow = new T.Color('#f2f8ff');
    const tmp = new T.Color();
    const wl = spec.world.waterLevel;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = heightAt(spec, th, x, z, S, halfM, ctx);
      pos.setY(i, h);
      const n = H.fbm(x / 7 + 40, z / 7 - 20, 2, spec.world.seed + 5);
      if (h < wl + .25) tmp.copy(cSand).lerp(cLow, H.clamp((wl + .25 - h) / 1.4, 0, .85));
      else if (h < wl + 2.2) tmp.copy(cSand).lerp(cGrass, H.clamp((h - wl - .25) / 2, 0, 1));
      else if (h < wl + 7) tmp.copy(cGrass).lerp(cGrass2, n);
      else if (h < wl + 12) tmp.copy(cGrass2).lerp(cRock, H.clamp((h - wl - 7) / 5, 0, 1));
      else tmp.copy(cRock).lerp(cSnow, H.clamp((h - wl - 12) / 6, 0, 1));
      if (th.id === 'espacio' || th.id === 'neon' || th.id === 'fabrica') tmp.lerp(new T.Color(th.ground), .55);
      tmp.multiplyScalar(.88 + n * .26);
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new T.MeshStandardMaterial({
      map: Art.detailTex(th.tex, spec.world.seed, 128),
      vertexColors: true, roughness: 0.96, metalness: 0.02
    });
    /* la textura se agranda en los mundos grandes: si no, el mismo baldoso
       se repite cada 6 m y se ve el enrejado */
    mat.map.repeat.set(Math.max(4, Math.min(Math.round(M / 6), 48)), Math.max(4, Math.min(Math.round(M / 6), 48)));
    const ground = new T.Mesh(geo, mat);
    ground.receiveShadow = true; ground.name = 'terrain';
    r.scene.add(ground); r.ground = ground;

    /* rejilla de alturas para física */
    const N = H.clamp(Math.round(M / 4), 32, 256);
    const grid = new Float32Array(N * N);
    const stepS = M / (N - 1);
    for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
      grid[iz * N + ix] = heightAt(spec, th, -halfM + ix * stepS, -halfM + iz * stepS, S, halfM, ctx);
    }
    r.hf = { N: N, size: M, half: halfM, core: half, grid: grid, step: stepS, abierto: abierto };

    /* agua */
    if (spec.world.water !== false && wl > -99) {
      const wg = new T.PlaneGeometry(M * 1.6, M * 1.6, quality() === 'baja' ? 1 : 40, quality() === 'baja' ? 1 : 40);
      wg.rotateX(-Math.PI / 2);
      const wm = new T.MeshStandardMaterial({
        color: new T.Color(th.water), transparent: true, opacity: th.id === 'submarino' ? .35 : .74,
        roughness: .12, metalness: .25, emissive: new T.Color(th.water), emissiveIntensity: th.id === 'neon' ? .35 : .06
      });
      const water = new T.Mesh(wg, wm);
      water.position.y = wl; water.receiveShadow = false; water.name = 'water';
      r.scene.add(water); r.water = water;
      if (quality() !== 'baja') {
        const base = wg.attributes.position.array.slice();
        r.anim.push((dt, t) => {
          const p = wg.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const x = base[i * 3], z = base[i * 3 + 2];
            p.setY(i, Math.sin(x * .16 + t * 1.5) * .16 + Math.cos(z * .19 + t * 1.1) * .14);
          }
          p.needsUpdate = true; wg.computeVertexNormals();
        });
      }
    }
    /* techo de cueva */
    if (spec.world.terrain === 'cave') {
      const cg = new T.PlaneGeometry(M, M, 30, 30); cg.rotateX(Math.PI / 2);
      const cp = cg.attributes.position;
      for (let i = 0; i < cp.count; i++) cp.setY(i, 18 + H.fbm(cp.getX(i) / 9, cp.getZ(i) / 9, 3, spec.world.seed + 9) * 6);
      cg.computeVertexNormals();
      const ceil = new T.Mesh(cg, new T.MeshStandardMaterial({ color: new T.Color(th.rock), roughness: 1, side: T.DoubleSide, flatShading: true }));
      r.scene.add(ceil);
    }
    /* muro de límites: en modo abierto no hay muro, hay horizonte */
    if (spec.world.bounds !== false && !abierto) {
      const bm = new T.MeshStandardMaterial({ color: new T.Color(H.mix(th.rock, '#000000', .45)), roughness: 1, transparent: true, opacity: .35 });
      const bh = 26;
      [[0, -halfM], [0, halfM]].forEach(p => { const w = new T.Mesh(new T.BoxGeometry(M, bh, 1), bm); w.position.set(p[0], bh / 2 - 2, p[1]); r.scene.add(w); });
      [[-halfM, 0], [halfM, 0]].forEach(p => { const w = new T.Mesh(new T.BoxGeometry(1, bh, M), bm); w.position.set(p[0], bh / 2 - 2, p[1]); r.scene.add(w); });
    }
    /* la cámara tiene que ver hasta el borde del terreno */
    if (r.camera) { r.camera.far = Math.max(1400, M * 1.15); r.camera.updateProjectionMatrix(); }
  }

  R.groundY = function (r, x, z) {
    if (!r || !r.hf) return 0;
    const hf = r.hf;
    const gx = H.clamp((x + hf.half) / hf.step, 0, hf.N - 1.001);
    const gz = H.clamp((z + hf.half) / hf.step, 0, hf.N - 1.001);
    const x0 = Math.floor(gx), z0 = Math.floor(gz), fx = gx - x0, fz = gz - z0;
    const N = hf.N, g = hf.grid;
    const a = g[z0 * N + x0], b = g[z0 * N + x0 + 1], c = g[(z0 + 1) * N + x0], d = g[(z0 + 1) * N + x0 + 1];
    return H.lerp(H.lerp(a, b, fx), H.lerp(c, d, fx), fz);
  };

  /* ===================================================================
     ESTRUCTURAS VOXEL
     =================================================================== */
  function buildStructures(r, spec, th) {
    const blocks = [];
    const BS = 1;
    const boxGeo = new T.BoxGeometry(BS * .98, BS * .98, BS * .98);
    boxGeo.userData = { shared: true };
    (spec.structures || []).forEach((st, si) => {
      const def = UF.STRUCTURES[st.type] || UF.STRUCTURES.torre;
      const vox = Art.voxels(st.type, st.material, spec.world.seed + si * 13);
      /* posición */
      let bx = st.x === undefined ? 20 + si * 18 : st.x;
      let bz = st.z === undefined ? (si % 2 ? 4 : -4) : st.z;
      const half = spec.world.size / 2 - 8;
      bx = H.clamp(bx, -half, half); bz = H.clamp(bz, -half, half);
      let gy = R.groundY(r, bx, bz);
      /* aplana el terreno bajo la estructura */
      spec._flats.push({ x: bx, z: bz, r: (def.w + def.d) * .8 + 3, y: gy });
      if (spec.mode === 'fisica') gy = 0;
      vox.forEach(v => {
        const mat = Art.blockMat(v.m);
        const bdef = UF.BLOCKS[v.m] || UF.BLOCKS.wood;
        const m = new T.Mesh(boxGeo, mat);
        m.position.set(bx + v.x * BS, gy + v.y * BS + BS / 2, bz + v.z * BS);
        m.castShadow = shadowsOn(); m.receiveShadow = shadowsOn();
        m.userData = {
          block: true, mat: v.m, hp: bdef.hp * (spec.difficulty || 1), maxHp: bdef.hp,
          mass: bdef.mass, score: bdef.score, size: BS, destructible: st.destructible !== false,
          vel: new T.Vector3(), angVel: new T.Vector3(), grounded: false, sleep: 0,
          struct: si
        };
        r.scene.add(m); blocks.push(m);
      });
    });
    r.blocks = blocks;
    return blocks;
  }

  /* ===================================================================
     DECORADO
     =================================================================== */
  function buildProps(r, spec, th) {
    const kinds = (spec.props && spec.props.kinds && spec.props.kinds.length) ? spec.props.kinds : th.props;
    const density = (spec.props && spec.props.density) || 1;
    const abierto = spec.world.open === true;
    /* en modo abierto el decorado cubre también el anillo exterior */
    const S = abierto ? spec.world.size * UF.LIMITS.openFactor : spec.world.size, half = S / 2 - 4;
    const rnd = H.mulberry(spec.world.seed * 31 + 7);
    let n = Math.round((quality() === 'baja' ? 40 : quality() === 'media' ? 80 : 140) * density);
    if (abierto) n = Math.round(n * 1.6);
    if (spec.mode === 'fisica') n = Math.round(n * .45);
    const grp = new T.Group(); grp.name = 'props';
    for (let i = 0; i < n; i++) {
      const kind = kinds[(rnd() * kinds.length) | 0];
      let x = (rnd() * 2 - 1) * half, z = (rnd() * 2 - 1) * half;
      const y = R.groundY(r, x, z);
      if (y < spec.world.waterLevel + .3 && kind !== 'coral' && kind !== 'seaweed' && kind !== 'bubble') continue;
      if (Math.abs(x) < 6 && Math.abs(z) < 6) continue;
      const m = Art.model(kind, spec.theme, { seed: (rnd() * 1000) | 0, scale: .75 + rnd() * .7 });
      m.position.set(x, y, z);
      m.rotation.y = rnd() * H.TAU;
      grp.add(m);
      if (m.userData.flame) {
        const fl = m.userData.flame, lt = m.userData.light;
        r.anim.push((dt, t) => { const s = 1 + Math.sin(t * 11 + i) * .18; fl.scale.set(s, s * 1.2, s); if (lt) lt.intensity = 5 + Math.sin(t * 13 + i) * 2.2; });
      }
    }
    r.scene.add(grp); r.props = grp;
  }

  /* ===================================================================
     PARTÍCULAS
     =================================================================== */
  function makeParticles(r) {
    const N = quality() === 'baja' ? 220 : 620;
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.setAttribute('psize', new T.BufferAttribute(siz, 1));
    const mat = new T.PointsMaterial({ size: .34, vertexColors: true, transparent: true, opacity: .95, depthWrite: false, sizeAttenuation: true, blending: T.AdditiveBlending });
    const pts = new T.Points(geo, mat);
    pts.frustumCulled = false;
    r.scene.add(pts);
    const pool = [];
    for (let i = 0; i < N; i++) pool.push({ i: i, life: 0, max: 1, v: new T.Vector3(), g: -9 });
    let cursor = 0;
    const P = {
      points: pts, pool: pool,
      burst(p, count, color, opt) {
        opt = opt || {};
        const c = new T.Color(color || '#ffc247');
        for (let k = 0; k < count; k++) {
          const pt = pool[cursor]; cursor = (cursor + 1) % N;
          pt.life = pt.max = opt.life || (0.5 + Math.random() * 0.7);
          const sp = opt.speed || 6;
          pt.v.set((Math.random() - .5) * sp, Math.random() * sp * (opt.up === false ? .3 : 1) + (opt.up || 1.5), (Math.random() - .5) * sp);
          pt.g = opt.gravity === undefined ? -14 : opt.gravity;
          pos[pt.i * 3] = p.x + (Math.random() - .5) * .3;
          pos[pt.i * 3 + 1] = p.y + (Math.random() - .5) * .3;
          pos[pt.i * 3 + 2] = p.z + (Math.random() - .5) * .3;
          const v = .75 + Math.random() * .5;
          col[pt.i * 3] = c.r * v; col[pt.i * 3 + 1] = c.g * v; col[pt.i * 3 + 2] = c.b * v;
          siz[pt.i] = opt.size || .3;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.color.needsUpdate = true;
      },
      update(dt) {
        let dirty = false;
        for (let i = 0; i < N; i++) {
          const pt = pool[i];
          if (pt.life <= 0) { if (siz[i] !== 0) { siz[i] = 0; pos[i * 3 + 1] = -9999; dirty = true; } continue; }
          pt.life -= dt;
          pt.v.y += pt.g * dt;
          pos[i * 3] += pt.v.x * dt; pos[i * 3 + 1] += pt.v.y * dt; pos[i * 3 + 2] += pt.v.z * dt;
          const f = H.clamp(pt.life / pt.max, 0, 1);
          siz[i] = f * .5;
          col[i * 3] *= .995; col[i * 3 + 1] *= .99; col[i * 3 + 2] *= .985;
          dirty = true;
        }
        if (dirty) { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.attributes.psize.needsUpdate = true; }
      }
    };
    r.particles = P;
    return P;
  }
  R.burst = (r, p, n, c, o) => { if (r && r.particles) r.particles.burst(p, n, c, o); };

  /* ===================================================================
     BUILD COMPLETO
     =================================================================== */
  /* modelos propios del taller (modeler.js): decorativos, como el decorado.
     Se asientan sobre el terreno usando su caja mínima para que no floten. */
  function buildModels(r, spec) {
    const lib = (spec.models && spec.models.lib) || {};
    const placed = (spec.models && spec.models.placed) || [];
    if (!placed.length || !W.UFModel) return;
    const grp = new T.Group(); grp.name = 'models';
    placed.forEach(pl => {
      const model = lib[pl.model];
      if (!model || !model.parts || !model.parts.length) return;
      let g;
      try { g = W.UFModel.build(model); } catch (e) { console.warn('[models]', e); return; }
      const s = pl.scale || 1;
      g.scale.set(s, s, s);
      g.rotation.y = H.rad(pl.rotY || 0);
      g.updateMatrixWorld(true);
      const bb = new T.Box3().setFromObject(g);
      const x = pl.x || 0, z = pl.z || 0;
      const ground = R.groundY(r, x, z);
      g.position.set(x, ground + (pl.y || 0) - bb.min.y, z);
      grp.add(g);
    });
    r.scene.add(grp); r.models = grp;
  }

  R.build = function (host, spec, opts) {
    opts = opts || {};
    const r = R.init(host, opts);
    if (!r) return null;
    R.data = r;
    spec = H.deepCopy(spec);
    const th = UF.THEMES[spec.theme] || UF.THEMES.bosque;
    r.spec = spec; r.theme = th;
    spec.world.waterLevel = spec.world.waterLevel === undefined ? -0.7 : spec.world.waterLevel;

    buildLights(r, th, spec);
    buildSky(r, th, spec);

    /* zonas planas previstas (spawn, meta, estructuras) */
    spec._flats = [];
    const S = spec.world.size;
    spec._flats.push({ x: 0, z: 0, r: 9, y: 0 });
    if (spec.mode !== 'fisica') spec._flats.push({ x: spec.goal.x, z: spec.goal.z, r: 7, y: 0 });
    (spec.structures || []).forEach((st, i) => {
      const def = UF.STRUCTURES[st.type] || UF.STRUCTURES.torre;
      spec._flats.push({ x: st.x === undefined ? 20 + i * 18 : st.x, z: st.z || 0, r: (def.w + def.d) * .7 + 3, y: 0 });
    });

    /* La altura real de cada zona plana se calcula ANTES de construir el
       terreno: así el aplanado se aplica en una sola pasada y no hace falta
       tirar la escena y reconstruirla (eso borraba cielo, luces y niebla). */
    if (spec.world.heightScale > 2 && spec.world.terrain !== 'grid') {
      const ctxF = { abierto: spec.world.open === true, coreHalf: S / 2 };
      const libre = Object.assign({}, spec, { _flats: [] });
      spec._flats.forEach(f => { f.y = heightAt(libre, th, f.x, f.z, S, S / 2, ctxF); });
    }

    buildTerrain(r, spec, th);
    buildStructures(r, spec, th);
    buildProps(r, spec, th);
    buildModels(r, spec);
    makeParticles(r);

    /* --- entidades --- */
    r.entities = { collectibles: [], hazards: [], enemies: [], projectiles: [], friends: [], movers: [] };

    /* coleccionables */
    const pathLen = spec.mode === 'fisica' ? 20 : S * 0.72;
    (spec.collectibles || []).forEach((c, ci) => {
      const def = UF.COLLECTIBLES[c.type] || UF.COLLECTIBLES.moneda;
      const rnd = H.mulberry(spec.world.seed + ci * 91);
      for (let i = 0; i < (c.count || 0); i++) {
        const t = (i + 1) / ((c.count || 1) + 1);
        let x, z;
        if (spec.mode === 'fisica') { x = 6 + rnd() * 26; z = (rnd() * 2 - 1) * 22; }
        else { x = t * pathLen - pathLen * .12; z = (rnd() * 2 - 1) * (S * .16); }
        const m = Art.collectible(c.type, def);
        const y = R.groundY(r, x, z);
        if (y < spec.world.waterLevel && spec.mode !== 'submarino') continue;
        m.position.set(x, y + 1.1, z);
        m.userData = { kind: 'collect', def: def, type: c.type, taken: false, baseY: y + 1.1, ph: rnd() * 6 };
        r.scene.add(m); r.entities.collectibles.push(m);
        r.anim.push((dt, tt) => {
          if (m.userData.taken) return;
          m.rotation.y += dt * 2.2;
          m.position.y = m.userData.baseY + Math.sin(tt * 2.4 + m.userData.ph) * .18;
        });
      }
    });

    /* peligros */
    (spec.hazards || []).forEach((hz, hi) => {
      const def = UF.HAZARDS[hz.type] || UF.HAZARDS.pinchos;
      const rnd = H.mulberry(spec.world.seed + hi * 57 + 3);
      for (let i = 0; i < (hz.count || 0); i++) {
        const t = (i + 1) / ((hz.count || 1) + 1);
        const x = spec.mode === 'fisica' ? (18 + rnd() * 30) : (t * pathLen - pathLen * .1 + (rnd() * 2 - 1) * 5);
        const z = (rnd() * 2 - 1) * (S * .1);
        const y = R.groundY(r, x, z);
        if (y < spec.world.waterLevel - .2 && def.mesh !== 'water') continue;
        const m = Art.hazard(def, 1.1);
        m.position.set(x, y, z);
        m.userData = { kind: 'hazard', def: def, type: hz.type, dmg: def.dmg };
        r.scene.add(m); r.entities.hazards.push(m);
        if (m.userData.spinZ) r.anim.push(dt => { m.children[0].rotation.z += dt * 7; });
        if (def.mesh === 'lava') {
          const lt = new T.PointLight(0xff5a1e, 4, 9, 2); lt.position.copy(m.position).add(new T.Vector3(0, 1, 0)); r.scene.add(lt);
          r.anim.push((dt, tt) => { lt.intensity = 3.4 + Math.sin(tt * 5 + i) * 1.2; });
        }
      }
    });

    /* enemigos */
    (spec.enemies || []).forEach((e, ei) => {
      const def = Object.assign({}, UF.ENEMIES[e.type] || UF.ENEMIES.slime, e);
      const rnd = H.mulberry(spec.world.seed + ei * 131 + 11);
      const diff = spec.difficulty || 1;
      for (let i = 0; i < (e.count || 0); i++) {
        let x, z;
        if (spec.mode === 'fisica') {
          const st = (spec.structures || [])[Math.min(i % Math.max(1, (spec.structures || []).length), (spec.structures || []).length - 1)];
          x = (st ? st.x : 26) + (rnd() * 2 - 1) * 2.4;
          z = (st ? st.z || 0 : 0) + (rnd() * 2 - 1) * 2.4;
        } else if (spec.mode === 'fps') {
          const t = (i + 1) / ((e.count || 1) + 1);
          x = t * S * .68; z = (rnd() * 2 - 1) * S * .22;
        } else {
          const t = (i + 1) / ((e.count || 1) + 1);
          x = t * pathLen - pathLen * .05; z = (rnd() * 2 - 1) * S * .13;
        }
        const hgt = 1.5 * (def.size || 1);
        const m = Art.actor(def, def.id, hgt);
        const y = spec.mode === 'fisica' ? findBlockTop(r, x, z, hgt) : R.groundY(r, x, z);
        m.position.set(x, y, z);
        m.userData = {
          kind: 'enemy', def: def, type: e.type, hp: Math.max(1, Math.round(def.hp * diff)),
          maxHp: def.hp, dead: false, ai: e.ai || def.ai || 'patrol', speed: def.speed * (0.85 + diff * .2),
          dmg: def.dmg, score: def.score, home: new T.Vector3(x, y, z), dir: rnd() > .5 ? 1 : -1,
          t: rnd() * 10, flyH: 1.6 + rnd() * 3, cooldown: 0, size: def.size || 1
        };
        r.scene.add(m); r.entities.enemies.push(m);
      }
    });

    /* amigos a defender (modo física) */
    (spec.friends || []).forEach((f, fi) => {
      const def = UF.PLAYERS[f] || UF.ENEMIES[f] || UF.PLAYERS.pajaro;
      const rnd = H.mulberry(spec.world.seed + fi * 71 + 5);
      const x = -14 + (rnd() * 2 - 1) * 5, z = (rnd() * 2 - 1) * 8;
      const m = Art.actor(def, def.id, 1.4 * (def.scale || 1));
      m.position.set(x, R.groundY(r, x, z), z);
      m.userData = { kind: 'friend', def: def, type: f, alive: true, ph: rnd() * 6, home: m.position.clone() };
      r.scene.add(m); r.entities.friends.push(m);
      r.anim.push((dt, t) => { if (m.userData.alive) m.position.y = m.userData.home.y + Math.abs(Math.sin(t * 3 + m.userData.ph)) * .18; });
    });

    /* jugador */
    const pdef = UF.PLAYERS[spec.player.type] || UF.PLAYERS.heroe;
    const ph = 1.75 * (spec.player.scale || 1) * (pdef.scale || 1);
    const pm = Art.actor(Object.assign({}, pdef, { color: spec.player.color || pdef.color }), pdef.id, ph);
    const spawnX = spec.mode === 'fisica' ? -18 : 0;
    const spawnY = R.groundY(r, spawnX, 0) + 0.05;
    pm.position.set(spawnX, spawnY, 0);
    pm.userData = {
      kind: 'player', def: pdef, height: ph, radius: ph * .28,
      vel: new T.Vector3(), onGround: false, hp: spec.player.hp, lives: spec.player.lives,
      invuln: 0, face: 1, dead: false, jumpHeld: false, coyote: 0, buffer: 0, ammo: 0
    };
    r.scene.add(pm); r.player = pm;
    r.spawn = new T.Vector3(spawnX, spawnY, 0);

    /* arma visible del jugador */
    if (spec.mode === 'fisica' || spec.weapons.length) {
      const sl = new T.Group();
      const wm = Art.mat('wood', '#7a4a22', { rough: .95 });
      const fork1 = new T.Mesh(new T.CylinderGeometry(.07, .09, 1.1, 6), wm); fork1.position.set(-.34, .5, 0); fork1.rotation.z = .3;
      const fork2 = new T.Mesh(new T.CylinderGeometry(.07, .09, 1.1, 6), wm); fork2.position.set(.34, .5, 0); fork2.rotation.z = -.3;
      const handle = new T.Mesh(new T.CylinderGeometry(.09, .11, .9, 6), wm); handle.position.set(0, -.3, 0);
      const band = new T.Mesh(new T.BoxGeometry(.9, .07, .05), new T.MeshStandardMaterial({ color: 0x8a3a2a, roughness: .9 }));
      band.position.set(0, .95, 0);
      sl.add(fork1, fork2, handle, band);
      sl.userData.band = band;
      sl.position.set(0, ph * .55, .5);
      pm.add(sl);
      r.slingshot = sl;
    }

    /* meta */
    const gdef = Object.assign({}, UF.GOALS[spec.goal.type] || UF.GOALS.puerta, spec.goal);
    if (gdef.mesh !== 'none') {
      const gm = Art.goal(gdef);
      const gx = spec.mode === 'fisica' ? 0 : spec.goal.x, gz = spec.goal.z || 0;
      const gy = R.groundY(r, gx, gz);
      gm.position.set(gx, gy, gz);
      gm.userData = { kind: 'goal', def: gdef };
      r.scene.add(gm); r.goalObj = gm;
      if (gm.userData.spinY) r.anim.push(dt => { gm.userData.spinY.rotation.y += dt * 1.6; });
      if (gm.userData.wave) r.anim.push((dt, t) => { gm.userData.wave.rotation.y = Math.sin(t * 2) * .28; });
      const gl = new T.PointLight(new T.Color(gdef.color), 5, 16, 2); gl.position.set(gx, gy + 3, gz); r.scene.add(gl);
      r.anim.push((dt, t) => { gl.intensity = 4 + Math.sin(t * 3) * 1.6; });
    }

    /* cámara inicial */
    r.camMode = (UF.MODES[spec.mode] || {}).camera || 'follow3d';
    r.camera.fov = spec.camera.fov || 62;
    r.camera.updateProjectionMatrix();
    r.camTarget = new T.Vector3().copy(pm.position);
    r.yaw = 0; r.pitch = -0.18;
    r.camDist = spec.camera.distance || 9;
    placeCamera(r, 0);

    return r;
  };

  function findBlockTop(r, x, z, h) {
    let top = R.groundY(r, x, z);
    (r.blocks || []).forEach(b => {
      if (Math.abs(b.position.x - x) < .8 && Math.abs(b.position.z - z) < .8) top = Math.max(top, b.position.y + .5);
    });
    return top;
  }

  /* ---------------- cámara ---------------- */
  function placeCamera(r, dt) {
    const p = r.player; if (!p) return;
    const sp = r.spec;
    if (r.camMode === 'fps') {
      p.getWorldPosition(r.camera.position);
      r.camera.position.y += p.userData.height * .82;
      const dir = new T.Vector3(Math.sin(r.yaw) * Math.cos(r.pitch), Math.sin(r.pitch), Math.cos(r.yaw) * Math.cos(r.pitch));
      r.camera.lookAt(r.camera.position.clone().add(dir));
      return;
    }
    if (r.camMode === 'slingshot') {
      const tgt = r.camFocus || new T.Vector3(6, 3, 0);
      const desired = new T.Vector3(tgt.x - 26, tgt.y + 12, tgt.z + 24);
      r.camera.position.lerp(desired, Math.min(1, dt * 3.4));
      r.camTarget.lerp(tgt, Math.min(1, dt * 4));
      r.camera.lookAt(r.camTarget);
      return;
    }
    /* follow3d */
    const dist = r.camDist, hgt = sp.camera.height || 4.5;
    const off = new T.Vector3(Math.sin(r.yaw) * dist, hgt, Math.cos(r.yaw) * dist);
    const desired = p.position.clone().add(off);
    const gy = R.groundY(r, desired.x, desired.z);
    desired.y = Math.max(desired.y, gy + 1.6);
    r.camera.position.lerp(desired, Math.min(1, dt * 5.2));
    const look = p.position.clone().add(new T.Vector3(0, p.userData.height * .7, 0));
    r.camTarget.lerp(look, Math.min(1, dt * 7));
    r.camera.lookAt(r.camTarget);
    /* sol sigue al jugador para sombras nítidas */
    if (r.sun) { r.sun.position.set(p.position.x + 55, 85, p.position.z + 35); r.sun.target.position.copy(p.position); r.sun.target.updateMatrixWorld(); }
    if (r.sky) r.sky.position.copy(r.camera.position);
  }
  R.placeCamera = placeCamera;
  R.setYaw = (r, y) => { r.yaw = y; };
  R.orbit = (r, dy, dp) => { r.yaw += dy; r.pitch = H.clamp(r.pitch + dp, -1.2, 1.1); };

  /* ---------------- intro cinematográfica ---------------- */
  R.intro = function (r, spec, onDone) {
    if (!r) return onDone && onDone();
    const ext = spec.intro && spec.intro.externalAsset;
    if(ext && ext.media && ext.media.url && !spec.intro.__externalPlayed){
      spec.intro.__externalPlayed=true;
      const capa=document.createElement('div');capa.style.cssText='position:fixed;inset:0;z-index:99999;background:#000;display:grid;place-items:center;color:#fff';
      let medio;if(ext.media.kind==='video'){medio=document.createElement('video');medio.src=ext.media.url;medio.controls=true;medio.autoplay=true;medio.playsInline=true;medio.style.cssText='max-width:100%;max-height:100%'}else if(ext.media.kind==='audio'){medio=document.createElement('audio');medio.src=ext.media.url;medio.controls=true;medio.autoplay=true}else{medio=document.createElement('img');medio.src=ext.media.url;medio.alt=ext.media.nombre||'Intro';medio.style.cssText='max-width:100%;max-height:100%;object-fit:contain'}
      const seguir=document.createElement('button');seguir.textContent='Continuar';seguir.style.cssText='position:absolute;right:18px;bottom:18px;padding:10px 16px';capa.append(medio,seguir);document.body.append(capa);
      let fin=false;const done=()=>{if(fin)return;fin=true;capa.remove();R.intro(r,spec,onDone)};seguir.onclick=done;if((ext.media.kind==='video'||ext.media.kind==='audio')&&ext.manifest.volver!==false)medio.addEventListener('ended',done,{once:true});return;
    }
    const dur = spec.intro.duration || 4;
    const p0 = new T.Vector3(-spec.world.size * .35, 26, spec.world.size * .3);
    const p1 = new T.Vector3(6, 7, 20);
    const target = r.player ? r.player.position.clone().add(new T.Vector3(0, 1.4, 0)) : new T.Vector3();
    let t = 0, done = false;
    r.introActive = true;
    const fn = (dt) => {
      t += dt;
      const k = H.clamp(t / dur, 0, 1), e = H.smooth(k);
      r.camera.position.lerpVectors(p0, p1, e);
      r.camera.position.y += Math.sin(t * .9) * .8;
      r.camera.lookAt(target);
      if (k >= 1 && !done) {
        done = true; r.introActive = false;
        r.anim = r.anim.filter(f => f !== fn);
        onDone && onDone();
      }
    };
    r.anim.push(fn);
  };

  R.screenshot = function (r) {
    if (!r || !r.renderer) return null;
    r.renderer.render(r.scene, r.camera);
    return r.renderer.domElement.toDataURL('image/png');
  };

  /* ---------------- grabar la escena 3D a WebM ----------------
     captureStream + MediaRecorder: sin ffmpeg ni dependencias, y el códec
     (VP8/VP9 de libvpx) es BSD, así que el archivo es libre de licencias GPL. */
  let rec = null, trozos = [];

  function tipoVideo() {
    const candidatos = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    for (const t of candidatos) {
      if (W.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t;
    }
    return '';
  }

  /* El lienzo WebGL del editor solo pinta cuando algo cambia y se crea sin
     preserveDrawingBuffer, así que captureStream sobre él no ve fotogramas.
     Se fuerza el render y se refleja cada cuadro en un lienzo 2D, que sí
     alimenta al grabador. */
  function espejo3D(datos, fps, dimensiones) {
    const origen = datos.renderer.domElement;
    const espejo = W.document.createElement('canvas');
    espejo.width = dimensiones ? dimensiones[0] : origen.width;
    espejo.height = dimensiones ? dimensiones[1] : origen.height;
    const ctx = espejo.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const stream = espejo.captureStream(fps);
    let vivo = true, cuadros = 0;
    (function latir() {
      if (!vivo) return;
      try {
        datos.renderer.render(datos.scene, datos.camera);
        ctx.drawImage(origen, 0, 0, espejo.width, espejo.height);
        cuadros++;
      } catch (e) { }
      W.requestAnimationFrame(latir);
    })();
    return {
      stream,
      cuadros: () => cuadros,
      parar() {
        vivo = false;
        try { stream.getVideoTracks().forEach(t => t.stop()); } catch (e) { }
      },
    };
  }

  /* Formatos de salida. null = el tamaño nativo del editor; los demás fueran
     el render a la resolución exacta del clip, así el vertical de redes no es
     un recorte ni lleva bandas negras. */
  const FORMATOS = {
    horizontal: { dim: null, sufijo: 'escena' },
    vertical: { dim: [720, 1280], sufijo: 'vertical' },
    cuadrado: { dim: [960, 960], sufijo: 'cuadrado' },
  };
  R.formatos = FORMATOS;

  R.grabar = function (segundos, formato) {
    const datos = (W.UFPanels && W.UFPanels.world && W.UFPanels.world.game && W.UFPanels.world.game.r) || R.data;
    const canvas = datos && datos.renderer && datos.renderer.domElement;
    if (rec) { H.toast('Ya hay una grabación en curso', 'warn'); return Promise.resolve({ ok: false, error: 'grabando' }); }
    if (!canvas) { H.toast('Abre la vista 3D antes de grabar', 'warn'); return Promise.resolve({ ok: false, error: 'sin canvas' }); }
    if (!W.MediaRecorder || !canvas.captureStream) { H.toast('Esta vista no sabe grabar vídeo', 'err'); return Promise.resolve({ ok: false, error: 'sin MediaRecorder' }); }

    const f = FORMATOS[formato] || FORMATOS.horizontal;
    const tipo = tipoVideo();
    const fps = 30;
    /* Con el ratio de pantalla al 100 % el lienzo del editor deja de mandar: el
       búfer pasa a medir exactamente lo que pide el formato. */
    const ratio = datos.renderer.getPixelRatio();
    if (f.dim) {
      datos.grabando = true;
      datos.renderer.setPixelRatio(1);
      datos.renderer.setSize(f.dim[0], f.dim[1], false);
      datos.camera.aspect = f.dim[0] / f.dim[1];
      datos.camera.updateProjectionMatrix();
    }
    const espejo = espejo3D(datos, fps, f.dim);
    const stream = espejo.stream;
    try {
      const audio = W.UFAudio && W.UFAudio.destino && W.UFAudio.destino();
      if (audio) audio.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    } catch (e) { /* escena muda si el audio no está montado */ }

    function volver() {
      if (!f.dim) return;
      datos.grabando = false;
      datos.renderer.setPixelRatio(ratio);
      R.resize(datos);
    }

    return new Promise(res => {
      let grab;
      try { grab = tipo ? new MediaRecorder(stream, { mimeType: tipo, videoBitsPerSecond: 2400000 }) : new MediaRecorder(stream); }
      catch (e) { espejo.parar(); volver(); H.toast('No se pudo crear el grabador: ' + e.message, 'err'); res({ ok: false, error: e.message }); return; }
      const mime = grab.mimeType || tipo || 'video/webm';
      const partes = [];
      const t0 = Date.now();
      grab.ondataavailable = ev => { if (ev.data && ev.data.size) partes.push(ev.data); };
      grab.onstop = () => {
        rec = null;
        const reales = (Date.now() - t0) / 1000;
        const cuadros = espejo.cuadros();
        espejo.parar();
        volver();
        if (W.obWorkspace) W.obWorkspace.throttle(false);
        const blob = new Blob(partes, { type: mime });
        if (!blob.size) { H.toast('La grabación salió vacía', 'err'); res({ ok: false, error: 'vacío' }); return; }
        const nombre = H.slug((UF.project && UF.project.spec && UF.project.spec.meta && UF.project.spec.meta.name) || 'ultraforge')
          + '-' + f.sufijo + '.webm';
        H.downloadBlob(nombre, blob);
        const medidas = (f.dim ? f.dim[0] + '×' + f.dim[1] : canvas.width + '×' + canvas.height)
          + ' · ' + (reales > 0 ? Math.round(cuadros / reales) : 0) + ' fps';
        H.toast('🎬 ' + f.sufijo + ' grabado · ' + H.bytes(blob.size) + ' · ' + medidas, 'ok', 4500);
        res({ ok: true, bytes: blob.size, nombre, w: f.dim ? f.dim[0] : canvas.width, h: f.dim ? f.dim[1] : canvas.height, fps: Math.round(cuadros / Math.max(.001, reales)) });
      };
      rec = grab;
      grab.start(500);
      if (W.obWorkspace) W.obWorkspace.throttle(true);
      const dur = H.clamp(segundos || 6, 2, 60);
      H.toast('⏺ Grabando ' + f.sufijo + ' ' + dur + ' s…', 'warn', dur * 1000);
      setTimeout(() => { if (rec) rec.stop(); }, dur * 1000);
    });
  };
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["render.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

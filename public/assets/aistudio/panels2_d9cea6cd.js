/* ===================================================================
   ULTRAFORGE · panels2.js — Objetos · Arte · SFX · Música · Jugar · TV · Exportar · IA local
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF, Art = W.UFArt, Au = W.UFAudio, R = W.UFRender, Ph = W.UFPhys, M = W.UFModes, AG = W.UFAgents, T = W.THREE;
  const P = W.UFPanels = W.UFPanels || {};
  const ctl = () => P.ctl, sel = () => P.select;

  /* ===================================================================
     OBJETOS
     =================================================================== */
  P.buildObjects = function (host) {
    H.clear(host);
    const cols = H.el('div', { class: 'cols', style: { flex: '1' } });
    host.appendChild(cols);
    const left = H.el('div', { class: 'pane', style: { flex: '1 1 55%' } });
    left.appendChild(H.el('div', { class: 'pane-head', html: '<span>Inventario del mundo</span><span class="spacer"></span><span class="chip" id="objCount">—</span>' }));
    const body = H.el('div', { class: 'pane-body' });
    left.appendChild(body);
    cols.appendChild(left);
    const right = H.el('div', { class: 'pane right', style: { flex: '1 1 45%' } });
    right.appendChild(H.el('div', { class: 'pane-head', html: '<span>Editor de spec</span>' }));
    const rb = H.el('div', { class: 'pane-body' });
    right.appendChild(rb);
    cols.appendChild(right);

    const spec = UF.spec();
    const up = () => { UF.touch(); P.ev.emit('specChanged'); };
    let selItem = null;

    function render() {
      H.clear(body);
      const groups = [
        { name: '🧍 Jugador', items: [Object.assign({ _k: 'player' }, spec.player)] },
        { name: '👾 Enemigos', items: spec.enemies.map((e, i) => Object.assign({ _k: 'enemy', _i: i, _def: UF.ENEMIES[e.type] || {} }, e)) },
        { name: '✨ Coleccionables', items: spec.collectibles.map((e, i) => Object.assign({ _k: 'col', _i: i, _def: UF.COLLECTIBLES[e.type] || {} }, e)) },
        { name: '☠️ Peligros', items: spec.hazards.map((e, i) => Object.assign({ _k: 'hz', _i: i, _def: UF.HAZARDS[e.type] || {} }, e)) },
        { name: '🏗️ Estructuras', items: spec.structures.map((e, i) => Object.assign({ _k: 'st', _i: i, _def: UF.STRUCTURES[e.type] || {} }, e)) },
        { name: '🧊 Modelos propios', items: ((spec.models && spec.models.placed) || []).map((e, i) => Object.assign({ _k: 'md', _i: i, _def: { label: ((spec.models.lib || {})[e.model] || {}).name || e.model } }, e)) },
        { name: '🔫 Armas', items: spec.weapons.map((e, i) => Object.assign({ _k: 'wp', _i: i, _def: UF.WEAPONS[e.id] || {} }, e)) },
        { name: '🏁 Meta', items: [Object.assign({ _k: 'goal', _def: UF.GOALS[spec.goal.type] || {} }, spec.goal)] }
      ];
      let total = 0;
      groups.forEach(g => {
        if (!g.items.length) return;
        body.appendChild(H.el('h4', { text: g.name }));
        const tbl = H.el('table', { class: 'tbl' });
        const thead = H.el('thead');
        thead.appendChild(H.el('tr', {}, [H.el('th', { text: '#' }), H.el('th', { text: 'Tipo' }), H.el('th', { text: 'Cant.' }), H.el('th', { text: 'Detalle' }), H.el('th', { text: '' })]));
        tbl.appendChild(thead);
        const tb = H.el('tbody');
        g.items.forEach((it, idx) => {
          total += it.count || 1;
          const tr = H.el('tr', { class: selItem === it ? 'sel' : '' });
          tr.appendChild(H.el('td', { text: String(idx + 1) }));
          tr.appendChild(H.el('td', { text: (it._def && it._def.label) || it.type || it.id || '—' }));
          tr.appendChild(H.el('td', { text: it.count !== undefined ? String(it.count) : '1' }));
          tr.appendChild(H.el('td', { class: 'mut', text: detail(it) }));
          tr.appendChild(H.el('td', {}, [H.el('button', { class: 'btn xs ghost', text: '✎', onclick: e => { e.stopPropagation(); selItem = it; render(); renderProps(it); } })]));
          tr.addEventListener('click', () => { selItem = it; render(); renderProps(it); });
          tb.appendChild(tr);
        });
        tbl.appendChild(tb);
        body.appendChild(tbl);
      });
      const c = host.querySelector('#objCount');
      if (c) c.textContent = total + ' entidades';
      if (selItem) renderProps(selItem);
    }
    function detail(it) {
      switch (it._k) {
        case 'player': return 'vel ' + it.speed + ' · salto ' + it.jump + ' · hp ' + it.hp;
        case 'enemy': return 'IA ' + (it.ai || it._def.ai) + ' · hp ' + it._def.hp + ' · daño ' + it._def.dmg;
        case 'col': return 'valor ' + (it._def.value || 0) + ' pts · dispersión ' + (it.scatter || 'path');
        case 'hz': return 'daño ' + it._def.dmg;
        case 'st': return 'pos ' + (it.x || 0) + ',' + (it.z || 0) + ' · ' + (it.material || 'mixed') + (it.destructible ? ' · destructible' : '');
        case 'md': return 'pos ' + (it.x || 0) + ',' + (it.z || 0) + ' · escala ' + (it.scale || 1) + ' · decorativo';
        case 'wp': return 'tipo ' + it._def.type + ' · daño ' + it._def.dmg + ' · munición ' + (it._def.ammo === Infinity ? '∞' : it._def.ammo);
        case 'goal': return 'pos ' + Math.round(it.x) + ',' + Math.round(it.z || 0);
      }
      return '';
    }
    function renderProps(it) {
      H.clear(rb);
      if (!it) { rb.appendChild(H.el('p', { class: 'mut', text: 'Selecciona una entidad.' })); return; }
      rb.appendChild(H.el('h3', { text: (it._def && it._def.label) || it._k }));
      const save = () => { up(); render(); P.ev.emit('rebuild'); };
      if (it._k === 'player') {
        rb.appendChild(P.ctl('Personaje', P.select(Object.values(UF.PLAYERS).map(p => ({ id: p.id, label: p.label })), it.type, v => { it.type = v; it.scale = UF.PLAYERS[v].scale; save(); })));
        rb.appendChild(P.ctl('Velocidad', P.range(it.speed, 2, 20, .1, v => { it.speed = v; up(); }, v => Number(v).toFixed(1))));
        rb.appendChild(P.ctl('Salto', P.range(it.jump, 4, 22, .5, v => { it.jump = v; up(); })));
        rb.appendChild(P.ctl('Salud', P.num(it.hp, v => { it.hp = v; save(); }, 1, 999)));
        rb.appendChild(P.ctl('Vidas', P.num(it.lives, v => { it.lives = v; save(); }, 1, 9)));
        rb.appendChild(P.chk('Doble salto', it.doubleJump, v => { it.doubleJump = v; save(); }));
      } else if (it._k === 'enemy') {
        rb.appendChild(P.ctl('Tipo', P.select(Object.values(UF.ENEMIES).map(p => ({ id: p.id, label: p.label })), it.type, v => { it.type = v; it.ai = UF.ENEMIES[v].ai; save(); })));
        rb.appendChild(P.ctl('Cantidad', P.num(it.count, v => { it.count = H.clamp(v, 0, 200); save(); }, 0, 200)));
        rb.appendChild(P.ctl('IA', P.select([{ id: 'static', label: 'Quieto (objetivo)' }, { id: 'patrol', label: 'Patrulla' }, { id: 'chase', label: 'Persigue' }, { id: 'fly', label: 'Volador' }, { id: 'shoot', label: 'Tirador' }, { id: 'boss', label: 'Jefe' }], it.ai || it._def.ai, v => { it.ai = v; save(); })));
        rb.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Vida base' }), H.el('b', { text: it._def.hp })]));
        rb.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Puntos' }), H.el('b', { text: it._def.score })]));
        rb.appendChild(P.btn('🗑 Quitar grupo', 'xs danger block', () => { spec.enemies.splice(it._i, 1); selItem = null; save(); }));
      } else if (it._k === 'col') {
        rb.appendChild(P.ctl('Tipo', P.select(Object.values(UF.COLLECTIBLES).map(p => ({ id: p.id, label: p.label })), it.type, v => { it.type = v; save(); })));
        rb.appendChild(P.ctl('Cantidad', P.num(it.count, v => { it.count = H.clamp(v, 0, 300); save(); }, 0, 300)));
        rb.appendChild(P.ctl('Dispersión', P.select([{ id: 'path', label: 'A lo largo del camino' }, { id: 'random', label: 'Aleatoria' }, { id: 'ring', label: 'En círculo' }], it.scatter || 'path', v => { it.scatter = v; save(); })));
        rb.appendChild(P.btn('🗑 Quitar', 'xs danger block', () => { spec.collectibles.splice(it._i, 1); selItem = null; save(); }));
      } else if (it._k === 'hz') {
        rb.appendChild(P.ctl('Tipo', P.select(Object.values(UF.HAZARDS).map(p => ({ id: p.id, label: p.label })), it.type, v => { it.type = v; save(); })));
        rb.appendChild(P.ctl('Cantidad', P.num(it.count, v => { it.count = H.clamp(v, 0, 120); save(); }, 0, 120)));
        rb.appendChild(P.btn('🗑 Quitar', 'xs danger block', () => { spec.hazards.splice(it._i, 1); selItem = null; save(); }));
      } else if (it._k === 'st') {
        rb.appendChild(P.ctl('Tipo', P.select(Object.values(UF.STRUCTURES).map(p => ({ id: p.id, label: p.label })), it.type, v => { it.type = v; save(); })));
        rb.appendChild(P.ctl('Material', P.select(Object.values(UF.BLOCKS).map(p => ({ id: p.id, label: p.label })), it.material || 'mixed', v => { it.material = v; save(); })));
        rb.appendChild(P.ctl('Copias', P.num(it.count, v => { it.count = H.clamp(v, 1, 12); save(); }, 1, 12)));
        rb.appendChild(P.ctl('X', P.range(it.x || 0, -spec.world.size / 2, spec.world.size / 2, 1, v => { it.x = v; up(); })));
        rb.appendChild(P.ctl('Z', P.range(it.z || 0, -spec.world.size / 2, spec.world.size / 2, 1, v => { it.z = v; up(); })));
        rb.appendChild(P.chk('Destructible', it.destructible !== false, v => { it.destructible = v; save(); }));
        rb.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Bloques aprox.' }), H.el('b', { text: String(Art.voxels(it.type, it.material, 1).length * (it.count || 1)) })]));
        rb.appendChild(P.btn('🗑 Quitar', 'xs danger block', () => { spec.structures.splice(it._i, 1); selItem = null; save(); }));
      } else if (it._k === 'md') {
        const lib = (spec.models && spec.models.lib) || {};
        rb.appendChild(P.ctl('Modelo', P.select(Object.keys(lib).map(k => ({ id: k, label: lib[k].name || k })), it.model, v => { it.model = v; save(); })));
        rb.appendChild(P.ctl('X', P.range(it.x || 0, -spec.world.size / 2, spec.world.size / 2, 1, v => { it.x = v; up(); })));
        rb.appendChild(P.ctl('Z', P.range(it.z || 0, -spec.world.size / 2, spec.world.size / 2, 1, v => { it.z = v; up(); })));
        rb.appendChild(P.ctl('Altura sobre el suelo', P.range(it.y || 0, -5, 20, .5, v => { it.y = v; up(); }, v => Number(v).toFixed(1))));
        rb.appendChild(P.ctl('Rotación Y (°)', P.range(it.rotY || 0, 0, 360, 5, v => { it.rotY = v; up(); })));
        rb.appendChild(P.ctl('Escala', P.range(it.scale || 1, .1, 8, .1, v => { it.scale = v; up(); }, v => Number(v).toFixed(1))));
        rb.appendChild(H.el('p', { class: 'mut small', text: 'Decorativo: no tiene colisión (igual que el decorado del mundo).' }));
        rb.appendChild(P.btn('🛠 Editar en Modelar', 'xs block', () => { P.nav('model'); P.ev.emit('modelerEdit', it.model); }));
        rb.appendChild(P.btn('🗑 Quitar del mundo', 'xs danger block', () => { spec.models.placed.splice(it._i, 1); selItem = null; save(); }));
      } else if (it._k === 'wp') {
        rb.appendChild(P.ctl('Arma', P.select(Object.values(UF.WEAPONS).map(p => ({ id: p.id, label: p.label })), it.id, v => { it.id = v; save(); })));
        rb.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Tipo de disparo' }), H.el('b', { text: it._def.type })]));
        rb.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Daño' }), H.el('b', { text: it._def.dmg })]));
        rb.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Munición' }), H.el('b', { text: it._def.ammo === Infinity ? '∞' : it._def.ammo })]));
        rb.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Cadencia' }), H.el('b', { text: (1 / it._def.rof).toFixed(1) + '/s' })]));
        rb.appendChild(P.btn('🔊 Oír su sonido', 'xs block', () => Au.playName(it._def.sfx || 'shoot')));
        rb.appendChild(P.btn('🗑 Quitar', 'xs danger block', () => { spec.weapons.splice(it._i, 1); selItem = null; save(); }));
      } else if (it._k === 'goal') {
        rb.appendChild(P.ctl('Tipo de meta', P.select(Object.values(UF.GOALS).map(p => ({ id: p.id, label: p.label })), spec.goal.type, v => { spec.goal.type = v; save(); })));
        rb.appendChild(P.ctl('X', P.range(spec.goal.x, -spec.world.size / 2, spec.world.size / 2, 1, v => { spec.goal.x = v; up(); })));
        rb.appendChild(P.ctl('Z', P.range(spec.goal.z || 0, -spec.world.size / 2, spec.world.size / 2, 1, v => { spec.goal.z = v; up(); })));
      }
      /* vista previa */
      if (it._def && it._def.color) {
        rb.appendChild(H.el('h4', { text: 'Vista previa' }));
        const c = Art.billboardCanvas(it._def, it._def.id, 128);
        c.style.cssText = 'width:120px;height:120px;background:#080c14;border-radius:10px;border:1px solid var(--line)';
        rb.appendChild(c);
      }
    }
    render();
    P.ev.on('specChanged', () => { if (P.current === 'objects') render(); });
    P.ev.on('nav', id => { if (id === 'objects') render(); });
  };

  /* ===================================================================
     ARTE
     =================================================================== */
  P.buildArt = function (host) {
    H.clear(host);
    const cols = H.el('div', { class: 'cols', style: { flex: '1' } });
    host.appendChild(cols);
    const left = H.el('div', { class: 'pane', style: { flex: '0 0 230px' } });
    left.appendChild(H.el('div', { class: 'pane-head', html: '<span>Categorías</span>' }));
    const lb = H.el('div', { class: 'pane-body' }); left.appendChild(lb); cols.appendChild(left);
    const center = H.el('div', { class: 'pane center' });
    center.appendChild(H.el('div', { class: 'pane-head', html: '<span>Galería procedural</span><span class="spacer"></span><span class="chip" id="artCount"></span>' }));
    const cb = H.el('div', { class: 'pane-body' }); center.appendChild(cb); cols.appendChild(center);
    const right = H.el('div', { class: 'pane right', style: { flex: '0 0 300px' } });
    right.appendChild(H.el('div', { class: 'pane-head', html: '<span>Inspector</span>' }));
    const rb = H.el('div', { class: 'pane-body' }); right.appendChild(rb); cols.appendChild(right);

    const spec = UF.spec();
    let cat = 'billboards', selCanvas = null, selName = '';

    const CATS = [
      { id: 'billboards', label: '🧍 Personajes', hint: 'Billboards con contorno, listos para el juego' },
      { id: 'textures', label: '🧱 Texturas', hint: 'Tileables 128×128 para suelo, bloques y props' },
      { id: 'icons', label: '💠 Iconos HUD', hint: 'PNG transparentes para interfaz' },
      { id: 'bg', label: '🌄 Fondos', hint: 'Fondos de menú/título por ambientación' },
      { id: 'props', label: '🌿 Modelos 3D', hint: 'Capturas del decorado procedural' },
      { id: 'sheet', label: '🎞️ Hoja de sprites', hint: 'Todo el arte del juego en un PNG' }
    ];
    CATS.forEach(c => lb.appendChild(H.el('button', {
      class: 'btn block' + (cat === c.id ? ' primary' : ''), text: c.label, style: { marginBottom: '5px', textAlign: 'left' },
      onclick: e => { cat = c.id; H.$$('button', lb).forEach(b => b.classList.remove('primary')); e.target.classList.add('primary'); render(); }
    })));
    lb.appendChild(H.el('h4', { text: 'Tamaño' }));
    const sizeSel = P.select([{ id: '64', label: '64 px' }, { id: '128', label: '128 px' }, { id: '256', label: '256 px' }, { id: '512', label: '512 px' }], '256', () => render());
    lb.appendChild(sizeSel);
    lb.appendChild(H.el('h4', { text: 'Semilla' }));
    const seedInp = P.num(7, () => render(), 1, 99999);
    lb.appendChild(seedInp);
    lb.appendChild(P.btn('🎲 Semilla aleatoria', 'xs block', () => { seedInp.value = (Math.random() * 9999) | 0; render(); }));
    lb.appendChild(H.el('hr'));
    lb.appendChild(P.btn('⬇️ Descargar seleccionado', 'xs block primary', () => {
      if (!selCanvas) return H.toast('Selecciona una imagen primero', 'warn');
      selCanvas.toBlob(b => H.downloadBlob(H.slug(selName) + '.png', b), 'image/png');
    }));
    lb.appendChild(P.btn('⬇️ Descargar TODO (ZIP)', 'xs block', async () => {
      const zip = new JSZip();
      const items = collect();
      for (const it of items) {
        const blob = await new Promise(r => it.c.toBlob(r, 'image/png'));
        zip.file(it.folder + '/' + H.slug(it.name) + '.png', blob);
      }
      const b = await zip.generateAsync({ type: 'blob' });
      H.downloadBlob(H.slug(spec.meta.name) + '-arte.zip', b);
      H.toast('ZIP de arte generado (' + items.length + ' archivos)', 'ok');
    }));

    function collect() {
      const S = parseInt(sizeSel.value, 10), seed = parseInt(seedInp.value, 10) || 7;
      const out = [];
      Object.values(UF.PLAYERS).concat(Object.values(UF.ENEMIES)).forEach(d => out.push({ folder: 'personajes', name: d.label.replace(/[^\w]+/g, '_'), c: Art.billboardCanvas(d, d.id, Math.min(S, 256)) }));
      Object.values(UF.BLOCKS).forEach(b => {
        const col = b.color;
        out.push({ folder: 'texturas', name: b.tex || b.id, c: Art.texCanvas(b.tex || b.id, col, H.shade(col, -30), seed, Math.min(S, 512)) });
      });
      const extra = { grass: '#4f9a3c', tech: '#2a3a5a', concrete: '#6a6a72' };
      Object.entries(extra).forEach(([k, col]) => {
        if (Object.values(UF.BLOCKS).some(b => (b.tex || b.id) === k)) return;
        out.push({ folder: 'texturas', name: k, c: Art.texCanvas(k, col, H.shade(col, -30), seed, Math.min(S, 512)) });
      });
      ['coin', 'heart', 'star', 'acorn', 'ammo', 'key', 'skull', 'gem', 'bomb', 'shield', 'clock', 'trophy', 'target', 'flag', 'mushroom', 'apple', 'battery', 'ring', 'fish', 'spike', 'play', 'pause', 'sound'].forEach(k => out.push({ folder: 'iconos', name: k, c: Art.icon(k, Math.min(S, 256)) }));
      Object.keys(UF.THEMES).forEach(t => out.push({ folder: 'fondos', name: 'fondo_' + t, c: Art.background(t, 1024, 576, seed) }));
      return out;
    }

    function snapshot3D(kind) {
      /* render offscreen de un modelo 3D */
      const c = H.canvas(200, 200);
      let rr;
      try {
        rr = new T.WebGLRenderer({ antialias: true, alpha: true });
        rr.setSize(200, 200); rr.setClearColor(0x0a0f18, 1);
        if ('_useLegacyLights' in rr) rr._useLegacyLights = true;
        const sc = new T.Scene();
        const cam = new T.PerspectiveCamera(35, 1, .1, 100); cam.position.set(3.4, 2.6, 4.4); cam.lookAt(0, 1.4, 0);
        sc.add(new T.HemisphereLight(0xffffff, 0x445566, 1.1));
        const dl = new T.DirectionalLight(0xffffff, 1.4); dl.position.set(4, 8, 4); sc.add(dl);
        const m = Art.model(kind, spec.theme, { seed: 5, scale: 1 });
        sc.add(m);
        const box = new T.Box3().setFromObject(m), sz = new T.Vector3(), ct = new T.Vector3();
        box.getSize(sz); box.getCenter(ct);
        const d = Math.max(sz.x, sz.y, sz.z) * 2.1;
        cam.position.set(ct.x + d * .6, ct.y + d * .45, ct.z + d * .8); cam.lookAt(ct);
        rr.render(sc, cam);
        c.getContext('2d').drawImage(rr.domElement, 0, 0);
        rr.dispose();
      } catch (e) { const g = c.getContext('2d'); g.fillStyle = '#0a0f18'; g.fillRect(0, 0, 200, 200); g.fillStyle = '#556'; g.font = '12px monospace'; g.fillText(kind, 10, 100); }
      return c;
    }

    function render() {
      H.clear(cb);
      const g = H.el('div', { class: 'gallery' });
      const S = parseInt(sizeSel.value, 10), seed = parseInt(seedInp.value, 10) || 7;
      let n = 0;
      const add = (name, canvas, folder) => {
        n++;
        const card = H.el('div', { class: 'gcard' + (selName === name ? ' sel' : '') });
        canvas.style.cssText = 'width:100%;aspect-ratio:1;object-fit:contain;border-radius:7px;background:#070b12';
        card.appendChild(canvas);
        card.appendChild(H.el('span', { text: name }));
        card.addEventListener('click', () => {
          selCanvas = canvas; selName = name;
          H.$$('.gcard', g).forEach(x => x.classList.remove('sel'));
          card.classList.add('sel');
          inspect(name, canvas, folder);
        });
        g.appendChild(card);
      };
      if (cat === 'billboards') {
        Object.values(UF.PLAYERS).forEach(d => add('player_' + d.id, Art.billboardCanvas(d, d.id, Math.min(S, 256)), 'personajes'));
        Object.values(UF.ENEMIES).forEach(d => add('enemy_' + d.id, Art.billboardCanvas(d, d.id, Math.min(S, 256)), 'personajes'));
      } else if (cat === 'textures') {
        Object.values(UF.BLOCKS).forEach(b => {
          const col = b.color;
          add(b.tex || b.id, Art.texCanvas(b.tex || b.id, col, H.shade(col, -30), seed, Math.min(S, 512)), 'texturas');
        });
        const extra = { grass: '#4f9a3c', tech: '#2a3a5a', concrete: '#6a6a72' };
        Object.entries(extra).forEach(([k, col]) => {
          if (Object.values(UF.BLOCKS).some(b => (b.tex || b.id) === k)) return;
          add(k, Art.texCanvas(k, col, H.shade(col, -30), seed, Math.min(S, 512)), 'texturas');
        });
      } else if (cat === 'icons') {
        ['coin', 'heart', 'star', 'acorn', 'ammo', 'key', 'skull', 'gem', 'bomb', 'shield', 'clock', 'trophy', 'target', 'flag', 'mushroom', 'apple', 'battery', 'ring', 'fish', 'spike', 'play', 'pause', 'sound'].forEach(k => add(k, Art.icon(k, Math.min(S, 256)), 'iconos'));
      } else if (cat === 'bg') {
        Object.keys(UF.THEMES).forEach(t => {
          const c = Art.background(t, 640, 360, seed);
          add('fondo_' + t, c, 'fondos');
        });
      } else if (cat === 'props') {
        H.uniq(Object.values(UF.THEMES).flatMap(t => t.props)).forEach(k => add(k, snapshot3D(k), 'modelos'));
      } else if (cat === 'sheet') {
        const sh = Art.spriteSheet(spec);
        const c = sh.canvas; c.style.cssText = 'width:100%;border-radius:10px;background:#070b12';
        cb.appendChild(c);
        cb.appendChild(P.btn('⬇️ Descargar hoja de sprites', 'primary block', () => c.toBlob(b => H.downloadBlob(H.slug(spec.meta.name) + '-spritesheet.png', b), 'image/png')));
        n = sh.items.length;
      }
      cb.appendChild(g);
      const cc = host.querySelector('#artCount'); if (cc) cc.textContent = n + ' imágenes';
    }
    function inspect(name, canvas, folder) {
      H.clear(rb);
      rb.appendChild(H.el('h3', { text: name }));
      rb.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Categoría' }), H.el('b', { text: folder })]));
      rb.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Tamaño' }), H.el('b', { text: canvas.width + '×' + canvas.height })]));
      const prev = H.canvas(canvas.width, canvas.height);
      prev.getContext('2d').drawImage(canvas, 0, 0);
      prev.style.cssText = 'width:100%;border-radius:10px;background:repeating-conic-gradient(#0c1220 0% 25%,#131b2a 0% 50%) 0 0/16px 16px;border:1px solid var(--line)';
      rb.appendChild(prev);
      rb.appendChild(P.btn('⬇️ PNG', 'primary block', () => canvas.toBlob(b => H.downloadBlob(H.slug(name) + '.png', b), 'image/png')));
      rb.appendChild(P.btn('📋 Copiar como data-URI', 'ghost block', () => { navigator.clipboard && navigator.clipboard.writeText(canvas.toDataURL('image/png')); H.toast('Data-URI copiado', 'ok'); }));
      rb.appendChild(H.el('p', { class: 'mut small', html: 'Todo el arte se genera por código en tiempo de ejecución: <b>0 archivos externos</b>. Puedes descargarlo o dejar que el juego exportado lo regenere.' }));
    }
    render();
  };

  /* ===================================================================
     EFECTOS DE SONIDO
     =================================================================== */
  P.sfxDraft = Object.assign({}, Au.PRESETS.jump);
  P.buildSfx = function (host) {
    H.clear(host);
    const cols = H.el('div', { class: 'cols', style: { flex: '1' } });
    host.appendChild(cols);
    const center = H.el('div', { class: 'pane center' });
    center.appendChild(H.el('div', { class: 'pane-head', html: '<span>Sintetizador de efectos</span><span class="spacer"></span>' }));
    const cb = H.el('div', { class: 'pane-body' }); center.appendChild(cb); cols.appendChild(center);
    const right = H.el('div', { class: 'pane right', style: { flex: '0 0 340px' } });
    right.appendChild(H.el('div', { class: 'pane-head', html: '<span>Presets y librería</span>' }));
    const rb = H.el('div', { class: 'pane-body' }); right.appendChild(rb); cols.appendChild(right);

    const d = P.sfxDraft;
    const viz = H.canvas(10, 90); viz.className = 'viz';
    cb.appendChild(viz);
    const ctlRow = H.el('div', { class: 'grid g2' });
    cb.appendChild(ctlRow);

    function drawViz() {
      const w = viz.width = viz.clientWidth * (devicePixelRatio > 1 ? 2 : 1) || 800;
      const h = viz.height = 180;
      const g = viz.getContext('2d');
      g.fillStyle = '#070b12'; g.fillRect(0, 0, w, h);
      const data = Au.renderSfx(d);
      g.strokeStyle = '#00e5ff'; g.lineWidth = 1.4; g.beginPath();
      const mid = h / 2, step = Math.max(1, Math.floor(data.length / w));
      for (let x = 0; x < w; x++) {
        let mx = 0;
        for (let k = 0; k < step; k++) mx = Math.max(mx, Math.abs(data[x * step + k] || 0));
        g.moveTo(x, mid - mx * mid * .92); g.lineTo(x, mid + mx * mid * .92);
      }
      g.stroke();
      g.strokeStyle = '#7c5cff44'; g.beginPath(); g.moveTo(0, mid); g.lineTo(w, mid); g.stroke();
      g.fillStyle = '#7b8aa8'; g.font = '11px ui-monospace,monospace';
      g.fillText((data.length / 44100).toFixed(3) + ' s · ' + data.length + ' muestras', 8, 16);
    }
    function refresh() { drawViz(); }

    const add = (label, node) => ctlRow.appendChild(P.ctl(label, node));
    add('Forma de onda', P.select([{ id: 'sine', label: 'Senoidal (suave)' }, { id: 'triangle', label: 'Triangular' }, { id: 'square', label: 'Cuadrada (chiptune)' }, { id: 'sawtooth', label: 'Sierra (agresiva)' }], d.wave, v => { d.wave = v; refresh(); }));
    add('Barrido', P.select([{ id: 'lin', label: 'Lineal' }, { id: 'exp', label: 'Exponencial' }], d.slide || 'lin', v => { d.slide = v; refresh(); }));
    add('Frecuencia inicial (Hz)', P.range(d.f0 || 440, 30, 6000, 5, v => { d.f0 = v; refresh(); }, v => v + ' Hz'));
    add('Frecuencia final (Hz)', P.range(d.f1 === undefined ? (d.f0 || 440) : d.f1, 20, 6000, 5, v => { d.f1 = v; refresh(); }, v => v + ' Hz'));
    add('Duración (s)', P.range(d.dur, 0.03, 1.6, 0.01, v => { d.dur = v; refresh(); }, v => v + ' s'));
    add('Volumen', P.range(d.vol, 0, 1, .01, v => { d.vol = v; refresh(); }, v => Math.round(v * 100) + '%'));
    add('Ataque', P.range(d.atk, 0, .3, .002, v => { d.atk = v; refresh(); }, v => Number(v).toFixed(3)));
    add('Caída', P.range(d.dec, .01, 1.5, .01, v => { d.dec = v; refresh(); }, v => Number(v).toFixed(2)));
    add('Sustain', P.range(d.sus, 0, 1, .01, v => { d.sus = v; refresh(); }, v => Math.round(v * 100) + '%'));
    add('Ruido', P.range(d.noise || 0, 0, 1, .01, v => { d.noise = v; refresh(); }, v => Math.round(v * 100) + '%'));
    add('Vibrato (Hz)', P.range(d.vib || 0, 0, 40, .5, v => { d.vib = v; refresh(); }));
    add('Filtro paso-bajo (Hz)', P.range(d.filter || 8000, 200, 12000, 20, v => { d.filter = v; refresh(); }, v => v + ' Hz'));
    add('Secuencia (notas, separadas por comas)', (() => {
      const i = H.el('input', { type: 'text', value: (d.seq || []).join(', '), placeholder: 'ej. 988, 1319' });
      i.addEventListener('change', () => {
        const v = i.value.split(',').map(x => parseFloat(x.trim())).filter(x => !isNaN(x) && x > 0);
        if (v.length) d.seq = v; else delete d.seq;
        refresh();
      });
      return i;
    })());
    add('Paso entre notas (s)', P.range(d.step || .08, .02, .4, .005, v => { d.step = v; refresh(); }));

    const btnRow = H.el('div', { class: 'row', style: { marginTop: '12px' } });
    btnRow.appendChild(P.btn('▶ Probar', 'primary', () => { Au.resume(); Au.play(d); }));
    btnRow.appendChild(P.btn('🎲 Aleatorio', '', () => {
      const waves = ['sine', 'triangle', 'square', 'sawtooth'];
      Object.assign(d, {
        wave: H.pick(waves), f0: H.round(H.rnd(80, 1800), 0), f1: H.round(H.rnd(40, 2600), 0),
        dur: H.round(H.rnd(.06, .6), 2), vol: H.round(H.rnd(.3, .7), 2), atk: .004,
        dec: H.round(H.rnd(.05, .5), 2), sus: H.round(H.rnd(.05, .6), 2), noise: Math.random() < .4 ? H.round(H.rnd(0, .6), 2) : 0,
        vib: Math.random() < .3 ? H.round(H.rnd(2, 20), 1) : 0, filter: H.round(H.rnd(600, 8000), 0)
      });
      delete d.seq; P.buildSfx(host); Au.play(d);
    }));
    btnRow.appendChild(P.btn('⬇️ WAV', 'ok', () => H.downloadBlob((nameInp.value || 'efecto') + '.wav', Au.sfxWav(d))));
    btnRow.appendChild(P.btn('🧹 Limpiar', 'ghost', () => { Object.assign(d, Au.PRESETS.jump); delete d.seq; P.buildSfx(host); }));
    cb.appendChild(btnRow);

    /* presets */
    rb.appendChild(H.el('h4', { text: 'Presets del motor' }));
    const pg = H.el('div', { class: 'grid g2' });
    Object.entries(Au.PRESETS).forEach(([k, p]) => {
      pg.appendChild(P.btn(p.name, 'xs', () => {
        Object.keys(d).forEach(x => delete d[x]);
        Object.assign(d, H.deepCopy(p));
        P.buildSfx(host); Au.play(d);
      }));
    });
    rb.appendChild(pg);

    rb.appendChild(H.el('h4', { text: 'Guardar en el juego' }));
    const nameInp = H.el('input', { type: 'text', placeholder: 'nombre del evento', value: 'custom' });
    rb.appendChild(nameInp);
    rb.appendChild(H.el('p', { class: 'mut small', html: 'Nombres que usa el motor: <code>jump</code> <code>coin</code> <code>hurt</code> <code>die</code> <code>win</code> <code>lose</code> <code>shoot</code> <code>boom</code> <code>break</code> <code>hit</code> <code>stomp</code> <code>launch</code> <code>charge</code> <code>land</code> <code>heal</code> <code>door</code> <code>select</code> <code>click</code>' }));
    rb.appendChild(P.btn('💾 Guardar efecto', 'primary block', () => {
      const nm = (nameInp.value || 'custom').trim();
      UF.spec().sfx.lib = UF.spec().sfx.lib || {};
      UF.spec().sfx.lib[nm] = H.deepCopy(d);
      UF.touch(); H.toast('Efecto «' + nm + '» guardado en el juego', 'ok'); renderLib();
    }));
    const libHost = H.el('div', { class: 'list', style: { marginTop: '10px' } });
    rb.appendChild(H.el('h4', { text: 'Librería del juego' }));
    rb.appendChild(libHost);
    function renderLib() {
      H.clear(libHost);
      const lib = UF.spec().sfx.lib || {};
      const keys = Object.keys(lib);
      if (!keys.length) libHost.appendChild(H.el('p', { class: 'mut small', text: 'Aún no hay efectos personalizados: se usan los presets.' }));
      keys.forEach(k => {
        libHost.appendChild(H.el('div', { class: 'item' }, [
          H.el('span', { class: 'nm', text: k }),
          P.btn('▶', 'xs', () => Au.play(lib[k])),
          P.btn('⬇', 'xs ghost', () => H.downloadBlob(k + '.wav', Au.sfxWav(lib[k]))),
          P.btn('✕', 'xs danger', () => { delete lib[k]; UF.touch(); renderLib(); })
        ]));
      });
    }
    renderLib();
    setTimeout(drawViz, 60);
    addEventListener('resize', drawViz, { once: true });
  };

  /* ===================================================================
     VOCES · personajes que hablan
     =================================================================== */
  P.buildVoices = function (host) {
    H.clear(host);
    const spec = UF.spec();
    spec.voices = spec.voices || { enabled: true, volume: .6, player: 'heroe', sistema: false, porEnemigo: true };
    const vs = spec.voices;
    const up = () => { UF.touch(); P.ev.emit('specChanged'); };
    const sistemaOK = Au.voiceSistemaDisponible();

    const cols = H.el('div', { class: 'cols', style: { flex: '1' } });
    host.appendChild(cols);
    const left = H.el('div', { class: 'pane', style: { flex: '1 1 55%' } });
    left.appendChild(H.el('div', { class: 'pane-head', html: '<span>Catálogo de voces</span><span class="spacer"></span><span class="chip">' + Au.VOICES_LIST.length + ' voces</span>' }));
    const lb = H.el('div', { class: 'pane-body' }); left.appendChild(lb); cols.appendChild(left);
    const right = H.el('div', { class: 'pane right', style: { flex: '1 1 45%' } });
    right.appendChild(H.el('div', { class: 'pane-head', html: '<span>Ajustes de voz en el juego</span>' }));
    const rb = H.el('div', { class: 'pane-body' }); right.appendChild(rb); cols.appendChild(right);

    /* --- izquierda: catálogo --- */
    lb.appendChild(H.el('p', { class: 'mut small', html: 'Cada voz se sintetiza en el navegador con formantes: no hace falta ningún archivo de audio ni conexión. Pulsa una voz para oírla.' }));
    const grid = H.el('div', { class: 'pill-row' });
    Au.VOICES_LIST.forEach(v => {
      grid.appendChild(H.el('button', {
        class: 'pill' + (vs.player === v.id ? ' on' : ''), text: v.label,
        title: 'timbre ' + v.timbre + ' · tono ' + v.pitch,
        onclick: () => { Au.resume(); Au.voice(v.id, 'salta'); }
      }));
    });
    lb.appendChild(grid);

    lb.appendChild(H.el('h4', { text: 'Intenciones (qué dice el personaje)' }));
    const ig = H.el('div', { class: 'pill-row' });
    Au.VOICE_INTENTS.forEach(it => {
      ig.appendChild(H.el('button', {
        class: 'pill', text: it,
        onclick: () => { Au.resume(); Au.voice(vs.player, it); }
      }));
    });
    lb.appendChild(ig);

    lb.appendChild(H.el('h4', { text: 'Reparto de voces por personaje' }));
    const tbl = H.el('table', { class: 'tbl' });
    const tb = H.el('tbody');
    const rows = [];
    rows.push({ label: '🧍 Jugador (' + ((UF.PLAYERS[spec.player.type] || {}).label || spec.player.type) + ')', type: spec.player.type, who: 'jugador' });
    (spec.enemies || []).forEach(e => { if (e.count) rows.push({ label: '👾 ' + ((UF.ENEMIES[e.type] || {}).label || e.type) + ' ×' + (e.count || 1), type: e.type, who: 'enemigo' }); });
    vs.enemigos = vs.enemigos || {};
    rows.forEach(r => {
      const tr = H.el('tr', {});
      tr.appendChild(H.el('td', { text: r.label }));
      tr.appendChild(H.el('td', {}, [P.select(Au.VOICES_LIST.map(v => ({ id: v.id, label: v.label })), r.who === 'jugador' ? vs.player : (vs.enemigos[r.type] || 'heroe'), v => {
        if (r.who === 'jugador') vs.player = v; else vs.enemigos[r.type] = v;
        up();
      })]));
      tr.appendChild(H.el('td', {}, [P.btn('▶', 'xs', () => { Au.resume(); Au.voice(r.who === 'jugador' ? vs.player : (vs.enemigos[r.type] || 'heroe'), 'salta'); })]));
      tb.appendChild(tr);
    });
    tbl.appendChild(tb);
    lb.appendChild(tbl);

    /* --- derecha: ajustes --- */
    rb.appendChild(P.chk('Voces activadas', vs.enabled !== false, v => { vs.enabled = v; up(); }));
    rb.appendChild(P.ctl('Voz del jugador', P.select(Au.VOICES_LIST.map(v => ({ id: v.id, label: v.label })), vs.player, v => { vs.player = v; up(); })));
    rb.appendChild(P.ctl('Volumen de voz', P.range(vs.volume === undefined ? .6 : vs.volume, 0, 1, .01, v => { vs.volume = v; up(); }, v => Math.round(v * 100) + '%')));
    rb.appendChild(P.chk('Que los enemigos hablen al morir', vs.porEnemigo !== false, v => { vs.porEnemigo = v; up(); }));
    rb.appendChild(P.chk('Usar la voz del sistema si existe', vs.sistema === true, v => { vs.sistema = v; up(); }));
    rb.appendChild(H.el('p', {
      class: 'mut small',
      html: sistemaOK
        ? 'Este equipo <b>tiene</b> voces del sistema (<code>speechSynthesis</code>). Si las activas, el juego usará la voz española instalada; si el sistema no tiene ninguna, cae sola a la voz sintética.'
        : 'Este equipo <b>no tiene</b> voces del sistema (<code>speechSynthesis</code> no disponible), así que la casilla no hace nada: se oye siempre la voz sintética. No se oculta el límite: la voz sintética está siempre disponible.'
    }));
    rb.appendChild(H.el('div', { class: 'row' }, [
      P.btn('🔊 Probar jugador', 'primary', () => { Au.resume(); Au.voice(vs.player, 'salta'); }),
      P.btn('💾 Guardar voz como WAV', '', () => {
        const data = Au.renderVoice(vs.player, 'salta');
        H.downloadBlob('voz_' + vs.player + '.wav', Au.toWav([data]));
      })
    ]));
    rb.appendChild(H.el('p', { class: 'mut small', text: 'La voz se guarda en el proyecto (archivo del juego) y se exporta con el juego: no depende de este ordenador.' }));
  };

  /* ===================================================================
     MÚSICA · piano roll + pistas
     =================================================================== */
  P.buildMusic = function (host) {
    H.clear(host);
    const spec = UF.spec();
    UF.project.songs = UF.project.songs || {};
    if (!UF.project.songs.main) UF.project.songs.main = Au.compose(spec.music, { steps: 64 });
    let song = UF.project.songs.main;
    let curTrack = song.tracks.find(t => t.type === 'lead') || song.tracks[0];
    const LO = 45, HI = 89, ROW = 15, STEPW = 13;

    const top = H.el('div', { class: 'seq-top' });
    host.appendChild(top);
    const main = H.el('div', { class: 'music-main', style: { flex: '1', minHeight: '0', display: 'flex' } });
    host.appendChild(main);

    const playBtn = P.btn('▶', 'primary', toggle);
    const stopBtn = P.btn('■', '', () => { Au.musicStop(); playBtn.textContent = '▶'; });
    top.appendChild(H.el('div', { class: 'transport row' }, [playBtn, stopBtn, P.chk('Loop', true, v => song.loop = v)]));
    const bpmI = P.num(song.bpm, v => { song.bpm = H.clamp(v, 40, 240); spec.music.bpm = song.bpm; UF.touch(); }, 40, 240); bpmI.className = 'w70';
    top.appendChild(H.el('label', { class: 'inline' }, [H.el('span', { text: 'BPM' }), bpmI]));
    const stepsSel = P.select([16, 32, 64, 128].map(n => ({ id: n, label: n + ' pasos' })), song.steps, v => { song = Au.compose(spec.music, { steps: parseInt(v, 10) }); UF.project.songs.main = song; build(); });
    top.appendChild(H.el('label', { class: 'inline' }, [H.el('span', { text: 'Longitud' }), stepsSel]));
    const keySel = P.select(H.NOTES.map((n, i) => ({ id: i, label: n })), song.key, v => { spec.music.key = parseInt(v, 10); regen(); });
    top.appendChild(H.el('label', { class: 'inline' }, [H.el('span', { text: 'Tono' }), keySel]));
    const scaleSel = P.select(Object.keys(H.SCALES).map(s => ({ id: s, label: s })), song.scale, v => { spec.music.scale = v; regen(); });
    top.appendChild(H.el('label', { class: 'inline' }, [H.el('span', { text: 'Escala' }), scaleSel]));
    const styleSel = P.select(Object.entries(UF.MUSIC_STYLES).map(([k, v]) => ({ id: k, label: v.label })), spec.music.style, v => { spec.music.style = v; regen(); });
    top.appendChild(H.el('label', { class: 'inline' }, [H.el('span', { text: 'Estilo' }), styleSel]));
    top.appendChild(H.el('span', { class: 'spacer' }));
    top.appendChild(P.btn('🎲 Recomponer', 'xs', regen));
    top.appendChild(P.btn('✖ Vaciar pista', 'xs ghost', () => { if (curTrack.type !== 'drums') { curTrack.notes.length = 0; build(); } else { for (const k in curTrack.notes) curTrack.notes[k].length = 0; build(); } }));
    top.appendChild(P.btn('⬇️ WAV', 'xs ok', () => { H.toast('Renderizando WAV…', 'warn', 1500); setTimeout(() => { const b = Au.renderSong(song, 1); H.downloadBlob(H.slug(spec.meta.name) + '-musica.wav', b); H.toast('Música exportada a WAV', 'ok'); }, 60); }));
    top.appendChild(P.btn('💾 Usar en el juego', 'xs primary', () => { UF.project.songs.main = song; spec.music.steps = song.steps; UF.touch(); H.toast('Esta canción sonará en el juego', 'ok'); }));

    /* panel de pistas */
    const tp = H.el('div', { class: 'pane', style: { flex: '0 0 224px' } });
    tp.appendChild(H.el('div', { class: 'pane-head', html: '<span>Pistas</span><span class="spacer"></span>' }));
    const tpb = H.el('div', { class: 'pane-body list' }); tp.appendChild(tpb); main.appendChild(tp);

    /* piano roll */
    const cp = H.el('div', { class: 'pane center' });
    const stage = H.el('div', { class: 'pane-body', style: { overflow: 'auto', padding: '0' } });
    const roll = H.el('div', { class: 'roll' });
    const keys = H.el('div', { class: 'roll-keys' });
    const cvs = H.canvas(10, 10); cvs.id = 'rollCanvas';
    roll.appendChild(keys); roll.appendChild(cvs); stage.appendChild(roll);
    cp.appendChild(stage);
    const sbar = H.el('div', { class: 'pane-foot', style: { font: '11px var(--mono)', color: 'var(--mut)', display: 'flex', gap: '12px' } });
    cp.appendChild(sbar);
    main.appendChild(cp);

    /* propiedades de pista */
    const pp = H.el('div', { class: 'pane right', style: { flex: '0 0 268px' } });
    pp.appendChild(H.el('div', { class: 'pane-head', html: '<span>Propiedades de pista</span>' }));
    const ppb = H.el('div', { class: 'pane-body' }); pp.appendChild(ppb); main.appendChild(pp);

    function regen() { song = Au.compose(spec.music, { steps: song.steps }); UF.project.songs.main = song; build(); }
    function toggle() {
      if (Au.isPlaying()) { Au.musicStop(); playBtn.textContent = '▶'; }
      else { Au.resume(); Au.musicPlay(song, { vol: spec.music.volume, loop: true, onStep: s => { P._step = s; } }); playBtn.textContent = '⏸'; }
    }

    let drumSel = 'kick';
    function build() {
      /* pistas */
      H.clear(tpb);
      song.tracks.forEach(tr => {
        const it = H.el('div', { class: 'item' + (tr === curTrack ? ' sel' : '') });
        const nm = H.el('span', { class: 'nm', text: tr.name });
        it.appendChild(nm);
        const n = tr.type === 'drums' ? Object.values(tr.notes).reduce((a, x) => a + x.length, 0) : tr.notes.length;
        it.appendChild(H.el('span', { class: 'tag', text: n + ' notas' }));
        it.addEventListener('click', () => { curTrack = tr; build(); });
        tpb.appendChild(it);
        const row = H.el('div', { class: 'row', style: { gap: '4px', marginBottom: '8px' } });
        row.appendChild(P.btn(tr.mute ? '🔇' : '🔊', 'xs mini-btn' + (tr.mute ? ' on' : ''), e => { e.stopPropagation(); tr.mute = !tr.mute; build(); }));
        row.appendChild(P.btn('👂', 'xs mini-btn', e => { e.stopPropagation(); Au.resume(); Au.previewTrack(tr, song, 1); }));
        row.appendChild(P.btn('+8', 'xs mini-btn ghost', e => {
          e.stopPropagation();
          if (tr.type === 'drums') return;
          tr.notes.forEach(x => x.midi += 12); build();
        }));
        row.appendChild(P.btn('−8', 'xs mini-btn ghost', e => {
          e.stopPropagation();
          if (tr.type === 'drums') return;
          tr.notes.forEach(x => x.midi -= 12); build();
        }));
        tpb.appendChild(row);
      });
      tpb.appendChild(H.el('hr'));
      tpb.appendChild(H.el('div', { class: 'mut small', html: 'Acordes: <b>' + (song.chords || []).join(' · ') + '</b><br>Tono ' + H.NOTES[song.key % 12] + ' ' + song.scale + ' · ' + song.bpm + ' BPM' }));
      tpb.appendChild(P.btn('🎛️ Copiar melodía al bajo', 'xs ghost block', () => {
        const lead = song.tracks.find(t => t.type === 'lead'), bass = song.tracks.find(t => t.type === 'bass');
        if (lead && bass) { bass.notes = lead.notes.map(n => ({ s: n.s, len: n.len, midi: n.midi - 24 })); build(); }
      }));
      drawRoll();
      buildProps();
    }

    function buildProps() {
      H.clear(ppb);
      ppb.appendChild(H.el('h3', { text: curTrack.name }));
      if (curTrack.type === 'drums') {
        ppb.appendChild(H.el('p', { class: 'mut small', text: 'Pista de percusión. Elige el tambor y pinta en la rejilla.' }));
        ['kick', 'snare', 'hat', 'open'].forEach(k => {
          ppb.appendChild(P.btn({ kick: '🥁 Bombo', snare: '🪘 Caja', hat: '🔔 Charleston', open: '🔔 Charleston abierto' }[k], 'xs block' + (drumSel === k ? ' primary' : ''), () => { drumSel = k; buildProps(); }));
        });
        ppb.appendChild(H.el('h4', { text: 'Volumen' }));
        ppb.appendChild(P.range(curTrack.vol, 0, 1, .05, v => curTrack.vol = v, v => Math.round(v * 100) + '%'));
        return;
      }
      ppb.appendChild(P.ctl('Onda', P.select([{ id: 'sine', label: 'Senoidal' }, { id: 'triangle', label: 'Triangular' }, { id: 'square', label: 'Cuadrada' }, { id: 'sawtooth', label: 'Sierra' }], curTrack.wave || 'square', v => { curTrack.wave = v; })));
      ppb.appendChild(P.ctl('Volumen', P.range(curTrack.vol, 0, 1, .02, v => curTrack.vol = v, v => Math.round(v * 100) + '%')));
      ppb.appendChild(P.chk('Doble voz desafinada', curTrack.detune !== false, v => curTrack.detune = v));
      ppb.appendChild(H.el('h4', { text: 'Herramientas' }));
      ppb.appendChild(P.btn('🎲 Melodía aleatoria en la escala', 'xs block', () => {
        const sc = H.SCALES[song.scale] || H.SCALES.menor, rnd = Math.random;
        curTrack.notes.length = 0;
        let s = 0;
        while (s < song.steps) {
          const len = H.pick([1, 1, 2, 2, 4], rnd);
          if (rnd() > .22) {
            const deg = (rnd() * sc.length * 2) | 0;
            const midi = 12 * 5 + song.key + sc[deg % sc.length] + 12 * Math.floor(deg / sc.length);
            curTrack.notes.push({ s: s, len: len * .92, midi: midi });
          }
          s += len;
        }
        build();
      }));
      ppb.appendChild(P.btn('🧲 Cuantizar a 1/16', 'xs block', () => { curTrack.notes.forEach(n => n.s = Math.round(n.s)); build(); }));
      ppb.appendChild(P.btn('🪞 Invertir melodía', 'xs block', () => {
        if (!curTrack.notes.length) return;
        const avg = curTrack.notes.reduce((a, n) => a + n.midi, 0) / curTrack.notes.length;
        curTrack.notes.forEach(n => n.midi = Math.round(avg * 2 - n.midi));
        build();
      }));
      ppb.appendChild(P.btn('⧉ Duplicar pista', 'xs block ghost', () => {
        const c = H.deepCopy(curTrack);
        c.id = c.id + '_' + Math.random().toString(36).slice(2, 6); c.name = c.name + ' (copia)';
        c.notes.forEach(n => n.midi += 7);
        song.tracks.push(c); curTrack = c; build();
      }));
      ppb.appendChild(P.btn('🗑 Borrar todas las notas', 'xs danger block', () => { curTrack.notes.length = 0; build(); }));
      ppb.appendChild(H.el('h4', { text: 'Notas' }));
      ppb.appendChild(H.el('div', { class: 'mut small', text: curTrack.notes.length + ' notas · rango ' + (curTrack.notes.length ? H.midiName(Math.min(...curTrack.notes.map(n => n.midi))) + ' – ' + H.midiName(Math.max(...curTrack.notes.map(n => n.midi))) : '—') }));
    }

    function drawRoll() {
      const rows = HI - LO;
      const w = song.steps * STEPW, h = rows * ROW;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      cvs.width = w * dpr; cvs.height = h * dpr;
      cvs.style.width = w + 'px'; cvs.style.height = h + 'px';
      const g = cvs.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      H.clear(keys);
      const sc = H.SCALES[song.scale] || H.SCALES.menor;
      for (let m = HI - 1; m >= LO; m--) {
        const nm = H.midiName(m);
        const inScale = sc.indexOf(((m - song.key) % 12 + 12) % 12) >= 0;
        keys.appendChild(H.el('div', { class: 'k' + (m % 12 === 0 ? ' c' : '') + (nm.indexOf('#') >= 0 ? ' b' : ''), text: m % 12 === 0 || m % 12 === 5 || m % 12 === 7 ? nm : '' }));
      }
      /* fondo */
      g.fillStyle = '#080c14'; g.fillRect(0, 0, w, h);
      for (let m = HI - 1; m >= LO; m--) {
        const y = (HI - 1 - m) * ROW;
        const nm = H.midiName(m);
        const inScale = sc.indexOf(((m - song.key) % 12 + 12) % 12) >= 0;
        g.fillStyle = nm.indexOf('#') >= 0 ? '#0a0f1a' : (inScale ? '#0e1524' : '#0b111c');
        g.fillRect(0, y, w, ROW);
        if (m % 12 === 0) { g.fillStyle = '#00e5ff18'; g.fillRect(0, y, w, ROW); }
      }
      /* rejilla */
      for (let s = 0; s <= song.steps; s++) {
        g.strokeStyle = s % 16 === 0 ? '#2c3a56' : s % 4 === 0 ? '#1c2740' : '#131c2b';
        g.beginPath(); g.moveTo(s * STEPW + .5, 0); g.lineTo(s * STEPW + .5, h); g.stroke();
      }
      for (let m = HI; m >= LO; m--) { g.strokeStyle = '#131c2b'; g.beginPath(); g.moveTo(0, (HI - m) * ROW + .5); g.lineTo(w, (HI - m) * ROW + .5); g.stroke(); }
      /* notas */
      const col = { lead: '#00e5ff', bass: '#ff3d81', arp: '#7c5cff', pad: '#4dffa0' }[curTrack.type] || '#ffc247';
      if (curTrack.type === 'drums') {
        const rowsD = { kick: 8, snare: 6, hat: 3, open: 2 };
        Object.entries(rowsD).forEach(([k, row]) => {
          (curTrack.notes[k] || []).forEach(n => {
            const y = h - row * ROW * 2;
            g.fillStyle = drumSel === k ? col : '#4a5a78';
            g.fillRect(n.s * STEPW + 1, y, STEPW - 2, ROW * 1.6);
          });
          g.fillStyle = '#7b8aa8'; g.font = '10px monospace'; g.fillText(k, 4, h - row * ROW * 2 + 12);
        });
      } else {
        curTrack.notes.forEach(n => {
          if (n.midi < LO || n.midi >= HI) return;
          const y = (HI - 1 - n.midi) * ROW;
          const len = Math.max(1, n.len || 1);
          g.fillStyle = col;
          g.fillRect(n.s * STEPW + 1, y + 1, len * STEPW - 2, ROW - 2);
          g.fillStyle = '#ffffff55'; g.fillRect(n.s * STEPW + 1, y + 1, len * STEPW - 2, 3);
        });
      }
      /* playhead */
      if (P._step !== undefined && Au.isPlaying()) {
        g.fillStyle = '#ffffff22'; g.fillRect(P._step * STEPW, 0, STEPW, h);
        g.strokeStyle = '#ffffffaa'; g.beginPath(); g.moveTo(P._step * STEPW + .5, 0); g.lineTo(P._step * STEPW + .5, h); g.stroke();
      }
      H.clear(sbar);
      sbar.appendChild(H.el('span', { text: 'Clic: poner/quitar · Arrastrar: pintar · Clic derecho: borrar · ' + song.steps + ' pasos × ' + (HI - LO) + ' notas' }));
      sbar.appendChild(H.el('span', { class: 'spacer' }));
      sbar.appendChild(H.el('span', { text: 'pista: ' + curTrack.name }));
    }

    /* edición */
    let painting = false, paintVal = 1, lastCell = null;
    function cell(e) {
      const r = cvs.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * (song.steps * STEPW);
      const y = (e.clientY - r.top) / r.height * ((HI - LO) * ROW);
      return { s: H.clamp(Math.floor(x / STEPW), 0, song.steps - 1), m: H.clamp(HI - 1 - Math.floor(y / ROW), LO, HI - 1) };
    }
    function toggleNote(c, val) {
      if (curTrack.type === 'drums') {
        const arr = curTrack.notes[drumSel];
        const i = arr.findIndex(n => n.s === c.s);
        if (val === 0 || i >= 0 && val === -1) { if (i >= 0) arr.splice(i, 1); }
        else if (i < 0) arr.push({ s: c.s, len: 1 });
        Au.play(Au.DRUM_SFX[drumSel], { vol: .6 });
      } else {
        const arr = curTrack.notes;
        const i = arr.findIndex(n => n.s === c.s && n.midi === c.m);
        if (i >= 0 && val !== 1) arr.splice(i, 1);
        else if (i < 0 && val !== 0) { arr.push({ s: c.s, len: 1, midi: c.m }); Au.play({ wave: curTrack.wave || 'square', f0: H.midiToFreq(c.m), f1: H.midiToFreq(c.m), dur: .18, vol: .3, atk: .004, dec: .16, sus: .4, filter: 5000 }); }
      }
      drawRoll();
    }
    cvs.addEventListener('contextmenu', e => e.preventDefault());
    cvs.addEventListener('pointerdown', e => {
      cvs.setPointerCapture(e.pointerId);
      const c = cell(e); lastCell = c.s + ':' + c.m;
      painting = true;
      paintVal = e.button === 2 ? 0 : 1;
      toggleNote(c, paintVal);
    });
    cvs.addEventListener('pointermove', e => {
      if (!painting) return;
      const c = cell(e); const k = c.s + ':' + c.m;
      if (k === lastCell) return; lastCell = k;
      toggleNote(c, paintVal);
    });
    addEventListener('pointerup', () => { painting = false; UF.touch(); });
    cvs.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); } }, { passive: false });

    setInterval(() => { if (P.current === 'music' && Au.isPlaying()) drawRoll(); }, 90);
    build();
    P.ev.on('specChanged', () => { if (P.current === 'music') { } });
  };

  /* ===================================================================
     JUGAR / TV
     =================================================================== */
  P.gameHost = null;
  P.buildPlay = function (host, tv) {
    H.clear(host);
    const wrap = H.el('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', height: '100%', padding: tv ? '0' : '14px', alignItems: 'center', justifyContent: 'center' } });
    host.appendChild(wrap);
    const bar = H.el('div', { class: 'play-bar row' });
    const hostBox = H.el('div', { style: { position: 'relative', width: '100%', height: tv ? '100%' : 'min(72vh, 720px)', maxWidth: tv ? '100%' : '1200px', display: 'grid', placeItems: 'center' } });
    if (!tv) wrap.appendChild(bar);
    wrap.appendChild(hostBox);

    const gameDiv = H.el('div', { style: { position: 'relative', width: '100%', height: '100%' } });
    hostBox.appendChild(gameDiv);
    P.gameHost = gameDiv;

    let G = null;
    function launch() {
      if (G) { try { G.stop(); } catch (e) { } G = null; }
      Au.resume();
      const spec = H.deepCopy(UF.spec());
      if (UF.project.songs && UF.project.songs.main) {
        spec.music.steps = UF.project.songs.main.steps;
        spec.music.bpm = UF.project.songs.main.bpm;
        spec.music.key = UF.project.songs.main.key;
        spec.music.scale = UF.project.songs.main.scale;
        spec.music.style = UF.project.songs.main.style;
        spec.music.seed = UF.project.songs.main.seed;
      }
      G = M.create(gameDiv, spec, {});
      if (!G) { H.toast('No se pudo iniciar WebGL', 'err'); return; }
      P._game = G;
      G.ev.on('end', res => {
        H.toast(res.win ? '🏆 Victoria · ' + res.score + ' puntos' : '💀 Derrota · ' + res.score + ' puntos', res.win ? 'ok' : 'err', 4000);
      });
      if (spec.music.steps) {
        /* usa la canción editada si existe */
        const origStart = G.start;
        G.start = function () { origStart.call(G); if (UF.project.songs.main && G.song) { Au.musicStop(); Au.musicPlay(UF.project.songs.main, { vol: spec.music.volume, loop: true }); G.song = UF.project.songs.main; } };
      }
      if (!tv) buildBar();
    }
    function buildBar() {
      H.clear(bar);
      bar.appendChild(P.btn('▶ Reiniciar', 'primary', launch));
      bar.appendChild(P.btn('⏯ Pausa', '', () => G && G.pause()));
      bar.appendChild(P.btn('⛶ Pantalla completa', '', () => {
        const el = hostBox;
        if (document.fullscreenElement) document.exitFullscreen();
        else (el.requestFullscreen ? el.requestFullscreen() : 0);
      }));
      bar.appendChild(P.btn('📸 Captura', 'ghost', () => {
        if (!G) return;
        const url = R.screenshot(G.r);
        if (url) H.downloadBlob('ultraforge-captura.png', H.dataURLtoBlob(url));
      }));
      bar.appendChild(P.btn('🔊 Música', 'ghost', () => { UF.spec().music.enabled = !UF.spec().music.enabled; if (!UF.spec().music.enabled) Au.musicStop(); else if (G && G.song) Au.musicPlay(G.song, { vol: UF.spec().music.volume, loop: true }); H.toast('Música ' + (UF.spec().music.enabled ? 'ON' : 'OFF'), 'ok', 1200); }));
      bar.appendChild(P.btn('🎛️ Editar spec', 'ghost', () => P.nav('create')));
      bar.appendChild(H.el('span', { class: 'chip', text: UF.MODES[UF.spec().mode].label }));
      bar.appendChild(H.el('span', { class: 'chip', text: '← → mover · ESPACIO saltar · clic disparar · Q arma · P pausa · R reiniciar' }));
    }
    launch();
    P.ev.on('play', () => { if (P.current === (tv ? 'tv' : 'play')) launch(); });
    P.ev.on('nav', id => { if (id !== 'play' && id !== 'tv' && G) { /* se mantiene vivo para TV */ } });
    return { launch, get game() { return G; } };
  };

  P.buildTV = function (host) {
    H.clear(host);
    const bar = H.el('div', { class: 'row', style: { position: 'absolute', top: '10px', left: '12px', zIndex: 20, gap: '8px' } });
    host.appendChild(bar);
    const box = H.el('div', { style: { position: 'absolute', inset: '0' } });
    host.appendChild(box);
    bar.appendChild(P.btn('📺 Modo cine', 'primary', () => {
      document.body.classList.toggle('tv');
      if (document.fullscreenElement) document.exitFullscreen(); else (document.documentElement.requestFullscreen ? document.documentElement.requestFullscreen() : 0);
    }));
    bar.appendChild(P.btn('↻', 'ghost', () => P.buildTV(host)));
    bar.appendChild(H.el('span', { class: 'chip', id: 'gpChip', text: '🎮 mando: —' }));
    const p = P.buildPlay(box, true);
    setInterval(() => {
      const gp = H.gamepad();
      const c = host.querySelector('#gpChip');
      if (c) { c.textContent = gp ? '🎮 ' + (gp.id || 'mando').slice(0, 26) : '🎮 mando: no detectado'; c.className = 'chip ' + (gp ? 'ok' : ''); }
    }, 1200);
  };

  /* ===================================================================
     IA LOCAL
     =================================================================== */
  P.buildServer = function (host) {
    H.clear(host);
    const wrap = H.el('div', { class: 'wrap' });
    host.appendChild(wrap);
    const cfg = UF.config;
    const g = H.el('div', { class: 'grid g2' });
    const status = H.el('div', { class: 'card' });
    const form = H.el('div', { class: 'card' });
    const isGem = cfg.provider === 'gemini';

    form.appendChild(H.el('h3', { html: '🛰️ Tu IA: ✨ Gemini gratis o tu propio PC' }));
    form.appendChild(H.el('p', { class: 'mut', html: 'La mesa redonda piensa con <b>✨ Google Gemini Flash</b> — <b>gratis con tu cuenta de Google</b>, solo necesitas una API key de <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> — o con cualquier servidor <b>compatible con OpenAI</b> de tu red (Ollama, LM Studio, llama.cpp, vLLM…). Sin conexión, los 7 agentes responden en local con su propio conocimiento.' }));
    form.appendChild(P.ctl('Proveedor', P.select([
      { id: 'gemini', label: '✨ Google Gemini (gratis con tu cuenta)' },
      { id: 'ollama', label: '🖥️ Ollama (tu PC, local)' },
      { id: 'openai', label: '🔌 OpenAI-compatible (/v1)' }
    ], cfg.provider, v => {
      cfg.provider = v;
      if (v === 'gemini' && !/^gemini/i.test(cfg.model || '')) cfg.model = 'gemini-2.5-flash';
      if (v !== 'gemini' && /^gemini/i.test(cfg.model || '')) cfg.model = 'llama3.1';
      UF.save(); P.buildServer(host);
    })));

    if (isGem) {
      form.appendChild(P.ctl('API key de Google (gratis)', (() => {
        const w = H.el('div');
        const i = H.el('input', { type: 'password', value: cfg.apiKey || '', placeholder: 'AIza… (pega aquí tu clave)' });
        i.style.width = '100%';
        i.addEventListener('change', () => { cfg.apiKey = i.value.trim(); UF.save(); upd(); });
        w.appendChild(i);
        w.appendChild(H.el('p', { class: 'mut small', html: 'Consíguela en 30 s: abre <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> con tu cuenta de Google → <i>Create API key</i>. El plan gratuito incluye Gemini Flash. La clave se guarda solo en este navegador.' }));
        return w;
      })()));
      form.appendChild(P.ctl('Modelo', (() => { const i = P.text(cfg.model || 'gemini-2.5-flash', v => { cfg.model = v.trim(); UF.save(); }); i.setAttribute('list', 'modelList'); return i; })()));
      const dl = H.el('datalist', { id: 'modelList' });
      ((AG.serverStatus.models && AG.serverStatus.models.length) ? AG.serverStatus.models : AG.GEMINI_MODELS).forEach(m => dl.appendChild(H.el('option', { value: m })));
      form.appendChild(dl);
    } else {
      form.appendChild(P.ctl('URL del servidor', P.text(cfg.serverUrl, v => { cfg.serverUrl = v; UF.save(); upd(); }, 'http://127.0.0.1:11434')));
      form.appendChild(P.ctl('Modelo', (() => { const i = P.text(cfg.model, v => { cfg.model = v; UF.save(); }); i.setAttribute('list', 'modelList'); return i; })()));
      const dl = H.el('datalist', { id: 'modelList' });
      (AG.serverStatus.models || []).forEach(m => dl.appendChild(H.el('option', { value: m })));
      form.appendChild(dl);
      form.appendChild(P.ctl('API key (opcional)', (() => { const i = H.el('input', { type: 'password', value: cfg.apiKey || '' }); i.addEventListener('change', () => { cfg.apiKey = i.value; UF.save(); }); return i; })()));
    }
    form.appendChild(P.ctl('Temperatura', P.range(cfg.temperature, 0, 1.6, .05, v => { cfg.temperature = v; UF.save(); }, v => Number(v).toFixed(2))));
    form.appendChild(P.chk('Usar esta IA en la mesa redonda', cfg.useServer, v => { cfg.useServer = v; UF.save(); upd(); }));
    form.appendChild(H.el('div', { class: 'row' }, [
      P.btn('🔌 Probar conexión', 'primary', async () => { upd('probando…'); const s = await AG.ping(); upd(); if (s.online) H.toast('✅ ' + (isGem ? 'Gemini' : 'IA local') + ' conectada · ' + s.models.length + ' modelos', 'ok'); else H.toast('No hay respuesta: ' + s.error, 'err', 6000); }),
      P.btn('💾 Guardar', 'ghost', () => { UF.save(); H.toast('Configuración guardada', 'ok'); })
    ]));

    form.appendChild(H.el('h4', { text: isGem ? 'Gemini gratis en 3 pasos' : 'Montar tu servidor en 3 pasos' }));
    form.appendChild(H.el('div', { class: 'howto', html: isGem ? `
      <div><b>1 · Tu API key gratuita</b><br>Abre <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> con tu cuenta de Google (la de casa) y pulsa <i>Create API key</i>.</div>
      <div><b>2 · Pégala aquí y prueba</b><br>Modelo <code>gemini-2.5-flash</code> (gratis) → botón <b>Probar conexión</b>. Verás 🟢 CONECTADO y la lista de modelos que incluye tu cuenta.</div>
      <div><b>3 · Activa la casilla</b><br>«Usar esta IA en la mesa redonda» y a crear juegos: los 7 agentes razonarán con Gemini. Si se cae la red o no hay clave, responden en local sin bloquear nada.</div>` : `
      <div><b>1 · Ollama (lo más fácil)</b><br><code>ollama pull llama3.1</code><br><code>OLLAMA_HOST=0.0.0.0:11434 ollama serve</code></div>
      <div><b>2 · Permitir el navegador</b><br><code>OLLAMA_ORIGINS=* ollama serve</code><br>Sin esto, el navegador bloquea la petición CORS.</div>
      <div><b>3 · Desde otro equipo de la red</b><br>Pon <code>http://IP-DE-TU-PC:11434</code> arriba. La TV/otro PC usarán tu máquina como servidor de IA.</div>
      <div><b>Alternativa OpenAI</b><br>Proveedor <i>OpenAI-compatible</i> + URL <code>https://api.openai.com</code> + tu API key. También vale LM Studio (<code>http://127.0.0.1:1234</code>).</div>` }));

    status.appendChild(H.el('h3', { html: '📡 Estado' }));
    const st = H.el('div'); status.appendChild(st);
    status.appendChild(H.el('h4', { text: 'Cómo se usa en la mesa redonda' }));
    status.appendChild(H.el('p', { class: 'mut small', html: 'Cada agente envía a tu modelo un prompt de sistema con su rol y el GameSpec actual, y espera un JSON <code>{text, patch, conf}</code>. Si el patch es válido se fusiona con el consenso. Si el servidor falla o tarda más de 22 s, el agente responde con su lógica local — <b>la mesa redonda nunca se queda colgada</b>.' }));
    function upd(msg) {
      const s = AG.serverStatus;
      const endpoint = cfg.provider === 'gemini' ? 'generativelanguage.googleapis.com' : cfg.serverUrl;
      H.clear(st);
      st.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Endpoint' }), H.el('b', { text: endpoint })]));
      st.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Proveedor' }), H.el('b', { text: cfg.provider === 'gemini' ? '✨ Google Gemini' : cfg.provider })]));
      st.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Modelo' }), H.el('b', { text: cfg.model || (cfg.provider === 'gemini' ? 'gemini-2.5-flash' : '—') })]));
      if (cfg.provider === 'gemini') st.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'API key' }), H.el('b', { text: cfg.apiKey ? '✔ guardada (' + cfg.apiKey.slice(0, 6) + '…)' : '✖ falta', style: { color: cfg.apiKey ? '#4dffa0' : '#ffb84d' } })]));
      st.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Estado' }), H.el('b', { text: msg || (s.online ? '🟢 CONECTADO' : '🔴 sin conectar' + (s.error ? ' (' + s.error + ')' : '')), style: { color: s.online ? '#4dffa0' : '#ff5d5d' } })]));
      st.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Activado' }), H.el('b', { text: cfg.useServer ? 'sí' : 'no' })]));
      if (s.models && s.models.length) {
        st.appendChild(H.el('h4', { text: 'Modelos disponibles' }));
        const w = H.el('div', { class: 'pill-row' });
        s.models.slice(0, 24).forEach(m => w.appendChild(H.el('button', { class: 'pill' + (m === cfg.model ? ' on' : ''), text: m, onclick: () => { cfg.model = m; UF.save(); upd(); } })));
        st.appendChild(w);
      }
    }
    upd();
    AG.ping().then(upd);
    g.appendChild(form); g.appendChild(status);
    wrap.appendChild(g);
  };
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["panels2.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

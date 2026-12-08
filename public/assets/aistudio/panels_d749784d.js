/* ===================================================================
   ULTRAFORGE · panels.js — navegación + Mesa Redonda + Creador + Mundo 3D
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF, Art = W.UFArt, Au = W.UFAudio, R = W.UFRender, Ph = W.UFPhys, M = W.UFModes, AG = W.UFAgents, T = W.THREE;
  const P = W.UFPanels = W.UFPanels || {};

  /* ===================================================================
     HELPERS DE FORMULARIO
     =================================================================== */
  P.ctl = function (label, node) { const l = H.el('label', { text: label }); l.appendChild(node); return l; };
  P.select = (opts, val, onchange) => {
    const s = H.el('select', { onchange: e => onchange && onchange(e.target.value, s) });
    opts.forEach(o => {
      const v = typeof o === 'string' ? o : o.id, t = typeof o === 'string' ? o : (o.label || o.id);
      s.appendChild(H.el('option', { value: v, text: t, selected: v === val ? 'selected' : null }));
    });
    s.value = val;
    return s;
  };
  P.text = (val, onchange, ph) => { const i = H.el('input', { type: 'text', value: val, placeholder: ph || '' }); i.addEventListener('change', () => onchange && onchange(i.value)); i.addEventListener('input', () => { if (onchange && onchange.live) onchange(i.value); }); return i; };
  P.num = (val, onchange, min, max, step) => {
    const i = H.el('input', { type: 'number', value: val, min: min === undefined ? null : min, max: max === undefined ? null : max, step: step || 1 });
    i.addEventListener('change', () => onchange && onchange(parseFloat(i.value) || 0));
    return i;
  };
  P.range = (val, min, max, step, onchange, fmt) => {
    const wrap = H.el('div', { class: 'slider-row' });
    const i = H.el('input', { type: 'range', min: min, max: max, step: step || 1, value: val });
    const b = H.el('b', { text: fmt ? fmt(val) : val });
    i.addEventListener('input', () => { b.textContent = fmt ? fmt(i.value) : i.value; onchange && onchange(parseFloat(i.value)); });
    wrap.appendChild(i); wrap.appendChild(b);
    return wrap;
  };
  P.chk = (label, val, onchange) => {
    const c = H.el('input', { type: 'checkbox' }); c.checked = !!val;
    c.addEventListener('change', () => onchange && onchange(c.checked));
    return H.el('label', { class: 'inline chk' }, [c, H.el('span', { text: label })]);
  };
  P.btn = (label, cls, fn) => H.el('button', { class: 'btn ' + (cls || ''), html: label, onclick: fn });

  /* lista editable genérica (enemigos, coleccionables…) */
  P.entryList = function (host, items, cat, onChange) {
    const dict = UF[cat] || {};
    const render = () => {
      H.clear(host);
      items.forEach((it, idx) => {
        const def = dict[it.type || it.id] || {};
        const row = H.el('div', { class: 'item' });
        row.appendChild(H.el('span', { class: 'nm', text: (def.label || it.type || it.id) + (it.count ? ' ×' + it.count : '') }));
        const typeSel = P.select(Object.values(dict).map(d => ({ id: d.id, label: d.label })), it.type || it.id, v => { it.type = cat === 'WEAPONS' ? undefined : v; it.id = cat === 'WEAPONS' ? v : it.id; onChange(); render(); });
        typeSel.style.width = '130px';
        row.appendChild(typeSel);
        if (it.count !== undefined) {
          const n = P.num(it.count, v => { it.count = H.clamp(v, 0, 300); onChange(); render(); }, 0, 300);
          n.style.width = '58px'; row.appendChild(n);
        }
        row.appendChild(H.el('button', { class: 'btn xs danger', text: '✕', onclick: () => { items.splice(idx, 1); onChange(); render(); } }));
        host.appendChild(row);
      });
      if (!items.length) host.appendChild(H.el('div', { class: 'mut small', text: '(vacío)' }));
    };
    render();
    const add = P.select(Object.values(dict).map(d => ({ id: d.id, label: d.label })), null, null);
    add.style.maxWidth = '190px';
    const btn = P.btn('+ Añadir', 'xs primary', () => {
      const id = add.value || Object.keys(dict)[0];
      const it = cat === 'WEAPONS' ? { id: id } : { type: id, count: cat === 'STRUCTURES' ? 1 : 6 };
      if (cat === 'ENEMIES') it.ai = dict[id].ai;
      if (cat === 'STRUCTURES') { it.material = 'mixed'; it.destructible = true; it.x = 24; it.z = 0; }
      items.push(it); onChange(); render();
    });
    return { render, adder: H.el('div', { class: 'row' }, [add, btn]) };
  };

  /* ===================================================================
     NAVEGACIÓN
     =================================================================== */
  P.TABS = [
    { id: 'table', icon: '🧠', label: 'Mesa redonda' },
    { id: 'create', icon: '🎛️', label: 'Creador' },
    { id: 'world', icon: '🌍', label: 'Mundo 3D' },
    { id: 'objects', icon: '👾', label: 'Objetos' },
    { id: 'model', icon: '🛠️', label: 'Modelar' },
    { id: 'art', icon: '🎨', label: 'Arte' },
    { id: 'sfx', icon: '🔊', label: 'Efectos' },
    { id: 'voices', icon: '🗣️', label: 'Voces' },
    { id: 'music', icon: '🎵', label: 'Música' },
    { id: 'play', icon: '▶️', label: 'Jugar' },
    { id: 'tv', icon: '📺', label: 'TV / Cine' },
    { id: 'export', icon: '📦', label: 'Exportar' },
    { id: 'server', icon: '🛰️', label: 'IA local' }
  ];
  P.current = 'table';
  P.nav = function (id) {
    if (!P.TABS.some(t => t.id === id)) id = 'table';
    P.current = id;
    H.$$('#tabs .tab').forEach(b => b.classList.toggle('active', b.dataset.view === id));
    H.$$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + id));
    H.$$('.tab').forEach(b => { if (b.dataset.view === id) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    document.getElementById('statusLeft').textContent = (P.TABS.find(t => t.id === id) || {}).label || '';
    P.ev.emit('nav', id);
    if (P.onView) P.onView(id);
  };
  P.ev = H.Emitter();

  P.buildTabs = function () {
    const nav = document.getElementById('tabs');
    H.clear(nav);
    P.TABS.forEach(t => nav.appendChild(H.el('button', { class: 'tab' + (t.id === P.current ? ' active' : ''), 'data-view': t.id, html: t.icon + ' ' + t.label, onclick: () => { Au.resume(); Au.play(Au.PRESETS.click, { vol: .25 }); P.nav(t.id); } })));
  };

  /* ===================================================================
     VISTA: MESA REDONDA
     =================================================================== */
  P.buildTable = function (host) {
    H.clear(host);
    host.appendChild(H.el('div', { class: 'table-hero' }, [
      H.el('h1', { html: 'Mesa redonda <span class="grad">agénica</span>' }),
      H.el('p', { class: 'mut', html: 'Escribe tu idea en <b>4 frases</b> (o en un párrafo largo). Siete agentes con roles distintos la analizan, proponen cambios, se critican entre ellos y consensúan un <b>GameSpec</b> completo. Después se compila un mundo 3D jugable con arte, física, música y sonido generados.' })
    ]));

    /* --- caja de idea --- */
    const ta = H.el('textarea', { placeholder: 'Ej.: Hazme un Angry Birds de ardillas: apunto con un tirachinas y disparo bellotas contra estructuras de madera que se derrumban. Hay pájaros que defender y cerdos que derribar. Ambiente de granja, música divertida.', rows: 4 });
    ta.value = localStorage.getItem('ultraforge.lastIdea') || W.UFNLP.EXAMPLES[0];
    const ideas = H.el('div', { class: 'ideas-row' });
    W.UFNLP.EXAMPLES.forEach(ex => ideas.appendChild(H.el('button', {
      class: 'pill', text: ex.slice(0, 46) + '…', title: ex,
      onclick: () => { ta.value = ex; Au.play(Au.PRESETS.select, { vol: .3 }); }
    })));
    const runBtn = P.btn('🧠 Reunir a la mesa redonda', 'lg magic', run);
    const createBtn = P.btn('🎛️ Editar a mano', 'lg ghost', () => P.nav('create'));
    const box = H.el('div', { class: 'idea-box' }, [
      ta, ideas,
      H.el('div', { class: 'row', style: { marginTop: '12px' } }, [runBtn, createBtn,
      H.el('span', { class: 'spacer' }),
      P.chk('Usar mi IA local', !!(UF.config && UF.config.useServer), v => { UF.config.useServer = v; UF.save(); }),
      H.el('span', { class: 'chip', id: 'tblSrv' })])
    ]);
    host.appendChild(box);

    /* --- agentes --- */
    const grid = H.el('div', { class: 'roundtable' });
    const cards = {};
    AG.ROLES.forEach(a => {
      const bars = H.el('div', { class: 'bars' }, [1, 2, 3, 4, 5].map(() => H.el('i')));
      const c = H.el('div', { class: 'agent', style: { '--c': a.color } }, [
        H.el('div', { class: 'st', text: 'idle' }),
        H.el('div', { class: 'ah' }, [
          H.el('div', { class: 'av', text: a.icon }),
          H.el('div', {}, [H.el('div', { class: 'an', text: a.name }), H.el('div', { class: 'ar', text: a.role })])
        ]),
        H.el('div', { class: 'am', text: 'Esperando la idea…' }),
        bars
      ]);
      cards[a.id] = { el: c, st: c.querySelector('.st'), msg: c.querySelector('.am'), bars: bars };
      grid.appendChild(c);
    });
    host.appendChild(grid);

    /* --- consenso --- */
    const phases = H.el('div', { class: 'ph' });
    const phEls = {};
    AG.PHASES.forEach(p => { const e = H.el('span', { class: 'phase', text: p.label }); phEls[p.id] = e; phases.appendChild(e); });
    const log = H.el('div', { class: 'log' });
    const result = H.el('div', { class: 'row', style: { marginTop: '12px', display: 'none' } });
    const consensus = H.el('div', { class: 'consensus' }, [
      H.el('h3', { html: '🤝 Consenso de la mesa' }),
      phases, log, result
    ]);
    host.appendChild(consensus);

    let lastResult = null;
    function setAgent(id, o) {
      const c = cards[id]; if (!c) return;
      c.el.classList.toggle('active', !!o.busy);
      c.st.textContent = o.busy ? 'PENSANDO…' : (o.conf ? Math.round(o.conf * 100) + '%' : 'listo');
      if (o.text) c.msg.textContent = o.text;
      if (o.fromServer) c.st.textContent = '☁️ IA · ' + c.st.textContent;
    }
    async function run() {
      const idea = ta.value.trim();
      if (idea.length < 8) { H.toast('Escribe al menos una frase con tu idea', 'warn'); return; }
      localStorage.setItem('ultraforge.lastIdea', idea);
      Au.resume();
      log.innerHTML = ''; result.style.display = 'none';
      AG.ROLES.forEach(a => setAgent(a.id, { text: 'Esperando…', busy: false }));
      Object.values(phEls).forEach(e => e.className = 'phase');
      runBtn.disabled = true; runBtn.innerHTML = '<span class="spin">◈</span> La mesa está reunida…';
      const addLog = (who, text, color) => {
        const l = H.el('div', { class: 'l' }, [H.el('b', { text: who, style: { color: color || '#00e5ff' } }), H.el('span', { text: text })]);
        log.appendChild(l); log.scrollTop = log.scrollHeight;
      };
      try {
        await AG.run(idea, {
          fast: false,
          onLog: null
        }).then(() => { });
      } catch (e) { console.error(e); }
      runBtn.disabled = false; runBtn.innerHTML = '🧠 Reunir a la mesa redonda';
    }

    /* suscripción a los eventos de la mesa redonda */
    if (!P._tableWired) {
      P._tableWired = true;
      AG.bus.on('start', () => { Au.resume(); Au.play(Au.PRESETS.power, { vol: .28 }); });
      AG.bus.on('phase', id => P.ev.emit('phase', id));
      AG.bus.on('agent', o => P.ev.emit('agent', o));
      AG.bus.on('log', o => P.ev.emit('logline', o));
      AG.bus.on('parsed', p => P.ev.emit('parsed', p));
      AG.bus.on('done', r => P.ev.emit('consensus', r));
    }
    const off = [];
    off.push(['phase', id => {
      const order = AG.PHASES.map(p => p.id);
      Object.entries(phEls).forEach(([k, e]) => {
        e.className = 'phase' + (k === id ? ' on' : (order.indexOf(k) < order.indexOf(id) ? ' done' : ''));
      });
    }]);
    off.push(['agent', o => setAgent(o.id, o)]);
    off.push(['logline', o => {
      const a = AG.ROLES.find(r => r.name === o.who);
      log.appendChild(H.el('div', { class: 'l' }, [
        H.el('b', { text: o.who, style: { color: o.color || (a && a.color) || '#00e5ff' } }),
        H.el('span', { text: o.text })
      ]));
      log.scrollTop = log.scrollHeight;
      Au.play(Au.PRESETS.click, { vol: .1 });
    }]);
    off.push(['parsed', p => {
      const c = H.el('div', { class: 'card', style: { marginTop: '10px' } });
      c.appendChild(H.el('h4', { text: 'Lectura de la idea' }));
      const g = H.el('div', { class: 'grid g2' });
      p.explain.forEach(e => g.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: e.icon + ' ' + e.msg }), H.el('b', { text: Math.round(e.conf * 100) + '%' })])));
      c.appendChild(g);
      log.appendChild(c); log.scrollTop = log.scrollHeight;
    }]);
    off.push(['consensus', res => {
      lastResult = res;
      UF.project.spec = res.spec;
      UF.pushHistory('Mesa redonda · ' + (res.parsed.title || res.spec.meta.name));
      UF.save();
      result.style.display = 'flex';
      H.clear(result);
      result.appendChild(H.el('span', { class: 'chip ok', text: '✔ Spec consensuado · ' + Math.round(res.confidence * 100) + '% confianza' + (res.usedServer ? ' · ☁️ IA local' : ' · agentes locales') }));
      result.appendChild(H.el('span', { class: 'spacer' }));
      result.appendChild(P.btn('🌍 Ver mundo 3D', 'primary', () => { P.nav('world'); P.ev.emit('rebuild'); }));
      result.appendChild(P.btn('▶️ Jugar ahora', 'ok', () => { P.nav('play'); P.ev.emit('play'); }));
      result.appendChild(P.btn('🎛️ Ajustar a mano', 'ghost', () => { P.nav('create'); }));
      result.appendChild(P.btn('📦 Exportar', 'magic', () => P.nav('export')));
      Au.play(Au.PRESETS.win, { vol: .35 });
      H.toast('✅ La mesa ha diseñado <b>' + H.esc(res.spec.meta.name) + '</b>', 'ok', 4500);
    }]);
    off.forEach(([k, f]) => P.ev.on(k, f));
    P._tableOff = off;

    /* estado del servidor */
    const chip = host.querySelector('#tblSrv');
    const upd = () => {
      const s = AG.serverStatus;
      if (!UF.config.useServer) { chip.textContent = 'IA local: desactivada'; chip.className = 'chip'; }
      else if (s.online) { chip.textContent = '☁️ IA local: ' + (UF.config.model || '?'); chip.className = 'chip ok'; }
      else { chip.textContent = '☁️ IA local: sin conectar'; chip.className = 'chip warn'; }
    };
    upd(); P.ev.on('nav', () => { if (P.current === 'table') { upd(); AG.ping().then(upd); } });
    if (UF.config.useServer) AG.ping().then(upd);

    P.tableRun = run;
    P.tableLast = () => lastResult;
  };

  /* ===================================================================
     VISTA: CREADOR (GameSpec a mano)
     =================================================================== */
  P.buildCreate = function (host) {
    H.clear(host);
    const wrap = H.el('div', { class: 'wrap', style: { maxWidth: '1240px' } });
    host.appendChild(wrap);
    const refresh = () => P.buildCreate(host);

    const spec = UF.spec();
    const up = (path, v) => { H.set(spec, path, v); UF.touch(); P.ev.emit('specChanged'); };

    const card = (title, ...kids) => { const c = H.el('div', { class: 'card' }); c.appendChild(H.el('h3', { html: title })); kids.forEach(k => c.appendChild(k)); return c; };
    const grid = H.el('div', { class: 'grid g3' });

    /* --- proyecto --- */
    grid.appendChild(card('📋 Proyecto',
      P.ctl('Título del juego', P.text(spec.meta.name, v => up('meta.name', v))),
      P.ctl('Autor', P.text(spec.meta.author, v => up('meta.author', v))),
      P.ctl('Género', P.text(spec.meta.genre, v => up('meta.genre', v))),
      P.ctl('Descripción', (() => { const t = H.el('textarea', { rows: 2 }); t.value = spec.meta.desc || ''; t.addEventListener('change', () => up('meta.desc', t.value)); return t; })())
    ));

    /* --- modo y tema --- */
    const themeGrid = H.el('div', { class: 'pill-row' });
    UF.THEMES_LIST.forEach(t => themeGrid.appendChild(H.el('button', { class: 'pill' + (spec.theme === t.id ? ' on' : ''), text: t.label, onclick: () => { up('theme', t.id); up('music.style', t.music); P.buildCreate(host); P.ev.emit('rebuild'); } })));
    grid.appendChild(card('🎮 Modo de juego',
      P.select(Object.values(UF.MODES).map(m => ({ id: m.id, label: m.label })), spec.mode, v => { up('mode', v); P.buildCreate(host); P.ev.emit('rebuild'); }),
      H.el('p', { class: 'mut small', text: (UF.MODES[spec.mode] || {}).desc || '' }),
      H.el('h4', { text: 'Ambientación' }), themeGrid
    ));

    /* --- mundo --- */
    const LIM = UF.LIMITS;
    const abierto = spec.world.open === true;
    grid.appendChild(card('🌍 Mundo',
      P.ctl('Tamaño (m)', P.range(spec.world.size, LIM.sizeMin, LIM.sizeMax, 10, v => up('world.size', v), v => v + ' m')),
      P.chk('🌍 Mundo abierto (sin muros, el terreno continúa)', abierto, v => {
        up('world.open', v);
        if (v) up('world.bounds', false);
        P.buildCreate(host); P.ev.emit('rebuild');
      }),
      abierto
        ? H.el('p', { class: 'mut small', text: 'En abierto el terreno mide ' + Math.round(spec.world.size * LIM.openFactor) + ' m de lado y el borde se pierde en la niebla. Puedes salir del núcleo y seguir andando hasta ese borde.' })
        : H.el('p', { class: 'mut small', text: 'Con los muros activos el jugador no puede salir del recinto. Activa «Mundo abierto» para explorar sin paredes.' }),
      P.ctl('Altura del relieve', P.range(spec.world.heightScale, 0, 16, .5, v => up('world.heightScale', v))),
      P.ctl('Tipo de terreno', P.select([{ id: 'plains', label: 'Llanura' }, { id: 'hills', label: 'Colinas' }, { id: 'dunes', label: 'Dunas' }, { id: 'craters', label: 'Cráteres' }, { id: 'island', label: 'Isla' }, { id: 'rough', label: 'Escarpado' }, { id: 'cave', label: 'Cueva' }, { id: 'seabed', label: 'Fondo marino' }, { id: 'grid', label: 'Plataformas rejilla' }], spec.world.terrain, v => up('world.terrain', v))),
      P.ctl('Semilla', P.num(spec.world.seed, v => up('world.seed', v | 0), 1, 999999)),
      P.ctl('Gravedad', P.range(spec.world.gravity || 26, 6, 45, .5, v => up('world.gravity', v))),
      P.ctl('Nivel del agua', P.range(spec.world.waterLevel, -4, 6, .1, v => up('world.waterLevel', v), v => Number(v).toFixed(1))),
      P.chk('Agua / mar', spec.world.water, v => up('world.water', v)),
      P.chk('Niebla atmosférica', spec.world.fog, v => up('world.fog', v)),
      P.chk('Muros en los límites', spec.world.bounds !== false, v => up('world.bounds', v)),
      H.el('p', { class: 'mut small', text: 'Tope de ' + LIM.sizeMax + ' m en ' + LIM.machine + ': el terreno es una sola malla y por encima de ese tamaño el ritmo cae. El límite está puesto, no escondido.' }),
      H.el('div', { class: 'row' }, [P.btn('🎲 Semilla nueva', 'xs', () => { up('world.seed', (Math.random() * 1e6) | 0); P.buildCreate(host); P.ev.emit('rebuild'); }), P.btn('♻️ Reconstruir mundo', 'xs primary', () => P.ev.emit('rebuild'))])
    ));

    /* --- jugador --- */
    const playerPills = H.el('div', { class: 'pill-row' });
    Object.values(UF.PLAYERS).forEach(p => playerPills.appendChild(H.el('button', { class: 'pill' + (spec.player.type === p.id ? ' on' : ''), text: p.label, onclick: () => { up('player.type', p.id); up('player.scale', p.scale || 1); P.buildCreate(host); P.ev.emit('rebuild'); } })));
    grid.appendChild(card('🧍 Jugador',
      playerPills,
      P.ctl('Velocidad', P.range(spec.player.speed, 2, 20, .1, v => up('player.speed', v), v => Number(v).toFixed(1))),
      P.ctl('Fuerza de salto', P.range(spec.player.jump, 4, 22, .5, v => up('player.jump', v))),
      P.ctl('Salud', P.num(spec.player.hp, v => up('player.hp', v), 1, 999)),
      P.ctl('Vidas', P.num(spec.player.lives, v => up('player.lives', v), 1, 9)),
      P.ctl('Escala', P.range(spec.player.scale || 1, .5, 2.5, .05, v => up('player.scale', v), v => Number(v).toFixed(2))),
      P.chk('Doble salto', spec.player.doubleJump, v => up('player.doubleJump', v)),
      P.chk('Dash (sprint con Shift)', spec.player.dash, v => up('player.dash', v))
    ));

    /* --- cámara y HUD --- */
    grid.appendChild(card('🎥 Cámara y HUD',
      P.ctl('Distancia', P.range(spec.camera.distance, 3, 26, .5, v => up('camera.distance', v))),
      P.ctl('Altura', P.range(spec.camera.height, 1, 14, .5, v => up('camera.height', v))),
      P.ctl('FOV', P.range(spec.camera.fov, 45, 105, 1, v => up('camera.fov', v), v => v + '°')),
      P.chk('Temblor de cámara', spec.camera.shake !== false, v => up('camera.shake', v)),
      H.el('h4', { text: 'HUD' }),
      P.chk('Puntuación', spec.hud.score, v => up('hud.score', v)),
      P.chk('Vidas', spec.hud.lives, v => up('hud.lives', v)),
      P.chk('Salud', spec.hud.hp, v => up('hud.hp', v)),
      P.chk('Munición', spec.hud.ammo, v => up('hud.ammo', v)),
      P.chk('Cronómetro', spec.hud.timer, v => up('hud.timer', v)),
      P.chk('Minimapa', spec.hud.minimap, v => up('hud.minimap', v))
    ));

    /* --- listas --- */
    function listCard(title, arrName, cat, extra) {
      const host2 = H.el('div', { class: 'stack' });
      const l = P.entryList(host2, spec[arrName], cat, () => { UF.touch(); P.ev.emit('specChanged'); P.ev.emit('rebuild'); });
      const c = card(title, host2, l.adder);
      if (extra) extra(c, l);
      return c;
    }
    grid.appendChild(listCard('👾 Enemigos', 'enemies', 'ENEMIES'));
    grid.appendChild(listCard('✨ Coleccionables', 'collectibles', 'COLLECTIBLES'));
    grid.appendChild(listCard('☠️ Peligros', 'hazards', 'HAZARDS'));
    grid.appendChild(listCard('🏗️ Estructuras', 'structures', 'STRUCTURES', (c, l) => {
      c.appendChild(H.el('h4', { text: 'Materiales disponibles' }));
      const p = H.el('div', { class: 'pill-row' });
      Object.values(UF.BLOCKS).forEach(b => p.appendChild(H.el('span', { class: 'chip', text: b.label + ' · HP ' + b.hp })));
      c.appendChild(p);
    }));
    grid.appendChild(listCard('🔫 Armas', 'weapons', 'WEAPONS'));

    /* --- meta, dificultad, niveles --- */
    grid.appendChild(card('🏁 Objetivo y progreso',
      P.ctl('Tipo de meta', P.select(Object.values(UF.GOALS).map(g => ({ id: g.id, label: g.label })), spec.goal.type, v => { up('goal.type', v); P.ev.emit('rebuild'); })),
      P.ctl('Posición X', P.range(spec.goal.x, -spec.world.size / 2, spec.world.size / 2, 1, v => up('goal.x', v))),
      P.ctl('Posición Z', P.range(spec.goal.z || 0, -spec.world.size / 2, spec.world.size / 2, 1, v => up('goal.z', v))),
      P.ctl('Dificultad', P.range(spec.difficulty, .3, 2.6, .05, v => up('difficulty', v), v => Number(v).toFixed(2) + '×')),
      P.ctl('Niveles', P.num(spec.levels, v => up('levels', H.clamp(v | 0, 1, 12)), 1, 12)),
      H.el('h4', { text: 'Decorado' }),
      P.ctl('Densidad', P.range(spec.props.density || 1, 0, 3, .1, v => up('props.density', v), v => Number(v).toFixed(1) + '×')),
      (() => {
        const all = H.uniq(Object.values(UF.THEMES).flatMap(t => t.props));
        const sel = new Set(spec.props.kinds || []);
        const w = H.el('div', { class: 'pill-row' });
        all.forEach(k => w.appendChild(H.el('button', {
          class: 'pill' + (sel.has(k) ? ' on' : ''), text: k,
          onclick: e => { sel.has(k) ? sel.delete(k) : sel.add(k); up('props.kinds', Array.from(sel)); e.target.classList.toggle('on'); P.ev.emit('rebuild'); }
        })));
        return H.el('div', {}, [w]);
      })()
    ));

    /* --- intro, música, controles --- */
    grid.appendChild(card('🎬 Intro y controles',
      P.chk('Intro activada', spec.intro.enabled, v => up('intro.enabled', v)),
      P.ctl('Estilo', P.select([{ id: 'logo', label: 'Logo + barrido' }, { id: 'cinematic', label: 'Cinemática' }, { id: 'none', label: 'Sin intro' }], spec.intro.style, v => up('intro.style', v))),
      P.ctl('Duración (s)', P.range(spec.intro.duration, 1, 9, .5, v => up('intro.duration', v), v => v + ' s')),
      P.ctl('Texto del título', P.text(spec.intro.title || spec.meta.name, v => up('intro.title', v))),
      P.ctl('Estudio', P.text(spec.intro.studio, v => up('intro.studio', v))),
      H.el('h4', { text: 'Controles' }),
      P.ctl('Esquema', P.select([{ id: 'auto', label: 'Automático' }, { id: 'keyboard', label: 'Teclado + ratón' }, { id: 'gamepad', label: 'Mando' }], spec.controls.scheme, v => up('controls.scheme', v))),
      P.ctl('Táctil', P.select([{ id: 'auto', label: 'Auto (móviles)' }, { id: 'true', label: 'Siempre' }, { id: 'false', label: 'Nunca' }], String(spec.controls.touch), v => up('controls.touch', v === 'true' ? true : v === 'false' ? false : 'auto')))
    ));

    grid.appendChild(card('🔊 Audio',
      P.chk('Música activada', spec.music.enabled, v => up('music.enabled', v)),
      P.ctl('Volumen música', P.range(spec.music.volume, 0, 1, .05, v => up('music.volume', v), v => Math.round(v * 100) + '%')),
      P.ctl('Volumen efectos', P.range(spec.sfx.volume, 0, 1, .05, v => up('sfx.volume', v), v => Math.round(v * 100) + '%')),
      P.chk('Efectos activados', spec.sfx.enabled, v => up('sfx.enabled', v)),
      H.el('div', { class: 'row' }, [P.btn('🎵 Ir al compositor', 'xs', () => P.nav('music')), P.btn('🔊 Ir a efectos', 'xs', () => P.nav('sfx'))])
    ));

    /* --- resumen JSON --- */
    const pre = H.el('pre', { style: { background: '#070b12', border: '1px solid var(--line)', borderRadius: '10px', padding: '10px', maxHeight: '260px', overflow: 'auto', font: '11px var(--mono)', color: '#9fd8ff' } });
    pre.textContent = JSON.stringify(spec, null, 1);
    const jsonCard = card('🧾 GameSpec (JSON)', pre, H.el('div', { class: 'row' }, [
      P.btn('📋 Copiar', 'xs', () => { navigator.clipboard && navigator.clipboard.writeText(JSON.stringify(spec, null, 1)); H.toast('GameSpec copiado', 'ok'); }),
      P.btn('↩️ Deshacer último cambio', 'xs ghost', () => {
        const h = UF.project.history[UF.project.history.length - 1];
        if (h) { UF.project.spec = H.deepCopy(h.spec); UF.save(); P.buildCreate(host); P.ev.emit('rebuild'); H.toast('Restaurado: ' + h.label, 'ok'); }
        else H.toast('No hay historial', 'warn');
      })
    ]));
    P.ev.on('specChanged', () => { if (P.current === 'create') pre.textContent = JSON.stringify(UF.spec(), null, 1); });

    grid.appendChild(jsonCard);
    wrap.appendChild(grid);
    wrap.appendChild(H.el('div', { class: 'row', style: { margin: '18px 0 30px', justifyContent: 'center' } }, [
      P.btn('🌍 Reconstruir mundo 3D', 'lg primary', () => { P.ev.emit('rebuild'); P.nav('world'); }),
      P.btn('▶️ Probar el juego', 'lg ok', () => { P.nav('play'); P.ev.emit('play'); }),
      P.btn('📦 Exportar', 'lg magic', () => P.nav('export'))
    ]));
  };

  /* ===================================================================
     VISTA: MUNDO 3D (editor)
     =================================================================== */
  P.world = { game: null, sel: null, mode: 'orbit', target: null, built: false };

  P.buildWorld = function (host) {
    H.clear(host);
    const cols = H.el('div', { class: 'cols', style: { flex: '1' } });
    host.appendChild(cols);

    /* ---- panel izquierdo ---- */
    const left = H.el('div', { class: 'pane', style: { flex: '0 0 268px' } });
    left.appendChild(H.el('div', { class: 'pane-head', html: '<span>Herramientas</span>' }));
    const lb = H.el('div', { class: 'pane-body' });
    left.appendChild(lb);
    cols.appendChild(left);

    /* ---- viewport ---- */
    const center = H.el('div', { class: 'pane center' });
    const vp = H.el('div', { class: 'vp', id: 'worldVP' });
    const tools = H.el('div', { class: 'gizmo-bar' });
    const hint = H.el('div', { class: 'vp-hint', text: 'Arrastra: orbitar · Rueda: zoom · Clic: seleccionar · SHIFT+arrastrar: mover' });
    const ov = H.el('div', { class: 'vp-overlay' });
    vp.appendChild(tools); vp.appendChild(hint); vp.appendChild(ov);
    center.appendChild(vp);
    const sbar = H.el('div', { class: 'pane-foot', style: { display: 'flex', gap: '10px', alignItems: 'center', font: '11px var(--mono)', color: 'var(--mut)' } });
    center.appendChild(sbar);
    cols.appendChild(center);

    /* ---- panel derecho ---- */
    const right = H.el('div', { class: 'pane right', style: { flex: '0 0 300px' } });
    right.appendChild(H.el('div', { class: 'pane-head', html: '<span>Objeto seleccionado</span>' }));
    const rb = H.el('div', { class: 'pane-body' });
    right.appendChild(rb);
    cols.appendChild(right);

    /* ---------- herramientas ---------- */
    lb.appendChild(H.el('h4', { text: 'Modo de cámara' }));
    const camModes = H.el('div', { class: 'pill-row' });
    [['orbit', '🌐 Órbita'], ['game', '🎮 Vista de juego'], ['top', '⬆️ Cenital'], ['first', '👁 Primera persona']].forEach(c => {
      camModes.appendChild(H.el('button', {
        class: 'pill' + (P.world.camMode === c[0] ? ' on' : ''), text: c[1],
        onclick: e => { P.world.camMode = c[0]; H.$$('.pill', camModes).forEach(x => x.classList.remove('on')); e.target.classList.add('on'); applyCamMode(); }
      }));
    });
    lb.appendChild(camModes);
    P.world.camMode = P.world.camMode || 'orbit';

    lb.appendChild(H.el('h4', { text: 'Herramienta' }));
    const toolRow = H.el('div', { class: 'pill-row' });
    [['select', '🖱️ Seleccionar'], ['move', '✥ Mover'], ['add', '➕ Añadir'], ['erase', '🗑 Borrar']].forEach(t => {
      toolRow.appendChild(H.el('button', {
        class: 'pill' + (P.world.mode === t[0] ? ' on' : ''), text: t[1],
        onclick: e => { P.world.mode = t[0]; H.$$('.pill', toolRow).forEach(x => x.classList.remove('on')); e.target.classList.add('on'); }
      }));
    });
    lb.appendChild(toolRow);

    lb.appendChild(H.el('h4', { text: 'Añadir al mundo' }));
    const addGrid = H.el('div', { class: 'grid g2' });
    const addables = [
      ['block:wood', '🪵 Bloque madera'], ['block:stone', '🪨 Bloque piedra'], ['block:ice', '🧊 Bloque hielo'],
      ['block:glass', '🪟 Cristal'], ['block:metal', '⚙️ Metal'], ['block:brick', '🧱 Ladrillo'],
      ['box', '⬜ Caja'], ['sphere', '⚪ Esfera'], ['cyl', '🛢 Cilindro'], ['cone', '🔺 Cono'],
      ['ramp', '📐 Rampa'], ['plat', '▬ Plataforma']
    ];
    addables.forEach(a => addGrid.appendChild(P.btn(a[1], 'xs', () => addObj(a[0]))));
    lb.appendChild(addGrid);

    lb.appendChild(H.el('h4', { text: 'Decorado' }));
    const propSel = P.select(H.uniq(Object.values(UF.THEMES).flatMap(t => t.props)).map(p => ({ id: p, label: p })), 'tree', null);
    lb.appendChild(propSel);
    lb.appendChild(P.btn('🌿 Colocar decorado', 'xs block', () => addObj('prop:' + propSel.value)));
    lb.appendChild(P.btn('✨ Coleccionable aquí', 'xs block', () => addObj('collect:' + (UF.spec().collectibles[0] || {}).type || 'moneda')));
    lb.appendChild(P.btn('👾 Enemigo aquí', 'xs block', () => addObj('enemy:' + (UF.spec().enemies[0] || {}).type || 'slime')));

    lb.appendChild(H.el('h4', { text: 'Acciones' }));
    lb.appendChild(P.btn('♻️ Reconstruir desde el spec', 'xs block primary', () => rebuild()));
    lb.appendChild(P.btn('🎯 Centrar en el jugador', 'xs block', () => { if (P.world.game) { P.world.target = P.world.game.r.player.position.clone(); } }));
    lb.appendChild(P.btn('📸 Captura PNG', 'xs block', () => {
      const g = P.world.game; if (!g) return;
      const url = R.screenshot(g.r);
      if (url) { H.downloadBlob(H.slug(UF.spec().meta.name) + '-mundo.png', H.dataURLtoBlob(url)); H.toast('Captura guardada', 'ok'); }
    }));
    const formatoSel = P.select([
      { id: 'vertical', label: 'Vertical 9:16 · 720×1280 (redes)' },
      { id: 'cuadrado', label: 'Cuadrado 1:1 · 960×960' },
      { id: 'horizontal', label: 'La del editor · sin cambiar tamaño' },
    ], 'vertical', null);
    lb.appendChild(formatoSel);
    const durSel = P.select([4, 6, 8, 12, 15].map((n) => ({ id: String(n), label: n + ' segundos' })), '8', null);
    lb.appendChild(durSel);
    lb.appendChild(P.btn('⏺ Grabar vídeo', 'xs block', () => { W.UFRender.grabar(parseInt(durSel.value, 10) || 8, formatoSel.value); }));
    lb.appendChild(P.btn('💾 Guardar en el PC', 'xs block', () => {
      UF.ws.guardarAhora().then(r => H.toast(r && r.ok ? '📁 ' + r.ruta : 'No se pudo guardar: ' + (r && r.error || ''), r && r.ok ? 'ok' : 'err', 4200));
    }));
    lb.appendChild(P.btn('📁 Abrir espacio de trabajo', 'xs block ghost', () => { UF.ws.carpeta(); }));
    /* los proyectos que OBERON dejó en ~/Documentos/OBERON/estudios/ultraforge
       se abren desde aquí: es la única forma de cargar un mundo ya escrito */
    const discoLista = H.el('div', { class: 'stack' });
    lb.appendChild(P.btn('📂 Proyectos del disco', 'xs block ghost', () => {
      if (discoLista.parentNode !== lb) lb.appendChild(discoLista);
      H.clear(discoLista);
      if (!UF.ws.disponible()) {
        discoLista.appendChild(H.el('div', { class: 'hint', text: 'Sin espacio de trabajo: abre el estudio desde OBERON y guardará en ~/Documentos/OBERON/estudios.' }));
        return;
      }
      discoLista.appendChild(H.el('div', { class: 'hint', text: 'Buscando en tu equipo…' }));
      UF.ws.listar().then(r => {
        H.clear(discoLista);
        if (!r.ok) { discoLista.appendChild(H.el('div', { class: 'hint', text: 'El disco no responde: ' + r.error })); return; }
        if (!r.proyectos.length) { discoLista.appendChild(H.el('div', { class: 'hint', text: 'Aún no hay proyectos guardados en el disco.' })); return; }
        r.proyectos.forEach(pr => discoLista.appendChild(
          P.btn((pr.titulo || pr.nombre) + ' · ' + H.bytes(pr.bytes), 'xs block', () => {
            UF.ws.abrir(pr.nombre).then(res => { if (res && res.ok) rebuild(); });
          })
        ));
      });
    }));
    lb.appendChild(P.btn('⛶ Pantalla completa', 'xs block ghost', () => { const e = vp; (e.requestFullscreen ? e.requestFullscreen() : 0); }));

    /* ---------- construcción ---------- */
    function rebuild() {
      const g = P.world.game;
      if (g) { g.stop(); P.world.game = null; }
      const spec = H.deepCopy(UF.spec());
      const game = M.create(vp, spec, { skipIntro: true, editor: true });
      if (!game) { H.toast('WebGL no disponible en este navegador', 'err'); return; }
      P.world.game = game;
      game.st.state = 'edit';
      Au.musicStop();
      /* cámara de editor */
      P.world.target = new T.Vector3(0, 2, 0);
      P.world.yaw = 0.6; P.world.pitch = 0.42; P.world.dist = 34;
      applyCamMode();
      hookEditor(game);
      updateStatus();
      P.ev.emit('worldReady', game);
    }
    function updateStatus() {
      const g = P.world.game;
      if (!g) { sbar.textContent = 'sin escena'; return; }
      const r = g.r;
      H.clear(sbar);
      const info = r.renderer.info;
      sbar.appendChild(H.el('span', { text: 'triángulos: ' + (info.render.triangles || 0).toLocaleString('es') }));
      sbar.appendChild(H.el('span', { text: 'draw calls: ' + (info.render.calls || 0) }));
      sbar.appendChild(H.el('span', { text: 'bloques: ' + (r.blocks || []).length }));
      sbar.appendChild(H.el('span', { text: 'enemigos: ' + r.entities.enemies.length }));
      sbar.appendChild(H.el('span', { text: 'props: ' + (r.props ? r.props.children.length : 0) }));
      sbar.appendChild(H.el('span', { text: 'fps: ' + (P.world.fps || 0) }));
    }
    setInterval(() => { if (P.current === 'world') updateStatus(); }, 700);

    function applyCamMode() {
      const g = P.world.game; if (!g) return;
      g.r.camMode = P.world.camMode === 'game' ? (UF.MODES[g.spec.mode] || {}).camera : P.world.camMode === 'first' ? 'fps' : 'orbit';
      g.st.state = P.world.camMode === 'game' ? 'play' : 'edit';
      if (P.world.camMode === 'game') { g.start(); }
      else { Au.musicStop(); }
    }

    function addObj(kind) {
      const g = P.world.game; if (!g) return;
      const r = g.r;
      const at = P.world.target ? P.world.target.clone() : new T.Vector3(0, 0, 0);
      at.y = Ph.terrainY(r, at.x, at.z);
      let obj = null;
      if (kind.indexOf('block:') === 0) {
        const m = kind.split(':')[1];
        const def = UF.BLOCKS[m];
        obj = new T.Mesh(new T.BoxGeometry(.98, .98, .98), Art.blockMat(m));
        obj.position.copy(at).add(new T.Vector3(0, .5 + (r.blocks || []).length * 0, 0));
        obj.castShadow = obj.receiveShadow = true;
        obj.userData = { block: true, mat: m, hp: def.hp, maxHp: def.hp, mass: def.mass, score: def.score, size: 1, destructible: true, vel: new T.Vector3(), angVel: new T.Vector3(), sleep: 0, editor: true };
        r.scene.add(obj); r.blocks.push(obj);
      } else if (kind.indexOf('prop:') === 0) {
        obj = Art.model(kind.split(':')[1], g.spec.theme, { seed: (Math.random() * 1000) | 0, scale: 1 });
        obj.position.copy(at); r.scene.add(obj);
        obj.userData = { prop: true, kind: kind.split(':')[1] };
      } else if (kind.indexOf('collect:') === 0) {
        const t = kind.split(':')[1], def = UF.COLLECTIBLES[t] || UF.COLLECTIBLES.moneda;
        obj = Art.collectible(t, def);
        obj.position.copy(at).add(new T.Vector3(0, 1.1, 0));
        obj.userData = { kind: 'collect', def: def, type: t, taken: false, baseY: obj.position.y, ph: Math.random() * 6 };
        r.scene.add(obj); r.entities.collectibles.push(obj);
      } else if (kind.indexOf('enemy:') === 0) {
        const t = kind.split(':')[1], def = UF.ENEMIES[t] || UF.ENEMIES.slime;
        obj = Art.actor(def, def.id, 1.5 * (def.size || 1));
        obj.position.copy(at);
        obj.userData = { kind: 'enemy', def: def, type: t, hp: def.hp, maxHp: def.hp, dead: false, ai: def.ai, speed: def.speed, dmg: def.dmg, score: def.score, home: obj.position.clone(), dir: 1, t: 0, flyH: 2, cooldown: 0, size: def.size || 1, height: 1.5 * (def.size || 1) };
        r.scene.add(obj); r.entities.enemies.push(obj);
      } else {
        const mat = new T.MeshStandardMaterial({ color: 0x9aa6b4, roughness: .6, metalness: .2, flatShading: true });
        if (kind === 'box') obj = new T.Mesh(new T.BoxGeometry(1.6, 1.6, 1.6), mat);
        else if (kind === 'sphere') obj = new T.Mesh(new T.SphereGeometry(1, 16, 12), mat);
        else if (kind === 'cyl') obj = new T.Mesh(new T.CylinderGeometry(.8, .8, 2, 14), mat);
        else if (kind === 'cone') obj = new T.Mesh(new T.ConeGeometry(1, 2.2, 14), mat);
        else if (kind === 'ramp') { obj = new T.Mesh(new T.BoxGeometry(4, .4, 3), mat); obj.rotation.z = -.35; }
        else obj = new T.Mesh(new T.BoxGeometry(6, .5, 4), mat);
        obj.position.copy(at).add(new T.Vector3(0, 1, 0));
        obj.castShadow = obj.receiveShadow = true;
        obj.userData = { primitive: true, kind: kind };
        r.scene.add(obj);
      }
      if (obj) { select(obj); Au.play(Au.PRESETS.select, { vol: .3 }); H.toast('Añadido: ' + kind, 'ok', 1400); }
    }

    /* ---------- selección + gizmo ---------- */
    const ray = new T.Raycaster();
    const ndc = new T.Vector2();
    let outline = null;
    function select(obj) {
      P.world.sel = obj;
      if (outline) { outline.parent && outline.parent.remove(outline); outline.geometry.dispose(); outline = null; }
      if (obj) {
        const box = new T.Box3().setFromObject(obj);
        const size = new T.Vector3(); box.getSize(size);
        outline = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true, transparent: true, opacity: .85, depthTest: false }));
        outline.scale.copy(size).multiplyScalar(1.08);
        const c = new T.Vector3(); box.getCenter(c);
        outline.position.copy(c);
        outline.renderOrder = 999;
        obj.parent.add(outline);
        outline.userData.follow = obj;
      }
      renderProps(obj);
    }
    function renderProps(obj) {
      H.clear(rb);
      if (!obj) { rb.appendChild(H.el('p', { class: 'mut', html: 'Nada seleccionado.<br><br>Haz clic en cualquier objeto del mundo 3D (bloque, enemigo, decorado, coleccionable…) para editarlo.' })); return; }
      const u = obj.userData;
      const kind = u.block ? 'Bloque destructible' : u.kind === 'enemy' ? 'Enemigo' : u.kind === 'collect' ? 'Coleccionable' : u.prop ? 'Decorado' : u.primitive ? 'Primitiva' : (u.kind === 'player' ? 'Jugador' : 'Objeto');
      rb.appendChild(H.el('h3', { text: kind }));
      rb.appendChild(H.el('div', { class: 'kv' }, [H.el('span', { text: 'Tipo' }), H.el('b', { text: u.mat || u.type || u.kind || '—' })]));
      ['x', 'y', 'z'].forEach((ax, i) => {
        const inp = P.num(H.round(obj.position[ax], 2), v => { obj.position[ax] = v; if (u.block) u.sleep = 0; }, -999, 999, .1);
        rb.appendChild(P.ctl('Posición ' + ax.toUpperCase(), inp));
      });
      rb.appendChild(P.ctl('Escala', P.range(obj.scale.x, .2, 4, .05, v => obj.scale.setScalar(v), v => Number(v).toFixed(2))));
      rb.appendChild(P.ctl('Rotación Y', P.range(H.deg(obj.rotation.y) % 360, 0, 360, 1, v => obj.rotation.y = H.rad(v), v => v + '°')));
      if (u.block) {
        rb.appendChild(P.ctl('Vida (HP)', P.num(u.hp, v => { u.hp = u.maxHp = v; }, 1, 200)));
        rb.appendChild(P.chk('Destructible', u.destructible, v => u.destructible = v));
        rb.appendChild(P.ctl('Masa', P.range(u.mass, .3, 8, .1, v => u.mass = v)));
      }
      if (u.kind === 'enemy') {
        rb.appendChild(P.ctl('IA', P.select([{ id: 'static', label: 'Quieto' }, { id: 'patrol', label: 'Patrulla' }, { id: 'chase', label: 'Persigue' }, { id: 'fly', label: 'Vuela' }, { id: 'shoot', label: 'Dispara' }, { id: 'boss', label: 'Jefe' }], u.ai, v => u.ai = v)));
        rb.appendChild(P.ctl('Velocidad', P.range(u.speed, 0, 8, .1, v => u.speed = v)));
        rb.appendChild(P.ctl('Daño', P.num(u.dmg, v => u.dmg = v, 0, 10)));
      }
      rb.appendChild(H.el('div', { class: 'btns' }, [
        P.btn('🗑 Eliminar', 'xs danger', () => {
          const r = P.world.game.r;
          if (u.block) r.blocks = r.blocks.filter(b => b !== obj);
          ['enemies', 'collectibles', 'hazards', 'friends'].forEach(k => { r.entities[k] = r.entities[k].filter(e => e !== obj); });
          obj.parent && obj.parent.remove(obj); select(null);
        }),
        P.btn('⧉ Duplicar', 'xs', () => { const c = obj.clone(); c.position.x += 1.4; c.userData = H.deepCopy(obj.userData); if (c.userData.vel) c.userData.vel = new T.Vector3(); obj.parent.add(c); select(c); }),
        P.btn('⬇ Soltar (física)', 'xs ghost', () => { if (u.vel) { u.vel.set(0, -1, 0); u.sleep = 0; } })
      ]));
    }

    function hookEditor(game) {
      const el = game.r.renderer.domElement;
      let dragging = false, moving = false, lastX = 0, lastY = 0, downT = 0, downPos = { x: 0, y: 0 };
      el.addEventListener('pointerdown', e => {
        if (P.world.camMode === 'game' || P.world.camMode === 'first') return;
        dragging = true; downT = performance.now();
        const rct = el.getBoundingClientRect();
        downPos = { x: e.clientX, y: e.clientY };
        lastX = e.clientX; lastY = e.clientY;
        ndc.x = ((e.clientX - rct.left) / rct.width) * 2 - 1;
        ndc.y = -((e.clientY - rct.top) / rct.height) * 2 + 1;
        if (e.shiftKey && P.world.sel) { moving = true; dragging = false; }
        else {
          ray.setFromCamera(ndc, game.r.camera);
          const cands = [];
          game.r.scene.traverse(o => { if ((o.isMesh || o.isSprite) && o !== outline && o.visible && o.parent && o.name !== 'sky' && o.name !== 'terrain' && o.name !== 'water') cands.push(o); });
          const hits = ray.intersectObjects(cands, false);
          if (hits.length) select(hits[0].object.userData.follow ? hits[0].object : hits[0].object);
          else {
            const gh = ray.intersectObject(game.r.ground, false);
            if (gh.length) P.world.target = gh[0].point.clone();
            select(null);
          }
        }
      });
      el.addEventListener('pointermove', e => {
        if (P.world.camMode === 'game' || P.world.camMode === 'first') return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        if (moving && P.world.sel) {
          const obj = P.world.sel;
          const cam = game.r.camera;
          const fwd = new T.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
          const right = new T.Vector3().crossVectors(fwd, new T.Vector3(0, 1, 0)).normalize();
          const sp = 0.02 * (P.world.dist || 30) / 20;
          obj.position.addScaledVector(right, dx * sp).addScaledVector(fwd, dy * sp);
          if (e.altKey) obj.position.y += -dy * sp;
          if (obj.userData.vel) { obj.userData.vel.set(0, 0, 0); obj.userData.sleep = 0; }
          renderProps(obj);
        } else if (dragging) {
          if (P.world.camMode === 'top') {
            P.world.target.x -= dx * 0.05 * (P.world.dist / 30);
            P.world.target.z -= dy * 0.05 * (P.world.dist / 30);
          } else {
            P.world.yaw = (P.world.yaw || 0) - dx * 0.006;
            P.world.pitch = H.clamp((P.world.pitch || .4) - dy * 0.005, -0.2, 1.35);
          }
        }
      });
      addEventListener('pointerup', () => { dragging = false; moving = false; });
      el.addEventListener('wheel', e => {
        if (P.world.camMode === 'game' || P.world.camMode === 'first') return;
        P.world.dist = H.clamp((P.world.dist || 34) * (1 + Math.sign(e.deltaY) * 0.09), 4, 190);
        e.preventDefault();
      }, { passive: false });

      /* bucle de cámara del editor (se añade al final de r.anim) */
      const editorCam = (dt) => {
        if (!P.world.game || P.world.game !== game) return;
        if (outline && outline.userData.follow) {
          const o = outline.userData.follow;
          const b = new T.Box3().setFromObject(o); const s = new T.Vector3(); b.getSize(s); const c = new T.Vector3(); b.getCenter(c);
          outline.position.copy(c); outline.scale.copy(s).multiplyScalar(1.08);
          outline.visible = (Math.sin(performance.now() / 220) > -0.6);
        }
        if (P.world.camMode === 'orbit' || P.world.camMode === 'top') {
          const t = P.world.target || new T.Vector3();
          const d = P.world.dist || 34;
          const yaw = P.world.yaw || 0;
          const pitch = P.world.camMode === 'top' ? 1.25 : (P.world.pitch || .4);
          const desired = new T.Vector3(t.x + Math.sin(yaw) * Math.cos(pitch) * d, t.y + Math.sin(pitch) * d + 1, t.z + Math.cos(yaw) * Math.cos(pitch) * d);
          game.r.camera.position.lerp(desired, Math.min(1, dt * 7));
          game.r.camera.lookAt(t);
        }
        if (P.world.camMode === 'first') {
          const p = game.r.player;
          game.r.camera.position.copy(p.position).add(new T.Vector3(0, p.userData.height * .85, 0));
          game.r.yaw = (P.world.yaw || 0);
        }
        /* fps */
        P.world._ft = (P.world._ft || 0) + dt; P.world._fc = (P.world._fc || 0) + 1;
        if (P.world._ft > 0.5) { P.world.fps = Math.round(P.world._fc / P.world._ft); P.world._ft = 0; P.world._fc = 0; }
      };
      game.r.anim.push(editorCam);
    }

    /* botones de la barra superior del viewport */
    tools.appendChild(P.btn('♻️ Reconstruir', 'xs primary', rebuild));
    tools.appendChild(P.btn('🎮 Probar', 'xs ok', () => { setCam('game'); }));
    tools.appendChild(P.btn('🌐 Órbita', 'xs', () => setCam('orbit')));
    tools.appendChild(P.btn('⬆️ Cenital', 'xs', () => setCam('top')));
    function setCam(m) {
      P.world.camMode = m;
      H.$$('.pill', camModes).forEach(x => x.classList.toggle('on', x.textContent.indexOf({ orbit: 'Órbita', game: 'juego', top: 'Cenital', first: 'persona' }[m]) >= 0));
      applyCamMode();
    }
    let worldDirty = false;
    P.ev.on('rebuild', () => { if (P.current === 'world') rebuild(); else worldDirty = true; });
    P.ev.on('nav', id => { if (id === 'world' && worldDirty) { worldDirty = false; rebuild(); } });

    if (!P.world.built) { P.world.built = true; }
    rebuild();
  };
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["panels.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

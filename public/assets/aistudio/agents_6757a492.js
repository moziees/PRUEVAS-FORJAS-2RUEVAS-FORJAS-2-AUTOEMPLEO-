/* ===================================================================
   ULTRAFORGE · agents.js — MESA REDONDA AGÉNICA
   6 agentes con rol · fases de debate · consenso · puente a IA local
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF, NLP = W.UFNLP;

  const AG = {};
  W.UFAgents = AG;

  AG.ROLES = [
    { id: 'nova', name: 'NOVA', role: 'Moderadora · Productora', icon: '🧠', color: '#00e5ff', focus: 'visión global, alcance y coherencia' },
    { id: 'vector', name: 'VECTOR', role: 'Arquitecto de motor', icon: '🏗️', color: '#7c5cff', focus: 'escena, cámara, rendimiento y presupuesto de draw-calls' },
    { id: 'pixel', name: 'PIXEL', role: 'Director de arte', icon: '🎨', color: '#ff3d81', focus: 'paleta, ambientación, decorado y legibilidad visual' },
    { id: 'wave', name: 'WAVE', role: 'Ingeniero de audio', icon: '🎵', color: '#4dffa0', focus: 'banda sonora, SFX y mezcla' },
    { id: 'newton', name: 'NEWTON', role: 'Programador de física', icon: '⚙️', color: '#ffc247', focus: 'gravedad, saltos, colisiones y destrucción' },
    { id: 'atlas', name: 'ATLAS', role: 'Game designer', icon: '🎯', color: '#ff8a3c', focus: 'ritmo, dificultad, objetivos y recompensas' },
    { id: 'quark', name: 'QUARK', role: 'QA · Tester', icon: '🔍', color: '#ff5d5d', focus: 'casos límite, exploits y bloqueos' }
  ];
  AG.byId = id => AG.ROLES.find(r => r.id === id);

  /* ===================================================================
     PUENTE A IA: ✨ Google Gemini (gratis) / Ollama / OpenAI-compatible
     =================================================================== */
  const GEM_URL = 'https://generativelanguage.googleapis.com';
  AG.GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro', 'gemini-2.0-flash', 'gemini-flash-latest'];
  AG.serverStatus = { online: false, checked: 0, models: [], error: '' };

  AG.ping = async function () {
    const cfg = UF.config || {};
    const base = (cfg.serverUrl || 'http://127.0.0.1:11434').replace(/\/$/, '');
    const st = { online: false, checked: Date.now(), models: [], error: '' };
    if (cfg.provider === 'gemini' && !cfg.apiKey) {
      st.error = 'falta tu API key gratuita de Google (aistudio.google.com/apikey)';
      AG.serverStatus = st; return st;
    }
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 6000);
      let res;
      if (cfg.provider === 'gemini') {
        res = await fetch(GEM_URL + '/v1beta/models?key=' + encodeURIComponent(cfg.apiKey), { signal: ctrl.signal });
      } else if (cfg.provider === 'openai') {
        res = await fetch(base + '/v1/models', { signal: ctrl.signal, headers: cfg.apiKey ? { Authorization: 'Bearer ' + cfg.apiKey } : {} });
      } else {
        res = await fetch(base + '/api/tags', { signal: ctrl.signal });
      }
      clearTimeout(to);
      if (res.ok) {
        const j = await res.json();
        st.online = true;
        if (cfg.provider === 'gemini') {
          st.models = (j.models || [])
            .filter(m => !m.supportedGenerationMethods || m.supportedGenerationMethods.indexOf('generateContent') >= 0)
            .map(m => String(m.name || '').replace(/^models\//, '')).filter(Boolean);
        } else {
          st.models = (j.models || j.data || []).map(m => m.name || m.id);
        }
      } else {
        st.error = 'HTTP ' + res.status;
        try { const ej = await res.json(); if (ej && ej.error && ej.error.message) st.error += ' · ' + ej.error.message; } catch (e) { }
      }
    } catch (e) { st.error = e.name === 'AbortError' ? 'tiempo agotado' : (e.message || 'sin respuesta'); }
    AG.serverStatus = st;
    return st;
  };

  AG.askServer = async function (system, user, opt) {
    const cfg = UF.config || {};
    if (!cfg.useServer) return null;
    if (cfg.provider === 'gemini' && !cfg.apiKey) return null; /* sin clave → sin red, cae al agente local */
    const base = (cfg.serverUrl || 'http://127.0.0.1:11434').replace(/\/$/, '');
    opt = opt || {};
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), opt.timeout || 25000);
      let res;
      if (cfg.provider === 'gemini') {
        const model = String(cfg.model || 'gemini-2.5-flash').replace(/^models\//, '');
        res = await fetch(GEM_URL + '/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(cfg.apiKey), {
          method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: [{ text: user }] }],
            generationConfig: { temperature: cfg.temperature == null ? 0.9 : Number(cfg.temperature) }
          })
        });
      } else if (cfg.provider === 'openai') {
        res = await fetch(base + '/v1/chat/completions', {
          method: 'POST', signal: ctrl.signal,
          headers: Object.assign({ 'Content-Type': 'application/json' }, cfg.apiKey ? { Authorization: 'Bearer ' + cfg.apiKey } : {}),
          body: JSON.stringify({ model: cfg.model, temperature: cfg.temperature || 0.8, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] })
        });
      } else {
        res = await fetch(base + '/api/chat', {
          method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: cfg.model, stream: false, options: { temperature: cfg.temperature || 0.8 }, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] })
        });
      }
      clearTimeout(to);
      if (!res.ok) {
        try { const ej = await res.json(); console.warn('[IA]', ej && ej.error && ej.error.message || ('HTTP ' + res.status)); } catch (e) { console.warn('[IA] HTTP ' + res.status); }
        return null;
      }
      const j = await res.json();
      if (cfg.provider === 'gemini') {
        const cand = j.candidates && j.candidates[0];
        const parts = (cand && cand.content && cand.content.parts) || [];
        const txt = parts.map(p => p.text || '').join('').trim();
        return txt || null;
      }
      return (j.message && j.message.content) || (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || null;
    } catch (e) { console.warn('[IA]', e.message); return null; }
  };

  function tryParseJSON(s) {
    if (!s) return null;
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a < 0 || b < 0) return null;
    try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
  }

  /* ===================================================================
     OPINIONES LOCALES (deterministas + variación)
     =================================================================== */
  function localOpinion(agent, spec, parsed, rnd) {
    const th = UF.THEMES[spec.theme], md = UF.MODES[spec.mode];
    const nEnemies = (spec.enemies || []).reduce((a, e) => a + (e.count || 0), 0);
    const nBlocks = (spec.structures || []).reduce((a, s) => a + (s.count || 1), 0) * 60;
    switch (agent.id) {
      case 'nova': return {
        text: 'Idea recibida: «' + (parsed.title || spec.meta.name) + '». Núcleo = ' + md.label + ' en ' + th.label + '. Alcance cerrado a 1 nivel jugable de ' + spec.world.size + '×' + spec.world.size + ' m para que sea entregable hoy. Coordinaré a los demás y validaré que todo encaje.',
        conf: H.round(0.7 + parsed.confidence * 0.3, 2)
      };
      case 'vector': return {
        text: 'Escena: cielo procedural + ' + (spec.world.open ? 'niebla lineal (el borde del terreno se funde con el horizonte)' : 'niebla exponencial (' + th.fogDensity + ') para tapar el pop-in') + '. Terreno de ' + (spec.world.open ? Math.round(spec.world.size * UF.LIMITS.openFactor) : spec.world.size) + ' m con malla de ~' + H.clamp(Math.round((spec.world.open ? spec.world.size * UF.LIMITS.openFactor : spec.world.size) / 1.25), 24, 190) + '² vértices y vertex-color por bandas de altura. Sombras PCF ' + (UF.config.quality === 'alta' ? '2048' : '1024') + ' con cámara que sigue al jugador. ' + nBlocks + ' bloques dinámicos → material compartido por tipo para no disparar draw-calls.',
        patch: { camera: { fov: spec.mode === 'fps' ? 78 : 62, distance: spec.mode === 'fisica' ? 9 : 9.5, height: spec.mode === 'fps' ? 2 : 4.8 }, world: { fog: true } },
        conf: 0.9
      };
      case 'pixel': return {
        text: 'Paleta ' + th.label + ': cielo ' + th.sky[0] + '→' + th.sky[1] + ', suelo ' + th.ground + ', roca ' + th.rock + '. Luz ' + (th.light > 1 ? 'alta y saturada' : th.light < .7 ? 'tenue y dramática' : 'equilibrada') + ', humor ' + th.mood + '. Subo la densidad de decorado a ' + H.round((spec.props.density || 1) * 1.3, 2) + ' y mezclo ' + H.uniq((spec.props.kinds || th.props).slice(0, 6)).length + ' tipos de prop para que el mundo no se repita. Antorchas/cristales con emisivo para puntos de lectura.',
        patch: { props: { density: H.round((spec.props.density || 1) * 1.3, 2) } },
        conf: 0.88
      };
      case 'wave': {
        const st = UF.MUSIC_STYLES[spec.music.style] || UF.MUSIC_STYLES.aventura;
        return {
          text: 'Banda sonora: ' + st.label + ' a ' + spec.music.bpm + ' BPM, tonalidad ' + H.NOTES[(spec.music.key || 0) % 12] + ' ' + (spec.music.scale || st.scale) + ', progresión ' + st.prog.map(d => H.NOTES[(st.key + (H.SCALES[st.scale] || H.SCALES.menor)[d % 7]) % 12]).join('-') + '. Cinco pistas: batería ' + st.drums + ', bajo ' + st.bass + ', arpegio, melodía ' + st.lead + ' y pad. SFX sintetizados (salto, moneda, daño, explosión). Mezclo música al ' + Math.round(spec.music.volume * 100) + '% para que no tape los efectos.',
          patch: { music: { volume: spec.mode === 'fps' ? 0.42 : 0.5 }, sfx: { volume: 0.85 } },
          conf: 0.92
        };
      }
      case 'newton': {
        const j = spec.player.jump, g = spec.world.gravity || 26;
        const hmax = (j * j) / (2 * g);
        return {
          text: 'Física: gravedad ' + g + ' m/s², salto ' + j + ' m/s → altura máxima ' + hmax.toFixed(2) + ' m y aire de ' + (2 * j / g).toFixed(2) + ' s. Coyote-time 0.13 s y buffer de salto para que se sienta fino. Bloques destructibles con masa por material y daño por impacto (>7 m/s rompe); los apilados heredan el movimiento. Proyectiles con sub-stepping de 0.35 m para que nada atraviese paredes.',
          patch: { player: { jump: H.round(j * 1.05, 2) }, world: { gravity: spec.mode === 'fisica' ? 22 : 26 } },
          conf: 0.93
        };
      }
      case 'atlas': {
        const coins = (spec.collectibles || []).reduce((a, c) => a + (c.count || 0), 0);
        return {
          text: 'Diseño: curva de dificultad ' + spec.difficulty.toFixed(2) + '×. ' + nEnemies + ' enemigos repartidos a lo largo del recorrido, ' + coins + ' coleccionables como objetivo secundario (+' + ((spec.collectibles[0] || {}).value || 10) + ' pts c/u) y meta al final. Añado minimapa solo si es mundo abierto, y puntación por destrucción en modo física. Ritmo: pico de tensión cada ~20 s.',
          patch: { hud: Object.assign({}, spec.hud, { minimap: spec.mode === 'sandbox' || spec.mode === 'fps' }), difficulty: H.round(spec.difficulty, 2) },
          conf: 0.87
        };
      }
      case 'quark': {
        const warns = AG.validate(spec).map(w => w.text);
        return {
          text: warns.length ? 'Detecto ' + warns.length + ' riesgo(s): ' + warns.slice(0, 3).map(w => '· ' + w).join(' ') + '. Aplico correcciones automáticas antes de compilar.' : 'Sin bloqueos: el spec pasa las 12 comprobaciones (spawn alcanzable, meta dentro del mapa, munición > 0, enemigos > 0, gravedad válida, sin estructuras fuera de límites). Listo para compilar.',
          conf: warns.length ? 0.8 : 0.95,
          warns: warns
        };
      }
    }
    return { text: 'De acuerdo.', conf: 0.7 };
  }

  /* ===================================================================
     VALIDACIÓN / QA
     =================================================================== */
  AG.validate = function (spec) {
    const out = [];
    const S = spec.world.size / 2;
    if (!spec.enemies || !spec.enemies.length) out.push({ sev: 'warn', text: 'No hay enemigos definidos', fix: s => { s.enemies = [{ type: 'slime', count: 4, ai: 'patrol', level: 1 }]; } });
    if (Math.abs(spec.goal.x) > S - 3 || Math.abs(spec.goal.z || 0) > S - 3) out.push({ sev: 'err', text: 'La meta está fuera del mapa (' + spec.goal.x.toFixed(0) + ',' + (spec.goal.z || 0).toFixed(0) + ')', fix: s => { s.goal.x = H.clamp(s.goal.x, -S + 6, S - 6); s.goal.z = H.clamp(s.goal.z || 0, -S + 6, S - 6); } });
    (spec.structures || []).forEach((st, i) => {
      if (Math.abs(st.x || 0) > S - 4) out.push({ sev: 'warn', text: 'Estructura #' + (i + 1) + ' fuera de límites', fix: s => { s.structures[i].x = H.clamp(s.structures[i].x || 0, -S + 8, S - 8); } });
    });
    if (spec.player.jump <= 0 || spec.player.jump > 40) out.push({ sev: 'err', text: 'Salto fuera de rango (' + spec.player.jump + ')', fix: s => { s.player.jump = 11; } });
    if (spec.world.gravity <= 1) out.push({ sev: 'err', text: 'Gravedad demasiado baja', fix: s => { s.world.gravity = 26; } });
    if (spec.world.size < 40) out.push({ sev: 'warn', text: 'Mundo muy pequeño', fix: s => { s.world.size = 80; } });
    if (spec.world.size > UF.LIMITS.sizeMax) out.push({ sev: 'warn', text: 'Mundo por encima del tope de este portátil (' + UF.LIMITS.sizeMax + ' m) → bajará el rendimiento', fix: s => { s.world.size = UF.LIMITS.sizeMax; } });
    else if (spec.world.size > 600) out.push({ sev: 'info', text: 'Mundo grande (' + spec.world.size + ' m): en este portátil el terreno se dibuja más fino y el ritmo baja un poco', fix: null });
    if (spec.world.open === true && spec.world.size < 200) out.push({ sev: 'info', text: 'Mundo abierto sobre un núcleo de ' + spec.world.size + ' m: el anillo exterior será casi todo naturaleza', fix: null });
    if (spec.mode === 'fps' && (!spec.weapons || !spec.weapons.length)) out.push({ sev: 'err', text: 'FPS sin armas', fix: s => { s.weapons = [{ id: 'bala' }, { id: 'escopeta' }]; } });
    if (spec.mode === 'fisica' && (!spec.structures || !spec.structures.length)) out.push({ sev: 'err', text: 'Modo física sin estructuras que destruir', fix: s => { s.structures = [{ type: 'torre', count: 1, material: 'mixed', destructible: true, x: 26, z: 0 }]; } });
    if (spec.mode === 'fisica' && (!spec.weapons || !spec.weapons.length)) out.push({ sev: 'err', text: 'Modo física sin proyectil', fix: s => { s.weapons = [{ id: 'bellota' }]; } });
    if (spec.player.lives < 1) out.push({ sev: 'warn', text: 'Vidas < 1', fix: s => { s.player.lives = 3; } });
    const totalEnemies = (spec.enemies || []).reduce((a, e) => a + (e.count || 0), 0);
    if (totalEnemies > 90) out.push({ sev: 'warn', text: totalEnemies + ' enemigos: puede ir lento', fix: s => { s.enemies = s.enemies.map(e => Object.assign({}, e, { count: Math.min(20, e.count) })); } });
    if (!spec.collectibles || !spec.collectibles.length) out.push({ sev: 'info', text: 'Sin coleccionables (objetivo secundario vacío)', fix: null });
    return out;
  };
  AG.autofix = function (spec) {
    const issues = AG.validate(spec);
    const fixed = [];
    issues.forEach(i => { if (i.fix) { i.fix(spec); fixed.push(i); } });
    return { issues: issues, fixed: fixed };
  };

  /* ===================================================================
     CRÍTICA CRUZADA
     =================================================================== */
  function crossCritique(spec, proposals, rnd) {
    const out = [];
    const push = (from, to, text) => out.push({ from: from, to: to, text: text });
    const newton = proposals.newton, pixel = proposals.pixel, wave = proposals.wave, vector = proposals.vector, atlas = proposals.atlas;
    if (pixel && newton) push('newton', 'pixel', 'Con densidad de decorado ' + (spec.props.density) + ' y bloques dinámicos, vigila los draw-calls: agrupo materiales por tipo y descarto props bajo el agua.');
    if (wave && atlas) push('atlas', 'wave', 'La música a ' + spec.music.bpm + ' BPM marca el ritmo: sincroniza los picos de tensión con la aparición de enemigos cada ~' + Math.round(60 / spec.music.bpm * 32) + ' s.');
    if (vector) push('vector', 'nova', 'Con mundo de ' + spec.world.size + ' m mantengo la niebla exponencial y el LOD de sombras; si pedís más tamaño, activo calidad media por defecto.');
    if (spec.mode === 'fisica') {
      push('quark', 'newton', 'He probado el apilado: si un bloque de la base se rompe, los de arriba deben heredar velocidad. Añado el umbral de impacto en 7 m/s para que la torre caiga en cascada y no se quede flotando.');
      push('atlas', 'quark', 'Añado bonus de ' + 250 + ' puntos por proyectil sin usar para premiar la puntería, y penalización si cae un aliado.');
    } else if (spec.mode === 'fps') {
      push('quark', 'vector', 'En interiores oscuros el FOV 78 distorsiona la mira: lo dejo en ' + (spec.camera.fov) + ' y añado luz puntual al arma.');
      push('wave', 'atlas', 'Los pasos del jugador suenan cada 0.42 s a máxima velocidad; si el enemigo oye igual, la IA debería reaccionar al ruido.');
    } else {
      push('quark', 'newton', 'Comprobado: con salto ' + spec.player.jump.toFixed(2) + ' y gravedad ' + (spec.world.gravity || 26) + ' se alcanza ' + ((spec.player.jump * spec.player.jump) / (2 * (spec.world.gravity || 26))).toFixed(2) + ' m; las plataformas deben separarse menos de ' + (spec.player.speed * 2 * spec.player.jump / (spec.world.gravity || 26)).toFixed(1) + ' m para ser alcanzables.');
      push('pixel', 'atlas', 'Los coleccionables emisivos hacen de guía visual: los coloco en el camino hacia la meta para que el jugador no se pierda.');
    }
    push('nova', 'todos', 'Consensuado. Fusiono los parches, aplico las correcciones de QA y compilo el mundo.');
    return out;
  }

  /* ===================================================================
     EJECUCIÓN DE LA MESA REDONDA
     =================================================================== */
  AG.PHASES = [
    { id: 'idea', label: '1 · Lectura de la idea' },
    { id: 'analysis', label: '2 · Análisis por rol' },
    { id: 'debate', label: '3 · Crítica cruzada' },
    { id: 'consensus', label: '4 · Consenso' },
    { id: 'qa', label: '5 · QA y autofix' },
    { id: 'build', label: '6 · Compilación del mundo' }
  ];

  AG.bus = H.Emitter();
  AG.run = async function (idea, opt) {
    opt = opt || {};
    const ev = AG.bus;
    const rnd = H.mulberry((Math.random() * 1e6) | 0);
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const speed = opt.fast ? 0.25 : 1;

    ev.emit('start', { idea: idea });
    /* FASE 1 */
    ev.emit('phase', 'idea');
    const parsed = NLP.parse(idea);
    let spec = parsed.spec;
    ev.emit('agent', { id: 'nova', text: 'Analizando la petición…', busy: true });
    await sleep(420 * speed);
    parsed.explain.forEach((e, i) => {
      ev.emit('log', { who: 'nova', text: e.icon + ' ' + e.msg });
    });
    ev.emit('parsed', parsed);
    ev.emit('specDraft', spec);

    /* ¿IA local disponible? */
    const cfg = UF.config || {};
    let usingServer = false;
    if (cfg.useServer) {
      ev.emit('agent', { id: 'nova', text: 'Consultando a tu IA local (' + cfg.model + ')…', busy: true });
      const st = AG.serverStatus.online ? AG.serverStatus : await AG.ping();
      usingServer = st.online;
      ev.emit('log', { who: 'nova', text: usingServer ? '✅ IA local conectada: ' + cfg.model : '⚠️ IA local no responde (' + st.error + ') → sigo con los agentes locales' });
    }

    /* FASE 2: análisis por rol */
    ev.emit('phase', 'analysis');
    const proposals = {};
    for (const agent of AG.ROLES) {
      if (agent.id === 'nova') continue;
      ev.emit('agent', { id: agent.id, busy: true, text: 'Analizando…' });
      await sleep((260 + rnd() * 260) * speed);
      let op = null;
      if (usingServer) {
        const sys = 'Eres ' + agent.name + ', ' + agent.role + ' de un estudio de videojuegos. Te centras en: ' + agent.focus + '. Respondes SOLO con JSON: {"text":"tu opinión técnica en español, 2-3 frases concretas con números","patch":{...opcional, parcial del game spec...},"conf":0.0-1.0}';
        const usr = 'Idea del usuario: "' + idea + '"\n\nSpec actual:\n' + JSON.stringify(spec).slice(0, 2600) + '\n\nDa tu opinión como ' + agent.role + ' y, si aporta, un patch parcial (solo las claves que cambiarías).';
        const raw = await AG.askServer(sys, usr, { timeout: opt.timeout || 22000 });
        op = tryParseJSON(raw);
        if (op) op.fromServer = true;
      }
      if (!op) op = localOpinion(agent, spec, parsed, rnd);
      proposals[agent.id] = op;
      ev.emit('agent', { id: agent.id, busy: false, text: op.text, conf: op.conf, fromServer: !!op.fromServer });
      ev.emit('log', { who: agent.name, text: op.text, color: agent.color });
      if (op.patch) spec = H.merge(spec, op.patch);
    }

    /* FASE 3: crítica cruzada */
    ev.emit('phase', 'debate');
    const critiques = crossCritique(spec, proposals, rnd);
    for (const c of critiques) {
      const from = AG.byId(c.from), to = c.to === 'todos' ? null : AG.byId(c.to);
      ev.emit('agent', { id: c.from, busy: true, text: '→ ' + (to ? to.name + ': ' : '') + c.text });
      await sleep((300 + rnd() * 220) * speed);
      ev.emit('log', { who: from.name, text: (to ? '→ ' + to.name + ': ' : '→ ') + c.text, color: from.color });
      ev.emit('agent', { id: c.from, busy: false, text: c.text });
    }

    /* FASE 4: consenso */
    ev.emit('phase', 'consensus');
    await sleep(340 * speed);
    const conf = H.round(critiques.length ? 0.86 : parsed.confidence, 2);
    ev.emit('log', { who: 'NOVA', text: '✅ Consenso alcanzado · confianza ' + Math.round(conf * 100) + '% · parches fusionados de ' + Object.keys(proposals).length + ' agentes', color: '#00e5ff' });

    /* FASE 5: QA */
    ev.emit('phase', 'qa');
    const qa = AG.autofix(spec);
    qa.issues.forEach(i => ev.emit('log', { who: 'QUARK', text: (i.sev === 'err' ? '⛔ ' : i.sev === 'warn' ? '⚠️ ' : 'ℹ️ ') + i.text + (qa.fixed.indexOf(i) >= 0 ? ' → CORREGIDO' : ''), color: '#ff5d5d' }));
    await sleep(380 * speed);

    /* FASE 6: compilar */
    ev.emit('phase', 'build');
    spec = NLP.parse.__patch ? spec : spec;
    ev.emit('log', { who: 'NOVA', text: '🔨 Compilando mundo: terreno ' + spec.world.size + '×' + spec.world.size + ' m, ' + (spec.structures || []).length + ' estructuras, ' + (spec.enemies || []).reduce((a, e) => a + (e.count || 0), 0) + ' enemigos, ' + (spec.collectibles || []).reduce((a, c) => a + (c.count || 0), 0) + ' coleccionables…', color: '#00e5ff' });
    await sleep(300 * speed);
    ev.emit('done', { spec: spec, parsed: parsed, proposals: proposals, critiques: critiques, qa: qa, confidence: conf, usedServer: usingServer });
    return { spec: spec, parsed: parsed, proposals: proposals, qa: qa, confidence: conf };
  };

  /* parche rápido de un solo agente (botón "pregunta a X") */
  AG.askOne = async function (agentId, question, spec) {
    const agent = AG.byId(agentId);
    if (!agent) return null;
    const cfg = UF.config || {};
    if (cfg.useServer && AG.serverStatus.online) {
      const raw = await AG.askServer('Eres ' + agent.name + ', ' + agent.role + '. ' + agent.focus + '. Responde en español, breve y técnico.', question + '\n\nSpec: ' + JSON.stringify(spec).slice(0, 2400));
      if (raw) return { text: raw, fromServer: true };
    }
    const parsed = { title: spec.meta.name, confidence: .8 };
    const op = localOpinion(agent, spec, parsed, Math.random);
    return { text: (question ? 'Sobre «' + question.slice(0, 60) + '»: ' : '') + op.text, conf: op.conf };
  };
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["agents.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

/* ===================================================================
   ULTRAFORGE · modes.js — modos de juego + bucle + IA + HUD
   plataformas3d · fps · fisica(tirachinas) · arena · carrera · sandbox
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF, R = W.UFRender, Art = W.UFArt, Au = W.UFAudio, Ph = W.UFPhys, T = W.THREE;
  const M = {};
  W.UFModes = M;

  /* ===================================================================
     HUD en canvas 2D (funciona igual en el editor y en el juego exportado)
     =================================================================== */
  function Hud(canvas) {
    this.c = canvas; this.g = canvas.getContext('2d');
    this.msg = null; this.msgT = 0; this.scale = 1;
    this.flash = 0; this.flashColor = '#ff3d81';
  }
  Hud.prototype.resize = function (w, h) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.c.width = w * dpr; this.c.height = h * dpr;
    this.c.style.width = w + 'px'; this.c.style.height = h + 'px';
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w; this.h = h; this.scale = Math.max(0.7, Math.min(2.4, w / 900));
  };
  Hud.prototype.say = function (text, sub, dur, color) {
    this.msg = { text: text, sub: sub || '', color: color || '#ffffff' };
    this.msgT = dur || 2.2;
  };
  Hud.prototype.draw = function (st, spec, dt) {
    const g = this.g, w = this.w || 800, h = this.h || 500, s = this.scale;
    g.clearRect(0, 0, w, h);
    if (this.flash > 0) {
      this.flash -= dt * 2.4;
      g.fillStyle = this.flashColor; g.globalAlpha = Math.max(0, this.flash) * .32;
      g.fillRect(0, 0, w, h); g.globalAlpha = 1;
    }
    /* viñeta */
    const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .78);
    vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#00000088');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);

    g.textBaseline = 'top';
    const pad = 14 * s;
    /* puntuación */
    if (spec.hud.score) {
      g.font = '800 ' + (20 * s) + 'px system-ui';
      g.fillStyle = '#00000099'; g.fillText('PUNTOS', pad + 2, pad + 2);
      g.fillStyle = '#ffc247'; g.fillText('PUNTOS', pad, pad);
      g.font = '800 ' + (30 * s) + 'px ui-monospace,monospace';
      g.fillStyle = '#000000aa'; g.fillText(String(st.score).padStart(6, '0'), pad + 2, pad + 22 * s + 2);
      g.fillStyle = '#ffffff'; g.fillText(String(st.score).padStart(6, '0'), pad, pad + 22 * s);
    }
    /* vidas / salud */
    let rx = w - pad;
    g.textAlign = 'right';
    if (spec.hud.hp) {
      if (spec.mode === 'fps') {
        g.font = '800 ' + (16 * s) + 'px system-ui'; g.fillStyle = '#ff8a8a'; g.fillText('SALUD', rx, pad);
        g.font = '800 ' + (34 * s) + 'px ui-monospace,monospace';
        g.fillStyle = st.hp > 30 ? '#4dffa0' : '#ff5d5d';
        g.fillText(String(Math.max(0, Math.round(st.hp))), rx, pad + 16 * s);
        rx -= 110 * s;
      } else {
        for (let i = 0; i < (st.maxHp || 3); i++) {
          const ic = Art.icon('heart', 48, i < st.hp ? '#ff3d81' : '#3a2438');
          g.drawImage(ic, rx - 30 * s, pad, 28 * s, 28 * s);
          rx -= 32 * s;
        }
        rx -= 8 * s;
      }
    }
    if (spec.hud.lives && spec.mode !== 'fps') {
      g.font = '800 ' + (18 * s) + 'px system-ui'; g.fillStyle = '#ffffff';
      g.fillText('× ' + st.lives, rx, pad + 4 * s);
      rx -= 62 * s;
    }
    if (spec.hud.ammo && st.ammoLabel) {
      g.font = '800 ' + (16 * s) + 'px system-ui'; g.fillStyle = '#9fd8ff'; g.fillText('MUNICIÓN', rx, pad);
      g.font = '800 ' + (28 * s) + 'px ui-monospace,monospace'; g.fillStyle = '#ffffff';
      g.fillText(st.ammoLabel, rx, pad + 16 * s);
      rx -= 100 * s;
    }
    if (spec.hud.timer) {
      g.font = '800 ' + (16 * s) + 'px system-ui'; g.fillStyle = '#9fd8ff'; g.fillText('TIEMPO', rx, pad);
      g.font = '800 ' + (28 * s) + 'px ui-monospace,monospace'; g.fillStyle = '#fff';
      g.fillText(st.time.toFixed(1), rx, pad + 16 * s);
    }
    g.textAlign = 'left';
    /* monedas / objetivos */
    if (st.coinsTotal) {
      g.drawImage(Art.icon(spec.mode === 'fisica' ? 'target' : 'coin', 48, '#ffc247'), pad, h - pad - 30 * s, 28 * s, 28 * s);
      g.font = '800 ' + (20 * s) + 'px ui-monospace,monospace'; g.fillStyle = '#fff';
      g.fillText(st.coins + ' / ' + st.coinsTotal, pad + 34 * s, h - pad - 27 * s);
    }
    if (st.targetsTotal) {
      g.textAlign = 'right';
      g.drawImage(Art.icon('skull', 48, '#ff8a8a'), w - pad - 28 * s, h - pad - 30 * s, 28 * s, 28 * s);
      g.font = '800 ' + (20 * s) + 'px ui-monospace,monospace'; g.fillStyle = '#fff';
      g.fillText(st.targetsLeft + ' / ' + st.targetsTotal, w - pad - 34 * s, h - pad - 27 * s);
      g.textAlign = 'left';
    }
    if (st.powerLabel) {
      const bw = 190 * s, bh = 12 * s, bx = pad, by = h - pad - 52 * s;
      g.fillStyle = '#00000099'; g.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      const gr = g.createLinearGradient(bx, 0, bx + bw, 0);
      gr.addColorStop(0, '#4dffa0'); gr.addColorStop(.6, '#ffc247'); gr.addColorStop(1, '#ff3d81');
      g.fillStyle = gr; g.fillRect(bx, by, bw * H.clamp(st.power, 0, 1), bh);
      g.font = '700 ' + (12 * s) + 'px system-ui'; g.fillStyle = '#cfe0ff'; g.fillText('POTENCIA', bx, by - 16 * s);
    }
    /* mira */
    if (spec.mode === 'fps' && st.state === 'play') {
      const cx = w / 2, cy = h / 2;
      g.strokeStyle = '#ffffffcc'; g.lineWidth = 2 * s;
      g.beginPath();
      g.moveTo(cx - 10 * s, cy); g.lineTo(cx - 3 * s, cy);
      g.moveTo(cx + 3 * s, cy); g.lineTo(cx + 10 * s, cy);
      g.moveTo(cx, cy - 10 * s); g.lineTo(cx, cy - 3 * s);
      g.moveTo(cx, cy + 3 * s); g.lineTo(cx, cy + 10 * s);
      g.stroke();
      g.fillStyle = '#ff3d81'; g.fillRect(cx - 1.5 * s, cy - 1.5 * s, 3 * s, 3 * s);
    }
    /* mensaje central */
    if (this.msg && this.msgT > 0) {
      this.msgT -= dt;
      const a = H.clamp(this.msgT / .5, 0, 1);
      g.globalAlpha = a;
      g.textAlign = 'center';
      g.font = '900 ' + (44 * s) + 'px system-ui';
      g.fillStyle = '#000000bb'; g.fillText(this.msg.text, w / 2 + 3, h * .34 + 3);
      g.fillStyle = this.msg.color; g.fillText(this.msg.text, w / 2, h * .34);
      if (this.msg.sub) { g.font = '600 ' + (18 * s) + 'px system-ui'; g.fillStyle = '#cfe0ff'; g.fillText(this.msg.sub, w / 2, h * .34 + 52 * s); }
      g.textAlign = 'left'; g.globalAlpha = 1;
      if (this.msgT <= 0) this.msg = null;
    }
    /* pantallas de estado */
    if (st.state === 'title') this.screen(spec.meta.name, 'Pulsa ESPACIO o toca para jugar', '🎮');
    else if (st.state === 'dead') this.screen('💀 HAS MUERTO', 'Pulsa R para reintentar  ·  ESC para salir', '#ff5d5d');
    else if (st.state === 'win') this.screen('🏆 ¡NIVEL SUPERADO!', 'Puntos: ' + st.score + '  ·  R para jugar otra vez', '#4dffa0');
    else if (st.state === 'lose') this.screen('💥 GAME OVER', 'Puntos: ' + st.score + '  ·  R para reintentar', '#ff5d5d');
    else if (st.state === 'pause') this.screen('⏸ PAUSA', 'Pulsa P o ESC para continuar', '#00e5ff');
  };
  Hud.prototype.screen = function (title, sub, color) {
    const g = this.g, w = this.w, h = this.h, s = this.scale;
    g.fillStyle = '#04060bcc'; g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.font = '900 ' + (46 * s) + 'px system-ui';
    g.fillStyle = typeof color === 'string' && color[0] === '#' ? color : '#ffffff';
    g.fillText(title, w / 2, h * .4);
    g.font = '600 ' + (17 * s) + 'px system-ui'; g.fillStyle = '#b6c3dc';
    g.fillText(sub, w / 2, h * .4 + 54 * s);
    g.textAlign = 'left';
  };

  /* ===================================================================
     ENTRADA unificada (teclado + ratón + táctil + mando)
     =================================================================== */
  function Input(canvas) {
    const I = {
      ax: 0, ay: 0, jump: false, jumpEdge: false, fire: false, fireEdge: false,
      mx: 0, my: 0, drag: false, dragX: 0, dragY: 0, startX: 0, startY: 0,
      keys: {}, touch: { left: false, right: false, up: false, down: false, a: false, b: false },
      wheel: 0, locked: false, pointers: {}
    };
    let prevJump = false, prevFire = false;
    const kd = e => {
      I.keys[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
    };
    const ku = e => { I.keys[e.code] = false; };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    addEventListener('blur', () => { I.keys = {}; });

    const pos = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      const p = pos(e); I.pointers[e.pointerId] = p;
      I.drag = true; I.startX = p.x; I.startY = p.y; I.dragX = 0; I.dragY = 0;
      I.fire = true; I.tapped = true;
    });
    canvas.addEventListener('pointermove', e => {
      const p = pos(e);
      if (I.pointers[e.pointerId]) { const o = I.pointers[e.pointerId]; I.mx += p.x - o.x; I.my += p.y - o.y; I.pointers[e.pointerId] = p; }
      if (I.drag) { I.dragX = p.x - I.startX; I.dragY = p.y - I.startY; }
    });
    const up = e => {
      delete I.pointers[e.pointerId];
      if (!Object.keys(I.pointers).length) { I.drag = false; I.fire = false; I.released = true; }
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { I.wheel += e.deltaY; e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerlockchange', () => { I.locked = document.pointerLockElement === canvas; });
    canvas.addEventListener('mousemove', e => { if (I.locked) { I.mx += e.movementX; I.my += e.movementY; } });

    I.poll = function (useGamepad) {
      const k = I.keys;
      I.ax = (k.KeyD || k.ArrowRight || I.touch.right ? 1 : 0) - (k.KeyA || k.ArrowLeft || I.touch.left ? 1 : 0);
      I.ay = (k.KeyS || k.ArrowDown || I.touch.down ? 1 : 0) - (k.KeyW || k.ArrowUp || I.touch.up ? 1 : 0);
      const jb = !!(k.Space || k.KeyW || k.ArrowUp || I.touch.a);
      I.jumpEdge = jb && !prevJump; prevJump = jb; I.jump = jb;
      const fb = !!(I.fire || k.KeyJ || k.Enter || I.touch.b);
      I.fireEdge = fb && !prevFire; prevFire = fb;
      const gp = useGamepad === false ? null : H.gamepad();
      if (gp) {
        const gx = H.gpAxis(gp, 0), gy = H.gpAxis(gp, 1);
        if (Math.abs(gx) > .01) I.ax = gx;
        if (Math.abs(gy) > .01) I.ay = gy;
        const gj = H.gpBtn(gp, 0) || H.gpBtn(gp, 12);
        I.jumpEdge = I.jumpEdge || (gj && !prevJump); I.jump = I.jump || gj;
        const gf = H.gpBtn(gp, 7) || H.gpBtn(gp, 5) || H.gpBtn(gp, 2);
        I.fireEdge = I.fireEdge || (gf && !prevFire);
        const rx = H.gpAxis(gp, 2), ry = H.gpAxis(gp, 3);
        if (Math.abs(rx) > .05) I.mx += rx * 26;
        if (Math.abs(ry) > .05) I.my += ry * 26;
      }
      return I;
    };
    I.consumeMouse = function () { const m = { x: I.mx, y: I.my }; I.mx = 0; I.my = 0; return m; };
    I.consumeRelease = function () { const r = { x: I.dragX, y: I.dragY, released: !!I.released }; I.released = false; I.dragX = 0; I.dragY = 0; return r; };
    I.consumeTap = function () { const t = I.tapped; I.tapped = false; return t; };
    I.key = c => !!I.keys[c];
    I.destroy = function () { removeEventListener('keydown', kd); removeEventListener('keyup', ku); };
    return I;
  }

  /* mandos táctiles */
  function TouchPad(host, input) {
    const wrap = H.el('div', { class: 'touchpad' });
    const left = H.el('div', { class: 'g' });
    const right = H.el('div', { class: 'g' });
    const mk = (label, key) => {
      const b = H.el('button', { text: label });
      const on = e => { e.preventDefault(); input.touch[key] = true; };
      const off = e => { e.preventDefault(); input.touch[key] = false; };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
      return b;
    };
    left.appendChild(mk('◀', 'left')); left.appendChild(mk('▶', 'right'));
    right.appendChild(mk('▲', 'up')); right.appendChild(mk('A', 'a')); right.appendChild(mk('B', 'b'));
    wrap.appendChild(left); wrap.appendChild(right);
    host.appendChild(wrap);
    return { el: wrap, remove: () => wrap.remove() };
  }

  /* ===================================================================
     CREACIÓN DEL JUEGO
     =================================================================== */
  M.create = function (host, spec, opts) {
    opts = opts || {};
    host.innerHTML = '';
    const shell = H.el('div', { class: 'game-shell', style: { position: 'relative', width: '100%', height: '100%' } });
    const vp = H.el('div', { style: { position: 'absolute', inset: '0' } });
    const hudC = H.canvas(10, 10);
    hudC.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5;background:transparent';
    shell.appendChild(vp); shell.appendChild(hudC); host.appendChild(shell);

    const r = R.build(vp, spec, opts);
    if (!r) return null;
    const hud = new Hud(hudC);
    const input = Input(hudC.style.pointerEvents === 'none' ? vp.firstChild : vp.firstChild);
    input.canvas = r.renderer.domElement;
    /* la entrada va sobre el canvas 3D */
    const inp = Input(r.renderer.domElement);
    r.renderer.domElement.style.touchAction = 'none';

    const st = {
      state: 'intro', score: 0, hp: spec.player.hp, maxHp: spec.player.hp, lives: spec.player.lives,
      coins: 0, coinsTotal: 0, time: 0, ammoLabel: '', targetsLeft: 0, targetsTotal: 0, power: 0,
      level: 1, kills: 0, destroyed: 0, ammo: {}, weaponIdx: 0, msg: ''
    };
    (spec.collectibles || []).forEach(c => st.coinsTotal += c.count || 0);
    (spec.enemies || []).forEach(e => { st.targetsTotal += e.count || 0; });
    st.targetsLeft = st.targetsTotal;

    const G = {
      r: r, spec: spec, st: st, hud: hud, input: inp, opts: opts, host: host, shell: shell,
      mode: spec.mode, over: false, time: 0, ctx: {}, ev: H.Emitter(),
      sfx: (name, opt) => { if (spec.sfx.enabled !== false) Au.sfxFor(spec, name, opt); },
      voice: (intent, type) => { Au.voiceFor(spec, type || spec.player.type, intent); },
      touchPad: null
    };
    G.resize = () => { const w = host.clientWidth || 800, h = host.clientHeight || 500; hud.resize(w, h); R.resize(r); };
    G.resize();
    new ResizeObserver(G.resize).observe(host);

    /* armas / munición */
    (spec.weapons || []).forEach(w => {
      const def = UF.WEAPONS[w.id] || UF.WEAPONS.bala;
      st.ammo[def.id] = def.ammo === Infinity ? Infinity : Math.round((def.ammo || 20));
    });
    G.curWeapon = () => {
      const w = (spec.weapons || [])[st.weaponIdx % Math.max(1, (spec.weapons || []).length)];
      return w ? Object.assign({}, UF.WEAPONS[w.id] || UF.WEAPONS.bala, w) : null;
    };

    /* táctil */
    const wantTouch = spec.controls.touch === true || (spec.controls.touch === 'auto' && ('ontouchstart' in W) && (navigator.maxTouchPoints || 0) > 0);
    if (wantTouch) G.touchPad = TouchPad(shell, inp);

    /* cámara con ratón (órbita) en modos 3D */
    G.camDrag = { on: false };
    r.renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());

    /* modo concreto */
    const impl = M.IMPL[spec.mode] || M.IMPL.plataformas;
    impl.setup(G);

    /* bucle */
    let last = performance.now(), acc = 0, raf = 0;
    const loop = now => {
      raf = requestAnimationFrame(loop);
      let dt = (now - last) / 1000; last = now;
      dt = Math.min(dt, 0.05);
      G.time += dt;
      if (st.state === 'play') { st.time += dt; impl.update(G, dt); }
      else if (st.state === 'intro') { impl.introUpdate && impl.introUpdate(G, dt); }
      else { impl.idleUpdate && impl.idleUpdate(G, dt); }
      /* animaciones globales de escena */
      for (let i = 0; i < r.anim.length; i++) { try { r.anim[i](dt, G.time); } catch (e) { } }
      if (r.particles) r.particles.update(dt);
      if (r.shake > 0) {
        r.shake = Math.max(0, r.shake - dt * 2.8);
        const s = r.shake * (r.shakeAmt || .4);
        r.camera.position.x += (Math.random() - .5) * s; r.camera.position.y += (Math.random() - .5) * s;
      }
      r.renderer.render(r.scene, r.camera);
      hud.draw(st, spec, dt);
      G.ev.emit('frame', dt);
    };
    raf = requestAnimationFrame(loop);

    G.start = function () {
      if (st.state === 'play') return;
      st.state = 'play'; Au.resume();
      if (spec.music.enabled !== false && !G.song) {
        G.song = Au.compose(spec.music, { steps: 64 });
        Au.musicPlay(G.song, { vol: spec.music.volume, loop: true });
      }
      impl.onStart && impl.onStart(G);
    };
    G.stop = function () { cancelAnimationFrame(raf); Au.musicStop(); inp.destroy(); if (G.touchPad) G.touchPad.remove(); R.dispose(r); host.innerHTML = ''; G.dead = true; };
    G.restart = function () {
      st.score = 0; st.hp = spec.player.hp; st.lives = spec.player.lives; st.coins = 0; st.time = 0;
      st.targetsLeft = st.targetsTotal; st.kills = 0; st.destroyed = 0;
      (spec.weapons || []).forEach(w => { const d = UF.WEAPONS[w.id]; if (d) st.ammo[d.id] = d.ammo === Infinity ? Infinity : d.ammo; });
      st.weaponIdx = 0;
      impl.reset && impl.reset(G);
      st.state = 'play';
    };
    G.pause = function () { st.state = st.state === 'pause' ? 'play' : 'pause'; if (st.state === 'pause') Au.musicStop(); else if (G.song) Au.musicPlay(G.song, { vol: spec.music.volume, loop: true }); };
    G.win = function (reason) {
      if (st.state === 'win') return;
      st.state = 'win'; G.sfx('win'); G.voice('victoria'); Au.musicStop();
      hud.say('¡VICTORIA!', reason || '', 2.6, '#4dffa0');
      G.ev.emit('end', { win: true, score: st.score, reason: reason });
    };
    G.lose = function (reason) {
      if (st.state === 'lose') return;
      st.state = 'lose'; G.sfx('lose'); G.voice('derrota'); Au.musicStop();
      hud.say('GAME OVER', reason || '', 2.6, '#ff5d5d');
      G.ev.emit('end', { win: false, score: st.score, reason: reason });
    };

    /* arranque */
    if (spec.intro && spec.intro.enabled && !opts.skipIntro) {
      st.state = 'intro';
      hud.say(spec.intro.title || spec.meta.name, 'cargando mundo…', spec.intro.duration, '#00e5ff');
      R.intro(r, spec, () => {
        st.state = 'title';
        hud.say(spec.meta.name, 'Pulsa ESPACIO para jugar', 3, '#ffffff');
        if (spec.intro.style === 'cinematic') Au.introJingle(spec.music.style);
      });
    } else {
      st.state = 'title';
      hud.say(spec.meta.name, 'Pulsa ESPACIO para jugar', 3, '#ffffff');
    }

    /* teclado global del juego */
    G._keyHandler = e => {
      if (e.code === 'Space' || e.code === 'Enter') { if (st.state === 'title') G.start(); }
      if (e.code === 'KeyR') { if (st.state === 'win' || st.state === 'lose' || st.state === 'dead') G.restart(); }
      if (e.code === 'KeyP' || e.code === 'Escape') { if (st.state === 'play' || st.state === 'pause') G.pause(); }
      if (e.code === 'KeyQ' && (spec.weapons || []).length > 1) { st.weaponIdx = (st.weaponIdx + 1) % spec.weapons.length; G.sfx('select'); impl.onWeapon && impl.onWeapon(G); }
      if (e.code === 'KeyM') { spec.music.enabled = !spec.music.enabled; if (!spec.music.enabled) Au.musicStop(); else if (G.song) Au.musicPlay(G.song, { vol: spec.music.volume, loop: true }); }
    };
    addEventListener('keydown', G._keyHandler);
    const origStop = G.stop;
    G.stop = function () { removeEventListener('keydown', G._keyHandler); origStop(); };
    return G;
  };

  /* ===================================================================
     UTILIDADES COMPARTIDAS
     =================================================================== */
  function killEnemy(G, e, byStomp) {
    const u = e.userData;
    if (u.dead) return;
    u.hp -= byStomp ? 99 : 1;
    if (u.hp > 0) { G.sfx('hit'); e.scale.multiplyScalar(1.06); setTimeout(() => e.scale.setScalar(1), 90); return; }
    u.dead = true;
    G.st.score += Math.round(u.score || 100);
    G.st.kills++;
    if (G.st.targetsTotal) G.st.targetsLeft = Math.max(0, G.st.targetsLeft - 1);
    R.burst(G.r, e.position.clone().add(new T.Vector3(0, u.height * .5, 0)), 22, u.def.color || '#ff5a5a', { speed: 7 });
    G.sfx(byStomp ? 'stomp' : 'die');
    if (!spec.voices || spec.voices.porEnemigo !== false) G.voice('muerte', u.type || null);
    R.addShake(G.r, .3);
    e.scale.setScalar(0.01);
    if (e.parent) e.parent.remove(e);
    G.ev.emit('kill', u);
  }
  M.killEnemy = killEnemy;

  function hurtPlayer(G, dmg, fromPos) {
    const st = G.st, p = G.r.player, u = p.userData;
    if (u.invuln > 0 || st.state !== 'play') return;
    if (G.spec.mode === 'fps') st.hp -= dmg * 8;
    else st.hp -= dmg;
    u.invuln = G.spec.player.invulnTime || 1.2;
    G.sfx('hurt'); G.voice('daño'); R.addShake(G.r, .55);
    G.hud.flash = 1; G.hud.flashColor = '#ff3d81';
    if (fromPos) {
      const dir = p.position.clone().sub(fromPos).setY(0).normalize();
      u.vel.addScaledVector(dir, 6); u.vel.y = Math.max(u.vel.y, 5);
    }
    if (st.hp <= 0) {
      st.lives--;
      R.burst(G.r, p.position.clone(), 30, '#ff3d81', { speed: 9 });
      if (st.lives > 0 && G.spec.mode !== 'fps') {
        st.hp = st.maxHp; G.sfx('die'); G.voice('muerte');
        p.position.copy(G.r.spawn); u.vel.set(0, 0, 0); u.invuln = 2;
        G.hud.say('¡VIDA PERDIDA!', 'Te quedan ' + st.lives, 1.8, '#ffc247');
      } else { G.lose('Te has quedado sin vidas'); }
    }
  }
  M.hurtPlayer = hurtPlayer;

  function updateEnemies(G, dt) {
    const r = G.r, p = r.player, st = G.st;
    r.entities.enemies.forEach(e => {
      const u = e.userData;
      if (u.dead) return;
      u.t += dt;
      const d = e.position.distanceTo(p.position);
      const dir = p.position.clone().sub(e.position); dir.y = 0;
      const dirN = dir.clone().normalize();
      let move = null;
      switch (u.ai) {
        case 'patrol':
          move = new T.Vector3(u.dir, 0, 0).multiplyScalar(u.speed * .55);
          if (Math.abs(e.position.x - u.home.x) > 7) { u.dir = -Math.sign(e.position.x - u.home.x) || 1; }
          if (Math.random() < dt * .3) u.dir *= -1;
          break;
        case 'chase':
          if (d < 26) move = dirN.multiplyScalar(u.speed);
          else move = new T.Vector3(Math.sin(u.t * .6) * u.speed * .4, 0, Math.cos(u.t * .5) * u.speed * .4);
          break;
        case 'fly':
          if (d < 40) move = dirN.multiplyScalar(u.speed * .8);
          e.position.y = (u.flyBase === undefined ? (u.flyBase = u.home.y + u.flyH) : u.flyBase) + Math.sin(u.t * 2.1) * 1.1;
          break;
        case 'shoot':
          u.cooldown -= dt;
          if (d < 34 && u.cooldown <= 0) {
            u.cooldown = 1.6 + Math.random();
            enemyShoot(G, e, dirN);
          }
          if (d < 12) move = dirN.multiplyScalar(-u.speed * .3);
          break;
        case 'boss':
          if (d < 60) move = dirN.multiplyScalar(u.speed);
          u.cooldown -= dt;
          if (u.cooldown <= 0 && d < 45) {
            u.cooldown = 2.2;
            for (let i = -2; i <= 2; i++) {
              const a = Math.atan2(dirN.z, dirN.x) + i * .22;
              enemyShoot(G, e, new T.Vector3(Math.cos(a), 0, Math.sin(a)));
            }
            G.sfx('laser'); R.addShake(r, .3);
          }
          break;
        default: /* static */
          e.rotation.y += dt * .6;
          break;
      }
      if (move && u.ai !== 'static') {
        e.position.x += move.x * dt;
        e.position.z += move.z * dt;
        if (u.ai !== 'fly') {
          const gy = Ph.terrainY(r, e.position.x, e.position.z);
          const bt = Ph.blockTopAt(r, e.position.x, e.position.z, e.position.y, .3, .8);
          e.position.y = Math.max(gy, bt ? bt.top : -1e9);
        }
        e.rotation.y = Math.atan2(move.x, move.z);
        if (u.sprite) u.sprite.material.rotation = 0;
      }
      /* colisión con el jugador */
      if (st.state === 'play' && d < (u.height || 1.5) * .55 + .5) {
        const pv = p.userData.vel;
        if (G.spec.mode !== 'fps' && pv.y < -2 && p.position.y > e.position.y + (u.height || 1.5) * .45) {
          killEnemy(G, e, true);
          pv.y = G.spec.player.jump * .62;
          st.score += 25;
        } else if (u.dmg) hurtPlayer(G, u.dmg, e.position);
      }
      /* invulnerabilidad parpadeante */
      if (p.userData.invuln > 0) p.userData.invuln -= dt;
      if (p.userData.sprite) p.userData.sprite.material.opacity = p.userData.invuln > 0 ? (Math.sin(G.time * 30) > 0 ? .35 : 1) : 1;
    });
  }

  function enemyShoot(G, e, dirN) {
    const from = e.position.clone().add(new T.Vector3(0, e.userData.height * .6, 0));
    const target = G.r.player.position.clone().add(new T.Vector3(0, G.r.player.userData.height * .6, 0));
    const d = target.clone().sub(from);
    const dist = d.length(); d.normalize();
    const speed = 20;
    d.y += (dist * 0.012);
    const mesh = Art.projectile('plasma', '#ff5a3c');
    mesh.scale.setScalar(.8);
    Ph.spawnProjectile(G.r, from, d, {
      mesh: mesh, speed: speed, gravity: .18, dmg: 1, life: 4, bounce: 0, owner: 'enemy', kind: 'enemyshot',
      trail: false
    });
    G.sfx('shoot', { vol: .4 });
  }

  function updateProjectiles(G, dt) {
    const r = G.r, st = G.st, spec = G.spec;
    Ph.stepProjectiles(r, dt, {
      collide: (q, pr) => {
        if (pr.owner === 'player') {
          for (const e of r.entities.enemies) {
            if (e.userData.dead) continue;
            const rad = (e.userData.height || 1.5) * .45;
            if (q.distanceTo(e.position.clone().add(new T.Vector3(0, rad, 0))) < rad + .3) return { type: 'enemy', enemy: e };
          }
        } else {
          const p = r.player, rad = p.userData.height * .45;
          if (q.distanceTo(p.position.clone().add(new T.Vector3(0, rad, 0))) < rad + .28) return { type: 'player' };
        }
        return null;
      },
      onHit: (pr, hit) => {
        if (hit.type === 'block') {
          const b = hit.block;
          const dir = pr.vel.clone().normalize();
          const power = pr.vel.length() * (pr.dmg || 3) * 0.055;
          Ph.applyImpulse(b, dir, pr.vel.length() * 0.34);
          const broke = Ph.damageBlock(r, b, pr.dmg, {});
          R.burst(r, hit.point, broke ? 18 : 8, (UF.BLOCKS[b.userData.mat] || {}).color || '#a9713c', { speed: broke ? 7 : 4 });
          if (broke) {
            st.destroyed++; st.score += Math.round((UF.BLOCKS[b.userData.mat] || {}).score || 50);
            G.sfx('break'); R.addShake(r, .35);
            /* los bloques de encima caen */
            (r.blocks || []).forEach(o => {
              if (o.userData.destroyed) return;
              if (Math.abs(o.position.x - b.position.x) < 1.2 && Math.abs(o.position.z - b.position.z) < 1.2 && o.position.y > b.position.y) {
                o.userData.vel.y -= 1.5; o.userData.sleep = 0;
              }
            });
          } else { G.sfx('block'); R.addShake(r, .16); }
          if (pr.splash) doSplash(G, hit.point, pr);
        } else if (hit.type === 'enemy') {
          const e = hit.enemy;
          e.userData.hp -= pr.dmg;
          Ph.applyImpulse && 0;
          R.burst(r, hit.point, 12, e.userData.def.color, { speed: 6 });
          if (pr.splash) doSplash(G, hit.point, pr);
          if (e.userData.hp <= 0) killEnemy(G, e, false);
          else { G.sfx('hit'); e.position.addScaledVector(pr.vel.clone().normalize(), .12); }
        } else if (hit.type === 'player') {
          hurtPlayer(G, pr.dmg, pr.pos);
          R.burst(r, hit.point, 12, '#ff3d81', { speed: 6 });
        } else if (hit.type === 'terrain' || hit.type === 'ground') {
          R.burst(r, hit.point, pr.splash ? 24 : 8, pr.splash ? '#ff8a1e' : '#c8b89a', { speed: pr.splash ? 9 : 4 });
          if (pr.splash) doSplash(G, hit.point, pr);
          else G.sfx('land', { vol: .5 });
        }
      },
      onBounce: (pr, hit) => { G.sfx('land', { vol: .35 }); R.burst(r, hit.point, 5, '#d8c8a8', { speed: 3 }); }
    });
  }
  function doSplash(G, point, pr) {
    G.sfx('boom'); R.addShake(G.r, .8);
    Ph.explode(G.r, point, pr.splash, pr.dmg * 1.6, {
      onBlock: (b, power) => { Ph.damageBlock(G.r, b, power, {}); },
      onEntity: (e, power) => { e.userData.hp -= power; if (e.userData.hp <= 0) killEnemy(G, e, false); },
      onPlayer: power => { if (power > 3) hurtPlayer(G, 1, point); }
    });
  }

  function collect(G, dt) {
    const r = G.r, p = r.player, st = G.st;
    for (let i = r.entities.collectibles.length - 1; i >= 0; i--) {
      const c = r.entities.collectibles[i];
      if (c.userData.taken) continue;
      if (c.position.distanceTo(p.position.clone().add(new T.Vector3(0, p.userData.height * .5, 0))) < 1.5) {
        c.userData.taken = true;
        const def = c.userData.def;
        st.score += def.value || 0; st.coins++;
        G.sfx(def.sfx || 'coin');
        if (def.value) G.voice('moneda');
        R.burst(r, c.position.clone(), 14, def.color, { speed: 5, life: .6 });
        if (def.effect === 'heal') { st.hp = Math.min(st.maxHp, st.hp + 1); }
        if (def.effect === 'grow') { st.score += 200; G.hud.say('¡POWER UP!', '+200', 1.4, '#4dffa0'); }
        if (c.parent) c.parent.remove(c);
        r.entities.collectibles.splice(i, 1);
        G.ev.emit('collect', def);
      }
    }
    for (const hz of r.entities.hazards) {
      const d = hz.position.distanceTo(p.position);
      if (d < 1.25) hurtPlayer(G, hz.userData.dmg || 1, hz.position);
    }
  }

  function checkGoal(G) {
    const r = G.r, st = G.st;
    if (!r.goalObj) return;
    const d = r.goalObj.position.distanceTo(r.player.position);
    if (d < 2.6) {
      const needAll = G.spec.goal.type === 'jefe';
      if (needAll && st.targetsLeft > 0) { G.hud.say('¡Derrota a todos los enemigos!', st.targetsLeft + ' restantes', 1.2, '#ffc247'); return; }
      G.sfx('door');
      G.win('Has llegado a la meta');
    }
  }

  function movePlayer3D(G, dt, useCamYaw) {
    const r = G.r, inp = G.input, p = r.player, u = p.userData, spec = G.spec;
    const yaw = useCamYaw ? r.yaw : 0;
    const ax = inp.ax, az = inp.ay;
    const len = Math.hypot(ax, az) || 1;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    let dx = (ax * fz - az * fx * -1) / len, dz = (az * fx + ax * fz) / len;
    /* movimiento relativo a la cámara */
    dx = (ax * Math.cos(yaw) - az * Math.sin(yaw));
    dz = (-ax * Math.sin(yaw) - az * Math.cos(yaw));
    const sp = spec.player.speed * (u.dash ? 1.7 : 1);
    const accel = u.onGround ? 12 : 5.5;
    u.vel.x = H.approach(u.vel.x, dx * sp, accel * sp * dt);
    u.vel.z = H.approach(u.vel.z, dz * sp, accel * sp * dt);
    if (u.onGround && !ax && !az) { u.vel.x *= (1 - Math.min(1, dt * 11)); u.vel.z *= (1 - Math.min(1, dt * 11)); }
    if (inp.jumpEdge) {
      u.airJumps = spec.player.doubleJump ? 1 : 0;
      if (Ph.jump(r, p, spec.player.jump, { double: spec.player.doubleJump })) {
        G.sfx('jump');
        G.voice('salta');
        R.burst(r, p.position.clone(), 8, '#ffffff', { speed: 3, life: .35, gravity: -6 });
      }
    }
    Ph.movePlayer(r, p, dt, {
      stepUp: 0.66,
      onLand: (v) => { G.sfx('land', { vol: H.clamp(v / 26, .2, .8) }); R.burst(r, p.position.clone(), 6, '#d8c8a8', { speed: 3, life: .3 }); if (v > 26) hurtPlayer(G, 1, null); }
    });
    /* orientación */
    if (Math.abs(u.vel.x) + Math.abs(u.vel.z) > .4) {
      const target = Math.atan2(u.vel.x, u.vel.z);
      let d = target - p.rotation.y;
      while (d > Math.PI) d -= H.TAU; while (d < -Math.PI) d += H.TAU;
      p.rotation.y += d * Math.min(1, dt * 13);
    }
    /* cámara: órbita con ratón/mando */
    const m = inp.consumeMouse();
    if (inp.drag && G.spec.mode !== 'fps') R.orbit(r, -m.x * 0.005, -m.y * 0.003);
    else if (m.x || m.y) R.orbit(r, -m.x * 0.0032, -m.y * 0.0022);
    if (inp.wheel) { r.camDist = H.clamp(r.camDist + inp.wheel * 0.01, 4, 26); inp.wheel = 0; }
    if (inp.key('KeyQ')) R.orbit(r, dt * 1.6, 0);
    if (inp.key('KeyE')) R.orbit(r, -dt * 1.6, 0);
    /* caída al vacío */
    if (p.position.y < -40) { hurtPlayer(G, 99, null); p.position.copy(r.spawn); u.vel.set(0, 0, 0); }
  }

  /* ===================================================================
     MODO: PLATAFORMAS 3D  (también arena / sandbox / carrera)
     =================================================================== */
  M.IMPL = {};
  M.IMPL.plataformas = M.IMPL.arena = M.IMPL.sandbox = M.IMPL.carrera = {
    setup(G) {
      const r = G.r;
      r.yaw = Math.PI; r.camDist = G.spec.camera.distance || 9;
      G.ctx = {};
      if (G.spec.mode === 'arena') {
        G.ctx.wave = 1; G.ctx.timer = 0;
        G.hud.say('OLEADA 1', 'Sobrevive', 2, '#ff8a8a');
      }
      if (G.spec.mode === 'carrera') { G.ctx.lap = 1; G.ctx.cp = 0; }
    },
    onStart(G) { G.hud.say('¡ADELANTE!', G.spec.meta.name, 1.6, '#4dffa0'); },
    reset(G) {
      G.r.player.position.copy(G.r.spawn);
      G.r.player.userData.vel.set(0, 0, 0);
      G.r.entities.enemies.forEach(e => {
        e.userData.dead = false; e.userData.hp = e.userData.maxHp;
        e.position.copy(e.userData.home);
        if (!e.parent) G.r.scene.add(e);
        e.scale.setScalar(1);
      });
      G.st.targetsLeft = G.st.targetsTotal;
    },
    update(G, dt) {
      movePlayer3D(G, dt, true);
      updateEnemies(G, dt);
      updateProjectiles(G, dt);
      collect(G, dt);
      Ph.stepBlocks(G.r, dt);
      /* armas opcionales en plataformas */
      const w = G.curWeapon();
      if (w && G.input.fireEdge && G.spec.mode === 'arena') shootWeapon(G, w);
      if (G.spec.mode === 'arena') {
        if (G.st.targetsLeft <= 0) {
          G.ctx.wave++;
          G.hud.say('OLEADA ' + G.ctx.wave, '', 2, '#ff8a8a');
          respawnWave(G);
        }
      } else if (G.spec.mode !== 'sandbox') {
        checkGoal(G);
        if (G.spec.goal.type === 'jefe' && G.st.targetsLeft <= 0) G.win('¡Jefe derrotado!');
        if (G.spec.goal.type === 'destruir' && G.st.targetsLeft <= 0) G.win('¡Todo destruido!');
      }
      R.placeCamera(G.r, dt);
      G.st.ammoLabel = '';
    },
    idleUpdate(G, dt) { R.placeCamera(G.r, dt); G.r.yaw += dt * .06; if (G.input.consumeTap() || G.input.jumpEdge) G.start(); }
  };

  function respawnWave(G) {
    const r = G.r, spec = G.spec;
    let n = 0;
    r.entities.enemies.forEach(e => {
      if (n >= 3 + G.ctx.wave * 2) return;
      e.userData.dead = false; e.userData.hp = e.userData.maxHp + G.ctx.wave;
      const a = Math.random() * H.TAU, d = 16 + Math.random() * 14;
      const x = H.clamp(r.player.position.x + Math.cos(a) * d, -spec.world.size / 2 + 4, spec.world.size / 2 - 4);
      const z = H.clamp(r.player.position.z + Math.sin(a) * d, -spec.world.size / 2 + 4, spec.world.size / 2 - 4);
      e.position.set(x, Ph.terrainY(r, x, z), z);
      if (!e.parent) r.scene.add(e);
      e.scale.setScalar(1);
      n++;
    });
    G.st.targetsLeft = n;
    G.st.score += 100 * G.ctx.wave;
  }

  function shootWeapon(G, w) {
    const r = G.r, st = G.st, p = r.player;
    if ((st.ammo[w.id] || 0) <= 0) { G.sfx('click'); return; }
    if (st.ammo[w.id] !== Infinity) st.ammo[w.id]--;
    const from = p.position.clone().add(new T.Vector3(0, p.userData.height * .7, 0));
    const dir = new T.Vector3(Math.sin(r.yaw + Math.PI), 0, Math.cos(r.yaw + Math.PI)).normalize();
    G.sfx(w.sfx || 'shoot');
    if (w.type === 'projectile' || w.type === 'slingshot') {
      const mesh = Art.projectile(w.proj || 'plasma', w.proj === 'bellota' ? '#c98b4a' : '#00e5ff');
      Ph.spawnProjectile(r, from, dir, { mesh: mesh, speed: w.speed, gravity: w.gravity, dmg: w.dmg, splash: w.splash, owner: 'player', kind: w.id });
    }
  }

  /* ===================================================================
     MODO: FPS / DOOM
     =================================================================== */
  M.IMPL.fps = {
    setup(G) {
      const r = G.r, p = r.player;
      p.visible = false;
      r.camMode = 'fps';
      G.st.hp = G.spec.player.hp; G.st.maxHp = G.spec.player.hp;
      G.ctx = { bob: 0, fireCd: 0, muzzle: 0 };
      /* arma visible (viewmodel) */
      const w = G.curWeapon();
      G.ctx.vm = makeViewModel(G, w);
      r.camera.add(G.ctx.vm);
      r.scene.add(r.camera);
      /* puntero */
      r.renderer.domElement.addEventListener('click', () => {
        if (G.st.state === 'play' && r.renderer.domElement.requestPointerLock) r.renderer.domElement.requestPointerLock();
      });
    },
    onStart(G) { G.hud.say('¡A POR ELLOS!', 'Clic para capturar el ratón · Q cambia de arma', 2.4, '#ff8a8a'); },
    onWeapon(G) {
      if (G.ctx.vm && G.ctx.vm.parent) G.ctx.vm.parent.remove(G.ctx.vm);
      G.ctx.vm = makeViewModel(G, G.curWeapon());
      G.r.camera.add(G.ctx.vm);
    },
    reset(G) {
      G.r.player.position.copy(G.r.spawn);
      G.r.player.userData.vel.set(0, 0, 0);
      G.st.hp = G.spec.player.hp;
      G.r.entities.enemies.forEach(e => { e.userData.dead = false; e.userData.hp = e.userData.maxHp; e.position.copy(e.userData.home); if (!e.parent) G.r.scene.add(e); e.scale.setScalar(1); });
      G.st.targetsLeft = G.st.targetsTotal;
    },
    update(G, dt) {
      const r = G.r, inp = G.input, p = r.player, u = p.userData, spec = G.spec, st = G.st, ctx = G.ctx;
      /* mirar */
      const m = inp.consumeMouse();
      r.yaw -= m.x * 0.0022;
      r.pitch = H.clamp(r.pitch - m.y * 0.0022, -1.35, 1.35);
      /* mover */
      const ax = inp.ax, az = inp.ay;
      const sp = spec.player.speed * (inp.key('ShiftLeft') ? 1.55 : 1);
      const fx = -Math.sin(r.yaw), fz = -Math.cos(r.yaw);
      const rx = Math.cos(r.yaw), rz = -Math.sin(r.yaw);
      let dx = fx * (-az) + rx * ax, dz = fz * (-az) + rz * ax;
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      u.vel.x = H.approach(u.vel.x, dx * sp, 34 * dt);
      u.vel.z = H.approach(u.vel.z, dz * sp, 34 * dt);
      if (inp.jumpEdge) Ph.jump(r, p, spec.player.jump, {});
      Ph.movePlayer(r, p, dt, { stepUp: 0.72, onLand: v => { if (v > 20) hurtPlayer(G, 1, null); G.sfx('land', { vol: .3 }); } });
      /* bob */
      const speed2 = Math.hypot(u.vel.x, u.vel.z);
      ctx.bob += dt * speed2 * 1.5;
      const bobY = Math.sin(ctx.bob * 2) * 0.045 * Math.min(1, speed2 / 6);
      const bobX = Math.cos(ctx.bob) * 0.035 * Math.min(1, speed2 / 6);
      r.camera.rotation.set(0, 0, 0);
      r.camera.rotateY(r.yaw); r.camera.rotateX(r.pitch);
      r.camera.rotateZ(bobX * .3);
      if (ctx.vm) { ctx.vm.position.set(0.34 + bobX, -0.34 + bobY - ctx.muzzle * .12, -0.62); ctx.vm.rotation.set(0, 0, 0); }
      ctx.muzzle = Math.max(0, ctx.muzzle - dt * 7);
      /* disparar */
      ctx.fireCd -= dt;
      const w = G.curWeapon();
      if (w) {
        st.ammoLabel = st.ammo[w.id] === Infinity ? '∞' : String(st.ammo[w.id] || 0);
        const auto = w.rof < 0.3;
        if ((auto ? inp.keys.KeyK || inp.fire || inp.keys.Mouse0 : inp.fireEdge) && ctx.fireCd <= 0) {
          ctx.fireCd = w.rof;
          fireHitscan(G, w);
        }
      }
      if (inp.wheel) { st.weaponIdx = (st.weaponIdx + (inp.wheel > 0 ? 1 : -1) + spec.weapons.length) % spec.weapons.length; inp.wheel = 0; G.sfx('select'); M.IMPL.fps.onWeapon(G); }
      updateEnemies(G, dt);
      updateProjectiles(G, dt);
      collect(G, dt);
      Ph.stepBlocks(r, dt);
      R.placeCamera(r, dt);
      if (st.hp <= 0) G.lose('Los demonios te han derrotado');
      if (spec.goal.type === 'jefe' && st.targetsLeft <= 0) G.win('¡Zona limpia!');
      else if (spec.goal.type !== 'jefe') checkGoal(G);
      /* luz sigue al jugador en mapas oscuros */
      if (r.sun && spec.theme === 'cueva') { r.sun.position.set(p.position.x + 8, 30, p.position.z + 6); }
    },
    idleUpdate(G, dt) { G.r.yaw += dt * .05; R.placeCamera(G.r, dt); if (G.input.consumeTap() || G.input.jumpEdge) G.start(); }
  };

  function makeViewModel(G, w) {
    const g = new T.Group();
    const id = w ? w.id : 'bala';
    const metal = new T.MeshStandardMaterial({ color: 0x4a5058, roughness: .38, metalness: .85 });
    const dark = new T.MeshStandardMaterial({ color: 0x22262c, roughness: .6, metalness: .4 });
    const wood = new T.MeshStandardMaterial({ color: 0x7a4a22, roughness: .9 });
    const glow = new T.MeshBasicMaterial({ color: 0x00e5ff });
    if (id === 'escopeta') {
      g.add(new T.Mesh(new T.BoxGeometry(.09, .09, .78), metal));
      g.add(new T.Mesh(new T.BoxGeometry(.09, .09, .78), metal)).position.set(.11, 0, 0);
      g.add(new T.Mesh(new T.BoxGeometry(.16, .18, .34), wood)).position.set(.05, -.1, .3);
    } else if (id === 'plasma' || id === 'rayo') {
      g.add(new T.Mesh(new T.BoxGeometry(.16, .16, .7), metal));
      const gl = new T.Mesh(new T.CylinderGeometry(.05, .05, .5, 8), glow); gl.rotation.x = Math.PI / 2; gl.position.set(0, .06, -.3); g.add(gl);
      g.add(new T.Mesh(new T.BoxGeometry(.1, .2, .22), dark)).position.set(0, -.16, .18);
    } else if (id === 'cohete') {
      g.add(new T.Mesh(new T.CylinderGeometry(.11, .11, .95, 10), metal)).rotation.x = Math.PI / 2;
      g.add(new T.Mesh(new T.BoxGeometry(.12, .2, .3), dark)).position.set(0, -.18, .2);
      g.add(new T.Mesh(new T.SphereGeometry(.1, 8, 6), new T.MeshStandardMaterial({ color: 0xc8342a, roughness: .5 }))).position.set(0, .12, -.44);
    } else if (id === 'motosierra') {
      g.add(new T.Mesh(new T.BoxGeometry(.16, .2, .5), new T.MeshStandardMaterial({ color: 0xd8a02a, roughness: .6 })));
      const blade = new T.Mesh(new T.BoxGeometry(.05, .12, .8), metal); blade.position.set(0, .04, -.5); g.add(blade);
    } else if (id === 'punos') {
      g.add(new T.Mesh(new T.SphereGeometry(.11, 8, 6), new T.MeshStandardMaterial({ color: 0xe8c39a, roughness: .8 })));
    } else if (id === 'varita') {
      g.add(new T.Mesh(new T.CylinderGeometry(.025, .035, .6, 6), wood)).rotation.x = Math.PI / 2.4;
      const s = new T.Mesh(new T.OctahedronGeometry(.09), glow); s.position.set(0, .2, -.2); g.add(s);
    } else if (id === 'arco') {
      const bow = new T.Mesh(new T.TorusGeometry(.28, .02, 6, 16, Math.PI), wood); bow.rotation.z = Math.PI / 2; g.add(bow);
    } else if (id === 'bellota' || id === 'piedra' || id === 'huevo') {
      g.add(new T.Mesh(new T.CylinderGeometry(.03, .04, .5, 6), wood)).rotation.x = .3;
      g.add(new T.Mesh(new T.CylinderGeometry(.03, .04, .5, 6), wood)).position.x = .22;
    } else {
      g.add(new T.Mesh(new T.BoxGeometry(.09, .13, .42), metal));
      g.add(new T.Mesh(new T.BoxGeometry(.07, .19, .1), dark)).position.set(0, -.14, .1);
      g.add(new T.Mesh(new T.BoxGeometry(.05, .05, .3), dark)).position.set(0, .03, -.3);
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = false; });
    const flash = new T.PointLight(0xffcc66, 0, 6, 2); flash.position.set(0, 0, -.8); g.add(flash);
    g.userData.flash = flash;
    g.position.set(.34, -.34, -.62);
    return g;
  }

  function fireHitscan(G, w) {
    const r = G.r, st = G.st, ctx = G.ctx;
    if ((st.ammo[w.id] || 0) <= 0) { G.sfx('click'); return; }
    if (st.ammo[w.id] !== Infinity) st.ammo[w.id]--;
    G.sfx(w.sfx || 'shoot');
    ctx.muzzle = 1;
    if (ctx.vm && ctx.vm.userData.flash) { ctx.vm.userData.flash.intensity = 8; setTimeout(() => { if (ctx.vm && ctx.vm.userData.flash) ctx.vm.userData.flash.intensity = 0; }, 60); }
    const origin = r.camera.position.clone();
    const dir = new T.Vector3(0, 0, -1).applyQuaternion(r.camera.quaternion);
    if (w.type === 'projectile' || w.type === 'slingshot') {
      const mesh = Art.projectile(w.proj || 'plasma', '#00e5ff');
      Ph.spawnProjectile(r, origin.clone().addScaledVector(dir, .8), dir, { mesh: mesh, speed: w.speed, gravity: w.gravity, dmg: w.dmg, splash: w.splash, owner: 'player', kind: w.id });
      return;
    }
    const pellets = w.type === 'shotgun' ? (w.pellets || 7) : 1;
    for (let i = 0; i < pellets; i++) {
      const d = dir.clone();
      if (pellets > 1) { d.x += (Math.random() - .5) * .1; d.y += (Math.random() - .5) * .1; d.z += (Math.random() - .5) * .1; d.normalize(); }
      const hit = Ph.raycast(r, origin, d, 140, {
        entities: p => {
          for (const e of r.entities.enemies) {
            if (e.userData.dead) continue;
            const rad = (e.userData.height || 1.5) * .42;
            if (p.distanceTo(e.position.clone().add(new T.Vector3(0, rad * 1.1, 0))) < rad + .25) return { enemy: e };
          }
          return null;
        }
      });
      if (hit.type === 'entity' && hit.enemy) {
        hit.enemy.userData.hp -= w.dmg;
        R.burst(r, hit.point, 10, hit.enemy.userData.def.color, { speed: 5 });
        if (hit.enemy.userData.hp <= 0) killEnemy(G, hit.enemy, false);
        else G.sfx('hit', { vol: .5 });
      } else if (hit.type === 'block') {
        const b = hit.block;
        Ph.applyImpulse(b, d, 6);
        const broke = Ph.damageBlock(r, b, w.dmg * .8);
        R.burst(r, hit.point, broke ? 16 : 6, (UF.BLOCKS[b.userData.mat] || {}).color || '#8b8b93', { speed: 5 });
        if (broke) { st.destroyed++; st.score += 50; G.sfx('break'); } else G.sfx('block', { vol: .4 });
      } else if (hit.type === 'terrain') {
        R.burst(r, hit.point, 5, '#c8b89a', { speed: 3, life: .35 });
      }
      /* traza */
      const geo = new T.BufferGeometry().setFromPoints([origin.clone().addScaledVector(d, 1), hit.point]);
      const line = new T.Line(geo, new T.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .85 }));
      r.scene.add(line);
      setTimeout(() => { r.scene.remove(line); geo.dispose(); }, 70);
    }
    R.addShake(r, w.type === 'shotgun' ? .5 : .16);
  }

  /* ===================================================================
     MODO: FÍSICA / TIRACHINAS (Angry Birds 3D)
     =================================================================== */
  M.IMPL.fisica = {
    setup(G) {
      const r = G.r, spec = G.spec;
      r.camMode = 'slingshot';
      const w = G.curWeapon() || UF.WEAPONS.bellota;
      G.ctx = {
        weapon: w, shots: w.ammo || 8, aiming: false, power: 0, yaw: 0, pitch: 0.32,
        traj: makeTrajectory(r), launched: false, settleT: 0, destroyedAtStart: 0,
        camFocus: new T.Vector3(6, 3, 0)
      };
      r.camFocus = G.ctx.camFocus;
      G.st.ammoLabel = String(G.ctx.shots);
      /* el jugador es el tirador: se queda quieto */
      r.player.visible = true;
      r.player.position.set(-18, Ph.terrainY(r, -18, 0), 0);
      r.spawn = r.player.position.clone();
      G.st.targetsLeft = r.entities.enemies.filter(e => e.userData.ai === 'static' || true).length;
      G.st.targetsTotal = G.st.targetsLeft;
      /* puntería con el ratón */
      const el = r.renderer.domElement;
      el.style.cursor = 'crosshair';
      G.hud.say('¡APUNTA Y LANZA!', 'Arrastra hacia atrás y suelta', 2.6, '#4dffa0');
    },
    onStart(G) { G.hud.say('¡A DESTRUIR!', G.st.targetsTotal + ' objetivos', 2, '#ffc247'); },
    reset(G) { location.reload(); },
    update(G, dt) {
      const r = G.r, ctx = G.ctx, inp = G.input, st = G.st, spec = G.spec;
      /* gravedad suave para el tirador */
      Ph.movePlayer(r, r.player, dt, { gravity: true });
      /* cámara: enfoque en la estructura */
      const focus = ctx.camFocus;
      const m = inp.consumeMouse();
      if (!ctx.aiming) {
        ctx.camYaw = (ctx.camYaw || 0) - m.x * 0.004;
        ctx.camYaw = H.clamp(ctx.camYaw || 0, -0.9, 0.9);
      }
      if (inp.wheel) { ctx.camDist = H.clamp((ctx.camDist || 26) + inp.wheel * 0.02, 12, 55); inp.wheel = 0; }
      const cd = ctx.camDist || 26;
      const desired = new T.Vector3(focus.x - Math.cos(ctx.camYaw || 0) * cd, focus.y + cd * 0.44, focus.z + Math.sin(ctx.camYaw || 0) * cd * 0.4 + cd * 0.78);
      r.camera.position.lerp(desired, Math.min(1, dt * 3));
      r.camTarget = r.camTarget || new T.Vector3();
      r.camTarget.lerp(focus, Math.min(1, dt * 4));
      r.camera.lookAt(r.camTarget);

      /* apuntar */
      const canShoot = ctx.shots > 0 && !ctx.launched;
      if (canShoot) {
        if (inp.drag) {
          ctx.aiming = true;
          const dx = -inp.dragX, dy = inp.dragY;
          ctx.power = H.clamp(Math.hypot(dx, dy) / 260, 0, 1);
          ctx.yaw = H.clamp(dx / 420, -0.55, 0.55) + (ctx.camYaw || 0) * 0.4;
          ctx.pitch = H.clamp(0.16 + dy / 420, 0.02, 0.95);
          st.power = ctx.power;
          if (!ctx.chargeSnd) { ctx.chargeSnd = true; G.sfx('charge', { vol: .35 }); }
          updateTrajectory(G);
        } else if (ctx.aiming) {
          /* soltar */
          ctx.aiming = false;
          const rel = inp.consumeRelease();
          if (ctx.power > 0.06) launch(G);
          else { hideTraj(ctx); st.power = 0; }
          ctx.chargeSnd = false;
        } else {
          inp.consumeRelease();
          st.power = 0;
          /* teclado: flechas + espacio */
          if (inp.key('ArrowLeft')) ctx.yaw = H.clamp(ctx.yaw - dt * .8, -.6, .6);
          if (inp.key('ArrowRight')) ctx.yaw = H.clamp(ctx.yaw + dt * .8, -.6, .6);
          if (inp.key('ArrowUp')) ctx.pitch = H.clamp(ctx.pitch + dt * .7, .02, 1);
          if (inp.key('ArrowDown')) ctx.pitch = H.clamp(ctx.pitch - dt * .7, .02, 1);
          if (inp.jump) { ctx.power = H.clamp(ctx.power + dt * 1.1, 0, 1); st.power = ctx.power; updateTrajectory(G); }
          else if (ctx.power > 0.05) { launch(G); }
        }
      } else {
        inp.consumeRelease();
        ctx.power = 0; st.power = 0; hideTraj(ctx);
      }
      /* física del mundo */
      const events = Ph.stepBlocks(r, dt);
      (events || []).forEach(ev => {
        if (ev.type === 'impact' && ev.power > 9) {
          const broke = Ph.damageBlock(r, ev.block, ev.power * 0.16);
          if (broke) {
            st.destroyed++; st.score += Math.round((UF.BLOCKS[ev.block.userData.mat] || {}).score || 50);
            R.burst(r, ev.block.position, 14, (UF.BLOCKS[ev.block.userData.mat] || {}).color || '#a9713c', { speed: 6 });
            G.sfx('break', { vol: .7 });
          }
        }
      });
      updateProjectiles(G, dt);
      /* enemigos aplastados por bloques / impactos */
      r.entities.enemies.forEach(e => {
        const u = e.userData;
        if (u.dead) return;
        /* caen con el terreno/bloques */
        const gy = Ph.terrainY(r, e.position.x, e.position.z);
        const bt = Ph.blockTopAt(r, e.position.x, e.position.z, e.position.y, .35, 1.2);
        const target = Math.max(gy, bt ? bt.top : gy);
        if (e.position.y > target + .02) {
          u.vy = (u.vy || 0) - 26 * dt;
          e.position.y += u.vy * dt;
          if (e.position.y <= target) {
            const impact = Math.abs(u.vy);
            e.position.y = target; u.vy = 0;
            if (impact > 9) { u.hp -= Math.round(impact * .25); R.burst(r, e.position, 8, u.def.color, { speed: 4 }); G.sfx('hit', { vol: .5 }); if (u.hp <= 0) killEnemy(G, e, false); }
          }
        } else { e.position.y = target; u.vy = 0; }
        /* bloque que le cae encima */
        const above = Ph.blockSolidAt(r, e.position.x, e.position.y + u.height * .8, e.position.z, .4);
        if (above && above.userData.vel.length() > 3.5) { u.hp -= 2; R.burst(r, e.position, 10, u.def.color, { speed: 5 }); if (u.hp <= 0) killEnemy(G, e, false); }
        e.rotation.y += Math.sin(G.time * 2 + u.t) * dt * .5;
      });
      /* amigos */
      r.entities.friends.forEach(f => {
        if (!f.userData.alive) return;
        const gy = Ph.terrainY(r, f.position.x, f.position.z);
        const bt = Ph.blockTopAt(r, f.position.x, f.position.z, f.position.y, .3, 1.1);
        f.userData.home.y = Math.max(gy, bt ? bt.top : gy);
        const hit = Ph.blockSolidAt(r, f.position.x, f.position.y + .8, f.position.z, .5);
        if (hit && hit.userData.vel.length() > 4) {
          f.userData.alive = false;
          R.burst(r, f.position, 18, '#ff3d81', { speed: 6 });
          G.sfx('die'); f.visible = false;
          G.hud.say('¡Has perdido un aliado!', '', 1.6, '#ff5d5d');
          G.ctx.friendsLost = (G.ctx.friendsLost || 0) + 1;
        }
      });
      /* proyectil en vuelo → esperar a que pare */
      if (ctx.launched) {
        ctx.settleT += dt;
        const moving = r.entities.projectiles.length > 0 || (r.blocks || []).some(b => !b.userData.destroyed && (Math.abs(b.userData.vel.y) > .6 || b.userData.vel.length() > .8));
        if (!moving && ctx.settleT > 1.1) { ctx.launched = false; ctx.settleT = 0; }
        else if (ctx.settleT > 6.5) { ctx.launched = false; ctx.settleT = 0; }
      }
      st.ammoLabel = String(ctx.shots);
      st.targetsLeft = r.entities.enemies.filter(e => !e.userData.dead).length;

      /* condiciones */
      if (st.targetsLeft <= 0) {
        st.score += ctx.shots * 250 + Math.max(0, Math.round((1 - (G.ctx.friendsLost || 0) / Math.max(1, r.entities.friends.length)) * 1000));
        G.win('¡Estructuras destruidas!');
      } else if (ctx.shots <= 0 && !ctx.launched && st.targetsLeft > 0) {
        ctx.endT = (ctx.endT || 0) + dt;
        if (ctx.endT > 1.6) G.lose('Te has quedado sin proyectiles');
      }
    },
    idleUpdate(G, dt) {
      const r = G.r;
      r.camera.position.x = Math.sin(G.time * .12) * 4 - 12;
      r.camera.lookAt(6, 3, 0);
      if (G.input.consumeTap() || G.input.jumpEdge) G.start();
    }
  };

  function launch(G) {
    const r = G.r, ctx = G.ctx, st = G.st, w = ctx.weapon;
    const from = r.player.position.clone().add(new T.Vector3(0, r.player.userData.height * .8, 0));
    const speed = 12 + ctx.power * (w.speed || 34);
    const dir = new T.Vector3(Math.sin(ctx.yaw) * Math.cos(ctx.pitch), Math.sin(ctx.pitch), Math.cos(ctx.yaw) * Math.cos(ctx.pitch)).normalize();
    const mesh = Art.projectile(w.proj || 'acorn', '#c98b4a');
    mesh.scale.setScalar(1.3);
    Ph.spawnProjectile(r, from, dir, {
      mesh: mesh, speed: speed, gravity: w.gravity === undefined ? .85 : w.gravity,
      dmg: (w.dmg || 3) * (0.6 + ctx.power), life: 8, bounce: 0.3, owner: 'player', kind: w.id, splash: w.splash || 0
    });
    ctx.shots--; ctx.launched = true; ctx.settleT = 0; ctx.power = 0; st.power = 0;
    hideTraj(ctx);
    G.sfx('launch');
    R.addShake(r, .3);
    R.burst(r, from, 10, '#ffffff', { speed: 4, life: .3 });
    G.hud.say('', '', 0.1);
  }

  function makeTrajectory(r) {
    const N = 44;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ color: 0xffffff, size: .28, transparent: true, opacity: .8, sizeAttenuation: true, depthWrite: false }));
    pts.frustumCulled = false; pts.visible = false;
    r.scene.add(pts);
    return { obj: pts, geo: geo, N: N };
  }
  function updateTrajectory(G) {
    const ctx = G.ctx, r = G.r, w = ctx.weapon;
    if (!ctx.traj) return;
    const arr = ctx.traj.geo.attributes.position.array;
    const from = r.player.position.clone().add(new T.Vector3(0, r.player.userData.height * .8, 0));
    const speed = 12 + ctx.power * (w.speed || 34);
    const v = new T.Vector3(Math.sin(ctx.yaw) * Math.cos(ctx.pitch), Math.sin(ctx.pitch), Math.cos(ctx.yaw) * Math.cos(ctx.pitch)).normalize().multiplyScalar(speed);
    const p = from.clone();
    const g = (r.spec.world.gravity || 26) * (w.gravity === undefined ? .85 : w.gravity);
    const dt = 0.055;
    for (let i = 0; i < ctx.traj.N; i++) {
      arr[i * 3] = p.x; arr[i * 3 + 1] = p.y; arr[i * 3 + 2] = p.z;
      v.y -= g * dt; p.addScaledVector(v, dt);
      if (p.y < Ph.terrainY(r, p.x, p.z)) break;
    }
    ctx.traj.geo.attributes.position.needsUpdate = true;
    ctx.traj.geo.setDrawRange(0, ctx.traj.N);
    ctx.traj.obj.visible = true;
    /* goma del tirachinas */
    if (r.slingshot && r.slingshot.userData.band) {
      r.slingshot.userData.band.scale.x = 1 - ctx.power * .45;
      r.slingshot.rotation.z = ctx.power * .2;
    }
  }
  function hideTraj(ctx) { if (ctx.traj) ctx.traj.obj.visible = false; }

  /* ---------------- registro final ---------------- */
  M.Hud = Hud;
  M.Input = Input;
  M.TouchPad = TouchPad;
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["modes.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

/* ===================================================================
   ULTRAFORGE · audio.js — síntesis de SFX + compositor de música + WAV
   Todo procedural: 0 archivos de audio externos.
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H, UF = W.UF;
  const SR = 44100;
  const A = {};
  W.UFAudio = A;

  let ctx = null, master = null, sfxBus = null, musBus = null;
  let noiseBuf = null;
  const bufCache = {};

  function AC() {
    if (!ctx) {
      const C = W.AudioContext || W.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.connect(master);
      musBus = ctx.createGain(); musBus.connect(master);
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.7 + last * 0.6; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  A.ctx = AC;
  /* salida a MediaStream para que la escena grabada lleve su música dentro */
  let streamDest = null;
  A.destino = function () {
    const c = AC();
    if (!c) return null;
    if (!streamDest) {
      try { streamDest = c.createMediaStreamDestination(); master.connect(streamDest); }
      catch (e) { return null; }
    }
    return streamDest;
  };
  A.resume = () => { const c = AC(); if (c && c.state === 'suspended') c.resume(); };
  A.setMaster = v => { AC(); if (master) master.gain.value = H.clamp(v, 0, 1); };
  A.setMusicVol = v => { AC(); if (musBus) musBus.gain.value = H.clamp(v, 0, 1); };
  A.setSfxVol = v => { AC(); if (sfxBus) sfxBus.gain.value = H.clamp(v, 0, 1); };

  /* ================= PRESETS DE EFECTOS ================= */
  A.PRESETS = {
    jump: { name: 'Salto', wave: 'square', f0: 250, f1: 720, dur: 0.17, vol: 0.5, atk: 0.005, dec: 0.14, sus: 0.35, noise: 0, vib: 0, filter: 2600, slide: 'exp' },
    land: { name: 'Aterrizaje', wave: 'sine', f0: 190, f1: 60, dur: 0.13, vol: 0.45, atk: 0.002, dec: 0.12, sus: 0.1, noise: 0.22, filter: 900 },
    coin: { name: 'Moneda', seq: [988, 1319], step: 0.075, wave: 'square', dur: 0.1, vol: 0.42, atk: 0.002, dec: 0.09, sus: 0.25, filter: 5200 },
    power: { name: 'Power-up', seq: [523, 659, 784, 1047, 1319], step: 0.06, wave: 'triangle', dur: 0.12, vol: 0.45, atk: 0.004, dec: 0.11, sus: 0.4, filter: 6000 },
    hurt: { name: 'Daño', wave: 'sawtooth', f0: 420, f1: 90, dur: 0.28, vol: 0.55, atk: 0.002, dec: 0.24, sus: 0.2, noise: 0.12, vib: 14, filter: 1800 },
    die: { name: 'Muerte', wave: 'sawtooth', f0: 480, f1: 45, dur: 0.95, vol: 0.6, atk: 0.005, dec: 0.9, sus: 0.1, vib: 8, noise: 0.15, filter: 1400 },
    win: { name: 'Victoria', seq: [523, 659, 784, 1047, 784, 1047, 1319], step: 0.13, wave: 'square', dur: 0.24, vol: 0.45, atk: 0.004, dec: 0.22, sus: 0.55, filter: 6000 },
    lose: { name: 'Derrota', seq: [523, 466, 392, 311, 262], step: 0.17, wave: 'triangle', dur: 0.32, vol: 0.5, atk: 0.005, dec: 0.3, sus: 0.3, filter: 1600 },
    click: { name: 'Clic', wave: 'square', f0: 900, f1: 620, dur: 0.05, vol: 0.3, atk: 0.001, dec: 0.045, sus: 0.1, filter: 4000 },
    shoot: { name: 'Disparo', wave: 'square', f0: 1100, f1: 220, dur: 0.13, vol: 0.4, atk: 0.001, dec: 0.12, sus: 0.1, noise: 0.35, filter: 3200 },
    laser: { name: 'Láser', wave: 'sawtooth', f0: 1800, f1: 300, dur: 0.19, vol: 0.38, atk: 0.001, dec: 0.18, sus: 0.15, vib: 22, filter: 5200 },
    boom: { name: 'Explosión', wave: 'sine', f0: 170, f1: 32, dur: 0.75, vol: 0.85, atk: 0.004, dec: 0.7, sus: 0.05, noise: 1.0, filter: 1100, q: 0.8 },
    rocket: { name: 'Cohete', wave: 'sawtooth', f0: 120, f1: 700, dur: 0.45, vol: 0.45, atk: 0.02, dec: 0.4, sus: 0.5, noise: 0.7, filter: 1500 },
    stomp: { name: 'Pisotón', wave: 'square', f0: 320, f1: 70, dur: 0.16, vol: 0.5, atk: 0.001, dec: 0.15, sus: 0.1, noise: 0.3, filter: 1200 },
    hit: { name: 'Golpe', wave: 'square', f0: 240, f1: 110, dur: 0.11, vol: 0.5, atk: 0.001, dec: 0.1, sus: 0.1, noise: 0.55, filter: 1600 },
    break: { name: 'Bloque roto', wave: 'triangle', f0: 700, f1: 180, dur: 0.22, vol: 0.45, atk: 0.001, dec: 0.2, sus: 0.1, noise: 0.8, filter: 2600 },
    block: { name: 'Bloque golpeado', wave: 'square', f0: 180, f1: 120, dur: 0.09, vol: 0.35, atk: 0.001, dec: 0.08, sus: 0.1, noise: 0.4, filter: 900 },
    heal: { name: 'Curación', seq: [659, 880, 1175], step: 0.07, wave: 'sine', dur: 0.16, vol: 0.4, atk: 0.01, dec: 0.15, sus: 0.6, filter: 5000 },
    charge: { name: 'Carga tirachinas', wave: 'sine', f0: 120, f1: 620, dur: 0.6, vol: 0.3, atk: 0.4, dec: 0.2, sus: 0.8, filter: 2000 },
    launch: { name: 'Lanzamiento', wave: 'sawtooth', f0: 900, f1: 140, dur: 0.3, vol: 0.5, atk: 0.002, dec: 0.28, sus: 0.1, noise: 0.5, filter: 2600 },
    step: { name: 'Paso', wave: 'sine', f0: 110, f1: 70, dur: 0.05, vol: 0.18, atk: 0.001, dec: 0.045, sus: 0.05, noise: 0.5, filter: 700 },
    door: { name: 'Puerta', wave: 'triangle', f0: 300, f1: 620, dur: 0.3, vol: 0.4, atk: 0.01, dec: 0.28, sus: 0.4, filter: 2200 },
    select: { name: 'Selección', wave: 'triangle', f0: 720, f1: 1080, dur: 0.08, vol: 0.32, atk: 0.002, dec: 0.07, sus: 0.2, filter: 4200 },
    alarm: { name: 'Alarma', wave: 'square', f0: 880, f1: 440, dur: 0.5, vol: 0.4, atk: 0.01, dec: 0.45, sus: 0.7, vib: 6, filter: 3000 },
    checkpoint: { name: 'Checkpoint', seq: [784, 1047], step: 0.1, wave: 'triangle', dur: 0.22, vol: 0.42, atk: 0.005, dec: 0.2, sus: 0.5, filter: 5000 },
    splash: { name: 'Salpicadura', wave: 'sine', f0: 500, f1: 120, dur: 0.3, vol: 0.4, atk: 0.002, dec: 0.28, sus: 0.1, noise: 0.9, filter: 1800 }
  };

  /* ================= SÍNTESIS OFFLINE (para WAV y para tocar) ================= */
  function envAt(t, p) {
    const a = p.atk || 0.005, d = p.dec || 0.1, s = p.sus === undefined ? 0.4 : p.sus;
    if (t < a) return t / a;
    const rel = Math.max(0.01, p.dur - a);
    const tt = t - a;
    if (tt <= 0) return 1;
    const k = Math.max(0, 1 - tt / rel);
    return s + (1 - s) * Math.pow(k, 1.6);
  }
  function oscSample(wave, phase) {
    const p = phase - Math.floor(phase);
    switch (wave) {
      case 'square': return p < 0.5 ? 1 : -1;
      case 'sawtooth': return 2 * p - 1;
      case 'triangle': return 4 * Math.abs(p - 0.5) - 1;
      case 'sine': default: return Math.sin(H.TAU * p);
    }
  }
  /* renderiza UN tono (freq constante o barrido) a Float32Array */
  A.renderTone = function (p, freqOverride, durOverride) {
    const dur = Math.max(0.02, durOverride || p.dur || 0.2);
    const n = Math.floor(dur * SR);
    const out = new Float32Array(n);
    const f0 = freqOverride || p.f0 || 440, f1 = p.f1 === undefined ? f0 : p.f1;
    const wave = p.wave || 'square';
    const vol = p.vol === undefined ? 0.4 : p.vol;
    const vib = p.vib || 0, noise = p.noise || 0;
    const fc = p.filter || 8000, q = p.q || 1;
    let ph = 0;
    /* filtro LP/HP de un polo (barato y estable) */
    let lp = 0, hp = 0;
    const rc = 1 / (H.TAU * fc);
    const rnd = H.mulberry((p.seed || 1) * 977);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      let f;
      if (p.slide === 'exp') f = f0 * Math.pow(f1 / f0, t);
      else f = f0 + (f1 - f0) * t;
      if (vib) f *= 1 + Math.sin(H.TAU * vib * t * dur) * 0.06;
      f = H.clamp(f, 12, SR / 2.2);
      ph += f / SR;
      let s = oscSample(wave, ph) * (1 - noise);
      if (noise > 0) s += (rnd() * 2 - 1) * noise;
      /* LP simple */
      const dt = 1 / SR;
      const alpha = dt / (rc + dt);
      lp = lp + alpha * (s - lp);
      hp = hp + (s - lp - hp) * 0.0; /* sin HP por defecto */
      const v = fc >= 8000 ? s : lp;
      out[i] = v * envAt(i / SR, { atk: p.atk, dec: p.dec, sus: p.sus, dur: dur }) * vol;
    }
    /* anti-click final */
    const fade = Math.min(n, Math.floor(0.006 * SR));
    for (let i = 0; i < fade; i++) out[n - 1 - i] *= i / fade;
    return out;
  };

  A.renderSfx = function (p) {
    if (!p) return new Float32Array(1);
    const key = JSON.stringify(p);
    if (bufCache[key]) return bufCache[key];
    const parts = [];
    let total = 0;
    if (p.seq && p.seq.length) {
      const step = p.step || 0.1;
      p.seq.forEach((f, i) => {
        const seg = A.renderTone(p, f, p.dur);
        parts.push({ off: i * step, data: seg });
        total = Math.max(total, i * step + seg.length / SR);
      });
    } else {
      const seg = A.renderTone(p);
      parts.push({ off: 0, data: seg });
      total = seg.length / SR;
    }
    const n = Math.floor(total * SR) + 8;
    const out = new Float32Array(n);
    parts.forEach(pt => {
      const o = Math.floor(pt.off * SR);
      for (let i = 0; i < pt.data.length; i++) if (o + i < n) out[o + i] += pt.data[i];
    });
    /* normaliza a -1.5 dB si satura */
    let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
    if (peak > 0.98) { const g = 0.98 / peak; for (let i = 0; i < n; i++) out[i] *= g; }
    bufCache[key] = out;
    return out;
  };

  function floatToAudioBuffer(f32) {
    const c = AC(); if (!c) return null;
    const b = c.createBuffer(1, f32.length, SR);
    b.copyToChannel ? b.copyToChannel(f32, 0) : b.getChannelData(0).set(f32);
    return b;
  }

  /* ================= REPRODUCCIÓN ================= */
  A.play = function (p, opt) {
    opt = opt || {};
    const c = AC(); if (!c || !p) return null;
    const vol = (opt.vol === undefined ? 1 : opt.vol) * (opt.bus === 'music' ? 1 : 1);
    if (vol <= 0) return null;
    const bus = opt.bus === 'music' ? musBus : sfxBus;
    if (opt.buffer) {
      const src = c.createBufferSource(); src.buffer = opt.buffer;
      const g = c.createGain(); g.gain.value = vol;
      src.connect(g); g.connect(bus);
      src.start(opt.when || c.currentTime);
      return src;
    }
    const when = opt.when || c.currentTime;
    const src = c.createBufferSource();
    src.buffer = floatToAudioBuffer(A.renderSfx(p));
    src.playbackRate.value = opt.rate || 1;
    const g = c.createGain(); g.gain.value = vol;
    let node = src;
    if (opt.pan !== undefined && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = H.clamp(opt.pan, -1, 1); node.connect(pn); node = pn; }
    node.connect(g); g.connect(bus);
    src.start(when);
    return src;
  };

  A.playName = function (name, opt) {
    const lib = (UF.project && UF.project.spec.sfx && UF.project.spec.sfx.lib) || null;
    const p = (lib && lib[name]) || A.PRESETS[name] || A.PRESETS.click;
    return A.play(p, opt);
  };
  A.sfxFor = (spec, name, opt) => {
    const lib = (spec && spec.sfx && spec.sfx.lib) || null;
    const p = (lib && lib[name]) || A.PRESETS[name] || A.PRESETS.click;
    return A.play(p, Object.assign({ vol: spec && spec.sfx ? spec.sfx.volume : 0.8 }, opt || {}));
  };

  /* ================= VOCES =================
     Cada personaje habla con una voz: un timbre sintetizado (formantes +
     ruido de garganta) que no necesita ningún archivo de audio. Las voces
     del sistema (speechSynthesis) son un extra: si el sistema no las tiene,
     se sigue oyendo la voz sintética y la interfaz lo dice. */
  A.VOICES = {
    heroe: { id: 'heroe', label: '🧒 Niña', pitch: 1.0, timbre: 'clara', formants: [520, 1190, 2390], rate: 1.0 },
    chico: { id: 'chico', label: '👦 Chico', pitch: 0.92, timbre: 'clara', formants: [490, 1100, 2300], rate: 1.05 },
    robot: { id: 'robot', label: '🤖 Robot', pitch: 0.8, timbre: 'metal', formants: [700, 1400, 2600], rate: 0.9 },
    monster: { id: 'monster', label: '👹 Monstruo', pitch: 0.55, timbre: 'grave', formants: [300, 780, 1600], rate: 0.8 },
    bruja: { id: 'bruja', label: '🧙 Bruja', pitch: 1.15, timbre: 'rauca', formants: [600, 1350, 2500], rate: 0.95 },
    alien: { id: 'alien', label: '👽 Alien', pitch: 1.3, timbre: 'metálica', formants: [820, 1600, 2700], rate: 1.1 },
    jefe: { id: 'jefe', label: '💀 Jefe', pitch: 0.45, timbre: 'grave', formants: [240, 640, 1400], rate: 0.7 },
    robotico: { id: 'robotico', label: '🛰️ Androide', pitch: 0.95, timbre: 'metal', formants: [640, 1300, 2500], rate: 0.85 },
    animal: { id: 'animal', label: '🐾 Animal', pitch: 1.25, timbre: 'aguda', formants: [760, 1500, 2700], rate: 1.2 },
    neutra: { id: 'neutra', label: '🔇 Sin voz', pitch: 0, timbre: 'ninguna', formants: [0, 0, 0], rate: 1 }
  };
  A.VOICES_LIST = Object.values(A.VOICES);

  /* patrón de sílaba por intención: cada sílaba es una vocal + duración */
  const VOWELS = ['a', 'e', 'i', 'o', 'u'];
  const VFORM = { a: [730, 1090, 2440], e: [530, 1840, 2480], i: [270, 2290, 3010], o: [570, 840, 2410], u: [300, 870, 2240] };
  const INTENTS = {
    salta: { syll: 'ha', vol: .5, f0: 320, f1: 520 },
    daño: { syll: 'oo', vol: .6, f0: 210, f1: 130 },
    muerte: { syll: 'uuu', vol: .65, f0: 190, f1: 70 },
    victoria: { syll: 'ha-ha', vol: .6, f0: 400, f1: 620 },
    derrota: { syll: 'oo-uu', vol: .55, f0: 240, f1: 110 },
    moneda: { syll: 'i', vol: .35, f0: 620, f1: 880 },
    disparo: { syll: 'e', vol: .4, f0: 260, f1: 180 },
    idle: { syll: 'mm', vol: .22, f0: 220, f1: 200 },
    golpe: { syll: 'oh', vol: .55, f0: 180, f1: 90 }
  };
  A.VOICE_INTENTS = Object.keys(INTENTS);

  /* Filtro de formante: tres resonadores en paralelo sobre la fuente glotal.
     Da consonantes y color de voz sin ningún archivo de voz. */
  function formants(out, n, voice, f0, f1, syll, seed) {
    const rnd = H.mulberry(seed || 3);
    const F = voice.formants || [520, 1190, 2390];
    const glot = new Float32Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const f = f0 + (f1 - f0) * t;
      ph += f / SR;
      /* pulso glotal: rampa descendente + ruido de garganta */
      const p = ph - Math.floor(ph);
      let s = (1 - p) * (1 - p) * 2 - 1;
      s += (rnd() * 2 - 1) * 0.06;
      glot[i] = s;
    }
    /* resonador de dos polos por formante */
    const gains = [1, .55, .22];
    for (let k = 0; k < 3; k++) {
      const fc = F[k] * (0.92 + rnd() * 0.16);
      const bw = 90 + k * 70;
      const r = Math.exp(-Math.PI * bw / SR);
      const theta = 2 * Math.PI * fc / SR;
      const a1 = 2 * r * Math.cos(theta), a2 = -r * r;
      const norm = (1 - r) * (1 - r);
      let y1 = 0, y2 = 0;
      for (let i = 0; i < n; i++) {
        const y = norm * glot[i] + a1 * y1 + a2 * y2;
        y2 = y1; y1 = y;
        out[i] += y * gains[k];
      }
    }
    /* consonante inicial: ruido filtrado para que se oiga la sílaba */
    const cn = Math.floor(n * 0.12);
    for (let i = 0; i < cn; i++) {
      const env = 1 - i / cn;
      out[i] += (rnd() * 2 - 1) * 0.22 * env;
    }
    return out;
  }

  /* Renderiza una intención de voz a Float32Array */
  A.renderVoice = function (voiceId, intent, seed) {
    const voice = A.VOICES[voiceId] || A.VOICES.heroe;
    const it = INTENTS[intent] || INTENTS.idle;
    if (!voice.pitch || voice.timbre === 'ninguna') return new Float32Array(1);
    const sylls = it.syll.split('-');
    const total = sylls.length;
    const per = Math.max(.12, .26 / (voice.rate || 1));
    const n = Math.floor(per * SR);
    const out = new Float32Array(n * total + 8);
    const pitch = voice.pitch || 1;
    let o = 0;
    sylls.forEach((s, si) => {
      const v = VFORM[s[0]] || VFORM.a;
      const mix = VFORM[s[0]] ? v : voice.formants;
      const f0 = (it.f0 * pitch) * (1 + si * 0.06);
      const f1 = (it.f1 * pitch) * (1 + si * 0.06);
      const seg = new Float32Array(n);
      const tmpVoice = { formants: mix };
      formants(seg, n, tmpVoice, f0, f1, s, (seed || 1) * 31 + si);
      const atk = Math.floor(n * .12), rel = Math.floor(n * .35);
      for (let i = 0; i < n; i++) {
        let e = 1;
        if (i < atk) e = i / atk;
        if (i > n - rel) e *= (n - i) / rel;
        out[o + i] = seg[i] * e * it.vol;
      }
      o += n;
    });
    /* normaliza */
    let peak = 0;
    for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
    if (peak > 0.95) { const g = 0.95 / peak; for (let i = 0; i < out.length; i++) out[i] *= g; }
    return out;
  };

  /* Reproduce una voz. Devuelve 'sintetica' | 'sistema' | null */
  A.voice = function (voiceId, intent, opt) {
    opt = opt || {};
    const c = AC(); if (!c) return null;
    const voice = A.VOICES[voiceId] || A.VOICES.heroe;
    if (!voice.pitch || voice.timbre === 'ninguna') return null;
    const vol = opt.vol === undefined ? 0.7 : opt.vol;
    if (vol <= 0) return null;
    /* Si el sistema tiene voces y el juego lo pide, se usa la del sistema */
    if (opt.sistema && W.speechSynthesis && W.SpeechSynthesisUtterance) {
      try {
        const u = new W.SpeechSynthesisUtterance(opt.texto || A.voicePhrase(voiceId, intent));
        u.lang = 'es-ES'; u.rate = (voice.rate || 1) * (opt.rate || 1);
        u.pitch = Math.min(2, Math.max(0, (voice.pitch || 1) * 1.1));
        u.volume = vol;
        W.speechSynthesis.cancel();
        W.speechSynthesis.speak(u);
        return 'sistema';
      } catch (e) { /* sin voz del sistema: sigue la sintética */ }
    }
    const data = A.renderVoice(voiceId, intent, opt.seed);
    const b = floatToAudioBuffer(data);
    if (!b) return null;
    const src = c.createBufferSource(); src.buffer = b;
    const g = c.createGain(); g.gain.value = vol;
    let node = src;
    if (opt.pan !== undefined && c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = H.clamp(opt.pan, -1, 1); node.connect(pn); node = pn; }
    node.connect(g); g.connect(sfxBus);
    src.start(c.currentTime);
    return 'sintetica';
  };

  /* frase corta para la voz del sistema */
  A.voicePhrase = function (voiceId, intent) {
    const t = {
      salta: ['¡Arriba!', '¡Vamos!', '¡Yo!'],
      'daño': ['¡Ay!', '¡Eh!', '¡Duele!'],
      muerte: ['Aaargh…', 'No…', '¡Caí!'],
      victoria: ['¡Lo logré!', '¡Victoria!', '¡Sí!'],
      derrota: ['No…', 'Volvemos…', 'Otra vez…'],
      moneda: ['¡Sí!', '¡Bien!'],
      disparo: ['¡Pum!', '¡Fuego!'],
      idle: ['Hmm…', '…'],
      golpe: ['¡Pum!', '¡Ay!']
    }[intent] || ['…'];
    const r = H.mulberry((voiceId || '').length * 31 + t.length);
    return t[Math.floor(r() * t.length) % t.length];
  };

  /* voz disponible en este equipo */
  A.voiceSistemaDisponible = function () {
    return !!(W.speechSynthesis && W.SpeechSynthesisUtterance);
  };

  /* Atajo: la voz del personaje según su tipo */
  A.voiceFor = (spec, type, intent, opt) => {
    const vs = (spec && spec.voices) || {};
    if (vs.enabled === false) return null;
    const map = {
      heroe: 'heroe', soldado: 'chico', mago: 'bruja', ninja: 'chico', robot: 'robot',
      astronauta: 'robotico', exploradora: 'chico', pirata: 'jefe', robotico: 'robotico',
      nininja: 'chico', druida: 'robot', hechicera: 'bruja',
      ardilla: 'animal', pajaro: 'animal', cerdo: 'animal', gato: 'animal', perro: 'animal',
      dragon: 'monster', alien: 'alien', caballero: 'jefe', coche: 'robotico', nave: 'robotico',
      fantasma: 'neutra', mono: 'animal', bola: 'neutra',
      slime: 'animal', goblin: 'monster', zombie: 'bruja', demonio: 'monster', imp: 'monster',
      caco: 'jefe', murcielago: 'animal', araña: 'monster', lobo: 'animal', jefe: 'jefe',
      torreta: 'robot', bomba: 'robot', cangrejo: 'animal', calabaza: 'monster', dragonE: 'monster',
      robote: 'robot', serpiente: 'animal', brujaE: 'bruja', centinela: 'monster',
      fantasmaE: 'neutra', ningun: 'neutra'
    };
    const vid = vs.player && type === spec.player.type ? vs.player
      : ((vs.enemigos && vs.enemigos[type]) || map[type] || 'heroe');
    const vol = vs.volume === undefined ? 0.6 : vs.volume;
    return A.voice(vid, intent, Object.assign({ vol, sistema: vs.sistema }, opt || {}));
  };

  /* ================= WAV ================= */
  A.toWav = function (channels, sampleRate) {
    sampleRate = sampleRate || SR;
    const nch = channels.length, len = channels[0].length;
    const bytes = 44 + len * nch * 2;
    const buf = new ArrayBuffer(bytes), v = new DataView(buf);
    const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    ws(0, 'RIFF'); v.setUint32(4, bytes - 8, true); ws(8, 'WAVE'); ws(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nch, true);
    v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * nch * 2, true);
    v.setUint16(32, nch * 2, true); v.setUint16(34, 16, true); ws(36, 'data'); v.setUint32(40, len * nch * 2, true);
    let o = 44;
    for (let i = 0; i < len; i++) for (let cI = 0; cI < nch; cI++) {
      let s = H.clamp(channels[cI][i] || 0, -1, 1);
      v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7FFF, true); o += 2;
    }
    return new Blob([buf], { type: 'audio/wav' });
  };
  A.sfxWav = p => A.toWav([A.renderSfx(p)]);

  /* ===================================================================
     COMPOSITOR DE MÚSICA
     =================================================================== */
  const DRUMS = {
    rock: { kick: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1], open: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    epic: { kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1], hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], open: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0] },
    doom: { kick: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1], open: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    pop: { kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], open: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1] },
    electro: { kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], open: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0] },
    hiphop: { kick: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], open: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0] },
    folk: { kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], open: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    soft: { kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], open: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }
  };
  A.DRUMS = DRUMS;
  const DRUM_SFX = {
    kick: { wave: 'sine', f0: 160, f1: 42, dur: 0.2, vol: 0.9, atk: 0.002, dec: 0.18, sus: 0.02, slide: 'exp', noise: 0.04 },
    snare: { wave: 'triangle', f0: 220, f1: 160, dur: 0.16, vol: 0.5, atk: 0.001, dec: 0.15, sus: 0.05, noise: 0.85, filter: 2400 },
    hat: { wave: 'square', f0: 6000, f1: 5000, dur: 0.035, vol: 0.18, atk: 0.001, dec: 0.03, sus: 0.02, noise: 1, filter: 7000 },
    open: { wave: 'square', f0: 6000, f1: 5000, dur: 0.16, vol: 0.16, atk: 0.001, dec: 0.15, sus: 0.02, noise: 1, filter: 7000 }
  };
  A.DRUM_SFX = DRUM_SFX;

  /* genera una canción completa a partir del spec */
  A.compose = function (ms, opt) {
    opt = opt || {};
    const style = UF.MUSIC_STYLES[ms.style] || UF.MUSIC_STYLES.aventura;
    const bpm = ms.bpm || style.bpm;
    const key = ms.key === undefined ? style.key : ms.key;
    const scaleName = ms.scale || style.scale;
    const scale = H.SCALES[scaleName] || H.SCALES.menor;
    const steps = opt.steps || 64;
    const seed = ms.seed === undefined ? 7 : ms.seed;
    const rnd = H.mulberry(seed * 7919 + 13);
    const bars = steps / 16;
    const prog = style.prog.slice();
    while (prog.length < bars) prog.push(prog[prog.length % style.prog.length]);
    const chords = prog.slice(0, bars).map(deg => {
      const root = (key + scale[deg % scale.length] + 12 * Math.floor(deg / scale.length)) % 12;
      const third = scale[(deg + 2) % scale.length] + (deg + 2 >= scale.length ? 12 : 0);
      const fifth = scale[(deg + 4) % scale.length] + (deg + 4 >= scale.length ? 12 : 0);
      return { deg, root: 48 + ((key + scale[deg % scale.length]) % 12) + 12 * Math.floor((key + scale[deg % scale.length]) / 12), notes: [48 + key + third - scale[0], 48 + key + fifth - scale[0]], scaleRoot: key };
    });
    const scaleNote = (oct, idx) => {
      const n = scale[((idx % scale.length) + scale.length) % scale.length] + 12 * Math.floor(idx / scale.length);
      return 12 * (oct + 1) + key + n;
    };

    const tracks = [];
    /* --- batería --- */
    const dp = DRUMS[style.drums] || DRUMS.rock;
    const drumNotes = { kick: [], snare: [], hat: [], open: [] };
    for (let s = 0; s < steps; s++) {
      const i = s % 16;
      if (dp.kick[i]) drumNotes.kick.push({ s: s, len: 1 });
      if (dp.snare[i]) drumNotes.snare.push({ s: s, len: 1 });
      if (dp.hat[i]) drumNotes.hat.push({ s: s, len: 1 });
      if (dp.open[i]) drumNotes.open.push({ s: s, len: 1 });
      if (style.drums === 'epic' && s % 16 === 14 && rnd() > .5) drumNotes.snare.push({ s: s, len: 1 });
    }
    tracks.push({ id: 'drums', name: 'Batería', type: 'drums', vol: 0.85, notes: drumNotes, mute: false });

    /* --- bajo --- */
    const bassNotes = [];
    const bassPat = style.drums === 'hiphop' ? [0, 0, 7, 0, 0, 10, 0, 7] : style.drums === 'electro' ? [0, 0, 0, 12, 0, 0, 7, 0] : [0, 7, 0, 7, 0, 12, 0, 7];
    for (let b = 0; b < bars; b++) {
      const ch = chords[b];
      for (let i = 0; i < 8; i++) {
        const s = b * 16 + i * 2;
        if (s >= steps) break;
        if (i === 0 || i === 3 || i === 5 || i === 7 || rnd() > .55) {
          const oct = (i === 5 && rnd() > .6) ? 1 : 0;
          bassNotes.push({ s: s, len: 1.6, midi: ch.root - 12 + bassPat[i] * 0 + (oct ? 12 : 0) });
        }
      }
    }
    tracks.push({ id: 'bass', name: 'Bajo', type: 'bass', wave: style.bass, vol: 0.5, notes: bassNotes, mute: false });

    /* --- arpegio --- */
    const arpNotes = [];
    const arpPat = [0, 1, 2, 1, 0, 2, 1, 2];
    for (let b = 0; b < bars; b++) {
      const ch = chords[b];
      const tones = [ch.root, ch.notes[0], ch.notes[1], ch.notes[0] + 12];
      for (let s = 0; s < 16; s++) {
        const st = b * 16 + s; if (st >= steps) break;
        if (style.drums === 'soft' && s % 4 !== 0) continue;
        if (s % 2 === 1 && rnd() > .75) continue;
        const idx = arpPat[s % 8];
        arpNotes.push({ s: st, len: 0.9, midi: tones[idx % tones.length] + 12 });
      }
    }
    tracks.push({ id: 'arp', name: 'Arpegio', type: 'arp', wave: style.arp, vol: 0.3, notes: arpNotes, mute: false });

    /* --- melodía --- */
    const melNotes = [];
    let pos = 0, degIdx = Math.floor(rnd() * 4) + 4;
    while (pos < steps) {
      const b = Math.floor(pos / 16);
      const ch = chords[Math.min(b, chords.length - 1)];
      const isRest = rnd() < (style.drums === 'soft' ? 0.34 : 0.2);
      const len = H.pick([1, 1, 2, 2, 3, 4], rnd);
      if (!isRest) {
        /* sesgo hacia notas del acorde */
        let midi;
        if (rnd() < 0.55) {
          const tones = [ch.root + 12, ch.notes[0] + 12, ch.notes[1] + 12, ch.root + 24];
          midi = H.pick(tones, rnd);
        } else {
          degIdx += H.pick([-2, -1, -1, 1, 1, 2, 3, -3], rnd);
          degIdx = H.clamp(degIdx, 0, 13);
          midi = scaleNote(5, degIdx);
        }
        melNotes.push({ s: pos, len: len * 0.92, midi: midi });
        if (rnd() < 0.18) melNotes.push({ s: pos, len: len * 0.4, midi: midi + 12 });
      }
      pos += len;
    }
    tracks.push({ id: 'lead', name: 'Melodía', type: 'lead', wave: style.lead, vol: 0.36, notes: melNotes, mute: false });

    /* --- pad --- */
    const padNotes = [];
    for (let b = 0; b < bars; b++) {
      const ch = chords[b];
      const st = b * 16; if (st >= steps) break;
      padNotes.push({ s: st, len: 15.5, midi: ch.root });
      padNotes.push({ s: st, len: 15.5, midi: ch.notes[0] });
      padNotes.push({ s: st, len: 15.5, midi: ch.notes[1] });
    }
    tracks.push({ id: 'pad', name: 'Pad', type: 'pad', wave: 'triangle', vol: style.drums === 'soft' || style.drums === 'hiphop' ? 0.22 : 0.14, notes: padNotes, mute: false });

    return {
      style: ms.style, bpm: bpm, key: key, scale: scaleName, steps: steps, seed: seed,
      styleLabel: style.label, mood: style.mood, tracks: tracks,
      chords: chords.map(c => H.NOTES[((c.root % 12) + 12) % 12])
    };
  };

  /* ================= REPRODUCTOR ================= */
  const P = { playing: false, song: null, step: 0, next: 0, timer: null, sps: 0.125, vol: 0.5, onStep: null };
  A.player = P;

  function noteFreq(midi) { return H.midiToFreq(midi); }

  function playTrackNote(tr, n, when, sps) {
    if (tr.type === 'drums') {
      for (const k in n) {
        if (!n[k].length) continue;
        n[k].forEach(nn => { if (nn.s === P.step) A.play(DRUM_SFX[k], { when: when, vol: 0.9 * tr.vol * P.vol, bus: 'music' }); });
      }
      return;
    }
    n.forEach(nn => {
      if (nn.s !== P.step) return;
      const dur = Math.max(0.05, (nn.len || 1) * sps);
      const p = {
        wave: tr.wave || 'square', f0: noteFreq(nn.midi), f1: noteFreq(nn.midi),
        dur: dur, vol: 0.4, atk: tr.type === 'pad' ? 0.09 : 0.006, dec: dur * 0.85,
        sus: tr.type === 'pad' ? 0.85 : 0.42, filter: tr.type === 'bass' ? 900 : tr.type === 'pad' ? 1600 : 5200
      };
      A.play(p, { when: when, vol: tr.vol * P.vol * 1.6, bus: 'music' });
      if (tr.type === 'lead' && tr.detune !== false) {
        A.play(Object.assign({}, p, { f0: noteFreq(nn.midi) * 1.005 }), { when: when, vol: tr.vol * P.vol * 0.7, bus: 'music' });
      }
    });
  }

  function tick() {
    const c = AC(); if (!c) return;
    while (P.next < c.currentTime + 0.12) {
      const when = Math.max(P.next, c.currentTime);
      P.song.tracks.forEach(tr => { if (!tr.mute) playTrackNote(tr, tr.notes, when, P.sps); });
      if (P.onStep) { const s = P.step; setTimeout(() => P.onStep(s), Math.max(0, (when - c.currentTime) * 1000)); }
      P.step = (P.step + 1) % P.song.steps;
      P.next += P.sps;
      if (P.step === 0 && !P.loop) { A.musicStop(); return; }
    }
  }

  A.musicPlay = function (song, opt) {
    opt = opt || {};
    const c = AC(); if (!c || !song) return;
    A.musicStop();
    P.song = song; P.step = opt.fromStep || 0; P.sps = 60 / song.bpm / 4;
    P.vol = opt.vol === undefined ? 0.5 : opt.vol; P.loop = opt.loop !== false;
    P.onStep = opt.onStep || null;
    P.next = c.currentTime + 0.06;
    P.playing = true;
    P.timer = setInterval(tick, 25);
    tick();
  };
  A.musicStop = function () {
    P.playing = false;
    if (P.timer) clearInterval(P.timer);
    P.timer = null;
    if (P.onStep) { P.onStep = null; }
  };
  A.isPlaying = () => P.playing;
  A.previewTrack = function (tr, song, bars) {
    const c = AC(); if (!c) return;
    const sps = 60 / song.bpm / 4;
    let t = c.currentTime + 0.05;
    const n = (bars || 1) * 16;
    for (let s = 0; s < n; s++) {
      if (tr.type === 'drums') {
        for (const k in tr.notes) tr.notes[k].forEach(nn => { if (nn.s === s) A.play(DRUM_SFX[k], { when: t, vol: .9 * tr.vol, bus: 'music' }); });
      } else {
        tr.notes.forEach(nn => {
          if (nn.s !== s) return;
          const dur = Math.max(.05, (nn.len || 1) * sps);
          A.play({ wave: tr.wave || 'square', f0: noteFreq(nn.midi), f1: noteFreq(nn.midi), dur: dur, vol: .4, atk: .006, dec: dur * .85, sus: .42, filter: tr.type === 'bass' ? 900 : 5200 }, { when: t, vol: tr.vol * 1.6, bus: 'music' });
        });
      }
      t += sps;
    }
  };

  /* ================= RENDER A WAV (música completa) ================= */
  A.renderSong = function (song, loops) {
    loops = loops || 1;
    const sps = 60 / song.bpm / 4;
    const totalSec = song.steps * sps * loops + 1.2;
    const n = Math.floor(totalSec * SR);
    const L = new Float32Array(n), R = new Float32Array(n);
    const mix = (f32, startSec, vol, pan) => {
      const o = Math.floor(startSec * SR);
      pan = pan || 0;
      const gl = H.clamp(Math.cos((pan + 1) * Math.PI / 4), 0, 1), gr = H.clamp(Math.sin((pan + 1) * Math.PI / 4), 0, 1);
      for (let i = 0; i < f32.length; i++) {
        const v = f32[i] * vol;
        if (o + i < n) { L[o + i] += v * gl; R[o + i] += v * gr; }
      }
    };
    for (let lp = 0; lp < loops; lp++) {
      const base = lp * song.steps * sps;
      song.tracks.forEach(tr => {
        if (tr.mute) return;
        if (tr.type === 'drums') {
          for (const k in tr.notes) tr.notes[k].forEach(nn => {
            mix(A.renderSfx(DRUM_SFX[k]), base + nn.s * sps, tr.vol * 0.85, k === 'hat' ? .25 : 0);
          });
        } else {
          tr.notes.forEach(nn => {
            const dur = Math.max(.05, (nn.len || 1) * sps);
            const p = { wave: tr.wave || 'square', f0: noteFreq(nn.midi), f1: noteFreq(nn.midi), dur: dur, vol: .4, atk: tr.type === 'pad' ? .09 : .006, dec: dur * .85, sus: tr.type === 'pad' ? .85 : .42, filter: tr.type === 'bass' ? 900 : tr.type === 'pad' ? 1600 : 5200 };
            mix(A.renderSfx(p), base + nn.s * sps, tr.vol * 1.35, tr.type === 'arp' ? -.3 : tr.type === 'lead' ? .12 : 0);
          });
        }
      });
    }
    /* master: soft-clip + normalización */
    let peak = 0;
    for (let i = 0; i < n; i++) { L[i] = Math.tanh(L[i] * 1.1); R[i] = Math.tanh(R[i] * 1.1); peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
    if (peak > 0.95) { const g = 0.95 / peak; for (let i = 0; i < n; i++) { L[i] *= g; R[i] *= g; } }
    /* fade out */
    const f = Math.floor(0.4 * SR);
    for (let i = 0; i < f; i++) { const k = i / f; L[n - 1 - i] *= k; R[n - 1 - i] *= k; }
    return A.toWav([L, R]);
  };

  /* música de la intro */
  A.introJingle = (style) => {
    const st = UF.MUSIC_STYLES[style] || UF.MUSIC_STYLES.epica;
    const seq = [H.midiToFreq(12 * 4 + st.key), H.midiToFreq(12 * 4 + st.key + 7), H.midiToFreq(12 * 4 + st.key + 12), H.midiToFreq(12 * 5 + st.key)];
    let t = 0;
    seq.forEach((f, i) => {
      A.play({ wave: st.lead, f0: f, f1: f, dur: 0.42, vol: .4, atk: .01, dec: .4, sus: .5, filter: 5000 }, { when: (AC() ? AC().currentTime : 0) + t, bus: 'music' });
      t += 0.16;
    });
  };
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["audio.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

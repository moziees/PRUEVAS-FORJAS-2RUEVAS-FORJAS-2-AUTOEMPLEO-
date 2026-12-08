/* ===================================================================
   ULTRAFORGE · store.js — modelo de datos (GameSpec), temas y persistencia
   =================================================================== */
(()=>{
  const __UF_FACTORY = function (W) {
  'use strict';
  const H = W.H;
  const KEY = 'ultraforge.project.v1';
  const CFG = 'ultraforge.config.v1';

  /* ---------------- TEMAS VISUALES ---------------- */
  const THEMES = {
    bosque: { id: 'bosque', label: '🌲 Bosque', sky: ['#79c6ff', '#dff3ff'], horizon: '#bfe6a8', fog: '#a8d8c0', fogDensity: 0.0055, sun: '#fff6d8', sunInt: 1.35, ambient: '#8fb8d8', ambInt: 0.62, ground: '#4f9a3c', ground2: '#2f6a26', rock: '#6b6152', water: '#2b7fb8', props: ['tree', 'bush', 'rock', 'flower', 'mushroom'], terrain: 'hills', tex: 'grass', music: 'aventura', mood: 'alegre', light: 1.0 },
    espacio: { id: 'espacio', label: '🚀 Espacio', sky: ['#04030f', '#1a1147'], horizon: '#3a1f6e', fog: '#08061a', fogDensity: 0.006, sun: '#cfe4ff', sunInt: 1.5, ambient: '#3c2f7a', ambInt: 0.5, ground: '#4b4760', ground2: '#2a2740', rock: '#6a6480', water: '#2ee6d6', props: ['crystal', 'rock', 'antenna', 'meteor'], terrain: 'craters', tex: 'metal', music: 'epica', mood: 'misterioso', light: 0.85 },
    castillo: { id: 'castillo', label: '🏰 Castillo', sky: ['#4a5a80', '#c9b48a'], horizon: '#6a6152', fog: '#5a6076', fogDensity: 0.008, sun: '#ffd9a0', sunInt: 1.1, ambient: '#5b6a90', ambInt: 0.55, ground: '#5c6070', ground2: '#3b3f4c', rock: '#7b7f8c', water: '#2c5c7a', props: ['tower', 'ruin', 'banner', 'rock', 'torch'], terrain: 'plains', tex: 'brick', music: 'medieval', mood: 'epico', light: 0.95 },
    desierto: { id: 'desierto', label: '🏜️ Desierto', sky: ['#ffd9a0', '#fff0cf'], horizon: '#e6c48a', fog: '#e8d3a8', fogDensity: 0.005, sun: '#fff2cc', sunInt: 1.6, ambient: '#d9b98a', ambInt: 0.7, ground: '#e0bd7c', ground2: '#c39c5c', rock: '#a8825a', water: '#3fb9c9', props: ['cactus', 'rock', 'ruin', 'skull', 'palm'], terrain: 'dunes', tex: 'sand', music: 'aventura', mood: 'calido', light: 1.15 },
    nieve: { id: 'nieve', label: '❄️ Nieve', sky: ['#a9cbe8', '#eaf4ff'], horizon: '#dceaf5', fog: '#d8e6f2', fogDensity: 0.009, sun: '#ffffff', sunInt: 1.25, ambient: '#9db8d8', ambInt: 0.8, ground: '#eef5fb', ground2: '#c8d8e8', rock: '#8b96a8', water: '#3f8fc9', props: ['pine', 'rock', 'snowman', 'tree_dead'], terrain: 'hills', tex: 'snow', music: 'relajante', mood: 'frio', light: 1.1 },
    volcan: { id: 'volcan', label: '🌋 Volcán / Infierno', sky: ['#2a0a08', '#8c2a10'], horizon: '#c14a12', fog: '#3a1108', fogDensity: 0.016, sun: '#ff7a3c', sunInt: 1.0, ambient: '#6a2010', ambInt: 0.55, ground: '#3a2a26', ground2: '#241a18', rock: '#4a3a34', water: '#ff5a1e', props: ['rock', 'torch', 'skull', 'spike', 'lava_fountain'], terrain: 'rough', tex: 'rock', music: 'tensa', mood: 'oscuro', light: 0.7 },
    ciudad: { id: 'ciudad', label: '🏙️ Ciudad', sky: ['#2b3a63', '#8a6a9a'], horizon: '#3a3a52', fog: '#2c3350', fogDensity: 0.01, sun: '#ffd0a0', sunInt: 1.05, ambient: '#4a5a8a', ambInt: 0.6, ground: '#3c3f4a', ground2: '#2a2c34', rock: '#5a5f6c', water: '#2b7fb8', props: ['building', 'lamp', 'car', 'crate', 'antenna'], terrain: 'plains', tex: 'concrete', music: 'urbana', mood: 'nocturno', light: 0.85 },
    mar: { id: 'mar', label: '🏝️ Isla / Mar', sky: ['#59c1ff', '#e0f6ff'], horizon: '#2b8fd0', fog: '#8fd0e8', fogDensity: 0.005, sun: '#fff8e0', sunInt: 1.45, ambient: '#8fbcd8', ambInt: 0.68, ground: '#e8d9a8', ground2: '#c9b582', rock: '#8a8474', water: '#1f7fc4', props: ['palm', 'rock', 'crate', 'flower', 'boat'], terrain: 'island', tex: 'sand', music: 'relajante', mood: 'alegre', light: 1.1 },
    submarino: { id: 'submarino', label: '🌊 Submarino', sky: ['#04263f', '#0a5c86'], horizon: '#083a58', fog: '#063049', fogDensity: 0.03, sun: '#9fe8ff', sunInt: 0.7, ambient: '#1f6a9a', ambInt: 0.75, ground: '#c9b582', ground2: '#8a8464', rock: '#5a6a72', water: '#1f7fc4', props: ['coral', 'rock', 'seaweed', 'bubble'], terrain: 'seabed', tex: 'sand', music: 'relajante', mood: 'misterioso', light: 0.6 },
    cueva: { id: 'cueva', label: '🕳️ Cueva', sky: ['#0a0a10', '#151520'], horizon: '#101018', fog: '#08080e', fogDensity: 0.035, sun: '#9ab0d0', sunInt: 0.5, ambient: '#2a2a44', ambInt: 0.5, ground: '#3c3a44', ground2: '#26242e', rock: '#4a4854', water: '#2b6a8a', props: ['crystal', 'rock', 'mushroom', 'torch', 'stalactite'], terrain: 'cave', tex: 'rock', music: 'tensa', mood: 'oscuro', light: 0.45 },
    fabrica: { id: 'fabrica', label: '🏭 Fábrica / Sci-fi', sky: ['#1a2230', '#4a5a70'], horizon: '#2a3240', fog: '#232c3a', fogDensity: 0.012, sun: '#d8e8ff', sunInt: 1.1, ambient: '#4a6a8a', ambInt: 0.6, ground: '#4a5058', ground2: '#33383e', rock: '#6a7078', water: '#3fe0c9', props: ['pipe', 'crate', 'antenna', 'lamp', 'gear'], terrain: 'plains', tex: 'metal', music: 'industrial', mood: 'frio', light: 0.9 },
    dulce: { id: 'dulce', label: '🍭 Dulce / Cartoon', sky: ['#ffd6ec', '#c6f0ff'], horizon: '#ffe6f5', fog: '#ffe0f0', fogDensity: 0.006, sun: '#fff8e0', sunInt: 1.3, ambient: '#ffb8d8', ambInt: 0.8, ground: '#7ed957', ground2: '#5cb83c', rock: '#e8a0c8', water: '#7ad8ff', props: ['candy', 'lollipop', 'cloud', 'flower', 'mushroom'], terrain: 'hills', tex: 'grass', music: 'divertida', mood: 'divertido', light: 1.15 },
    halloween: { id: 'halloween', label: '🎃 Halloween', sky: ['#1b1030', '#6a3a2a'], horizon: '#3a2050', fog: '#2a1a3a', fogDensity: 0.02, sun: '#ffa040', sunInt: 0.8, ambient: '#5a3a8a', ambInt: 0.55, ground: '#3a4a2a', ground2: '#26301c', rock: '#4a4450', water: '#3a5a4a', props: ['tree_dead', 'pumpkin', 'tomb', 'skull', 'crow'], terrain: 'hills', tex: 'grass', music: 'tensa', mood: 'oscuro', light: 0.6 },
    neon: { id: 'neon', label: '🌆 Neón / Cyber', sky: ['#0a0420', '#2a0a4a'], horizon: '#ff2a6a', fog: '#14062a', fogDensity: 0.014, sun: '#ff5ac8', sunInt: 0.9, ambient: '#3a1a8a', ambInt: 0.7, ground: '#1a1030', ground2: '#100a20', rock: '#3a2a6a', water: '#00ffe0', props: ['neon_tower', 'antenna', 'crate', 'lamp', 'hologram'], terrain: 'grid', tex: 'tech', music: 'industrial', mood: 'nocturno', light: 0.7 },
    granja: { id: 'granja', label: '🐿️ Granja / Campo', sky: ['#8fd0ff', '#e8f8ff'], horizon: '#cfe8a0', fog: '#c8e0d0', fogDensity: 0.005, sun: '#fff6d8', sunInt: 1.4, ambient: '#a0c8e0', ambInt: 0.7, ground: '#7cb342', ground2: '#5a8c2a', rock: '#8a8474', water: '#3f9fd0', props: ['tree', 'fence', 'bush', 'hay', 'barn'], terrain: 'plains', tex: 'grass', music: 'divertida', mood: 'alegre', light: 1.1 },
    militar: { id: 'militar', label: '🪖 Militar / Guerra', sky: ['#5a6070', '#a09880'], horizon: '#6a6050', fog: '#5a5a4a', fogDensity: 0.014, sun: '#ffe0b0', sunInt: 1.0, ambient: '#6a7060', ambInt: 0.55, ground: '#6a6a4a', ground2: '#4a4a34', rock: '#7a7a6a', water: '#4a6a5a', props: ['sandbag', 'crate', 'barrel', 'tower', 'fence'], terrain: 'rough', tex: 'concrete', music: 'tensa', mood: 'serio', light: 0.9 },
    medieval: { id: 'medieval', label: '⚔️ Medieval', sky: ['#6a8ab0', '#d8e0e8'], horizon: '#7a8a6a', fog: '#8a9aa8', fogDensity: 0.008, sun: '#fff0d0', sunInt: 1.25, ambient: '#7a8aa8', ambInt: 0.6, ground: '#6a8a4a', ground2: '#4a6a34', rock: '#8a8478', water: '#3a7aa8', props: ['tower', 'ruin', 'tree', 'banner', 'tomb'], terrain: 'hills', tex: 'grass', music: 'medieval', mood: 'epico', light: 1.0 }
  };

  /* ---------------- CATÁLOGOS ---------------- */
  const PLAYERS = {
    heroe: { id: 'heroe', label: '🦸 Héroe', color: '#3fa9ff', accent: '#ffd24a', scale: 1 },
    soldado: { id: 'soldado', label: '🪖 Soldado', color: '#5a7a4a', accent: '#c8b060', scale: 1 },
    mago: { id: 'mago', label: '🧙 Mago', color: '#7c5cff', accent: '#00e5ff', scale: 1 },
    ninja: { id: 'ninja', label: '🥷 Ninja', color: '#2a2a38', accent: '#ff3d81', scale: 0.95 },
    robot: { id: 'robot', label: '🤖 Robot', color: '#b8c4d8', accent: '#00e5ff', scale: 1.05 },
    ardilla: { id: 'ardilla', label: '🐿️ Ardilla', color: '#b5651d', accent: '#f0d0a0', scale: 0.8 },
    pajaro: { id: 'pajaro', label: '🐦 Pájaro', color: '#ff5a5a', accent: '#ffd24a', scale: 0.7 },
    cerdo: { id: 'cerdo', label: '🐷 Cerdo', color: '#7ed957', accent: '#f0a0b0', scale: 0.9 },
    gato: { id: 'gato', label: '🐱 Gato', color: '#f0a03c', accent: '#fff0d0', scale: 0.8 },
    perro: { id: 'perro', label: '🐶 Perro', color: '#c89a5a', accent: '#fff0d0', scale: 0.9 },
    dragon: { id: 'dragon', label: '🐉 Dragón', color: '#4ac44a', accent: '#ffd24a', scale: 1.3 },
    alien: { id: 'alien', label: '👽 Alien', color: '#7ae07a', accent: '#00ffcc', scale: 0.95 },
    caballero: { id: 'caballero', label: '🛡️ Caballero', color: '#9aa8c0', accent: '#ffd24a', scale: 1.05 },
    coche: { id: 'coche', label: '🏎️ Coche', color: '#e02a2a', accent: '#222', scale: 1 },
    nave: { id: 'nave', label: '🛸 Nave', color: '#c0d0e8', accent: '#00e5ff', scale: 1.1 },
    fantasma: { id: 'fantasma', label: '👻 Fantasma', color: '#e8f0ff', accent: '#8ab0ff', scale: 1 },
    mono: { id: 'mono', label: '🐵 Mono', color: '#8a5a2a', accent: '#e0c090', scale: 0.9 },
    bola: { id: 'bola', label: '⚽ Bola', color: '#ffffff', accent: '#222', scale: 0.8 },
    astronauta: { id: 'astronauta', label: '🚀 Astronauta', color: '#d8e4f2', accent: '#ff5a3c', scale: 1 },
    exploradora: { id: 'exploradora', label: '🧭 Exploradora', color: '#e8c07a', accent: '#6a4a2a', scale: 1 },
    pirata: { id: 'pirata', label: '🏴‍☠️ Pirata', color: '#c8342a', accent: '#2a2a34', scale: 1.05 },
    robotico: { id: 'robotico', label: '🛰️ Androide', color: '#9aa8c0', accent: '#00ffa0', scale: 1.05 },
    nininja: { id: 'nininja', label: '🥷 Ninja oscuro', color: '#1a1a24', accent: '#7c5cff', scale: 0.95 },
    druida: { id: 'druida', label: '🌿 Druida', color: '#4f9a3c', accent: '#ffe066', scale: 1 },
    hechicera: { id: 'hechicera', label: '🧚 Hada', color: '#ff9ae0', accent: '#7ad8ff', scale: 0.85 }
  };

  const ENEMIES = {
    slime: { id: 'slime', label: '🟢 Slime', color: '#5ce05c', hp: 1, speed: 1.6, dmg: 1, score: 100, size: 0.8, ai: 'chase' },
    goblin: { id: 'goblin', label: '👺 Goblin', color: '#6aa832', hp: 2, speed: 2.4, dmg: 1, score: 150, size: 0.9, ai: 'patrol' },
    dragon: { id: 'dragon', label: '🐉 Dragón', color: '#c8342a', hp: 12, speed: 2.0, dmg: 2, score: 1000, size: 1.8, ai: 'fly' },
    robot: { id: 'robot', label: '🤖 Robot', color: '#a8b8cc', hp: 5, speed: 2.2, dmg: 1, score: 300, size: 1.1, ai: 'patrol' },
    fantasma: { id: 'fantasma', label: '👻 Fantasma', color: '#dce8ff', hp: 3, speed: 1.8, dmg: 1, score: 200, size: 1.0, ai: 'chase' },
    zombie: { id: 'zombie', label: '🧟 Zombi', color: '#7a9a5a', hp: 4, speed: 1.2, dmg: 1, score: 200, size: 1.0, ai: 'chase' },
    demonio: { id: 'demonio', label: '👹 Demonio', color: '#c0392b', hp: 8, speed: 2.6, dmg: 2, score: 400, size: 1.2, ai: 'chase' },
    imp: { id: 'imp', label: '😈 Imp', color: '#a86432', hp: 3, speed: 2.8, dmg: 1, score: 150, size: 0.95, ai: 'shoot' },
    caco: { id: 'caco', label: '🔴 Cacodemonio', color: '#d0403a', hp: 7, speed: 1.6, dmg: 2, score: 350, size: 1.3, ai: 'fly' },
    soldado: { id: 'soldadoE', label: '🪖 Soldado enemigo', color: '#6a6a4a', hp: 3, speed: 2.0, dmg: 1, score: 120, size: 1.0, ai: 'shoot' },
    cerdo: { id: 'cerdoE', label: '🐷 Cerdo', color: '#7ed957', hp: 2, speed: 0, dmg: 0, score: 500, size: 0.85, ai: 'static' },
    pajaro: { id: 'pajaroE', label: '🐦 Pájaro', color: '#ff5a5a', hp: 1, speed: 0, dmg: 0, score: 300, size: 0.6, ai: 'static' },
    ardilla: { id: 'ardillaE', label: '🐿️ Ardilla', color: '#b5651d', hp: 2, speed: 0, dmg: 0, score: 400, size: 0.75, ai: 'static' },
    murcielago: { id: 'murcielago', label: '🦇 Murciélago', color: '#6a4a8a', hp: 1, speed: 3.0, dmg: 1, score: 120, size: 0.6, ai: 'fly' },
    araña: { id: 'arana', label: '🕷️ Araña', color: '#2a2a2a', hp: 2, speed: 2.8, dmg: 1, score: 140, size: 0.7, ai: 'chase' },
    lobo: { id: 'lobo', label: '🐺 Lobo', color: '#6a6a72', hp: 4, speed: 3.4, dmg: 2, score: 250, size: 1.0, ai: 'chase' },
    jefe: { id: 'jefe', label: '💀 Jefe final', color: '#8a2ae0', hp: 30, speed: 1.8, dmg: 3, score: 5000, size: 2.6, ai: 'boss' },
    torreta: { id: 'torreta', label: '🔫 Torreta', color: '#8a9aa8', hp: 6, speed: 0, dmg: 1, score: 250, size: 0.9, ai: 'shoot' },
    bomba: { id: 'bomba', label: '💣 Bomba', color: '#222', hp: 1, speed: 0, dmg: 3, score: 80, size: 0.6, ai: 'static' },
    cangrejo: { id: 'cangrejo', label: '🦀 Cangrejo', color: '#e0503a', hp: 2, speed: 1.4, dmg: 1, score: 130, size: 0.7, ai: 'patrol' },
    calabaza: { id: 'calabaza', label: '🎃 Calabaza', color: '#ff8a1e', hp: 3, speed: 1.6, dmg: 1, score: 160, size: 0.9, ai: 'chase' },
    robote: { id: 'robote', label: '🤖 Robote', color: '#7c8aa0', hp: 4, speed: 2.4, dmg: 1, score: 280, size: 1.0, ai: 'patrol' },
    serpiente: { id: 'serpiente', label: '🐍 Serpiente', color: '#3aa85a', hp: 2, speed: 2.2, dmg: 1, score: 170, size: 0.8, ai: 'patrol' },
    brujaE: { id: 'brujaE', label: '🧙 Bruja', color: '#7c3a8a', hp: 5, speed: 1.7, dmg: 2, score: 320, size: 1.05, ai: 'shoot' },
    centinela: { id: 'centinela', label: '🗿 Centinela', color: '#6a6a78', hp: 10, speed: 0.9, dmg: 2, score: 450, size: 1.4, ai: 'chase' },
    fantasmaE: { id: 'fantasmaE', label: '👻 Espectro', color: '#c8b0ff', hp: 4, speed: 2.5, dmg: 2, score: 380, size: 1.05, ai: 'fly' },
    ningun: { id: 'ningun', label: '👻 Sin silueta', color: '#c8d0dc', hp: 1, speed: 0, dmg: 0, score: 250, size: 0.7, ai: 'static' }
  };

  const WEAPONS = {
    bellota: { id: 'bellota', label: '🌰 Tirachinas de bellotas', proj: 'acorn', speed: 34, gravity: 0.85, dmg: 3, ammo: 8, rof: 0.9, type: 'slingshot', sfx: 'shoot' },
    piedra: { id: 'piedra', label: '🪨 Honda de piedras', proj: 'stone', speed: 36, gravity: 0.9, dmg: 4, ammo: 6, rof: 1.0, type: 'slingshot', sfx: 'shoot' },
    huevo: { id: 'huevo', label: '🥚 Lanzahuevos', proj: 'egg', speed: 30, gravity: 0.8, dmg: 2, ammo: 10, rof: 0.7, type: 'slingshot', sfx: 'shoot' },
    bala: { id: 'bala', label: '🔫 Pistola', proj: null, speed: 0, gravity: 0, dmg: 2, ammo: 60, rof: 0.28, type: 'hitscan', sfx: 'shoot' },
    escopeta: { id: 'escopeta', label: '💥 Escopeta', proj: null, speed: 0, gravity: 0, dmg: 2, ammo: 24, rof: 0.75, type: 'shotgun', pellets: 7, sfx: 'boom' },
    plasma: { id: 'plasma', label: '⚡ Rifle de plasma', proj: 'plasma', speed: 46, gravity: 0, dmg: 3, ammo: 80, rof: 0.14, type: 'projectile', sfx: 'laser' },
    cohete: { id: 'cohete', label: '🚀 Lanzacohetes', proj: 'rocket', speed: 26, gravity: 0.15, dmg: 12, ammo: 10, rof: 1.1, type: 'projectile', splash: 3.4, sfx: 'rocket' },
    motosierra: { id: 'motosierra', label: '🪚 Motosierra', proj: null, speed: 0, gravity: 0, dmg: 6, ammo: Infinity, rof: 0.35, type: 'melee', range: 2.4, sfx: 'hit' },
    puños: { id: 'punos', label: '👊 Puños', proj: null, speed: 0, gravity: 0, dmg: 1, ammo: Infinity, rof: 0.4, type: 'melee', range: 1.9, sfx: 'hit' },
    varita: { id: 'varita', label: '✨ Varita mágica', proj: 'star', speed: 30, gravity: 0.2, dmg: 3, ammo: 40, rof: 0.3, type: 'projectile', sfx: 'power' },
    arco: { id: 'arco', label: '🏹 Arco y flechas', proj: 'arrow', speed: 40, gravity: 0.5, dmg: 4, ammo: 20, rof: 0.6, type: 'projectile', sfx: 'shoot' },
    rayo: { id: 'rayo', label: '⚡ Rayo', proj: null, speed: 0, gravity: 0, dmg: 5, ammo: 30, rof: 0.5, type: 'hitscan', sfx: 'laser' }
  };

  const STRUCTURES = {
    torre: { id: 'torre', label: '🗼 Torre', w: 3, h: 9, d: 3, block: 'stone', pattern: 'tower' },
    muro: { id: 'muro', label: '🧱 Muro', w: 8, h: 4, d: 1, block: 'brick', pattern: 'wall' },
    castillo: { id: 'castillo', label: '🏰 Castillo', w: 9, h: 11, d: 9, block: 'stone', pattern: 'castle' },
    casa: { id: 'casa', label: '🏠 Casa', w: 5, h: 5, d: 5, block: 'wood', pattern: 'house' },
    piramide: { id: 'piramide', label: '🔺 Pirámide', w: 9, h: 7, d: 9, block: 'sand', pattern: 'pyramid' },
    puente: { id: 'puente', label: '🌉 Puente', w: 12, h: 1, d: 3, block: 'wood', pattern: 'bridge' },
    templo: { id: 'templo', label: '🏛️ Templo', w: 9, h: 7, d: 7, block: 'marble', pattern: 'temple' },
    choza: { id: 'choza', label: '⛺ Choza', w: 4, h: 4, d: 4, block: 'wood', pattern: 'hut' },
    fabrica: { id: 'fabricaS', label: '🏭 Fábrica', w: 8, h: 7, d: 6, block: 'metal', pattern: 'factory' },
    nido: { id: 'nido', label: '🪹 Nido gigante', w: 5, h: 4, d: 5, block: 'wood', pattern: 'nest' },
    montana: { id: 'montana', label: '⛰️ Montaña', w: 12, h: 10, d: 12, block: 'stone', pattern: 'mountain' },
    fortaleza: { id: 'fortaleza', label: '🛡️ Fortaleza', w: 11, h: 8, d: 11, block: 'stone', pattern: 'fortress' },
    rascacielos: { id: 'rascacielos', label: '🏙️ Rascacielos', w: 5, h: 16, d: 5, block: 'glass', pattern: 'skyscraper' },
    granero: { id: 'granero', label: '🪵 Granero', w: 8, h: 6, d: 7, block: 'wood', pattern: 'barn' },
    silo: { id: 'silo', label: '🌾 Silo', w: 4, h: 11, d: 4, block: 'metal', pattern: 'silo' },
    molino: { id: 'molino', label: '🌬️ Molino', w: 7, h: 9, d: 7, block: 'wood', pattern: 'windmill' },
    faro: { id: 'faro', label: '🗼 Faro', w: 5, h: 12, d: 5, block: 'brick', pattern: 'lighthouse' },
    vulneta: { id: 'vulneta', label: '🌋 Volcán', w: 9, h: 12, d: 9, block: 'roca', pattern: 'volcano' },
    ponte: { id: 'ponte', label: '🌉 Pontón', w: 10, h: 3, d: 4, block: 'stone', pattern: 'pier' },
    arcada: { id: 'arcada', label: '🏛️ Arcada', w: 10, h: 5, d: 4, block: 'marble', pattern: 'arcade' },
    cabina: { id: 'cabina', label: '🛖 Cabaña', w: 5, h: 4, d: 5, block: 'wood', pattern: 'cabin' },
    torreR: { id: 'torreR', label: '🗼 Torre de agua', w: 5, h: 10, d: 5, block: 'metal', pattern: 'watertower' },
    aussa: { id: 'aussa', label: '⛲ Fuente', w: 5, h: 3, d: 5, block: 'marble', pattern: 'fountain' },
    aleatorio: { id: 'aleatorio', label: '🎲 Aleatorio', w: 6, h: 7, d: 6, block: 'mixed', pattern: 'random' }
  };

  const BLOCKS = {
    wood: { id: 'wood', label: '🪵 Madera', color: '#a9713c', hp: 2, mass: 1.0, score: 50, tex: 'wood' },
    stone: { id: 'stone', label: '🪨 Piedra', color: '#8b8b93', hp: 5, mass: 2.4, score: 100, tex: 'stone' },
    ice: { id: 'ice', label: '🧊 Hielo', color: '#9fe4ff', hp: 1, mass: 0.7, score: 40, tex: 'ice' },
    glass: { id: 'glass', label: '🪟 Cristal', color: '#bfe8ff', hp: 1, mass: 0.6, score: 30, tex: 'glass' },
    metal: { id: 'metal', label: '⚙️ Metal', color: '#9aa6b4', hp: 9, mass: 4.0, score: 180, tex: 'metal' },
    brick: { id: 'brick', label: '🧱 Ladrillo', color: '#b0563c', hp: 4, mass: 2.0, score: 90, tex: 'brick' },
    sand: { id: 'sand', label: '🏜️ Arena', color: '#e0c088', hp: 2, mass: 1.4, score: 45, tex: 'sand' },
    marble: { id: 'marble', label: '🏛️ Mármol', color: '#e8e8f0', hp: 6, mass: 2.8, score: 130, tex: 'marble' },
    gold: { id: 'gold', label: '🪙 Oro', color: '#ffc247', hp: 7, mass: 5.0, score: 400, tex: 'gold' },
    crystal: { id: 'crystal', label: '💎 Cristal mágico', color: '#7c5cff', hp: 3, mass: 1.6, score: 250, tex: 'crystal' },
    obsidiana: { id: 'obsidiana', label: '⬛ Obsidiana', color: '#2a2438', hp: 6, mass: 3.0, score: 200, tex: 'obsidian' },
    ladrillo: { id: 'ladrillo', label: '🧱 Ladrillo rojo', color: '#a04a38', hp: 4, mass: 2.0, score: 95, tex: 'brickred' },
    paja: { id: 'paja', label: '🌾 Paja', color: '#d8b45a', hp: 1, mass: 0.5, score: 30, tex: 'straw' },
    musgo: { id: 'musgo', label: '🌿 Musgo', color: '#4f8a3a', hp: 1, mass: 0.6, score: 35, tex: 'moss' },
    coral: { id: 'coral', label: '🪸 Coral', color: '#ff8a7a', hp: 2, mass: 1.0, score: 80, tex: 'coral' },
    cobre: { id: 'cobre', label: '🟠 Cobre', color: '#c07040', hp: 7, mass: 4.4, score: 210, tex: 'copper' },
    neon: { id: 'neon', label: '💡 Bloque neón', color: '#00e5ff', hp: 2, mass: 0.8, score: 160, tex: 'neon', emissive: '#00e5ff' },
    teja: { id: 'teja', label: '🏠 Teja', color: '#b05240', hp: 3, mass: 1.8, score: 85, tex: 'tile' },
    roca: { id: 'roca', label: '🪨 Roca', color: '#6b6152', hp: 6, mass: 3.2, score: 110, tex: 'rock' },
    lava: { id: 'lava', label: '🌋 Lava sólida', color: '#ff5a1e', hp: 8, mass: 3.4, score: 260, tex: 'lava', emissive: '#ff5a1e' },
    agua: { id: 'agua', label: '💧 Agua', color: '#2b7fb8', hp: 1, mass: 1.0, score: 20, tex: 'ice' },
    nieve: { id: 'nieve', label: '❄️ Nieve', color: '#eef5fb', hp: 1, mass: 0.5, score: 25, tex: 'snow' },
    mixed: { id: 'mixed', label: '🎲 Mezcla', color: '#b0a090', hp: 3, mass: 1.6, score: 70, tex: 'wood' }
  };

  const COLLECTIBLES = {
    moneda: { id: 'moneda', label: '🪙 Moneda', color: '#ffc247', value: 10, mesh: 'coin', sfx: 'coin' },
    gema: { id: 'gema', label: '💎 Gema', color: '#00e5ff', value: 50, mesh: 'gem', sfx: 'power' },
    estrella: { id: 'estrella', label: '⭐ Estrella', color: '#ffe066', value: 100, mesh: 'star', sfx: 'power' },
    corazon: { id: 'corazon', label: '❤️ Corazón', color: '#ff3d81', value: 0, mesh: 'heart', effect: 'heal', sfx: 'heal' },
    llave: { id: 'llave', label: '🗝️ Llave', color: '#ffd24a', value: 0, mesh: 'key', effect: 'key', sfx: 'coin' },
    bellota: { id: 'bellotaC', label: '🌰 Bellota', color: '#b5651d', value: 25, mesh: 'acorn', sfx: 'coin' },
    manzana: { id: 'manzana', label: '🍎 Manzana', color: '#ff4a4a', value: 15, mesh: 'apple', effect: 'heal', sfx: 'coin' },
    seta: { id: 'seta', label: '🍄 Seta', color: '#ff5a5a', value: 0, mesh: 'mushroom', effect: 'grow', sfx: 'power' },
    bateria: { id: 'bateria', label: '🔋 Batería', color: '#4dffa0', value: 20, mesh: 'battery', sfx: 'coin' },
    calavera: { id: 'calavera', label: '💀 Calavera', color: '#e8e8f0', value: 200, mesh: 'skull', sfx: 'power' },
    anillo: { id: 'anillo', label: '💍 Anillo', color: '#ffd24a', value: 75, mesh: 'ring', sfx: 'coin' },
    pescado: { id: 'pescado', label: '🐟 Pescado', color: '#5ac8ff', value: 20, mesh: 'fish', sfx: 'coin' }
  };

  const HAZARDS = {
    pinchos: { id: 'pinchos', label: '🔺 Pinchos', color: '#c8d0dc', dmg: 1, mesh: 'spike' },
    lava: { id: 'lava', label: '🌋 Lava', color: '#ff5a1e', dmg: 3, mesh: 'lava' },
    fuego: { id: 'fuego', label: '🔥 Fuego', color: '#ff8a1e', dmg: 1, mesh: 'fire' },
    agua: { id: 'agua', label: '💧 Agua profunda', color: '#1f7fc4', dmg: 3, mesh: 'water' },
    sierra: { id: 'sierra', label: '⚙️ Sierra', color: '#b8c4d8', dmg: 2, mesh: 'saw' },
    rayo: { id: 'rayoH', label: '⚡ Descarga', color: '#ffe066', dmg: 2, mesh: 'zap' },
    veneno: { id: 'veneno', label: '☠️ Veneno', color: '#7ae07a', dmg: 1, mesh: 'goo' },
    vacio: { id: 'vacio', label: '🕳️ Vacío', color: '#000', dmg: 99, mesh: 'none' }
  };

  const GOALS = {
    puerta: { id: 'puerta', label: '🚪 Puerta', color: '#a9713c', mesh: 'door' },
    bandera: { id: 'bandera', label: '🚩 Bandera', color: '#ff3d81', mesh: 'flag' },
    portal: { id: 'portal', label: '🌀 Portal', color: '#7c5cff', mesh: 'portal' },
    castillo: { id: 'castilloG', label: '🏰 Castillo', color: '#e8e8f0', mesh: 'castle' },
    estrella: { id: 'estrellaG', label: '⭐ Estrella gigante', color: '#ffe066', mesh: 'bigstar' },
    nave: { id: 'naveG', label: '🚀 Nave', color: '#c0d0e8', mesh: 'ship' },
    jefe: { id: 'jefeG', label: '💀 Derrotar al jefe', color: '#8a2ae0', mesh: 'none' },
    destruir: { id: 'destruirG', label: '💥 Destruir todo', color: '#ff8a1e', mesh: 'none' }
  };

  const MODES = {
    plataformas: { id: 'plataformas', label: '🍄 Plataformas 3D', desc: 'Corre, salta, recoge y llega a la meta. Estilo Mario 64.', camera: 'follow3d' },
    fps: { id: 'fps', label: '👹 FPS / Shooter', desc: 'Primera persona, armas, demonios y pasillos. Estilo Doom.', camera: 'fps' },
    fisica: { id: 'fisica', label: '🐿️ Física / Tirachinas', desc: 'Apunta, lanza y derruba estructuras. Estilo Angry Birds 3D.', camera: 'slingshot' },
    arena: { id: 'arena', label: '⚔️ Arena 3D', desc: 'Oleadas de enemigos en un arena, cámara trasera.', camera: 'follow3d' },
    carrera: { id: 'carrera', label: '🏎️ Carrera', desc: 'Circuito con checkpoints y vueltas.', camera: 'follow3d' },
    sandbox: { id: 'sandbox', label: '🧱 Sandbox libre', desc: 'Explora el mundo generado sin objetivo.', camera: 'follow3d' }
  };

  const MUSIC_STYLES = {
    aventura: { label: '🗺️ Aventura', bpm: 126, key: 9, scale: 'menor', prog: [0, 5, 3, 4], drums: 'rock', lead: 'square', bass: 'triangle', arp: 'saw', mood: 'epico' },
    epica: { label: '⚔️ Épica', bpm: 140, key: 7, scale: 'menor', prog: [0, 6, 5, 4], drums: 'epic', lead: 'saw', bass: 'square', arp: 'square', mood: 'heroico' },
    tensa: { label: '😱 Tensa / Terror', bpm: 96, key: 1, scale: 'frigia', prog: [0, 1, 0, 6], drums: 'doom', lead: 'saw', bass: 'saw', arp: 'square', mood: 'oscuro' },
    relajante: { label: '🌊 Relajante', bpm: 84, key: 0, scale: 'mayor', prog: [0, 3, 4, 0], drums: 'soft', lead: 'sine', bass: 'sine', arp: 'triangle', mood: 'calma' },
    divertida: { label: '🎉 Divertida', bpm: 148, key: 7, scale: 'mayor', prog: [0, 4, 5, 3], drums: 'pop', lead: 'square', bass: 'triangle', arp: 'square', mood: 'alegre' },
    medieval: { label: '🏰 Medieval', bpm: 104, key: 2, scale: 'dorica', prog: [0, 3, 4, 0], drums: 'folk', lead: 'triangle', bass: 'saw', arp: 'triangle', mood: 'antiguo' },
    industrial: { label: '🏭 Industrial / Electro', bpm: 132, key: 5, scale: 'pentMenor', prog: [0, 0, 5, 3], drums: 'electro', lead: 'saw', bass: 'square', arp: 'saw', mood: 'mecanico' },
    urbana: { label: '🌆 Urbana / Hip-hop', bpm: 92, key: 3, scale: 'blues', prog: [0, 3, 4, 3], drums: 'hiphop', lead: 'triangle', bass: 'sine', arp: 'square', mood: 'chill' },
    doom: { label: '👹 Doom metal', bpm: 118, key: 4, scale: 'frigia', prog: [0, 1, 4, 0], drums: 'doom', lead: 'saw', bass: 'saw', arp: 'square', mood: 'brutal' }
  };

  /* ---------------- LÍMITES REALES DE ESTE EQUIPO ----------------
     El terreno es una sola malla y la física usa una rejilla de alturas:
     por encima de estos topes el portátil de 8 GB se atasca. Están
     escritos aquí para que la interfaz pueda mostrarlos, no para callarlos. */
  const LIMITS = {
    sizeMin: 40, sizeMax: 1200,
    openFactor: 2.4,          /* el terreno se extiende ×2,4 en modo abierto */
    machine: 'este portátil (8 GB)',
    nota: 'El terreno es una sola malla: por encima de 1200 m baja el ritmo en este equipo.'
  };

  /* ---------------- GameSpec por defecto ---------------- */
  function defaultSpec(patch) {
    const spec = {
      meta: { name: 'Mi juego UltraForge', author: 'Tú', genre: 'Plataformas', desc: 'Creado con ULTRAFORGE · mesa redonda agénica', created: Date.now(), version: 1 },
      mode: 'plataformas',
      theme: 'bosque',
      world: { size: 120, heightScale: 5, terrain: 'hills', seed: 1234, water: true, waterLevel: -0.6, fog: true, dayNight: false, gravity: 26, bounds: true, open: false },
      camera: { distance: 9, height: 4.5, fov: 62, shake: true },
      player: { type: 'heroe', speed: 7.2, jump: 10.5, hp: 3, lives: 3, doubleJump: true, dash: false, scale: 1, invulnTime: 1.2, color: null },
      collectibles: [{ type: 'moneda', count: 24, scatter: 'path' }],
      hazards: [{ type: 'pinchos', count: 6, scatter: 'path' }],
      enemies: [{ type: 'slime', count: 5, ai: 'patrol', level: 1 }],
      structures: [{ type: 'torre', count: 1, material: 'stone', destructible: true, x: 26, z: 0 }],
      props: { density: 1, kinds: null },
      models: { lib: {}, placed: [] },
      weapons: [{ id: 'bala' }],
      goal: { type: 'puerta', x: 46, z: 0, y: 0 },
      hud: { score: true, lives: true, hp: true, ammo: true, timer: false, minimap: false, coins: true },
      levels: 1,
      difficulty: 1,
      controls: { scheme: 'auto', touch: 'auto' },
      music: { style: 'aventura', bpm: 126, enabled: true, volume: 0.55, tracks: null, seed: 7 },
      sfx: { enabled: true, volume: 0.8, lib: null },
      voices: { enabled: true, volume: 0.6, player: 'heroe', sistema: false, porEnemigo: true },
      intro: { enabled: true, style: 'cinematic', duration: 4.5, title: null, studio: 'ULTRAFORGE', music: true },
      palette: null
    };
    return patch ? H.merge(spec, patch) : spec;
  }

  /* ---------------- Estado global ---------------- */
  const ev = H.Emitter();
  const S = {
    project: null,
    config: null,
    ev: ev,
    THEMES, PLAYERS, ENEMIES, WEAPONS, STRUCTURES, BLOCKS, COLLECTIBLES, HAZARDS, GOALS, MODES, MUSIC_STYLES, LIMITS,
    THEMES_LIST: Object.values(THEMES),
    src: {},            // código fuente de los módulos (para exportar)
    defaultSpec,
    /* ---- proyecto ---- */
    newProject(spec) {
      this.project = { spec: defaultSpec(spec), history: [], generatedAt: Date.now() };
      this.save(); ev.emit('project', this.project);
      return this.project;
    },
    load() {
      let p = null;
      try { const raw = localStorage.getItem(KEY); if (raw) p = JSON.parse(raw); } catch (e) { console.warn('load fail', e); }
      this.project = p && p.spec ? { spec: defaultSpec(p.spec), history: p.history || [], generatedAt: p.generatedAt || Date.now() } : null;
      if (!this.project) this.newProject();
      try { const c = localStorage.getItem(CFG); this.config = c ? JSON.parse(c) : null; } catch (e) { this.config = null; }
      /* migración: si la config guardada sigue en los defaults viejos
         (ollama/llama3.1 sin API key), se actualiza a Gemini gratis */
      const sc = this.config || {};
      if (sc.provider === 'ollama' && (sc.model === 'llama3.1' || !sc.model) && !sc.apiKey) {
        delete sc.provider; delete sc.model; delete sc.useServer;
      }
      this.config = Object.assign({
        serverUrl: 'http://127.0.0.1:11434', provider: 'gemini', model: 'gemini-2.5-flash', apiKey: '',
        useServer: true, temperature: 0.9, tvMode: false, quality: 'alta', language: 'es'
      }, sc);
      ev.emit('load', this.project);
      return this.project;
    },
    save() {
      if (!this.project) return;
      this.project.savedAt = Date.now();
      try { localStorage.setItem(KEY, JSON.stringify(this.project)); } catch (e) { console.warn('save fail', e); }
      try { localStorage.setItem(CFG, JSON.stringify(this.config)); } catch (e) { }
      this.ws.espejar();
      ev.emit('save', this.project);
    },
    saveDebounced: null,
    touch() {
      clearTimeout(this.saveDebounced);
      const chip = document.getElementById('chipSave');
      if (chip) { chip.textContent = '● guardando…'; chip.className = 'chip warn'; }
      this.saveDebounced = setTimeout(() => {
        this.save();
        if (chip) { chip.textContent = '● guardado'; chip.className = 'chip ok'; }
      }, 450);
    },
    update(patch) {
      this.project.spec = H.merge(this.project.spec, patch);
      this.touch(); ev.emit('spec', this.project.spec);
      return this.project.spec;
    },
    spec() { return this.project.spec; },
    theme(id) { return THEMES[id || this.project.spec.theme] || THEMES.bosque; },
    mode(id) { return MODES[id || this.project.spec.mode] || MODES.plataformas; },
    pushHistory(label, specSnapshot) {
      this.project.history.push({ t: Date.now(), label, spec: specSnapshot || H.deepCopy(this.project.spec) });
      if (this.project.history.length > 40) this.project.history.shift();
    },
    /* ---- utilidades de spec ---- */
    findDef(cat, id) { return (S[cat] || {})[id] || null; },
    entityDefs() {
      const sp = this.project.spec;
      return {
        player: PLAYERS[sp.player.type] || PLAYERS.heroe,
        enemies: (sp.enemies || []).map(e => Object.assign({}, ENEMIES[e.type] || ENEMIES.slime, e)),
        collectibles: (sp.collectibles || []).map(c => Object.assign({}, COLLECTIBLES[c.type] || COLLECTIBLES.moneda, c)),
        hazards: (sp.hazards || []).map(h => Object.assign({}, HAZARDS[h.type] || HAZARDS.pinchos, h)),
        structures: (sp.structures || []).map(s => Object.assign({}, STRUCTURES[s.type] || STRUCTURES.torre, s)),
        weapons: (sp.weapons || []).map(w => Object.assign({}, WEAPONS[w.id] || WEAPONS.bala, w)),
        goal: Object.assign({}, GOALS[sp.goal.type] || GOALS.puerta, sp.goal)
      };
    },
    /* ---- espacio de trabajo en disco ----
       localStorage es la copia rápida; el disco (a través del puente con el
       proceso principal de OBERON) es lo que sobrevive a perfiles y limpiezas. */
    ws: {
      disponible: () => !!(W.obWorkspace && W.obWorkspace.disponible()),
      nombre() {
        const sp = S.project && S.project.spec;
        return H.slug((sp && sp.meta && sp.meta.name) || 'ultraforge') || 'ultraforge';
      },
      espejar() {
        if (!this.disponible() || !S.project) return;
        clearTimeout(S._debDisco);
        S._debDisco = setTimeout(() => {
          W.obWorkspace.guardar(this.nombre(), JSON.stringify(S.project))
            .then(r => { if (r && !r.ok) console.warn('[espacio]', r.error); })
            .catch(err => console.warn('[espacio]', err));
        }, 2500);
      },
      guardarAhora() {
        if (!this.disponible()) return Promise.resolve({ ok: false, error: 'sin espacio de trabajo' });
        return W.obWorkspace.guardar(this.nombre(), JSON.stringify(S.project));
      },
      listar: () => W.obWorkspace && W.obWorkspace.disponible() ? W.obWorkspace.listar() : Promise.resolve({ ok: false, proyectos: [] }),
      abrir(nombre) {
        if (!this.disponible()) return Promise.resolve({ ok: false, error: 'sin espacio de trabajo' });
        return W.obWorkspace.leer(nombre).then(r => {
          if (!r.ok) { H.toast('No se pudo leer ' + nombre + ': ' + r.error, 'err'); return r; }
          let p = null;
          try { p = JSON.parse(r.texto); } catch (e) { H.toast('El archivo está corrupto', 'err'); return { ok: false, error: 'JSON inválido' }; }
          S.project = { spec: defaultSpec(p.spec || {}), history: p.history || [], generatedAt: p.generatedAt || Date.now() };
          S.save();
          ev.emit('project', S.project);
          H.toast('📂 Abierto ' + ((S.project.spec.meta && S.project.spec.meta.name) || nombre), 'ok', 3200);
          return { ok: true, ruta: r.ruta };
        });
      },
      carpeta(nombre) {
        return this.disponible() ? W.obWorkspace.abrir(nombre || this.nombre()) : Promise.resolve({ ok: false });
      },
      /* cualquier archivo que el estudio descarga al PC deja copia en entregas/ */
      entregaArchivo(nombreConExt, blob) {
        if (!this.disponible() || !blob) return Promise.resolve({ ok: false, error: 'sin espacio de trabajo' });
        const punto = String(nombreConExt).lastIndexOf('.');
        const base = punto > 0 ? String(nombreConExt).slice(0, punto) : String(nombreConExt);
        const ext = punto > 0 ? String(nombreConExt).slice(punto) : '';
        const proyecto = this.nombre();
        return new Promise(res => {
          const fr = new FileReader();
          fr.onload = () => {
            const s = String(fr.result);
            /* los tipos con comas (video/webm;codecs=vp9,opus) rompen el corte en la
               primera coma: hay que quitar la cabecera entera hasta ';base64,' */
            const i = s.indexOf(';base64,');
            res(W.obWorkspace.entregaBinaria(proyecto, base, ext, i >= 0 ? s.slice(i + 8) : s.split(',')[1] || ''));
          };
          fr.onerror = () => res({ ok: false, error: 'no se pudo leer el archivo' });
          fr.readAsDataURL(blob);
        });
      },
    },
    registerSource() {
      H.$$('script[data-src^="js/"]').forEach(s => {
        const n = s.getAttribute('data-src').split('/').pop();
        if (s.textContent) S.src[n] = s.textContent;
      });
    }
  };

  W.UF = W.UltraForge = S;
};
  (globalThis.__UF_MODULE_FACTORIES ||= {})["store.js"] = __UF_FACTORY;
  __UF_FACTORY(typeof window !== 'undefined' ? window : globalThis);
})();

import { defaultGameLifecycle } from "../data/presets";
import type { Pixel2DLevel, Pixel2DProjectData, Pixel2DSprite } from "../types/studio";

export function spriteFrameToCanvas(
  sprite: Pixel2DSprite,
  frameIndex: number,
  upscale = 32
): HTMLCanvasElement {
  const frame = sprite.frames[frameIndex] ?? sprite.frames[0];
  const size = sprite.size || 16;
  const out = document.createElement("canvas");
  out.width = size * upscale;
  out.height = size * upscale;
  const ctx = out.getContext("2d");
  if (!ctx || !frame) return out;
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const col = frame.pixels[y * size + x];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * upscale, y * upscale, upscale, upscale);
    }
  }
  return out;
}

export async function spriteFrameToPngFile(
  sprite: Pixel2DSprite,
  frameIndex: number,
  upscale = 32
): Promise<File> {
  const canvas = spriteFrameToCanvas(sprite, frameIndex, upscale);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("No se pudo exportar sprite PNG."))),
      "image/png"
    );
  });
  return new File([blob], `${sprite.name.toLowerCase().replace(/\s+/g, "-")}.png`, {
    type: "image/png",
  });
}

export async function spriteSheetToPngFile(
  sprite: Pixel2DSprite,
  upscale = 16
): Promise<File> {
  const size = sprite.size || 16;
  const count = Math.max(1, sprite.frames.length);
  const out = document.createElement("canvas");
  out.width = size * upscale * count;
  out.height = size * upscale;
  const ctx = out.getContext("2d");
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    sprite.frames.forEach((f, idx) => {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const col = f.pixels[y * size + x];
          if (!col) continue;
          ctx.fillStyle = col;
          ctx.fillRect(
            (idx * size + x) * upscale,
            y * upscale,
            upscale,
            upscale
          );
        }
      }
    });
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    out.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("No se pudo exportar spritesheet."))),
      "image/png"
    );
  });
  return new File(
    [blob],
    `${sprite.name.toLowerCase().replace(/\s+/g, "-")}-sheet.png`,
    { type: "image/png" }
  );
}

export function buildStandalone2DHtml(
  data: Pixel2DProjectData,
  lifecycleMedia: Record<string, { kind: string; name: string; dataUrl: string }> = {}
): string {
  const safeTitle = (data.title || "Juego 2D PubliForge")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const levels: Pixel2DLevel[] =
    data.levels && data.levels.length > 0
      ? data.levels
      : [
          {
            id: "lvl_main",
            name: "Nivel 1",
            gridCols: data.gridCols || 96,
            gridRows: data.gridRows || 14,
            tiles: data.tiles,
            decorTiles: data.decorTiles,
            spawn: data.spawn,
            bgColor: data.bgColor,
            solidColor: data.solidColor,
            accentColor: data.accentColor,
            rpgDialogues: data.rpgDialogues,
          },
        ];

  const lifecycle = data.lifecycle ?? defaultGameLifecycle(data.title || "Juego 2D");
  const serialized = JSON.stringify({
    ...data,
    levels,
    lifecycle,
    lifecycleMedia,
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${safeTitle}</title>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;height:100%;background:#090A0D;color:#F2F3F5;font-family:Inter,system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}
  .bar{width:min(96vw,960px);display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#9CA3AF;gap:12px}
  .stage{position:relative;width:min(96vw,960px);aspect-ratio:24/14;background:#0B0C10;border:1px solid #232732;border-radius:6px;overflow:hidden}
  canvas{width:100%;height:100%;display:block;image-rendering:pixelated;cursor:crosshair}
  .overlay{position:absolute;inset:0;background:rgba(9,10,13,0.94);display:none;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;z-index:20}
  .card{max-width:560px;width:100%;background:#101218;border:1px solid #262B36;border-radius:6px;padding:24px}
  .btn{background:#F2F3F5;color:#090A0D;border:0;border-radius:4px;padding:10px 18px;font-weight:600;font-size:12px;cursor:pointer}
  .btn2{background:#171A21;color:#E5E7EB;border:1px solid #2A2F3D;border-radius:4px;padding:10px 14px;font-size:12px;cursor:pointer}
  .media-box img,.media-box video{max-width:100%;max-height:240px;border-radius:4px;border:1px solid #262B36;margin-bottom:10px}
  .credits-wrap{max-height:260px;overflow:hidden;position:relative;width:100%;margin:12px 0}
  .credits-roll{animation:roll 14s linear infinite;line-height:2;font-family:monospace;font-size:12px;color:#A1A1AA}
  @keyframes roll{from{transform:translateY(140px)}to{transform:translateY(-100%)}}
  .tbtn{background:#171A21;color:#E5E7EB;border:1px solid #2A2F3D;border-radius:4px;padding:3px 9px;font-size:11px;cursor:pointer}
  #touch2d{width:min(96vw,960px);display:none;justify-content:space-between;align-items:center;gap:12px;user-select:none}
  #touch2d.auto{display:none}
  @media (pointer:coarse){#touch2d.auto{display:flex}}
  .dp{display:flex;gap:6px}.tk{background:#171A21;color:#F2F3F5;border:1px solid #2D3342;border-radius:5px;min-width:44px;height:40px;padding:0 10px;font-weight:600;font-size:12px;cursor:pointer;touch-action:none}
  .tk:active{background:#C8A464;color:#090A0D}
</style>
</head>
<body>
<div class="bar">
  <strong id="lvl-name">${safeTitle}</strong>
  <span id="hud">HP: 100 · PTS: 0</span>
  <span>WASD Mover · Espacio Saltar · E Acción · J Disparar · R Reiniciar <button class="tbtn" id="t2d-toggle">Táctil</button></span>
</div>
<div class="stage">
  <canvas id="c" width="960" height="560"></canvas>
  <div id="ov" class="overlay"></div>
</div>
<div id="touch2d" class="auto">
  <div class="dp">
    <button class="tk" data-k="ArrowLeft">◀</button>
    <button class="tk" data-k="ArrowUp">▲</button>
    <button class="tk" data-k="ArrowDown">▼</button>
    <button class="tk" data-k="ArrowRight">▶</button>
  </div>
  <div class="dp">
    <button class="tk" data-k="KeyE">Acción [E]</button>
    <button class="tk" data-k="Space">Saltar</button>
    <button class="tk" style="background:#C8A464;color:#090A0D;border-color:#C8A464" data-k="KeyJ">Fuego [J]</button>
  </div>
</div>
<script>
const D = ${serialized};
const c = document.getElementById('c');
const ctx = c.getContext('2d');
const ov = document.getElementById('ov');
const TILE = 40;
const mode = D.mode || 'platformer';
const levels = D.levels || [{ gridCols: D.gridCols || 48, gridRows: D.gridRows || 14, tiles: D.tiles, spawn: D.spawn, name: 'Nivel 1' }];
const LC = D.lifecycle || { startMenu: { enabled: false }, slots: [], creditsLines: [], endingSummary: 'Misión completada', autoPlayCreditsOnWin: true };
const LMEDIA = D.lifecycleMedia || {};

let curLevelIdx = 0;
let cols = 48, rows = 14, worldW = 48 * TILE, worldH = 14 * TILE;
let tiles = [], decorTiles = [];
function findRoleSprite(role) {
  const roles = D.spriteRoles || {};
  const id = roles[role + 'Id'];
  if (id) {
    const f = (D.sprites || []).find(s => s.id === id);
    if (f) return f;
  }
  if (role === 'player') return D.sprites[0];
  if (role === 'coin') return D.sprites[1] || D.sprites[0];
  if (role === 'enemy') return D.sprites[2] || D.sprites[0];
  if (role === 'boss') {
    const eid = roles.enemyId;
    return (eid ? (D.sprites || []).find(s => s.id === eid) : null) || D.sprites[2] || D.sprites[0];
  }
  return D.sprites[0];
}
const heroSprite = findRoleSprite('player');
const itemSprite = findRoleSprite('coin');
const enemySprite = findRoleSprite('enemy');
const bossSprite = findRoleSprite('boss');

let ac = null;
function beep(f0, f1, dur, type) {
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const now = ac.currentTime;
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(3400, now);
    o.type = type || 'triangle';
    o2.type = type === 'sawtooth' ? 'square' : 'sine';
    o.frequency.setValueAtTime(f0, now);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
    o2.frequency.setValueAtTime(f0 * 1.5, now);
    o2.frequency.exponentialRampToValueAtTime(Math.max(55, f1 * 1.5), now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination);
    o.start(now); o2.start(now); o.stop(now + dur + 0.02); o2.stop(now + dur + 0.02);
  } catch {}
}

let phase = LC.startMenu && LC.startMenu.enabled ? 'menu' : 'playing';
let slotQueue = [];
let activeSlot = null;

function esc(s){return String(s||'').replace(/</g,'&lt;').replace(/>/g,'&gt;')}

function renderOverlay() {
  if (phase === 'playing') { ov.style.display = 'none'; ov.innerHTML = ''; return; }
  ov.style.display = 'flex';
  if (phase === 'menu') {
    const m = LC.startMenu;
    ov.innerHTML = '<div class="card">'
      + '<div style="font-size:11px;font-family:monospace;letter-spacing:.18em;color:' + esc(m.accentColor||'#C8A464') + ';margin-bottom:8px">' + esc(m.subtitle||'EDICIÓN DE PRODUCCIÓN') + '</div>'
      + '<h2 style="margin:0 0 8px;font-size:24px">' + esc(m.headline || D.title) + '</h2>'
      + '<p style="margin:0 0 18px;font-size:13px;color:#A1A1AA">' + esc(m.tagline||'') + '</p>'
      + '<div style="display:flex;gap:10px;justify-content:center">'
      + '<button class="btn" id="start-btn">' + esc(m.ctaLabel || 'INICIAR') + '</button>'
      + '<button class="btn2" id="cred-btn">Créditos</button>'
      + '</div></div>';
    document.getElementById('start-btn').onclick = () => {
      const q = (LC.slots || []).filter(s => s.trigger === 'inicio');
      if (q.length) { slotQueue = q.slice(1); activeSlot = q[0]; phase = 'cutscene'; renderOverlay(); }
      else { phase = 'playing'; renderOverlay(); }
    };
    document.getElementById('cred-btn').onclick = () => { phase = 'credits'; renderOverlay(); };
  } else if (phase === 'cutscene' && activeSlot) {
    const med = activeSlot.mediaId ? LMEDIA[activeSlot.mediaId] : null;
    let mHtml = '';
    if (med && med.kind === 'video') mHtml = '<video src="' + med.dataUrl + '" controls autoplay playsinline></video>';
    else if (med && med.kind === 'image') mHtml = '<img src="' + med.dataUrl + '" alt=""/>';
    else if (med && med.kind === 'audio') mHtml = '<audio src="' + med.dataUrl + '" controls autoplay></audio>';
    ov.innerHTML = '<div class="card">'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">'
      + '<strong style="font-size:14px">' + esc(activeSlot.title) + '</strong>'
      + '<button class="btn" id="next-cut">Continuar</button></div>'
      + '<div class="media-box">' + mHtml + '</div>'
      + (activeSlot.speaker ? '<div style="font-size:11px;font-family:monospace;color:#C8A464;margin-bottom:4px">' + esc(activeSlot.speaker) + '</div>' : '')
      + '<p style="margin:0;font-size:13px;color:#D1D5DB;line-height:1.5;white-space:pre-line">' + esc(activeSlot.text||'') + '</p>'
      + '</div>';
    document.getElementById('next-cut').onclick = () => {
      if (slotQueue.length) { activeSlot = slotQueue.shift(); renderOverlay(); }
      else if (won) { phase = LC.autoPlayCreditsOnWin ? 'credits' : 'playing'; renderOverlay(); }
      else { phase = 'playing'; renderOverlay(); }
    };
  } else if (phase === 'credits') {
    const lines = (LC.creditsLines || []).map(l => '<div>' + esc(l || '·') + '</div>').join('');
    ov.innerHTML = '<div class="card">'
      + '<div style="font-size:11px;font-family:monospace;color:#C8A464">FIN DE MISIÓN</div>'
      + '<p style="font-size:14px;font-weight:600;margin:8px 0">' + esc(LC.endingSummary || 'Completado') + '</p>'
      + '<div class="credits-wrap"><div class="credits-roll">' + lines + '</div></div>'
      + '<button class="btn" id="menu-back">Volver al Menú</button></div>';
    document.getElementById('menu-back').onclick = () => { curLevelIdx = 0; reset(true); phase = LC.startMenu && LC.startMenu.enabled ? 'menu' : 'playing'; renderOverlay(); };
  }
}

const player = { x: 0, y: 0, w: 26, h: 32, vx: 0, vy: 0, onGround: false, coyote: 0, jumpsLeft: 2, dashCd: 0, dashT: 0, shootCd: 0, invuln: 0, facing: 1, aimX: 1, aimY: 0, hp: 100 };
const paddle = { x: 11 * TILE - 52, y: 12 * TILE, w: 108, h: 14 };
const ball = { x: 11 * TILE, y: 11 * TILE, r: 7, vx: 245, vy: -305, stuck: true };
let spawnPt = { col: 1, row: 10 };
let score = 0, collected = 0, totalCollectibles = 0, keysCollected = 0, totalKeys = 0;
let totalSwitches = 0, switchesLit = 0, stealthAlert = 0, carAngle = 0, carSpeed = 0;
let won = false, dead = false, t = 0, camX = 0, camY = 0, shake = 0;
let wave = 1, xp = 0, autoFireCd = 0.2, waveSpawnCd = 1.6, activeDialogue = '', activeHint = '';
let enemies = [], npcs = [], bullets = [], parts = [], fTexts = [], meleeWaves = [], rpgLines = [];
let turrets2d = [], farmBeds = [], soccerBall2d = null;
let goalsPlayer2d = 0, goalsAi2d = 0, baseHp2d = 100, tdKills = 0, harvestsDone = 0;
let enemiesDefeated = 0, npcTalkedCount = 0, ruleShieldT = 0, ruleBanner = '', ruleBannerT = 0;
const firedRules = new Set();
let snakeSegs = [], snakeDir = {c:1,r:0}, snakeNextDir = {c:1,r:0}, snakeStepT = 0, snakeApple = {c:16,r:7};
const TETRO_SHAPES = [[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[0,1,1],[1,1,0]],[[1,1,0],[0,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]]];
const TETRO_COLS = ['#38BDF8','#FACC15','#C084FC','#4ADE80','#F87171','#60A5FA','#FB923C'];
let tetrisGrid = [], tetrisCur = { shape: TETRO_SHAPES[0], col: 1, c: 3, r: 0 }, tetrisNextIdx = 1, tetrisFallT = 0, tetrisLines = 0;
const pinballBumpers = [{x:400,y:170,r:24,hit:0,pts:120},{x:560,y:170,r:24,hit:0,pts:120},{x:480,y:245,r:28,hit:0,pts:180},{x:350,y:310,r:20,hit:0,pts:100},{x:610,y:310,r:20,hit:0,pts:100}];
const pBall = {x:480,y:440,vx:190,vy:-440,r:9,stuck:true};
let flipL = 0, flipR = 0;
const rhythmNotes = [], rhythmFlash = [0,0,0,0];
let rhythmSpawnCd = 0.5, rhythmHits = 0, rhythmCombo = 0;
let matchGrid = [], matchCursor = {c:3,r:3}, matchSelected = null;
let cardHeroHp = 30, cardHeroShield = 0, cardBotHp = 30, cardBotTurnT = 0, cardRayCd = 0, cardLastAction = 'Pulsa [1-4] o Clic en carta';
const keys = {};
const hasGravity = mode === 'platformer' || mode === 'metroidvania' || mode === 'runner' || mode === 'fighting' || mode === 'bossrush';

function loadLevel(lvlIdx, resetScore) {
  curLevelIdx = Math.max(0, Math.min(lvlIdx, levels.length - 1));
  const L = levels[curLevelIdx];
  cols = L.gridCols || D.gridCols || 48;
  rows = L.gridRows || D.gridRows || 14;
  worldW = cols * TILE; worldH = rows * TILE;
  tiles = (L.tiles || D.tiles).slice();
  decorTiles = (L.decorTiles || D.decorTiles || []).slice();
  rpgLines = (L.rpgDialogues && L.rpgDialogues.length) ? L.rpgDialogues : (D.rpgDialogues && D.rpgDialogues.length ? D.rpgDialogues : ['SISTEMA: Avanza hacia el portal final.']);
  document.getElementById('lvl-name').textContent = (D.title || 'Juego 2D') + ' · ' + (L.name || ('Nivel ' + (curLevelIdx + 1)));

  enemies = []; npcs = []; bullets = []; parts = []; fTexts = []; meleeWaves = [];
  turrets2d = []; farmBeds = []; soccerBall2d = null;
  goalsPlayer2d = 0; goalsAi2d = 0; baseHp2d = 100; tdKills = 0; harvestsDone = 0;
  enemiesDefeated = 0; npcTalkedCount = 0; ruleShieldT = 0; ruleBanner = ''; ruleBannerT = 0; firedRules.clear();
  totalCollectibles = 0; totalKeys = 0; keysCollected = 0; collected = 0;
  totalSwitches = 0; switchesLit = 0; stealthAlert = 0; carAngle = 0; carSpeed = 0;
  snakeSegs = [{c:8,r:7},{c:7,r:7},{c:6,r:7}]; snakeDir = {c:1,r:0}; snakeNextDir = {c:1,r:0}; snakeStepT = 0; snakeApple = {c:16,r:7};
  tetrisGrid = Array.from({length:14}, ()=>new Array(10).fill(0)); tetrisCur = {shape:TETRO_SHAPES[0],col:1,c:3,r:0}; tetrisNextIdx = 2; tetrisFallT = 0; tetrisLines = 0;
  pBall.x=480; pBall.y=450; pBall.vx=190; pBall.vy=-440; pBall.stuck=true; flipL=0; flipR=0;
  rhythmNotes.length = 0; rhythmSpawnCd = 0.4; rhythmHits = 0; rhythmCombo = 0;
  matchGrid = Array.from({length:8}, (_,ri)=>Array.from({length:8}, (_,ci)=>((ri*3+ci*5+Math.floor(Math.random()*6))%6)+1)); matchCursor={c:3,r:3}; matchSelected=null;
  cardHeroHp = 30; cardHeroShield = 0; cardBotHp = 30; cardBotTurnT = 0; cardRayCd = 0; cardLastAction = 'Pulsa [1-4] o Clic en carta';
  for (let r=0;r<rows;r++) for (let col=0;col<cols;col++) {
    const idx = r*cols + col, tv = tiles[idx];
    if (tv === 3) totalCollectibles++;
    if (tv === 11) totalKeys++;
    if (tv === 9 && (mode === 'puzzle' || mode === 'racing2d')) totalSwitches++;
    if (mode === 'farming' && tv === 9) { tiles[idx] = 0; farmBeds.push({ c: col, r, stage: 0 }); }
    if ((tv === 6 || tv === 7 || tv === 10) && mode !== 'arcade') {
      tiles[idx] = 0;
      const isBoss = tv === 10 || mode === 'bossrush';
      enemies.push({
        kind: isBoss ? 'boss' : tv === 7 ? 'drone' : 'patrol',
        x: col*TILE + (isBoss ? 2 : 6), y: r*TILE + (isBoss ? -12 : 4), baseY: r*TILE+4,
        w: isBoss ? 52 : 28, h: isBoss ? 52 : 30,
        vx: isBoss ? 68 : tv === 7 ? (mode === 'shooter' ? -42 : 0) : (mode === 'shooter' || mode === 'towerdefense' ? -55 : 75),
        hp: isBoss ? 14 : mode === 'survivor' ? 1 : (mode === 'beatemup' || mode === 'fighting') ? 5 : mode === 'towerdefense' ? 3 : 2,
        maxHp: isBoss ? 14 : (mode === 'beatemup' || mode === 'fighting') ? 5 : mode === 'towerdefense' ? 3 : 2,
        shootT: isBoss ? 1.0 : 1.2 + (col % 5) * 0.45, alive: true, phase: col
      });
    }
    if (mode === 'rpg' && tv === 9) npcs.push({ col, row: r, lineIdx: npcs.length % rpgLines.length, talked: false });
  }
  if (mode === 'sports2d') {
    soccerBall2d = { x: worldW / 2, y: worldH / 2, vx: 0, vy: 0 };
    if (enemies.length === 0) {
      enemies.push({ kind: 'patrol', x: (cols - 5) * TILE, y: Math.floor(rows / 2) * TILE, baseY: Math.floor(rows / 2) * TILE, w: 28, h: 30, vx: 0, hp: 99, maxHp: 99, shootT: 1, alive: true, phase: 0 });
    }
  }
  if (mode === 'farming' && farmBeds.length === 0) {
    for (let i = 0; i < 6; i++) farmBeds.push({ c: 6 + (i % 3) * 4, r: 4 + Math.floor(i / 3) * 4, stage: 0 });
  }
  if (mode === 'bossrush' && enemies.length === 0) {
    enemies.push({ kind: 'boss', x: Math.floor(cols * 0.72) * TILE, y: (rows - 3) * TILE, baseY: (rows - 3) * TILE, w: 54, h: 54, vx: -72, hp: 18, maxHp: 18, shootT: 0.9, alive: true, phase: 0 });
  }
  const sp = L.spawn || D.spawn || { col: 1, row: 10 };
  spawnPt = { col: sp.col || 1, row: sp.row || 10 };
  if (resetScore) score = 0;
  won = false; dead = false; t = 0; camX = 0; camY = 0; shake = 0;
  wave = 1; autoFireCd = 0.2; waveSpawnCd = 1.6; activeDialogue = '';
  activeHint = mode === 'towerdefense' ? '[E] Colocar torreta' : mode === 'farming' ? '[E] Sembrar/Regar/Cosechar' : mode === 'sports2d' ? 'Click / J chuta balon' : '';
  paddle.y = (rows - 1.35) * TILE;
  paddle.x = Math.min(23*TILE - paddle.w - 8, Math.max(TILE + 8, 11*TILE - paddle.w/2));
  ball.x = paddle.x + paddle.w/2; ball.y = paddle.y - ball.r - 2; ball.vx = 245; ball.vy = -305; ball.stuck = true;
  player.x = spawnPt.col * TILE + 6; player.y = spawnPt.row * TILE + 4;
  player.vx = 0; player.vy = 0; player.hp = 100; player.invuln = 0; player.facing = 1; player.aimX = 1; player.aimY = 0;
}

function reset(fullReset) {
  loadLevel(fullReset ? 0 : curLevelIdx, !!fullReset);
}
loadLevel(0, true);
renderOverlay();

function countBricks() {
  let n = 0;
  for (let r = 1; r <= 9; r++) for (let col = 1; col < 23; col++) {
    const tv = tiles[r * cols + col];
    if (tv >= 1 && tv <= 4) n++;
  }
  return n;
}
function burst(x, y, col, n) {
  for (let i=0;i<(n||10);i++){
    const a = (i/(n||10))*Math.PI*2;
    parts.push({ x, y, vx: Math.cos(a)*(80+Math.random()*90), vy: Math.sin(a)*(80+Math.random()*90), life: 0.45, col });
  }
}
function addFloat(x, y, text, col) {
  fTexts.push({ x, y, vy: -38, life: 0.78, maxLife: 0.78, text, col: col || '#FDE047' });
}

function handleGoalReached() {
  if (curLevelIdx < levels.length - 1) {
    const nextIdx = curLevelIdx + 1;
    score += 400;
    beep(520, 920, 0.18);
    loadLevel(nextIdx, false);
    const q = (LC.slots || []).filter(s => s.trigger === 'nivel' && (s.levelIndex ?? 0) === nextIdx);
    if (q.length) { slotQueue = q.slice(1); activeSlot = q[0]; phase = 'cutscene'; renderOverlay(); }
    return;
  }
  won = true; score += 600; beep(520, 1040, 0.25);
  const q = (LC.slots || []).filter(s => s.trigger === 'victoria');
  if (q.length) { slotQueue = q.slice(1); activeSlot = q[0]; phase = 'cutscene'; renderOverlay(); }
  else if (LC.autoPlayCreditsOnWin) { phase = 'credits'; renderOverlay(); }
}

function shoot(dxArg, dyArg) {
  if (phase !== 'playing' || won || dead) return;
  if (mode === 'arcade') {
    if (ball.stuck) { ball.stuck = false; ball.vx = 240*(Math.random()>0.5?1:-1); ball.vy = -315; beep(240, 560, 0.08); }
    return;
  }
  if (D.hasWeapon === false || player.shootCd > 0) return;
  if (mode === 'sports2d' && soccerBall2d) {
    const d = Math.hypot(soccerBall2d.x - (player.x + player.w / 2), soccerBall2d.y - (player.y + player.h / 2));
    if (d < TILE * 2.1) {
      player.shootCd = 0.25;
      soccerBall2d.vx = player.aimX * 440;
      soccerBall2d.vy = player.aimY * 440;
      beep(340, 620, 0.08);
    }
    return;
  }
  if (mode === 'beatemup' || mode === 'fighting') {
    player.shootCd = mode === 'fighting' ? 0.22 : 0.26;
    const cx = player.x + player.w * 0.5 + player.facing * 20;
    const cy = player.y + player.h * 0.5;
    meleeWaves.push({ x: cx, y: cy, r: 16, maxR: TILE * 2.1, life: 0.22, dirX: player.facing });
    for (const en of enemies) {
      if (!en.alive) continue;
      if (Math.hypot((en.x + en.w/2) - cx, (en.y + en.h/2) - cy) < TILE * 2.25) {
        en.hp -= (mode === 'fighting' ? 2 : 1);
        en.x += player.facing * 22;
        burst(en.x + en.w/2, en.y + en.h/2, '#FB7185', 9);
        if (en.hp <= 0) { en.alive = false; enemiesDefeated++; score += en.kind === 'boss' ? 600 : 200; xp += 40; }
      }
    }
    beep(190, 90, 0.1, 'square');
    return;
  }
  player.shootCd = mode === 'shooter' ? 0.16 : 0.22;
  const dx = dxArg !== undefined ? dxArg : (hasGravity || mode === 'shooter' ? player.facing : player.aimX);
  const dy = dyArg !== undefined ? dyArg : (hasGravity || mode === 'shooter' ? 0 : player.aimY);
  const mag = Math.hypot(dx, dy) || 1;
  const ux = dx / mag, uy = dy / mag;
  const spd = mode === 'shooter' ? 680 : 580;
  bullets.push({ x: player.x + player.w*0.5 + ux*12, y: player.y + player.h*0.45 + uy*12, vx: ux*spd, vy: uy*spd, life: 1.4 });
  if (mode === 'shooter') {
    bullets.push({ x: player.x + player.w*0.5 + ux*10, y: player.y + player.h*0.45 + uy*10, vx: ux*spd, vy: -70, life: 1.1 });
    bullets.push({ x: player.x + player.w*0.5 + ux*10, y: player.y + player.h*0.45 + uy*10, vx: ux*spd, vy: 70, life: 1.1 });
  }
  beep(mode === 'shooter' ? 900 : 620, 220, 0.08, 'sawtooth');
}

function interact() {
  if (phase !== 'playing') return;
  if (mode === 'arcade' && ball.stuck) { shoot(); return; }
  if (mode === 'towerdefense') {
    if (turrets2d.length < 6) {
      turrets2d.push({ x: player.x + player.w / 2, y: player.y + player.h / 2, cd: 0.1 });
      activeHint = 'Torreta (' + turrets2d.length + '/6)';
      beep(440, 880, 0.08);
    }
    return;
  }
  if (mode === 'farming') {
    const pcx = player.x + player.w / 2, pcy = player.y + player.h / 2;
    for (const bed of farmBeds) {
      if (Math.hypot(pcx - (bed.c * TILE + 20), pcy - (bed.r * TILE + 20)) < TILE * 1.7) {
        if (bed.stage === 0) { bed.stage = 1; activeHint = 'Sembrado · [E] regar'; }
        else if (bed.stage === 1) { bed.stage = 2; activeHint = 'Listo · [E] cosechar'; }
        else {
          bed.stage = 0; harvestsDone++; score += 200;
          activeHint = 'Cosecha ' + harvestsDone + '/6';
          burst(bed.c * TILE + 20, bed.r * TILE + 20, '#22C55E', 10);
          if (harvestsDone >= 6) handleGoalReached();
        }
        beep(520, 880, 0.09);
        return;
      }
    }
  }
  if (mode === 'rpg') {
    const pcx = player.x + player.w/2, pcy = player.y + player.h/2;
    for (const npc of npcs) {
      if (Math.hypot(pcx - (npc.col*TILE+20), pcy - (npc.row*TILE+20)) < TILE * 1.75) {
        npc.lineIdx = (npc.lineIdx + 1) % rpgLines.length;
        activeDialogue = rpgLines[npc.lineIdx];
        if (!npc.talked) { npc.talked = true; npcTalkedCount++; score += 50; }
        beep(440, 880, 0.09);
        return;
      }
    }
  }
}

function tetrisFits(sh, cp, rp) {
  for (let r=0;r<sh.length;r++) for (let col=0;col<sh[r].length;col++) if (sh[r][col]) {
    const nc = cp+col, nr = rp+r;
    if (nc<0||nc>=10||nr>=14) return false;
    if (nr>=0 && tetrisGrid[nr] && tetrisGrid[nr][nc]) return false;
  }
  return true;
}
function lockTetris() {
  const {shape,col,c:cx,r:ry} = tetrisCur;
  for (let r=0;r<shape.length;r++) for (let cl=0;cl<shape[r].length;cl++) if (shape[r][cl] && ry+r>=0 && ry+r<14) tetrisGrid[ry+r][cx+cl] = col;
  let clr = 0;
  for (let r=13;r>=0;r--) if (tetrisGrid[r].every(v=>v>0)) { tetrisGrid.splice(r,1); tetrisGrid.unshift(new Array(10).fill(0)); clr++; r++; }
  if (clr>0) { tetrisLines+=clr; score+=clr*150; addFloat(480,220,'LINEA +'+(clr*150),'#38BDF8'); burst(480,260,'#38BDF8',16); beep(660,990,0.09); if(tetrisLines>=6) handleGoalReached(); }
  const idx = tetrisNextIdx; tetrisNextIdx = Math.floor(Math.random()*TETRO_SHAPES.length);
  tetrisCur = { shape: TETRO_SHAPES[idx], col: idx+1, c: Math.floor((10-TETRO_SHAPES[idx][0].length)/2), r: 0 };
  if (!tetrisFits(tetrisCur.shape, tetrisCur.c, tetrisCur.r)) hurt(100);
}
function rotateTetris() {
  const s = tetrisCur.shape, rot = s[0].map((_,ci)=>s.map(row=>row[ci]).reverse());
  if (tetrisFits(rot, tetrisCur.c, tetrisCur.r)) tetrisCur.shape = rot;
  else if (tetrisFits(rot, tetrisCur.c-1, tetrisCur.r)) { tetrisCur.shape = rot; tetrisCur.c--; }
  else if (tetrisFits(rot, tetrisCur.c+1, tetrisCur.r)) { tetrisCur.shape = rot; tetrisCur.c++; }
}
function resolveM3() {
  const pop = new Set();
  for (let r=0;r<8;r++) for (let col=0;col<6;col++) { const v=matchGrid[r][col]; if (v && v===matchGrid[r][col+1] && v===matchGrid[r][col+2]) { pop.add(r+','+col); pop.add(r+','+(col+1)); pop.add(r+','+(col+2)); } }
  for (let col=0;col<8;col++) for (let r=0;r<6;r++) { const v=matchGrid[r][col]; if (v && v===matchGrid[r+1][col] && v===matchGrid[r+2][col]) { pop.add(r+','+col); pop.add((r+1)+','+col); pop.add((r+2)+','+col); } }
  if (!pop.size) return 0;
  pop.forEach(k=>{ const p=k.split(','); const r=+p[0], col=+p[1]; matchGrid[r][col]=0; burst(256+col*56+28,56+r*56+28,'#FDE047',5); });
  for (let col=0;col<8;col++) {
    const vals=[]; for (let r=7;r>=0;r--) if(matchGrid[r][col]>0) vals.push(matchGrid[r][col]);
    for (let r=7;r>=0;r--) matchGrid[r][col] = vals[7-r] || (1+Math.floor(Math.random()*6));
  }
  return pop.size;
}
function swapM3(c1,r1,c2,r2) {
  const tmp=matchGrid[r1][c1]; matchGrid[r1][c1]=matchGrid[r2][c2]; matchGrid[r2][c2]=tmp;
  let tot=resolveM3();
  if (tot>0) { for(let k=0;k<3;k++) tot+=resolveM3(); score+=tot*35; addFloat(256+c2*56+28,56+r2*56+20,'COMBO +'+(tot*35),'#FDE047'); beep(660,990,0.08); if(score>=900) handleGoalReached(); }
  else { matchGrid[r2][c2]=matchGrid[r1][c1]; matchGrid[r1][c1]=tmp; beep(180,90,0.08); }
}
function hitRhythm(lane) {
  if (lane<0||lane>3||phase!=='playing'||won||dead) return;
  rhythmFlash[lane]=0.22;
  for (let i=0;i<rhythmNotes.length;i++) {
    const n=rhythmNotes[i];
    if (!n.hit && n.lane===lane && Math.abs(n.y-465)<58) {
      n.hit=true; rhythmHits++; rhythmCombo++; score+=90+Math.min(8,rhythmCombo)*15;
      addFloat(290+lane*100+42,440,'PERFECTO!','#4ADE80'); burst(290+lane*100+42,465,'#38BDF8',9); beep(660,990,0.08);
      if(rhythmHits>=16) handleGoalReached(); return;
    }
  }
  rhythmCombo=0; addFloat(290+lane*100+42,440,'FALLO','#F87171');
}
function playCard(slot) {
  if (cardBotTurnT>0||phase!=='playing'||won||dead) return;
  if (slot===0) { cardBotHp=Math.max(0,cardBotHp-8); score+=120; cardLastAction='Espada: -8 HP'; addFloat(700,175,'-8','#F87171'); burst(700,210,'#EF4444',12); beep(260,520,0.08); }
  else if (slot===1) { cardHeroShield=Math.min(18,cardHeroShield+8); score+=70; cardLastAction='Escudo: +8 DEF'; addFloat(250,175,'+8 DEF','#38BDF8'); burst(250,210,'#38BDF8',10); beep(440,660,0.08); }
  else if (slot===2) { cardHeroHp=Math.min(30,cardHeroHp+7); score+=60; cardLastAction='Pocima: +7 HP'; addFloat(250,175,'+7 HP','#4ADE80'); burst(250,210,'#4ADE80',10); beep(520,880,0.08); }
  else if (slot===3) { if(cardRayCd>0)return; cardRayCd=2; cardBotHp=Math.max(0,cardBotHp-12); score+=200; cardLastAction='Rayo: -12 HP!'; addFloat(700,165,'-12!','#FACC15'); burst(700,210,'#FACC15',16); beep(820,260,0.12); }
  if (cardBotHp<=0) { handleGoalReached(); return; }
  cardBotTurnT=0.65;
}

addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyR' && phase === 'playing') reset(false);
  if (mode === 'snake2d') {
    if ((e.code==='KeyW'||e.code==='ArrowUp')&&snakeDir.r===0) snakeNextDir={c:0,r:-1};
    if ((e.code==='KeyS'||e.code==='ArrowDown')&&snakeDir.r===0) snakeNextDir={c:0,r:1};
    if ((e.code==='KeyA'||e.code==='ArrowLeft')&&snakeDir.c===0) snakeNextDir={c:-1,r:0};
    if ((e.code==='KeyD'||e.code==='ArrowRight')&&snakeDir.c===0) snakeNextDir={c:1,r:0};
  } else if (mode === 'tetris2d') {
    if ((e.code==='KeyA'||e.code==='ArrowLeft')&&tetrisFits(tetrisCur.shape,tetrisCur.c-1,tetrisCur.r)) tetrisCur.c--;
    if ((e.code==='KeyD'||e.code==='ArrowRight')&&tetrisFits(tetrisCur.shape,tetrisCur.c+1,tetrisCur.r)) tetrisCur.c++;
    if (e.code==='KeyW'||e.code==='ArrowUp'||e.code==='Space'||e.code==='KeyJ') rotateTetris();
    if (e.code==='KeyS'||e.code==='ArrowDown') { if(tetrisFits(tetrisCur.shape,tetrisCur.c,tetrisCur.r+1)) tetrisCur.r++; else lockTetris(); }
  } else if (mode === 'pinball2d') {
    if ((e.code==='Space'||e.code==='KeyJ')&&pBall.stuck) { pBall.stuck=false; pBall.vx=190*(Math.random()>0.5?1:-1); pBall.vy=-460; beep(300,620,0.08); }
  } else if (mode === 'rhythm2d') {
    if (e.code==='KeyA'||e.code==='Digit1'||e.code==='ArrowLeft') hitRhythm(0);
    if (e.code==='KeyS'||e.code==='Digit2'||e.code==='ArrowDown') hitRhythm(1);
    if (e.code==='KeyD'||e.code==='Digit3'||e.code==='ArrowUp') hitRhythm(2);
    if (e.code==='KeyF'||e.code==='Digit4'||e.code==='ArrowRight') hitRhythm(3);
  } else if (mode === 'match3') {
    if (e.code==='KeyA'||e.code==='ArrowLeft') matchCursor.c=Math.max(0,matchCursor.c-1);
    if (e.code==='KeyD'||e.code==='ArrowRight') matchCursor.c=Math.min(7,matchCursor.c+1);
    if (e.code==='KeyW'||e.code==='ArrowUp') matchCursor.r=Math.max(0,matchCursor.r-1);
    if (e.code==='KeyS'||e.code==='ArrowDown') matchCursor.r=Math.min(7,matchCursor.r+1);
    if (e.code==='Space'||e.code==='KeyE'||e.code==='Enter') {
      if (!matchSelected) matchSelected={c:matchCursor.c,r:matchCursor.r};
      else { if(Math.abs(matchSelected.c-matchCursor.c)+Math.abs(matchSelected.r-matchCursor.r)===1) swapM3(matchSelected.c,matchSelected.r,matchCursor.c,matchCursor.r); matchSelected=null; }
    }
  } else if (mode === 'cards2d') {
    if (e.code==='Digit1'||e.code==='KeyA') playCard(0);
    if (e.code==='Digit2'||e.code==='KeyS') playCard(1);
    if (e.code==='Digit3'||e.code==='KeyD') playCard(2);
    if (e.code==='Digit4'||e.code==='KeyF'||e.code==='Space') playCard(3);
  } else {
    if (e.code === 'KeyJ' || e.code === 'Enter') shoot();
    if (e.code === 'KeyE') interact();
    if (mode === 'arcade' && e.code === 'Space' && ball.stuck) shoot();
  }
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
const t2dEl = document.getElementById('touch2d');
document.getElementById('t2d-toggle').onclick = () => { t2dEl.classList.remove('auto'); t2dEl.style.display = t2dEl.style.display === 'flex' ? 'none' : 'flex'; };
document.querySelectorAll('#touch2d [data-k]').forEach((b) => {
  const code = b.getAttribute('data-k');
  b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); dispatchEvent(new KeyboardEvent('keydown', { code })); });
  const up = () => { dispatchEvent(new KeyboardEvent('keyup', { code })); };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
});
c.addEventListener('pointerdown', (e) => {
  const rect = c.getBoundingClientRect(), cx = ((e.clientX-rect.left)/rect.width)*c.width, cy = ((e.clientY-rect.top)/rect.height)*c.height;
  if (mode === 'pinball2d') {
    if (pBall.stuck) { pBall.stuck=false; pBall.vx=190*(Math.random()>0.5?1:-1); pBall.vy=-460; beep(300,620,0.08); }
    else if (cx < c.width/2) flipL=0.25; else flipR=0.25;
    return;
  }
  if (mode === 'rhythm2d') { const ln=Math.floor((cx-280)/100); if(ln>=0&&ln<=3) hitRhythm(ln); return; }
  if (mode === 'match3') {
    const gc=Math.floor((cx-256)/56), gr=Math.floor((cy-56)/56);
    if (gc>=0&&gc<8&&gr>=0&&gr<8) {
      matchCursor={c:gc,r:gr};
      if (!matchSelected) matchSelected={c:gc,r:gr};
      else { const d=Math.abs(matchSelected.c-gc)+Math.abs(matchSelected.r-gr); if(d===1) swapM3(matchSelected.c,matchSelected.r,gc,gr); matchSelected=d===1||d===0?null:{c:gc,r:gr}; }
    }
    return;
  }
  if (mode === 'cards2d') { if(cy>=390) { const idx=Math.floor((cx-120)/185); if(idx>=0&&idx<4) playCard(idx); } return; }
  shoot();
});

function tileAt(cI, rI) {
  if (cI < 0 || rI < 0 || cI >= cols || rI >= rows) return 1;
  return tiles[rI * cols + cI];
}
function hurt(amt) {
  if (player.invuln > 0 || dead || won) return;
  if (ruleShieldT > 0) {
    ruleShieldT = 0; player.invuln = 0.85;
    beep(520, 880, 0.1);
    burst(player.x + player.w/2, player.y + player.h/2, '#38BDF8', 12);
    addFloat(player.x + player.w/2, player.y, 'ESCUDO!', '#38BDF8');
    return;
  }
  player.hp = Math.max(0, player.hp - amt);
  player.invuln = 0.85; shake = 7;
  beep(170, 70, 0.16, 'sawtooth');
  burst(player.x + player.w/2, player.y + player.h/2, '#D16D4A', 12);
  if (player.hp <= 0) { dead = true; beep(180, 50, 0.3, 'sawtooth'); }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (phase === 'playing' && !won && !dead) {
    t += dt;
    player.dashCd = Math.max(0, player.dashCd - dt);
    player.dashT = Math.max(0, player.dashT - dt);
    player.shootCd = Math.max(0, player.shootCd - dt);
    player.invuln = Math.max(0, player.invuln - dt);
    shake = Math.max(0, shake - dt * 24);

    const ax = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const ay = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);

    if (mode === 'snake2d') {
      camX = 0; camY = 0; snakeStepT += dt;
      if (snakeStepT >= Math.max(0.08, 0.14 - snakeSegs.length * 0.003)) {
        snakeStepT = 0; snakeDir = {c:snakeNextDir.c, r:snakeNextDir.r};
        const hd = {c:snakeSegs[0].c+snakeDir.c, r:snakeSegs[0].r+snakeDir.r};
        if (hd.c<1||hd.c>=23||hd.r<1||hd.r>=13||snakeSegs.some(s=>s.c===hd.c&&s.r===hd.r)) {
          hurt(35); snakeSegs=[{c:8,r:7},{c:7,r:7},{c:6,r:7}]; snakeDir={c:1,r:0}; snakeNextDir={c:1,r:0};
        } else {
          snakeSegs.unshift(hd);
          if (hd.c===snakeApple.c && hd.r===snakeApple.r) {
            score+=100; addFloat(hd.c*TILE+20,hd.r*TILE,'+100','#FDE047'); burst(hd.c*TILE+20,hd.r*TILE+20,'#4ADE80',12); beep(660,990,0.08);
            snakeApple={c:2+Math.floor(Math.random()*20),r:2+Math.floor(Math.random()*10)};
            if (snakeSegs.length >= 14) handleGoalReached();
          } else snakeSegs.pop();
        }
      }
      activeHint = 'Longitud ' + snakeSegs.length + '/14';
    } else if (mode === 'tetris2d') {
      camX = 0; camY = 0; tetrisFallT += dt;
      if (tetrisFallT >= Math.max(0.18, 0.55 - tetrisLines * 0.045)) {
        tetrisFallT = 0;
        if (tetrisFits(tetrisCur.shape, tetrisCur.c, tetrisCur.r+1)) tetrisCur.r++; else lockTetris();
      }
      activeHint = 'Lineas ' + tetrisLines + '/6';
    } else if (mode === 'pinball2d') {
      camX = 0; camY = 0;
      flipL = (keys.KeyA||keys.ArrowLeft) ? Math.max(flipL, 0.12) : Math.max(0, flipL - dt);
      flipR = (keys.KeyD||keys.ArrowRight) ? Math.max(flipR, 0.12) : Math.max(0, flipR - dt);
      for (const bmp of pinballBumpers) bmp.hit = Math.max(0, bmp.hit - dt*4);
      if (!pBall.stuck) {
        pBall.vy += 420 * dt; pBall.x += pBall.vx * dt; pBall.y += pBall.vy * dt;
        if (pBall.x<252) { pBall.x=252; pBall.vx=Math.abs(pBall.vx)*0.92; }
        if (pBall.x>708) { pBall.x=708; pBall.vx=-Math.abs(pBall.vx)*0.92; }
        if (pBall.y<32) { pBall.y=32; pBall.vy=Math.abs(pBall.vy)*0.92; }
        for (const bmp of pinballBumpers) {
          const dx=pBall.x-bmp.x, dy=pBall.y-bmp.y, d=Math.hypot(dx,dy)||1;
          if (d < bmp.r+pBall.r) {
            pBall.x=bmp.x+(dx/d)*(bmp.r+pBall.r+1); pBall.y=bmp.y+(dy/d)*(bmp.r+pBall.r+1);
            pBall.vx=(dx/d)*380; pBall.vy=(dy/d)*380; bmp.hit=1; score+=bmp.pts;
            addFloat(bmp.x,bmp.y-16,'+'+bmp.pts,'#F472B6'); burst(bmp.x,bmp.y,'#38BDF8',9); beep(540,920,0.07);
          }
        }
        if (pBall.y>475 && pBall.y<515 && pBall.vy>0) {
          if (pBall.x>=290 && pBall.x<=465) { pBall.vy=flipL>0?-540:-310; pBall.vx+=flipL>0?130:35; beep(300,620,0.06); }
          else if (pBall.x>=495 && pBall.x<=670) { pBall.vy=flipR>0?-540:-310; pBall.vx-=flipR>0?130:35; beep(300,620,0.06); }
        }
        if (score >= 1000) handleGoalReached();
        if (pBall.y > 560) { hurt(34); pBall.stuck=true; pBall.x=480; pBall.y=440; }
      }
      activeHint = pBall.stuck ? 'Espacio/Click lanza bola' : 'Meta 1000 PTS';
    } else if (mode === 'rhythm2d') {
      camX = 0; camY = 0;
      for (let i=0;i<4;i++) rhythmFlash[i] = Math.max(0, rhythmFlash[i]-dt*3.5);
      rhythmSpawnCd -= dt;
      if (rhythmSpawnCd <= 0) { rhythmSpawnCd = Math.max(0.36, 0.62 - rhythmHits*0.01); rhythmNotes.push({lane:Math.floor(Math.random()*4),y:-24,hit:false}); }
      for (let i=rhythmNotes.length-1;i>=0;i--) {
        const n=rhythmNotes[i]; n.y+=315*dt;
        if (n.hit) rhythmNotes.splice(i,1);
        else if (n.y>535) { rhythmCombo=0; hurt(8); rhythmNotes.splice(i,1); }
      }
      activeHint = 'Aciertos ' + rhythmHits + '/16 · Combo x' + rhythmCombo;
    } else if (mode === 'match3') {
      camX = 0; camY = 0; activeHint = 'Clic 2 gemas · Meta 900 PTS';
    } else if (mode === 'cards2d') {
      camX = 0; camY = 0;
      if (cardBotTurnT > 0) {
        cardBotTurnT -= dt;
        if (cardBotTurnT <= 0) {
          const raw = 4 + Math.floor(Math.random()*4), abs = Math.min(cardHeroShield, raw);
          cardHeroShield -= abs; const dmg = raw - abs;
          cardHeroHp = Math.max(0, cardHeroHp - dmg); cardRayCd = Math.max(0, cardRayCd - 1);
          cardLastAction = 'Rival ataca: -' + dmg + ' HP';
          addFloat(250, 175, dmg>0 ? '-'+dmg : 'BLOQ!', '#F87171'); beep(180,90,0.08);
          if (cardHeroHp <= 0) hurt(100);
        }
      }
      activeHint = cardLastAction;
    } else if (mode === 'arcade') {
      camX = 0; camY = 0;
      const pSpd = ((keys.ShiftLeft || keys.ShiftRight) ? 1.55 : 1) * ((D.moveSpeed || 265) * 1.55);
      paddle.x = Math.max(TILE, Math.min(23*TILE - paddle.w, paddle.x + ax * pSpd * dt));
      if (ball.stuck) {
        ball.x = paddle.x + paddle.w/2; ball.y = paddle.y - ball.r - 2;
      } else {
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.x - ball.r < TILE) { ball.x = TILE + ball.r; ball.vx = Math.abs(ball.vx); }
        if (ball.x + ball.r > 23*TILE) { ball.x = 23*TILE - ball.r; ball.vx = -Math.abs(ball.vx); }
        if (ball.y - ball.r < TILE) { ball.y = TILE + ball.r; ball.vy = Math.abs(ball.vy); }
        if (ball.vy > 0 && ball.y + ball.r >= paddle.y && ball.y - ball.r <= paddle.y + paddle.h && ball.x >= paddle.x - 4 && ball.x <= paddle.x + paddle.w + 4) {
          const rel = (ball.x - (paddle.x + paddle.w/2)) / (paddle.w/2);
          const spd = Math.min(520, Math.hypot(ball.vx, ball.vy) * 1.02);
          const ang = rel * (Math.PI / 3);
          ball.vx = Math.sin(ang) * spd; ball.vy = -Math.abs(Math.cos(ang) * spd); ball.y = paddle.y - ball.r - 1;
          beep(300, 620, 0.06);
        }
        const bc = Math.floor(ball.x / TILE), br = Math.floor(ball.y / TILE);
        if (bc >= 1 && bc < 23 && br >= 1 && br <= 9) {
          const idx = br * cols + bc, tv = tiles[idx];
          if (tv >= 1 && tv <= 4) {
            if (tv === 1) { tiles[idx] = 2; score += 60; beep(340, 520, 0.06); }
            else if (tv === 4) {
              tiles[idx] = 0; score += 180;
              for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
                const nc = bc + dc, nr = br + dr;
                if (nc >= 1 && nc < 23 && nr >= 1 && nr <= 9) {
                  const nIdx = nr * cols + nc;
                  if (tiles[nIdx] >= 1 && tiles[nIdx] <= 4) { tiles[nIdx] = 0; score += 75; }
                }
              }
              beep(140, 55, 0.18, 'sawtooth');
            }
            else { tiles[idx] = 0; score += (tv === 3 ? 150 : 100); beep(660, 990, 0.07); }
            ball.vy *= -1; burst(bc*TILE+20, br*TILE+20, D.accentColor||'#C8A464', 10);
          }
        }
        if (ball.y - ball.r > worldH) { hurt(34); ball.stuck = true; }
      }
      if (countBricks() === 0) handleGoalReached();
    } else {
      if (mode === 'racing2d') {
        carAngle += ax * 3.4 * dt;
        const maxSpd = (keys.ShiftLeft || keys.ShiftRight ? 1.55 : 1) * (D.moveSpeed || 265) * 1.25;
        if (ay < 0) carSpeed = Math.min(maxSpd, carSpeed + 460 * dt);
        else if (ay > 0) carSpeed = Math.max(-maxSpd * 0.45, carSpeed - 420 * dt);
        else carSpeed *= Math.exp(-3.2 * dt);
        player.vx = Math.cos(carAngle) * carSpeed;
        player.vy = Math.sin(carAngle) * carSpeed;
        player.facing = Math.cos(carAngle) >= 0 ? 1 : -1;
        player.aimX = Math.cos(carAngle);
        player.aimY = Math.sin(carAngle);
      } else {
        if (ax !== 0) player.facing = ax > 0 ? 1 : -1;
        if (ax !== 0 || ay !== 0) { const mag = Math.hypot(ax, ay) || 1; player.aimX = ax / mag; player.aimY = ay / mag; }
        if ((keys.ShiftLeft || keys.ShiftRight) && D.dashEnabled !== false && player.dashCd <= 0 && (mode === 'runner' || ax !== 0 || (!hasGravity && ay !== 0))) {
          player.dashCd = 0.85; player.dashT = 0.14; beep(360, 140, 0.08);
        }
        const boost = 1 + Math.floor(xp / 100) * 0.06;
        if (mode === 'runner') {
          player.facing = 1;
          const runSpd = (D.moveSpeed || 265) * 1.15 + Math.min(180, t * 5);
          player.vx = (player.dashT > 0 ? runSpd * 1.8 : runSpd) * boost;
        } else if (player.dashT > 0) {
          const dx = hasGravity ? player.facing : player.aimX;
          const dy = hasGravity ? 0 : player.aimY;
          player.vx = dx * (D.moveSpeed || 265) * 2.2 * boost;
          if (!hasGravity) player.vy = dy * (D.moveSpeed || 265) * 2.2 * boost;
        } else {
          player.vx = ax * (D.moveSpeed || 265) * boost;
          if (!hasGravity) player.vy = ay * (D.moveSpeed || 265) * boost;
        }
      }

      if (hasGravity) {
        player.vy += (D.gravity || 1380) * dt;
        if (player.onGround) { player.coyote = 0.1; player.jumpsLeft = D.doubleJump !== false ? 2 : 1; }
        else player.coyote = Math.max(0, player.coyote - dt);
        if (keys.Space || keys.KeyW || keys.ArrowUp) {
          if (player.coyote > 0) { player.vy = -(D.jumpForce || 540); player.onGround = false; player.coyote = 0; player.jumpsLeft--; keys.Space = keys.KeyW = keys.ArrowUp = false; beep(240, 480, 0.09); }
          else if (player.jumpsLeft > 0) { player.vy = -(D.jumpForce || 540) * 0.9; player.jumpsLeft--; keys.Space = keys.KeyW = keys.ArrowUp = false; burst(player.x+player.w/2, player.y+player.h, '#F2F3F5', 6); beep(320, 560, 0.09); }
        }
      }

      player.x += player.vx * dt;
      let c0 = Math.floor(player.x / TILE), c1 = Math.floor((player.x + player.w - 0.1) / TILE);
      let r0 = Math.floor(player.y / TILE), r1 = Math.floor((player.y + player.h - 0.1) / TILE);
      for (let r=r0;r<=r1;r++) for (let col=c0;col<=c1;col++) if (tileAt(col,r)===1) { if (player.vx>0) player.x=col*TILE-player.w; else if (player.vx<0) player.x=(col+1)*TILE; if (mode==='racing2d') carSpeed *= 0.3; }

      const prevBottom = player.y + player.h;
      player.y += player.vy * dt; player.onGround = false;
      c0 = Math.floor(player.x / TILE); c1 = Math.floor((player.x + player.w - 0.1) / TILE);
      r0 = Math.floor(player.y / TILE); r1 = Math.floor((player.y + player.h - 0.1) / TILE);
      for (let r=r0;r<=r1;r++) for (let col=c0;col<=c1;col++) {
        const tv = tileAt(col,r), top = r*TILE;
        if (tv===1 || (hasGravity && tv===2 && player.vy>=0 && prevBottom<=top+10)) {
          if (player.vy>0) { player.y=top-player.h; player.vy=0; player.onGround=true; }
          else if (player.vy<0 && tv===1) { player.y=(r+1)*TILE; player.vy=0; }
        }
      }

      activeHint = '';
      c0 = Math.floor(player.x / TILE); c1 = Math.floor((player.x + player.w - 0.1) / TILE);
      r0 = Math.floor(player.y / TILE); r1 = Math.floor((player.y + player.h - 0.1) / TILE);
      for (let r=r0;r<=r1;r++) for (let col=c0;col<=c1;col++) {
        if (col<0||r<0||col>=cols||r>=rows) continue;
        const idx = r*cols+col, tv = tiles[idx];
        if (tv === 3) { tiles[idx]=0; collected++; score+=100; xp+=25; beep(660,990,0.08); burst(col*TILE+20, r*TILE+20, D.accentColor||'#C8A464', 10); }
        else if (tv === 11) { tiles[idx]=0; keysCollected++; score+=200; beep(880,1320,0.12); burst(col*TILE+20, r*TILE+20, '#FACC15', 14); }
        else if (tv === 4 || tv === 12) { hurt(tv === 12 ? 32 : 28); if (hasGravity) player.vy=-340; }
        else if (tv === 8) {
          if (hasGravity) { player.vy=-(D.jumpForce||540)*1.45; player.onGround=false; beep(200,740,0.14); }
          else { tiles[idx]=0; player.hp=Math.min(100, player.hp+35); score+=50; beep(440,880,0.12); }
        }
        else if (tv === 9 && mode !== 'rpg') {
          tiles[idx]=0; spawnPt={col,row:r}; npcTalkedCount++; score+=100;
          if (mode === 'puzzle' || mode === 'racing2d') switchesLit++;
          beep(440,880,0.12); burst(col*TILE+20, r*TILE+20, '#6C8EEF', 10);
        }
        else if (tv === 5) {
          const reqRpg = (mode==='rpg' && totalCollectibles>0) ? Math.ceil(totalCollectibles*0.5) : 0;
          const pendingRule = (D.gameRules || []).find(gr => gr.action === 'open_goal' && !firedRules.has(gr.id));
          if (keysCollected < totalKeys) activeHint = 'Falta(n) ' + (totalKeys - keysCollected) + ' llave(s)';
          else if ((mode === 'puzzle' || mode === 'racing2d') && switchesLit < totalSwitches) activeHint = 'Falta(n) ' + (totalSwitches - switchesLit) + ' nodo(s)';
          else if (collected < reqRpg) activeHint = 'Faltan ' + (reqRpg - collected) + ' reliquias';
          else if (pendingRule) activeHint = 'Bloqueado: ' + pendingRule.label;
          else handleGoalReached();
        }
      }

      if (mode === 'rpg') {
        let nearD = ''; const pcx = player.x+player.w/2, pcy = player.y+player.h/2;
        for (const npc of npcs) {
          if (Math.hypot(pcx-(npc.col*TILE+20), pcy-(npc.row*TILE+20)) < TILE*1.75) { nearD = rpgLines[npc.lineIdx]; activeHint='[E] Dialogo'; break; }
        }
        activeDialogue = nearD;
      }

      if (mode === 'survivor') {
        const level = 1 + Math.floor(xp / 100);
        wave = 1 + Math.floor(t / 10);
        waveSpawnCd -= dt;
        if (waveSpawnCd <= 0 && enemies.filter(e=>e.alive).length < 20) {
          waveSpawnCd = Math.max(0.7, 2.3 - wave*0.25);
          const sc = Math.max(2, Math.min(cols-3, Math.floor(player.x/TILE) + (Math.random()>0.5?9:-9)));
          const sr = Math.max(2, Math.min(rows-3, 2 + Math.floor(Math.random()*(rows-4))));
          if (tileAt(sc, sr) === 0) enemies.push({ kind: wave%2===0?'drone':'patrol', x: sc*TILE+6, y: sr*TILE+4, baseY: sr*TILE+4, w: 28, h: 30, vx: 0, hp: 1+(wave>=3?1:0), maxHp: 2, shootT: 3, alive: true, phase: t });
        }
        autoFireCd -= dt;
        if (autoFireCd <= 0 && D.hasWeapon !== false) {
          autoFireCd = Math.max(0.24, 0.58 - (level - 1) * 0.05);
          let best = null, bestD = 420;
          for (const en of enemies) if (en.alive) { const d = Math.hypot(en.x-player.x, en.y-player.y); if (d < bestD) { bestD = d; best = en; } }
          if (best) shoot(best.x - player.x, best.y - player.y);
        }
        if (t >= 45) handleGoalReached();
      }

      if (mode === 'towerdefense') {
        wave = 1 + Math.floor(t / 12);
        waveSpawnCd -= dt;
        if (waveSpawnCd <= 0 && enemies.filter(e=>e.alive).length < 14) {
          waveSpawnCd = Math.max(0.8, 2.2 - wave*0.2);
          const sr = 2 + Math.floor(Math.random() * Math.max(1, rows - 4));
          enemies.push({ kind: wave>=3?'drone':'patrol', x: (cols-3)*TILE, y: sr*TILE+4, baseY: sr*TILE+4, w: 28, h: 30, vx: -(58 + wave*8), hp: 2 + Math.floor(wave/2), maxHp: 3, shootT: 3, alive: true, phase: t });
        }
        for (const tur of turrets2d) {
          tur.cd -= dt;
          if (tur.cd <= 0) {
            const target = enemies.find(e => e.alive && Math.hypot(e.x - tur.x, e.y - tur.y) < 300);
            if (target) {
              tur.cd = 0.55;
              const dx = target.x - tur.x, dy = target.y - tur.y, mag = Math.hypot(dx, dy) || 1;
              bullets.push({ x: tur.x, y: tur.y, vx: (dx/mag)*520, vy: (dy/mag)*520, life: 1.0 });
            }
          }
        }
        activeHint = 'Base ' + Math.round(baseHp2d) + '% · Bajas ' + tdKills + '/12 · [E] Torreta';
        if (tdKills >= 12 || t >= 45) handleGoalReached();
      }

      if (mode === 'sports2d' && soccerBall2d) {
        const pcx = player.x + player.w/2, pcy = player.y + player.h/2;
        if (Math.hypot(soccerBall2d.x - pcx, soccerBall2d.y - pcy) < 28) {
          soccerBall2d.vx += (soccerBall2d.x - pcx) * 14 * dt;
          soccerBall2d.vy += (soccerBall2d.y - pcy) * 14 * dt;
        }
        soccerBall2d.x += soccerBall2d.vx * dt; soccerBall2d.y += soccerBall2d.vy * dt;
        soccerBall2d.vx *= Math.exp(-2.2 * dt); soccerBall2d.vy *= Math.exp(-2.2 * dt);
        if (soccerBall2d.y < TILE + 10) { soccerBall2d.y = TILE + 10; soccerBall2d.vy = Math.abs(soccerBall2d.vy) * 0.85; }
        if (soccerBall2d.y > worldH - TILE - 10) { soccerBall2d.y = worldH - TILE - 10; soccerBall2d.vy = -Math.abs(soccerBall2d.vy) * 0.85; }
        const midY = worldH / 2;
        if (soccerBall2d.x > worldW - TILE * 1.4) {
          if (Math.abs(soccerBall2d.y - midY) < TILE * 2.4) {
            goalsPlayer2d++; score += 300; soccerBall2d = { x: worldW/2, y: midY, vx: 0, vy: 0 }; beep(520, 1020, 0.2);
            if (goalsPlayer2d >= 3) handleGoalReached();
          } else { soccerBall2d.x = worldW - TILE * 1.4; soccerBall2d.vx = -Math.abs(soccerBall2d.vx) * 0.85; }
        }
        if (soccerBall2d.x < TILE * 1.4) {
          if (Math.abs(soccerBall2d.y - midY) < TILE * 2.4) {
            goalsAi2d++; soccerBall2d = { x: worldW/2, y: midY, vx: 0, vy: 0 }; beep(180, 90, 0.2);
            if (goalsAi2d >= 3) hurt(100);
          } else { soccerBall2d.x = TILE * 1.4; soccerBall2d.vx = Math.abs(soccerBall2d.vx) * 0.85; }
        }
        activeHint = 'Marcador ' + goalsPlayer2d + ' - ' + goalsAi2d;
      }

      let seenThisFrame = false;
      for (const en of enemies) {
        if (!en.alive) continue;
        if (mode === 'towerdefense') {
          en.x += en.vx * dt;
          if (en.x < TILE * 2.2) {
            en.alive = false; baseHp2d = Math.max(0, baseHp2d - 20); beep(160, 80, 0.14);
            if (baseHp2d <= 0) hurt(100);
          }
          continue;
        } else if (mode === 'sports2d' && soccerBall2d) {
          const dx = soccerBall2d.x - en.x, dy = soccerBall2d.y - en.y, dist = Math.hypot(dx, dy) || 1;
          en.x += (dx/dist)*120*dt; en.y += (dy/dist)*120*dt; en.vx = dx;
          if (dist < 28) { soccerBall2d.vx = -290; soccerBall2d.vy = ((worldH/2 - soccerBall2d.y)/Math.max(40, worldH))*180; }
          continue;
        } else if (en.kind === 'boss') {
          en.x += en.vx * dt;
          const ec = Math.floor((en.x + (en.vx>0?en.w:0))/TILE), er = Math.floor((en.y+en.h*0.5)/TILE);
          if (tileAt(ec,er)===1) en.vx *= -1;
          en.shootT -= dt;
          const rage = en.hp <= en.maxHp * 0.5;
          if (en.shootT <= 0 && Math.abs(en.x - player.x) < 620) {
            en.shootT = rage ? 1.15 : 1.65;
            const dx = player.x-en.x, dy = player.y-en.y, ang = Math.atan2(dy, dx);
            const spreads = rage ? [-0.24, 0, 0.24] : [0];
            for (const off of spreads) bullets.push({ x: en.x+en.w/2, y: en.y+en.h/2, vx: Math.cos(ang+off)*310, vy: Math.sin(ang+off)*310, life: 2.3, fromEnemy: true });
          }
        } else if (mode === 'stealth') {
          if (stealthAlert >= 85) {
            const dx = player.x - en.x, dy = player.y - en.y, dist = Math.hypot(dx, dy) || 1;
            const nx = en.x + (dx/dist)*82*dt, ny = en.y + (dy/dist)*82*dt;
            if (tileAt(Math.floor((nx+en.w/2)/TILE), Math.floor((en.y+en.h/2)/TILE)) !== 1) en.x = nx;
            if (tileAt(Math.floor((en.x+en.w/2)/TILE), Math.floor((ny+en.h/2)/TILE)) !== 1) en.y = ny;
            en.vx = dx;
            en.shootT -= dt;
            if (en.shootT <= 0 && dist < 340) {
              en.shootT = 1.5;
              bullets.push({ x: en.x+en.w/2, y: en.y+en.h/2, vx: (dx/dist)*280, vy: (dy/dist)*280, life: 2.0, fromEnemy: true });
            }
          } else {
            en.x += en.vx * dt;
            const ec = Math.floor((en.x + (en.vx>0?en.w:0))/TILE), er = Math.floor((en.y+en.h*0.5)/TILE);
            if (tileAt(ec,er)===1) en.vx *= -1;
          }
          const dirAng = en.vx >= 0 ? 0 : Math.PI;
          const vxP = (player.x+player.w/2) - (en.x+en.w/2), vyP = (player.y+player.h/2) - (en.y+en.h/2);
          const dP = Math.hypot(vxP, vyP);
          if (dP < TILE * 4.8) {
            let diff = Math.atan2(vyP, vxP) - dirAng;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const midC = Math.floor((en.x + en.w/2 + vxP*0.5)/TILE), midR = Math.floor((en.y + en.h/2 + vyP*0.5)/TILE);
            if (Math.abs(diff) < 0.44 && tileAt(midC, midR) !== 1) seenThisFrame = true;
          }
        } else if (mode === 'survivor' || mode === 'topdown' || mode === 'rpg' || mode === 'beatemup' || mode === 'roguelike' || mode === 'fighting') {
          const dx = player.x - en.x, dy = player.y - en.y, dist = Math.hypot(dx, dy) || 1;
          if (mode === 'survivor' || mode === 'fighting' || dist < 360) {
            const spd = mode==='survivor' ? 76 + wave*6 : (mode==='beatemup' || mode==='fighting') ? 90 : (en.kind==='drone'?72:58);
            const nx = en.x + (dx/dist)*spd*dt, ny = mode==='fighting' ? en.y : en.y + (dy/dist)*spd*dt;
            if (tileAt(Math.floor((nx+en.w/2)/TILE), Math.floor((en.y+en.h/2)/TILE)) !== 1) en.x = nx;
            if (mode !== 'fighting' && tileAt(Math.floor((en.x+en.w/2)/TILE), Math.floor((ny+en.h/2)/TILE)) !== 1) en.y = ny;
            en.vx = dx;
          }
        } else if (mode === 'shooter') {
          en.x += en.vx * dt; en.y = en.baseY + Math.sin(t*3.2+en.phase)*34;
          if (en.x < TILE) en.x = worldW - TILE*2;
          en.shootT -= dt;
          if (en.shootT <= 0 && Math.abs(en.x - player.x) < 620) {
            en.shootT = 1.9 + Math.random()*1.1;
            const dx = player.x-en.x, dy = player.y-en.y, mag = Math.hypot(dx,dy)||1;
            bullets.push({ x: en.x, y: en.y+en.h/2, vx: (dx/mag)*290, vy: (dy/mag)*290, life: 2.2, fromEnemy: true });
          }
        } else if (en.kind === 'drone') {
          const dx = player.x - en.x; if (Math.abs(dx) < 340) en.x += Math.sign(dx)*68*dt;
          en.y = en.baseY + Math.sin(t*3.5+en.phase)*26;
        } else {
          en.x += en.vx * dt;
          const ec = Math.floor((en.x + (en.vx>0?en.w:0))/TILE), er = Math.floor((en.y+en.h*0.5)/TILE);
          const fc = Math.floor((en.x + (en.vx>0?en.w:-2))/TILE);
          if (tileAt(ec,er)===1 || tileAt(fc,er+1)===0) en.vx *= -1;
        }
        if (player.x<en.x+en.w && player.x+player.w>en.x && player.y<en.y+en.h && player.y+player.h>en.y) {
          if (hasGravity && en.kind!=='boss' && player.vy>0 && player.y+player.h-player.vy*dt<=en.y+14) {
            en.alive=false; enemiesDefeated++; score+=150; player.vy=-(D.jumpForce||540)*0.85; beep(300,640,0.1);
          } else hurt(en.kind === 'boss' ? 30 : 22);
        }
      }
      if (mode === 'stealth') {
        stealthAlert = seenThisFrame ? Math.min(100, stealthAlert + 64 * dt) : Math.max(0, stealthAlert - 24 * dt);
        if (stealthAlert > 20) activeHint = 'Alerta sigilo: ' + Math.round(stealthAlert) + '%';
      }

      for (let i=bullets.length-1;i>=0;i--) {
        const b = bullets[i]; b.x+=b.vx*dt; b.y+=b.vy*dt; b.life-=dt;
        let hit = b.life<=0 || tileAt(Math.floor(b.x/TILE), Math.floor(b.y/TILE))===1;
        if (!hit && b.fromEnemy) {
          if (b.x>player.x && b.x<player.x+player.w && b.y>player.y && b.y<player.y+player.h) { hit=true; hurt(16); }
        } else if (!hit) {
          for (const en of enemies) if (en.alive && b.x>en.x && b.x<en.x+en.w && b.y>en.y && b.y<en.y+en.h) {
            hit=true; en.hp--; burst(b.x,b.y,'#C8A464',7);
            if (en.hp<=0) { en.alive=false; enemiesDefeated++; if (mode === 'towerdefense') tdKills++; score+=(en.kind==='boss'?500:150); xp+=35; beep(320,620,0.12); }
            break;
          }
        }
        if (hit) bullets.splice(i, 1);
      }

      if ((mode==='shooter' || mode==='fighting' || mode==='bossrush') && enemies.length>0 && enemies.every(e=>!e.alive)) handleGoalReached();

      if (ruleBannerT > 0) ruleBannerT = Math.max(0, ruleBannerT - dt);
      for (const rule of (D.gameRules || [])) {
        if (firedRules.has(rule.id)) continue;
        let trig = false;
        if (rule.trigger === 'collect_gems') trig = collected >= rule.threshold;
        else if (rule.trigger === 'defeat_enemies') trig = enemiesDefeated >= rule.threshold;
        else if (rule.trigger === 'touch_key') trig = keysCollected >= Math.max(1, rule.threshold);
        else if (rule.trigger === 'reach_npc') trig = npcTalkedCount >= Math.max(1, rule.threshold);
        else if (rule.trigger === 'timer_sec') trig = t >= rule.threshold;
        if (trig) {
          firedRules.add(rule.id);
          if (rule.action === 'grant_shield') {
            ruleShieldT = 999; beep(480, 960, 0.12); addFloat(player.x+16, player.y-8, 'ESCUDO!', '#38BDF8');
          } else if (rule.action === 'bonus_score') {
            const pts = Math.max(100, Math.round(rule.threshold || 1) * 150);
            score += pts; beep(660, 990, 0.1); addFloat(player.x+16, player.y-8, '+' + pts, '#FACC15');
          } else if (rule.action === 'win_game') {
            handleGoalReached();
          } else if (rule.action === 'open_goal') {
            beep(520, 1040, 0.14); burst(player.x+16, player.y+16, '#38BDF8', 14);
          } else beep(480, 820, 0.1);
          if (rule.payload || rule.action === 'show_dialogue' || rule.action === 'open_goal') {
            ruleBanner = rule.payload || rule.label; ruleBannerT = 4.2;
          }
        }
      }

      const targetCamX = Math.max(0, Math.min(worldW - c.width, player.x + player.w/2 - c.width/2));
      const targetCamY = Math.max(0, Math.min(Math.max(0, worldH - c.height), player.y + player.h/2 - c.height/2));
      camX += (targetCamX - camX) * (1 - Math.exp(-10 * dt));
      camY += (targetCamY - camY) * (1 - Math.exp(-10 * dt));
    }
  }

  for (let i=parts.length-1;i>=0;i--){ const p=parts[i]; p.x+=p.vx*dt; p.y+=p.vy*dt; p.life-=dt; if(p.life<=0) parts.splice(i,1); }
  for (let i=fTexts.length-1;i>=0;i--){ const ft=fTexts[i]; ft.y+=ft.vy*dt; ft.life-=dt; if(ft.life<=0) fTexts.splice(i,1); }
  for (let i=meleeWaves.length-1;i>=0;i--){ meleeWaves[i].life-=dt; meleeWaves[i].r+=240*dt; if(meleeWaves[i].life<=0) meleeWaves.splice(i,1); }

  const L = levels[curLevelIdx] || {};
  const th = L.parallaxTheme || D.parallaxTheme || (mode === 'shooter' ? 'espacio' : 'ciudad');
  const bgMed = LC.startMenu && LC.startMenu.bgMediaId ? LMEDIA[LC.startMenu.bgMediaId] : null;
  if (bgMed && bgMed.kind === 'image') {
    if (!window._bgImgEl) { window._bgImgEl = new Image(); window._bgImgEl.src = bgMed.dataUrl; }
    if (window._bgImgEl.complete) {
      ctx.drawImage(window._bgImgEl, 0, 0, c.width, c.height);
      ctx.fillStyle = 'rgba(9,10,13,0.42)';
      ctx.fillRect(0, 0, c.width, c.height);
    } else {
      ctx.fillStyle = L.bgColor || D.bgColor || '#0B0C10'; ctx.fillRect(0, 0, c.width, c.height);
    }
  } else {
    const gr = ctx.createLinearGradient(0, 0, 0, c.height);
    if (th === 'ciudad') { gr.addColorStop(0,'#10193A'); gr.addColorStop(0.5,'#25295C'); gr.addColorStop(0.86,'#4A2C5D'); gr.addColorStop(1, L.bgColor||D.bgColor||'#1E1F3B'); }
    else if (th === 'industrial') { gr.addColorStop(0,'#151921'); gr.addColorStop(0.52,'#2C2824'); gr.addColorStop(0.86,'#4E3422'); gr.addColorStop(1, L.bgColor||D.bgColor||'#291E18'); }
    else if (th === 'espacio') { gr.addColorStop(0,'#050714'); gr.addColorStop(0.52,'#111A3E'); gr.addColorStop(1, L.bgColor||D.bgColor||'#1D1B4B'); }
    else if (th === 'selva') { gr.addColorStop(0,'#0D2B26'); gr.addColorStop(0.52,'#1A4D3E'); gr.addColorStop(0.86,'#2D7A58'); gr.addColorStop(1, L.bgColor||D.bgColor||'#194331'); }
    else if (th === 'caldera') { gr.addColorStop(0,'#1F0A10'); gr.addColorStop(0.52,'#47141D'); gr.addColorStop(0.86,'#7C2D12'); gr.addColorStop(1, L.bgColor||D.bgColor||'#35141A'); }
    else { gr.addColorStop(0,'#0A0F1F'); gr.addColorStop(0.54,'#192342'); gr.addColorStop(0.88,'#2C355A'); gr.addColorStop(1, L.bgColor||D.bgColor||'#181E30'); }
    ctx.fillStyle = gr; ctx.fillRect(0, 0, c.width, c.height);

    const sunX = c.width * 0.78 - (camX * 0.025) % 100, sunY = c.height * 0.23;
    const sunCol = th === 'industrial' || th === 'caldera' ? '#FB923C' : th === 'selva' ? '#6EE7B7' : th === 'ciudad' ? '#F472B6' : (L.accentColor || D.accentColor || '#FDE047');
    ctx.save(); ctx.fillStyle = sunCol;
    ctx.globalAlpha = 0.1; ctx.beginPath(); ctx.arc(sunX, sunY, th==='espacio'?94:72, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = 0.2; ctx.beginPath(); ctx.arc(sunX, sunY, th==='espacio'?62:48, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.arc(sunX, sunY, th==='espacio'?40:28, 0, Math.PI*2); ctx.fill();
    ctx.restore();

    ctx.fillStyle = th === 'caldera' ? 'rgba(253,186,116,0.5)' : th === 'selva' ? 'rgba(167,243,208,0.45)' : 'rgba(255,255,255,0.42)';
    const sc = (th === 'espacio' || mode === 'shooter') ? 68 : 28;
    for (let i=0;i<sc;i++) {
      const sp = mode === 'shooter' ? (42 + (i % 4) * 28) : 4;
      const sxp = (((i * 97 - camX * 0.05 - t * sp) % c.width) + c.width) % c.width;
      const syp = (i * 43 + 19) % Math.round(c.height * 0.65);
      ctx.fillRect(sxp, syp, i % 5 === 0 ? 3 : 1.6, i % 5 === 0 ? 3 : 1.6);
    }

    if (th === 'espacio' || mode === 'shooter') {
      ctx.fillStyle = 'rgba(99,102,241,0.14)';
      for (let i=0;i<6;i++) {
        const nx = (((i * 220 - camX * 0.14 - t * 22) % (c.width + 260)) + c.width + 260) % (c.width + 260) - 130;
        ctx.beginPath(); ctx.ellipse(nx, c.height * 0.66 + (i % 2) * 34, 155, 40, -0.08, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = th === 'industrial' || th === 'caldera' ? 'rgba(44,22,22,0.88)' : th === 'selva' ? 'rgba(13,52,38,0.9)' : 'rgba(21,29,54,0.88)';
      for (let i=0;i<12;i++) {
        const px = (((i * 130 - camX * 0.16) % (c.width + 260)) + c.width + 260) % (c.width + 260) - 130;
        if (th === 'obsidiana' || th === 'caldera') {
          const pk = 120 + (i * 67 % 135);
          ctx.beginPath(); ctx.moveTo(px - 22, c.height); ctx.lineTo(px + 65, c.height - pk); ctx.lineTo(px + 152, c.height); ctx.closePath(); ctx.fill();
        } else {
          const bh = 135 + (i * 59 % 150); ctx.fillRect(px, c.height - bh, 110, bh);
        }
      }
      for (let i=0;i<14;i++) {
        const px = (((i * 155 - camX * 0.38) % (c.width + 240)) + c.width + 240) % (c.width + 240) - 120;
        const bh = 88 + (i * 47 % 138);
        ctx.fillStyle = th === 'industrial' || th === 'caldera' ? '#211917' : th === 'selva' ? '#0F3828' : '#13192D';
        ctx.fillRect(px, c.height - bh, 84, bh);
        ctx.fillStyle = th === 'ciudad' ? 'rgba(56,189,248,0.34)' : th === 'selva' ? 'rgba(110,231,183,0.22)' : 'rgba(251,191,36,0.24)';
        if (th === 'ciudad' || th === 'industrial') {
          for (let wy = c.height - bh + 12; wy < c.height - 22; wy += 18) {
            if ((wy + i) % 3 !== 0) { ctx.fillRect(px + 10, wy, 10, 6); ctx.fillRect(px + 34, wy, 10, 6); ctx.fillRect(px + 58, wy, 10, 6); }
          }
        } else { ctx.fillRect(px, c.height - bh, 84, 3); }
      }
    }
  }

  ctx.save();
  const sx = shake > 0 ? (Math.random()-0.5)*shake : 0;
  const sy = shake > 0 ? (Math.random()-0.5)*shake : 0;
  ctx.translate(-camX + sx, -camY + sy);

  const isCustom2D = mode==='snake2d'||mode==='tetris2d'||mode==='pinball2d'||mode==='rhythm2d'||mode==='match3'||mode==='cards2d';
  if (mode === 'snake2d') {
    for (let r=1;r<13;r++) for (let col=1;col<23;col++) { ctx.fillStyle=(r+col)%2===0?'rgba(17,24,39,0.55)':'rgba(30,41,59,0.45)'; ctx.fillRect(col*TILE,r*TILE,TILE,TILE); }
    ctx.strokeStyle='#38BDF8'; ctx.lineWidth=4; ctx.strokeRect(TILE,TILE,22*TILE,12*TILE);
    ctx.fillStyle='#EF4444'; ctx.beginPath(); ctx.arc(snakeApple.c*TILE+20,snakeApple.r*TILE+20+Math.sin(t*5)*2,13,0,Math.PI*2); ctx.fill();
    for (let i=snakeSegs.length-1;i>=0;i--) {
      const sg=snakeSegs[i]; ctx.fillStyle=i===0?'#4ADE80':'#22C55E'; ctx.fillRect(sg.c*TILE+4,sg.r*TILE+4,TILE-8,TILE-8);
    }
  } else if (mode === 'tetris2d') {
    ctx.fillStyle='rgba(11,15,25,0.86)'; ctx.fillRect(280,0,400,560); ctx.strokeStyle='#4C7CF3'; ctx.lineWidth=3; ctx.strokeRect(280,1,400,558);
    for(let r=0;r<14;r++) for(let col=0;col<10;col++) if(tetrisGrid[r]&&tetrisGrid[r][col]){ ctx.fillStyle=TETRO_COLS[(tetrisGrid[r][col]-1)%TETRO_COLS.length]; ctx.fillRect(282+col*40,r*40+2,36,36); }
    ctx.fillStyle=TETRO_COLS[(tetrisCur.col-1)%TETRO_COLS.length];
    for(let r=0;r<tetrisCur.shape.length;r++) for(let col=0;col<tetrisCur.shape[r].length;col++) if(tetrisCur.shape[r][col]) ctx.fillRect(282+(tetrisCur.c+col)*40,(tetrisCur.r+r)*40+2,36,36);
  } else if (mode === 'pinball2d') {
    ctx.fillStyle='rgba(15,20,38,0.88)'; ctx.fillRect(240,18,480,540); ctx.strokeStyle='#F472B6'; ctx.lineWidth=4; ctx.strokeRect(240,18,480,540);
    for(const bmp of pinballBumpers){ ctx.fillStyle=bmp.hit>0?'#FDE047':'#4C7CF3'; ctx.beginPath(); ctx.arc(bmp.x,bmp.y,bmp.r,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#FFF'; ctx.lineWidth=3; ctx.stroke(); }
    ctx.fillStyle='#FB923C'; ctx.fillRect(290,482,165,12); ctx.fillRect(505,482,165,12);
    ctx.fillStyle='#E2E8F0'; ctx.beginPath(); ctx.arc(pBall.x,pBall.y,pBall.r,0,Math.PI*2); ctx.fill();
  } else if (mode === 'rhythm2d') {
    const lc=['#38BDF8','#4ADE80','#FACC15','#F472B6'];
    for(let i=0;i<4;i++){ const lx=280+i*100; ctx.fillStyle=rhythmFlash[i]>0?'rgba(255,255,255,0.16)':'rgba(15,23,42,0.78)'; ctx.fillRect(lx,0,88,560); ctx.strokeStyle=lc[i]; ctx.lineWidth=2; ctx.strokeRect(lx,0,88,560); ctx.strokeRect(lx+6,450,76,30); }
    for(const n of rhythmNotes){ ctx.fillStyle=lc[n.lane]; ctx.fillRect(290+n.lane*100,n.y-12,68,24); }
  } else if (mode === 'match3') {
    const gc=['#EF4444','#38BDF8','#4ADE80','#FACC15','#C084FC','#FB923C'];
    ctx.fillStyle='rgba(15,20,35,0.88)'; ctx.fillRect(246,46,468,468);
    for(let r=0;r<8;r++) for(let col=0;col<8;col++){
      const gx=256+col*56, gy=56+r*56, val=(matchGrid[r]&&matchGrid[r][col])||1;
      ctx.fillStyle=gc[(val-1)%gc.length]; ctx.beginPath(); ctx.moveTo(gx+28,gy+7); ctx.lineTo(gx+48,gy+28); ctx.lineTo(gx+28,gy+49); ctx.lineTo(gx+8,gy+28); ctx.closePath(); ctx.fill();
      if(matchSelected && matchSelected.c===col && matchSelected.r===r){ ctx.strokeStyle='#FFF'; ctx.lineWidth=3; ctx.strokeRect(gx+3,gy+3,50,50); }
    }
  } else if (mode === 'cards2d') {
    drawSprite(heroSprite, 204, 180, 92, 92, Math.floor(t*4), false);
    drawSprite(enemySprite, 650, 176, 98, 98, Math.floor(t*4), true);
    ctx.fillStyle='#4ADE80'; ctx.fillRect(182,132,Math.max(0,146*(cardHeroHp/30)),12);
    ctx.fillStyle='#EF4444'; ctx.fillRect(627,132,Math.max(0,146*(cardBotHp/30)),12);
    const dk=[{t:'[1] Espada',s:'8 Daño',col:'#EF4444'},{t:'[2] Escudo',s:'+8 DEF',col:'#38BDF8'},{t:'[3] Pocima',s:'+7 HP',col:'#4ADE80'},{t:'[4] Rayo',s:'12 Daño',col:'#FACC15'}];
    for(let i=0;i<4;i++){ const cx=120+i*185; ctx.fillStyle='#171C2B'; ctx.fillRect(cx,392,165,138); ctx.strokeStyle=dk[i].col; ctx.lineWidth=3; ctx.strokeRect(cx,392,165,138); ctx.fillStyle='#FFF'; ctx.font='700 14px Inter,sans-serif'; ctx.fillText(dk[i].t,cx+16,456); ctx.fillText(dk[i].s,cx+16,486); }
  }

  if (!isCustom2D) {
  const cStart = Math.max(0, Math.floor(camX / TILE)), cEnd = Math.min(cols - 1, Math.ceil((camX + c.width) / TILE));
  const rStart = Math.max(0, Math.floor(camY / TILE)), rEnd = Math.min(rows - 1, Math.ceil((camY + c.height) / TILE));
  if (decorTiles.length) {
    for (let r=rStart;r<=rEnd;r++) for (let col=cStart;col<=cEnd;col++) {
      const dv = decorTiles[r*cols+col];
      if (!dv) continue;
      const dx = col*TILE, dy = r*TILE;
      if (dv === 101) { ctx.fillStyle='rgba(71,85,105,0.68)'; ctx.fillRect(dx+10,dy,20,TILE); ctx.fillStyle='rgba(30,41,59,0.75)'; ctx.fillRect(dx+6,dy,28,5); ctx.fillRect(dx+6,dy+TILE-5,28,5); }
      else if (dv === 102) { const fl=Math.sin(t*14+dx)*2; ctx.fillStyle='rgba(245,158,11,0.18)'; ctx.beginPath(); ctx.arc(dx+20,dy+14,20+fl,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#78350F'; ctx.fillRect(dx+17,dy+18,5,19); ctx.fillStyle='#F97316'; ctx.beginPath(); ctx.arc(dx+20,dy+15,7,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#FEF08A'; ctx.beginPath(); ctx.arc(dx+20,dy+14+fl*0.3,3.5,0,Math.PI*2); ctx.fill(); }
      else if (dv === 103) { ctx.fillStyle='rgba(56,189,248,0.22)'; ctx.fillRect(dx+6,dy+4,TILE-12,TILE-8); ctx.strokeStyle='rgba(186,230,253,0.55)'; ctx.lineWidth=2; ctx.strokeRect(dx+6,dy+4,TILE-12,TILE-8); }
      else if (dv === 104) { const pl=0.72+Math.sin(t*6+dx)*0.25; ctx.fillStyle='rgba(236,72,153,'+(0.22*pl)+')'; ctx.fillRect(dx+3,dy+7,TILE-6,TILE-14); ctx.strokeStyle='#EC4899'; ctx.lineWidth=2; ctx.strokeRect(dx+3,dy+7,TILE-6,TILE-14); ctx.fillStyle=L.accentColor||D.accentColor||'#38BDF8'; ctx.fillRect(dx+8,dy+17,TILE-16,4); }
      else if (dv === 105) { ctx.fillStyle='#15803D'; ctx.fillRect(dx+12,dy,4,34); ctx.fillRect(dx+26,dy,3,27); ctx.fillStyle='#4ADE80'; ctx.fillRect(dx+8,dy+11,7,5); ctx.fillRect(dx+18,dy+21,7,5); }
      else if (dv === 106) { ctx.fillStyle='#78350F'; ctx.fillRect(dx+4,dy+3,TILE-8,TILE-6); ctx.fillStyle='#EF4444'; ctx.fillRect(dx+8,dy+9,4,10); ctx.fillStyle='#38BDF8'; ctx.fillRect(dx+13,dy+9,4,10); ctx.fillStyle='#FACC15'; ctx.fillRect(dx+19,dy+9,4,10); }
    }
  }
  for (let r=rStart;r<=rEnd;r++) for (let col=cStart;col<=cEnd;col++) {
    const tv = tiles[r*cols+col], x = col*TILE, y = r*TILE;
    if (tv === 1) {
      const topAir = r > 0 && tiles[(r - 1) * cols + col] !== 1;
      ctx.fillStyle = L.solidColor || D.solidColor || '#2A3244';
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, y + TILE - 5, TILE, 5); ctx.fillRect(x + TILE - 4, y, 4, TILE);
      ctx.fillRect(x, y + TILE*0.5, TILE, 2); ctx.fillRect(x + TILE*0.5, y, 2, TILE*0.5);
      if (topAir) { ctx.fillStyle = th==='selva'?'#34D399':th==='caldera'?'#FB923C':'rgba(255,255,255,0.28)'; ctx.fillRect(x, y, TILE, 5); }
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.strokeRect(x+0.5, y+0.5, TILE-1, TILE-1);
    }
    else if (tv === 2) {
      ctx.fillStyle = '#3B82F6';
      if (mode==='arcade') { ctx.fillRect(x+2, y+4, TILE-4, TILE-8); ctx.fillStyle='rgba(255,255,255,0.34)'; ctx.fillRect(x+2,y+4,TILE-4,4); }
      else { ctx.fillRect(x, y, TILE, 9); ctx.fillStyle = '#BFDBFE'; ctx.fillRect(x+2, y, TILE-4, 3); }
    }
    else if (tv === 3) {
      if (mode==='arcade') { ctx.fillStyle = L.accentColor||D.accentColor||'#C8A464'; ctx.fillRect(x+2, y+4, TILE-4, TILE-8); }
      else {
        const fy = Math.sin(t*4.2+col)*2.5, sw = Math.max(0.35, Math.abs(Math.cos(t*4+col))), acc = L.accentColor || D.accentColor || '#FACC15';
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x+TILE/2, y+TILE-4, 8*sw, 3, 0, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = acc + '30'; ctx.beginPath(); ctx.arc(x+TILE/2, y+TILE/2+fy, TILE*0.44, 0, Math.PI*2); ctx.fill();
        drawSprite(itemSprite, x+(TILE-(TILE-12)*sw)/2, y+6+fy, (TILE-12)*sw, TILE-12, Math.floor(t*5), false);
      }
    }
    else if (tv === 4) {
      ctx.fillStyle = '#D16D4A';
      if (mode==='arcade') ctx.fillRect(x+2, y+4, TILE-4, TILE-8);
      else { ctx.beginPath(); ctx.moveTo(x+6,y+TILE); ctx.lineTo(x+TILE/2,y+9); ctx.lineTo(x+TILE-6,y+TILE); ctx.closePath(); ctx.fill(); }
    }
    else if (tv === 12) { const wy = Math.sin(t*5 + col)*3; ctx.fillStyle='rgba(234,88,12,0.88)'; ctx.fillRect(x,y+7+wy,TILE,TILE-7-wy); ctx.fillStyle='rgba(251,191,36,0.72)'; ctx.fillRect(x,y+7+wy,TILE,4); }
    else if (tv === 11) { const fy = Math.sin(t*4.5+col)*2.5; ctx.fillStyle='rgba(250,204,21,0.25)'; ctx.beginPath(); ctx.arc(x+TILE/2,y+TILE/2+fy,TILE*0.44,0,Math.PI*2); ctx.fill(); ctx.fillStyle='#FACC15'; ctx.fillRect(x+11,y+10+fy,11,11); ctx.fillRect(x+18,y+18+fy,12,5); }
    else if (tv === 8) { ctx.fillStyle = hasGravity?'#D4AF37':'#38BDF8'; if (hasGravity) ctx.fillRect(x+6,y+TILE-9,TILE-12,9); else ctx.fillRect(x+11,y+11,TILE-22,TILE-22); }
    else if (tv === 9) { ctx.fillStyle = '#6C8EEF'; if (mode==='rpg') { ctx.beginPath(); ctx.arc(x+TILE/2,y+TILE/2,12,0,Math.PI*2); ctx.fill(); } else { ctx.fillRect(x+18,y+6,4,TILE-6); ctx.fillRect(x+22,y+6,12,10); } }
    else if (tv === 5) {
      const pendingRule = (D.gameRules || []).some(gr => gr.action === 'open_goal' && !firedRules.has(gr.id));
      const locked = pendingRule || keysCollected < totalKeys || ((mode === 'puzzle' || mode === 'racing2d') && switchesLit < totalSwitches);
      const pCol = locked ? '#6B7280' : (L.accentColor || D.accentColor || '#C8A464');
      ctx.strokeStyle = pCol; ctx.lineWidth = 2.5; ctx.strokeRect(x+6, y+6, TILE-12, TILE-12); ctx.strokeRect(x+12, y+12, TILE-24, TILE-24);
    }
  }

  if (mode === 'sports2d') {
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 3; ctx.strokeRect(TILE, TILE, worldW - TILE*2, worldH - TILE*2);
    ctx.beginPath(); ctx.moveTo(worldW/2, TILE); ctx.lineTo(worldW/2, worldH-TILE); ctx.stroke();
  }
  if (mode === 'farming') {
    for (const bed of farmBeds) { const bx=bed.c*TILE, by=bed.r*TILE; ctx.fillStyle='#5C3A21'; ctx.fillRect(bx+3,by+3,TILE-6,TILE-6); if(bed.stage===1){ctx.fillStyle='#84CC16';ctx.fillRect(bx+14,by+18,12,10);} else if(bed.stage===2){ctx.fillStyle='#22C55E';ctx.fillRect(bx+10,by+10,20,20);} }
  }
  if (mode === 'towerdefense') {
    for (const tur of turrets2d) { ctx.fillStyle='#38BDF8'; ctx.beginPath(); ctx.arc(tur.x,tur.y,12,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#FFF'; ctx.lineWidth=2; ctx.stroke(); }
  }
  if (mode === 'sports2d' && soccerBall2d) { ctx.fillStyle='#F8FAFC'; ctx.beginPath(); ctx.arc(soccerBall2d.x,soccerBall2d.y,10,0,Math.PI*2); ctx.fill(); ctx.strokeStyle='#111318'; ctx.lineWidth=2; ctx.stroke(); }

  if (mode === 'arcade') {
    ctx.fillStyle = D.accentColor || '#C8A464'; ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
    ctx.fillStyle = '#F2F3F5'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI*2); ctx.fill();
  } else {
    for (const en of enemies) if (en.alive) {
      const sz = en.kind === 'boss' ? 56 : TILE*0.9;
      ctx.fillStyle='rgba(0,0,0,0.36)'; ctx.beginPath(); ctx.ellipse(en.x+en.w/2,en.y+en.h+1,sz*0.36,4.5,0,0,Math.PI*2); ctx.fill();
      drawSprite(en.kind === 'boss' ? bossSprite : enemySprite, en.x-4, en.y-2, sz, sz, Math.floor(t*6), en.vx < 0);
      if (en.kind === 'boss') { ctx.fillStyle='#111318'; ctx.fillRect(en.x,en.y-10,48,5); ctx.fillStyle='#EF4444'; ctx.fillRect(en.x,en.y-10,Math.max(0,48*(en.hp/en.maxHp)),5); }
    }
    for (const mw of meleeWaves) {
      ctx.save(); ctx.strokeStyle = D.accentColor || '#FB7185'; ctx.lineWidth = 4; ctx.globalAlpha = Math.max(0, mw.life / 0.22);
      ctx.beginPath(); ctx.arc(mw.x, mw.y, mw.r, mw.dirX >= 0 ? -0.9 : Math.PI - 0.9, mw.dirX >= 0 ? 0.9 : Math.PI + 0.9); ctx.stroke(); ctx.restore();
    }
    for (const b of bullets) {
      const bCol = b.fromEnemy ? '#E11D48' : (D.accentColor || '#C8A464');
      ctx.strokeStyle=bCol+'88'; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(b.x,b.y); ctx.lineTo(b.x-b.vx*0.025,b.y-b.vy*0.025); ctx.stroke();
      ctx.fillStyle='#FFFFFF'; ctx.beginPath(); ctx.arc(b.x,b.y,4,0,Math.PI*2); ctx.fill();
    }
    if (player.invuln <= 0 || Math.floor(t * 20) % 2 === 0) {
      if (mode === 'racing2d') {
        ctx.save(); ctx.translate(player.x + player.w/2, player.y + player.h/2); ctx.rotate(carAngle);
        ctx.fillStyle = D.accentColor || '#FACC15'; ctx.fillRect(-16, -10, 32, 20);
        ctx.fillStyle = '#111318'; ctx.fillRect(2, -7, 8, 14); ctx.restore();
      } else {
        const hf = (Math.abs(player.vx)>8 || (!hasGravity&&Math.abs(player.vy)>8)) ? Math.floor(t*(heroSprite&&heroSprite.fps||6)) : 0;
        ctx.fillStyle='rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(player.x+player.w/2,player.y+player.h+1,13,4.5,0,0,Math.PI*2); ctx.fill();
        drawSprite(heroSprite, player.x-4, player.y-4, TILE*0.9, TILE*0.9, hf, player.facing<0);
        if (ruleShieldT > 0) {
          ctx.save(); ctx.strokeStyle='#38BDF8'; ctx.lineWidth=2.5; ctx.globalAlpha=0.72+Math.sin(t*8)*0.2;
          ctx.beginPath(); ctx.arc(player.x+player.w/2,player.y+player.h/2,TILE*0.62,0,Math.PI*2); ctx.stroke(); ctx.restore();
        }
      }
    }
  }
  }
  for (const p of parts) { ctx.globalAlpha = Math.max(0, p.life/0.45); ctx.fillStyle = p.col; ctx.fillRect(p.x-2.5, p.y-2.5, 5, 5); }
  for (const ft of fTexts) { ctx.globalAlpha = Math.max(0, ft.life/ft.maxLife); ctx.font='700 13px Inter,sans-serif'; ctx.textAlign='center'; ctx.fillStyle=ft.col; ctx.fillText(ft.text,ft.x,ft.y); ctx.textAlign='left'; }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (ruleBannerT > 0 && ruleBanner && !won && !dead) {
    ctx.save();
    ctx.fillStyle = 'rgba(11,13,18,0.88)'; ctx.fillRect(c.width/2-220, 14, 440, 34);
    ctx.strokeStyle = D.accentColor || '#38BDF8'; ctx.lineWidth = 1.8; ctx.strokeRect(c.width/2-220, 14, 440, 34);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '600 12px Inter,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(ruleBanner, c.width/2, 35);
    ctx.restore();
  }

  if (mode === 'rpg' && activeDialogue && !won && !dead) {
    ctx.fillStyle = 'rgba(11,13,18,0.92)'; ctx.fillRect(28, c.height - 92, c.width - 56, 68);
    ctx.strokeStyle = D.accentColor || '#D4A373'; ctx.lineWidth = 2; ctx.strokeRect(28, c.height - 92, c.width - 56, 68);
    ctx.fillStyle = '#F2F3F5'; ctx.font = '500 15px Inter, system-ui, sans-serif'; ctx.fillText(activeDialogue, 46, c.height - 54);
    ctx.fillStyle = '#8E95A5'; ctx.font = '400 11px monospace'; ctx.fillText('Pulsa [E] para avanzar dialogo', 46, c.height - 34);
  }

  document.getElementById('hud').textContent = won
    ? 'Campaña completada · Puntos: ' + score + ' (R repetir)'
    : dead
      ? 'Eliminado · Pulsa R para reintentar'
      : 'Nvl ' + (curLevelIdx+1) + '/' + levels.length + ' · HP: ' + player.hp + ' · PTS: ' + score + (totalKeys ? ' · Llaves: ' + keysCollected + '/' + totalKeys : '') + (activeHint ? ' · ' + activeHint : '');
  requestAnimationFrame(loop);
}
function drawSprite(spr, x, y, w, h, fIdx, flip) {
  if (!spr || !spr.frames || !spr.frames.length) { ctx.fillStyle = '#C8A464'; ctx.fillRect(x,y,w,h); return; }
  const f = spr.frames[fIdx % spr.frames.length], sz = spr.size || 16, px = w/sz, py = h/sz;
  ctx.save();
  if (flip) { ctx.translate(x+w, y); ctx.scale(-1, 1); x=0; y=0; }
  for (let r=0;r<sz;r++) for (let col=0;col<sz;col++) {
    const color = f.pixels[r*sz+col]; if (!color) continue;
    ctx.fillStyle = color; ctx.fillRect(x+col*px, y+r*py, Math.ceil(px), Math.ceil(py));
  }
  ctx.restore();
}
requestAnimationFrame(loop);
</script>
</body>
</html>`;
}

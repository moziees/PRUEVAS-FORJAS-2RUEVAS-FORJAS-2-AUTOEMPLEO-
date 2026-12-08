import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Copy,
  Download,
  Eraser,
  FlipHorizontal2,
  Gamepad2,
  Grid3X3,
  Layers,
  PaintBucket,
  Pause,
  Pencil,
  Pipette,
  Play,
  Plus,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { GameLifecyclePanel } from "./GameLifecyclePanel";
import { GameShellOverlay, serializeLifecycleMediaForHtml, type GameShellPhase } from "./GameShellOverlay";
import { GAME2D_GENRE_CATALOG } from "../data/catalogs";
import {
  CAMPAIGN_2D_PACKS,
  SFX_LIBRARY,
  SPRITE_2D_LIBRARY,
  STAMP_2D_LIBRARY,
} from "../data/forgeLibraries";
import { SpriteThumb, StampPreview } from "./LibraryStudio";
import { buildAsciiTiles, defaultGameLifecycle, defaultPixel2D, uid } from "../data/presets";
import { AI_PROVIDER_META, runForgeAi } from "../engine/aiRouter";
import { downloadBlob, slugifyName } from "../engine/exporters";
import { gameAudio } from "../engine/gameAudio";
import {
  buildStandalone2DHtml,
  spriteFrameToPngFile,
  spriteSheetToPngFile,
} from "../engine/pixel2dExport";
import type {
  AiStudioSettings,
  GameCutsceneSlot,
  GameLifecycleConfig,
  GameRule2D,
  GameRule2DAction,
  GameRule2DTrigger,
  MediaAsset,
  Pixel2DGameMode,
  Pixel2DLevel,
  Pixel2DProjectData,
  Pixel2DSprite,
  Pixel2DSpriteRoles,
  PubliForgeProject,
} from "../types/studio";

export type PixelSubTab = "sprites" | "level" | "play" | "lifecycle";

interface PixelForgeStudioProps {
  project: PubliForgeProject;
  aiSettings: AiStudioSettings;
  onOpenAiModal: () => void;
  mediaMap: Map<string, MediaAsset>;
  initialSubTab?: PixelSubTab;
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  onRegisterMedia: (
    file: File,
    kind: "image" | "audio" | "video"
  ) => Promise<MediaAsset>;
  onSendSpriteToGraphic: (asset: MediaAsset) => void;
  onSendSpriteToWebtoon: (asset: MediaAsset) => void;
}

type SpriteTool = "pencil" | "eraser" | "fill" | "picker";
type TileBrush = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | "spawn";

const TILE_BRUSHES: { id: TileBrush; label: string; swatch: string }[] = [
  { id: 1, label: "Bloque sólido (#)", swatch: "#232834" },
  { id: 2, label: "Plataforma atravesable (-)", swatch: "#4C7CF3" },
  { id: 3, label: "Coleccionable (*)", swatch: "#C8A464" },
  { id: 11, label: "Llave / Acceso (K)", swatch: "#FACC15" },
  { id: 4, label: "Pinchos / Trampa (^)", swatch: "#D16D4A" },
  { id: 12, label: "Lava / Ácido (~)", swatch: "#EA580C" },
  { id: 6, label: "Enemigo Patrulla (E)", swatch: "#B94A34" },
  { id: 7, label: "Dron Volador (F)", swatch: "#9A344E" },
  { id: 10, label: "Jefe / Boss (B)", swatch: "#EF4444" },
  { id: 8, label: "Trampolín / Botiquín (J)", swatch: "#D4AF37" },
  { id: 9, label: "Checkpoint / NPC (C)", swatch: "#6C8EEF" },
  { id: 5, label: "Meta / Portal (G)", swatch: "#E5E7EB" },
  { id: "spawn", label: "Inicio jugador", swatch: "#38BDF8" },
  { id: 0, label: "Borrar celda", swatch: "#0B0C10" },
];

const DECOR_BRUSHES: { id: number; label: string; swatch: string }[] = [
  { id: 101, label: "Columna Piedra (Fondo)", swatch: "#64748B" },
  { id: 102, label: "Antorcha Animada (Fondo)", swatch: "#F59E0B" },
  { id: 103, label: "Ventanal Luz (Fondo)", swatch: "#38BDF8" },
  { id: 104, label: "Cartel Neón (Fondo)", swatch: "#EC4899" },
  { id: 105, label: "Enredadera Selva (Fondo)", swatch: "#22C55E" },
  { id: 106, label: "Estantería RPG (Fondo)", swatch: "#A16207" },
  { id: 0, label: "Borrar decorado", swatch: "#0B0C10" },
];

function drawDecorTile2D(
  ctx: CanvasRenderingContext2D,
  dv: number,
  x: number,
  y: number,
  tile: number,
  elapsed: number,
  accentCol: string
) {
  if (!dv) return;
  if (dv === 101) {
    // Columna de piedra con capitel y sombreado 2000s
    ctx.fillStyle = "rgba(71,85,105,0.68)";
    ctx.fillRect(x + tile * 0.24, y, tile * 0.52, tile);
    ctx.fillStyle = "rgba(148,163,184,0.45)";
    ctx.fillRect(x + tile * 0.28, y, tile * 0.14, tile);
    ctx.fillStyle = "rgba(30,41,59,0.75)";
    ctx.fillRect(x + tile * 0.16, y, tile * 0.68, 5);
    ctx.fillRect(x + tile * 0.16, y + tile - 5, tile * 0.68, 5);
  } else if (dv === 102) {
    // Antorcha animada con halo cálido
    const flick = Math.sin(elapsed * 14 + x) * 2;
    ctx.fillStyle = "rgba(245,158,11,0.18)";
    ctx.beginPath();
    ctx.arc(x + tile / 2, y + tile * 0.36, tile * 0.55 + flick, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#78350F";
    ctx.fillRect(x + tile * 0.44, y + tile * 0.45, tile * 0.12, tile * 0.48);
    ctx.fillStyle = "#F97316";
    ctx.beginPath();
    ctx.arc(x + tile / 2, y + tile * 0.38, tile * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FEF08A";
    ctx.beginPath();
    ctx.arc(x + tile / 2, y + tile * 0.35 + flick * 0.3, tile * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (dv === 103) {
    // Ventanal gótico con haz de luz
    ctx.fillStyle = "rgba(56,189,248,0.22)";
    ctx.fillRect(x + 6, y + 4, tile - 12, tile - 8);
    ctx.strokeStyle = "rgba(186,230,253,0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 6, y + 4, tile - 12, tile - 8);
    ctx.fillRect(x + tile / 2 - 1, y + 4, 2, tile - 8);
    ctx.fillRect(x + 6, y + tile / 2 - 1, tile - 12, 2);
  } else if (dv === 104) {
    // Cartel neón parpadeante
    const pulse = 0.72 + Math.sin(elapsed * 6 + x) * 0.25;
    ctx.fillStyle = `rgba(236,72,153,${0.22 * pulse})`;
    ctx.fillRect(x + 3, y + 7, tile - 6, tile - 14);
    ctx.strokeStyle = "#EC4899";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 3, y + 7, tile - 6, tile - 14);
    ctx.fillStyle = accentCol || "#38BDF8";
    ctx.fillRect(x + 8, y + tile * 0.42, tile - 16, 4);
    ctx.fillRect(x + 11, y + tile * 0.56, tile - 22, 3);
  } else if (dv === 105) {
    // Enredadera vegetal colgante
    ctx.fillStyle = "#15803D";
    ctx.fillRect(x + tile * 0.3, y, 4, tile * 0.85);
    ctx.fillRect(x + tile * 0.65, y, 3, tile * 0.68);
    ctx.fillStyle = "#4ADE80";
    ctx.fillRect(x + tile * 0.2, y + tile * 0.28, 7, 5);
    ctx.fillRect(x + tile * 0.45, y + tile * 0.52, 7, 5);
    ctx.fillRect(x + tile * 0.6, y + tile * 0.22, 6, 5);
  } else if (dv === 106) {
    // Estantería RPG con libros de colores
    ctx.fillStyle = "#78350F";
    ctx.fillRect(x + 4, y + 3, tile - 8, tile - 6);
    ctx.fillStyle = "#451A03";
    ctx.fillRect(x + 6, y + 7, tile - 12, tile * 0.32);
    ctx.fillRect(x + 6, y + tile * 0.54, tile - 12, tile * 0.32);
    ctx.fillStyle = "#EF4444";
    ctx.fillRect(x + 8, y + 9, 4, 10);
    ctx.fillStyle = "#38BDF8";
    ctx.fillRect(x + 13, y + 9, 4, 10);
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(x + 19, y + 9, 4, 10);
    ctx.fillStyle = "#4ADE80";
    ctx.fillRect(x + 9, y + tile * 0.56, 5, 10);
    ctx.fillStyle = "#C084FC";
    ctx.fillRect(x + 16, y + tile * 0.56, 5, 10);
  }
}

function resolveSpriteRole(
  sprites: Pixel2DSprite[],
  roles: Pixel2DSpriteRoles | undefined,
  role: "player" | "coin" | "enemy" | "boss"
): Pixel2DSprite | undefined {
  const roleKey = `${role}Id` as keyof Pixel2DSpriteRoles;
  const boundId = roles?.[roleKey];
  if (boundId) {
    const found = sprites.find((s) => s.id === boundId);
    if (found) return found;
  }
  if (role === "player") return sprites[0];
  if (role === "coin") return sprites[1] ?? sprites[0];
  if (role === "enemy") return sprites[2] ?? sprites[0];
  if (role === "boss") {
    const enId = roles?.enemyId;
    return (enId ? sprites.find((s) => s.id === enId) : undefined) ?? sprites[2] ?? sprites[0];
  }
  return sprites[0];
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawSpriteOnCtx(
  ctx: CanvasRenderingContext2D,
  sprite: Pixel2DSprite | undefined,
  frameIdx: number,
  x: number,
  y: number,
  w: number,
  h: number,
  flip = false,
  alpha = 1
) {
  if (!sprite || !sprite.frames.length) return;
  const frame = sprite.frames[frameIdx % sprite.frames.length];
  const sz = sprite.size || 16;
  const px = w / sz;
  const py = h / sz;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (flip) {
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    x = 0;
    y = 0;
  }
  for (let r = 0; r < sz; r++) {
    for (let c = 0; c < sz; c++) {
      const col = frame.pixels[r * sz + c];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x + c * px, y + r * py, Math.ceil(px), Math.ceil(py));
    }
  }
  ctx.restore();
}

const PARALLAX_THEMES = [
  { id: "obsidiana" as const, label: "Obsidiana Nocturna" },
  { id: "ciudad" as const, label: "Ciudad Neón" },
  { id: "industrial" as const, label: "Complejo Industrial" },
  { id: "espacio" as const, label: "Cosmos Profundo" },
  { id: "selva" as const, label: "Selva Esmeralda" },
  { id: "caldera" as const, label: "Caldera Volcánica" },
];

function makeAsciiSprite16(rows: string[], legend: Record<string, string>): string[] {
  const out = new Array<string>(256).fill("");
  for (let r = 0; r < 16; r++) {
    const row = rows[r] || "";
    for (let c = 0; c < 16; c++) {
      const ch = row[c] || ".";
      if (ch !== "." && legend[ch]) out[r * 16 + c] = legend[ch];
    }
  }
  return out;
}

const SPRITE_PREFABS: {
  id: string;
  name: string;
  rows: string[];
  legend: Record<string, string>;
}[] = [
  {
    id: "hero-visor",
    name: "Héroe Visor",
    legend: { O: "#111318", A: "#4C7CF3", V: "#38BDF8", B: "#E5E7EB", G: "#C8A464" },
    rows: [
      ".....OOOOOO.....",
      "....OAAAAAAO....",
      "...OAAAAAAAAO...",
      "...OAOVVVVOAO...",
      "...OAOVVVVOAO...",
      "....OAAAAAAO....",
      ".....OOGGOO.....",
      "...OOAAAAAOO....",
      "..OAAABBBAAAO...",
      "..OAAABBBAAAO...",
      "..OOAAAAAAOO....",
      "....OAAAAAAO....",
      "....OAA..AAO....",
      "....OAA..AAO....",
      "...OGGO..OGGO...",
      "................",
    ],
  },
  {
    id: "drone-red",
    name: "Dron Hostil",
    legend: { O: "#111318", R: "#B94A34", L: "#EF4444", Y: "#FACC15", S: "#64748B" },
    rows: [
      "................",
      "....OOOOOOOO....",
      "..OORRRRRRRROO..",
      ".ORRRRRRRRRRRRO.",
      ".ORRROYYYYORRRO.",
      ".ORRRLLLLLLRRRO.",
      ".ORRRRRRRRRRRRO.",
      "..OORSSSSSSROO..",
      "...OSSOOOOSSO...",
      "..OSS......SSO..",
      "..OO........OO..",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
  },
  {
    id: "sentinel",
    name: "Centinela Blanco",
    legend: { O: "#111318", W: "#E2E8F0", D: "#475569", C: "#38BDF8" },
    rows: [
      ".....OOOOOO.....",
      "....OWWWWWWO....",
      "...OWDDDDDDWO...",
      "...OWDCCCCDWO...",
      "...OWWWWWWWWO...",
      "....OODDDDOO....",
      "..OOOWWWWWWO0O..",
      ".OWWWDDDDDDWWWO.",
      ".OWWWDDDDDDWWWO.",
      "..OOOWWWWWWO0O..",
      "....OWW..WWO....",
      "....OWW..WWO....",
      "....ODD..DDO....",
      "...OODD..DDOO...",
      "................",
      "................",
    ].map((r) => r.replace(/0/g, "W")),
  },
  {
    id: "boss-armor",
    name: "Jefe Blindado",
    legend: { O: "#090A0D", P: "#7C2D12", G: "#C8A464", R: "#EF4444", M: "#334155" },
    rows: [
      "..OO........OO..",
      ".OGGOOOOOOOOGGO.",
      ".OPPPPPPPPPPPPO.",
      ".OPPMMMMMMMMPPO.",
      ".OPPMRRRRRRMPPO.",
      ".OPPPPPPPPPPPPO.",
      "OOGGGPPPPPPGGGOO",
      "OPPPPMMMMMMPPPPO",
      "OPPPPMGGGGMPPPPO",
      "OPPPPMMMMMMPPPPO",
      "OOGPPPPPPPPPPGOO",
      "..OOPPP..PPPOO..",
      "..OMMMO..OMMMO..",
      "..OMMMO..OMMMO..",
      ".OGGGGO..OGGGGO.",
      "................",
    ],
  },
  {
    id: "relic-orb",
    name: "Cristal Energía",
    legend: { O: "#111318", G: "#C8A464", Y: "#FDE047", W: "#FEF9C3" },
    rows: [
      "................",
      ".......OO.......",
      "......OGGO......",
      ".....OGYYGO.....",
      "....OGYWWYGO....",
      "...OGYWWWWYGO...",
      "...OGYWWWWYGO...",
      "...OGYYYYYYGO...",
      "....OGYYYYGO....",
      ".....OGYYGO.....",
      "......OGGO......",
      ".......OO.......",
      "................",
      "................",
      "................",
      "................",
    ],
  },
];

function drawParallaxBackdrop2D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: "obsidiana" | "ciudad" | "industrial" | "espacio" | "selva" | "caldera",
  bgColor: string,
  accentColor: string,
  camX: number,
  elapsed: number,
  mode: Pixel2DGameMode,
  customBgBitmap?: HTMLImageElement | ImageBitmap | null
) {
  if (customBgBitmap) {
    ctx.drawImage(customBgBitmap, 0, 0, w, h);
    ctx.fillStyle = "rgba(9,10,13,0.42)";
    ctx.fillRect(0, 0, w, h);
    return;
  }

  // 2000s GBA / Flash multi-stop sky gradient (fast zero-blur)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (theme === "ciudad") {
    grad.addColorStop(0, "#10193A");
    grad.addColorStop(0.48, "#25295C");
    grad.addColorStop(0.84, "#4A2C5D");
    grad.addColorStop(1, bgColor || "#1E1F3B");
  } else if (theme === "industrial") {
    grad.addColorStop(0, "#151921");
    grad.addColorStop(0.5, "#2C2824");
    grad.addColorStop(0.85, "#4E3422");
    grad.addColorStop(1, bgColor || "#291E18");
  } else if (theme === "espacio") {
    grad.addColorStop(0, "#050714");
    grad.addColorStop(0.5, "#111A3E");
    grad.addColorStop(1, bgColor || "#1D1B4B");
  } else if (theme === "selva") {
    grad.addColorStop(0, "#0D2B26");
    grad.addColorStop(0.5, "#1A4D3E");
    grad.addColorStop(0.86, "#2D7A58");
    grad.addColorStop(1, bgColor || "#194331");
  } else if (theme === "caldera") {
    grad.addColorStop(0, "#1F0A10");
    grad.addColorStop(0.5, "#47141D");
    grad.addColorStop(0.85, "#7C2D12");
    grad.addColorStop(1, bgColor || "#35141A");
  } else {
    grad.addColorStop(0, "#0A0F1F");
    grad.addColorStop(0.52, "#192342");
    grad.addColorStop(0.88, "#2C355A");
    grad.addColorStop(1, bgColor || "#181E30");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft celestial halo (layered alpha rings, no expensive shadowBlur)
  const sunX = w * 0.78 - ((camX * 0.025) % 100);
  const sunY = h * 0.23;
  const sunCol =
    theme === "industrial" || theme === "caldera"
      ? "#FB923C"
      : theme === "selva"
        ? "#6EE7B7"
        : theme === "ciudad"
          ? "#F472B6"
          : accentColor || "#FDE047";
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = sunCol;
  ctx.beginPath();
  ctx.arc(sunX, sunY, theme === "espacio" ? 96 : 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.2;
  ctx.beginPath();
  ctx.arc(sunX, sunY, theme === "espacio" ? 64 : 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = theme === "espacio" ? 0.55 : 0.42;
  ctx.beginPath();
  ctx.arc(sunX, sunY, theme === "espacio" ? 42 : 30, 0, Math.PI * 2);
  ctx.fill();
  if (theme === "espacio") {
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sunX, sunY, 74, 15, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Twinkling stars & drifting 2000s stylized cloud ribbons
  const starCount = theme === "espacio" || mode === "shooter" ? 68 : 28;
  for (let i = 0; i < starCount; i++) {
    const speed = mode === "shooter" ? 42 + (i % 4) * 28 : 4;
    const sx = (((i * 97 - camX * 0.05 - elapsed * speed) % w) + w) % w;
    const sy = (i * 43 + 19) % Math.round(h * 0.65);
    const sz = i % 5 === 0 ? 3 : 1.6;
    ctx.fillStyle =
      theme === "caldera"
        ? "rgba(253,186,116,0.55)"
        : theme === "selva"
          ? "rgba(167,243,208,0.45)"
          : "rgba(255,255,255,0.42)";
    ctx.fillRect(sx, sy, sz, sz);
  }

  if (theme !== "espacio" && mode !== "shooter") {
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    for (let i = 0; i < 6; i++) {
      const cx = (((i * 230 - camX * 0.09 - elapsed * 10) % (w + 260)) + w + 260) % (w + 260) - 130;
      const cy = 48 + (i % 3) * 44;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70 + (i % 2) * 24, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + 26, cy - 6, 42, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (theme === "espacio" || mode === "shooter") {
    ctx.fillStyle = "rgba(99, 102, 241, 0.14)";
    for (let i = 0; i < 6; i++) {
      const nx = (((i * 220 - camX * 0.14 - elapsed * 22) % (w + 260)) + w + 260) % (w + 260) - 130;
      ctx.beginPath();
      ctx.ellipse(nx, h * 0.66 + (i % 2) * 34, 155, 40, -0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Far parallax layer (0.16x) with lit ridges / skyline crowns
  const farCol =
    theme === "industrial" || theme === "caldera"
      ? "rgba(44, 22, 22, 0.88)"
      : theme === "selva"
        ? "rgba(13, 52, 38, 0.9)"
        : "rgba(21, 29, 54, 0.88)";
  ctx.fillStyle = farCol;
  for (let i = 0; i < 12; i++) {
    const segW = 130;
    const px = (((i * segW - camX * 0.16) % (w + segW * 2)) + w + segW * 2) % (w + segW * 2) - segW;
    if (theme === "obsidiana" || theme === "caldera") {
      const peakH = 120 + ((i * 67) % 135);
      ctx.beginPath();
      ctx.moveTo(px - 22, h);
      ctx.lineTo(px + segW * 0.5, h - peakH);
      ctx.lineTo(px + segW + 22, h);
      ctx.closePath();
      ctx.fillStyle = farCol;
      ctx.fill();
      // Lit right snow/magma slope
      ctx.fillStyle = theme === "caldera" ? "rgba(251,146,60,0.18)" : "rgba(148,163,184,0.16)";
      ctx.beginPath();
      ctx.moveTo(px + segW * 0.5, h - peakH);
      ctx.lineTo(px + segW * 0.72, h - peakH * 0.52);
      ctx.lineTo(px + segW * 0.5, h - peakH * 0.62);
      ctx.closePath();
      ctx.fill();
    } else if (theme === "selva") {
      const ch = 125 + ((i * 53) % 95);
      ctx.fillStyle = farCol;
      ctx.beginPath();
      ctx.arc(px + 55, h - ch + 28, 72, Math.PI, 0);
      ctx.lineTo(px + 127, h);
      ctx.lineTo(px - 17, h);
      ctx.closePath();
      ctx.fill();
    } else {
      const bh = 135 + ((i * 59) % 150);
      ctx.fillStyle = farCol;
      ctx.fillRect(px, h - bh, 110, bh);
      ctx.fillRect(px + 48, h - bh - 18, 6, 18);
    }
  }

  // Mid parallax layer (0.38x) with lit accents/windows
  for (let i = 0; i < 14; i++) {
    const px = (((i * 155 - camX * 0.38) % (w + 240)) + w + 240) % (w + 240) - 120;
    const bh = 88 + ((i * 47) % 138);
    if (theme === "selva") {
      ctx.fillStyle = "#0F3828";
      ctx.beginPath();
      ctx.arc(px + 44, h - bh + 20, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(px + 34, h - bh + 22, 20, bh);
      ctx.fillStyle = "rgba(110,231,183,0.22)";
      ctx.beginPath();
      ctx.arc(px + 36, h - bh + 12, 26, Math.PI, 0);
      ctx.fill();
      continue;
    }
    ctx.fillStyle =
      theme === "industrial" || theme === "caldera"
        ? "#211917"
        : "#13192D";
    ctx.fillRect(px, h - bh, 84, bh);
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(px, h - bh, 84, 3);
    ctx.fillStyle =
      theme === "ciudad"
        ? "rgba(56,189,248,0.34)"
        : "rgba(251,191,36,0.24)";
    if (theme === "ciudad" || theme === "industrial") {
      for (let wy = h - bh + 12; wy < h - 22; wy += 18) {
        if ((wy + i) % 3 !== 0) {
          ctx.fillRect(px + 10, wy, 10, 6);
          ctx.fillRect(px + 34, wy, 10, 6);
          ctx.fillRect(px + 58, wy, 10, 6);
        }
      }
    }
  }

  // Subtle horizon atmospheric glow
  const mist = ctx.createLinearGradient(0, h * 0.72, 0, h);
  mist.addColorStop(0, "rgba(0,0,0,0)");
  mist.addColorStop(1, "rgba(9,10,13,0.46)");
  ctx.fillStyle = mist;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
}

export function PixelForgeStudio({
  project,
  aiSettings,
  onOpenAiModal,
  mediaMap,
  initialSubTab,
  onUpdateProject,
  onRegisterMedia,
  onSendSpriteToGraphic,
  onSendSpriteToWebtoon,
}: PixelForgeStudioProps) {
  const p2: Pixel2DProjectData = project.pixel2d ?? defaultPixel2D();
  const levels: Pixel2DLevel[] =
    p2.levels && p2.levels.length > 0
      ? p2.levels
      : [
          {
            id: "lvl_1",
            name: "Nivel 01",
            gridCols: p2.gridCols,
            gridRows: p2.gridRows,
            tiles: p2.tiles,
            spawn: p2.spawn,
            bgColor: p2.bgColor,
            solidColor: p2.solidColor,
            accentColor: p2.accentColor,
            rpgDialogues: p2.rpgDialogues,
          },
        ];
  const activeLevelIdx = Math.max(
    0,
    Math.min(p2.activeLevelIdx ?? 0, levels.length - 1)
  );
  const currentLevel = levels[activeLevelIdx];
  const lifecycle: GameLifecycleConfig =
    p2.lifecycle ?? defaultGameLifecycle(p2.title || "PixelForge 2D");

  const [subTab, setSubTab] = useState<PixelSubTab>(initialSubTab ?? "play");
  const [tool, setTool] = useState<SpriteTool>("pencil");
  const [activeColor, setActiveColor] = useState(p2.palette[3] || "#C8A464");
  const [frameIdx, setFrameIdx] = useState(0);
  const [mirrorX, setMirrorX] = useState(false);
  const [onionSkin, setOnionSkin] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [animPlaying, setAnimPlaying] = useState(false);
  const [tileBrush, setTileBrush] = useState<TileBrush>(1);
  const [levelLayer, setLevelLayer] = useState<"fg" | "decor">("fg");
  const [decorBrush, setDecorBrush] = useState<number>(101);
  const [editorScrollCol, setEditorScrollCol] = useState(0);
  const [editorScrollRow, setEditorScrollRow] = useState(0);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [showTouch2D, setShowTouch2D] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const emitTouchKey = (code: string, active: boolean) => {
    window.dispatchEvent(new KeyboardEvent(active ? "keydown" : "keyup", { code }));
  };

  // Game Shell Lifecycle state
  const [shellPhase, setShellPhase] = useState<GameShellPhase>(
    lifecycle.startMenu.enabled ? "menu" : "playing"
  );
  const [slotQueue, setSlotQueue] = useState<GameCutsceneSlot[]>([]);
  const [activeCutscene, setActiveCutscene] = useState<GameCutsceneSlot | null>(null);
  const [afterCutsceneTarget, setAfterCutsceneTarget] = useState<"playing" | "credits">("playing");
  const [playLevelIdx, setPlayLevelIdx] = useState(activeLevelIdx);

  const [gameStats, setGameStats] = useState({
    hp: 100,
    score: 0,
    collected: 0,
    total: 0,
    keysCollected: 0,
    totalKeys: 0,
    enemiesLeft: 0,
    wave: 1,
    level: 1,
    timerSec: 0,
    bricksLeft: 0,
    hint: "",
    state: "playing" as "playing" | "won" | "dead",
  });

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  const spriteCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const levelCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const playCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintingRef = useRef(false);
  const resetRunRef = useRef<((lvlIdx?: number, keepScore?: boolean) => void) | null>(null);
  const shellPhaseRef = useRef(shellPhase);
  shellPhaseRef.current = shellPhase;

  const patchP2 = (
    patch: Partial<Pixel2DProjectData>,
    recordHistory = false
  ) => {
    onUpdateProject(
      (prev) => ({
        ...prev,
        pixel2d: { ...(prev.pixel2d ?? defaultPixel2D()), ...patch },
      }),
      recordHistory
    );
  };

  // Patch active level + keep top-level fields synced cleanly
  const patchActiveLevel = (
    patch: Partial<Pixel2DLevel>,
    recordHistory = false
  ) => {
    const nextLevels = levels.map((lv, i) =>
      i === activeLevelIdx ? { ...lv, ...patch } : lv
    );
    const updated = nextLevels[activeLevelIdx];
    patchP2(
      {
        levels: nextLevels,
        activeLevelIdx,
        gridCols: updated.gridCols,
        gridRows: updated.gridRows,
        tiles: updated.tiles,
        decorTiles: updated.decorTiles,
        spawn: updated.spawn,
        bgColor: updated.bgColor || p2.bgColor,
        solidColor: updated.solidColor || p2.solidColor,
        accentColor: updated.accentColor || p2.accentColor,
        rpgDialogues: updated.rpgDialogues ?? p2.rpgDialogues,
      },
      recordHistory
    );
  };

  const selectLevel = (idx: number) => {
    const target = levels[idx];
    if (!target) return;
    setEditorScrollCol(0);
    setEditorScrollRow(0);
    setPlayLevelIdx(idx);
    patchP2({
      activeLevelIdx: idx,
      gridCols: target.gridCols,
      gridRows: target.gridRows,
      tiles: target.tiles,
      decorTiles: target.decorTiles,
      spawn: target.spawn,
      bgColor: target.bgColor || p2.bgColor,
      solidColor: target.solidColor || p2.solidColor,
      accentColor: target.accentColor || p2.accentColor,
      rpgDialogues: target.rpgDialogues ?? p2.rpgDialogues,
    });
  };

  const addNewLevel = (duplicate = false) => {
    const cols = duplicate ? currentLevel.gridCols : 96;
    const rows = duplicate ? currentLevel.gridRows : 14;
    const baseTiles = duplicate
      ? [...currentLevel.tiles]
      : buildAsciiTiles(
          [
            "................................................................................................",
            "................................................................................................",
            "................................................................................................",
            ".......................................*.......................................................",
            "......................................###......................................................",
            "............................###.....................K.....................*....................",
            "...................................................###...................###...................",
            "....................*..........E.......................................................B.....G.",
            "...................###........####..........---.............####.......................#######.",
            "............*.......................................E.............................*............",
            "...........---.......................*.............####..........---.............---...........",
            "........................J...........###........................................................",
            "##############..~~~..##################..~~~~~~..##################..~~~~~..###################",
            "##############..###..##################..######..##################..#####..###################",
          ],
          cols,
          rows
        );
    const nextLv: Pixel2DLevel = {
      id: uid("lvl"),
      name: duplicate
        ? `${currentLevel.name} (copia)`
        : `Nivel ${String(levels.length + 1).padStart(2, "0")}`,
      gridCols: cols,
      gridRows: rows,
      tiles: baseTiles,
      decorTiles:
        duplicate && currentLevel.decorTiles
          ? [...currentLevel.decorTiles]
          : new Array<number>(cols * rows).fill(0),
      spawn: duplicate ? { ...currentLevel.spawn } : { col: 2, row: rows - 3 },
      bgColor: currentLevel.bgColor || p2.bgColor,
      solidColor: currentLevel.solidColor || p2.solidColor,
      accentColor: currentLevel.accentColor || p2.accentColor,
      rpgDialogues: currentLevel.rpgDialogues,
    };
    const nextLevels = [...levels, nextLv];
    const newIdx = nextLevels.length - 1;
    setEditorScrollCol(0);
    setPlayLevelIdx(newIdx);
    patchP2(
      {
        levels: nextLevels,
        activeLevelIdx: newIdx,
        gridCols: nextLv.gridCols,
        gridRows: nextLv.gridRows,
        tiles: nextLv.tiles,
        decorTiles: nextLv.decorTiles,
        spawn: nextLv.spawn,
      },
      true
    );
  };

  const deleteActiveLevel = () => {
    if (levels.length <= 1) return;
    const nextLevels = levels.filter((_, i) => i !== activeLevelIdx);
    const nextIdx = Math.max(0, activeLevelIdx - 1);
    const lv = nextLevels[nextIdx];
    setPlayLevelIdx(nextIdx);
    patchP2(
      {
        levels: nextLevels,
        activeLevelIdx: nextIdx,
        gridCols: lv.gridCols,
        gridRows: lv.gridRows,
        tiles: lv.tiles,
        decorTiles: lv.decorTiles,
        spawn: lv.spawn,
      },
      true
    );
  };

  const resizeActiveLevel = (newCols: number, newRows: number) => {
    const oldCols = currentLevel.gridCols;
    const oldRows = currentLevel.gridRows;
    const nextTiles = new Array<number>(newCols * newRows).fill(0);
    const nextDecor = new Array<number>(newCols * newRows).fill(0);
    const oldDecor = currentLevel.decorTiles ?? [];
    for (let r = 0; r < Math.min(oldRows, newRows); r++) {
      for (let c = 0; c < Math.min(oldCols, newCols); c++) {
        nextTiles[r * newCols + c] = currentLevel.tiles[r * oldCols + c] ?? 0;
        nextDecor[r * newCols + c] = oldDecor[r * oldCols + c] ?? 0;
      }
    }
    // Fill floor for newly added columns/rows so player doesn't fall immediately
    if (newCols > oldCols) {
      for (let c = oldCols; c < newCols; c++) {
        nextTiles[(newRows - 2) * newCols + c] = 1;
        nextTiles[(newRows - 1) * newCols + c] = 1;
      }
    }
    if (newRows > oldRows) {
      for (let r = oldRows; r < newRows; r++) {
        for (let c = 0; c < newCols; c++) {
          if (r >= newRows - 2) nextTiles[r * newCols + c] = 1;
        }
      }
    }
    setEditorScrollCol(0);
    setEditorScrollRow(0);
    patchActiveLevel(
      {
        gridCols: newCols,
        gridRows: newRows,
        tiles: nextTiles,
        decorTiles: nextDecor,
        spawn: {
          col: Math.min(newCols - 2, currentLevel.spawn.col),
          row: Math.min(newRows - 3, currentLevel.spawn.row),
        },
      },
      true
    );
  };

  const activeSprite =
    p2.sprites.find((s) => s.id === p2.activeSpriteId) ?? p2.sprites[0];
  const safeFrameIdx = Math.min(
    frameIdx,
    Math.max(0, (activeSprite?.frames.length ?? 1) - 1)
  );

  const visibleCols = Math.min(24, currentLevel.gridCols);
  const visibleRows = Math.min(14, currentLevel.gridRows);
  const maxScrollCol = Math.max(0, currentLevel.gridCols - visibleCols);
  const maxScrollRow = Math.max(0, currentLevel.gridRows - visibleRows);
  const safeScrollCol = Math.min(editorScrollCol, maxScrollCol);
  const safeScrollRow = Math.min(editorScrollRow, maxScrollRow);

  // Sync shared procedural gameAudio state when playtesting
  useEffect(() => {
    gameAudio.setMuted(sfxMuted);
    if (subTab === "play" && shellPhase === "playing" && !sfxMuted && p2.musicEnabled !== false) {
      gameAudio.startMusic("minimal");
    } else {
      gameAudio.stopMusic();
    }
    return () => {
      gameAudio.stopMusic();
    };
  }, [subTab, shellPhase, sfxMuted, p2.musicEnabled]);

  // Render Sprite Editor canvas
  useEffect(() => {
    if (subTab !== "sprites" || !activeSprite) return;
    const canvas = spriteCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dim = canvas.width;
    const sz = activeSprite.size;
    const cell = dim / sz;

    ctx.clearRect(0, 0, dim, dim);
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#111318" : "#151820";
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }

    if (onionSkin && safeFrameIdx > 0) {
      drawSpriteOnCtx(ctx, activeSprite, safeFrameIdx - 1, 0, 0, dim, dim, false, 0.25);
    }

    drawSpriteOnCtx(ctx, activeSprite, safeFrameIdx, 0, 0, dim, dim, false, 1);

    if (showGrid) {
      ctx.strokeStyle = "rgba(255,255,255,0.07)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= sz; i++) {
        const p = Math.round(i * cell) + 0.5;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, dim);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(dim, p);
        ctx.stroke();
      }
    }
  }, [subTab, activeSprite, safeFrameIdx, showGrid, onionSkin]);

  // Animate mini preview thumbnail
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !activeSprite) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let idx = safeFrameIdx;
    const draw = () => {
      ctx.fillStyle = "#0B0C10";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawSpriteOnCtx(ctx, activeSprite, idx, 6, 6, canvas.width - 12, canvas.height - 12);
    };
    draw();

    if (!animPlaying || activeSprite.frames.length <= 1) return;
    const ms = Math.max(60, Math.round(1000 / Math.max(1, activeSprite.fps)));
    const timer = window.setInterval(() => {
      idx = (idx + 1) % activeSprite.frames.length;
      draw();
    }, ms);
    return () => clearInterval(timer);
  }, [activeSprite, safeFrameIdx, animPlaying]);

  // Render Level Editor & Minimap canvases
  useEffect(() => {
    if (subTab !== "level") return;
    const canvas = levelCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const cols = currentLevel.gridCols;
    const rows = currentLevel.gridRows;
    const tile = canvas.width / visibleCols;
    const heroSprite = resolveSpriteRole(p2.sprites, p2.spriteRoles, "player");
    const enemySprite = resolveSpriteRole(p2.sprites, p2.spriteRoles, "enemy");
    const bossSprite = resolveSpriteRole(p2.sprites, p2.spriteRoles, "boss");
    const itemSprite = resolveSpriteRole(p2.sprites, p2.spriteRoles, "coin") ?? activeSprite;
    const decor = currentLevel.decorTiles ?? [];

    ctx.fillStyle = currentLevel.bgColor || p2.bgColor || "#0B0C10";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Background Decor Layer
    for (let vr = 0; vr < visibleRows; vr++) {
      const r = vr + safeScrollRow;
      if (r >= rows) continue;
      for (let vc = 0; vc < visibleCols; vc++) {
        const c = vc + safeScrollCol;
        if (c >= cols) continue;
        const dv = decor[r * cols + c] ?? 0;
        if (dv) {
          ctx.save();
          ctx.globalAlpha = levelLayer === "decor" ? 1 : 0.78;
          drawDecorTile2D(
            ctx,
            dv,
            vc * tile,
            vr * tile,
            tile,
            0,
            currentLevel.accentColor || p2.accentColor || "#C8A464"
          );
          ctx.restore();
        }
      }
    }

    for (let vr = 0; vr < visibleRows; vr++) {
      const r = vr + safeScrollRow;
      if (r >= rows) continue;
      for (let vc = 0; vc < visibleCols; vc++) {
        const c = vc + safeScrollCol;
        if (c >= cols) continue;
        const tv = currentLevel.tiles[r * cols + c] ?? 0;
        const x = vc * tile;
        const y = vr * tile;
        ctx.save();
        if (levelLayer === "decor") ctx.globalAlpha = 0.48;
        if (tv === 1) {
          ctx.fillStyle = currentLevel.solidColor || p2.solidColor || "#232834";
          ctx.fillRect(x, y, tile, tile);
        } else if (tv === 2) {
          ctx.fillStyle = "#4C7CF3";
          ctx.fillRect(x, y, tile, 8);
        } else if (tv === 3) {
          drawSpriteOnCtx(ctx, itemSprite, 0, x + 5, y + 5, tile - 10, tile - 10);
        } else if (tv === 11) {
          ctx.fillStyle = "#FACC15";
          ctx.fillRect(x + 8, y + 8, 9, 9);
          ctx.fillRect(x + 14, y + 15, 10, 4);
        } else if (tv === 4) {
          ctx.fillStyle = "#D16D4A";
          ctx.beginPath();
          ctx.moveTo(x + 5, y + tile);
          ctx.lineTo(x + tile / 2, y + 8);
          ctx.lineTo(x + tile - 5, y + tile);
          ctx.closePath();
          ctx.fill();
        } else if (tv === 12) {
          ctx.fillStyle = "#EA580C";
          ctx.fillRect(x, y + 5, tile, tile - 5);
        } else if (tv === 5) {
          ctx.strokeStyle = currentLevel.accentColor || p2.accentColor || "#C8A464";
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x + 5, y + 5, tile - 10, tile - 10);
        } else if (tv === 6 || tv === 7 || tv === 10) {
          drawSpriteOnCtx(
            ctx,
            tv === 10 ? bossSprite : enemySprite,
            0,
            x + 2,
            y + 2,
            tile - 4,
            tile - 4
          );
          if (tv === 7) {
            ctx.strokeStyle = "#9A344E";
            ctx.strokeRect(x + 2, y + 2, tile - 4, tile - 4);
          } else if (tv === 10) {
            ctx.strokeStyle = "#EF4444";
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
          }
        } else if (tv === 8) {
          ctx.fillStyle = "#D4AF37";
          ctx.fillRect(x + 5, y + tile - 9, tile - 10, 9);
        } else if (tv === 9) {
          ctx.fillStyle = "#6C8EEF";
          ctx.fillRect(x + tile * 0.45, y + 5, 3, tile - 5);
          ctx.fillRect(x + tile * 0.45 + 3, y + 5, 10, 8);
        }
        ctx.restore();

        ctx.strokeStyle = "rgba(255,255,255,0.05)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, tile, tile);
      }
    }

    if (
      currentLevel.spawn.col >= safeScrollCol &&
      currentLevel.spawn.col < safeScrollCol + visibleCols &&
      currentLevel.spawn.row >= safeScrollRow &&
      currentLevel.spawn.row < safeScrollRow + visibleRows
    ) {
      drawSpriteOnCtx(
        ctx,
        heroSprite,
        0,
        (currentLevel.spawn.col - safeScrollCol) * tile + 2,
        (currentLevel.spawn.row - safeScrollRow) * tile + 2,
        tile - 4,
        tile - 4,
        false,
        0.85
      );
    }

    // Draw clickable minimap overview
    const mm = minimapCanvasRef.current;
    if (mm) {
      const mctx = mm.getContext("2d");
      if (mctx) {
        mctx.fillStyle = "#08090C";
        mctx.fillRect(0, 0, mm.width, mm.height);
        const mw = mm.width / cols;
        const mh = mm.height / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const tv = currentLevel.tiles[r * cols + c];
            if (!tv) continue;
            mctx.fillStyle =
              tv === 1
                ? "#3B4254"
                : tv === 2
                ? "#4C7CF3"
                : tv === 3
                ? "#C8A464"
                : tv === 11
                ? "#FACC15"
                : tv === 12 || tv === 4
                ? "#EA580C"
                : tv === 5
                ? "#F2F3F5"
                : tv === 10
                ? "#EF4444"
                : "#B94A34";
            mctx.fillRect(c * mw, r * mh, Math.ceil(mw), Math.ceil(mh));
          }
        }
        mctx.strokeStyle = "#4C7CF3";
        mctx.lineWidth = 1.5;
        mctx.strokeRect(
          safeScrollCol * mw,
          safeScrollRow * mh,
          visibleCols * mw,
          visibleRows * mh
        );
      }
    }
  }, [
    subTab,
    p2,
    currentLevel,
    activeSprite,
    safeScrollCol,
    safeScrollRow,
    visibleCols,
    visibleRows,
  ]);

  const triggerCutscenes = (
    trigger: GameCutsceneSlot["trigger"],
    onCompleteTarget: "playing" | "credits",
    levelFilter?: number
  ): boolean => {
    const matched = lifecycle.slots.filter((s) => {
      if (s.trigger !== trigger) return false;
      if (trigger === "nivel" && levelFilter !== undefined) {
        return (s.levelIndex ?? 0) === levelFilter;
      }
      return true;
    });
    if (matched.length === 0) return false;
    setActiveCutscene(matched[0]);
    setSlotQueue(matched.slice(1));
    setAfterCutsceneTarget(onCompleteTarget);
    setShellPhase("cutscene");
    return true;
  };

  // Real-time 60fps Multi-Level 2D Game Engine
  useEffect(() => {
    if (subTab !== "play") return;
    const canvas = playCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const TILE = 40;
    const mode = p2.mode;

    let curIdx = Math.max(0, Math.min(activeLevelIdx, levels.length - 1));
    let cols = levels[curIdx].gridCols;
    let rows = levels[curIdx].gridRows;
    let worldW = cols * TILE;
    let worldH = rows * TILE;
    let runtimeTiles = [...levels[curIdx].tiles];
    let runtimeDecor = [...(levels[curIdx].decorTiles ?? [])];
    let rpgLines =
      levels[curIdx].rpgDialogues && levels[curIdx].rpgDialogues!.length > 0
        ? levels[curIdx].rpgDialogues!
        : p2.rpgDialogues && p2.rpgDialogues.length > 0
        ? p2.rpgDialogues
        : [
            "GUÍA: Recoge las reliquias (*) y llaves (K) antes de cruzar el portal final (G).",
            "SISTEMA: Usa J o clic para disparar energía táctica.",
            "NODO: Pulsa E cerca de un aliado para avanzar registro.",
          ];

    let enemies: {
      kind: "patrol" | "drone" | "boss";
      x: number;
      y: number;
      baseY: number;
      w: number;
      h: number;
      vx: number;
      vy: number;
      hp: number;
      maxHp: number;
      shootT: number;
      alive: boolean;
      phase: number;
    }[] = [];
    let npcs: { col: number; row: number; lineIdx: number; talked: boolean }[] = [];
    let bullets: { x: number; y: number; vx: number; vy: number; life: number; fromEnemy?: boolean }[] = [];
    const particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      col: string;
    }[] = [];
    const floatingTexts: {
      x: number;
      y: number;
      vy: number;
      life: number;
      maxLife: number;
      text: string;
      col: string;
    }[] = [];

    let totalCollectibles = 0;
    let collected = 0;
    let totalKeys = 0;
    let keysCollected = 0;
    let totalSwitches = 0;
    let switchesLit = 0;
    let stealthAlert = 0;
    let carAngle = 0;
    let carSpeed = 0;
    const meleeWaves: { x: number; y: number; r: number; maxR: number; life: number; dirX: number }[] = [];
    const turrets2d: { x: number; y: number; cd: number }[] = [];
    const farmBeds: { c: number; r: number; stage: number; timer: number }[] = [];
    let soccerBall2d: { x: number; y: number; vx: number; vy: number } | null = null;
    let goalsPlayer2d = 0;
    let goalsAi2d = 0;
    let baseHp2d = 100;
    let tdKills = 0;
    let harvestsDone = 0;
    let enemiesDefeated = 0;
    let npcTalkedCount = 0;
    let ruleShieldT = 0;
    let ruleBanner = "";
    let ruleBannerT = 0;
    const firedRules = new Set<string>();

    // 6 New 2000s 2D Game Modes State
    let snakeSegs: { c: number; r: number }[] = [];
    let snakeDir = { c: 1, r: 0 };
    let snakeNextDir = { c: 1, r: 0 };
    let snakeStepT = 0;
    let snakeApple = { c: 16, r: 7 };

    const TETRO_SHAPES: number[][][] = [
      [[1, 1, 1, 1]],
      [
        [1, 1],
        [1, 1],
      ],
      [
        [0, 1, 0],
        [1, 1, 1],
      ],
      [
        [0, 1, 1],
        [1, 1, 0],
      ],
      [
        [1, 1, 0],
        [0, 1, 1],
      ],
      [
        [1, 0, 0],
        [1, 1, 1],
      ],
      [
        [0, 0, 1],
        [1, 1, 1],
      ],
    ];
    const TETRO_COLS = ["#38BDF8", "#FACC15", "#C084FC", "#4ADE80", "#F87171", "#60A5FA", "#FB923C"];
    let tetrisGrid: number[][] = [];
    let tetrisCur = { shape: TETRO_SHAPES[0], col: 1, c: 3, r: 0 };
    let tetrisNextIdx = 1;
    let tetrisFallT = 0;
    let tetrisLines = 0;

    const pinballBumpers = [
      { x: 400, y: 170, r: 24, hit: 0, pts: 120 },
      { x: 560, y: 170, r: 24, hit: 0, pts: 120 },
      { x: 480, y: 245, r: 28, hit: 0, pts: 180 },
      { x: 350, y: 310, r: 20, hit: 0, pts: 100 },
      { x: 610, y: 310, r: 20, hit: 0, pts: 100 },
    ];
    const pBall = { x: 480, y: 440, vx: 180, vy: -420, r: 9, stuck: true };
    let flipL = 0;
    let flipR = 0;

    const rhythmNotes: { lane: number; y: number; hit: boolean }[] = [];
    const rhythmFlash = [0, 0, 0, 0];
    let rhythmSpawnCd = 0.5;
    let rhythmHits = 0;
    let rhythmCombo = 0;

    let matchGrid: number[][] = [];
    let matchCursor = { c: 3, r: 3 };
    let matchSelected: { c: number; r: number } | null = null;

    let cardHeroHp = 30;
    let cardHeroShield = 0;
    let cardBotHp = 30;
    let cardBotTurnT = 0;
    let cardRayCd = 0;
    let cardLastAction = "Elige carta [1-4] o haz clic abajo";

    const hasGravity =
      mode === "platformer" ||
      mode === "metroidvania" ||
      mode === "runner" ||
      mode === "fighting" ||
      mode === "bossrush";
    let score = 0;
    let gameState: "playing" | "won" | "dead" = "playing";
    let elapsed = 0;
    let camX = 0;
    let camY = 0;
    let shake = 0;
    let wave = 1;
    let xp = 0;
    let autoFireCd = 0;
    let waveSpawnCd = 1.6;
    let activeDialogue = "";
    let activeHint = "";
    let spawnPt = { ...levels[curIdx].spawn };

    const paddle = { x: 11 * TILE - 52, y: (rows - 1.35) * TILE, w: 108, h: 14 };
    const ball = { x: 11 * TILE, y: (rows - 1.85) * TILE, r: 7, vx: 250, vy: -290, stuck: true };

    const player = {
      x: spawnPt.col * TILE + 6,
      y: spawnPt.row * TILE + 4,
      w: TILE * 0.68,
      h: TILE * 0.82,
      vx: 0,
      vy: 0,
      onGround: false,
      coyote: 0,
      jumpsLeft: p2.doubleJump !== false ? 2 : 1,
      dashCd: 0,
      dashT: 0,
      shootCd: 0,
      invuln: 0,
      hp: 100,
      facing: 1,
      aimX: 1,
      aimY: 0,
    };

    const keys: Record<string, boolean> = {};

    const countBricks = () => {
      let n = 0;
      for (let r = 1; r <= 9; r++) {
        for (let c = 1; c < 23; c++) {
          const tv = runtimeTiles[r * cols + c];
          if (tv === 1 || tv === 2 || tv === 3 || tv === 4) n++;
        }
      }
      return n;
    };

    const resetRun = (targetLvlIdx = activeLevelIdx, keepScore = false) => {
      curIdx = Math.max(0, Math.min(targetLvlIdx, levels.length - 1));
      setPlayLevelIdx(curIdx);
      const L = levels[curIdx];
      cols = L.gridCols;
      rows = L.gridRows;
      worldW = cols * TILE;
      worldH = rows * TILE;
      runtimeTiles = [...L.tiles];
      runtimeDecor = [...(L.decorTiles ?? [])];
      rpgLines =
        L.rpgDialogues && L.rpgDialogues.length > 0
          ? L.rpgDialogues
          : p2.rpgDialogues && p2.rpgDialogues.length > 0
          ? p2.rpgDialogues
          : [
              "GUÍA: Recoge las reliquias (*) y llaves (K) antes de cruzar el portal final (G).",
            ];

      enemies = [];
      npcs = [];
      bullets = [];
      particles.length = 0;
      floatingTexts.length = 0;
      meleeWaves.length = 0;
      turrets2d.length = 0;
      farmBeds.length = 0;
      soccerBall2d = null;
      goalsPlayer2d = 0;
      goalsAi2d = 0;
      baseHp2d = 100;
      tdKills = 0;
      harvestsDone = 0;
      enemiesDefeated = 0;
      npcTalkedCount = 0;
      ruleShieldT = 0;
      ruleBanner = "";
      ruleBannerT = 0;
      firedRules.clear();
      totalCollectibles = 0;
      totalKeys = 0;
      totalSwitches = 0;
      switchesLit = 0;
      stealthAlert = 0;
      carAngle = 0;
      carSpeed = 0;

      // Reset 6 new 2D modes
      snakeSegs = [
        { c: 8, r: 7 },
        { c: 7, r: 7 },
        { c: 6, r: 7 },
      ];
      snakeDir = { c: 1, r: 0 };
      snakeNextDir = { c: 1, r: 0 };
      snakeStepT = 0;
      snakeApple = { c: 16, r: 7 };

      tetrisGrid = Array.from({ length: 14 }, () => new Array(10).fill(0));
      tetrisCur = { shape: TETRO_SHAPES[0], col: 1, c: 3, r: 0 };
      tetrisNextIdx = 2;
      tetrisFallT = 0;
      tetrisLines = 0;

      pBall.x = 480;
      pBall.y = 450;
      pBall.vx = 190;
      pBall.vy = -440;
      pBall.stuck = true;
      flipL = 0;
      flipR = 0;

      rhythmNotes.length = 0;
      rhythmSpawnCd = 0.4;
      rhythmHits = 0;
      rhythmCombo = 0;

      matchGrid = Array.from({ length: 8 }, (_, rIdx) =>
        Array.from({ length: 8 }, (_, cIdx) => ((rIdx * 3 + cIdx * 5 + Math.floor(Math.random() * 6)) % 6) + 1)
      );
      matchCursor = { c: 3, r: 3 };
      matchSelected = null;

      cardHeroHp = 30;
      cardHeroShield = 0;
      cardBotHp = 30;
      cardBotTurnT = 0;
      cardRayCd = 0;
      cardLastAction = "Pulsa [1-4] o haz clic en una carta";

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const tv = runtimeTiles[idx];
          if (tv === 3) totalCollectibles++;
          if (tv === 11) totalKeys++;
          if (tv === 9 && (mode === "puzzle" || mode === "racing2d")) totalSwitches++;
          if (mode === "farming" && tv === 9) {
            runtimeTiles[idx] = 0;
            farmBeds.push({ c, r, stage: 0, timer: 0 });
          }
          if ((tv === 6 || tv === 7 || tv === 10) && mode !== "arcade") {
            runtimeTiles[idx] = 0;
            const isBoss = tv === 10 || mode === "bossrush";
            enemies.push({
              kind: isBoss ? "boss" : tv === 7 ? "drone" : "patrol",
              x: c * TILE + (isBoss ? 2 : 6),
              y: r * TILE + (isBoss ? -12 : 4),
              baseY: r * TILE + 4,
              w: isBoss ? 52 : 28,
              h: isBoss ? 52 : 30,
              vx: isBoss
                ? 68
                : tv === 7
                ? mode === "shooter"
                  ? -42
                  : 0
                : mode === "shooter" || mode === "towerdefense"
                ? -55
                : 75,
              vy: 0,
              hp: isBoss ? 14 : mode === "survivor" ? 1 : mode === "beatemup" || mode === "fighting" ? 5 : mode === "towerdefense" ? 3 : 2,
              maxHp: isBoss ? 14 : mode === "beatemup" || mode === "fighting" ? 5 : mode === "towerdefense" ? 3 : 2,
              shootT: isBoss ? 1.0 : 1.2 + (c % 5) * 0.45,
              alive: true,
              phase: c,
            });
          }
          if (mode === "rpg" && tv === 9) {
            npcs.push({ col: c, row: r, lineIdx: npcs.length % rpgLines.length, talked: false });
          }
        }
      }
      if (mode === "sports2d") {
        soccerBall2d = { x: (cols * TILE) / 2, y: (rows * TILE) / 2, vx: 0, vy: 0 };
        if (enemies.length === 0) {
          enemies.push({
            kind: "patrol",
            x: (cols - 5) * TILE,
            y: Math.floor(rows / 2) * TILE,
            baseY: Math.floor(rows / 2) * TILE,
            w: 28,
            h: 30,
            vx: 0,
            vy: 0,
            hp: 99,
            maxHp: 99,
            shootT: 1,
            alive: true,
            phase: 0,
          });
        }
      }
      if (mode === "farming" && farmBeds.length === 0) {
        for (let i = 0; i < 6; i++) {
          farmBeds.push({ c: 6 + (i % 3) * 4, r: 4 + Math.floor(i / 3) * 4, stage: 0, timer: 0 });
        }
      }
      if (mode === "bossrush" && enemies.length === 0) {
        enemies.push({
          kind: "boss",
          x: Math.floor(cols * 0.72) * TILE,
          y: (rows - 3) * TILE,
          baseY: (rows - 3) * TILE,
          w: 54,
          h: 54,
          vx: -72,
          vy: 0,
          hp: 18,
          maxHp: 18,
          shootT: 0.9,
          alive: true,
          phase: 0,
        });
      }
      spawnPt = { ...L.spawn };
      collected = 0;
      keysCollected = 0;
      if (!keepScore) {
        score = 0;
        xp = 0;
      }
      gameState = "playing";
      elapsed = 0;
      camX = 0;
      camY = 0;
      shake = 0;
      wave = 1;
      autoFireCd = 0.2;
      waveSpawnCd = 1.6;
      activeDialogue = "";
      activeHint =
        mode === "arcade"
          ? "Espacio / Click lanza bola"
          : mode === "towerdefense"
          ? "Pulsa [E] para colocar torreta"
          : mode === "farming"
          ? "Pulsa [E] sobre parcelas para plantar/regar/cosechar"
          : mode === "sports2d"
          ? "Click / J chuta el balón hacia la portería derecha"
          : mode === "snake2d"
          ? "WASD/Flechas dirigen · Alcanza longitud 14"
          : mode === "tetris2d"
          ? "A/D mover · W/Espacio rotar · S bajar (6 líneas)"
          : mode === "pinball2d"
          ? "Espacio/Click lanza · A/D flipers (1000 PTS)"
          : mode === "rhythm2d"
          ? "Teclas A/S/D/F o Click en carriles al ritmo"
          : mode === "match3"
          ? "Clic en 2 gemas adyacentes o WASD+E (900 PTS)"
          : mode === "cards2d"
          ? "Cartas [1-4] o Clic en mazo inferior"
          : "";
      paddle.y = (rows - 1.35) * TILE;
      paddle.x = Math.min(23 * TILE - paddle.w - 8, Math.max(TILE + 8, 11 * TILE - paddle.w / 2));
      ball.x = paddle.x + paddle.w / 2;
      ball.y = paddle.y - ball.r - 2;
      ball.vx = 245;
      ball.vy = -305;
      ball.stuck = true;

      player.x = spawnPt.col * TILE + 6;
      player.y = spawnPt.row * TILE + 4;
      player.vx = 0;
      player.vy = 0;
      player.hp = 100;
      player.invuln = 0;
      player.onGround = false;
      player.facing = 1;
      player.aimX = 1;
      player.aimY = 0;

      setGameStats({
        hp: 100,
        score,
        collected: 0,
        total: totalCollectibles,
        keysCollected: 0,
        totalKeys,
        enemiesLeft: enemies.length,
        wave: 1,
        level: curIdx + 1,
        timerSec: 0,
        bricksLeft: mode === "arcade" ? countBricks() : 0,
        hint: activeHint,
        state: "playing",
      });
    };
    resetRunRef.current = resetRun;
    resetRun(activeLevelIdx, false);

    const addFloatingText = (x: number, y: number, text: string, col = "#FDE047") => {
      floatingTexts.push({ x, y, vy: -38, life: 0.78, maxLife: 0.78, text, col });
    };

    const spawnBurst = (bx: number, by: number, col: string, count = 12) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        particles.push({
          x: bx,
          y: by,
          vx: Math.cos(a) * (75 + Math.random() * 85),
          vy: Math.sin(a) * (75 + Math.random() * 85),
          life: 0.42,
          col,
        });
      }
    };

    const handleGoalReached = () => {
      if (curIdx < levels.length - 1) {
        const nextIdx = curIdx + 1;
        score += 400;
        gameAudio.playSfx("win");
        resetRun(nextIdx, true);
        triggerCutscenes("nivel", "playing", nextIdx);
        return;
      }
      gameState = "won";
      score += 600;
      gameAudio.playSfx("win");
      const hasWinSlot = triggerCutscenes(
        "victoria",
        lifecycle.autoPlayCreditsOnWin ? "credits" : "playing"
      );
      if (!hasWinSlot && lifecycle.autoPlayCreditsOnWin) {
        setShellPhase("credits");
      }
    };

    const fireProjectile = (dirX?: number, dirY?: number) => {
      if (shellPhaseRef.current !== "playing" || gameState !== "playing") return;
      if (mode === "arcade") {
        if (ball.stuck) {
          ball.stuck = false;
          ball.vx = 240 * (Math.random() > 0.5 ? 1 : -1);
          ball.vy = -320;
          gameAudio.playSfx("bounce");
        }
        return;
      }
      if (p2.hasWeapon === false || player.shootCd > 0) return;
      if (mode === "sports2d" && soccerBall2d) {
        const d = Math.hypot(
          soccerBall2d.x - (player.x + player.w / 2),
          soccerBall2d.y - (player.y + player.h / 2)
        );
        if (d < TILE * 2.1) {
          player.shootCd = 0.25;
          soccerBall2d.vx = player.aimX * 440;
          soccerBall2d.vy = player.aimY * 440;
          gameAudio.playSfx("bounce");
        }
        return;
      }
      if (mode === "beatemup" || mode === "fighting") {
        player.shootCd = mode === "fighting" ? 0.22 : 0.26;
        const cx = player.x + player.w * 0.5 + player.facing * 20;
        const cy = player.y + player.h * 0.5;
        meleeWaves.push({ x: cx, y: cy, r: 16, maxR: TILE * 2.1, life: 0.22, dirX: player.facing });
        for (const en of enemies) {
          if (!en.alive) continue;
          if (Math.hypot(en.x + en.w / 2 - cx, en.y + en.h / 2 - cy) < TILE * 2.25) {
            en.hp -= mode === "fighting" ? 2 : 1;
            en.x += player.facing * 22;
            spawnBurst(en.x + en.w / 2, en.y + en.h / 2, "#FB7185", 9);
            if (en.hp <= 0) {
              en.alive = false;
              enemiesDefeated++;
              score += en.kind === "boss" ? 600 : 200;
              xp += 40;
              gameAudio.playSfx(en.kind === "boss" ? "boom" : "stomp");
            } else {
              gameAudio.playSfx("hit");
            }
          }
        }
        gameAudio.playSfx("dash");
        return;
      }
      player.shootCd = mode === "shooter" ? 0.16 : 0.22;
      const dx = dirX ?? (hasGravity || mode === "shooter" ? player.facing : player.aimX);
      const dy = dirY ?? (hasGravity || mode === "shooter" ? 0 : player.aimY);
      const mag = Math.hypot(dx, dy) || 1;
      const ux = dx / mag;
      const uy = dy / mag;
      const spd = mode === "shooter" ? 680 : 580;
      bullets.push({
        x: player.x + player.w * 0.5 + ux * 12,
        y: player.y + player.h * 0.45 + uy * 12,
        vx: ux * spd,
        vy: uy * spd,
        life: 1.4,
      });
      if (mode === "shooter") {
        bullets.push({
          x: player.x + player.w * 0.5 + ux * 10,
          y: player.y + player.h * 0.45 + uy * 10,
          vx: ux * spd,
          vy: -70,
          life: 1.1,
        });
        bullets.push({
          x: player.x + player.w * 0.5 + ux * 10,
          y: player.y + player.h * 0.45 + uy * 10,
          vx: ux * spd,
          vy: 70,
          life: 1.1,
        });
      }
      gameAudio.playSfx(mode === "shooter" ? "laser" : "shoot");
    };

    const handleInteract = () => {
      if (shellPhaseRef.current !== "playing") return;
      if (mode === "arcade" && ball.stuck) {
        fireProjectile();
        return;
      }
      if (mode === "towerdefense") {
        if (turrets2d.length < 6) {
          turrets2d.push({ x: player.x + player.w / 2, y: player.y + player.h / 2, cd: 0.1 });
          activeHint = `Torreta colocada (${turrets2d.length}/6)`;
          gameAudio.playSfx("checkpoint");
        }
        return;
      }
      if (mode === "farming") {
        const pcx = player.x + player.w / 2;
        const pcy = player.y + player.h / 2;
        for (const bed of farmBeds) {
          if (Math.hypot(pcx - (bed.c * TILE + 20), pcy - (bed.r * TILE + 20)) < TILE * 1.7) {
            if (bed.stage === 0) {
              bed.stage = 1;
              activeHint = "Sembrado · pulsa [E] para regar";
            } else if (bed.stage === 1) {
              bed.stage = 2;
              activeHint = "Listo · pulsa [E] para cosechar";
            } else {
              bed.stage = 0;
              harvestsDone++;
              score += 200;
              activeHint = `Cosecha ${harvestsDone}/6`;
              spawnBurst(bed.c * TILE + 20, bed.r * TILE + 20, "#22C55E", 10);
              if (harvestsDone >= 6) handleGoalReached();
            }
            gameAudio.playSfx("coin");
            return;
          }
        }
      }
      if (mode === "rpg") {
        const pcx = player.x + player.w / 2;
        const pcy = player.y + player.h / 2;
        for (const npc of npcs) {
          const nx = npc.col * TILE + TILE / 2;
          const ny = npc.row * TILE + TILE / 2;
          if (Math.hypot(pcx - nx, pcy - ny) < TILE * 1.75) {
            npc.lineIdx = (npc.lineIdx + 1) % rpgLines.length;
            activeDialogue = rpgLines[npc.lineIdx];
            if (!npc.talked) {
              npc.talked = true;
              npcTalkedCount++;
              score += 50;
            }
            gameAudio.playSfx("checkpoint");
            return;
          }
        }
      }
    };

    const tetrisFits = (shape: number[][], cPos: number, rPos: number) => {
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (!shape[r][c]) continue;
          const nc = cPos + c;
          const nr = rPos + r;
          if (nc < 0 || nc >= 10 || nr >= 14) return false;
          if (nr >= 0 && tetrisGrid[nr]?.[nc]) return false;
        }
      }
      return true;
    };

    const spawnTetrisPiece = () => {
      const idx = tetrisNextIdx;
      tetrisNextIdx = Math.floor(Math.random() * TETRO_SHAPES.length);
      const shape = TETRO_SHAPES[idx];
      tetrisCur = { shape, col: idx + 1, c: Math.floor((10 - shape[0].length) / 2), r: 0 };
      if (!tetrisFits(shape, tetrisCur.c, tetrisCur.r)) {
        hurtPlayer(100);
      }
    };

    const lockTetrisPiece = () => {
      const { shape, col, c: cx, r: ry } = tetrisCur;
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c] && ry + r >= 0 && ry + r < 14) {
            tetrisGrid[ry + r][cx + c] = col;
          }
        }
      }
      let cleared = 0;
      for (let r = 13; r >= 0; r--) {
        if (tetrisGrid[r].every((v) => v > 0)) {
          tetrisGrid.splice(r, 1);
          tetrisGrid.unshift(new Array(10).fill(0));
          cleared++;
          r++;
        }
      }
      if (cleared > 0) {
        tetrisLines += cleared;
        const pts = cleared * 150;
        score += pts;
        addFloatingText(480, 220, `LÍNEA +${pts}`, "#38BDF8");
        spawnBurst(480, 260, "#38BDF8", 16);
        gameAudio.playSfx("coin");
        if (tetrisLines >= 6) handleGoalReached();
      } else {
        gameAudio.playSfx("land");
      }
      spawnTetrisPiece();
    };

    const rotateTetrisPiece = () => {
      const s = tetrisCur.shape;
      const rot = s[0].map((_, ci) => s.map((row) => row[ci]).reverse());
      if (tetrisFits(rot, tetrisCur.c, tetrisCur.r)) {
        tetrisCur.shape = rot;
        gameAudio.playSfx("jump");
      } else if (tetrisFits(rot, tetrisCur.c - 1, tetrisCur.r)) {
        tetrisCur.shape = rot;
        tetrisCur.c -= 1;
      } else if (tetrisFits(rot, tetrisCur.c + 1, tetrisCur.r)) {
        tetrisCur.shape = rot;
        tetrisCur.c += 1;
      }
    };

    const resolveMatch3Board = (): number => {
      const toPop = new Set<string>();
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 6; c++) {
          const v = matchGrid[r][c];
          if (v && v === matchGrid[r][c + 1] && v === matchGrid[r][c + 2]) {
            toPop.add(`${r},${c}`);
            toPop.add(`${r},${c + 1}`);
            toPop.add(`${r},${c + 2}`);
          }
        }
      }
      for (let c = 0; c < 8; c++) {
        for (let r = 0; r < 6; r++) {
          const v = matchGrid[r][c];
          if (v && v === matchGrid[r + 1][c] && v === matchGrid[r + 2][c]) {
            toPop.add(`${r},${c}`);
            toPop.add(`${r + 1},${c}`);
            toPop.add(`${r + 2},${c}`);
          }
        }
      }
      if (toPop.size === 0) return 0;
      for (const key of toPop) {
        const [rs, cs] = key.split(",");
        const r = Number(rs);
        const c = Number(cs);
        matchGrid[r][c] = 0;
        spawnBurst(256 + c * 56 + 28, 56 + r * 56 + 28, "#FDE047", 5);
      }
      for (let c = 0; c < 8; c++) {
        const colVals: number[] = [];
        for (let r = 7; r >= 0; r--) if (matchGrid[r][c] > 0) colVals.push(matchGrid[r][c]);
        for (let r = 7; r >= 0; r--) {
          matchGrid[r][c] = colVals[7 - r] ?? 1 + Math.floor(Math.random() * 6);
        }
      }
      return toPop.size;
    };

    const trySwapMatch3 = (c1: number, r1: number, c2: number, r2: number) => {
      if (c2 < 0 || c2 >= 8 || r2 < 0 || r2 >= 8) return;
      const tmp = matchGrid[r1][c1];
      matchGrid[r1][c1] = matchGrid[r2][c2];
      matchGrid[r2][c2] = tmp;
      const popped = resolveMatch3Board();
      if (popped > 0) {
        let total = popped;
        for (let k = 0; k < 3; k++) total += resolveMatch3Board();
        const pts = total * 35;
        score += pts;
        addFloatingText(256 + c2 * 56 + 28, 56 + r2 * 56 + 20, `COMBO +${pts}`, "#FDE047");
        gameAudio.playSfx("coin");
        if (score >= 900) handleGoalReached();
      } else {
        matchGrid[r2][c2] = matchGrid[r1][c1];
        matchGrid[r1][c1] = tmp;
        gameAudio.playSfx("hit");
      }
    };

    const triggerRhythmLane = (lane: number) => {
      if (lane < 0 || lane > 3 || shellPhaseRef.current !== "playing" || gameState !== "playing") return;
      rhythmFlash[lane] = 0.22;
      let hitAny = false;
      for (let i = 0; i < rhythmNotes.length; i++) {
        const n = rhythmNotes[i];
        if (!n.hit && n.lane === lane && Math.abs(n.y - 465) < 58) {
          n.hit = true;
          hitAny = true;
          rhythmHits++;
          rhythmCombo++;
          const pts = 90 + Math.min(8, rhythmCombo) * 15;
          score += pts;
          const lx = 290 + lane * 100 + 42;
          addFloatingText(lx, 440, rhythmCombo >= 3 ? `COMBO x${rhythmCombo}` : "PERFECTO!", "#4ADE80");
          spawnBurst(lx, 465, "#38BDF8", 9);
          gameAudio.playSfx("coin");
          if (rhythmHits >= 16) handleGoalReached();
          break;
        }
      }
      if (!hitAny) {
        rhythmCombo = 0;
        addFloatingText(290 + lane * 100 + 42, 440, "FALLO", "#F87171");
      }
    };

    const playCardAction = (slot: number) => {
      if (cardBotTurnT > 0 || shellPhaseRef.current !== "playing" || gameState !== "playing") return;
      if (slot === 0) {
        cardBotHp = Math.max(0, cardBotHp - 8);
        score += 120;
        cardLastAction = "Espada: -8 HP al rival";
        addFloatingText(700, 175, "-8", "#F87171");
        spawnBurst(700, 210, "#EF4444", 12);
        gameAudio.playSfx("stomp");
      } else if (slot === 1) {
        cardHeroShield = Math.min(18, cardHeroShield + 8);
        score += 70;
        cardLastAction = "Escudo: +8 defensa";
        addFloatingText(250, 175, "+8 DEF", "#38BDF8");
        spawnBurst(250, 210, "#38BDF8", 10);
        gameAudio.playSfx("checkpoint");
      } else if (slot === 2) {
        cardHeroHp = Math.min(30, cardHeroHp + 7);
        score += 60;
        cardLastAction = "Pócima: +7 HP";
        addFloatingText(250, 175, "+7 HP", "#4ADE80");
        spawnBurst(250, 210, "#4ADE80", 10);
        gameAudio.playSfx("coin");
      } else if (slot === 3) {
        if (cardRayCd > 0) {
          addFloatingText(480, 360, "RECARGANDO", "#9CA3AF");
          return;
        }
        cardRayCd = 2;
        cardBotHp = Math.max(0, cardBotHp - 12);
        score += 200;
        cardLastAction = "Rayo Arcano: -12 HP!";
        addFloatingText(700, 165, "-12!", "#FACC15");
        spawnBurst(700, 210, "#FACC15", 16);
        gameAudio.playSfx("laser");
      }
      if (cardBotHp <= 0) {
        handleGoalReached();
        return;
      }
      cardBotTurnT = 0.65;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (shellPhaseRef.current !== "playing") return;
      keys[e.code] = true;
      if (e.code === "KeyR") resetRun(curIdx, false);

      if (mode === "snake2d") {
        if ((e.code === "KeyW" || e.code === "ArrowUp") && snakeDir.r === 0) snakeNextDir = { c: 0, r: -1 };
        if ((e.code === "KeyS" || e.code === "ArrowDown") && snakeDir.r === 0) snakeNextDir = { c: 0, r: 1 };
        if ((e.code === "KeyA" || e.code === "ArrowLeft") && snakeDir.c === 0) snakeNextDir = { c: -1, r: 0 };
        if ((e.code === "KeyD" || e.code === "ArrowRight") && snakeDir.c === 0) snakeNextDir = { c: 1, r: 0 };
      } else if (mode === "tetris2d") {
        if (e.code === "KeyA" || e.code === "ArrowLeft") {
          if (tetrisFits(tetrisCur.shape, tetrisCur.c - 1, tetrisCur.r)) tetrisCur.c--;
        }
        if (e.code === "KeyD" || e.code === "ArrowRight") {
          if (tetrisFits(tetrisCur.shape, tetrisCur.c + 1, tetrisCur.r)) tetrisCur.c++;
        }
        if (e.code === "KeyW" || e.code === "ArrowUp" || e.code === "Space" || e.code === "KeyJ") {
          rotateTetrisPiece();
        }
        if (e.code === "KeyS" || e.code === "ArrowDown") {
          if (tetrisFits(tetrisCur.shape, tetrisCur.c, tetrisCur.r + 1)) tetrisCur.r++;
          else lockTetrisPiece();
        }
      } else if (mode === "pinball2d") {
        if ((e.code === "Space" || e.code === "KeyJ") && pBall.stuck) {
          pBall.stuck = false;
          pBall.vx = 180 * (Math.random() > 0.5 ? 1 : -1);
          pBall.vy = -460;
          gameAudio.playSfx("bounce");
        }
      } else if (mode === "rhythm2d") {
        if (e.code === "KeyA" || e.code === "Digit1" || e.code === "ArrowLeft") triggerRhythmLane(0);
        if (e.code === "KeyS" || e.code === "Digit2" || e.code === "ArrowDown") triggerRhythmLane(1);
        if (e.code === "KeyD" || e.code === "Digit3" || e.code === "ArrowUp") triggerRhythmLane(2);
        if (e.code === "KeyF" || e.code === "Digit4" || e.code === "ArrowRight") triggerRhythmLane(3);
      } else if (mode === "match3") {
        if (e.code === "KeyA" || e.code === "ArrowLeft") matchCursor.c = Math.max(0, matchCursor.c - 1);
        if (e.code === "KeyD" || e.code === "ArrowRight") matchCursor.c = Math.min(7, matchCursor.c + 1);
        if (e.code === "KeyW" || e.code === "ArrowUp") matchCursor.r = Math.max(0, matchCursor.r - 1);
        if (e.code === "KeyS" || e.code === "ArrowDown") matchCursor.r = Math.min(7, matchCursor.r + 1);
        if (e.code === "Space" || e.code === "KeyE" || e.code === "Enter") {
          if (!matchSelected) matchSelected = { ...matchCursor };
          else {
            const d = Math.abs(matchSelected.c - matchCursor.c) + Math.abs(matchSelected.r - matchCursor.r);
            if (d === 1) trySwapMatch3(matchSelected.c, matchSelected.r, matchCursor.c, matchCursor.r);
            matchSelected = null;
          }
        }
      } else if (mode === "cards2d") {
        if (e.code === "Digit1" || e.code === "KeyA") playCardAction(0);
        if (e.code === "Digit2" || e.code === "KeyS") playCardAction(1);
        if (e.code === "Digit3" || e.code === "KeyD") playCardAction(2);
        if (e.code === "Digit4" || e.code === "KeyF" || e.code === "Space") playCardAction(3);
      } else {
        if (e.code === "KeyJ" || e.code === "Enter") fireProjectile();
        if (e.code === "KeyE") handleInteract();
        if (mode === "arcade" && e.code === "Space" && ball.stuck) fireProjectile();
      }
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
      if (mode === "pinball2d") {
        if (pBall.stuck) {
          pBall.stuck = false;
          pBall.vx = 180 * (Math.random() > 0.5 ? 1 : -1);
          pBall.vy = -460;
          gameAudio.playSfx("bounce");
        } else if (cx < canvas.width / 2) {
          flipL = 0.25;
        } else {
          flipR = 0.25;
        }
        return;
      }
      if (mode === "rhythm2d") {
        const lane = Math.floor((cx - 280) / 100);
        if (lane >= 0 && lane <= 3) triggerRhythmLane(lane);
        return;
      }
      if (mode === "match3") {
        const gc = Math.floor((cx - 256) / 56);
        const gr = Math.floor((cy - 56) / 56);
        if (gc >= 0 && gc < 8 && gr >= 0 && gr < 8) {
          matchCursor = { c: gc, r: gr };
          if (!matchSelected) {
            matchSelected = { c: gc, r: gr };
          } else {
            const d = Math.abs(matchSelected.c - gc) + Math.abs(matchSelected.r - gr);
            if (d === 1) trySwapMatch3(matchSelected.c, matchSelected.r, gc, gr);
            matchSelected = d === 0 ? null : d === 1 ? null : { c: gc, r: gr };
          }
        }
        return;
      }
      if (mode === "cards2d") {
        if (cy >= 390) {
          const idx = Math.floor((cx - 120) / 185);
          if (idx >= 0 && idx < 4) playCardAction(idx);
        }
        return;
      }
      fireProjectile();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("pointerdown", onPointerDown);

    const tileAt = (cI: number, rI: number) => {
      if (cI < 0 || rI < 0 || cI >= cols || rI >= rows) return 1;
      return runtimeTiles[rI * cols + cI];
    };

    const hurtPlayer = (amt: number) => {
      if (player.invuln > 0 || gameState !== "playing") return;
      if (ruleShieldT > 0) {
        ruleShieldT = 0;
        player.invuln = 0.85;
        gameAudio.playSfx("checkpoint");
        spawnBurst(player.x + player.w / 2, player.y + player.h / 2, "#38BDF8", 12);
        addFloatingText(player.x + player.w / 2, player.y, "ESCUDO!", "#38BDF8");
        return;
      }
      player.hp = Math.max(0, player.hp - amt);
      player.invuln = 0.85;
      shake = 7;
      gameAudio.playSfx("hit");
      spawnBurst(player.x + player.w / 2, player.y + player.h / 2, "#D16D4A", 12);
      if (player.hp <= 0) {
        gameState = "dead";
        gameAudio.playSfx("lose");
        triggerCutscenes("gameover", "playing");
      }
    };

    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;

      if (shellPhaseRef.current === "playing" && gameState === "playing") {
        elapsed += dt;
        player.dashCd = Math.max(0, player.dashCd - dt);
        player.dashT = Math.max(0, player.dashT - dt);
        player.shootCd = Math.max(0, player.shootCd - dt);
        player.invuln = Math.max(0, player.invuln - dt);
        shake = Math.max(0, shake - dt * 24);

        const ax =
          (keys.KeyD || keys.ArrowRight ? 1 : 0) -
          (keys.KeyA || keys.ArrowLeft ? 1 : 0);
        const ay =
          (keys.KeyS || keys.ArrowDown ? 1 : 0) -
          (keys.KeyW || keys.ArrowUp ? 1 : 0);

        if (mode === "snake2d") {
          camX = 0;
          camY = 0;
          snakeStepT += dt;
          const stepRate = Math.max(0.08, 0.14 - snakeSegs.length * 0.003);
          if (snakeStepT >= stepRate) {
            snakeStepT = 0;
            snakeDir = { ...snakeNextDir };
            const head = { c: snakeSegs[0].c + snakeDir.c, r: snakeSegs[0].r + snakeDir.r };
            const hitSelf = snakeSegs.some((s) => s.c === head.c && s.r === head.r);
            if (head.c < 1 || head.c >= 23 || head.r < 1 || head.r >= 13 || hitSelf) {
              hurtPlayer(35);
              snakeSegs = [{ c: 8, r: 7 }, { c: 7, r: 7 }, { c: 6, r: 7 }];
              snakeDir = { c: 1, r: 0 };
              snakeNextDir = { c: 1, r: 0 };
            } else {
              snakeSegs.unshift(head);
              if (head.c === snakeApple.c && head.r === snakeApple.r) {
                score += 100;
                addFloatingText(head.c * TILE + 20, head.r * TILE, "+100", "#FDE047");
                spawnBurst(head.c * TILE + 20, head.r * TILE + 20, "#4ADE80", 12);
                gameAudio.playSfx("coin");
                snakeApple = {
                  c: 2 + Math.floor(Math.random() * 20),
                  r: 2 + Math.floor(Math.random() * 10),
                };
                if (snakeSegs.length >= 14) handleGoalReached();
              } else {
                snakeSegs.pop();
              }
            }
          }
          setGameStats({
            hp: player.hp,
            score,
            collected: snakeSegs.length,
            total: 14,
            keysCollected: 0,
            totalKeys: 0,
            enemiesLeft: Math.max(0, 14 - snakeSegs.length),
            wave: 1,
            level: curIdx + 1,
            timerSec: Math.floor(elapsed),
            bricksLeft: 0,
            hint: `Longitud ${snakeSegs.length}/14 · WASD/Flechas`,
            state: gameState,
          });
        } else if (mode === "tetris2d") {
          camX = 0;
          camY = 0;
          tetrisFallT += dt;
          const fallRate = Math.max(0.18, 0.55 - tetrisLines * 0.045);
          if (tetrisFallT >= fallRate) {
            tetrisFallT = 0;
            if (tetrisFits(tetrisCur.shape, tetrisCur.c, tetrisCur.r + 1)) tetrisCur.r++;
            else lockTetrisPiece();
          }
          setGameStats({
            hp: player.hp,
            score,
            collected: tetrisLines,
            total: 6,
            keysCollected: 0,
            totalKeys: 0,
            enemiesLeft: Math.max(0, 6 - tetrisLines),
            wave: 1,
            level: curIdx + 1,
            timerSec: Math.floor(elapsed),
            bricksLeft: 0,
            hint: `Líneas ${tetrisLines}/6 · W Rotar · A/D Mover`,
            state: gameState,
          });
        } else if (mode === "pinball2d") {
          camX = 0;
          camY = 0;
          if (keys.KeyA || keys.ArrowLeft) flipL = Math.max(flipL, 0.12);
          else flipL = Math.max(0, flipL - dt);
          if (keys.KeyD || keys.ArrowRight) flipR = Math.max(flipR, 0.12);
          else flipR = Math.max(0, flipR - dt);
          for (const bmp of pinballBumpers) bmp.hit = Math.max(0, bmp.hit - dt * 4);
          if (!pBall.stuck) {
            pBall.vy += 420 * dt;
            pBall.x += pBall.vx * dt;
            pBall.y += pBall.vy * dt;
            if (pBall.x < 252) { pBall.x = 252; pBall.vx = Math.abs(pBall.vx) * 0.92; gameAudio.playSfx("land"); }
            if (pBall.x > 708) { pBall.x = 708; pBall.vx = -Math.abs(pBall.vx) * 0.92; gameAudio.playSfx("land"); }
            if (pBall.y < 32) { pBall.y = 32; pBall.vy = Math.abs(pBall.vy) * 0.92; gameAudio.playSfx("land"); }
            for (const bmp of pinballBumpers) {
              const dx = pBall.x - bmp.x;
              const dy = pBall.y - bmp.y;
              const d = Math.hypot(dx, dy) || 1;
              if (d < bmp.r + pBall.r) {
                pBall.x = bmp.x + (dx / d) * (bmp.r + pBall.r + 1);
                pBall.y = bmp.y + (dy / d) * (bmp.r + pBall.r + 1);
                pBall.vx = (dx / d) * 380;
                pBall.vy = (dy / d) * 380;
                bmp.hit = 1;
                score += bmp.pts;
                addFloatingText(bmp.x, bmp.y - 16, `+${bmp.pts}`, "#F472B6");
                spawnBurst(bmp.x, bmp.y, "#38BDF8", 9);
                gameAudio.playSfx("coin");
              }
            }
            // Flipper zones
            if (pBall.y > 475 && pBall.y < 515 && pBall.vy > 0) {
              if (pBall.x >= 290 && pBall.x <= 465) {
                pBall.vy = flipL > 0 ? -540 : -310;
                pBall.vx += flipL > 0 ? 130 : 35;
                gameAudio.playSfx("bounce");
              } else if (pBall.x >= 495 && pBall.x <= 670) {
                pBall.vy = flipR > 0 ? -540 : -310;
                pBall.vx -= flipR > 0 ? 130 : 35;
                gameAudio.playSfx("bounce");
              }
            }
            if (score >= 1000) handleGoalReached();
            if (pBall.y > 560) {
              hurtPlayer(34);
              pBall.stuck = true;
              pBall.x = 480;
              pBall.y = 440;
            }
          }
          setGameStats({
            hp: player.hp,
            score,
            collected: Math.min(1000, score),
            total: 1000,
            keysCollected: 0,
            totalKeys: 0,
            enemiesLeft: 0,
            wave: 1,
            level: curIdx + 1,
            timerSec: Math.floor(elapsed),
            bricksLeft: 0,
            hint: pBall.stuck ? "Espacio / Click para lanzar bola" : "A / D Flippers · Meta 1000 PTS",
            state: gameState,
          });
        } else if (mode === "rhythm2d") {
          camX = 0;
          camY = 0;
          for (let i = 0; i < 4; i++) rhythmFlash[i] = Math.max(0, rhythmFlash[i] - dt * 3.5);
          rhythmSpawnCd -= dt;
          if (rhythmSpawnCd <= 0) {
            rhythmSpawnCd = Math.max(0.36, 0.62 - rhythmHits * 0.01);
            rhythmNotes.push({ lane: Math.floor(Math.random() * 4), y: -24, hit: false });
          }
          for (let i = rhythmNotes.length - 1; i >= 0; i--) {
            const n = rhythmNotes[i];
            n.y += 315 * dt;
            if (n.hit) {
              rhythmNotes.splice(i, 1);
            } else if (n.y > 535) {
              rhythmCombo = 0;
              hurtPlayer(8);
              rhythmNotes.splice(i, 1);
            }
          }
          setGameStats({
            hp: player.hp,
            score,
            collected: rhythmHits,
            total: 16,
            keysCollected: 0,
            totalKeys: 0,
            enemiesLeft: Math.max(0, 16 - rhythmHits),
            wave: Math.max(1, rhythmCombo),
            level: curIdx + 1,
            timerSec: Math.floor(elapsed),
            bricksLeft: 0,
            hint: `Aciertos ${rhythmHits}/16 · Combo x${rhythmCombo} · A/S/D/F`,
            state: gameState,
          });
        } else if (mode === "match3") {
          camX = 0;
          camY = 0;
          setGameStats({
            hp: player.hp,
            score,
            collected: Math.min(900, score),
            total: 900,
            keysCollected: 0,
            totalKeys: 0,
            enemiesLeft: 0,
            wave: 1,
            level: curIdx + 1,
            timerSec: Math.floor(elapsed),
            bricksLeft: 0,
            hint: "Haz clic en 2 gemas adyacentes o WASD+E (900 PTS)",
            state: gameState,
          });
        } else if (mode === "cards2d") {
          camX = 0;
          camY = 0;
          if (cardBotTurnT > 0) {
            cardBotTurnT -= dt;
            if (cardBotTurnT <= 0) {
              const rawDmg = 4 + Math.floor(Math.random() * 4);
              const absorbed = Math.min(cardHeroShield, rawDmg);
              cardHeroShield -= absorbed;
              const dmg = rawDmg - absorbed;
              cardHeroHp = Math.max(0, cardHeroHp - dmg);
              cardRayCd = Math.max(0, cardRayCd - 1);
              cardLastAction = `Rival ataca: -${dmg} HP` + (absorbed > 0 ? ` (${absorbed} bloq.)` : "");
              addFloatingText(250, 175, dmg > 0 ? `-${dmg}` : "BLOQ!", "#F87171");
              if (dmg > 0) spawnBurst(250, 210, "#EF4444", 10);
              gameAudio.playSfx("hit");
              if (cardHeroHp <= 0) hurtPlayer(100);
            }
          }
          setGameStats({
            hp: Math.round((cardHeroHp / 30) * 100),
            score,
            collected: 30 - cardBotHp,
            total: 30,
            keysCollected: cardHeroShield,
            totalKeys: 0,
            enemiesLeft: 1,
            wave: 1,
            level: curIdx + 1,
            timerSec: Math.floor(elapsed),
            bricksLeft: 0,
            hint: cardLastAction,
            state: gameState,
          });
        } else if (mode === "arcade") {
          camX = 0;
          camY = 0;
          const padSpeed = (keys.ShiftLeft || keys.ShiftRight ? 1.55 : 1) * (p2.moveSpeed * 1.55);
          paddle.x = Math.max(
            TILE,
            Math.min(23 * TILE - paddle.w, paddle.x + ax * padSpeed * dt)
          );
          if (ball.stuck) {
            ball.x = paddle.x + paddle.w / 2;
            ball.y = paddle.y - ball.r - 2;
            activeHint = "Pulsa Espacio o Click para lanzar";
          } else {
            activeHint = "";
            ball.x += ball.vx * dt;
            ball.y += ball.vy * dt;

            if (ball.x - ball.r < TILE) {
              ball.x = TILE + ball.r;
              ball.vx = Math.abs(ball.vx);
              gameAudio.playSfx("land");
            }
            if (ball.x + ball.r > 23 * TILE) {
              ball.x = 23 * TILE - ball.r;
              ball.vx = -Math.abs(ball.vx);
              gameAudio.playSfx("land");
            }
            if (ball.y - ball.r < TILE) {
              ball.y = TILE + ball.r;
              ball.vy = Math.abs(ball.vy);
              gameAudio.playSfx("land");
            }

            if (
              ball.vy > 0 &&
              ball.y + ball.r >= paddle.y &&
              ball.y - ball.r <= paddle.y + paddle.h &&
              ball.x >= paddle.x - 4 &&
              ball.x <= paddle.x + paddle.w + 4
            ) {
              const rel = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
              const spd = Math.min(520, Math.hypot(ball.vx, ball.vy) * 1.02);
              const ang = rel * (Math.PI / 3);
              ball.vx = Math.sin(ang) * spd;
              ball.vy = -Math.abs(Math.cos(ang) * spd);
              ball.y = paddle.y - ball.r - 1;
              gameAudio.playSfx("bounce");
            }

            const bc = Math.floor(ball.x / TILE);
            const br = Math.floor(ball.y / TILE);
            if (bc >= 1 && bc < 23 && br >= 1 && br <= 9) {
              const idx = br * cols + bc;
              const tv = runtimeTiles[idx];
              if (tv === 1 || tv === 2 || tv === 3 || tv === 4) {
                if (tv === 1) {
                  runtimeTiles[idx] = 2;
                  score += 60;
                } else if (tv === 4) {
                  runtimeTiles[idx] = 0;
                  score += 180;
                  for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                      const nc = bc + dc;
                      const nr = br + dr;
                      if (nc >= 1 && nc < 23 && nr >= 1 && nr <= 9) {
                        const nIdx = nr * cols + nc;
                        if (runtimeTiles[nIdx] > 0 && runtimeTiles[nIdx] <= 4) {
                          runtimeTiles[nIdx] = 0;
                          score += 75;
                        }
                      }
                    }
                  }
                  gameAudio.playSfx("boom");
                } else {
                  runtimeTiles[idx] = 0;
                  score += tv === 3 ? 150 : 100;
                  gameAudio.playSfx("coin");
                }
                ball.vy *= -1;
                spawnBurst(bc * TILE + TILE / 2, br * TILE + TILE / 2, p2.accentColor, 10);
                addFloatingText(bc * TILE + 20, br * TILE + 12, tv === 4 ? "+180!" : "+100", "#FDE047");
              }
            }

            if (ball.y - ball.r > worldH) {
              hurtPlayer(34);
              ball.stuck = true;
            }
          }

          const bricksLeft = countBricks();
          if (bricksLeft === 0) {
            handleGoalReached();
          }
          setGameStats({
            hp: player.hp,
            score,
            collected,
            total: totalCollectibles,
            keysCollected,
            totalKeys,
            enemiesLeft: bricksLeft,
            wave: 1,
            level: curIdx + 1,
            timerSec: Math.floor(elapsed),
            bricksLeft,
            hint: activeHint,
            state: gameState,
          });
        } else {
          if (mode === "racing2d") {
            carAngle += ax * 3.4 * dt;
            const maxSpd = (keys.ShiftLeft || keys.ShiftRight ? 1.55 : 1) * p2.moveSpeed * 1.25;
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
            if (ax !== 0 || ay !== 0) {
              const mag = Math.hypot(ax, ay) || 1;
              player.aimX = ax / mag;
              player.aimY = ay / mag;
            }

            if (
              (keys.ShiftLeft || keys.ShiftRight) &&
              p2.dashEnabled !== false &&
              player.dashCd <= 0 &&
              (mode === "runner" || ax !== 0 || (!hasGravity && ay !== 0))
            ) {
              player.dashCd = 0.85;
              player.dashT = 0.14;
              gameAudio.playSfx("dash");
            }

            const speedBoost = 1 + Math.floor(xp / 100) * 0.06;
            if (mode === "runner") {
              player.facing = 1;
              const runSpd = p2.moveSpeed * 1.15 + Math.min(180, elapsed * 5);
              player.vx = (player.dashT > 0 ? runSpd * 1.8 : runSpd) * speedBoost;
            } else if (player.dashT > 0) {
              const dx = hasGravity ? player.facing : player.aimX;
              const dy = hasGravity ? 0 : player.aimY;
              player.vx = dx * p2.moveSpeed * 2.2 * speedBoost;
              if (!hasGravity) {
                player.vy = dy * p2.moveSpeed * 2.2 * speedBoost;
              }
            } else {
              player.vx = ax * p2.moveSpeed * speedBoost;
              if (!hasGravity) {
                player.vy = ay * p2.moveSpeed * speedBoost;
              }
            }
          }

          if (hasGravity) {
            player.vy += p2.gravity * dt;
            if (player.onGround) {
              player.coyote = 0.1;
              player.jumpsLeft = p2.doubleJump !== false ? 2 : 1;
            } else {
              player.coyote = Math.max(0, player.coyote - dt);
            }

            if (keys.Space || keys.KeyW || keys.ArrowUp) {
              if (player.coyote > 0) {
                player.vy = -p2.jumpForce;
                player.onGround = false;
                player.coyote = 0;
                player.jumpsLeft = Math.max(0, player.jumpsLeft - 1);
                keys.Space = keys.KeyW = keys.ArrowUp = false;
                gameAudio.playSfx("jump");
              } else if (player.jumpsLeft > 0) {
                player.vy = -p2.jumpForce * 0.9;
                player.jumpsLeft--;
                keys.Space = keys.KeyW = keys.ArrowUp = false;
                spawnBurst(player.x + player.w / 2, player.y + player.h, "#F2F3F5", 6);
                gameAudio.playSfx("jump");
              }
            }
          }

          // X collision
          player.x += player.vx * dt;
          let c0 = Math.floor(player.x / TILE);
          let c1 = Math.floor((player.x + player.w - 0.1) / TILE);
          let r0 = Math.floor(player.y / TILE);
          let r1 = Math.floor((player.y + player.h - 0.1) / TILE);
          for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
              if (tileAt(c, r) === 1) {
                if (player.vx > 0) player.x = c * TILE - player.w;
                else if (player.vx < 0) player.x = (c + 1) * TILE;
                if (mode === "racing2d") carSpeed *= 0.3;
              }
            }
          }

          // Y collision
          const prevBottom = player.y + player.h;
          player.y += player.vy * dt;
          player.onGround = false;
          c0 = Math.floor(player.x / TILE);
          c1 = Math.floor((player.x + player.w - 0.1) / TILE);
          r0 = Math.floor(player.y / TILE);
          r1 = Math.floor((player.y + player.h - 0.1) / TILE);
          for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
              const tv = tileAt(c, r);
              const top = r * TILE;
              if (
                tv === 1 ||
                (hasGravity &&
                  tv === 2 &&
                  player.vy >= 0 &&
                  prevBottom <= top + 10)
              ) {
                if (player.vy > 0) {
                  player.y = top - player.h;
                  player.vy = 0;
                  player.onGround = true;
                } else if (player.vy < 0 && tv === 1) {
                  player.y = (r + 1) * TILE;
                  player.vy = 0;
                }
              }
            }
          }

          // Triggers
          activeHint = "";
          c0 = Math.floor(player.x / TILE);
          c1 = Math.floor((player.x + player.w - 0.1) / TILE);
          r0 = Math.floor(player.y / TILE);
          r1 = Math.floor((player.y + player.h - 0.1) / TILE);
          for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
              if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
              const idx = r * cols + c;
              const tv = runtimeTiles[idx];
              if (tv === 3) {
                runtimeTiles[idx] = 0;
                collected++;
                score += 100;
                xp += 25;
                gameAudio.playSfx("coin");
                spawnBurst(c * TILE + TILE / 2, r * TILE + TILE / 2, p2.accentColor);
              } else if (tv === 11) {
                runtimeTiles[idx] = 0;
                keysCollected++;
                score += 200;
                gameAudio.playSfx("checkpoint");
                spawnBurst(c * TILE + TILE / 2, r * TILE + TILE / 2, "#FACC15", 14);
              } else if (tv === 4 || tv === 12) {
                hurtPlayer(tv === 12 ? 32 : 28);
                if (hasGravity) player.vy = -340;
              } else if (tv === 8) {
                if (hasGravity) {
                  player.vy = -p2.jumpForce * 1.45;
                  player.onGround = false;
                  gameAudio.playSfx("bounce");
                  spawnBurst(c * TILE + TILE / 2, r * TILE + TILE, "#D4AF37", 8);
                } else {
                  runtimeTiles[idx] = 0;
                  player.hp = Math.min(100, player.hp + 35);
                  score += 50;
                  gameAudio.playSfx("checkpoint");
                  spawnBurst(c * TILE + TILE / 2, r * TILE + TILE / 2, "#38BDF8", 10);
                }
              } else if (tv === 9 && mode !== "rpg") {
                runtimeTiles[idx] = 0;
                spawnPt = { col: c, row: r };
                npcTalkedCount++;
                score += 100;
                if (mode === "puzzle" || mode === "racing2d") switchesLit++;
                gameAudio.playSfx("checkpoint");
                spawnBurst(c * TILE + TILE / 2, r * TILE + TILE / 2, "#6C8EEF", 10);
              } else if (tv === 5) {
                const reqRpg =
                  mode === "rpg" && totalCollectibles > 0
                    ? Math.ceil(totalCollectibles * 0.5)
                    : 0;
                const pendingOpenRule = (p2.gameRules ?? []).find(
                  (gr) => gr.action === "open_goal" && !firedRules.has(gr.id)
                );
                if (keysCollected < totalKeys) {
                  activeHint = `Falta(n) ${totalKeys - keysCollected} llave(s) de acceso`;
                } else if ((mode === "puzzle" || mode === "racing2d") && switchesLit < totalSwitches) {
                  activeHint = `Falta(n) ${totalSwitches - switchesLit} nodo(s)/checkpoint(s)`;
                } else if (collected < reqRpg) {
                  activeHint = `Reúne ${reqRpg - collected} reliquias más para abrir el portal`;
                } else if (pendingOpenRule) {
                  activeHint = `Bloqueado: ${pendingOpenRule.label}`;
                } else {
                  handleGoalReached();
                }
              }
            }
          }

          if (mode === "rpg") {
            let nearDialogue = "";
            const pcx = player.x + player.w / 2;
            const pcy = player.y + player.h / 2;
            for (const npc of npcs) {
              const nx = npc.col * TILE + TILE / 2;
              const ny = npc.row * TILE + TILE / 2;
              if (Math.hypot(pcx - nx, pcy - ny) < TILE * 1.75) {
                nearDialogue = rpgLines[npc.lineIdx];
                activeHint = "[E] Siguiente diálogo";
                break;
              }
            }
            activeDialogue = nearDialogue;
          }

          if (mode === "survivor") {
            const level = 1 + Math.floor(xp / 100);
            wave = 1 + Math.floor(elapsed / 10);
            waveSpawnCd -= dt;
            if (waveSpawnCd <= 0 && enemies.filter((e) => e.alive).length < 20) {
              waveSpawnCd = Math.max(0.7, 2.3 - wave * 0.25);
              const sc = Math.max(
                2,
                Math.min(
                  cols - 3,
                  Math.floor(player.x / TILE) + (Math.random() > 0.5 ? 9 : -9)
                )
              );
              const sr = Math.max(2, Math.min(rows - 3, 2 + Math.floor(Math.random() * (rows - 4))));
              if (tileAt(sc, sr) === 0) {
                enemies.push({
                  kind: wave % 2 === 0 ? "drone" : "patrol",
                  x: sc * TILE + 6,
                  y: sr * TILE + 4,
                  baseY: sr * TILE + 4,
                  w: 28,
                  h: 30,
                  vx: 0,
                  vy: 0,
                  hp: 1 + (wave >= 3 ? 1 : 0),
                  maxHp: 2,
                  shootT: 3,
                  alive: true,
                  phase: elapsed,
                });
              }
            }
            autoFireCd -= dt;
            if (autoFireCd <= 0 && p2.hasWeapon !== false) {
              autoFireCd = Math.max(0.24, 0.58 - (level - 1) * 0.05);
              let best: (typeof enemies)[number] | null = null;
              let bestD = 420;
              for (const en of enemies) {
                if (!en.alive) continue;
                const d = Math.hypot(en.x - player.x, en.y - player.y);
                if (d < bestD) {
                  bestD = d;
                  best = en;
                }
              }
              if (best) {
                fireProjectile(best.x - player.x, best.y - player.y);
              }
            }
            if (elapsed >= 45) {
              handleGoalReached();
            }
          }

          if (mode === "towerdefense") {
            wave = 1 + Math.floor(elapsed / 12);
            waveSpawnCd -= dt;
            if (waveSpawnCd <= 0 && enemies.filter((e) => e.alive).length < 14) {
              waveSpawnCd = Math.max(0.8, 2.2 - wave * 0.2);
              const sr = 2 + Math.floor(Math.random() * Math.max(1, rows - 4));
              enemies.push({
                kind: wave >= 3 ? "drone" : "patrol",
                x: (cols - 3) * TILE,
                y: sr * TILE + 4,
                baseY: sr * TILE + 4,
                w: 28,
                h: 30,
                vx: -(58 + wave * 8),
                vy: 0,
                hp: 2 + Math.floor(wave / 2),
                maxHp: 3,
                shootT: 3,
                alive: true,
                phase: elapsed,
              });
            }
            for (const tur of turrets2d) {
              tur.cd -= dt;
              if (tur.cd <= 0) {
                const target = enemies.find((e) => e.alive && Math.hypot(e.x - tur.x, e.y - tur.y) < 300);
                if (target) {
                  tur.cd = 0.55;
                  const dx = target.x - tur.x;
                  const dy = target.y - tur.y;
                  const mag = Math.hypot(dx, dy) || 1;
                  bullets.push({ x: tur.x, y: tur.y, vx: (dx / mag) * 520, vy: (dy / mag) * 520, life: 1.0 });
                }
              }
            }
            activeHint = `Base ${Math.round(baseHp2d)}% · Bajas ${tdKills}/12 · [E] Torreta`;
            if (tdKills >= 12 || elapsed >= 45) handleGoalReached();
          }

          if (mode === "sports2d" && soccerBall2d) {
            const pcx = player.x + player.w / 2;
            const pcy = player.y + player.h / 2;
            if (Math.hypot(soccerBall2d.x - pcx, soccerBall2d.y - pcy) < 28) {
              soccerBall2d.vx += (soccerBall2d.x - pcx) * 14 * dt;
              soccerBall2d.vy += (soccerBall2d.y - pcy) * 14 * dt;
            }
            soccerBall2d.x += soccerBall2d.vx * dt;
            soccerBall2d.y += soccerBall2d.vy * dt;
            soccerBall2d.vx *= Math.exp(-2.2 * dt);
            soccerBall2d.vy *= Math.exp(-2.2 * dt);
            if (soccerBall2d.y < TILE + 10) {
              soccerBall2d.y = TILE + 10;
              soccerBall2d.vy = Math.abs(soccerBall2d.vy) * 0.85;
            }
            if (soccerBall2d.y > worldH - TILE - 10) {
              soccerBall2d.y = worldH - TILE - 10;
              soccerBall2d.vy = -Math.abs(soccerBall2d.vy) * 0.85;
            }
            const midY = worldH / 2;
            if (soccerBall2d.x > worldW - TILE * 1.4) {
              if (Math.abs(soccerBall2d.y - midY) < TILE * 2.4) {
                goalsPlayer2d++;
                score += 300;
                soccerBall2d = { x: worldW / 2, y: midY, vx: 0, vy: 0 };
                gameAudio.playSfx("win");
                if (goalsPlayer2d >= 3) handleGoalReached();
              } else {
                soccerBall2d.x = worldW - TILE * 1.4;
                soccerBall2d.vx = -Math.abs(soccerBall2d.vx) * 0.85;
              }
            }
            if (soccerBall2d.x < TILE * 1.4) {
              if (Math.abs(soccerBall2d.y - midY) < TILE * 2.4) {
                goalsAi2d++;
                soccerBall2d = { x: worldW / 2, y: midY, vx: 0, vy: 0 };
                gameAudio.playSfx("hit");
                if (goalsAi2d >= 3) hurtPlayer(100);
              } else {
                soccerBall2d.x = TILE * 1.4;
                soccerBall2d.vx = Math.abs(soccerBall2d.vx) * 0.85;
              }
            }
            activeHint = `Marcador ${goalsPlayer2d} - ${goalsAi2d}`;
          }

          let seenThisFrame = false;
          for (const en of enemies) {
            if (!en.alive) continue;
            if (mode === "towerdefense") {
              en.x += en.vx * dt;
              if (en.x < TILE * 2.2) {
                en.alive = false;
                baseHp2d = Math.max(0, baseHp2d - 20);
                gameAudio.playSfx("hit");
                if (baseHp2d <= 0) hurtPlayer(100);
              }
              continue;
            } else if (mode === "sports2d" && soccerBall2d) {
              const dx = soccerBall2d.x - en.x;
              const dy = soccerBall2d.y - en.y;
              const dist = Math.hypot(dx, dy) || 1;
              en.x += (dx / dist) * 120 * dt;
              en.y += (dy / dist) * 120 * dt;
              en.vx = dx;
              if (dist < 28) {
                soccerBall2d.vx = -290;
                soccerBall2d.vy = ((worldH / 2 - soccerBall2d.y) / Math.max(40, worldH)) * 180;
              }
              continue;
            } else if (en.kind === "boss") {
              en.x += en.vx * dt;
              const ec = Math.floor((en.x + (en.vx > 0 ? en.w : 0)) / TILE);
              const er = Math.floor((en.y + en.h * 0.5) / TILE);
              if (tileAt(ec, er) === 1) en.vx *= -1;
              en.shootT -= dt;
              const rage = en.hp <= en.maxHp * 0.5;
              if (en.shootT <= 0 && Math.abs(en.x - player.x) < 620) {
                en.shootT = rage ? 1.15 : 1.65;
                const dx = player.x - en.x;
                const dy = player.y - en.y;
                const mag = Math.hypot(dx, dy) || 1;
                const ang = Math.atan2(dy, dx);
                const spreads = rage ? [-0.24, 0, 0.24] : [0];
                for (const off of spreads) {
                  bullets.push({
                    x: en.x + en.w / 2,
                    y: en.y + en.h / 2,
                    vx: Math.cos(ang + off) * 310,
                    vy: Math.sin(ang + off) * 310,
                    life: 2.3,
                    fromEnemy: true,
                  });
                }
                gameAudio.playSfx("laser");
              }
            } else if (mode === "stealth") {
              if (stealthAlert >= 85) {
                const dx = player.x - en.x;
                const dy = player.y - en.y;
                const dist = Math.hypot(dx, dy) || 1;
                const nx = en.x + (dx / dist) * 82 * dt;
                const ny = en.y + (dy / dist) * 82 * dt;
                if (tileAt(Math.floor((nx + en.w / 2) / TILE), Math.floor((en.y + en.h / 2) / TILE)) !== 1) en.x = nx;
                if (tileAt(Math.floor((en.x + en.w / 2) / TILE), Math.floor((ny + en.h / 2) / TILE)) !== 1) en.y = ny;
                en.vx = dx;
                en.shootT -= dt;
                if (en.shootT <= 0 && dist < 340) {
                  en.shootT = 1.5;
                  bullets.push({
                    x: en.x + en.w / 2,
                    y: en.y + en.h / 2,
                    vx: (dx / dist) * 280,
                    vy: (dy / dist) * 280,
                    life: 2.0,
                    fromEnemy: true,
                  });
                }
              } else {
                en.x += en.vx * dt;
                const ec = Math.floor((en.x + (en.vx > 0 ? en.w : 0)) / TILE);
                const er = Math.floor((en.y + en.h * 0.5) / TILE);
                if (tileAt(ec, er) === 1) en.vx *= -1;
              }
              const dirAng = en.vx >= 0 ? 0 : Math.PI;
              const vxP = player.x + player.w / 2 - (en.x + en.w / 2);
              const vyP = player.y + player.h / 2 - (en.y + en.h / 2);
              const dP = Math.hypot(vxP, vyP);
              if (dP < TILE * 4.8) {
                let diff = Math.atan2(vyP, vxP) - dirAng;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                const midC = Math.floor((en.x + en.w / 2 + vxP * 0.5) / TILE);
                const midR = Math.floor((en.y + en.h / 2 + vyP * 0.5) / TILE);
                if (Math.abs(diff) < 0.44 && tileAt(midC, midR) !== 1) seenThisFrame = true;
              }
            } else if (mode === "survivor" || mode === "topdown" || mode === "rpg" || mode === "beatemup" || mode === "roguelike" || mode === "fighting") {
              const dx = player.x - en.x;
              const dy = player.y - en.y;
              const dist = Math.hypot(dx, dy) || 1;
              if (mode === "survivor" || mode === "fighting" || dist < 360) {
                const spd = mode === "survivor" ? 76 + wave * 6 : mode === "beatemup" || mode === "fighting" ? 90 : en.kind === "drone" ? 72 : 58;
                const nx = en.x + (dx / dist) * spd * dt;
                const ny = mode === "fighting" ? en.y : en.y + (dy / dist) * spd * dt;
                if (tileAt(Math.floor((nx + en.w / 2) / TILE), Math.floor((en.y + en.h / 2) / TILE)) !== 1) {
                  en.x = nx;
                }
                if (mode !== "fighting" && tileAt(Math.floor((en.x + en.w / 2) / TILE), Math.floor((ny + en.h / 2) / TILE)) !== 1) {
                  en.y = ny;
                }
                en.vx = dx;
              }
            } else if (mode === "shooter") {
              en.x += en.vx * dt;
              en.y = en.baseY + Math.sin(elapsed * 3.2 + en.phase) * 34;
              if (en.x < TILE) en.x = worldW - TILE * 2;
              en.shootT -= dt;
              if (en.shootT <= 0 && Math.abs(en.x - player.x) < 620) {
                en.shootT = 1.9 + Math.random() * 1.1;
                const dx = player.x - en.x;
                const dy = player.y - en.y;
                const mag = Math.hypot(dx, dy) || 1;
                bullets.push({
                  x: en.x,
                  y: en.y + en.h / 2,
                  vx: (dx / mag) * 290,
                  vy: (dy / mag) * 290,
                  life: 2.2,
                  fromEnemy: true,
                });
              }
            } else if (en.kind === "drone") {
              const dx = player.x - en.x;
              if (Math.abs(dx) < 340) en.x += Math.sign(dx) * 68 * dt;
              en.y = en.baseY + Math.sin(elapsed * 3.5 + en.phase) * 26;
            } else {
              en.x += en.vx * dt;
              const ec = Math.floor((en.x + (en.vx > 0 ? en.w : 0)) / TILE);
              const er = Math.floor((en.y + en.h * 0.5) / TILE);
              const fc = Math.floor((en.x + (en.vx > 0 ? en.w : -2)) / TILE);
              if (tileAt(ec, er) === 1 || tileAt(fc, er + 1) === 0) en.vx *= -1;
            }

            if (
              player.x < en.x + en.w &&
              player.x + player.w > en.x &&
              player.y < en.y + en.h &&
              player.y + player.h > en.y
            ) {
              if (
                hasGravity &&
                en.kind !== "boss" &&
                player.vy > 0 &&
                player.y + player.h - player.vy * dt <= en.y + 14
              ) {
                en.alive = false;
                enemiesDefeated++;
                score += 150;
                player.vy = -p2.jumpForce * 0.85;
                gameAudio.playSfx("stomp");
                spawnBurst(en.x + en.w / 2, en.y + en.h / 2, p2.accentColor, 12);
              } else {
                hurtPlayer(en.kind === "boss" ? 30 : 22);
              }
            }
          }
          if (mode === "stealth") {
            stealthAlert = seenThisFrame
              ? Math.min(100, stealthAlert + 64 * dt)
              : Math.max(0, stealthAlert - 24 * dt);
            if (stealthAlert > 20) activeHint = `Alerta sigilo: ${Math.round(stealthAlert)}%`;
          }

          for (let i = bullets.length - 1; i >= 0; i--) {
            const b = bullets[i];
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;
            let hit =
              b.life <= 0 ||
              tileAt(Math.floor(b.x / TILE), Math.floor(b.y / TILE)) === 1;
            if (!hit && b.fromEnemy) {
              if (
                b.x > player.x &&
                b.x < player.x + player.w &&
                b.y > player.y &&
                b.y < player.y + player.h
              ) {
                hit = true;
                hurtPlayer(16);
              }
            } else if (!hit) {
              for (const en of enemies) {
                if (
                  en.alive &&
                  b.x > en.x &&
                  b.x < en.x + en.w &&
                  b.y > en.y &&
                  b.y < en.y + en.h
                ) {
                  hit = true;
                  en.hp--;
                  spawnBurst(b.x, b.y, p2.accentColor, 7);
                  if (en.hp <= 0) {
                    en.alive = false;
                    enemiesDefeated++;
                    if (mode === "towerdefense") tdKills++;
                    score += en.kind === "boss" ? 500 : 150;
                    const prevLvl = 1 + Math.floor(xp / 100);
                    xp += en.kind === "boss" ? 100 : 35;
                    if (mode === "survivor" && 1 + Math.floor(xp / 100) > prevLvl) {
                      player.hp = Math.min(100, player.hp + 15);
                      gameAudio.playSfx("checkpoint");
                    }
                    gameAudio.playSfx(en.kind === "boss" ? "boom" : "stomp");
                  } else {
                    gameAudio.playSfx("hit");
                  }
                  break;
                }
              }
            }
            if (hit) bullets.splice(i, 1);
          }

          if (
            (mode === "shooter" || mode === "fighting" || mode === "bossrush") &&
            enemies.length > 0 &&
            enemies.every((e) => !e.alive)
          ) {
            handleGoalReached();
          }

          // Evaluate Visual Rules ("Si -> Entonces")
          if (ruleBannerT > 0) ruleBannerT = Math.max(0, ruleBannerT - dt);
          for (const rule of p2.gameRules ?? []) {
            if (firedRules.has(rule.id)) continue;
            let triggered = false;
            if (rule.trigger === "collect_gems") triggered = collected >= rule.threshold;
            else if (rule.trigger === "defeat_enemies") triggered = enemiesDefeated >= rule.threshold;
            else if (rule.trigger === "touch_key") triggered = keysCollected >= Math.max(1, rule.threshold);
            else if (rule.trigger === "reach_npc") triggered = npcTalkedCount >= Math.max(1, rule.threshold);
            else if (rule.trigger === "timer_sec") triggered = elapsed >= rule.threshold;
            if (triggered) {
              firedRules.add(rule.id);
              if (rule.action === "grant_shield") {
                ruleShieldT = 999;
                gameAudio.playSfx("checkpoint");
                addFloatingText(player.x + player.w / 2, player.y - 8, "ESCUDO!", "#38BDF8");
              } else if (rule.action === "bonus_score") {
                const pts = Math.max(100, Math.round(rule.threshold || 1) * 150);
                score += pts;
                gameAudio.playSfx("coin");
                addFloatingText(player.x + player.w / 2, player.y - 8, `+${pts}`, "#FACC15");
              } else if (rule.action === "win_game") {
                handleGoalReached();
              } else if (rule.action === "open_goal") {
                gameAudio.playSfx("checkpoint");
                spawnBurst(player.x + player.w / 2, player.y + player.h / 2, "#38BDF8", 14);
              } else {
                gameAudio.playSfx("checkpoint");
              }
              if (rule.payload || rule.action === "show_dialogue" || rule.action === "open_goal") {
                ruleBanner = rule.payload || rule.label;
                ruleBannerT = 4.2;
              }
            }
          }

          const targetCamX = Math.max(
            0,
            Math.min(worldW - canvas.width, player.x + player.w / 2 - canvas.width / 2)
          );
          const targetCamY = Math.max(
            0,
            Math.min(Math.max(0, worldH - canvas.height), player.y + player.h / 2 - canvas.height / 2)
          );
          camX += (targetCamX - camX) * (1 - Math.exp(-10 * dt));
          camY += (targetCamY - camY) * (1 - Math.exp(-10 * dt));

          setGameStats({
            hp: player.hp,
            score,
            collected,
            total: totalCollectibles,
            keysCollected,
            totalKeys,
            enemiesLeft: enemies.filter((e) => e.alive).length,
            wave,
            level: curIdx + 1,
            timerSec: Math.floor(elapsed),
            bricksLeft: 0,
            hint: activeHint,
            state: gameState,
          });
        }
      }

      // Render Rich Multi-Layer Parallax Backdrop
      const curLv = levels[curIdx] ?? currentLevel;
      const bgAsset = lifecycle.startMenu.bgMediaId ? mediaMap.get(lifecycle.startMenu.bgMediaId) : undefined;
      drawParallaxBackdrop2D(
        ctx,
        canvas.width,
        canvas.height,
        curLv.parallaxTheme || p2.parallaxTheme || (mode === "shooter" ? "espacio" : "ciudad"),
        curLv.bgColor || p2.bgColor || "#0B0C10",
        curLv.accentColor || p2.accentColor || "#C8A464",
        camX,
        elapsed,
        mode,
        bgAsset?.bitmap ?? null
      );

      ctx.save();
      const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0;
      const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0;
      ctx.translate(-camX + sx, -camY + sy);

      const itemSprite = resolveSpriteRole(p2.sprites, p2.spriteRoles, "coin");
      const enemySprite = resolveSpriteRole(p2.sprites, p2.spriteRoles, "enemy");
      const bossSprite = resolveSpriteRole(p2.sprites, p2.spriteRoles, "boss");
      const heroSprite = resolveSpriteRole(p2.sprites, p2.spriteRoles, "player");

      const cStart = Math.max(0, Math.floor(camX / TILE));
      const cEnd = Math.min(cols - 1, Math.ceil((camX + canvas.width) / TILE));
      const rStart = Math.max(0, Math.floor(camY / TILE));
      const rEnd = Math.min(rows - 1, Math.ceil((camY + canvas.height) / TILE));

      const isCustomMinigame2D =
        mode === "snake2d" ||
        mode === "tetris2d" ||
        mode === "pinball2d" ||
        mode === "rhythm2d" ||
        mode === "match3" ||
        mode === "cards2d";

      if (mode === "snake2d") {
        // 2000s arcade snake arena
        for (let r = 1; r < 13; r++) {
          for (let c = 1; c < 23; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(17,24,39,0.55)" : "rgba(30,41,59,0.45)";
            ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
          }
        }
        ctx.strokeStyle = "#38BDF8";
        ctx.lineWidth = 4;
        ctx.strokeRect(TILE, TILE, 22 * TILE, 12 * TILE);
        // Apple with gloss & leaf
        const axP = snakeApple.c * TILE + 20;
        const ayP = snakeApple.r * TILE + 20 + Math.sin(elapsed * 5) * 2;
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath();
        ctx.ellipse(snakeApple.c * TILE + 20, snakeApple.r * TILE + 34, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#EF4444";
        ctx.beginPath();
        ctx.arc(axP, ayP, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.arc(axP - 4, ayP - 4, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#22C55E";
        ctx.fillRect(axP - 2, ayP - 17, 7, 5);
        // Snake body + head
        for (let i = snakeSegs.length - 1; i >= 0; i--) {
          const seg = snakeSegs[i];
          const sxp = seg.c * TILE + 4;
          const syp = seg.r * TILE + 4;
          ctx.fillStyle = i === 0 ? "#4ADE80" : i % 2 === 0 ? "#22C55E" : "#16A34A";
          ctx.fillRect(sxp, syp, TILE - 8, TILE - 8);
          ctx.fillStyle = "rgba(255,255,255,0.22)";
          ctx.fillRect(sxp + 2, syp + 2, TILE - 12, 5);
          if (i === 0) {
            ctx.fillStyle = "#090A0D";
            ctx.fillRect(sxp + 7, syp + 9, 5, 5);
            ctx.fillRect(sxp + 20, syp + 9, 5, 5);
          }
        }
      } else if (mode === "tetris2d") {
        // Glass well centered at x = 280..680
        ctx.fillStyle = "rgba(11,15,25,0.86)";
        ctx.fillRect(280, 0, 400, 560);
        ctx.strokeStyle = "#4C7CF3";
        ctx.lineWidth = 3;
        ctx.strokeRect(280, 1, 400, 558);
        for (let r = 0; r < 14; r++) {
          for (let c = 0; c < 10; c++) {
            ctx.strokeStyle = "rgba(255,255,255,0.04)";
            ctx.lineWidth = 1;
            ctx.strokeRect(280 + c * 40, r * 40, 40, 40);
            const cellV = tetrisGrid[r]?.[c] ?? 0;
            if (cellV > 0) {
              const bx = 280 + c * 40;
              const by = r * 40;
              ctx.fillStyle = TETRO_COLS[(cellV - 1) % TETRO_COLS.length];
              ctx.fillRect(bx + 2, by + 2, 36, 36);
              ctx.fillStyle = "rgba(255,255,255,0.34)";
              ctx.fillRect(bx + 2, by + 2, 36, 6);
              ctx.fillStyle = "rgba(0,0,0,0.28)";
              ctx.fillRect(bx + 2, by + 32, 36, 6);
            }
          }
        }
        // Ghost landing silhouette
        let ghostR = tetrisCur.r;
        while (tetrisFits(tetrisCur.shape, tetrisCur.c, ghostR + 1)) ghostR++;
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        for (let r = 0; r < tetrisCur.shape.length; r++) {
          for (let c = 0; c < tetrisCur.shape[r].length; c++) {
            if (tetrisCur.shape[r][c]) {
              ctx.fillRect(280 + (tetrisCur.c + c) * 40 + 4, (ghostR + r) * 40 + 4, 32, 32);
            }
          }
        }
        // Active piece
        const pColT = TETRO_COLS[(tetrisCur.col - 1) % TETRO_COLS.length];
        for (let r = 0; r < tetrisCur.shape.length; r++) {
          for (let c = 0; c < tetrisCur.shape[r].length; c++) {
            if (tetrisCur.shape[r][c]) {
              const bx = 280 + (tetrisCur.c + c) * 40;
              const by = (tetrisCur.r + r) * 40;
              ctx.fillStyle = pColT;
              ctx.fillRect(bx + 2, by + 2, 36, 36);
              ctx.fillStyle = "rgba(255,255,255,0.4)";
              ctx.fillRect(bx + 2, by + 2, 36, 6);
            }
          }
        }
        // Side panel Next & Lines
        ctx.fillStyle = "rgba(17,24,39,0.84)";
        ctx.fillRect(710, 48, 200, 220);
        ctx.strokeStyle = "rgba(255,255,255,0.15)";
        ctx.strokeRect(710, 48, 200, 220);
        ctx.fillStyle = "#F2F3F5";
        ctx.font = "600 13px Inter, sans-serif";
        ctx.fillText(`LÍNEAS: ${tetrisLines} / 6`, 732, 82);
        ctx.fillStyle = "#9CA3AF";
        ctx.font = "500 11px Inter, sans-serif";
        ctx.fillText("SIGUIENTE PIEZA:", 732, 114);
        const nxtS = TETRO_SHAPES[tetrisNextIdx];
        ctx.fillStyle = TETRO_COLS[tetrisNextIdx % TETRO_COLS.length];
        for (let r = 0; r < nxtS.length; r++) {
          for (let c = 0; c < nxtS[r].length; c++) {
            if (nxtS[r][c]) ctx.fillRect(745 + c * 26, 134 + r * 26, 22, 22);
          }
        }
      } else if (mode === "pinball2d") {
        ctx.fillStyle = "rgba(15,20,38,0.88)";
        ctx.fillRect(240, 18, 480, 540);
        ctx.strokeStyle = "#F472B6";
        ctx.lineWidth = 4;
        ctx.strokeRect(240, 18, 480, 540);
        for (const bmp of pinballBumpers) {
          ctx.fillStyle = bmp.hit > 0 ? "#FDE047" : "#4C7CF3";
          ctx.beginPath();
          ctx.arc(bmp.x, bmp.y, bmp.r + bmp.hit * 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        // Flippers
        ctx.save();
        ctx.translate(290, 488);
        ctx.rotate(flipL > 0 ? -0.35 : 0.22);
        ctx.fillStyle = "#FB923C";
        ctx.fillRect(0, -7, 165, 14);
        ctx.restore();
        ctx.save();
        ctx.translate(670, 488);
        ctx.rotate(flipR > 0 ? 0.35 : -0.22);
        ctx.fillStyle = "#FB923C";
        ctx.fillRect(-165, -7, 165, 14);
        ctx.restore();
        // Shiny silver pinball
        ctx.fillStyle = "#E2E8F0";
        ctx.beginPath();
        ctx.arc(pBall.x, pBall.y, pBall.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(pBall.x - 3, pBall.y - 3, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (mode === "rhythm2d") {
        const laneCols = ["#38BDF8", "#4ADE80", "#FACC15", "#F472B6"];
        const laneKeys = ["A / 1", "S / 2", "D / 3", "F / 4"];
        for (let i = 0; i < 4; i++) {
          const lx = 280 + i * 100;
          ctx.fillStyle = rhythmFlash[i] > 0 ? "rgba(255,255,255,0.16)" : "rgba(15,23,42,0.78)";
          ctx.fillRect(lx, 0, 88, 560);
          ctx.strokeStyle = laneCols[i];
          ctx.lineWidth = 2;
          ctx.strokeRect(lx, 0, 88, 560);
          // Receptor
          ctx.fillStyle = rhythmFlash[i] > 0 ? laneCols[i] : "rgba(255,255,255,0.12)";
          ctx.fillRect(lx + 6, 450, 76, 30);
          ctx.strokeRect(lx + 6, 450, 76, 30);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "700 13px monospace";
          ctx.fillText(laneKeys[i], lx + 22, 515);
        }
        for (const n of rhythmNotes) {
          const lx = 280 + n.lane * 100;
          ctx.fillStyle = laneCols[n.lane];
          ctx.fillRect(lx + 10, n.y - 12, 68, 24);
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.fillRect(lx + 14, n.y - 10, 60, 5);
        }
      } else if (mode === "match3") {
        const gemCols = ["#EF4444", "#38BDF8", "#4ADE80", "#FACC15", "#C084FC", "#FB923C"];
        ctx.fillStyle = "rgba(15,20,35,0.88)";
        ctx.fillRect(246, 46, 468, 468);
        ctx.strokeStyle = "#4C7CF3";
        ctx.lineWidth = 3;
        ctx.strokeRect(246, 46, 468, 468);
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const gx = 256 + c * 56;
            const gy = 56 + r * 56;
            const val = matchGrid[r]?.[c] ?? 1;
            ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.15)";
            ctx.fillRect(gx, gy, 56, 56);
            // Faceted jewel
            const gCol = gemCols[(val - 1) % gemCols.length];
            ctx.fillStyle = gCol;
            ctx.beginPath();
            ctx.moveTo(gx + 28, gy + 7);
            ctx.lineTo(gx + 48, gy + 28);
            ctx.lineTo(gx + 28, gy + 49);
            ctx.lineTo(gx + 8, gy + 28);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = "rgba(255,255,255,0.38)";
            ctx.beginPath();
            ctx.moveTo(gx + 28, gy + 7);
            ctx.lineTo(gx + 40, gy + 20);
            ctx.lineTo(gx + 28, gy + 28);
            ctx.lineTo(gx + 16, gy + 20);
            ctx.closePath();
            ctx.fill();
            if (matchSelected && matchSelected.c === c && matchSelected.r === r) {
              ctx.strokeStyle = "#FFFFFF";
              ctx.lineWidth = 3;
              ctx.strokeRect(gx + 3, gy + 3, 50, 50);
            } else if (matchCursor.c === c && matchCursor.r === r) {
              ctx.strokeStyle = "#FACC15";
              ctx.lineWidth = 2;
              ctx.strokeRect(gx + 4, gy + 4, 48, 48);
            }
          }
        }
      } else if (mode === "cards2d") {
        // Hero vs Boss 2000s RPG battle cards table
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath();
        ctx.ellipse(250, 290, 58, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(700, 290, 62, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        drawSpriteOnCtx(ctx, heroSprite, Math.floor(elapsed * 4), 204, 180, 92, 92, false);
        drawSpriteOnCtx(ctx, enemySprite, Math.floor(elapsed * 4), 650, 176, 98, 98, true);
        // HP Bars
        ctx.fillStyle = "#111318";
        ctx.fillRect(180, 130, 150, 16);
        ctx.fillRect(625, 130, 150, 16);
        ctx.fillStyle = "#4ADE80";
        ctx.fillRect(182, 132, Math.max(0, 146 * (cardHeroHp / 30)), 12);
        ctx.fillStyle = "#EF4444";
        ctx.fillRect(627, 132, Math.max(0, 146 * (cardBotHp / 30)), 12);
        ctx.fillStyle = "#F2F3F5";
        ctx.font = "600 12px Inter, sans-serif";
        ctx.fillText(`HÉROE ${cardHeroHp}/30` + (cardHeroShield > 0 ? ` · ESC ${cardHeroShield}` : ""), 180, 122);
        ctx.fillText(`JEFE RIVAL ${cardBotHp}/30`, 625, 122);
        ctx.fillStyle = "#FACC15";
        ctx.font = "600 14px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(cardLastAction, 480, 345);
        ctx.textAlign = "left";
        // 4 Cards deck at bottom
        const deck = [
          { t: "[1] Espada", s: "8 Daño", col: "#EF4444" },
          { t: "[2] Escudo", s: "+8 Defensa", col: "#38BDF8" },
          { t: "[3] Pócima", s: "+7 Salud", col: "#4ADE80" },
          { t: "[4] Rayo", s: cardRayCd > 0 ? `CD ${cardRayCd}` : "12 Daño!", col: "#FACC15" },
        ];
        for (let i = 0; i < 4; i++) {
          const cx = 120 + i * 185;
          const cy = 392;
          ctx.fillStyle = "#171C2B";
          ctx.fillRect(cx, cy, 165, 138);
          ctx.strokeStyle = deck[i].col;
          ctx.lineWidth = 3;
          ctx.strokeRect(cx, cy, 165, 138);
          ctx.fillStyle = deck[i].col;
          ctx.fillRect(cx + 12, cy + 12, 141, 46);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "700 14px Inter, sans-serif";
          ctx.fillText(deck[i].t, cx + 16, cy + 84);
          ctx.fillStyle = "#D1D5DB";
          ctx.font = "500 12px Inter, sans-serif";
          ctx.fillText(deck[i].s, cx + 16, cy + 110);
        }
      }

      if (!isCustomMinigame2D) {
      // Render Background Decor Layer behind interactive tiles
      if (runtimeDecor.length > 0) {
        for (let r = rStart; r <= rEnd; r++) {
          for (let c = cStart; c <= cEnd; c++) {
            const dv = runtimeDecor[r * cols + c] ?? 0;
            if (dv) {
              drawDecorTile2D(
                ctx,
                dv,
                c * TILE,
                r * TILE,
                TILE,
                elapsed,
                curLv.accentColor || p2.accentColor || "#C8A464"
              );
            }
          }
        }
      }
      for (let r = rStart; r <= rEnd; r++) {
        for (let c = cStart; c <= cEnd; c++) {
          const tv = runtimeTiles[r * cols + c];
          const x = c * TILE;
          const y = r * TILE;
          if (tv === 1) {
            const topAir = r > 0 && runtimeTiles[(r - 1) * cols + c] !== 1;
            const baseCol = curLv.solidColor || p2.solidColor || "#2A3244";
            ctx.fillStyle = baseCol;
            ctx.fillRect(x, y, TILE, TILE);
            // 2000s GBA/Flash inner mortar bricks & bevel shading
            ctx.fillStyle = "rgba(0,0,0,0.22)";
            ctx.fillRect(x, y + TILE - 5, TILE, 5);
            ctx.fillRect(x + TILE - 4, y, 4, TILE);
            ctx.fillRect(x, y + TILE * 0.5, TILE, 2);
            ctx.fillRect(x + TILE * 0.5, y, 2, TILE * 0.5);
            if (topAir) {
              ctx.fillStyle =
                curLv.parallaxTheme === "selva"
                  ? "#34D399"
                  : curLv.parallaxTheme === "caldera"
                    ? "#FB923C"
                    : "rgba(255,255,255,0.28)";
              ctx.fillRect(x, y, TILE, 5);
              ctx.fillStyle = "rgba(255,255,255,0.38)";
              ctx.fillRect(x, y, TILE, 2);
            }
            ctx.strokeStyle = "rgba(255,255,255,0.08)";
            ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
          } else if (tv === 2) {
            if (mode === "arcade") {
              ctx.fillStyle = "#4C7CF3";
              ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 8);
              ctx.fillStyle = "rgba(255,255,255,0.34)";
              ctx.fillRect(x + 2, y + 4, TILE - 4, 4);
            } else {
              ctx.fillStyle = "#3B82F6";
              ctx.fillRect(x, y, TILE, 9);
              ctx.fillStyle = "#BFDBFE";
              ctx.fillRect(x + 2, y, TILE - 4, 3);
              ctx.fillStyle = "rgba(0,0,0,0.3)";
              ctx.fillRect(x, y + 8, TILE, 2);
            }
          } else if (tv === 3) {
            if (mode === "arcade") {
              ctx.fillStyle = curLv.accentColor || p2.accentColor || "#C8A464";
              ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 8);
              ctx.fillStyle = "rgba(255,255,255,0.35)";
              ctx.fillRect(x + 2, y + 4, TILE - 4, 4);
            } else {
              const fy = Math.sin(elapsed * 4.2 + c) * 2.5;
              const acc = curLv.accentColor || p2.accentColor || "#FACC15";
              const spinW = Math.max(0.35, Math.abs(Math.cos(elapsed * 4 + c)));
              ctx.fillStyle = "rgba(0,0,0,0.3)";
              ctx.beginPath();
              ctx.ellipse(x + TILE / 2, y + TILE - 4, 8 * spinW, 3, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = acc + "30";
              ctx.beginPath();
              ctx.arc(x + TILE / 2, y + TILE / 2 + fy, TILE * 0.44, 0, Math.PI * 2);
              ctx.fill();
              const sprW = (TILE - 12) * spinW;
              drawSpriteOnCtx(
                ctx,
                itemSprite,
                Math.floor(elapsed * 5),
                x + (TILE - sprW) / 2,
                y + 6 + fy,
                sprW,
                TILE - 12
              );
            }
          } else if (tv === 11) {
            const fy = Math.sin(elapsed * 4.5 + c) * 2.5;
            ctx.fillStyle = "rgba(250, 204, 21, 0.25)";
            ctx.beginPath();
            ctx.arc(x + TILE / 2, y + TILE / 2 + fy, TILE * 0.44, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#FACC15";
            ctx.fillRect(x + 11, y + 10 + fy, 11, 11);
            ctx.fillRect(x + 18, y + 18 + fy, 12, 5);
          } else if (tv === 4) {
            if (mode === "arcade") {
              ctx.fillStyle = "#D16D4A";
              ctx.fillRect(x + 2, y + 4, TILE - 4, TILE - 8);
              ctx.fillStyle = "rgba(255,255,255,0.35)";
              ctx.fillRect(x + 2, y + 4, TILE - 4, 4);
            } else {
              ctx.fillStyle = "#D16D4A";
              ctx.beginPath();
              ctx.moveTo(x + 6, y + TILE);
              ctx.lineTo(x + TILE / 2, y + 9);
              ctx.lineTo(x + TILE - 6, y + TILE);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = "#FCA5A5";
              ctx.beginPath();
              ctx.moveTo(x + TILE / 2, y + 9);
              ctx.lineTo(x + TILE / 2 - 4, y + TILE);
              ctx.lineTo(x + TILE / 2, y + TILE);
              ctx.closePath();
              ctx.fill();
            }
          } else if (tv === 12) {
            const wy = Math.sin(elapsed * 5 + c) * 3;
            ctx.fillStyle = "rgba(234, 88, 12, 0.88)";
            ctx.fillRect(x, y + 7 + wy, TILE, TILE - 7 - wy);
            ctx.fillStyle = "rgba(251, 191, 36, 0.72)";
            ctx.fillRect(x, y + 7 + wy, TILE, 4);
          } else if (tv === 8) {
            ctx.fillStyle = hasGravity ? "#D4AF37" : "#38BDF8";
            if (hasGravity) {
              ctx.fillRect(x + 6, y + TILE - 9, TILE - 12, 9);
              ctx.fillStyle = "#FEF08A";
              ctx.fillRect(x + 8, y + TILE - 11, TILE - 16, 3);
            } else {
              ctx.fillRect(x + 11, y + 11, TILE - 22, TILE - 22);
            }
          } else if (tv === 9) {
            ctx.fillStyle = "#6C8EEF";
            if (mode === "rpg") {
              ctx.fillStyle = "rgba(0,0,0,0.35)";
              ctx.beginPath();
              ctx.ellipse(x + TILE / 2, y + TILE - 5, 11, 4, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#6C8EEF";
              ctx.beginPath();
              ctx.arc(x + TILE / 2, y + TILE / 2, 12, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#090A0D";
              ctx.font = "700 10px monospace";
              ctx.textAlign = "center";
              ctx.fillText("NPC", x + TILE / 2, y + TILE / 2 + 3.5);
              ctx.textAlign = "left";
            } else {
              ctx.fillRect(x + 18, y + 6, 4, TILE - 6);
              ctx.fillRect(x + 22, y + 6, 12, 10);
            }
          } else if (tv === 5) {
            const pendingOpenRule = (p2.gameRules ?? []).some(
              (gr) => gr.action === "open_goal" && !firedRules.has(gr.id)
            );
            const locked =
              pendingOpenRule ||
              keysCollected < totalKeys ||
              ((mode === "puzzle" || mode === "racing2d") && switchesLit < totalSwitches);
            const pCol = locked ? "#6B7280" : curLv.accentColor || p2.accentColor || "#C8A464";
            const pulse = 0.78 + Math.sin(elapsed * 5) * 0.22;
            if (!locked) {
              ctx.fillStyle = pCol + "33";
              ctx.beginPath();
              ctx.arc(x + TILE / 2, y + TILE / 2, TILE * 0.58 * pulse, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.strokeStyle = pCol;
            ctx.lineWidth = 2.5;
            ctx.strokeRect(x + 6, y + 6, TILE - 12, TILE - 12);
            ctx.strokeRect(x + 12, y + 12, TILE - 24, TILE - 24);
          }
        }
      }

      if (mode === "sports2d") {
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 3;
        ctx.strokeRect(TILE, TILE, worldW - TILE * 2, worldH - TILE * 2);
        ctx.beginPath();
        ctx.moveTo(worldW / 2, TILE);
        ctx.lineTo(worldW / 2, worldH - TILE);
        ctx.stroke();
        ctx.strokeStyle = "#38BDF8";
        ctx.strokeRect(TILE - 4, worldH / 2 - TILE * 2.4, TILE * 0.6, TILE * 4.8);
        ctx.strokeStyle = "#EF4444";
        ctx.strokeRect(worldW - TILE * 1.4, worldH / 2 - TILE * 2.4, TILE * 0.6, TILE * 4.8);
      }

      if (mode === "farming") {
        for (const bed of farmBeds) {
          const bx = bed.c * TILE;
          const by = bed.r * TILE;
          ctx.fillStyle = "#5C3A21";
          ctx.fillRect(bx + 3, by + 3, TILE - 6, TILE - 6);
          ctx.strokeStyle = "#78350F";
          ctx.strokeRect(bx + 3, by + 3, TILE - 6, TILE - 6);
          if (bed.stage === 1) {
            ctx.fillStyle = "#84CC16";
            ctx.fillRect(bx + 14, by + 18, 12, 10);
          } else if (bed.stage === 2) {
            ctx.fillStyle = "#22C55E";
            ctx.fillRect(bx + 10, by + 10, 20, 20);
            ctx.fillStyle = "#FACC15";
            ctx.fillRect(bx + 15, by + 12, 10, 8);
          }
        }
      }

      if (mode === "towerdefense") {
        ctx.fillStyle = "rgba(56,189,248,0.22)";
        ctx.fillRect(TILE, TILE, TILE * 1.4, worldH - TILE * 2);
        for (const tur of turrets2d) {
          ctx.fillStyle = "rgba(0,0,0,0.35)";
          ctx.beginPath();
          ctx.ellipse(tur.x, tur.y + 11, 12, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#38BDF8";
          ctx.beginPath();
          ctx.arc(tur.x, tur.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      if (mode === "sports2d" && soccerBall2d) {
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.beginPath();
        ctx.ellipse(soccerBall2d.x, soccerBall2d.y + 10, 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#F8FAFC";
        ctx.beginPath();
        ctx.arc(soccerBall2d.x, soccerBall2d.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#111318";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (mode === "arcade") {
        ctx.fillStyle = p2.accentColor || "#C8A464";
        ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.fillRect(paddle.x + 4, paddle.y + 2, paddle.w - 8, 4);
        ctx.fillStyle = "#F2F3F5";
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        if (mode === "stealth") {
          for (const en of enemies) {
            if (!en.alive) continue;
            const ang = en.vx >= 0 ? 0 : Math.PI;
            ctx.save();
            ctx.fillStyle = stealthAlert >= 85 ? "rgba(239,68,68,0.24)" : "rgba(245,158,11,0.18)";
            ctx.beginPath();
            ctx.moveTo(en.x + en.w / 2, en.y + en.h / 2);
            ctx.arc(en.x + en.w / 2, en.y + en.h / 2, TILE * 4.6, ang - 0.42, ang + 0.42);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
        for (const en of enemies) {
          if (!en.alive) continue;
          const sz = en.kind === "boss" ? 56 : TILE * 0.9;
          // 2000s contact shadow under enemies
          ctx.fillStyle = "rgba(0,0,0,0.36)";
          ctx.beginPath();
          ctx.ellipse(en.x + en.w / 2, en.y + en.h + 1, sz * 0.36, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          drawSpriteOnCtx(
            ctx,
            en.kind === "boss" ? bossSprite : enemySprite,
            Math.floor(elapsed * 6),
            en.x - 4,
            en.y - 2,
            sz,
            sz,
            en.vx < 0
          );
          if (en.kind === "boss") {
            ctx.fillStyle = "#111318";
            ctx.fillRect(en.x, en.y - 10, 48, 5);
            ctx.fillStyle = "#EF4444";
            ctx.fillRect(en.x, en.y - 10, Math.max(0, 48 * (en.hp / en.maxHp)), 5);
          }
        }

        for (let i = meleeWaves.length - 1; i >= 0; i--) {
          const mw = meleeWaves[i];
          mw.life -= dt;
          mw.r += 240 * dt;
          if (mw.life <= 0) {
            meleeWaves.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.strokeStyle = p2.accentColor || "#FB7185";
          ctx.lineWidth = 4;
          ctx.globalAlpha = Math.max(0, mw.life / 0.22);
          ctx.beginPath();
          ctx.arc(
            mw.x,
            mw.y,
            mw.r,
            mw.dirX >= 0 ? -0.9 : Math.PI - 0.9,
            mw.dirX >= 0 ? 0.9 : Math.PI + 0.9
          );
          ctx.stroke();
          ctx.restore();
        }

        for (const b of bullets) {
          const bCol = b.fromEnemy ? "#E11D48" : p2.accentColor || "#C8A464";
          // Tapered light trail
          ctx.strokeStyle = bCol + "88";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025);
          ctx.stroke();
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        if (player.invuln <= 0 || Math.floor(elapsed * 20) % 2 === 0) {
          if (mode === "racing2d") {
            ctx.save();
            ctx.translate(player.x + player.w / 2, player.y + player.h / 2);
            ctx.rotate(carAngle);
            ctx.fillStyle = "rgba(0,0,0,0.4)";
            ctx.fillRect(-15, -7, 34, 22);
            ctx.fillStyle = p2.accentColor || "#FACC15";
            ctx.fillRect(-16, -10, 32, 20);
            ctx.fillStyle = "#111318";
            ctx.fillRect(2, -7, 8, 14);
            ctx.fillStyle = "#FEF08A";
            ctx.fillRect(14, -8, 4, 4);
            ctx.fillRect(14, 4, 4, 4);
            ctx.restore();
          } else {
            // Soft contact shadow under hero
            ctx.fillStyle = "rgba(0,0,0,0.38)";
            ctx.beginPath();
            ctx.ellipse(player.x + player.w / 2, player.y + player.h + 1, 13, 4.5, 0, 0, Math.PI * 2);
            ctx.fill();

            const heroFrame =
              Math.abs(player.vx) > 8 || (!hasGravity && Math.abs(player.vy) > 8)
                ? Math.floor(elapsed * (heroSprite?.fps || 6))
                : 0;
            if (player.dashT > 0) {
              drawSpriteOnCtx(
                ctx,
                heroSprite,
                heroFrame,
                player.x - 4 - player.facing * 12,
                player.y - 4,
                TILE * 0.9,
                TILE * 0.9,
                player.facing < 0,
                0.35
              );
            }
            const stretchY = !player.onGround && hasGravity ? 1.07 : 1;
            const stretchX = !player.onGround && hasGravity ? 0.94 : 1;
            drawSpriteOnCtx(
              ctx,
              heroSprite,
              heroFrame,
              player.x - 4 + (TILE * 0.9 * (1 - stretchX)) / 2,
              player.y - 4 + TILE * 0.9 * (1 - stretchY),
              TILE * 0.9 * stretchX,
              TILE * 0.9 * stretchY,
              player.facing < 0
            );
            if (ruleShieldT > 0) {
              ctx.save();
              ctx.strokeStyle = "#38BDF8";
              ctx.lineWidth = 2.5;
              ctx.globalAlpha = 0.72 + Math.sin(elapsed * 8) * 0.2;
              ctx.beginPath();
              ctx.arc(player.x + player.w / 2, player.y + player.h / 2, TILE * 0.62, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }
        }
      }
      } // end !isCustomMinigame2D

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, pt.life / 0.42);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y += ft.vy * dt;
        ft.life -= dt;
        if (ft.life <= 0) {
          floatingTexts.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.font = "700 13px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#090A0D";
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.col;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.textAlign = "left";
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      if (ruleBannerT > 0 && ruleBanner && gameState === "playing") {
        ctx.save();
        ctx.fillStyle = "rgba(11,13,18,0.88)";
        ctx.fillRect(canvas.width / 2 - 220, 14, 440, 34);
        ctx.strokeStyle = p2.accentColor || "#38BDF8";
        ctx.lineWidth = 1.8;
        ctx.strokeRect(canvas.width / 2 - 220, 14, 440, 34);
        ctx.fillStyle = "#F8FAFC";
        ctx.font = "600 12px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ruleBanner, canvas.width / 2, 35);
        ctx.restore();
      }

      if (mode === "rpg" && activeDialogue && gameState === "playing") {
        ctx.fillStyle = "rgba(11,13,18,0.92)";
        ctx.fillRect(28, canvas.height - 92, canvas.width - 56, 68);
        ctx.strokeStyle = p2.accentColor || "#D4A373";
        ctx.lineWidth = 2;
        ctx.strokeRect(28, canvas.height - 92, canvas.width - 56, 68);
        ctx.fillStyle = "#F2F3F5";
        ctx.font = "500 15px Inter, system-ui, sans-serif";
        ctx.fillText(activeDialogue, 46, canvas.height - 54);
        ctx.fillStyle = "#8E95A5";
        ctx.font = "400 11px monospace";
        ctx.fillText("Pulsa [E] para avanzar diálogo", 46, canvas.height - 34);
      }

      if (gameState !== "playing") {
        ctx.fillStyle = "rgba(9,10,13,0.74)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.fillStyle = gameState === "won" ? "#F2F3F5" : "#D16D4A";
        ctx.font = "600 28px Inter, system-ui, sans-serif";
        ctx.fillText(
          gameState === "won" ? "Campaña completada" : "Agente abatido",
          canvas.width / 2,
          canvas.height / 2 - 10
        );
        ctx.fillStyle = "#9CA3AF";
        ctx.font = "400 14px Inter, system-ui, sans-serif";
        ctx.fillText(
          "Pulsa R o el botón Reiniciar para volver a jugar",
          canvas.width / 2,
          canvas.height / 2 + 22
        );
        ctx.textAlign = "left";
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("pointerdown", onPointerDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab, p2, activeLevelIdx]);

  const applyPixelAt = (clientX: number, clientY: number) => {
    const canvas = spriteCanvasRef.current;
    if (!canvas || !activeSprite) return;
    const rect = canvas.getBoundingClientRect();
    const sz = activeSprite.size;
    const gx = Math.floor(((clientX - rect.left) / rect.width) * sz);
    const gy = Math.floor(((clientY - rect.top) / rect.height) * sz);
    if (gx < 0 || gy < 0 || gx >= sz || gy >= sz) return;

    const frame = activeSprite.frames[safeFrameIdx];
    if (!frame) return;

    if (tool === "picker") {
      const picked = frame.pixels[gy * sz + gx];
      if (picked) setActiveColor(picked);
      setTool("pencil");
      return;
    }

    const nextPixels = [...frame.pixels];
    if (tool === "fill") {
      const targetColor = nextPixels[gy * sz + gx];
      if (targetColor === activeColor) return;
      const stack: [number, number][] = [[gx, gy]];
      const visited = new Set<number>();
      while (stack.length > 0) {
        const [cx, cy] = stack.pop()!;
        const idx = cy * sz + cx;
        if (visited.has(idx) || nextPixels[idx] !== targetColor) continue;
        visited.add(idx);
        nextPixels[idx] = activeColor;
        if (cx > 0) stack.push([cx - 1, cy]);
        if (cx < sz - 1) stack.push([cx + 1, cy]);
        if (cy > 0) stack.push([cx, cy - 1]);
        if (cy < sz - 1) stack.push([cx, cy + 1]);
      }
    } else {
      const col = tool === "eraser" ? "" : activeColor;
      nextPixels[gy * sz + gx] = col;
      if (mirrorX) {
        nextPixels[gy * sz + (sz - 1 - gx)] = col;
      }
    }

    patchP2({
      sprites: p2.sprites.map((sp) =>
        sp.id !== activeSprite.id
          ? sp
          : {
              ...sp,
              frames: sp.frames.map((fr, idx) =>
                idx === safeFrameIdx ? { ...fr, pixels: nextPixels } : fr
              ),
            }
      ),
    });
  };

  const applyTileAt = (clientX: number, clientY: number) => {
    const canvas = levelCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const vc = Math.floor(((clientX - rect.left) / rect.width) * visibleCols);
    const vr = Math.floor(((clientY - rect.top) / rect.height) * visibleRows);
    const col = vc + safeScrollCol;
    const row = vr + safeScrollRow;
    if (col < 0 || row < 0 || col >= currentLevel.gridCols || row >= currentLevel.gridRows) {
      return;
    }

    if (levelLayer === "decor") {
      const idx = row * currentLevel.gridCols + col;
      const curDecor =
        currentLevel.decorTiles &&
        currentLevel.decorTiles.length === currentLevel.gridCols * currentLevel.gridRows
          ? currentLevel.decorTiles
          : new Array<number>(currentLevel.gridCols * currentLevel.gridRows).fill(0);
      if (curDecor[idx] === decorBrush) return;
      const nextDecor = [...curDecor];
      nextDecor[idx] = decorBrush;
      patchActiveLevel({ decorTiles: nextDecor });
      return;
    }

    if (tileBrush === "spawn") {
      patchActiveLevel({ spawn: { col, row } });
      return;
    }
    const idx = row * currentLevel.gridCols + col;
    if (currentLevel.tiles[idx] === tileBrush) return;
    const nextTiles = [...currentLevel.tiles];
    nextTiles[idx] = tileBrush;
    patchActiveLevel({ tiles: nextTiles });
  };

  const addSprite = (size: 16 | 32) => {
    const next: Pixel2DSprite = {
      id: uid("spr"),
      name: `Sprite ${p2.sprites.length + 1}`,
      size,
      fps: 6,
      frames: [{ id: uid("frm"), pixels: new Array<string>(size * size).fill("") }],
    };
    patchP2({ sprites: [...p2.sprites, next], activeSpriteId: next.id }, true);
    setFrameIdx(0);
  };

  const addOrDupFrame = (duplicate: boolean) => {
    if (!activeSprite) return;
    const base = activeSprite.frames[safeFrameIdx];
    const nextFrame = {
      id: uid("frm"),
      pixels:
        duplicate && base
          ? [...base.pixels]
          : new Array<string>(activeSprite.size * activeSprite.size).fill(""),
    };
    patchP2(
      {
        sprites: p2.sprites.map((sp) =>
          sp.id === activeSprite.id
            ? { ...sp, frames: [...sp.frames, nextFrame] }
            : sp
        ),
      },
      true
    );
    setFrameIdx(activeSprite.frames.length);
  };

  const removeFrame = (idx: number) => {
    if (!activeSprite || activeSprite.frames.length <= 1) return;
    patchP2(
      {
        sprites: p2.sprites.map((sp) =>
          sp.id === activeSprite.id
            ? { ...sp, frames: sp.frames.filter((_, i) => i !== idx) }
            : sp
        ),
      },
      true
    );
    setFrameIdx(Math.max(0, idx - 1));
  };

  const handleFlipSpriteH = () => {
    if (!activeSprite) return;
    const base = activeSprite.frames[safeFrameIdx];
    if (!base) return;
    const sz = activeSprite.size;
    const flipped = new Array<string>(sz * sz).fill("");
    for (let y = 0; y < sz; y++) {
      for (let x = 0; x < sz; x++) {
        flipped[y * sz + (sz - 1 - x)] = base.pixels[y * sz + x] || "";
      }
    }
    patchP2(
      {
        sprites: p2.sprites.map((sp) =>
          sp.id !== activeSprite.id
            ? sp
            : {
                ...sp,
                frames: sp.frames.map((fr, i) =>
                  i === safeFrameIdx ? { ...fr, pixels: flipped } : fr
                ),
              }
        ),
      },
      true
    );
    setStatusMsg("Fotograma volteado horizontalmente.");
  };

  const handleGenerateWalkFrame = () => {
    if (!activeSprite) return;
    const base = activeSprite.frames[safeFrameIdx];
    if (!base) return;
    const sz = activeSprite.size;
    const splitY = Math.floor(sz * 0.65);
    const nextPx = new Array<string>(sz * sz).fill("");
    for (let y = 0; y < sz; y++) {
      const targetY = y < splitY ? Math.min(sz - 1, y + 1) : y;
      for (let x = 0; x < sz; x++) {
        const srcX = y >= splitY ? (x + sz - 1) % sz : x;
        const col = base.pixels[y * sz + srcX];
        if (col) nextPx[targetY * sz + x] = col;
      }
    }
    const nextFrame = { id: uid("frm"), pixels: nextPx };
    patchP2(
      {
        sprites: p2.sprites.map((sp) =>
          sp.id === activeSprite.id
            ? { ...sp, frames: [...sp.frames, nextFrame] }
            : sp
        ),
      },
      true
    );
    setFrameIdx(activeSprite.frames.length);
    setStatusMsg("Fotograma de paso generado para animación.");
  };

  const handleClearActiveLevel = () => {
    const cols = currentLevel.gridCols;
    const rows = currentLevel.gridRows;
    const tiles = new Array<number>(cols * rows).fill(0);
    const isTopView =
      p2.mode === "topdown" ||
      p2.mode === "rpg" ||
      p2.mode === "survivor" ||
      p2.mode === "beatemup" ||
      p2.mode === "puzzle" ||
      p2.mode === "stealth" ||
      p2.mode === "racing2d" ||
      p2.mode === "towerdefense" ||
      p2.mode === "roguelike" ||
      p2.mode === "sports2d" ||
      p2.mode === "farming";
    if (isTopView) {
      for (let c = 0; c < cols; c++) {
        tiles[c] = 1;
        tiles[(rows - 1) * cols + c] = 1;
      }
      for (let r = 0; r < rows; r++) {
        tiles[r * cols] = 1;
        tiles[r * cols + (cols - 1)] = 1;
      }
    } else {
      for (let c = 0; c < cols; c++) {
        tiles[(rows - 1) * cols + c] = 1;
      }
    }
    patchActiveLevel({
      tiles,
      decorTiles: new Array<number>(cols * rows).fill(0),
      spawn: isTopView ? { col: 3, row: Math.floor(rows / 2) } : { col: 2, row: rows - 3 },
    });
    setStatusMsg("Lienzo de mapa reiniciado con bordes limpios.");
  };

  const handleGenerateProceduralLevel = (seedOverride?: number) => {
    const seed = seedOverride ?? Math.floor(Math.random() * 99999) + 1;
    const rng = mulberry32(seed);
    const cols = currentLevel.gridCols;
    const rows = currentLevel.gridRows;
    const tiles = new Array<number>(cols * rows).fill(0);
    const setT = (c: number, r: number, v: number) => {
      if (c >= 0 && c < cols && r >= 0 && r < rows) tiles[r * cols + c] = v;
    };

    if (p2.mode === "arcade") {
      for (let c = 0; c < cols; c++) setT(c, 0, 1);
      for (let r = 0; r < rows; r++) { setT(0, r, 1); setT(23, r, 1); }
      for (let r = 1; r <= 7; r++) {
        for (let c = 2; c <= 21; c++) {
          if (rng() > 0.22) setT(c, r, rng() < 0.16 ? 4 : rng() < 0.35 ? 3 : rng() < 0.55 ? 2 : 1);
        }
      }
      patchActiveLevel({ tiles, spawn: { col: 11, row: rows - 2 } });
      setStatusMsg(`Tablero Arcade aleatorio (Seed ${seed}) generado.`);
      return;
    }

    if (p2.mode === "sports2d") {
      for (let c = 0; c < cols; c++) { setT(c, 0, 1); setT(c, rows - 1, 1); }
      for (let r = 0; r < rows; r++) {
        if (Math.abs(r - rows / 2) > 2.5) { setT(0, r, 1); setT(cols - 1, r, 1); }
      }
      setT(Math.floor(cols * 0.35), 2 + Math.floor(rng() * (rows - 4)), 3);
      setT(Math.floor(cols * 0.65), 2 + Math.floor(rng() * (rows - 4)), 3);
      patchActiveLevel({ tiles, spawn: { col: 4, row: Math.floor(rows / 2) } });
      setStatusMsg(`Estadio 2D aleatorio (Seed ${seed}) generado.`);
      return;
    }

    if (p2.mode === "fighting" || p2.mode === "bossrush") {
      for (let c = 0; c < cols; c++) setT(c, rows - 1, 1);
      for (let r = 0; r < rows; r++) { setT(0, r, 1); setT(cols - 1, r, 1); }
      for (let k = 0; k < 3; k++) {
        const px = 4 + Math.floor(rng() * Math.max(4, Math.min(20, cols - 10)));
        const py = rows - 4 - Math.floor(rng() * 3);
        for (let w = 0; w < 4; w++) setT(px + w, py, 2);
      }
      if (p2.mode === "fighting") {
        setT(10 + Math.floor(rng() * 6), rows - 2, 6);
        setT(16 + Math.floor(rng() * 5), rows - 2, 6);
      } else {
        setT(Math.min(cols - 5, 18), rows - 3, 10);
      }
      patchActiveLevel({ tiles, spawn: { col: 3, row: rows - 2 } });
      setStatusMsg(`Arena de combate aleatoria (Seed ${seed}) generada.`);
      return;
    }

    const isTopView =
      p2.mode === "topdown" ||
      p2.mode === "rpg" ||
      p2.mode === "survivor" ||
      p2.mode === "beatemup" ||
      p2.mode === "puzzle" ||
      p2.mode === "stealth" ||
      p2.mode === "racing2d" ||
      p2.mode === "towerdefense" ||
      p2.mode === "roguelike" ||
      p2.mode === "farming";
    if (isTopView) {
      for (let c = 0; c < cols; c++) {
        setT(c, 0, 1);
        setT(c, rows - 1, 1);
      }
      for (let r = 0; r < rows; r++) {
        setT(0, r, 1);
        setT(cols - 1, r, 1);
      }
      for (let c = 7; c < cols - 7; c += 7 + Math.floor(rng() * 5)) {
        const wallH = 2 + Math.floor(rng() * Math.max(2, rows - 6));
        const startR = rng() > 0.5 ? 2 : Math.max(2, rows - wallH - 2);
        for (let r = startR; r < Math.min(rows - 2, startR + wallH); r++) {
          setT(c, r, 1);
        }
        setT(c + 2, 2 + Math.floor(rng() * (rows - 4)), 3);
        if (p2.mode === "farming") {
          setT(c + 3, 3 + Math.floor(rng() * (rows - 6)), 9);
        } else if (rng() > 0.35) {
          setT(c + 3, 3 + Math.floor(rng() * Math.max(2, rows - 6)), rng() > 0.5 ? 6 : 7);
        }
      }
      setT(Math.floor(cols * 0.45), Math.floor(rows / 2), 9);
      setT(Math.floor(cols * 0.65), 3, 11);
      if (p2.mode !== "farming") setT(cols - 7, Math.floor(rows / 2), 10);
      setT(cols - 3, Math.floor(rows / 2), 5);
      patchActiveLevel({ tiles, spawn: { col: 3, row: Math.floor(rows / 2) } });
      setStatusMsg(`Mapa top-down aleatorio (${cols}×${rows}, Seed ${seed}) generado.`);
      return;
    }

    // Side-scrolling platformer / metroidvania / shooter / runner generator (seed varied)
    for (let c = 0; c < cols; c++) {
      const gap = c > 10 && c < cols - 10 && rng() < 0.14;
      if (!gap) {
        setT(c, rows - 1, 1);
        if (rng() < 0.12 && c > 6) setT(c, rows - 2, 1);
      } else {
        setT(c, rows - 1, 12);
      }
    }

    for (let c = 6; c < cols - 10; c += 5 + Math.floor(rng() * 4)) {
      const platY = rows - 4 - Math.floor(rng() * 5);
      const len = 2 + Math.floor(rng() * 4);
      for (let k = 0; k < len; k++) {
        setT(c + k, platY, 2);
        if (k === 1 && rng() > 0.3) setT(c + k, platY - 1, 3);
      }
      if (rng() < 0.25) setT(c + 1, rows - 2, 8);
      if (rng() < 0.45 && c > 10) setT(c + 2, rows - 2, 6);
      if (rng() < 0.3) setT(c + 1, Math.max(2, platY - 2), 7);
      if (rng() < 0.2 && tiles[(rows - 1) * cols + c] === 1) setT(c, rows - 2, 4);
    }

    setT(Math.floor(cols * 0.5), rows - 2, 9);
    setT(Math.floor(cols * 0.7), rows - 6, 11);
    setT(cols - 8, rows - 2, 10);
    setT(cols - 4, rows - 2, 5);

    patchActiveLevel({ tiles, spawn: { col: 2, row: rows - 3 } });
    setStatusMsg(`Nivel aleatorio 2D (${cols}×${rows}, Seed ${seed}) generado.`);
  };

  const handleSendTo = async (target: "graphic" | "webtoon") => {
    if (!activeSprite) return;
    try {
      const file = await spriteFrameToPngFile(activeSprite, safeFrameIdx, 32);
      const asset = await onRegisterMedia(file, "image");
      if (target === "graphic") {
        onSendSpriteToGraphic(asset);
        setStatusMsg("Sprite PNG enviado a la lámina gráfica.");
      } else {
        onSendSpriteToWebtoon(asset);
        setStatusMsg("Sprite PNG enviado al episodio Webtoon.");
      }
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error exportando sprite.");
    }
  };

  const handleExportSpriteSheet = async () => {
    if (!activeSprite) return;
    const file = await spriteSheetToPngFile(activeSprite, 16);
    downloadBlob(file, file.name);
    setStatusMsg(`Descargado ${file.name}`);
  };

  const handleExportHtml2D = async () => {
    const embedded = await serializeLifecycleMediaForHtml(lifecycle, mediaMap);
    const html = buildStandalone2DHtml(p2, embedded);
    const name = `${slugifyName(p2.title || project.brief.name, "juego-2d")}.html`;
    downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), name);
    setStatusMsg(`Exportado ${name} con campaña completa (${levels.length} niveles).`);
  };

  const handleAiGenerateLevel = async () => {
    setAiBusy(true);
    setStatusMsg(`Generando nivel 2D con ${AI_PROVIDER_META[aiSettings.provider].badge}...`);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await runForgeAi<Record<string, any>>({
        targetMode: "pixel2d",
        brief: { ...project.brief, gameMode: p2.mode },
        aiSettings,
      });

      if (Array.isArray(data.rows)) {
        const cols = Math.max(48, Number(data.cols) || currentLevel.gridCols || 96);
        const rows = Math.max(14, Number(data.rowsCount) || currentLevel.gridRows || 14);
        const tiles = buildAsciiTiles(data.rows.map(String), cols, rows);
        const valid2DModes: Pixel2DGameMode[] = [
          "platformer",
          "topdown",
          "shooter",
          "rpg",
          "survivor",
          "arcade",
          "metroidvania",
          "beatemup",
          "puzzle",
          "stealth",
          "runner",
          "racing2d",
          "fighting",
          "towerdefense",
          "roguelike",
          "bossrush",
          "sports2d",
          "farming",
          "snake2d",
          "tetris2d",
          "pinball2d",
          "rhythm2d",
          "match3",
          "cards2d",
        ];
        const nextSpawn = {
          col: Math.max(0, Math.min(cols - 1, Number(data.spawnCol) || 2)),
          row: Math.max(0, Math.min(rows - 1, Number(data.spawnRow) || rows - 3)),
        };
        const nextLevels = levels.map((lv, i) =>
          i === activeLevelIdx
            ? {
                ...lv,
                gridCols: cols,
                gridRows: rows,
                tiles,
                spawn: nextSpawn,
                bgColor: String(data.bgColor || lv.bgColor || p2.bgColor),
                solidColor: String(data.solidColor || lv.solidColor || p2.solidColor),
                accentColor: String(data.accentColor || lv.accentColor || p2.accentColor),
                rpgDialogues: Array.isArray(data.rpgDialogues)
                  ? data.rpgDialogues.map(String)
                  : lv.rpgDialogues,
              }
            : lv
        );
        patchP2(
          {
            title: String(data.title || p2.title),
            mode: valid2DModes.includes(data.mode) ? data.mode : p2.mode,
            levels: nextLevels,
            gridCols: cols,
            gridRows: rows,
            bgColor: String(data.bgColor || p2.bgColor),
            solidColor: String(data.solidColor || p2.solidColor),
            accentColor: String(data.accentColor || p2.accentColor),
            spawn: nextSpawn,
            rpgDialogues: Array.isArray(data.rpgDialogues)
              ? data.rpgDialogues.map(String)
              : p2.rpgDialogues,
            tiles,
          },
          true
        );
        setStatusMsg(`Nivel ${cols}×${rows} generado desde campaña.`);
      }
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error generando nivel 2D.");
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[276px_minmax(0,1fr)_324px] bg-[var(--ui-bg)] text-[var(--ui-ink)]">
      {/* Left Sidebar */}
      <aside className="border-r border-[var(--ui-border)] bg-[var(--ui-surface)] flex flex-col min-h-0">
        <div className="p-3 border-b border-[var(--ui-border)] space-y-2">
          <span className="text-[11px] font-medium text-[var(--ui-muted)]">
            PixelForge 2D & ArtForge Sprites
          </span>
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                { id: "play", label: "Jugar 2D" },
                { id: "level", label: `Mapa (${levels.length} Nvl)` },
                { id: "sprites", label: "Sprites / Art" },
                { id: "lifecycle", label: "Menú y Final" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`h-7 text-[11px] font-medium rounded border cursor-pointer ${
                  subTab === t.id
                    ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                    : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {subTab === "sprites" ? (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Sprites ({p2.sprites.length})
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => addSprite(16)}
                    className="h-6 px-2 text-[10px] bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    +16px
                  </button>
                  <button
                    type="button"
                    onClick={() => addSprite(32)}
                    className="h-6 px-2 text-[10px] bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    +32px
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                {p2.sprites.map((sp) => {
                  const assigned: string[] = [];
                  if (resolveSpriteRole(p2.sprites, p2.spriteRoles, "player")?.id === sp.id) assigned.push("Héroe");
                  if (resolveSpriteRole(p2.sprites, p2.spriteRoles, "coin")?.id === sp.id) assigned.push("Gema");
                  if (resolveSpriteRole(p2.sprites, p2.spriteRoles, "enemy")?.id === sp.id) assigned.push("Enemigo");
                  if (resolveSpriteRole(p2.sprites, p2.spriteRoles, "boss")?.id === sp.id) assigned.push("Jefe");
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        patchP2({ activeSpriteId: sp.id });
                        setFrameIdx(0);
                      }}
                      className={`w-full px-2.5 py-2 text-left rounded border flex items-center justify-between gap-2 cursor-pointer ${
                        activeSprite?.id === sp.id
                          ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                          : "bg-[var(--ui-bg)] border-transparent text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[12px] truncate">{sp.name}</div>
                        {assigned.length > 0 && (
                          <div className="text-[9px] text-[var(--ui-accent)] truncate">
                            {assigned.join(" · ")}
                          </div>
                        )}
                      </div>
                      <span className="font-mono-num text-[10px] text-[var(--ui-muted)] shrink-0">
                        {sp.size}×{sp.size} · {sp.frames.length}f
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[var(--ui-border)] space-y-1.5">
                <span className="text-[10px] font-medium text-[var(--ui-muted)]">
                  Biblioteca de Sprites ({SPRITE_2D_LIBRARY.length} Multi-Frame)
                </span>
                <div className="space-y-1 max-h-60 overflow-y-auto pr-0.5">
                  {SPRITE_2D_LIBRARY.map((entry) => {
                    const sample = entry.build();
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => {
                          const fresh = entry.build();
                          patchP2({ sprites: [...p2.sprites, fresh], activeSpriteId: fresh.id }, true);
                          setFrameIdx(0);
                          setStatusMsg(`Sprite "${entry.name}" (${fresh.frames.length}f) añadido.`);
                        }}
                        className="w-full p-1.5 bg-[var(--ui-bg)] hover:bg-[var(--ui-surface-2)] border border-[var(--ui-border)] hover:border-[var(--ui-accent)] rounded flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <SpriteThumb sprite={sample} size={28} />
                          <div className="min-w-0">
                            <div className="text-[10px] font-medium text-[var(--ui-ink)] truncate">
                              {entry.name}
                            </div>
                            <div className="text-[9px] font-mono text-[var(--ui-muted)] truncate">
                              {entry.category} · {sample.frames.length}f
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] text-[var(--ui-accent)] shrink-0">+ Añadir</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Herramientas de píxel
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: "pencil", icon: Pencil, title: "Lápiz" },
                    { id: "eraser", icon: Eraser, title: "Borrador" },
                    { id: "fill", icon: PaintBucket, title: "Relleno" },
                    { id: "picker", icon: Pipette, title: "Cuentagotas" },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.title}
                      onClick={() => setTool(item.id)}
                      className={`h-8 flex items-center justify-center rounded border cursor-pointer ${
                        tool === item.id
                          ? "bg-[var(--ui-accent)] border-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                          : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setMirrorX((v) => !v)}
                  className={`h-7 px-2 flex items-center justify-center gap-1 text-[10px] rounded border cursor-pointer ${
                    mirrorX
                      ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                      : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                  }`}
                >
                  <FlipHorizontal2 className="w-3 h-3" /> Espejo
                </button>
                <button
                  type="button"
                  onClick={() => setOnionSkin((v) => !v)}
                  className={`h-7 px-2 flex items-center justify-center gap-1 text-[10px] rounded border cursor-pointer ${
                    onionSkin
                      ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                      : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                  }`}
                >
                  <Layers className="w-3 h-3" /> Cebolla
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid((v) => !v)}
                  className={`h-7 px-2 flex items-center justify-center gap-1 text-[10px] rounded border cursor-pointer ${
                    showGrid
                      ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                      : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                  }`}
                >
                  <Grid3X3 className="w-3 h-3" /> Rejilla
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
              <div className="flex items-center justify-between text-[11px] text-[var(--ui-muted)]">
                <span>Paleta de color</span>
                <input
                  type="color"
                  value={activeColor}
                  onChange={(e) => setActiveColor(e.target.value)}
                  className="w-7 h-5 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                />
              </div>
              <div className="grid grid-cols-8 gap-1.5">
                {p2.palette.map((col, idx) => (
                  <button
                    key={`${col}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveColor(col);
                      if (tool === "eraser") setTool("pencil");
                    }}
                    style={{ backgroundColor: col }}
                    className={`h-6 rounded border cursor-pointer ${
                      activeColor.toLowerCase() === col.toLowerCase()
                        ? "border-[var(--ui-accent)] scale-105"
                        : "border-[var(--ui-border)]"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Niveles de Campaña ({levels.length})
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => addNewLevel(false)}
                    className="h-6 px-2 text-[10px] bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    + Nivel
                  </button>
                  <button
                    type="button"
                    onClick={() => addNewLevel(true)}
                    title="Duplicar nivel actual"
                    className="p-1 bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  {levels.length > 1 && (
                    <button
                      type="button"
                      onClick={deleteActiveLevel}
                      title="Eliminar nivel actual"
                      className="p-1 bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-muted)] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-1">
                {levels.map((lv, idx) => (
                  <button
                    key={lv.id}
                    type="button"
                    onClick={() => selectLevel(idx)}
                    className={`w-full px-2.5 py-1.5 rounded border flex items-center justify-between text-[11px] cursor-pointer ${
                      activeLevelIdx === idx
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                        : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    <span className="truncate">{lv.name}</span>
                    <span className="font-mono-num text-[10px] text-[var(--ui-muted)]">
                      {lv.gridCols}×{lv.gridRows}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--ui-border)] space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Catálogo 2D · 24 Géneros Listos
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {GAME2D_GENRE_CATALOG.map((kit) => (
                  <button
                    key={kit.id}
                    type="button"
                    onClick={() => {
                      patchP2(kit.build(p2), true);
                      setStatusMsg(`Plantilla 2D cargada: ${kit.name}`);
                    }}
                    title={kit.subtitle}
                    className={`px-2 py-1.5 rounded border text-left cursor-pointer ${
                      p2.mode === kit.mode
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                        : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    <div className="text-[11px] font-medium truncate">
                      {kit.name.split(" · ")[0]}
                    </div>
                    <div className="text-[9px] text-[var(--ui-muted)] truncate">
                      {kit.name.split(" · ")[1] || kit.mode}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--ui-border)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Capas del Mapa ({currentLevel.gridCols}×{currentLevel.gridRows})
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setLevelLayer("fg")}
                  className={`h-7 px-2 rounded border text-[10px] font-medium cursor-pointer ${
                    levelLayer === "fg"
                      ? "bg-[var(--ui-accent)] border-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  Sólidos & Entidades
                </button>
                <button
                  type="button"
                  onClick={() => setLevelLayer("decor")}
                  className={`h-7 px-2 rounded border text-[10px] font-medium cursor-pointer ${
                    levelLayer === "decor"
                      ? "bg-[var(--ui-accent)] border-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  Fondo Decorativo
                </button>
              </div>
              {levelLayer === "decor" ? (
                <div className="space-y-1">
                  {DECOR_BRUSHES.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setDecorBrush(b.id);
                        if (subTab === "play" || subTab === "lifecycle") setSubTab("level");
                      }}
                      className={`w-full px-2.5 py-1.5 rounded border flex items-center gap-2.5 text-[11px] cursor-pointer ${
                        decorBrush === b.id
                          ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                          : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-white/20 shrink-0"
                        style={{ backgroundColor: b.swatch }}
                      />
                      <span className="truncate">{b.label}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-1">
                  {TILE_BRUSHES.map((b) => (
                    <button
                      key={String(b.id)}
                      type="button"
                      onClick={() => {
                        setTileBrush(b.id);
                        if (subTab === "play" || subTab === "lifecycle") setSubTab("level");
                      }}
                      className={`w-full px-2.5 py-1.5 rounded border flex items-center gap-2.5 text-[11px] cursor-pointer ${
                        tileBrush === b.id
                          ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                          : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-sm border border-white/20 shrink-0"
                        style={{ backgroundColor: b.swatch }}
                      />
                      <span className="truncate">{b.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleGenerateProceduralLevel(101)}
                  className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                  Procedural
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateProceduralLevel()}
                  className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                  Mapa Aleatorio
                </button>
              </div>
              <button
                type="button"
                onClick={handleClearActiveLevel}
                className="w-full h-7 px-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-bg)] hover:bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Vaciar Mapa
              </button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenAiModal}
                  title="Cambiar motor Multi-IA"
                  className="h-8 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[9px] font-mono text-[var(--ui-accent)] cursor-pointer shrink-0"
                >
                  {AI_PROVIDER_META[aiSettings.provider].badge}
                </button>
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={handleAiGenerateLevel}
                  className="flex-1 h-8 px-2.5 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-accent)] hover:opacity-90 rounded text-[var(--ui-accent-ink)] disabled:opacity-40 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiBusy ? "Generando nivel..." : "Generar nivel con IA"}
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Stamps de Nivel (Estructuras)
              </span>
              <div className="space-y-1.5">
                {STAMP_2D_LIBRARY.map((stamp) => (
                  <button
                    key={stamp.id}
                    type="button"
                    onClick={() => {
                      const nextTiles = [...currentLevel.tiles];
                      const startCol = Math.max(
                        1,
                        Math.min(
                          currentLevel.gridCols - stamp.cols - 1,
                          (currentLevel.spawn?.col ?? 2) + 4
                        )
                      );
                      const startRow = Math.max(
                        0,
                        Math.min(
                          currentLevel.gridRows - stamp.rows,
                          currentLevel.gridRows - stamp.rows - 1
                        )
                      );
                      for (let r = 0; r < stamp.rows; r++) {
                        for (let c = 0; c < stamp.cols; c++) {
                          const tc = startCol + c;
                          const tr = startRow + r;
                          if (
                            tc >= 0 &&
                            tc < currentLevel.gridCols &&
                            tr >= 0 &&
                            tr < currentLevel.gridRows
                          ) {
                            nextTiles[tr * currentLevel.gridCols + tc] =
                              stamp.tiles[r * stamp.cols + c];
                          }
                        }
                      }
                      patchActiveLevel({ tiles: nextTiles }, true);
                      setStatusMsg(`Estructura "${stamp.name}" estampada cerca del inicio.`);
                    }}
                    className="w-full p-2 rounded bg-[var(--ui-bg)] hover:bg-[var(--ui-surface-2)] border border-[var(--ui-border)] hover:border-[var(--ui-accent)] text-left space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[11px] font-medium text-[var(--ui-ink)]">
                      <span className="truncate">{stamp.name}</span>
                      <span className="text-[9px] font-mono text-[var(--ui-muted)]">
                        {stamp.cols}×{stamp.rows}
                      </span>
                    </div>
                    <StampPreview cols={stamp.cols} rows={stamp.rows} tiles={stamp.tiles} width={220} height={42} />
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Campañas Completas Multi-Nivel
              </span>
              <div className="space-y-1.5">
                {CAMPAIGN_2D_PACKS.map((camp) => (
                  <button
                    key={camp.id}
                    type="button"
                    onClick={() => {
                      const first = camp.levels[0];
                      patchP2(
                        {
                          mode: camp.mode,
                          title: camp.title,
                          levels: camp.levels.map((lv) => ({ ...lv, tiles: [...lv.tiles] })),
                          activeLevelIdx: 0,
                          gridCols: first.gridCols,
                          gridRows: first.gridRows,
                          tiles: [...first.tiles],
                          spawn: { ...first.spawn },
                          parallaxTheme: first.parallaxTheme,
                          bgColor: first.bgColor,
                          solidColor: first.solidColor,
                          accentColor: first.accentColor,
                          rpgDialogues: [...camp.rpgDialogues],
                          lifecycle: { ...camp.lifecycle },
                        },
                        true
                      );
                      setStatusMsg(`Campaña "${camp.name}" cargada con ${camp.levels.length} niveles.`);
                    }}
                    className="w-full p-2 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-left space-y-0.5 cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-[var(--ui-ink)]">{camp.name}</div>
                    <div className="text-[10px] text-[var(--ui-muted)]">{camp.description}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </aside>

      <main className="min-w-0 min-h-0 flex flex-col items-center justify-center bg-[var(--ui-bg)] p-5 relative overflow-y-auto">
        {subTab === "sprites" && activeSprite && (
          <div className="flex flex-col items-center gap-4">
            <canvas
              ref={spriteCanvasRef}
              width={448}
              height={448}
              onPointerDown={(e) => {
                paintingRef.current = true;
                applyPixelAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (paintingRef.current) applyPixelAt(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                paintingRef.current = false;
              }}
              onPointerLeave={() => {
                paintingRef.current = false;
              }}
              className="border border-[var(--ui-border)] rounded bg-[#0B0C10] cursor-crosshair shadow-xl touch-none"
            />

            <div className="bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded-md px-3 py-2 flex items-center gap-2 max-w-full overflow-x-auto">
              <button
                type="button"
                onClick={() => setAnimPlaying((p) => !p)}
                className="p-1.5 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] hover:opacity-90 cursor-pointer shrink-0"
                title={animPlaying ? "Pausar animación" : "Reproducir animación"}
              >
                {animPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>

              {activeSprite.frames.map((fr, idx) => (
                <div
                  key={fr.id}
                  onClick={() => setFrameIdx(idx)}
                  className={`px-2.5 py-1 rounded border text-[11px] font-mono-num flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    safeFrameIdx === idx
                      ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                      : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                  }`}
                >
                  <span>F{idx + 1}</span>
                  {activeSprite.frames.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFrame(idx);
                      }}
                      className="text-[var(--ui-muted)] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={() => addOrDupFrame(false)}
                className="h-7 px-2 flex items-center gap-1 text-[11px] bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer shrink-0"
              >
                <Plus className="w-3 h-3" /> Fotograma
              </button>
              <button
                type="button"
                onClick={() => addOrDupFrame(true)}
                className="h-7 px-2 flex items-center gap-1 text-[11px] bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer shrink-0"
                title="Duplicar fotograma actual"
              >
                <Copy className="w-3 h-3" /> Duplicar
              </button>
              <button
                type="button"
                onClick={handleGenerateWalkFrame}
                className="h-7 px-2 flex items-center gap-1 text-[11px] bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-accent)] cursor-pointer shrink-0"
                title="Crear frame automático de paso para ciclo de caminar"
              >
                + Paso Anim
              </button>
              <button
                type="button"
                onClick={handleFlipSpriteH}
                className="h-7 px-2 flex items-center gap-1 text-[11px] bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer shrink-0"
                title="Voltear fotograma horizontalmente"
              >
                <FlipHorizontal2 className="w-3 h-3" /> Voltear H
              </button>
            </div>
          </div>
        )}

        {subTab === "level" && (
          <div className="flex flex-col items-center gap-3 w-full max-w-[880px]">
            <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ui-muted)]">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={currentLevel.name}
                  onChange={(e) => patchActiveLevel({ name: e.target.value })}
                  className="h-7 px-2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[12px] font-medium text-[var(--ui-ink)] w-40"
                />
                <select
                  value={currentLevel.gridCols}
                  onChange={(e) =>
                    resizeActiveLevel(Number(e.target.value), currentLevel.gridRows)
                  }
                  className="h-7 px-2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[11px] text-[var(--ui-ink)]"
                >
                  {[48, 96, 144, 192, 240].map((c) => (
                    <option key={c} value={c}>
                      {c} columnas ({c >= 144 ? "Largo" : "Estándar"})
                    </option>
                  ))}
                </select>
                <select
                  value={currentLevel.gridRows}
                  onChange={(e) =>
                    resizeActiveLevel(currentLevel.gridCols, Number(e.target.value))
                  }
                  className="h-7 px-2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[11px] text-[var(--ui-ink)]"
                >
                  {[14, 18, 22].map((r) => (
                    <option key={r} value={r}>
                      {r} filas
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded p-0.5">
                  <button
                    type="button"
                    onClick={() => setLevelLayer("fg")}
                    className={`h-6 px-2 rounded text-[10px] font-medium cursor-pointer ${
                      levelLayer === "fg"
                        ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                        : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    Capa 1: Sólidos
                  </button>
                  <button
                    type="button"
                    onClick={() => setLevelLayer("decor")}
                    className={`h-6 px-2 rounded text-[10px] font-medium cursor-pointer ${
                      levelLayer === "decor"
                        ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                        : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    Capa 0: Fondo
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShellPhase("playing");
                  setSubTab("play");
                }}
                className="h-7 px-3 flex items-center gap-1.5 text-[11px] font-medium bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] rounded cursor-pointer"
              >
                <Gamepad2 className="w-3.5 h-3.5" /> Probar este nivel
              </button>
            </div>

            <canvas
              ref={levelCanvasRef}
              width={840}
              height={490}
              onPointerDown={(e) => {
                paintingRef.current = true;
                applyTileAt(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (paintingRef.current) applyTileAt(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                paintingRef.current = false;
              }}
              onPointerLeave={() => {
                paintingRef.current = false;
              }}
              className="w-full h-auto border border-[var(--ui-border)] rounded bg-[#0B0C10] cursor-crosshair shadow-xl touch-none"
            />

            <div className="w-full space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-[var(--ui-muted)] font-mono-num">
                <span>
                  Minimapa interactivo · Ventana Col {safeScrollCol + 1}–{safeScrollCol + visibleCols} de {currentLevel.gridCols}
                </span>
                {maxScrollRow > 0 && (
                  <label className="flex items-center gap-2">
                    <span>Fila {safeScrollRow + 1}–{safeScrollRow + visibleRows}</span>
                    <input
                      type="range"
                      min={0}
                      max={maxScrollRow}
                      value={safeScrollRow}
                      onChange={(e) => setEditorScrollRow(Number(e.target.value))}
                      className="w-24 studio-slider"
                    />
                  </label>
                )}
              </div>
              <canvas
                ref={minimapCanvasRef}
                width={840}
                height={56}
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = (e.clientX - rect.left) / rect.width;
                  const targetCol = Math.max(
                    0,
                    Math.min(maxScrollCol, Math.round(ratio * currentLevel.gridCols - visibleCols / 2))
                  );
                  setEditorScrollCol(targetCol);
                }}
                className="w-full h-12 border border-[var(--ui-border)] rounded cursor-pointer"
              />
            </div>
          </div>
        )}

        {subTab === "lifecycle" && (
          <div className="w-full max-w-[780px] my-auto bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded-md p-5">
            <GameLifecyclePanel
              lifecycle={lifecycle}
              mediaMap={mediaMap}
              narraforge={project.forges?.narraforge}
              webtoon={project.webtoon}
              levelCount={levels.length}
              onChange={(nextLc) => patchP2({ lifecycle: nextLc }, true)}
              onTestSequence={(startAt) => {
                setSubTab("play");
                if (startAt === "credits") {
                  setShellPhase("credits");
                } else {
                  resetRunRef.current?.(0, false);
                  setShellPhase(lifecycle.startMenu.enabled ? "menu" : "playing");
                }
              }}
            />
          </div>
        )}

        {subTab === "play" && (
          <div className="flex flex-col items-center gap-3 w-full max-w-[880px]">
            <div className="w-full flex items-center justify-between bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded px-3.5 py-2 text-[12px]">
              <div className="flex items-center gap-3.5 font-mono-num">
                <span className="text-[var(--ui-ink)] font-sans font-medium truncate max-w-[170px]">
                  {p2.title} · Nvl {playLevelIdx + 1}/{levels.length}
                </span>
                <span className="text-[var(--ui-accent)]">HP: {gameStats.hp}</span>
                <span className="text-[#C8A464]">PTS: {gameStats.score}</span>
                {gameStats.totalKeys > 0 && (
                  <span className="text-[#FACC15]">
                    Llaves: {gameStats.keysCollected}/{gameStats.totalKeys}
                  </span>
                )}
                {p2.mode === "survivor" && (
                  <span className="text-[var(--ui-muted)]">
                    Oleada {gameStats.wave} · {gameStats.timerSec}/45s
                  </span>
                )}
                {p2.mode === "arcade" && (
                  <span className="text-[var(--ui-muted)]">
                    Bloques: {gameStats.bricksLeft}
                  </span>
                )}
                {p2.mode !== "survivor" && p2.mode !== "arcade" && (
                  <span className="text-[var(--ui-muted)]">
                    Orbes: {gameStats.collected}/{gameStats.total} · Hostiles: {gameStats.enemiesLeft}
                  </span>
                )}
                {gameStats.hint && (
                  <span className="text-[#C8A464] font-sans truncate max-w-[200px]">
                    {gameStats.hint}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTouch2D((v) => !v)}
                  className={`h-7 px-2 flex items-center gap-1 rounded border text-[11px] cursor-pointer ${
                    showTouch2D
                      ? "bg-[var(--ui-accent)] border-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                  }`}
                  title="Mostrar cruceta y botones táctiles para móvil/tablet"
                >
                  <Smartphone className="w-3 h-3" /> Táctil
                </button>
                {lifecycle.startMenu.enabled && (
                  <button
                    type="button"
                    onClick={() => setShellPhase("menu")}
                    className="h-7 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] text-[11px] cursor-pointer"
                  >
                    Menú
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSfxMuted((m) => !m)}
                  className="p-1.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                  title={sfxMuted ? "Activar audio" : "Silenciar audio"}
                >
                  {sfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShellPhase("playing");
                    resetRunRef.current?.(activeLevelIdx, false);
                  }}
                  className="h-7 px-2.5 flex items-center gap-1.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] hover:opacity-90 text-[11px] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reiniciar
                </button>
              </div>
            </div>

            <div className="relative w-full border border-[var(--ui-border)] rounded bg-[#0B0C10] shadow-xl overflow-hidden">
              <canvas
                ref={playCanvasRef}
                width={960}
                height={560}
                className="w-full h-auto block cursor-crosshair"
              />
              <GameShellOverlay
                phase={shellPhase}
                lifecycle={lifecycle}
                activeSlot={activeCutscene}
                mediaMap={mediaMap}
                webtoon={project.webtoon}
                controlsHint="WASD/Flechas Mover · Espacio Saltar · Shift Dash · J/Click Disparar · E Interacción · R Reiniciar"
                onStartFromMenu={() => {
                  resetRunRef.current?.(0, false);
                  const hasIntro = triggerCutscenes("inicio", "playing");
                  if (!hasIntro) setShellPhase("playing");
                }}
                onAdvanceCutscene={() => {
                  if (slotQueue.length > 0) {
                    setActiveCutscene(slotQueue[0]);
                    setSlotQueue(slotQueue.slice(1));
                  } else {
                    setActiveCutscene(null);
                    setShellPhase(afterCutsceneTarget);
                  }
                }}
                onOpenCredits={() => setShellPhase("credits")}
                onFinishCredits={() => {
                  resetRunRef.current?.(0, false);
                  setShellPhase(lifecycle.startMenu.enabled ? "menu" : "playing");
                }}
              />
              {showTouch2D && shellPhase === "playing" && (
                <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-between select-none">
                  <div className="pointer-events-auto grid grid-cols-3 gap-1.5 touch-none">
                    <div />
                    <button
                      type="button"
                      onPointerDown={() => emitTouchKey("KeyW", true)}
                      onPointerUp={() => emitTouchKey("KeyW", false)}
                      onPointerLeave={() => emitTouchKey("KeyW", false)}
                      onPointerCancel={() => emitTouchKey("KeyW", false)}
                      className="w-11 h-11 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] font-bold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      ↑
                    </button>
                    <div />
                    <button
                      type="button"
                      onPointerDown={() => emitTouchKey("KeyA", true)}
                      onPointerUp={() => emitTouchKey("KeyA", false)}
                      onPointerLeave={() => emitTouchKey("KeyA", false)}
                      onPointerCancel={() => emitTouchKey("KeyA", false)}
                      className="w-11 h-11 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] font-bold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => emitTouchKey("KeyS", true)}
                      onPointerUp={() => emitTouchKey("KeyS", false)}
                      onPointerLeave={() => emitTouchKey("KeyS", false)}
                      onPointerCancel={() => emitTouchKey("KeyS", false)}
                      className="w-11 h-11 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] font-bold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => emitTouchKey("KeyD", true)}
                      onPointerUp={() => emitTouchKey("KeyD", false)}
                      onPointerLeave={() => emitTouchKey("KeyD", false)}
                      onPointerCancel={() => emitTouchKey("KeyD", false)}
                      className="w-11 h-11 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] font-bold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      →
                    </button>
                  </div>
                  <div className="pointer-events-auto flex items-center gap-2 touch-none">
                    <button
                      type="button"
                      onPointerDown={() => emitTouchKey("KeyE", true)}
                      onPointerUp={() => emitTouchKey("KeyE", false)}
                      onPointerLeave={() => emitTouchKey("KeyE", false)}
                      onPointerCancel={() => emitTouchKey("KeyE", false)}
                      className="h-11 px-3 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] text-[11px] font-semibold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      Acción E
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => emitTouchKey("KeyJ", true)}
                      onPointerUp={() => emitTouchKey("KeyJ", false)}
                      onPointerLeave={() => emitTouchKey("KeyJ", false)}
                      onPointerCancel={() => emitTouchKey("KeyJ", false)}
                      className="h-11 px-3 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] text-[11px] font-semibold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      Atacar J
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => emitTouchKey("Space", true)}
                      onPointerUp={() => emitTouchKey("Space", false)}
                      onPointerLeave={() => emitTouchKey("Space", false)}
                      onPointerCancel={() => emitTouchKey("Space", false)}
                      className="h-11 px-3.5 rounded-md bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-[11px] font-bold touch-none"
                    >
                      Saltar
                    </button>
                  </div>
                </div>
              )}
            </div>

            <p className="text-[11px] text-[var(--ui-muted)] font-mono-num">
              {p2.mode === "arcade"
                ? "A / D Mover pala · Espacio / Click Lanzar bola · Shift Turbo · R Reiniciar"
                : p2.mode === "rpg"
                ? "WASD / Flechas Mover · E Hablar con NPC · Shift Dash · J / Click Disparar · R Reiniciar"
                : "WASD / Flechas Mover · Espacio Saltar (Plat) · Shift Dash · Click / J Disparar · R Reiniciar"}
            </p>
          </div>
        )}
      </main>

      {/* Right Inspector */}
      <aside className="border-l border-[var(--ui-border)] bg-[var(--ui-surface)] overflow-y-auto p-4 space-y-4">
        <div className="p-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] flex items-center gap-3">
          <canvas
            ref={previewCanvasRef}
            width={64}
            height={64}
            className="border border-[var(--ui-border)] rounded shrink-0"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <input
              type="text"
              value={activeSprite?.name || ""}
              onChange={(e) => {
                if (!activeSprite) return;
                patchP2({
                  sprites: p2.sprites.map((sp) =>
                    sp.id === activeSprite.id ? { ...sp, name: e.target.value } : sp
                  ),
                });
              }}
              className="w-full h-7 px-2 text-[12px] bg-[var(--ui-bg)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
            />
            <div className="flex items-center justify-between text-[10px] text-[var(--ui-muted)]">
              <span>FPS anim: {activeSprite?.fps ?? 6}</span>
              <input
                type="range"
                min={1}
                max={16}
                step={1}
                value={activeSprite?.fps ?? 6}
                onChange={(e) => {
                  if (!activeSprite) return;
                  patchP2({
                    sprites: p2.sprites.map((sp) =>
                      sp.id === activeSprite.id
                        ? { ...sp, fps: Number(e.target.value) }
                        : sp
                    ),
                  });
                }}
                className="w-24 studio-slider"
              />
            </div>
            {activeSprite && (
              <div className="pt-1 flex flex-wrap gap-1">
                {(
                  [
                    { key: "playerId", label: "Héroe" },
                    { key: "enemyId", label: "Enemigo" },
                    { key: "bossId", label: "Jefe" },
                    { key: "coinId", label: "Gema" },
                  ] as const
                ).map((role) => {
                  const isAssigned = p2.spriteRoles?.[role.key] === activeSprite.id;
                  return (
                    <button
                      key={role.key}
                      type="button"
                      onClick={() => {
                        patchP2(
                          {
                            spriteRoles: {
                              ...(p2.spriteRoles ?? {}),
                              [role.key]: activeSprite.id,
                            },
                          },
                          true
                        );
                        setStatusMsg(`"${activeSprite.name}" asignado como ${role.label}.`);
                      }}
                      className={`h-5 px-1.5 rounded text-[9px] font-medium border cursor-pointer ${
                        isAssigned
                          ? "bg-[var(--ui-accent)] border-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                          : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      {isAssigned ? `✓ ${role.label}` : role.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Game Physics & Combat */}
        <div className="space-y-2.5 pb-3 border-b border-[var(--ui-border)]">
          <div className="text-[11px] font-medium text-[var(--ui-muted)]">
            Motor y mecánicas del juego 2D
          </div>
          <input
            type="text"
            value={p2.title}
            onChange={(e) => patchP2({ title: e.target.value })}
            className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
          />
          <select
            value={p2.mode}
            onChange={(e) => patchP2({ mode: e.target.value as Pixel2DGameMode }, true)}
            className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
          >
            <option value="platformer">Plataformas laterales + scroll X/Y</option>
            <option value="metroidvania">Metroidvania (Exploración + Llaves + Jefe)</option>
            <option value="runner">Endless Runner (Avance continuo + Saltos)</option>
            <option value="topdown">Mazmorra Top-Down (4 direcciones)</option>
            <option value="beatemup">Beat 'em Up (Pelea callejera + Combos)</option>
            <option value="fighting">Lucha Arcade 2D (Duelo + Combos)</option>
            <option value="shooter">Shoot 'em Up espacial (Naves + Ráfaga)</option>
            <option value="bossrush">Boss Rush 2D (Jefes escalables)</option>
            <option value="towerdefense">Tower Defense 2D (Torretas [E] + Oleadas)</option>
            <option value="roguelike">Roguelike 2D (Mazmorra aleatoria + Botín)</option>
            <option value="rpg">RPG Táctico (Diálogos NPC + Llaves)</option>
            <option value="puzzle">Puzle Táctico (Interruptores + Rutas)</option>
            <option value="stealth">Sigilo 2D (Conos de visión + Alerta)</option>
            <option value="racing2d">Carreras 2D (Circuito + Derrape + Turbo)</option>
            <option value="sports2d">Deportes 2D (Fútbol + Balón físico)</option>
            <option value="farming">Granja / Simulación 2D (Cultivos [E])</option>
            <option value="survivor">Supervivencia Horda (Oleadas + Auto-fuego)</option>
            <option value="arcade">Arcade Rompebloques (Pala + Bola)</option>
            <option value="snake2d">Serpiente Arcade 2D (Crecimiento + Manzanas)</option>
            <option value="tetris2d">Bloques Tetris 2D (Rotación + Líneas)</option>
            <option value="pinball2d">Pinball Neón 2D (Bumpers + Flippers)</option>
            <option value="rhythm2d">Ritmo Musical DJ 2D (4 Carriles + Combo)</option>
            <option value="match3">Gemas Match-3 (Tablero + Cascada)</option>
            <option value="cards2d">Duelo de Cartas 2D (Turnos + Escudo + Rayo)</option>
          </select>

          {p2.mode === "rpg" && (
            <label className="block space-y-1 text-[10px] text-[var(--ui-muted)]">
              <span>Diálogos NPC (1 línea por entrada)</span>
              <textarea
                rows={3}
                value={(currentLevel.rpgDialogues ?? p2.rpgDialogues ?? []).join("\n")}
                onChange={(e) =>
                  patchActiveLevel({
                    rpgDialogues: e.target.value
                      .split("\n")
                      .map((l) => l.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="MAESTRO: Reúne las reliquias doradas..."
                className="w-full p-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] resize-none"
              />
            </label>
          )}

          <div className="space-y-1 text-[10px] text-[var(--ui-muted)]">
            <span>Escenario Parallax Multicapa</span>
            <select
              value={currentLevel.parallaxTheme || p2.parallaxTheme || "ciudad"}
              onChange={(e) => {
                const val = e.target.value as
                  | "obsidiana"
                  | "ciudad"
                  | "industrial"
                  | "espacio"
                  | "selva"
                  | "caldera";
                patchActiveLevel({ parallaxTheme: val }, true);
                patchP2({ parallaxTheme: val });
              }}
              className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
            >
              {PARALLAX_THEMES.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[10px] text-[var(--ui-muted)]">
            <label className="space-y-1">
              <span>Fondo</span>
              <input
                type="color"
                value={currentLevel.bgColor || p2.bgColor}
                onChange={(e) => patchActiveLevel({ bgColor: e.target.value })}
                className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <span>Bloques</span>
              <input
                type="color"
                value={currentLevel.solidColor || p2.solidColor}
                onChange={(e) => patchActiveLevel({ solidColor: e.target.value })}
                className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <span>Acento</span>
              <input
                type="color"
                value={currentLevel.accentColor || p2.accentColor}
                onChange={(e) => patchActiveLevel({ accentColor: e.target.value })}
                className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
              />
            </label>
          </div>

          <div className="space-y-1 text-[10px] text-[var(--ui-muted)]">
            <div className="flex justify-between">
              <span>Velocidad ({p2.moveSpeed} px/s)</span>
            </div>
            <input
              type="range"
              min={120}
              max={420}
              step={10}
              value={p2.moveSpeed}
              onChange={(e) => patchP2({ moveSpeed: Number(e.target.value) })}
              className="w-full studio-slider"
            />
          </div>

          {(p2.mode === "platformer" ||
            p2.mode === "metroidvania" ||
            p2.mode === "runner" ||
            p2.mode === "fighting" ||
            p2.mode === "bossrush") && (
            <div className="grid grid-cols-2 gap-2 text-[10px] text-[var(--ui-muted)]">
              <label className="space-y-1">
                <span>Gravedad ({p2.gravity})</span>
                <input
                  type="range"
                  min={600}
                  max={2200}
                  step={50}
                  value={p2.gravity}
                  onChange={(e) => patchP2({ gravity: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </label>
              <label className="space-y-1">
                <span>Salto ({p2.jumpForce})</span>
                <input
                  type="range"
                  min={320}
                  max={760}
                  step={10}
                  value={p2.jumpForce}
                  onChange={(e) => patchP2({ jumpForce: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </label>
            </div>
          )}

          <div className="space-y-1.5 pt-1 text-[11px] text-[var(--ui-ink)]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={p2.hasWeapon !== false}
                onChange={(e) => patchP2({ hasWeapon: e.target.checked })}
              />
              Disparo táctico (J / Click)
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={p2.doubleJump !== false}
                onChange={(e) => patchP2({ doubleJump: e.target.checked })}
              />
              Doble salto y Dash (Shift)
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={p2.musicEnabled !== false}
                onChange={(e) => patchP2({ musicEnabled: e.target.checked })}
              />
              Banda sonora procedural
            </label>
          </div>

          <div className="pt-2 space-y-1">
            <div className="text-[10px] text-[var(--ui-muted)]">
              Banco de Efectos SFX ({SFX_LIBRARY.length})
            </div>
            <div className="grid grid-cols-2 gap-1 max-h-36 overflow-y-auto pr-0.5">
              {SFX_LIBRARY.map((sfx) => (
                <button
                  key={sfx.id}
                  type="button"
                  onClick={() => gameAudio.playSfx(sfx.id)}
                  title={sfx.description}
                  className="h-6 px-1.5 rounded bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] text-[10px] text-[var(--ui-ink)] truncate text-left cursor-pointer"
                >
                  ▶ {sfx.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Visual Si -> Entonces Rules Builder */}
        <div className="space-y-2 pb-3 border-b border-[var(--ui-border)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--ui-muted)]">
              Reglas Visuales (Si → Entonces)
            </span>
            <button
              type="button"
              onClick={() => {
                const nextRule: GameRule2D = {
                  id: uid("rule"),
                  label: "Regla personalizada",
                  trigger: "collect_gems",
                  threshold: 3,
                  action: "bonus_score",
                  payload: "¡Objetivo cumplido!",
                };
                patchP2({ gameRules: [...(p2.gameRules ?? []), nextRule] }, true);
              }}
              className="h-6 px-2 rounded bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] text-[10px] text-[var(--ui-ink)] cursor-pointer"
            >
              + Regla
            </button>
          </div>
          {(p2.gameRules ?? []).length === 0 ? (
            <p className="text-[10px] text-[var(--ui-muted)]">
              Sin reglas activas. Añade una para abrir portales, dar escudo o mostrar diálogos al cumplir objetivos.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
              {(p2.gameRules ?? []).map((rule) => (
                <div
                  key={rule.id}
                  className="p-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] space-y-1.5 text-[10px]"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <input
                      type="text"
                      value={rule.label}
                      onChange={(e) =>
                        patchP2({
                          gameRules: (p2.gameRules ?? []).map((r) =>
                            r.id === rule.id ? { ...r, label: e.target.value } : r
                          ),
                        })
                      }
                      className="flex-1 h-6 px-1.5 bg-[var(--ui-bg)] border border-[var(--ui-border)] rounded text-[10px] text-[var(--ui-ink)]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        patchP2(
                          { gameRules: (p2.gameRules ?? []).filter((r) => r.id !== rule.id) },
                          true
                        )
                      }
                      className="text-[var(--ui-muted)] hover:text-red-500 cursor-pointer"
                      title="Eliminar regla"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="grid grid-cols-[1fr_46px] gap-1">
                    <select
                      value={rule.trigger}
                      onChange={(e) =>
                        patchP2({
                          gameRules: (p2.gameRules ?? []).map((r) =>
                            r.id === rule.id
                              ? { ...r, trigger: e.target.value as GameRule2DTrigger }
                              : r
                          ),
                        })
                      }
                      className="h-6 px-1 bg-[var(--ui-bg)] border border-[var(--ui-border)] rounded text-[10px] text-[var(--ui-ink)]"
                    >
                      <option value="collect_gems">Si gemas ≥</option>
                      <option value="defeat_enemies">Si enemigos ≥</option>
                      <option value="touch_key">Si llaves ≥</option>
                      <option value="reach_npc">Si NPCs/check ≥</option>
                      <option value="timer_sec">Si tiempo (s) ≥</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={rule.threshold}
                      onChange={(e) =>
                        patchP2({
                          gameRules: (p2.gameRules ?? []).map((r) =>
                            r.id === rule.id
                              ? { ...r, threshold: Math.max(1, Number(e.target.value) || 1) }
                              : r
                          ),
                        })
                      }
                      className="h-6 px-1 bg-[var(--ui-bg)] border border-[var(--ui-border)] rounded text-[10px] font-mono-num text-[var(--ui-ink)]"
                    />
                  </div>
                  <select
                    value={rule.action}
                    onChange={(e) =>
                      patchP2({
                        gameRules: (p2.gameRules ?? []).map((r) =>
                          r.id === rule.id
                            ? { ...r, action: e.target.value as GameRule2DAction }
                            : r
                        ),
                      })
                    }
                    className="w-full h-6 px-1 bg-[var(--ui-bg)] border border-[var(--ui-border)] rounded text-[10px] text-[var(--ui-ink)]"
                  >
                    <option value="open_goal">→ Desbloquear Portal (G)</option>
                    <option value="grant_shield">→ Otorgar Escudo Táctico</option>
                    <option value="bonus_score">→ Puntos Extra (+Bonus)</option>
                    <option value="show_dialogue">→ Mostrar Aviso / Diálogo</option>
                    <option value="win_game">→ Victoria Inmediata</option>
                  </select>
                  {(rule.action === "show_dialogue" || rule.action === "open_goal" || rule.action === "grant_shield") && (
                    <input
                      type="text"
                      value={rule.payload ?? ""}
                      placeholder="Mensaje en pantalla..."
                      onChange={(e) =>
                        patchP2({
                          gameRules: (p2.gameRules ?? []).map((r) =>
                            r.id === rule.id ? { ...r, payload: e.target.value } : r
                          ),
                        })
                      }
                      className="w-full h-6 px-1.5 bg-[var(--ui-bg)] border border-[var(--ui-border)] rounded text-[10px] text-[var(--ui-muted)]"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="text-[11px] font-medium text-[var(--ui-muted)]">
            Integración en PubliForge y Exportación
          </div>

          <button
            type="button"
            onClick={() => handleSendTo("graphic")}
            className="w-full h-8 px-3 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] rounded cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Enviar Sprite PNG a Gráfico
          </button>

          <button
            type="button"
            onClick={() => handleSendTo("webtoon")}
            className="w-full h-8 px-3 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Enviar Sprite PNG a Webtoon
          </button>

          <button
            type="button"
            onClick={handleExportSpriteSheet}
            className="w-full h-8 px-3 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar Sprite Sheet (.PNG)
          </button>

          <button
            type="button"
            onClick={handleExportHtml2D}
            className="w-full h-8 px-3 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
            Exportar Juego Completo (.HTML)
          </button>
        </div>

        {statusMsg && (
          <p className="text-[11px] text-[var(--ui-muted)] leading-relaxed">{statusMsg}</p>
        )}
      </aside>
    </div>
  );
}

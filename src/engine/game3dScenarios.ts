import * as THREE from "three";
import type { Game3DBiome, Game3DMode } from "../types/studio";
import { createThreeProceduralTexture, mulberry32 } from "./proceduralTextures";

export const ARCHITECTURAL_FLAT_MODES = new Set<Game3DMode>([
  "carrera",
  "drift",
  "deportes",
  "lucha",
  "boxeo",
  "tenis",
  "ritmo",
  "puzle",
  "sigilo",
  "metroidvania",
  "roguelike",
  "moba",
  "arcade",
  "snake3d",
  "pinball",
  "bowling",
  "ajedrez3d",
  "tactico",
  "runner",
  "aventura-grafica",
  "simulacion",
  "shootemup",
  "cocina",
  "minijuegos",
  "cartas",
  "gestion",
  "skate",
  "golf",
  "tren",
  "caballos",
  "tps",
  "looter-shooter",
  "roguelike-looter",
  "rts",
  "estrategia-4x",
  "couch-coop",
]);

export const ENCLOSED_NO_SCATTER_MODES = new Set<Game3DMode>([
  "puzle",
  "ritmo",
  "arcade",
  "snake3d",
  "pinball",
  "bowling",
  "boxeo",
  "tenis",
  "ajedrez3d",
  "tactico",
  "roguelike",
  "roguelike-looter",
  "shootemup",
  "runner",
  "aventura-grafica",
  "moba",
  "cocina",
  "minijuegos",
  "cartas",
  "rts",
  "estrategia-4x",
  "couch-coop",
]);

export const PERIMETER_SCATTER_MODES = new Set<Game3DMode>([
  "deportes",
  "lucha",
  "carrera",
  "drift",
  "rpg",
  "mmorpg",
  "accion-aventura",
  "simulacion",
  "metroidvania",
  "defensa",
  "fps",
  "tps",
  "looter-shooter",
  "survival-horror",
  "sigilo",
  "arena",
  "jefe",
  "hack-slash",
  "tanques",
  "mecha",
  "skate",
  "golf",
  "gestion",
  "zombis",
  "francotirador",
  "pesca",
  "tren",
  "caballos",
  "alpinismo",
  "paracaidas",
]);

export const VOXEL_TOWER_MODES = new Set<Game3DMode>([
  "fisica",
  "construccion",
  "arena",
  "fps",
  "tps",
  "looter-shooter",
  "supervivencia",
  "exploracion",
  "tanques",
  "mecha",
]);

export const NO_RING_COINS_MODES = new Set<Game3DMode>([
  "carrera",
  "drift",
  "deportes",
  "tenis",
  "boxeo",
  "pinball",
  "bowling",
  "ajedrez3d",
  "ritmo",
  "runner",
  "arcade",
  "snake3d",
  "tactico",
  "simulacion",
  "aventura-grafica",
  "shootemup",
  "moba",
  "roguelike",
  "roguelike-looter",
  "looter-shooter",
  "lucha",
  "tanques",
  "mecha",
  "naval",
  "submarino",
  "golf",
  "cocina",
  "cartas",
  "gestion",
  "pesca",
  "francotirador",
  "paracaidas",
  "alpinismo",
  "tren",
  "caballos",
  "rts",
  "estrategia-4x",
  "couch-coop",
]);

export function createGenreFloorTexture(
  mode: Game3DMode,
  biomeAccent: string,
  seed: number
): THREE.CanvasTexture | null {
  const texKindMap: Partial<Record<Game3DMode, "concrete" | "rock" | "sand" | "tech" | "brick" | "wood" | "ice">> = {
    exploracion: "rock",
    supervivencia: "rock",
    fisica: "sand",
    construccion: "rock",
    arena: "brick",
    jefe: "rock",
    vuelo: "rock",
    plataformas: "tech",
    parkour: "tech",
  };

  if (texKindMap[mode]) {
    const tex = createThreeProceduralTexture(texKindMap[mode]!, "#ffffff", seed);
    if (tex) tex.repeat.set(16, 16);
    return tex;
  }

  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const g = c.getContext("2d");
  if (!g) return null;

  const rnd = mulberry32(seed + 41);

  switch (mode) {
    case "deportes":
    case "golf": {
      g.fillStyle = mode === "golf" ? "#15803d" : "#166534";
      g.fillRect(0, 0, size, size);
      g.fillStyle = mode === "golf" ? "#22c55e" : "#15803d";
      for (let i = 0; i < 4; i++) {
        g.fillRect(0, i * 64, size, 32);
      }
      g.fillStyle = "rgba(255,255,255,0.06)";
      for (let i = 0; i < 900; i++) {
        g.fillRect(rnd() * size, rnd() * size, 1.5, 1.5);
      }
      break;
    }

    case "puzle": {
      g.fillStyle = "#e2e8f0";
      g.fillRect(0, 0, size, size);
      g.strokeStyle = "#94a3b8";
      g.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        const p = (i * size) / 4;
        g.beginPath();
        g.moveTo(p, 0);
        g.lineTo(p, size);
        g.stroke();
        g.beginPath();
        g.moveTo(0, p);
        g.lineTo(size, p);
        g.stroke();
      }
      g.strokeStyle = "#38bdf8";
      g.lineWidth = 2;
      g.strokeRect(32, 32, 192, 192);
      break;
    }

    case "cocina": {
      const sq = size / 4;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          g.fillStyle = (x + y) % 2 === 0 ? "#f8fafc" : "#1e293b";
          g.fillRect(x * sq, y * sq, sq, sq);
        }
      }
      g.strokeStyle = "rgba(239,68,68,0.2)";
      g.lineWidth = 2;
      g.strokeRect(2, 2, size - 4, size - 4);
      break;
    }

    case "minijuegos": {
      g.fillStyle = "#1e1b4b";
      g.fillRect(0, 0, size, size);
      const colors = ["#ec4899", "#38bdf8", "#facc15", "#22c55e"];
      const sq = size / 4;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          g.fillStyle = (x + y) % 2 === 0 ? "#312e81" : "#1e1b4b";
          g.fillRect(x * sq + 2, y * sq + 2, sq - 4, sq - 4);
          if ((x + y) % 3 === 0) {
            g.fillStyle = colors[(x + y + seed) % colors.length];
            g.globalAlpha = 0.28;
            g.fillRect(x * sq + 10, y * sq + 10, sq - 20, sq - 20);
            g.globalAlpha = 1;
          }
        }
      }
      break;
    }

    case "cartas": {
      g.fillStyle = "#0f0a1e";
      g.fillRect(0, 0, size, size);
      g.strokeStyle = "#a855f7";
      g.lineWidth = 2;
      g.strokeRect(12, 12, size - 24, size - 24);
      g.beginPath();
      g.arc(size / 2, size / 2, 72, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = "#facc15";
      g.beginPath();
      g.moveTo(size / 2, 24);
      g.lineTo(size - 24, size / 2);
      g.lineTo(size / 2, size - 24);
      g.lineTo(24, size / 2);
      g.closePath();
      g.stroke();
      break;
    }

    case "skate": {
      g.fillStyle = "#64748b";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
        g.fillRect(rnd() * size, rnd() * size, 2, 2);
      }
      g.strokeStyle = "#334155";
      g.lineWidth = 3;
      g.strokeRect(0, 0, size, size);
      g.strokeStyle = "#f97316";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(0, 24);
      g.lineTo(size, 24);
      g.stroke();
      break;
    }

    case "gestion": {
      g.fillStyle = "#334155";
      g.fillRect(0, 0, size, size);
      g.fillStyle = "#475569";
      g.fillRect(16, 16, size - 32, size - 32);
      g.strokeStyle = "#cbd5e1";
      g.lineWidth = 4;
      g.strokeRect(12, 12, size - 24, size - 24);
      g.fillStyle = "#15803d";
      g.fillRect(64, 64, 128, 128);
      break;
    }

    case "tanques":
    case "mecha": {
      g.fillStyle = mode === "tanques" ? "#3b352d" : "#1e293b";
      g.fillRect(0, 0, size, size);
      g.strokeStyle = mode === "tanques" ? "#57534e" : "#38bdf8";
      g.lineWidth = 2;
      for (let i = 0; i <= 4; i++) {
        g.strokeRect(i * 64, 0, 64, 256);
      }
      g.fillStyle = "rgba(250,204,21,0.18)";
      for (let i = 0; i < 8; i++) {
        g.fillRect(i * 32, 0, 14, 8);
      }
      break;
    }

    case "naval":
    case "pesca": {
      g.fillStyle = mode === "naval" ? "#b8a074" : "#9c8256";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 800; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
        g.fillRect(rnd() * size, rnd() * size, 3, 2);
      }
      break;
    }

    case "zombis": {
      g.fillStyle = "#18181b";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 1200; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.16)";
        g.fillRect(rnd() * size, rnd() * size, 2.5, 2.5);
      }
      g.fillStyle = "#facc15";
      g.fillRect(122, 16, 12, 80);
      g.fillRect(122, 148, 12, 80);
      break;
    }

    case "francotirador": {
      g.fillStyle = "#785d40";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 1000; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(255,240,210,0.07)" : "rgba(40,20,10,0.12)";
        g.fillRect(rnd() * size, rnd() * size, 2.5, 2.5);
      }
      break;
    }

    case "roguelike":
    case "metroidvania":
    case "hack-slash": {
      g.fillStyle = mode === "hack-slash" ? "#3b2f26" : "#27272a";
      g.fillRect(0, 0, size, size);
      const rows = 4;
      const cols = 4;
      const rh = size / rows;
      const rw = size / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (rw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const shade = Math.floor((rnd() - 0.5) * 18);
          g.fillStyle =
            mode === "hack-slash"
              ? `rgb(${78 + shade}, ${62 + shade}, ${48 + shade})`
              : `rgb(${54 + shade}, ${54 + shade}, ${62 + shade})`;
          g.fillRect(col * rw + off + 2, r * rh + 2, rw - 4, rh - 4);
        }
      }
      break;
    }

    case "tactico": {
      const sq = size / 4;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          const dark = (x + y) % 2 === 0;
          g.fillStyle = dark ? "#1e293b" : "#cbd5e1";
          g.fillRect(x * sq, y * sq, sq, sq);
          g.strokeStyle = "rgba(200,164,100,0.35)";
          g.lineWidth = 1.5;
          g.strokeRect(x * sq + 1, y * sq + 1, sq - 2, sq - 2);
        }
      }
      break;
    }

    case "arcade":
    case "ritmo":
    case "runner":
    case "shootemup": {
      g.fillStyle = "#060812";
      g.fillRect(0, 0, size, size);
      const cell = size / 4;
      g.strokeStyle =
        mode === "arcade"
          ? "#2563eb"
          : mode === "shootemup"
            ? "#ec4899"
            : "#06b6d4";
      g.lineWidth = 2;
      for (let i = 0; i <= 4; i++) {
        g.beginPath();
        g.moveTo(i * cell, 0);
        g.lineTo(i * cell, size);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i * cell);
        g.lineTo(size, i * cell);
        g.stroke();
      }
      g.fillStyle = biomeAccent || "#38bdf8";
      g.globalAlpha = 0.28;
      g.fillRect(cell * 1.35, cell * 1.35, cell * 0.3, cell * 0.3);
      g.globalAlpha = 1;
      break;
    }

    case "moba": {
      g.fillStyle = "#1e3a2f";
      g.fillRect(0, 0, size, size);
      g.strokeStyle = "rgba(148,163,184,0.32)";
      g.lineWidth = 16;
      g.beginPath();
      g.moveTo(0, size);
      g.lineTo(size, 0);
      g.stroke();
      g.fillStyle = "rgba(255,255,255,0.05)";
      for (let i = 0; i < 600; i++) {
        g.fillRect(rnd() * size, rnd() * size, 2, 2);
      }
      break;
    }

    case "fps":
    case "sigilo":
    case "defensa":
    case "estrategia": {
      g.fillStyle = "#222733";
      g.fillRect(0, 0, size, size);
      g.strokeStyle = "#333b4d";
      g.lineWidth = 3;
      g.strokeRect(4, 4, size - 8, size - 8);
      g.strokeRect(size / 2, 0, 1, size);
      g.strokeRect(0, size / 2, size, 1);
      g.fillStyle = "rgba(250, 204, 21, 0.25)";
      for (let i = 0; i < 4; i++) {
        g.fillRect(i * 64 + 8, 8, 16, 4);
      }
      break;
    }

    case "simulacion":
    case "rpg": {
      g.fillStyle = mode === "simulacion" ? "#3f6212" : "#4d5e3b";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)";
        g.fillRect(rnd() * size, rnd() * size, 2.5, 2.5);
      }
      g.strokeStyle = "rgba(161, 98, 7, 0.25)";
      g.lineWidth = 6;
      g.strokeRect(0, size * 0.45, size, 14);
      break;
    }

    case "aventura-grafica": {
      const sq = size / 4;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          g.fillStyle = (x + y) % 2 === 0 ? "#1f2430" : "#3a322b";
          g.fillRect(x * sq, y * sq, sq, sq);
        }
      }
      break;
    }

    case "carrera": {
      g.fillStyle = "#1b1f27";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 1600; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)";
        g.fillRect(rnd() * size, rnd() * size, 2, 2);
      }
      break;
    }

    case "horror": {
      g.fillStyle = "#111015";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rnd() > 0.6 ? "rgba(60,40,45,0.22)" : "rgba(0,0,0,0.28)";
        g.fillRect(rnd() * size, rnd() * size, 3, 3);
      }
      break;
    }

    case "snake3d":
    case "pinball": {
      g.fillStyle = mode === "pinball" ? "#170b2b" : "#07131d";
      g.fillRect(0, 0, size, size);
      const cell = size / 4;
      g.strokeStyle = mode === "pinball" ? "#ec4899" : "#10b981";
      g.lineWidth = 2;
      for (let i = 0; i <= 4; i++) {
        g.beginPath();
        g.moveTo(i * cell, 0);
        g.lineTo(i * cell, size);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i * cell);
        g.lineTo(size, i * cell);
        g.stroke();
      }
      g.fillStyle = "rgba(56,189,248,0.12)";
      g.fillRect(cell, cell, cell, cell);
      break;
    }

    case "bowling": {
      g.fillStyle = "#d99b52";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i % 2 === 0 ? "#c8863d" : "#e3a85f";
        g.fillRect(i * (size / 16), 0, size / 16 - 1, size);
      }
      g.strokeStyle = "rgba(92,50,18,0.22)";
      g.lineWidth = 2;
      g.strokeRect(1, 0, size - 2, size);
      break;
    }

    case "drift": {
      g.fillStyle = "#14171f";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.14)";
        g.fillRect(rnd() * size, rnd() * size, 2, 2);
      }
      g.fillStyle = "rgba(244,63,94,0.22)";
      g.fillRect(0, 0, 12, size);
      g.fillStyle = "rgba(255,255,255,0.22)";
      g.fillRect(0, 0, 12, 32);
      break;
    }

    case "boxeo": {
      g.fillStyle = "#1d3557";
      g.fillRect(0, 0, size, size);
      g.strokeStyle = "#e63946";
      g.lineWidth = 6;
      g.strokeRect(8, 8, size - 16, size - 16);
      g.strokeStyle = "rgba(255,255,255,0.25)";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(size / 2, size / 2, 54, 0, Math.PI * 2);
      g.stroke();
      break;
    }

    case "tenis": {
      g.fillStyle = "#1d4ed8";
      g.fillRect(0, 0, size, size);
      g.strokeStyle = "#f8fafc";
      g.lineWidth = 4;
      g.strokeRect(6, 6, size - 12, size - 12);
      g.beginPath();
      g.moveTo(size / 2, 0);
      g.lineTo(size / 2, size);
      g.stroke();
      break;
    }

    case "paracaidas": {
      g.fillStyle = "#1e3a2f";
      g.fillRect(0, 0, size, size);
      g.fillStyle = "#335c45";
      g.fillRect(0, 0, size / 2, size / 2);
      g.fillRect(size / 2, size / 2, size / 2, size / 2);
      break;
    }

    case "submarino": {
      g.fillStyle = "#082f49";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 800; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(56,189,248,0.12)" : "rgba(4,24,42,0.25)";
        g.fillRect(rnd() * size, rnd() * size, 3, 2);
      }
      break;
    }

    case "alpinismo": {
      g.fillStyle = "#334155";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(226,232,240,0.14)" : "rgba(15,23,42,0.2)";
        g.fillRect(rnd() * size, rnd() * size, 3, 3);
      }
      break;
    }

    case "tren": {
      g.fillStyle = "#3f3832";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 1100; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(180,160,140,0.14)" : "rgba(25,20,18,0.2)";
        g.fillRect(rnd() * size, rnd() * size, 2.5, 2.5);
      }
      break;
    }

    case "caballos": {
      g.fillStyle = "#166534";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(134,239,172,0.09)" : "rgba(20,83,45,0.18)";
        g.fillRect(rnd() * size, rnd() * size, 2.5, 2.5);
      }
      break;
    }

    case "ajedrez3d": {
      const sq = size / 2;
      g.fillStyle = "#f1f5f9";
      g.fillRect(0, 0, sq, sq);
      g.fillRect(sq, sq, sq, sq);
      g.fillStyle = "#1e293b";
      g.fillRect(sq, 0, sq, sq);
      g.fillRect(0, sq, sq, sq);
      break;
    }

    case "tps":
    case "looter-shooter":
    case "rts": {
      g.fillStyle = mode === "rts" ? "#1c2530" : mode === "looter-shooter" ? "#292320" : "#1f2937";
      g.fillRect(0, 0, size, size);
      g.strokeStyle = mode === "rts" ? "#38bdf8" : mode === "looter-shooter" ? "#f59e0b" : "#475569";
      g.lineWidth = 2;
      g.strokeRect(4, 4, size - 8, size - 8);
      g.fillStyle = "rgba(255,255,255,0.05)";
      g.fillRect(32, 32, size - 64, size - 64);
      break;
    }

    case "roguelike-looter":
    case "accion-aventura":
    case "mmorpg":
    case "estrategia-4x": {
      g.fillStyle = mode === "estrategia-4x" ? "#172554" : mode === "mmorpg" ? "#312e2b" : mode === "accion-aventura" ? "#3f3828" : "#27272a";
      g.fillRect(0, 0, size, size);
      g.strokeStyle = mode === "estrategia-4x" ? "#60a5fa" : mode === "mmorpg" ? "#d97706" : "#52525b";
      g.lineWidth = 3;
      const cell = size / 4;
      for (let i = 0; i <= 4; i++) {
        g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, size); g.stroke();
        g.beginPath(); g.moveTo(0, i * cell); g.lineTo(size, i * cell); g.stroke();
      }
      break;
    }

    case "survival-horror": {
      g.fillStyle = "#0e0d12";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 800; i++) {
        g.fillStyle = rnd() > 0.7 ? "rgba(120,24,36,0.22)" : "rgba(0,0,0,0.32)";
        g.fillRect(rnd() * size, rnd() * size, 3, 3);
      }
      break;
    }

    case "couch-coop": {
      g.fillStyle = "#1e1b4b";
      g.fillRect(0, 0, size, size);
      g.strokeStyle = "#22d3ee";
      g.lineWidth = 3;
      g.strokeRect(4, 4, size - 8, size - 8);
      g.strokeStyle = "#f472b6";
      g.strokeRect(20, 20, size - 40, size - 40);
      break;
    }

    default: {
      const tex = createThreeProceduralTexture("concrete", "#ffffff", seed);
      if (tex) tex.repeat.set(14, 14);
      return tex;
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.repeat.set(
    mode === "tactico" ? 4 : mode === "deportes" || mode === "golf" ? 6 : 12,
    mode === "tactico" ? 4 : mode === "deportes" || mode === "golf" ? 6 : 12
  );
  tex.needsUpdate = true;
  return tex;
}

export interface SceneryBuildContext {
  scene: THREE.Scene;
  mode: Game3DMode;
  biome: Game3DBiome;
  seed: number;
  stage?: number;
  isSoftwareGl: boolean;
  terrainY: (x: number, z: number) => number;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  addModeMesh: (obj: THREE.Object3D) => void;
  addColliderBox: (minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number) => void;
}

export interface SceneryDynamicRefs {
  eqBars: THREE.Mesh[];
  scrollingRibs: THREE.Mesh[];
  stormCylinder: THREE.Mesh | null;
  sweeperBeams: THREE.Object3D[];
}

export function buildGenreScenery(ctx: SceneryBuildContext): SceneryDynamicRefs {
  const { scene, mode, seed, stage = 1, isSoftwareGl, terrainY, trackGeo, trackMat, addModeMesh, addColliderBox } = ctx;
  const rnd = mulberry32(seed + stage * 137 + 199);
  const refs: SceneryDynamicRefs = {
    eqBars: [],
    scrollingRibs: [],
    stormCylinder: null,
    sweeperBeams: [],
  };

  const addBox = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    solid = false,
    rotY = 0
  ) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.castShadow = !isSoftwareGl;
    m.receiveShadow = true;
    scene.add(m);
    addModeMesh(m);
    if (solid) {
      addColliderBox(x - w * 0.5, x + w * 0.5, y - h * 0.5, y + h * 0.5, z - d * 0.5, z + d * 0.5);
    }
    return m;
  };

  if (mode === "plataformas") {
    const capPalette = [0x22c55e, 0x38bdf8, 0xf59e0b, 0xa855f7];
    const capHex = capPalette[Math.floor(rnd() * capPalette.length)];
    const islandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.3 }));
    const grassCapMat = trackMat(new THREE.MeshStandardMaterial({ color: capHex, roughness: 0.65 }));
    const flip = rnd() > 0.5 ? 1 : -1;
    const spots: [number, number, number, number][] = [
      [-6 * flip + (rnd() - 0.5) * 2.5, 1.8, 10, 4.4],
      [6 * flip + (rnd() - 0.5) * 2.5, 3.0, 4, 4.4],
      [-5 * flip + (rnd() - 0.5) * 2.5, 4.4, -3, 4.2],
      [5 * flip + (rnd() - 0.5) * 2.5, 5.8, -10, 4.2],
      [0, 6.8, -17, 5.2],
    ];
    for (const [px, ph, pz, pw] of spots) {
      const py = terrainY(px, pz) + ph;
      addBox(px, py - 0.35, pz, pw, 0.7, pw, islandMat, true);
      addBox(px, py + 0.05, pz, pw + 0.15, 0.16, pw + 0.15, grassCapMat, false);
    }
  } else if (mode === "fps") {
    const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.4 }));
    const cargoColors = [0x1d4ed8, 0xc2410c, 0x15803d, 0x7c3aed];
    const cargoA = trackMat(new THREE.MeshStandardMaterial({ color: cargoColors[Math.floor(rnd() * cargoColors.length)], roughness: 0.6 }));
    const cargoB = trackMat(new THREE.MeshStandardMaterial({ color: cargoColors[Math.floor(rnd() * cargoColors.length)], roughness: 0.6 }));
    const padY = terrainY(0, 0);
    const hPad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(5.5, 5.8, 0.14, 24)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }))
    );
    hPad.position.set(0, padY + 0.08, 0);
    scene.add(hPad);
    addModeMesh(hPad);
    addBox(0, padY + 0.17, 0, 0.6, 0.05, 4.2, trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 })));
    const rotBase = (rnd() - 0.5) * 0.8;
    const xFlip = rnd() > 0.5 ? 1 : -1;
    addBox(-11 * xFlip, terrainY(-11 * xFlip, 5) + 1.3, 5, 2.6, 2.6, 6.2, cargoA, true, 0.15 + rotBase);
    addBox(11 * xFlip, terrainY(11 * xFlip, -3) + 1.3, -3, 2.6, 2.6, 6.2, cargoB, true, -0.2 - rotBase);
    addBox(-11 * xFlip, terrainY(-11 * xFlip, 5) + 3.9, 5, 2.5, 2.6, 6.0, steelMat, true, 0.15 + rotBase);
    addBox((rnd() - 0.5) * 6, terrainY(0, -14) + 1.1, -14, 8, 2.2, 1.2, steelMat, true, (rnd() - 0.5) * 0.4);
    addBox((rnd() - 0.5) * 14, terrainY(0, 8) + 0.9, 8, 4.2, 1.8, 1.1, steelMat, true, rnd() * 0.6);
  } else if (mode === "arena") {
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 }));
    const fireMat = trackMat(new THREE.MeshBasicMaterial({ color: rnd() > 0.5 ? 0xf97316 : 0x38bdf8 }));
    const pillarCount = 10 + Math.floor(rnd() * 5);
    const radius = 24 + rnd() * 4;
    for (let i = 0; i < pillarCount; i++) {
      const a = (i / pillarCount) * Math.PI * 2 + rnd() * 0.1;
      const ax = Math.cos(a) * radius;
      const az = Math.sin(a) * radius;
      const ay = terrainY(ax, az);
      addBox(ax, ay + 2.4, az, 4.2, 4.8, 1.5, stoneMat, true, -a + Math.PI / 2);
      if (i % 2 === 0) {
        const brazier = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 0.9, 8)), fireMat);
        brazier.position.set(ax * 0.86, ay + 1.8, az * 0.86);
        scene.add(brazier);
        addModeMesh(brazier);
      }
    }
  } else if (mode === "fisica") {
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8a464, metalness: 0.7, roughness: 0.3 }));
    const py = terrainY(0, 22);
    addBox(0, py + 0.6, 22, 6, 1.2, 4, woodMat, false);
    addBox(-2.2, py + 1.6, 20.4, 0.35, 1.2, 0.35, goldMat, false);
    addBox(2.2, py + 1.6, 20.4, 0.35, 1.2, 0.35, goldMat, false);
  } else if (mode === "carrera") {
    const gantryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.25 }));
    const bannerMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    const standMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }));
    const gy = terrainY(0, 22);
    addBox(-5.2, gy + 2.6, 22, 0.55, 5.2, 0.55, gantryMat);
    addBox(5.2, gy + 2.6, 22, 0.55, 5.2, 0.55, gantryMat);
    addBox(0, gy + 5.1, 22, 11.2, 0.9, 0.8, bannerMat);
    for (let t = 0; t < 3; t++) {
      addBox(-34 - t * 1.4, t * 0.9 + 0.45, 0, 1.4, 0.9, 26, standMat);
      addBox(34 + t * 1.4, t * 0.9 + 0.45, 0, 1.4, 0.9, 26, standMat);
    }
  } else if (mode === "exploracion") {
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.82 }));
    const glowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 }));
    const cy = terrainY(0, 0);
    const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 5.0, 0.35, 16)), stoneMat);
    dial.position.set(0, cy + 0.18, 0);
    scene.add(dial);
    addModeMesh(dial);
    const monCount = 4 + Math.floor(rnd() * 3);
    const angOffset = rnd() * Math.PI;
    for (let i = 0; i < monCount; i++) {
      const a = (i / monCount) * Math.PI * 2 + angOffset;
      const rad = 13 + rnd() * 5;
      const mx = Math.cos(a) * rad;
      const mz = Math.sin(a) * rad;
      const my = terrainY(mx, mz);
      addBox(mx, my + 2.5, mz, 1.4, 5, 1.4, stoneMat, true);
      addBox(mx, my + 5.2, mz, 1.6, 0.4, 1.6, glowMat);
    }
  } else if (mode === "defensa") {
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.3 }));
    const shieldMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 }));
    const segs = 4 + Math.floor(rnd() * 3);
    const offset = rnd() * Math.PI * 0.5;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2 + offset;
      const wx = Math.cos(a) * 9.5;
      const wz = Math.sin(a) * 9.5;
      const wy = terrainY(wx, wz);
      addBox(wx, wy + 1.0, wz, 5.6, 2.0, 0.9, wallMat, true, -a + Math.PI / 2);
      addBox(wx, wy + 2.3, wz, 5.4, 0.8, 0.2, shieldMat, false, -a + Math.PI / 2);
    }
  } else if (mode === "sigilo") {
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.6, roughness: 0.35 }));
    const laserMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const flip = rnd() > 0.5 ? 1 : -1;
    const variant = Math.floor(rnd() * 3);
    if (variant === 0) {
      addBox(-8 * flip, terrainY(-8 * flip, 6) + 1.7, 6, 8, 3.4, 1.0, wallMat, true);
      addBox(8 * flip, terrainY(8 * flip, -2) + 1.7, -2, 8, 3.4, 1.0, wallMat, true);
      addBox(-6 * flip, terrainY(-6 * flip, -12) + 1.7, -12, 10, 3.4, 1.0, wallMat, true);
      addBox(10 * flip, terrainY(10 * flip, -14) + 1.7, -14, 1.0, 3.4, 10, wallMat, true);
    } else if (variant === 1) {
      addBox(0, terrainY(0, 8) + 1.7, 8, 12, 3.4, 1.0, wallMat, true);
      addBox(-9, terrainY(-9, -6) + 1.7, -6, 1.0, 3.4, 14, wallMat, true);
      addBox(9, terrainY(9, -6) + 1.7, -6, 1.0, 3.4, 14, wallMat, true);
      addBox(0, terrainY(0, -14) + 1.7, -14, 8, 3.4, 1.0, wallMat, true);
    } else {
      addBox(-7, terrainY(-7, 4) + 1.7, 4, 6, 3.4, 1.0, wallMat, true, 0.35);
      addBox(7, terrainY(7, 4) + 1.7, 4, 6, 3.4, 1.0, wallMat, true, -0.35);
      addBox(0, terrainY(0, -5) + 1.7, -5, 9, 3.4, 1.0, wallMat, true);
      addBox(-8, terrainY(-8, -14) + 1.7, -14, 7, 3.4, 1.0, wallMat, true);
    }
    addBox(0, terrainY(0, -16) + 3.6, -16, 12, 0.25, 0.25, laserMat);
  } else if (mode === "supervivencia") {
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x654321, roughness: 0.9 }));
    const sandbagMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa89060, roughness: 0.95 }));
    const segs = 5 + Math.floor(rnd() * 3);
    const offset = rnd() * Math.PI;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2 + offset;
      const sx = Math.cos(a) * 11.5;
      const sz = Math.sin(a) * 11.5;
      addBox(sx, terrainY(sx, sz) + 0.55, sz, 4.2, 1.1, 1.1, sandbagMat, true, -a + Math.PI / 2);
    }
    const tx = rnd() > 0.5 ? -13 : 13;
    addBox(tx, terrainY(tx, -12) + 2.5, -12, 3.5, 5, 3.5, woodMat, true);
  } else if (mode === "horror") {
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.92 }));
    const lanternMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    for (let i = 0; i < 18; i++) {
      const tx = (rnd() - 0.5) * 44;
      const tz = (rnd() - 0.5) * 44;
      if (Math.hypot(tx, tz - 20) < 6) continue;
      const ty = terrainY(tx, tz);
      const stone = addBox(tx, ty + 0.85, tz, 0.9, 1.7, 0.35, stoneMat, true, (rnd() - 0.5) * 0.5);
      stone.rotation.z = (rnd() - 0.5) * 0.25;
      if (i % 4 === 0) {
        addBox(tx + 0.6, ty + 1.2, tz, 0.16, 2.4, 0.16, stoneMat);
        addBox(tx + 0.6, ty + 2.4, tz, 0.36, 0.36, 0.36, lanternMat);
      }
    }
    addBox(-4, terrainY(-4, -22) + 3, -22, 1.4, 6, 1.4, stoneMat, true);
    addBox(4, terrainY(4, -22) + 3, -22, 1.4, 6, 1.4, stoneMat, true);
    addBox(0, terrainY(0, -22) + 6.3, -22, 10, 1.2, 1.6, stoneMat);
  } else if (mode === "jefe") {
    const obsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.55, roughness: 0.4 }));
    const emberMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const count = 6 + Math.floor(rnd() * 4);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const ox = Math.cos(a) * 18;
      const oz = Math.sin(a) * 18;
      const oy = terrainY(ox, oz);
      addBox(ox, oy + 3.2, oz, 1.8, 6.4, 1.8, obsMat, true);
      addBox(ox, oy + 6.6, oz, 1.2, 0.6, 1.2, emberMat);
    }
  } else if (mode === "rpg") {
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 }));
    const roofColors = [0x991b1b, 0x1e40af, 0x065f46, 0x92400e];
    const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: roofColors[Math.floor(rnd() * roofColors.length)], roughness: 0.7 }));
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.75 }));
    const waterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.3 }));
    const fy = terrainY(0, 4);
    const fBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.8, 3.1, 0.7, 16)), stoneMat);
    fBase.position.set(0, fy + 0.35, 4);
    const fWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.4, 2.4, 0.5, 16)), waterMat);
    fWater.position.set(0, fy + 0.55, 4);
    scene.add(fBase, fWater);
    addModeMesh(fBase);
    addModeMesh(fWater);
    const cottages: [number, number][] = rnd() > 0.5
      ? [[-13, 8], [13, 8], [-14, -6], [14, -12]]
      : [[-15, 4], [14, 10], [13, -8], [-12, -14]];
    for (const [cx, cz] of cottages) {
      const cy = terrainY(cx, cz);
      addBox(cx, cy + 1.6, cz, 5.2, 3.2, 4.4, wallMat, true);
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.2, 2.4, 4)), roofMat);
      roof.position.set(cx, cy + 4.3, cz);
      roof.rotation.y = Math.PI * 0.25;
      scene.add(roof);
      addModeMesh(roof);
    }
  } else if (mode === "lucha") {
    const ropeMat = trackMat(new THREE.MeshBasicMaterial({ color: rnd() > 0.5 ? 0xef4444 : 0x38bdf8 }));
    const toriiMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 }));
    const ry = terrainY(0, 0);
    addBox(0, ry + 1.1, -11.5, 23, 0.1, 0.1, ropeMat);
    addBox(0, ry + 1.8, -11.5, 23, 0.1, 0.1, ropeMat);
    addBox(0, ry + 1.1, 11.5, 23, 0.1, 0.1, ropeMat);
    addBox(0, ry + 1.8, 11.5, 23, 0.1, 0.1, ropeMat);
    addBox(-11.5, ry + 1.1, 0, 0.1, 0.1, 23, ropeMat);
    addBox(11.5, ry + 1.1, 0, 0.1, 0.1, 23, ropeMat);
    addBox(-6, ry + 3.4, -14, 0.8, 6.8, 0.8, toriiMat);
    addBox(6, ry + 3.4, -14, 0.8, 6.8, 0.8, toriiMat);
    addBox(0, ry + 6.5, -14, 15.5, 0.7, 1.1, toriiMat);
  } else if (mode === "deportes") {
    const standMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }));
    const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 }));
    const lampMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    const py = terrainY(0, 0);
    for (let t = 0; t < 3; t++) {
      addBox(-21 - t * 1.8, py + t * 1.1 + 0.55, 0, 1.8, 1.1, 50, standMat, t === 0);
      addBox(21 + t * 1.8, py + t * 1.1 + 0.55, 0, 1.8, 1.1, 50, standMat, t === 0);
    }
    [[-19, -26], [19, -26], [-19, 26], [19, 26]].forEach(([fx, fz]) => {
      addBox(fx, py + 6.5, fz, 0.65, 13, 0.65, poleMat);
      addBox(fx, py + 13.2, fz, 2.8, 1.2, 0.6, lampMat);
    });
  } else if (mode === "puzle") {
    const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 }));
    const glassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.32, roughness: 0.1 }));
    const py = terrainY(0, 0);
    addBox(-22, py + 3.5, 0, 1.2, 7, 52, whiteMat, true);
    addBox(22, py + 3.5, 0, 1.2, 7, 52, whiteMat, true);
    addBox(0, py + 3.5, -28, 45, 7, 1.2, whiteMat, true);
    addBox(-21.2, py + 4.5, -6, 0.25, 2.5, 12, glassMat);
    addBox(21.2, py + 4.5, -6, 0.25, 2.5, 12, glassMat);
    if (rnd() > 0.4) {
      addBox(-5, py + 1.5, -2, 0.8, 3, 4.5, glassMat, true);
      addBox(5, py + 1.5, -2, 0.8, 3, 4.5, glassMat, true);
    }
  } else if (mode === "ritmo") {
    const trussMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 }));
    const ry = terrainY(0, 0);
    addBox(-8.5, ry + 5, -24, 0.6, 10, 0.6, trussMat);
    addBox(8.5, ry + 5, -24, 0.6, 10, 0.6, trussMat);
    addBox(0, ry + 9.8, -24, 18, 0.7, 0.7, trussMat);
    const barCols = [0xf43f5e, 0x38bdf8, 0xfacc15, 0x22c55e, 0xa855f7];
    for (let i = 0; i < 10; i++) {
      const bx = -7.2 + i * 1.6;
      const bar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.1, 4.5, 1.1)),
        trackMat(new THREE.MeshStandardMaterial({
          color: barCols[i % barCols.length],
          emissive: barCols[i % barCols.length],
          emissiveIntensity: 0.8,
        }))
      );
      bar.position.set(bx, ry + 2.5, -29);
      scene.add(bar);
      addModeMesh(bar);
      refs.eqBars.push(bar);
    }
  } else if (mode === "roguelike") {
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 }));
    const torchMat = trackMat(new THREE.MeshBasicMaterial({ color: rnd() > 0.5 ? 0xfb923c : 0x38bdf8 }));
    const ry = terrainY(0, 0);
    addBox(-24, ry + 2.6, 0, 1.5, 5.2, 50, stoneMat, true);
    addBox(24, ry + 2.6, 0, 1.5, 5.2, 50, stoneMat, true);
    addBox(0, ry + 2.6, -26, 50, 5.2, 1.5, stoneMat, true);
    addBox(0, ry + 2.6, 26, 50, 5.2, 1.5, stoneMat, true);
    const layout = Math.floor(rnd() * 4);
    if (layout === 0) {
      addBox(-13, ry + 2.4, 4, 16, 4.8, 1.4, stoneMat, true);
      addBox(13, ry + 2.4, 4, 16, 4.8, 1.4, stoneMat, true);
      addBox(-13, ry + 2.4, -12, 16, 4.8, 1.4, stoneMat, true);
      addBox(13, ry + 2.4, -12, 16, 4.8, 1.4, stoneMat, true);
    } else if (layout === 1) {
      for (const px of [-9, 9]) {
        for (const pz of [-12, 0, 10]) {
          addBox(px, ry + 2.6, pz, 2.4, 5.2, 2.4, stoneMat, true);
        }
      }
      addBox(0, ry + 2.4, -5, 7, 4.8, 1.4, stoneMat, true);
    } else if (layout === 2) {
      addBox(-8, ry + 2.4, -4, 1.4, 4.8, 24, stoneMat, true);
      addBox(8, ry + 2.4, -4, 1.4, 4.8, 24, stoneMat, true);
      addBox(-16, ry + 2.4, 2, 7, 4.8, 1.4, stoneMat, true);
      addBox(16, ry + 2.4, -10, 7, 4.8, 1.4, stoneMat, true);
    } else {
      addBox(-10, ry + 2.4, 6, 12, 4.8, 1.4, stoneMat, true, 0.35);
      addBox(10, ry + 2.4, -2, 12, 4.8, 1.4, stoneMat, true, -0.35);
      addBox(-10, ry + 2.4, -14, 12, 4.8, 1.4, stoneMat, true, -0.25);
      addBox(10, ry + 2.4, -14, 12, 4.8, 1.4, stoneMat, true, 0.25);
    }
    [[-4, 14], [4, 14], [-4, -4], [4, -4], [-4, -18], [4, -18]].forEach(([tx, tz]) => {
      addBox(tx, ry + 2.2, tz, 0.35, 0.7, 0.35, torchMat);
    });
  } else if (mode === "battle-royale") {
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 }));
    const roofColors = [0x1e293b, 0x3b2f26, 0x1e3a5f, 0x3f2e3e];
    const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: roofColors[Math.floor(rnd() * roofColors.length)], roughness: 0.6 }));
    [[-16, -12], [16, -12], [-16, 10], [16, 10]].forEach(([bx, bz], idx) => {
      const by = terrainY(bx, bz);
      const h = 3.2 + (idx % 2) * 0.8;
      addBox(bx - 3, by + h * 0.5, bz, 0.6, h, 6.5, wallMat, true);
      addBox(bx + 3, by + h * 0.5, bz, 0.6, h, 6.5, wallMat, true);
      addBox(bx, by + h * 0.5, bz + (rnd() > 0.5 ? -3 : 3), 6.5, h, 0.6, wallMat, true);
      addBox(bx, by + h + 0.22, bz, 7.0, 0.45, 7.0, roofMat);
    });
    const storm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(36, 36, 26, 40, 1, true)),
      trackMat(new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }))
    );
    storm.position.set(0, 11, 0);
    scene.add(storm);
    addModeMesh(storm);
    refs.stormCylinder = storm;
  } else if (mode === "moba") {
    const laneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
    const riverMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.15 }));
    const ry = terrainY(0, 0);
    addBox(0, ry + 0.08, 0, 5.5, 0.14, 54, laneMat);
    addBox(-19, ry + 0.08, 0, 5.0, 0.14, 50, laneMat);
    addBox(19, ry + 0.08, 0, 5.0, 0.14, 50, laneMat);
    addBox(0, ry + 0.04, 0, 56, 0.06, 5.2, riverMat, false, rnd() > 0.5 ? 0.45 : -0.45);
  } else if (mode === "hack-slash") {
    const pillarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }));
    const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.25 }));
    const cy = terrainY(0, 0);
    const pSpan = 10 + rnd() * 4;
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -pSpan : pSpan;
      const pz = -14 + Math.floor(i / 2) * 14;
      addBox(side, cy + 2.8, pz, 1.4, 5.6, 1.4, pillarMat, true);
      addBox(side, cy + 5.7, pz, 2.0, 0.5, 2.0, goldMat);
    }
    addBox(0, cy + 5.2, -22, 16, 1.2, 2.2, roofMat);
  } else if (mode === "shootemup") {
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.7, roughness: 0.28 }));
    const neonMat = trackMat(new THREE.MeshBasicMaterial({ color: rnd() > 0.5 ? 0xec4899 : 0x38bdf8 }));
    addBox(-14, 4, 0, 1.4, 9, 76, wallMat, true);
    addBox(14, 4, 0, 1.4, 9, 76, wallMat, true);
    for (let i = 0; i < 8; i++) {
      const rz = -32 + i * 9;
      const ribL = addBox(-13.1, 4.5, rz, 0.35, 7, 0.45, neonMat);
      const ribR = addBox(13.1, 4.5, rz, 0.35, 7, 0.45, neonMat);
      refs.scrollingRibs.push(ribL, ribR);
    }
  } else if (mode === "runner") {
    const deckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 }));
    const railMat = trackMat(new THREE.MeshBasicMaterial({ color: rnd() > 0.5 ? 0x22d3ee : 0xf43f5e }));
    addBox(0, 0.08, -6, 13.5, 0.16, 78, deckMat);
    addBox(-6.6, 0.4, -6, 0.35, 0.7, 78, railMat);
    addBox(6.6, 0.4, -6, 0.35, 0.7, 78, railMat);
    addBox(-1.9, 0.17, -6, 0.14, 0.04, 78, railMat);
    addBox(1.9, 0.17, -6, 0.14, 0.04, 78, railMat);
    for (let i = 0; i < 8; i++) {
      const rz = -36 + i * 10;
      const strip = addBox(0, 0.18, rz, 11.5, 0.04, 0.35, railMat);
      refs.scrollingRibs.push(strip);
    }
  } else if (mode === "simulacion") {
    const barnWall = trackMat(new THREE.MeshStandardMaterial({ color: rnd() > 0.5 ? 0xb91c1c : 0x15803d, roughness: 0.75 }));
    const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
    const fenceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.88 }));
    const fy = terrainY(0, 0);
    const barnX = (rnd() - 0.5) * 6;
    addBox(barnX, fy + 2.2, -16, 9, 4.4, 6.5, barnWall, true);
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(6.5, 2.8, 4)), roofMat);
    roof.position.set(barnX, fy + 5.6, -16);
    roof.rotation.y = Math.PI * 0.25;
    scene.add(roof);
    addModeMesh(roof);
    const siloX = barnX > 0 ? -10 : 10;
    const silo = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.1, 2.1, 7.5, 14)), roofMat);
    silo.position.set(siloX, fy + 3.75, -16);
    scene.add(silo);
    addModeMesh(silo);
    addBox(-15, fy + 0.6, 0, 0.3, 1.2, 34, fenceMat, true);
    addBox(15, fy + 0.6, 0, 0.3, 1.2, 34, fenceMat, true);
  } else if (mode === "aventura-grafica") {
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.75 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8a464, metalness: 0.85, roughness: 0.2 }));
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
    const carpetMat = trackMat(new THREE.MeshStandardMaterial({ color: rnd() > 0.5 ? 0x991b1b : 0x1e3a8a, roughness: 0.85 }));
    const my = terrainY(0, 0);
    addBox(-20, my + 3, 0, 1.2, 6, 48, wallMat, true);
    addBox(20, my + 3, 0, 1.2, 6, 48, wallMat, true);
    addBox(0, my + 3, -24, 42, 6, 1.2, wallMat, true);
    addBox(0, my + 0.05, -2, 4.4, 0.08, 36, carpetMat);
    addBox(-15, my + 2.2, -10, 1.2, 4.4, 8, woodMat, true);
    addBox(15, my + 2.2, -10, 1.2, 4.4, 8, woodMat, true);
    addBox(0, my + 2.5, -23.1, 4.4, 5.0, 0.6, goldMat);
  } else if (mode === "arcade") {
    const wallMat = trackMat(new THREE.MeshStandardMaterial({
      color: rnd() > 0.5 ? 0x1d4ed8 : 0x7c3aed,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    }));
    const ay = terrainY(0, 0);
    const mazeVariant = Math.floor(rnd() * 3);
    const outer: [number, number, number, number][] = [
      [-20, 0, 1.4, 42],
      [20, 0, 1.4, 42],
      [0, -20, 42, 1.4],
      [0, 20, 42, 1.4],
    ];
    const inner: [number, number, number, number][] =
      mazeVariant === 0
        ? [
            [-10, -10, 7, 1.4], [10, -10, 7, 1.4], [-10, 10, 7, 1.4], [10, 10, 7, 1.4],
            [0, -3, 8, 1.4], [-6, 0, 1.4, 7], [6, 0, 1.4, 7],
          ]
        : mazeVariant === 1
          ? [
              [-11, 0, 1.4, 14], [11, 0, 1.4, 14], [0, -11, 12, 1.4], [0, 9, 10, 1.4],
              [-5, -4, 4, 1.4], [5, -4, 4, 1.4],
            ]
          : [
              [-11, -11, 1.4, 7], [11, -11, 1.4, 7], [-11, 11, 1.4, 7], [11, 11, 1.4, 7],
              [0, 0, 8, 1.4], [0, 0, 1.4, 8],
            ];
    for (const [wx, wz, ww, wd] of [...outer, ...inner]) {
      addBox(wx, ay + 1.4, wz, ww, 2.8, wd, wallMat, true);
    }
  } else if (mode === "tactico") {
    const boardMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.5, roughness: 0.35 }));
    const coverMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 }));
    const trimMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xc8a464 }));
    const ty = terrainY(0, 0);
    addBox(0, ty + 0.12, 0, 33, 0.24, 33, boardMat);
    addBox(0, ty + 0.14, 16.6, 33.4, 0.28, 0.35, trimMat);
    addBox(0, ty + 0.14, -16.6, 33.4, 0.28, 0.35, trimMat);
    const covCount = 5 + Math.floor(rnd() * 3);
    for (let i = 0; i < covCount; i++) {
      const cx = Math.round((rnd() - 0.5) * 18);
      const cz = Math.round((rnd() - 0.5) * 16);
      if (Math.hypot(cx, cz - 12) < 4) continue;
      addBox(cx, ty + 0.9, cz, 2.2, 1.6, 2.2, coverMat, true);
    }
  } else if (mode === "tanques") {
    const concreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.88 }));
    const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 }));
    const bunkerCount = 6 + Math.floor(rnd() * 3);
    for (let i = 0; i < bunkerCount; i++) {
      const a = (i / bunkerCount) * Math.PI * 2 + rnd() * 0.3;
      const rad = 11 + rnd() * 12;
      const bx = Math.cos(a) * rad;
      const bz = Math.sin(a) * rad;
      if (Math.hypot(bx, bz - 20) < 7) continue;
      const by = terrainY(bx, bz);
      addBox(bx, by + 1.1, bz, 4.4, 2.2, 1.5, concreteMat, true, -a + Math.PI / 2);
      if (i % 2 === 0) {
        addBox(bx + 2.8, by + 0.7, bz, 1.1, 1.4, 1.1, steelMat, true, 0.5);
      }
    }
  } else if (mode === "mecha") {
    const hullMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.28 }));
    const neonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    const py = terrainY(0, 0);
    for (const gz of [-16, 0, 14]) {
      addBox(-18, py + 5, gz, 1.5, 10, 1.8, hullMat, true);
      addBox(18, py + 5, gz, 1.5, 10, 1.8, hullMat, true);
      addBox(0, py + 9.6, gz, 37.5, 1.1, 1.5, hullMat);
      addBox(0, py + 8.9, gz, 34, 0.22, 0.25, neonMat);
    }
    for (let i = 0; i < 4; i++) {
      const rx = (rnd() - 0.5) * 20;
      const rz = -8 + i * 6;
      addBox(rx, terrainY(rx, rz) + 1.1, rz, 3.6, 2.2, 3.6, hullMat, true);
    }
  } else if (mode === "naval") {
    const dockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }));
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 }));
    const beaconMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    // Wooden start pier & lighthouse rock islands
    addBox(0, 0.55, 22, 10, 0.7, 5.5, dockMat);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rnd() * 0.4;
      const rx = Math.cos(a) * 24;
      const rz = Math.sin(a) * 24;
      addBox(rx, 0.8, rz, 4.5, 2.2, 4.5, stoneMat, true);
      if (i % 2 === 0) {
        addBox(rx, 3.2, rz, 1.2, 3.5, 1.2, stoneMat);
        addBox(rx, 5.2, rz, 0.9, 0.7, 0.9, beaconMat);
      }
    }
  } else if (mode === "pesca") {
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.82 }));
    const postMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }));
    const lanternMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    // Long wooden fishing pier over water
    addBox(0, 0.95, 13, 6.4, 0.4, 22, woodMat, false);
    addBox(0, 0.95, 2, 11.5, 0.4, 5.5, woodMat, false);
    for (const pz of [22, 16, 10, 4]) {
      addBox(-3.0, 0.45, pz, 0.35, 2.6, 0.35, postMat);
      addBox(3.0, 0.45, pz, 0.35, 2.6, 0.35, postMat);
    }
    addBox(-4.8, 2.0, 0.2, 0.3, 2.1, 0.3, postMat);
    addBox(-4.8, 3.2, 0.2, 0.55, 0.55, 0.55, lanternMat);
    // Distant rock islet north
    addBox(0, 1.2, -24, 14, 3.2, 9, trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 })));
  } else if (mode === "skate") {
    const concreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 }));
    const railMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.85, roughness: 0.2 }));
    const accentMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    const sy = terrainY(0, 0);
    // Central Funbox Pyramid + 2 Grind Rails + Perimeter Quarter-Pipe Banks
    addBox(0, sy + 0.75, 0, 7.5, 1.5, 7.5, concreteMat, true);
    addBox(0, sy + 1.55, 0, 7.7, 0.14, 7.7, accentMat);
    addBox(-8, sy + 0.55, -2, 0.25, 0.22, 18, railMat, false);
    addBox(8, sy + 0.55, -2, 0.25, 0.22, 18, railMat, false);
    addBox(-8, sy + 0.28, -10, 0.25, 0.55, 0.25, railMat);
    addBox(-8, sy + 0.28, 6, 0.25, 0.55, 0.25, railMat);
    addBox(8, sy + 0.28, -10, 0.25, 0.55, 0.25, railMat);
    addBox(8, sy + 0.28, 6, 0.25, 0.55, 0.25, railMat);
    // Perimeter skate banks
    addBox(0, sy + 1.6, -26, 44, 3.2, 3, concreteMat, true);
    addBox(-23, sy + 1.6, 0, 3, 3.2, 50, concreteMat, true);
    addBox(23, sy + 1.6, 0, 3, 3.2, 50, concreteMat, true);
  } else if (mode === "golf") {
    const roughMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.9 }));
    const bunkerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.95 }));
    const greenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.6 }));
    const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4 }));
    const flagMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const gy = terrainY(0, 0);
    // Side rough borders + Sand Bunkers + Putting Green + Pin Flag
    addBox(-17, gy + 0.15, 0, 14, 0.3, 62, roughMat);
    addBox(17, gy + 0.15, 0, 14, 0.3, 62, roughMat);
    const b1x = rnd() > 0.5 ? -7 : 7;
    addBox(b1x, gy + 0.08, -4, 5.5, 0.16, 4.2, bunkerMat);
    addBox(-b1x, gy + 0.08, -15, 5.5, 0.16, 4.2, bunkerMat);
    const green = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(6.8, 7.2, 0.18, 28)), greenMat);
    green.position.set(0, gy + 0.12, -21);
    scene.add(green);
    addModeMesh(green);
    addBox(0, gy + 2.6, -21, 0.12, 5.2, 0.12, poleMat);
    addBox(0.75, gy + 4.7, -21, 1.4, 0.85, 0.08, flagMat);
  } else if (mode === "zombis") {
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 }));
    const carMats = [
      trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x1e40af, roughness: 0.5 })),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.5 })),
    ];
    const emberMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    // Ruined street buildings + wrecked cars + roadblocks
    addBox(-21, terrainY(-21, 0) + 4, 0, 4, 8, 48, wallMat, true);
    addBox(21, terrainY(21, 0) + 4, 0, 4, 8, 48, wallMat, true);
    for (let i = 0; i < 4; i++) {
      const cx = (i % 2 === 0 ? -7 : 7) + (rnd() - 0.5) * 4;
      const cz = -12 + i * 8;
      const cy = terrainY(cx, cz);
      const rot = (rnd() - 0.5) * 0.9;
      addBox(cx, cy + 0.65, cz, 2.2, 1.2, 4.2, carMats[i % carMats.length], true, rot);
      addBox(cx + 2.2, cy + 0.55, cz, 0.65, 1.1, 0.65, wallMat);
      addBox(cx + 2.2, cy + 1.25, cz, 0.5, 0.3, 0.5, emberMat);
    }
  } else if (mode === "cocina") {
    const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 }));
    const redBooth = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 }));
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 }));
    const cy = terrainY(0, 0);
    // Enclosed Diner Kitchen Room
    addBox(-20, cy + 2.6, 0, 1.2, 5.2, 44, wallMat, true);
    addBox(20, cy + 2.6, 0, 1.2, 5.2, 44, wallMat, true);
    addBox(0, cy + 2.6, -22, 42, 5.2, 1.2, wallMat, true);
    // Prep & Service Counters + Customer Booths
    addBox(-12, cy + 0.75, -14, 7, 1.5, 2.2, steelMat, true);
    addBox(12, cy + 0.75, -14, 7, 1.5, 2.2, steelMat, true);
    addBox(-13, cy + 0.65, 12, 5.5, 1.3, 2.6, redBooth, true);
    addBox(13, cy + 0.65, 12, 5.5, 1.3, 2.6, redBooth, true);
  } else if (mode === "minijuegos") {
    const deckMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.35, metalness: 0.45 }));
    const rimMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
    const beamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.85 }));
    const my = terrainY(0, 0);
    const stageDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(23, 24, 0.35, 8)), deckMat);
    stageDisc.position.set(0, my + 0.16, 0);
    stageDisc.receiveShadow = true;
    const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 1.9, 1.4, 16)), deckMat);
    hub.position.set(0, my + 0.75, 0);
    scene.add(stageDisc, hub);
    addModeMesh(stageDisc);
    addModeMesh(hub);
    // Rotating Forjas Party Sweeper Beams
    const beamCount = stage >= 2 ? 3 : 2;
    for (let i = 0; i < beamCount; i++) {
      const armPivot = new THREE.Group();
      armPivot.position.set(0, my + 1.0, 0);
      armPivot.rotation.y = (i / beamCount) * Math.PI * 2;
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.5, 0.65, 0.65)), beamMat);
      bar.position.x = 10.2;
      armPivot.add(bar);
      scene.add(armPivot);
      addModeMesh(armPivot);
      refs.sweeperBeams.push(armPivot);
    }
    // 4 Party Corner Pillars
    [[-16, -16], [16, -16], [-16, 16], [16, 16]].forEach(([px, pz]) => {
      addBox(px, my + 3.2, pz, 1.4, 6.4, 1.4, deckMat);
      addBox(px, my + 6.6, pz, 1.8, 0.5, 1.8, rimMat);
    });
  } else if (mode === "cartas") {
    const obsidianMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.6 }));
    const runeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xa855f7 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.25 }));
    const cy = terrainY(0, 0);
    // Duelist Pedestals + 4 Corner Mana Obelisks
    addBox(0, cy + 0.4, 16, 6.5, 0.8, 4.5, obsidianMat);
    addBox(0, cy + 0.6, -18, 7.5, 1.2, 5.0, obsidianMat);
    addBox(0, cy + 0.08, 0, 18, 0.14, 0.3, runeMat);
    [[-15, -14], [15, -14], [-15, 14], [15, 14]].forEach(([ox, oz]) => {
      addBox(ox, cy + 2.8, oz, 1.5, 5.6, 1.5, obsidianMat, true);
      addBox(ox, cy + 5.9, oz, 1.1, 0.8, 1.1, goldMat);
    });
  } else if (mode === "gestion") {
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 }));
    const plazaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 }));
    const lampMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    const gy = terrainY(0, 0);
    // Central Town Plaza + Fountain + Street Lamps
    addBox(0, gy + 0.06, 0, 26, 0.12, 26, plazaMat);
    const fBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.4, 2.7, 0.7, 16)), stoneMat);
    fBase.position.set(0, gy + 0.35, 0);
    const fWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.0, 2.0, 0.45, 16)), trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15 })));
    fWater.position.set(0, gy + 0.55, 0);
    scene.add(fBase, fWater);
    addModeMesh(fBase);
    addModeMesh(fWater);
    [[-12, -12], [12, -12], [-12, 12], [12, 12]].forEach(([lx, lz]) => {
      addBox(lx, gy + 2.2, lz, 0.28, 4.4, 0.28, stoneMat);
      addBox(lx, gy + 4.5, lz, 0.65, 0.45, 0.65, lampMat);
    });
  } else if (mode === "francotirador") {
    const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 }));
    const sandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xa89060, roughness: 0.9 }));
    const towerBaseY = terrainY(0, 18);
    // Elevated Sniper Overwatch Tower at (0, 18) with solid floor at y = +7.5m
    addBox(0, towerBaseY + 3.65, 18, 8.0, 7.3, 7.0, steelMat, true);
    addBox(0, towerBaseY + 7.65, 14.7, 8.0, 0.7, 0.5, sandMat, true); // Front parapet
    addBox(-3.8, towerBaseY + 7.65, 18, 0.4, 0.7, 7.0, sandMat, true);
    addBox(3.8, towerBaseY + 7.65, 18, 0.4, 0.7, 7.0, sandMat, true);
    // Downrange canyon cover bunkers where targets patrol
    for (let i = 0; i < 6; i++) {
      const bx = -14 + i * 5.6 + (rnd() - 0.5) * 2;
      const bz = -4 - (i % 3) * 8;
      addBox(bx, terrainY(bx, bz) + 1.1, bz, 3.6, 2.2, 1.2, steelMat, true, (rnd() - 0.5) * 0.4);
    }
  } else if (mode === "snake3d") {
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.4, roughness: 0.35 }));
    const neonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x10b981 }));
    const sy = terrainY(0, 0);
    addBox(-22, sy + 1.1, 0, 1.0, 2.2, 45, wallMat, true);
    addBox(22, sy + 1.1, 0, 1.0, 2.2, 45, wallMat, true);
    addBox(0, sy + 1.1, -22, 45, 2.2, 1.0, wallMat, true);
    addBox(0, sy + 1.1, 22, 45, 2.2, 1.0, wallMat, true);
    addBox(0, sy + 2.25, -22, 44, 0.16, 0.25, neonMat);
    addBox(0, sy + 2.25, 22, 44, 0.16, 0.25, neonMat);
  } else if (mode === "pinball") {
    const cabMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.6, roughness: 0.3 }));
    const railMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xec4899 }));
    const glassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4 }));
    addBox(-12.5, 1.5, 0, 1.2, 3.0, 44, cabMat, true);
    addBox(12.5, 1.5, 0, 1.2, 3.0, 44, cabMat, true);
    addBox(0, 1.5, -22, 26, 3.0, 1.2, cabMat, true);
    addBox(0, 1.5, 22, 26, 3.0, 1.2, cabMat, true);
    addBox(-11.8, 2.6, 0, 0.2, 0.2, 43, railMat);
    addBox(11.8, 2.6, 0, 0.2, 0.2, 43, railMat);
    addBox(0, 0.9, -20.5, 18, 1.4, 0.5, glassMat);
    // Slingshot diagonal walls near bottom
    addBox(-8.5, 0.85, 11.5, 4.5, 1.5, 0.7, cabMat, false, -0.55);
    addBox(8.5, 0.85, 11.5, 4.5, 1.5, 0.7, cabMat, false, 0.55);
  } else if (mode === "bowling") {
    const gutterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 }));
    const archMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.4 }));
    const neonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    addBox(-4.6, 0.35, 0, 0.9, 0.7, 52, gutterMat, true);
    addBox(4.6, 0.35, 0, 0.9, 0.7, 52, gutterMat, true);
    addBox(0, 0.04, 12, 8.4, 0.05, 0.28, neonMat);
    addBox(-4.8, 2.8, -22, 0.9, 5.6, 1.2, archMat);
    addBox(4.8, 2.8, -22, 0.9, 5.6, 1.2, archMat);
    addBox(0, 5.3, -22, 10.6, 1.4, 1.4, archMat);
    addBox(0, 4.9, -21.2, 8.6, 0.22, 0.2, neonMat);
  } else if (mode === "drift") {
    const curbRed = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 }));
    const curbWht = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
    const gantryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.7 }));
    const gy = terrainY(0, 22);
    addBox(-6, gy + 2.8, 22, 0.6, 5.6, 0.6, gantryMat);
    addBox(6, gy + 2.8, 22, 0.6, 5.6, 0.6, gantryMat);
    addBox(0, gy + 5.2, 22, 12.6, 0.9, 0.8, curbRed);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const cx = Math.cos(a) * 18;
      const cz = Math.sin(a) * 18;
      addBox(cx, terrainY(cx, cz) + 0.2, cz, 3.2, 0.35, 1.2, i % 2 === 0 ? curbRed : curbWht, false, -a);
    }
  } else if (mode === "boxeo") {
    const postRed = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
    const postBlue = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 }));
    const ropeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    const ry = terrainY(0, 0);
    [[-10, -10, postRed], [10, -10, postBlue], [-10, 10, postBlue], [10, 10, postRed]].forEach(([px, pz, pMat]) => {
      addBox(px as number, ry + 1.4, pz as number, 0.55, 2.8, 0.55, pMat as THREE.Material, true);
    });
    for (const h of [0.95, 1.55, 2.15]) {
      addBox(0, ry + h, -10, 20, 0.08, 0.08, ropeMat);
      addBox(0, ry + h, 10, 20, 0.08, 0.08, ropeMat);
      addBox(-10, ry + h, 0, 0.08, 0.08, 20, ropeMat);
      addBox(10, ry + h, 0, 0.08, 0.08, 20, ropeMat);
    }
  } else if (mode === "tenis") {
    const netMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, wireframe: true }));
    const postMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 }));
    const fenceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 }));
    const ty = terrainY(0, 0);
    addBox(-13, ty + 0.7, 0, 0.25, 1.4, 0.25, postMat);
    addBox(13, ty + 0.7, 0, 0.25, 1.4, 0.25, postMat);
    addBox(0, ty + 0.65, 0, 25.6, 1.1, 0.1, netMat);
    addBox(-17, ty + 1.4, 0, 0.4, 2.8, 42, fenceMat, true);
    addBox(17, ty + 1.4, 0, 0.4, 2.8, 42, fenceMat, true);
  } else if (mode === "paracaidas") {
    const padMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4 }));
    const ringW = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
    const py = terrainY(0, 0);
    const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(8.5, 9.0, 0.3, 28)), padMat);
    pad.position.set(0, py + 0.16, 0);
    const inner = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 4.0, 0.34, 24)), ringW);
    inner.position.set(0, py + 0.18, 0);
    scene.add(pad, inner);
    addModeMesh(pad);
    addModeMesh(inner);
  } else if (mode === "submarino") {
    const coralMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0x9d174d, emissiveIntensity: 0.35, roughness: 0.75 }));
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e3a4c, roughness: 0.9 }));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + rnd() * 0.3;
      const rad = 14 + rnd() * 14;
      const sx = Math.cos(a) * rad;
      const sz = Math.sin(a) * rad;
      const sy = terrainY(sx, sz);
      const h = 3.5 + rnd() * 5.5;
      addBox(sx, sy + h * 0.5, sz, 2.4, h, 2.4, i % 2 === 0 ? coralMat : rockMat, true);
    }
  } else if (mode === "alpinismo") {
    const cliffMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 }));
    const ledgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x78350f, emissiveIntensity: 0.35 }));
    const flagMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    // Towering sheer rock wall at z = -8
    addBox(0, 13, -9.5, 22, 26, 6, cliffMat, false);
    const ledgeCoords: [number, number, number][] = [
      [-4, 3.2, -6.0], [3, 6.0, -6.0], [-3, 9.2, -6.0], [4, 12.6, -6.0],
      [-2, 16.0, -6.0], [3, 19.4, -6.0], [0, 22.8, -6.0],
    ];
    for (const [lx, ly, lz] of ledgeCoords) {
      addBox(lx, ly, lz, 4.6, 0.6, 2.2, ledgeMat, false);
    }
    // Summit plateau & red flag at y = 26
    addBox(0, 25.8, -8.5, 16, 0.7, 5, ledgeMat, false);
    addBox(0, 28.2, -8.5, 0.16, 4.2, 0.16, cliffMat);
    addBox(0.9, 29.8, -8.5, 1.8, 1.0, 0.12, flagMat);
  } else if (mode === "tren") {
    const railMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 }));
    const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 }));
    const stMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
    const neonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    const ry = terrainY(0, 0);
    // Oval steel rail loop with wooden sleepers
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const rx = Math.cos(a) * 22;
      const rz = Math.sin(a) * 22;
      addBox(rx, ry + 0.12, rz, 2.4, 0.14, 0.45, woodMat, false, -a);
      addBox(Math.cos(a) * 21.1, ry + 0.24, Math.sin(a) * 21.1, 0.18, 0.18, 3.8, railMat, false, -a);
      addBox(Math.cos(a) * 22.9, ry + 0.24, Math.sin(a) * 22.9, 0.18, 0.18, 3.8, railMat, false, -a);
    }
    // 3 Passenger Stations around loop
    [[0, -25.5], [25.5, 0], [0, 25.5]].forEach(([sx, sz]) => {
      addBox(sx, ry + 0.8, sz, 6.5, 1.6, 3.5, stMat, true);
      addBox(sx, ry + 3.2, sz, 6.8, 0.35, 3.8, neonMat);
    });
  } else if (mode === "caballos") {
    const fenceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
    const hy = terrainY(0, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addBox(Math.cos(a) * 26, hy + 0.8, Math.sin(a) * 26, 0.25, 1.6, 12, fenceMat, false, -a);
    }
  } else if (mode === "ajedrez3d") {
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8a464, metalness: 0.85, roughness: 0.25 }));
    const darkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 }));
    const ivoryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 }));
    const cy = terrainY(0, 0);
    // 8x8 Chessboard tiles (-12..12 in X and Z, 3m per square)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sx = -10.5 + c * 3;
        const sz = -10.5 + r * 3;
        addBox(sx, cy + 0.08, sz, 2.95, 0.16, 2.95, (r + c) % 2 === 0 ? ivoryMat : darkMat);
      }
    }
    addBox(-12.4, cy + 0.25, 0, 0.8, 0.5, 25.6, goldMat);
    addBox(12.4, cy + 0.25, 0, 0.8, 0.5, 25.6, goldMat);
    addBox(0, cy + 0.25, -12.4, 25.6, 0.5, 0.8, goldMat);
    addBox(0, cy + 0.25, 12.4, 25.6, 0.5, 0.8, goldMat);
  } else if (mode === "tps" || mode === "looter-shooter") {
    const coverMat = trackMat(new THREE.MeshStandardMaterial({ color: mode === "looter-shooter" ? 0x453224 : 0x334155, roughness: 0.65, metalness: 0.35 }));
    const trimMat = trackMat(new THREE.MeshBasicMaterial({ color: mode === "looter-shooter" ? 0xf59e0b : 0x38bdf8 }));
    [[-10, 6], [10, 6], [-12, -8], [12, -8], [0, -2], [0, -16]].forEach(([bx, bz]) => {
      const by = terrainY(bx, bz);
      addBox(bx, by + 1.0, bz, 4.8, 2.0, 1.4, coverMat, true, (rnd() - 0.5) * 0.3);
      addBox(bx, by + 2.08, bz, 4.6, 0.12, 0.35, trimMat);
    });
  } else if (mode === "roguelike-looter") {
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.55, metalness: 0.3 }));
    const trimMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xa855f7 }));
    const ry = terrainY(0, 0);
    [[-22, 0, 1.5, 44], [22, 0, 1.5, 44], [0, -22, 44, 1.5], [0, 22, 44, 1.5]].forEach(([wx, wz, ww, wd]) => {
      addBox(wx, ry + 2.0, wz, ww, 4.0, wd, wallMat, true);
    });
    [[-9, -6], [9, -6], [-9, 8], [9, 8]].forEach(([px, pz]) => {
      addBox(px, ry + 1.8, pz, 2.4, 3.6, 2.4, wallMat, true);
      addBox(px, ry + 3.7, pz, 2.6, 0.2, 2.6, trimMat);
    });
  } else if (mode === "accion-aventura") {
    const templeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85 }));
    const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 }));
    const ty = terrainY(0, 0);
    [[-14, -10], [14, -10], [-14, 6], [14, 6]].forEach(([px, pz]) => {
      addBox(px, ty + 2.5, pz, 1.8, 5.0, 1.8, templeMat, true);
      addBox(px, ty + 5.2, pz, 2.2, 0.45, 2.2, goldMat);
    });
    addBox(0, ty + 0.5, -20, 12, 1.0, 8, templeMat, true);
  } else if (mode === "mmorpg") {
    const plazaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.7 }));
    const bannerMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    const py = terrainY(0, 0);
    const fountain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.5, 5.2, 0.8, 20)), plazaMat);
    fountain.position.set(0, py + 0.4, 4);
    scene.add(fountain);
    addModeMesh(fountain);
    [[-14, -16], [14, -16], [-18, 4], [18, 4]].forEach(([px, pz]) => {
      addBox(px, py + 2.2, pz, 2.2, 4.4, 2.2, plazaMat, true);
      addBox(px, py + 4.6, pz, 2.4, 0.3, 2.4, bannerMat);
    });
  } else if (mode === "survival-horror") {
    const rustyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 }));
    const bloodMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x991b1b }));
    const sy = terrainY(0, 0);
    [[-10, -4], [10, -6], [-8, 9], [11, 8], [0, -16]].forEach(([bx, bz]) => {
      addBox(bx, sy + 2.0, bz, 3.2, 4.0, 1.2, rustyMat, true, (rnd() - 0.5) * 0.8);
      addBox(bx, sy + 4.1, bz, 3.0, 0.15, 0.3, bloodMat);
    });
  } else if (mode === "rts" || mode === "estrategia-4x") {
    const fortMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 }));
    const trimMat = trackMat(new THREE.MeshBasicMaterial({ color: mode === "estrategia-4x" ? 0x60a5fa : 0x22d3ee }));
    const ry = terrainY(0, 0);
    addBox(0, ry + 1.4, -22, 9, 2.8, 4, fortMat, true);
    addBox(0, ry + 3.0, -22, 9.2, 0.25, 4.2, trimMat);
    addBox(0, ry + 0.9, 22, 7, 1.8, 3, fortMat, true);
  } else if (mode === "couch-coop") {
    const arenaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.45 }));
    const p1Mat = trackMat(new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    const p2Mat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
    const cy = terrainY(0, 0);
    [[-16, 0, 1.5, 36], [16, 0, 1.5, 36], [0, -18, 34, 1.5], [0, 18, 34, 1.5]].forEach(([wx, wz, ww, wd]) => {
      addBox(wx, cy + 1.2, wz, ww, 2.4, wd, arenaMat, true);
    });
    addBox(-5, cy + 0.12, 12, 3.2, 0.15, 3.2, p1Mat);
    addBox(5, cy + 0.12, 12, 3.2, 0.15, 3.2, p2Mat);
  }

  return refs;
}

export function createGenreEnemyGroup(opts: {
  mode: Game3DMode;
  eType: "sentinel" | "crawler" | "drone" | "juggernaut";
  isColossus: boolean;
  isSoftwareGl: boolean;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
}): THREE.Group {
  const { mode, eType, isColossus, isSoftwareGl, trackGeo, trackMat } = opts;
  const g = new THREE.Group();
  const scale = isColossus ? 2.35 : eType === "juggernaut" ? 1.5 : 1.0;

  const darkMetal = trackMat(new THREE.MeshStandardMaterial({ color: 0x262936, metalness: 0.6, roughness: 0.35 }));
  const crimsonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd16d4a, emissive: 0x9c3217, emissiveIntensity: 0.75, roughness: 0.3 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc8a464, metalness: 0.8, roughness: 0.25 }));

  if (mode === "arcade") {
    // Classic Pac-Ghost composite (dome + skirt + 2 expressive eyes)
    const ghostColors = [0xef4444, 0xf472b6, 0x22d3ee, 0xf97316];
    const ghostMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: ghostColors[Math.floor(Math.random() * ghostColors.length)],
        emissive: 0x1e293b,
        emissiveIntensity: 0.35,
        roughness: 0.28,
      })
    );
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.68, 14, 10)), ghostMat);
    dome.position.y = 1.15;
    const skirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.74, 0.85, 14)), ghostMat);
    skirt.position.y = 0.72;
    const whiteMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const pupilMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    const eyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 8)), whiteMat);
    eyeL.position.set(-0.22, 1.25, -0.58);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.22;
    const pupL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 6, 6)), pupilMat);
    pupL.position.set(-0.22, 1.25, -0.71);
    const pupR = pupL.clone();
    pupR.position.x = 0.22;
    g.add(dome, skirt, eyeL, eyeR, pupL, pupR);
    g.userData.arcadeBodyMat = ghostMat;
  } else if (mode === "horror" || mode === "zombis" || mode === "survival-horror") {
    // Undead Zombie / Wraith
    const fleshMat = trackMat(new THREE.MeshStandardMaterial({ color: mode === "horror" || mode === "survival-horror" ? 0x3f3f46 : 0x4d7c0f, roughness: 0.88 }));
    const ragMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.92 }));
    const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: mode === "horror" || mode === "survival-horror" ? 0xf43f5e : 0xfacc15 }));
    const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75 * scale, 1.0 * scale, 0.45 * scale)), ragMat);
    torso.position.y = 0.95 * scale;
    torso.rotation.x = 0.18;
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32 * scale, 10, 8)), fleshMat);
    head.position.set(0, 1.65 * scale, -0.1 * scale);
    const eyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07 * scale, 6, 6)), eyeMat);
    eyeL.position.set(-0.12 * scale, 1.68 * scale, -0.36 * scale);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.12 * scale;
    const armL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18 * scale, 0.18 * scale, 0.72 * scale)), fleshMat);
    armL.position.set(-0.46 * scale, 1.22 * scale, -0.35 * scale);
    const armR = armL.clone();
    armR.position.x = 0.46 * scale;
    g.add(torso, head, eyeL, eyeR, armL, armR);
  } else if (mode === "tanques") {
    // Enemy Armored Panzer Tank
    const tankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, metalness: 0.45, roughness: 0.55 }));
    const trackM = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 }));
    const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1 * scale, 0.75 * scale, 2.9 * scale)), tankMat);
    hull.position.y = 0.65 * scale;
    const treadL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45 * scale, 0.55 * scale, 3.1 * scale)), trackM);
    treadL.position.set(-1.1 * scale, 0.32 * scale, 0);
    const treadR = treadL.clone();
    treadR.position.x = 1.1 * scale;
    const turret = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35 * scale, 0.55 * scale, 1.55 * scale)), darkMetal);
    turret.position.y = 1.25 * scale;
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11 * scale, 0.13 * scale, 1.9 * scale, 8)), goldMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 1.25 * scale, -1.5 * scale);
    g.add(hull, treadL, treadR, turret, barrel);
  } else if (mode === "mecha") {
    // Rival War-Mech with shoulder pods
    const mechMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.65, roughness: 0.3 }));
    const legL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42 * scale, 1.15 * scale, 0.48 * scale)), darkMetal);
    legL.position.set(-0.48 * scale, 0.58 * scale, 0);
    const legR = legL.clone();
    legR.position.x = 0.48 * scale;
    const core = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35 * scale, 1.25 * scale, 0.95 * scale)), mechMat);
    core.position.y = 1.65 * scale;
    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8 * scale, 0.24 * scale, 0.2 * scale)), crimsonMat);
    visor.position.set(0, 1.85 * scale, -0.52 * scale);
    const podL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42 * scale, 0.55 * scale, 0.65 * scale)), goldMat);
    podL.position.set(-0.92 * scale, 2.25 * scale, 0);
    const podR = podL.clone();
    podR.position.x = 0.92 * scale;
    g.add(legL, legR, core, visor, podL, podR);
  } else if (mode === "naval") {
    // Rival Pirate Warship with black/red sail
    const woodHull = trackMat(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 }));
    const sailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 }));
    const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8 * scale, 0.85 * scale, 3.8 * scale)), woodHull);
    hull.position.y = 0.45 * scale;
    const bow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.95 * scale, 1.4 * scale, 4)), woodHull);
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.z = Math.PI * 0.25;
    bow.position.set(0, 0.55 * scale, -2.5 * scale);
    const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12 * scale, 0.14 * scale, 3.2 * scale, 8)), goldMat);
    mast.position.y = 2.0 * scale;
    const sail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1 * scale, 1.7 * scale, 0.14 * scale)), sailMat);
    sail.position.set(0, 2.2 * scale, -0.1 * scale);
    g.add(hull, bow, mast, sail);
  } else if (mode === "shootemup" || mode === "vuelo") {
    // Sleek Alien Starfighter Interceptor
    const wingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9f1239, metalness: 0.55, roughness: 0.3 }));
    const fus = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.55 * scale, 2.2 * scale, 6)), darkMetal);
    fus.rotation.x = -Math.PI / 2;
    fus.position.y = 0.6 * scale;
    const wings = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4 * scale, 0.12 * scale, 0.85 * scale)), wingMat);
    wings.position.set(0, 0.6 * scale, 0.25 * scale);
    const cockpit = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28 * scale, 8, 8)), crimsonMat);
    cockpit.position.set(0, 0.8 * scale, -0.25 * scale);
    g.add(fus, wings, cockpit);
  } else if (mode === "rpg" || mode === "roguelike" || mode === "roguelike-looter" || mode === "accion-aventura" || mode === "mmorpg" || mode === "hack-slash" || mode === "metroidvania") {
    // Horned Dark Knight / Dungeon Guardian
    const armorMat = trackMat(new THREE.MeshStandardMaterial({ color: mode === "mmorpg" ? 0x581c87 : 0x3f3f46, metalness: 0.72, roughness: 0.28 }));
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9 * scale, 1.15 * scale, 0.55 * scale)), armorMat);
    body.position.y = 1.0 * scale;
    const helm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52 * scale, 0.52 * scale, 0.52 * scale)), armorMat);
    helm.position.y = 1.82 * scale;
    const hornL = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11 * scale, 0.45 * scale, 6)), goldMat);
    hornL.position.set(-0.28 * scale, 2.15 * scale, 0);
    hornL.rotation.z = 0.45;
    const hornR = hornL.clone();
    hornR.position.x = 0.28 * scale;
    hornR.rotation.z = -0.45;
    const blade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14 * scale, 1.35 * scale, 0.24 * scale)), crimsonMat);
    blade.position.set(0.65 * scale, 1.25 * scale, -0.25 * scale);
    blade.rotation.x = -0.35;
    g.add(body, helm, hornL, hornR, blade);
  } else if (eType === "drone") {
    const core = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.55 * scale, 12, 10)), darkMetal);
    core.position.y = 0.6 * scale;
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24 * scale, 10, 8)), crimsonMat);
    eye.position.set(0, 0.6 * scale, -0.45 * scale);
    const rotor = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.82 * scale, 0.08 * scale, 6, 18)), goldMat);
    rotor.rotation.x = Math.PI / 2;
    rotor.position.y = 0.95 * scale;
    g.add(core, eye, rotor);
  } else if (eType === "crawler") {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65 * scale, 0.78 * scale, 0.55 * scale, 8)), darkMetal);
    base.position.y = 0.35 * scale;
    const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45 * scale, 10, 8)), crimsonMat);
    dome.position.y = 0.72 * scale;
    const barrel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16 * scale, 0.16 * scale, 0.75 * scale)), goldMat);
    barrel.position.set(0, 0.72 * scale, -0.45 * scale);
    g.add(base, dome, barrel);
  } else if (mode === "submarino") {
    // Enemy Dark Mini-Submarine / Spiked Naval Mine
    const subMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.55, roughness: 0.35 }));
    const hull = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55 * scale, 0.55 * scale, 2.4 * scale, 12)), subMat);
    hull.rotation.x = Math.PI / 2;
    hull.position.y = 0.8 * scale;
    const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45 * scale, 0.65 * scale, 0.7 * scale)), darkMetal);
    tower.position.y = 1.45 * scale;
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2 * scale, 8, 8)), crimsonMat);
    eye.position.set(0, 0.8 * scale, -1.25 * scale);
    g.add(hull, tower, eye);
  } else if (mode === "boxeo") {
    // Rival Heavyweight Boxer with Red Gloves
    const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a6b4c, roughness: 0.7 }));
    const gloveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }));
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
    const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9 * scale, 1.0 * scale, 0.52 * scale)), skinMat);
    torso.position.y = 1.15 * scale;
    const trunks = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88 * scale, 0.45 * scale, 0.5 * scale)), trunkMat);
    trunks.position.y = 0.52 * scale;
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32 * scale, 10, 8)), skinMat);
    head.position.y = 1.85 * scale;
    const gloveL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28 * scale, 10, 8)), gloveMat);
    gloveL.position.set(-0.62 * scale, 1.25 * scale, -0.5 * scale);
    const gloveR = gloveL.clone();
    gloveR.position.x = 0.62 * scale;
    g.add(torso, trunks, head, gloveL, gloveR);
  } else {
    // Tactical Sentinel / Athlete Rival
    const suitColor = mode === "deportes" || mode === "lucha" || mode === "tenis" ? 0x1d4ed8 : 0x262936;
    const suitMat = trackMat(new THREE.MeshStandardMaterial({ color: suitColor, metalness: 0.5, roughness: 0.35 }));
    const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85 * scale, 1.05 * scale, 0.55 * scale)), suitMat);
    torso.position.y = 1.0 * scale;
    const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5 * scale, 0.45 * scale, 0.5 * scale)), suitMat);
    head.position.y = 1.75 * scale;
    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42 * scale, 0.16 * scale, 0.12 * scale)), crimsonMat);
    visor.position.set(0, 1.75 * scale, -0.25 * scale);
    const shoulderL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32 * scale, 0.35 * scale, 0.4 * scale)),
      eType === "juggernaut" ? goldMat : crimsonMat
    );
    shoulderL.position.set(-0.56 * scale, 1.32 * scale, 0);
    const shoulderR = shoulderL.clone();
    shoulderR.position.x = 0.56 * scale;
    g.add(torso, head, visor, shoulderL, shoulderR);
  }

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = !isSoftwareGl;
      o.receiveShadow = true;
    }
  });

  return g;
}

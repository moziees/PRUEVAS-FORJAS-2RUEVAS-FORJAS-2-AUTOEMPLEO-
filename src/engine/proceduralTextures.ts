import * as THREE from "three";
import type { ProceduralTextureKind } from "../types/studio";

export const PROCEDURAL_TEXTURE_OPTIONS: {
  id: ProceduralTextureKind;
  label: string;
}[] = [
  { id: "", label: "Liso (sin mapa)" },
  { id: "concrete", label: "Hormigón arquitectónico" },
  { id: "marble", label: "Mármol veteado" },
  { id: "metal", label: "Metal mecanizado" },
  { id: "wood", label: "Madera cepillada" },
  { id: "brick", label: "Aparejo / Ladrillo" },
  { id: "obsidian", label: "Obsidiana mineral" },
  { id: "gold", label: "Latón / Oro satinado" },
  { id: "crystal", label: "Cristal facetado" },
  { id: "rock", label: "Piedra basáltica" },
  { id: "sand", label: "Arena fina" },
  { id: "tech", label: "Retícula técnica" },
  { id: "ice", label: "Hielo esmerilado" },
];

export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2d(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2d(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash2d(ix, iy, seed);
  const b = hash2d(ix + 1, iy, seed);
  const c = hash2d(ix, iy + 1, seed);
  const d = hash2d(ix + 1, iy + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm2d(x: number, y: number, octaves = 4, seed = 7): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * valueNoise2d(x * freq, y * freq, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return norm > 0 ? val / norm : 0;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 120,
      parseInt(clean[1] + clean[1], 16) || 125,
      parseInt(clean[2] + clean[2], 16) || 135,
    ];
  }
  const v = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(v)) return [120, 125, 135];
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function mixHex(a: string, b: string, t: number): string {
  const [ar, ag, ab] = parseHexRgb(a);
  const [br, bg, bb] = parseHexRgb(b);
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const bl = Math.round(ab + (bb - ab) * k);
  return `rgb(${r},${g},${bl})`;
}

function shadeHex(hex: string, delta: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${cl(r + delta)},${cl(g + delta)},${cl(b + delta)})`;
}

export function renderProceduralTextureCanvas(
  kind: ProceduralTextureKind,
  baseHex: string,
  seed = 11,
  size = 256
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (!g) return canvas;

  const rnd = mulberry32(seed);
  const base2 = shadeHex(baseHex, -28);

  // Base FBM tone field
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const n = fbm2d(x / (size * 0.2), y / (size * 0.2), 3, seed);
      g.fillStyle = mixHex(baseHex, base2, Math.min(1, n * 1.2));
      g.fillRect(x, y, 2, 2);
    }
  }

  switch (kind) {
    case "concrete":
    case "brick":
    case "marble": {
      if (kind !== "marble") {
        const rows = kind === "brick" ? 8 : 4;
        const cols = kind === "brick" ? 4 : 2;
        const rh = size / rows;
        const rw = size / cols;
        g.fillStyle = shadeHex(baseHex, -42);
        for (let r = 0; r < rows; r++) {
          g.fillRect(0, r * rh, size, Math.max(1.5, rh * 0.07));
          const off = (r % 2) * (rw / 2);
          for (let c = -1; c <= cols; c++) {
            g.fillRect(c * rw + off, r * rh, Math.max(1.5, rw * 0.06), rh);
          }
        }
      }
      if (kind === "marble") {
        for (let i = 0; i < 28; i++) {
          g.strokeStyle = mixHex(baseHex, "#7c8496", 0.32);
          g.lineWidth = 0.7 + rnd() * 1.2;
          g.beginPath();
          let x = rnd() * size;
          let y = rnd() * size;
          g.moveTo(x, y);
          for (let s = 0; s < 10; s++) {
            x += (rnd() - 0.5) * (size * 0.24);
            y += (rnd() - 0.5) * (size * 0.24);
            g.lineTo(x, y);
          }
          g.stroke();
        }
      }
      break;
    }

    case "wood": {
      for (let y = 0; y < size; y += 3) {
        g.fillStyle = mixHex(baseHex, y % 12 < 6 ? "#ffffff" : "#1f1208", 0.05 + rnd() * 0.06);
        g.fillRect(0, y, size, 3);
      }
      for (let i = 0; i < 9; i++) {
        const y0 = rnd() * size;
        g.strokeStyle = "rgba(0,0,0,0.24)";
        g.lineWidth = 1 + rnd();
        g.beginPath();
        g.moveTo(0, y0);
        for (let x = 0; x <= size; x += 12) {
          g.lineTo(x, y0 + Math.sin(x / 24 + i) * 3.5);
        }
        g.stroke();
      }
      break;
    }

    case "metal": {
      for (let y = 0; y < size; y += 2) {
        g.fillStyle = y % 4 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)";
        g.fillRect(0, y, size, 2);
      }
      g.strokeStyle = shadeHex(baseHex, -40);
      g.lineWidth = 2;
      g.strokeRect(2, 2, size - 4, size - 4);
      break;
    }

    case "gold": {
      for (let i = 0; i < 700; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        g.fillStyle = rnd() > 0.5 ? "rgba(255,244,195,0.22)" : "rgba(140,104,28,0.22)";
        g.fillRect(x, y, 3, 1.5);
      }
      break;
    }

    case "obsidian": {
      g.fillStyle = "#111219";
      g.fillRect(0, 0, size, size);
      for (let i = 0; i < 24; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        const r = 10 + rnd() * 30;
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, "rgba(120,130,175,0.22)");
        grad.addColorStop(1, "rgba(12,13,18,0)");
        g.fillStyle = grad;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      break;
    }

    case "crystal":
    case "ice": {
      g.fillStyle = kind === "ice" ? "#d9ecf7" : baseHex;
      g.globalAlpha = 0.35;
      g.fillRect(0, 0, size, size);
      g.globalAlpha = 1;
      for (let i = 0; i < 24; i++) {
        g.strokeStyle = "rgba(255,255,255,0.28)";
        g.lineWidth = 1 + rnd() * 1.4;
        g.beginPath();
        let x = rnd() * size;
        let y = rnd() * size;
        g.moveTo(x, y);
        for (let s = 0; s < 4; s++) {
          x += (rnd() - 0.5) * 60;
          y += (rnd() - 0.5) * 60;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      break;
    }

    case "tech": {
      g.fillStyle = "#0b0e15";
      g.fillRect(0, 0, size, size);
      const cell = size / 8;
      g.strokeStyle = "rgba(148,163,184,0.22)";
      g.lineWidth = 1;
      for (let i = 0; i <= 8; i++) {
        g.beginPath();
        g.moveTo(i * cell, 0);
        g.lineTo(i * cell, size);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i * cell);
        g.lineTo(size, i * cell);
        g.stroke();
      }
      for (let i = 0; i < 18; i++) {
        const cx = ((rnd() * 8) | 0) * cell;
        const cy = ((rnd() * 8) | 0) * cell;
        g.fillStyle = rnd() > 0.5 ? "rgba(200,164,100,0.45)" : "rgba(76,124,243,0.45)";
        g.fillRect(cx + cell * 0.32, cy + cell * 0.32, cell * 0.36, cell * 0.36);
      }
      break;
    }

    case "sand": {
      for (let i = 0; i < 2400; i++) {
        g.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.13)" : "rgba(0,0,0,0.1)";
        g.fillRect(rnd() * size, rnd() * size, 1.5, 1.5);
      }
      break;
    }

    case "rock": {
      for (let i = 0; i < 42; i++) {
        const x = rnd() * size;
        const y = rnd() * size;
        const r = 8 + rnd() * 24;
        g.fillStyle = mixHex(baseHex, rnd() > 0.5 ? "#ffffff" : "#000000", 0.08);
        g.beginPath();
        for (let a = 0; a < 7; a++) {
          const ang = (a / 7) * Math.PI * 2;
          const rad = r * (0.7 + rnd() * 0.5);
          if (a === 0) g.moveTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
          else g.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad);
        }
        g.closePath();
        g.fill();
      }
      break;
    }

    default:
      break;
  }

  return canvas;
}

export function createThreeProceduralTexture(
  kind: ProceduralTextureKind,
  baseHex: string,
  seed = 11
): THREE.CanvasTexture | null {
  if (!kind) return null;
  const canvas = renderProceduralTextureCanvas(kind, baseHex, seed, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export async function textureCanvasToFile(
  kind: ProceduralTextureKind,
  baseHex: string,
  seed = 11,
  size = 1024
): Promise<File> {
  const canvas = renderProceduralTextureCanvas(kind || "concrete", baseHex, seed, size);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("No se pudo exportar la textura PNG."))),
      "image/png"
    );
  });
  return new File([blob], `textura-${kind || "superficie"}.png`, {
    type: "image/png",
  });
}

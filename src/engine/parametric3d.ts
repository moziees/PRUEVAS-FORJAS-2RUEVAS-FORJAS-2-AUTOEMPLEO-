import * as THREE from "three";
import { fbm2d, mulberry32 } from "./proceduralTextures";
import type { Scene3DObjectSpec, Scene3DSettings, Scene3DShapeKind } from "../types/studio";

export interface ParamField {
  key: string;
  label: string;
  kind?: "range" | "select";
  min?: number;
  max?: number;
  step?: number;
  def: number | string;
  options?: { id: string; label: string }[];
}

export const PARAMETRIC_SHAPES: {
  kind: Scene3DShapeKind;
  label: string;
  defaultParams: Record<string, number | string>;
  fields: ParamField[];
}[] = [
  {
    kind: "box",
    label: "Cubo / Bloque",
    defaultParams: { w: 0.9, h: 0.9, d: 0.9 },
    fields: [
      { key: "w", label: "Ancho", min: 0.2, max: 3.5, step: 0.1, def: 0.9 },
      { key: "h", label: "Alto", min: 0.2, max: 3.5, step: 0.1, def: 0.9 },
      { key: "d", label: "Fondo", min: 0.2, max: 3.5, step: 0.1, def: 0.9 },
    ],
  },
  {
    kind: "sphere",
    label: "Esfera",
    defaultParams: { r: 0.5, seg: 28 },
    fields: [
      { key: "r", label: "Radio", min: 0.15, max: 2.0, step: 0.05, def: 0.5 },
      { key: "seg", label: "Segmentos", min: 8, max: 48, step: 2, def: 28 },
    ],
  },
  {
    kind: "cylinder",
    label: "Cilindro",
    defaultParams: { rt: 0.4, rb: 0.4, h: 1.0, seg: 32 },
    fields: [
      { key: "rt", label: "Radio sup.", min: 0, max: 1.8, step: 0.05, def: 0.4 },
      { key: "rb", label: "Radio inf.", min: 0.1, max: 1.8, step: 0.05, def: 0.4 },
      { key: "h", label: "Alto", min: 0.2, max: 3.5, step: 0.1, def: 1.0 },
    ],
  },
  {
    kind: "cone",
    label: "Cono",
    defaultParams: { r: 0.45, h: 1.0, seg: 32 },
    fields: [
      { key: "r", label: "Radio", min: 0.15, max: 1.8, step: 0.05, def: 0.45 },
      { key: "h", label: "Alto", min: 0.2, max: 3.5, step: 0.1, def: 1.0 },
    ],
  },
  {
    kind: "torus",
    label: "Anillo / Toro",
    defaultParams: { R: 0.45, tube: 0.14, arc: 360 },
    fields: [
      { key: "R", label: "Radio mayor", min: 0.2, max: 2.0, step: 0.05, def: 0.45 },
      { key: "tube", label: "Grosor", min: 0.04, max: 0.6, step: 0.02, def: 0.14 },
      { key: "arc", label: "Arco (°)", min: 60, max: 360, step: 15, def: 360 },
    ],
  },
  {
    kind: "capsule",
    label: "Cápsula",
    defaultParams: { r: 0.28, len: 0.6 },
    fields: [
      { key: "r", label: "Radio", min: 0.12, max: 1.2, step: 0.04, def: 0.28 },
      { key: "len", label: "Largo", min: 0.1, max: 2.5, step: 0.1, def: 0.6 },
    ],
  },
  {
    kind: "plane",
    label: "Lámina / Plano",
    defaultParams: { w: 1.8, h: 1.8 },
    fields: [
      { key: "w", label: "Ancho", min: 0.4, max: 6.0, step: 0.2, def: 1.8 },
      { key: "h", label: "Alto", min: 0.4, max: 6.0, step: 0.2, def: 1.8 },
    ],
  },
  {
    kind: "extrude",
    label: "Extruir forma",
    defaultParams: { shape: "polygon", size: 0.55, points: 6, depth: 0.35, bevel: 0.05 },
    fields: [
      {
        key: "shape",
        label: "Perfil",
        kind: "select",
        def: "polygon",
        options: [
          { id: "polygon", label: "Polígono" },
          { id: "star", label: "Estrella" },
          { id: "cross", label: "Cruz técnica" },
        ],
      },
      { key: "points", label: "Lados / puntas", min: 3, max: 12, step: 1, def: 6 },
      { key: "depth", label: "Extrusión", min: 0.08, max: 2.0, step: 0.05, def: 0.35 },
      { key: "bevel", label: "Bisel", min: 0, max: 0.2, step: 0.02, def: 0.05 },
    ],
  },
  {
    kind: "lathe",
    label: "Torno / Vasija",
    defaultParams: { preset: "jarron", scale: 0.7, seg: 36 },
    fields: [
      {
        key: "preset",
        label: "Perfil de torno",
        kind: "select",
        def: "jarron",
        options: [
          { id: "jarron", label: "Jarrón" },
          { id: "botella", label: "Botella" },
          { id: "vaso", label: "Vaso" },
          { id: "peon", label: "Monolito / Peón" },
          { id: "plato", label: "Plato" },
        ],
      },
      { key: "scale", label: "Altura perfil", min: 0.3, max: 1.8, step: 0.05, def: 0.7 },
      { key: "seg", label: "Segmentos", min: 12, max: 72, step: 4, def: 36 },
    ],
  },
  {
    kind: "gear",
    label: "Engranaje",
    defaultParams: { teeth: 14, radius: 0.55, toothH: 0.12, thickness: 0.2, holeR: 0.18 },
    fields: [
      { key: "teeth", label: "Dientes", min: 6, max: 32, step: 1, def: 14 },
      { key: "radius", label: "Radio", min: 0.25, max: 1.4, step: 0.05, def: 0.55 },
      { key: "thickness", label: "Grosor", min: 0.06, max: 0.8, step: 0.02, def: 0.2 },
      { key: "holeR", label: "Eje interior", min: 0, max: 0.8, step: 0.02, def: 0.18 },
    ],
  },
  {
    kind: "spring",
    label: "Hélice / Muelle",
    defaultParams: { R: 0.38, wire: 0.07, turns: 5, h: 1.2 },
    fields: [
      { key: "R", label: "Radio espira", min: 0.15, max: 1.2, step: 0.05, def: 0.38 },
      { key: "turns", label: "Vueltas", min: 2, max: 14, step: 1, def: 5 },
      { key: "h", label: "Altura", min: 0.4, max: 2.8, step: 0.1, def: 1.2 },
    ],
  },
  {
    kind: "terrain",
    label: "Relieve / Terreno",
    defaultParams: { size: 3.2, seg: 36, height: 0.8, rough: 1.1, seed: 7 },
    fields: [
      { key: "size", label: "Extensión", min: 1.2, max: 8.0, step: 0.2, def: 3.2 },
      { key: "height", label: "Elevación", min: 0.1, max: 2.4, step: 0.1, def: 0.8 },
      { key: "rough", label: "Frecuencia", min: 0.4, max: 2.5, step: 0.1, def: 1.1 },
      { key: "seed", label: "Semilla", min: 1, max: 99, step: 1, def: 7 },
    ],
  },
  {
    kind: "rock",
    label: "Roca / Mineral",
    defaultParams: { r: 0.55, detail: 1, jitter: 0.38, seed: 3 },
    fields: [
      { key: "r", label: "Radio", min: 0.2, max: 1.6, step: 0.05, def: 0.55 },
      { key: "detail", label: "Facetado", min: 0, max: 3, step: 1, def: 1 },
      { key: "jitter", label: "Irregularidad", min: 0.05, max: 0.8, step: 0.05, def: 0.38 },
      { key: "seed", label: "Semilla", min: 1, max: 99, step: 1, def: 3 },
    ],
  },
];

const LATHE_PRESETS: Record<string, [number, number][]> = {
  vaso: [[0, 0], [0.55, 0], [0.6, 0.05], [0.65, 0.5], [0.7, 1], [0.72, 1.05], [0.62, 1.05], [0.58, 0.5], [0.5, 0.1], [0, 0.1]],
  botella: [[0, 0], [0.5, 0], [0.55, 0.05], [0.55, 0.9], [0.45, 1.1], [0.2, 1.3], [0.18, 1.6], [0.22, 1.65], [0.22, 1.8], [0.16, 1.85], [0, 1.85]],
  jarron: [[0, 0], [0.45, 0], [0.6, 0.1], [0.75, 0.5], [0.7, 0.9], [0.45, 1.2], [0.35, 1.35], [0.4, 1.5], [0.5, 1.55], [0.45, 1.6], [0.3, 1.58]],
  peon: [[0, 0], [0.6, 0], [0.6, 0.08], [0.35, 0.15], [0.25, 0.5], [0.3, 0.7], [0.45, 0.85], [0.45, 1], [0.2, 1.05], [0.32, 1.15], [0.35, 1.35], [0.25, 1.55], [0, 1.65]],
  plato: [[0, 0], [0.7, 0], [0.9, 0.05], [1, 0.15], [1, 0.2], [0.9, 0.22], [0.75, 0.12], [0, 0.1]],
};

function strHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}

export function buildParametricGeometry(
  kind: Scene3DShapeKind,
  rawParams?: Record<string, number | string>
): THREE.BufferGeometry {
  const schema = PARAMETRIC_SHAPES.find((s) => s.kind === kind);
  const p: Record<string, number | string> = {
    ...(schema?.defaultParams ?? {}),
    ...(rawParams ?? {}),
  };
  const num = (k: string, fallback: number) => {
    const v = Number(p[k]);
    return Number.isFinite(v) ? v : fallback;
  };

  switch (kind) {
    case "sphere":
      return new THREE.SphereGeometry(num("r", 0.5), num("seg", 28), Math.max(8, Math.round(num("seg", 28) * 0.7)));
    case "cylinder":
      return new THREE.CylinderGeometry(num("rt", 0.4), num("rb", 0.4), num("h", 1.0), num("seg", 32));
    case "cone":
      return new THREE.ConeGeometry(num("r", 0.45), num("h", 1.0), num("seg", 32));
    case "torus":
      return new THREE.TorusGeometry(
        num("R", 0.45),
        num("tube", 0.14),
        20,
        48,
        (num("arc", 360) * Math.PI) / 180
      );
    case "capsule":
      return new THREE.CapsuleGeometry(num("r", 0.28), num("len", 0.6), 12, 24);
    case "plane": {
      const geo = new THREE.PlaneGeometry(num("w", 1.8), num("h", 1.8), 1, 1);
      return geo;
    }
    case "extrude": {
      const shapeKind = String(p.shape || "polygon");
      const size = num("size", 0.55);
      const ptsCount = Math.max(3, Math.round(num("points", 6)));
      const shape = new THREE.Shape();
      if (shapeKind === "cross") {
        const a = size;
        const b = size * 0.34;
        const pts: [number, number][] = [
          [-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b],
          [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b],
        ];
        pts.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
        shape.closePath();
      } else if (shapeKind === "star") {
        for (let i = 0; i < ptsCount * 2; i++) {
          const ang = (i / (ptsCount * 2)) * Math.PI * 2 - Math.PI / 2;
          const r = i % 2 ? size * 0.45 : size;
          const x = Math.cos(ang) * r;
          const y = Math.sin(ang) * r;
          if (i === 0) shape.moveTo(x, y);
          else shape.lineTo(x, y);
        }
        shape.closePath();
      } else {
        for (let i = 0; i < ptsCount; i++) {
          const ang = (i / ptsCount) * Math.PI * 2 - Math.PI / 2;
          const x = Math.cos(ang) * size;
          const y = Math.sin(ang) * size;
          if (i === 0) shape.moveTo(x, y);
          else shape.lineTo(x, y);
        }
        shape.closePath();
      }
      const bevel = num("bevel", 0.05);
      const g = new THREE.ExtrudeGeometry(shape, {
        depth: num("depth", 0.35),
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel * 0.8,
        bevelSegments: 2,
      });
      g.center();
      return g;
    }
    case "lathe": {
      const presetKey = String(p.preset || "jarron");
      const pairs = LATHE_PRESETS[presetKey] || LATHE_PRESETS.jarron;
      const sc = num("scale", 0.7);
      const pts = pairs.map(([r, y]) => new THREE.Vector2(Math.max(0, r) * sc, y * sc));
      const g = new THREE.LatheGeometry(pts, Math.max(8, Math.round(num("seg", 36))));
      g.center();
      return g;
    }
    case "gear": {
      const teeth = Math.max(5, Math.round(num("teeth", 14)));
      const R = num("radius", 0.55);
      const toothH = num("toothH", 0.12);
      const thickness = num("thickness", 0.2);
      const holeR = num("holeR", 0.18);
      const shape = new THREE.Shape();
      const w = (Math.PI * 2) / teeth;
      for (let i = 0; i < teeth; i++) {
        const a = i * w;
        const seq: [number, number][] = [
          [a, R],
          [a + w * 0.3, R],
          [a + w * 0.38, R + toothH],
          [a + w * 0.62, R + toothH],
          [a + w * 0.7, R],
          [a + w, R],
        ];
        seq.forEach(([ang, rad], j) => {
          const x = Math.cos(ang) * rad;
          const y = Math.sin(ang) * rad;
          if (i === 0 && j === 0) shape.moveTo(x, y);
          else shape.lineTo(x, y);
        });
      }
      shape.closePath();
      if (holeR > 0.02) {
        const hole = new THREE.Path();
        hole.absarc(0, 0, Math.min(holeR, R * 0.85), 0, Math.PI * 2, true);
        shape.holes.push(hole);
      }
      const g = new THREE.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 1,
      });
      g.center();
      return g;
    }
    case "spring": {
      const turns = Math.max(1, Math.round(num("turns", 5)));
      const R = num("R", 0.38);
      const wire = num("wire", 0.07);
      const h = num("h", 1.2);
      const n = Math.max(24, turns * 24);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const a = t * turns * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * R, t * h - h / 2, Math.sin(a) * R));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, wire, 10, false);
    }
    case "terrain": {
      const size = num("size", 3.2);
      const seg = Math.max(8, Math.round(num("seg", 36)));
      const height = num("height", 0.8);
      const rough = num("rough", 1.1);
      const seed = Math.round(num("seed", 7));
      const g = new THREE.PlaneGeometry(size, size, seg, seg);
      g.rotateX(-Math.PI / 2);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const elev = fbm2d(x * 0.45 * rough + 10, z * 0.45 * rough + 10, 4, seed) * height;
        pos.setY(i, elev - height * 0.35);
      }
      g.computeVertexNormals();
      return g;
    }
    case "rock": {
      const r = num("r", 0.55);
      const detail = Math.max(0, Math.min(3, Math.round(num("detail", 1))));
      const jitter = num("jitter", 0.38);
      const seed = Math.round(num("seed", 3));
      const g = new THREE.IcosahedronGeometry(r, detail);
      const pos = g.attributes.position;
      const seen: Record<string, [number, number, number]> = {};
      const jit = jitter * r * 0.45;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const key = `${vx.toFixed(3)},${vy.toFixed(3)},${vz.toFixed(3)}`;
        if (!seen[key]) {
          const rnd = mulberry32(seed + strHash(key));
          seen[key] = [(rnd() - 0.5) * 2 * jit, (rnd() - 0.5) * 2 * jit, (rnd() - 0.5) * 2 * jit];
        }
        const d = seen[key];
        pos.setXYZ(i, vx + d[0], vy + d[1], vz + d[2]);
      }
      g.computeVertexNormals();
      return g;
    }
    case "box":
    default:
      return new THREE.BoxGeometry(num("w", 0.9), num("h", 0.9), num("d", 0.9));
  }
}

export function buildStandalone3DHtml(
  title: string,
  settings: Scene3DSettings,
  objects: Scene3DObjectSpec[]
): string {
  const safeTitle = title.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const serialized = JSON.stringify({
    preset: settings.preset,
    backdropColor: settings.backdropColor,
    accentColor: settings.accentColor,
    exposure: settings.exposure,
    objects,
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${safeTitle} — Experiencia 3D Interactiva</title>
<style>
  html,body{margin:0;height:100%;overflow:hidden;background:#090A0D;color:#F2F3F5;font-family:system-ui,-apple-system,sans-serif}
  #hud{position:fixed;top:16px;left:16px;right:16px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;font-size:12px}
  .pill{background:rgba(17,19,24,0.85);border:1px solid #272B36;padding:8px 12px;border-radius:6px;backdrop-filter:blur(6px)}
  #hint{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:rgba(17,19,24,0.88);border:1px solid #272B36;padding:8px 14px;border-radius:6px;font-size:12px;color:#9CA3AF}
</style>
</head>
<body>
<div id="hud">
  <div class="pill"><strong>${safeTitle}</strong></div>
  <div class="pill" id="score">Balizas: 0 / 6</div>
</div>
<div id="hint">WASD o Flechas para desplazarte · Espacio para saltar · Arrastra con ratón para mirar</div>
<script type="module">
import * as THREE from 'https://unpkg.com/three@0.170.0/build/three.module.js';
const CFG = ${serialized};
const scene = new THREE.Scene();
scene.background = new THREE.Color(CFG.backdropColor || '#0B0C10');
scene.fog = new THREE.Fog(scene.background, 9, 26);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = CFG.exposure || 1.05;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdbeafe, 0x161820, 0.7));
const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
key.position.set(5, 8, 5);
key.castShadow = true;
scene.add(key);
const rim = new THREE.PointLight(CFG.accentColor || '#C8A464', 4, 16);
rim.position.set(-3, 3, -3);
scene.add(rim);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(18, 64),
  new THREE.MeshStandardMaterial({ color: 0x111319, roughness: 0.8, metalness: 0.15 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const accentMat = new THREE.MeshStandardMaterial({ color: CFG.accentColor || '#C8A464', metalness: 0.85, roughness: 0.22 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x151821, metalness: 0.45, roughness: 0.35 });
const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.26, 48), darkMat);
podium.position.y = 0.13; podium.receiveShadow = true; scene.add(podium);
const centerPiece = new THREE.Mesh(new THREE.TorusKnotGeometry(0.45, 0.13, 96, 20), accentMat);
centerPiece.position.y = 1.2; centerPiece.castShadow = true; scene.add(centerPiece);

CFG.objects.forEach((o) => {
  let g;
  if (o.kind === 'sphere') g = new THREE.SphereGeometry(0.48, 28, 20);
  else if (o.kind === 'cylinder') g = new THREE.CylinderGeometry(0.4, 0.4, 0.95, 28);
  else if (o.kind === 'cone') g = new THREE.ConeGeometry(0.44, 1.0, 28);
  else if (o.kind === 'torus') g = new THREE.TorusGeometry(0.42, 0.13, 18, 42);
  else g = new THREE.BoxGeometry(0.85, 0.85, 0.85);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: o.color, metalness: o.metalness, roughness: o.roughness }));
  m.position.set(o.x, o.y, o.z);
  m.scale.setScalar(o.scale || 1);
  m.rotation.y = o.rotY || 0;
  m.castShadow = true;
  scene.add(m);
});

const beacons = [];
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2;
  const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
  b.position.set(Math.cos(a) * 4.2, 0.9, Math.sin(a) * 4.2);
  scene.add(b);
  beacons.push(b);
}

const player = { x: 0, y: 1.4, z: 5.5, vy: 0, yaw: 0, pitch: -0.1 };
const keys = {};
addEventListener('keydown', (e) => (keys[e.code] = true));
addEventListener('keyup', (e) => (keys[e.code] = false));
let drag = false, lx = 0, ly = 0;
addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; ly = e.clientY; });
addEventListener('pointerup', () => (drag = false));
addEventListener('pointermove', (e) => {
  if (!drag) return;
  player.yaw -= (e.clientX - lx) * 0.005;
  player.pitch = Math.max(-0.8, Math.min(0.8, player.pitch - (e.clientY - ly) * 0.004));
  lx = e.clientX; ly = e.clientY;
});
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

let score = 0;
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  const strafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const spd = 4.6 * dt;
  player.x += (-Math.sin(player.yaw) * fwd + Math.cos(player.yaw) * strafe) * spd;
  player.z += (-Math.cos(player.yaw) * fwd - Math.sin(player.yaw) * strafe) * spd;
  if (keys.Space && player.y <= 1.42) player.vy = 5.4;
  player.vy -= 14 * dt;
  player.y = Math.max(1.4, player.y + player.vy * dt);
  if (player.y <= 1.4) player.vy = 0;

  camera.position.set(player.x, player.y, player.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  centerPiece.rotation.y += dt * 0.7;
  beacons.forEach((b) => {
    if (!b.visible) return;
    b.rotation.y += dt * 1.8;
    const dx = b.position.x - player.x, dz = b.position.z - player.z;
    if (dx * dx + dz * dz < 1.3) {
      b.visible = false;
      score++;
      document.getElementById('score').textContent = score >= 6 ? 'Completado (6 / 6)' : 'Balizas: ' + score + ' / 6';
    }
  });
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
</script>
</body>
</html>`;
}

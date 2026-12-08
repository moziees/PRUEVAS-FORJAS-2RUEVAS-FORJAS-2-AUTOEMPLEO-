import {
  buildAsciiTiles,
  defaultGame3D,
  defaultGameLifecycle,
  defaultPixel2D,
  uid,
} from "./presets";
import type { GameSfxName } from "../engine/gameAudio";
import type {
  CalicoCharacter,
  CalicoSkit,
  EditorialPaletteId,
  GameLifecycleConfig,
  GameMusicPreset,
  MotorWebappData,
  MundoEntry,
  MusicSequencerProject,
  NarraCharacter,
  NarraSceneNode,
  OficioDocData,
  Pixel2DGameMode,
  Pixel2DLevel,
  Pixel2DSprite,
  PubliForgeProject,
  Scene3DObjectSpec,
  SlideLayoutId,
  WebtoonActor,
  WebtoonBubble,
} from "../types/studio";

// ============================================================
// 1. BIBLIOTECA DE PREFABS 3D MULTI-PIEZA (Juegos & Escena 3D)
// ============================================================
export type Prefab3DCategory =
  | "Vehículos"
  | "Personajes & Jefes"
  | "Arquitectura"
  | "Naturaleza"
  | "Armas & Botín";

export interface Prefab3DEntry {
  id: string;
  name: string;
  category: Prefab3DCategory;
  description: string;
  accent: string;
  build: (offset?: { x: number; y: number; z: number }) => Scene3DObjectSpec[];
}

function p3(
  name: string,
  kind: Scene3DObjectSpec["kind"],
  x: number,
  y: number,
  z: number,
  scale: number,
  color: string,
  opts?: Partial<Scene3DObjectSpec>
): Scene3DObjectSpec {
  return {
    id: uid("pref3d"),
    name,
    kind,
    x,
    y,
    z,
    scale,
    rotY: opts?.rotY ?? 0,
    rotX: opts?.rotX ?? 0,
    rotZ: opts?.rotZ ?? 0,
    color,
    metalness: opts?.metalness ?? 0.35,
    roughness: opts?.roughness ?? 0.45,
    emissive: opts?.emissive ?? "#000000",
    textureKind: opts?.textureKind ?? "",
    params: opts?.params,
  };
}

export const PREFAB_3D_LIBRARY: Prefab3DEntry[] = [
  {
    id: "p3d-sport-car",
    name: "Coche Turbo Deportivo",
    category: "Vehículos",
    description: "Chasis aerodinámico, cabina acristalada, 4 ruedas y alerón trasero.",
    accent: "#EF4444",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Chasis Deportivo", "box", off.x, off.y + 0.45, off.z, 1.35, "#DC2626", { metalness: 0.72, roughness: 0.22, textureKind: "metal" }),
      p3("Cabina Cristal", "box", off.x, off.y + 0.92, off.z - 0.1, 0.78, "#38BDF8", { metalness: 0.9, roughness: 0.08, emissive: "#0C4A6E" }),
      p3("Rueda Del. Izq", "cylinder", off.x - 0.85, off.y + 0.28, off.z + 0.72, 0.32, "#111827", { rotZ: Math.PI / 2, roughness: 0.85 }),
      p3("Rueda Del. Der", "cylinder", off.x + 0.85, off.y + 0.28, off.z + 0.72, 0.32, "#111827", { rotZ: Math.PI / 2, roughness: 0.85 }),
      p3("Rueda Tras. Izq", "cylinder", off.x - 0.85, off.y + 0.28, off.z - 0.72, 0.32, "#111827", { rotZ: Math.PI / 2, roughness: 0.85 }),
      p3("Rueda Tras. Der", "cylinder", off.x + 0.85, off.y + 0.28, off.z - 0.72, 0.32, "#111827", { rotZ: Math.PI / 2, roughness: 0.85 }),
    ],
  },
  {
    id: "p3d-tank",
    name: "Tanque Blindado",
    category: "Vehículos",
    description: "Orugas pesadas, casco militar y torreta giratoria con cañón.",
    accent: "#65A30D",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Casco Blindado", "box", off.x, off.y + 0.55, off.z, 1.45, "#3F6212", { metalness: 0.65, roughness: 0.42, textureKind: "metal" }),
      p3("Torreta", "cylinder", off.x, off.y + 1.15, off.z, 0.85, "#4D7C0F", { metalness: 0.7, roughness: 0.35 }),
      p3("Cañón Principal", "cylinder", off.x, off.y + 1.2, off.z + 1.15, 0.28, "#1E293B", { rotX: Math.PI / 2, metalness: 0.85, roughness: 0.2 }),
      p3("Oruga Izquierda", "box", off.x - 0.9, off.y + 0.3, off.z, 0.55, "#18181B", { roughness: 0.88 }),
      p3("Oruga Derecha", "box", off.x + 0.9, off.y + 0.3, off.z, 0.55, "#18181B", { roughness: 0.88 }),
    ],
  },
  {
    id: "p3d-starfighter",
    name: "Caza Estelar",
    category: "Vehículos",
    description: "Fuselaje espacial, alas delta y propulsores de plasma azul.",
    accent: "#38BDF8",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Fuselaje Caza", "cone", off.x, off.y + 1.2, off.z, 0.9, "#E2E8F0", { rotX: Math.PI / 2, metalness: 0.78, roughness: 0.22, textureKind: "tech" }),
      p3("Ala Delta", "box", off.x, off.y + 1.12, off.z - 0.25, 1.8, "#334155", { metalness: 0.65, roughness: 0.32 }),
      p3("Cabina Piloto", "sphere", off.x, off.y + 1.42, off.z + 0.2, 0.42, "#38BDF8", { emissive: "#0284C7", metalness: 0.85, roughness: 0.1 }),
      p3("Reactor Plasma", "torus", off.x, off.y + 1.15, off.z - 1.1, 0.45, "#22D3EE", { emissive: "#06B6D4" }),
    ],
  },
  {
    id: "p3d-pirate-ship",
    name: "Navío / Barco",
    category: "Vehículos",
    description: "Casco de madera naval, mástil principal y cofa con vela.",
    accent: "#B45309",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Casco Madera", "box", off.x, off.y + 0.5, off.z, 1.5, "#78350F", { roughness: 0.78, textureKind: "wood" }),
      p3("Proa", "cone", off.x, off.y + 0.65, off.z + 1.35, 0.78, "#92400E", { rotX: Math.PI / 2, textureKind: "wood" }),
      p3("Mástil Central", "cylinder", off.x, off.y + 2.0, off.z, 0.22, "#451A03", { textureKind: "wood" }),
      p3("Vela Mayor", "plane", off.x, off.y + 2.15, off.z + 0.2, 1.5, "#F5F5F4", { roughness: 0.9 }),
    ],
  },
  {
    id: "p3d-mecha",
    name: "Robot Mecha Titán",
    category: "Personajes & Jefes",
    description: "Torso blindado, visor luminoso, hombreras articuladas y cañón.",
    accent: "#F59E0B",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Torso Mecha", "box", off.x, off.y + 1.6, off.z, 0.95, "#334155", { metalness: 0.75, roughness: 0.28, textureKind: "tech" }),
      p3("Cabeza Visor", "box", off.x, off.y + 2.45, off.z, 0.48, "#F59E0B", { emissive: "#D97706", metalness: 0.6 }),
      p3("Pierna Izq", "capsule", off.x - 0.36, off.y + 0.68, off.z, 0.42, "#1E293B", { metalness: 0.7 }),
      p3("Pierna Der", "capsule", off.x + 0.36, off.y + 0.68, off.z, 0.42, "#1E293B", { metalness: 0.7 }),
      p3("Brazo Cañón", "cylinder", off.x + 0.82, off.y + 1.65, off.z + 0.25, 0.32, "#EAB308", { rotX: Math.PI / 2, emissive: "#854D0E" }),
      p3("Escudo Izq", "box", off.x - 0.82, off.y + 1.65, off.z, 0.38, "#0EA5E9", { emissive: "#0369A1" }),
    ],
  },
  {
    id: "p3d-knight",
    name: "Caballero Guardián",
    category: "Personajes & Jefes",
    description: "Armadura plateada, yelmo con penacho dorado, espada y escudo.",
    accent: "#C8A464",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Coraza Plata", "capsule", off.x, off.y + 1.2, off.z, 0.75, "#CBD5E1", { metalness: 0.85, roughness: 0.24 }),
      p3("Yelmo Real", "sphere", off.x, off.y + 2.1, off.z, 0.44, "#94A3B8", { metalness: 0.9, roughness: 0.2 }),
      p3("Penacho Dorado", "cone", off.x, off.y + 2.55, off.z, 0.24, "#EAB308", { metalness: 0.6, emissive: "#713F12" }),
      p3("Escudo Real", "box", off.x - 0.68, off.y + 1.35, off.z + 0.15, 0.46, "#1D4ED8", { metalness: 0.55 }),
      p3("Espada", "cone", off.x + 0.68, off.y + 1.65, off.z + 0.25, 0.22, "#F8FAFC", { metalness: 0.95 }),
    ],
  },
  {
    id: "p3d-dragon-boss",
    name: "Dragón Jefe Oscuro",
    category: "Personajes & Jefes",
    description: "Bestia alada con cuernos dorados, alas desplegadas y núcleo ígneo.",
    accent: "#EF4444",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Cuerpo Dragón", "capsule", off.x, off.y + 1.4, off.z, 1.1, "#450A0A", { metalness: 0.4, roughness: 0.5, textureKind: "obsidian" }),
      p3("Cráneo Ígneo", "box", off.x, off.y + 2.45, off.z + 0.5, 0.68, "#991B1B", { emissive: "#7F1D1D" }),
      p3("Ala Izquierda", "cone", off.x - 1.3, off.y + 2.1, off.z - 0.15, 0.95, "#7F1D1D", { rotZ: 1.1 }),
      p3("Ala Derecha", "cone", off.x + 1.3, off.y + 2.1, off.z - 0.15, 0.95, "#7F1D1D", { rotZ: -1.1 }),
      p3("Núcleo Fuego", "sphere", off.x, off.y + 1.6, off.z + 0.62, 0.34, "#F97316", { emissive: "#EA580C" }),
    ],
  },
  {
    id: "p3d-pet-cat",
    name: "Mascota Guardiana",
    category: "Personajes & Jefes",
    description: "Compañero estilizado con orejas triangulares, ojos luminosos y cola.",
    accent: "#F472B6",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Cuerpo Mascota", "capsule", off.x, off.y + 0.55, off.z, 0.5, "#F9A8D4", { roughness: 0.6 }),
      p3("Cabeza", "sphere", off.x, off.y + 1.15, off.z + 0.1, 0.42, "#FBCFE8", { roughness: 0.5 }),
      p3("Oreja Izq", "cone", off.x - 0.25, off.y + 1.55, off.z + 0.1, 0.18, "#EC4899"),
      p3("Oreja Der", "cone", off.x + 0.25, off.y + 1.55, off.z + 0.1, 0.18, "#EC4899"),
      p3("Collar Gem", "torus", off.x, off.y + 0.85, off.z + 0.08, 0.34, "#FACC15", { emissive: "#CA8A04" }),
    ],
  },
  {
    id: "p3d-medieval-tower",
    name: "Torre Medieval Fortificada",
    category: "Arquitectura",
    description: "Torre cilíndrica de piedra con almenas, tejado cónico y antorcha.",
    accent: "#94A3B8",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Base Piedra", "cylinder", off.x, off.y + 1.5, off.z, 1.3, "#64748B", { roughness: 0.88, textureKind: "brick" }),
      p3("Tejado Cónico", "cone", off.x, off.y + 3.4, off.z, 1.45, "#7F1D1D", { roughness: 0.72 }),
      p3("Puerta Madera", "box", off.x, off.y + 0.65, off.z + 1.15, 0.6, "#451A03", { textureKind: "wood" }),
      p3("Baliza Antorcha", "sphere", off.x, off.y + 4.35, off.z, 0.25, "#F59E0B", { emissive: "#EA580C" }),
    ],
  },
  {
    id: "p3d-temple-ruins",
    name: "Templo / Ruinas Antiguas",
    category: "Arquitectura",
    description: "Escalinata de mármol, cuatro columnas dóricas y altar central.",
    accent: "#D4A373",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Podio Mármol", "box", off.x, off.y + 0.25, off.z, 2.2, "#E7E5E4", { roughness: 0.7, textureKind: "marble" }),
      p3("Columna NO", "cylinder", off.x - 1.2, off.y + 1.55, off.z - 1.2, 0.38, "#D6D3D1", { textureKind: "marble" }),
      p3("Columna NE", "cylinder", off.x + 1.2, off.y + 1.55, off.z - 1.2, 0.38, "#D6D3D1", { textureKind: "marble" }),
      p3("Columna SO", "cylinder", off.x - 1.2, off.y + 1.55, off.z + 1.2, 0.38, "#D6D3D1", { textureKind: "marble" }),
      p3("Columna SE", "cylinder", off.x + 1.2, off.y + 1.55, off.z + 1.2, 0.38, "#D6D3D1", { textureKind: "marble" }),
      p3("Reliquia Altar", "torus", off.x, off.y + 1.15, off.z, 0.45, "#EAB308", { emissive: "#B45309", metalness: 0.85 }),
    ],
  },
  {
    id: "p3d-neon-skyscraper",
    name: "Rascacielos Cyber",
    category: "Arquitectura",
    description: "Edificio futurista con bandas luminosas cian/magenta y antena.",
    accent: "#22D3EE",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Torre Obsidiana", "box", off.x, off.y + 2.2, off.z, 1.5, "#0F172A", { metalness: 0.78, roughness: 0.2, textureKind: "tech" }),
      p3("Anillo Neón Cian", "box", off.x, off.y + 3.2, off.z, 1.58, "#06B6D4", { emissive: "#0891B2" }),
      p3("Anillo Neón Rosa", "box", off.x, off.y + 1.4, off.z, 1.58, "#EC4899", { emissive: "#DB2777" }),
      p3("Antena Transmisión", "cylinder", off.x, off.y + 4.35, off.z, 0.16, "#E2E8F0", { emissive: "#38BDF8" }),
    ],
  },
  {
    id: "p3d-portal-gate",
    name: "Portal Dimensional",
    category: "Arquitectura",
    description: "Arco de energía rotatoria y pilares rúnicos para cambio de nivel.",
    accent: "#A855F7",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Base Portal", "cylinder", off.x, off.y + 0.18, off.z, 1.4, "#1E1B4B", { textureKind: "obsidian" }),
      p3("Pilar Izq", "box", off.x - 1.15, off.y + 1.5, off.z, 0.42, "#4C1D95", { textureKind: "crystal" }),
      p3("Pilar Der", "box", off.x + 1.15, off.y + 1.5, off.z, 0.42, "#4C1D95", { textureKind: "crystal" }),
      p3("Anillo Vórtice", "torus", off.x, off.y + 1.75, off.z, 1.05, "#C084FC", { emissive: "#9333EA" }),
    ],
  },
  {
    id: "p3d-defense-turret",
    name: "Torreta Defensiva Auto",
    category: "Arquitectura",
    description: "Trípode mecánico con radar superior y cañones gemelos de plasma.",
    accent: "#38BDF8",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Pedestal Acero", "cone", off.x, off.y + 0.65, off.z, 0.8, "#334155", { metalness: 0.8, textureKind: "metal" }),
      p3("Cabeza Torreta", "sphere", off.x, off.y + 1.35, off.z, 0.52, "#475569", { metalness: 0.75 }),
      p3("Cañón Plasma", "cylinder", off.x, off.y + 1.38, off.z + 0.68, 0.22, "#38BDF8", { rotX: Math.PI / 2, emissive: "#0284C7" }),
    ],
  },
  {
    id: "p3d-forest-tree",
    name: "Árbol Frondoso",
    category: "Naturaleza",
    description: "Tronco rugoso con triple copa escalonada para bosques y selvas.",
    accent: "#22C55E",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Tronco", "cylinder", off.x, off.y + 0.9, off.z, 0.36, "#5C3A21", { roughness: 0.92, textureKind: "wood" }),
      p3("Copa Baja", "sphere", off.x, off.y + 2.0, off.z, 1.05, "#15803D", { roughness: 0.85 }),
      p3("Copa Alta", "sphere", off.x + 0.25, off.y + 2.65, off.z - 0.1, 0.78, "#22C55E", { roughness: 0.8 }),
    ],
  },
  {
    id: "p3d-crystal-cluster",
    name: "Cúmulo de Cristales",
    category: "Naturaleza",
    description: "Rocas minerales con picos energéticos brillantes de cueva.",
    accent: "#818CF8",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Base Roca", "rock", off.x, off.y + 0.4, off.z, 1.05, "#334155", { textureKind: "rock", roughness: 0.9 }),
      p3("Cristal Mayor", "cone", off.x, off.y + 1.2, off.z, 0.45, "#818CF8", { emissive: "#4F46E5", metalness: 0.55, textureKind: "crystal" }),
      p3("Cristal Lateral", "cone", off.x + 0.55, off.y + 0.95, off.z + 0.2, 0.34, "#38BDF8", { rotZ: -0.45, emissive: "#0284C7", textureKind: "crystal" }),
    ],
  },
  {
    id: "p3d-treasure-chest",
    name: "Cofre del Tesoro",
    category: "Armas & Botín",
    description: "Cofre de roble con herrajes dorados y gema brillante superior.",
    accent: "#FACC15",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Caja Cofre", "box", off.x, off.y + 0.45, off.z, 0.95, "#78350F", { textureKind: "wood", roughness: 0.7 }),
      p3("Tapa Curva", "cylinder", off.x, off.y + 0.88, off.z, 0.52, "#92400E", { rotZ: Math.PI / 2, textureKind: "wood" }),
      p3("Cerradura Oro", "box", off.x, off.y + 0.68, off.z + 0.48, 0.24, "#FACC15", { metalness: 0.9, emissive: "#A16207" }),
    ],
  },
  {
    id: "p3d-plasma-sword",
    name: "Espada / Arma de Energía",
    category: "Armas & Botín",
    description: "Empuñadura metálica, guarda dorada y hoja luminosa flotante.",
    accent: "#38BDF8",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Empuñadura", "cylinder", off.x, off.y + 0.45, off.z, 0.16, "#1E293B", { metalness: 0.8 }),
      p3("Guarda Oro", "box", off.x, off.y + 0.82, off.z, 0.48, "#EAB308", { metalness: 0.9 }),
      p3("Hoja Plasma", "cone", off.x, off.y + 1.75, off.z, 0.24, "#38BDF8", { emissive: "#0EA5E9", metalness: 0.4 }),
    ],
  },
  {
    id: "p3d-medkit-key",
    name: "Botiquín & Llave Maestra",
    category: "Armas & Botín",
    description: "Caja de suministros de salud junto a llave de acceso brillante.",
    accent: "#22C55E",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Estuche Salud", "box", off.x - 0.35, off.y + 0.4, off.z, 0.65, "#F8FAFC", { roughness: 0.3 }),
      p3("Cruz Energía", "box", off.x - 0.35, off.y + 0.65, off.z + 0.1, 0.28, "#22C55E", { emissive: "#16A34A" }),
      p3("Anillo Llave", "torus", off.x + 0.55, off.y + 0.75, off.z, 0.28, "#FACC15", { emissive: "#CA8A04", metalness: 0.9 }),
    ],
  },
  {
    id: "p3d-fortress-tower",
    name: "Castillo / Torre de Guardia",
    category: "Arquitectura",
    description: "Torreón de piedra fortificada, almenas superiores y portal de madera.",
    accent: "#94A3B8",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Cuerpo Torre", "cylinder", off.x, off.y + 1.5, off.z, 1.35, "#475569", { roughness: 0.86, textureKind: "brick" }),
      p3("Tejado Cónico", "cone", off.x, off.y + 3.15, off.z, 1.15, "#B91C1C", { roughness: 0.65 }),
      p3("Portón Madera", "box", off.x, off.y + 0.55, off.z + 0.92, 0.72, "#78350F", { textureKind: "wood", roughness: 0.8 }),
      p3("Antorcha Portal", "sphere", off.x + 0.58, off.y + 1.1, off.z + 0.95, 0.2, "#F97316", { emissive: "#EA580C" }),
    ],
  },
  {
    id: "p3d-scanner-drone",
    name: "Dron Escáner Sci-Fi",
    category: "Personajes & Jefes",
    description: "Unidad aérea autónoma con aro estabilizador, núcleo láser y lentes.",
    accent: "#22D3EE",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Esfera Dron", "sphere", off.x, off.y + 1.65, off.z, 0.65, "#1E293B", { metalness: 0.85, roughness: 0.2, textureKind: "tech" }),
      p3("Aro Orbital", "torus", off.x, off.y + 1.65, off.z, 0.88, "#0EA5E9", { rotX: Math.PI / 2, emissive: "#0284C7" }),
      p3("Ojo Láser", "sphere", off.x, off.y + 1.65, off.z + 0.56, 0.22, "#22D3EE", { emissive: "#06B6D4" }),
    ],
  },
  {
    id: "p3d-wood-bridge",
    name: "Puente Colgante Madera",
    category: "Arquitectura",
    description: "Pasarela de tablones rústicos con postes de amarre para ríos o barrancos.",
    accent: "#D97706",
    build: (off = { x: 0, y: 0, z: 0 }) => [
      p3("Tablero Central", "box", off.x, off.y + 0.35, off.z, 1.8, "#92400E", { textureKind: "wood", roughness: 0.85 }),
      p3("Poste Izq A", "cylinder", off.x - 1.1, off.y + 0.85, off.z + 0.65, 0.18, "#451A03", { textureKind: "wood" }),
      p3("Poste Der A", "cylinder", off.x + 1.1, off.y + 0.85, off.z + 0.65, 0.18, "#451A03", { textureKind: "wood" }),
      p3("Poste Izq B", "cylinder", off.x - 1.1, off.y + 0.85, off.z - 0.65, 0.18, "#451A03", { textureKind: "wood" }),
      p3("Poste Der B", "cylinder", off.x + 1.1, off.y + 0.85, off.z - 0.65, 0.18, "#451A03", { textureKind: "wood" }),
    ],
  },
];

// ============================================================
// 2. BIBLIOTECA DE SPRITES 2D MULTI-FRAME, STAMPS Y CAMPAÑAS
// ============================================================
export type Sprite2DCategory =
  | "Héroes & Aliados"
  | "Enemigos & Jefes"
  | "Vehículos & Naves"
  | "Objetos & Botín"
  | "Mascotas & Entorno";

export interface Sprite2DLibraryEntry {
  id: string;
  name: string;
  category: Sprite2DCategory;
  fps: number;
  build: () => Pixel2DSprite;
}

function ascii16(rows: string[], legend: Record<string, string>): string[] {
  const out = new Array<string>(256).fill("");
  for (let r = 0; r < 16; r++) {
    const line = rows[r] || "";
    for (let c = 0; c < 16; c++) {
      const ch = line[c] || ".";
      if (ch !== "." && legend[ch]) out[r * 16 + c] = legend[ch];
    }
  }
  return out;
}

export const SPRITE_2D_LIBRARY: Sprite2DLibraryEntry[] = [
  {
    id: "sp2-knight",
    name: "Caballero Real",
    category: "Héroes & Aliados",
    fps: 6,
    build: () => {
      const leg = { O: "#111318", S: "#CBD5E1", G: "#FACC15", B: "#2563EB", F: "#F5C6A5" };
      return {
        id: uid("spr"),
        name: "Caballero Real",
        size: 16,
        fps: 6,
        frames: [
          {
            id: uid("frm"),
            pixels: ascii16(
              [
                "......OOOO......",
                ".....OGGGGO.....",
                "....OSSSSSSO....",
                "....OSOOOOOO....",
                "....OSFFFFSO....",
                ".....OSSSSO.....",
                "...OOBBBBBBOO...",
                "..OSSBBBBBBSSO..",
                "..OSSBBBBBBSSO..",
                "....OBBBBBBO....",
                "....OSSSSSSO....",
                "....OSS..SSO....",
                "....OSS..SSO....",
                "...OGGO..OGGO...",
                "................",
                "................",
              ],
              leg
            ),
          },
          {
            id: uid("frm"),
            pixels: ascii16(
              [
                "................",
                "......OOOO......",
                ".....OGGGGO.....",
                "....OSSSSSSO....",
                "....OSOOOOOO....",
                "....OSFFFFSO....",
                ".....OSSSSO.....",
                "...OOBBBBBBOO...",
                "..OSSBBBBBBSSO..",
                "....OBBBBBBO....",
                "....OSSSSSSO....",
                "...OSS....SSO...",
                "...OSS....SSO...",
                "..OGGO....OGGO..",
                "................",
                "................",
              ],
              leg
            ),
          },
        ],
      };
    },
  },
  {
    id: "sp2-cyber-girl",
    name: "Heroína Cyber",
    category: "Héroes & Aliados",
    fps: 7,
    build: () => {
      const leg = { O: "#0F172A", H: "#EC4899", V: "#38BDF8", F: "#FDE2C8", D: "#1E293B" };
      return {
        id: uid("spr"),
        name: "Heroína Cyber",
        size: 16,
        fps: 7,
        frames: [
          {
            id: uid("frm"),
            pixels: ascii16(
              [
                "....OOOOOOOO....",
                "...OHHHHHHHHO...",
                "..OHHFFFFFFHHO..",
                "..OHFVVVVVVFHO..",
                "..OHFFFFFFFFHO..",
                "...OOHHHHHHOO...",
                "....ODDDDDDO....",
                "...ODDVHHVDDO...",
                "...ODDDDDDDDO...",
                "....ODDDDDDO....",
                "....ODD..DDO....",
                "....ODD..DDO....",
                "....OHH..HHO....",
                "................",
                "................",
                "................",
              ],
              leg
            ),
          },
        ],
      };
    },
  },
  {
    id: "sp2-wizard",
    name: "Maga Estelar",
    category: "Héroes & Aliados",
    fps: 5,
    build: () => {
      const leg = { O: "#111318", P: "#7C3AED", G: "#FDE047", F: "#F5C6A5", C: "#38BDF8" };
      return {
        id: uid("spr"),
        name: "Maga Estelar",
        size: 16,
        fps: 5,
        frames: [
          {
            id: uid("frm"),
            pixels: ascii16(
              [
                ".......OO.......",
                "......OPPO......",
                ".....OPPPPO.....",
                "..OOOGGGGGGOOO..",
                "....OFFFFFFO....",
                "....OFCOOCFO....",
                ".....OOOOOO.....",
                "....OPPPPPPO....",
                "...OPPPGGPPPO...",
                "...OPPPPPPPPO...",
                "..OPPPPPPPPPPO..",
                "..OPPPPPPPPPPO..",
                "....OPP..PPO....",
                "....OGG..GGO....",
                "................",
                "................",
              ],
              leg
            ),
          },
        ],
      };
    },
  },
  {
    id: "sp2-ninja",
    name: "Ninja Sombra",
    category: "Héroes & Aliados",
    fps: 8,
    build: () => ({
      id: uid("spr"),
      name: "Ninja Sombra",
      size: 16,
      fps: 8,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              ".....OOOOOO.....",
              "....OSSSSSSO....",
              "....ORRRRRRO....",
              "....OSFFFFSO....",
              "....OSSSSSSO....",
              "...OOSSSSSSOO...",
              "..OSSRRRRRRSSO..",
              "....OSSSSSSO....",
              "....OSSSSSSO....",
              "....OSS..SSO....",
              "...OSS....SSO...",
              "...OOO....OOO...",
              "................",
              "................",
              "................",
              "................",
            ],
            { O: "#090A0D", S: "#1E293B", R: "#EF4444", F: "#F3D3B8" }
          ),
        },
      ],
    }),
  },
  {
    id: "sp2-npc-villager",
    name: "Aldeano / Mercader",
    category: "Héroes & Aliados",
    fps: 4,
    build: () => ({
      id: uid("spr"),
      name: "Aldeano Mercader",
      size: 16,
      fps: 4,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              ".....OOOOOO.....",
              "....OCCCCCCCO...",
              "....OFFFFFFO....",
              "....OFOOOFFO....",
              "....OFFFFFFO....",
              ".....OOOOOO.....",
              "...OOBBBBBBOO...",
              "..OBBGGGGGGGBO..",
              "..OBBBBBBBBBBO..",
              "....OBBBBBBO....",
              "....OBB..BBO....",
              "....OBB..BBO....",
              "....OOO..OOO....",
              "................",
              "................",
              "................",
            ],
            { O: "#1C1917", C: "#D97706", F: "#F5C6A5", B: "#15803D", G: "#FACC15" }
          ),
        },
      ],
    }),
  },
  {
    id: "sp2-slime",
    name: "Slime Esmeralda",
    category: "Enemigos & Jefes",
    fps: 6,
    build: () => {
      const leg = { O: "#064E3B", G: "#22C55E", L: "#86EFAC", W: "#FFFFFF" };
      return {
        id: uid("spr"),
        name: "Slime Esmeralda",
        size: 16,
        fps: 6,
        frames: [
          {
            id: uid("frm"),
            pixels: ascii16(
              [
                "................",
                "................",
                "................",
                ".....OOOOOO.....",
                "...OOGGGGGGOO...",
                "..OGGLLGGGGGG...",
                ".OGGLGGGGGGGGGO.",
                ".OGGOWOGGGOWOGO.",
                ".OGGOOOGGGOOOGO.",
                ".OGGGGGGGGGGGGO.",
                ".OGGGGGGGGGGGGO.",
                "..OOOOOOOOOOOO..",
                "................",
                "................",
                "................",
                "................",
              ].map((r) => r.padEnd(16, ".").slice(0, 16)),
              leg
            ),
          },
          {
            id: uid("frm"),
            pixels: ascii16(
              [
                "................",
                "................",
                "................",
                "................",
                "....OOOOOOOO....",
                "..OOGGGGGGGGOO..",
                ".OGGLLGGGGGGGGO.",
                ".OGGOWOGGGOWOGO.",
                ".OGGOOOGGGOOOGO.",
                "OGGGGGGGGGGGGGGO",
                "OGGGGGGGGGGGGGGO",
                ".OOOOOOOOOOOOOO.",
                "................",
                "................",
                "................",
                "................",
              ],
              leg
            ),
          },
        ],
      };
    },
  },
  {
    id: "sp2-skeleton",
    name: "Esqueleto Guerrero",
    category: "Enemigos & Jefes",
    fps: 6,
    build: () => ({
      id: uid("spr"),
      name: "Esqueleto Guerrero",
      size: 16,
      fps: 6,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              ".....OOOOOO.....",
              "....OWWWWWWO....",
              "...OWOOWWOOWO...",
              "...OWWWWWWWWO...",
              "....OWOOWOWO....",
              ".....OOOOOO.....",
              "...OOWWWWWWO0...",
              "..OWWOOWWOOWWO..",
              "....OWOOWOWO....",
              ".....OWWWWO.....",
              "....OWW..WWO....",
              "....OWW..WWO....",
              "....OOO..OOO....",
              "................",
              "................",
              "................",
            ].map((r) => r.replace(/0/g, "O")),
            { O: "#0F172A", W: "#F1F5F9" }
          ),
        },
      ],
    }),
  },
  {
    id: "sp2-dragon-boss",
    name: "Dragón Jefe 2D",
    category: "Enemigos & Jefes",
    fps: 5,
    build: () => ({
      id: uid("spr"),
      name: "Dragón Jefe 2D",
      size: 16,
      fps: 5,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              "..OO........OO..",
              ".OGGO......OGGO.",
              ".ORROOOOOOOORRO.",
              ".ORRRRRRRRRRRRO.",
              ".ORROYYYYYYORRO.",
              "..OORRRRRRRROO..",
              "OORRRRRRRRRRRROO",
              "ORRROGGGGGGORRRO",
              "ORRRORRRRRRORRRO",
              "OORRRRRRRRRRRROO",
              "..OORRRRRRRROO..",
              "...ORR....RRO...",
              "...ORR....RRO...",
              "..OGGO....OGGO..",
              "................",
              "................",
            ],
            { O: "#111318", R: "#DC2626", G: "#FACC15", Y: "#FDE047" }
          ),
        },
      ],
    }),
  },
  {
    id: "sp2-ghost",
    name: "Espectro Neón",
    category: "Enemigos & Jefes",
    fps: 6,
    build: () => ({
      id: uid("spr"),
      name: "Espectro Neón",
      size: 16,
      fps: 6,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              ".....OOOOOO.....",
              "...OOPPPPPPOO...",
              "..OPPPPPPPPPPO..",
              ".OPPPWWOOPWWPPO.",
              ".OPPPWWOOPWWPPO.",
              ".OPPPPPPPPPPPPO.",
              ".OPPPPPPPPPPPPO.",
              ".OPPPPPPPPPPPPO.",
              ".OPPPPPPPPPPPPO.",
              ".OPPP.OPP.OPPPO.",
              "..OO...O...OO...",
              "................",
              "................",
              "................",
              "................",
              "................",
            ],
            { O: "#1E1B4B", P: "#A855F7", W: "#F0ABFC" }
          ),
        },
      ],
    }),
  },
  {
    id: "sp2-spaceship",
    name: "Caza Espacial",
    category: "Vehículos & Naves",
    fps: 8,
    build: () => ({
      id: uid("spr"),
      name: "Caza Espacial",
      size: 16,
      fps: 8,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              ".......OO.......",
              "......OCCO......",
              ".....OCCCCO.....",
              ".....OCWWCO.....",
              "....OCCCCCCOO...",
              "...OCCCCCCCCCO..",
              "..OCCBBBBBBCCO..",
              ".OCCBBBBBBBBCCO.",
              "OCCCBBBBBBBBCCCO",
              "OO..OCCCCCCOO.OO",
              "....OYY..YYO....",
              "....ORR..RRO....",
              "................",
              "................",
              "................",
              "................",
            ],
            { O: "#0F172A", C: "#E2E8F0", W: "#38BDF8", B: "#2563EB", Y: "#FACC15", R: "#F97316" }
          ),
        },
      ],
    }),
  },
  {
    id: "sp2-rally-car",
    name: "Coche Rally 2D",
    category: "Vehículos & Naves",
    fps: 6,
    build: () => ({
      id: uid("spr"),
      name: "Coche Rally 2D",
      size: 16,
      fps: 6,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              "................",
              "....OOOOOOOO....",
              "...ORRRRRRRRO...",
              "..ORRRWWWWWRRO..",
              "..ORRRWWWWWRRO..",
              ".OORRRRRRRRRROO.",
              ".ORRRRRRRRRRRRO.",
              ".ORRYRRRRRRYRRO.",
              ".ORRRRRRRRRRRRO.",
              "..OOBBOOOOBBOO..",
              "..OBBBO..OBBBO..",
              "................",
              "................",
              "................",
              "................",
              "................",
            ],
            { O: "#090A0D", R: "#EF4444", W: "#7DD3FC", Y: "#FDE047", B: "#18181B" }
          ),
        },
      ],
    }),
  },
  {
    id: "sp2-coin",
    name: "Moneda Dorada",
    category: "Objetos & Botín",
    fps: 8,
    build: () => {
      const leg = { O: "#713F12", G: "#EAB308", Y: "#FEF08A" };
      return {
        id: uid("spr"),
        name: "Moneda Dorada",
        size: 16,
        fps: 8,
        frames: [
          {
            id: uid("frm"),
            pixels: ascii16(
              [
                "................",
                ".....OOOOOO.....",
                "...OOGGGGGGOO...",
                "..OGGYYYYYYGGO..",
                ".OGGYYGGGGYYGGO.",
                ".OGGYGGGGGGYGGO.",
                ".OGGYGGGGGGYGGO.",
                ".OGGYYGGGGYYGGO.",
                "..OGGYYYYYYGGO..",
                "...OOGGGGGGOO...",
                ".....OOOOOO.....",
                "................",
                "................",
                "................",
                "................",
                "................",
              ],
              leg
            ),
          },
          {
            id: uid("frm"),
            pixels: ascii16(
              [
                "................",
                "......OOOO......",
                ".....OGGGGO.....",
                ".....OGYYGO.....",
                ".....OGYYGO.....",
                ".....OGYYGO.....",
                ".....OGYYGO.....",
                ".....OGYYGO.....",
                ".....OGGGGO.....",
                "......OOOO......",
                "................",
                "................",
                "................",
                "................",
                "................",
                "................",
              ],
              leg
            ),
          },
        ],
      };
    },
  },
  {
    id: "sp2-heart",
    name: "Corazón Salud",
    category: "Objetos & Botín",
    fps: 4,
    build: () => ({
      id: uid("spr"),
      name: "Corazón Salud",
      size: 16,
      fps: 4,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              "................",
              "..OOOO....OOOO..",
              ".ORRRRO..ORRRRO.",
              "ORWWRRROORRRRRO.",
              "ORWRRRRRRRRRRRRO",
              "ORRRRRRRRRRRRRRO",
              "ORRRRRRRRRRRRRRO",
              ".ORRRRRRRRRRRRO.",
              "..ORRRRRRRRRRO..",
              "...ORRRRRRRRO...",
              "....ORRRRRRO....",
              ".....ORRRRO.....",
              "......ORRO......",
              ".......OO.......",
              "................",
              "................",
            ].map((r) => r.slice(0, 16)),
            { O: "#450A0A", R: "#EF4444", W: "#FECACA" }
          ),
        },
      ],
    }),
  },
  {
    id: "sp2-chest",
    name: "Cofre del Tesoro",
    category: "Objetos & Botín",
    fps: 4,
    build: () => ({
      id: uid("spr"),
      name: "Cofre Tesoro",
      size: 16,
      fps: 4,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              "................",
              "..OOOOOOOOOOOO..",
              ".OGGWWWWWWWWGGO.",
              ".OGGWWWWWWWWGGO.",
              ".OGGGGGGGGGGGGO.",
              ".OOWWWWWWWWWWOO.",
              ".OWWWWGWWGWWWWO.",
              ".OWWWWGGGGWWWWO.",
              ".OWWWWWWWWWWWO0.",
              ".OWWWWWWWWWWWWO.",
              ".OOOOOOOOOOOOOO.",
              "................",
              "................",
              "................",
              "................",
              "................",
            ].map((r) => r.replace(/0/g, "W")),
            { O: "#451A03", W: "#92400E", G: "#FACC15" }
          ),
        },
      ],
    }),
  },
  {
    id: "sp2-cat",
    name: "Mascota Gato Pixel",
    category: "Mascotas & Entorno",
    fps: 5,
    build: () => ({
      id: uid("spr"),
      name: "Gato Pixel",
      size: 16,
      fps: 5,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              "................",
              "..OO........OO..",
              ".OPPO......OPPO.",
              ".OPPPPOOOOPPPPO.",
              ".OPPPPPPPPPPPPO.",
              ".OPPOOPPPPOOPPO.",
              ".OPPPPPKKPPPPPO.",
              "..OOPPPPPPPPOO..",
              "....OPPPPPPO....",
              "...OPPPPPPPPO...",
              "...OPPPPPPPPO...",
              "...OPP....PPO...",
              "................",
              "................",
              "................",
              "................",
            ],
            { O: "#1F2937", P: "#F472B6", K: "#FDE047" }
          ),
        },
      ],
    }),
  },
  {
    id: "sp2-tree",
    name: "Árbol Decorado",
    category: "Mascotas & Entorno",
    fps: 2,
    build: () => ({
      id: uid("spr"),
      name: "Árbol 2D",
      size: 16,
      fps: 2,
      frames: [
        {
          id: uid("frm"),
          pixels: ascii16(
            [
              ".....OOOOOO.....",
              "...OOGGGGGGOO...",
              "..OGGLLLLLLGGO..",
              ".OGGLLLLLLLLGGO.",
              ".OGGGGGGGGGGGGO.",
              ".OGGGGGGGGGGGGO.",
              "..OOGGGGGGGGOO..",
              "....OOGGGGOO....",
              "......OWWO......",
              "......OWWO......",
              "......OWWO......",
              "......OWWO......",
              ".....OOWWOO.....",
              "................",
              "................",
              "................",
            ],
            { O: "#14532D", G: "#22C55E", L: "#86EFAC", W: "#78350F" }
          ),
        },
      ],
    }),
  },
];

// ============================================================
// 3. STAMPS DE ESTRUCTURAS Y CAMPAÑAS COMPLETAS 2D (MULTI-NIVEL)
// ============================================================
export interface Stamp2DEntry {
  id: string;
  name: string;
  description: string;
  cols: number;
  rows: number;
  tiles: number[];
}

export const STAMP_2D_LIBRARY: Stamp2DEntry[] = [
  {
    id: "st2-bridge-lava",
    name: "Puente sobre Lava",
    description: "Pasarela con monedas superiores y foso de lava peligroso.",
    cols: 10,
    rows: 6,
    tiles: buildAsciiTiles(
      [
        "..........",
        "...*..*...",
        "..222222..",
        "..........",
        "1~~~~~~~~1",
        "1111111111",
      ],
      10,
      6
    ),
  },
  {
    id: "st2-castle-tower",
    name: "Torreón de Tesoro",
    description: "Sala cerrada con plataformas, enemigo guardián y llave de acceso.",
    cols: 12,
    rows: 7,
    tiles: buildAsciiTiles(
      [
        "11..1111..11",
        "1...*..*...1",
        "1..222222..1",
        "1.....K....1",
        "....E...*...",
        "111111111111",
        "111111111111",
      ],
      12,
      7
    ),
  },
  {
    id: "st2-boss-chamber",
    name: "Cámara de Jefe + Meta",
    description: "Arena final con plataformas laterales, Jefe [B] y portal de salida [G].",
    cols: 14,
    rows: 7,
    tiles: buildAsciiTiles(
      [
        "..............",
        ".*..........*.",
        "222........222",
        "............G.",
        "......B....111",
        "...^.....^....",
        "11111111111111",
      ],
      14,
      7
    ),
  },
  {
    id: "st2-spring-climb",
    name: "Ascenso con Impulsor",
    description: "Trampolín [J] que lanza hacia plataformas aéreas con reliquias.",
    cols: 9,
    rows: 7,
    tiles: buildAsciiTiles(
      [
        "....*.*..",
        "...22222.",
        ".........",
        ".*.......",
        "222......",
        ".....J...",
        "111111111",
      ],
      9,
      7
    ),
  },
  {
    id: "st2-rpg-plaza",
    name: "Aldea / Plaza RPG",
    description: "Dos NPCs conversacionales [C], antorchas/gemas y posada.",
    cols: 12,
    rows: 6,
    tiles: buildAsciiTiles(
      [
        "11111..11111",
        "1..*....*..1",
        "1.C......C.1",
        "............",
        ".....*......",
        "111111111111",
      ],
      12,
      6
    ),
  },
  {
    id: "st2-drone-gauntlet",
    name: "Pasillo de Drones",
    description: "Zona de acción con drones aéreos [F], pinchos y energía.",
    cols: 12,
    rows: 6,
    tiles: buildAsciiTiles(
      [
        "............",
        "..F......F..",
        "....2222....",
        "..*......*..",
        "....^..^....",
        "111111111111",
      ],
      12,
      6
    ),
  },
];

export interface Campaign2DPack {
  id: string;
  name: string;
  mode: Pixel2DGameMode;
  description: string;
  title: string;
  levels: Pixel2DLevel[];
  rpgDialogues: string[];
  lifecycle: GameLifecycleConfig;
}

export const CAMPAIGN_2D_PACKS: Campaign2DPack[] = [
  {
    id: "camp-kingdom-quest",
    name: "Crónica del Reino (3 Niveles)",
    mode: "platformer",
    title: "CRÓNICA DEL REINO",
    description: "Campaña de plataformas completa: Aldea, Catacumbas de Lava y Fortaleza del Dragón.",
    rpgDialogues: [
      "CAPITÁN: El Dragón Escarlata custodía la puerta norte. Reúne las gemas del reino.",
      "HERRERO: Usa [Shift] para esquivar proyectiles y [Espacio] para doble salto.",
    ],
    lifecycle: defaultGameLifecycle("CRÓNICA DEL REINO", "#FACC15"),
    levels: [
      {
        id: "k_lvl1",
        name: "1 · Murallas del Valle",
        gridCols: 48,
        gridRows: 14,
        spawn: { col: 2, row: 11 },
        parallaxTheme: "selva",
        bgColor: "#0F221A",
        solidColor: "#334155",
        accentColor: "#FACC15",
        introText: "Cruza las murallas del valle y alcanza el portón dorado [G].",
        tiles: buildAsciiTiles(
          [
            "................................................",
            "................................................",
            ".............................*...*..............",
            "...........................2222222.........G....",
            "...............*....*....................11111..",
            ".............2222..2222...........*.............",
            "......*.........................2222............",
            "....2222...............F........................",
            "............*...............*............K......",
            "..........1111.....C......1111.........1111.....",
            "................................................",
            "......E........J......E...........E.............",
            "..........^^................^^..........^^......",
            "111111111111111111111111111111111111111111111111",
          ],
          48,
          14
        ),
      },
      {
        id: "k_lvl2",
        name: "2 · Catacumbas de Lava",
        gridCols: 48,
        gridRows: 14,
        spawn: { col: 2, row: 10 },
        parallaxTheme: "caldera",
        bgColor: "#1D0E0C",
        solidColor: "#451A03",
        accentColor: "#F97316",
        introText: "Salta sobre la lava fundida, recoge la llave [K] y sobrevive a los drones.",
        tiles: buildAsciiTiles(
          [
            "................................................",
            "................................................",
            "....................*......*....................",
            "..................2222....2222.............G....",
            "..........*..........................*...11111..",
            "........2222........F..............2222.........",
            "................................................",
            "..............2222........2222..................",
            "......*..............K..............C...........",
            "....1111...........1111...........1111..........",
            "................................................",
            ".........E................E..............E......",
            "111~~~~~~~~111~~~~~~~~111~~~~~~~~111~~~~~~~~1111",
            "111111111111111111111111111111111111111111111111",
          ],
          48,
          14
        ),
      },
      {
        id: "k_lvl3",
        name: "3 · Trono del Dragón",
        gridCols: 48,
        gridRows: 14,
        spawn: { col: 2, row: 11 },
        parallaxTheme: "obsidiana",
        bgColor: "#11091C",
        solidColor: "#312E81",
        accentColor: "#EC4899",
        introText: "Derrota al Guardián Final [B] y libera el núcleo del reino.",
        tiles: buildAsciiTiles(
          [
            "................................................",
            "................................................",
            "......*..................................*......",
            "....2222................................2222.G..",
            "..............*..........*..................1111",
            "............2222........2222....................",
            "................................................",
            "........F......................F................",
            "....................*...........................",
            "..................1111..........................",
            "................................................",
            "......E.......J...................B.............",
            "..........^..........^^.....................^...",
            "111111111111111111111111111111111111111111111111",
          ],
          48,
          14
        ),
      },
    ],
  },
  {
    id: "camp-cyber-infiltration",
    name: "Distrito Neón 2099 (3 Niveles)",
    mode: "metroidvania",
    title: "DISTRITO NEÓN 2099",
    description: "Acción Metroidvania con tarjetas de acceso [K], drones de seguridad y núcleo IA.",
    rpgDialogues: [
      "OPERADOR: Infiltración en curso. Busca la tarjeta maestra [K] antes de entrar al núcleo.",
    ],
    lifecycle: defaultGameLifecycle("DISTRITO NEÓN 2099", "#38BDF8"),
    levels: [
      {
        id: "cyb_1",
        name: "1 · Suburbio Digital",
        gridCols: 48,
        gridRows: 14,
        spawn: { col: 2, row: 11 },
        parallaxTheme: "ciudad",
        bgColor: "#080E1E",
        solidColor: "#1E293B",
        accentColor: "#38BDF8",
        introText: "Encuentra la tarjeta [K] para desbloquear el ascensor [G].",
        tiles: buildAsciiTiles(
          [
            "................................................",
            "..........................................*...G.",
            "........................................2222.111",
            ".............*...........*......................",
            "...........2222........2222.......F.............",
            ".......................................*........",
            "......*.........................K....2222.......",
            "....2222............C.........1111..............",
            "..................1111..........................",
            "..........F.....................................",
            "................................................",
            ".....E..........J...........E........E..........",
            "..........^^............^^......^^..............",
            "111111111111111111111111111111111111111111111111",
          ],
          48,
          14
        ),
      },
      {
        id: "cyb_2",
        name: "2 · Reactor Orbital",
        gridCols: 48,
        gridRows: 14,
        spawn: { col: 2, row: 11 },
        parallaxTheme: "espacio",
        bgColor: "#050714",
        solidColor: "#0F172A",
        accentColor: "#A855F7",
        introText: "Destruye al Centinela de Seguridad [B] y escapa al núcleo central.",
        tiles: buildAsciiTiles(
          [
            "................................................",
            ".............................................G..",
            "......*.................*...................1111",
            "....2222..............2222......................",
            "...............F..................F.............",
            "..........*.............K.......................",
            "........2222..........1111......................",
            "................................................",
            "..............C.................................",
            "............1111................................",
            "................................................",
            "......E...........J..........B..................",
            "..........^^............~~......................",
            "111111111111111111111111111111111111111111111111",
          ],
          48,
          14
        ),
      },
    ],
  },
];

// ============================================================
// 4. BIBLIOTECA DE AUDIO: SFX WEB-AUDIO + ARREGLOS MUSICALES
// ============================================================
export interface SfxLibraryEntry {
  id: GameSfxName;
  label: string;
  category: "Movimiento" | "Combate" | "Premios" | "Sistema";
  description: string;
}

export const SFX_LIBRARY: SfxLibraryEntry[] = [
  { id: "jump", label: "Salto Elástico", category: "Movimiento", description: "Impulso ascendente limpio para plataformas y party." },
  { id: "land", label: "Aterrizaje Sólido", category: "Movimiento", description: "Golpe seco al tocar suelo o plataforma." },
  { id: "dash", label: "Dash / Turbo", category: "Movimiento", description: "Ráfaga de velocidad para esquiva o aceleración." },
  { id: "bounce", label: "Rebote Trampolín", category: "Movimiento", description: "Efecto resorte para pinball, muelles o slime." },
  { id: "shoot", label: "Disparo Balístico", category: "Combate", description: "Detonación corta para rifles o pistolas." },
  { id: "laser", label: "Pulso Láser / Plasma", category: "Combate", description: "Rayo sci-fi agudo para shooters o naves." },
  { id: "boom", label: "Explosión / Impacto", category: "Combate", description: "Estallido grave para cohetes, jefes o demolición." },
  { id: "stomp", label: "Pisotón / Golpe", category: "Combate", description: "Daño cuerpo a cuerpo sobre enemigo." },
  { id: "hit", label: "Daño Recibido", category: "Combate", description: "Alerta de impacto en jugador o escudo." },
  { id: "break", label: "Rotura Bloque", category: "Combate", description: "Fractura cristalina de cajas o ladrillos." },
  { id: "coin", label: "Moneda / Reliquia", category: "Premios", description: "Brillo armónico al recoger botín o puntos." },
  { id: "checkpoint", label: "Punto de Control", category: "Sistema", description: "Acorde ascendente al activar bandera o llave." },
  { id: "win", label: "Fanfarria de Victoria", category: "Premios", description: "Arpegio triunfal al completar nivel o duelo." },
  { id: "lose", label: "Derrota / Game Over", category: "Sistema", description: "Descenso dramático al perder todas las vidas." },
];

export interface MusicGameLoopEntry {
  id: string;
  name: string;
  style: MusicSequencerProject["style"];
  gamePreset: GameMusicPreset;
  bpm: number;
  mood: string;
  tracksPattern: number[][];
}

export const MUSIC_LOOP_LIBRARY: MusicGameLoopEntry[] = [
  {
    id: "ml-boss-chiptune",
    name: "Combate Jefe 8-Bit",
    style: "chiptune",
    gamePreset: "chiptune",
    bpm: 146,
    mood: "Acción frenética retro-arcade",
    tracksPattern: [
      [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      [1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0],
      [1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 0],
    ],
  },
  {
    id: "ml-synthwave-drift",
    name: "Autopista Synthwave",
    style: "synthwave",
    gamePreset: "synthwave",
    bpm: 118,
    mood: "Conducción nocturna, drift y neón",
    tracksPattern: [
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    ],
  },
  {
    id: "ml-cozy-village",
    name: "Aldea Pastel & Granja",
    style: "lofi",
    gamePreset: "lofi",
    bpm: 88,
    mood: "Relajado para granjas, menús y novela visual",
    tracksPattern: [
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0],
      [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0],
    ],
  },
  {
    id: "ml-epic-boss",
    name: "Marcha Épica RPG",
    style: "epica",
    gamePreset: "epic",
    bpm: 126,
    mood: "Aventura fantástica, MMORPG y asedios",
    tracksPattern: [
      [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1],
      [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
      [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 1, 0, 0],
      [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0],
    ],
  },
  {
    id: "ml-stealth-noir",
    name: "Infiltración Noir",
    style: "ambient",
    gamePreset: "noir",
    bpm: 96,
    mood: "Sigilo, investigación y survival horror",
    tracksPattern: [
      [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0],
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0],
      [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    ],
  },
  {
    id: "ml-party-electro",
    name: "Forjas Party Bounce",
    style: "electro",
    gamePreset: "electro",
    bpm: 132,
    mood: "Minijuegos, ritmo musical y couch-coop",
    tracksPattern: [
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1],
      [1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1],
      [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0],
      [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0],
    ],
  },
  {
    id: "ml-lofi-cafe",
    name: "Lo-Fi Café Estudio",
    style: "lofi",
    gamePreset: "calm",
    bpm: 86,
    mood: "Novela visual, menús suaves, podcast y enfoque",
    tracksPattern: [
      [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
      [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
      [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0],
      [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
    ],
  },
  {
    id: "ml-boss-industrial",
    name: "Asedio Industrial Boss",
    style: "techno",
    gamePreset: "boss",
    bpm: 142,
    mood: "Jefes finales 3D, acción extrema y tráiler",
    tracksPattern: [
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1],
      [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1],
      [1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
      [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1],
    ],
  },
  {
    id: "ml-folk-indie",
    name: "Acústica Folk Indie",
    style: "folk",
    gamePreset: "overworld",
    bpm: 104,
    mood: "Aventura, pueblos acogedores, documental y granja",
    tracksPattern: [
      [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0],
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    ],
  },
];

// ============================================================
// 5. BIBLIOTECA CÓMIC, WEBTOON & ANIMACIÓN 2D (CALICOFORGE)
// ============================================================
export interface ComicActorPresetEntry {
  id: string;
  label: string;
  role: string;
  build: () => WebtoonActor;
}

export const COMIC_ACTOR_LIBRARY: ComicActorPresetEntry[] = [
  {
    id: "ca-cyber-hero",
    label: "Héroe Visor Cian",
    role: "Protagonista acción / sci-fi",
    build: () => ({
      id: uid("act"),
      name: "VÉRTICE-01",
      archetype: "hero-visor",
      pose: "action",
      expression: "visor-glow",
      primaryColor: "#1E293B",
      accentColor: "#38BDF8",
      skinColor: "#E2E8F0",
      x: 0.28,
      y: 0.74,
      scale: 1.05,
      anim: "slide-left",
    }),
  },
  {
    id: "ca-pastel-star",
    label: "Chica Estrella Pop",
    role: "Protagonista slice-of-life / romance",
    build: () => ({
      id: uid("act"),
      name: "LUNA POP",
      archetype: "operative",
      pose: "point",
      expression: "smirk",
      primaryColor: "#BE185D",
      accentColor: "#F472B6",
      skinColor: "#FDE2C8",
      x: 0.32,
      y: 0.74,
      scale: 1.0,
      anim: "bob",
    }),
  },
  {
    id: "ca-detective",
    label: "Detective Noir",
    role: "Investigación y misterio",
    build: () => ({
      id: uid("act"),
      name: "INSP. VEGA",
      archetype: "detective",
      pose: "crossed",
      expression: "neutral",
      primaryColor: "#292524",
      accentColor: "#D97706",
      skinColor: "#E5C1A1",
      x: 0.72,
      y: 0.75,
      scale: 1.0,
      flipX: true,
      anim: "none",
    }),
  },
  {
    id: "ca-cyborg-boss",
    label: "Cyborg Villano",
    role: "Antagonista blindado",
    build: () => ({
      id: uid("act"),
      name: "KRONOS-X",
      archetype: "cyborg",
      pose: "action",
      expression: "angry",
      primaryColor: "#450A0A",
      accentColor: "#EF4444",
      skinColor: "#CBD5E1",
      x: 0.74,
      y: 0.72,
      scale: 1.12,
      flipX: true,
      anim: "shake",
    }),
  },
  {
    id: "ca-exec",
    label: "Directora Ejecutiva",
    role: "Corporativo / Drama",
    build: () => ({
      id: uid("act"),
      name: "CLARA M.",
      archetype: "executive",
      pose: "sit",
      expression: "smirk",
      primaryColor: "#1E1B4B",
      accentColor: "#FACC15",
      skinColor: "#F5C6A5",
      x: 0.5,
      y: 0.76,
      scale: 1.0,
      anim: "none",
    }),
  },
  {
    id: "ca-shadow",
    label: "Sombra Misteriosa",
    role: "Terror / Suspense",
    build: () => ({
      id: uid("act"),
      name: "ESPECTRO",
      archetype: "silhouette",
      pose: "idle",
      expression: "shocked",
      primaryColor: "#090A0D",
      accentColor: "#A855F7",
      skinColor: "#334155",
      x: 0.68,
      y: 0.74,
      scale: 1.08,
      flipX: true,
      anim: "zoom",
    }),
  },
];

export interface ComicBubblePresetEntry {
  id: string;
  label: string;
  build: () => WebtoonBubble;
}

export const COMIC_BUBBLE_LIBRARY: ComicBubblePresetEntry[] = [
  {
    id: "cb-boom",
    label: "¡BOOM! (SFX)",
    build: () => ({
      id: uid("wb"),
      type: "sfx",
      text: "¡BOOOOM!",
      x: 0.52,
      y: 0.3,
      widthRatio: 0.44,
      tail: "none",
      theme: "comic-yellow",
      fontSize: 32,
      rotation: -7,
    }),
  },
  {
    id: "cb-zas",
    label: "¡ZAS! / ¡SLASH!",
    build: () => ({
      id: uid("wb"),
      type: "sfx",
      text: "¡ZAAAS!",
      x: 0.48,
      y: 0.36,
      widthRatio: 0.38,
      tail: "none",
      theme: "cyber-cyan",
      fontSize: 28,
      rotation: 9,
    }),
  },
  {
    id: "cb-alert",
    label: "Transmisión HUD",
    build: () => ({
      id: uid("wb"),
      type: "electronic",
      speaker: "CENTRAL",
      text: "ALERTA: Se ha detectado energía anómala en el sector.",
      x: 0.35,
      y: 0.2,
      widthRatio: 0.58,
      tail: "bottom-left",
      theme: "cyber-cyan",
      fontSize: 19,
    }),
  },
  {
    id: "cb-shout",
    label: "Grito Dramático",
    build: () => ({
      id: uid("wb"),
      type: "shout",
      speaker: "HÉROE",
      text: "¡AHORA ES NUESTRO MOMENTO!",
      x: 0.58,
      y: 0.25,
      widthRatio: 0.52,
      tail: "bottom-right",
      theme: "comic-yellow",
      fontSize: 22,
    }),
  },
  {
    id: "cb-narration",
    label: "Cartela Narrativa",
    build: () => ({
      id: uid("wb"),
      type: "narration",
      text: "Aquella noche nadie imaginaba que el portal volvería a abrirse.",
      x: 0.5,
      y: 0.14,
      widthRatio: 0.78,
      tail: "none",
      theme: "dark",
      fontSize: 18,
    }),
  },
  {
    id: "cb-tbc",
    label: "Continuará...",
    build: () => ({
      id: uid("wb"),
      type: "narration",
      text: "CONTINUARÁ EN EL PRÓXIMO CAPÍTULO...",
      x: 0.62,
      y: 0.86,
      widthRatio: 0.56,
      tail: "none",
      theme: "light",
      fontSize: 17,
    }),
  },
];

export const CALICO_ACTOR_LIBRARY: Omit<CalicoCharacter, "id">[] = [
  { name: "CÁLICO", archetype: "calico", primaryColor: "#EF4444", secondaryColor: "#FACC15", expression: "yelling", prop: "cape" },
  { name: "CHIBI ESTRELLA", archetype: "chibi-hero", primaryColor: "#EC4899", secondaryColor: "#FDE047", expression: "laugh", prop: "glasses" },
  { name: "ROBOT BEEP", archetype: "robot-chibi", primaryColor: "#38BDF8", secondaryColor: "#1E293B", expression: "shocked", prop: "wrench" },
  { name: "MAGO ARCANO", archetype: "wizard", primaryColor: "#7C3AED", secondaryColor: "#FDE047", expression: "neutral", prop: "none" },
  { name: "ALIEN ZETA", archetype: "alien", primaryColor: "#22C55E", secondaryColor: "#A855F7", expression: "angry", prop: "helmet" },
  { name: "JEFE CORPORATIVO", archetype: "boss", primaryColor: "#334155", secondaryColor: "#C8A464", expression: "angry", prop: "coffee" },
  { name: "FREELANCER PRO", archetype: "operative", primaryColor: "#0EA5E9", secondaryColor: "#FACC15", expression: "laugh", prop: "wrench" },
  { name: "VECINA CURIOSA", archetype: "weird-neighbor", primaryColor: "#F472B6", secondaryColor: "#38BDF8", expression: "shocked", prop: "glasses" },
];

export const CALICO_SKIT_LIBRARY: Omit<CalicoSkit, "id">[] = [
  {
    title: "Entrada Heroica Explosiva",
    durationSec: 4.5,
    bgSetting: "azotea",
    dialogueSpeaker: "HÉROE",
    dialogueText: "¡Que nadie toque ese servidor, he llegado para salvar el lanzamiento!",
    secondarySpeaker: "ROBOT",
    secondaryDialogue: "Análisis: probabilidad de éxito del 12%... ¡pero con estilo!",
    soundEffect: "boom",
    mouthShape: "open-o",
    fxText: "¡ZAS!",
    cameraZoom: 1.12,
  },
  {
    title: "Cafetería Caótica",
    durationSec: 4.0,
    bgSetting: "bar",
    dialogueSpeaker: "PROTAGONISTA",
    dialogueText: "¿Alguien ha visto mi espada legendaria? Creo que la dejé junto al microondas.",
    secondarySpeaker: "VECINO",
    secondaryDialogue: "Sí, está calentando un táper de macarrones.",
    soundEffect: "boing",
    mouthShape: "wide-e",
    fxText: "¿QUÉ?",
    cameraZoom: 1.0,
  },
  {
    title: "Descubrimiento en el Laboratorio",
    durationSec: 5.0,
    bgSetting: "laboratorio",
    dialogueSpeaker: "CIENTÍFICA",
    dialogueText: "¡Los 64 mundos 3D acaban de sincronizarse con el reactor central!",
    secondarySpeaker: "COMANDANTE",
    secondaryDialogue: "Preparen las naves. Despegamos en tres segundos.",
    soundEffect: "laser",
    mouthShape: "open-o",
    fxText: "¡BZZZT!",
    cameraZoom: 1.18,
  },
  {
    title: "Duelo en el Estadio",
    durationSec: 4.0,
    bgSetting: "estadio",
    dialogueSpeaker: "COMENTARISTA",
    dialogueText: "¡Última ronda de Forjas Party! ¡Quien cruce el aro dorado gana el trofeo!",
    soundEffect: "slap",
    mouthShape: "open-o",
    fxText: "¡GOLAZO!",
    cameraZoom: 1.15,
  },
  {
    title: "El Cliente de Última Hora",
    durationSec: 4.8,
    bgSetting: "oficina",
    dialogueSpeaker: "JEFE CORPORATIVO",
    dialogueText: "¿Podemos añadir modo VR, dragones y pagos para ayer por el mismo precio?",
    secondarySpeaker: "FREELANCER PRO",
    secondaryDialogue: "¡Claro! Solo firma antes este anexo en OficioForge con señal del 50%.",
    soundEffect: "boing",
    mouthShape: "wide-e",
    fxText: "¡CLINK!",
    cameraZoom: 1.08,
  },
  {
    title: "La Actualización del Servidor",
    durationSec: 4.5,
    bgSetting: "estudio",
    dialogueSpeaker: "ROBOT BEEP",
    dialogueText: "Aviso crítico: todas las IAs locales y online están ahora en verde.",
    secondarySpeaker: "CÁLICO",
    secondaryDialogue: "Pues dale al botón de publicar antes de que vuelva a llover.",
    soundEffect: "laser",
    mouthShape: "open-o",
    fxText: "¡100%!",
    cameraZoom: 1.12,
  },
  {
    title: "Misión Barrio Limpio",
    durationSec: 4.2,
    bgSetting: "calle",
    dialogueSpeaker: "VECINA CURIOSA",
    dialogueText: "¿Y ese cartel luminoso de la panadería quién lo ha diseñado tan rápido?",
    secondarySpeaker: "FREELANCER PRO",
    secondaryDialogue: "Hecho con Forja Gráfica y Carta QR en diez minutos desde mi portátil.",
    soundEffect: "slap",
    mouthShape: "wide-e",
    fxText: "¡OLE!",
    cameraZoom: 1.05,
  },
];

// ============================================================
// 6. BIBLIOTECA NARRATIVA & LORE (NARRAFORGE + MUNDOFORGE + RPG)
// ============================================================
export interface NarraPackEntry {
  id: string;
  name: string;
  category: "Escena" | "Misión RPG" | "Personaje";
  description: string;
  scene?: Omit<NarraSceneNode, "id">;
  character?: Omit<NarraCharacter, "id">;
  rpgLine?: string;
}

export const NARRA_ASSET_LIBRARY: NarraPackEntry[] = [
  {
    id: "nr-tavern-hook",
    name: "Encargo en la Taberna (RPG)",
    category: "Misión RPG",
    description: "Inicio clásico con posadero misterioso, mapa antiguo y recompensa.",
    scene: {
      title: "La Posada del Farol Rojo",
      act: 1,
      location: "Distrito del Puerto · 23:40",
      summary: "Un mensajero herido entrega una llave cifrada antes de desplomarse.",
      script:
        "La lluvia golpeaba los cristales empañados de la taberna cuando la puerta cedió de golpe. El mensajero apoyó la mano sobre la barra y deslizó una llave hexagonal de bronce.\n\nMENSAJERO: «No dejes que la Guardia de Hierro abra la bóveda antes del amanecer».",
      dialogueSpeaker: "POSADERO",
      dialogueLine: "Toma esta llave [K] y busca al herrero al oeste del puerto.",
    },
    rpgLine: "POSADERO: Toma la llave del sótano y derrota al centinela de la Guardia.",
  },
  {
    id: "nr-boss-monologue",
    name: "Confrontación con el Jefe",
    category: "Escena",
    description: "Diálogo de alto voltaje previo al combate contra el antagonista final.",
    scene: {
      title: "El Trono del Reactor",
      act: 3,
      location: "Cámara Central · Nivel -4",
      summary: "El líder rival revela el verdadero propósito de la estación.",
      script:
        "Las compuertas hidráulicas se sellaron con un estruendo metálico. Frente al núcleo azulado esperaba el Comandante, con la armadura aún humeante.\n\nCOMANDANTE: «Creías que venías a apagar la máquina, pero tú eres la pieza que faltaba para encenderla».",
      dialogueSpeaker: "JEFE FINAL",
      dialogueLine: "¡Demuestra que tu escuadrón merece cruzar el portal!",
    },
    rpgLine: "JEFE FINAL: Has llegado demasiado lejos. ¡Prepárate para la batalla final!",
  },
  {
    id: "nr-merchant-npc",
    name: "Mercader Viajero (Aliado)",
    category: "Personaje",
    description: "NPC carismático que vende mejoras o da pistas de secretos.",
    character: {
      name: "LYRA LA CHATARRERA",
      role: "Mercader de Armas y Reliquias",
      archetype: "mentora",
      motivation: "Reunir tecnología antigua para reconstruir su dirigible.",
    },
    rpgLine: "LYRA: Si encuentras 5 orbes dorados, mejoraré tu equipo de combate.",
  },
  {
    id: "nr-detective-clue",
    name: "Pista Forense (Aventura Gráfica)",
    category: "Misión RPG",
    description: "Nodo de investigación con evidencia secreta y coartada rota.",
    scene: {
      title: "La Caja Fuerte Abierta",
      act: 2,
      location: "Despacho de Dirección",
      summary: "Las marcas en la cerradura demuestran que el ladrón tenía copia de la llave.",
      script:
        "El reloj de pared se había detenido exactamente a las 03:12. Sobre la alfombra apenas quedaba un rastro fino de polvo lunar.\n\nDETECTIVE: «Nadie forzó esta puerta. Alguien desde dentro desactivó la alarma».",
      dialogueSpeaker: "PISTA",
      dialogueLine: "Revisa los registros de acceso del terminal norte.",
    },
    rpgLine: "PISTA ENCONTRADA: El código de acceso coincide con la fecha de fundación.",
  },
  {
    id: "nr-nuevo-oficio",
    name: "Crónica del Nuevo Oficio",
    category: "Escena",
    description: "Relato inspirador sobre reinventarse profesionalmente creando soluciones digitales locales.",
    scene: {
      title: "La Primera Entrega Real",
      act: 1,
      location: "Taller de Barrio · 08:15",
      summary: "Con un portátil antiguo y una idea clara, transforma el comercio de su calle.",
      script:
        "Durante meses la persiana de la librería había tenido más polvo que visitas. Aquella mañana, bastaron cuarenta minutos para montar la carta catálogo digital, imprimir el código QR en la puerta y enviar el primer presupuesto claro.\n\nPROTAGONISTA: «No necesitábamos permisos imposibles; solo herramientas limpias y empezar hoy».",
      dialogueSpeaker: "PROTAGONISTA",
      dialogueLine: "Primer encargo entregado a tiempo y cobrado sin intermediarios.",
    },
    rpgLine: "MAESTRO DE OFICIO: Entrega el primer prototipo en la plaza para abrir tu taller.",
  },
  {
    id: "nr-orbita-7",
    name: "Señal en la Órbita 7 (Sci-Fi)",
    category: "Misión RPG",
    description: "Transmisión espacial de emergencia ideal para aventura narrativa o juego 3D.",
    scene: {
      title: "Baliza Silenciosa 07",
      act: 2,
      location: "Estación Orbital · Puente Exterior",
      summary: "Una baliza automatizada emite coordenadas hacia un asteroide habitado.",
      script:
        "Las pantallas de telemetría parpadearon en ámbar mientras la nave atravesaba el anillo de hielo. En el canal de emergencia solo se repetía una melodía de cuatro notas.\n\nPILOTO: «Esa frecuencia no es automática. Alguien nos está esperando dentro del casco».",
      dialogueSpeaker: "SISTEMA IA",
      dialogueLine: "Acoplamiento disponible en compuerta B-02. Oxígeno al 78%.",
    },
    rpgLine: "BALIZA 07: Restaura los 3 núcleos solares para reactivar el salto hiperespacial.",
  },
];

export const MUNDO_ASSET_LIBRARY: Omit<MundoEntry, "id" | "status">[] = [
  { name: "Orden del Yunque Solar", kind: "faccion", owner: "Reino Central", value: "Alianza · Tecnología & Forja", lore: "Gremio de ingenieros y caballeros que protegen los reactores antiguos." },
  { name: "Sindicato Espectro", kind: "faccion", owner: "Suburbios Neón", value: "Hostil · Infiltración & Sabotaje", lore: "Red clandestina de hackers y mercenarios equipados con camuflaje." },
  { name: "Espada de Éter Puro", kind: "artefacto", owner: "Tesoro Real", value: "Arma Legendaria · +45 Daño", lore: "Forjada en un meteorito; corta campos de energía sin sobrecalentarse." },
  { name: "Llave Maestra Hexagonal", kind: "artefacto", owner: "Nivel 2", value: "Objeto Clave de Progresión", lore: "Abre todas las compuertas blindadas de la Ciudadela." },
  { name: "Coloso Titán MK-IV", kind: "personaje", owner: "Sector 09", value: "Jefe Final · 600 HP", lore: "Autómata acorazado con escudo frontal y ráfagas de plasma." },
  { name: "Ciudadela Flotante de Aethel", kind: "lugar", owner: "Norte Celeste", value: "Zona Principal / Hub", lore: "Metrópolis suspendida entre nubes conectada por puentes de cristal." },
  { name: "Fosa Abisal K-12", kind: "lugar", owner: "Océano Profundo", value: "Zona Submarina / Peligro Alto", lore: "Trinchera oceánica iluminada únicamente por cristales bioluminiscentes." },
  { name: "Regla de Energía Única", kind: "regla", owner: "Sistema de Juego", value: "Mecánica Central", lore: "Cada núcleo recolectado recarga un 25% el escudo y habilita el dash." },
];

// ============================================================
// 7. BIBLIOTECAS GRÁFICAS, MOTORFORGE WEB Y GDD OFICIOFORGE
// ============================================================
export interface GraphicTemplateEntry {
  id: string;
  name: string;
  role: string;
  layout: SlideLayoutId;
  palette: EditorialPaletteId;
  kicker: string;
  headline: string;
  body: string;
  cta: string;
  subtitle: string;
}

export const GRAPHIC_TEMPLATE_LIBRARY: GraphicTemplateEntry[] = [
  {
    id: "gr-game-cover",
    name: "Carátula Videojuego AAA",
    role: "portada",
    layout: "cartel",
    palette: "cromo-oscuro",
    kicker: "EDICIÓN DIRECTOR · JUGABLE 3D",
    headline: "OPERACIÓN VÉRTICE",
    body: "Explora 64 géneros interactivos, personaliza tu arsenal y sobrevive al asedio.",
    cta: "JUGAR AHORA",
    subtitle: "Forjas Studio Edition",
  },
  {
    id: "gr-cozy-launch",
    name: "Póster Cozy / Pastel",
    role: "anuncio",
    layout: "editorial-split",
    palette: "revista-moda",
    kicker: "NUEVA TEMPORADA · FORJAS PARTY",
    headline: "PLAZA ESTRELLA Y MASCOTAS",
    body: "Crea tu avatar con peinados, ropa y mascotas adorablemente detalladas.",
    cta: "ENTRAR A LA PLAZA",
    subtitle: "Multijugador & Minijuegos",
  },
  {
    id: "gr-esports-cup",
    name: "Cartel Torneo eSports",
    role: "torneo",
    layout: "magazine-cover",
    palette: "cyber-neon",
    kicker: "CAMPEONATO OFICIAL · 100% EN VIVO",
    headline: "COPA ARENA SUPREMA",
    body: "Clasificatorias abiertas de FPS, MOBA y Lucha 3D en navegador.",
    cta: "INSCRIBIR EQUIPO",
    subtitle: "Premios y Ranking Global",
  },
  {
    id: "gr-pixel-retro",
    name: "Folleto Arcade 2000s HD",
    role: "promo",
    layout: "minimal-poster",
    palette: "retro-arcade",
    kicker: "24 GÉNEROS 2D EN HD",
    headline: "PIXELFORGE COLLECTION",
    body: "Desde Metroidvania y Roguelike hasta Pinball, Match-3 y Ritmo Musical.",
    cta: "PROBAR DEMO",
    subtitle: "60 FPS Fluidos",
  },
  {
    id: "gr-autoempleo-pack",
    name: "Oferta Servicios Autoempleo",
    role: "servicios",
    layout: "ficha-producto",
    palette: "tinta-marfil",
    kicker: "ENTREGA DIRECTA · SIN CUOTAS MENSUALES",
    headline: "WEB + CARTELES + VÍDEO PARA TU NEGOCIO",
    body: "Digitaliza tu comercio o marca personal en 48h con carta QR, presupuesto cerrado y archivos tuyos.",
    cta: "PEDIR PRESUPUESTO",
    subtitle: "Atención directa y factura legal",
  },
  {
    id: "gr-comic-book-release",
    name: "Estreno Cómic / Novela",
    role: "lanzamiento",
    layout: "magazine-cover",
    palette: "noche-azul",
    kicker: "EDICIÓN DIGITAL AUTÓNOMA · CAPÍTULO 01",
    headline: "CRÓNICAS DE MAR DE VIDRIO",
    body: "Incluye lector interactivo en HTML, audiolibro integrado y banda sonora original.",
    cta: "LEER AHORA",
    subtitle: "Disponible gratis en web y descarga",
  },
  {
    id: "gr-stream-evento",
    name: "Cartel Directo / Evento",
    role: "evento",
    layout: "comparison-2col",
    palette: "brutalismo-cemento",
    kicker: "ESTRENO EN DIRECTO · ESTE VIERNES 20:00",
    headline: "TORNEO & PRESENTACIÓN ABIERTA",
    body: "Demostración en vivo de juegos 3D/2D y código de sala público para jugar desde casa.",
    cta: "UNIRSE AL DIRECTO",
    subtitle: "Acceso abierto con código",
  },
];

export interface MotorWebTemplateEntry {
  id: string;
  label: string;
  description: string;
  data: MotorWebappData;
}

export const MOTOR_WEB_LIBRARY: MotorWebTemplateEntry[] = [
  {
    id: "mw-carta-qr",
    label: "Carta Digital QR · Hostelería",
    description: "Carta interactiva para bares, cafeterías o comida casera con selección y total.",
    data: {
      topic: "Carta Digital · Cocina & Café de Barrio",
      subtitle: "Escanea el QR, consulta precios e ingredientes y prepara tu pedido en mesa o para llevar.",
      audience: "Clientes en Local y Para Llevar",
      ctaLabel: "Enviar / Mostrar Pedido",
      contactInfo: "WhatsApp / Teléfono: +34 600 000 000 · Horario 08:00–23:00",
      theme: "paper",
      templateKind: "landing",
      accentColor: "#B45309",
      stepsText:
        "Menú del Día Casero | Primero, segundo a elegir, pan, bebida y postre | 13.50 €\n" +
        "Desayuno Completo | Café de especialidad + tostada tomate/aceite o tortilla | 4.80 €\n" +
        "Ración de Croquetas Artesanas | 8 unidades cremosas de jamón o boletus | 9.50 €\n" +
        "Bocadillo Especial de la Casa | Pan artesano recién horneado con guarnición | 7.20 €",
    },
  },
  {
    id: "mw-reserva-local",
    label: "Reserva & Tarifas · Oficio Local",
    description: "Página de servicios y citas para peluquería, taller, fisioterapia, clases o reparaciones.",
    data: {
      topic: "Servicios Profesionales & Cita Directa",
      subtitle: "Precios cerrados sin sorpresas. Selecciona lo que necesitas y solicita tu cita al momento.",
      audience: "Vecinos, Familias y Empresas Locales",
      ctaLabel: "Solicitar Cita",
      contactInfo: "Cita previa por teléfono/WhatsApp: +34 600 000 000",
      theme: "paper",
      templateKind: "landing",
      accentColor: "#1D4ED8",
      stepsText:
        "Revisión y Diagnóstico Inicial | Comprobación completa y presupuesto previo sin compromiso | 25.00 €\n" +
        "Servicio Estándar (60 min) | Atención personalizada en local o a domicilio | 45.00 €\n" +
        "Bono Mensual 4 Sesiones | Seguimiento semanal con ahorro directo del 15% | 150.00 €\n" +
        "Urgencia en el Mismo Día | Prioridad de agenda bajo disponibilidad | 65.00 €",
    },
  },
  {
    id: "mw-pack-freelance",
    label: "Pack Servicios Freelance",
    description: "Portfolio comercial con paquetes claros de diseño, web, vídeo o juegos.",
    data: {
      topic: "Estudio Creativo · Paquetes Listos Para Lanzar",
      subtitle: "Entregas rápidas, licencia clara y presupuesto cerrado con factura legal.",
      audience: "Autónomos, Comercios e Indie Creators",
      ctaLabel: "Pedir Propuesta",
      contactInfo: "estudio@tudominio.com · Entrega en 5–10 días",
      theme: "dark",
      templateKind: "portfolio",
      accentColor: "#C8A464",
      stepsText:
        "Web Autónoma Sin Cuotas | Landing o carta QR en archivo HTML único lista para publicar | 240.00 €\n" +
        "Pack Redes + 5 Reels | Carruseles, copys y vídeo corto con música libre de derechos | 190.00 €\n" +
        "Prototipo Juego / Gamificación | Minijuego 2D o 3D en navegador para campañas o eventos | 480.00 €\n" +
        "Mantenimiento y Cambios | Actualización mensual de textos, precios y piezas | 75.00 €",
    },
  },
  {
    id: "mw-catalogo-artesano",
    label: "Catálogo Productos / Tienda",
    description: "Escaparate interactivo para artesanía, libros, merchandising o activos digitales.",
    data: {
      topic: "Catálogo Oficial · Ediciones y Encargos",
      subtitle: "Elige tus artículos favoritos y calcula al instante el total del pedido sin comisiones.",
      audience: "Compradores Directos y Coleccionistas",
      ctaLabel: "Confirmar Lista",
      contactInfo: "Pedidos directos: pedidos@tudominio.com",
      theme: "dark",
      templateKind: "landing",
      accentColor: "#059669",
      stepsText:
        "Edición Digital Completa | Descarga inmediata con guía PDF y extras | 12.00 €\n" +
        "Lámina Ilustrada A3 Firmada | Papel algodón 300g con envío protegido | 24.00 €\n" +
        "Pack Libro + Banda Sonora | Obra completa + descarga WAV sin DRM | 29.00 €\n" +
        "Encargo Personalizado | Pieza a medida bajo brief acordado | 85.00 €",
    },
  },
  {
    id: "mw-game-landing",
    label: "Landing Oficial de Videojuego",
    description: "Página web promocional lista para presentar tu juego, controles y descarga.",
    data: {
      topic: "Página Oficial del Videojuego",
      audience: "Jugadores de PC, Navegador y Móvil",
      ctaLabel: "Jugar Demo en Navegador",
      theme: "dark",
      templateKind: "guia",
      stepsText:
        "1 · Historia y Mundo: Descubre los sectores conectados y los jefes finales.\n" +
        "2 · Arsenal y Habilidades: Domina el doble salto, el dash y las 4 armas tácticas.\n" +
        "3 · Multijugador & Party: Únete por código de sala en Forjas Party 3D.\n" +
        "4 · Requisitos Mínimos: Optimizado a 60 FPS para portátiles y móviles.",
    },
  },
  {
    id: "mw-game-wiki",
    label: "Wiki / Enciclopedia de Lore",
    description: "Guía interactiva de personajes, objetos legendarios, bestiario y facciones.",
    data: {
      topic: "Enciclopedia del Universo & Bestiario",
      audience: "Comunidad y Jugadores Exploradores",
      ctaLabel: "Consultar Archivo",
      theme: "paper",
      templateKind: "guia",
      stepsText:
        "Facciones · Orden del Yunque Solar vs Sindicato Espectro.\n" +
        "Artefactos · Espada de Éter Puro (+45 daño) y Llave Hexagonal.\n" +
        "Jefes de Zona · Coloso Titán MK-IV (Fase 2) y Dragón Escarlata.\n" +
        "Secretos · Colecciona todos los orbes para desbloquear el final verdadero.",
    },
  },
  {
    id: "mw-player-quiz",
    label: "Test de Clase de Personaje",
    description: "Quiz interactivo para que los jugadores descubran su clase o rol ideal.",
    data: {
      topic: "¿Qué Clase de Héroe Eres?",
      audience: "Comunidad RPG y Acción",
      ctaLabel: "Ver Mi Clase",
      theme: "dark",
      templateKind: "quiz",
      stepsText:
        "¿Prefieres combate cuerpo a cuerpo o disparos a distancia?\n" +
        "¿Exploras cada rincón secreto o vas directo al jefe final?\n" +
        "¿Juegas en solitario o liderando un escuadrón cooperativo?\n" +
        "¿Qué elemento eliges: Plasma, Acero o Magia Arcana?",
    },
  },
  {
    id: "mw-indie-release-hub",
    label: "Hub Venta Obra (Juego / Libro)",
    description: "Página de lanzamiento con ediciones digital/deluxe, banda sonora y enlace a demo.",
    data: {
      topic: "Lanzamiento Oficial · Edición Independiente",
      subtitle: "Descarga directa sin DRM: elige tu edición o pack completo con banda sonora y extras.",
      audience: "Lectores, Jugadores y Mecenas Indie",
      ctaLabel: "Preparar Pedido / Descarga",
      contactInfo: "itch.io/tu-estudio · soporte@tudominio.com",
      theme: "dark",
      templateKind: "landing",
      accentColor: "#E8C568",
      stepsText:
        "Edición Base Web (.HTML Offline) | Obra completa jugable o legible desde cualquier navegador | 0.00 €\n" +
        "Edición Mecenas + Banda Sonora WAV | Incluye pistas originales sin compresión y arte HD | 7.00 €\n" +
        "Pack Coleccionista Cómic + Libro | Novela interactiva + Webtoon completo + Guía secreta | 12.00 €\n" +
        "Licencia Uso Educativo / Eventos | Autorización para talleres, bibliotecas o eventos locales | 35.00 €",
    },
  },
  {
    id: "mw-directorio-barrio",
    label: "Directorio Comercios / Talleres",
    description: "Escaparate vecinal o bolsa de servicios locales con buscador instantáneo.",
    data: {
      topic: "Red de Profesionales y Comercios Locales",
      subtitle: "Encuentra técnicos, diseñadores, academias y oficios de confianza cerca de ti.",
      audience: "Comunidad Local y Barrios",
      ctaLabel: "Contactar Selección",
      contactInfo: "Coordinación vecinal: hola@tubarrio.local",
      theme: "paper",
      templateKind: "portfolio",
      accentColor: "#0D9488",
      stepsText:
        "Diseño Gráfico, Cartelería y Cartas QR | Presupuesto en 24h para bares y tiendas | 60.00 €\n" +
        "Reparación PC Ligero y Puesta a Punto | Optimización para equipos antiguos sin gastar de más | 35.00 €\n" +
        "Clases de Apoyo Digital y Empleo | CV moderno, portfolio y herramientas gratuitas | 20.00 €\n" +
        "Vídeo Corto y Reels de Producto | Grabación móvil + montaje con música legal | 90.00 €",
    },
  },
];

export interface OficioTemplateEntry {
  id: string;
  label: string;
  description: string;
  build: (project: PubliForgeProject) => OficioDocData;
}

export const OFICIO_GAME_LIBRARY: OficioTemplateEntry[] = [
  {
    id: "of-contrato-antimpago",
    label: "Contrato Encargo + Señal 50%",
    description: "Acuerdo claro de trabajo por hitos: 50% inicial, límite de revisiones y protección contra impagos.",
    build: (project) => ({
      docType: "presupuesto",
      title: `Hoja de Encargo y Condiciones · ${project.brief.name}`,
      client: project.brief.brand || "Cliente / Empresa Contratante",
      date: new Date().toISOString().slice(0, 10),
      body:
        `Objeto del encargo: ${project.brief.product || project.brief.valueProp}.\n` +
        `1) Pago: 50% a la aceptación del presupuesto para reservar agenda; 50% restante contra entrega final verificada.\n` +
        `2) Revisiones: Incluye hasta 2 rondas de ajustes dentro del alcance acordado; cambios extras se presupuestan aparte.\n` +
        `3) Propiedad intelectual: Los derechos de uso pactados se transfieren únicamente tras completarse el 100% del pago.`,
      items: [
        { desc: "Señal de Inicio y Reserva de Agenda (50%)", qty: 1, price: 300 },
        { desc: "Desarrollo, Producción y 2 Rondas de Ajustes", qty: 1, price: 300 },
      ],
      notes:
        "Plantilla orientativa de buenas prácticas comerciales. Verifica tus datos fiscales reales y la normativa vigente antes de firmar.",
      taxRate: 21,
      irpfRate: 15,
    }),
  },
  {
    id: "of-licencia-uso",
    label: "Licencia de Uso Comercial",
    description: "Documento claro para ceder uso comercial de juegos, webs, ilustraciones o música sin perder autoría.",
    build: (project) => ({
      docType: "entrega",
      title: `Certificado de Licencia Comercial · ${project.brief.name}`,
      client: "Licenciatario / Cliente Final",
      date: new Date().toISOString().slice(0, 10),
      body:
        `Por la presente se concede licencia de uso comercial no exclusiva (salvo pacto expreso en contrario) sobre la obra "${project.brief.name}".\n` +
        `Usos autorizados: Publicación en web propia, promoción en redes y distribución al cliente final.\n` +
        `Usos no autorizados sin acuerdo aparte: Reventa como plantilla aislada, apropiación de autoría o sublicencia a terceros.`,
      items: [
        { desc: `Licencia Comercial Obra "${project.brief.name}"`, qty: 1, price: 250 },
        { desc: "Entrega de Archivos Editables / Fuente", qty: 1, price: 150 },
      ],
      notes: "Conserva este documento junto con la factura correspondiente como respaldo de autoría.",
      taxRate: 21,
      irpfRate: 0,
    }),
  },
  {
    id: "of-acta-cierre",
    label: "Acta de Entrega Conforme",
    description: "Comprobante final de entrega de proyecto para evitar disputas o reclamaciones tras finalizar.",
    build: (project) => ({
      docType: "entrega",
      title: `Acta de Entrega y Cierre · ${project.brief.name}`,
      client: project.brief.brand || "Cliente Final",
      date: new Date().toISOString().slice(0, 10),
      body:
        `Se hace entrega completa del paquete acordado para "${project.brief.name}" (${project.brief.product}).\n` +
        `El cliente dispone de 7 días naturales para revisar que todos los archivos funcionan correctamente antes del cierre definitivo del hito.`,
      items: [
        { desc: "Paquete Final Exportado (Web / Piezas / Documentación)", qty: 1, price: 450 },
        { desc: "Guía de Uso y Publicación Autónomos", qty: 1, price: 0 },
      ],
      notes: "A partir de la conformidad, las nuevas ampliaciones se presupuestarán como nueva fase.",
      taxRate: 21,
      irpfRate: 0,
    }),
  },
  {
    id: "of-gdd",
    label: "Documento de Diseño (GDD)",
    description: "Genera automáticamente la Biblia de Diseño completa del juego actual.",
    build: (project) => {
      const g3d = project.scene3d?.gameSpec ?? defaultGame3D();
      const g2d = project.pixel2d ?? defaultPixel2D();
      const mundoCount = project.forges?.mundo.entries.length ?? 0;
      return {
        docType: "brief",
        title: `GDD · ${g3d.title || project.brief.name}`,
        client: project.brief.brand || "Estudio Interno Forjas",
        date: new Date().toISOString().slice(0, 10),
        body:
          `Concepto Principal: ${project.brief.valueProp || project.forges?.narraforge.premise || "Experiencia interactiva completa"}\n` +
          `Motor 3D Activo: Modo "${g3d.mode}" en bioma "${g3d.biome}" (${g3d.levelCount ?? 1} fases, ${g3d.enemyCount} hostiles, ${g3d.collectibleCount} coleccionables).\n` +
          `Motor 2D Activo: Modo "${g2d.mode}" con ${g2d.levels?.length ?? 1} niveles y ${g2d.sprites.length} sprites.\n` +
          `Biblia de Mundo: ${mundoCount} entidades registradas en MundoForge.`,
        items: [
          { desc: `Arquitectura y Mecánicas (${g3d.mode} / ${g2d.mode})`, qty: 1, price: 1200 },
          { desc: `Diseño de Niveles (${(g3d.levelCount ?? 1) + (g2d.levels?.length ?? 1)} fases)`, qty: 1, price: 950 },
          { desc: "Arte 3D/2D, Sprites y Banda Sonora WebAudio", qty: 1, price: 850 },
          { desc: "QA, Exportación HTML Autónomo y Publicación", qty: 1, price: 450 },
        ],
        notes: "Documento generado directamente desde el proyecto activo en FORJAS.",
        taxRate: 21,
      };
    },
  },
  {
    id: "of-press",
    label: "Nota de Prensa Lanzamiento",
    description: "Comunicado listo para medios, festivales indie y tiendas digitales.",
    build: (project) => ({
      docType: "entrega",
      title: `Dossier de Prensa · ${project.brief.name}`,
      client: "Prensa & Publishers",
      date: new Date().toISOString().slice(0, 10),
      body:
        `Anuncio oficial de "${project.brief.name}", desarrollado con FORJAS Suite.\n` +
        `Incluye campaña completa jugable en navegador y escritorio sin descargas pesadas, banda sonora procedural y soporte táctil móvil.`,
      items: [
        { desc: "Build Jugable WebGL / HTML5 Autónomo", qty: 1, price: 0 },
        { desc: "Kit Gráfico (Carátulas, Pósters y Reels)", qty: 1, price: 0 },
        { desc: "Cómic / Lore Oficial Integrado", qty: 1, price: 0 },
      ],
      notes: "Contacto de prensa y claves de demostración disponibles bajo solicitud.",
      taxRate: 0,
    }),
  },
];

// Helper to create a graphic slide ready to append to project.graphic.slides
export function buildSlideFromTemplate(tpl: GraphicTemplateEntry) {
  return {
    id: uid("slide"),
    role: tpl.role,
    layout: tpl.layout,
    kicker: tpl.kicker,
    headline: tpl.headline,
    body: tpl.body,
    cta: tpl.cta,
    subtitle: tpl.subtitle,
    paletteOverride: tpl.palette,
    headlineScale: 1,
    lineHeight: 1.08,
    align: "left" as const,
    grade: {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      brightness: 1,
      contrast: 1.04,
      saturation: 1.05,
      temperature: 0,
      scrim: 0.42,
      grain: 0.05,
    },
    durationSec: 4,
    motion: "zoom-in" as const,
    transition: "fade" as const,
  };
}

export function buildDefaultSongTracks(patternMatrix: number[][], existing?: MusicSequencerProject["tracks"]): MusicSequencerProject["tracks"] {
  const baseLabels: { id: string; label: string; wave: "kick" | "snare" | "hat" | "bass" | "lead" | "arp"; midi: number[] }[] = [
    { id: "tr_kick", label: "Bombo (Kick)", wave: "kick", midi: [36] },
    { id: "tr_snare", label: "Caja (Snare)", wave: "snare", midi: [38] },
    { id: "tr_hat", label: "Charles (Hi-Hat)", wave: "hat", midi: [42] },
    { id: "tr_bass", label: "Bajo (Bass)", wave: "bass", midi: [36, 36, 43, 41, 39, 36, 43, 48] },
    { id: "tr_lead", label: "Melodía (Lead)", wave: "lead", midi: [60, 63, 67, 70, 72, 67, 63, 60] },
    { id: "tr_arp", label: "Arpegio (Arp)", wave: "arp", midi: [48, 55, 60, 63, 67, 63, 60, 55] },
  ];
  return baseLabels.map((b, idx) => ({
    id: existing?.[idx]?.id || b.id,
    label: b.label,
    wave: b.wave,
    midiNotes: existing?.[idx]?.midiNotes?.length ? existing[idx].midiNotes : b.midi,
    pattern: patternMatrix[idx] ? [...patternMatrix[idx]] : new Array(16).fill(0),
    muted: false,
  }));
}

export function buildGameLifecycleDefaults(title: string): GameLifecycleConfig {
  return defaultGameLifecycle(title);
}

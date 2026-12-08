import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type {
  ForjasLobbyThemeId,
  ForjasPartyState,
  GameMusicPreset,
} from "../types/studio";

export interface ForjasPartyPortal {
  id: string;
  gameId: number;
  index: number;
  title: string;
  shortTitle: string;
  category: string;
  objective: string;
  controlsHint: string;
  accentHex: string;
  rewardPoints: number;
  musicPreset: GameMusicPreset;
}

export interface ForjasBotCrew {
  id: string;
  name: string;
  armorColor: string;
  accentColor: string;
  visorColor: string;
  crestStyle: ForjasPartyState["crestStyle"];
  backpackStyle: ForjasPartyState["backpackStyle"];
  avatarStyle?: ForjasPartyState["avatarStyle"];
  headStyle?: ForjasPartyState["headStyle"];
  skinColor?: string;
  hairStyle?: ForjasPartyState["hairStyle"];
  hairColor?: string;
  accessory?: ForjasPartyState["accessory"];
  petKind?: ForjasPartyState["petKind"];
  baseScore: number;
}

export const FORJAS_PARTY_BOTS: ForjasBotCrew[] = [
  {
    id: "bot_vega",
    name: "VALERIA NOVA",
    armorColor: "#F472B6",
    accentColor: "#FDE047",
    visorColor: "#F43F5E",
    crestStyle: "standard",
    backpackStyle: "none",
    avatarStyle: "glam",
    headStyle: "face",
    skinColor: "#F5C6A5",
    hairStyle: "long-waves",
    hairColor: "#5C3327",
    accessory: "tiara",
    petKind: "cat",
    baseScore: 1450,
  },
  {
    id: "bot_nori",
    name: "NORI STAR",
    armorColor: "#38BDF8",
    accentColor: "#F9A8D4",
    visorColor: "#22D3EE",
    crestStyle: "standard",
    backpackStyle: "none",
    avatarStyle: "sporty",
    headStyle: "face",
    skinColor: "#F7D5BA",
    hairStyle: "twin-buns",
    hairColor: "#A855F7",
    accessory: "headphones",
    petKind: "star-drone",
    baseScore: 1120,
  },
  {
    id: "bot_kael",
    name: "KAEL ATELIER",
    armorColor: "#C084FC",
    accentColor: "#F472B6",
    visorColor: "#FDE68A",
    crestStyle: "standard",
    backpackStyle: "cape-pack",
    avatarStyle: "casual",
    headStyle: "face",
    skinColor: "#D99B78",
    hairStyle: "bob",
    hairColor: "#1F1B24",
    accessory: "glasses",
    petKind: "bunny",
    baseScore: 980,
  },
  {
    id: "bot_sombra",
    name: "LUNA Z-09",
    armorColor: "#1F2937",
    accentColor: "#A855F7",
    visorColor: "#E879F9",
    crestStyle: "antenna",
    backpackStyle: "thruster",
    avatarStyle: "armor",
    headStyle: "helmet",
    baseScore: 760,
  },
  {
    id: "bot_bruma",
    name: "MAIA BRUMA",
    armorColor: "#10B981",
    accentColor: "#FDE68A",
    visorColor: "#6EE7B7",
    crestStyle: "standard",
    backpackStyle: "none",
    avatarStyle: "casual",
    headStyle: "face",
    skinColor: "#E7B494",
    hairStyle: "ponytail",
    hairColor: "#B45309",
    accessory: "cat-ears",
    petKind: "fox",
    baseScore: 540,
  },
];

export const FORJAS_PARTY_PORTALS: ForjasPartyPortal[] = [
  {
    id: "fp_01",
    gameId: 1,
    index: 1,
    title: "El Bote 3D",
    shortTitle: "EL BOTE 3D",
    category: "Acción & Sigilo",
    objective: "Patea el bote metálico 3D y libera a tus 3 compañeros antes de que te atrapen.",
    controlsHint: "WASD mover · Shift esprintar · Espacio/Clic patear bote · E liberar jaula",
    accentHex: "#FF3B4E",
    rewardPoints: 340,
    musicPreset: "electro",
  },
  {
    id: "fp_02",
    gameId: 2,
    index: 2,
    title: "Escondite 3D",
    shortTitle: "ESCONDITE 3D",
    category: "Sigilo Táctico",
    objective: "Escóndete tras los módulos 3D y evita la linterna del Buscador durante 2 rondas.",
    controlsHint: "WASD mover · E agacharse en escondite · Arrastra para vigilar cámara",
    accentHex: "#2F7BFF",
    rewardPoints: 330,
    musicPreset: "noir",
  },
  {
    id: "fp_03",
    gameId: 3,
    index: 3,
    title: "Disparates 3D",
    shortTitle: "DISPARATES 3D",
    category: "Show de Comedia",
    objective: "Haz girar los 3 monolitos de palabras en 3D y dispara el remate que haga reír al público.",
    controlsHint: "Clic en monolitos 3D para girar · Botón/Espacio lanzar remate 3D",
    accentHex: "#FF6EC7",
    rewardPoints: 280,
    musicPreset: "chiptune",
  },
  {
    id: "fp_04",
    gameId: 4,
    index: 4,
    title: "Hombre Lobo 3D",
    shortTitle: "HOMBRE LOBO 3D",
    category: "Deducción Social",
    objective: "Inspecciona en 3D los gestos lunares de la aldea y acusa al Hombre Lobo oculto.",
    controlsHint: "WASD/Arrastrar cámara para observar ojos y huellas · Clic en aldeano para acusar",
    accentHex: "#8A5CFF",
    rewardPoints: 380,
    musicPreset: "noir",
  },
  {
    id: "fp_05",
    gameId: 5,
    index: 5,
    title: "Pilla Pilla 3D",
    shortTitle: "PILLA PILLA 3D",
    category: "Persecución Arena",
    objective: "Corre, salta obstáculos y recoge 5 núcleos de energía sin que los cazadores te pillen.",
    controlsHint: "WASD mover · Shift turbo · Espacio saltar · Arrastrar cámara",
    accentHex: "#45E98A",
    rewardPoints: 340,
    musicPreset: "synthwave",
  },
  {
    id: "fp_06",
    gameId: 6,
    index: 6,
    title: "Rayuela 3D",
    shortTitle: "RAYUELA 3D",
    category: "Equilibrio & Saltos",
    objective: "Salta las 10 losas flotantes de la Rayuela espacial del 1 al 10 sin fallar el orden.",
    controlsHint: "WASD dirigir salto · Espacio saltar a la siguiente losa iluminada",
    accentHex: "#FFD93D",
    rewardPoints: 320,
    musicPreset: "chiptune",
  },
  {
    id: "fp_07",
    gameId: 7,
    index: 7,
    title: "Tres en Raya 3D",
    shortTitle: "TRES EN RAYA 3D",
    category: "Tablero Espacial",
    objective: "Alinea 3 tótems dorados en la matriz 3×3 de cubos flotantes frente a la IA.",
    controlsHint: "Clic directo sobre cualquier cubo 3D del tablero · Arrastrar para orbitar",
    accentHex: "#22E6FF",
    rewardPoints: 290,
    musicPreset: "minimal",
  },
  {
    id: "fp_08",
    gameId: 8,
    index: 8,
    title: "Memoria 3D",
    shortTitle: "MEMORIA 3D",
    category: "Agilidad Visual",
    objective: "Voltea las 12 losas 3D giratorias y empareja las 6 esculturas gemelas ocultas.",
    controlsHint: "Clic sobre las losas 3D para girarlas 180° y revelar su figura 3D",
    accentHex: "#FF9A3D",
    rewardPoints: 310,
    musicPreset: "lofi",
  },
  {
    id: "fp_09",
    gameId: 9,
    index: 9,
    title: "Simón Dice 3D",
    shortTitle: "SIMÓN DICE 3D",
    category: "Memoria Musical",
    objective: "Observa los 4 pilones reactores 3D y repite la secuencia exacta de luces y tonos.",
    controlsHint: "Clic en pilones 3D o teclas [1-4] · Completa 4 rondas crecientes",
    accentHex: "#FF3EA5",
    rewardPoints: 330,
    musicPreset: "minimal",
  },
  {
    id: "fp_10",
    gameId: 10,
    index: 10,
    title: "Piedra Papel Tijera 3D",
    shortTitle: "PIEDRA PAPEL TIJERA",
    category: "Duelo Coliseo",
    objective: "Lanza tu escultura 3D (Piedra, Papel o Tijera) al centro del coliseo y vence al rival.",
    controlsHint: "Clic en las 3 esculturas 3D flotantes o teclas [1] [2] [3]",
    accentHex: "#B9B8FF",
    rewardPoints: 270,
    musicPreset: "epic",
  },
  {
    id: "fp_11",
    gameId: 11,
    index: 11,
    title: "Ahorcado 3D",
    shortTitle: "AHORCADO 3D",
    category: "Ingeniería & Palabras",
    objective: "Resuelve las palabras secretas pulsando cubos de letras 3D antes de activar los 6 láseres.",
    controlsHint: "Clic en los cubos de letras 3D o escribe directamente con tu teclado",
    accentHex: "#FF6B35",
    rewardPoints: 320,
    musicPreset: "ambient",
  },
  {
    id: "fp_12",
    gameId: 12,
    index: 12,
    title: "Sopa de Letras 3D",
    shortTitle: "SOPA DE LETRAS 3D",
    category: "Holograma Léxico",
    objective: "Localiza 4 palabras ocultas en el cubo matricial 6×6 clicando inicio y fin de palabra.",
    controlsHint: "Clic en primera y última letra de cada palabra en la matriz 3D",
    accentHex: "#3DDC6A",
    rewardPoints: 350,
    musicPreset: "lofi",
  },
  {
    id: "fp_13",
    gameId: 13,
    index: 13,
    title: "Carrera de Sacos 3D",
    shortTitle: "CARRERA DE SACOS 3D",
    category: "Atletismo 3D",
    objective: "Impulsa tu salto dentro del saco 3D en el momento óptimo y cruza la meta primero.",
    controlsHint: "Espacio o Clic rítmico para saltar vallas y ganar turbo hasta la meta",
    accentHex: "#FFD93D",
    rewardPoints: 340,
    musicPreset: "rock",
  },
  {
    id: "fp_14",
    gameId: 14,
    index: 14,
    title: "El Pañuelo 3D",
    shortTitle: "EL PAÑUELO 3D",
    category: "Reflejos Puros",
    objective: "Espera a que la baliza central se ponga VERDE ESMERALDA y arrebata el pañuelo dorado antes que el bot.",
    controlsHint: "NO te adelantes al verde · Pulsa Espacio o Clic en cuanto suene y brille verde",
    accentHex: "#FF3EA5",
    rewardPoints: 310,
    musicPreset: "synthwave",
  },
  {
    id: "fp_15",
    gameId: 15,
    index: 15,
    title: "Sillas Musicales 3D",
    shortTitle: "SILLAS MUSICALES 3D",
    category: "Supervivencia Musical",
    objective: "Gira alrededor del ring mientras suena el ritmo y corre a sentarte en cuanto pare la música.",
    controlsHint: "WASD mover alrededor · E o Clic al parar la música sobre silla libre",
    accentHex: "#8A5CFF",
    rewardPoints: 360,
    musicPreset: "electro",
  },
  {
    id: "fp_16",
    gameId: 16,
    index: 16,
    title: "Teléfono Roto 3D",
    shortTitle: "TELÉFONO ROTO 3D",
    category: "Cadena Acústica",
    objective: "Sigue la onda sonora entre cabinas 3D y descifra el mensaje original sin que se corrompa.",
    controlsHint: "Observa cada susurro en las pantallas 3D y elige la frase original correcta",
    accentHex: "#22E6FF",
    rewardPoints: 300,
    musicPreset: "ambient",
  },
  {
    id: "fp_17",
    gameId: 17,
    index: 17,
    title: "Quién es Quién 3D",
    shortTitle: "QUIÉN ES QUIÉN 3D",
    category: "Galería 3D",
    objective: "Usa los escáneres de rasgos para hundir pedestales y señala al sospechoso 3D secreto.",
    controlsHint: "Pulsa los filtros de rasgo y luego haz Clic directo en la estatua 3D culpable",
    accentHex: "#FF9A3D",
    rewardPoints: 340,
    musicPreset: "noir",
  },
  {
    id: "fp_18",
    gameId: 18,
    index: 18,
    title: "Bingo 3D",
    shortTitle: "BINGO 3D",
    category: "Bombo Físico 3D",
    objective: "Haz girar el bombo 3D con bolas numeradas y marca tu cartón metálico hasta cantar ¡BINGO!",
    controlsHint: "Pulsa Sacar Bola 3D y haz Clic en los números coincidentes del cartón 3D",
    accentHex: "#FF3B4E",
    rewardPoints: 330,
    musicPreset: "chiptune",
  },
  {
    id: "fp_19",
    gameId: 19,
    index: 19,
    title: "Quiz Tendencia 3D",
    shortTitle: "QUIZ TENDENCIA 3D",
    category: "Plató TV 3D",
    objective: "Lee la pantalla gigante del plató y corre físicamente a la plataforma A, B o C correcta.",
    controlsHint: "WASD / D-Pad para situarte sobre la baldosa luminosa A, B o C antes del láser",
    accentHex: "#45E98A",
    rewardPoints: 320,
    musicPreset: "electro",
  },
  {
    id: "fp_20",
    gameId: 20,
    index: 20,
    title: "Parkour 3D",
    shortTitle: "PARKOUR 3D",
    category: "Agilidad Extrema",
    objective: "Supera plataformas móviles, barras giratorias y bloques en el vacío hasta el Trofeo 3D.",
    controlsHint: "WASD mover · Espacio saltar (doble salto disponible) · Shift esprintar",
    accentHex: "#2F7BFF",
    rewardPoints: 420,
    musicPreset: "synthwave",
  },
  {
    id: "fp_21",
    gameId: 21,
    index: 21,
    title: "Vota al Impostor 3D",
    shortTitle: "VOTA AL IMPOSTOR 3D",
    category: "Nave & Sabotaje",
    objective: "Observa en 3D quién finge tareas o usa las trampillas rojas y vota al Impostor.",
    controlsHint: "WASD explorar reactor · Arrastrar cámara · Clic en el sospechoso para votar",
    accentHex: "#FF3EA5",
    rewardPoints: 400,
    musicPreset: "noir",
  },
  {
    id: "fp_22",
    gameId: 22,
    index: 22,
    title: "Dibuja y Adivina 3D",
    shortTitle: "DIBUJA Y ADIVINA 3D",
    category: "Caballete Neón 3D",
    objective: "Pinta trazos 3D en el caballete para que el jurado IA acierte y adivina su dibujo 3D.",
    controlsHint: "Arrastra el puntero sobre el lienzo 3D para pintar o escribe/elige la respuesta",
    accentHex: "#FFD93D",
    rewardPoints: 350,
    musicPreset: "lofi",
  },
];

// Reusable math helpers outside loops
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();

export function detectSoftwareGl(): boolean {
  const probe = document.createElement("canvas").getContext("webgl2");
  if (!probe) return true;
  const ext = probe.getExtension("WEBGL_debug_renderer_info");
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
  const gpu = String(probe.getParameter(param) || "");
  probe.getExtension("WEBGL_lose_context")?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export interface ResourceTracker {
  geos: THREE.BufferGeometry[];
  mats: THREE.Material[];
  texs: THREE.Texture[];
}

export function trackGeo<T extends THREE.BufferGeometry>(t: ResourceTracker, g: T): T {
  t.geos.push(g);
  return g;
}

export function trackMat<T extends THREE.Material>(t: ResourceTracker, m: T): T {
  t.mats.push(m);
  return m;
}

export function disposeTracker(t: ResourceTracker): void {
  t.geos.forEach((g) => g.dispose());
  t.mats.forEach((m) => m.dispose());
  t.texs.forEach((tx) => tx.dispose());
  t.geos.length = 0;
  t.mats.length = 0;
  t.texs.length = 0;
}

export type LobbyEmoteType =
  | "idle"
  | "walk"
  | "celebrate"
  | "dance"
  | "wave"
  | "heart";

export interface AvatarRig {
  root: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  headGroup: THREE.Group;
  crownMesh?: THREE.Object3D;
}

export interface PetRig {
  root: THREE.Group;
  body: THREE.Group;
  tail?: THREE.Object3D;
  floatBob: boolean;
}

function makeFaceTexture(
  skinColor: string,
  eyeColor: string,
  facePreset: ForjasPartyState["facePreset"],
  facialHair: ForjasPartyState["facialHair"],
  tracker: ResourceTracker
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = skinColor || "#F5C6A5";
    ctx.fillRect(0, 0, 256, 256);

    const preset = facePreset || "cute";
    const beard = facialHair || "none";

    // Subtle rosy cheeks (lighter for cool/determined)
    if (preset === "cute" || preset === "wink") {
      const blush = (x: number, y: number) => {
        const g = ctx.createRadialGradient(x, y, 4, x, y, 26);
        g.addColorStop(0, "rgba(244, 114, 182, 0.52)");
        g.addColorStop(1, "rgba(244, 114, 182, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - 28, y - 28, 56, 56);
      };
      blush(62, 154);
      blush(194, 154);
    }

    // Expressive eyes
    const drawEye = (cx: number, cy: number, winkClosed = false) => {
      if (winkClosed) {
        ctx.strokeStyle = "#18181B";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 16, 1.15 * Math.PI, 1.85 * Math.PI);
        ctx.stroke();
        return;
      }
      const eyeH = preset === "cool" ? 16 : preset === "determined" ? 18 : 22;
      ctx.fillStyle = "#18181B";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 17, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = eyeColor || "#38BDF8";
      ctx.beginPath();
      ctx.ellipse(cx, cy + 3, 12, Math.max(9, eyeH - 8), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 5, 5, 0, Math.PI * 2);
      ctx.arc(cx + 5, cy + 4, 2.5, 0, Math.PI * 2);
      ctx.fill();

      if (preset === "cute" || preset === "wink") {
        ctx.strokeStyle = "#18181B";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy - 12);
        ctx.quadraticCurveTo(cx, cy - 26, cx + 18, cy - 12);
        ctx.stroke();
      }
    };
    drawEye(84, 118, preset === "wink");
    drawEye(172, 118, false);

    // Eyebrows styled per preset
    ctx.strokeStyle = "#2A1B16";
    ctx.lineWidth = preset === "cool" || preset === "determined" ? 7 : 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (preset === "determined") {
      ctx.moveTo(62, 82);
      ctx.lineTo(104, 92);
      ctx.moveTo(194, 82);
      ctx.lineTo(152, 92);
    } else if (preset === "cool") {
      ctx.moveTo(62, 88);
      ctx.lineTo(104, 86);
      ctx.moveTo(152, 86);
      ctx.lineTo(194, 80);
    } else {
      ctx.moveTo(64, 84);
      ctx.quadraticCurveTo(84, 76, 102, 84);
      ctx.moveTo(154, 84);
      ctx.quadraticCurveTo(172, 76, 192, 84);
    }
    ctx.stroke();

    // Facial hair (rendered before mouth highlight)
    if (beard === "stubble") {
      ctx.fillStyle = "rgba(32, 24, 22, 0.28)";
      ctx.beginPath();
      ctx.ellipse(128, 212, 86, 48, 0, 0, Math.PI);
      ctx.fill();
    } else if (beard === "goatee") {
      ctx.fillStyle = "#291D19";
      ctx.beginPath();
      ctx.roundRect(102, 184, 52, 60, 18);
      ctx.fill();
      ctx.fillRect(96, 152, 64, 10);
    } else if (beard === "beard") {
      ctx.fillStyle = "#291D19";
      ctx.beginPath();
      ctx.moveTo(34, 146);
      ctx.quadraticCurveTo(40, 248, 128, 250);
      ctx.quadraticCurveTo(216, 248, 222, 146);
      ctx.lineTo(202, 148);
      ctx.quadraticCurveTo(186, 192, 128, 192);
      ctx.quadraticCurveTo(70, 192, 54, 148);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(92, 150, 72, 12);
    }

    // Mouth / smile
    ctx.strokeStyle = beard === "beard" ? "#F5C6A5" : preset === "cool" ? "#5C2B29" : "#B4535A";
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (preset === "cool") {
      ctx.moveTo(108, 168);
      ctx.quadraticCurveTo(132, 174, 152, 160);
    } else if (preset === "determined") {
      ctx.moveTo(106, 168);
      ctx.quadraticCurveTo(128, 163, 150, 168);
    } else {
      ctx.arc(128, 162, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tracker.texs.push(tex);
  return tex;
}

export function createForjasAvatarGroup(
  cfg: Partial<ForjasPartyState>,
  tracker: ResourceTracker
): AvatarRig {
  const root = new THREE.Group();
  const style = cfg.avatarStyle || "armor";
  const resolvedHead =
    cfg.headStyle || (style === "armor" || style === "knight" ? "helmet" : "face");
  const isHelmet = resolvedHead === "helmet";
  const armoredBody = style === "armor" || style === "knight";

  const metalness = armoredBody
    ? cfg.finish === "chrome"
      ? 0.94
      : cfg.finish === "metallic"
        ? 0.68
        : 0.16
    : cfg.finish === "chrome"
      ? 0.5
      : 0.12;
  const roughness = armoredBody
    ? cfg.finish === "chrome"
      ? 0.14
      : cfg.finish === "metallic"
        ? 0.28
        : 0.72
    : cfg.finish === "chrome"
      ? 0.24
      : 0.55;

  const primaryMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.armorColor || "#F472B6"),
      metalness,
      roughness,
    })
  );
  const accentMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.accentColor || "#FDE047"),
      metalness: armoredBody ? Math.max(0.55, metalness) : 0.32,
      roughness: armoredBody ? Math.min(0.32, roughness) : 0.36,
    })
  );
  const darkJointMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color:
        style === "armor" || style === "ninja"
          ? 0x0f131b
          : style === "suit"
            ? 0x181c26
            : 0x262938,
      metalness: 0.18,
      roughness: 0.68,
    })
  );
  const skinColor = cfg.skinColor || "#F5C6A5";
  const skinMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(skinColor),
      metalness: 0.04,
      roughness: 0.62,
    })
  );
  const vCol = new THREE.Color(cfg.visorColor || "#38BDF8");
  const visorMat = trackMat(
    tracker,
    new THREE.MeshPhysicalMaterial({
      color: vCol,
      emissive: vCol.clone().multiplyScalar(0.68),
      emissiveIntensity: 0.95,
      metalness: 0.18,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    })
  );
  const hairMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.hairColor || "#4A2C2A"),
      metalness: 0.15,
      roughness: 0.45,
    })
  );

  // Legs with hip pivot at y = 0.68 so boots/sneakers rest strictly on y = 0
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.16, 0.68, 0);

    const isFashion = !armoredBody;
    const thighColorMat =
      style === "glam"
        ? skinMat
        : style === "suit" || style === "knight"
          ? primaryMat
          : darkJointMat;
    const thigh = new THREE.Mesh(
      trackGeo(
        tracker,
        new THREE.BoxGeometry(isFashion ? 0.185 : 0.22, 0.34, isFashion ? 0.195 : 0.24)
      ),
      armoredBody ? primaryMat : thighColorMat
    );
    thigh.position.y = -0.17;
    thigh.castShadow = true;

    const shinMat =
      style === "glam" || style === "suit"
        ? primaryMat
        : style === "sporty"
          ? skinMat
          : darkJointMat;
    const shin = new THREE.Mesh(
      trackGeo(
        tracker,
        new THREE.BoxGeometry(isFashion ? 0.165 : 0.21, 0.26, isFashion ? 0.175 : 0.24)
      ),
      armoredBody ? primaryMat : shinMat
    );
    shin.position.y = -0.45;
    shin.castShadow = true;

    const shoeMat =
      armoredBody
        ? primaryMat
        : style === "suit" || style === "ninja"
          ? darkJointMat
          : accentMat;
    const shoe = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.21, 0.14, 0.31)),
      shoeMat
    );
    shoe.position.set(0, -0.61, -0.04); // bottom at 0.00!
    shoe.castShadow = true;

    if (armoredBody) {
      const knee = new THREE.Mesh(
        trackGeo(tracker, new THREE.BoxGeometry(0.24, 0.1, 0.26)),
        accentMat
      );
      knee.position.y = -0.34;
      hip.add(knee);
    }

    hip.add(thigh, shin, shoe);
    return hip;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  root.add(legL, legR);

  // Waist / Skirt / Trench Coat / Belt
  if (style === "glam") {
    const skirt = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.27, 0.45, 0.4, 20)),
      primaryMat
    );
    skirt.position.y = 0.72;
    skirt.castShadow = true;
    const ribbonBelt = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.275, 0.285, 0.09, 20)),
      accentMat
    );
    ribbonBelt.position.y = 0.91;
    root.add(skirt, ribbonBelt);
  } else if (style === "sporty") {
    const shorts = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.56, 0.22, 0.34)),
      primaryMat
    );
    shorts.position.y = 0.72;
    const stripe = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.58, 0.06, 0.36)),
      accentMat
    );
    stripe.position.y = 0.81;
    root.add(shorts, stripe);
  } else if (style === "cyber-coat") {
    const coatBack = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.56, 0.56, 0.06)),
      primaryMat
    );
    coatBack.position.set(0, 0.62, 0.18);
    coatBack.rotation.x = 0.14;
    const coatSideL = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.06, 0.52, 0.28)),
      primaryMat
    );
    coatSideL.position.set(-0.29, 0.62, 0.04);
    const coatSideR = coatSideL.clone();
    coatSideR.position.x = 0.29;
    const trimGlow = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.58, 0.05, 0.07)),
      visorMat
    );
    trimGlow.position.set(0, 0.36, 0.22);
    root.add(coatBack, coatSideL, coatSideR, trimGlow);
  } else if (style === "knight") {
    const tassetL = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.25, 0.28, 0.35)),
      accentMat
    );
    tassetL.position.set(-0.17, 0.72, 0);
    const tassetR = tassetL.clone();
    tassetR.position.x = 0.17;
    const waistPlate = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.62, 0.14, 0.38)),
      darkJointMat
    );
    waistPlate.position.y = 0.78;
    root.add(tassetL, tassetR, waistPlate);
  } else {
    const belt = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.6, 0.14, 0.36)),
      style === "ninja" ? accentMat : darkJointMat
    );
    belt.position.y = 0.74;
    const buckle = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.18, 0.1, 0.39)),
      style === "ninja" ? darkJointMat : accentMat
    );
    buckle.position.y = 0.74;
    root.add(belt, buckle);
  }

  // Torso
  const torsoWidth = armoredBody ? 0.66 : style === "streetwear" ? 0.6 : 0.54;
  const torsoDepth = armoredBody ? 0.38 : style === "streetwear" ? 0.35 : 0.31;
  const torsoMat = style === "ninja" ? darkJointMat : primaryMat;
  const torso = new THREE.Mesh(
    trackGeo(tracker, new THREE.BoxGeometry(torsoWidth, 0.62, torsoDepth)),
    torsoMat
  );
  torso.position.y = 1.13;
  torso.castShadow = true;
  root.add(torso);

  if (style === "armor") {
    const chestPlate = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.54, 0.38, 0.42)),
      accentMat
    );
    chestPlate.position.y = 1.18;
    chestPlate.castShadow = true;
    const chestCore = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.09, 0.09, 0.04, 16)),
      visorMat
    );
    chestCore.rotation.x = Math.PI / 2;
    chestCore.position.set(0, 1.2, -0.21);
    root.add(chestPlate, chestCore);
  } else if (style === "knight") {
    const breastplate = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.6, 0.42, 0.42)),
      primaryMat
    );
    breastplate.position.y = 1.18;
    const crest = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.16, 0.32, 0.44)),
      accentMat
    );
    crest.position.y = 1.18;
    root.add(breastplate, crest);
  } else if (style === "casual") {
    const innerTee = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.32, 0.56, 0.33)),
      accentMat
    );
    innerTee.position.y = 1.13;
    const collar = new THREE.Mesh(
      trackGeo(tracker, new THREE.TorusGeometry(0.18, 0.055, 8, 18)),
      primaryMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.44;
    root.add(innerTee, collar);
  } else if (style === "streetwear") {
    const hoodBack = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.46, 0.22, 0.22)),
      primaryMat
    );
    hoodBack.position.set(0, 1.42, 0.18);
    const pocket = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.38, 0.18, 0.05)),
      accentMat
    );
    pocket.position.set(0, 0.96, -0.18);
    const strGeo = trackGeo(tracker, new THREE.BoxGeometry(0.035, 0.22, 0.04));
    const sL = new THREE.Mesh(strGeo, accentMat);
    sL.position.set(-0.07, 1.32, -0.19);
    const sR = sL.clone();
    sR.position.x = 0.07;
    root.add(hoodBack, pocket, sL, sR);
  } else if (style === "jacket") {
    const tee = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.24, 0.56, 0.33)),
      accentMat
    );
    tee.position.y = 1.13;
    const lapelGeo = trackGeo(tracker, new THREE.BoxGeometry(0.12, 0.48, 0.05));
    const lL = new THREE.Mesh(lapelGeo, darkJointMat);
    lL.position.set(-0.15, 1.16, -0.16);
    const lR = lL.clone();
    lR.position.x = 0.15;
    root.add(tee, lL, lR);
  } else if (style === "ninja") {
    const scarf = new THREE.Mesh(
      trackGeo(tracker, new THREE.TorusGeometry(0.21, 0.07, 8, 18)),
      primaryMat
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.45;
    const sash = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.12, 0.68, 0.34)),
      accentMat
    );
    sash.position.y = 1.13;
    sash.rotation.z = 0.45;
    const tailScarf = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.16, 0.46, 0.04)),
      primaryMat
    );
    tailScarf.position.set(0.1, 1.24, 0.22);
    tailScarf.rotation.z = -0.25;
    root.add(scarf, sash, tailScarf);
  } else if (style === "cyber-coat") {
    const innerChest = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.28, 0.58, 0.33)),
      darkJointMat
    );
    innerChest.position.y = 1.13;
    const collar = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.56, 0.16, 0.24)),
      visorMat
    );
    collar.position.set(0, 1.44, 0.08);
    root.add(innerChest, collar);
  } else if (style === "suit") {
    const shirt = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.22, 0.56, 0.33)),
      trackMat(
        tracker,
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      )
    );
    shirt.position.y = 1.14;
    const tie = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.07, 0.42, 0.04)),
      accentMat
    );
    tie.position.set(0, 1.16, -0.175);
    root.add(shirt, tie);
  } else if (style === "glam") {
    const heartGem = new THREE.Mesh(
      trackGeo(tracker, new THREE.OctahedronGeometry(0.1, 0)),
      visorMat
    );
    heartGem.position.set(0, 1.24, -0.17);
    const trim = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.56, 0.1, 0.33)),
      accentMat
    );
    trim.position.y = 1.38;
    root.add(heartGem, trim);
  } else if (style === "sporty") {
    const bib = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.42, 0.28, 0.33)),
      accentMat
    );
    bib.position.y = 1.2;
    root.add(bib);
  }

  // Arms
  const makeArm = (side: -1 | 1) => {
    const sh = new THREE.Group();
    sh.position.set(side * (armoredBody ? 0.44 : 0.37), 1.38, 0);

    if (armoredBody) {
      const pauldron = new THREE.Mesh(
        trackGeo(tracker, new THREE.BoxGeometry(0.26, 0.24, 0.3)),
        accentMat
      );
      pauldron.position.y = -0.04;
      sh.add(pauldron);
    } else {
      const sleeve = new THREE.Mesh(
        trackGeo(tracker, new THREE.SphereGeometry(0.11, 10, 10)),
        style === "glam" ? accentMat : style === "ninja" ? darkJointMat : primaryMat
      );
      sleeve.position.y = -0.03;
      sh.add(sleeve);
    }

    const longSleeve =
      armoredBody ||
      style === "ninja" ||
      style === "casual" ||
      style === "streetwear" ||
      style === "jacket" ||
      style === "cyber-coat" ||
      style === "suit";
    const armMesh = new THREE.Mesh(
      trackGeo(
        tracker,
        new THREE.BoxGeometry(armoredBody ? 0.18 : 0.145, 0.42, armoredBody ? 0.2 : 0.155)
      ),
      longSleeve ? (style === "ninja" ? darkJointMat : primaryMat) : skinMat
    );
    armMesh.position.y = -0.28;
    armMesh.castShadow = true;

    const hand = new THREE.Mesh(
      trackGeo(tracker, new THREE.SphereGeometry(0.085, 10, 8)),
      armoredBody || style === "ninja" ? darkJointMat : skinMat
    );
    hand.position.y = -0.53;

    sh.add(armMesh, hand);
    return sh;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);
  root.add(armL, armR);

  // Head Group (Helmet OR Expressive Face + Hair + Accessories)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.5, 0);

  if (isHelmet) {
    const helmet = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.5, 0.46, 0.5)),
      primaryMat
    );
    helmet.position.y = 0.25;
    helmet.castShadow = true;
    const browTrim = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.53, 0.08, 0.53)),
      accentMat
    );
    browTrim.position.y = 0.38;
    const visor = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.42, 0.17, 0.12)),
      visorMat
    );
    visor.position.set(0, 0.26, -0.22);
    headGroup.add(helmet, browTrim, visor);
  } else {
    const neck = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.09, 0.1, 0.12, 12)),
      skinMat
    );
    neck.position.y = 0.02;
    const headMesh = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.44, 0.44, 0.42)),
      skinMat
    );
    headMesh.position.y = 0.27;
    headMesh.castShadow = true;

    const faceTex = makeFaceTexture(
      skinColor,
      cfg.visorColor || "#38BDF8",
      cfg.facePreset,
      cfg.facialHair,
      tracker
    );
    const facePlane = new THREE.Mesh(
      trackGeo(tracker, new THREE.PlaneGeometry(0.42, 0.42)),
      trackMat(
        tracker,
        new THREE.MeshBasicMaterial({
          map: faceTex,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        })
      )
    );
    facePlane.rotation.y = Math.PI;
    facePlane.position.set(0, 0.27, -0.212);
    headGroup.add(neck, headMesh, facePlane);
  }

  // 3D Hairstyles (12 Styles)
  const hair = cfg.hairStyle || "none";
  if (hair !== "none" && !isHelmet) {
    if (hair === "afro") {
      const afro = new THREE.Mesh(
        trackGeo(tracker, new THREE.SphereGeometry(0.35, 16, 14)),
        hairMat
      );
      afro.position.set(0, 0.42, 0.04);
      afro.castShadow = true;
      headGroup.add(afro);
    } else if (hair === "mohawk") {
      const baseCap = new THREE.Mesh(
        trackGeo(tracker, new THREE.BoxGeometry(0.45, 0.08, 0.43)),
        hairMat
      );
      baseCap.position.set(0, 0.48, 0);
      headGroup.add(baseCap);
      for (let m = 0; m < 5; m++) {
        const fin = new THREE.Mesh(
          trackGeo(tracker, new THREE.ConeGeometry(0.075, 0.24, 5)),
          hairMat
        );
        fin.position.set(0, 0.6, -0.14 + m * 0.09);
        fin.rotation.x = (m - 2) * 0.14;
        headGroup.add(fin);
      }
    } else if (hair === "fade") {
      const top = new THREE.Mesh(
        trackGeo(tracker, new THREE.BoxGeometry(0.44, 0.12, 0.42)),
        hairMat
      );
      top.position.set(0, 0.51, -0.01);
      const back = new THREE.Mesh(
        trackGeo(tracker, new THREE.BoxGeometry(0.44, 0.22, 0.08)),
        hairMat
      );
      back.position.set(0, 0.38, 0.19);
      headGroup.add(top, back);
    } else {
      const cap = new THREE.Mesh(
        trackGeo(tracker, new THREE.BoxGeometry(0.48, 0.14, 0.46)),
        hairMat
      );
      cap.position.set(0, 0.48, 0.01);
      const backHair = new THREE.Mesh(
        trackGeo(tracker, new THREE.BoxGeometry(0.48, 0.36, 0.12)),
        hairMat
      );
      backHair.position.set(0, 0.31, 0.21);
      const bangsL = new THREE.Mesh(
        trackGeo(tracker, new THREE.BoxGeometry(0.14, 0.14, 0.08)),
        hairMat
      );
      bangsL.position.set(-0.15, 0.43, -0.2);
      const bangsR = bangsL.clone();
      bangsR.position.x = 0.15;
      headGroup.add(cap, backHair, bangsL, bangsR);

      if (hair === "long-waves") {
        const drapeBack = new THREE.Mesh(
          trackGeo(tracker, new THREE.BoxGeometry(0.5, 0.62, 0.16)),
          hairMat
        );
        drapeBack.position.set(0, 0.02, 0.21);
        const sideL = new THREE.Mesh(
          trackGeo(tracker, new THREE.BoxGeometry(0.12, 0.48, 0.16)),
          hairMat
        );
        sideL.position.set(-0.24, 0.15, 0.05);
        const sideR = sideL.clone();
        sideR.position.x = 0.24;
        headGroup.add(drapeBack, sideL, sideR);
      } else if (hair === "ponytail") {
        const tie = new THREE.Mesh(
          trackGeo(tracker, new THREE.TorusGeometry(0.08, 0.03, 8, 14)),
          accentMat
        );
        tie.position.set(0, 0.36, 0.28);
        const tail = new THREE.Mesh(
          trackGeo(tracker, new THREE.ConeGeometry(0.13, 0.52, 10)),
          hairMat
        );
        tail.rotation.x = 2.65;
        tail.position.set(0, 0.18, 0.4);
        headGroup.add(tie, tail);
      } else if (hair === "twin-buns") {
        const bunGeo = trackGeo(tracker, new THREE.SphereGeometry(0.14, 12, 12));
        const bunL = new THREE.Mesh(bunGeo, hairMat);
        bunL.position.set(-0.26, 0.56, 0.05);
        const bunR = new THREE.Mesh(bunGeo, hairMat);
        bunR.position.set(0.26, 0.56, 0.05);
        const ringGeo = trackGeo(tracker, new THREE.TorusGeometry(0.12, 0.025, 8, 16));
        const rL = new THREE.Mesh(ringGeo, accentMat);
        rL.position.set(-0.23, 0.52, 0.04);
        rL.rotation.z = 0.6;
        const rR = new THREE.Mesh(ringGeo, accentMat);
        rR.position.set(0.23, 0.52, 0.04);
        rR.rotation.z = -0.6;
        headGroup.add(bunL, bunR, rL, rR);
      } else if (hair === "bob") {
        const sideL = new THREE.Mesh(
          trackGeo(tracker, new THREE.BoxGeometry(0.11, 0.36, 0.34)),
          hairMat
        );
        sideL.position.set(-0.24, 0.25, 0.02);
        const sideR = sideL.clone();
        sideR.position.x = 0.24;
        headGroup.add(sideL, sideR);
      } else if (hair === "spiky") {
        for (let i = -1; i <= 1; i++) {
          const sp = new THREE.Mesh(
            trackGeo(tracker, new THREE.ConeGeometry(0.1, 0.24, 6)),
            hairMat
          );
          sp.position.set(i * 0.13, 0.62, -0.02 + Math.abs(i) * 0.05);
          sp.rotation.z = -i * 0.25;
          headGroup.add(sp);
        }
      } else if (hair === "curtains") {
        const curL = new THREE.Mesh(
          trackGeo(tracker, new THREE.BoxGeometry(0.16, 0.22, 0.12)),
          hairMat
        );
        curL.position.set(-0.16, 0.4, -0.2);
        curL.rotation.z = 0.28;
        const curR = curL.clone();
        curR.position.x = 0.16;
        curR.rotation.z = -0.28;
        headGroup.add(curL, curR);
      } else if (hair === "samurai-bun") {
        const knot = new THREE.Mesh(
          trackGeo(tracker, new THREE.SphereGeometry(0.12, 12, 10)),
          hairMat
        );
        knot.position.set(0, 0.6, 0.1);
        const band = new THREE.Mesh(
          trackGeo(tracker, new THREE.TorusGeometry(0.11, 0.025, 8, 16)),
          accentMat
        );
        band.rotation.x = Math.PI / 2;
        band.position.set(0, 0.55, 0.1);
        headGroup.add(knot, band);
      } else if (hair === "cap-hair") {
        const tuft = new THREE.Mesh(
          trackGeo(tracker, new THREE.BoxGeometry(0.32, 0.1, 0.12)),
          hairMat
        );
        tuft.position.set(0, 0.44, -0.22);
        headGroup.add(tuft);
      }
    }
  }

  // Accessories (12 Items)
  const acc = cfg.accessory || "none";
  if (acc === "glasses") {
    const frameMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.7, roughness: 0.2 })
    );
    const lensMat = trackMat(
      tracker,
      new THREE.MeshPhysicalMaterial({
        color: vCol,
        transparent: true,
        opacity: 0.55,
        roughness: 0.08,
      })
    );
    const lensGeo = trackGeo(tracker, new THREE.CylinderGeometry(0.085, 0.085, 0.03, 16));
    const lL = new THREE.Mesh(lensGeo, lensMat);
    lL.rotation.x = Math.PI / 2;
    lL.position.set(-0.1, 0.28, -0.235);
    const lR = lL.clone();
    lR.position.x = 0.1;
    const bridge = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.36, 0.025, 0.03)),
      frameMat
    );
    bridge.position.set(0, 0.29, -0.235);
    headGroup.add(lL, lR, bridge);
  } else if (acc === "visor-shades") {
    const shades = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.44, 0.12, 0.08)),
      visorMat
    );
    shades.position.set(0, 0.29, -0.23);
    headGroup.add(shades);
  } else if (acc === "cap") {
    const crown = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.49, 0.18, 0.48)),
      primaryMat
    );
    crown.position.set(0, 0.51, 0);
    const brim = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.46, 0.05, 0.26)),
      accentMat
    );
    brim.position.set(0, 0.44, -0.32);
    headGroup.add(crown, brim);
  } else if (acc === "beanie") {
    const cuff = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.5, 0.12, 0.48)),
      accentMat
    );
    cuff.position.set(0, 0.46, 0);
    const dome = new THREE.Mesh(
      trackGeo(tracker, new THREE.SphereGeometry(0.25, 14, 10)),
      primaryMat
    );
    dome.position.set(0, 0.52, 0);
    headGroup.add(cuff, dome);
  } else if (acc === "horns") {
    const hornGeo = trackGeo(tracker, new THREE.ConeGeometry(0.065, 0.26, 8));
    const hL = new THREE.Mesh(hornGeo, accentMat);
    hL.position.set(-0.17, 0.62, -0.08);
    hL.rotation.z = 0.36;
    hL.rotation.x = -0.22;
    const hR = hL.clone();
    hR.position.x = 0.17;
    hR.rotation.z = -0.36;
    headGroup.add(hL, hR);
  } else if (acc === "wings") {
    const wingGeo = trackGeo(tracker, new THREE.BoxGeometry(0.56, 0.26, 0.04));
    const wL = new THREE.Mesh(wingGeo, visorMat);
    wL.position.set(-0.34, 1.24, 0.22);
    wL.rotation.z = 0.42;
    wL.rotation.y = -0.35;
    const wR = wL.clone();
    wR.position.x = 0.34;
    wR.rotation.z = -0.42;
    wR.rotation.y = 0.35;
    root.add(wL, wR);
  } else if (acc === "katana") {
    const scabbard = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.032, 0.028, 1.15, 10)),
      darkJointMat
    );
    scabbard.position.set(0.02, 1.16, 0.24);
    scabbard.rotation.z = -0.58;
    const guard = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.07, 0.07, 0.03, 12)),
      accentMat
    );
    guard.position.set(0.26, 1.56, 0.24);
    guard.rotation.z = -0.58;
    const hilt = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.035, 0.035, 0.24, 10)),
      primaryMat
    );
    hilt.position.set(0.32, 1.66, 0.24);
    hilt.rotation.z = -0.58;
    root.add(scabbard, guard, hilt);
  } else if (acc === "cat-ears") {
    const earGeo = trackGeo(tracker, new THREE.ConeGeometry(0.09, 0.2, 4));
    const earL = new THREE.Mesh(earGeo, primaryMat);
    earL.position.set(-0.17, 0.62, -0.02);
    earL.rotation.z = 0.26;
    earL.rotation.y = Math.PI / 4;
    const earR = earL.clone();
    earR.position.x = 0.17;
    earR.rotation.z = -0.26;
    const innerGeo = trackGeo(tracker, new THREE.ConeGeometry(0.05, 0.12, 4));
    const iL = new THREE.Mesh(innerGeo, accentMat);
    iL.position.set(-0.17, 0.61, -0.04);
    iL.rotation.z = 0.26;
    const iR = iL.clone();
    iR.position.x = 0.17;
    iR.rotation.z = -0.26;
    headGroup.add(earL, earR, iL, iR);
  } else if (acc === "bow") {
    const wingGeo = trackGeo(tracker, new THREE.ConeGeometry(0.09, 0.18, 6));
    const wL = new THREE.Mesh(wingGeo, accentMat);
    wL.rotation.z = -Math.PI / 2;
    wL.position.set(-0.1, 0.59, -0.08);
    const wR = new THREE.Mesh(wingGeo, accentMat);
    wR.rotation.z = Math.PI / 2;
    wR.position.set(0.1, 0.59, -0.08);
    const knot = new THREE.Mesh(
      trackGeo(tracker, new THREE.SphereGeometry(0.055, 8, 8)),
      visorMat
    );
    knot.position.set(0, 0.59, -0.08);
    headGroup.add(wL, wR, knot);
  } else if (acc === "tiara") {
    const band = new THREE.Mesh(
      trackGeo(tracker, new THREE.TorusGeometry(0.21, 0.025, 8, 24, Math.PI)),
      accentMat
    );
    band.position.set(0, 0.54, -0.08);
    const star = new THREE.Mesh(
      trackGeo(tracker, new THREE.OctahedronGeometry(0.075, 0)),
      visorMat
    );
    star.position.set(0, 0.63, -0.18);
    headGroup.add(band, star);
  } else if (acc === "headphones") {
    const band = new THREE.Mesh(
      trackGeo(tracker, new THREE.TorusGeometry(0.27, 0.03, 8, 24, Math.PI)),
      accentMat
    );
    band.position.set(0, 0.35, 0);
    const cupGeo = trackGeo(tracker, new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16));
    const cL = new THREE.Mesh(cupGeo, primaryMat);
    cL.rotation.z = Math.PI / 2;
    cL.position.set(-0.27, 0.28, 0);
    const cR = cL.clone();
    cR.position.x = 0.27;
    headGroup.add(band, cL, cR);
  }

  let crownMesh: THREE.Object3D | undefined;
  if (cfg.crestStyle === "commander" && armoredBody) {
    const fin = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.08, 0.22, 0.44)),
      accentMat
    );
    fin.position.set(0, 0.54, 0.02);
    headGroup.add(fin);
  } else if (cfg.crestStyle === "antenna") {
    const mast = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.022, 0.03, 0.38, 8)),
      accentMat
    );
    mast.position.set(0.22, 0.58, 0.08);
    const tip = new THREE.Mesh(
      trackGeo(tracker, new THREE.SphereGeometry(0.055, 10, 8)),
      visorMat
    );
    tip.position.set(0.22, 0.78, 0.08);
    headGroup.add(mast, tip);
  } else if (cfg.crestStyle === "crown") {
    const crown = new THREE.Mesh(
      trackGeo(tracker, new THREE.TorusGeometry(0.2, 0.04, 10, 24)),
      trackMat(
        tracker,
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xca8a04,
          emissiveIntensity: 0.75,
          metalness: 0.9,
          roughness: 0.16,
        })
      )
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.66;
    headGroup.add(crown);
    crownMesh = crown;
  }
  root.add(headGroup);

  // Backpack / Cape / Wings module
  if (cfg.backpackStyle === "thruster") {
    const pack = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.4, 0.4, 0.18)),
      primaryMat
    );
    pack.position.set(0, 1.16, 0.25);
    const nozzleGeo = trackGeo(tracker, new THREE.CylinderGeometry(0.055, 0.08, 0.16, 12));
    const nL = new THREE.Mesh(nozzleGeo, accentMat);
    nL.position.set(-0.11, 0.92, 0.27);
    const nR = new THREE.Mesh(nozzleGeo, accentMat);
    nR.position.set(0.11, 0.92, 0.27);
    root.add(pack, nL, nR);
  } else if (cfg.backpackStyle === "reactor") {
    const tank = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.16, 0.16, 0.44, 16)),
      darkJointMat
    );
    tank.position.set(0, 1.18, 0.24);
    const core = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.17, 0.17, 0.16, 16)),
      visorMat
    );
    core.position.set(0, 1.18, 0.24);
    root.add(tank, core);
  } else if (cfg.backpackStyle === "cape-pack") {
    const mount = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.38, 0.14, 0.14)),
      accentMat
    );
    mount.position.set(0, 1.36, 0.22);
    const wing = new THREE.Mesh(
      trackGeo(tracker, new THREE.BoxGeometry(0.54, 0.72, 0.05)),
      trackMat(
        tracker,
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(cfg.accentColor || "#FDE047"),
          roughness: 0.55,
          metalness: 0.25,
        })
      )
    );
    wing.rotation.x = 0.16;
    wing.position.set(0, 0.98, 0.31);
    wing.castShadow = true;
    root.add(mount, wing);
  }

  return { root, legL, legR, armL, armR, headGroup, crownMesh };
}

export function createForjasPetGroup(
  petKind: ForjasPartyState["petKind"],
  accentColor: string,
  tracker: ResourceTracker
): PetRig | null {
  if (!petKind || petKind === "none") return null;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const accCol = new THREE.Color(accentColor || "#F472B6");
  const eyeMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({ color: 0x111827 })
  );
  const noseMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 })
  );
  const trimMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ color: accCol, roughness: 0.38 })
  );

  if (petKind === "star-drone") {
    const core = new THREE.Mesh(
      trackGeo(tracker, new THREE.OctahedronGeometry(0.24, 0)),
      trackMat(
        tracker,
        new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: 0xeab308,
          emissiveIntensity: 0.55,
          metalness: 0.75,
          roughness: 0.18,
        })
      )
    );
    core.position.y = 0.85;
    const halo = new THREE.Mesh(
      trackGeo(tracker, new THREE.TorusGeometry(0.36, 0.035, 10, 28)),
      trackMat(
        tracker,
        new THREE.MeshStandardMaterial({
          color: accCol,
          emissive: accCol,
          emissiveIntensity: 0.65,
        })
      )
    );
    halo.rotation.x = Math.PI / 2.4;
    halo.position.y = 0.85;
    body.add(core, halo);
    return { root, body, tail: halo, floatBob: true };
  }

  if (petKind === "dragon") {
    const scaleMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.35, roughness: 0.35 })
    );
    const bellyMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.45 })
    );
    const dTorso = new THREE.Mesh(trackGeo(tracker, new THREE.BoxGeometry(0.34, 0.28, 0.44)), scaleMat);
    dTorso.position.set(0, 0.68, 0.04);
    const dHead = new THREE.Mesh(trackGeo(tracker, new THREE.BoxGeometry(0.3, 0.26, 0.34)), scaleMat);
    dHead.position.set(0, 0.9, -0.18);
    const hornGeo = trackGeo(tracker, new THREE.ConeGeometry(0.045, 0.16, 6));
    const hL = new THREE.Mesh(hornGeo, bellyMat);
    hL.position.set(-0.09, 1.09, -0.14);
    const hR = hL.clone();
    hR.position.x = 0.09;
    const wingGeo = trackGeo(tracker, new THREE.BoxGeometry(0.38, 0.22, 0.04));
    const wL = new THREE.Mesh(wingGeo, trimMat);
    wL.position.set(-0.28, 0.82, 0.06);
    wL.rotation.z = 0.45;
    const wR = wL.clone();
    wR.position.x = 0.28;
    wR.rotation.z = -0.45;
    const tail = new THREE.Mesh(trackGeo(tracker, new THREE.ConeGeometry(0.08, 0.42, 6)), scaleMat);
    tail.position.set(0, 0.66, 0.38);
    tail.rotation.x = -Math.PI / 2.6;
    const glowEyeMat = trackMat(tracker, new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    const eL = new THREE.Mesh(trackGeo(tracker, new THREE.SphereGeometry(0.032, 8, 8)), glowEyeMat);
    eL.position.set(-0.08, 0.92, -0.35);
    const eR = eL.clone();
    eR.position.x = 0.08;
    body.add(dTorso, dHead, hL, hR, wL, wR, tail, eL, eR);
    return { root, body, tail, floatBob: true };
  }

  if (petKind === "owl") {
    const plumMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 })
    );
    const chestMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 })
    );
    const oBody = new THREE.Mesh(trackGeo(tracker, new THREE.CylinderGeometry(0.18, 0.22, 0.42, 12)), plumMat);
    oBody.position.set(0, 0.82, 0);
    const oChest = new THREE.Mesh(trackGeo(tracker, new THREE.SphereGeometry(0.16, 10, 10)), chestMat);
    oChest.position.set(0, 0.78, -0.09);
    const beak = new THREE.Mesh(
      trackGeo(tracker, new THREE.ConeGeometry(0.045, 0.1, 4)),
      trackMat(tracker, new THREE.MeshStandardMaterial({ color: 0xf59e0b }))
    );
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 0.92, -0.22);
    const eyeBg = trackMat(tracker, new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    const eL = new THREE.Mesh(trackGeo(tracker, new THREE.SphereGeometry(0.055, 8, 8)), eyeBg);
    eL.position.set(-0.075, 0.96, -0.17);
    const eR = eL.clone();
    eR.position.x = 0.075;
    const wingGeo = trackGeo(tracker, new THREE.BoxGeometry(0.26, 0.18, 0.05));
    const wL = new THREE.Mesh(wingGeo, plumMat);
    wL.position.set(-0.24, 0.84, 0.02);
    wL.rotation.z = 0.35;
    const wR = wL.clone();
    wR.position.x = 0.24;
    wR.rotation.z = -0.35;
    body.add(oBody, oChest, beak, eL, eR, wL, wR);
    return { root, body, tail: wL, floatBob: true };
  }

  if (petKind === "robo-pup") {
    const chasMat = trackMat(
      tracker,
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.22 })
    );
    const neonVisor = trackMat(
      tracker,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    const torso = new THREE.Mesh(trackGeo(tracker, new THREE.BoxGeometry(0.32, 0.24, 0.42)), chasMat);
    torso.position.set(0, 0.22, 0.04);
    const head = new THREE.Mesh(trackGeo(tracker, new THREE.BoxGeometry(0.32, 0.26, 0.3)), chasMat);
    head.position.set(0, 0.44, -0.15);
    const visor = new THREE.Mesh(trackGeo(tracker, new THREE.BoxGeometry(0.26, 0.08, 0.05)), neonVisor);
    visor.position.set(0, 0.46, -0.31);
    const ant = new THREE.Mesh(trackGeo(tracker, new THREE.CylinderGeometry(0.015, 0.02, 0.18, 8)), trimMat);
    ant.position.set(0, 0.65, -0.12);
    const tail = new THREE.Mesh(trackGeo(tracker, new THREE.BoxGeometry(0.06, 0.22, 0.06)), neonVisor);
    tail.position.set(0, 0.34, 0.27);
    tail.rotation.x = -0.6;
    const pawGeo = trackGeo(tracker, new THREE.BoxGeometry(0.09, 0.11, 0.1));
    [[-0.1, 0.055, -0.1], [0.1, 0.055, -0.1], [-0.1, 0.055, 0.16], [0.1, 0.055, 0.16]].forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(pawGeo, trimMat);
      p.position.set(px, py, pz);
      body.add(p);
    });
    body.add(torso, head, visor, ant, tail);
    return { root, body, tail, floatBob: false };
  }

  const coatHex =
    petKind === "cat"
      ? "#F8FAFC"
      : petKind === "bunny"
        ? "#FCE7F3"
        : petKind === "dog"
          ? "#F59E0B"
          : petKind === "wolf"
            ? "#94A3B8"
            : petKind === "panda"
              ? "#F8FAFC"
              : "#FB923C";
  const coatMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.58 })
  );
  const darkPatchMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.58 })
  );

  const torso = new THREE.Mesh(
    trackGeo(tracker, new THREE.BoxGeometry(0.32, 0.24, 0.42)),
    coatMat
  );
  torso.position.set(0, 0.2, 0.04);
  torso.castShadow = true;

  const head = new THREE.Mesh(
    trackGeo(tracker, new THREE.BoxGeometry(0.34, 0.28, 0.3)),
    coatMat
  );
  head.position.set(0, 0.42, -0.14);
  head.castShadow = true;

  const collar = new THREE.Mesh(
    trackGeo(tracker, new THREE.BoxGeometry(0.3, 0.06, 0.28)),
    trimMat
  );
  collar.position.set(0, 0.28, -0.12);

  const eyeGeo = trackGeo(tracker, new THREE.SphereGeometry(0.032, 8, 8));
  const eL = new THREE.Mesh(eyeGeo, eyeMat);
  eL.position.set(-0.08, 0.44, -0.295);
  const eR = new THREE.Mesh(eyeGeo, eyeMat);
  eR.position.set(0.08, 0.44, -0.295);
  const nose = new THREE.Mesh(
    trackGeo(tracker, new THREE.SphereGeometry(0.028, 8, 8)),
    noseMat
  );
  nose.position.set(0, 0.39, -0.31);

  const pawGeo = trackGeo(tracker, new THREE.BoxGeometry(0.095, 0.1, 0.095));
  [
    [-0.1, 0.05, -0.1],
    [0.1, 0.05, -0.1],
    [-0.1, 0.05, 0.16],
    [0.1, 0.05, 0.16],
  ].forEach(([px, py, pz]) => {
    const p = new THREE.Mesh(pawGeo, petKind === "panda" ? darkPatchMat : coatMat);
    p.position.set(px, py, pz);
    body.add(p);
  });

  if (petKind === "bunny") {
    const earGeo = trackGeo(tracker, new THREE.BoxGeometry(0.08, 0.28, 0.07));
    const earL = new THREE.Mesh(earGeo, coatMat);
    earL.position.set(-0.09, 0.67, -0.14);
    earL.rotation.z = 0.12;
    const earR = new THREE.Mesh(earGeo, coatMat);
    earR.position.set(0.09, 0.67, -0.14);
    earR.rotation.z = -0.12;
    const tail = new THREE.Mesh(
      trackGeo(tracker, new THREE.SphereGeometry(0.08, 8, 8)),
      coatMat
    );
    tail.position.set(0, 0.22, 0.27);
    body.add(earL, earR, tail, torso, head, collar, eL, eR, nose);
    return { root, body, tail, floatBob: false };
  }

  if (petKind === "panda") {
    const earGeo = trackGeo(tracker, new THREE.SphereGeometry(0.075, 10, 10));
    const earL = new THREE.Mesh(earGeo, darkPatchMat);
    earL.position.set(-0.14, 0.58, -0.12);
    const earR = earL.clone();
    earR.position.x = 0.14;
    const band = new THREE.Mesh(trackGeo(tracker, new THREE.BoxGeometry(0.34, 0.1, 0.2)), darkPatchMat);
    band.position.set(0, 0.23, -0.04);
    const tail = new THREE.Mesh(trackGeo(tracker, new THREE.SphereGeometry(0.06, 8, 8)), darkPatchMat);
    tail.position.set(0, 0.22, 0.27);
    body.add(earL, earR, band, tail, torso, head, collar, eL, eR, nose);
    return { root, body, tail, floatBob: false };
  }

  if (petKind === "dog" || petKind === "wolf") {
    const snout = new THREE.Mesh(trackGeo(tracker, new THREE.BoxGeometry(0.16, 0.12, 0.14)), coatMat);
    snout.position.set(0, 0.37, -0.32);
    nose.position.z = -0.39;
    if (petKind === "dog") {
      const flopGeo = trackGeo(tracker, new THREE.BoxGeometry(0.07, 0.18, 0.12));
      const earL = new THREE.Mesh(flopGeo, trimMat);
      earL.position.set(-0.18, 0.44, -0.12);
      const earR = earL.clone();
      earR.position.x = 0.18;
      body.add(earL, earR);
    } else {
      const earGeo = trackGeo(tracker, new THREE.ConeGeometry(0.075, 0.18, 4));
      const earL = new THREE.Mesh(earGeo, coatMat);
      earL.position.set(-0.11, 0.63, -0.14);
      const earR = earL.clone();
      earR.position.x = 0.11;
      body.add(earL, earR);
    }
    const tail = new THREE.Mesh(trackGeo(tracker, new THREE.CylinderGeometry(0.045, 0.07, 0.34, 8)), coatMat);
    tail.position.set(0, 0.32, 0.28);
    tail.rotation.x = -0.65;
    body.add(snout, torso, head, collar, eL, eR, nose, tail);
    return { root, body, tail, floatBob: false };
  }

  // Cat or Fox ears + curled tail
  const earGeo = trackGeo(tracker, new THREE.ConeGeometry(0.07, 0.16, 4));
  const earL = new THREE.Mesh(earGeo, coatMat);
  earL.position.set(-0.1, 0.62, -0.14);
  earL.rotation.y = Math.PI / 4;
  const earR = earL.clone();
  earR.position.x = 0.1;

  const tail = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.04, 0.06, 0.34, 8)),
    petKind === "fox" ? coatMat : trimMat
  );
  tail.position.set(0, 0.32, 0.28);
  tail.rotation.x = -0.7;

  body.add(torso, head, collar, eL, eR, nose, earL, earR, tail);
  return { root, body, tail, floatBob: false };
}

function animateAvatarRig(
  rig: AvatarRig,
  mode: LobbyEmoteType,
  elapsed: number,
  dt: number,
  sprint = 1
): void {
  if (mode === "walk") {
    const sw = Math.sin(elapsed * 9.5 * sprint) * 0.65;
    rig.legL.rotation.x = sw;
    rig.legR.rotation.x = -sw;
    rig.armL.rotation.x = -sw * 0.72;
    rig.armR.rotation.x = sw * 0.72;
    rig.armL.rotation.z = 0;
    rig.armR.rotation.z = 0;
    rig.headGroup.rotation.z = 0;
  } else if (mode === "celebrate") {
    rig.armL.rotation.x = -2.45 + Math.sin(elapsed * 12) * 0.25;
    rig.armR.rotation.x = -2.45 - Math.sin(elapsed * 12) * 0.25;
    rig.armL.rotation.z = 0.22;
    rig.armR.rotation.z = -0.22;
    rig.legL.rotation.x = 0;
    rig.legR.rotation.x = 0;
    rig.headGroup.rotation.z = Math.sin(elapsed * 6) * 0.08;
  } else if (mode === "dance") {
    rig.legL.rotation.x = Math.sin(elapsed * 8) * 0.35;
    rig.legR.rotation.x = -Math.sin(elapsed * 8) * 0.35;
    rig.armL.rotation.x = -1.2 + Math.cos(elapsed * 8) * 0.6;
    rig.armR.rotation.x = -1.2 - Math.cos(elapsed * 8) * 0.6;
    rig.armL.rotation.z = 0.45 + Math.sin(elapsed * 8) * 0.25;
    rig.armR.rotation.z = -0.45 - Math.sin(elapsed * 8) * 0.25;
    rig.headGroup.rotation.z = Math.sin(elapsed * 4) * 0.14;
  } else if (mode === "wave") {
    rig.legL.rotation.x *= 0.85;
    rig.legR.rotation.x *= 0.85;
    rig.armL.rotation.x = Math.sin(elapsed * 2) * 0.06;
    rig.armL.rotation.z = 0;
    rig.armR.rotation.x = -2.6;
    rig.armR.rotation.z = -0.35 + Math.sin(elapsed * 11) * 0.35;
    rig.headGroup.rotation.z = -0.08;
  } else if (mode === "heart") {
    rig.legL.rotation.x = 0;
    rig.legR.rotation.x = 0;
    rig.armL.rotation.x = -2.15;
    rig.armR.rotation.x = -2.15;
    rig.armL.rotation.z = -0.35;
    rig.armR.rotation.z = 0.35;
    rig.headGroup.rotation.z = Math.sin(elapsed * 3.5) * 0.1;
  } else {
    rig.legL.rotation.x *= 0.85;
    rig.legR.rotation.x *= 0.85;
    rig.armL.rotation.x = Math.sin(elapsed * 2) * 0.05;
    rig.armR.rotation.x = -Math.sin(elapsed * 2) * 0.05;
    rig.armL.rotation.z = 0.06;
    rig.armR.rotation.z = -0.06;
    rig.headGroup.rotation.z = 0;
  }
  if (rig.crownMesh) rig.crownMesh.rotation.z += dt * 1.6;
}

export interface LobbyThemeVisual {
  id: ForjasLobbyThemeId;
  label: string;
  skyTop: string;
  skyHor: string;
  fog: string;
  floorBase: string;
  floorLine: string;
  ringColor: string;
  podiumColor: string;
  ambientSky: string;
  ambientGround: string;
  keyColor: string;
  rimColor: string;
  decoType: "pylons" | "sakura" | "neon-arches" | "garden";
}

export const FORJAS_LOBBY_THEMES: Record<ForjasLobbyThemeId, LobbyThemeVisual> = {
  station: {
    id: "station",
    label: "Estación Orbital",
    skyTop: "#05070D",
    skyHor: "#172036",
    fog: "#0B101D",
    floorBase: "#12161F",
    floorLine: "#222A3A",
    ringColor: "#EAB308",
    podiumColor: "#1A2130",
    ambientSky: "#AEC8FF",
    ambientGround: "#0C0F16",
    keyColor: "#FFF1D6",
    rimColor: "#38BDF8",
    decoType: "pylons",
  },
  "pastel-plaza": {
    id: "pastel-plaza",
    label: "Plaza Pastel Cozy",
    skyTop: "#3B2854",
    skyHor: "#F9A8D4",
    fog: "#5D3E78",
    floorBase: "#F8EEF5",
    floorLine: "#E9C7DF",
    ringColor: "#F472B6",
    podiumColor: "#FFF7FB",
    ambientSky: "#FFE4F2",
    ambientGround: "#7E5278",
    keyColor: "#FFF7EB",
    rimColor: "#F472B6",
    decoType: "sakura",
  },
  "neon-stage": {
    id: "neon-stage",
    label: "Escenario Neón Pop",
    skyTop: "#0E0526",
    skyHor: "#4C1D95",
    fog: "#1B0B3D",
    floorBase: "#130D2B",
    floorLine: "#432278",
    ringColor: "#EC4899",
    podiumColor: "#24164A",
    ambientSky: "#E879F9",
    ambientGround: "#170C30",
    keyColor: "#FCE7F3",
    rimColor: "#22D3EE",
    decoType: "neon-arches",
  },
  "garden-atelier": {
    id: "garden-atelier",
    label: "Jardín Atelier Claro",
    skyTop: "#7DD3FC",
    skyHor: "#FEF3C7",
    fog: "#DBEAFE",
    floorBase: "#F5F2EB",
    floorLine: "#DED6C6",
    ringColor: "#EC4899",
    podiumColor: "#FFFFFF",
    ambientSky: "#FFFFFF",
    ambientGround: "#A7F3D0",
    keyColor: "#FFFBEB",
    rimColor: "#F472B6",
    decoType: "garden",
  },
};

export function makeFloorGridTexture(
  accentHex: string,
  bgHex = "#12161F",
  lineHex = "#222A3A"
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 512);
    // Subtle surface brush noise
    ctx.fillStyle = "rgba(255,255,255,0.03)";
    for (let y = 0; y < 512; y += 8) {
      ctx.fillRect(0, y, 512, 2);
    }
    // Panel borders
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 508);
    ctx.strokeRect(2, 2, 254, 254);
    ctx.strokeRect(256, 256, 254, 254);
    // Subtle corner accents
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.38;
    ctx.fillRect(14, 14, 14, 4);
    ctx.fillRect(14, 14, 4, 14);
    ctx.fillRect(484, 494, 14, 4);
    ctx.fillRect(494, 484, 4, 14);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

export function makeTextBoardTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  tracker: ResourceTracker,
  bgHex = "#0B0E15"
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = accentHex;
    ctx.font = "bold 46px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 256, subtitle ? 96 : 128, 456);
    if (subtitle) {
      ctx.fillStyle = "#E2E8F0";
      ctx.font = "600 26px system-ui, sans-serif";
      ctx.fillText(subtitle, 256, 174, 456);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tracker.texs.push(tex);
  return tex;
}

function makePortalLabelSprite(
  index: number,
  title: string,
  category: string,
  accentHex: string,
  completed: boolean,
  tracker: ResourceTracker
): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 176;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(11, 14, 21, 0.94)";
    ctx.beginPath();
    ctx.roundRect(12, 12, 488, 152, 18);
    ctx.fill();

    ctx.lineWidth = 5;
    ctx.strokeStyle = completed ? "#FACC15" : accentHex;
    ctx.stroke();

    ctx.fillStyle = completed ? "#FACC15" : accentHex;
    ctx.font = "bold 22px monospace";
    ctx.textAlign = "center";
    ctx.fillText(
      completed
        ? `★ PORTAL ${String(index).padStart(2, "0")} · SUPERADO ★`
        : `PORTAL ${String(index).padStart(2, "0")} · ${category.toUpperCase()}`,
      256,
      54
    );

    ctx.fillStyle = "#F8FAFC";
    ctx.font = "bold 30px system-ui, sans-serif";
    ctx.fillText(title.toUpperCase(), 256, 106, 460);

    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 18px monospace";
    ctx.fillText("JUEGO 3D ÚNICO · PULSA [E] O CLIC", 256, 142);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tracker.texs.push(tex);
  const mat = trackMat(
    tracker,
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  const sp = new THREE.Sprite(mat);
  sp.scale.set(5.0, 1.72, 1);
  return sp;
}

export function makeNameBadgeSprite(
  name: string,
  colorHex: string,
  tracker: ResourceTracker
): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 360;
  c.height = 72;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(10, 13, 20, 0.86)";
    ctx.beginPath();
    ctx.roundRect(8, 10, 344, 52, 14);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = colorHex;
    ctx.stroke();
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "bold 24px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(name.slice(0, 20), 180, 44);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tracker.texs.push(tex);
  const mat = trackMat(
    tracker,
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  const sp = new THREE.Sprite(mat);
  sp.scale.set(2.1, 0.44, 1);
  return sp;
}

export function makeContactShadowDisc(tracker: ResourceTracker, size = 1.9): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    g.addColorStop(0, "rgba(0,0,0,0.68)");
    g.addColorStop(0.6, "rgba(0,0,0,0.24)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tracker.texs.push(tex);
  const mat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const mesh = new THREE.Mesh(
    trackGeo(tracker, new THREE.PlaneGeometry(size, size)),
    mat
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  return mesh;
}

function makeChatBubbleSprite(
  text: string,
  accentHex: string,
  tracker: ResourceTracker
): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 110;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.beginPath();
    ctx.roundRect(14, 12, 452, 74, 24);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = accentHex || "#F472B6";
    ctx.stroke();

    ctx.fillStyle = "#18181B";
    ctx.font = "bold 26px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text.slice(0, 34), 240, 49, 420);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tracker.texs.push(tex);
  const mat = trackMat(
    tracker,
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  const sp = new THREE.Sprite(mat);
  sp.scale.set(2.5, 0.58, 1);
  return sp;
}

// ============================================================================
// 1. AVATAR 3D CUSTOMIZER TURNTABLE RUNTIME
// ============================================================================
export class ForjasAvatarPreviewRuntime {
  private host: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private tracker: ResourceTracker = { geos: [], mats: [], texs: [] };
  private avatarRig: AvatarRig | null = null;
  private petRig: PetRig | null = null;
  private pedestalGroup: THREE.Group;
  private avatarHolder: THREE.Group;
  private isSoftwareGl: boolean;
  private rafId = 0;
  private swTimer: number | null = null;
  private destroyed = false;
  private lastTime = performance.now();
  private elapsed = 0;
  private previewAnim: LobbyEmoteType = "idle";

  constructor(host: HTMLElement, initialState: ForjasPartyState) {
    this.host = host;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";

    this.host.innerHTML = "";
    this.host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#141224");
    this.scene.fog = new THREE.FogExp2("#141224", 0.036);

    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 80);
    this.camera.position.set(2.4, 1.85, -3.4);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();

    // 3-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0xffe4f2, 0x161224, 0.85);
    const key = new THREE.DirectionalLight(0xfff4e0, 2.35);
    key.position.set(3.5, 5.2, -3.8);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 16;
    const d = 2.6;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;

    const rim = new THREE.DirectionalLight(0xf472b6, 1.15);
    rim.position.set(-3.2, 2.6, 3.0);

    const accentPoint = new THREE.PointLight(0xfde047, 1.9, 9, 1.6);
    accentPoint.position.set(2.2, 1.4, 2.0);
    this.scene.add(hemi, key, rim, accentPoint);

    // Pedestal & floor
    this.pedestalGroup = new THREE.Group();
    const pedBase = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.CylinderGeometry(1.55, 1.72, 0.22, 44)),
      trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          color: 0x1f1a33,
          metalness: 0.45,
          roughness: 0.32,
        })
      )
    );
    pedBase.position.y = -0.11;
    pedBase.receiveShadow = true;

    const pedRing = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.TorusGeometry(1.56, 0.04, 12, 48)),
      trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          color: 0xf472b6,
          emissive: 0xdb2777,
          emissiveIntensity: 0.65,
          metalness: 0.75,
          roughness: 0.2,
        })
      )
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.01;

    const shadowDisc = makeContactShadowDisc(this.tracker, 1.75);
    this.pedestalGroup.add(pedBase, pedRing, shadowDisc);
    this.scene.add(this.pedestalGroup);

    this.avatarHolder = new THREE.Group();
    this.scene.add(this.avatarHolder);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.target.set(0, 1.05, 0);
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 6.6;
    this.controls.maxPolarAngle = Math.PI * 0.49;

    this.updateAvatar(initialState);
    this.resize(host.clientWidth || 640, host.clientHeight || 420);
    this.scheduleNextTick();
  }

  public setPreviewAnim(anim: LobbyEmoteType): void {
    this.previewAnim = anim;
  }

  public updateAvatar(state: ForjasPartyState): void {
    if (this.destroyed) return;
    while (this.avatarHolder.children.length > 0) {
      this.avatarHolder.remove(this.avatarHolder.children[0]);
    }
    this.avatarRig = createForjasAvatarGroup(state, this.tracker);
    this.avatarHolder.add(this.avatarRig.root);

    this.petRig = createForjasPetGroup(
      state.petKind,
      state.accentColor || "#F472B6",
      this.tracker
    );
    if (this.petRig) {
      this.petRig.root.position.set(-0.82, 0, -0.15);
      this.avatarHolder.add(this.petRig.root);
    }

    const bgHex =
      state.lobbyTheme === "garden-atelier"
        ? "#E6EEF8"
        : state.lobbyTheme === "pastel-plaza"
          ? "#2B1E3E"
          : state.lobbyTheme === "neon-stage"
            ? "#12082B"
            : "#0B0E15";
    (this.scene.background as THREE.Color).set(bgHex);
    (this.scene.fog as THREE.FogExp2).color.set(bgHex);
  }

  public resize(width: number, height: number): void {
    if (this.destroyed) return;
    const w = Math.max(220, Math.round(width));
    const h = Math.max(200, Math.round(height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private scheduleNextTick = (): void => {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      this.swTimer = window.setTimeout(() => {
        if (!this.destroyed) this.tick(performance.now());
      }, 80);
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private tick = (now: number): void => {
    if (this.destroyed) return;
    const dt = Math.min(0.08, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.avatarRig) {
      const r = this.avatarRig;
      animateAvatarRig(r, this.previewAnim, this.elapsed, dt);
      if (this.previewAnim === "walk") {
        r.root.position.y = Math.abs(Math.cos(this.elapsed * 9.5)) * 0.05;
      } else if (this.previewAnim === "celebrate" || this.previewAnim === "dance") {
        r.root.position.y = Math.max(0, Math.sin(this.elapsed * 6.5) * 0.22);
      } else {
        r.root.position.y = 0;
      }
      r.headGroup.rotation.y = Math.sin(this.elapsed * 1.4) * 0.14;
    }

    if (this.petRig) {
      if (this.petRig.floatBob) {
        this.petRig.body.position.y = Math.sin(this.elapsed * 3.5) * 0.12;
        if (this.petRig.tail) this.petRig.tail.rotation.z += dt * 2.2;
      } else {
        this.petRig.body.position.y = Math.abs(Math.sin(this.elapsed * 4.5)) * 0.06;
        if (this.petRig.tail) {
          this.petRig.tail.rotation.z = Math.sin(this.elapsed * 7) * 0.35;
        }
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        gl.deleteSync(sync);
      }
    }
    this.scheduleNextTick();
  };

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.swTimer !== null) clearTimeout(this.swTimer);
    this.controls.dispose();
    disposeTracker(this.tracker);
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.host.innerHTML = "";
  }
}

// ============================================================================
// 2. REAL 3D PLAYABLE STATION LOBBY ("PLAZA FORJAS PARTY 3D")
// ============================================================================
export interface LobbyProximitySnapshot {
  nearPortal: ForjasPartyPortal | null;
  playerX: number;
  playerZ: number;
  fps: number;
}

export interface RemoteLobbyPlayer {
  id: string;
  name: string;
  avatar: Partial<ForjasPartyState>;
  x: number;
  y: number;
  z: number;
  yaw: number;
  moving: boolean;
  emote: string;
}

interface PortalEntity {
  portal: ForjasPartyPortal;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  discMesh: THREE.Mesh;
  totemMesh: THREE.Mesh;
  beaconMesh?: THREE.Mesh;
  x: number;
  z: number;
  hitRadius: number;
}

interface BotEntity {
  crew: ForjasBotCrew;
  rig: AvatarRig;
  petRig: PetRig | null;
  x: number;
  z: number;
  targetX: number;
  targetZ: number;
  waitTimer: number;
  yaw: number;
  walkPhase: number;
}

interface RemoteEntity {
  data: RemoteLobbyPlayer;
  avatarKey: string;
  rig: AvatarRig;
  petRig: PetRig | null;
  curX: number;
  curY: number;
  curZ: number;
  curYaw: number;
  bubble?: { sprite: THREE.Sprite; expiresAt: number };
}

export class ForjasPartyLobbyRuntime {
  private host: HTMLElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private pmrem!: THREE.PMREMGenerator;
  private envRT!: THREE.WebGLRenderTarget;
  private tracker: ResourceTracker = { geos: [], mats: [], texs: [] };
  private isSoftwareGl = false;

  private partyState: ForjasPartyState;
  private currentLobbyTheme: ForjasLobbyThemeId;
  private onProximity?: (snap: LobbyProximitySnapshot) => void;
  private onSelectPortal?: (portal: ForjasPartyPortal, launchNow: boolean) => void;
  private onLocalMove?: (move: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    moving: boolean;
    emote: string;
  }) => void;

  private worldGroup!: THREE.Group;
  private petalGroup: THREE.Group | null = null;
  private playerRig!: AvatarRig;
  private playerPetRig: PetRig | null = null;
  private playerBadge!: THREE.Sprite;
  private selfBubble: { sprite: THREE.Sprite; expiresAt: number } | null = null;
  private portals: PortalEntity[] = [];
  private bots: BotEntity[] = [];
  private remotePlayers = new Map<string, RemoteEntity>();
  private centerCrystal!: THREE.Mesh;
  private centerRing!: THREE.Mesh;

  private player = {
    x: 0,
    y: 0,
    z: 6.5,
    vy: 0,
    yaw: 0,
    onGround: true,
  };
  private camOrbit = {
    yaw: 0,
    pitch: 0.36,
    dist: 8.6,
  };
  private activeEmote: LobbyEmoteType = "idle";
  private emoteTimer = 0;

  private keys: Record<string, boolean> = {};
  private touchVector = { x: 0, y: 0 };
  private dragging = false;
  private dragDist = 0;
  private lastPX = 0;
  private lastPY = 0;

  private nearPortalId: string | null = null;
  private paused = false;
  private destroyed = false;
  private rafId = 0;
  private swTimer: number | null = null;
  private lastTime = performance.now();
  private elapsed = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private lastProxEmit = 0;
  private lastNetEmit = 0;
  private lastWasMoving = false;

  constructor(
    host: HTMLElement,
    partyState: ForjasPartyState,
    callbacks: {
      onProximity?: (snap: LobbyProximitySnapshot) => void;
      onSelectPortal?: (portal: ForjasPartyPortal, launchNow: boolean) => void;
      onLocalMove?: (move: {
        x: number;
        y: number;
        z: number;
        yaw: number;
        moving: boolean;
        emote: string;
      }) => void;
    }
  ) {
    this.host = host;
    this.partyState = { ...partyState };
    this.currentLobbyTheme = partyState.lobbyTheme || "pastel-plaza";
    this.onProximity = callbacks.onProximity;
    this.onSelectPortal = callbacks.onSelectPortal;
    this.onLocalMove = callbacks.onLocalMove;

    this.initRenderer();
    this.buildStationWorld();
    this.bindEvents();
    this.resize(host.clientWidth || 960, host.clientHeight || 540);
    this.scheduleNextTick();
  }

  private initRenderer(): void {
    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.6)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.cursor = "grab";

    this.host.innerHTML = "";
    this.host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const theme = FORJAS_LOBBY_THEMES[this.currentLobbyTheme] || FORJAS_LOBBY_THEMES["pastel-plaza"];
    this.scene.background = new THREE.Color(theme.fog);
    this.scene.fog = new THREE.FogExp2(theme.fog, 0.011);

    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.2, 200);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
  }

  private buildStationWorld(): void {
    const theme = FORJAS_LOBBY_THEMES[this.currentLobbyTheme] || FORJAS_LOBBY_THEMES["pastel-plaza"];
    (this.scene.background as THREE.Color).set(theme.fog);
    (this.scene.fog as THREE.FogExp2).color.set(theme.fog);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.portals = [];
    this.bots = [];
    this.petalGroup = null;

    // 1. Sky dome gradient
    const skyGeo = trackGeo(this.tracker, new THREE.SphereGeometry(140, 24, 16));
    const skyPos = skyGeo.attributes.position;
    const skyCols = new Float32Array(skyPos.count * 3);
    const cHor = new THREE.Color(theme.skyHor);
    const cTop = new THREE.Color(theme.skyTop);
    const cTmp = new THREE.Color();
    for (let i = 0; i < skyPos.count; i++) {
      const t = Math.max(0, Math.min(1, (skyPos.getY(i) + 10) / 110));
      cTmp.copy(cHor).lerp(cTop, t);
      skyCols[i * 3] = cTmp.r;
      skyCols[i * 3 + 1] = cTmp.g;
      skyCols[i * 3 + 2] = cTmp.b;
    }
    skyGeo.setAttribute("color", new THREE.BufferAttribute(skyCols, 3));
    this.worldGroup.add(
      new THREE.Mesh(
        skyGeo,
        trackMat(
          this.tracker,
          new THREE.MeshBasicMaterial({
            vertexColors: true,
            side: THREE.BackSide,
            depthWrite: false,
            fog: false,
          })
        )
      )
    );

    // 2. 3-point themed lighting
    const hemi = new THREE.HemisphereLight(
      new THREE.Color(theme.ambientSky),
      new THREE.Color(theme.ambientGround),
      theme.id === "garden-atelier" || theme.id === "pastel-plaza" ? 1.05 : 0.78
    );
    const key = new THREE.DirectionalLight(new THREE.Color(theme.keyColor), 2.15);
    key.position.set(22, 34, 18);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 96;
    const sd = 28;
    key.shadow.camera.left = -sd;
    key.shadow.camera.right = sd;
    key.shadow.camera.top = sd;
    key.shadow.camera.bottom = -sd;
    key.shadow.bias = -0.0005;

    const rim = new THREE.DirectionalLight(new THREE.Color(theme.rimColor), 0.92);
    rim.position.set(-24, 16, -24);

    const podiumGlow = new THREE.PointLight(new THREE.Color(theme.ringColor), 3.4, 22, 1.5);
    podiumGlow.position.set(0, 4.5, 0);
    this.worldGroup.add(hemi, key, rim, podiumGlow);

    // 3. Main circular Plaza Deck
    const deckTex = makeFloorGridTexture(
      theme.ringColor,
      theme.floorBase,
      theme.floorLine
    );
    deckTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4);
    this.tracker.texs.push(deckTex);

    const deck = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.CylinderGeometry(34, 35, 1.2, 72)),
      trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          map: deckTex,
          roughness: theme.id === "garden-atelier" || theme.id === "pastel-plaza" ? 0.65 : 0.42,
          metalness: theme.id === "garden-atelier" || theme.id === "pastel-plaza" ? 0.12 : 0.42,
        })
      )
    );
    deck.position.y = -0.6;
    deck.receiveShadow = true;
    this.worldGroup.add(deck);

    const ringCol = new THREE.Color(theme.ringColor);
    const innerRingMat = trackMat(
      this.tracker,
      new THREE.MeshStandardMaterial({
        color: ringCol,
        emissive: ringCol,
        emissiveIntensity: 0.42,
        metalness: 0.65,
        roughness: 0.24,
      })
    );
    const midRing = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.RingGeometry(12.2, 12.6, 72)),
      innerRingMat
    );
    midRing.rotation.x = -Math.PI / 2;
    midRing.position.y = 0.01;
    const outerRing = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.RingGeometry(29.8, 30.4, 72)),
      innerRingMat
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.01;
    this.worldGroup.add(midRing, outerRing);

    // 4. Central Champions Podium + Centerpiece
    const podiumMat = trackMat(
      this.tracker,
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(theme.podiumColor),
        metalness: theme.id === "station" ? 0.7 : 0.25,
        roughness: 0.32,
      })
    );
    const podStep1 = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.CylinderGeometry(4.4, 4.9, 0.35, 36)),
      podiumMat
    );
    podStep1.position.y = 0.175;
    podStep1.receiveShadow = true;
    const podStep2 = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.CylinderGeometry(2.5, 2.8, 0.45, 36)),
      podiumMat
    );
    podStep2.position.y = 0.57;
    podStep2.receiveShadow = true;

    this.centerCrystal = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.OctahedronGeometry(1.05, 0)),
      trackMat(
        this.tracker,
        new THREE.MeshPhysicalMaterial({
          color: ringCol,
          emissive: ringCol,
          emissiveIntensity: 0.55,
          metalness: 0.32,
          roughness: 0.12,
          clearcoat: 1,
        })
      )
    );
    this.centerCrystal.position.y = 2.95;

    this.centerRing = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.TorusGeometry(1.65, 0.06, 12, 48)),
      innerRingMat
    );
    this.centerRing.position.y = 2.95;
    this.worldGroup.add(podStep1, podStep2, this.centerCrystal, this.centerRing);

    // 5. Themed Perimeter Architecture along rim (radius 31.8m)
    if (theme.decoType === "sakura") {
      const trunkMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.8 })
      );
      const blossomMat1 = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.65 })
      );
      const blossomMat2 = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.65 })
      );
      const lanternMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xfde68a,
          emissiveIntensity: 0.75,
        })
      );
      const trunkGeo = trackGeo(this.tracker, new THREE.CylinderGeometry(0.24, 0.36, 3.2, 8));
      const crownGeo = trackGeo(this.tracker, new THREE.DodecahedronGeometry(1.45, 1));
      for (let i = 0; i < 14; i++) {
        const ang = ((i + 0.5) / 14) * Math.PI * 2;
        const px = Math.cos(ang) * 31.6;
        const pz = Math.sin(ang) * 31.6;
        if (i % 2 === 0) {
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.set(px, 1.6, pz);
          trunk.castShadow = !this.isSoftwareGl;
          const c1 = new THREE.Mesh(crownGeo, i % 4 === 0 ? blossomMat1 : blossomMat2);
          c1.position.set(px, 3.7, pz);
          const c2 = new THREE.Mesh(crownGeo, blossomMat2);
          c2.scale.setScalar(0.72);
          c2.position.set(px + 0.7, 3.2, pz - 0.5);
          this.worldGroup.add(trunk, c1, c2);
        } else {
          const post = new THREE.Mesh(
            trackGeo(this.tracker, new THREE.CylinderGeometry(0.1, 0.14, 2.8, 8)),
            podiumMat
          );
          post.position.set(px, 1.4, pz);
          const lamp = new THREE.Mesh(
            trackGeo(this.tracker, new THREE.SphereGeometry(0.38, 12, 10)),
            lanternMat
          );
          lamp.position.set(px, 3.0, pz);
          this.worldGroup.add(post, lamp);
        }
      }
    } else if (theme.decoType === "neon-arches") {
      const pillarMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: 0x1e133a, metalness: 0.7, roughness: 0.25 })
      );
      const neonPink = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          color: 0xf472b6,
          emissive: 0xec4899,
          emissiveIntensity: 0.95,
        })
      );
      const neonCyan = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.95,
        })
      );
      const pilGeo = trackGeo(this.tracker, new THREE.BoxGeometry(0.75, 5.2, 0.75));
      const stripGeo = trackGeo(this.tracker, new THREE.BoxGeometry(0.84, 0.35, 0.84));
      for (let i = 0; i < 14; i++) {
        const ang = ((i + 0.5) / 14) * Math.PI * 2;
        const px = Math.cos(ang) * 31.8;
        const pz = Math.sin(ang) * 31.8;
        const pil = new THREE.Mesh(pilGeo, pillarMat);
        pil.position.set(px, 2.6, pz);
        pil.rotation.y = -ang;
        const st = new THREE.Mesh(stripGeo, i % 2 === 0 ? neonPink : neonCyan);
        st.position.set(px, 5.25, pz);
        st.rotation.y = -ang;
        this.worldGroup.add(pil, st);
      }
    } else if (theme.decoType === "garden") {
      const marbleMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.08 })
      );
      const leafMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.75 })
      );
      const flowerMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 })
      );
      for (let i = 0; i < 14; i++) {
        const ang = ((i + 0.5) / 14) * Math.PI * 2;
        const px = Math.cos(ang) * 31.6;
        const pz = Math.sin(ang) * 31.6;
        const col = new THREE.Mesh(
          trackGeo(this.tracker, new THREE.CylinderGeometry(0.32, 0.38, 3.8, 12)),
          marbleMat
        );
        col.position.set(px, 1.9, pz);
        const cap = new THREE.Mesh(
          trackGeo(this.tracker, new THREE.SphereGeometry(0.34, 10, 10)),
          innerRingMat
        );
        cap.position.set(px, 4.0, pz);
        const bush = new THREE.Mesh(
          trackGeo(this.tracker, new THREE.DodecahedronGeometry(0.95, 1)),
          i % 2 === 0 ? leafMat : flowerMat
        );
        bush.position.set(px * 0.94, 0.7, pz * 0.94);
        this.worldGroup.add(col, cap, bush);
      }
    } else {
      const pylonMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: 0x171d2a, metalness: 0.62, roughness: 0.35 })
      );
      const pylonCapMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.8,
        })
      );
      const pylonGeo = trackGeo(this.tracker, new THREE.BoxGeometry(0.9, 4.6, 0.9));
      const capGeo = trackGeo(this.tracker, new THREE.BoxGeometry(0.98, 0.25, 0.98));
      for (let i = 0; i < 14; i++) {
        const ang = ((i + 0.5) / 14) * Math.PI * 2;
        const px = Math.cos(ang) * 31.8;
        const pz = Math.sin(ang) * 31.8;
        const pMesh = new THREE.Mesh(pylonGeo, pylonMat);
        pMesh.position.set(px, 2.3, pz);
        pMesh.rotation.y = -ang;
        pMesh.castShadow = !this.isSoftwareGl;
        const cMesh = new THREE.Mesh(capGeo, pylonCapMat);
        cMesh.position.set(px, 4.7, pz);
        cMesh.rotation.y = -ang;
        this.worldGroup.add(pMesh, cMesh);
      }
    }

    // Floating atmospheric petals / sparkles on Pastel or Garden themes
    if (theme.id === "pastel-plaza" || theme.id === "garden-atelier" || theme.id === "neon-stage") {
      this.petalGroup = new THREE.Group();
      const petalMat = trackMat(
        this.tracker,
        new THREE.MeshBasicMaterial({
          color: theme.id === "neon-stage" ? 0x22d3ee : 0xfbcfe8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
        })
      );
      const pGeo = trackGeo(this.tracker, new THREE.PlaneGeometry(0.22, 0.14));
      for (let i = 0; i < 42; i++) {
        const m = new THREE.Mesh(pGeo, petalMat);
        const a = Math.random() * Math.PI * 2;
        const rad = 4 + Math.random() * 24;
        m.position.set(Math.cos(a) * rad, 1.5 + Math.random() * 6, Math.sin(a) * rad);
        m.userData.speed = 0.5 + Math.random() * 0.7;
        m.userData.phase = Math.random() * Math.PI * 2;
        this.petalGroup.add(m);
      }
      this.worldGroup.add(this.petalGroup);
    }

    // 6. ALL 22 Physical 3D Game Portals
    const completedSet = new Set(this.partyState.completedPortalIds);
    const plinthGeo = trackGeo(this.tracker, new THREE.CylinderGeometry(2.1, 2.45, 0.34, 24));
    const colGeo = trackGeo(this.tracker, new THREE.BoxGeometry(0.38, 3.8, 0.5));
    const ringGeo = trackGeo(this.tracker, new THREE.TorusGeometry(1.56, 0.14, 12, 32));
    const discGeo = trackGeo(this.tracker, new THREE.CircleGeometry(1.42, 24));
    const frameMat = trackMat(
      this.tracker,
      new THREE.MeshStandardMaterial({
        color: theme.id === "garden-atelier" || theme.id === "pastel-plaza" ? 0xfff8fc : 0x1e2533,
        metalness: theme.id === "garden-atelier" ? 0.2 : 0.65,
        roughness: 0.28,
      })
    );

    FORJAS_PARTY_PORTALS.forEach((portal, idx) => {
      const isInner = idx < 8;
      const ringCount = isInner ? 8 : 14;
      const ringIdx = isInner ? idx : idx - 8;
      const ang = (ringIdx / ringCount) * Math.PI * 2 - Math.PI / 2 + (isInner ? 0 : Math.PI / 14);
      const radius = isInner ? 12.6 : 25.4;
      const px = Math.cos(ang) * radius;
      const pz = Math.sin(ang) * radius;
      const done = completedSet.has(portal.id);

      const g = new THREE.Group();
      g.position.set(px, 0, pz);
      g.lookAt(0, 0, 0);

      const accentColor = new THREE.Color(done ? "#FACC15" : portal.accentHex);
      const glowMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          color: accentColor,
          emissive: accentColor,
          emissiveIntensity: done ? 1.05 : 0.72,
          metalness: 0.45,
          roughness: 0.2,
        })
      );

      const plinth = new THREE.Mesh(plinthGeo, frameMat);
      plinth.position.y = 0.17;
      plinth.receiveShadow = true;

      const colL = new THREE.Mesh(colGeo, frameMat);
      colL.position.set(-1.78, 1.95, 0);
      colL.castShadow = !this.isSoftwareGl;
      const colR = new THREE.Mesh(colGeo, frameMat);
      colR.position.set(1.78, 1.95, 0);
      colR.castShadow = !this.isSoftwareGl;

      const ringMesh = new THREE.Mesh(ringGeo, glowMat);
      ringMesh.position.y = 2.24;

      const discMat = trackMat(
        this.tracker,
        new THREE.MeshBasicMaterial({
          color: accentColor,
          transparent: true,
          opacity: 0.32,
          side: THREE.DoubleSide,
        })
      );
      const discMesh = new THREE.Mesh(discGeo, discMat);
      discMesh.position.y = 2.24;
      discMesh.userData.portalId = portal.id;
      ringMesh.userData.portalId = portal.id;
      plinth.userData.portalId = portal.id;

      const totemGeo =
        idx % 4 === 0
          ? trackGeo(this.tracker, new THREE.OctahedronGeometry(0.42, 0))
          : idx % 4 === 1
            ? trackGeo(this.tracker, new THREE.TorusKnotGeometry(0.26, 0.08, 40, 8))
            : idx % 4 === 2
              ? trackGeo(this.tracker, new THREE.ConeGeometry(0.35, 0.68, 6))
              : trackGeo(this.tracker, new THREE.DodecahedronGeometry(0.38, 0));
      const totemMesh = new THREE.Mesh(totemGeo, glowMat);
      totemMesh.position.y = 4.65;

      const label = makePortalLabelSprite(
        portal.index,
        portal.shortTitle,
        portal.category,
        portal.accentHex,
        done,
        this.tracker
      );
      label.position.set(0, 5.85, 0);

      let beaconMesh: THREE.Mesh | undefined;
      if (done) {
        beaconMesh = new THREE.Mesh(
          trackGeo(this.tracker, new THREE.OctahedronGeometry(0.28, 0)),
          trackMat(
            this.tracker,
            new THREE.MeshStandardMaterial({
              color: 0xfacc15,
              emissive: 0xeab308,
              emissiveIntensity: 1.2,
            })
          )
        );
        beaconMesh.position.set(0, 2.24, 0.1);
        g.add(beaconMesh);
      }

      g.add(plinth, colL, colR, ringMesh, discMesh, totemMesh, label);
      this.worldGroup.add(g);
      this.portals.push({
        portal,
        group: g,
        ringMesh,
        discMesh,
        totemMesh,
        beaconMesh,
        x: px,
        z: pz,
        hitRadius: 3.1,
      });
    });

    // 7. Player Avatar + Pet Rig (placed directly in scene so theme switches preserve it cleanly)
    this.buildPlayerAvatarAndPet();

    // 8. 5 Animated AI Crewmate Bots patrolling the Plaza (with their full styles & pets)
    FORJAS_PARTY_BOTS.forEach((crew, i) => {
      const rig = createForjasAvatarGroup(
        {
          armorColor: crew.armorColor,
          accentColor: crew.accentColor,
          visorColor: crew.visorColor,
          finish: "metallic",
          crestStyle: crew.crestStyle,
          backpackStyle: crew.backpackStyle,
          avatarStyle: crew.avatarStyle,
          headStyle: crew.headStyle,
          skinColor: crew.skinColor,
          hairStyle: crew.hairStyle,
          hairColor: crew.hairColor,
          accessory: crew.accessory,
          petKind: crew.petKind,
        },
        this.tracker
      );
      rig.root.add(makeContactShadowDisc(this.tracker, 1.35));
      const badge = makeNameBadgeSprite(crew.name, crew.accentColor, this.tracker);
      badge.position.set(0, 2.45, 0);
      rig.root.add(badge);

      const petRig = createForjasPetGroup(crew.petKind, crew.accentColor, this.tracker);

      const startAng = (i / FORJAS_PARTY_BOTS.length) * Math.PI * 2 + 0.5;
      const sx = Math.cos(startAng) * 9.5;
      const sz = Math.sin(startAng) * 9.5;
      const targetPortal = this.portals[(i * 2 + 1) % this.portals.length];
      rig.root.position.set(sx, 0, sz);
      this.worldGroup.add(rig.root);
      if (petRig) {
        petRig.root.position.set(sx - 0.85, 0, sz + 0.7);
        this.worldGroup.add(petRig.root);
      }

      this.bots.push({
        crew,
        rig,
        petRig,
        x: sx,
        z: sz,
        targetX: targetPortal.x * 0.72,
        targetZ: targetPortal.z * 0.72,
        waitTimer: 0.5 + i * 0.4,
        yaw: startAng,
        walkPhase: i * 1.4,
      });
    });
  }

  private buildPlayerAvatarAndPet(): void {
    if (this.playerRig?.root) {
      this.scene.remove(this.playerRig.root);
    }
    if (this.playerPetRig?.root) {
      this.scene.remove(this.playerPetRig.root);
      this.playerPetRig = null;
    }

    this.playerRig = createForjasAvatarGroup(this.partyState, this.tracker);
    this.playerRig.root.add(makeContactShadowDisc(this.tracker, 1.4));
    this.playerBadge = makeNameBadgeSprite(
      this.partyState.playerName || "ESTRELLA FORJA",
      this.partyState.accentColor || "#F472B6",
      this.tracker
    );
    this.playerBadge.position.set(0, 2.48, 0);
    this.playerRig.root.add(this.playerBadge);
    if (this.selfBubble) {
      this.selfBubble.sprite.position.set(0, 3.05, 0);
      this.playerRig.root.add(this.selfBubble.sprite);
    }
    this.playerRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.playerRig.root.rotation.y = this.player.yaw;
    this.scene.add(this.playerRig.root);

    this.playerPetRig = createForjasPetGroup(
      this.partyState.petKind,
      this.partyState.accentColor || "#F472B6",
      this.tracker
    );
    if (this.playerPetRig) {
      this.playerPetRig.root.position.set(this.player.x - 1.0, this.player.y, this.player.z + 0.8);
      this.scene.add(this.playerPetRig.root);
    }
  }

  private rebuildWorldForTheme(): void {
    if (this.worldGroup) {
      this.scene.remove(this.worldGroup);
    }
    this.buildStationWorld();
  }

  public updatePlayerState(next: ForjasPartyState): void {
    const nextTheme = next.lobbyTheme || "pastel-plaza";
    const themeChanged = nextTheme !== this.currentLobbyTheme;
    this.partyState = { ...next };
    if (themeChanged) {
      this.currentLobbyTheme = nextTheme;
      this.rebuildWorldForTheme();
    } else {
      this.buildPlayerAvatarAndPet();
    }

    const completedSet = new Set(next.completedPortalIds);
    for (const p of this.portals) {
      if (completedSet.has(p.portal.id)) {
        (p.ringMesh.material as THREE.MeshStandardMaterial).color.setHex(0xfacc15);
        (p.ringMesh.material as THREE.MeshStandardMaterial).emissive.setHex(0xfacc15);
        (p.discMesh.material as THREE.MeshBasicMaterial).color.setHex(0xfacc15);
      }
    }
  }

  public triggerLocalEmote(emote: LobbyEmoteType): void {
    this.activeEmote = emote;
    this.emoteTimer = 3.5;
    this.onLocalMove?.({
      x: this.player.x,
      y: this.player.y,
      z: this.player.z,
      yaw: this.player.yaw,
      moving: false,
      emote,
    });
  }

  public showFloatingBubble(targetId: "self" | string, text: string): void {
    const clean = text.trim();
    if (!clean) return;
    const expiresAt = performance.now() + 4500;
    if (targetId === "self") {
      if (this.selfBubble) this.playerRig.root.remove(this.selfBubble.sprite);
      const sp = makeChatBubbleSprite(clean, this.partyState.accentColor || "#F472B6", this.tracker);
      sp.position.set(0, 3.05, 0);
      this.playerRig.root.add(sp);
      this.selfBubble = { sprite: sp, expiresAt };
      return;
    }
    const remote = this.remotePlayers.get(targetId);
    if (!remote) return;
    if (remote.bubble) remote.rig.root.remove(remote.bubble.sprite);
    const sp = makeChatBubbleSprite(
      clean,
      remote.data.avatar?.accentColor || "#F472B6",
      this.tracker
    );
    sp.position.set(0, 3.05, 0);
    remote.rig.root.add(sp);
    remote.bubble = { sprite: sp, expiresAt };
  }

  public syncRemotePlayers(players: RemoteLobbyPlayer[], selfId: string): void {
    const keepIds = new Set<string>();
    for (const rp of players) {
      if (!rp.id || rp.id === selfId) continue;
      keepIds.add(rp.id);
      const avKey = JSON.stringify({ name: rp.name, avatar: rp.avatar });
      const existing = this.remotePlayers.get(rp.id);
      if (!existing) {
        const rig = createForjasAvatarGroup(rp.avatar || {}, this.tracker);
        rig.root.add(makeContactShadowDisc(this.tracker, 1.35));
        const badge = makeNameBadgeSprite(
          rp.name || "AMIGA FORJA",
          rp.avatar?.accentColor || "#F472B6",
          this.tracker
        );
        badge.position.set(0, 2.48, 0);
        rig.root.add(badge);
        rig.root.position.set(rp.x || 0, rp.y || 0, rp.z || 6.5);
        this.scene.add(rig.root);

        const petRig = createForjasPetGroup(
          rp.avatar?.petKind as ForjasPartyState["petKind"],
          rp.avatar?.accentColor || "#F472B6",
          this.tracker
        );
        if (petRig) {
          petRig.root.position.set((rp.x || 0) - 0.9, 0, (rp.z || 6.5) + 0.8);
          this.scene.add(petRig.root);
        }

        this.remotePlayers.set(rp.id, {
          data: rp,
          avatarKey: avKey,
          rig,
          petRig,
          curX: rp.x || 0,
          curY: rp.y || 0,
          curZ: rp.z || 6.5,
          curYaw: rp.yaw || 0,
        });
      } else {
        existing.data = rp;
        if (existing.avatarKey !== avKey) {
          this.scene.remove(existing.rig.root);
          if (existing.petRig) this.scene.remove(existing.petRig.root);
          const rig = createForjasAvatarGroup(rp.avatar || {}, this.tracker);
          rig.root.add(makeContactShadowDisc(this.tracker, 1.35));
          const badge = makeNameBadgeSprite(
            rp.name || "AMIGA FORJA",
            rp.avatar?.accentColor || "#F472B6",
            this.tracker
          );
          badge.position.set(0, 2.48, 0);
          rig.root.add(badge);
          if (existing.bubble) {
            existing.bubble.sprite.position.set(0, 3.05, 0);
            rig.root.add(existing.bubble.sprite);
          }
          rig.root.position.set(existing.curX, existing.curY, existing.curZ);
          this.scene.add(rig.root);

          const petRig = createForjasPetGroup(
            rp.avatar?.petKind as ForjasPartyState["petKind"],
            rp.avatar?.accentColor || "#F472B6",
            this.tracker
          );
          if (petRig) {
            petRig.root.position.set(existing.curX - 0.9, 0, existing.curZ + 0.8);
            this.scene.add(petRig.root);
          }
          existing.rig = rig;
          existing.petRig = petRig;
          existing.avatarKey = avKey;
        }
      }
    }

    for (const [id, ent] of this.remotePlayers.entries()) {
      if (!keepIds.has(id)) {
        this.scene.remove(ent.rig.root);
        if (ent.petRig) this.scene.remove(ent.petRig.root);
        this.remotePlayers.delete(id);
      }
    }
  }

  public setTouchVector(x: number, y: number): void {
    this.touchVector.x = x;
    this.touchVector.y = y;
  }

  public triggerJump(): void {
    if (this.player.onGround) {
      this.player.vy = 11.2;
      this.player.onGround = false;
    }
  }

  public focusPortal(portalId: string): void {
    const found = this.portals.find((p) => p.portal.id === portalId);
    if (!found) return;
    const len = Math.hypot(found.x, found.z) || 1;
    this.player.x = found.x - (found.x / len) * 2.9;
    this.player.z = found.z - (found.z / len) * 2.9;
    this.player.yaw = Math.atan2(-found.x, -found.z);
    this.camOrbit.yaw = this.player.yaw;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) this.keys = {};
  }

  public resize(width: number, height: number): void {
    if (this.destroyed) return;
    const w = Math.max(260, Math.round(width));
    const h = Math.max(200, Math.round(height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    this.keys[e.code] = true;
    if (e.code === "Space" && !this.paused) {
      e.preventDefault();
      this.triggerJump();
    }
    if ((e.code === "KeyE" || e.code === "Enter") && !this.paused && this.nearPortalId) {
      const found = this.portals.find((p) => p.portal.id === this.nearPortalId);
      if (found) this.onSelectPortal?.(found.portal, true);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.paused) return;
    this.dragging = true;
    this.dragDist = 0;
    this.lastPX = e.clientX;
    this.lastPY = e.clientY;
    this.renderer.domElement.style.cursor = "grabbing";
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragging || this.paused) return;
    const dx = e.clientX - this.lastPX;
    const dy = e.clientY - this.lastPY;
    this.dragDist += Math.hypot(dx, dy);
    this.camOrbit.yaw -= dx * 0.006;
    this.camOrbit.pitch = Math.max(0.12, Math.min(0.95, this.camOrbit.pitch + dy * 0.0045));
    this.lastPX = e.clientX;
    this.lastPY = e.clientY;
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.dragging) return;
    this.dragging = false;
    this.renderer.domElement.style.cursor = "grab";
    if (this.dragDist < 7 && !this.paused) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, this.camera);
      const targets: THREE.Object3D[] = [];
      for (const p of this.portals) {
        targets.push(p.discMesh, p.ringMesh, p.totemMesh);
      }
      const hits = _raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.portalId) obj = obj.parent;
        const pid = obj?.userData?.portalId as string | undefined;
        const found = this.portals.find((p) => p.portal.id === pid);
        if (found) {
          this.onSelectPortal?.(found.portal, true);
        }
      }
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.paused) return;
    e.preventDefault();
    this.camOrbit.dist = Math.max(4.8, Math.min(18, this.camOrbit.dist + e.deltaY * 0.01));
  };

  private bindEvents(): void {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    this.renderer.domElement.addEventListener("wheel", this.onWheel, { passive: false });
  }

  private scheduleNextTick = (): void => {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      this.swTimer = window.setTimeout(() => {
        if (!this.destroyed) this.tick(performance.now());
      }, 80);
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private tick = (now: number): void => {
    if (this.destroyed) return;
    const dt = Math.min(0.06, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (!this.paused) {
      this.stepPlayer(dt, now);
      this.stepRemotePlayers(dt, now);
      this.stepBots(dt);
      this.stepStationVisuals(dt);
      this.updateCamera(dt);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        gl.deleteSync(sync);
      }
    }

    if (now - this.lastProxEmit > 140) {
      this.lastProxEmit = now;
      const near = this.portals.find((p) => p.portal.id === this.nearPortalId)?.portal ?? null;
      this.onProximity?.({
        nearPortal: near,
        playerX: this.player.x,
        playerZ: this.player.z,
        fps: this.currentFps,
      });
    }

    this.scheduleNextTick();
  };

  private stepPlayer(dt: number, now: number): void {
    const fwd =
      (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) -
      (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) +
      this.touchVector.y;
    const str =
      (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) -
      (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) +
      this.touchVector.x;

    const sprint = this.keys.ShiftLeft || this.keys.ShiftRight ? 1.45 : 1.0;
    const speed = 9.5 * sprint;

    let mvX = -Math.sin(this.camOrbit.yaw) * fwd + Math.cos(this.camOrbit.yaw) * str;
    let mvZ = -Math.cos(this.camOrbit.yaw) * fwd - Math.sin(this.camOrbit.yaw) * str;
    const mag = Math.hypot(mvX, mvZ);
    const moving = mag > 0.08;
    if (mag > 1) {
      mvX /= mag;
      mvZ /= mag;
    }

    if (moving) {
      this.activeEmote = "idle";
      this.emoteTimer = 0;
      this.player.x += mvX * speed * dt;
      this.player.z += mvZ * speed * dt;
      const targetYaw = Math.atan2(-mvX, -mvZ);
      let diff = targetYaw - this.player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.player.yaw += diff * Math.min(1, dt * 12);
    }

    const rFromCenter = Math.hypot(this.player.x, this.player.z);
    if (rFromCenter > 30.2) {
      this.player.x = (this.player.x / rFromCenter) * 30.2;
      this.player.z = (this.player.z / rFromCenter) * 30.2;
    }

    let groundY = 0;
    if (rFromCenter < 2.55) groundY = 0.79;
    else if (rFromCenter < 4.5) groundY = 0.35;

    this.player.vy -= 28 * dt;
    this.player.y += this.player.vy * dt;
    if (this.player.y <= groundY) {
      this.player.y = groundY;
      this.player.vy = 0;
      this.player.onGround = true;
    }

    if (this.emoteTimer > 0) {
      this.emoteTimer -= dt;
      if (this.emoteTimer <= 0) this.activeEmote = "idle";
    }

    this.playerRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.playerRig.root.rotation.y = this.player.yaw;

    if (!this.player.onGround) {
      this.playerRig.legL.rotation.x = 0.35;
      this.playerRig.legR.rotation.x = -0.35;
      this.playerRig.armL.rotation.x = -0.7;
      this.playerRig.armR.rotation.x = -0.7;
    } else if (moving) {
      animateAvatarRig(this.playerRig, "walk", this.elapsed, dt, sprint);
    } else {
      animateAvatarRig(this.playerRig, this.activeEmote, this.elapsed, dt);
    }

    // Companion pet follows smoothly behind player
    if (this.playerPetRig) {
      const targetPetX =
        this.player.x + Math.sin(this.player.yaw) * 1.15 + Math.cos(this.player.yaw) * 0.78;
      const targetPetZ =
        this.player.z + Math.cos(this.player.yaw) * 1.15 - Math.sin(this.player.yaw) * 0.78;
      const k = 1 - Math.exp(-7 * dt);
      this.playerPetRig.root.position.x += (targetPetX - this.playerPetRig.root.position.x) * k;
      this.playerPetRig.root.position.z += (targetPetZ - this.playerPetRig.root.position.z) * k;
      this.playerPetRig.root.position.y += (this.player.y - this.playerPetRig.root.position.y) * k;
      this.playerPetRig.root.rotation.y = this.player.yaw;
      if (this.playerPetRig.floatBob) {
        this.playerPetRig.body.position.y = Math.sin(this.elapsed * 3.4) * 0.12;
        if (this.playerPetRig.tail) this.playerPetRig.tail.rotation.z += dt * 2.2;
      } else {
        this.playerPetRig.body.position.y = moving
          ? Math.abs(Math.sin(this.elapsed * 9)) * 0.1
          : Math.abs(Math.sin(this.elapsed * 3.5)) * 0.04;
        if (this.playerPetRig.tail) {
          this.playerPetRig.tail.rotation.z = Math.sin(this.elapsed * 7) * 0.35;
        }
      }
    }

    if (this.selfBubble && now > this.selfBubble.expiresAt) {
      this.playerRig.root.remove(this.selfBubble.sprite);
      this.selfBubble = null;
    }

    // Emit network position update cleanly (10 Hz while moving/airborne, or immediately on stop)
    if (this.onLocalMove && ((moving || !this.player.onGround) && now - this.lastNetEmit > 90 || (!moving && this.lastWasMoving))) {
      this.lastNetEmit = now;
      this.onLocalMove({
        x: this.player.x,
        y: this.player.y,
        z: this.player.z,
        yaw: this.player.yaw,
        moving,
        emote: this.activeEmote,
      });
    }
    this.lastWasMoving = moving;

    // Proximity detection to 22 Portals
    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const p of this.portals) {
      const d = Math.hypot(this.player.x - p.x, this.player.z - p.z);
      if (d < p.hitRadius && d < bestDist) {
        bestDist = d;
        bestId = p.portal.id;
      }
    }
    this.nearPortalId = bestId;
  }

  private stepRemotePlayers(dt: number, now: number): void {
    const k = 1 - Math.exp(-10 * dt);
    for (const ent of this.remotePlayers.values()) {
      ent.curX += ((ent.data.x || 0) - ent.curX) * k;
      ent.curY += ((ent.data.y || 0) - ent.curY) * k;
      ent.curZ += ((ent.data.z || 0) - ent.curZ) * k;
      let diff = (ent.data.yaw || 0) - ent.curYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ent.curYaw += diff * k;

      ent.rig.root.position.set(ent.curX, ent.curY, ent.curZ);
      ent.rig.root.rotation.y = ent.curYaw;

      const animMode: LobbyEmoteType = ent.data.moving
        ? "walk"
        : ((ent.data.emote as LobbyEmoteType) || "idle");
      animateAvatarRig(ent.rig, animMode, this.elapsed, dt);

      if (ent.petRig) {
        const px = ent.curX + Math.sin(ent.curYaw) * 1.15 + Math.cos(ent.curYaw) * 0.78;
        const pz = ent.curZ + Math.cos(ent.curYaw) * 1.15 - Math.sin(ent.curYaw) * 0.78;
        ent.petRig.root.position.set(px, ent.curY, pz);
        ent.petRig.root.rotation.y = ent.curYaw;
        if (ent.petRig.floatBob) {
          ent.petRig.body.position.y = Math.sin(this.elapsed * 3.4) * 0.12;
        } else {
          ent.petRig.body.position.y = Math.abs(Math.sin(this.elapsed * 5)) * 0.06;
        }
      }

      if (ent.bubble && now > ent.bubble.expiresAt) {
        ent.rig.root.remove(ent.bubble.sprite);
        ent.bubble = undefined;
      }
    }
  }

  private stepBots(dt: number): void {
    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (b.waitTimer > 0) {
        b.waitTimer -= dt;
        animateAvatarRig(b.rig, "idle", this.elapsed + i, dt);
        continue;
      }
      const dx = b.targetX - b.x;
      const dz = b.targetZ - b.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.0) {
        b.waitTimer = 1.6 + (i % 3) * 0.9;
        const nextPortal = this.portals[Math.floor(Math.random() * this.portals.length)];
        b.targetX = nextPortal.x * 0.72 + (Math.random() - 0.5) * 3.5;
        b.targetZ = nextPortal.z * 0.72 + (Math.random() - 0.5) * 3.5;
        continue;
      }
      const spd = 3.8 * dt;
      b.x += (dx / dist) * spd;
      b.z += (dz / dist) * spd;
      const targetYaw = Math.atan2(-dx, -dz);
      let diff = targetYaw - b.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      b.yaw += diff * Math.min(1, dt * 6);
      b.walkPhase += dt * 7.2;

      const sw = Math.sin(b.walkPhase) * 0.55;
      b.rig.legL.rotation.x = sw;
      b.rig.legR.rotation.x = -sw;
      b.rig.armL.rotation.x = -sw * 0.65;
      b.rig.armR.rotation.x = sw * 0.65;
      b.rig.root.position.set(b.x, 0, b.z);
      b.rig.root.rotation.y = b.yaw;

      if (b.petRig) {
        const px = b.x + Math.sin(b.yaw) * 1.0 + Math.cos(b.yaw) * 0.68;
        const pz = b.z + Math.cos(b.yaw) * 1.0 - Math.sin(b.yaw) * 0.68;
        b.petRig.root.position.set(px, 0, pz);
        b.petRig.root.rotation.y = b.yaw;
        b.petRig.body.position.y = Math.abs(Math.sin(b.walkPhase)) * 0.07;
      }
    }
  }

  private stepStationVisuals(dt: number): void {
    this.centerCrystal.rotation.y += dt * 0.9;
    this.centerCrystal.position.y = 2.95 + Math.sin(this.elapsed * 2.2) * 0.16;
    this.centerRing.rotation.x = this.elapsed * 0.7;
    this.centerRing.rotation.y = this.elapsed * 0.5;

    if (this.petalGroup) {
      for (const ch of this.petalGroup.children) {
        const m = ch as THREE.Mesh;
        m.position.y -= dt * (m.userData.speed || 0.6);
        m.position.x += Math.sin(this.elapsed * 1.2 + (m.userData.phase || 0)) * dt * 0.4;
        m.rotation.x += dt * 1.4;
        m.rotation.z += dt * 1.1;
        if (m.position.y < 0.2) m.position.y = 7.5;
      }
    }

    for (let i = 0; i < this.portals.length; i++) {
      const p = this.portals[i];
      const isNear = p.portal.id === this.nearPortalId;
      p.totemMesh.rotation.y += dt * (isNear ? 2.8 : 1.1);
      p.totemMesh.position.y = 4.95 + Math.sin(this.elapsed * 2.4 + i) * 0.18;
      p.ringMesh.rotation.z += dt * (isNear ? 1.8 : 0.45);
      const discMat = p.discMesh.material as THREE.MeshBasicMaterial;
      discMat.opacity = isNear
        ? 0.52 + Math.sin(this.elapsed * 8) * 0.1
        : 0.28 + Math.sin(this.elapsed * 2.5 + i) * 0.06;
      if (p.beaconMesh) {
        p.beaconMesh.rotation.y += dt * 2.2;
      }
    }
  }

  private updateCamera(dt: number): void {
    const horiz = Math.cos(this.camOrbit.pitch) * this.camOrbit.dist;
    const vert = Math.sin(this.camOrbit.pitch) * this.camOrbit.dist;
    const cx = this.player.x + Math.sin(this.camOrbit.yaw) * horiz;
    const cz = this.player.z + Math.cos(this.camOrbit.yaw) * horiz;
    const cy = Math.max(1.2, this.player.y + 1.45 + vert);

    _vA.set(cx, cy, cz);
    this.camera.position.lerp(_vA, 1 - Math.exp(-10 * dt));
    _vB.set(this.player.x, this.player.y + 1.35, this.player.z);
    this.camera.lookAt(_vB);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.swTimer !== null) clearTimeout(this.swTimer);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    this.renderer.domElement.removeEventListener("wheel", this.onWheel);
    disposeTracker(this.tracker);
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.host.innerHTML = "";
  }
}

// ============================================================================
// 3. STANDALONE EXPORT: REAL 3D STATION + ALL 22 THREE.JS 3D GAMES (.HTML)
// ============================================================================
export function buildStandaloneForjasPartyHtml(party: ForjasPartyState): string {
  const safeName = (party.playerName || "ESTRELLA FORJA").slice(0, 28);
  const payload = JSON.stringify({
    party: {
      playerName: safeName,
      armorColor: party.armorColor || "#F472B6",
      accentColor: party.accentColor || "#FDE047",
      visorColor: party.visorColor || "#38BDF8",
      finish: party.finish || "metallic",
      crestStyle: party.crestStyle || "standard",
      backpackStyle: party.backpackStyle || "none",
      avatarStyle: party.avatarStyle || "casual",
      headStyle: party.headStyle || "face",
      skinColor: party.skinColor || "#F5C6A5",
      hairStyle: party.hairStyle || "ponytail",
      hairColor: party.hairColor || "#4A2C2A",
      accessory: party.accessory || "none",
      petKind: party.petKind || "none",
      lobbyTheme: party.lobbyTheme || "pastel-plaza",
      points: party.points || 0,
      completedPortalIds: party.completedPortalIds || [],
    },
    portals: FORJAS_PARTY_PORTALS.map((p) => ({
      id: p.id,
      gameId: p.gameId,
      index: p.index,
      title: p.title,
      shortTitle: p.shortTitle,
      category: p.category,
      objective: p.objective,
      controlsHint: p.controlsHint,
      accentHex: p.accentHex,
      rewardPoints: p.rewardPoints,
    })),
    bots: FORJAS_PARTY_BOTS,
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>FORJAS PARTY 3D — ${safeName.replace(/</g, "&lt;")}</title>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;height:100%;overflow:hidden;background:#070A12;color:#F2F3F5;font-family:Inter,system-ui,sans-serif;user-select:none}
  #stage{position:fixed;inset:0}
  #hud-top{position:fixed;top:14px;left:16px;right:16px;display:flex;align-items:center;justify-content:space-between;gap:12px;pointer-events:none;z-index:20;flex-wrap:wrap}
  .pill{pointer-events:auto;display:flex;align-items:center;gap:10px;background:rgba(12,15,24,0.94);border:1px solid #2A3142;padding:8px 14px;border-radius:8px;font-size:12px}
  .gold{color:#EAB308;font-weight:700;font-family:monospace}
  #prompt{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(12,15,24,0.96);border:1px solid #EAB308;padding:12px 18px;border-radius:10px;display:none;align-items:center;gap:14px;z-index:25}
  #act-bar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:rgba(12,15,24,0.95);border:1px solid #2A3142;padding:10px 14px;border-radius:10px;display:none;flex-wrap:wrap;justify-content:center;gap:8px;max-width:min(92vw,760px);z-index:24}
  .btn{background:#EAB308;color:#090A0D;border:0;border-radius:6px;padding:8px 14px;font-weight:700;font-size:12px;cursor:pointer}
  .btn2{background:#181D29;color:#F2F3F5;border:1px solid #30384B;border-radius:6px;padding:7px 12px;font-size:12px;cursor:pointer}
  .btn2:hover{border-color:#EAB308}
  #drawer{position:fixed;top:64px;right:16px;width:285px;max-height:calc(100vh - 96px);overflow:auto;background:rgba(12,15,24,0.95);border:1px solid #262C3D;border-radius:8px;padding:12px;z-index:22}
  .p-item{width:100%;text-align:left;background:#141824;border:1px solid #252C3D;color:#E5E7EB;padding:8px 10px;border-radius:6px;margin-bottom:6px;cursor:pointer;font-size:12px}
  .p-item:hover{border-color:#EAB308}
  #banner{position:fixed;inset:0;background:rgba(7,10,18,0.9);display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;z-index:40;text-align:center;padding:24px}
</style>
</head>
<body>
<div id="stage"></div>
<div id="hud-top">
  <div class="pill">
    <strong style="color:#EAB308">FORJAS PARTY 3D</strong>
    <span id="h-player"></span>
    <span class="gold" id="h-pts"></span>
    <span id="h-stat" style="color:#94A3B8;font-family:monospace"></span>
  </div>
  <div class="pill">
    <button class="btn2" id="btn-back" style="display:none">Volver a Estación 3D</button>
    <button class="btn2" id="btn-toggle-list">Portales (22)</button>
  </div>
</div>
<div id="drawer"></div>
<div id="prompt">
  <div>
    <div id="pr-title" style="font-weight:700;font-size:13px"></div>
    <div id="pr-obj" style="font-size:11px;color:#94A3B8"></div>
  </div>
  <button class="btn" id="pr-enter">Entrar al Portal [E]</button>
</div>
<div id="act-bar"></div>
<div id="banner">
  <h2 id="bn-title" style="margin:0;font-size:26px"></h2>
  <p id="bn-sub" style="margin:0;color:#CBD5E1;font-size:14px"></p>
  <div style="display:flex;gap:10px;margin-top:6px">
    <button class="btn" id="bn-lobby">Volver a la Estación 3D</button>
    <button class="btn2" id="bn-retry">Reintentar Juego 3D</button>
  </div>
</div>

<script type="importmap">
{
  "imports": {
    "three": "https://unpkg.com/three@0.174.0/build/three.module.js"
  }
}
</script>
<script type="module">
import * as THREE from 'three';

const DATA = ${payload};
const savedKey = 'forjas_party_3d_save_v2';
let saved = null;
try { saved = JSON.parse(localStorage.getItem(savedKey) || 'null'); } catch {}
const STATE = {
  playerName: (saved && saved.playerName) || DATA.party.playerName,
  points: (saved && typeof saved.points === 'number') ? saved.points : DATA.party.points,
  completed: new Set((saved && Array.isArray(saved.completed)) ? saved.completed : DATA.party.completedPortalIds),
};
function persist(){
  try { localStorage.setItem(savedKey, JSON.stringify({ playerName: STATE.playerName, points: STATE.points, completed: [...STATE.completed] })); } catch {}
}

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

let currentMode = 'lobby';
let activePortal = null;
let scene = null, camera = null;
let cleanupScene = null;
let nearPortal = null;
const keys = {};
let drag = false, dragDist = 0, lx = 0, ly = 0, lx_delta = 0, ly_delta = 0;

function updateHeader(extra){
  document.getElementById('h-player').textContent = STATE.playerName;
  document.getElementById('h-pts').textContent = STATE.points + ' PTS · ' + STATE.completed.size + '/22';
  document.getElementById('h-stat').textContent = extra || 'Plaza 3D · WASD mover · Arrastrar cámara · Clic portal';
  document.getElementById('btn-back').style.display = currentMode === 'game' ? 'inline-block' : 'none';
}

const drawer = document.getElementById('drawer');
function renderDrawer(){
  drawer.innerHTML = '<div style="font-size:11px;font-family:monospace;color:#EAB308;margin-bottom:8px">22 PORTALES 3D DE FORJAS PARTY</div>'
    + DATA.portals.map(p => {
      const ok = STATE.completed.has(p.id);
      return '<button class="p-item" data-pid="' + p.id + '">'
        + '<div style="display:flex;justify-content:space-between"><strong>' + p.index + '. ' + p.shortTitle + '</strong>'
        + '<span style="color:' + (ok?'#FACC15':p.accentHex) + '">' + (ok?'★ SUPERADO':'+'+p.rewardPoints+' pts') + '</span></div>'
        + '<div style="font-size:11px;color:#94A3B8;margin-top:2px">' + p.objective + '</div></button>';
    }).join('');
  drawer.querySelectorAll('.p-item').forEach(btn => {
    btn.onclick = () => {
      const p = DATA.portals.find(x => x.id === btn.dataset.pid);
      if (p) launchGame(p);
    };
  });
}
renderDrawer();
document.getElementById('btn-toggle-list').onclick = () => {
  drawer.style.display = drawer.style.display === 'none' ? 'block' : 'none';
};
document.getElementById('btn-back').onclick = () => enterLobby();
document.getElementById('bn-lobby').onclick = () => { document.getElementById('banner').style.display='none'; enterLobby(); };
document.getElementById('bn-retry').onclick = () => { document.getElementById('banner').style.display='none'; if (activePortal) launchGame(activePortal); };

function makeSignTex(title, sub, bg, fg){
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg || '#0f1626'; ctx.fillRect(0,0,512,160);
  ctx.strokeStyle = fg || '#eab308'; ctx.lineWidth = 5; ctx.strokeRect(8,8,496,144);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 34px Inter,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText((title||'').slice(0,26), 256, 70);
  ctx.fillStyle = fg || '#eab308'; ctx.font = 'bold 21px monospace';
  ctx.fillText((sub||'').slice(0,34), 256, 118);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildAvatarMesh(cfg){
  const g = new THREE.Group();
  const isFace = cfg.headStyle === 'face';
  const aM = new THREE.MeshStandardMaterial({ color: cfg.armorColor || '#F472B6', metalness: cfg.avatarStyle==='armor'?0.6:0.15, roughness: cfg.avatarStyle==='armor'?0.3:0.55 });
  const cM = new THREE.MeshStandardMaterial({ color: cfg.accentColor || '#FDE047', metalness: 0.45, roughness: 0.25 });
  const skinM = new THREE.MeshStandardMaterial({ color: cfg.skinColor || '#F5C6A5', roughness: 0.65 });
  const vM = new THREE.MeshStandardMaterial({ color: cfg.visorColor || '#38BDF8', emissive: cfg.visorColor || '#38BDF8', emissiveIntensity: 0.7 });
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.22,0.68,0.24), aM); legL.position.set(-0.17,0.34,0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.22,0.68,0.24), aM); legR.position.set(0.17,0.34,0);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64,0.66,0.38), aM); torso.position.y = 1.05; torso.castShadow = true;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5,0.34,0.42), cM); chest.position.y = 1.12;
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18,0.58,0.18), isFace ? skinM : aM); armL.position.set(-0.44,1.02,0);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.18,0.58,0.18), isFace ? skinM : aM); armR.position.set(0.44,1.02,0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48,0.44,0.48), isFace ? skinM : aM); head.position.y = 1.66; head.castShadow = true;
  g.add(legL, legR, torso, chest, armL, armR, head);
  if (cfg.avatarStyle === 'glam') {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.46,0.36,16), cM);
    skirt.position.y = 0.62; g.add(skirt);
  }
  if (!isFace) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38,0.16,0.1), vM); visor.position.set(0,1.68,-0.22); g.add(visor);
  } else if (cfg.hairStyle && cfg.hairStyle !== 'none') {
    const hM = new THREE.MeshStandardMaterial({ color: cfg.hairColor || '#4A2C2A', roughness: 0.65 });
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.54,0.16,0.54), hM); hairTop.position.set(0,1.86,0.02); g.add(hairTop);
  }
  g.userData.legL = legL; g.userData.legR = legR; g.userData.armL = armL; g.userData.armR = armR;
  return g;
}

function setActBar(buttons){
  const bar = document.getElementById('act-bar');
  if (!buttons || !buttons.length) { bar.style.display = 'none'; bar.innerHTML = ''; return; }
  bar.style.display = 'flex';
  bar.innerHTML = '';
  buttons.forEach(b => {
    const el = document.createElement('button');
    el.className = b.primary ? 'btn' : 'btn2';
    el.textContent = b.label;
    if (b.disabled) { el.disabled = true; el.style.opacity = '0.45'; }
    el.onclick = () => b.onClick && b.onClick();
    bar.appendChild(el);
  });
}

let updateFrame = () => {};

function enterLobby(){
  if (cleanupScene) cleanupScene();
  currentMode = 'lobby';
  activePortal = null;
  setActBar([]);
  document.getElementById('banner').style.display = 'none';
  document.getElementById('prompt').style.display = 'none';
  drawer.style.display = 'block';

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#070A12');
  scene.fog = new THREE.FogExp2('#0B101D', 0.011);
  camera = new THREE.PerspectiveCamera(58, innerWidth/innerHeight, 0.2, 220);

  scene.add(new THREE.HemisphereLight(0xaec8ff, 0x0c0f16, 0.85));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
  sun.position.set(26,38,20); sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  scene.add(sun);

  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(34,34.8,1.2,64),
    new THREE.MeshStandardMaterial({ color: 0x151b28, metalness: 0.45, roughness: 0.48 })
  );
  deck.position.y = -0.6; deck.receiveShadow = true; scene.add(deck);

  const pod = new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.8,0.6,32), new THREE.MeshStandardMaterial({ color: 0x1e2536, metalness: 0.7, roughness: 0.26 }));
  pod.position.y = 0.3; pod.receiveShadow = true; scene.add(pod);
  const crys = new THREE.Mesh(new THREE.OctahedronGeometry(1.05,0), new THREE.MeshStandardMaterial({ color: 0xeab308, emissive: 0xa16207, emissiveIntensity: 0.85 }));
  crys.position.y = 2.8; scene.add(crys);

  const portalMeshes = [];
  DATA.portals.forEach((p, idx) => {
    const inner = idx < 8;
    const rRing = inner ? 12.6 : 25.4;
    const count = inner ? 8 : 14;
    const slot = inner ? idx : idx - 8;
    const ang = (slot / count)*Math.PI*2 - Math.PI/2 + (inner ? 0 : Math.PI/14);
    const px = Math.cos(ang)*rRing, pz = Math.sin(ang)*rRing;
    const g = new THREE.Group(); g.position.set(px,0,pz); g.lookAt(0,0,0);
    const colHex = STATE.completed.has(p.id) ? '#FACC15' : p.accentHex;
    const fM = new THREE.MeshStandardMaterial({ color: 0x1e2533, metalness: 0.7, roughness: 0.3 });
    const gM = new THREE.MeshStandardMaterial({ color: colHex, emissive: colHex, emissiveIntensity: 0.85 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.65,0.16,12,32), gM); ring.position.y = 2.35;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.5,24), new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.34, side: THREE.DoubleSide }));
    disc.position.y = 2.35; disc.userData.pid = p.id; ring.userData.pid = p.id;
    const cL = new THREE.Mesh(new THREE.BoxGeometry(0.36,3.9,0.45), fM); cL.position.set(-1.85,1.95,0);
    const cR = new THREE.Mesh(new THREE.BoxGeometry(0.36,3.9,0.45), fM); cR.position.set(1.85,1.95,0);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4,0.9), new THREE.MeshBasicMaterial({ map: makeSignTex(p.index + '. ' + p.shortTitle, p.category, '#0e1422', colHex) }));
    sign.position.set(0, 4.45, 0.05);
    g.add(cL,cR,ring,disc,sign); scene.add(g);
    portalMeshes.push({ p, x:px, z:pz, ring, disc });
  });

  const playerMesh = buildAvatarMesh(DATA.party);
  scene.add(playerMesh);
  const bots = DATA.bots.map((b, i) => {
    const m = buildAvatarMesh(b);
    const a = (i/DATA.bots.length)*Math.PI*2;
    m.position.set(Math.cos(a)*8, 0, Math.sin(a)*8);
    scene.add(m);
    return { m, x: m.position.x, z: m.position.z, tx: Math.cos(a+1.2)*16, tz: Math.sin(a+1.2)*16 };
  });

  const P = { x:0, y:0, z:7.5, vy:0, yaw:0, camYaw:0 };
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();

  renderer.domElement.onclick = (e) => {
    if (dragDist >= 7 || currentMode !== 'lobby') return;
    ptr.x = (e.clientX/innerWidth)*2 - 1; ptr.y = -(e.clientY/innerHeight)*2 + 1;
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(portalMeshes.flatMap(pm => [pm.disc, pm.ring]), false);
    if (hits.length) {
      const pid = hits[0].object.userData.pid;
      const found = DATA.portals.find(x => x.id === pid);
      if (found) launchGame(found);
    }
  };
  document.getElementById('pr-enter').onclick = () => { if (nearPortal) launchGame(nearPortal); };

  updateFrame = (dt, elapsed) => {
    const fwd = (keys.KeyW||keys.ArrowUp?1:0) - (keys.KeyS||keys.ArrowDown?1:0);
    const str = (keys.KeyD||keys.ArrowRight?1:0) - (keys.KeyA||keys.ArrowLeft?1:0);
    let mx = -Math.sin(P.camYaw)*fwd + Math.cos(P.camYaw)*str;
    let mz = -Math.cos(P.camYaw)*fwd - Math.sin(P.camYaw)*str;
    const mag = Math.hypot(mx, mz);
    if (mag > 0.05) {
      mx/=mag; mz/=mag;
      P.x += mx*10.5*dt; P.z += mz*10.5*dt;
      P.yaw = Math.atan2(-mx, -mz);
      const sw = Math.sin(elapsed*10)*0.65;
      playerMesh.userData.legL.rotation.x = sw; playerMesh.userData.legR.rotation.x = -sw;
    } else {
      playerMesh.userData.legL.rotation.x *= 0.85; playerMesh.userData.legR.rotation.x *= 0.85;
    }
    const r = Math.hypot(P.x, P.z);
    if (r > 30.2) { P.x = P.x/r*30.2; P.z = P.z/r*30.2; }
    const floorY = r < 4.4 ? 0.6 : 0;
    if (keys.Space && P.y <= floorY + 0.02) P.vy = 10.5;
    P.vy -= 26*dt; P.y = Math.max(floorY, P.y + P.vy*dt); if (P.y === floorY) P.vy = 0;
    playerMesh.position.set(P.x, P.y, P.z); playerMesh.rotation.y = P.yaw;

    crys.rotation.y += dt;
    portalMeshes.forEach(pm => { pm.ring.rotation.z += dt*0.65; });

    bots.forEach(b => {
      const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
      if (d < 1.3) { const rp = portalMeshes[Math.floor(Math.random()*portalMeshes.length)]; b.tx = rp.x*0.76; b.tz = rp.z*0.76; }
      else { b.x += dx/d*3.6*dt; b.z += dz/d*3.6*dt; b.m.position.set(b.x,0,b.z); b.m.rotation.y = Math.atan2(-dx,-dz); }
    });

    if (drag) { P.camYaw -= lx_delta*0.006; lx_delta = 0; ly_delta = 0; }
    camera.position.set(P.x + Math.sin(P.camYaw)*9.2, P.y + 4.1, P.z + Math.cos(P.camYaw)*9.2);
    camera.lookAt(P.x, P.y + 1.35, P.z);

    nearPortal = null;
    for (const pm of portalMeshes) {
      if (Math.hypot(P.x - pm.x, P.z - pm.z) < 3.5) { nearPortal = pm.p; break; }
    }
    const prEl = document.getElementById('prompt');
    if (nearPortal) {
      prEl.style.display = 'flex';
      document.getElementById('pr-title').textContent = nearPortal.title;
      document.getElementById('pr-obj').textContent = nearPortal.objective;
    } else { prEl.style.display = 'none'; }
  };

  updateHeader();
  cleanupScene = () => { renderer.domElement.onclick = null; renderer.domElement.onmousedown = null; };
}

function launchGame(portal){
  if (cleanupScene) cleanupScene();
  currentMode = 'game';
  activePortal = portal;
  drawer.style.display = 'none';
  document.getElementById('prompt').style.display = 'none';
  document.getElementById('banner').style.display = 'none';
  setActBar([]);

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#090E1A');
  scene.fog = new THREE.FogExp2('#090E1A', 0.015);
  camera = new THREE.PerspectiveCamera(56, innerWidth/innerHeight, 0.2, 220);

  scene.add(new THREE.HemisphereLight(0xc2d8ff, 0x101522, 0.92));
  const sun = new THREE.DirectionalLight(0xfff4de, 2.2);
  sun.position.set(18, 30, 16); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24.5, 0.8, 56),
    new THREE.MeshStandardMaterial({ color: 0x131a29, metalness: 0.35, roughness: 0.55 })
  );
  floor.position.y = -0.4; floor.receiveShadow = true; scene.add(floor);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(23.8, 0.2, 10, 64),
    new THREE.MeshStandardMaterial({ color: portal.accentHex, emissive: portal.accentHex, emissiveIntensity: 0.7 })
  );
  rim.rotation.x = Math.PI/2; rim.position.y = 0.05; scene.add(rim);

  const boardSign = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 2.6),
    new THREE.MeshBasicMaterial({ map: makeSignTex(portal.shortTitle, portal.category, '#0c1220', portal.accentHex) })
  );
  boardSign.position.set(0, 6.2, -13); scene.add(boardSign);

  let state = 'playing', score = 0;
  function finishMatch(won, msg){
    if (state !== 'playing') return;
    state = won ? 'won' : 'dead';
    setActBar([]);
    if (won) {
      const gained = portal.rewardPoints + Math.round(score * 0.25);
      STATE.points += gained;
      STATE.completed.add(portal.id);
      persist(); renderDrawer();
      document.getElementById('bn-title').textContent = '¡PORTAL 3D SUPERADO!';
      document.getElementById('bn-sub').textContent = (msg || portal.title) + ' · +' + gained + ' PTS (' + STATE.points + ' totales)';
    } else {
      document.getElementById('bn-title').textContent = 'RETO FALLIDO';
      document.getElementById('bn-sub').textContent = msg || 'Vuelve a intentarlo en este escenario 3D.';
    }
    document.getElementById('banner').style.display = 'flex';
  }

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const clickables = [];
  let onClickMesh = () => {};
  let stepGame = () => {};
  let camYaw = 0, camDist = 13.5, camY = 6.5, camTarget = new THREE.Vector3(0, 1.3, 0);

  renderer.domElement.onclick = (e) => {
    if (dragDist >= 7 || state !== 'playing') return;
    ptr.x = (e.clientX/innerWidth)*2 - 1; ptr.y = -(e.clientY/innerHeight)*2 + 1;
    ray.setFromCamera(ptr, camera);
    const hits = ray.intersectObjects(clickables, false);
    if (hits.length) onClickMesh(hits[0].object);
  };

  const gid = portal.gameId;

  if (gid === 1 || gid === 2 || gid === 5) {
    const hero = buildAvatarMesh(DATA.party); scene.add(hero);
    const P = { x:0, z:9, vx:0, vz:0, y:0, vy:0, yaw:0 };
    const hunter = buildAvatarMesh(DATA.bots[0]); hunter.position.set(0,0,-9); scene.add(hunter);
    const targets = [];
    const total = gid === 1 ? 3 : gid === 5 ? 5 : 4;
    for (let i=0;i<total;i++){
      const a = (i/total)*Math.PI*2, r = gid === 2 ? 12 : 9.5;
      const m = new THREE.Mesh(
        gid === 1 ? new THREE.BoxGeometry(1.4,1.8,1.4) : new THREE.OctahedronGeometry(0.65,0),
        new THREE.MeshStandardMaterial({ color: gid===2 ? 0x38bdf8 : 0xfacc15, emissive: gid===2 ? 0x0284c7 : 0x854d0e, wireframe: gid===1 })
      );
      m.position.set(Math.cos(a)*r, 1.0, Math.sin(a)*r); scene.add(m);
      targets.push({ m, x:m.position.x, z:m.position.z, ok:false });
    }
    let canObj = null, canPos = new THREE.Vector3(0,0.45,0), canVel = new THREE.Vector3();
    if (gid === 1) {
      canObj = new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.45,0.9,16), new THREE.MeshStandardMaterial({ color: 0xef4444, metalness:0.8, roughness:0.2 }));
      canObj.position.copy(canPos); scene.add(canObj);
    }
    let timeSurvive = gid === 2 ? 18 : 0;
    setActBar([{ label: gid===1?'Patear Bote [Espacio]':gid===2?'Agacharse / Esconder [E]':'Salto Turbo [Espacio]', primary:true, onClick:()=>{
      if (gid === 1 && Math.hypot(P.x-canPos.x, P.z-canPos.z)<3.6) {
        canVel.set(-Math.sin(P.yaw)*14, 6, -Math.cos(P.yaw)*14); score += 100;
      } else if (P.y <= 0.02) { P.vy = 9.5; }
    }}]);
    stepGame = (dt, elapsed) => {
      const fwd = (keys.KeyW||keys.ArrowUp?1:0) - (keys.KeyS||keys.ArrowDown?1:0);
      const str = (keys.KeyD||keys.ArrowRight?1:0) - (keys.KeyA||keys.ArrowLeft?1:0);
      const spd = (keys.ShiftLeft ? 11.5 : 8.2) * dt;
      let mx = -Math.sin(camYaw)*fwd + Math.cos(camYaw)*str, mz = -Math.cos(camYaw)*fwd - Math.sin(camYaw)*str;
      const mg = Math.hypot(mx, mz);
      if (mg > 0.05) { P.x += mx/mg*spd; P.z += mz/mg*spd; P.yaw = Math.atan2(-mx,-mz); }
      const r = Math.hypot(P.x, P.z); if (r > 21) { P.x = P.x/r*21; P.z = P.z/r*21; }
      if (keys.Space && P.y <= 0.02) P.vy = 9.5;
      P.vy -= 24*dt; P.y = Math.max(0, P.y + P.vy*dt); if (P.y === 0) P.vy = 0;
      hero.position.set(P.x, P.y, P.z); hero.rotation.y = P.yaw;
      camTarget.set(P.x, P.y+1.2, P.z);
      if (canObj) {
        canPos.addScaledVector(canVel, dt); canVel.multiplyScalar(0.95);
        canPos.y = Math.max(0.45, canPos.y); canObj.position.copy(canPos);
        if (keys.Space && Math.hypot(P.x-canPos.x, P.z-canPos.z)<3.2) canVel.set(-Math.sin(P.yaw)*14, 0, -Math.cos(P.yaw)*14);
      }
      const hx = hunter.position.x, hz = hunter.position.z;
      const dx = P.x - hx, dz = P.z - hz, dist = Math.hypot(dx, dz);
      const hSpd = gid === 2 ? 3.4 : 4.2;
      if (dist > 0.4) { hunter.position.x += dx/dist*hSpd*dt; hunter.position.z += dz/dist*hSpd*dt; hunter.rotation.y = Math.atan2(-dx,-dz); }
      if (dist < 1.35 && P.y < 1.1) finishMatch(false, 'Te han atrapado en la arena 3D');
      targets.forEach(t => {
        if (!t.ok) {
          t.m.rotation.y += dt*1.8;
          if (Math.hypot(P.x-t.x, P.z-t.z) < 2.2) {
            t.ok = true; t.m.visible = false; score += 120;
            if (gid !== 2 && targets.every(x => x.ok)) finishMatch(true);
          }
        }
      });
      if (gid === 2) {
        timeSurvive -= dt;
        if (timeSurvive <= 0) finishMatch(true, 'Has sobrevivido al Buscador 3D');
        updateHeader(portal.shortTitle + ' · Tiempo: ' + Math.ceil(timeSurvive) + 's · Puntos: ' + score);
      } else {
        updateHeader(portal.shortTitle + ' · Objetivos: ' + targets.filter(x=>x.ok).length + '/' + total + ' · Puntos: ' + score);
      }
    };
  } else if (gid === 6 || gid === 20) {
    const hero = buildAvatarMesh(DATA.party); scene.add(hero);
    const count = gid === 6 ? 10 : 12;
    const pads = [];
    for (let i=0;i<count;i++){
      const px = gid===6 ? (i%3===1?-1.4:i%3===2?1.4:0) : Math.sin(i*0.9)*4.2;
      const pz = 12 - i*2.6;
      const py = gid===6 ? 0.25 : 0.4 + i*0.42;
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.3,0.4,2.0), new THREE.MeshStandardMaterial({ color: i===0?0x22c55e:0x1e293b, emissive: i===0?0x15803d:0x000000 }));
      m.position.set(px, py-0.2, pz); scene.add(m);
      pads.push({ m, x:px, y:py, z:pz, ok:i===0 });
    }
    const P = { x:pads[0].x, y:pads[0].y, z:pads[0].z, vy:0, yaw:0, nextIdx:1 };
    camDist = 11.5; camY = 6.0;
    stepGame = (dt) => {
      const fwd = (keys.KeyW||keys.ArrowUp?1:0) - (keys.KeyS||keys.ArrowDown?1:0);
      const str = (keys.KeyD||keys.ArrowRight?1:0) - (keys.KeyA||keys.ArrowLeft?1:0);
      P.x += (-Math.sin(camYaw)*fwd + Math.cos(camYaw)*str)*7.5*dt;
      P.z += (-Math.cos(camYaw)*fwd - Math.sin(camYaw)*str)*7.5*dt;
      if (keys.Space && P.vy === 0) P.vy = 10.5;
      P.vy -= 26*dt; P.y += P.vy*dt;
      let floorH = -4;
      for (let i=0;i<pads.length;i++){
        const pl = pads[i];
        if (Math.abs(P.x-pl.x)<1.35 && Math.abs(P.z-pl.z)<1.2 && P.y >= pl.y-0.5) {
          floorH = Math.max(floorH, pl.y);
          if (!pl.ok && i === P.nextIdx) {
            pl.ok = true; pl.m.material.color.setHex(0xfacc15); score += 90; P.nextIdx++;
            if (P.nextIdx >= pads.length) finishMatch(true, '¡Recorrido 3D completado!');
          }
        }
      }
      if (P.y <= floorH) { P.y = floorH; P.vy = 0; }
      if (P.y < -3) { P.x = pads[Math.max(0,P.nextIdx-1)].x; P.y = pads[Math.max(0,P.nextIdx-1)].y+0.5; P.z = pads[Math.max(0,P.nextIdx-1)].z; P.vy = 0; }
      hero.position.set(P.x, P.y, P.z);
      camTarget.set(P.x, P.y+1.1, P.z);
      updateHeader(portal.shortTitle + ' · Losa ' + P.nextIdx + '/' + pads.length);
    };
  } else if (gid === 7) {
    const cells = Array(9).fill(0);
    const meshes = [];
    for (let i=0;i<9;i++){
      const gx = (i%3-1)*2.5, gz = (Math.floor(i/3)-1)*2.5;
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.0,0.45,2.0), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      m.position.set(gx, 0.35, gz); m.userData.idx = i; scene.add(m);
      clickables.push(m); meshes.push(m);
    }
    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const checkWin = (p) => wins.some(w => w.every(i => cells[i] === p));
    const spawnMark = (idx, p) => {
      const m = meshes[idx];
      const tok = new THREE.Mesh(
        p===1 ? new THREE.TorusGeometry(0.55,0.16,10,24) : new THREE.OctahedronGeometry(0.6,0),
        new THREE.MeshStandardMaterial({ color: p===1?0xfacc15:0x38bdf8, emissive: p===1?0x854d0e:0x0284c7 })
      );
      tok.position.set(m.position.x, 1.15, m.position.z);
      if (p===1) tok.rotation.x = Math.PI/2;
      scene.add(tok);
    };
    onClickMesh = (obj) => {
      const i = obj.userData.idx;
      if (cells[i] !== 0) return;
      cells[i] = 1; spawnMark(i, 1); score += 60;
      if (checkWin(1)) { finishMatch(true, '¡Tres en Raya 3D ganado!'); return; }
      const empty = cells.map((v,k)=>v===0?k:-1).filter(k=>k>=0);
      if (!empty.length) { finishMatch(true, 'Empate técnico en el tablero 3D'); return; }
      const ai = empty[Math.floor(Math.random()*empty.length)];
      cells[ai] = 2; spawnMark(ai, 2);
      if (checkWin(2)) finishMatch(false, 'La IA completó 3 en raya');
    };
    updateHeader('TRES EN RAYA 3D · Haz clic en un cubo del tablero');
  } else if (gid === 8) {
    const pairs = [0,0,1,1,2,2,3,3,4,4,5,5].sort(()=>Math.random()-0.5);
    const cols = [0xf43f5e, 0xfacc15, 0x22c55e, 0x38bdf8, 0xa855f7, 0xf97316];
    const cards = []; let open = []; let matched = 0;
    for (let i=0;i<12;i++){
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.7,0.35,2.2), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      m.position.set((i%4-1.5)*2.4, 0.4, (Math.floor(i/4)-1)*2.9);
      m.userData.cid = i; scene.add(m); clickables.push(m);
      cards.push({ m, pair: pairs[i], done:false });
    }
    onClickMesh = (obj) => {
      const c = cards[obj.userData.cid];
      if (!c || c.done || open.includes(c) || open.length >= 2) return;
      c.m.material.color.setHex(cols[c.pair]); c.m.position.y = 0.85; open.push(c);
      if (open.length === 2) {
        const [a,b] = open;
        if (a.pair === b.pair) {
          a.done = b.done = true; matched++; score += 100; open = [];
          if (matched === 6) finishMatch(true, '¡6 parejas 3D encontradas!');
        } else {
          setTimeout(() => {
            if (state === 'playing') { a.m.material.color.setHex(0x1e293b); b.m.material.color.setHex(0x1e293b); a.m.position.y = 0.4; b.m.position.y = 0.4; open = []; }
          }, 650);
        }
      }
    };
    updateHeader('MEMORIA 3D · Encuentra las 6 parejas');
  } else if (gid === 9) {
    const pCols = [0xef4444, 0x3b82f6, 0x22c55e, 0xeab308];
    const pylons = [];
    for (let i=0;i<4;i++){
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9,1.1,2.6,16), new THREE.MeshStandardMaterial({ color: pCols[i], emissive: 0x000000 }));
      m.position.set((i-1.5)*3.2, 1.3, 0); m.userData.pid = i; scene.add(m); clickables.push(m); pylons.push(m);
    }
    let seq = [Math.floor(Math.random()*4), Math.floor(Math.random()*4)], uIdx = 0, locked = true, round = 1;
    const flashPylon = (idx) => {
      pylons[idx].material.emissive.setHex(pCols[idx]);
      setTimeout(() => { if (pylons[idx]) pylons[idx].material.emissive.setHex(0x000000); }, 360);
    };
    const playSeq = () => {
      locked = true; uIdx = 0;
      seq.forEach((s, k) => setTimeout(() => { flashPylon(s); if (k === seq.length-1) setTimeout(()=>{ locked = false; }, 380); }, k*560 + 300));
    };
    playSeq();
    onClickMesh = (obj) => {
      if (locked) return;
      const id = obj.userData.pid; flashPylon(id);
      if (id === seq[uIdx]) {
        uIdx++; score += 45;
        if (uIdx >= seq.length) {
          round++;
          if (round > 4) finishMatch(true, '¡Secuencias Simón Dice 3D superadas!');
          else { seq.push(Math.floor(Math.random()*4)); playSeq(); }
        }
      } else { finishMatch(false, 'Secuencia equivocada en Simón Dice 3D'); }
    };
    updateHeader('SIMÓN DICE 3D · Observa y repite los pilones');
  } else if (gid === 10) {
    const opts = [
      { id:'Piedra', geo: new THREE.DodecahedronGeometry(1.0), col:0x94a3b8 },
      { id:'Papel', geo: new THREE.BoxGeometry(1.7,0.22,2.1), col:0x38bdf8 },
      { id:'Tijera', geo: new THREE.ConeGeometry(0.85,2.0,6), col:0xf43f5e },
    ];
    let wins = 0;
    opts.forEach((o,i) => {
      const m = new THREE.Mesh(o.geo, new THREE.MeshStandardMaterial({ color: o.col }));
      m.position.set((i-1)*3.6, 1.5, 2.5); m.userData.pick = o.id; scene.add(m); clickables.push(m);
    });
    const pickChoice = (p) => {
      const cpu = opts[Math.floor(Math.random()*3)].id;
      const win = (p==='Piedra'&&cpu==='Tijera')||(p==='Papel'&&cpu==='Piedra')||(p==='Tijera'&&cpu==='Papel');
      if (win) { wins++; score += 120; }
      updateHeader('Tú: ' + p + ' vs IA: ' + cpu + ' · Victorias: ' + wins + '/2');
      if (wins >= 2) finishMatch(true, '¡Victoria en el coliseo 3D!');
    };
    onClickMesh = (obj) => pickChoice(obj.userData.pick);
    setActBar(opts.map(o => ({ label: o.id, primary:true, onClick:()=>pickChoice(o.id) })));
    updateHeader('PIEDRA PAPEL TIJERA 3D · Elige 2 victorias');
  } else if (gid === 11 || gid === 12) {
    const words = ['FORJA','GALAXIA','PORTAL','VECTOR'];
    const target = words[Math.floor(Math.random()*words.length)];
    const guessed = new Set(); let errs = 0;
    const cubes = [];
    for (let i=0;i<target.length;i++){
      const c = new THREE.Mesh(new THREE.BoxGeometry(1.5,1.5,1.5), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      c.position.set((i-(target.length-1)/2)*2.1, 1.6, 0); scene.add(c); cubes.push(c);
    }
    const letters = [...new Set([...target.split(''), 'A','E','O','R','L','S','T','N'])].slice(0,10);
    const refreshBar = () => {
      const shown = target.split('').map(ch => guessed.has(ch) ? ch : '_').join(' ');
      updateHeader(portal.shortTitle + ' · ' + shown + ' · Fallos: ' + errs + '/5');
      setActBar(letters.map(L => ({
        label: L, disabled: guessed.has(L), primary: true,
        onClick: () => {
          guessed.add(L);
          if (target.includes(L)) {
            score += 75;
            target.split('').forEach((c, idx) => { if (c === L) cubes[idx].material.color.setHex(0x22c55e); });
            if (target.split('').every(c => guessed.has(c))) finishMatch(true, 'Palabra descifrada: ' + target);
          } else { errs++; if (errs >= 5) finishMatch(false, 'Demasiados fallos (' + target + ')'); }
          refreshBar();
        }
      })));
    };
    refreshBar();
  } else if (gid === 13 || gid === 14 || gid === 15) {
    const hero = buildAvatarMesh(DATA.party); hero.position.set(-2.5,0,10); scene.add(hero);
    const rival = buildAvatarMesh(DATA.bots[1]); rival.position.set(2.5,0,10); scene.add(rival);
    const goalRing = new THREE.Mesh(new THREE.TorusGeometry(2.8,0.22,10,32), new THREE.MeshStandardMaterial({ color:0x22c55e, emissive:0x15803d }));
    goalRing.position.set(0, 2.2, -16); scene.add(goalRing);
    let pz = 10, rz = 10, hop = 0;
    const boost = () => { if (state==='playing') { pz -= 2.2; hop = 0.85; score += 35; } };
    setActBar([{ label: gid===13?'Saltar en Saco [Espacio]':gid===14?'Correr al Pañuelo [Espacio]':'Sentarse en Silla [Espacio]', primary:true, onClick:boost }]);
    stepGame = (dt) => {
      if (keys.Space) { keys.Space = false; boost(); }
      rz -= 3.3 * dt;
      hop = Math.max(0, hop - dt*2.5);
      hero.position.set(-2.5, hop, pz);
      rival.position.set(2.5, Math.abs(Math.sin(performance.now()*0.008))*0.5, rz);
      camTarget.set(0, 1.2, pz);
      if (pz <= -15) finishMatch(true, '¡Cruzaste la meta 3D primero!');
      else if (rz <= -15) finishMatch(false, 'El rival llegó antes a la meta');
      updateHeader(portal.shortTitle + ' · Pulsa Espacio rápido para avanzar');
    };
  } else if (gid === 19 || gid === 22 || gid === 3 || gid === 16 || gid === 18) {
    const stageProp = new THREE.Mesh(
      new THREE.TorusKnotGeometry(1.5, 0.42, 64, 12),
      new THREE.MeshStandardMaterial({ color: portal.accentHex, emissive: portal.accentHex, emissiveIntensity: 0.45, metalness:0.6, roughness:0.25 })
    );
    stageProp.position.set(0, 2.3, 0); scene.add(stageProp);
    const rounds = gid === 19 ? [
      { q: '¿Qué ciudad alberga la Torre Eiffel?', opts:['París','Roma','Berlín'], ok:0 },
      { q: '¿Planeta más cercano al Sol?', opts:['Marte','Mercurio','Venus'], ok:1 }
    ] : gid === 22 ? [
      { q: 'Escultura 3D en el centro: ¿Qué forma gira?', opts:['Nudo Toroidal','Pirámide','Cubo'], ok:0 },
      { q: 'Color principal de este portal 3D:', opts:['Neón Portal','Gris Mate','Negro'], ok:0 }
    ] : [
      { q: portal.shortTitle + ': Elige la jugada maestra 3D', opts:['Opción Épica ★','Descartar','Esperar'], ok:0 },
      { q: 'Última ronda del espectáculo 3D:', opts:['¡Asegurar Victoria!','Pasar turno'], ok:0 }
    ];
    let rIdx = 0;
    const renderRound = () => {
      const cur = rounds[rIdx];
      updateHeader(portal.shortTitle + ' · ' + cur.q);
      setActBar(cur.opts.map((label, idx) => ({
        label, primary: idx===0,
        onClick: () => {
          if (idx === cur.ok) {
            score += 150; rIdx++;
            if (rIdx >= rounds.length) finishMatch(true, '¡Desafío completado en el escenario 3D!');
            else renderRound();
          } else { finishMatch(false, 'Respuesta incorrecta'); }
        }
      })));
    };
    renderRound();
    stepGame = (dt) => { stageProp.rotation.y += dt*1.4; stageProp.rotation.x += dt*0.7; };
  } else {
    // 4 Hombre Lobo, 17 Quién es Quién, 21 Vota al Impostor: Sospechosos 3D en círculo
    const suspectIdx = Math.floor(Math.random()*4);
    const suspects = [];
    for (let i=0;i<4;i++){
      const b = DATA.bots[i % DATA.bots.length];
      const av = buildAvatarMesh(b);
      av.position.set((i-1.5)*3.4, 0, 0);
      av.traverse(o => { if (o.isMesh) { o.userData.susIdx = i; clickables.push(o); } });
      scene.add(av);
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6,0.75),
        new THREE.MeshBasicMaterial({ map: makeSignTex(b.name.split(' ')[0], i===suspectIdx?'Señal sospechosa':'Coartada limpia', '#111827', i===suspectIdx?'#f43f5e':'#38bdf8') })
      );
      badge.position.set((i-1.5)*3.4, 2.75, 0); scene.add(badge);
      suspects.push(av);
    }
    const accuse = (idx) => {
      if (idx === suspectIdx) { score += 260; finishMatch(true, '¡Descubriste al objetivo correcto!'); }
      else { finishMatch(false, 'Acusaste a un inocente de la tripulación'); }
    };
    onClickMesh = (obj) => { if (typeof obj.userData.susIdx === 'number') accuse(obj.userData.susIdx); };
    setActBar(suspects.map((_, i) => ({ label: 'Elegir #' + (i+1), primary:true, onClick:()=>accuse(i) })));
    updateHeader(portal.shortTitle + ' · Inspecciona y haz clic en el sospechoso correcto');
    stepGame = (dt, elapsed) => {
      suspects.forEach((s, i) => { s.rotation.y = Math.sin(elapsed*1.6 + i)*0.45; });
    };
  }

  updateFrame = (dt, elapsed) => {
    if (state === 'playing') stepGame(dt, elapsed);
    if (drag) { camYaw -= lx_delta*0.0055; camY = Math.max(2.5, Math.min(13, camY + ly_delta*0.03)); lx_delta = 0; ly_delta = 0; }
    camera.position.set(camTarget.x + Math.sin(camYaw)*camDist, camY, camTarget.z + Math.cos(camYaw)*camDist);
    camera.lookAt(camTarget);
  };

  cleanupScene = () => { renderer.domElement.onclick = null; renderer.domElement.onmousedown = null; setActBar([]); };
}

addEventListener('keydown', e => {
  keys[e.code] = true;
  if ((e.code==='KeyE'||e.code==='Enter') && currentMode==='lobby' && nearPortal) launchGame(nearPortal);
});
addEventListener('keyup', e => keys[e.code] = false);
renderer.domElement.addEventListener('pointerdown', e => { drag=true; dragDist=0; lx=e.clientX; ly=e.clientY; });
addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - lx, dy = e.clientY - ly;
  dragDist += Math.hypot(dx, dy);
  lx_delta += dx; ly_delta += dy;
  lx = e.clientX; ly = e.clientY;
});
addEventListener('pointerup', () => drag = false);
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  if (camera) { camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); }
});

enterLobby();
let lastT = performance.now(), elapT = 0;
function animate(now){
  const dt = Math.min(0.05, (now - lastT)/1000); lastT = now; elapT += dt;
  updateFrame(dt, elapT);
  if (scene && camera) renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
</script>
</body>
</html>`;
}


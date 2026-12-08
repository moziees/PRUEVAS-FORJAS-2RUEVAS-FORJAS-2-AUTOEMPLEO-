import { useEffect, useRef, useState, type ChangeEvent } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "three/examples/jsm/controls/TransformControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { OBJExporter } from "three/examples/jsm/exporters/OBJExporter.js";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import {
  Box,
  Camera,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  Download,
  Film,
  Gamepad2,
  Globe,
  Layers,
  Maximize2,
  Move,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Shuffle,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Volume2,
  VolumeX,
  Wrench,
} from "lucide-react";
import { GAME3D_GENRE_CATALOG } from "../data/catalogs";
import {
  MUSIC_LOOP_LIBRARY,
  NARRA_ASSET_LIBRARY,
  PREFAB_3D_LIBRARY,
  SFX_LIBRARY,
  type Prefab3DCategory,
} from "../data/forgeLibraries";
import { defaultGame3D, defaultGameLifecycle, defaultScene3D, uid } from "../data/presets";
import { AI_PROVIDER_META, runForgeAi } from "../engine/aiRouter";
import { gameAudio } from "../engine/gameAudio";
import { GameLifecyclePanel } from "./GameLifecyclePanel";
import {
  GameShellOverlay,
  serializeLifecycleMediaForHtml,
  type GameShellPhase,
} from "./GameShellOverlay";
import { downloadBlob, slugifyName } from "../engine/exporters";
import {
  GAME3D_BIOMES,
  Game3DRuntime,
  buildStandaloneGame3DHtml,
  type Game3DHudSnapshot,
} from "../engine/game3dEngine";
import {
  PARAMETRIC_SHAPES,
  buildParametricGeometry,
  buildStandalone3DHtml,
} from "../engine/parametric3d";
import {
  PROCEDURAL_TEXTURE_OPTIONS,
  createThreeProceduralTexture,
  textureCanvasToFile,
} from "../engine/proceduralTextures";
import {
  SOCIAL_FORMATS,
  type AiStudioSettings,
  type Game3DBiome,
  type Game3DMode,
  type Game3DQuality,
  type Game3DSpec,
  type Game3DTerrainType,
  type Game3DTrackShape,
  type Game3DWeapon,
  type GameCutsceneSlot,
  type GameCutsceneTrigger,
  type GameMusicPreset,
  type MediaAsset,
  type ProceduralTextureKind,
  type PubliForgeProject,
  type Scene3DLightingMood,
  type Scene3DMotionId,
  type Scene3DObjectSpec,
  type Scene3DPresetId,
  type Scene3DSettings,
  type Scene3DShapeKind,
  type SocialFormatId,
} from "../types/studio";

interface Studio3DProps {
  project: PubliForgeProject;
  aiSettings: AiStudioSettings;
  onOpenAiModal: () => void;
  mediaMap?: Map<string, MediaAsset>;
  initialTab?: "modeler" | "game3d" | "roundtable";
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  onRegisterMedia: (
    file: File,
    kind: "image" | "audio" | "video" | "model3d"
  ) => Promise<MediaAsset>;
  onSendCaptureToGraphic: (asset: MediaAsset) => void;
  onSendCaptureToWebtoon: (asset: MediaAsset) => void;
  onSendClipToVideo: (asset: MediaAsset) => void;
}

const PRESET_LABELS: { id: Scene3DPresetId; label: string }[] = [
  { id: "podium", label: "Podio Producto · Oro/Obsidiana" },
  { id: "monolith", label: "Monolito Arquitectónico" },
  { id: "atelier", label: "Cristal & Luz Studio" },
  { id: "kinetic", label: "Escultura Cinética Tech" },
];

const LIGHTING_LABELS: { id: Scene3DLightingMood; label: string }[] = [
  { id: "warm-brass", label: "Latón Cálido" },
  { id: "studio", label: "Estudio Neutro" },
  { id: "noir-rim", label: "Noir Contraluz" },
  { id: "daylight", label: "Luz Día Suave" },
];

const MOTION_LABELS: { id: Scene3DMotionId; label: string }[] = [
  { id: "orbit", label: "Órbita 360°" },
  { id: "travelling", label: "Travelling frontal" },
  { id: "sweep", label: "Barrido lateral" },
  { id: "crane", label: "Grúa ascendente" },
  { id: "manual", label: "Cámara libre (Orbit)" },
];

type Game3DCategory = "Todos" | "Acción" | "RPG/Aventura" | "Vehículos" | "Deportes" | "Estrategia" | "Party/Sim";

const GAME3D_CATEGORIES: Game3DCategory[] = [
  "Todos",
  "Acción",
  "RPG/Aventura",
  "Vehículos",
  "Deportes",
  "Estrategia",
  "Party/Sim",
];

const GAME_MODES: { id: Game3DMode; label: string; hint: string; cat: Exclude<Game3DCategory, "Todos"> }[] = [
  { id: "plataformas", label: "Plataformas 3D", hint: "Salto, doble salto, monedas, enemigos y portal", cat: "Acción" },
  { id: "fps", label: "FPS / Shooter 3D", hint: "Primera persona, armas 1-4, impacto y explosiones", cat: "Acción" },
  { id: "arena", label: "Arena / Oleadas", hint: "Supervivencia táctica con oleadas progresivas", cat: "Acción" },
  { id: "fisica", label: "Física / Demolición", hint: "Catapulta parabólica y colapso de torres voxel", cat: "Acción" },
  { id: "carrera", label: "Carrera / Circuito 3D", hint: "5 trazados (rectas drag, GP técnico, óvalo, 8, rally)", cat: "Vehículos" },
  { id: "exploracion", label: "Exploración Abierta 3D", hint: "Reliquias dispersas, brújula HUD y balizas", cat: "RPG/Aventura" },
  { id: "defensa", label: "Defensa de Núcleo 3D", hint: "Protege el reactor y despliega torretas [E]", cat: "Estrategia" },
  { id: "sigilo", label: "Sigilo Táctico 3D", hint: "Conos de visión, alerta y hackeo terminales [E]", cat: "RPG/Aventura" },
  { id: "supervivencia", label: "Supervivencia Horda", hint: "Emboscadas crecientes y resistencia en terreno hostil", cat: "Acción" },
  { id: "horror", label: "Terror / Linterna 3D", hint: "Niebla densa, linterna y 5 sellos malditos", cat: "RPG/Aventura" },
  { id: "parkour", label: "Parkour Aéreo 3D", hint: "Ascenso por plataformas flotantes hasta la cima", cat: "Deportes" },
  { id: "jefe", label: "Duelo contra Jefe 3D", hint: "Batalla directa frente al Coloso Titán acorazado", cat: "Acción" },
  { id: "rpg", label: "RPG / Aventura 3D", hint: "NPCs interactivos [E], XP, niveles y portal final", cat: "RPG/Aventura" },
  { id: "lucha", label: "Lucha / Combate 3D", hint: "Dojo cerrado, golpes cuerpo a cuerpo y combos [F/Click]", cat: "Acción" },
  { id: "vuelo", label: "Vuelo / Simulador Aéreo", hint: "Aros celestes 3D, drones y control de altitud", cat: "Vehículos" },
  { id: "deportes", label: "Deportes / Fútbol 3D", hint: "Estadio 3D, balón físico, IA rival y 3 goles", cat: "Deportes" },
  { id: "puzle", label: "Puzle / Ingenio 3D", hint: "Empuja cubos de energía sobre placas activadoras", cat: "Party/Sim" },
  { id: "estrategia", label: "Estrategia / Conquista 3D", hint: "Captura 3 bases estratégicas y despliega torretas [E]", cat: "Estrategia" },
  { id: "ritmo", label: "Ritmo / Música 3D", hint: "4 carriles sincronizados: teclas 1-4 o A/S/D/F", cat: "Party/Sim" },
  { id: "metroidvania", label: "Metroidvania / Citadel", hint: "Explora el ala este, obtén la Llave Maestra y abre el sello", cat: "RPG/Aventura" },
  { id: "construccion", label: "Construcción / Sandbox 3D", hint: "Mina y coloca bloques [E] para escalar hasta las balizas", cat: "Party/Sim" },
  { id: "roguelike", label: "Roguelike 3D / Mazmorra", hint: "Salas de piedra con cofres [E], botín y portal final", cat: "RPG/Aventura" },
  { id: "battle-royale", label: "Battle Royale 3D", hint: "Último superviviente dentro de la tormenta que se cierra", cat: "Acción" },
  { id: "moba", label: "MOBA 3D / 3 Carriles", hint: "Defiende tu Nexo, despliega torretas [E] y destruye el rival", cat: "Estrategia" },
  { id: "hack-slash", label: "Hack & Slash 3D", hint: "Combate cuerpo a cuerpo frenético, combos [Click/F] y hordas", cat: "Acción" },
  { id: "shootemup", label: "Shoot 'em Up 3D", hint: "Nave estelar espacial contra oleadas de cazas enemigos", cat: "Vehículos" },
  { id: "runner", label: "Endless Runner 3D", hint: "Carrera automática en 3 carriles [A/D + Espacio] hasta la meta", cat: "Deportes" },
  { id: "simulacion", label: "Simulación / Granja 3D", hint: "Siembra, riega y cosecha [E] parcelas agrícolas en tu granja", cat: "Party/Sim" },
  { id: "aventura-grafica", label: "Aventura Gráfica 3D", hint: "Investiga pistas [E], habla con sospechosos y resuelve el caso", cat: "RPG/Aventura" },
  { id: "arcade", label: "Arcade 3D / Laberinto", hint: "Recoge esferas, activa poder cazafantasmas y supera el laberinto", cat: "Party/Sim" },
  { id: "tactico", label: "Táctico 3D / Escuadrón", hint: "Tablero cuadriculado con cobertura, aliados [E] y asalto táctico", cat: "Estrategia" },
  { id: "tanques", label: "Tanques 3D / Blindados", hint: "Carro de combate blindado, cañón pesado y blindados enemigos", cat: "Vehículos" },
  { id: "mecha", label: "Mecha 3D / Exoesqueleto", hint: "Pilotea un titán bípedo con armas de plasma y jet-jump", cat: "Vehículos" },
  { id: "naval", label: "Naval 3D / Acorazados", hint: "Navega un buque de guerra en océano abierto con andanadas", cat: "Vehículos" },
  { id: "skate", label: "Skate 3D / Skatepark", hint: "Rampas, raíles y saltos con trucos acrobáticos en cadena", cat: "Deportes" },
  { id: "golf", label: "Golf 3D / Albatros", hint: "Apunta [A/D] y golpea la bola [Click/Espacio] hacia la bandera", cat: "Deportes" },
  { id: "zombis", label: "Zombis 3D / Cuarentena", hint: "Resiste hordas nocturnas entre barricadas y recoge botiquines", cat: "Acción" },
  { id: "cocina", label: "Cocina Caótica 3D", hint: "Toma ingredientes [E], cocina en fogones y entrega pedidos", cat: "Party/Sim" },
  { id: "minijuegos", label: "Party 3D / Forjas Party", hint: "Barras giratorias de salto y colección veloz de aros", cat: "Party/Sim" },
  { id: "cartas", label: "Cartas 3D / Invocación", hint: "Maná táctico e invocación con teclas 1-3 contra el líder rival", cat: "Estrategia" },
  { id: "gestion", label: "Gestión 3D / Tycoon", hint: "Recoge oro, construye edificios generadores [E] y crece", cat: "Estrategia" },
  { id: "francotirador", label: "Francotirador 3D / Sniper", hint: "Zoom telescópico [Z / Click Der.] y blancos a distancia", cat: "Acción" },
  { id: "pesca", label: "Pesca 3D / Bahía", hint: "Muelle y costas para lanzar el anzuelo [E/Click] sobre bancos", cat: "Party/Sim" },
  { id: "tps", label: "TPS · Tercera Persona 3D", hint: "Cámara sobre el hombro, coberturas y tiroteo dinámico", cat: "Acción" },
  { id: "looter-shooter", label: "Looter Shooter 3D", hint: "Botín de armas por rareza (Común a Legendaria) y fuego", cat: "Acción" },
  { id: "roguelike-looter", label: "Roguelike Looter Shooter", hint: "Salas aleatorias con mejoras de arsenal y combate intenso", cat: "Acción" },
  { id: "accion-aventura", label: "Acción y Aventura 3D", hint: "Templo vivo, NPCs [E], interruptores y combate", cat: "RPG/Aventura" },
  { id: "mmorpg", label: "MMORPG · Mundo Conectado", hint: "Aventureros aliados, misiones [E], nivel y jefe mundial", cat: "RPG/Aventura" },
  { id: "survival-horror", label: "Survival Horror · Linterna", hint: "Batería limitada [F], pilas y criaturas en niebla", cat: "RPG/Aventura" },
  { id: "rts", label: "RTS · Tiempo Real 3D", hint: "Despliega escuadrones aliados [E/1-2] y toma sectores", cat: "Estrategia" },
  { id: "estrategia-4x", label: "Estrategia 4X · Imperio", hint: "Explora, expande, explota [E] y conquista hexágonos", cat: "Estrategia" },
  { id: "couch-coop", label: "Couch-Coop · 2 Jugadores", hint: "J1 (WASD + Click) y J2 (Flechas + Enter) juntos en pantalla", cat: "Acción" },
  { id: "snake3d", label: "Serpiente 3D · Voxel", hint: "Recoge orbes y haz crecer tu cola 3D sin chocar", cat: "Party/Sim" },
  { id: "pinball", label: "Pinball Neón 3D", hint: "Flippers [A/D] y lanzador [Espacio] con bumpers físicos", cat: "Party/Sim" },
  { id: "bowling", label: "Bolos 3D · Strike", hint: "Apunta [A/D] y lanza la bola [Espacio] sobre 10 bolos", cat: "Deportes" },
  { id: "drift", label: "Drift Nocturno 3D", hint: "Derrapes controlados [Shift/Espacio] y multiplicador", cat: "Vehículos" },
  { id: "boxeo", label: "Boxeo 3D · Ring", hint: "Esquiva y lanza golpes [Click/Espacio] en el cuadrilátero", cat: "Deportes" },
  { id: "tenis", label: "Tenis 3D · Pista", hint: "Devuelve pelotas [Click/Espacio] frente al rival de IA", cat: "Deportes" },
  { id: "paracaidas", label: "Paracaidismo 3D", hint: "Cruza anillos en caída libre y abre paracaídas [Espacio]", cat: "Deportes" },
  { id: "submarino", label: "Submarino 3D · Fosa", hint: "Inmersión [Espacio/C], sonar [E] y rescate submarino", cat: "Vehículos" },
  { id: "alpinismo", label: "Alpinismo 3D · Cumbre", hint: "Escala salientes nevadas con agarre [E] y saltos", cat: "Deportes" },
  { id: "tren", label: "Tren Expreso 3D", hint: "Acelera [W], frena [S], silbato [E] y para en estaciones", cat: "Vehículos" },
  { id: "caballos", label: "Hípica 3D · Derby", hint: "Galopa y salta vallas [Espacio] por el hipódromo", cat: "Deportes" },
  { id: "ajedrez3d", label: "Ajedrez Táctico 3D", hint: "Tablero 8×8, captura piezas [E/Click] y da jaque", cat: "Estrategia" },
];

const TRACK_SHAPES: { id: Game3DTrackShape; label: string }[] = [
  { id: "technical-gp", label: "GP Técnico (Rectas + Chicanes)" },
  { id: "straight-drag", label: "Recta Pura 1/4 Milla (Drag Strip)" },
  { id: "circuit-oval", label: "Óvalo de Alta Velocidad" },
  { id: "figure-eight", label: "Circuito en 8 (Cruce Central)" },
  { id: "rally-offroad", label: "Tramo Rally Mixto" },
];

const TERRAIN_TYPES: { id: Game3DTerrainType; label: string }[] = [
  { id: "hills", label: "Colinas suaves" },
  { id: "plains", label: "Planicie táctica" },
  { id: "craters", label: "Cráteres / Relieve" },
  { id: "island", label: "Isla central" },
  { id: "rough", label: "Montaña abrupta" },
];

const WEAPON_OPTIONS: { id: Game3DWeapon; label: string }[] = [
  { id: "bala", label: "1 · Rifle Balístico" },
  { id: "escopeta", label: "2 · Escopeta Táctica" },
  { id: "plasma", label: "3 · Pulso Plasma" },
  { id: "cohete", label: "4 · Lanzacohetes" },
];

const MUSIC_OPTIONS: { id: GameMusicPreset; label: string }[] = [
  { id: "none", label: "Sin música" },
  { id: "minimal", label: "Pulso Minimal" },
  { id: "electro", label: "Electro Industrial" },
  { id: "epic", label: "Tensión Épica" },
  { id: "ambient", label: "Atmósfera Orbital" },
  { id: "synthwave", label: "Synthwave / Outrun" },
  { id: "rock", label: "Rock Combate" },
  { id: "chiptune", label: "Chiptune 8-Bit" },
  { id: "lofi", label: "Lo-Fi Nocturno" },
  { id: "noir", label: "Noir / Misterio" },
];

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat) continue;
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        mat.dispose();
      }
    }
  });
  group.clear();
}

export function Studio3D({
  project,
  aiSettings,
  onOpenAiModal,
  mediaMap = new Map<string, MediaAsset>(),
  initialTab,
  onUpdateProject,
  onRegisterMedia,
  onSendCaptureToGraphic,
  onSendCaptureToWebtoon,
  onSendClipToVideo,
}: Studio3DProps) {
  const s3d: Scene3DSettings = project.scene3d ?? defaultScene3D();
  const gameSpec: Game3DSpec = s3d.gameSpec ?? defaultGame3D();
  const lifecycle =
    gameSpec.lifecycle ?? defaultGameLifecycle(gameSpec.title || "OPERACIÓN VÉRTICE 3D", s3d.accentColor);
  const workspaceTab = s3d.workspaceTab ?? initialTab ?? "game3d";

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const modelerHostRef = useRef<HTMLDivElement | null>(null);
  const gameHostRef = useRef<HTMLDivElement | null>(null);
  const gameHudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRuntimeRef = useRef<Game3DRuntime | null>(null);
  const prevHudStateRef = useRef<Game3DHudSnapshot["state"]>("playing");

  // Modeler refs
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const transformControlsRef = useRef<TransformControls | null>(null);
  const heroGroupRef = useRef<THREE.Group | null>(null);
  const customGroupRef = useRef<THREE.Group | null>(null);
  const customWrappersRef = useRef<Map<string, THREE.Group>>(new Map());
  const mixersRef = useRef<THREE.AnimationMixer[]>([]);
  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const lightsRef = useRef<{
    ambient: THREE.AmbientLight;
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
    rim: THREE.PointLight;
    floorMat: THREE.MeshStandardMaterial;
  } | null>(null);

  const isPlayingRef = useRef(true);
  const motionRef = useRef<Scene3DMotionId>(s3d.cameraMotion);
  const durationRef = useRef<number>(s3d.durationSec);
  const animProgressRef = useRef(0);
  const isSoftwareGlRef = useRef(false);
  const onUpdateProjectRef = useRef(onUpdateProject);
  onUpdateProjectRef.current = onUpdateProject;

  const [isPlaying, setIsPlaying] = useState(true);
  const [selectedObjId, setSelectedObjId] = useState<string | null>(null);
  const selectedObjIdRef = useRef<string | null>(null);
  selectedObjIdRef.current = selectedObjId;
  const [gizmoMode, setGizmoMode] = useState<"translate" | "rotate" | "scale">("translate");
  const [snapEnabled, setSnapEnabled] = useState(false);
  const snapEnabledRef = useRef(false);
  snapEnabledRef.current = snapEnabled;
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [genreCat, setGenreCat] = useState<Game3DCategory>("Todos");
  const [genreSearch, setGenreSearch] = useState("");
  const [prefabCat, setPrefabCat] = useState<"Todas" | Prefab3DCategory>("Todas");
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [gameLeftTab, setGameLeftTab] = useState<"world" | "lifecycle">("world");
  const [shellPhase, setShellPhase] = useState<GameShellPhase>(
    lifecycle.startMenu.enabled ? "menu" : "playing"
  );
  const [activeCutscene, setActiveCutscene] = useState<GameCutsceneSlot | null>(null);
  const [slotQueue, setSlotQueue] = useState<GameCutsceneSlot[]>([]);
  const [afterCutsceneTarget, setAfterCutsceneTarget] = useState<GameShellPhase>("playing");
  const [stageBounds, setStageBounds] = useState({ w: 640, h: 360 });
  const [hudSnap, setHudSnap] = useState<Game3DHudSnapshot>({
    hp: 100,
    maxHp: 100,
    score: 0,
    collected: 0,
    totalCollectibles: 0,
    enemiesAlive: 0,
    enemiesTotal: 0,
    wave: 1,
    stage: 1,
    totalStages: gameSpec.levelCount ?? 1,
    lap: 1,
    totalLaps: 3,
    checkpointIdx: 0,
    totalCheckpoints: 8,
    blocksDestroyed: 0,
    blocksPlaced: 0,
    blocksInventory: 14,
    speedKmh: 0,
    reactorHp: 250,
    reactorMaxHp: 250,
    turretsActive: 0,
    terminalsHacked: 0,
    terminalsTotal: 0,
    stealthAlert: 0,
    goalScorePlayer: 0,
    goalScoreAi: 0,
    puzzleSolved: 0,
    puzzleTotal: 0,
    basesCaptured: 0,
    basesTotal: 0,
    rhythmCombo: 0,
    rhythmHits: 0,
    rhythmTarget: 18,
    hasKey: false,
    xp: 0,
    level: 1,
    stormRadius: 48,
    nexusHp: 300,
    nexusMaxHp: 300,
    enemyNexusHp: 300,
    comboCount: 0,
    plotsHarvested: 0,
    plotsTotal: 6,
    cluesFound: 0,
    cluesTotal: 5,
    distanceMeters: 0,
    targetMeters: 220,
    powerOrbTimer: 0,
    hintText: "",
    weapon: gameSpec.weapon,
    state: "playing",
    fps: 60,
  });

  isPlayingRef.current = isPlaying;
  motionRef.current = s3d.cameraMotion;
  durationRef.current = s3d.durationSec;

  const patchScene3D = (
    patch: Partial<Scene3DSettings>,
    recordHistory = false
  ) => {
    onUpdateProject(
      (prev) => ({
        ...prev,
        scene3d: { ...(prev.scene3d ?? defaultScene3D()), ...patch },
      }),
      recordHistory
    );
  };

  const patchGameSpec = (
    patch: Partial<Game3DSpec>,
    recordHistory = false
  ) => {
    onUpdateProject(
      (prev) => {
        const cur = prev.scene3d ?? defaultScene3D();
        return {
          ...prev,
          scene3d: {
            ...cur,
            gameSpec: { ...(cur.gameSpec ?? defaultGame3D()), ...patch },
          },
        };
      },
      recordHistory
    );
  };

  const addPrefabAssembly3D = (prefabId: string) => {
    const entry = PREFAB_3D_LIBRARY.find((p) => p.id === prefabId);
    if (!entry) return;
    const offset = {
      x: (Math.random() - 0.5) * 6,
      y: 0,
      z: (Math.random() - 0.5) * 6,
    };
    const parts = entry.build(offset);
    onUpdateProject(
      (prev) => {
        const cur = prev.scene3d ?? defaultScene3D();
        const curGame = cur.gameSpec ?? defaultGame3D();
        return {
          ...prev,
          scene3d: {
            ...cur,
            customObjects: [...cur.customObjects, ...parts],
            gameSpec: {
              ...curGame,
              includeCustomObjects: true,
            },
          },
        };
      },
      true
    );
    if (parts[0]) setSelectedObjId(parts[0].id);
    setStatusMsg(`Prefab "${entry.name}" (${parts.length} piezas) añadido e integrado en el juego.`);
  };

  // Sync top-bar navigation initialTab ("modeler" vs "game3d")
  useEffect(() => {
    if (!initialTab) return;
    if (s3d.workspaceTab !== initialTab) {
      patchScene3D({ workspaceTab: initialTab }, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);

  const triggerCutscenes3D = (trigger: GameCutsceneTrigger, fallback: GameShellPhase): boolean => {
    const matches = lifecycle.slots.filter((sl) => sl.trigger === trigger);
    if (matches.length === 0) return false;
    setActiveCutscene(matches[0]);
    setSlotQueue(matches.slice(1));
    setAfterCutsceneTarget(fallback);
    setShellPhase("cutscene");
    return true;
  };

  // Compute exact social aspect box inside the viewport
  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const padX = 36;
      const padY = workspaceTab === "game3d" ? 84 : 48;
      const availW = Math.max(260, rect.width - padX);
      const availH = Math.max(220, rect.height - padY);
      const spec = SOCIAL_FORMATS[s3d.format] ?? SOCIAL_FORMATS.VIDEO_169;
      const targetRatio = spec.width / spec.height;
      let w = availW;
      let h = w / targetRatio;
      if (h > availH) {
        h = availH;
        w = h * targetRatio;
      }
      setStageBounds({ w: Math.round(w), h: Math.round(h) });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [s3d.format, workspaceTab]);

  // Mount & manage Real-Time 3D Game Engine when workspaceTab === "game3d"
  const partyAvatar = project.forjasParty;
  const gameRebuildKey = JSON.stringify({
    mode: gameSpec.mode,
    biome: gameSpec.biome,
    quality: gameSpec.quality,
    terrainType: gameSpec.terrainType,
    trackShape: gameSpec.trackShape ?? "technical-gp",
    levelCount: gameSpec.levelCount ?? 1,
    winCondition: gameSpec.winCondition ?? "auto",
    gravityScale: gameSpec.gravityScale ?? 1,
    npcCount: gameSpec.npcCount ?? 2,
    worldSize: gameSpec.worldSize,
    heightScale: gameSpec.heightScale,
    waterEnabled: gameSpec.waterEnabled,
    weapon: gameSpec.weapon,
    enemyCount: gameSpec.enemyCount,
    enemyShootRatio: gameSpec.enemyShootRatio,
    collectibleCount: gameSpec.collectibleCount,
    structureCount: gameSpec.structureCount,
    structureMaterial: gameSpec.structureMaterial,
    includeCustomObjects: gameSpec.includeCustomObjects,
    doubleJump: gameSpec.doubleJump,
    playerSpeed: gameSpec.playerSpeed,
    playerJump: gameSpec.playerJump,
    seed: gameSpec.seed,
    customCount: s3d.customObjects.length,
    avatarStyle: partyAvatar?.avatarStyle,
    headStyle: partyAvatar?.headStyle,
    facePreset: partyAvatar?.facePreset,
    facialHair: partyAvatar?.facialHair,
    hairStyle: partyAvatar?.hairStyle,
    hairColor: partyAvatar?.hairColor,
    accessory: partyAvatar?.accessory,
    petKind: partyAvatar?.petKind,
    skinColor: partyAvatar?.skinColor,
    armorColor: partyAvatar?.armorColor,
    accentColor: partyAvatar?.accentColor,
    visorColor: partyAvatar?.visorColor,
  });

  useEffect(() => {
    if (workspaceTab !== "game3d") {
      gameRuntimeRef.current?.destroy();
      gameRuntimeRef.current = null;
      return;
    }
    const host = gameHostRef.current;
    const hud = gameHudCanvasRef.current;
    if (!host || !hud) return;

    const runtime = new Game3DRuntime(
      host,
      hud,
      gameSpec,
      s3d.customObjects,
      (snap) => setHudSnap(snap),
      project.forjasParty,
      mediaMap
    );
    runtime.resize(stageBounds.w, stageBounds.h);
    runtime.setPaused(shellPhase !== "playing");
    prevHudStateRef.current = "playing";
    gameRuntimeRef.current = runtime;

    return () => {
      runtime.destroy();
      if (gameRuntimeRef.current === runtime) {
        gameRuntimeRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceTab, gameRebuildKey]);

  // Pause 3D simulation cleanly while Menu / Cutscene / Credits overlay is visible
  useEffect(() => {
    gameRuntimeRef.current?.setPaused(shellPhase !== "playing");
  }, [shellPhase]);

  // Trigger win/gameover cutscenes or credits when HUD state transitions
  useEffect(() => {
    if (workspaceTab !== "game3d") return;
    if (hudSnap.state === prevHudStateRef.current) return;
    prevHudStateRef.current = hudSnap.state;
    if (hudSnap.state === "won") {
      const nextFallback: GameShellPhase = lifecycle.autoPlayCreditsOnWin ? "credits" : "playing";
      const triggered = triggerCutscenes3D("victoria", nextFallback);
      if (!triggered && lifecycle.autoPlayCreditsOnWin) {
        setShellPhase("credits");
      }
    } else if (hudSnap.state === "dead") {
      triggerCutscenes3D("gameover", "playing");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hudSnap.state, workspaceTab]);

  // Live audio toggle without rebuilding 3D world
  useEffect(() => {
    if (workspaceTab !== "game3d" || !gameRuntimeRef.current) return;
    (gameRuntimeRef.current as unknown as { spec: Game3DSpec }).spec.sfxEnabled =
      gameSpec.sfxEnabled;
    (gameRuntimeRef.current as unknown as { spec: Game3DSpec }).spec.musicPreset =
      gameSpec.musicPreset;
    gameRuntimeRef.current.updateAudio();
  }, [workspaceTab, gameSpec.sfxEnabled, gameSpec.musicPreset]);

  // Resize active 3D engine
  useEffect(() => {
    if (workspaceTab === "game3d") {
      gameRuntimeRef.current?.resize(stageBounds.w, stageBounds.h);
    } else {
      const renderer = rendererRef.current;
      const camera = cameraRef.current;
      if (!renderer || !camera) return;
      renderer.setSize(stageBounds.w, stageBounds.h, false);
      camera.aspect = stageBounds.w / Math.max(1, stageBounds.h);
      camera.updateProjectionMatrix();
    }
  }, [stageBounds, workspaceTab]);

  // Initialize Modeler WebGLRenderer when workspaceTab === "modeler"
  useEffect(() => {
    if (workspaceTab !== "modeler") return;
    const host = modelerHostRef.current;
    if (!host) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(3.2, 2.1, 4.0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });

    const gl = renderer.getContext();
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    const glRendererName = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || "")
      : String(gl.getParameter(gl.RENDERER) || "");
    const isSoftwareGl =
      /SwiftShader|llvmpipe|Mesa|Software|Basic Render Driver/i.test(
        glRendererName
      );
    isSoftwareGlRef.current = isSoftwareGl;

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1.0 : 1.75)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = s3d.exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    host.innerHTML = "";
    host.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0e1016,
      roughness: 0.78,
      metalness: 0.15,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 64), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.005;
    floor.receiveShadow = true;
    scene.add(floor);

    // Procedural radial contact shadow grounding plane
    const csCanvas = document.createElement("canvas");
    csCanvas.width = 256;
    csCanvas.height = 256;
    const csCtx = csCanvas.getContext("2d");
    if (csCtx) {
      const grad = csCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
      grad.addColorStop(0, "rgba(0,0,0,0.68)");
      grad.addColorStop(0.55, "rgba(0,0,0,0.28)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      csCtx.fillStyle = grad;
      csCtx.fillRect(0, 0, 256, 256);
    }
    const csTex = new THREE.CanvasTexture(csCanvas);
    csTex.colorSpace = THREE.SRGBColorSpace;
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: csTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.001;
    scene.add(contactShadow);

    const ringHelper = new THREE.Mesh(
      new THREE.RingGeometry(2.15, 2.18, 96),
      new THREE.MeshBasicMaterial({
        color: 0x3b4254,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      })
    );
    ringHelper.rotation.x = -Math.PI / 2;
    ringHelper.position.y = 0.002;
    scene.add(ringHelper);

    const ambient = new THREE.AmbientLight(0xffffff, 0.35);
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x161820, 0.45);
    const key = new THREE.DirectionalLight(0xfff4e0, 2.2);
    key.position.set(4.5, 6.2, 4.2);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 22;
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;

    const fill = new THREE.DirectionalLight(0x93c5fd, 0.8);
    fill.position.set(-4.5, 3.0, -2.5);

    const rim = new THREE.PointLight(0xc8a464, 3.5, 14, 1.8);
    rim.position.set(-2.5, 2.8, -3.2);

    scene.add(ambient, hemi, key, fill, rim);
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softKey = new THREE.RectAreaLight(0xfff7e6, 2.4, 3.6, 1.8);
      softKey.position.set(3.2, 3.6, 3.0);
      softKey.lookAt(0, 1.0, 0);
      const softRim = new THREE.RectAreaLight(0xc8a464, 2.0, 3.0, 1.2);
      softRim.position.set(-3.2, 2.4, -3.0);
      softRim.lookAt(0, 1.0, 0);
      scene.add(softKey, softRim);
    }
    lightsRef.current = { ambient, hemi, key, fill, rim, floorMat };

    const heroGroup = new THREE.Group();
    const customGroup = new THREE.Group();
    scene.add(heroGroup, customGroup);
    heroGroupRef.current = heroGroup;
    customGroupRef.current = customGroup;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.9, 0);
    controls.minDistance = 1.6;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.49;
    controlsRef.current = controls;

    const tc = new TransformControls(camera, renderer.domElement);
    tc.setSize(0.85);
    const tcHelper = tc.getHelper();
    scene.add(tcHelper);
    transformControlsRef.current = tc;

    const onDraggingChanged = (ev: { value: unknown }) => {
      const dragging = Boolean(ev.value);
      controls.enabled = !dragging;
      if (dragging) {
        setIsPlaying(false);
      } else {
        const attached = tc.object;
        const objId = attached?.userData?.objId as string | undefined;
        if (attached && objId) {
          const snap = snapEnabledRef.current;
          const snapPos = (v: number) =>
            snap ? Math.round(v * 4) / 4 : Number(v.toFixed(3));
          const snapRot = (v: number) =>
            snap ? Math.round(v / (Math.PI / 12)) * (Math.PI / 12) : Number(v.toFixed(3));
          const nextScale = Math.max(
            0.15,
            Math.min(
              4.0,
              snap ? Math.round(attached.scale.x * 20) / 20 : Number(attached.scale.x.toFixed(3))
            )
          );
          if (snap) {
            attached.position.set(
              snapPos(attached.position.x),
              snapPos(attached.position.y),
              snapPos(attached.position.z)
            );
            attached.rotation.set(
              snapRot(attached.rotation.x),
              snapRot(attached.rotation.y),
              snapRot(attached.rotation.z)
            );
            attached.scale.setScalar(nextScale);
          }
          onUpdateProjectRef.current(
            (prev) => {
              const cur = prev.scene3d ?? defaultScene3D();
              return {
                ...prev,
                scene3d: {
                  ...cur,
                  customObjects: cur.customObjects.map((o) =>
                    o.id === objId
                      ? {
                          ...o,
                          x: snapPos(attached.position.x),
                          y: snapPos(attached.position.y),
                          z: snapPos(attached.position.z),
                          rotX: snapRot(attached.rotation.x),
                          rotY: snapRot(attached.rotation.y),
                          rotZ: snapRot(attached.rotation.z),
                          scale: nextScale,
                        }
                      : o
                  ),
                },
              };
            },
            true
          );
        }
      }
    };
    tc.addEventListener("dragging-changed", onDraggingChanged);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const handleDomDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const handleDomUp = (e: PointerEvent) => {
      if (tc.dragging) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(customGroup.children, true);
      let foundId: string | null = null;
      for (const h of hits) {
        let cur: THREE.Object3D | null = h.object;
        while (cur && cur !== customGroup) {
          if (typeof cur.userData?.objId === "string") {
            foundId = cur.userData.objId;
            break;
          }
          cur = cur.parent;
        }
        if (foundId) break;
      }
      setSelectedObjId(foundId);
      if (foundId) setIsPlaying(false);
    };
    renderer.domElement.addEventListener("pointerdown", handleDomDown);
    renderer.domElement.addEventListener("pointerup", handleDomUp);

    renderer.setSize(stageBounds.w, stageBounds.h, false);
    camera.aspect = stageBounds.w / Math.max(1, stageBounds.h);
    camera.updateProjectionMatrix();

    let raf = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      const motion = motionRef.current;
      const dur = Math.max(2, durationRef.current || 6);

      if (isPlayingRef.current && motion !== "manual") {
        animProgressRef.current = (animProgressRef.current + dt / dur) % 1;
        const p = animProgressRef.current;
        const targetY = 0.95;

        if (motion === "orbit") {
          const angle = p * Math.PI * 2 + 0.65;
          camera.position.set(
            Math.cos(angle) * 4.4,
            1.95 + Math.sin(p * Math.PI * 2) * 0.25,
            Math.sin(angle) * 4.4
          );
          camera.lookAt(0, targetY, 0);
        } else if (motion === "travelling") {
          const z = 5.4 - p * 2.2;
          camera.position.set(0.45 - p * 0.45, 1.55 + p * 0.15, z);
          camera.lookAt(0, targetY, 0);
        } else if (motion === "sweep") {
          const angle = -0.75 + p * 1.5;
          camera.position.set(Math.sin(angle) * 4.3, 1.65, Math.cos(angle) * 4.3);
          camera.lookAt(0, targetY, 0);
        } else if (motion === "crane") {
          camera.position.set(2.2 - p * 1.1, 0.75 + p * 2.8, 4.2 - p * 0.6);
          camera.lookAt(0, targetY, 0);
        }
        controls.target.set(0, targetY, 0);
      } else {
        controls.update();
      }

      if (heroGroupRef.current && isPlayingRef.current) {
        const kineticRing = heroGroupRef.current.getObjectByName("kineticRing");
        if (kineticRing) kineticRing.rotation.y += dt * 0.6;
      }
      for (const mx of mixersRef.current) {
        mx.update(dt);
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener("pointerdown", handleDomDown);
      renderer.domElement.removeEventListener("pointerup", handleDomUp);
      tc.removeEventListener("dragging-changed", onDraggingChanged);
      tc.detach();
      scene.remove(tcHelper);
      tc.dispose();
      transformControlsRef.current = null;
      for (const mx of mixersRef.current) mx.stopAllAction();
      mixersRef.current = [];
      customWrappersRef.current.clear();
      controls.dispose();
      disposeGroup(heroGroup);
      disposeGroup(customGroup);
      floor.geometry.dispose();
      floorMat.dispose();
      contactShadow.geometry.dispose();
      contactShadowMat.dispose();
      csTex.dispose();
      ringHelper.geometry.dispose();
      (ringHelper.material as THREE.Material).dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceTab]);

  // Update Modeler lighting, backdrop, and exposure
  useEffect(() => {
    if (workspaceTab !== "modeler") return;
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const lights = lightsRef.current;
    if (!scene || !renderer || !lights) return;

    const bgColor = new THREE.Color(s3d.backdropColor || "#0B0C10");
    scene.background = bgColor;
    scene.fog = new THREE.Fog(bgColor, 8, 24);
    lights.floorMat.color.copy(bgColor).lerp(new THREE.Color("#141720"), 0.25);
    renderer.toneMappingExposure = s3d.exposure;

    const accent = new THREE.Color(s3d.accentColor || "#C8A464");
    lights.rim.color.copy(accent);

    if (s3d.lightingMood === "warm-brass") {
      lights.key.color.set("#FFF1D6");
      lights.key.intensity = 2.3;
      lights.fill.color.set("#93C5FD");
      lights.fill.intensity = 0.65;
      lights.ambient.intensity = 0.32;
      lights.rim.intensity = 3.8;
    } else if (s3d.lightingMood === "studio") {
      lights.key.color.set("#FFFFFF");
      lights.key.intensity = 2.1;
      lights.fill.color.set("#E2E8F0");
      lights.fill.intensity = 0.9;
      lights.ambient.intensity = 0.45;
      lights.rim.intensity = 2.4;
    } else if (s3d.lightingMood === "noir-rim") {
      lights.key.color.set("#E0E7FF");
      lights.key.intensity = 1.45;
      lights.fill.color.set("#475569");
      lights.fill.intensity = 0.3;
      lights.ambient.intensity = 0.16;
      lights.rim.intensity = 5.5;
    } else {
      lights.key.color.set("#FFFBEB");
      lights.key.intensity = 2.5;
      lights.fill.color.set("#DBEAFE");
      lights.fill.intensity = 1.15;
      lights.ambient.intensity = 0.55;
      lights.rim.intensity = 1.6;
    }
  }, [workspaceTab, s3d.backdropColor, s3d.exposure, s3d.accentColor, s3d.lightingMood]);

  // Build Modeler preset hero scene
  useEffect(() => {
    if (workspaceTab !== "modeler") return;
    const group = heroGroupRef.current;
    if (!group) return;
    disposeGroup(group);

    const accentMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(s3d.accentColor || "#C8A464"),
      metalness: 0.92,
      roughness: 0.18,
      anisotropy: 0.75,
      clearcoat: 0.45,
      clearcoatRoughness: 0.18,
    });
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x151821,
      metalness: 0.45,
      roughness: 0.35,
    });
    const matteStoneMat = new THREE.MeshStandardMaterial({
      color: 0xd6d1c4,
      metalness: 0.04,
      roughness: 0.85,
    });
    const isSw = isSoftwareGlRef.current;
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      metalness: 0,
      roughness: 0.06,
      transmission: isSw ? 0 : 0.85,
      transparent: true,
      opacity: isSw ? 0.38 : 1,
      thickness: 0.45,
      ior: 1.5,
      clearcoat: 1,
    });

    const addShadowMesh = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      rot?: [number, number, number],
      name?: string
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.castShadow = true;
      m.receiveShadow = true;
      if (name) m.name = name;
      group.add(m);
      return m;
    };

    if (s3d.preset === "podium") {
      addShadowMesh(new THREE.CylinderGeometry(1.4, 1.5, 0.24, 48), obsidianMat, [0, 0.12, 0]);
      addShadowMesh(new THREE.CylinderGeometry(1.12, 1.18, 0.16, 48), accentMat, [0, 0.32, 0]);
      addShadowMesh(new THREE.CylinderGeometry(0.95, 1.0, 0.28, 48), obsidianMat, [0, 0.54, 0]);
      addShadowMesh(new THREE.CylinderGeometry(0.56, 0.56, 0.22, 48), accentMat, [0, 1.15, 0], [Math.PI / 2.6, 0.25, 0]);
      addShadowMesh(new THREE.CylinderGeometry(0.46, 0.46, 0.24, 48), obsidianMat, [0, 1.15, 0], [Math.PI / 2.6, 0.25, 0]);
      addShadowMesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 48), glassMat, [0, 1.22, 0.08], [Math.PI / 2.6, 0.25, 0]);
      addShadowMesh(new THREE.TorusGeometry(0.88, 0.025, 16, 72), accentMat, [0, 1.15, 0], [0.45, 0.35, 0], "kineticRing");
    } else if (s3d.preset === "monolith") {
      addShadowMesh(new THREE.BoxGeometry(2.2, 0.18, 1.6), matteStoneMat, [0, 0.09, 0]);
      addShadowMesh(new THREE.BoxGeometry(0.95, 2.1, 0.38), obsidianMat, [-0.28, 1.2, 0]);
      addShadowMesh(new THREE.BoxGeometry(0.75, 1.55, 0.42), matteStoneMat, [0.42, 0.94, 0.22]);
      addShadowMesh(new THREE.BoxGeometry(0.14, 1.85, 0.46), accentMat, [0.06, 1.1, 0.25]);
      addShadowMesh(new THREE.SphereGeometry(0.24, 32, 24), accentMat, [-0.62, 0.42, 0.52]);
    } else if (s3d.preset === "atelier") {
      addShadowMesh(new THREE.CylinderGeometry(0.75, 0.85, 0.72, 32), obsidianMat, [0, 0.36, 0]);
      addShadowMesh(new THREE.CylinderGeometry(0.78, 0.78, 0.05, 48), accentMat, [0, 0.74, 0]);
      addShadowMesh(new THREE.OctahedronGeometry(0.58, 0), glassMat, [0, 1.42, 0], [0.2, 0.4, 0.12], "kineticRing");
      addShadowMesh(new THREE.SphereGeometry(0.22, 32, 24), accentMat, [0.68, 0.98, 0.22]);
      addShadowMesh(new THREE.BoxGeometry(2.4, 0.06, 0.3), matteStoneMat, [0, 0.03, 0.6]);
    } else {
      addShadowMesh(new THREE.CylinderGeometry(1.15, 1.25, 0.18, 48), obsidianMat, [0, 0.09, 0]);
      addShadowMesh(new THREE.TorusKnotGeometry(0.42, 0.12, 96, 20), accentMat, [0, 1.28, 0], [0, 0, 0], "kineticRing");
      addShadowMesh(new THREE.TorusGeometry(0.92, 0.03, 18, 72), obsidianMat, [0, 1.28, 0], [1.1, 0.3, 0]);
      addShadowMesh(new THREE.TorusGeometry(0.92, 0.025, 18, 72), accentMat, [0, 1.28, 0], [-0.8, 0.6, 0.2]);
      addShadowMesh(new THREE.SphereGeometry(0.24, 32, 24), glassMat, [0, 1.28, 0]);
    }
  }, [workspaceTab, s3d.preset, s3d.accentColor]);

  // Build Modeler custom objects (parametric + imported .GLB/.glTF)
  useEffect(() => {
    if (workspaceTab !== "modeler") return;
    const group = customGroupRef.current;
    if (!group) return;

    let alive = true;
    transformControlsRef.current?.detach();
    for (const mx of mixersRef.current) mx.stopAllAction();
    mixersRef.current = [];
    customWrappersRef.current.clear();
    disposeGroup(group);

    s3d.customObjects.forEach((obj, idx) => {
      const wrapper = new THREE.Group();
      wrapper.userData.objId = obj.id;
      wrapper.name = obj.name || obj.id;
      wrapper.position.set(obj.x, obj.y, obj.z);
      wrapper.scale.setScalar(obj.scale);
      wrapper.rotation.set(obj.rotX || 0, obj.rotY, obj.rotZ || 0);

      if (obj.kind === "glb" && obj.glbMediaId) {
        const placeholder = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.9, 0.9),
          new THREE.MeshBasicMaterial({ color: 0xc8a464, wireframe: true })
        );
        placeholder.position.y = 0.45;
        wrapper.add(placeholder);

        const media = mediaMap.get(obj.glbMediaId);
        if (media?.url) {
          const loader = new GLTFLoader();
          loader.load(
            media.url,
            (gltf) => {
              if (!alive) return;
              wrapper.remove(placeholder);
              placeholder.geometry.dispose();
              (placeholder.material as THREE.Material).dispose();

              const root = gltf.scene;
              const box = new THREE.Box3().setFromObject(root);
              const size = box.getSize(new THREE.Vector3());
              const maxDim = Math.max(0.001, size.x, size.y, size.z);
              root.scale.setScalar(1.6 / maxDim);
              box.setFromObject(root);
              const center = box.getCenter(new THREE.Vector3());
              root.position.set(-center.x, -box.min.y, -center.z);
              root.traverse((ch) => {
                if ((ch as THREE.Mesh).isMesh) {
                  ch.castShadow = true;
                  ch.receiveShadow = true;
                }
              });
              wrapper.add(root);
              if (gltf.animations.length > 0) {
                const mixer = new THREE.AnimationMixer(root);
                mixer.clipAction(gltf.animations[0]).play();
                mixersRef.current.push(mixer);
              }
            },
            undefined,
            () => {
              // Keep wireframe fallback if model URL fails to load
            }
          );
        }
      } else {
        const geo = buildParametricGeometry(obj.kind, obj.params);
        const map = createThreeProceduralTexture(obj.textureKind || "", obj.color, idx * 17 + 11);
        const mat = new THREE.MeshStandardMaterial({
          color: map ? 0xffffff : new THREE.Color(obj.color),
          map: map ?? null,
          metalness: obj.metalness,
          roughness: obj.roughness,
          emissive: new THREE.Color(obj.emissive || "#000000"),
          emissiveIntensity: obj.emissive && obj.emissive !== "#000000" ? 0.6 : 0,
          side: obj.kind === "plane" ? THREE.DoubleSide : THREE.FrontSide,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        wrapper.add(mesh);
      }

      group.add(wrapper);
      customWrappersRef.current.set(obj.id, wrapper);
    });

    const curSelected = selectedObjIdRef.current;
    if (curSelected && transformControlsRef.current) {
      const target = customWrappersRef.current.get(curSelected);
      if (target) transformControlsRef.current.attach(target);
    }

    return () => {
      alive = false;
    };
  }, [workspaceTab, s3d.customObjects, mediaMap]);

  // Sync TransformControls attachment, gizmo mode (W/E/R), and snap
  useEffect(() => {
    if (workspaceTab !== "modeler") return;
    const tc = transformControlsRef.current;
    if (!tc) return;
    tc.setMode(gizmoMode);
    if (snapEnabled) {
      tc.setTranslationSnap(0.25);
      tc.setRotationSnap(Math.PI / 12);
      tc.setScaleSnap(0.05);
    } else {
      tc.setTranslationSnap(null);
      tc.setRotationSnap(null);
      tc.setScaleSnap(null);
    }
    const target = selectedObjId ? customWrappersRef.current.get(selectedObjId) : undefined;
    if (target) {
      tc.attach(target);
    } else {
      tc.detach();
    }
  }, [workspaceTab, selectedObjId, gizmoMode, snapEnabled, s3d.customObjects]);

  // Keyboard shortcuts for Modeler gizmo tools (W/E/R/Esc/Delete)
  useEffect(() => {
    if (workspaceTab !== "modeler") return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "w" || e.key === "W") setGizmoMode("translate");
      else if (e.key === "e" || e.key === "E") setGizmoMode("rotate");
      else if (e.key === "r" || e.key === "R") setGizmoMode("scale");
      else if (e.key === "Escape") setSelectedObjId(null);
      else if ((e.key === "Delete" || e.key === "Backspace") && selectedObjIdRef.current) {
        const victim = selectedObjIdRef.current;
        onUpdateProjectRef.current(
          (prev) => {
            const cur = prev.scene3d ?? defaultScene3D();
            return {
              ...prev,
              scene3d: {
                ...cur,
                customObjects: cur.customObjects.filter((o) => o.id !== victim),
              },
            };
          },
          true
        );
        setSelectedObjId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [workspaceTab]);

  const handleUploadGlb = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const asset = await onRegisterMedia(file, "model3d");
      const cleanName = file.name.replace(/\.(glb|gltf)$/i, "");
      const next: Scene3DObjectSpec = {
        id: uid("glb3d"),
        name: cleanName || `Modelo ${s3d.customObjects.length + 1}`,
        kind: "glb",
        glbMediaId: asset.id,
        glbName: file.name,
        x: 0,
        y: 0,
        z: 1.0,
        scale: 1.0,
        rotX: 0,
        rotY: 0,
        rotZ: 0,
        color: "#FFFFFF",
        metalness: 0.2,
        roughness: 0.5,
        emissive: "#000000",
        textureKind: "",
      };
      onUpdateProject(
        (prev) => {
          const cur = prev.scene3d ?? defaultScene3D();
          const curGame = cur.gameSpec ?? defaultGame3D();
          return {
            ...prev,
            scene3d: {
              ...cur,
              customObjects: [...cur.customObjects, next],
              gameSpec: { ...curGame, includeCustomObjects: true },
            },
          };
        },
        true
      );
      setSelectedObjId(next.id);
      setIsPlaying(false);
      setStatusMsg(`Modelo "${file.name}" importado con gizmo interactivo.`);
    } catch {
      setStatusMsg("Error al importar el modelo .GLB / .glTF.");
    }
  };

  const selectedObj = s3d.customObjects.find((o) => o.id === selectedObjId) ?? null;
  const selectedSchema =
    selectedObj && selectedObj.kind !== "glb"
      ? PARAMETRIC_SHAPES.find((s) => s.kind === selectedObj.kind) ?? null
      : null;

  const addCustomObject = (kind: Scene3DShapeKind) => {
    const schema = PARAMETRIC_SHAPES.find((s) => s.kind === kind);
    const next: Scene3DObjectSpec = {
      id: uid("obj3d"),
      name: `${schema?.label.split(" /")[0] ?? kind} ${s3d.customObjects.length + 1}`,
      kind,
      x: ((s3d.customObjects.length % 3) - 1) * 1.05,
      y: kind === "terrain" ? 0.15 : 0.95,
      z: 0.85,
      scale: kind === "terrain" ? 0.8 : 0.75,
      rotX: kind === "plane" ? -Math.PI / 2 : 0,
      rotY: 0,
      rotZ: 0,
      color: s3d.accentColor || "#C8A464",
      metalness: kind === "gear" || kind === "spring" ? 0.85 : 0.45,
      roughness: kind === "rock" || kind === "terrain" ? 0.82 : 0.28,
      emissive: "#000000",
      textureKind: "",
      params: { ...(schema?.defaultParams ?? {}) },
    };
    patchScene3D({ customObjects: [...s3d.customObjects, next] }, true);
    setSelectedObjId(next.id);
  };

  const patchCustomObject = (id: string, patch: Partial<Scene3DObjectSpec>) => {
    patchScene3D({
      customObjects: s3d.customObjects.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    });
  };

  const patchObjectParam = (id: string, key: string, val: number | string) => {
    patchScene3D({
      customObjects: s3d.customObjects.map((o) =>
        o.id === id ? { ...o, params: { ...(o.params ?? {}), [key]: val } } : o
      ),
    });
  };

  const removeCustomObject = (id: string) => {
    patchScene3D(
      { customObjects: s3d.customObjects.filter((o) => o.id !== id) },
      true
    );
    if (selectedObjId === id) setSelectedObjId(null);
  };

  const duplicateCustomObject = (obj: Scene3DObjectSpec) => {
    const clone: Scene3DObjectSpec = {
      ...obj,
      id: uid("obj3d"),
      name: `${obj.name} (copia)`,
      x: Math.min(2.6, obj.x + 0.45),
      params: obj.params ? { ...obj.params } : undefined,
    };
    patchScene3D({ customObjects: [...s3d.customObjects, clone] }, true);
    setSelectedObjId(clone.id);
    setStatusMsg(`Pieza "${obj.name}" duplicada.`);
  };

  const loadModelerKit = (kitId: "clockwork" | "orbital" | "monolith") => {
    const baseObj = (
      name: string,
      kind: Scene3DShapeKind,
      x: number,
      y: number,
      z: number,
      scale: number,
      color: string,
      metalness = 0.75,
      roughness = 0.28
    ): Scene3DObjectSpec => ({
      id: uid("obj3d"),
      name,
      kind,
      x,
      y,
      z,
      scale,
      rotX: kind === "plane" ? -Math.PI / 2 : 0,
      rotY: 0,
      rotZ: 0,
      color,
      metalness,
      roughness,
      emissive: "#000000",
      textureKind: "",
      params: { ...(PARAMETRIC_SHAPES.find((s) => s.kind === kind)?.defaultParams ?? {}) },
    });

    const kits: Record<typeof kitId, Scene3DObjectSpec[]> = {
      clockwork: [
        baseObj("Engranaje Maestro", "gear", 0, 1.1, 0, 0.9, "#C8A464", 0.9, 0.22),
        baseObj("Engranaje Satélite", "gear", 1.15, 1.1, 0.25, 0.55, "#94A3B8", 0.85, 0.26),
        baseObj("Muelle Helicoidal", "spring", -1.1, 0.85, 0.2, 0.65, "#E2E8F0", 0.9, 0.2),
        baseObj("Eje Torno", "lathe", 0, 0.4, 0, 0.65, "#334155", 0.65, 0.35),
      ],
      orbital: [
        baseObj("Núcleo Estelar", "sphere", 0, 1.35, 0, 0.85, "#38BDF8", 0.75, 0.2),
        baseObj("Anillo Orbital", "torus", 0, 1.35, 0, 1.15, "#C8A464", 0.88, 0.22),
        baseObj("Cápsula Central", "capsule", 0, 0.7, 0.9, 0.5, "#E5E7EB", 0.55, 0.3),
      ],
      monolith: [
        baseObj("Monolito Estelar", "extrude", 0, 1.25, 0, 0.85, "#1E293B", 0.4, 0.45),
        baseObj("Relieve Terreno", "terrain", 0, 0.12, 0, 1.1, "#475569", 0.15, 0.85),
        baseObj("Aguja Custodia", "cone", 0, 2.25, 0, 0.45, "#C8A464", 0.9, 0.18),
      ],
    };

    patchScene3D({ customObjects: kits[kitId] }, true);
    setSelectedObjId(kits[kitId][0].id);
    setStatusMsg(`Kit paramétrico 3D cargado (${kits[kitId].length} piezas).`);
  };

  const getActiveWebGLCanvas = (): HTMLCanvasElement => {
    if (workspaceTab === "game3d" && gameRuntimeRef.current) {
      gameRuntimeRef.current.renderOnce();
      return gameRuntimeRef.current.getWebGLCanvas();
    }
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) {
      throw new Error("Motor 3D no inicializado.");
    }
    renderer.render(scene, camera);
    return renderer.domElement;
  };

  const capturePngAsset = async (): Promise<MediaAsset> => {
    const canvas = getActiveWebGLCanvas();
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("No se pudo capturar el fotograma 3D."))),
        "image/png"
      );
    });
    const file = new File(
      [blob],
      `${slugifyName(project.brief.name, "escena-3d")}-render.png`,
      { type: "image/png" }
    );
    return onRegisterMedia(file, "image");
  };

  const handleCaptureGraphic = async () => {
    try {
      const asset = await capturePngAsset();
      onSendCaptureToGraphic(asset);
      setStatusMsg("Captura 3D aplicada a la lámina gráfica activa.");
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error capturando escena.");
    }
  };

  const handleCaptureWebtoon = async () => {
    try {
      const asset = await capturePngAsset();
      onSendCaptureToWebtoon(asset);
      setStatusMsg("Captura 3D aplicada al Webtoon.");
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error capturando escena.");
    }
  };

  const handleSendTextureToGraphic = async () => {
    if (!selectedObj) return;
    try {
      const file = await textureCanvasToFile(
        selectedObj.textureKind || "concrete",
        selectedObj.color,
        17,
        1024
      );
      const asset = await onRegisterMedia(file, "image");
      onSendCaptureToGraphic(asset);
      setStatusMsg("Textura procedural aplicada como fondo en Gráfico.");
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error generando textura.");
    }
  };

  const handleRecordClip = async () => {
    let canvas: HTMLCanvasElement;
    try {
      canvas = getActiveWebGLCanvas();
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Motor 3D no listo.");
      return;
    }

    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      setStatusMsg("Tu navegador no soporta grabación WebM de WebGL.");
      return;
    }
    const mime =
      ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((m) =>
        MediaRecorder.isTypeSupported(m)
      ) || "video/webm";

    setIsRecording(true);
    if (workspaceTab === "modeler") {
      setIsPlaying(true);
      animProgressRef.current = 0;
      if (s3d.cameraMotion === "manual") {
        patchScene3D({ cameraMotion: "orbit" });
      }
    }
    const durMs = Math.max(2000, Math.round(s3d.durationSec * 1000));
    setStatusMsg(`Grabando secuencia 3D (${s3d.durationSec.toFixed(1)}s)...`);

    try {
      const stream = canvas.captureStream(30);
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 6_000_000,
      });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
        recorder.onerror = () => reject(new Error("Error grabando secuencia 3D."));
      });
      recorder.start(300);
      await new Promise((r) => setTimeout(r, durMs));
      recorder.stop();
      stream.getTracks().forEach((t) => t.stop());

      const clipBlob = await done;
      const file = new File(
        [clipBlob],
        `${slugifyName(project.brief.name, "clip-3d")}.webm`,
        { type: mime }
      );
      const asset = await onRegisterMedia(file, "video");
      onSendClipToVideo(asset);
      setStatusMsg("Clip 3D grabado y asignado al Estudio de Vídeo.");
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error grabando clip 3D.");
    } finally {
      setIsRecording(false);
    }
  };

  const handleAiGenerateGame3D = async () => {
    setAiBusy(true);
    setStatusMsg(`Construyendo mundo 3D con ${AI_PROVIDER_META[aiSettings.provider].badge}...`);
    try {
      const promptBrief: Record<string, unknown> = aiPrompt.trim()
        ? { ...project.brief, customGameIdea: aiPrompt.trim() }
        : { ...project.brief };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await runForgeAi<Record<string, any>>({
        targetMode: "game3d",
        brief: promptBrief,
        aiSettings,
        extraPrompt: aiPrompt.trim(),
      });

      const validModes: Game3DMode[] = [
        "plataformas",
        "fps",
        "arena",
        "fisica",
        "carrera",
        "exploracion",
        "defensa",
        "sigilo",
        "supervivencia",
        "horror",
        "parkour",
        "jefe",
        "rpg",
        "lucha",
        "vuelo",
        "deportes",
        "puzle",
        "estrategia",
        "ritmo",
        "metroidvania",
        "construccion",
        "roguelike",
        "battle-royale",
        "moba",
        "hack-slash",
        "shootemup",
        "runner",
        "simulacion",
        "aventura-grafica",
        "arcade",
        "tactico",
        "tanques",
        "mecha",
        "naval",
        "skate",
        "golf",
        "zombis",
        "cocina",
        "minijuegos",
        "cartas",
        "gestion",
        "francotirador",
        "pesca",
        "tps",
        "looter-shooter",
        "roguelike-looter",
        "accion-aventura",
        "mmorpg",
        "survival-horror",
        "rts",
        "estrategia-4x",
        "couch-coop",
        "snake3d",
        "pinball",
        "bowling",
        "drift",
        "boxeo",
        "tenis",
        "paracaidas",
        "submarino",
        "alpinismo",
        "tren",
        "caballos",
        "ajedrez3d",
      ];
      const validTrackShapes: Game3DTrackShape[] = [
        "circuit-oval",
        "technical-gp",
        "straight-drag",
        "figure-eight",
        "rally-offroad",
      ];
      const validBiomes: Game3DBiome[] = [
        "bosque",
        "ciudad",
        "volcan",
        "espacio",
        "desierto",
        "nieve",
        "industrial",
        "oceano",
        "selva",
        "ciberpunk",
        "ruinas",
        "abismo",
      ];
      const validTerrain: Game3DTerrainType[] = ["hills", "plains", "craters", "island", "rough"];
      const validWeapons: Game3DWeapon[] = ["bala", "escopeta", "plasma", "cohete"];

      patchGameSpec(
        {
          title: String(data.title || gameSpec.title),
          mode: validModes.includes(data.mode) ? data.mode : gameSpec.mode,
          biome: validBiomes.includes(data.biome) ? data.biome : gameSpec.biome,
          terrainType: validTerrain.includes(data.terrainType)
            ? data.terrainType
            : gameSpec.terrainType,
          trackShape: validTrackShapes.includes(data.trackShape)
            ? data.trackShape
            : gameSpec.trackShape ?? "technical-gp",
          weapon: validWeapons.includes(data.weapon) ? data.weapon : gameSpec.weapon,
          heightScale: Math.max(0.5, Math.min(10, Number(data.heightScale) || 4.2)),
          waterEnabled: Boolean(data.waterEnabled),
          enemyCount: Math.max(0, Math.min(20, Number(data.enemyCount) || 8)),
          structureCount: Math.max(0, Math.min(9, Number(data.structureCount) || 5)),
          collectibleCount: Math.max(0, Math.min(28, Number(data.collectibleCount) || 14)),
          levelCount: Math.max(1, Math.min(5, Number(data.levelCount) || gameSpec.levelCount || 1)),
          npcCount: Math.max(1, Math.min(5, Number(data.npcCount) || gameSpec.npcCount || 2)),
          seed: Math.floor(Math.random() * 900) + 10,
        },
        true
      );
      setStatusMsg("Juego 3D generado y compilado en tiempo real.");
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error generando juego 3D.");
    } finally {
      setAiBusy(false);
    }
  };

  const handleExport3D = async (kind: "obj" | "stl" | "html" | "gamehtml") => {
    const base = slugifyName(
      workspaceTab === "game3d" || workspaceTab === "roundtable" ? gameSpec.title : project.brief.name,
      "escena-3d"
    );
    if (kind === "gamehtml") {
      setStatusMsg("Empaquetando juego 3D autónomo y cinemáticas...");
      const embeddedMedia = await serializeLifecycleMediaForHtml(lifecycle, mediaMap);
      const html = buildStandaloneGame3DHtml({ ...gameSpec, lifecycle }, s3d.customObjects, embeddedMedia);
      downloadBlob(
        new Blob([html], { type: "text/html;charset=utf-8" }),
        `${base}-juego-3d.html`
      );
      setStatusMsg(`Exportado ${base}-juego-3d.html jugable con Menú, Cinemáticas y Créditos.`);
      return;
    }
    if (kind === "html") {
      const html = buildStandalone3DHtml(project.brief.name || "Escena 3D", s3d, s3d.customObjects);
      downloadBlob(
        new Blob([html], { type: "text/html;charset=utf-8" }),
        `${base}-3d.html`
      );
      setStatusMsg(`Exportado ${base}-3d.html interactivo.`);
      return;
    }

    const exportRoot = new THREE.Group();
    if (heroGroupRef.current) exportRoot.add(heroGroupRef.current.clone());
    if (customGroupRef.current) exportRoot.add(customGroupRef.current.clone());

    if (kind === "obj") {
      const exporter = new OBJExporter();
      const objText = exporter.parse(exportRoot);
      downloadBlob(new Blob([objText], { type: "text/plain;charset=utf-8" }), `${base}.obj`);
      setStatusMsg(`Exportado ${base}.obj`);
    } else {
      const exporter = new STLExporter();
      const stlView = exporter.parse(exportRoot, { binary: true });
      const stlBytes = new Uint8Array(stlView.buffer, stlView.byteOffset, stlView.byteLength);
      downloadBlob(new Blob([stlBytes], { type: "application/octet-stream" }), `${base}.stl`);
      setStatusMsg(`Exportado ${base}.stl`);
    }
  };

  const spec = SOCIAL_FORMATS[s3d.format] ?? SOCIAL_FORMATS.VIDEO_169;

  const agentAudits = [
    {
      agent: "NOVA · Dirección de Juego",
      ok: Boolean(gameSpec.title.trim()) && (gameSpec.mode === "carrera" || gameSpec.collectibleCount >= 4),
      note:
        gameSpec.mode !== "carrera" && gameSpec.collectibleCount < 4
          ? "Pocas recompensas/orbes en escena (< 4). Conviene subir orbes para guiar al jugador."
          : `Modo "${gameSpec.mode}" bien estructurado para "${gameSpec.title}".`,
    },
    {
      agent: "VECTOR · Física & Relieve",
      ok: gameSpec.playerJump >= 10 && gameSpec.heightScale <= 8.5,
      note:
        gameSpec.heightScale > 8.5
          ? "Relieve demasiado escarpado (> 8.5) para saltos estándar."
          : `Velocidad ${gameSpec.playerSpeed} / Salto ${gameSpec.playerJump} y doble salto ${gameSpec.doubleJump ? "activo" : "desactivado"}.`,
    },
    {
      agent: "PIXEL · Bioma & Modelado",
      ok: s3d.customObjects.length === 0 || gameSpec.includeCustomObjects,
      note:
        s3d.customObjects.length > 0 && !gameSpec.includeCustomObjects
          ? `Hay ${s3d.customObjects.length} piezas en el Modelador sin integrar en el juego 3D.`
          : `Bioma "${gameSpec.biome}" con ${gameSpec.structureCount} estructuras (${gameSpec.structureMaterial}).`,
    },
    {
      agent: "WAVE · Audio & Música",
      ok: gameSpec.sfxEnabled && gameSpec.musicPreset !== "none",
      note: !gameSpec.sfxEnabled
        ? "SFX desactivados; activar mejora la respuesta táctil de disparo e impacto."
        : `Motor WebAudio activo (${gameSpec.musicPreset}).`,
    },
    {
      agent: "NEWTON · Combate & Enemigos",
      ok:
        ["carrera", "ritmo", "runner", "simulacion", "aventura-grafica", "puzle", "construccion", "parkour", "snake3d", "pinball", "bowling", "paracaidas", "tren"].includes(
          gameSpec.mode
        ) || gameSpec.enemyCount >= 3,
      note:
        !["carrera", "ritmo", "runner", "simulacion", "aventura-grafica", "puzle", "construccion", "parkour", "snake3d", "pinball", "bowling", "paracaidas", "tren"].includes(
          gameSpec.mode
        ) && gameSpec.enemyCount < 3
          ? "Muy pocos hostiles en el mapa (< 3) para generar tensión."
          : `${gameSpec.enemyCount} unidades hostiles · arma "${gameSpec.weapon}".`,
    },
    {
      agent: "ATLAS · Rendimiento i5",
      ok: gameSpec.quality === "balanced" && gameSpec.worldSize <= 128,
      note:
        gameSpec.quality === "high"
          ? "Perfil 'Alta fidelidad' activo; cambiar a 'Equilibrada' garantiza 60 FPS en equipos i5 / 8 GB."
          : "Configuración optimizada para navegador (60 FPS fluidos).",
    },
    {
      agent: "QUARK · Ciclo Menú & Final",
      ok: lifecycle.startMenu.enabled && lifecycle.slots.length >= 2,
      note:
        !lifecycle.startMenu.enabled || lifecycle.slots.length < 2
          ? "Menú inicial o ranuras de cinemática incompletas."
          : `${lifecycle.slots.length} ranuras de cinemática + créditos listos para exportar.`,
    },
  ];

  const handleAutoFixRoundtable3D = () => {
    const peacefulModes = ["carrera", "ritmo", "runner", "simulacion", "aventura-grafica", "snake3d", "pinball", "bowling", "paracaidas", "tren"];
    patchGameSpec(
      {
        title: gameSpec.title.trim() || "OPERACIÓN VÉRTICE · 3D",
        quality: "balanced",
        collectibleCount: Math.max(10, gameSpec.collectibleCount),
        enemyCount: peacefulModes.includes(gameSpec.mode) ? 0 : Math.max(6, gameSpec.enemyCount),
        heightScale: Math.min(7.5, Math.max(1.5, gameSpec.heightScale)),
        playerJump: Math.max(13, gameSpec.playerJump),
        sfxEnabled: true,
        musicPreset: gameSpec.musicPreset === "none" ? "minimal" : gameSpec.musicPreset,
        includeCustomObjects: s3d.customObjects.length > 0 ? true : gameSpec.includeCustomObjects,
        lifecycle: {
          ...lifecycle,
          startMenu: { ...lifecycle.startMenu, enabled: true },
          slots:
            lifecycle.slots.length >= 2
              ? lifecycle.slots
              : defaultGameLifecycle(gameSpec.title, s3d.accentColor).slots,
        },
      },
      true
    );
    setStatusMsg("Mesa Redonda: los 7 agentes equilibraron física, rendimiento i5, audio y cinemáticas.");
  };

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[300px_minmax(0,1fr)_316px] bg-[var(--ui-bg)]">
      {/* Left Sidebar: Workspace Mode Switch + Game Builder, Mesa Redonda, or Parametric Modeler */}
      <aside className="border-r border-[var(--ui-border)] bg-[var(--ui-surface)] flex flex-col min-h-0">
        <div className="p-3 border-b border-[var(--ui-border)] space-y-2">
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => patchScene3D({ workspaceTab: "game3d" })}
              className={`h-8 px-1.5 flex items-center justify-center gap-1 text-[10px] font-medium rounded border cursor-pointer ${
                workspaceTab === "game3d"
                  ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                  : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
              Motor 3D
            </button>
            <button
              type="button"
              onClick={() => patchScene3D({ workspaceTab: "modeler" })}
              className={`h-8 px-1.5 flex items-center justify-center gap-1 text-[10px] font-medium rounded border cursor-pointer ${
                workspaceTab === "modeler"
                  ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                  : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Box className="w-3.5 h-3.5 shrink-0" />
              Modelador
            </button>
            <button
              type="button"
              onClick={() => patchScene3D({ workspaceTab: "roundtable" })}
              className={`h-8 px-1.5 flex items-center justify-center gap-1 text-[10px] font-medium rounded border cursor-pointer ${
                workspaceTab === "roundtable"
                  ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                  : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              7 Agentes
            </button>
          </div>
          {workspaceTab === "game3d" && (
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setGameLeftTab("world")}
                className={`h-7 text-[10px] font-medium rounded border cursor-pointer ${
                  gameLeftTab === "world"
                    ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                    : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                }`}
              >
                Mundo y Géneros
              </button>
              <button
                type="button"
                onClick={() => setGameLeftTab("lifecycle")}
                className={`h-7 text-[10px] font-medium rounded border cursor-pointer ${
                  gameLeftTab === "lifecycle"
                    ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                    : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                }`}
              >
                Menú y Cinemáticas
              </button>
            </div>
          )}
          <div className="flex items-center justify-between text-[11px] text-[var(--ui-muted)]">
            <span>Encuadre salida</span>
            <select
              value={s3d.format}
              onChange={(e) => patchScene3D({ format: e.target.value as SocialFormatId }, true)}
              className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
            >
              {Object.values(SOCIAL_FORMATS).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.shortLabel} · {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {workspaceTab === "roundtable" ? (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            <div className="p-2.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] space-y-2">
              <div className="text-[11px] font-medium text-[var(--ui-accent)] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Mesa Redonda (7 Agentes)
              </div>
              <p className="text-[11px] text-[var(--ui-muted)] leading-relaxed">
                Auditoría técnica en tiempo real del proyecto 3D y re-construcción asistida por IA.
              </p>
              <button
                type="button"
                onClick={handleAutoFixRoundtable3D}
                className="w-full h-8 px-2.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] rounded cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" /> Auto-Corregir Todo
              </button>
            </div>
            <div className="space-y-1.5">
              {agentAudits.map((a) => (
                <div
                  key={a.agent}
                  className="p-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span className="text-[var(--ui-ink)]">{a.agent}</span>
                    <span className={a.ok ? "text-emerald-400" : "text-amber-400"}>
                      {a.ok ? "OK" : "Ajustar"}
                    </span>
                  </div>
                  <p className="text-[10px] text-[var(--ui-muted)] leading-snug">{a.note}</p>
                </div>
              ))}
            </div>
          </div>
        ) : workspaceTab === "game3d" && gameLeftTab === "lifecycle" ? (
          <div className="flex-1 overflow-y-auto p-3.5">
            <GameLifecyclePanel
              lifecycle={lifecycle}
              mediaMap={mediaMap}
              narraforge={project.forges?.narraforge}
              webtoon={project.webtoon}
              levelCount={gameSpec.levelCount ?? 1}
              onChange={(nextLc) => patchGameSpec({ lifecycle: nextLc }, true)}
              onTestSequence={(startAt) => {
                if (startAt === "credits") {
                  setShellPhase("credits");
                } else {
                  gameRuntimeRef.current?.restart();
                  setShellPhase(lifecycle.startMenu.enabled ? "menu" : "playing");
                }
              }}
            />
          </div>
        ) : workspaceTab === "game3d" ? (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {/* AI 3D Game Generator */}
            <div className="p-2.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] space-y-2">
              <div className="text-[11px] font-medium text-[var(--ui-ink)] flex items-center justify-between gap-1.5">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                  Generador 3D Multi-IA
                </span>
                <button
                  type="button"
                  onClick={onOpenAiModal}
                  className="px-1.5 py-0.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[9px] font-mono text-[var(--ui-accent)] cursor-pointer truncate max-w-[120px]"
                >
                  {AI_PROVIDER_META[aiSettings.provider].badge}
                </button>
              </div>
              <input
                type="text"
                placeholder="Ej: RPG de fantasía, recta drag, fútbol 3D o metroidvania..."
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] placeholder:text-[var(--ui-muted)]"
              />
              <button
                type="button"
                disabled={aiBusy}
                onClick={handleAiGenerateGame3D}
                className="w-full h-7 px-2.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer"
              >
                {aiBusy ? "Generando mundo 3D..." : "Construir mundo desde prompt / brief"}
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Catálogo 3D · 64 Géneros Listos
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const kit = GAME3D_GENRE_CATALOG[Math.floor(Math.random() * GAME3D_GENRE_CATALOG.length)];
                    const biomes = Object.keys(GAME3D_BIOMES) as Game3DBiome[];
                    const terrains: Game3DTerrainType[] = ["hills", "plains", "craters", "island", "rough"];
                    const rndBiome = biomes[Math.floor(Math.random() * biomes.length)];
                    const rndTerrain = terrains[Math.floor(Math.random() * terrains.length)];
                    patchGameSpec(
                      {
                        ...kit.spec,
                        biome: kit.spec.mode === "naval" || kit.spec.mode === "pesca" || kit.spec.mode === "submarino" ? "oceano" : rndBiome,
                        terrainType: rndTerrain,
                        seed: Math.floor(Math.random() * 9999) + 10,
                      },
                      true
                    );
                    setStatusMsg(`Sorpresa 3D: ${kit.name} (${rndBiome})`);
                  }}
                  className="h-6 px-2 text-[10px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-accent)] flex items-center gap-1 cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" />
                  Sorpréndeme
                </button>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--ui-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={genreSearch}
                  onChange={(e) => setGenreSearch(e.target.value)}
                  placeholder="Buscar género (fps, looter, rts, tenis...)"
                  className="w-full h-7 pl-7 pr-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] placeholder:text-[var(--ui-muted)] focus:outline-none focus:border-[var(--ui-accent)]"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {GAME3D_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGenreCat(cat)}
                    className={`px-1.5 py-0.5 text-[10px] rounded border cursor-pointer ${
                      genreCat === cat
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                        : "bg-[var(--ui-surface)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
                {GAME3D_GENRE_CATALOG.filter((kit) => {
                  const meta = GAME_MODES.find((gm) => gm.id === kit.spec.mode);
                  if (genreCat !== "Todos" && meta?.cat !== genreCat) return false;
                  const q = genreSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    kit.name.toLowerCase().includes(q) ||
                    kit.subtitle.toLowerCase().includes(q) ||
                    String(kit.spec.mode || "").toLowerCase().includes(q)
                  );
                }).map((kit) => {
                  const active =
                    gameSpec.mode === kit.spec.mode &&
                    (!kit.spec.trackShape || kit.spec.trackShape === (gameSpec.trackShape ?? "technical-gp"));
                  return (
                    <button
                      key={kit.id}
                      type="button"
                      onClick={() => {
                        patchGameSpec(
                          {
                            ...kit.spec,
                            seed: Math.floor(Math.random() * 9000) + 10,
                          },
                          true
                        );
                        setStatusMsg(`Plantilla 3D cargada: ${kit.name}`);
                      }}
                      title={kit.subtitle}
                      className={`px-2 py-1.5 rounded border text-left cursor-pointer ${
                        active
                          ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                          : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      <div className="text-[11px] font-medium truncate">
                        {kit.name.split(" · ")[0]}
                      </div>
                      <div className="text-[9px] text-[var(--ui-muted)] truncate">
                        {kit.name.split(" · ")[1] || kit.spec.biome}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-[var(--ui-border)]">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Modo de motor 3D ({GAME_MODES.length})
              </span>
              <div className="space-y-1 max-h-56 overflow-y-auto pr-0.5">
                {GAME_MODES.filter((gm) => {
                  if (genreCat !== "Todos" && gm.cat !== genreCat) return false;
                  const q = genreSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    gm.label.toLowerCase().includes(q) ||
                    gm.hint.toLowerCase().includes(q) ||
                    gm.id.toLowerCase().includes(q)
                  );
                }).map((gm) => (
                  <button
                    key={gm.id}
                    type="button"
                    onClick={() => patchGameSpec({ mode: gm.id }, true)}
                    className={`w-full px-2.5 py-1.5 rounded border text-left cursor-pointer ${
                      gameSpec.mode === gm.id
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                        : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    <div className="text-[12px] font-medium">{gm.label}</div>
                    <div className="text-[10px] text-[var(--ui-muted)] mt-0.5">{gm.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--ui-border)]">
              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ui-muted)]">Bioma / Ambientación</span>
                <select
                  value={gameSpec.biome}
                  onChange={(e) => patchGameSpec({ biome: e.target.value as Game3DBiome }, true)}
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {(Object.keys(GAME3D_BIOMES) as Game3DBiome[]).map((b) => (
                    <option key={b} value={b}>
                      {GAME3D_BIOMES[b].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ui-muted)]">Topografía del terreno</span>
                <select
                  value={gameSpec.terrainType}
                  onChange={(e) =>
                    patchGameSpec({ terrainType: e.target.value as Game3DTerrainType }, true)
                  }
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {TERRAIN_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              {gameSpec.mode === "carrera" && (
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--ui-accent)]">Diseño de pista / circuito</span>
                  <select
                    value={gameSpec.trackShape ?? "technical-gp"}
                    onChange={(e) =>
                      patchGameSpec({ trackShape: e.target.value as Game3DTrackShape }, true)
                    }
                    className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  >
                    {TRACK_SHAPES.map((ts) => (
                      <option key={ts.id} value={ts.id}>
                        {ts.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ui-muted)]">Arma principal</span>
                <select
                  value={gameSpec.weapon}
                  onChange={(e) => patchGameSpec({ weapon: e.target.value as Game3DWeapon }, true)}
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {WEAPON_OPTIONS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--ui-border)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Biblioteca de Prefabs 3D ({PREFAB_3D_LIBRARY.length})
                </span>
                <span className="text-[9px] font-mono text-[var(--ui-accent)]">Auto-Juego</span>
              </div>
              <div className="grid grid-cols-2 gap-1 max-h-44 overflow-y-auto pr-0.5">
                {PREFAB_3D_LIBRARY.map((pf) => (
                  <button
                    key={pf.id}
                    type="button"
                    onClick={() => addPrefabAssembly3D(pf.id)}
                    title={pf.description}
                    className="px-2 py-1.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] text-left cursor-pointer"
                  >
                    <div className="text-[10px] font-medium text-[var(--ui-ink)] truncate">
                      + {pf.name}
                    </div>
                    <div className="text-[9px] font-mono text-[var(--ui-muted)] truncate">
                      {pf.category}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="p-3.5 border-b border-[var(--ui-border)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Escenario arquitectónico
                </span>
                <span className="font-mono-num text-[10px] text-[var(--ui-muted)]">{spec.shortLabel}</span>
              </div>
              <select
                value={s3d.preset}
                onChange={(e) => patchScene3D({ preset: e.target.value as Scene3DPresetId }, true)}
                className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                {PRESET_LABELS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="p-3.5 border-b border-[var(--ui-border)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Modelador paramétrico (13 ops)
                </span>
                <Plus className="w-3.5 h-3.5 text-[var(--ui-muted)]" />
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
                {PARAMETRIC_SHAPES.map((sh) => (
                  <button
                    key={sh.kind}
                    type="button"
                    onClick={() => addCustomObject(sh.kind)}
                    className="h-7 px-2 text-[11px] text-left truncate bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    + {sh.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1 pt-1">
                <button
                  type="button"
                  onClick={() => loadModelerKit("clockwork")}
                  className="h-6 px-1.5 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-accent)] truncate cursor-pointer"
                >
                  Kit Mecánico
                </button>
                <button
                  type="button"
                  onClick={() => loadModelerKit("orbital")}
                  className="h-6 px-1.5 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[#38BDF8] truncate cursor-pointer"
                >
                  Kit Orbital
                </button>
                <button
                  type="button"
                  onClick={() => loadModelerKit("monolith")}
                  className="h-6 px-1.5 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] truncate cursor-pointer"
                >
                  Kit Monolito
                </button>
              </div>
              <div className="pt-1.5 border-t border-[var(--ui-border)]">
                <input
                  ref={glbInputRef}
                  type="file"
                  accept=".glb,.gltf"
                  onChange={handleUploadGlb}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => glbInputRef.current?.click()}
                  className="w-full h-7 px-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                  Importar Modelo 3D (.GLB / .glTF)
                </button>
              </div>
            </div>

            <div className="p-3.5 border-b border-[var(--ui-border)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Biblioteca Prefabs 3D ({PREFAB_3D_LIBRARY.length})
                </span>
                <Box className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
              </div>
              <div className="flex flex-wrap gap-1">
                {(["Todas", "Vehículos", "Personajes & Jefes", "Arquitectura", "Naturaleza", "Armas & Botín"] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPrefabCat(cat)}
                      className={`h-5 px-1.5 rounded text-[9px] border cursor-pointer ${
                        prefabCat === cat
                          ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] border-[var(--ui-accent)] font-semibold"
                          : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                      }`}
                    >
                      {cat.split(" ")[0]}
                    </button>
                  )
                )}
              </div>
              <div className="grid grid-cols-2 gap-1 max-h-36 overflow-y-auto pr-0.5">
                {PREFAB_3D_LIBRARY.filter(
                  (pf) => prefabCat === "Todas" || pf.category === prefabCat
                ).map((pf) => (
                  <button
                    key={pf.id}
                    type="button"
                    onClick={() => addPrefabAssembly3D(pf.id)}
                    title={pf.description}
                    className="h-7 px-2 text-[10px] text-left truncate bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    + {pf.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              <div className="px-1.5 py-1 text-[11px] font-medium text-[var(--ui-muted)] flex items-center justify-between">
                <span>Piezas de escena ({s3d.customObjects.length})</span>
                <Layers className="w-3.5 h-3.5" />
              </div>
              {s3d.customObjects.length === 0 ? (
                <p className="px-1.5 text-[11px] text-[var(--ui-muted)] leading-relaxed">
                  Añade engranajes, tornos, extrusiones o relieves; luego actívalos también dentro del Motor de Juegos 3D.
                </p>
              ) : (
                s3d.customObjects.map((obj) => (
                  <div
                    key={obj.id}
                    onClick={() => setSelectedObjId(obj.id)}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded border cursor-pointer ${
                      selectedObj?.id === obj.id
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                        : "bg-[var(--ui-surface-2)] border-transparent text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    <span className="text-[12px] truncate">{obj.name}</span>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateCustomObject(obj);
                        }}
                        title="Duplicar pieza"
                        className="p-1 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeCustomObject(obj.id);
                        }}
                        className="p-1 text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </aside>

      {/* Center WebGL Viewport Stage (Zero backdrop-filter over WebGL) */}
      <main
        ref={stageWrapRef}
        className="relative min-w-0 min-h-0 flex flex-col items-center justify-center bg-[var(--ui-bg)] overflow-hidden"
      >
        {workspaceTab === "game3d" && (
          <div
            style={{ width: stageBounds.w }}
            className="mb-2 flex items-center justify-between bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded px-3 py-1.5 text-[11px] font-mono-num"
          >
            <div className="flex items-center gap-3.5 overflow-hidden">
              <span className="text-[var(--ui-ink)] font-sans font-medium truncate max-w-[160px]">
                {gameSpec.title}
              </span>
              {hudSnap.totalStages > 1 && (
                <span className="text-[var(--ui-muted)]">
                  Fase {hudSnap.stage}/{hudSnap.totalStages}
                </span>
              )}
              <span className="text-[var(--ui-ink)]">
                HP <span className={hudSnap.hp < 35 ? "text-[#D16D4A]" : "text-[var(--ui-accent)]"}>{hudSnap.hp}</span>
              </span>
              <span className="text-[var(--ui-accent)]">PTS {hudSnap.score}</span>
              {(gameSpec.mode === "plataformas" || gameSpec.mode === "parkour") && (
                <span className="text-[var(--ui-muted)]">
                  Orbes {hudSnap.collected}/{hudSnap.totalCollectibles}
                </span>
              )}
              {(gameSpec.mode === "fps" ||
                gameSpec.mode === "arena" ||
                gameSpec.mode === "supervivencia" ||
                gameSpec.mode === "jefe" ||
                gameSpec.mode === "lucha" ||
                gameSpec.mode === "mecha" ||
                gameSpec.mode === "zombis" ||
                gameSpec.mode === "francotirador") && (
                <span className="text-[var(--ui-muted)]">
                  {gameSpec.mode === "francotirador" && hudSnap.sniperScoped ? "MIRA x2.5 · " : ""}
                  Oleada {hudSnap.wave} · Hostiles {hudSnap.enemiesAlive}
                </span>
              )}
              {(gameSpec.mode === "tanques" || gameSpec.mode === "naval") && (
                <span className="text-[var(--ui-muted)]">
                  {hudSnap.speedKmh} km/h · Hostiles {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "skate" && (
                <span className="text-[var(--ui-muted)]">
                  Combo x{hudSnap.trickCombo ?? 0} · Orbes {hudSnap.collected}/{hudSnap.totalCollectibles}
                </span>
              )}
              {gameSpec.mode === "golf" && (
                <span className="text-[var(--ui-muted)]">
                  Golpes {hudSnap.strokes ?? 0} · Bandera {hudSnap.collected}/{hudSnap.totalCollectibles}
                </span>
              )}
              {gameSpec.mode === "cocina" && (
                <span className="text-[var(--ui-muted)]">
                  Pedidos {hudSnap.ordersDone ?? 0}/{hudSnap.ordersTarget ?? 4}
                </span>
              )}
              {gameSpec.mode === "minijuegos" && (
                <span className="text-[var(--ui-muted)]">
                  Aros {hudSnap.partyRingsDone ?? 0}/{hudSnap.partyRingsTarget ?? 10}
                </span>
              )}
              {gameSpec.mode === "cartas" && (
                <span className="text-[var(--ui-muted)]">
                  Maná {hudSnap.mana ?? 0}/{hudSnap.maxMana ?? 10} · Líder {hudSnap.enemyLeaderHp ?? 0} HP
                </span>
              )}
              {gameSpec.mode === "gestion" && (
                <span className="text-[var(--ui-muted)]">
                  Oro {hudSnap.cityGold ?? 0} · Edificios {hudSnap.buildingsBuilt ?? 0}/{hudSnap.buildingsTarget ?? 4}
                </span>
              )}
              {gameSpec.mode === "pesca" && (
                <span className="text-[var(--ui-muted)]">
                  Capturas {hudSnap.fishCaught ?? 0}/{hudSnap.fishTarget ?? 5}
                </span>
              )}
              {gameSpec.mode === "rpg" && (
                <span className="text-[var(--ui-muted)]">
                  Niv {hudSnap.level} · XP {hudSnap.xp} · Enemigos {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "vuelo" && (
                <span className="text-[var(--ui-muted)]">
                  Aros {hudSnap.collected}/{hudSnap.totalCollectibles} · Drones {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "deportes" && (
                <span className="text-[var(--ui-muted)]">
                  Marcador {hudSnap.goalScorePlayer} - {hudSnap.goalScoreAi}
                </span>
              )}
              {gameSpec.mode === "puzle" && (
                <span className="text-[var(--ui-muted)]">
                  Placas {hudSnap.puzzleSolved}/{hudSnap.puzzleTotal}
                </span>
              )}
              {gameSpec.mode === "estrategia" && (
                <span className="text-[var(--ui-muted)]">
                  Bases {hudSnap.basesCaptured}/{hudSnap.basesTotal} · Torretas {hudSnap.turretsActive}/4
                </span>
              )}
              {gameSpec.mode === "ritmo" && (
                <span className="text-[var(--ui-muted)]">
                  Combo x{hudSnap.rhythmCombo} · Notas {hudSnap.rhythmHits}/{hudSnap.rhythmTarget}
                </span>
              )}
              {gameSpec.mode === "metroidvania" && (
                <span className="text-[var(--ui-muted)]">
                  {hudSnap.hasKey ? "Llave Maestra OK" : "Sin Llave"} · Hostiles {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "construccion" && (
                <span className="text-[var(--ui-muted)]">
                  Bloques {hudSnap.blocksInventory} · Colocados {hudSnap.blocksPlaced} · Balizas {hudSnap.collected}/{hudSnap.totalCollectibles}
                </span>
              )}
              {gameSpec.mode === "fisica" && (
                <span className="text-[var(--ui-muted)]">
                  Bloques {hudSnap.blocksDestroyed} · Objetivos {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "carrera" && (
                <span className="text-[var(--ui-muted)]">
                  Vuelta {hudSnap.lap}/{hudSnap.totalLaps} · {hudSnap.speedKmh} km/h
                </span>
              )}
              {(gameSpec.mode === "exploracion" || gameSpec.mode === "horror") && (
                <span className="text-[var(--ui-muted)]">
                  {gameSpec.mode === "horror" ? "Sellos" : "Reliquias"} {hudSnap.collected}/{hudSnap.totalCollectibles}
                </span>
              )}
              {gameSpec.mode === "defensa" && (
                <span className="text-[var(--ui-muted)]">
                  Reactor {hudSnap.reactorHp}/{hudSnap.reactorMaxHp} · Torretas {hudSnap.turretsActive}/4 · Oleada {hudSnap.wave}
                </span>
              )}
              {gameSpec.mode === "sigilo" && (
                <span className="text-[var(--ui-muted)]">
                  Terminales {hudSnap.terminalsHacked}/{hudSnap.terminalsTotal} · Alerta {hudSnap.stealthAlert}%
                </span>
              )}
              {gameSpec.mode === "roguelike" && (
                <span className="text-[var(--ui-muted)]">
                  Orbes {hudSnap.collected}/{hudSnap.totalCollectibles} · Hostiles {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "battle-royale" && (
                <span className="text-[var(--ui-muted)]">
                  Zona {Math.round(hudSnap.stormRadius)}m · Rivales {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "moba" && (
                <span className="text-[var(--ui-muted)]">
                  Nexo {hudSnap.nexusHp} vs {hudSnap.enemyNexusHp} · Torretas {hudSnap.turretsActive}/4
                </span>
              )}
              {gameSpec.mode === "hack-slash" && (
                <span className="text-[var(--ui-muted)]">
                  Combo x{hudSnap.comboCount} · Oleada {hudSnap.wave} · Hostiles {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "shootemup" && (
                <span className="text-[var(--ui-muted)]">
                  Oleada {hudSnap.wave} · Naves {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "runner" && (
                <span className="text-[var(--ui-muted)]">
                  {Math.round(hudSnap.distanceMeters)}/{hudSnap.targetMeters} m · Monedas {hudSnap.collected}
                </span>
              )}
              {gameSpec.mode === "simulacion" && (
                <span className="text-[var(--ui-muted)]">
                  Cosecha {hudSnap.plotsHarvested}/{hudSnap.plotsTotal}
                </span>
              )}
              {gameSpec.mode === "aventura-grafica" && (
                <span className="text-[var(--ui-muted)]">
                  Pistas {hudSnap.cluesFound}/{hudSnap.cluesTotal}
                </span>
              )}
              {gameSpec.mode === "arcade" && (
                <span className="text-[var(--ui-muted)]">
                  Orbes {hudSnap.collected}/{hudSnap.totalCollectibles}
                  {hudSnap.powerOrbTimer > 0 ? ` · PODER ${Math.ceil(hudSnap.powerOrbTimer)}s` : ""}
                </span>
              )}
              {gameSpec.mode === "tactico" && (
                <span className="text-[var(--ui-muted)]">
                  Hostiles {hudSnap.enemiesAlive} · Aliados {hudSnap.turretsActive}/4
                </span>
              )}
              {(gameSpec.mode === "tps" || gameSpec.mode === "accion-aventura") && (
                <span className="text-[var(--ui-muted)]">
                  Orbes {hudSnap.collected}/{hudSnap.totalCollectibles} · Hostiles {hudSnap.enemiesAlive}
                </span>
              )}
              {(gameSpec.mode === "looter-shooter" || gameSpec.mode === "roguelike-looter") && (
                <span className="text-[var(--ui-muted)]">
                  Arma {hudSnap.weaponTier ?? "Común"} · Botín {hudSnap.lootCollected ?? 0} · Hostiles {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "mmorpg" && (
                <span className="text-[var(--ui-muted)]">
                  Niv {hudSnap.level} · Aliados {hudSnap.alliesAlive ?? 0} · Hostiles {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "survival-horror" && (
                <span className="text-[var(--ui-muted)]">
                  Batería {Math.round(hudSnap.lanternBattery ?? 100)}% · Orbes {hudSnap.collected}/{hudSnap.totalCollectibles}
                </span>
              )}
              {(gameSpec.mode === "rts" || gameSpec.mode === "estrategia-4x") && (
                <span className="text-[var(--ui-muted)]">
                  Sectores {hudSnap.sectorsCaptured ?? 0} · Energía {Math.round(hudSnap.rtsEnergy ?? 0)} · Aliados {hudSnap.alliesAlive ?? 0}
                </span>
              )}
              {gameSpec.mode === "couch-coop" && (
                <span className="text-[var(--ui-muted)]">
                  J2 HP {hudSnap.p2Hp ?? 100} · Hostiles {hudSnap.enemiesAlive}
                </span>
              )}
              {gameSpec.mode === "snake3d" && (
                <span className="text-[var(--ui-muted)]">
                  Longitud {hudSnap.snakeLen ?? 3}
                </span>
              )}
              {gameSpec.mode === "pinball" && (
                <span className="text-[var(--ui-muted)]">
                  Mesa {hudSnap.pinballScore ?? hudSnap.score} PTS
                </span>
              )}
              {gameSpec.mode === "bowling" && (
                <span className="text-[var(--ui-muted)]">
                  Bolos {hudSnap.pinsDown ?? 0}/10
                </span>
              )}
              {gameSpec.mode === "drift" && (
                <span className="text-[var(--ui-muted)]">
                  Drift {hudSnap.driftScore ?? 0} · {hudSnap.speedKmh} km/h
                </span>
              )}
              {gameSpec.mode === "boxeo" && (
                <span className="text-[var(--ui-muted)]">
                  Rivales {hudSnap.enemiesAlive} · Combo x{hudSnap.comboCount}
                </span>
              )}
              {gameSpec.mode === "tenis" && (
                <span className="text-[var(--ui-muted)]">
                  Set {hudSnap.tennisScoreP ?? 0} - {hudSnap.tennisScoreAi ?? 0}
                </span>
              )}
              {gameSpec.mode === "paracaidas" && (
                <span className="text-[var(--ui-muted)]">
                  {hudSnap.parachuteOpen ? "Paracaídas ABIERTO" : "Caída libre"} · Aros {hudSnap.collected}/{hudSnap.totalCollectibles}
                </span>
              )}
              {gameSpec.mode === "submarino" && (
                <span className="text-[var(--ui-muted)]">
                  Profundidad {Math.round(hudSnap.subDepth ?? 0)}m · Orbes {hudSnap.collected}/{hudSnap.totalCollectibles}
                </span>
              )}
              {gameSpec.mode === "alpinismo" && (
                <span className="text-[var(--ui-muted)]">
                  Altura {Math.round(hudSnap.climbMeters ?? 0)}m · Banderas {hudSnap.collected}/{hudSnap.totalCollectibles}
                </span>
              )}
              {gameSpec.mode === "tren" && (
                <span className="text-[var(--ui-muted)]">
                  Velocidad {Math.round(hudSnap.trainSpeed ?? 0)} km/h · Estaciones {hudSnap.collected}/{hudSnap.totalCollectibles}
                </span>
              )}
              {gameSpec.mode === "caballos" && (
                <span className="text-[var(--ui-muted)]">
                  Vallas {hudSnap.hurdlesCleared ?? 0}/{hudSnap.totalCollectibles}
                </span>
              )}
              {gameSpec.mode === "ajedrez3d" && (
                <span className="text-[var(--ui-muted)]">
                  Capturas {hudSnap.chessCaptures ?? 0} · Piezas {hudSnap.enemiesAlive}
                </span>
              )}
              {hudSnap.hintText && (
                <span className="text-[var(--ui-accent)] font-sans truncate max-w-[180px]">
                  {hudSnap.hintText}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[var(--ui-muted)]">{hudSnap.fps} FPS</span>
              <button
                type="button"
                onClick={() => setShowTouchPad((t) => !t)}
                className={`h-6 px-2 flex items-center gap-1 rounded border cursor-pointer ${
                  showTouchPad
                    ? "bg-[var(--ui-accent)] border-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                    : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                }`}
                title="Mostrar cruceta y botones táctiles para móvil/tablet"
              >
                <Smartphone className="w-3 h-3" />
                Táctil
              </button>
              {lifecycle.startMenu.enabled && (
                <button
                  type="button"
                  onClick={() => setShellPhase("menu")}
                  className="h-6 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                >
                  Menú
                </button>
              )}
              <button
                type="button"
                onClick={() => patchGameSpec({ sfxEnabled: !gameSpec.sfxEnabled })}
                className="p-1 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                title={gameSpec.sfxEnabled ? "Silenciar audio" : "Activar audio"}
              >
                {gameSpec.sfxEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShellPhase("playing");
                  gameRuntimeRef.current?.restart();
                }}
                className="h-6 px-2 flex items-center gap-1 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] hover:bg-[var(--ui-border)] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reiniciar
              </button>
            </div>
          </div>
        )}

        <div
          style={{ width: stageBounds.w, height: stageBounds.h }}
          className="relative border border-[var(--ui-border)] shadow-2xl bg-[#0B0C10] overflow-hidden"
        >
          {workspaceTab === "roundtable" ? (
            <div className="w-full h-full p-6 overflow-y-auto flex flex-col justify-between bg-[var(--ui-surface)]">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--ui-border)] pb-3">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--ui-accent)]">
                      Mesa Redonda · Auditoría 3D
                    </div>
                    <h3 className="text-[18px] font-semibold text-[var(--ui-ink)] mt-0.5">
                      {gameSpec.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => patchScene3D({ workspaceTab: "game3d" })}
                    className="h-8 px-4 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-[12px] font-semibold cursor-pointer"
                  >
                    Jugar en Vivo
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {agentAudits.map((a) => (
                    <div
                      key={a.agent}
                      className="p-3 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-[var(--ui-ink)]">{a.agent}</span>
                        <span className={a.ok ? "text-emerald-400" : "text-amber-400"}>
                          {a.ok ? "ÓPTIMO" : "MEJORABLE"}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--ui-muted)] leading-relaxed">{a.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 p-3.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface)] flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenAiModal}
                  className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[10px] font-mono text-[var(--ui-accent)] cursor-pointer shrink-0"
                >
                  {AI_PROVIDER_META[aiSettings.provider].badge}
                </button>
                <input
                  type="text"
                  placeholder="Instrucción para que los 7 agentes reconstruyan el mundo 3D con IA..."
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="flex-1 h-8 px-2.5 text-[12px] bg-[var(--ui-bg)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] placeholder:text-[var(--ui-muted)]"
                />
                <button
                  type="button"
                  disabled={aiBusy}
                  onClick={handleAiGenerateGame3D}
                  className="h-8 px-4 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-[12px] font-semibold cursor-pointer disabled:opacity-40"
                >
                  {aiBusy ? "Generando..." : "Ejecutar IA 3D"}
                </button>
              </div>
            </div>
          ) : workspaceTab === "game3d" ? (
            <>
              <div ref={gameHostRef} className="w-full h-full" />
              <canvas
                ref={gameHudCanvasRef}
                width={stageBounds.w}
                height={stageBounds.h}
                className="pointer-events-none absolute inset-0 w-full h-full"
              />
              <GameShellOverlay
                phase={shellPhase}
                lifecycle={lifecycle}
                activeSlot={activeCutscene}
                mediaMap={mediaMap}
                webtoon={project.webtoon}
                controlsHint="WASD Mover · Espacio Saltar · Shift Dash/Turbo · E Torreta/Hackear · Click/F Disparar · R Reiniciar"
                onStartFromMenu={() => {
                  gameRuntimeRef.current?.restart();
                  const hasIntro = triggerCutscenes3D("inicio", "playing");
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
                  gameRuntimeRef.current?.restart();
                  setShellPhase(lifecycle.startMenu.enabled ? "menu" : "playing");
                }}
              />
              {showTouchPad && shellPhase === "playing" && (
                <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex items-end justify-between select-none">
                  <div className="pointer-events-auto grid grid-cols-3 gap-1.5 touch-none">
                    <div />
                    <button
                      type="button"
                      onPointerDown={() => gameRuntimeRef.current?.setVirtualKey("KeyW", true)}
                      onPointerUp={() => gameRuntimeRef.current?.setVirtualKey("KeyW", false)}
                      onPointerLeave={() => gameRuntimeRef.current?.setVirtualKey("KeyW", false)}
                      onPointerCancel={() => gameRuntimeRef.current?.setVirtualKey("KeyW", false)}
                      className="w-11 h-11 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] font-bold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      ↑
                    </button>
                    <div />
                    <button
                      type="button"
                      onPointerDown={() => gameRuntimeRef.current?.setVirtualKey("KeyA", true)}
                      onPointerUp={() => gameRuntimeRef.current?.setVirtualKey("KeyA", false)}
                      onPointerLeave={() => gameRuntimeRef.current?.setVirtualKey("KeyA", false)}
                      onPointerCancel={() => gameRuntimeRef.current?.setVirtualKey("KeyA", false)}
                      className="w-11 h-11 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] font-bold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => gameRuntimeRef.current?.setVirtualKey("KeyS", true)}
                      onPointerUp={() => gameRuntimeRef.current?.setVirtualKey("KeyS", false)}
                      onPointerLeave={() => gameRuntimeRef.current?.setVirtualKey("KeyS", false)}
                      onPointerCancel={() => gameRuntimeRef.current?.setVirtualKey("KeyS", false)}
                      className="w-11 h-11 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] font-bold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => gameRuntimeRef.current?.setVirtualKey("KeyD", true)}
                      onPointerUp={() => gameRuntimeRef.current?.setVirtualKey("KeyD", false)}
                      onPointerLeave={() => gameRuntimeRef.current?.setVirtualKey("KeyD", false)}
                      onPointerCancel={() => gameRuntimeRef.current?.setVirtualKey("KeyD", false)}
                      className="w-11 h-11 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] font-bold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      →
                    </button>
                  </div>
                  <div className="pointer-events-auto flex items-center gap-2 touch-none">
                    <button
                      type="button"
                      onPointerDown={() => gameRuntimeRef.current?.triggerVirtualAction("interact")}
                      className="h-11 px-3 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] text-[11px] font-semibold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      Acción [E]
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => gameRuntimeRef.current?.triggerVirtualAction("shoot")}
                      className="h-11 px-3 rounded-md bg-[var(--ui-surface)]/90 border border-[var(--ui-border)] text-[var(--ui-ink)] text-[11px] font-semibold active:bg-[var(--ui-accent)] active:text-[var(--ui-accent-ink)] touch-none"
                    >
                      Disparar
                    </button>
                    <button
                      type="button"
                      onPointerDown={() => gameRuntimeRef.current?.triggerVirtualAction("jump")}
                      className="h-11 px-3.5 rounded-md bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-[11px] font-bold touch-none"
                    >
                      Saltar
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div ref={modelerHostRef} className="w-full h-full" />
          )}
        </div>

        {/* Bottom Dock */}
        {workspaceTab === "modeler" ? (
          <div className="pointer-events-auto absolute bottom-4 left-1/2 -translate-x-1/2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded-md shadow-xl px-3 py-1.5 flex items-center gap-2 max-w-[95%] flex-wrap justify-center">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="p-1.5 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] hover:bg-white cursor-pointer"
              title={isPlaying ? "Pausar cámara" : "Reproducir trayectoria"}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>

            <div className="flex items-center gap-1 border-l border-[var(--ui-border)] pl-2">
              <button
                type="button"
                onClick={() => setGizmoMode("translate")}
                title="Mover pieza (W)"
                className={`h-7 px-2 flex items-center gap-1 rounded text-[10px] border cursor-pointer ${
                  gizmoMode === "translate"
                    ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] border-[var(--ui-accent)] font-semibold"
                    : "bg-[var(--ui-surface-2)] text-[var(--ui-muted)] border-[var(--ui-border)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <Move className="w-3 h-3" /> Mover
              </button>
              <button
                type="button"
                onClick={() => setGizmoMode("rotate")}
                title="Rotar pieza (E)"
                className={`h-7 px-2 flex items-center gap-1 rounded text-[10px] border cursor-pointer ${
                  gizmoMode === "rotate"
                    ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] border-[var(--ui-accent)] font-semibold"
                    : "bg-[var(--ui-surface-2)] text-[var(--ui-muted)] border-[var(--ui-border)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <RotateCw className="w-3 h-3" /> Rotar
              </button>
              <button
                type="button"
                onClick={() => setGizmoMode("scale")}
                title="Escalar pieza (R)"
                className={`h-7 px-2 flex items-center gap-1 rounded text-[10px] border cursor-pointer ${
                  gizmoMode === "scale"
                    ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] border-[var(--ui-accent)] font-semibold"
                    : "bg-[var(--ui-surface-2)] text-[var(--ui-muted)] border-[var(--ui-border)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <Maximize2 className="w-3 h-3" /> Escalar
              </button>
              <button
                type="button"
                onClick={() => setSnapEnabled((s) => !s)}
                title="Imantar rejilla (0.25u / 15°)"
                className={`h-7 px-2 rounded text-[10px] border cursor-pointer ${
                  snapEnabled
                    ? "bg-[var(--ui-surface-2)] text-[var(--ui-accent)] border-[var(--ui-accent)] font-semibold"
                    : "bg-[var(--ui-surface-2)] text-[var(--ui-muted)] border-[var(--ui-border)] hover:text-[var(--ui-ink)]"
                }`}
              >
                Snap
              </button>
              {selectedObjId && (
                <button
                  type="button"
                  onClick={() => setSelectedObjId(null)}
                  title="Deseleccionar pieza (Esc)"
                  className="h-7 px-2 rounded text-[10px] bg-[var(--ui-surface-2)] text-[var(--ui-muted)] border border-[var(--ui-border)] hover:text-[var(--ui-ink)] cursor-pointer"
                >
                  Soltar
                </button>
              )}
            </div>

            {!dockCollapsed && (
              <>
                <select
                  value={s3d.cameraMotion}
                  onChange={(e) => {
                    const m = e.target.value as Scene3DMotionId;
                    patchScene3D({ cameraMotion: m });
                    if (m === "manual") setIsPlaying(false);
                  }}
                  className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {MOTION_LABELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    animProgressRef.current = 0;
                    if (cameraRef.current && controlsRef.current) {
                      cameraRef.current.position.set(3.2, 2.1, 4.0);
                      controlsRef.current.target.set(0, 0.9, 0);
                      controlsRef.current.update();
                    }
                  }}
                  title="Restablecer cámara"
                  className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="p-1 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
              title={dockCollapsed ? "Expandir controles" : "Colapsar controles"}
            >
              {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        ) : (
          <div className="mt-2 text-[11px] text-[var(--ui-muted)] font-mono-num">
            WASD Mover · Espacio Saltar · Shift Dash/Turbo · E Torreta/Hackear · Arrastrar vista · Click/F Disparar · 1-4 Armas · R Reiniciar
          </div>
        )}
      </main>

      {/* Right Inspector */}
      <aside className="border-l border-[var(--ui-border)] bg-[var(--ui-surface)] overflow-y-auto p-4 space-y-4">
        {workspaceTab === "game3d" || workspaceTab === "roundtable" ? (
          <>
            <div className="space-y-2.5">
              <div className="text-[11px] font-medium text-[var(--ui-muted)] flex items-center justify-between">
                <span>Parámetros del Mundo & Física</span>
                <Cpu className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
              </div>

              <input
                type="text"
                value={gameSpec.title}
                onChange={(e) => patchGameSpec({ title: e.target.value })}
                className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              />

              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ui-muted)]">Perfil de rendimiento GPU/CPU</span>
                <select
                  value={gameSpec.quality}
                  onChange={(e) => patchGameSpec({ quality: e.target.value as Game3DQuality }, true)}
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  <option value="balanced">Equilibrada (Optimizada CPU i5 / 60fps)</option>
                  <option value="high">Alta fidelidad (Sombras 2K + HiDPI)</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] text-[var(--ui-muted)]">Música procedural WebAudio</span>
                <select
                  value={gameSpec.musicPreset}
                  onChange={(e) => patchGameSpec({ musicPreset: e.target.value as GameMusicPreset })}
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {MUSIC_OPTIONS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2 text-[10px] text-[var(--ui-muted)]">
                <label className="space-y-1">
                  <span>Enemigos ({gameSpec.enemyCount})</span>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    step={1}
                    value={gameSpec.enemyCount}
                    onChange={(e) => patchGameSpec({ enemyCount: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </label>
                <label className="space-y-1">
                  <span>Torres Voxel ({gameSpec.structureCount})</span>
                  <input
                    type="range"
                    min={0}
                    max={9}
                    step={1}
                    value={gameSpec.structureCount}
                    onChange={(e) => patchGameSpec({ structureCount: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] text-[var(--ui-muted)]">
                <label className="space-y-1">
                  <span>Orbes ({gameSpec.collectibleCount})</span>
                  <input
                    type="range"
                    min={0}
                    max={26}
                    step={2}
                    value={gameSpec.collectibleCount}
                    onChange={(e) => patchGameSpec({ collectibleCount: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </label>
                <label className="space-y-1">
                  <span>Relieve ({gameSpec.heightScale.toFixed(1)})</span>
                  <input
                    type="range"
                    min={0.5}
                    max={10}
                    step={0.5}
                    value={gameSpec.heightScale}
                    onChange={(e) => patchGameSpec({ heightScale: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] text-[var(--ui-muted)]">
                <label className="space-y-1">
                  <span>Velocidad ({gameSpec.playerSpeed.toFixed(1)})</span>
                  <input
                    type="range"
                    min={6}
                    max={18}
                    step={0.5}
                    value={gameSpec.playerSpeed}
                    onChange={(e) => patchGameSpec({ playerSpeed: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </label>
                <label className="space-y-1">
                  <span>Salto ({gameSpec.playerJump.toFixed(1)})</span>
                  <input
                    type="range"
                    min={8}
                    max={22}
                    step={0.5}
                    value={gameSpec.playerJump}
                    onChange={(e) => patchGameSpec({ playerJump: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </label>
              </div>

              <div className="space-y-1.5 pt-1 text-[11px] text-[var(--ui-ink)]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gameSpec.waterEnabled}
                    onChange={(e) => patchGameSpec({ waterEnabled: e.target.checked })}
                  />
                  Plano de agua / lava en terreno
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gameSpec.doubleJump}
                    onChange={(e) => patchGameSpec({ doubleJump: e.target.checked })}
                  />
                  Doble salto aéreo habilitado
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gameSpec.includeCustomObjects}
                    onChange={(e) => patchGameSpec({ includeCustomObjects: e.target.checked })}
                  />
                  Integrar piezas del Modelador ({s3d.customObjects.length})
                </label>
              </div>

              <div className="pt-2.5 border-t border-[var(--ui-border)] space-y-2">
                <div className="text-[11px] font-medium text-[var(--ui-accent)]">
                  Juego Completo (Campaña & Reglas)
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] text-[var(--ui-muted)]">
                  <label className="space-y-1">
                    <span>Fases ({gameSpec.levelCount ?? 1})</span>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={gameSpec.levelCount ?? 1}
                      onChange={(e) => patchGameSpec({ levelCount: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Gravedad ({(gameSpec.gravityScale ?? 1).toFixed(1)}x)</span>
                    <input
                      type="range"
                      min={0.4}
                      max={2.0}
                      step={0.1}
                      value={gameSpec.gravityScale ?? 1}
                      onChange={(e) => patchGameSpec({ gravityScale: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-[10px] text-[var(--ui-muted)]">Condición de victoria</span>
                  <select
                    value={gameSpec.winCondition ?? "auto"}
                    onChange={(e) =>
                      patchGameSpec({
                        winCondition: e.target.value as Game3DSpec["winCondition"],
                      })
                    }
                    className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  >
                    <option value="auto">Automática por género</option>
                    <option value="score">Alcanzar puntuación objetivo</option>
                    <option value="collect">Recoger todos los orbes</option>
                    <option value="survive">Eliminar todos los hostiles</option>
                  </select>
                </label>

                {(gameSpec.mode === "rpg" ||
                  gameSpec.mode === "simulacion" ||
                  gameSpec.mode === "aventura-grafica") && (
                  <label className="block space-y-1 text-[10px] text-[var(--ui-muted)]">
                    <span>NPCs con diálogo ({gameSpec.npcCount ?? 2})</span>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={gameSpec.npcCount ?? 2}
                      onChange={(e) => patchGameSpec({ npcCount: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </label>
                )}

                <div className="pt-2 border-t border-[var(--ui-border)] space-y-1.5">
                  <div className="text-[10px] font-medium text-[var(--ui-muted)]">
                    Loops de Música & SFX Rápido
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {MUSIC_LOOP_LIBRARY.slice(0, 4).map((lp) => (
                      <button
                        key={lp.id}
                        type="button"
                        onClick={() => {
                          patchGameSpec({ musicPreset: lp.gamePreset }, true);
                          setStatusMsg(`Tema "${lp.name}" aplicado al juego 3D.`);
                        }}
                        className={`h-6 px-1.5 rounded border text-[10px] truncate text-left cursor-pointer ${
                          gameSpec.musicPreset === lp.gamePreset
                            ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                            : "bg-[var(--ui-bg)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                        }`}
                      >
                        ♪ {lp.name}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {SFX_LIBRARY.slice(0, 6).map((sfx) => (
                      <button
                        key={sfx.id}
                        type="button"
                        onClick={() => gameAudio.playSfx(sfx.id)}
                        className="h-6 px-1.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[9px] text-[var(--ui-ink)] truncate cursor-pointer"
                      >
                        ▶ {sfx.label.split(" ")[0]}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const extraLines = [
                        ...(project.forges?.narraforge.scenes
                          .map((sc) => sc.dialogueLine || sc.summary)
                          .filter(Boolean) || []),
                        ...NARRA_ASSET_LIBRARY.map((n) => n.rpgLine).filter(Boolean) as string[],
                      ];
                      patchGameSpec(
                        {
                          dialogueLines: Array.from(
                            new Set([...(gameSpec.dialogueLines || []), ...extraLines])
                          ),
                        },
                        true
                      );
                      setStatusMsg("Diálogos de NarraForge y Biblioteca importados a los NPCs 3D.");
                    }}
                    className="w-full h-7 px-2 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[10px] text-[var(--ui-ink)] cursor-pointer"
                  >
                    + Importar Diálogos de NarraForge / Biblioteca
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-2.5">
              <div className="text-[11px] font-medium text-[var(--ui-muted)]">
                Iluminación y Atmósfera PBR
              </div>
              <select
                value={s3d.lightingMood}
                onChange={(e) =>
                  patchScene3D({ lightingMood: e.target.value as Scene3DLightingMood }, true)
                }
                className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                {LIGHTING_LABELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--ui-muted)]">
                <label className="space-y-1">
                  <span>Fondo estudio</span>
                  <input
                    type="color"
                    value={s3d.backdropColor}
                    onChange={(e) => patchScene3D({ backdropColor: e.target.value })}
                    className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span>Metal / Acento</span>
                  <input
                    type="color"
                    value={s3d.accentColor}
                    onChange={(e) => patchScene3D({ accentColor: e.target.value })}
                    className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[var(--ui-muted)]">Exposición</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">{s3d.exposure.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.8}
                    step={0.05}
                    value={s3d.exposure}
                    onChange={(e) => patchScene3D({ exposure: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[var(--ui-muted)]">Duración clip</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">{s3d.durationSec.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={15}
                    step={0.5}
                    value={s3d.durationSec}
                    onChange={(e) => patchScene3D({ durationSec: Number(e.target.value) })}
                    className="w-full studio-slider"
                  />
                </div>
              </div>
            </div>

            {selectedObj && (
              <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
                <div className="text-[11px] font-medium text-[var(--ui-accent)] flex items-center justify-between gap-2">
                  <span className="truncate">Propiedades · {selectedObj.name}</span>
                  <span className="text-[9px] font-mono text-[var(--ui-muted)]">W/E/R Gizmo</span>
                </div>

                {selectedObj.kind === "glb" && (
                  <div className="p-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[10px] text-[var(--ui-ink)] flex items-center justify-between gap-2">
                    <span className="truncate">Malla .GLB: {selectedObj.glbName || selectedObj.name}</span>
                    <span className="text-[9px] font-mono text-[var(--ui-accent)]">PBR + Anim</span>
                  </div>
                )}

                {selectedSchema && selectedSchema.fields.length > 0 && (
                  <div className="p-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] space-y-2">
                    {selectedSchema.fields.map((f) => {
                      const val = selectedObj.params?.[f.key] ?? f.def;
                      if (f.kind === "select" && f.options) {
                        return (
                          <label key={f.key} className="block space-y-1 text-[10px] text-[var(--ui-muted)]">
                            <span>{f.label}</span>
                            <select
                              value={String(val)}
                              onChange={(e) => patchObjectParam(selectedObj.id, f.key, e.target.value)}
                              className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                            >
                              {f.options.map((op) => (
                                <option key={op.id} value={op.id}>
                                  {op.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        );
                      }
                      const numVal = Number(val);
                      return (
                        <div key={f.key} className="space-y-0.5 text-[10px] text-[var(--ui-muted)]">
                          <div className="flex justify-between">
                            <span>{f.label}</span>
                            <span className="font-mono-num text-[var(--ui-ink)]">
                              {Number.isInteger(f.step ?? 1) ? numVal : numVal.toFixed(2)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={numVal}
                            onChange={(e) => patchObjectParam(selectedObj.id, f.key, Number(e.target.value))}
                            className="w-full studio-slider"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5 text-[10px] text-[var(--ui-muted)]">
                  {(["x", "y", "z"] as const).map((axis) => (
                    <label key={axis} className="space-y-1">
                      <span>
                        Pos {axis.toUpperCase()} ({selectedObj[axis].toFixed(1)})
                      </span>
                      <input
                        type="range"
                        min={-2.8}
                        max={2.8}
                        step={0.1}
                        value={selectedObj[axis]}
                        onChange={(e) => patchCustomObject(selectedObj.id, { [axis]: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[10px] text-[var(--ui-muted)]">
                  <label className="space-y-1">
                    <span>Escala ({selectedObj.scale.toFixed(2)})</span>
                    <input
                      type="range"
                      min={0.2}
                      max={2.4}
                      step={0.05}
                      value={selectedObj.scale}
                      onChange={(e) => patchCustomObject(selectedObj.id, { scale: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Rotación Y ({selectedObj.rotY.toFixed(1)})</span>
                    <input
                      type="range"
                      min={-3.14}
                      max={3.14}
                      step={0.1}
                      value={selectedObj.rotY}
                      onChange={(e) => patchCustomObject(selectedObj.id, { rotY: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </label>
                </div>

                {selectedObj.kind !== "glb" && (
                  <>
                    <div className="space-y-1.5">
                      <label className="block space-y-1 text-[11px] text-[var(--ui-muted)]">
                        <span>Textura procedural de superficie</span>
                        <select
                          value={selectedObj.textureKind || ""}
                          onChange={(e) =>
                            patchCustomObject(selectedObj.id, {
                              textureKind: e.target.value as ProceduralTextureKind,
                            })
                          }
                          className="w-full h-8 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                        >
                          {PROCEDURAL_TEXTURE_OPTIONS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      {selectedObj.textureKind && (
                        <button
                          type="button"
                          onClick={handleSendTextureToGraphic}
                          className="w-full h-7 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                        >
                          Enviar textura PNG 1024px a Gráfico
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--ui-muted)]">
                      <label className="space-y-1">
                        <span>Color material</span>
                        <input
                          type="color"
                          value={selectedObj.color}
                          onChange={(e) => patchCustomObject(selectedObj.id, { color: e.target.value })}
                          className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                        />
                      </label>
                      <label className="space-y-1">
                        <span>Rugosidad ({selectedObj.roughness.toFixed(2)})</span>
                        <input
                          type="range"
                          min={0.05}
                          max={1}
                          step={0.05}
                          value={selectedObj.roughness}
                          onChange={(e) => patchCustomObject(selectedObj.id, { roughness: Number(e.target.value) })}
                          className="w-full studio-slider mt-2"
                        />
                      </label>
                    </div>
                    <label className="block space-y-1 text-[10px] text-[var(--ui-muted)]">
                      <span>Metalidad ({Math.round(selectedObj.metalness * 100)}%)</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={selectedObj.metalness}
                        onChange={(e) => patchCustomObject(selectedObj.id, { metalness: Number(e.target.value) })}
                        className="w-full studio-slider"
                      />
                    </label>
                  </>
                )}
              </div>
            )}
          </>
        )}

        {/* Direct Pipeline to PubliForge Studios */}
        <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
          <div className="text-[11px] font-medium text-[var(--ui-muted)]">
            Integración directa en campaña
          </div>

          <button
            type="button"
            disabled={isRecording}
            onClick={handleCaptureGraphic}
            className="w-full h-8 px-3 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] rounded disabled:opacity-40 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Capturar PNG a Lámina gráfica
          </button>

          <button
            type="button"
            disabled={isRecording}
            onClick={handleCaptureWebtoon}
            className="w-full h-8 px-3 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Capturar PNG a Viñeta Webtoon
          </button>

          <button
            type="button"
            disabled={isRecording}
            onClick={handleRecordClip}
            className="w-full h-8 px-3 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" />
            {isRecording ? "Grabando clip WebM..." : "Grabar clip 3D / Gameplay a Vídeo"}
          </button>
        </div>

        <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
          <div className="text-[11px] font-medium text-[var(--ui-muted)]">
            Exportación autónoma y mallas
          </div>
          {workspaceTab === "game3d" || workspaceTab === "roundtable" ? (
            <button
              type="button"
              onClick={() => handleExport3D("gamehtml")}
              className="w-full h-8 flex items-center justify-center gap-1.5 text-[12px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" /> Exportar Juego 3D (.HTML jugable)
            </button>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => handleExport3D("obj")}
                className="h-8 flex items-center justify-center gap-1 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                <Download className="w-3 h-3" /> .OBJ
              </button>
              <button
                type="button"
                onClick={() => handleExport3D("stl")}
                className="h-8 flex items-center justify-center gap-1 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                <Download className="w-3 h-3" /> .STL
              </button>
              <button
                type="button"
                onClick={() => handleExport3D("html")}
                className="h-8 flex items-center justify-center gap-1 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                <Globe className="w-3 h-3" /> .HTML
              </button>
            </div>
          )}
        </div>

        {statusMsg && (
          <p className="text-[11px] text-[var(--ui-muted)] leading-relaxed">{statusMsg}</p>
        )}
      </aside>
    </div>
  );
}

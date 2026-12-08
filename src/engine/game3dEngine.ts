import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { fbm2d, mulberry32 } from "./proceduralTextures";
import { buildParametricGeometry } from "./parametric3d";
import { createThreeProceduralTexture } from "./proceduralTextures";
import { gameAudio } from "./gameAudio";
import {
  createForjasAvatarGroup,
  createForjasPetGroup,
  type AvatarRig,
  type PetRig,
  type ResourceTracker,
} from "./forjasParty3d";
import type {
  ForjasPartyState,
  Game3DBiome,
  Game3DSpec,
  Game3DWeapon,
  MediaAsset,
  Scene3DObjectSpec,
} from "../types/studio";
import {
  ARCHITECTURAL_FLAT_MODES,
  buildGenreScenery,
  createGenreEnemyGroup,
  createGenreFloorTexture,
  ENCLOSED_NO_SCATTER_MODES,
  NO_RING_COINS_MODES,
  PERIMETER_SCATTER_MODES,
  VOXEL_TOWER_MODES,
  type SceneryDynamicRefs,
} from "./game3dScenarios";

export interface Game3DHudSnapshot {
  hp: number;
  maxHp: number;
  score: number;
  collected: number;
  totalCollectibles: number;
  enemiesAlive: number;
  enemiesTotal: number;
  wave: number;
  stage: number;
  totalStages: number;
  lap: number;
  totalLaps: number;
  checkpointIdx: number;
  totalCheckpoints: number;
  blocksDestroyed: number;
  blocksPlaced: number;
  blocksInventory: number;
  speedKmh: number;
  reactorHp: number;
  reactorMaxHp: number;
  turretsActive: number;
  terminalsHacked: number;
  terminalsTotal: number;
  stealthAlert: number;
  goalScorePlayer: number;
  goalScoreAi: number;
  puzzleSolved: number;
  puzzleTotal: number;
  basesCaptured: number;
  basesTotal: number;
  rhythmCombo: number;
  rhythmHits: number;
  rhythmTarget: number;
  hasKey: boolean;
  xp: number;
  level: number;
  stormRadius: number;
  nexusHp: number;
  nexusMaxHp: number;
  enemyNexusHp: number;
  comboCount: number;
  plotsHarvested: number;
  plotsTotal: number;
  cluesFound: number;
  cluesTotal: number;
  distanceMeters: number;
  targetMeters: number;
  powerOrbTimer: number;
  ordersDone?: number;
  ordersTarget?: number;
  strokes?: number;
  buildingsBuilt?: number;
  buildingsTarget?: number;
  cityGold?: number;
  fishCaught?: number;
  fishTarget?: number;
  mana?: number;
  maxMana?: number;
  enemyLeaderHp?: number;
  partyRingsDone?: number;
  partyRingsTarget?: number;
  trickCombo?: number;
  sniperScoped?: boolean;
  snakeLen?: number;
  pinballScore?: number;
  pinsDown?: number;
  driftScore?: number;
  tennisScoreP?: number;
  tennisScoreAi?: number;
  subDepth?: number;
  climbMeters?: number;
  trainSpeed?: number;
  hurdlesCleared?: number;
  chessCaptures?: number;
  parachuteOpen?: boolean;
  weaponTier?: string;
  lootCollected?: number;
  alliesAlive?: number;
  sectorsCaptured?: number;
  rtsEnergy?: number;
  p2Hp?: number;
  lanternBattery?: number;
  hintText: string;
  weapon: Game3DWeapon;
  state: "playing" | "won" | "dead";
  fps: number;
}

interface BiomeVisual {
  label: string;
  skyTop: string;
  skyHorizon: string;
  fog: string;
  fogDensity: number;
  groundLow: string;
  groundMid: string;
  groundHigh: string;
  water: string;
  sun: string;
  hemiSky: string;
  hemiGround: string;
  propKind: "pine" | "spire" | "pillar" | "crystal" | "cactus";
  propColor: string;
  propAccent: string;
}

export const GAME3D_BIOMES: Record<Game3DBiome, BiomeVisual> = {
  industrial: {
    label: "Complejo Industrial",
    skyTop: "#0B0E14",
    skyHorizon: "#1B2230",
    fog: "#161C27",
    fogDensity: 0.011,
    groundLow: "#1D222B",
    groundMid: "#2A313E",
    groundHigh: "#424B5C",
    water: "#1C354D",
    sun: "#FFF1D6",
    hemiSky: "#A8C0E8",
    hemiGround: "#151820",
    propKind: "pillar",
    propColor: "#2C3340",
    propAccent: "#C8A464",
  },
  bosque: {
    label: "Bosque Alpino",
    skyTop: "#132238",
    skyHorizon: "#3E5D75",
    fog: "#334E63",
    fogDensity: 0.01,
    groundLow: "#263B27",
    groundMid: "#365433",
    groundHigh: "#5E5A4E",
    water: "#1E4E68",
    sun: "#FFF4DC",
    hemiSky: "#C4DCFA",
    hemiGround: "#1E261B",
    propKind: "pine",
    propColor: "#244D2B",
    propAccent: "#4A3525",
  },
  ciudad: {
    label: "Metrópolis Nocturna",
    skyTop: "#06080E",
    skyHorizon: "#131926",
    fog: "#0E131D",
    fogDensity: 0.012,
    groundLow: "#13161E",
    groundMid: "#1B202B",
    groundHigh: "#2D3445",
    water: "#12243B",
    sun: "#DBEAFE",
    hemiSky: "#6B88B8",
    hemiGround: "#0B0D12",
    propKind: "pillar",
    propColor: "#1A202C",
    propAccent: "#4C7CF3",
  },
  volcan: {
    label: "Caldera Basáltica",
    skyTop: "#140908",
    skyHorizon: "#3B1710",
    fog: "#2B110C",
    fogDensity: 0.012,
    groundLow: "#1C1414",
    groundMid: "#2F2220",
    groundHigh: "#4E3832",
    water: "#D94E1F",
    sun: "#FFAE70",
    hemiSky: "#FF8B5E",
    hemiGround: "#180B09",
    propKind: "spire",
    propColor: "#261E1D",
    propAccent: "#E05226",
  },
  espacio: {
    label: "Sector Orbital",
    skyTop: "#040508",
    skyHorizon: "#0F1422",
    fog: "#090D16",
    fogDensity: 0.009,
    groundLow: "#1A1E29",
    groundMid: "#262D3D",
    groundHigh: "#3E485E",
    water: "#203459",
    sun: "#E0EAFF",
    hemiSky: "#8BA6D9",
    hemiGround: "#0A0C12",
    propKind: "crystal",
    propColor: "#3A4E7A",
    propAccent: "#7CA2FF",
  },
  desierto: {
    label: "Dunas & Monolitos",
    skyTop: "#2B2219",
    skyHorizon: "#7A5E42",
    fog: "#664E38",
    fogDensity: 0.009,
    groundLow: "#785D40",
    groundMid: "#9B7B54",
    groundHigh: "#B8956A",
    water: "#2F6673",
    sun: "#FFE8C2",
    hemiSky: "#F3D3A6",
    hemiGround: "#3B2D1F",
    propKind: "cactus",
    propColor: "#46633B",
    propAccent: "#C8A464",
  },
  nieve: {
    label: "Glaciar Ártico",
    skyTop: "#1C293B",
    skyHorizon: "#6B829E",
    fog: "#5A6F88",
    fogDensity: 0.01,
    groundLow: "#607085",
    groundMid: "#A2B4C7",
    groundHigh: "#D6E2EE",
    water: "#1C3F59",
    sun: "#FFFFFF",
    hemiSky: "#D9ECFF",
    hemiGround: "#334252",
    propKind: "pine",
    propColor: "#9AB0C4",
    propAccent: "#3B4A59",
  },
  oceano: {
    label: "Archipiélago Oceánico",
    skyTop: "#0B2942",
    skyHorizon: "#388E9C",
    fog: "#1F5D70",
    fogDensity: 0.0085,
    groundLow: "#756950",
    groundMid: "#B8A67D",
    groundHigh: "#4D8B55",
    water: "#0EA5E9",
    sun: "#FFF7D6",
    hemiSky: "#BAE6FD",
    hemiGround: "#0F3D52",
    propKind: "crystal",
    propColor: "#14B8A6",
    propAccent: "#FDE047",
  },
  selva: {
    label: "Selva Bioluminescente",
    skyTop: "#061C14",
    skyHorizon: "#164A35",
    fog: "#0E3324",
    fogDensity: 0.013,
    groundLow: "#132A19",
    groundMid: "#214D2B",
    groundHigh: "#3E7A38",
    water: "#0D5C54",
    sun: "#D9F99D",
    hemiSky: "#86EFAC",
    hemiGround: "#09170E",
    propKind: "pine",
    propColor: "#15803D",
    propAccent: "#34D399",
  },
  ciberpunk: {
    label: "Distrito Ciberpunk",
    skyTop: "#090414",
    skyHorizon: "#241042",
    fog: "#160A2B",
    fogDensity: 0.012,
    groundLow: "#0E0F1A",
    groundMid: "#191B2E",
    groundHigh: "#2D2A4A",
    water: "#0891B2",
    sun: "#F472B6",
    hemiSky: "#22D3EE",
    hemiGround: "#1E1033",
    propKind: "pillar",
    propColor: "#1E1B4B",
    propAccent: "#EC4899",
  },
  ruinas: {
    label: "Ruinas Ancestrales",
    skyTop: "#1F1815",
    skyHorizon: "#5C4332",
    fog: "#423024",
    fogDensity: 0.01,
    groundLow: "#4A3B2C",
    groundMid: "#7A6248",
    groundHigh: "#A88D6D",
    water: "#265952",
    sun: "#FDE68A",
    hemiSky: "#FCD34D",
    hemiGround: "#291E16",
    propKind: "pillar",
    propColor: "#8C7458",
    propAccent: "#D97706",
  },
  abismo: {
    label: "Abismo Cósmico",
    skyTop: "#050208",
    skyHorizon: "#260814",
    fog: "#14040C",
    fogDensity: 0.014,
    groundLow: "#120912",
    groundMid: "#241122",
    groundHigh: "#3D1833",
    water: "#9D174D",
    sun: "#FB7185",
    hemiSky: "#F43F5E",
    hemiGround: "#080308",
    propKind: "spire",
    propColor: "#3B0764",
    propAccent: "#F43F5E",
  },
};

interface VoxelBlock {
  id: number;
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vy: number;
  hp: number;
  maxHp: number;
  kind: "wood" | "stone" | "metal" | "glass" | "explosive";
  falling: boolean;
  alive: boolean;
}

interface EnemyActor {
  group: THREE.Group;
  visionCone?: THREE.Mesh;
  type: "sentinel" | "crawler" | "drone" | "juggernaut";
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  homeX: number;
  homeZ: number;
  facingYaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  canShoot: boolean;
  shootCd: number;
  hitFlash: number;
  alive: boolean;
  bobPhase: number;
}

interface Projectile3D {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fromEnemy: boolean;
  damage: number;
  splashRadius: number;
  gravity: number;
  life: number;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  active: boolean;
}

// Reusable scratch math objects (Zero GC inside render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

export class Game3DRuntime {
  private host: HTMLElement;
  private hudCanvas: HTMLCanvasElement;
  private hudCtx: CanvasRenderingContext2D | null;
  private spec: Game3DSpec;
  private customObjects: Scene3DObjectSpec[];
  private onHud?: (snap: Game3DHudSnapshot) => void;
  private avatarConfig?: Partial<ForjasPartyState> & {
    armor?: string;
    accent?: string;
    visor?: string;
  };
  private mediaMap?: Map<string, MediaAsset>;
  private mixers: THREE.AnimationMixer[] = [];
  private glbObjects: THREE.Object3D[] = [];

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private pmrem!: THREE.PMREMGenerator;
  private envRT!: THREE.WebGLRenderTarget;
  private isSoftwareGl = false;

  private sunLight!: THREE.DirectionalLight;
  private flashLight: THREE.PointLight | null = null;
  private waterMesh: THREE.Mesh | null = null;
  private goalGroup: THREE.Group | null = null;
  private goalPos = new THREE.Vector3(0, 0, -24);
  private parkourMeshes: THREE.Mesh[] = [];
  private modeMeshes: THREE.Object3D[] = [];

  // Heightmap grid
  private gridRes = 56;
  private worldSpan = 120;
  private heightData = new Float32Array(1);

  // Shared geometries & materials for cleanup
  private sharedGeos: THREE.BufferGeometry[] = [];
  private sharedMats: THREE.Material[] = [];
  private sharedTextures: THREE.Texture[] = [];

  // Destructible blocks + spatial hash
  private blocks: VoxelBlock[] = [];
  private blockHash = new Map<string, VoxelBlock[]>();
  private blocksDestroyed = 0;
  private blocksPlaced = 0;
  private blocksInventory = 36;

  // Custom static colliders
  private staticBoxes: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }[] = [];

  // Actors & collectibles
  private playerGroup!: THREE.Group;
  private avatarRig: AvatarRig | null = null;
  private petRig: PetRig | null = null;
  private playerLegs: THREE.Object3D[] = [];
  private playerArms: THREE.Object3D[] = [];
  private meleeAnimTimer = 0;
  private viewModelGroup!: THREE.Group;
  private vehicleGroup: THREE.Group | null = null;
  private shipGroup: THREE.Group | null = null;
  private meleeArcMesh: THREE.Mesh | null = null;
  private muzzleFlash: THREE.Mesh | null = null;
  private muzzleTimer = 0;

  private enemies: EnemyActor[] = [];
  private collectibles: { group: THREE.Group; x: number; y: number; z: number; collected: boolean }[] = [];
  private checkpoints: { ring: THREE.Mesh; x: number; y: number; z: number; idx: number }[] = [];
  private boostPads: { mesh: THREE.Mesh; x: number; z: number }[] = [];
  private raceRivals: { group: THREE.Group; wpIdx: number; speed: number; x: number; z: number; yaw: number }[] = [];
  private projectiles: Projectile3D[] = [];
  private particlePool: Particle3D[] = [];

  // Mode-specific structures across all 31 genres
  private sceneryRefs: SceneryDynamicRefs = { eqBars: [], scrollingRibs: [], stormCylinder: null, sweeperBeams: [] };
  private tankTurret: THREE.Object3D | null = null;
  private sniperScoped = false;
  private waterBuoys: { mesh: THREE.Mesh; x: number; z: number; hit: boolean }[] = [];
  private skateCoins: { mesh: THREE.Mesh; x: number; y: number; z: number; taken: boolean }[] = [];
  private trickCombo = 0;
  private trickAirSpin = 0;
  private golfBall: { mesh: THREE.Mesh; x: number; y: number; z: number; vx: number; vy: number; vz: number } | null = null;
  private golfStrokes = 0;
  private kitchenStations: { group: THREE.Group; orb: THREE.Mesh; x: number; z: number; kind: "prep" | "cook" | "serve" }[] = [];
  private carriedDish: "raw" | "cooked" | null = null;
  private ordersDone = 0;
  private readonly ordersTarget = 5;
  private partyRings: { mesh: THREE.Mesh; x: number; z: number; taken: boolean }[] = [];
  private partyRingsDone = 0;
  private cardMana = 100;
  private readonly maxCardMana = 100;
  private allySummons: { mesh: THREE.Mesh; x: number; z: number; hp: number; cd: number; alive: boolean }[] = [];
  private enemyLeader: { group: THREE.Group; core: THREE.Mesh; x: number; z: number; hp: number; maxHp: number } | null = null;
  private cityPlots: { group: THREE.Group; mesh: THREE.Mesh; x: number; z: number; built: boolean }[] = [];
  private buildingsBuilt = 0;
  private cityGold = 120;
  private cityGoldTimer = 0;
  private fishNodes: { mesh: THREE.Mesh; x: number; z: number; phase: number; caught: boolean }[] = [];
  private fishCaught = 0;
  private readonly fishTarget = 6;
  private reactorGroup: THREE.Group | null = null;
  private reactorHp = 250;
  private readonly reactorMaxHp = 250;
  private reactorAtkCd = 0;
  private turrets: { group: THREE.Group; head: THREE.Object3D; x: number; y: number; z: number; cd: number }[] = [];
  private terminals: { group: THREE.Group; screen: THREE.Mesh; x: number; y: number; z: number; hacked: boolean }[] = [];
  private relics: { group: THREE.Group; x: number; y: number; z: number; collected: boolean; label: string }[] = [];
  private npcs: { group: THREE.Group; marker: THREE.Mesh; x: number; y: number; z: number; talked: boolean; line: string }[] = [];
  private soccerBall: { mesh: THREE.Mesh; x: number; y: number; z: number; vx: number; vy: number; vz: number } | null = null;
  private goalScorePlayer = 0;
  private goalScoreAi = 0;
  private puzzleBoxes: { mesh: THREE.Mesh; x: number; y: number; z: number }[] = [];
  private puzzlePlates: { mesh: THREE.Mesh; x: number; y: number; z: number; active: boolean }[] = [];
  private captureBases: { group: THREE.Group; beam: THREE.Mesh; x: number; y: number; z: number; progress: number; captured: boolean }[] = [];
  private rhythmNotes: { mesh: THREE.Mesh; lane: number; z: number; hit: boolean; missed: boolean }[] = [];
  private rhythmReceptors: THREE.Mesh[] = [];
  private rhythmCombo = 0;
  private rhythmHits = 0;
  private readonly rhythmTarget = 18;
  private rhythmSpawnCd = 0.5;
  private keyOrb: { group: THREE.Group; x: number; y: number; z: number; collected: boolean } | null = null;
  private sealGate: THREE.Mesh | null = null;
  private hasKey = false;
  private xp = 0;
  private rpgLevel = 1;
  private npcsTalked = 0;
  private boostTimer = 0;
  private stealthAlert = 0;

  // New 10-genre mechanics state
  private shrines: { group: THREE.Group; crystal: THREE.Mesh; x: number; z: number; used: boolean; kind: "heal" | "power" | "speed" }[] = [];
  private rogueDamageMult = 1;
  private stormRadius = 36;
  private stormDmgCd = 0;
  private supplyChests: { group: THREE.Group; x: number; z: number; opened: boolean }[] = [];
  private enemyNexus: { group: THREE.Group; core: THREE.Mesh; x: number; z: number; hp: number; maxHp: number } | null = null;
  private allyNexus: { group: THREE.Group; core: THREE.Mesh; x: number; z: number; hp: number; maxHp: number } | null = null;
  private allyMinions: { mesh: THREE.Mesh; x: number; z: number; laneX: number; hp: number; cd: number; alive: boolean }[] = [];
  private minionSpawnCd = 0.6;
  private hackCombo = 0;
  private hackComboTimer = 0;
  private shmupWaveCd = 0.6;
  private runnerLane = 1;
  private runnerDistance = 0;
  private runnerTarget = 320;
  private runnerSpawnCd = 0.45;
  private runnerObstacles: { mesh: THREE.Mesh; lane: number; z: number; isCoin: boolean; hit: boolean }[] = [];
  private farmPlots: { group: THREE.Group; crop: THREE.Mesh; x: number; z: number; stage: number }[] = [];
  private plotsHarvested = 0;
  private farmCarry = 0;
  private clueNodes: { group: THREE.Group; beacon: THREE.Mesh; x: number; z: number; inspected: boolean; text: string }[] = [];
  private cluesFound = 0;
  private powerOrbs: { mesh: THREE.Mesh; x: number; z: number; taken: boolean }[] = [];
  private powerOrbTimer = 0;
  private tacticalUnits: { mesh: THREE.Mesh; x: number; z: number; cd: number }[] = [];
  private tacticalTurnCd = 0;

  // 12 New 3D Genre Mechanics State
  private snakeSegs: { mesh: THREE.Mesh; x: number; z: number }[] = [];
  private snakeTrail: { x: number; z: number }[] = [];
  private snakeFoods: { mesh: THREE.Mesh; x: number; z: number; taken: boolean }[] = [];
  private snakeLen = 4;
  private pinballBall: { mesh: THREE.Mesh; x: number; z: number; vx: number; vz: number; launched: boolean } | null = null;
  private pinballBumpers: { mesh: THREE.Mesh; x: number; z: number; r: number }[] = [];
  private pinballFlipperL: THREE.Object3D | null = null;
  private pinballFlipperR: THREE.Object3D | null = null;
  private pinballAngleL = 0.35;
  private pinballAngleR = -0.35;
  private pinballScore = 0;
  private bowlingPins: { mesh: THREE.Group; x: number; z: number; knocked: boolean; vx: number; vz: number }[] = [];
  private bowlingBall: { mesh: THREE.Mesh; x: number; z: number; vx: number; vz: number; rolling: boolean } | null = null;
  private bowlingThrowTimer = 0;
  private bowlingThrows = 0;
  private pinsDown = 0;
  private driftScore = 0;
  private boxingGloves: THREE.Mesh[] = [];
  private boxingPunchSide = 0;
  private tennisBall: { mesh: THREE.Mesh; x: number; y: number; z: number; vx: number; vy: number; vz: number } | null = null;
  private tennisScoreP = 0;
  private tennisScoreAi = 0;
  private tennisRacket: THREE.Mesh | null = null;
  private parachuteCanopy: THREE.Group | null = null;
  private parachuteOpen = false;
  private skyRings: { mesh: THREE.Mesh; x: number; y: number; z: number; passed: boolean }[] = [];
  private subDepth = 12;
  private subTreasures: { mesh: THREE.Mesh; x: number; y: number; z: number; taken: boolean }[] = [];
  private climbMeters = 0;
  private climbLedges: { x: number; y: number; z: number }[] = [];
  private trainAngle = 0;
  private trainSpeed = 0;
  private trainStations: { x: number; z: number; visited: boolean; marker: THREE.Mesh }[] = [];
  private stationsDone = 0;
  private horseHurdles: { mesh: THREE.Group; x: number; z: number; cleared: boolean }[] = [];
  private hurdlesCleared = 0;
  private horseLegs: THREE.Object3D[] = [];
  private chessPieces: { group: THREE.Group; side: "w" | "b"; kind: "K" | "Q" | "R" | "N" | "P"; col: number; row: number; alive: boolean }[] = [];
  private chessCursorCol = 4;
  private chessCursorRow = 6;
  private chessCursorMesh: THREE.Mesh | null = null;
  private chessSelectedIdx = -1;
  private chessCaptures = 0;
  private chessAiTimer = 0;
  private chessTurn: "w" | "b" = "w";

  // 9 Dedicated 40-Genre Mechanics State
  private weaponTier = "Común";
  private lootCollected = 0;
  private rtsEnergy = 80;
  private lanternBattery = 100;
  private p2Group: THREE.Group | null = null;
  private p2 = { x: 4, y: 0.1, z: 16, yaw: 0, hp: 100, shootCd: 0 };
  private batteryCrates: { mesh: THREE.Mesh; x: number; z: number; taken: boolean }[] = [];

  private hintText = "";
  private hintTimer = 0;

  // Physics catapult trajectory preview
  private trajectoryLine: THREE.Line | null = null;
  private catapultPower = 0.72;
  private catapultCharging = false;

  // Player state
  private player = {
    x: 0,
    y: 1.5,
    z: 20,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: -0.12,
    onGround: false,
    coyote: 0,
    jumpsLeft: 2,
    dashCd: 0,
    dashTimer: 0,
    shootCd: 0,
    invuln: 0,
    hp: 100,
    maxHp: 100,
    carSpeed: 0,
    carSteer: 0,
  };

  private weapon: Game3DWeapon;
  private score = 0;
  private collectedCount = 0;
  private enemiesTotal = 0;
  private wave = 1;
  private stage = 1;
  private totalStages = 1;
  private stageElapsed = 0;
  private lap = 1;
  private totalLaps = 3;
  private checkpointIdx = 0;
  private gameState: "playing" | "won" | "dead" = "playing";
  private shake = 0;
  private hitmarker = 0;
  private elapsed = 0;

  // Input & Loop
  private keys: Record<string, boolean> = {};
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private frameId = 0;
  private lastTime = performance.now();
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private paused = false;
  private destroyed = false;

  constructor(
    host: HTMLElement,
    hudCanvas: HTMLCanvasElement,
    spec: Game3DSpec,
    customObjects: Scene3DObjectSpec[],
    onHud?: (snap: Game3DHudSnapshot) => void,
    avatarConfig?: Partial<ForjasPartyState> & { armor?: string; accent?: string; visor?: string },
    mediaMap?: Map<string, MediaAsset>
  ) {
    this.host = host;
    this.hudCanvas = hudCanvas;
    this.hudCtx = hudCanvas.getContext("2d");
    this.spec = { ...spec };
    this.weapon = spec.weapon;
    this.customObjects = customObjects;
    this.onHud = onHud;
    this.avatarConfig = avatarConfig;
    this.mediaMap = mediaMap;
    this.totalStages = Math.max(1, Math.min(5, Math.round(spec.levelCount ?? 1)));
    this.totalLaps =
      spec.mode === "carrera" && spec.trackShape === "straight-drag" ? 1 : 3;

    this.initRenderer();
    this.buildWorld();
    this.bindEvents();
    this.updateAudio();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public getWebGLCanvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public renderOnce(): void {
    if (this.destroyed) return;
    this.renderer.render(this.scene, this.camera);
  }

  public resize(width: number, height: number): void {
    if (this.destroyed) return;
    const w = Math.max(240, Math.round(width));
    const h = Math.max(180, Math.round(height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.hudCanvas.width = w;
    this.hudCanvas.height = h;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.keys = {};
      this.draggingLook = false;
    }
  }

  public setVirtualKey(code: string, active: boolean): void {
    if (this.paused) return;
    this.keys[code] = active;
    if (active && code === "Space" && (this.spec.mode === "pinball" || this.spec.mode === "bowling" || this.spec.mode === "tenis" || this.spec.mode === "shootemup")) {
      this.fireWeapon();
    }
    if (active && this.spec.mode === "runner") {
      if (code === "KeyA" || code === "ArrowLeft") this.runnerLane = Math.max(0, this.runnerLane - 1);
      if (code === "KeyD" || code === "ArrowRight") this.runnerLane = Math.min(2, this.runnerLane + 1);
    }
    if (active && this.spec.mode === "paracaidas" && code === "Space") {
      this.parachuteOpen = !this.parachuteOpen;
      if (this.parachuteCanopy) this.parachuteCanopy.visible = this.parachuteOpen;
    }
  }

  public triggerVirtualAction(kind: "shoot" | "interact" | "jump"): void {
    if (this.paused) return;
    if (kind === "shoot") this.fireWeapon();
    else if (kind === "interact") this.handleModeInteract();
    else if (kind === "jump") {
      this.keys.Space = true;
      setTimeout(() => {
        this.keys.Space = false;
      }, 120);
    }
  }

  public updateAudio(): void {
    gameAudio.setMuted(!this.spec.sfxEnabled);
    if (this.spec.sfxEnabled && this.spec.musicPreset !== "none") {
      gameAudio.startMusic(this.spec.musicPreset);
    } else {
      gameAudio.stopMusic();
    }
  }

  public restart(): void {
    this.disposeDynamicEntities();
    this.score = 0;
    this.collectedCount = 0;
    this.blocksDestroyed = 0;
    this.blocksPlaced = 0;
    this.blocksInventory = 36;
    this.wave = 1;
    this.stage = 1;
    this.stageElapsed = 0;
    this.lap = 1;
    this.checkpointIdx = 0;
    this.reactorHp = this.reactorMaxHp;
    this.reactorAtkCd = 0;
    this.stealthAlert = 0;
    this.goalScorePlayer = 0;
    this.goalScoreAi = 0;
    this.rhythmCombo = 0;
    this.rhythmHits = 0;
    this.hasKey = false;
    this.xp = 0;
    this.rpgLevel = 1;
    this.npcsTalked = 0;
    this.boostTimer = 0;
    this.rogueDamageMult = 1;
    this.stormRadius = 36;
    this.stormDmgCd = 0;
    this.minionSpawnCd = 0.6;
    this.shmupWaveCd = 0.6;
    this.hackCombo = 0;
    this.hackComboTimer = 0;
    this.runnerLane = 1;
    this.runnerDistance = 0;
    this.runnerSpawnCd = 0.4;
    this.plotsHarvested = 0;
    this.farmCarry = 0;
    this.cluesFound = 0;
    this.powerOrbTimer = 0;
    this.tacticalTurnCd = 0;
    this.sniperScoped = false;
    if (this.camera) {
      this.camera.fov = 62;
      this.camera.updateProjectionMatrix();
    }
    this.trickCombo = 0;
    this.trickAirSpin = 0;
    this.golfStrokes = 0;
    this.carriedDish = null;
    this.ordersDone = 0;
    this.partyRingsDone = 0;
    this.cardMana = 100;
    this.buildingsBuilt = 0;
    this.cityGold = 120;
    this.cityGoldTimer = 0;
    this.fishCaught = 0;
    this.snakeLen = 4;
    this.snakeTrail = [];
    this.pinballScore = 0;
    this.pinballAngleL = 0.35;
    this.pinballAngleR = -0.35;
    this.bowlingThrowTimer = 0;
    this.bowlingThrows = 0;
    this.pinsDown = 0;
    this.driftScore = 0;
    this.boxingPunchSide = 0;
    this.tennisScoreP = 0;
    this.tennisScoreAi = 0;
    this.parachuteOpen = false;
    this.subDepth = 12;
    this.climbMeters = 0;
    this.trainAngle = Math.PI * 0.5;
    this.trainSpeed = 0;
    this.stationsDone = 0;
    this.hurdlesCleared = 0;
    this.chessCursorCol = 4;
    this.chessCursorRow = 6;
    this.chessSelectedIdx = -1;
    this.chessCaptures = 0;
    this.chessAiTimer = 0;
    this.chessTurn = "w";
    this.weaponTier = "Común";
    this.lootCollected = 0;
    this.rtsEnergy = 80;
    this.lanternBattery = 100;
    this.p2 = { x: 4, y: 0.1, z: 16, yaw: 0, hp: 100, shootCd: 0 };
    if (this.meleeArcMesh) this.meleeArcMesh.visible = false;
    this.hintText = "";
    this.hintTimer = 0;
    this.gameState = "playing";
    this.player.hp = 100;
    this.player.maxHp = 100;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.carSpeed = 0;
    this.player.invuln = 0;
    this.spawnWorldEntities();
    this.emitHud();
  }

  private completeStage(): void {
    if (this.gameState !== "playing") return;
    if (this.stage < this.totalStages) {
      this.stage++;
      this.score += 450;
      this.player.maxHp = 100 + (this.rpgLevel - 1) * 15;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 45);
      this.disposeDynamicEntities();
      this.collectedCount = 0;
      this.wave = 1;
      this.stageElapsed = 0;
      this.lap = 1;
      this.checkpointIdx = 0;
      this.reactorHp = this.reactorMaxHp;
      this.goalScorePlayer = 0;
      this.goalScoreAi = 0;
      this.rhythmCombo = 0;
      this.rhythmHits = 0;
      this.hasKey = false;
      this.npcsTalked = 0;
      this.stormRadius = 36;
      this.minionSpawnCd = 0.6;
      this.shmupWaveCd = 0.6;
      this.hackCombo = 0;
      this.runnerLane = 1;
      this.runnerDistance = 0;
      this.plotsHarvested = 0;
      this.farmCarry = 0;
      this.cluesFound = 0;
      this.powerOrbTimer = 0;
      this.trickCombo = 0;
      this.trickAirSpin = 0;
      this.golfStrokes = 0;
      this.carriedDish = null;
      this.ordersDone = 0;
      this.partyRingsDone = 0;
      this.cardMana = 100;
      this.buildingsBuilt = 0;
      this.cityGold = 120;
      this.cityGoldTimer = 0;
      this.fishCaught = 0;
      this.snakeLen = 4;
      this.snakeTrail = [];
      this.pinballScore = 0;
      this.bowlingThrowTimer = 0;
      this.bowlingThrows = 0;
      this.pinsDown = 0;
      this.driftScore = 0;
      this.tennisScoreP = 0;
      this.tennisScoreAi = 0;
      this.parachuteOpen = false;
      this.subDepth = 12;
      this.climbMeters = 0;
      this.trainAngle = Math.PI * 0.5;
      this.trainSpeed = 0;
      this.stationsDone = 0;
      this.hurdlesCleared = 0;
      this.chessSelectedIdx = -1;
      this.chessCaptures = 0;
      this.chessAiTimer = 0;
      this.chessTurn = "w";
      this.rtsEnergy = 80;
      this.lanternBattery = 100;
      this.p2 = { x: 4, y: 0.1, z: 16, yaw: 0, hp: 100, shootCd: 0 };
      if (this.meleeArcMesh) this.meleeArcMesh.visible = false;
      this.spawnWorldEntities();
      this.hintText = `¡Fase ${this.stage - 1} completada! Iniciando Fase ${this.stage}/${this.totalStages}`;
      this.hintTimer = 4.2;
      if (this.spec.sfxEnabled) gameAudio.playSfx("win");
      this.emitHud();
      return;
    }
    this.gameState = "won";
    this.score += 650;
    if (this.spec.sfxEnabled) gameAudio.playSfx("win");
  }

  private initRenderer() {
    // Hardware vs Software WebGL detection
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) {
      this.isSoftwareGl = true;
    } else {
      const ext = probe.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param) || "");
      probe.getExtension("WEBGL_lose_context")?.loseContext();
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    }

    const balanced = this.spec.quality !== "high";
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && !balanced,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    const maxDpr = this.isSoftwareGl ? 1 : balanced ? 1.25 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";

    this.host.innerHTML = "";
    this.host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.15, 220);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
  }

  private terrainY(x: number, z: number): number {
    const half = this.worldSpan * 0.5;
    const nx = ((x + half) / this.worldSpan) * this.gridRes;
    const nz = ((z + half) / this.worldSpan) * this.gridRes;
    const gx = Math.max(0, Math.min(this.gridRes - 1.001, nx));
    const gz = Math.max(0, Math.min(this.gridRes - 1.001, nz));
    const ix = Math.floor(gx);
    const iz = Math.floor(gz);
    const fx = gx - ix;
    const fz = gz - iz;
    const stride = this.gridRes + 1;
    const h00 = this.heightData[iz * stride + ix] || 0;
    const h10 = this.heightData[iz * stride + ix + 1] || 0;
    const h01 = this.heightData[(iz + 1) * stride + ix] || 0;
    const h11 = this.heightData[(iz + 1) * stride + ix + 1] || 0;
    const hx0 = h00 + (h10 - h00) * fx;
    const hx1 = h01 + (h11 - h01) * fx;
    return hx0 + (hx1 - hx0) * fz;
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.sharedGeos.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.sharedMats.push(m);
    return m;
  }

  private buildWorld() {
    const biome = GAME3D_BIOMES[this.spec.biome] || GAME3D_BIOMES.industrial;
    const balanced = this.spec.quality !== "high";

    const isHorror = this.spec.mode === "horror" || this.spec.mode === "survival-horror";
    this.scene.background = new THREE.Color(isHorror ? "#040508" : biome.skyTop);
    this.scene.fog = new THREE.FogExp2(
      isHorror ? "#05060A" : biome.fog,
      isHorror ? Math.max(biome.fogDensity, 0.044) : biome.fogDensity
    );

    // Sky dome gradient
    const skyGeo = this.trackGeo(new THREE.SphereGeometry(165, 24, 16));
    const skyPos = skyGeo.attributes.position;
    const skyCols = new Float32Array(skyPos.count * 3);
    const topC = new THREE.Color(isHorror ? "#040508" : biome.skyTop);
    const horC = new THREE.Color(isHorror ? "#0C0F18" : biome.skyHorizon);
    for (let i = 0; i < skyPos.count; i++) {
      const t = Math.max(0, Math.min(1, (skyPos.getY(i) + 15) / 140));
      _c1.copy(horC).lerp(topC, t);
      skyCols[i * 3] = _c1.r;
      skyCols[i * 3 + 1] = _c1.g;
      skyCols[i * 3 + 2] = _c1.b;
    }
    skyGeo.setAttribute("color", new THREE.BufferAttribute(skyCols, 3));
    const skyMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    );
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(skyMesh);

    // Celestial Sun / Moon disc + atmospheric halo aligned with light
    const sunDiscMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        color: biome.sun,
        transparent: true,
        opacity: isHorror ? 0.38 : 0.92,
        fog: false,
      })
    );
    const sunDisc = new THREE.Mesh(this.trackGeo(new THREE.CircleGeometry(6.5, 24)), sunDiscMat);
    sunDisc.position.set(78, 92, 62);
    sunDisc.lookAt(0, 0, 0);
    this.scene.add(sunDisc);

    const sunHalo = new THREE.Mesh(
      this.trackGeo(new THREE.CircleGeometry(18, 24)),
      this.trackMat(
        new THREE.MeshBasicMaterial({
          color: biome.sun,
          transparent: true,
          opacity: isHorror ? 0.06 : 0.14,
          fog: false,
        })
      )
    );
    sunHalo.position.set(77.5, 91.5, 61.5);
    sunHalo.lookAt(0, 0, 0);
    this.scene.add(sunHalo);

    // 3-point studio outdoor lighting rig (Hemi + Sun Shadow + Cool/Warm Rim Fill)
    const hemi = new THREE.HemisphereLight(
      biome.hemiSky,
      biome.hemiGround,
      isHorror ? 0.22 : 0.78
    );
    this.scene.add(hemi);

    const rimLight = new THREE.DirectionalLight(biome.propAccent, isHorror ? 0.25 : 0.55);
    rimLight.position.set(-30, 18, -28);
    this.scene.add(rimLight);

    const sun = new THREE.DirectionalLight(biome.sun, isHorror ? 0.42 : 2.35);
    sun.position.set(28, 42, 22);
    sun.castShadow = !this.isSoftwareGl;
    const smSize = balanced ? 1024 : 2048;
    sun.shadow.mapSize.set(smSize, smSize);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 110;
    const d = 34;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sunLight = sun;

    if (isHorror) {
      this.flashLight = new THREE.PointLight(0xfff1d6, 4.6, 26, 1.4);
      this.scene.add(this.flashLight);
    }

    // Heightmap terrain extending well beyond playable arena
    this.gridRes = balanced ? 56 : 80;
    this.worldSpan = Math.max(84, this.spec.worldSize * 1.45);
    const stride = this.gridRes + 1;
    this.heightData = new Float32Array(stride * stride);

    const isArchFlat = ARCHITECTURAL_FLAT_MODES.has(this.spec.mode);
    const isRally = this.spec.mode === "carrera" && this.spec.trackShape === "rally-offroad";
    const hScale = isArchFlat && !isRally
      ? 0
      : isRally
        ? Math.min(1.6, this.spec.heightScale * 0.35)
        : this.spec.mode === "fisica"
          ? Math.min(1.4, this.spec.heightScale * 0.25)
          : this.spec.mode === "vuelo"
            ? Math.max(5.5, this.spec.heightScale * 1.4)
            : this.spec.heightScale;

    const half = this.worldSpan * 0.5;
    const playRadius = this.spec.worldSize * 0.46;

    for (let iz = 0; iz <= this.gridRes; iz++) {
      for (let ix = 0; ix <= this.gridRes; ix++) {
        const x = (ix / this.gridRes - 0.5) * this.worldSpan;
        const z = (iz / this.gridRes - 0.5) * this.worldSpan;
        let y = 0;

        if (hScale > 0) {
          if (this.spec.terrainType === "plains") {
            y = fbm2d(x * 0.025, z * 0.025, 3, this.spec.seed) * hScale * 0.35;
          } else if (this.spec.terrainType === "craters") {
            const n = fbm2d(x * 0.04, z * 0.04, 4, this.spec.seed);
            const crater = Math.sin(Math.hypot(x * 0.14, z * 0.14)) * 0.5 + 0.5;
            y = (n * 0.6 + crater * 0.4) * hScale;
          } else if (this.spec.terrainType === "island") {
            const dist = Math.hypot(x, z) / playRadius;
            const falloff = Math.max(-0.4, 1 - dist * dist * 0.75);
            const n = fbm2d(x * 0.045, z * 0.045, 4, this.spec.seed);
            y = falloff * (1.4 + n * hScale);
          } else if (this.spec.terrainType === "rough") {
            y = (fbm2d(x * 0.065, z * 0.065, 5, this.spec.seed) - 0.35) * hScale * 1.45;
          } else {
            y = (fbm2d(x * 0.036, z * 0.036, 4, this.spec.seed) - 0.35) * hScale * 1.25;
          }
        }

        // Mode-specific topographic shaping
        if (this.spec.mode === "parkour" || this.spec.mode === "plataformas") {
          const edgeDist = Math.max(Math.abs(x), Math.abs(z));
          if (edgeDist > playRadius * 0.72) y += 4.5;
          else if (Math.hypot(x, z - 20) > 6.5) y = Math.min(y, -1.6);
        } else if (this.spec.mode === "jefe" || this.spec.mode === "arena") {
          const rDist = Math.hypot(x, z);
          if (rDist < 19) y *= 0.25;
          else y += Math.min(5, (rDist - 19) * 0.28);
        } else if (this.spec.mode === "fps" || this.spec.mode === "defensa" || this.spec.mode === "estrategia") {
          const rDist = Math.hypot(x, z);
          if (rDist < 22) y *= 0.15;
        } else if (this.spec.mode === "battle-royale") {
          // Flatten loot compound pads
          for (const [bx, bz] of [[-16, -12], [16, -12], [-16, 10], [16, 10]]) {
            if (Math.hypot(x - bx, z - bz) < 6.5) y *= 0.12;
          }
        } else if (!isArchFlat) {
          const edgeDist = Math.max(Math.abs(x), Math.abs(z));
          if (edgeDist > playRadius) {
            const rimFactor = (edgeDist - playRadius) / (half - playRadius);
            y += Math.pow(rimFactor, 1.5) * (this.spec.terrainType === "island" ? -4 : 6.5);
          }
        }

        // Flatten spawn and goal zones cleanly
        const dSpawn = Math.hypot(x - 0, z - 20);
        if (dSpawn < 8) {
          const k = Math.max(0, Math.min(1, (dSpawn - 3.5) / 4.5));
          y = y * k;
        }
        const dGoal = Math.hypot(x - 0, z + 24);
        if (dGoal < 7) {
          const k = Math.max(0, Math.min(1, (dGoal - 3) / 4));
          y = y * k + (1 - k) * (isArchFlat ? 0 : 0.6);
        }
        if (this.spec.mode === "naval" || this.spec.mode === "pesca") {
          const isShore = Math.hypot(x, z - 22) < 9 || Math.hypot(x, z + 26) < 8;
          y = isShore ? 0.45 : -2.25;
        } else if (this.spec.mode === "francotirador" && Math.hypot(x, z - 18) < 8) {
          y = 0;
        } else if (this.spec.mode === "fisica") {
          const dTower = Math.hypot(x - 0, z + 14);
          if (dTower < 18) y = 0;
        }

        this.heightData[iz * stride + ix] = y;
      }
    }

    const terrGeo = this.trackGeo(
      new THREE.PlaneGeometry(this.worldSpan, this.worldSpan, this.gridRes, this.gridRes)
    );
    terrGeo.rotateX(-Math.PI / 2);
    const pos = terrGeo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color(biome.groundLow);
    const cMid = new THREE.Color(biome.groundMid);
    const cHigh = new THREE.Color(biome.groundHigh);

    const hasCustomFloorTex = ARCHITECTURAL_FLAT_MODES.has(this.spec.mode) ||
      this.spec.mode === "rpg" || this.spec.mode === "mmorpg" || this.spec.mode === "accion-aventura" ||
      this.spec.mode === "fps" || this.spec.mode === "defensa" ||
      this.spec.mode === "estrategia" || this.spec.mode === "horror" || this.spec.mode === "survival-horror" ||
      this.spec.mode === "tanques" || this.spec.mode === "mecha" ||
      this.spec.mode === "zombis" || this.spec.mode === "francotirador" ||
      this.spec.mode === "naval" || this.spec.mode === "pesca" ||
      this.spec.mode === "submarino" || this.spec.mode === "alpinismo" || this.spec.mode === "paracaidas";

    for (let i = 0; i < pos.count; i++) {
      const ix = i % stride;
      const iz = Math.floor(i / stride);
      const y = this.heightData[iz * stride + ix];
      pos.setY(i, y);
      if (isArchFlat) {
        cols[i * 3] = 1;
        cols[i * 3 + 1] = 1;
        cols[i * 3 + 2] = 1;
      } else {
        const t = Math.max(0, Math.min(1, (y + 1.5) / Math.max(2, hScale + 2)));
        if (t < 0.5) _c1.copy(cLow).lerp(cMid, t * 2);
        else _c1.copy(cMid).lerp(cHigh, (t - 0.5) * 2);
        if (hasCustomFloorTex) _c1.lerp(new THREE.Color("#ffffff"), 0.45);
        cols[i * 3] = _c1.r;
        cols[i * 3 + 1] = _c1.g;
        cols[i * 3 + 2] = _c1.b;
      }
    }
    terrGeo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    terrGeo.computeVertexNormals();

    const terrTex = createGenreFloorTexture(this.spec.mode, biome.propAccent, this.spec.seed);
    if (terrTex) {
      this.sharedTextures.push(terrTex);
    }
    const terrMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: terrTex ?? null,
        roughness: isArchFlat ? 0.72 : 0.88,
        metalness: this.spec.mode === "puzle" || this.spec.mode === "arcade" || this.spec.mode === "ritmo" || this.spec.mode === "minijuegos" || this.spec.mode === "snake3d" || this.spec.mode === "pinball" ? 0.25 : 0.08,
      })
    );
    const terrMesh = new THREE.Mesh(terrGeo, terrMat);
    terrMesh.receiveShadow = true;
    this.scene.add(terrMesh);

    const forceSea = this.spec.mode === "naval" || this.spec.mode === "pesca";
    const isSubmarine = this.spec.mode === "submarino";
    if (isSubmarine) {
      this.scene.background = new THREE.Color("#042238");
      this.scene.fog = new THREE.FogExp2("#042238", 0.022);
    }
    // Water / Lava plane only where it enhances outdoors/abyss/islands/sea modes
    if (forceSea || isSubmarine || (!isArchFlat && (this.spec.waterEnabled || this.spec.biome === "volcan" || this.spec.biome === "oceano" || this.spec.mode === "parkour" || this.spec.mode === "plataformas"))) {
      const wGeo = this.trackGeo(new THREE.PlaneGeometry(this.worldSpan, this.worldSpan, 1, 1));
      wGeo.rotateX(-Math.PI / 2);
      const isLava = !forceSea && !isSubmarine && this.spec.biome === "volcan";
      const wMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: forceSea || isSubmarine ? "#0284c7" : biome.water,
          emissive: isLava ? new THREE.Color("#B8330D") : new THREE.Color("#000000"),
          emissiveIntensity: isLava ? 0.6 : 0,
          roughness: isLava ? 0.65 : 0.14,
          metalness: isLava ? 0.1 : 0.38,
          transparent: !isLava,
          opacity: isLava ? 1 : isSubmarine ? 0.36 : 0.82,
          side: isSubmarine ? THREE.DoubleSide : THREE.FrontSide,
        })
      );
      this.waterMesh = new THREE.Mesh(wGeo, wMat);
      this.waterMesh.position.y = isSubmarine ? 24 : forceSea ? 0.0 : this.spec.terrainType === "island" ? 0.05 : -0.75;
      this.waterMesh.receiveShadow = true;
      this.scene.add(this.waterMesh);
    }

    // Perimeter & Environmental Instanced Props (single draw call per layer!)
    this.buildBiomeProps(biome, playRadius);

    // Inject user custom parametric & imported GLB 3D pieces as solid landmarks
    if (this.spec.includeCustomObjects && this.customObjects.length > 0) {
      this.customObjects.forEach((obj, idx) => {
        const wx = obj.x * 4.5;
        const wz = obj.z * 4.5;
        const gy = this.terrainY(wx, wz);
        const sc = Math.max(0.5, obj.scale * 1.45);

        if (obj.kind === "glb" && obj.glbMediaId) {
          const media = this.mediaMap?.get(obj.glbMediaId);
          const wrapper = new THREE.Group();
          wrapper.position.set(wx, gy + obj.y * 0.85, wz);
          wrapper.scale.setScalar(sc);
          wrapper.rotation.set(obj.rotX || 0, obj.rotY, obj.rotZ || 0);
          this.scene.add(wrapper);
          this.glbObjects.push(wrapper);

          if (media?.url) {
            const loader = new GLTFLoader();
            loader.load(
              media.url,
              (gltf) => {
                if (this.destroyed) return;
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
                    ch.castShadow = !this.isSoftwareGl;
                    ch.receiveShadow = true;
                  }
                });
                wrapper.add(root);
                if (gltf.animations.length > 0) {
                  const mixer = new THREE.AnimationMixer(root);
                  mixer.clipAction(gltf.animations[0]).play();
                  this.mixers.push(mixer);
                }
              },
              undefined,
              () => {
                // Keep empty safe fallback if GLB fails to decode
              }
            );
          }

          const r = sc * 0.85;
          this.staticBoxes.push({
            minX: wx - r,
            maxX: wx + r,
            minY: gy,
            maxY: gy + sc * 2,
            minZ: wz - r,
            maxZ: wz + r,
          });
          return;
        }

        const geo = this.trackGeo(buildParametricGeometry(obj.kind, obj.params));
        const map = createThreeProceduralTexture(obj.textureKind || "", obj.color, idx * 17 + 11);
        if (map) this.sharedTextures.push(map);
        const mat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: map ? 0xffffff : new THREE.Color(obj.color),
            map: map ?? null,
            metalness: obj.metalness,
            roughness: obj.roughness,
            emissive: new THREE.Color(obj.emissive || "#000000"),
            emissiveIntensity: obj.emissive && obj.emissive !== "#000000" ? 0.6 : 0,
          })
        );
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(wx, gy + obj.y * 0.85, wz);
        mesh.scale.setScalar(sc);
        mesh.rotation.set(obj.rotX || 0, obj.rotY, obj.rotZ || 0);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.scene.add(mesh);

        const r = sc * 0.75;
        this.staticBoxes.push({
          minX: wx - r,
          maxX: wx + r,
          minY: gy,
          maxY: gy + sc * 2,
          minZ: wz - r,
          maxZ: wz + r,
        });
      });
    }

    // Pooled Explosion Particle Pool (140 items, zero runtime GC)
    const ptGeo = this.trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.18));
    for (let i = 0; i < 140; i++) {
      const ptMat = this.trackMat(
        new THREE.MeshBasicMaterial({ color: 0xc8a464 })
      );
      const mesh = new THREE.Mesh(ptGeo, ptMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particlePool.push({
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        active: false,
      });
    }

    // Build Player, FPS ViewModel, and Vehicle
    this.buildPlayerAndRigs();

    // Build Trajectory line for Fisica mode
    if (this.spec.mode === "fisica") {
      const lineGeo = this.trackGeo(new THREE.BufferGeometry());
      const positions = new Float32Array(26 * 3);
      lineGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const lineMat = this.trackMat(
        new THREE.LineDashedMaterial({
          color: 0xc8a464,
          dashSize: 0.6,
          gapSize: 0.35,
        })
      );
      this.trajectoryLine = new THREE.Line(lineGeo, lineMat);
      this.scene.add(this.trajectoryLine);
    }

    this.spawnWorldEntities();
  }

  private buildBiomeProps(biome: BiomeVisual, playRadius: number) {
    if (ENCLOSED_NO_SCATTER_MODES.has(this.spec.mode) || this.spec.mode === "naval" || this.spec.mode === "submarino") return;

    const rnd = mulberry32(this.spec.seed + 71);
    const count = this.spec.quality === "high" ? 64 : 42;
    const bodyGeo =
      biome.propKind === "pine"
        ? this.trackGeo(new THREE.CylinderGeometry(0.28, 0.42, 1.8, 7))
        : biome.propKind === "crystal"
          ? this.trackGeo(new THREE.CylinderGeometry(1.1, 1.35, 0.6, 6))
          : biome.propKind === "spire"
            ? this.trackGeo(new THREE.ConeGeometry(1.1, 4.4, 5))
            : biome.propKind === "cactus"
              ? this.trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 3.8, 8))
              : this.trackGeo(new THREE.BoxGeometry(1.6, 4.4, 1.6));
    bodyGeo.translate(0, biome.propKind === "pine" ? 0.9 : biome.propKind === "crystal" ? 0.3 : 2.1, 0);

    const capGeo =
      biome.propKind === "pine"
        ? this.trackGeo(new THREE.ConeGeometry(1.5, 3.6, 7))
        : biome.propKind === "crystal"
          ? this.trackGeo(new THREE.OctahedronGeometry(0.95, 0))
          : biome.propKind === "spire"
            ? this.trackGeo(new THREE.OctahedronGeometry(0.55, 0))
            : biome.propKind === "cactus"
              ? this.trackGeo(new THREE.BoxGeometry(1.9, 0.45, 0.45))
              : this.trackGeo(new THREE.BoxGeometry(1.78, 0.45, 1.78));
    capGeo.translate(
      0,
      biome.propKind === "pine"
        ? 3.1
        : biome.propKind === "crystal"
          ? 1.65
          : biome.propKind === "spire"
            ? 4.7
            : biome.propKind === "cactus"
              ? 2.3
              : 4.5,
      0
    );

    const baseColor = new THREE.Color(biome.propKind === "pine" ? biome.propAccent : biome.propColor);
    const capColor = new THREE.Color(biome.propKind === "pine" ? biome.propColor : biome.propAccent);

    const bodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.84,
        metalness: biome.propKind === "pillar" ? 0.45 : 0.08,
      })
    );
    const capMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: biome.propKind === "crystal" ? 0.18 : 0.65,
        metalness: biome.propKind === "crystal" || biome.propKind === "pillar" ? 0.45 : 0.1,
        emissive: biome.propKind === "crystal" || biome.propKind === "spire" ? capColor : new THREE.Color(0x000000),
        emissiveIntensity: biome.propKind === "crystal" || biome.propKind === "spire" ? 0.35 : 0,
      })
    );
    const inst = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
    const instCap = new THREE.InstancedMesh(capGeo, capMat, count);
    inst.castShadow = !this.isSoftwareGl;
    inst.receiveShadow = true;
    instCap.castShadow = !this.isSoftwareGl;
    instCap.receiveShadow = true;

    const isPerimOnly = PERIMETER_SCATTER_MODES.has(this.spec.mode);
    const minRadius = isPerimOnly ? 30 : 12;

    let placed = 0;
    for (let i = 0; i < count * 4 && placed < count; i++) {
      const angle = rnd() * Math.PI * 2;
      const dist = minRadius + rnd() * (playRadius + 14 - minRadius * 0.4);
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (Math.hypot(x, z - 20) < 9 || Math.hypot(x, z + 24) < 8) continue;
      if (this.spec.mode === "fisica" && Math.hypot(x, z + 14) < 16) continue;
      if (this.spec.mode === "carrera" && (Math.abs(x) < 10 || Math.hypot(x, z) < 32)) continue;

      const y = this.terrainY(x, z);
      const s = 0.75 + rnd() * 0.95;
      _v1.set(x, y - 0.1, z);
      _quat.setFromEuler(new THREE.Euler(0, rnd() * Math.PI * 2, 0));
      _scale.set(s, s * (0.85 + rnd() * 0.55), s);
      _mat4.compose(_v1, _quat, _scale);
      inst.setMatrixAt(placed, _mat4);
      instCap.setMatrixAt(placed, _mat4);

      const shade = 0.78 + rnd() * 0.42;
      _c2.copy(baseColor).multiplyScalar(shade);
      inst.setColorAt(placed, _c2);
      _c2.copy(capColor).multiplyScalar(0.85 + rnd() * 0.35);
      instCap.setColorAt(placed, _c2);

      if (!isPerimOnly && dist < playRadius - 2) {
        const r = 0.85 * s;
        this.staticBoxes.push({
          minX: x - r,
          maxX: x + r,
          minY: y - 1,
          maxY: y + 4.4 * s,
          minZ: z - r,
          maxZ: z + r,
        });
      }
      placed++;
    }
    inst.count = placed;
    instCap.count = placed;
    inst.instanceMatrix.needsUpdate = true;
    instCap.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    if (instCap.instanceColor) instCap.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    instCap.computeBoundingSphere();
    this.scene.add(inst, instCap);
  }

  private buildPlayerAndRigs() {
    // 1. Third-person customizable avatar rig + companion pet
    const tracker: ResourceTracker = {
      geos: this.sharedGeos,
      mats: this.sharedMats,
      texs: this.sharedTextures,
    };
    const armorColor =
      this.avatarConfig?.armorColor || this.avatarConfig?.armor || "#202634";
    const accentColor =
      this.avatarConfig?.accentColor || this.avatarConfig?.accent || "#C8A464";
    const visorColor =
      this.avatarConfig?.visorColor || this.avatarConfig?.visor || "#4C7CF3";

    const rig = createForjasAvatarGroup(
      {
        ...this.avatarConfig,
        armorColor,
        accentColor,
        visorColor,
      },
      tracker
    );
    this.avatarRig = rig;
    this.playerLegs = [rig.legL, rig.legR];
    this.playerArms = [rig.armL, rig.armR];
    this.playerGroup = rig.root;
    this.scene.add(rig.root);

    this.petRig = createForjasPetGroup(
      this.avatarConfig?.petKind,
      accentColor,
      tracker
    );
    if (this.petRig) {
      this.petRig.root.position.set(1.2, 0, 20.8);
      this.scene.add(this.petRig.root);
    }

    const armorMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(armorColor),
        metalness: 0.6,
        roughness: 0.32,
      })
    );
    const accentMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(accentColor),
        metalness: 0.82,
        roughness: 0.22,
      })
    );
    const visorColorObj = new THREE.Color(visorColor);
    const visorMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: visorColorObj,
        emissive: visorColorObj.clone().multiplyScalar(0.75),
        emissiveIntensity: 0.85,
        metalness: 0.4,
        roughness: 0.18,
      })
    );

    // 2. FPS Viewmodel Weapon attached to camera
    const vm = new THREE.Group();
    const body = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.56)), armorMat);
    const barrel = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.036, 0.045, 0.45, 10)), accentMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, -0.34);
    const core = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.08, 0.04, 0.32)), visorMat);
    core.position.set(0, 0.08, -0.1);
    const muzzle = new THREE.Mesh(
      this.trackGeo(new THREE.SphereGeometry(0.11, 8, 8)),
      this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.9 }))
    );
    muzzle.position.set(0, 0.04, -0.62);
    muzzle.visible = false;
    vm.add(body, barrel, core, muzzle);
    vm.position.set(0.28, -0.24, -0.45);
    this.muzzleFlash = muzzle;
    this.viewModelGroup = vm;
    this.camera.add(vm);
    this.scene.add(this.camera);

    // 3. Vehicle / Tank / Mecha / Ship / Skateboard / Submarine / Train / Horse Rig
    if (this.spec.mode === "carrera" || this.spec.mode === "drift") {
      const car = new THREE.Group();
      const chassis = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.75, 0.52, 3.4)), armorMat);
      chassis.position.y = 0.52;
      chassis.castShadow = true;
      const trim = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.82, 0.16, 3.2)), accentMat);
      trim.position.y = 0.42;
      const canopy = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.3, 0.45, 1.55)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x7aa2f7, metalness: 0.4, roughness: 0.12 }))
      );
      canopy.position.set(0, 0.95, 0.15);
      const spoiler = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.75, 0.1, 0.36)), accentMat);
      spoiler.position.set(0, 1.05, 1.5);
      car.add(chassis, trim, canopy, spoiler);

      const wheelGeo = this.trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 14));
      wheelGeo.rotateZ(Math.PI / 2);
      const wheelMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.85 }));
      [
        [-0.92, 0.38, -1.08],
        [0.92, 0.38, -1.08],
        [-0.92, 0.38, 1.08],
        [0.92, 0.38, 1.08],
      ].forEach(([wx, wy, wz]) => {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, wy, wz);
        w.castShadow = true;
        car.add(w);
      });
      this.vehicleGroup = car;
      this.scene.add(car);
    } else if (this.spec.mode === "submarino") {
      const sub = new THREE.Group();
      const hullMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.3 }));
      const body = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.65, 0.65, 2.8, 14)), hullMat);
      body.rotation.x = Math.PI / 2;
      body.position.y = 0.7;
      const tower = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.55, 0.7, 0.95)), accentMat);
      tower.position.set(0, 1.4, -0.1);
      const dome = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.64, 12, 10)), visorMat);
      dome.position.set(0, 0.7, -1.4);
      const prop = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.95, 0.16, 0.14)), armorMat);
      prop.position.set(0, 0.7, 1.5);
      sub.add(body, tower, dome, prop);
      this.vehicleGroup = sub;
      this.scene.add(sub);
    } else if (this.spec.mode === "tren") {
      const loco = new THREE.Group();
      const boilerMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.5, roughness: 0.35 }));
      const boiler = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.75, 0.75, 2.8, 14)), boilerMat);
      boiler.rotation.x = Math.PI / 2;
      boiler.position.set(0, 1.15, -0.4);
      const cab = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.75, 1.65, 1.35)), armorMat);
      cab.position.set(0, 1.45, 1.25);
      const stack = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.95, 10)), accentMat);
      stack.position.set(0, 2.05, -1.2);
      const lamp = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.24, 8, 8)), visorMat);
      lamp.position.set(0, 1.25, -1.85);
      loco.add(boiler, cab, stack, lamp);
      this.vehicleGroup = loco;
      this.scene.add(loco);
    } else if (this.spec.mode === "caballos") {
      const horse = new THREE.Group();
      const coatMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 }));
      const maneMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.88 }));
      const barrel = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.85, 0.75, 2.0)), coatMat);
      barrel.position.set(0, 1.05, 0);
      const neck = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.42, 0.85, 0.55)), coatMat);
      neck.position.set(0, 1.55, -0.85);
      neck.rotation.x = 0.45;
      const head = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.36, 0.38, 0.72)), coatMat);
      head.position.set(0, 1.92, -1.18);
      const mane = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.16, 0.85, 0.16)), maneMat);
      mane.position.set(0, 1.62, -0.75);
      this.horseLegs = [];
      for (const [lx, lz] of [[-0.28, -0.68], [0.28, -0.68], [-0.28, 0.68], [0.28, 0.68]]) {
        const leg = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.2, 0.75, 0.2)), coatMat);
        leg.position.set(lx, 0.4, lz);
        horse.add(leg);
        this.horseLegs.push(leg);
      }
      horse.add(barrel, neck, head, mane);
      this.vehicleGroup = horse;
      this.scene.add(horse);
    } else if (this.spec.mode === "tanques") {
      const tank = new THREE.Group();
      const hull = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.2, 0.72, 3.1)), armorMat);
      hull.position.y = 0.62;
      hull.castShadow = true;
      const trackMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 }));
      const treadL = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.45, 0.55, 3.3)), trackMat);
      treadL.position.set(-1.12, 0.32, 0);
      const treadR = treadL.clone();
      treadR.position.x = 1.12;
      const turret = new THREE.Group();
      turret.position.y = 1.15;
      const head = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.4, 0.52, 1.6)), accentMat);
      const barrel = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.0, 10)), armorMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.04, -1.45);
      turret.add(head, barrel);
      tank.add(hull, treadL, treadR, turret);
      this.tankTurret = turret;
      this.vehicleGroup = tank;
      this.scene.add(tank);
    } else if (this.spec.mode === "mecha") {
      const mech = new THREE.Group();
      const legL = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.45, 1.25, 0.52)), armorMat);
      legL.position.set(-0.5, 0.62, 0);
      const legR = legL.clone();
      legR.position.x = 0.5;
      const torso = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.45, 1.35, 1.0)), armorMat);
      torso.position.y = 1.75;
      const cockpit = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.85, 0.35, 0.25)), visorMat);
      cockpit.position.set(0, 1.9, -0.52);
      const podL = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.42, 0.5, 0.85)), accentMat);
      podL.position.set(-0.98, 2.2, -0.15);
      const podR = podL.clone();
      podR.position.x = 0.98;
      mech.add(legL, legR, torso, cockpit, podL, podR);
      this.vehicleGroup = mech;
      this.scene.add(mech);
    } else if (this.spec.mode === "naval") {
      const ship = new THREE.Group();
      const hullMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }));
      const sailMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));
      const hull = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.9, 0.9, 4.1)), hullMat);
      hull.position.y = 0.45;
      const bow = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(1.05, 1.5, 4)), hullMat);
      bow.rotation.x = -Math.PI / 2;
      bow.rotation.z = Math.PI * 0.25;
      bow.position.set(0, 0.55, -2.6);
      const mast = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 3.5, 8)), accentMat);
      mast.position.y = 2.1;
      const sail = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(2.2, 1.85, 0.14)), sailMat);
      sail.position.set(0, 2.35, -0.12);
      ship.add(hull, bow, mast, sail);
      this.vehicleGroup = ship;
      this.scene.add(ship);
    } else if (this.spec.mode === "skate") {
      const board = new THREE.Group();
      const deck = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.56, 0.08, 1.55)), accentMat);
      deck.position.y = 0.2;
      const wheelMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }));
      for (const [wx, wz] of [[-0.22, -0.45], [0.22, -0.45], [-0.22, 0.45], [0.22, 0.45]]) {
        const w = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 8)), wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.1, wz);
        board.add(w);
      }
      board.add(deck);
      this.vehicleGroup = board;
      this.scene.add(board);
    }

    // 4. Starfighter Ship Rig for Shoot 'em Up mode
    if (this.spec.mode === "shootemup") {
      const ship = new THREE.Group();
      const fuselage = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.65, 2.8, 6)), armorMat);
      fuselage.rotation.x = -Math.PI / 2;
      const wings = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.2, 0.14, 1.0)), accentMat);
      wings.position.z = 0.3;
      const cockpit = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.45, 0.35, 0.9)), visorMat);
      cockpit.position.set(0, 0.32, -0.1);
      ship.add(fuselage, wings, cockpit);
      this.shipGroup = ship;
      this.scene.add(ship);
    }

    // 5. Boxing Gloves / Tennis Racket / Parachute Canopy attachments
    if (this.spec.mode === "boxeo") {
      this.boxingGloves = [];
      const gloveMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.32 }));
      this.playerArms.forEach((arm) => {
        const g = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), gloveMat);
        g.position.set(0, -0.45, -0.15);
        arm.add(g);
        this.boxingGloves.push(g);
      });
    }
    if (this.spec.mode === "tenis" && this.playerArms[1]) {
      const rMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6 }));
      const racket = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.32, 0.05, 8, 18)), rMat);
      racket.position.set(0, -0.58, -0.2);
      this.playerArms[1].add(racket);
      this.tennisRacket = racket;
    }
    if (this.spec.mode === "paracaidas") {
      const chute = new THREE.Group();
      const dome = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x881337, emissiveIntensity: 0.25, side: THREE.DoubleSide }))
      );
      dome.position.y = 3.2;
      chute.add(dome);
      chute.visible = false;
      this.playerGroup.add(chute);
      this.parachuteCanopy = chute;
    }

    // 6. Luminous Melee Cleave Ring for Hack & Slash / Lucha / Boxeo
    if (this.spec.mode === "hack-slash" || this.spec.mode === "lucha" || this.spec.mode === "boxeo") {
      const arc = new THREE.Mesh(
        this.trackGeo(new THREE.RingGeometry(1.4, 3.2, 24)),
        this.trackMat(
          new THREE.MeshBasicMaterial({
            color: this.spec.mode === "hack-slash" ? 0xf59e0b : 0xf43f5e,
            transparent: true,
            opacity: 0.75,
            side: THREE.DoubleSide,
          })
        )
      );
      arc.rotation.x = -Math.PI / 2;
      arc.visible = false;
      this.scene.add(arc);
      this.meleeArcMesh = arc;
    }
  }

  private spawnWorldEntities() {
    const rnd = mulberry32(this.spec.seed + this.stage * 303);
    const playLimit = this.spec.worldSize * 0.4;
    const mode = this.spec.mode;

    // Player spawn
    const startZ =
      mode === "ritmo"
        ? 13
        : mode === "lucha" || mode === "boxeo"
          ? 7
          : mode === "tactico" || mode === "tenis"
            ? 14
            : mode === "bowling"
              ? 17
              : mode === "paracaidas"
                ? 10
                : mode === "alpinismo"
                  ? -2
                  : mode === "tren"
                    ? 22
                    : mode === "runner" || mode === "shootemup"
                      ? 14
                      : mode === "moba"
                        ? 17
                        : mode === "arcade"
                          ? 14
                          : mode === "francotirador" || mode === "golf"
                            ? 18
                            : mode === "pesca" || mode === "cartas" || mode === "minijuegos"
                              ? 16
                              : mode === "snake3d"
                                ? 6
                                : 20;
    this.player.x = 0;
    this.player.z = startZ;
    const isFpsMode = mode === "fps" || mode === "horror" || mode === "francotirador";
    this.player.y =
      mode === "vuelo"
        ? this.terrainY(0, startZ) + 7
        : mode === "paracaidas"
          ? 56
          : mode === "submarino"
            ? 12
            : mode === "shootemup"
              ? 2.2
              : mode === "naval"
                ? 0.2
                : mode === "pesca"
                  ? 1.15
                  : mode === "francotirador"
                    ? this.terrainY(0, 18) + 7.35 + 1.72
                    : this.terrainY(0, startZ) + (isFpsMode ? 1.72 : 0.1);
    this.player.yaw = 0;
    this.player.pitch =
      mode === "fisica"
        ? 0.18
        : mode === "francotirador"
          ? -0.18
          : mode === "shootemup" || mode === "runner"
            ? -0.18
            : -0.1;

    this.playerGroup.visible =
      !isFpsMode &&
      mode !== "carrera" &&
      mode !== "drift" &&
      mode !== "fisica" &&
      mode !== "shootemup" &&
      mode !== "tanques" &&
      mode !== "mecha" &&
      mode !== "naval" &&
      mode !== "submarino" &&
      mode !== "tren" &&
      mode !== "pinball" &&
      mode !== "ajedrez3d" &&
      mode !== "snake3d";
    if (this.petRig) {
      this.petRig.root.visible = this.playerGroup.visible;
      this.petRig.root.position.set(this.player.x + 1.1, this.player.y, this.player.z + 0.6);
    }
    this.viewModelGroup.visible = isFpsMode;
    if (this.vehicleGroup) {
      this.vehicleGroup.visible =
        mode === "carrera" ||
        mode === "drift" ||
        mode === "tanques" ||
        mode === "mecha" ||
        mode === "naval" ||
        mode === "submarino" ||
        mode === "tren" ||
        mode === "caballos" ||
        mode === "skate";
    }
    if (this.shipGroup) this.shipGroup.visible = mode === "shootemup";

    // Build bespoke architectural set pieces for this genre
    this.sceneryRefs = buildGenreScenery({
      scene: this.scene,
      mode,
      biome: this.spec.biome,
      seed: this.spec.seed,
      stage: this.stage,
      isSoftwareGl: this.isSoftwareGl,
      terrainY: (x, z) => this.terrainY(x, z),
      trackGeo: (g) => this.trackGeo(g),
      trackMat: (m) => this.trackMat(m),
      addModeMesh: (obj) => this.modeMeshes.push(obj),
      addColliderBox: (minX, maxX, minY, maxY, minZ, maxZ) =>
        this.staticBoxes.push({ minX, maxX, minY, maxY, minZ, maxZ }),
    });

    const addGoalPortal = (gx: number, gy: number, gz: number) => {
      this.goalPos.set(gx, gy, gz);
      const gGroup = new THREE.Group();
      const base = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(2.2, 2.5, 0.45, 24)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1c2029, metalness: 0.6, roughness: 0.3 }))
      );
      base.position.y = 0.22;
      const ring = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(1.75, 0.22, 14, 36)),
        this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xc8a464,
            emissive: 0x8f6b28,
            emissiveIntensity: 0.75,
            metalness: 0.85,
            roughness: 0.2,
          })
        )
      );
      ring.position.y = 2.25;
      const disc = new THREE.Mesh(
        this.trackGeo(new THREE.CircleGeometry(1.55, 28)),
        this.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x4c7cf3,
            transparent: true,
            opacity: 0.42,
            side: THREE.DoubleSide,
          })
        )
      );
      disc.position.y = 2.25;
      gGroup.add(base, ring, disc);
      gGroup.position.copy(this.goalPos);
      this.scene.add(gGroup);
      this.goalGroup = gGroup;
    };

    // Goal Portal (plataformas, parkour, rpg, puzle, metroidvania)
    if (mode === "plataformas" || mode === "parkour") {
      let goalY = this.terrainY(0, -24);
      if (mode === "parkour") {
        const steps = 9;
        const pMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x222938,
            metalness: 0.55,
            roughness: 0.3,
          })
        );
        const trimMat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.65,
          })
        );
        for (let i = 0; i < steps; i++) {
          const t = (i + 1) / (steps + 1);
          const px = Math.sin(i * 1.15) * 6.5;
          const pz = 16 - t * 38;
          const py = this.terrainY(px, pz) + 1.4 + i * 1.25;
          const pw = i % 3 === 0 ? 4.4 : 3.5;
          const plat = new THREE.Mesh(
            this.trackGeo(new THREE.BoxGeometry(pw, 0.55, pw)),
            pMat
          );
          plat.position.set(px, py - 0.28, pz);
          plat.castShadow = !this.isSoftwareGl;
          plat.receiveShadow = true;
          const rim = new THREE.Mesh(
            this.trackGeo(new THREE.BoxGeometry(pw + 0.1, 0.14, pw + 0.1)),
            trimMat
          );
          rim.position.set(px, py - 0.08, pz);
          this.scene.add(plat, rim);
          this.parkourMeshes.push(plat, rim);
          this.staticBoxes.push({
            minX: px - pw * 0.5,
            maxX: px + pw * 0.5,
            minY: py - 0.6,
            maxY: py,
            minZ: pz - pw * 0.5,
            maxZ: pz + pw * 0.5,
          });
          goalY = py + 1.0;
        }
        this.hintText = "Salta por las plataformas aéreas hasta el portal superior";
        this.hintTimer = 5;
      }
      addGoalPortal(0, goalY, -24);
    }

    // RPG Mode: Friendly NPCs + Goal Portal + XP progression
    if (mode === "rpg") {
      const npcTotal = Math.max(1, Math.min(6, this.spec.npcCount ?? 3));
      const lines = this.spec.dialogueLines?.length
        ? this.spec.dialogueLines
        : [
            "ALDEANO: Habla con los aliados [E] y reúne XP para desbloquear el santuario.",
            "GUARDIA: Los enemigos del valle protegen reliquias antiguas.",
            "SABIO: Al llegar al Nivel 2 o derrotar enemigos, cruza el portal norte.",
          ];
      const npcMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4, metalness: 0.2 })
      );
      const cloakMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.6 })
      );
      const markerMat = this.trackMat(
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      for (let i = 0; i < npcTotal; i++) {
        const ang = -Math.PI * 0.7 + (i / Math.max(1, npcTotal - 1)) * Math.PI * 0.6;
        const nx = (i - (npcTotal - 1) * 0.5) * 9 + Math.cos(ang) * 2;
        const nz = 10 - i * 4;
        const ny = this.terrainY(nx, nz);
        const ng = new THREE.Group();
        const body = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 1.35, 10)), cloakMat);
        body.position.y = 0.68;
        const head = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.28, 12, 10)), npcMat);
        head.position.y = 1.56;
        const marker = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.22, 0)), markerMat);
        marker.position.y = 2.25;
        ng.add(body, head, marker);
        ng.position.set(nx, ny, nz);
        this.scene.add(ng);
        this.npcs.push({
          group: ng,
          marker,
          x: nx,
          y: ny,
          z: nz,
          talked: false,
          line: lines[i % lines.length],
        });
      }
      addGoalPortal(0, this.terrainY(0, -26), -26);
      this.hintText = "Habla con los NPCs [E], gana XP y cruza el Portal Norte";
      this.hintTimer = 5;
    }

    // Lucha Mode: Illuminated 3D Dojo / Tournament Ring
    if (mode === "lucha") {
      const ry = this.terrainY(0, 0);
      const deck = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(24, 0.5, 24)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x181c28, roughness: 0.35, metalness: 0.4 }))
      );
      deck.position.set(0, ry + 0.15, 0);
      deck.receiveShadow = true;
      const matCircle = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(7.2, 7.2, 0.08, 32)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xbe185d, emissive: 0x831843, emissiveIntensity: 0.45 }))
      );
      matCircle.position.set(0, ry + 0.42, 0);
      this.scene.add(deck, matCircle);
      this.modeMeshes.push(deck, matCircle);
      const postMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 }));
      [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 2.4, 10)), postMat);
        post.position.set(px, ry + 1.2, pz);
        this.scene.add(post);
        this.modeMeshes.push(post);
      });
      this.player.y = ry + 0.45;
      this.hintText = "Lucha 3D: [Click / J / F] golpe relámpago · [Shift] esquiva";
      this.hintTimer = 5;
    }

    // Vuelo Mode: 8 Aerial Sky Rings at varied altitudes
    if (mode === "vuelo") {
      const ringGeo = this.trackGeo(new THREE.TorusGeometry(3.8, 0.32, 12, 32));
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const rx = Math.cos(ang) * 28 + Math.sin(i * 1.7) * 6;
        const rz = Math.sin(ang) * 26;
        const ry = this.terrainY(rx, rz) + 6 + (i % 4) * 3.2;
        const mat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: i === 0 ? 0xfacc15 : 0x38bdf8,
            emissive: i === 0 ? 0xeab308 : 0x0284c7,
            emissiveIntensity: i === 0 ? 0.9 : 0.45,
          })
        );
        const ring = new THREE.Mesh(ringGeo, mat);
        ring.position.set(rx, ry, rz);
        ring.rotation.y = -ang;
        this.scene.add(ring);
        this.checkpoints.push({ ring, x: rx, y: ry, z: rz, idx: i });
      }
      this.hintText = "Vuelo 3D: W/S volar · Arrastrar ratón dirigir · [Espacio] subir · [Shift] turbo";
      this.hintTimer = 5;
    }

    // Deportes Mode: 3D Soccer Pitch, 2 Goals & Physics Ball
    if (mode === "deportes") {
      const py = this.terrainY(0, 0);
      const pitch = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(34, 0.25, 52)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82 }))
      );
      pitch.position.set(0, py + 0.08, 0);
      pitch.receiveShadow = true;
      const lineMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
      const midLine = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(33.4, 0.05, 0.35)), lineMat);
      midLine.position.set(0, py + 0.22, 0);
      const centerRing = new THREE.Mesh(this.trackGeo(new THREE.RingGeometry(4.2, 4.5, 32)), lineMat);
      centerRing.rotation.x = -Math.PI / 2;
      centerRing.position.set(0, py + 0.23, 0);
      this.scene.add(pitch, midLine, centerRing);
      this.modeMeshes.push(pitch, midLine, centerRing);

      const buildGoalFrame = (gz: number, colorHex: number) => {
        const gMat = this.trackMat(new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.45 }));
        const lPost = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 4.2, 10)), gMat);
        lPost.position.set(-5.2, py + 2.1, gz);
        const rPost = lPost.clone();
        rPost.position.x = 5.2;
        const bar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(10.8, 0.35, 0.35)), gMat);
        bar.position.set(0, py + 4.2, gz);
        this.scene.add(lPost, rPost, bar);
        this.modeMeshes.push(lPost, rPost, bar);
      };
      buildGoalFrame(-24, 0xfacc15); // Rival Goal (Player scores here!)
      buildGoalFrame(24, 0x38bdf8); // Player Goal

      const ball = new THREE.Mesh(
        this.trackGeo(new THREE.IcosahedronGeometry(0.72, 1)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.15 }))
      );
      ball.castShadow = true;
      ball.position.set(0, py + 0.95, 0);
      this.scene.add(ball);
      this.soccerBall = { mesh: ball, x: 0, y: py + 0.95, z: 0, vx: 0, vy: 0, vz: 0 };
      this.player.z = 12;
      this.player.y = py + 0.25;
      this.hintText = "¡Fútbol 3D! Empuja el balón o chuta con [Click/F] hacia la portería amarilla (3 goles)";
      this.hintTimer = 5.5;
    }

    // Puzle Mode: 3 Pushable Energy Cubes + 3 Floor Pressure Plates + Exit Portal
    if (mode === "puzle") {
      const py = this.terrainY(0, 0);
      const boxGeo = this.trackGeo(new THREE.BoxGeometry(1.7, 1.7, 1.7));
      const plateGeo = this.trackGeo(new THREE.CylinderGeometry(1.5, 1.65, 0.18, 20));
      const plateSpots: [number, number][] = [[-10, -8], [0, -10], [10, -8]];
      const boxSpots: [number, number][] = [[-10, 6], [0, 4], [10, 6]];
      for (let i = 0; i < 3; i++) {
        const [px, pz] = plateSpots[i];
        const pMat = this.trackMat(
          new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x0ea5e9, emissiveIntensity: 0.45 })
        );
        const plate = new THREE.Mesh(plateGeo, pMat);
        plate.position.set(px, this.terrainY(px, pz) + 0.1, pz);
        this.scene.add(plate);
        this.puzzlePlates.push({ mesh: plate, x: px, y: plate.position.y, z: pz, active: false });

        const [bx, bz] = boxSpots[i];
        const by = this.terrainY(bx, bz) + 0.85;
        const bMat = this.trackMat(
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.25 })
        );
        const box = new THREE.Mesh(boxGeo, bMat);
        box.castShadow = true;
        box.position.set(bx, by, bz);
        this.scene.add(box);
        this.puzzleBoxes.push({ mesh: box, x: bx, y: by, z: bz });
      }
      addGoalPortal(0, py, -24);
      this.hintText = "Puzle 3D: Empuja los 3 cubos dorados sobre las 3 placas para abrir el portal";
      this.hintTimer = 5.5;
    }

    // Estrategia Mode: 3 Tactical Capture Bases + Deployable Ally Squads/Turrets
    if (mode === "estrategia") {
      const baseSpots: [number, number][] = [[-16, -4], [0, -20], [16, -4]];
      baseSpots.forEach(([bx, bz]) => {
        const by = this.terrainY(bx, bz);
        const grp = new THREE.Group();
        const pad = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(3.2, 3.6, 0.35, 24)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }))
        );
        pad.position.y = 0.18;
        const beam = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 12, 12)),
          this.trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.6 }))
        );
        beam.position.y = 6;
        grp.add(pad, beam);
        grp.position.set(bx, by, bz);
        this.scene.add(grp);
        this.captureBases.push({ group: grp, beam, x: bx, y: by, z: bz, progress: 0, captured: false });
      });
      this.hintText = "Estrategia: Quédate en las 3 bases para capturarlas y pulsa [E] para desplegar torretas";
      this.hintTimer = 5.5;
    }

    // Ritmo Mode: 4 Illuminated Neon Lanes + Receptors
    if (mode === "ritmo") {
      const ry = this.terrainY(0, 0);
      const runway = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(15, 0.2, 46)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.6 }))
      );
      runway.position.set(0, ry + 0.08, -6);
      this.scene.add(runway);
      this.modeMeshes.push(runway);
      const laneColors = [0xf43f5e, 0x38bdf8, 0xfacc15, 0x22c55e];
      const laneXs = [-4.5, -1.5, 1.5, 4.5];
      for (let i = 0; i < 4; i++) {
        const laneStrip = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.2, 0.06, 44)),
          this.trackMat(new THREE.MeshBasicMaterial({ color: laneColors[i] }))
        );
        laneStrip.position.set(laneXs[i], ry + 0.2, -6);
        this.scene.add(laneStrip);
        this.modeMeshes.push(laneStrip);

        const rec = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 0.18, 20)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: laneColors[i], emissive: laneColors[i], emissiveIntensity: 0.65 }))
        );
        rec.position.set(laneXs[i], ry + 0.26, 10);
        this.scene.add(rec);
        this.rhythmReceptors.push(rec);
      }
      this.player.y = ry + 0.25;
      this.hintText = "Ritmo 3D: Pulsa [1/2/3/4] o [A/S/D/F] cuando las notas entren en los pads";
      this.hintTimer = 5.5;
    }

    // Metroidvania Mode: Walled Dungeon, Master Key [K] & Sealed Gate Chamber
    if (mode === "metroidvania") {
      const py = this.terrainY(0, 0);
      const wallMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85, metalness: 0.15 })
      );
      const wallDefs: [number, number, number, number][] = [
        [-12, -16, 16, 2],
        [12, -16, 16, 2],
        [-18, 0, 2, 28],
        [18, 0, 2, 28],
      ];
      for (const [wx, wz, ww, wd] of wallDefs) {
        const wy = this.terrainY(wx, wz);
        const wall = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(ww, 5.5, wd)), wallMat);
        wall.position.set(wx, wy + 2.75, wz);
        wall.castShadow = true;
        this.scene.add(wall);
        this.modeMeshes.push(wall);
        this.staticBoxes.push({
          minX: wx - ww * 0.5,
          maxX: wx + ww * 0.5,
          minY: wy,
          maxY: wy + 5.5,
          minZ: wz - wd * 0.5,
          maxZ: wz + wd * 0.5,
        });
      }
      // Sealed Gate at z = -16
      const gate = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(8, 5, 1.2)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.8, transparent: true, opacity: 0.78 }))
      );
      gate.position.set(0, py + 2.5, -16);
      this.scene.add(gate);
      this.sealGate = gate;
      // Master Key Orb in East Wing
      const ky = this.terrainY(13, -4);
      const kg = new THREE.Group();
      const kRing = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(0.65, 0.14, 10, 24)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.9 }))
      );
      kRing.position.y = 1.4;
      kg.add(kRing);
      kg.position.set(13, ky, -4);
      this.scene.add(kg);
      this.keyOrb = { group: kg, x: 13, y: ky, z: -4, collected: false };
      addGoalPortal(0, this.terrainY(0, -25), -25);
      this.hintText = "Metroidvania: Busca la Llave Dorada [Ala Este] para abrir el Sello Rojo y alcanzar el Portal";
      this.hintTimer = 5.5;
    }

    // Construccion Sandbox Mode: Voxel Builder + 3 High Sky Beacons
    if (mode === "construccion") {
      const skySpots: [number, number, number, string][] = [
        [-8, 5.5, -4, "Baliza Baja (+5m)"],
        [8, 9.5, -12, "Baliza Media (+9m)"],
        [0, 13.5, -22, "Baliza Cima (+13m)"],
      ];
      skySpots.forEach(([rx, hOff, rz, label]) => {
        const ry = this.terrainY(rx, rz) + hOff;
        const rg = new THREE.Group();
        const pad = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(1.8, 2.0, 0.35, 16)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }))
        );
        const crystal = new THREE.Mesh(
          this.trackGeo(new THREE.OctahedronGeometry(0.75, 0)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9 }))
        );
        crystal.position.y = 1.4;
        rg.add(pad, crystal);
        rg.position.set(rx, ry, rz);
        this.scene.add(rg);
        this.staticBoxes.push({
          minX: rx - 1.8,
          maxX: rx + 1.8,
          minY: ry - 0.3,
          maxY: ry + 0.2,
          minZ: rz - 1.8,
          maxZ: rz + 1.8,
        });
        this.relics.push({ group: rg, x: rx, y: ry, z: rz, collected: false, label });
      });
      this.hintText = "Construcción 3D: Pulsa [E] para colocar bloques y sube hasta las 3 balizas celestes";
      this.hintTimer = 5.5;
    }

    // Defensa: Central Reactor at (0, gy, 0)
    if (mode === "defensa") {
      this.player.z = 12;
      this.player.y = this.terrainY(0, 12) + 0.1;
      const ry = this.terrainY(0, 0);
      const rg = new THREE.Group();
      const ped = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(2.2, 2.6, 0.7, 16)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2433, metalness: 0.7, roughness: 0.28 }))
      );
      ped.position.y = 0.35;
      const core = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(1.15, 1)),
        this.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0ea5e9,
            emissiveIntensity: 0.85,
            metalness: 0.4,
            roughness: 0.18,
          })
        )
      );
      core.position.y = 2.2;
      const ring = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(1.8, 0.12, 10, 28)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc8a464, metalness: 0.85, roughness: 0.2 }))
      );
      ring.rotation.x = Math.PI * 0.42;
      ring.position.y = 2.2;
      rg.add(ped, core, ring);
      rg.position.set(0, ry, 0);
      this.scene.add(rg);
      this.reactorGroup = rg;
      this.hintText = "Pulsa [E] para desplegar torreta defensiva (máx. 4)";
      this.hintTimer = 5;
    }

    // Sigilo: 3 Hackable Data Terminals
    if (mode === "sigilo") {
      const spots: [number, number][] = [
        [-14, 0],
        [14, -4],
        [0, -22],
      ];
      spots.forEach(([tx, tz]) => {
        const ty = this.terrainY(tx, tz);
        const tg = new THREE.Group();
        const body = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(1.1, 1.8, 0.75)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1a202c, metalness: 0.7, roughness: 0.3 }))
        );
        body.position.y = 0.9;
        const scr = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.82, 0.62, 0.1)),
          this.trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              emissive: 0x0284c7,
              emissiveIntensity: 0.9,
            })
          )
        );
        scr.position.set(0, 1.35, 0.38);
        tg.add(body, scr);
        tg.position.set(tx, ty, tz);
        this.scene.add(tg);
        this.terminals.push({ group: tg, screen: scr, x: tx, y: ty, z: tz, hacked: false });
      });
      this.hintText = "Evita los conos de visión · Acércate a los 3 terminales y pulsa [E]";
      this.hintTimer = 5;
    }

    // Exploracion & Horror: 5 Relics / Cursed Seals with Beacons
    if (mode === "exploracion" || mode === "horror") {
      const isHorrorMode = mode === "horror";
      const relicNames = isHorrorMode
        ? [
            "Sello de Ceniza",
            "Relicario Sombrío",
            "Códice Prohibido",
            "Lámpara del Umbral",
            "Llave del Escape",
          ]
        : [
            "Estela del Umbral",
            "Archivo Cartográfico",
            "Núcleo Geodésico",
            "Obelisco Austral",
            "Cámara del Horizonte",
          ];
      const rad = Math.min(34, this.spec.worldSize * 0.34);
      const relicHex = isHorrorMode ? 0xf43f5e : 0x38bdf8;
      const relicEmissive = isHorrorMode ? 0x9f1239 : 0x0ea5e9;
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + 0.35;
        const rx = Math.cos(ang) * rad * (0.65 + (i % 2) * 0.3);
        const rz = Math.sin(ang) * rad * (0.65 + (i % 2) * 0.3);
        const ry = this.terrainY(rx, rz);
        const rg = new THREE.Group();
        const plinth = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(1.0, 1.3, 0.5, 8)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x262b38, roughness: 0.5 }))
        );
        plinth.position.y = 0.25;
        const crystal = new THREE.Mesh(
          this.trackGeo(new THREE.OctahedronGeometry(0.7, 0)),
          this.trackMat(
            new THREE.MeshStandardMaterial({
              color: relicHex,
              emissive: relicEmissive,
              emissiveIntensity: 0.9,
              metalness: 0.35,
              roughness: 0.15,
            })
          )
        );
        crystal.position.y = 1.65;
        const beam = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 14, 8)),
          this.trackMat(
            new THREE.MeshBasicMaterial({ color: relicHex, transparent: true, opacity: isHorrorMode ? 0.18 : 0.24 })
          )
        );
        beam.position.y = 8;
        rg.add(plinth, crystal, beam);
        rg.position.set(rx, ry, rz);
        this.scene.add(rg);
        this.relics.push({
          group: rg,
          x: rx,
          y: ry,
          z: rz,
          collected: false,
          label: relicNames[i],
        });
      }
      this.hintText = isHorrorMode
        ? "Sobrevive en la niebla con tu linterna y recoge los 5 sellos malditos"
        : "Sigue la brújula superior para recuperar las 5 reliquias";
      this.hintTimer = 5;
    }

    // Racing Circuit / Straight Drag / GP Checkpoints, Road Segments, Boost Pads & AI Rivals
    if (mode === "carrera") {
      const shape = this.spec.trackShape || "technical-gp";
      let pts: [number, number][] = [];
      if (shape === "straight-drag") {
        pts = [
          [0, 36],
          [0, 22],
          [0, 8],
          [0, -6],
          [0, -20],
          [0, -34],
        ];
      } else if (shape === "technical-gp") {
        pts = [
          [-20, 22],
          [-20, 4],
          [-20, -18],
          [-8, -28],
          [16, -24],
          [24, -8],
          [10, 0],
          [22, 16],
          [4, 24],
        ];
      } else if (shape === "figure-eight") {
        for (let i = 0; i < 12; i++) {
          const t = (i / 12) * Math.PI * 2;
          pts.push([Math.sin(t) * 29, Math.sin(t * 2) * 18]);
        }
      } else if (shape === "rally-offroad") {
        pts = [
          [0, 28],
          [18, 20],
          [28, 2],
          [16, -16],
          [24, -28],
          [-4, -26],
          [-24, -14],
          [-14, 4],
          [-24, 20],
        ];
      } else {
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2 + Math.PI * 0.5;
          pts.push([Math.cos(ang) * 26, Math.sin(ang) * 22]);
        }
      }

      const roadMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: shape === "rally-offroad" ? 0x6b4c35 : 0x1e222d,
          roughness: 0.85,
          metalness: 0.08,
        })
      );
      const stripeMat = this.trackMat(
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      const padMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.9,
        })
      );

      // Build continuous asphalt roadbed + turbo pads between waypoints
      const segLimit = shape === "straight-drag" ? pts.length - 1 : pts.length;
      for (let i = 0; i < segLimit; i++) {
        const [ax, az] = pts[i];
        const [bx, bz] = pts[(i + 1) % pts.length];
        const len = Math.hypot(bx - ax, bz - az);
        const midX = (ax + bx) * 0.5;
        const midZ = (az + bz) * 0.5;
        const midY = (this.terrainY(ax, az) + this.terrainY(bx, bz)) * 0.5;
        const yaw = Math.atan2(-(bx - ax), -(bz - az));
        const road = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(7.6, 0.16, len + 2.2)),
          roadMat
        );
        road.position.set(midX, midY + 0.06, midZ);
        road.rotation.y = yaw;
        road.receiveShadow = true;
        const dash = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.28, 0.05, Math.max(1.5, len * 0.55))),
          stripeMat
        );
        dash.position.set(midX, midY + 0.15, midZ);
        dash.rotation.y = yaw;
        this.scene.add(road, dash);
        this.modeMeshes.push(road, dash);

        if (i % 2 === 1) {
          const pad = new THREE.Mesh(
            this.trackGeo(new THREE.BoxGeometry(2.8, 0.12, 3.2)),
            padMat
          );
          pad.position.set(midX, midY + 0.14, midZ);
          pad.rotation.y = yaw;
          this.scene.add(pad);
          this.boostPads.push({ mesh: pad, x: midX, z: midZ });
        }
      }

      const gateGeo = this.trackGeo(new THREE.TorusGeometry(3.8, 0.26, 10, 28));
      for (let i = 0; i < pts.length; i++) {
        const [rx, rz] = pts[i];
        const [nx, nz] = pts[(i + 1) % pts.length];
        const ry = this.terrainY(rx, rz);
        const dirYaw =
          shape === "straight-drag" && i === pts.length - 1
            ? 0
            : Math.atan2(-(nx - rx), -(nz - rz));
        const isFirstTarget = shape === "straight-drag" ? i === 1 : i === 0;
        const mat = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: isFirstTarget ? 0xfacc15 : i === pts.length - 1 && shape === "straight-drag" ? 0x22c55e : 0x3b4459,
            emissive: isFirstTarget ? 0xca8a04 : 0x101828,
            emissiveIntensity: isFirstTarget ? 0.85 : 0.25,
            metalness: 0.7,
            roughness: 0.25,
          })
        );
        const ring = new THREE.Mesh(gateGeo, mat);
        ring.position.set(rx, ry + 3.4, rz);
        ring.rotation.y = dirYaw;
        this.scene.add(ring);
        this.checkpoints.push({ ring, x: rx, y: ry, z: rz, idx: i });
      }

      const startPt = pts[0];
      const nextPt = pts[1];
      const startYaw = Math.atan2(-(nextPt[0] - startPt[0]), -(nextPt[1] - startPt[1]));
      this.player.x = startPt[0];
      this.player.z = startPt[1];
      this.player.y = this.terrainY(startPt[0], startPt[1]);
      this.player.yaw = startYaw;
      this.checkpointIdx = shape === "straight-drag" ? 1 : 0;

      // Spawn 2 AI Rival Racers!
      const rivalCols = [0xef4444, 0x38bdf8];
      for (let r = 0; r < 2; r++) {
        const rg = new THREE.Group();
        const rMat = this.trackMat(
          new THREE.MeshStandardMaterial({ color: rivalCols[r], metalness: 0.55, roughness: 0.3 })
        );
        const rBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.7, 0.55, 3.2)), rMat);
        rBody.position.y = 0.52;
        const rTop = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.2, 0.4, 1.4)), rMat);
        rTop.position.set(0, 0.9, 0.15);
        rg.add(rBody, rTop);
        const rx = startPt[0] + (r === 0 ? -2.4 : 2.4);
        const rz = startPt[1] + 2.5;
        rg.position.set(rx, this.terrainY(rx, rz), rz);
        rg.rotation.y = startYaw;
        this.scene.add(rg);
        this.raceRivals.push({
          group: rg,
          wpIdx: 1,
          speed: (this.spec.playerSpeed * 1.45) + r * 2.2 + this.stage * 1.5,
          x: rx,
          z: rz,
          yaw: startYaw,
        });
      }

      this.hintText =
        shape === "straight-drag"
          ? "¡Carrera Drag! Acelera a fondo en la recta y usa [Shift] Turbo sobre los pads azules"
          : "Carrera GP: Sigue los arcos amarillos, pisa los pads turbo y supera a los rivales";
      this.hintTimer = 5;
    }

    // ==================== 10 NEW VIDEO GAME GENRES ====================

    // 1. Roguelike 3D: Procedural Dungeon + 3 Stat Shrines [E] + Locked Exit Portal
    if (mode === "roguelike") {
      const shrineDefs: [number, number, "heal" | "power" | "speed", number][] = [
        [-14, 12, "heal", 0x22c55e],
        [14, -4, "power", 0xf43f5e],
        [-14, -18, "speed", 0x38bdf8],
      ];
      for (const [sx, sz, kind, hex] of shrineDefs) {
        const sy = this.terrainY(sx, sz);
        const sg = new THREE.Group();
        const ped = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(1.0, 1.3, 0.7, 8)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 }))
        );
        ped.position.y = 0.35;
        const cr = new THREE.Mesh(
          this.trackGeo(new THREE.OctahedronGeometry(0.6, 0)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.8 }))
        );
        cr.position.y = 1.45;
        sg.add(ped, cr);
        sg.position.set(sx, sy, sz);
        this.scene.add(sg);
        this.shrines.push({ group: sg, crystal: cr, x: sx, z: sz, used: false, kind });
      }
      addGoalPortal(0, this.terrainY(0, -23), -23);
      this.hintText = "Roguelike: Activa altares [E], limpia la mazmorra y cruza el Portal Norte";
      this.hintTimer = 5.5;
    }

    // 2. Battle Royale 3D: Shrinking Storm Barrier + 4 Supply Loot Chests
    if (mode === "battle-royale") {
      this.stormRadius = 36;
      const chestSpots: [number, number][] = [[-16, -12], [16, -12], [-16, 10], [16, 10]];
      for (const [cx, cz] of chestSpots) {
        const cy = this.terrainY(cx, cz);
        const cg = new THREE.Group();
        const box = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(1.3, 0.9, 1.0)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5, roughness: 0.35 }))
        );
        box.position.y = 0.45;
        const glow = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(1.35, 0.2, 1.05)),
          this.trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
        );
        glow.position.y = 0.92;
        cg.add(box, glow);
        cg.position.set(cx, cy, cz);
        this.scene.add(cg);
        this.supplyChests.push({ group: cg, x: cx, z: cz, opened: false });
      }
      this.hintText = "Battle Royale: Busca botín en edificios [E], huye de la tormenta morada y sé el último";
      this.hintTimer = 5.5;
    }

    // 3. MOBA 3D: Twin Nexuses + Allied Minion Wave Push
    if (mode === "moba") {
      const makeNexus = (nx: number, nz: number, colHex: number, maxHp: number) => {
        const ny = this.terrainY(nx, nz);
        const ng = new THREE.Group();
        const base = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(2.6, 3.0, 0.8, 12)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 }))
        );
        base.position.y = 0.4;
        const core = new THREE.Mesh(
          this.trackGeo(new THREE.OctahedronGeometry(1.4, 1)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: colHex, emissive: colHex, emissiveIntensity: 0.9 }))
        );
        core.position.y = 2.5;
        ng.add(base, core);
        ng.position.set(nx, ny, nz);
        this.scene.add(ng);
        return { group: ng, core, x: nx, z: nz, hp: maxHp, maxHp };
      };
      this.allyNexus = makeNexus(0, 23, 0x38bdf8, 400);
      this.enemyNexus = makeNexus(0, -23, 0xef4444, 360 + this.stage * 80);
      this.hintText = "MOBA 3D: Avanza con tus súbditos [E torreta] y destruye el Nexus Rojo del norte";
      this.hintTimer = 5.5;
    }

    // 4. Hack & Slash / Musou 3D
    if (mode === "hack-slash") {
      this.hackCombo = 0;
      this.hintText = "Hack & Slash: [Click / F] tajo 360° · [Shift] Torbellino imparable";
      this.hintTimer = 5.5;
    }

    // 5. Shoot 'em Up / Bullet Hell 3D
    if (mode === "shootemup") {
      this.player.x = 0;
      this.player.z = 14;
      this.player.y = 2.2;
      this.hintText = "Shoot 'em Up 3D: A/D/W/S esquiva balas · [Click / Espacio] láser doble";
      this.hintTimer = 5.5;
    }

    // 6. Endless Runner 3D
    if (mode === "runner") {
      this.runnerLane = 1;
      this.runnerDistance = 0;
      this.runnerTarget = 280 + this.stage * 90;
      this.player.x = 0;
      this.player.z = 14;
      this.hintText = `Runner 3D: [A/D] o Flechas cambia de carril · [Espacio] salta · Meta ${this.runnerTarget}m`;
      this.hintTimer = 5.5;
    }

    // 7. Simulacion / Granja 3D: 6 Interactive Farm Plots + Barn Sell Counter
    if (mode === "simulacion") {
      const soilMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 }));
      const plotCoords: [number, number][] = [[-7, -2], [7, -2], [-7, 5], [7, 5], [-7, 12], [7, 12]];
      for (const [px, pz] of plotCoords) {
        const py = this.terrainY(px, pz);
        const pg = new THREE.Group();
        const bed = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(3.8, 0.25, 3.8)), soilMat);
        bed.position.y = 0.12;
        const crop = new THREE.Mesh(
          this.trackGeo(new THREE.ConeGeometry(0.7, 1.4, 6)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 }))
        );
        crop.position.y = 0.65;
        crop.scale.set(0.5, 0.25, 0.5);
        crop.visible = false;
        pg.add(bed, crop);
        pg.position.set(px, py, pz);
        this.scene.add(pg);
        this.farmPlots.push({ group: pg, crop, x: px, z: pz, stage: 0 });
      }
      this.hintText = "Simulación Granja: En cada parcela pulsa [E] para Plantar -> Regar -> Cosechar (6 cultivos)";
      this.hintTimer = 6;
    }

    // 8. Aventura Gráfica / Misterio 3D: 5 Interactive Clue Exhibits + Golden Vault
    if (mode === "aventura-grafica") {
      const clues: [number, number, string][] = [
        [-12, 10, "PISTA 1/5: Carta sellada — «La clave empieza en el ala oeste del museo»."],
        [12, 8, "PISTA 2/5: Diario del curador — «El código coincide con la constelación solar»."],
        [-12, -4, "PISTA 3/5: Retrato antiguo — Un engranaje oculto tras el marco revela «04»."],
        [12, -6, "PISTA 4/5: Reloj detenido a las 11:45 — Último dígito de la bóveda hallado."],
        [0, -14, "PISTA 5/5: ¡Llave Maestra encontrada! Ve a la Bóveda Dorada al norte y pulsa [E]."],
      ];
      const pedMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.5 }));
      for (const [cx, cz, txt] of clues) {
        const cy = this.terrainY(cx, cz);
        const cg = new THREE.Group();
        const ped = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.4, 1.2, 1.4)), pedMat);
        ped.position.y = 0.6;
        const beacon = new THREE.Mesh(
          this.trackGeo(new THREE.OctahedronGeometry(0.45, 0)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.85 }))
        );
        beacon.position.y = 1.85;
        cg.add(ped, beacon);
        cg.position.set(cx, cy, cz);
        this.scene.add(cg);
        this.clueNodes.push({ group: cg, beacon, x: cx, z: cz, inspected: false, text: txt });
      }
      addGoalPortal(0, this.terrainY(0, -21), -21);
      this.hintText = "Aventura Gráfica: Acércate a los 5 objetos brillantes y pulsa [E] para investigar";
      this.hintTimer = 6;
    }

    // 9. Arcade Laberinto 3D (Pac-Arena): Pellets + 4 Power Orbs
    if (mode === "arcade") {
      const pelletGeo = this.trackGeo(new THREE.SphereGeometry(0.32, 10, 8));
      const pelletMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.7 }));
      const orbGeo = this.trackGeo(new THREE.SphereGeometry(0.62, 14, 10));
      const orbMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.95 }));
      for (let gx = -16; gx <= 16; gx += 8) {
        for (let gz = -16; gz <= 16; gz += 8) {
          if (Math.abs(gx) < 2 && Math.abs(gz - 14) < 3) continue;
          const isCorner = Math.abs(gx) === 16 && Math.abs(gz) === 16;
          if (isCorner) {
            const m = new THREE.Mesh(orbGeo, orbMat);
            m.position.set(gx, 0.95, gz);
            this.scene.add(m);
            this.powerOrbs.push({ mesh: m, x: gx, z: gz, taken: false });
          } else {
            const grp = new THREE.Group();
            grp.add(new THREE.Mesh(pelletGeo, pelletMat));
            grp.position.set(gx, 0.75, gz);
            this.scene.add(grp);
            this.collectibles.push({ group: grp, x: gx, y: 0.75, z: gz, collected: false });
          }
        }
      }
      this.hintText = "Arcade Laberinto: Recoge todos los puntos · Los Orbes Cian hacen vulnerables a los fantasmas";
      this.hintTimer = 5.5;
    }

    // 10. Táctica / Tablero 3D: 3 Allied Squad Units on 8x8 Grid
    if (mode === "tactico") {
      const unitMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.55, roughness: 0.3 }));
      const allySpots: [number, number][] = [[-8, 10], [0, 8], [8, 10]];
      for (const [ux, uz] of allySpots) {
        const uy = this.terrainY(ux, uz);
        const um = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 1.6, 8)), unitMat);
        um.position.set(ux, uy + 0.9, uz);
        this.scene.add(um);
        this.tacticalUnits.push({ mesh: um, x: ux, z: uz, cd: 0.5 });
      }
      this.hintText = "Táctica 8×8: Muévete por casillas · [Click] disparo táctico · [E] salva del escuadrón aliado";
      this.hintTimer = 5.5;
    }

    // ==================== 12 NEW 3D VIDEO GAME GENRES ====================

    // 11. Tanques 3D
    if (mode === "tanques") {
      this.hintText = "Batalla de Tanques: WASD conduce blindado · Arrastra ratón apunta torreta · [Click/F] cañón pesado";
      this.hintTimer = 5.5;
    }

    // 12. Mecha 3D
    if (mode === "mecha") {
      this.hintText = "Combate Mecha: [Shift] propulsores · [Click/F] salva plasma/misiles sobre mechas rivales";
      this.hintTimer = 5.5;
    }

    // 13. Naval 3D
    if (mode === "naval") {
      const mineMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.6 }));
      for (let i = 0; i < 6; i++) {
        const bx = (rnd() - 0.5) * 34;
        const bz = (rnd() - 0.5) * 30;
        if (Math.hypot(bx, bz - 14) < 8) continue;
        const m = new THREE.Mesh(this.trackGeo(new THREE.DodecahedronGeometry(0.75, 0)), mineMat);
        m.position.set(bx, 0.35, bz);
        this.scene.add(m);
        this.waterBuoys.push({ mesh: m, x: bx, z: bz, hit: false });
      }
      this.hintText = "Batalla Naval: Navega el mar con WASD, evita minas rojas y hunde la flota pirata con [Click/F]";
      this.hintTimer = 5.5;
    }

    // 14. Skate 3D
    if (mode === "skate") {
      const coinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.85 }));
      const spots: [number, number, number][] = [
        [-8, 1.4, -8], [-8, 1.4, -2], [-8, 1.4, 4],
        [8, 1.4, -8], [8, 1.4, -2], [8, 1.4, 4],
        [0, 2.5, 0], [-2.5, 2.2, 0], [2.5, 2.2, 0],
        [0, 2.2, -22], [-10, 2.0, -22], [10, 2.0, -22],
      ];
      for (const [sx, sy, sz] of spots) {
        const m = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.55, 0.14, 8, 18)), coinMat);
        m.position.set(sx, this.terrainY(sx, sz) + sy, sz);
        this.scene.add(m);
        this.skateCoins.push({ mesh: m, x: sx, y: m.position.y, z: sz, taken: false });
      }
      this.hintText = "Skate 3D: Rueda por barandillas y rampas, salta [Espacio] para hacer trucos 360° y recoge los 12 aros";
      this.hintTimer = 5.5;
    }

    // 15. Golf 3D
    if (mode === "golf") {
      const gy = this.terrainY(0, 15);
      const ball = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.32, 16, 12)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }))
      );
      ball.position.set(0, gy + 0.32, 15);
      ball.castShadow = true;
      const holeRim = new THREE.Mesh(
        this.trackGeo(new THREE.TorusGeometry(0.95, 0.12, 8, 24)),
        this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }))
      );
      holeRim.rotation.x = Math.PI / 2;
      holeRim.position.set(0, this.terrainY(0, -21) + 0.24, -21);
      this.scene.add(ball, holeRim);
      this.modeMeshes.push(holeRim);
      this.golfBall = { mesh: ball, x: 0, y: gy + 0.32, z: 15, vx: 0, vy: 0, vz: 0 };
      this.hintText = "Golf 3D: Acércate a la bola blanca, apunta mirando al hoyo y pulsa [Click / F] para golpear";
      this.hintTimer = 5.5;
    }

    // 16. Zombis 3D
    if (mode === "zombis") {
      const pad = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(3.2, 3.5, 0.25, 24)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.65 }))
      );
      pad.position.set(0, this.terrainY(0, -22) + 0.15, -22);
      this.scene.add(pad);
      this.modeMeshes.push(pad);
      this.hintText = "Supervivencia Zombi: Resiste 2 oleadas de no-muertos y resiste en el distrito en ruinas";
      this.hintTimer = 5.5;
    }

    // 17. Cocina 3D
    if (mode === "cocina") {
      const stationDefs: [number, number, "prep" | "cook" | "serve", number][] = [
        [-9, 2, "prep", 0x22c55e],
        [0, 2, "cook", 0xf97316],
        [9, 2, "serve", 0x38bdf8],
      ];
      for (const [kx, kz, kind, hex] of stationDefs) {
        const ky = this.terrainY(kx, kz);
        const kg = new THREE.Group();
        const counter = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(3.6, 1.3, 2.2)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.35 }))
        );
        counter.position.y = 0.65;
        const orb = new THREE.Mesh(
          this.trackGeo(new THREE.OctahedronGeometry(0.55, 0)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.85 }))
        );
        orb.position.y = 2.05;
        kg.add(counter, orb);
        kg.position.set(kx, ky, kz);
        this.scene.add(kg);
        this.kitchenStations.push({ group: kg, orb, x: kx, z: kz, kind });
      }
      this.hintText = "Cocina Diner: [E] Verde (Ingredientes) -> [E] Naranja (Cocinar) -> [E] Azul (Servir 5 platos)";
      this.hintTimer = 6;
    }

    // 18. Minijuegos / Forjas Party 3D
    if (mode === "minijuegos") {
      const ringMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9 }));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const rad = i % 2 === 0 ? 10.5 : 15.5;
        const rx = Math.cos(a) * rad;
        const rz = Math.sin(a) * rad;
        const ry = this.terrainY(rx, rz) + 1.25;
        const rm = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.65, 0.16, 10, 20)), ringMat);
        rm.position.set(rx, ry, rz);
        this.scene.add(rm);
        this.partyRings.push({ mesh: rm, x: rx, z: rz, taken: false });
      }
      this.hintText = "Forjas Party: Salta [Espacio] sobre las barras giratorias amarillas y recoge los 10 aros neón";
      this.hintTimer = 6;
    }

    // 19. Cartas / Duelo Arcano 3D
    if (mode === "cartas") {
      const lg = new THREE.Group();
      const body = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.95, 1.25, 2.6, 8)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x581c87, metalness: 0.45, roughness: 0.35 }))
      );
      body.position.y = 1.9;
      const core = new THREE.Mesh(
        this.trackGeo(new THREE.OctahedronGeometry(0.85, 0)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.9 }))
      );
      core.position.y = 3.8;
      lg.add(body, core);
      lg.position.set(0, this.terrainY(0, -18), -18);
      this.scene.add(lg);
      this.enemyLeader = { group: lg, core, x: 0, z: -18, hp: 420 + this.stage * 100, maxHp: 420 + this.stage * 100 };
      this.hintText = "Duelo de Cartas 3D: [1] Invocar Gólem (30M) · [2] Fuego (25M) · [3] Curar (35M) · [4] Rayo (45M)";
      this.hintTimer = 6;
    }

    // 20. Gestión / City Tycoon 3D
    if (mode === "gestion") {
      const plotSpots: [number, number][] = [[-12, -5], [12, -5], [-12, 7], [12, 7]];
      const padMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.55 }));
      for (const [px, pz] of plotSpots) {
        const py = this.terrainY(px, pz);
        const pg = new THREE.Group();
        const pad = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(5.2, 0.25, 5.2)), padMat);
        pad.position.y = 0.14;
        const preview = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(4.2, 6.4, 4.2)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.4 }))
        );
        preview.position.y = 3.2;
        preview.visible = false;
        pg.add(pad, preview);
        pg.position.set(px, py, pz);
        this.scene.add(pg);
        this.cityPlots.push({ group: pg, mesh: preview, x: px, z: pz, built: false });
      }
      this.hintText = "Gestión Ciudad: Recauda oro automáticamente y pulsa [E] en los 4 solares dorados (80 oro c/u)";
      this.hintTimer = 6;
    }

    // 21. Francotirador 3D
    if (mode === "francotirador") {
      this.hintText = "Francotirador 3D: Pulsa [Z] o Clic Derecho para Mira Telescópica x3 y elimina los objetivos";
      this.hintTimer = 6;
    }

    // 22. Pesca 3D
    if (mode === "pesca") {
      const fishMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.75 }));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const fx = Math.cos(a) * (6.5 + (i % 2) * 3.5);
        const fz = -4 + Math.sin(a) * 5.5;
        const fm = new THREE.Mesh(this.trackGeo(new THREE.ConeGeometry(0.45, 1.35, 6)), fishMat);
        fm.rotation.x = Math.PI / 2;
        fm.position.set(fx, 0.12, fz);
        this.scene.add(fm);
        this.fishNodes.push({ mesh: fm, x: fx, z: fz, phase: i * 1.1, caught: false });
      }
      this.hintText = "Pesca 3D: Camina hasta la punta del muelle [Z=2] y pulsa [E] o [Click] para pescar los 6 peces";
      this.hintTimer = 6;
    }

    // 23. Snake 3D
    if (mode === "snake3d") {
      this.snakeSegs = [];
      this.snakeTrail = [];
      this.snakeFoods = [];
      this.snakeLen = 5;
      const headMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.6 }));
      const tailMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.35 }));
      for (let i = 0; i < 16; i++) {
        const seg = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(i === 0 ? 1.35 : 1.1, i === 0 ? 1.15 : 0.95, 1.15)), i === 0 ? headMat : tailMat);
        seg.visible = i < this.snakeLen;
        seg.position.set(0, 0.6, startZ + i * 1.1);
        this.scene.add(seg);
        this.snakeSegs.push({ mesh: seg, x: 0, z: startZ + i * 1.1 });
      }
      const foodMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.8 }));
      for (let i = 0; i < 10; i++) {
        const fx = (rnd() - 0.5) * 34;
        const fz = (rnd() - 0.5) * 34;
        const fm = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.65, 0)), foodMat);
        fm.position.set(fx, 0.85, fz);
        this.scene.add(fm);
        this.snakeFoods.push({ mesh: fm, x: fx, z: fz, taken: false });
      }
      this.hintText = "Snake 3D: Gira con [A/D] o Flechas · Come las 10 manzanas rojas sin chocar con muros ni tu cola";
      this.hintTimer = 6;
    }

    // 24. Pinball 3D
    if (mode === "pinball") {
      const bm = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.72, 16, 12)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.9, roughness: 0.15 }))
      );
      bm.position.set(9.8, 0.75, 16);
      this.scene.add(bm);
      this.pinballBall = { mesh: bm, x: 9.8, z: 16, vx: 0, vz: 0, launched: false };
      const bCols = [0xec4899, 0x38bdf8, 0xfacc15, 0x22c55e];
      [[-4.5, -10], [4.5, -10], [0, -15], [-3, -4], [3, -4]].forEach(([bx, bz], i) => {
        const m = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(1.5, 1.65, 1.3, 18)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: bCols[i % bCols.length], emissive: bCols[i % bCols.length], emissiveIntensity: 0.75 }))
        );
        m.position.set(bx, 0.68, bz);
        this.scene.add(m);
        this.pinballBumpers.push({ mesh: m, x: bx, z: bz, r: 1.65 });
      });
      const flipMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.5 }));
      const flPiv = new THREE.Group();
      flPiv.position.set(-5.2, 0.65, 16.5);
      const flBar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(4.4, 0.7, 0.8)), flipMat);
      flBar.position.x = 2.1;
      flPiv.add(flBar);
      this.scene.add(flPiv);
      this.pinballFlipperL = flPiv;

      const frPiv = new THREE.Group();
      frPiv.position.set(5.2, 0.65, 16.5);
      const frBar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(4.4, 0.7, 0.8)), flipMat);
      frBar.position.x = -2.1;
      frPiv.add(frBar);
      this.scene.add(frPiv);
      this.pinballFlipperR = frPiv;
      this.hintText = "Pinball 3D: [Espacio] Lanzar bola · [A] Flipper Izq · [D] Flipper Der · Meta: 1200 pts";
      this.hintTimer = 6;
    }

    // 25. Bowling 3D
    if (mode === "bowling") {
      const pinWhite = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
      const pinRed = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }));
      for (let row = 0; row < 4; row++) {
        for (let c = 0; c <= row; c++) {
          const px = (c - row * 0.5) * 1.45;
          const pz = -13 - row * 1.45;
          const pg = new THREE.Group();
          const body = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.22, 0.36, 1.35, 12)), pinWhite);
          body.position.y = 0.68;
          const neck = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12)), pinRed);
          neck.position.y = 1.05;
          pg.add(body, neck);
          pg.position.set(px, 0, pz);
          this.scene.add(pg);
          this.bowlingPins.push({ mesh: pg, x: px, z: pz, knocked: false, vx: 0, vz: 0 });
        }
      }
      const ballM = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.68, 18, 14)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.55, roughness: 0.2 }))
      );
      ballM.position.set(0, 0.68, 14);
      this.scene.add(ballM);
      this.bowlingBall = { mesh: ballM, x: 0, z: 14, vx: 0, vz: 0, rolling: false };
      this.hintText = "Bolos 3D: [A/D] Apuntar carril · [Espacio / Click] Lanzar bola para derribar los 10 bolos";
      this.hintTimer = 6;
    }

    // 26. Drift 3D
    if (mode === "drift") {
      const cpCoords: [number, number][] = [[0, 18], [18, 10], [20, -10], [0, -20], [-20, -10], [-18, 10]];
      cpCoords.forEach(([cx, cz], i) => {
        const ring = new THREE.Mesh(
          this.trackGeo(new THREE.TorusGeometry(3.2, 0.22, 10, 26)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: i === 0 ? 0xfacc15 : 0xec4899, emissive: 0x9d174d, emissiveIntensity: 0.6 }))
        );
        ring.position.set(cx, 2.2, cz);
        this.scene.add(ring);
        this.checkpoints.push({ ring, x: cx, y: 0, z: cz, idx: i });
      });
      this.hintText = "Drift 3D: Mantén [Espacio] al girar con [A/D] para derrapar y sumar 1000 pts de Drift";
      this.hintTimer = 6;
    }

    // 27. Boxeo 3D
    if (mode === "boxeo") {
      this.hintText = "Boxeo 3D: [Click / F] Puñetazo Jab/Hook · [Shift] Esquiva lateral · ¡Haz KO al rival!";
      this.hintTimer = 6;
    }

    // 28. Tenis 3D
    if (mode === "tenis") {
      const bm = new THREE.Mesh(
        this.trackGeo(new THREE.SphereGeometry(0.42, 14, 12)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd9f99d, emissive: 0x84cc16, emissiveIntensity: 0.65 }))
      );
      bm.position.set(0, 1.8, 4);
      this.scene.add(bm);
      this.tennisBall = { mesh: bm, x: 0, y: 1.8, z: 4, vx: 2.5, vy: 3.5, vz: 10 };
      this.hintText = "Tenis 3D: Muévete [WASD] hasta la pelota y pulsa [Click / Espacio] para devolver · Meta: 5 pts";
      this.hintTimer = 6;
    }

    // 29. Paracaídas 3D
    if (mode === "paracaidas") {
      this.skyRings = [];
      const ringMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75 }));
      for (let i = 0; i < 8; i++) {
        const y = 48 - i * 5.2;
        const rx = Math.sin(i * 1.3) * 8;
        const rz = Math.cos(i * 1.1) * 7;
        const rm = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(3.5, 0.3, 10, 24)), ringMat);
        rm.rotation.x = Math.PI / 2;
        rm.position.set(rx, y, rz);
        this.scene.add(rm);
        this.skyRings.push({ mesh: rm, x: rx, y, z: rz, passed: false });
      }
      this.hintText = "Paracaídas: Guía caída [WASD] por los aros · Pulsa [Espacio] para abrir el paracaídas y aterriza en la diana";
      this.hintTimer = 6;
    }

    // 30. Submarino 3D
    if (mode === "submarino") {
      this.subTreasures = [];
      const trMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.7 }));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        const tx = Math.cos(a) * 16;
        const tz = Math.sin(a) * 16;
        const ty = 3 + (i % 3) * 4;
        const tm = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.85, 0)), trMat);
        tm.position.set(tx, ty, tz);
        this.scene.add(tm);
        this.subTreasures.push({ mesh: tm, x: tx, y: ty, z: tz, taken: false });
      }
      this.hintText = "Submarino 3D: [WASD] Navegar · [Espacio/C] Subir/Bajar · [Click/F] Torpedo · Recoge 5 tesoros o limpia el mar";
      this.hintTimer = 6;
    }

    // 31. Alpinismo 3D
    if (mode === "alpinismo") {
      this.climbLedges = [
        { x: -4, y: 3.5, z: -6.0 }, { x: 3, y: 6.3, z: -6.0 }, { x: -3, y: 9.5, z: -6.0 },
        { x: 4, y: 12.9, z: -6.0 }, { x: -2, y: 16.3, z: -6.0 }, { x: 3, y: 19.7, z: -6.0 },
        { x: 0, y: 23.1, z: -6.0 }, { x: 0, y: 26.2, z: -8.0 },
      ];
      this.hintText = "Alpinismo 3D: Acércate a la pared norte y sube con [W] y [Espacio] salto dyno hasta la bandera roja (26m)";
      this.hintTimer = 6;
    }

    // 32. Tren 3D
    if (mode === "tren") {
      this.trainStations = [];
      const stCoords: [number, number][] = [[0, -22], [22, 0], [0, 22]];
      stCoords.forEach(([sx, sz]) => {
        const mk = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.8, 0.8, 6, 12)),
          this.trackMat(new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.45 }))
        );
        mk.position.set(sx, 3.0, sz);
        this.scene.add(mk);
        this.trainStations.push({ x: sx, z: sz, visited: false, marker: mk });
      });
      this.trainAngle = Math.PI * 0.5;
      this.trainSpeed = 12;
      this.hintText = "Tren Expreso 3D: [W/S] Acelerar/Frenar · Frena en las 3 estaciones verdes (< 12 km/h) y pulsa [E]";
      this.hintTimer = 6;
    }

    // 33. Caballos 3D
    if (mode === "caballos") {
      this.horseHurdles = [];
      const barMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
      const postMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const hx = Math.cos(a) * 19;
        const hz = Math.sin(a) * 19;
        const hg = new THREE.Group();
        const bar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(5.2, 0.35, 0.35)), barMat);
        bar.position.y = 1.25;
        const pL = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.3, 1.7, 0.3)), postMat);
        pL.position.set(-2.6, 0.85, 0);
        const pR = pL.clone();
        pR.position.x = 2.6;
        hg.add(bar, pL, pR);
        hg.position.set(hx, 0, hz);
        hg.rotation.y = -a;
        this.scene.add(hg);
        this.horseHurdles.push({ mesh: hg, x: hx, z: hz, cleared: false });
      }
      this.hintText = "Hípica 3D: Galopa [WASD + Shift] por la pista circular y salta [Espacio] las 8 vallas";
      this.hintTimer = 6;
    }

    // 34. Ajedrez 3D
    if (mode === "ajedrez3d") {
      this.chessPieces = [];
      const wMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.15 }));
      const bMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 }));
      const spawnPiece = (side: "w" | "b", kind: "K" | "Q" | "R" | "N" | "P", col: number, row: number) => {
        const g = new THREE.Group();
        const mat = side === "w" ? wMat : bMat;
        const base = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.75, 0.9, 0.4, 14)), mat);
        base.position.y = 0.25;
        const h = kind === "K" ? 2.4 : kind === "Q" ? 2.1 : kind === "R" ? 1.6 : kind === "N" ? 1.5 : 1.1;
        const colMesh = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.35, 0.55, h, 12)), mat);
        colMesh.position.y = 0.4 + h * 0.5;
        const top = new THREE.Mesh(
          kind === "K" || kind === "Q" ? this.trackGeo(new THREE.OctahedronGeometry(0.42, 0)) : this.trackGeo(new THREE.SphereGeometry(0.38, 10, 8)),
          mat
        );
        top.position.y = 0.4 + h + 0.3;
        g.add(base, colMesh, top);
        g.position.set(-10.5 + col * 3, 0.15, -10.5 + row * 3);
        this.scene.add(g);
        this.chessPieces.push({ group: g, side, kind, col, row, alive: true });
      };
      (["R", "N", "Q", "K", "R"] as const).forEach((k, idx) => {
        spawnPiece("b", k, idx + 1, 0);
        spawnPiece("w", k, idx + 1, 7);
      });
      for (let c = 1; c <= 5; c++) {
        spawnPiece("b", "P", c, 1);
        spawnPiece("w", "P", c, 6);
      }
      const cur = new THREE.Mesh(
        this.trackGeo(new THREE.RingGeometry(1.05, 1.35, 24)),
        this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }))
      );
      cur.rotation.x = -Math.PI / 2;
      cur.position.set(-10.5 + 4 * 3, 0.22, -10.5 + 6 * 3);
      this.scene.add(cur);
      this.chessCursorMesh = cur;
      this.hintText = "Ajedrez 3D: Mueve el cursor [WASD/Flechas] · Pulsa [E/Espacio/Click] para elegir y mover · Captura al Rey rival";
      this.hintTimer = 6;
    }

    // ==================== 9 DEDICATED 40-GENRE MODES ====================

    // 35. TPS 3D (Shooter en Tercera Persona)
    if (mode === "tps") {
      this.hintText = "TPS 3D: Vista sobre el hombro · Usa coberturas tácticas y elimina las oleadas con [Click/F]";
      this.hintTimer = 5.5;
    }

    // 36. Looter Shooter & 37. Roguelike Looter Shooter
    if (mode === "looter-shooter" || mode === "roguelike-looter") {
      const chestSpots: [number, number][] = [[-14, -10], [14, -10], [-14, 10], [14, 10]];
      const tiers = ["Raro", "Épico", "Legendario", "Mítico"];
      chestSpots.forEach(([cx, cz], idx) => {
        const cy = this.terrainY(cx, cz);
        const cg = new THREE.Group();
        const box = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(1.4, 0.9, 1.0)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: idx >= 2 ? 0xa855f7 : 0xf59e0b, metalness: 0.65, roughness: 0.25 }))
        );
        box.position.y = 0.45;
        const glow = new THREE.Mesh(
          this.trackGeo(new THREE.OctahedronGeometry(0.42, 0)),
          this.trackMat(new THREE.MeshBasicMaterial({ color: idx === 3 ? 0xfacc15 : 0x38bdf8 }))
        );
        glow.position.y = 1.45;
        cg.add(box, glow);
        cg.position.set(cx, cy, cz);
        this.scene.add(cg);
        this.supplyChests.push({ group: cg, x: cx, z: cz, opened: false });
      });
      if (mode === "roguelike-looter") {
        const shrineDefs: [number, number, "heal" | "power" | "speed", number][] = [
          [-8, 0, "heal", 0x22c55e],
          [8, 0, "power", 0xf43f5e],
        ];
        for (const [sx, sz, kind, hex] of shrineDefs) {
          const sy = this.terrainY(sx, sz);
          const sg = new THREE.Group();
          const ped = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(1.0, 1.2, 0.6, 8)), this.trackMat(new THREE.MeshStandardMaterial({ color: 0x334155 })));
          ped.position.y = 0.3;
          const cr = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.55, 0)), this.trackMat(new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.85 })));
          cr.position.y = 1.35;
          sg.add(ped, cr);
          sg.position.set(sx, sy, sz);
          this.scene.add(sg);
          this.shrines.push({ group: sg, crystal: cr, x: sx, z: sz, used: false, kind });
        }
        addGoalPortal(0, this.terrainY(0, -19), -19);
      }
      this.hintText = mode === "roguelike-looter"
        ? `Roguelike Looter [${tiers[0]}]: Abre cofres y altares [E], limpia la sala y cruza el Portal`
        : "Looter Shooter: Abre los 4 cofres [E] para mejorar tu arma hasta Mítico y derrota al escuadrón";
      this.hintTimer = 6;
    }

    // 38. Acción y Aventura 3D
    if (mode === "accion-aventura") {
      const relicNames = ["Amuleto Solar", "Corona Antigua", "Llave del Templo"];
      [[-12, -4], [12, -4], [0, 4]].forEach(([rx, rz], i) => {
        const ry = this.terrainY(rx, rz);
        const rg = new THREE.Group();
        const plinth = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.9, 1.1, 0.5, 8)), this.trackMat(new THREE.MeshStandardMaterial({ color: 0x57534e })));
        plinth.position.y = 0.25;
        const orb = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.6, 0)), this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.85 })));
        orb.position.y = 1.45;
        rg.add(plinth, orb);
        rg.position.set(rx, ry, rz);
        this.scene.add(rg);
        this.relics.push({ group: rg, x: rx, y: ry, z: rz, collected: false, label: relicNames[i] });
      });
      addGoalPortal(0, this.terrainY(0, -20), -20);
      this.hintText = "Acción y Aventura: Reúne las 3 reliquias doradas, derrota a los guardianes y cruza el Portal";
      this.hintTimer = 6;
    }

    // 39. MMORPG Raid & Plaza 3D
    if (mode === "mmorpg") {
      const npcMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.4 }));
      const ng = new THREE.Group();
      const body = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.4, 0.5, 1.5, 10)), npcMat);
      body.position.y = 0.75;
      const marker = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.28, 0)), this.trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 })));
      marker.position.y = 2.2;
      ng.add(body, marker);
      const ny = this.terrainY(-5, 10);
      ng.position.set(-5, ny, 10);
      this.scene.add(ng);
      this.npcs.push({ group: ng, marker, x: -5, y: ny, z: 10, talked: false, line: "COMANDANTE RAID: ¡Tu grupo de 2 aliados ya ataca al Jefe del norte! Apóyalos." });

      // 2 AI Party Allies fighting with player!
      [[-3, 12], [3, 12]].forEach(([ax, az]) => {
        const am = new THREE.Mesh(
          this.trackGeo(new THREE.CylinderGeometry(0.38, 0.48, 1.55, 10)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0284c7, emissiveIntensity: 0.55 }))
        );
        am.position.set(ax, this.terrainY(ax, az) + 0.85, az);
        this.scene.add(am);
        this.allySummons.push({ mesh: am, x: ax, z: az, hp: 200, cd: 0.4, alive: true });
      });
      this.hintText = "MMORPG Raid: Habla con el Comandante [E] y combate junto a tu Party de aliados contra el Jefe";
      this.hintTimer = 6;
    }

    // 40. Survival Horror 3D (Flashlight Battery + Cursed Seals + Battery Crates)
    if (mode === "survival-horror") {
      this.lanternBattery = 100;
      this.batteryCrates = [];
      const batMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.8 }));
      [[-12, 8], [12, 8], [0, -6], [-12, -14], [12, -14]].forEach(([bx, bz], i) => {
        const by = this.terrainY(bx, bz);
        const bm = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.95, 0.65, 0.7)), batMat);
        bm.position.set(bx, by + 0.45, bz);
        this.scene.add(bm);
        this.batteryCrates.push({ mesh: bm, x: bx, z: bz, taken: false });
        if (i < 4) {
          const rg = new THREE.Group();
          const plinth = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.8, 1.0, 0.4, 8)), this.trackMat(new THREE.MeshStandardMaterial({ color: 0x27272a })));
          plinth.position.y = 0.2;
          const crystal = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.55, 0)), this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.9 })));
          crystal.position.y = 1.4;
          rg.add(plinth, crystal);
          rg.position.set(bx * 0.75, by, bz * 0.85);
          this.scene.add(rg);
          this.relics.push({ group: rg, x: bx * 0.75, y: by, z: bz * 0.85, collected: false, label: `Sello ${i + 1}/4` });
        }
      });
      this.hintText = "Survival Horror: Tu linterna consume batería · Recoge pilas verdes y los 4 sellos rojos";
      this.hintTimer = 6;
    }

    // 41. RTS & 42. Estrategia 4X
    if (mode === "rts" || mode === "estrategia-4x") {
      const makeCore = (nx: number, nz: number, colHex: number, maxHp: number) => {
        const ny = this.terrainY(nx, nz);
        const ng = new THREE.Group();
        const base = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(2.6, 3.0, 0.8, 12)), this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 })));
        base.position.y = 0.4;
        const core = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(1.4, 1)), this.trackMat(new THREE.MeshStandardMaterial({ color: colHex, emissive: colHex, emissiveIntensity: 0.9 })));
        core.position.y = 2.5;
        ng.add(base, core);
        ng.position.set(nx, ny, nz);
        this.scene.add(ng);
        return { group: ng, core, x: nx, z: nz, hp: maxHp, maxHp };
      };
      this.allyNexus = makeCore(0, 22, 0x38bdf8, 420);
      this.enemyNexus = makeCore(0, -22, 0xef4444, 420 + this.stage * 90);
      if (mode === "estrategia-4x") {
        [[-15, 4], [15, 4], [-15, -10], [15, -10]].forEach(([bx, bz]) => {
          const by = this.terrainY(bx, bz);
          const grp = new THREE.Group();
          const pad = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(3.0, 3.3, 0.35, 18)), this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b })));
          pad.position.y = 0.18;
          const beam = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.25, 0.25, 10, 10)), this.trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.6 })));
          beam.position.y = 5;
          grp.add(pad, beam);
          grp.position.set(bx, by, bz);
          this.scene.add(grp);
          this.captureBases.push({ group: grp, beam, x: bx, y: by, z: bz, progress: 0, captured: false });
        });
        this.hintText = "Estrategia 4X: Captura los 4 sectores [eXpandir], pulsa [E] para desplegar unidades [eXterminar] la ciudadela roja";
      } else {
        this.hintText = "RTS Tiempo Real: Pulsa [E] para desplegar Soldado (25E) o [T] Torreta (35E) y destruye la base enemiga";
      }
      this.hintTimer = 6;
    }

    // 43. Couch-Coop / Cooperativo Local 2 Jugadores
    if (mode === "couch-coop") {
      const p2g = new THREE.Group();
      const bodyMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.35, metalness: 0.3 }));
      const visorMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      const legMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
      const torso = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.75, 0.9, 0.48)), bodyMat);
      torso.position.y = 1.05;
      const head = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.32, 12, 10)), bodyMat);
      head.position.y = 1.75;
      const visor = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.45, 0.16, 0.15)), visorMat);
      visor.position.set(0, 1.78, -0.26);
      const legs = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.6, 0.6, 0.4)), legMat);
      legs.position.y = 0.3;
      p2g.add(torso, head, visor, legs);
      this.p2 = { x: 4, y: this.terrainY(4, 15), z: 15, yaw: 0, hp: 100, shootCd: 0 };
      p2g.position.set(this.p2.x, this.p2.y, this.p2.z);
      this.scene.add(p2g);
      this.p2Group = p2g;
      this.player.x = -4;
      this.player.z = 15;
      this.hintText = "Cooperativo Local: P1 [WASD + F/Click] · P2 [Flechas + Enter] · ¡Limpien todas las oleadas juntos!";
      this.hintTimer = 6.5;
    }

    // Destructible Voxel Structures (Only for destruction / sandbox / combat-cover modes!)
    if (VOXEL_TOWER_MODES.has(mode)) {
      const blockGeo = this.trackGeo(new THREE.BoxGeometry(1, 1, 1));
      const matDefs: Record<
        VoxelBlock["kind"],
        { color: number; rough: number; metal: number; hp: number; emissive?: number; opacity?: number }
      > = {
        wood: { color: 0x8a5d3b, rough: 0.88, metal: 0.06, hp: 40 },
        stone: { color: 0x717987, rough: 0.92, metal: 0.08, hp: 70 },
        metal: { color: 0x485266, rough: 0.35, metal: 0.82, hp: 110 },
        glass: { color: 0x8fb8de, rough: 0.14, metal: 0.15, hp: 20, opacity: 0.62 },
        explosive: { color: 0xc7472a, rough: 0.45, metal: 0.25, hp: 25, emissive: 0x6e1a09 },
      };
      const matPool = {} as Record<VoxelBlock["kind"], THREE.MeshStandardMaterial>;
      (Object.keys(matDefs) as VoxelBlock["kind"][]).forEach((k) => {
        const d = matDefs[k];
        matPool[k] = this.trackMat(
          new THREE.MeshStandardMaterial({
            color: d.color,
            roughness: d.rough,
            metalness: d.metal,
            emissive: d.emissive ?? 0x000000,
            emissiveIntensity: d.emissive ? 0.55 : 0,
            transparent: Boolean(d.opacity),
            opacity: d.opacity ?? 1,
          })
        );
      });

      const structCount = Math.max(0, Math.min(10, this.spec.structureCount));
      let blockId = 1;
      for (let s = 0; s < structCount; s++) {
        let cx = 0;
        let cz = 0;
        if (mode === "fisica") {
          cx = (s - (structCount - 1) * 0.5) * 7.5;
          cz = -14 - (s % 2) * 5;
        } else {
          const ang = (s / Math.max(1, structCount)) * Math.PI * 2 + 0.5;
          const rad = 12 + (s % 3) * 6;
          cx = Math.cos(ang) * rad;
          cz = Math.sin(ang) * rad;
        }
        const baseY = this.terrainY(cx, cz);
        const height = mode === "fisica" ? 5 : mode === "fps" ? 2 : 3;
        const matOrder: VoxelBlock["kind"][] =
          this.spec.structureMaterial === "mixed"
            ? ["stone", "wood", "glass", "metal", "explosive"]
            : [this.spec.structureMaterial];

        for (let y = 0; y < height; y++) {
          for (let bx = -1; bx <= 1; bx++) {
            for (let bz = -1; bz <= 1; bz++) {
              const isEdge = Math.abs(bx) === 1 || Math.abs(bz) === 1;
              if (!isEdge && y < height - 1 && !(y === 1 && bx === 0 && bz === 0)) continue;
              if (bz === 1 && bx === 0 && y < 2) continue;

              let bKind = matOrder[(y + s) % matOrder.length];
              if (y === 1 && bx === 0 && bz === 0) bKind = "explosive";

              const def = matDefs[bKind];
              const m = new THREE.Mesh(blockGeo, matPool[bKind]);
              const px = Math.round(cx + bx);
              const py = baseY + 0.5 + y;
              const pz = Math.round(cz + bz);
              m.position.set(px, py, pz);
              m.castShadow = !this.isSoftwareGl;
              m.receiveShadow = true;
              this.scene.add(m);

              this.blocks.push({
                id: blockId++,
                mesh: m,
                x: px,
                y: py,
                z: pz,
                vy: 0,
                hp: def.hp,
                maxHp: def.hp,
                kind: bKind,
                falling: false,
                alive: true,
              });
            }
          }
        }
      }
      this.rebuildBlockHash();
    }

    // Collectibles (Skipped where lane pellets, balls, notes, crops, or clues replace coin rings!)
    if (!NO_RING_COINS_MODES.has(mode)) {
      const colGeo = this.trackGeo(new THREE.OctahedronGeometry(0.42, 0));
      const colRingGeo = this.trackGeo(new THREE.TorusGeometry(0.58, 0.05, 8, 20));
      const colMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xc8a464,
          emissive: 0x99742c,
          emissiveIntensity: 0.65,
          metalness: 0.85,
          roughness: 0.2,
        })
      );
      const colCount = Math.max(0, Math.min(30, this.spec.collectibleCount));
      for (let i = 0; i < colCount; i++) {
        const ang = (i / Math.max(1, colCount)) * Math.PI * 2 + rnd() * 0.4;
        const dist = 7 + rnd() * (playLimit - 8);
        const x = Math.cos(ang) * dist;
        const z = Math.sin(ang) * dist;
        const y = this.terrainY(x, z) + 1.15;
        const grp = new THREE.Group();
        const gem = new THREE.Mesh(colGeo, colMat);
        const ring = new THREE.Mesh(colRingGeo, colMat);
        ring.rotation.x = Math.PI * 0.35;
        grp.add(gem, ring);
        grp.position.set(x, y, z);
        this.scene.add(grp);
        this.collectibles.push({ group: grp, x, y, z, collected: false });
      }
    }

    // Enemies
    this.spawnEnemies(this.spec.enemyCount, 1);
    this.emitHud();
  }

  private spawnEnemies(count: number, waveNum: number) {
    const rnd = mulberry32(this.spec.seed + waveNum * 97);
    const bodyMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x262936, metalness: 0.6, roughness: 0.35 })
    );
    const redMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd16d4a,
        emissive: 0x9c3217,
        emissiveIntensity: 0.75,
        roughness: 0.3,
      })
    );
    const goldMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc8a464, metalness: 0.8, roughness: 0.25 })
    );

    const noCombatModes = new Set([
      "ritmo",
      "runner",
      "simulacion",
      "aventura-grafica",
      "puzle",
      "construccion",
      "carrera",
      "drift",
      "cocina",
      "minijuegos",
      "skate",
      "golf",
      "gestion",
      "pesca",
      "snake3d",
      "pinball",
      "bowling",
      "paracaidas",
      "alpinismo",
      "tren",
      "caballos",
      "ajedrez3d",
    ]);
    const isBossMode =
      this.spec.mode === "jefe" ||
      this.spec.mode === "metroidvania" ||
      this.spec.mode === "mmorpg" ||
      this.spec.mode === "tactico";
    const rawCount = noCombatModes.has(this.spec.mode)
      ? 0
      : this.spec.mode === "deportes"
        ? 2
        : this.spec.mode === "boxeo" || this.spec.mode === "tenis"
          ? 1
          : this.spec.mode === "arcade"
            ? 4
            : this.spec.mode === "cartas"
              ? 3
              : this.spec.mode === "tactico"
                ? 5
                : this.spec.mode === "francotirador"
                  ? Math.max(5, count || 6)
                  : this.spec.mode === "tanques" || this.spec.mode === "mecha" || this.spec.mode === "naval" || this.spec.mode === "submarino" || this.spec.mode === "zombis" || this.spec.mode === "survival-horror"
                    ? Math.max(4, count || 5)
                    : this.spec.mode === "hack-slash" || this.spec.mode === "couch-coop"
                      ? Math.max(8, count)
                      : this.spec.mode === "roguelike" || this.spec.mode === "roguelike-looter" || this.spec.mode === "looter-shooter" || this.spec.mode === "battle-royale" || this.spec.mode === "moba" || this.spec.mode === "rts" || this.spec.mode === "estrategia-4x" || this.spec.mode === "shootemup" || this.spec.mode === "mmorpg" || this.spec.mode === "accion-aventura"
                        ? Math.max(5, count || 6)
                        : this.spec.mode === "lucha"
                          ? Math.max(1, Math.min(5, count || 3))
                          : count;
    const n = this.spec.mode === "jefe" ? Math.max(1, Math.min(4, rawCount)) : Math.max(0, Math.min(24, rawCount));
    this.enemiesTotal = n;
    if (this.spec.mode === "jefe") {
      this.hintText = "¡Derrota al Coloso Titán para ganar la batalla!";
      this.hintTimer = 5;
    }

    for (let i = 0; i < n; i++) {
      const isColossus = isBossMode && i === 0;
      const types: EnemyActor["type"][] =
        isColossus || (i === n - 1 && n >= 5 && this.spec.mode !== "arcade")
          ? ["juggernaut"]
          : this.spec.mode === "vuelo" || this.spec.mode === "shootemup" || this.spec.mode === "submarino"
            ? ["drone"]
            : ["sentinel", "crawler", "drone"];
      const eType = types[i % types.length];

      let ex = 0;
      let ez = 0;
      if (isColossus) {
        ex = 0;
        ez = this.spec.mode === "metroidvania" ? -21 : this.spec.mode === "tactico" ? -12 : -10;
      } else if (this.spec.mode === "boxeo") {
        ex = 0;
        ez = -5;
      } else if (this.spec.mode === "tenis") {
        ex = 0;
        ez = -14;
      } else if (this.spec.mode === "fisica") {
        ex = (i - (n - 1) * 0.5) * 4.5;
        ez = -14 - (i % 2) * 3;
      } else if (this.spec.mode === "francotirador") {
        ex = -12 + (i % 4) * 8 + (rnd() - 0.5) * 3;
        ez = -6 - Math.floor(i / 4) * 10 - rnd() * 6;
      } else if (this.spec.mode === "cartas") {
        ex = (i - 1) * 7;
        ez = -9;
      } else if (this.spec.mode === "lucha") {
        ex = (i - (n - 1) * 0.5) * 4.5;
        ez = -6 - (i % 2) * 3;
      } else if (this.spec.mode === "deportes") {
        ex = i === 0 ? 0 : 4;
        ez = i === 0 ? -21 : -9;
      } else if (this.spec.mode === "shootemup") {
        ex = (i - (n - 1) * 0.5) * 4.2;
        ez = -18 - (i % 2) * 5;
      } else if (this.spec.mode === "arcade") {
        ex = (i % 2 === 0 ? -1 : 1) * 10;
        ez = i < 2 ? -10 : 2;
      } else if (this.spec.mode === "tactico") {
        ex = (i - 2.5) * 5;
        ez = -8;
      } else if (this.spec.mode === "moba") {
        ex = (i % 3 - 1) * 14;
        ez = -10 - (i % 2) * 6;
      } else {
        const ang = (i / Math.max(1, n)) * Math.PI * 2 + 0.8;
        const rad = 14 + rnd() * (this.spec.worldSize * 0.26);
        ex = Math.cos(ang) * rad;
        ez = Math.sin(ang) * rad;
      }
      const ey =
        this.spec.mode === "naval"
          ? 0.2
          : this.spec.mode === "submarino"
            ? 5 + (i % 4) * 3.5
            : this.terrainY(ex, ez) +
              (eType === "drone"
                ? this.spec.mode === "vuelo"
                  ? 8 + (i % 3) * 2.5
                  : this.spec.mode === "shootemup"
                    ? 2.2
                    : 2.6
                : 0);

      const g = createGenreEnemyGroup({
        mode: this.spec.mode,
        eType,
        isColossus,
        isSoftwareGl: this.isSoftwareGl,
        trackGeo: (geo) => this.trackGeo(geo),
        trackMat: (mat) => this.trackMat(mat),
      });

      let visionCone: THREE.Mesh | undefined;
      if (this.spec.mode === "sigilo") {
        const coneGeo = this.trackGeo(new THREE.ConeGeometry(3.8, 11.5, 16, 1, true));
        coneGeo.rotateX(-Math.PI / 2);
        coneGeo.translate(0, 0.25, -5.75);
        const coneMat = this.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xf59e0b,
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        visionCone = new THREE.Mesh(coneGeo, coneMat);
        g.add(visionCone);
      }

      g.position.set(ex, ey, ez);
      this.scene.add(g);

      const hp = isColossus
        ? 540
        : (eType === "juggernaut" ? 140 : eType === "sentinel" ? 55 : 35) +
          (waveNum - 1) * 15;
      const canShoot = rnd() < this.spec.enemyShootRatio || eType === "juggernaut";

      this.enemies.push({
        group: g,
        visionCone,
        type: eType,
        x: ex,
        y: ey,
        z: ez,
        vx: 0,
        vy: 0,
        vz: 0,
        homeX: ex,
        homeZ: ez,
        facingYaw: rnd() * Math.PI * 2,
        hp,
        maxHp: hp,
        speed: isColossus
          ? 3.8
          : eType === "drone"
            ? 5.2
            : eType === "juggernaut"
              ? 3.2
              : this.spec.mode === "horror"
                ? 5.0
                : 4.2,
        canShoot,
        shootCd: 1.5 + rnd() * 2,
        hitFlash: 0,
        alive: true,
        bobPhase: rnd() * Math.PI * 2,
      });
    }
  }

  private hashKey(x: number, y: number, z: number): string {
    return `${Math.round(x)},${Math.round(y)},${Math.round(z)}`;
  }

  private rebuildBlockHash() {
    this.blockHash.clear();
    for (const b of this.blocks) {
      if (!b.alive) continue;
      const k = this.hashKey(b.x, b.y, b.z);
      const arr = this.blockHash.get(k);
      if (arr) arr.push(b);
      else this.blockHash.set(k, [b]);
    }
  }

  private damageBlock(b: VoxelBlock, dmg: number) {
    if (!b.alive) return;
    b.hp -= dmg;
    const ratio = Math.max(0.2, b.hp / b.maxHp);
    b.mesh.scale.setScalar(0.88 + ratio * 0.12);
    if (b.hp <= 0) {
      b.alive = false;
      b.mesh.visible = false;
      this.blocksDestroyed++;
      if (this.spec.mode === "construccion") {
        this.blocksInventory += 2;
      }
      this.score += 25;
      if (this.spec.sfxEnabled) gameAudio.playSfx(b.kind === "explosive" ? "boom" : "break");
      this.spawnBurst(b.x, b.y, b.z, b.kind === "explosive" ? 0xe05226 : 0xc8a464, 10);

      if (b.kind === "explosive") {
        this.explodeAt(b.x, b.y, b.z, 4.2, 85);
      }
      this.triggerUnsupportedCollapse(b.x, b.y, b.z);
      this.rebuildBlockHash();
    }
  }

  private triggerUnsupportedCollapse(bx: number, by: number, bz: number) {
    for (const other of this.blocks) {
      if (!other.alive || other.falling) continue;
      if (
        Math.abs(other.x - bx) <= 1.1 &&
        Math.abs(other.z - bz) <= 1.1 &&
        other.y > by + 0.5
      ) {
        other.falling = true;
      }
    }
  }

  private explodeAt(ex: number, ey: number, ez: number, radius: number, damage: number) {
    this.shake = Math.min(0.45, this.shake + 0.28);
    this.spawnBurst(ex, ey, ez, 0xff7a33, 18);
    if (this.spec.sfxEnabled) gameAudio.playSfx("boom");

    const rSq = radius * radius;
    for (const b of this.blocks) {
      if (!b.alive) continue;
      const dx = b.x - ex;
      const dy = b.y - ey;
      const dz = b.z - ez;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq <= rSq) {
        const falloff = 1 - Math.sqrt(dSq) / radius;
        this.damageBlock(b, damage * (0.4 + falloff * 0.8));
      }
    }
    for (const en of this.enemies) {
      if (!en.alive) continue;
      const dx = en.x - ex;
      const dy = en.y + 0.8 - ey;
      const dz = en.z - ez;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq <= rSq) {
        const falloff = 1 - Math.sqrt(dSq) / radius;
        this.damageEnemy(en, damage * (0.5 + falloff * 0.7));
      }
    }
  }

  private damageEnemy(en: EnemyActor, dmg: number) {
    if (!en.alive) return;
    const lvlBonus = this.spec.mode === "rpg" ? 1 + (this.rpgLevel - 1) * 0.18 : 1;
    const rogueBonus = this.spec.mode === "roguelike" ? this.rogueDamageMult : 1;
    const hackBonus = this.spec.mode === "hack-slash" ? 1 + Math.min(1.5, this.hackCombo * 0.08) : 1;
    en.hp -= dmg * lvlBonus * rogueBonus * hackBonus;
    en.hitFlash = 0.14;
    this.hitmarker = 0.16;
    this.spawnBurst(en.x, en.y + 0.9, en.z, 0xd16d4a, 6);
    if (en.hp <= 0) {
      en.alive = false;
      en.group.visible = false;
      this.score += en.type === "juggernaut" ? 300 : 120;
      if (this.spec.mode === "rpg") {
        this.grantXp(en.type === "juggernaut" ? 120 : 65);
      }
      if (this.spec.sfxEnabled) gameAudio.playSfx("stomp");
      this.spawnBurst(en.x, en.y + 1.0, en.z, 0xc8a464, 14);
    } else if (this.spec.sfxEnabled) {
      gameAudio.playSfx("hit");
    }
  }

  private grantXp(amount: number) {
    this.xp += amount;
    const nextReq = this.rpgLevel * 150;
    if (this.xp >= nextReq) {
      this.rpgLevel++;
      this.player.maxHp = 100 + (this.rpgLevel - 1) * 20;
      this.player.hp = this.player.maxHp;
      this.hintText = `¡Subiste a Nivel ${this.rpgLevel}! (+20 HP Máx y +18% daño)`;
      this.hintTimer = 3.5;
      this.spawnBurst(this.player.x, this.player.y + 1.4, this.player.z, 0x38bdf8, 16);
      if (this.spec.sfxEnabled) gameAudio.playSfx("win");
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number) {
    let spawned = 0;
    for (let i = 0; i < this.particlePool.length && spawned < count; i++) {
      const p = this.particlePool[i];
      if (p.active) continue;
      p.active = true;
      p.life = 0.38 + Math.random() * 0.25;
      p.maxLife = p.life;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(1);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
      p.vx = (Math.random() - 0.5) * 10;
      p.vy = 2 + Math.random() * 8;
      p.vz = (Math.random() - 0.5) * 10;
      spawned++;
    }
  }

  private fireWeapon() {
    if (this.gameState !== "playing" || this.player.shootCd > 0) return;

    // Non-combat utility modes skip gunfire
    if (
      this.spec.mode === "runner" ||
      this.spec.mode === "simulacion" ||
      this.spec.mode === "aventura-grafica" ||
      this.spec.mode === "arcade" ||
      this.spec.mode === "puzle" ||
      this.spec.mode === "ritmo" ||
      this.spec.mode === "cocina" ||
      this.spec.mode === "minijuegos" ||
      this.spec.mode === "skate" ||
      this.spec.mode === "gestion" ||
      this.spec.mode === "snake3d" ||
      this.spec.mode === "drift" ||
      this.spec.mode === "paracaidas" ||
      this.spec.mode === "alpinismo" ||
      this.spec.mode === "tren" ||
      this.spec.mode === "caballos"
    ) {
      return;
    }

    if (this.spec.mode === "ajedrez3d") {
      this.handleChessAction();
      return;
    }

    if (this.spec.mode === "pinball" && this.pinballBall && !this.pinballBall.launched) {
      this.pinballBall.launched = true;
      this.pinballBall.vx = -9.5 - Math.random() * 3.5;
      this.pinballBall.vz = -29;
      if (this.spec.sfxEnabled) gameAudio.playSfx("dash");
      return;
    }

    if (this.spec.mode === "bowling" && this.bowlingBall && !this.bowlingBall.rolling) {
      this.player.shootCd = 0.5;
      this.bowlingBall.rolling = true;
      this.bowlingBall.vx = -Math.sin(this.player.yaw) * 4.5;
      this.bowlingBall.vz = -26;
      this.bowlingThrowTimer = 0;
      if (this.spec.sfxEnabled) gameAudio.playSfx("dash");
      return;
    }

    if (this.spec.mode === "boxeo") {
      this.player.shootCd = 0.28;
      this.meleeAnimTimer = 0.22;
      this.boxingPunchSide = 1 - this.boxingPunchSide;
      const fx = -Math.sin(this.player.yaw);
      const fz = -Math.cos(this.player.yaw);
      this.spawnBurst(this.player.x + fx * 1.4, this.player.y + 1.4, this.player.z + fz * 1.4, 0x38bdf8, 8);
      if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
      for (const en of this.enemies) {
        if (!en.alive) continue;
        if (Math.hypot(en.x - this.player.x, en.z - this.player.z) < 3.6) {
          this.damageEnemy(en, 36);
          en.x += fx * 1.8;
          en.z += fz * 1.8;
          this.shake = 0.14;
        }
      }
      return;
    }

    if (this.spec.mode === "tenis" && this.tennisBall) {
      this.player.shootCd = 0.28;
      this.meleeAnimTimer = 0.22;
      const b = this.tennisBall;
      if (Math.hypot(b.x - this.player.x, b.z - this.player.z) < 4.2 && b.z > -1) {
        const aimX = Math.max(-8.5, Math.min(8.5, -Math.sin(this.player.yaw) * 14));
        b.vx = aimX;
        b.vy = 6.2;
        b.vz = -19 - this.stage * 1.6;
        this.spawnBurst(b.x, b.y, b.z, 0xd9f99d, 8);
        if (this.spec.sfxEnabled) gameAudio.playSfx("bounce");
      }
      return;
    }

    if (this.spec.mode === "submarino") {
      this.player.shootCd = 0.32;
      this.spawnProjectile(
        this.player.x - Math.sin(this.player.yaw) * 1.6,
        this.player.y,
        this.player.z - Math.cos(this.player.yaw) * 1.6,
        this.player.yaw,
        0,
        34,
        false,
        45,
        1.5,
        0,
        0x22d3ee
      );
      if (this.spec.sfxEnabled) gameAudio.playSfx("laser");
      return;
    }

    if (this.spec.mode === "pesca") {
      this.handleModeInteract();
      return;
    }

    if (this.spec.mode === "golf" && this.golfBall) {
      this.player.shootCd = 0.4;
      const b = this.golfBall;
      if (Math.hypot(b.x - this.player.x, b.z - this.player.z) < 3.6) {
        const fx = -Math.sin(this.player.yaw);
        const fz = -Math.cos(this.player.yaw);
        b.vx = fx * 22;
        b.vy = 4.2;
        b.vz = fz * 22;
        this.golfStrokes++;
        this.spawnBurst(b.x, b.y, b.z, 0xfacc15, 8);
        if (this.spec.sfxEnabled) gameAudio.playSfx("jump");
        this.hintText = `Golpe #${this.golfStrokes} — ¡Apunta hacia la bandera roja!`;
        this.hintTimer = 2.4;
      } else {
        this.hintText = "Acércate a la bola blanca (< 3.5m) para golpear";
        this.hintTimer = 2.0;
      }
      return;
    }

    if (this.spec.mode === "tanques") {
      this.player.shootCd = 0.55;
      this.spawnProjectile(
        this.player.x - Math.sin(this.player.yaw) * 1.8,
        this.player.y + 1.25,
        this.player.z - Math.cos(this.player.yaw) * 1.8,
        this.player.yaw,
        this.player.pitch + 0.04,
        42,
        false,
        75,
        3.4,
        4,
        0xf97316
      );
      this.shake = 0.14;
      if (this.spec.sfxEnabled) gameAudio.playSfx("boom");
      return;
    }

    if (this.spec.mode === "naval") {
      this.player.shootCd = 0.45;
      for (const off of [-0.08, 0.08]) {
        this.spawnProjectile(
          this.player.x,
          this.player.y + 1.0,
          this.player.z,
          this.player.yaw + off,
          0.06,
          36,
          false,
          48,
          2.2,
          5,
          0xfacc15
        );
      }
      if (this.spec.sfxEnabled) gameAudio.playSfx("boom");
      return;
    }

    if (this.spec.mode === "francotirador") {
      this.player.shootCd = 0.65;
      this.spawnProjectile(
        this.camera.position.x,
        this.camera.position.y - 0.08,
        this.camera.position.z,
        this.player.yaw,
        this.player.pitch,
        88,
        false,
        95,
        0,
        0,
        0xfacc15
      );
      this.muzzleTimer = 0.06;
      this.shake = 0.09;
      if (this.spec.sfxEnabled) gameAudio.playSfx("shoot");
      return;
    }

    // Hack & Slash 3D: Wide 360° luminous blade cleave + combo ramp
    if (this.spec.mode === "hack-slash") {
      this.player.shootCd = 0.26;
      this.meleeAnimTimer = 0.24;
      if (this.meleeArcMesh) {
        this.meleeArcMesh.visible = true;
        this.meleeArcMesh.position.set(this.player.x, this.player.y + 0.35, this.player.z);
      }
      this.spawnBurst(this.player.x, this.player.y + 1.0, this.player.z, 0xf59e0b, 12);
      if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
      let hitAny = false;
      for (const en of this.enemies) {
        if (!en.alive) continue;
        const dx = en.x - this.player.x;
        const dz = en.z - this.player.z;
        const d = Math.hypot(dx, dz) || 1;
        if (d < 4.4) {
          hitAny = true;
          this.damageEnemy(en, 36);
          en.x += (dx / d) * 1.8;
          en.z += (dz / d) * 1.8;
        }
      }
      if (hitAny) {
        this.hackCombo++;
        this.hackComboTimer = 3.5;
        this.shake = 0.14;
      }
      return;
    }

    // Shoot 'em Up 3D: Twin wingtip lasers north
    if (this.spec.mode === "shootemup") {
      this.player.shootCd = 0.15;
      this.spawnProjectile(this.player.x - 0.85, this.player.y, this.player.z - 0.9, 0, 0, 56, false, 28, 0, 0, 0x38bdf8);
      this.spawnProjectile(this.player.x + 0.85, this.player.y, this.player.z - 0.9, 0, 0, 56, false, 28, 0, 0, 0x38bdf8);
      if (this.spec.sfxEnabled) gameAudio.playSfx("laser");
      return;
    }

    // Lucha 3D: Melee shockwave punch + knockback!
    if (this.spec.mode === "lucha") {
      this.player.shootCd = 0.34;
      this.meleeAnimTimer = 0.22;
      if (this.meleeArcMesh) {
        this.meleeArcMesh.visible = true;
        this.meleeArcMesh.position.set(this.player.x, this.player.y + 0.35, this.player.z);
      }
      const fx = -Math.sin(this.player.yaw);
      const fz = -Math.cos(this.player.yaw);
      this.spawnBurst(this.player.x + fx * 1.4, this.player.y + 1.1, this.player.z + fz * 1.4, 0xf43f5e, 10);
      if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
      for (const en of this.enemies) {
        if (!en.alive) continue;
        const d = Math.hypot(en.x - this.player.x, en.z - this.player.z);
        if (d < 3.6) {
          this.damageEnemy(en, 34);
          en.x += fx * 2.4;
          en.z += fz * 2.4;
          this.shake = 0.14;
        }
      }
      return;
    }

    // Deportes 3D: Kick soccer ball!
    if (this.spec.mode === "deportes" && this.soccerBall) {
      this.player.shootCd = 0.32;
      this.meleeAnimTimer = 0.2;
      const b = this.soccerBall;
      const d = Math.hypot(b.x - this.player.x, b.z - this.player.z);
      if (d < 3.4) {
        const fx = -Math.sin(this.player.yaw);
        const fz = -Math.cos(this.player.yaw);
        b.vx = fx * 24;
        b.vy = 5.5;
        b.vz = fz * 24;
        this.spawnBurst(b.x, b.y, b.z, 0xfacc15, 8);
        if (this.spec.sfxEnabled) gameAudio.playSfx("jump");
      }
      return;
    }

    if (this.spec.mode === "fisica") {
      this.player.shootCd = 0.45;
      const spd = 18 + this.catapultPower * 24;
      this.spawnProjectile(
        this.camera.position.x,
        this.camera.position.y - 0.2,
        this.camera.position.z,
        this.player.yaw,
        this.player.pitch + 0.14,
        spd,
        false,
        80,
        3.6,
        15,
        0xc8a464
      );
      if (this.spec.sfxEnabled) gameAudio.playSfx("boom");
      return;
    }

    const w = this.weapon;
    const isFps = this.spec.mode === "fps" || this.spec.mode === "horror";
    const ox = isFps ? this.camera.position.x : this.player.x;
    const oy = isFps ? this.camera.position.y - 0.12 : this.player.y + 1.25;
    const oz = isFps ? this.camera.position.z : this.player.z;

    if (w === "escopeta") {
      this.player.shootCd = 0.48;
      for (let i = 0; i < 6; i++) {
        this.spawnProjectile(
          ox,
          oy,
          oz,
          this.player.yaw + (Math.random() - 0.5) * 0.16,
          this.player.pitch + (Math.random() - 0.5) * 0.1,
          44,
          false,
          18,
          0,
          0,
          0xffd27d
        );
      }
      if (this.spec.sfxEnabled) gameAudio.playSfx("shoot");
    } else if (w === "cohete") {
      this.player.shootCd = 0.65;
      this.spawnProjectile(
        ox,
        oy,
        oz,
        this.player.yaw,
        this.player.pitch,
        30,
        false,
        75,
        3.8,
        2.5,
        0xe05226
      );
      if (this.spec.sfxEnabled) gameAudio.playSfx("shoot");
    } else if (w === "plasma") {
      this.player.shootCd = 0.2;
      this.spawnProjectile(
        ox,
        oy,
        oz,
        this.player.yaw,
        this.player.pitch,
        46,
        false,
        28,
        0.9,
        0,
        0x4c7cf3
      );
      if (this.spec.sfxEnabled) gameAudio.playSfx("laser");
    } else {
      // bala
      this.player.shootCd = 0.16;
      this.spawnProjectile(
        ox,
        oy,
        oz,
        this.player.yaw,
        this.player.pitch,
        54,
        false,
        24,
        0,
        0,
        0xf2f3f5
      );
      if (this.spec.sfxEnabled) gameAudio.playSfx("shoot");
    }

    this.muzzleTimer = 0.06;
    this.shake = Math.min(0.18, this.shake + 0.04);
  }

  private spawnProjectile(
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    speed: number,
    fromEnemy: boolean,
    damage: number,
    splashRadius: number,
    gravity: number,
    colorHex: number
  ) {
    const geo = this.trackGeo(
      new THREE.SphereGeometry(splashRadius > 2 ? 0.24 : 0.13, 8, 6)
    );
    const mat = this.trackMat(new THREE.MeshBasicMaterial({ color: colorHex }));
    const mesh = new THREE.Mesh(geo, mat);

    const cp = Math.cos(pitch);
    const dx = -Math.sin(yaw) * cp;
    const dy = Math.sin(pitch);
    const dz = -Math.cos(yaw) * cp;

    mesh.position.set(x + dx * 0.75, y + dy * 0.75, z + dz * 0.75);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      x: mesh.position.x,
      y: mesh.position.y,
      z: mesh.position.z,
      vx: dx * speed,
      vy: dy * speed,
      vz: dz * speed,
      fromEnemy,
      damage,
      splashRadius,
      gravity,
      life: 3.2,
    });
  }

  private bindEvents() {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    this.renderer.domElement.addEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.addEventListener("contextmenu", this.handleContextMenu);
    window.addEventListener("pointermove", this.handlePointerMove);
    window.addEventListener("pointerup", this.handlePointerUp);
  }

  private handleContextMenu = (e: MouseEvent) => {
    if (this.spec.mode === "francotirador") {
      e.preventDefault();
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.paused) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT")
    ) {
      return;
    }
    this.keys[e.code] = true;
    if (e.code === "KeyR") this.restart();
    if (this.spec.mode === "ritmo") {
      const laneMap: Record<string, number> = {
        Digit1: 0, KeyA: 0, ArrowLeft: 0,
        Digit2: 1, KeyS: 1, ArrowDown: 1,
        Digit3: 2, KeyD: 2, ArrowUp: 2,
        Digit4: 3, KeyF: 3, ArrowRight: 3,
      };
      if (e.code in laneMap) {
        this.triggerRhythmLane(laneMap[e.code]);
        e.preventDefault();
        return;
      }
    }
    if (this.spec.mode === "cartas" && !e.repeat) {
      if (e.code === "Digit1") { this.castCardSpell(1); return; }
      if (e.code === "Digit2") { this.castCardSpell(2); return; }
      if (e.code === "Digit3") { this.castCardSpell(3); return; }
      if (e.code === "Digit4") { this.castCardSpell(4); return; }
    }
    if (this.spec.mode === "francotirador" && e.code === "KeyZ" && !e.repeat) {
      this.sniperScoped = !this.sniperScoped;
      this.camera.fov = this.sniperScoped ? 22 : 62;
      this.camera.updateProjectionMatrix();
      return;
    }
    if (this.spec.mode === "ajedrez3d" && !e.repeat) {
      if (e.code === "KeyA" || e.code === "ArrowLeft") this.chessCursorCol = Math.max(0, this.chessCursorCol - 1);
      if (e.code === "KeyD" || e.code === "ArrowRight") this.chessCursorCol = Math.min(7, this.chessCursorCol + 1);
      if (e.code === "KeyW" || e.code === "ArrowUp") this.chessCursorRow = Math.max(0, this.chessCursorRow - 1);
      if (e.code === "KeyS" || e.code === "ArrowDown") this.chessCursorRow = Math.min(7, this.chessCursorRow + 1);
      if (this.chessCursorMesh) {
        this.chessCursorMesh.position.set(-10.5 + this.chessCursorCol * 3, 0.22, -10.5 + this.chessCursorRow * 3);
      }
      if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") {
        this.handleChessAction();
      }
      e.preventDefault();
      return;
    }
    if (this.spec.mode === "paracaidas" && e.code === "Space" && !e.repeat) {
      this.parachuteOpen = !this.parachuteOpen;
      if (this.parachuteCanopy) this.parachuteCanopy.visible = this.parachuteOpen;
      this.hintText = this.parachuteOpen ? "¡Paracaídas desplegado! Dirige hacia la diana (0,0)" : "Caída libre acelerada";
      this.hintTimer = 2.0;
      if (this.spec.sfxEnabled) gameAudio.playSfx("dash");
    }
    if ((this.spec.mode === "pinball" || this.spec.mode === "bowling" || this.spec.mode === "tenis") && e.code === "Space" && !e.repeat) {
      this.fireWeapon();
    }
    if (this.spec.mode === "runner") {
      if ((e.code === "KeyA" || e.code === "ArrowLeft") && !e.repeat) {
        this.runnerLane = Math.max(0, this.runnerLane - 1);
      }
      if ((e.code === "KeyD" || e.code === "ArrowRight") && !e.repeat) {
        this.runnerLane = Math.min(2, this.runnerLane + 1);
      }
    }
    if (e.code === "Space" && this.spec.mode === "shootemup") {
      this.fireWeapon();
    }
    if (this.spec.mode !== "cartas") {
      if (e.code === "Digit1") this.weapon = "bala";
      if (e.code === "Digit2") this.weapon = "escopeta";
      if (e.code === "Digit3") this.weapon = "plasma";
      if (e.code === "Digit4") this.weapon = "cohete";
    }

    if (e.code === "Space" && this.spec.mode === "fisica") {
      this.catapultCharging = true;
    }
    if (e.code === "KeyJ" || e.code === "KeyF" || (e.code === "Enter" && this.spec.mode !== "couch-coop")) {
      this.fireWeapon();
    }
    if (this.spec.mode === "couch-coop" && (e.code === "Enter" || e.code === "ControlRight" || e.code === "KeyP")) {
      if (this.p2.shootCd <= 0 && this.p2.hp > 0) {
        this.p2.shootCd = 0.2;
        this.spawnProjectile(this.p2.x, this.p2.y + 1.2, this.p2.z, this.p2.yaw, 0, 48, false, 28, 0, 0, 0xf472b6);
        if (this.spec.sfxEnabled) gameAudio.playSfx("laser");
      }
    }
    if (
      e.code === "KeyT" ||
      (e.code === "KeyE" &&
        (this.spec.mode === "defensa" ||
          this.spec.mode === "sigilo" ||
          this.spec.mode === "rpg" ||
          this.spec.mode === "mmorpg" ||
          this.spec.mode === "estrategia" ||
          this.spec.mode === "rts" ||
          this.spec.mode === "estrategia-4x" ||
          this.spec.mode === "construccion" ||
          this.spec.mode === "roguelike" ||
          this.spec.mode === "roguelike-looter" ||
          this.spec.mode === "looter-shooter" ||
          this.spec.mode === "battle-royale" ||
          this.spec.mode === "moba" ||
          this.spec.mode === "simulacion" ||
          this.spec.mode === "aventura-grafica" ||
          this.spec.mode === "tactico" ||
          this.spec.mode === "cocina" ||
          this.spec.mode === "gestion" ||
          this.spec.mode === "pesca" ||
          this.spec.mode === "tren" ||
          this.spec.mode === "submarino"))
    ) {
      this.handleModeInteract(e.code === "KeyT");
    }

    if (
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)
    ) {
      e.preventDefault();
    }
  };

  private triggerRhythmLane(lane: number) {
    if (this.gameState !== "playing" || this.spec.mode !== "ritmo") return;
    const rec = this.rhythmReceptors[lane];
    if (rec) {
      rec.scale.set(1.25, 1.5, 1.25);
    }
    let bestNote: (typeof this.rhythmNotes)[number] | null = null;
    let bestDist = 2.65;
    for (const n of this.rhythmNotes) {
      if (n.hit || n.missed || n.lane !== lane) continue;
      const d = Math.abs(n.z - 10);
      if (d < bestDist) {
        bestDist = d;
        bestNote = n;
      }
    }
    if (bestNote) {
      bestNote.hit = true;
      bestNote.mesh.visible = false;
      this.rhythmCombo++;
      this.rhythmHits++;
      this.score += (bestDist < 1.1 ? 150 : 90) + this.rhythmCombo * 15;
      this.hintText = bestDist < 1.1 ? `¡PERFECTO! x${this.rhythmCombo}` : `¡BIEN! x${this.rhythmCombo}`;
      this.hintTimer = 1.2;
      this.spawnBurst(bestNote.mesh.position.x, bestNote.mesh.position.y, 10, 0x22c55e, 10);
      if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
      if (this.rhythmHits >= this.rhythmTarget) {
        this.completeStage();
      }
    } else {
      this.rhythmCombo = 0;
      if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
    }
  }

  private handleModeInteract(isAltKey = false) {
    if (this.gameState !== "playing") return;
    if (this.spec.mode === "rts" || this.spec.mode === "estrategia-4x") {
      if (isAltKey) {
        if (this.rtsEnergy < 35) {
          this.hintText = `Energía insuficiente (${Math.floor(this.rtsEnergy)}/35)`;
          this.hintTimer = 1.6;
          return;
        }
        if (this.turrets.length >= 4) {
          this.hintText = "Máximo de 4 torretas tácticas alcanzado";
          this.hintTimer = 1.8;
          return;
        }
        this.rtsEnergy -= 35;
        const tx = this.player.x;
        const tz = this.player.z;
        const ty = this.terrainY(tx, tz);
        const tg = new THREE.Group();
        const base = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 0.7, 10)), this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2430 })));
        base.position.y = 0.35;
        const head = new THREE.Group();
        head.position.y = 0.85;
        const pod = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.5, 0.36, 0.65)), this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8 })));
        head.add(pod);
        tg.add(base, head);
        tg.position.set(tx, ty, tz);
        this.scene.add(tg);
        this.turrets.push({ group: tg, head, x: tx, y: ty, z: tz, cd: 0.2 });
        this.hintText = `Torreta desplegada (${this.turrets.length}/4)`;
        this.hintTimer = 2.0;
        if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
        return;
      }
      if (this.rtsEnergy < 25) {
        this.hintText = `Energía insuficiente para Soldado (${Math.floor(this.rtsEnergy)}/25)`;
        this.hintTimer = 1.6;
        return;
      }
      this.rtsEnergy -= 25;
      const sx = this.player.x + (Math.random() - 0.5) * 2.5;
      const sz = this.player.z - 1.5;
      const sm = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.75, 1.35, 0.75)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0284c7, emissiveIntensity: 0.55 }))
      );
      sm.position.set(sx, this.terrainY(sx, sz) + 0.75, sz);
      this.scene.add(sm);
      this.allySummons.push({ mesh: sm, x: sx, z: sz, hp: 110, cd: 0.3, alive: true });
      this.hintText = "¡Unidad de asalto desplegada hacia la base rival!";
      this.hintTimer = 2.0;
      if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
      return;
    }
    if (this.spec.mode === "defensa" || this.spec.mode === "estrategia" || this.spec.mode === "moba") {
      if (this.turrets.length >= 4) {
        this.hintText = "Límite de 4 torretas activas alcanzado";
        this.hintTimer = 2.5;
        return;
      }
      const tx = this.player.x;
      const tz = this.player.z;
      const ty = this.terrainY(tx, tz);
      const tg = new THREE.Group();
      const base = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.45, 0.65, 0.7, 10)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.7, roughness: 0.3 }))
      );
      base.position.y = 0.35;
      const head = new THREE.Group();
      head.position.y = 0.85;
      const pod = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.5, 0.36, 0.65)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5, roughness: 0.25 }))
      );
      const barrel = new THREE.Mesh(
        this.trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 8)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc8a464, metalness: 0.85, roughness: 0.2 }))
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0, -0.45);
      head.add(pod, barrel);
      tg.add(base, head);
      tg.position.set(tx, ty, tz);
      this.scene.add(tg);
      this.turrets.push({ group: tg, head, x: tx, y: ty, z: tz, cd: 0.2 });
      this.hintText = `Torreta aliada ${this.turrets.length}/4 desplegada`;
      this.hintTimer = 2.2;
      if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
      return;
    }

    if (this.spec.mode === "roguelike" || this.spec.mode === "roguelike-looter") {
      for (const sh of this.shrines) {
        if (sh.used) continue;
        if (Math.hypot(this.player.x - sh.x, this.player.z - sh.z) < 3.6) {
          sh.used = true;
          const mat = sh.crystal.material as THREE.MeshStandardMaterial;
          mat.color.setHex(0x64748b);
          mat.emissive.setHex(0x1e293b);
          this.score += 180;
          if (sh.kind === "heal") {
            this.player.hp = this.player.maxHp;
            this.hintText = "Altar de Vida activado: ¡Salud al 100%!";
          } else if (sh.kind === "power") {
            this.rogueDamageMult += 0.35;
            this.hintText = "Altar de Furia activado: +35% Daño permanente";
          } else {
            this.spec.playerSpeed = Math.min(20, this.spec.playerSpeed + 2.5);
            this.hintText = "Altar del Viento activado: +Velocidad de exploración";
          }
          this.hintTimer = 3.2;
          this.spawnBurst(sh.x, 1.5, sh.z, 0x38bdf8, 12);
          if (this.spec.sfxEnabled) gameAudio.playSfx("win");
          return;
        }
      }
      if (this.spec.mode === "roguelike") {
        this.hintText = "Acércate a un Altar brillante (< 3.5m) para recibir su bendición";
        this.hintTimer = 2.2;
        return;
      }
    }

    if (this.spec.mode === "battle-royale" || this.spec.mode === "looter-shooter" || this.spec.mode === "roguelike-looter") {
      for (const ch of this.supplyChests) {
        if (ch.opened) continue;
        if (Math.hypot(this.player.x - ch.x, this.player.z - ch.z) < 3.6) {
          ch.opened = true;
          ch.group.scale.set(0.85, 0.55, 0.85);
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
          this.lootCollected++;
          const tiers = ["Común", "Raro", "Épico", "Legendario", "Mítico"];
          this.weaponTier = tiers[Math.min(tiers.length - 1, this.lootCollected)];
          this.rogueDamageMult += 0.25;
          this.weapon = this.weapon === "bala" ? "plasma" : this.weapon === "plasma" ? "escopeta" : "cohete";
          this.score += 240;
          this.hintText = `¡Botín [${this.weaponTier}]! +35 HP · Arma ${this.weapon.toUpperCase()} (+25% daño)`;
          this.hintTimer = 3.2;
          this.spawnBurst(ch.x, 1.2, ch.z, 0xfacc15, 14);
          if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
          return;
        }
      }
      this.hintText = "Acércate a un Cofre de suministros (< 3.5m) para equiparte";
      this.hintTimer = 2.2;
      return;
    }

    if (this.spec.mode === "simulacion") {
      for (const fp of this.farmPlots) {
        if (Math.hypot(this.player.x - fp.x, this.player.z - fp.z) < 3.6) {
          const mat = fp.crop.material as THREE.MeshStandardMaterial;
          if (fp.stage === 0) {
            fp.stage = 1;
            fp.crop.visible = true;
            fp.crop.scale.set(0.55, 0.45, 0.55);
            mat.color.setHex(0x22c55e);
            this.hintText = "Semilla plantada: pulsa [E] otra vez para regar";
            if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
          } else if (fp.stage === 1) {
            fp.stage = 2;
            fp.crop.scale.set(1.05, 1.35, 1.05);
            mat.color.setHex(0xfacc15);
            this.hintText = "¡Cultivo maduro! Pulsa [E] para cosechar";
            if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
          } else {
            fp.stage = 0;
            fp.crop.visible = false;
            this.plotsHarvested++;
            this.score += 220;
            this.spawnBurst(fp.x, 1.0, fp.z, 0xfacc15, 12);
            if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
            if (this.plotsHarvested >= 6) {
              this.completeStage();
              return;
            }
            this.hintText = `Cosecha ${this.plotsHarvested}/6 completada (+220 pts)`;
          }
          this.hintTimer = 3.0;
          return;
        }
      }
      this.hintText = "Párate sobre una parcela de tierra (< 3.5m) y pulsa [E]";
      this.hintTimer = 2.2;
      return;
    }

    if (this.spec.mode === "aventura-grafica") {
      for (const cn of this.clueNodes) {
        if (Math.hypot(this.player.x - cn.x, this.player.z - cn.z) < 3.6) {
          if (!cn.inspected) {
            cn.inspected = true;
            this.cluesFound++;
            this.score += 220;
            const mat = cn.beacon.material as THREE.MeshStandardMaterial;
            mat.color.setHex(0x22c55e);
            mat.emissive.setHex(0x16a34a);
            this.spawnBurst(cn.x, 1.8, cn.z, 0xfacc15, 12);
            if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
          }
          this.hintText = cn.text;
          this.hintTimer = 5.0;
          return;
        }
      }
      if (this.goalGroup && Math.hypot(this.player.x - this.goalPos.x, this.player.z - this.goalPos.z) < 4.0) {
        if (this.cluesFound >= this.clueNodes.length) {
          this.completeStage();
        } else {
          this.hintText = `La Bóveda requiere las ${this.clueNodes.length} pistas (${this.cluesFound}/${this.clueNodes.length})`;
          this.hintTimer = 3.0;
        }
        return;
      }
      this.hintText = "Acércate a un pedestal dorado (< 3.5m) para investigar pistas";
      this.hintTimer = 2.4;
      return;
    }

    if (this.spec.mode === "tactico") {
      if (this.tacticalTurnCd > 0) {
        this.hintText = `Escuadrón recargando (${this.tacticalTurnCd.toFixed(1)}s)`;
        this.hintTimer = 1.6;
        return;
      }
      const aliveEnemies = this.enemies.filter((e) => e.alive);
      if (aliveEnemies.length === 0) return;
      this.tacticalTurnCd = 1.5;
      for (const u of this.tacticalUnits) {
        let best = aliveEnemies[0];
        let bestD = Infinity;
        for (const en of aliveEnemies) {
          const d = Math.hypot(en.x - u.x, en.z - u.z);
          if (d < bestD) { bestD = d; best = en; }
        }
        const aimYaw = Math.atan2(-(best.x - u.x), -(best.z - u.z));
        this.spawnProjectile(u.x, this.terrainY(u.x, u.z) + 1.2, u.z, aimYaw, 0, 46, false, 34, 0, 0, 0x38bdf8);
      }
      this.hintText = "¡Salva táctica del escuadrón disparada!";
      this.hintTimer = 2.2;
      if (this.spec.sfxEnabled) gameAudio.playSfx("laser");
      return;
    }

    if (this.spec.mode === "rpg" || this.spec.mode === "mmorpg") {
      for (const npc of this.npcs) {
        if (Math.hypot(this.player.x - npc.x, this.player.z - npc.z) < 3.8) {
          if (!npc.talked) {
            npc.talked = true;
            this.npcsTalked++;
            this.score += 150;
            this.grantXp(90);
            (npc.marker.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
          }
          this.hintText = npc.line;
          this.hintTimer = 4.5;
          if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
          return;
        }
      }
      this.hintText = "Acércate a un aliado (< 3.5m) para hablar";
      this.hintTimer = 2;
      return;
    }

    if (this.spec.mode === "construccion") {
      if (this.blocksInventory <= 0) {
        this.hintText = "Sin bloques: mina cubos existentes con [Click / F]";
        this.hintTimer = 2.4;
        return;
      }
      const fx = -Math.sin(this.player.yaw);
      const fz = -Math.cos(this.player.yaw);
      const bx = Math.round(this.player.x + fx * 2.2);
      const bz = Math.round(this.player.z + fz * 2.2);
      const by = Math.max(this.terrainY(bx, bz) + 0.5, Math.round(this.player.y + 0.5) + 0.5);
      const m = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1, 1, 1)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45, metalness: 0.25 }))
      );
      m.position.set(bx, by, bz);
      m.castShadow = !this.isSoftwareGl;
      m.receiveShadow = true;
      this.scene.add(m);
      this.blocks.push({
        id: 10000 + this.blocks.length,
        mesh: m,
        x: bx,
        y: by,
        z: bz,
        vy: 0,
        hp: 60,
        maxHp: 60,
        kind: "stone",
        falling: false,
        alive: true,
      });
      this.rebuildBlockHash();
      this.blocksInventory--;
      this.blocksPlaced++;
      this.score += 20;
      if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
      return;
    }

    if (this.spec.mode === "sigilo") {
      let hackedAny = false;
      for (const term of this.terminals) {
        if (term.hacked) continue;
        if (Math.hypot(this.player.x - term.x, this.player.z - term.z) < 3.4) {
          term.hacked = true;
          hackedAny = true;
          (term.screen.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
          (term.screen.material as THREE.MeshStandardMaterial).emissive.setHex(0x16a34a);
          this.score += 250;
          this.stealthAlert = Math.max(0, this.stealthAlert - 35);
          this.spawnBurst(term.x, term.y + 1.4, term.z, 0x38bdf8, 12);
          if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
          const done = this.terminals.filter((t) => t.hacked).length;
          if (done >= this.terminals.length) {
            this.completeStage();
          } else {
            this.hintText = `Terminal ${done}/${this.terminals.length} hackeado`;
            this.hintTimer = 2.5;
          }
          break;
        }
      }
      if (!hackedAny) {
        this.hintText = "Acércate a un terminal cian (< 3m) para hackear";
        this.hintTimer = 2;
      }
      return;
    }

    if (this.spec.mode === "cocina") {
      for (const st of this.kitchenStations) {
        if (Math.hypot(this.player.x - st.x, this.player.z - st.z) < 4.2) {
          if (st.kind === "prep") {
            this.carriedDish = "raw";
            this.hintText = "Ingredientes listos: llévalos al Fogón Naranja [E]";
            if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
          } else if (st.kind === "cook") {
            if (this.carriedDish === "raw") {
              this.carriedDish = "cooked";
              this.hintText = "¡Plato cocinado! Entrégalo en la Ventanilla Azul [E]";
              this.spawnBurst(st.x, 1.8, st.z, 0xf97316, 10);
              if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
            } else {
              this.hintText = "Primero recoge ingredientes en la estación Verde";
            }
          } else if (st.kind === "serve") {
            if (this.carriedDish === "cooked") {
              this.carriedDish = null;
              this.ordersDone++;
              this.score += 260;
              this.spawnBurst(st.x, 1.8, st.z, 0x22c55e, 14);
              if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
              if (this.ordersDone >= this.ordersTarget) {
                this.completeStage();
                return;
              }
              this.hintText = `¡Pedido ${this.ordersDone}/${this.ordersTarget} servido (+260 pts)!`;
            } else {
              this.hintText = "Cocina primero el plato en el Fogón Naranja";
            }
          }
          this.hintTimer = 3.2;
          return;
        }
      }
      this.hintText = "Acércate a una estación de cocina (< 4m) y pulsa [E]";
      this.hintTimer = 2.2;
      return;
    }

    if (this.spec.mode === "gestion") {
      for (const pl of this.cityPlots) {
        if (pl.built) continue;
        if (Math.hypot(this.player.x - pl.x, this.player.z - pl.z) < 4.8) {
          if (this.cityGold < 80) {
            this.hintText = `Falta oro (${Math.floor(this.cityGold)}/80) — espera unos segundos a los impuestos`;
            this.hintTimer = 2.2;
            return;
          }
          this.cityGold -= 80;
          pl.built = true;
          pl.mesh.visible = true;
          this.buildingsBuilt++;
          this.score += 320;
          this.spawnBurst(pl.x, 3.0, pl.z, 0xfacc15, 16);
          if (this.spec.sfxEnabled) gameAudio.playSfx("win");
          if (this.buildingsBuilt >= this.cityPlots.length) {
            this.completeStage();
            return;
          }
          this.hintText = `¡Edificio ${this.buildingsBuilt}/${this.cityPlots.length} construido! +Ingresos pasivos`;
          this.hintTimer = 3.2;
          return;
        }
      }
      this.hintText = "Párate sobre un solar dorado libre y pulsa [E] (80 oro)";
      this.hintTimer = 2.2;
      return;
    }

    if (this.spec.mode === "pesca") {
      let bestFish: (typeof this.fishNodes)[number] | null = null;
      let bestDist = 16;
      for (const fn of this.fishNodes) {
        if (fn.caught) continue;
        const d = Math.hypot(fn.x - this.player.x, fn.z - this.player.z);
        if (d < bestDist) {
          bestDist = d;
          bestFish = fn;
        }
      }
      if (bestFish) {
        bestFish.caught = true;
        bestFish.mesh.visible = false;
        this.fishCaught++;
        this.score += 220;
        this.spawnBurst(bestFish.x, 0.8, bestFish.z, 0x38bdf8, 12);
        if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
        if (this.fishCaught >= this.fishTarget) {
          this.completeStage();
          return;
        }
        this.hintText = `¡Captura ${this.fishCaught}/${this.fishTarget} lograda (+220 pts)!`;
      } else {
        this.hintText = "Acércate a la punta del muelle [Z=2] para alcanzar peces";
      }
      this.hintTimer = 2.6;
      return;
    }

    if (this.spec.mode === "tren") {
      for (const st of this.trainStations) {
        if (!st.visited && Math.hypot(this.player.x - st.x, this.player.z - st.z) < 6.0) {
          if (this.trainSpeed > 11) {
            this.hintText = "¡Frena más [S] (< 11 km/h) para embarcar pasajeros!";
            this.hintTimer = 2.0;
            return;
          }
          st.visited = true;
          this.stationsDone++;
          (st.marker.material as THREE.MeshBasicMaterial).color.setHex(0x38bdf8);
          this.score += 320;
          this.spawnBurst(st.x, 2.5, st.z, 0x22c55e, 14);
          if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
          this.hintText = `Estación ${this.stationsDone}/${this.trainStations.length} completada (+320 pts)`;
          this.hintTimer = 2.8;
          if (this.stationsDone >= this.trainStations.length) {
            this.completeStage();
          }
          return;
        }
      }
      this.hintText = "Detente dentro de un haz verde y pulsa [E]";
      this.hintTimer = 2.0;
      return;
    }

    if (this.spec.mode === "submarino") {
      this.spawnBurst(this.player.x, this.player.y, this.player.z, 0x22d3ee, 10);
      if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
      const rem = this.subTreasures.filter((t) => !t.taken).length;
      this.hintText = `Sonar: ${rem} tesoros dorados detectados en el abismo`;
      this.hintTimer = 2.4;
      return;
    }
  }

  private handleChessAction() {
    if (this.gameState !== "playing" || this.spec.mode !== "ajedrez3d" || this.chessTurn !== "w") return;
    const c = this.chessCursorCol;
    const r = this.chessCursorRow;
    const clickedIdx = this.chessPieces.findIndex((pc) => pc.alive && pc.col === c && pc.row === r);
    if (clickedIdx >= 0 && this.chessPieces[clickedIdx].side === "w") {
      this.chessSelectedIdx = clickedIdx;
      const pc = this.chessPieces[clickedIdx];
      this.hintText = `Pieza seleccionada (${pc.kind}) en [${c + 1},${r + 1}] — elige destino y pulsa [Espacio/E]`;
      this.hintTimer = 2.8;
      if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
      return;
    }
    if (this.chessSelectedIdx >= 0) {
      const sel = this.chessPieces[this.chessSelectedIdx];
      if (!sel || !sel.alive) {
        this.chessSelectedIdx = -1;
        return;
      }
      const dc = Math.abs(c - sel.col);
      const dr = Math.abs(r - sel.row);
      const maxRange = sel.kind === "Q" || sel.kind === "R" ? 7 : sel.kind === "N" ? 3 : 2;
      if ((dc === 0 && dr === 0) || dc > maxRange || dr > maxRange) {
        this.hintText = "Movimiento fuera de alcance para esta pieza";
        this.hintTimer = 1.6;
        return;
      }
      if (clickedIdx >= 0 && this.chessPieces[clickedIdx].side === "b") {
        const cap = this.chessPieces[clickedIdx];
        cap.alive = false;
        cap.group.visible = false;
        this.chessCaptures++;
        this.score += cap.kind === "K" ? 650 : 220;
        this.spawnBurst(-10.5 + c * 3, 1.4, -10.5 + r * 3, 0xfacc15, 14);
        if (this.spec.sfxEnabled) gameAudio.playSfx("win");
        if (cap.kind === "K" || this.chessCaptures >= 6) {
          this.completeStage();
          return;
        }
      } else {
        if (this.spec.sfxEnabled) gameAudio.playSfx("jump");
      }
      sel.col = c;
      sel.row = r;
      sel.group.position.set(-10.5 + c * 3, 0.15, -10.5 + r * 3);
      this.chessSelectedIdx = -1;
      this.chessTurn = "b";
      this.chessAiTimer = 0.45;
      this.hintText = "Turno de las piezas negras...";
      this.hintTimer = 1.2;
    } else {
      this.hintText = "Coloca el cursor amarillo sobre una pieza blanca y pulsa [Espacio/E]";
      this.hintTimer = 2.0;
    }
  }

  private castCardSpell(slot: 1 | 2 | 3 | 4) {
    if (this.gameState !== "playing" || this.spec.mode !== "cartas") return;
    const costs: Record<1 | 2 | 3 | 4, number> = { 1: 30, 2: 25, 3: 35, 4: 45 };
    if (this.cardMana < costs[slot]) {
      this.hintText = `Maná insuficiente (${Math.round(this.cardMana)}/${costs[slot]})`;
      this.hintTimer = 1.6;
      return;
    }
    this.cardMana -= costs[slot];
    if (slot === 1) {
      const gm = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(1.1, 1.8, 1.1)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65 }))
      );
      gm.position.set(this.player.x + (Math.random() - 0.5) * 4, 1.0, this.player.z - 2.5);
      this.scene.add(gm);
      this.allySummons.push({ mesh: gm, x: gm.position.x, z: gm.position.z, hp: 90, cd: 0.4, alive: true });
      this.hintText = "Carta [1]: ¡Gólem Aliado invocado!";
      if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
    } else if (slot === 2) {
      this.spawnProjectile(this.player.x, this.player.y + 1.4, this.player.z, this.player.yaw, 0, 40, false, 70, 3.2, 0, 0xf97316);
      this.hintText = "Carta [2]: ¡Bola de Fuego lanzada!";
      if (this.spec.sfxEnabled) gameAudio.playSfx("boom");
    } else if (slot === 3) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
      this.spawnBurst(this.player.x, 1.4, this.player.z, 0x22c55e, 14);
      this.hintText = "Carta [3]: ¡Sanación Arcana (+35 HP)!";
      if (this.spec.sfxEnabled) gameAudio.playSfx("win");
    } else if (slot === 4) {
      for (const en of this.enemies) {
        if (en.alive) this.damageEnemy(en, 60);
      }
      if (this.enemyLeader) {
        this.enemyLeader.hp = Math.max(0, this.enemyLeader.hp - 75);
        this.spawnBurst(this.enemyLeader.x, 2.8, this.enemyLeader.z, 0xa855f7, 16);
      }
      this.hintText = "Carta [4]: ¡Tormenta de Rayos en toda la arena!";
      if (this.spec.sfxEnabled) gameAudio.playSfx("laser");
    }
    this.hintTimer = 2.4;
  }

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
    if (e.code === "Space" && this.spec.mode === "fisica" && this.catapultCharging) {
      this.catapultCharging = false;
      this.fireWeapon();
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.paused) return;
    if (e.button === 2 && this.spec.mode === "francotirador") {
      this.sniperScoped = !this.sniperScoped;
      this.camera.fov = this.sniperScoped ? 22 : 62;
      this.camera.updateProjectionMatrix();
      return;
    }
    this.draggingLook = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    if (e.button === 0) {
      if (this.spec.mode === "ritmo") {
        const rect = this.renderer.domElement.getBoundingClientRect();
        const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
        this.triggerRhythmLane(Math.min(3, Math.max(0, Math.floor(relX * 4))));
        return;
      }
      if (this.spec.mode === "ajedrez3d") {
        this.handleChessAction();
        return;
      }
      if (
        this.spec.mode !== "carrera" &&
        this.spec.mode !== "drift" &&
        this.spec.mode !== "puzle"
      ) {
        this.fireWeapon();
      }
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (document.pointerLockElement === this.renderer.domElement) {
      this.player.yaw -= e.movementX * 0.0024;
      this.player.pitch = Math.max(
        -0.95,
        Math.min(0.95, this.player.pitch - e.movementY * 0.0022)
      );
      return;
    }
    if (!this.draggingLook) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.player.yaw -= dx * 0.0052;
    this.player.pitch = Math.max(
      -0.9,
      Math.min(0.9, this.player.pitch - dy * 0.0042)
    );
  };

  private handlePointerUp = () => {
    this.draggingLook = false;
  };

  private loop = (now: number) => {
    if (this.destroyed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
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
      this.stepSimulation(dt);
    }
    this.renderer.render(this.scene, this.camera);
    this.drawHud();
    this.emitHud();

    this.frameId = requestAnimationFrame(this.loop);
  };

  private stepSimulation(dt: number) {
    for (const mx of this.mixers) mx.update(dt);
    this.player.shootCd = Math.max(0, this.player.shootCd - dt);
    this.player.dashCd = Math.max(0, this.player.dashCd - dt);
    this.player.dashTimer = Math.max(0, this.player.dashTimer - dt);
    this.player.invuln = Math.max(0, this.player.invuln - dt);
    this.shake = Math.max(0, this.shake - dt * 1.4);
    this.hitmarker = Math.max(0, this.hitmarker - dt);
    this.muzzleTimer = Math.max(0, this.muzzleTimer - dt);
    if (this.muzzleFlash) this.muzzleFlash.visible = this.muzzleTimer > 0;

    if (this.waterMesh) {
      this.waterMesh.position.y =
        (this.spec.terrainType === "island" ? 0.05 : -0.75) +
        Math.sin(this.elapsed * 1.6) * 0.06;
    }

    if (this.hintTimer > 0) {
      this.hintTimer = Math.max(0, this.hintTimer - dt);
      if (this.hintTimer <= 0) this.hintText = "";
    }

    if (this.gameState === "playing") {
      this.stageElapsed += dt;
      this.boostTimer = Math.max(0, this.boostTimer - dt);
      this.meleeAnimTimer = Math.max(0, this.meleeAnimTimer - dt);

      if (this.spec.mode === "carrera" || this.spec.mode === "drift") {
        this.stepVehicle(dt);
      } else if (this.spec.mode === "fisica") {
        this.stepCatapult(dt);
      } else if (this.spec.mode === "vuelo") {
        this.stepFlight(dt);
      } else if (this.spec.mode === "runner") {
        this.stepRunner(dt);
      } else if (this.spec.mode === "shootemup") {
        this.stepShootemup(dt);
      } else if (this.spec.mode === "snake3d") {
        this.stepSnake(dt);
      } else if (this.spec.mode === "pinball") {
        this.stepPinball(dt);
      } else if (this.spec.mode === "bowling") {
        this.stepBowling(dt);
      } else if (this.spec.mode === "paracaidas") {
        this.stepParachute(dt);
      } else if (this.spec.mode === "submarino") {
        this.stepSubmarine(dt);
      } else if (this.spec.mode === "tren") {
        this.stepTrain(dt);
      } else if (this.spec.mode === "ajedrez3d") {
        this.stepChess(dt);
      } else {
        this.stepCharacter(dt);
      }
      this.stepEnemies(dt);
      this.stepModeObjectives(dt);
      this.stepCollectibles(dt);
      this.stepProjectiles(dt);
      this.stepFallingBlocks(dt);

      // Animate bespoke scenery props (EQ equalizer bars, scrolling neon speed ribs, sweeper beams, melee arc)
      if (this.sceneryRefs.eqBars.length > 0) {
        for (let i = 0; i < this.sceneryRefs.eqBars.length; i++) {
          const bar = this.sceneryRefs.eqBars[i];
          bar.scale.y = 0.65 + Math.abs(Math.sin(this.elapsed * 6.5 + i * 0.7)) * 1.6;
        }
      }
      if (this.sceneryRefs.scrollingRibs.length > 0) {
        const ribSpd = this.spec.mode === "runner" ? 18 + this.stage * 2.8 : 14;
        for (const rib of this.sceneryRefs.scrollingRibs) {
          rib.position.z += ribSpd * dt;
          if (rib.position.z > 26) rib.position.z -= 52;
        }
      }
      if (this.sceneryRefs.sweeperBeams.length > 0 && this.spec.mode === "minijuegos") {
        const sweepSpd = 1.15 + this.stage * 0.25;
        for (const beam of this.sceneryRefs.sweeperBeams) {
          beam.rotation.y += dt * sweepSpd;
          const bYaw = beam.rotation.y;
          const bx = Math.cos(-bYaw);
          const bz = Math.sin(-bYaw);
          const distCenter = Math.hypot(this.player.x, this.player.z);
          if (distCenter > 1.5 && distCenter < 20.5 && this.player.y < 1.35) {
            const proj = this.player.x * bx + this.player.z * bz;
            if (proj > 0) {
              const perp = Math.abs(this.player.x * -bz + this.player.z * bx);
              if (perp < 0.85) {
                this.damagePlayer(15);
                this.player.vy = 9.5;
                this.player.x += -bz * 2.5;
                this.player.z += bx * 2.5;
              }
            }
          }
        }
      }
      if (this.meleeArcMesh) {
        if (this.meleeAnimTimer > 0) {
          this.meleeArcMesh.visible = true;
          this.meleeArcMesh.position.set(this.player.x, this.player.y + 0.35, this.player.z);
          this.meleeArcMesh.rotation.z += dt * 16;
        } else {
          this.meleeArcMesh.visible = false;
        }
      }

      // Update Pet companion following player
      if (this.petRig && this.playerGroup.visible) {
        const ptx = this.player.x + Math.cos(this.player.yaw) * 1.15;
        const ptz = this.player.z - Math.sin(this.player.yaw) * 1.15;
        const pty = this.spec.mode === "vuelo" ? this.player.y : this.terrainY(ptx, ptz);
        this.petRig.root.position.lerp(_v2.set(ptx, pty, ptz), 1 - Math.exp(-7 * dt));
        this.petRig.root.rotation.y = this.playerGroup.rotation.y;
        this.petRig.body.position.y = this.petRig.floatBob
          ? Math.sin(this.elapsed * 3.8) * 0.14
          : Math.abs(Math.sin(this.elapsed * 7)) * 0.05;
        if (this.petRig.tail) {
          this.petRig.tail.rotation.z = Math.sin(this.elapsed * 9) * 0.25;
        }
      }
    }

    this.stepParticles(dt);

    // Animate water gentle tide or volcanic lava emissive pulse
    if (this.waterMesh) {
      const baseWaterY = this.spec.terrainType === "island" ? 0.05 : -0.75;
      this.waterMesh.position.y = baseWaterY + Math.sin(this.elapsed * 1.45) * 0.05;
      if (this.spec.biome === "volcan") {
        const mat = this.waterMesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.55 + Math.sin(this.elapsed * 2.8) * 0.22;
      }
    }

    // Follow sun shadow light cleanly
    if (this.sunLight) {
      this.sunLight.position.set(this.player.x + 26, this.player.y + 38, this.player.z + 20);
      this.sunLight.target.position.set(this.player.x, this.player.y, this.player.z);
    }
  }

  private stepFlight(dt: number) {
    const p = this.player;
    const k = this.keys;
    if (k.KeyQ) p.yaw += dt * 2.2;
    if (k.KeyE) p.yaw -= dt * 2.2;

    const fwd = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    const strafe = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const asc = (k.Space ? 1 : 0) - (k.KeyC || k.ControlLeft ? 1 : 0);
    const boost = k.ShiftLeft || k.ShiftRight ? 1.75 : 1.0;

    const spd = this.spec.playerSpeed * 1.35 * boost;
    const tx = (-Math.sin(p.yaw) * fwd + Math.cos(p.yaw) * strafe) * spd;
    const tz = (-Math.cos(p.yaw) * fwd - Math.sin(p.yaw) * strafe) * spd;
    const ty = (asc * 9.5) + (fwd * Math.sin(p.pitch) * spd * 0.85);

    p.vx = THREE.MathUtils.damp(p.vx, tx, 6, dt);
    p.vz = THREE.MathUtils.damp(p.vz, tz, 6, dt);
    p.vy = THREE.MathUtils.damp(p.vy, ty, 6, dt);

    const lim = this.spec.worldSize * 0.45;
    p.x = Math.max(-lim, Math.min(lim, p.x + p.vx * dt));
    p.z = Math.max(-lim, Math.min(lim, p.z + p.vz * dt));
    const minY = this.terrainY(p.x, p.z) + 1.2;
    p.y = Math.max(minY, Math.min(28, p.y + p.vy * dt));

    this.playerGroup.position.set(p.x, p.y, p.z);
    this.playerGroup.rotation.y = p.yaw;
    this.playerGroup.rotation.x = -fwd * 0.22;
    this.playerGroup.rotation.z = -strafe * 0.28;

    const gate = this.checkpoints[this.checkpointIdx];
    if (gate && Math.hypot(p.x - gate.x, p.z - gate.z) < 4.5 && Math.abs(p.y - gate.y) < 4.5) {
      (gate.ring.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
      (gate.ring.material as THREE.MeshStandardMaterial).emissive.setHex(0x15803d);
      this.score += 180;
      if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
      this.checkpointIdx++;
      if (this.checkpointIdx >= this.checkpoints.length) {
        this.completeStage();
      } else {
        const nextGate = this.checkpoints[this.checkpointIdx];
        (nextGate.ring.material as THREE.MeshStandardMaterial).color.setHex(0xfacc15);
        (nextGate.ring.material as THREE.MeshStandardMaterial).emissive.setHex(0xeab308);
      }
    }

    const dist = 8.0;
    const camX = p.x + Math.sin(p.yaw) * dist;
    const camZ = p.z + Math.cos(p.yaw) * dist;
    const camY = Math.max(this.terrainY(camX, camZ) + 1.5, p.y + 3.0 - p.pitch * 3.5);
    _v1.set(camX, camY, camZ);
    this.camera.position.lerp(_v1, 1 - Math.exp(-10 * dt));
    this.camera.lookAt(p.x - Math.sin(p.yaw) * 3, p.y + 1.2, p.z - Math.cos(p.yaw) * 3);
  }

  private stepModeObjectives(dt: number) {
    const mode = this.spec.mode;

    // Universal configurable winCondition overrides
    if (this.spec.winCondition === "score" && this.score >= 1200 * this.stage) {
      this.completeStage();
      return;
    }
    if (this.spec.winCondition === "survive" && this.stageElapsed >= 35) {
      this.completeStage();
      return;
    }
    if (
      this.spec.winCondition === "collect" &&
      this.collectibles.length > 0 &&
      this.collectedCount >= this.collectibles.length
    ) {
      this.completeStage();
      return;
    }

    if (mode === "exploracion" || mode === "horror" || mode === "survival-horror" || mode === "accion-aventura" || mode === "construccion") {
      let collectedRelics = 0;
      for (const rel of this.relics) {
        if (rel.collected) {
          collectedRelics++;
          continue;
        }
        rel.group.children[1].rotation.y += dt * 1.8;
        if (
          Math.hypot(this.player.x - rel.x, this.player.z - rel.z) < 2.6 &&
          Math.abs(this.player.y - rel.y) < 3.2
        ) {
          rel.collected = true;
          rel.group.visible = false;
          collectedRelics++;
          this.score += 250;
          this.hintText = `${mode === "horror" || mode === "survival-horror" ? "Sello" : mode === "construccion" ? "Baliza" : "Reliquia"} ${collectedRelics}/${this.relics.length}: ${rel.label}`;
          this.hintTimer = 3.2;
          this.spawnBurst(rel.x, rel.y + 1.5, rel.z, mode === "horror" || mode === "survival-horror" ? 0xf43f5e : 0x38bdf8, 14);
          if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
        }
      }
      if (mode !== "accion-aventura" && this.relics.length > 0 && collectedRelics >= this.relics.length) {
        this.completeStage();
      }
    }

    if (mode === "rpg" || mode === "mmorpg") {
      for (const npc of this.npcs) {
        npc.marker.rotation.y += dt * 2.2;
      }
    }

    if (mode === "survival-horror") {
      this.lanternBattery = Math.max(8, this.lanternBattery - dt * 2.4);
      if (this.flashLight) {
        this.flashLight.intensity = 1.1 + (this.lanternBattery / 100) * 4.0;
        this.flashLight.position.set(this.player.x - Math.sin(this.player.yaw) * 1.3, this.player.y + 1.2, this.player.z - Math.cos(this.player.yaw) * 1.3);
      }
      for (const bc of this.batteryCrates) {
        if (bc.taken) continue;
        bc.mesh.rotation.y += dt * 2;
        if (Math.hypot(this.player.x - bc.x, this.player.z - bc.z) < 2.2) {
          bc.taken = true;
          bc.mesh.visible = false;
          this.lanternBattery = Math.min(100, this.lanternBattery + 45);
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
          this.score += 120;
          this.hintText = "¡Batería recogida! Linterna +45% y +20 HP";
          this.hintTimer = 2.4;
          if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
        }
      }
    }

    if (mode === "rts" || mode === "estrategia-4x") {
      const capBonus = this.captureBases.filter((b) => b.captured).length * 4;
      this.rtsEnergy = Math.min(150, this.rtsEnergy + (12 + capBonus) * dt);
      if (mode === "estrategia-4x") {
        let caps = 0;
        for (const bs of this.captureBases) {
          if (bs.captured) { caps++; continue; }
          if (Math.hypot(this.player.x - bs.x, this.player.z - bs.z) < 4.0) {
            bs.progress = Math.min(100, bs.progress + dt * 42);
            if (bs.progress >= 100) {
              bs.captured = true;
              caps++;
              (bs.beam.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
              this.score += 250;
              this.hintText = `Sector 4X capturado (${caps}/${this.captureBases.length}): +4 Energía/s`;
              this.hintTimer = 2.6;
              if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
            }
          }
        }
      }
      if (this.allyNexus) this.allyNexus.core.rotation.y += dt * 1.4;
      if (this.enemyNexus) {
        this.enemyNexus.core.rotation.y -= dt * 1.6;
        if (this.enemyNexus.hp <= 0) {
          this.completeStage();
          return;
        }
      }
      for (const sm of this.allySummons) {
        if (!sm.alive) continue;
        sm.cd = Math.max(0, sm.cd - dt);
        let bestEn: EnemyActor | null = null;
        let bestD = 12;
        for (const en of this.enemies) {
          if (!en.alive) continue;
          const d = Math.hypot(en.x - sm.x, en.z - sm.z);
          if (d < bestD) { bestD = d; bestEn = en; }
        }
        const tx = bestEn ? bestEn.x : (this.enemyNexus ? this.enemyNexus.x : 0);
        const tz = bestEn ? bestEn.z : (this.enemyNexus ? this.enemyNexus.z : -22);
        const dx = tx - sm.x;
        const dz = tz - sm.z;
        const d = Math.hypot(dx, dz) || 1;
        if (d > 3.2) {
          sm.x += (dx / d) * 6.2 * dt;
          sm.z += (dz / d) * 6.2 * dt;
        } else if (sm.cd <= 0) {
          sm.cd = 0.85;
          if (bestEn) this.damageEnemy(bestEn, 24);
          else if (this.enemyNexus) {
            this.enemyNexus.hp = Math.max(0, this.enemyNexus.hp - 22);
            this.spawnBurst(this.enemyNexus.x, 2.2, this.enemyNexus.z, 0x38bdf8, 8);
          }
        }
        sm.mesh.position.set(sm.x, this.terrainY(sm.x, sm.z) + 0.75, sm.z);
      }
    }

    if (mode === "mmorpg") {
      for (const sm of this.allySummons) {
        if (!sm.alive) continue;
        sm.cd = Math.max(0, sm.cd - dt);
        let bestEn: EnemyActor | null = null;
        let bestD = 26;
        for (const en of this.enemies) {
          if (!en.alive) continue;
          const d = Math.hypot(en.x - sm.x, en.z - sm.z);
          if (d < bestD) { bestD = d; bestEn = en; }
        }
        if (bestEn) {
          const dx = bestEn.x - sm.x;
          const dz = bestEn.z - sm.z;
          const d = bestD || 1;
          if (d > 3.4) {
            sm.x += (dx / d) * 6.0 * dt;
            sm.z += (dz / d) * 6.0 * dt;
          } else if (sm.cd <= 0) {
            sm.cd = 0.9;
            this.damageEnemy(bestEn, 18);
            this.spawnBurst(bestEn.x, 1.2, bestEn.z, 0x22d3ee, 6);
          }
        } else {
          const tx = this.player.x + 2.2;
          const tz = this.player.z + 2.0;
          const d = Math.hypot(tx - sm.x, tz - sm.z) || 1;
          if (d > 2.2) {
            sm.x += ((tx - sm.x) / d) * 5.5 * dt;
            sm.z += ((tz - sm.z) / d) * 5.5 * dt;
          }
        }
        sm.mesh.position.set(sm.x, this.terrainY(sm.x, sm.z) + 0.85, sm.z);
      }
    }

    if (mode === "deportes" && this.soccerBall) {
      const b = this.soccerBall;
      b.vy -= 24 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.vx *= Math.pow(0.28, dt);
      b.vz *= Math.pow(0.28, dt);
      const gy = this.terrainY(b.x, b.z) + 0.72;
      if (b.y <= gy) {
        b.y = gy;
        b.vy = Math.abs(b.vy) > 3 ? -b.vy * 0.55 : 0;
      }
      // Pitch sideline bounce
      if (b.x < -16) { b.x = -16; b.vx = Math.abs(b.vx) * 0.8; }
      if (b.x > 16) { b.x = 16; b.vx = -Math.abs(b.vx) * 0.8; }
      if (b.z < -25.5 && Math.abs(b.x) > 5.4) { b.z = -25.5; b.vz = Math.abs(b.vz) * 0.8; }
      if (b.z > 25.5 && Math.abs(b.x) > 5.4) { b.z = 25.5; b.vz = -Math.abs(b.vz) * 0.8; }

      // Player dribble contact
      const dp = Math.hypot(b.x - this.player.x, b.z - this.player.z);
      if (dp < 1.35) {
        const dx = (b.x - this.player.x) / (dp || 1);
        const dz = (b.z - this.player.z) / (dp || 1);
        b.vx = dx * 12 + this.player.vx * 0.8;
        b.vz = dz * 12 + this.player.vz * 0.8;
        b.vy = Math.max(b.vy, 2.2);
      }

      // Rival AI kick toward Player Goal (z > 0)
      for (const en of this.enemies) {
        if (!en.alive) continue;
        const de = Math.hypot(b.x - en.x, b.z - en.z);
        if (de < 1.5) {
          b.vx = -b.x * 0.4;
          b.vz = 17;
          b.vy = 3.5;
          if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
        }
      }

      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.rotation.x += b.vz * dt * 0.8;
      b.mesh.rotation.z -= b.vx * dt * 0.8;

      // Score checks!
      if (b.z < -24 && Math.abs(b.x) < 5.3) {
        this.goalScorePlayer++;
        this.score += 350;
        this.spawnBurst(b.x, b.y + 1, b.z, 0xfacc15, 18);
        if (this.spec.sfxEnabled) gameAudio.playSfx("win");
        this.hintText = `¡GOOOOL! Marcador ${this.goalScorePlayer} - ${this.goalScoreAi}`;
        this.hintTimer = 3;
        b.x = 0; b.z = 0; b.vx = 0; b.vz = 0; b.y = this.terrainY(0, 0) + 2.5;
        if (this.goalScorePlayer >= 3) {
          this.completeStage();
          return;
        }
      } else if (b.z > 24 && Math.abs(b.x) < 5.3) {
        this.goalScoreAi++;
        this.spawnBurst(b.x, b.y + 1, b.z, 0xef4444, 14);
        if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
        this.hintText = `Gol rival · Marcador ${this.goalScorePlayer} - ${this.goalScoreAi}`;
        this.hintTimer = 3;
        b.x = 0; b.z = 0; b.vx = 0; b.vz = 0; b.y = this.terrainY(0, 0) + 2.5;
        if (this.goalScoreAi >= 3) {
          this.gameState = "dead";
          if (this.spec.sfxEnabled) gameAudio.playSfx("lose");
          return;
        }
      }
    }

    if (mode === "puzle") {
      // Push cubes on contact
      for (const box of this.puzzleBoxes) {
        const d = Math.hypot(box.x - this.player.x, box.z - this.player.z);
        if (d < 1.55) {
          const dx = (box.x - this.player.x) / (d || 1);
          const dz = (box.z - this.player.z) / (d || 1);
          box.x = Math.max(-20, Math.min(20, box.x + dx * dt * 8.5));
          box.z = Math.max(-20, Math.min(20, box.z + dz * dt * 8.5));
          box.y = this.terrainY(box.x, box.z) + 0.85;
          box.mesh.position.set(box.x, box.y, box.z);
        }
      }
      for (const pl of this.puzzlePlates) {
        const covered = this.puzzleBoxes.some((b) => Math.hypot(b.x - pl.x, b.z - pl.z) < 1.75);
        if (covered !== pl.active) {
          pl.active = covered;
          const m = pl.mesh.material as THREE.MeshStandardMaterial;
          m.color.setHex(covered ? 0x22c55e : 0x334155);
          m.emissive.setHex(covered ? 0x16a34a : 0x0ea5e9);
          if (covered) {
            this.score += 200;
            if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
          }
        }
      }
    }

    if (mode === "estrategia") {
      let capCount = 0;
      for (const bs of this.captureBases) {
        if (bs.captured) {
          capCount++;
          continue;
        }
        if (Math.hypot(this.player.x - bs.x, this.player.z - bs.z) < 4.2) {
          bs.progress = Math.min(100, bs.progress + dt * 38);
          if (bs.progress >= 100) {
            bs.captured = true;
            capCount++;
            (bs.beam.material as THREE.MeshBasicMaterial).color.setHex(0x22c55e);
            this.score += 300;
            this.hintText = `Base asegurada (${capCount}/${this.captureBases.length})`;
            this.hintTimer = 2.8;
            if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
          }
        }
      }
      if (this.captureBases.length > 0 && capCount >= this.captureBases.length) {
        this.completeStage();
        return;
      }
    }

    if (mode === "ritmo") {
      for (const rec of this.rhythmReceptors) {
        rec.scale.lerp(_v1.set(1, 1, 1), 1 - Math.exp(-12 * dt));
      }
      this.rhythmSpawnCd -= dt;
      if (this.rhythmSpawnCd <= 0) {
        this.rhythmSpawnCd = Math.max(0.32, 0.72 - this.stage * 0.08);
        const lane = Math.floor(Math.random() * 4);
        const laneCols = [0xf43f5e, 0x38bdf8, 0xfacc15, 0x22c55e];
        const laneXs = [-4.5, -1.5, 1.5, 4.5];
        const noteMesh = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(1.4, 0.5, 1.2)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: laneCols[lane], emissive: laneCols[lane], emissiveIntensity: 0.75 }))
        );
        const y = this.terrainY(laneXs[lane], -26) + 0.48;
        noteMesh.position.set(laneXs[lane], y, -26);
        this.scene.add(noteMesh);
        this.rhythmNotes.push({ mesh: noteMesh, lane, z: -26, hit: false, missed: false });
      }
      const noteSpeed = 16 + this.stage * 2.5;
      for (let i = this.rhythmNotes.length - 1; i >= 0; i--) {
        const n = this.rhythmNotes[i];
        if (n.hit) {
          this.scene.remove(n.mesh);
          this.rhythmNotes.splice(i, 1);
          continue;
        }
        n.z += noteSpeed * dt;
        n.mesh.position.z = n.z;
        n.mesh.position.y = this.terrainY(n.mesh.position.x, n.z) + 0.48;
        if (n.z > 13.5 && !n.missed) {
          n.missed = true;
          this.rhythmCombo = 0;
          this.damagePlayer(5);
          this.scene.remove(n.mesh);
          this.rhythmNotes.splice(i, 1);
        }
      }
    }

    if (mode === "metroidvania" && this.keyOrb && !this.keyOrb.collected) {
      this.keyOrb.group.children[0].rotation.y += dt * 2.5;
      if (Math.hypot(this.player.x - this.keyOrb.x, this.player.z - this.keyOrb.z) < 2.2) {
        this.keyOrb.collected = true;
        this.keyOrb.group.visible = false;
        this.hasKey = true;
        this.score += 300;
        if (this.sealGate) {
          this.sealGate.visible = false;
        }
        this.hintText = "¡Llave Maestra obtenida! Sello Rojo abierto: derrota al guardián y cruza el Portal";
        this.hintTimer = 4.5;
        this.spawnBurst(this.keyOrb.x, this.keyOrb.y + 1.4, this.keyOrb.z, 0xfacc15, 16);
        if (this.spec.sfxEnabled) gameAudio.playSfx("win");
      }
    }

    if (mode === "defensa" || mode === "estrategia" || mode === "rts" || mode === "estrategia-4x") {
      if (this.reactorGroup) {
        this.reactorGroup.children[1].rotation.y += dt * 1.6;
        this.reactorGroup.children[2].rotation.z -= dt * 1.1;
      }
      this.reactorAtkCd = Math.max(0, this.reactorAtkCd - dt);
      for (const tur of this.turrets) {
        tur.cd = Math.max(0, tur.cd - dt);
        let best: EnemyActor | null = null;
        let bestDist = 22;
        for (const en of this.enemies) {
          if (!en.alive) continue;
          const d = Math.hypot(en.x - tur.x, en.z - tur.z);
          if (d < bestDist) {
            bestDist = d;
            best = en;
          }
        }
        if (best) {
          const aimYaw = Math.atan2(-(best.x - tur.x), -(best.z - tur.z));
          tur.head.rotation.y = aimYaw;
          if (tur.cd <= 0) {
            tur.cd = 0.72;
            this.spawnProjectile(
              tur.x,
              tur.y + 0.9,
              tur.z,
              aimYaw,
              0,
              40,
              false,
              20,
              0,
              0,
              0x38bdf8
            );
          }
        }
      }
    }

    if (mode === "sigilo") {
      for (const term of this.terminals) {
        if (term.hacked) continue;
        term.group.children[1].rotation.y = Math.sin(this.elapsed * 2) * 0.1;
      }
    }

    if (mode === "roguelike" || mode === "roguelike-looter") {
      for (const sh of this.shrines) {
        if (!sh.used) sh.crystal.rotation.y += dt * 2.2;
      }
    }

    if (mode === "battle-royale") {
      this.stormRadius = Math.max(7, this.stormRadius - dt * 0.85);
      if (this.sceneryRefs.stormCylinder) {
        const s = this.stormRadius / 36;
        this.sceneryRefs.stormCylinder.scale.set(s, 1, s);
      }
      this.stormDmgCd = Math.max(0, this.stormDmgCd - dt);
      if (Math.hypot(this.player.x, this.player.z) > this.stormRadius && this.stormDmgCd <= 0) {
        this.stormDmgCd = 0.85;
        this.damagePlayer(9);
        this.hintText = "¡Fuera de la zona segura! Regresa al centro";
        this.hintTimer = 1.6;
      }
    }

    if (mode === "moba") {
      if (this.allyNexus) this.allyNexus.core.rotation.y += dt * 1.4;
      if (this.enemyNexus) {
        this.enemyNexus.core.rotation.y -= dt * 1.6;
        if (this.enemyNexus.hp <= 0) {
          this.completeStage();
          return;
        }
      }
      this.minionSpawnCd -= dt;
      if (this.minionSpawnCd <= 0 && this.allyMinions.filter((m) => m.alive).length < 6) {
        this.minionSpawnCd = 3.5;
        const laneX = [-12, 0, 12][Math.floor(Math.random() * 3)];
        const mm = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.65, 1.0, 0.65)),
          this.trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 }))
        );
        mm.position.set(laneX, 0.6, 19);
        this.scene.add(mm);
        this.allyMinions.push({ mesh: mm, x: laneX, z: 19, laneX, hp: 50, cd: 0.4, alive: true });
      }
      for (const m of this.allyMinions) {
        if (!m.alive) continue;
        m.cd = Math.max(0, m.cd - dt);
        let bestEn: EnemyActor | null = null;
        let bestD = 10;
        for (const en of this.enemies) {
          if (!en.alive) continue;
          const d = Math.hypot(en.x - m.x, en.z - m.z);
          if (d < bestD) { bestD = d; bestEn = en; }
        }
        if (bestEn) {
          const d = bestD || 1;
          if (d > 4.5) {
            m.x += ((bestEn.x - m.x) / d) * 5.2 * dt;
            m.z += ((bestEn.z - m.z) / d) * 5.2 * dt;
          } else if (m.cd <= 0) {
            m.cd = 0.9;
            this.damageEnemy(bestEn, 16);
            this.spawnBurst(bestEn.x, 1.0, bestEn.z, 0x38bdf8, 4);
          }
        } else if (this.enemyNexus) {
          const dx = this.enemyNexus.x - m.x;
          const dz = this.enemyNexus.z - m.z;
          const d = Math.hypot(dx, dz) || 1;
          if (d > 4.0) {
            m.x += (dx / d) * 5.8 * dt;
            m.z += (dz / d) * 5.8 * dt;
          } else if (m.cd <= 0) {
            m.cd = 0.9;
            this.enemyNexus.hp = Math.max(0, this.enemyNexus.hp - 18);
            this.spawnBurst(this.enemyNexus.x, 2.0, this.enemyNexus.z, 0x38bdf8, 6);
          }
        }
        m.mesh.position.set(m.x, this.terrainY(m.x, m.z) + 0.55, m.z);
      }
    }

    if (mode === "hack-slash") {
      if (this.hackComboTimer > 0) {
        this.hackComboTimer = Math.max(0, this.hackComboTimer - dt);
        if (this.hackComboTimer <= 0) this.hackCombo = 0;
      }
    }

    if (mode === "simulacion") {
      for (const fp of this.farmPlots) {
        if (fp.stage === 2) {
          fp.crop.rotation.y += dt * 1.5;
        }
      }
    }

    if (mode === "aventura-grafica") {
      for (const cn of this.clueNodes) {
        if (!cn.inspected) {
          cn.beacon.rotation.y += dt * 2.4;
          cn.beacon.position.y = 1.85 + Math.sin(this.elapsed * 3.2 + cn.x) * 0.14;
        }
      }
    }

    if (mode === "arcade") {
      this.powerOrbTimer = Math.max(0, this.powerOrbTimer - dt);
      for (const orb of this.powerOrbs) {
        if (orb.taken) continue;
        orb.mesh.rotation.y += dt * 2.5;
        if (Math.hypot(this.player.x - orb.x, this.player.z - orb.z) < 1.9) {
          orb.taken = true;
          orb.mesh.visible = false;
          this.powerOrbTimer = 7.5;
          this.score += 200;
          this.hintText = "¡Orbe de Poder! Los fantasmas son vulnerables durante 7s";
          this.hintTimer = 3.2;
          this.spawnBurst(orb.x, 1.0, orb.z, 0x22d3ee, 14);
          if (this.spec.sfxEnabled) gameAudio.playSfx("win");
        }
      }
      if (this.collectibles.length > 0 && this.collectedCount >= this.collectibles.length) {
        this.completeStage();
        return;
      }
    }

    if (mode === "tactico") {
      this.tacticalTurnCd = Math.max(0, this.tacticalTurnCd - dt);
    }

    if (mode === "naval") {
      for (const wb of this.waterBuoys) {
        if (wb.hit) continue;
        wb.mesh.rotation.y += dt * 1.4;
        wb.mesh.position.y = 0.35 + Math.sin(this.elapsed * 2.2 + wb.x) * 0.1;
        if (Math.hypot(this.player.x - wb.x, this.player.z - wb.z) < 2.2) {
          wb.hit = true;
          wb.mesh.visible = false;
          this.damagePlayer(22);
          this.spawnBurst(wb.x, 0.8, wb.z, 0xef4444, 16);
        }
      }
    }

    if (mode === "skate") {
      if (!this.player.onGround) {
        this.trickAirSpin += dt * 7;
      } else {
        if (this.trickAirSpin >= 2.2) {
          this.trickCombo++;
          const pts = 120 * this.trickCombo;
          this.score += pts;
          this.hintText = `¡Truco Aéreo Combo x${this.trickCombo} (+${pts} pts)!`;
          this.hintTimer = 2.0;
          if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
        }
        this.trickAirSpin = 0;
      }
      let taken = 0;
      for (const sc of this.skateCoins) {
        if (sc.taken) {
          taken++;
          continue;
        }
        sc.mesh.rotation.y += dt * 2.5;
        if (Math.hypot(this.player.x - sc.x, this.player.z - sc.z) < 2.0 && Math.abs(this.player.y - sc.y) < 2.6) {
          sc.taken = true;
          sc.mesh.visible = false;
          taken++;
          this.score += 150;
          this.spawnBurst(sc.x, sc.y, sc.z, 0xfacc15, 10);
          if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
        }
      }
      if (this.skateCoins.length > 0 && taken >= this.skateCoins.length) {
        this.completeStage();
        return;
      }
    }

    if (mode === "golf" && this.golfBall) {
      const b = this.golfBall;
      b.vy -= 22 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.vx *= Math.pow(0.22, dt);
      b.vz *= Math.pow(0.22, dt);
      const gy = this.terrainY(b.x, b.z) + 0.32;
      if (b.y <= gy) {
        b.y = gy;
        b.vy = Math.abs(b.vy) > 2.5 ? -b.vy * 0.48 : 0;
      }
      if (Math.abs(b.x) > 22) { b.x = Math.sign(b.x) * 22; b.vx *= -0.7; }
      if (Math.abs(b.z) > 28) { b.z = Math.sign(b.z) * 28; b.vz *= -0.7; }
      b.mesh.position.set(b.x, b.y, b.z);
      if (Math.hypot(b.x - 0, b.z + 21) < 1.35) {
        this.score += Math.max(250, 900 - this.golfStrokes * 80);
        this.spawnBurst(0, 1.0, -21, 0x22c55e, 18);
        this.completeStage();
        return;
      }
    }

    if (mode === "minijuegos") {
      let done = 0;
      for (const pr of this.partyRings) {
        if (pr.taken) {
          done++;
          continue;
        }
        pr.mesh.rotation.y += dt * 2.5;
        if (Math.hypot(this.player.x - pr.x, this.player.z - pr.z) < 2.1 && this.player.y < 3.2) {
          pr.taken = true;
          pr.mesh.visible = false;
          done++;
          this.partyRingsDone = done;
          this.score += 180;
          this.spawnBurst(pr.x, 1.5, pr.z, 0x22d3ee, 10);
          if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
        }
      }
      if (this.partyRings.length > 0 && done >= this.partyRings.length) {
        this.completeStage();
        return;
      }
    }

    if (mode === "cartas") {
      this.cardMana = Math.min(this.maxCardMana, this.cardMana + dt * 11);
      if (this.enemyLeader) {
        this.enemyLeader.core.rotation.y += dt * 1.8;
        if (this.enemyLeader.hp <= 0) {
          this.completeStage();
          return;
        }
      }
      for (const sm of this.allySummons) {
        if (!sm.alive) continue;
        sm.cd = Math.max(0, sm.cd - dt);
        let targetEn: EnemyActor | null = null;
        let bestD = 18;
        for (const en of this.enemies) {
          if (!en.alive) continue;
          const d = Math.hypot(en.x - sm.x, en.z - sm.z);
          if (d < bestD) { bestD = d; targetEn = en; }
        }
        const tx = targetEn ? targetEn.x : (this.enemyLeader ? this.enemyLeader.x : 0);
        const tz = targetEn ? targetEn.z : (this.enemyLeader ? this.enemyLeader.z : -18);
        const dx = tx - sm.x;
        const dz = tz - sm.z;
        const d = Math.hypot(dx, dz) || 1;
        if (d > 2.8) {
          sm.x += (dx / d) * 6.5 * dt;
          sm.z += (dz / d) * 6.5 * dt;
        } else if (sm.cd <= 0) {
          sm.cd = 0.85;
          if (targetEn) this.damageEnemy(targetEn, 24);
          else if (this.enemyLeader) {
            this.enemyLeader.hp = Math.max(0, this.enemyLeader.hp - 26);
            this.spawnBurst(this.enemyLeader.x, 2.2, this.enemyLeader.z, 0x38bdf8, 8);
          }
        }
        sm.mesh.position.set(sm.x, this.terrainY(sm.x, sm.z) + 0.9, sm.z);
      }
    }

    if (mode === "gestion") {
      this.cityGoldTimer += dt;
      if (this.cityGoldTimer >= 1.0) {
        this.cityGoldTimer -= 1.0;
        this.cityGold += 12 + this.buildingsBuilt * 10;
      }
    }

    if (mode === "pesca") {
      for (const fn of this.fishNodes) {
        if (fn.caught) continue;
        fn.phase += dt * 1.3;
        fn.x += Math.cos(fn.phase) * dt * 2.1;
        fn.z += Math.sin(fn.phase * 0.8) * dt * 1.4;
        fn.mesh.position.set(fn.x, 0.12 + Math.sin(fn.phase * 2) * 0.06, fn.z);
        fn.mesh.rotation.y = -fn.phase;
      }
    }

    if (mode === "cocina") {
      for (const st of this.kitchenStations) {
        st.orb.rotation.y += dt * 2.2;
      }
    }

    if (mode === "tenis" && this.tennisBall) {
      const b = this.tennisBall;
      b.vy -= 18 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (b.y <= 0.42) {
        b.y = 0.42;
        b.vy = Math.abs(b.vy) > 1.5 ? -b.vy * 0.72 : 4.2;
      }
      if (Math.abs(b.x) > 11.2) {
        b.x = Math.sign(b.x) * 11.2;
        b.vx *= -0.85;
      }
      if (Math.abs(b.z) < 0.45 && b.y < 1.35) {
        b.vz *= -0.85;
        b.z = b.z >= 0 ? 0.5 : -0.5;
        b.vy = 4.0;
      }
      // Rival AI auto-return
      const rival = this.enemies[0];
      if (rival && rival.alive && b.z < -10.5 && b.vz < 0 && Math.abs(b.x - rival.x) < 4.5) {
        b.vz = 17 + this.stage * 1.4;
        b.vy = 6.2;
        b.vx = (Math.random() - 0.5) * 10;
        this.spawnBurst(b.x, b.y, b.z, 0xef4444, 6);
        if (this.spec.sfxEnabled) gameAudio.playSfx("bounce");
      }
      b.mesh.position.set(b.x, b.y, b.z);
      if (b.z < -18.5) {
        this.tennisScoreP++;
        this.score += 250;
        this.spawnBurst(b.x, 1.2, b.z, 0x22c55e, 14);
        if (this.spec.sfxEnabled) gameAudio.playSfx("win");
        this.hintText = `¡Punto para ti! ${this.tennisScoreP} - ${this.tennisScoreAi}`;
        this.hintTimer = 2.4;
        b.x = 0; b.y = 2.0; b.z = 3; b.vx = (Math.random() - 0.5) * 4; b.vy = 4.5; b.vz = 11;
        if (this.tennisScoreP >= 5) {
          this.completeStage();
          return;
        }
      } else if (b.z > 18.5) {
        this.tennisScoreAi++;
        this.spawnBurst(b.x, 1.2, b.z, 0xef4444, 12);
        if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
        this.hintText = `Punto rival · ${this.tennisScoreP} - ${this.tennisScoreAi}`;
        this.hintTimer = 2.4;
        b.x = 0; b.y = 2.0; b.z = 3; b.vx = (Math.random() - 0.5) * 4; b.vy = 4.5; b.vz = 11;
        if (this.tennisScoreAi >= 5) {
          this.gameState = "dead";
          if (this.spec.sfxEnabled) gameAudio.playSfx("lose");
          return;
        }
      }
    }

    if (mode === "caballos") {
      let cleared = 0;
      for (const h of this.horseHurdles) {
        if (h.cleared) {
          cleared++;
          continue;
        }
        if (Math.hypot(this.player.x - h.x, this.player.z - h.z) < 2.9) {
          if (this.player.y > 0.85) {
            h.cleared = true;
            cleared++;
            this.hurdlesCleared = cleared;
            this.score += 180;
            const bar = h.mesh.children[0] as THREE.Mesh | undefined;
            if (bar) (bar.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
            this.spawnBurst(h.x, 1.8, h.z, 0x22c55e, 10);
            if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
            this.hintText = `¡Valla ${cleared}/${this.horseHurdles.length} superada!`;
            this.hintTimer = 1.8;
          } else {
            this.damagePlayer(10);
            this.player.vx *= 0.4;
            this.player.vz *= 0.4;
          }
        }
      }
      if (this.horseHurdles.length > 0 && cleared >= this.horseHurdles.length) {
        this.completeStage();
        return;
      }
    }
  }

  private stepSnake(dt: number) {
    const p = this.player;
    const k = this.keys;
    const steer = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0);
    p.yaw += steer * 3.1 * dt;
    const spd = 10.5 + this.stage * 1.4;
    p.x += -Math.sin(p.yaw) * spd * dt;
    p.z += -Math.cos(p.yaw) * spd * dt;
    p.y = 0.6;

    if (Math.abs(p.x) > 22.5 || Math.abs(p.z) > 22.5) {
      this.damagePlayer(100);
      return;
    }

    this.snakeTrail.unshift({ x: p.x, z: p.z });
    if (this.snakeTrail.length > 260) this.snakeTrail.pop();

    const spacing = 8;
    for (let i = 0; i < this.snakeSegs.length; i++) {
      const seg = this.snakeSegs[i];
      seg.mesh.visible = i < this.snakeLen;
      const sample = this.snakeTrail[Math.min(this.snakeTrail.length - 1, i * spacing)];
      if (sample) {
        seg.x = sample.x;
        seg.z = sample.z;
        seg.mesh.position.set(seg.x, 0.6, seg.z);
        if (i === 0) seg.mesh.rotation.y = p.yaw;
      }
      if (i >= 4 && i < this.snakeLen && Math.hypot(p.x - seg.x, p.z - seg.z) < 0.72) {
        this.damagePlayer(100);
        return;
      }
    }

    let eaten = 0;
    for (const f of this.snakeFoods) {
      if (f.taken) {
        eaten++;
        continue;
      }
      f.mesh.rotation.y += dt * 3;
      if (Math.hypot(p.x - f.x, p.z - f.z) < 1.65) {
        f.taken = true;
        f.mesh.visible = false;
        eaten++;
        this.snakeLen = Math.min(this.snakeSegs.length, this.snakeLen + 1);
        this.score += 180;
        this.spawnBurst(f.x, 0.9, f.z, 0xf43f5e, 10);
        if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
      }
    }
    if (this.snakeFoods.length > 0 && eaten >= this.snakeFoods.length) {
      this.completeStage();
      return;
    }

    const camX = p.x + Math.sin(p.yaw) * 10;
    const camZ = p.z + Math.cos(p.yaw) * 10;
    _v1.set(camX, 11.5, camZ);
    this.camera.position.lerp(_v1, 1 - Math.exp(-9 * dt));
    this.camera.lookAt(p.x, 0.6, p.z);
  }

  private stepPinball(dt: number) {
    const k = this.keys;
    const leftUp = !!(k.KeyA || k.ArrowLeft);
    const rightUp = !!(k.KeyD || k.ArrowRight);
    this.pinballAngleL = THREE.MathUtils.damp(this.pinballAngleL, leftUp ? -0.45 : 0.35, 18, dt);
    this.pinballAngleR = THREE.MathUtils.damp(this.pinballAngleR, rightUp ? 0.45 : -0.35, 18, dt);
    if (this.pinballFlipperL) this.pinballFlipperL.rotation.y = this.pinballAngleL;
    if (this.pinballFlipperR) this.pinballFlipperR.rotation.y = this.pinballAngleR;

    const b = this.pinballBall;
    if (b) {
      if (b.launched) {
        b.vz += 18 * dt;
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        if (b.x < -10.8) { b.x = -10.8; b.vx = Math.abs(b.vx) * 0.88; }
        if (b.x > 10.8) { b.x = 10.8; b.vx = -Math.abs(b.vx) * 0.88; }
        if (b.z < -18.5) { b.z = -18.5; b.vz = Math.abs(b.vz) * 0.88; }

        for (const bmp of this.pinballBumpers) {
          const dx = b.x - bmp.x;
          const dz = b.z - bmp.z;
          const d = Math.hypot(dx, dz) || 1;
          if (d < bmp.r + 0.72) {
            b.x = bmp.x + (dx / d) * (bmp.r + 0.75);
            b.z = bmp.z + (dz / d) * (bmp.r + 0.75);
            b.vx = (dx / d) * 19;
            b.vz = (dz / d) * 19;
            this.pinballScore += 120;
            this.score += 120;
            this.spawnBurst(bmp.x, 1.2, bmp.z, 0x38bdf8, 8);
            if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
          }
        }

        // Flipper rebound
        if (b.z > 15.2 && b.z < 18.0 && b.vz > 0) {
          if (b.x <= -0.3 && b.x >= -6.2) {
            b.vz = leftUp ? -28 : -16;
            b.vx += leftUp ? 7.5 : 2.5;
            if (this.spec.sfxEnabled) gameAudio.playSfx("bounce");
          } else if (b.x >= 0.3 && b.x <= 6.2) {
            b.vz = rightUp ? -28 : -16;
            b.vx -= rightUp ? 7.5 : 2.5;
            if (this.spec.sfxEnabled) gameAudio.playSfx("bounce");
          }
        }

        if (b.z > 20.5) {
          this.damagePlayer(34);
          b.launched = false;
          b.x = 9.8; b.z = 16; b.vx = 0; b.vz = 0;
          this.hintText = "¡Bola perdida! Pulsa [Espacio] para relanzar";
          this.hintTimer = 2.4;
        }
        if (this.pinballScore >= 1200 * this.stage) {
          this.completeStage();
          return;
        }
      }
      b.mesh.position.set(b.x, 0.75, b.z);
    }

    _v1.set(0, 26, 20);
    this.camera.position.lerp(_v1, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(0, 0, -2);
  }

  private stepBowling(dt: number) {
    const k = this.keys;
    const steer = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0);
    const ball = this.bowlingBall;
    if (ball) {
      if (!ball.rolling) {
        this.player.yaw = Math.max(-0.35, Math.min(0.35, this.player.yaw + steer * 1.4 * dt));
        ball.x = Math.max(-3.6, Math.min(3.6, ball.x - steer * 4.5 * dt));
        ball.mesh.position.set(ball.x, 0.68, ball.z);
      } else {
        this.bowlingThrowTimer += dt;
        ball.x += ball.vx * dt;
        ball.z += ball.vz * dt;
        ball.mesh.position.set(ball.x, 0.68, ball.z);
        ball.mesh.rotation.x -= 12 * dt;

        for (const pin of this.bowlingPins) {
          if (pin.knocked) continue;
          if (Math.hypot(ball.x - pin.x, ball.z - pin.z) < 1.15) {
            pin.knocked = true;
            this.pinsDown++;
            this.score += 100;
            pin.mesh.rotation.x = Math.PI * 0.48;
            pin.mesh.rotation.z = (Math.random() - 0.5) * 1.4;
            this.spawnBurst(pin.x, 1.0, pin.z, 0xf8fafc, 8);
            if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
            // Cascade hit adjacent pins
            for (const p2 of this.bowlingPins) {
              if (!p2.knocked && Math.hypot(p2.x - pin.x, p2.z - pin.z) < 1.75) {
                p2.knocked = true;
                this.pinsDown++;
                this.score += 100;
                p2.mesh.rotation.x = Math.PI * 0.48;
                p2.mesh.rotation.z = (Math.random() - 0.5) * 1.6;
              }
            }
          }
        }

        if (ball.z < -20 || this.bowlingThrowTimer > 2.8) {
          if (this.pinsDown >= this.bowlingPins.length) {
            this.score += 400;
            this.completeStage();
            return;
          }
          this.bowlingThrows++;
          if (this.bowlingThrows >= 3) {
            if (this.pinsDown >= 7) {
              this.completeStage();
              return;
            }
            this.gameState = "dead";
            if (this.spec.sfxEnabled) gameAudio.playSfx("lose");
            return;
          }
          ball.rolling = false;
          ball.x = 0; ball.z = 14; ball.vx = 0; ball.vz = 0;
          ball.mesh.position.set(0, 0.68, 14);
          this.hintText = `Tiro ${this.bowlingThrows}/3 · ${this.pinsDown}/10 bolos — Apunta [A/D] y pulsa [Espacio]`;
          this.hintTimer = 3.2;
        }
      }
    }

    _v1.set(0, 5.2, 23);
    this.camera.position.lerp(_v1, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(0, 0.9, -8);
  }

  private stepParachute(dt: number) {
    const p = this.player;
    const k = this.keys;
    const fwd = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    const strafe = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const glide = this.parachuteOpen ? 13.5 : 9.5;
    p.x = Math.max(-28, Math.min(28, p.x + strafe * glide * dt));
    p.z = Math.max(-28, Math.min(28, p.z - fwd * glide * dt));
    p.vy = this.parachuteOpen ? -4.4 : -13.5;
    p.y += p.vy * dt;

    for (const r of this.skyRings) {
      if (r.passed) continue;
      if (Math.hypot(p.x - r.x, p.z - r.z) < 4.2 && Math.abs(p.y - r.y) < 3.0) {
        r.passed = true;
        (r.mesh.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
        this.score += 180;
        this.spawnBurst(r.x, r.y, r.z, 0x38bdf8, 10);
        if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
      }
    }

    const groundH = this.terrainY(p.x, p.z);
    if (p.y <= groundH + 0.2) {
      p.y = groundH;
      if (!this.parachuteOpen) {
        this.damagePlayer(45);
        p.y = 32;
        this.hintText = "¡Abre el paracaídas con [Espacio] antes de tocar el suelo!";
        this.hintTimer = 3.0;
      } else if (Math.hypot(p.x, p.z) < 14) {
        this.score += 400;
        this.completeStage();
        return;
      } else {
        p.y = 22;
        this.hintText = "¡Corriente ascendente! Aterriza dentro de la diana blanca/roja en (0,0)";
        this.hintTimer = 2.8;
      }
    }

    this.playerGroup.position.set(p.x, p.y, p.z);
    this.playerGroup.rotation.y = Math.atan2(-strafe, fwd);
    _v1.set(p.x, p.y + 7.5, p.z + 11.5);
    this.camera.position.lerp(_v1, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(p.x, p.y, p.z);
  }

  private stepSubmarine(dt: number) {
    const p = this.player;
    const k = this.keys;
    if (k.KeyQ) p.yaw += dt * 2.2;
    const strafe = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const fwd = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    const lift = (k.Space ? 1 : 0) - (k.KeyC || k.ShiftLeft ? 1 : 0);
    p.yaw -= strafe * 1.9 * dt;
    const spd = 13.5;
    p.x = Math.max(-30, Math.min(30, p.x - Math.sin(p.yaw) * fwd * spd * dt));
    p.z = Math.max(-30, Math.min(30, p.z - Math.cos(p.yaw) * fwd * spd * dt));
    p.y = Math.max(1.2, Math.min(22.5, p.y + lift * 8.5 * dt));
    this.subDepth = Math.max(0, Math.round(24 - p.y));

    if (this.vehicleGroup) {
      this.vehicleGroup.position.set(p.x, p.y, p.z);
      this.vehicleGroup.rotation.y = p.yaw;
    }

    let collectedT = 0;
    for (const tr of this.subTreasures) {
      if (tr.taken) {
        collectedT++;
        continue;
      }
      tr.mesh.rotation.y += dt * 2.2;
      if (Math.hypot(p.x - tr.x, p.z - tr.z) < 2.6 && Math.abs(p.y - tr.y) < 2.6) {
        tr.taken = true;
        tr.mesh.visible = false;
        collectedT++;
        this.score += 240;
        this.spawnBurst(tr.x, tr.y, tr.z, 0xfacc15, 12);
        if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
      }
    }
    if (this.subTreasures.length > 0 && collectedT >= this.subTreasures.length) {
      this.completeStage();
      return;
    }

    const camX = p.x + Math.sin(p.yaw) * 9.5;
    const camZ = p.z + Math.cos(p.yaw) * 9.5;
    _v1.set(camX, Math.min(23, p.y + 3.4), camZ);
    this.camera.position.lerp(_v1, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(p.x - Math.sin(p.yaw) * 3, p.y, p.z - Math.cos(p.yaw) * 3);
  }

  private stepTrain(dt: number) {
    const k = this.keys;
    const th = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    this.trainSpeed = Math.max(0, Math.min(30, this.trainSpeed + th * 14 * dt));
    if (th === 0) this.trainSpeed = THREE.MathUtils.damp(this.trainSpeed, 8, 0.4, dt);
    this.trainAngle += (this.trainSpeed / 22) * dt;
    const p = this.player;
    p.x = Math.cos(this.trainAngle) * 22;
    p.z = Math.sin(this.trainAngle) * 22;
    p.y = 0.25;
    p.yaw = -this.trainAngle;

    if (this.vehicleGroup) {
      this.vehicleGroup.position.set(p.x, p.y, p.z);
      this.vehicleGroup.rotation.y = p.yaw;
    }

    for (const st of this.trainStations) {
      if (!st.visited && Math.hypot(p.x - st.x, p.z - st.z) < 4.5 && this.trainSpeed < 6) {
        st.visited = true;
        this.stationsDone++;
        (st.marker.material as THREE.MeshBasicMaterial).color.setHex(0x38bdf8);
        this.score += 320;
        this.spawnBurst(st.x, 2.5, st.z, 0x22c55e, 14);
        if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");
        if (this.stationsDone >= this.trainStations.length) {
          this.completeStage();
          return;
        }
      }
    }

    const camX = Math.cos(this.trainAngle - 0.55) * 30;
    const camZ = Math.sin(this.trainAngle - 0.55) * 30;
    _v1.set(camX, 10.5, camZ);
    this.camera.position.lerp(_v1, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(p.x, 1.8, p.z);
  }

  private stepChess(dt: number) {
    if (this.chessTurn === "b") {
      this.chessAiTimer -= dt;
      if (this.chessAiTimer <= 0) {
        const blacks = this.chessPieces.filter((pc) => pc.alive && pc.side === "b");
        if (blacks.length > 0) {
          const piece = blacks[Math.floor(Math.random() * blacks.length)];
          const targets = this.chessPieces.filter(
            (w) => w.alive && w.side === "w" && Math.abs(w.col - piece.col) <= 2 && Math.abs(w.row - piece.row) <= 2
          );
          if (targets.length > 0) {
            const vict = targets[0];
            vict.alive = false;
            vict.group.visible = false;
            piece.col = vict.col;
            piece.row = vict.row;
            this.spawnBurst(-10.5 + vict.col * 3, 1.4, -10.5 + vict.row * 3, 0xef4444, 10);
            if (vict.kind === "K") {
              this.gameState = "dead";
              if (this.spec.sfxEnabled) gameAudio.playSfx("lose");
              return;
            }
          } else {
            piece.row = Math.min(7, piece.row + 1);
          }
          piece.group.position.set(-10.5 + piece.col * 3, 0.15, -10.5 + piece.row * 3);
        }
        this.chessTurn = "w";
        this.hintText = "Tu turno — Mueve el cursor [WASD] y captura con [Espacio/E]";
        this.hintTimer = 2.4;
      }
    }

    _v1.set(0, 26, 15);
    this.camera.position.lerp(_v1, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(0, 0, 0);
  }

  private stepRunner(dt: number) {
    const p = this.player;
    const k = this.keys;
    const laneXs = [-3.8, 0, 3.8];
    const targetX = laneXs[this.runnerLane] ?? 0;
    p.x = THREE.MathUtils.damp(p.x, targetX, 16, dt);
    p.z = 14;

    if (p.onGround && k.Space) {
      p.vy = Math.max(14.5, this.spec.playerJump);
      p.onGround = false;
      k.Space = false;
      if (this.spec.sfxEnabled) gameAudio.playSfx("jump");
    }
    p.vy -= 36 * dt;
    p.y += p.vy * dt;
    const gy = this.terrainY(p.x, p.z);
    if (p.y <= gy) {
      p.y = gy;
      p.vy = 0;
      p.onGround = true;
    }

    const runSpeed = 18 + this.stage * 2.8;
    this.runnerDistance += runSpeed * dt;
    if (this.runnerDistance >= this.runnerTarget) {
      this.completeStage();
      return;
    }

    this.runnerSpawnCd -= dt;
    if (this.runnerSpawnCd <= 0) {
      this.runnerSpawnCd = Math.max(0.36, 0.72 - this.stage * 0.08);
      const lane = Math.floor(Math.random() * 3);
      const isCoin = Math.random() < 0.34;
      const mesh = isCoin
        ? new THREE.Mesh(
            this.trackGeo(new THREE.OctahedronGeometry(0.55, 0)),
            this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.7 }))
          )
        : new THREE.Mesh(
            this.trackGeo(new THREE.BoxGeometry(2.6, 1.35, 1.0)),
            this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x9f1239, emissiveIntensity: 0.65 }))
          );
      mesh.position.set(laneXs[lane], isCoin ? 1.15 : 0.68, -32);
      this.scene.add(mesh);
      this.runnerObstacles.push({ mesh, lane, z: -32, isCoin, hit: false });
    }

    for (let i = this.runnerObstacles.length - 1; i >= 0; i--) {
      const ob = this.runnerObstacles[i];
      ob.z += runSpeed * dt;
      ob.mesh.position.z = ob.z;
      if (ob.isCoin) ob.mesh.rotation.y += dt * 3;
      if (!ob.hit && Math.abs(ob.z - p.z) < 1.1 && Math.abs(ob.mesh.position.x - p.x) < 1.4) {
        if (ob.isCoin) {
          ob.hit = true;
          ob.mesh.visible = false;
          this.score += 120;
          this.spawnBurst(p.x, 1.2, p.z, 0xfacc15, 8);
          if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
        } else if (p.y < 1.25) {
          ob.hit = true;
          this.damagePlayer(20);
          this.spawnBurst(p.x, 1.0, p.z, 0xf43f5e, 10);
        }
      }
      if (ob.z > 22) {
        this.scene.remove(ob.mesh);
        this.runnerObstacles.splice(i, 1);
      }
    }

    this.playerGroup.position.set(p.x, p.y, p.z);
    this.playerGroup.rotation.y = 0;
    const walkWave = Math.sin(this.elapsed * 16) * 0.7;
    if (this.playerLegs[0]) this.playerLegs[0].rotation.x = walkWave;
    if (this.playerLegs[1]) this.playerLegs[1].rotation.x = -walkWave;

    _v1.set(p.x * 0.45, 4.4, 21.5);
    this.camera.position.lerp(_v1, 1 - Math.exp(-12 * dt));
    this.camera.lookAt(p.x * 0.35, 1.2, -2);
  }

  private stepShootemup(dt: number) {
    const p = this.player;
    const k = this.keys;
    const fwd = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    const strafe = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    const spd = Math.max(15, this.spec.playerSpeed * 1.45);
    p.vx = THREE.MathUtils.damp(p.vx, strafe * spd, 12, dt);
    p.vz = THREE.MathUtils.damp(p.vz, -fwd * spd, 12, dt);
    p.x = Math.max(-12, Math.min(12, p.x + p.vx * dt));
    p.z = Math.max(4, Math.min(20, p.z + p.vz * dt));
    p.y = 2.2;
    p.yaw = 0;

    if (this.shipGroup) {
      this.shipGroup.position.set(p.x, p.y, p.z);
      this.shipGroup.rotation.z = -p.vx * 0.032;
      this.shipGroup.rotation.x = -p.vz * 0.014;
    }

    _v1.set(p.x * 0.35, 11.5, 24.5);
    this.camera.position.lerp(_v1, 1 - Math.exp(-10 * dt));
    this.camera.lookAt(0, 1.2, -5);
  }

  private stepCharacter(dt: number) {
    const p = this.player;
    const k = this.keys;

    // Camera keyboard turn fallback (Q / E)
    if (k.KeyQ) p.yaw += dt * 2.2;
    if (
      k.KeyE &&
      this.spec.mode !== "defensa" &&
      this.spec.mode !== "sigilo" &&
      this.spec.mode !== "rpg" &&
      this.spec.mode !== "estrategia" &&
      this.spec.mode !== "construccion" &&
      this.spec.mode !== "roguelike" &&
      this.spec.mode !== "battle-royale" &&
      this.spec.mode !== "moba" &&
      this.spec.mode !== "simulacion" &&
      this.spec.mode !== "aventura-grafica" &&
      this.spec.mode !== "tactico"
    ) {
      p.yaw -= dt * 2.2;
    }

    const isCoop = this.spec.mode === "couch-coop";
    const fwd =
      this.spec.mode === "ritmo"
        ? 0
        : (k.KeyW || (!isCoop && k.ArrowUp) ? 1 : 0) - (k.KeyS || (!isCoop && k.ArrowDown) ? 1 : 0);
    const strafe =
      this.spec.mode === "ritmo"
        ? 0
        : (k.KeyD || (!isCoop && k.ArrowRight) ? 1 : 0) - (k.KeyA || (!isCoop && k.ArrowLeft) ? 1 : 0);

    if (isCoop && this.p2Group && this.p2.hp > 0) {
      this.p2.shootCd = Math.max(0, this.p2.shootCd - dt);
      const p2Fwd = (k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0);
      const p2Str = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0);
      if (p2Fwd !== 0 || p2Str !== 0) {
        const len2 = Math.hypot(p2Fwd, p2Str) || 1;
        this.p2.x = Math.max(-14, Math.min(14, this.p2.x + (p2Str / len2) * 11 * dt));
        this.p2.z = Math.max(-16, Math.min(16, this.p2.z - (p2Fwd / len2) * 11 * dt));
        this.p2.yaw = Math.atan2(-(p2Str / len2), (p2Fwd / len2));
      }
      this.p2.y = this.terrainY(this.p2.x, this.p2.z);
      this.p2Group.position.set(this.p2.x, this.p2.y, this.p2.z);
      this.p2Group.rotation.y = this.p2.yaw;
      if (Math.hypot(p.x - this.p2.x, p.z - this.p2.z) < 2.2 && (p.hp < 95 || this.p2.hp < 95)) {
        p.hp = Math.min(p.maxHp, p.hp + 8 * dt);
        this.p2.hp = Math.min(100, this.p2.hp + 8 * dt);
      }
    }

    // Dash on Shift
    if ((k.ShiftLeft || k.ShiftRight) && p.dashCd <= 0 && (fwd !== 0 || strafe !== 0 || this.spec.mode === "lucha")) {
      p.dashCd = 1.05;
      p.dashTimer = 0.16;
      if (this.spec.sfxEnabled) gameAudio.playSfx("dash");
    }

    const len = Math.hypot(fwd, strafe) || 1;
    const speed = this.spec.playerSpeed * (p.dashTimer > 0 ? 2.4 : 1);
    const moveX = ((-Math.sin(p.yaw) * fwd + Math.cos(p.yaw) * strafe) / len) * (fwd || strafe ? speed : 0);
    const moveZ = ((-Math.cos(p.yaw) * fwd - Math.sin(p.yaw) * strafe) / len) * (fwd || strafe ? speed : 0);

    p.vx = THREE.MathUtils.damp(p.vx, moveX, 14, dt);
    p.vz = THREE.MathUtils.damp(p.vz, moveZ, 14, dt);

    // Jump + Coyote Time + Double Jump
    if (p.onGround) {
      p.coyote = 0.12;
      p.jumpsLeft = this.spec.doubleJump ? 2 : 1;
    } else {
      p.coyote = Math.max(0, p.coyote - dt);
    }

    if (k.Space) {
      if (p.coyote > 0) {
        p.vy = this.spec.playerJump;
        p.onGround = false;
        p.coyote = 0;
        p.jumpsLeft = Math.max(0, p.jumpsLeft - 1);
        k.Space = false;
        if (this.spec.sfxEnabled) gameAudio.playSfx("jump");
      } else if (p.jumpsLeft > 0) {
        p.vy = this.spec.playerJump * 0.92;
        p.jumpsLeft--;
        k.Space = false;
        this.spawnBurst(p.x, p.y + 0.1, p.z, 0xf2f3f5, 6);
        if (this.spec.sfxEnabled) gameAudio.playSfx("jump");
      }
    }

    const gScale = Math.max(0.35, Math.min(2.2, this.spec.gravityScale ?? 1));
    p.vy -= 34 * gScale * dt;

    let nx = Math.max(-this.spec.worldSize * 0.45, Math.min(this.spec.worldSize * 0.45, p.x + p.vx * dt));
    let nz = Math.max(-this.spec.worldSize * 0.45, Math.min(this.spec.worldSize * 0.45, p.z + p.vz * dt));
    if (this.spec.mode === "metroidvania" && !this.hasKey && nz < -15 && Math.abs(nx) < 5) {
      nz = -15;
    }
    const ny = p.y + p.vy * dt;

    // Terrain & block/static collisions
    let groundH = this.spec.mode === "pesca" ? -0.5 : this.terrainY(nx, nz);
    if (this.spec.mode === "pesca" && Math.abs(nx) < 3.4 && nz >= 1 && nz <= 24) {
      groundH = Math.max(groundH, 1.15);
    }
    if (this.spec.mode === "pesca" && Math.abs(nx) < 6 && nz >= -1 && nz <= 4.8) {
      groundH = Math.max(groundH, 1.15);
    }
    const isFps = this.spec.mode === "fps" || this.spec.mode === "horror" || this.spec.mode === "francotirador";
    const eyeOff = isFps ? 1.72 : 0;

    for (const sb of this.staticBoxes) {
      if (nx > sb.minX - 0.35 && nx < sb.maxX + 0.35 && nz > sb.minZ - 0.35 && nz < sb.maxZ + 0.35) {
        if (p.y - eyeOff >= sb.maxY - 0.55) groundH = Math.max(groundH, sb.maxY);
      }
    }

    // Check top of nearby voxel blocks
    for (let bx = Math.floor(nx) - 1; bx <= Math.ceil(nx) + 1; bx++) {
      for (let bz = Math.floor(nz) - 1; bz <= Math.ceil(nz) + 1; bz++) {
        for (let by = Math.floor(groundH); by <= Math.ceil(p.y + 3); by++) {
          const arr = this.blockHash.get(this.hashKey(bx, by, bz));
          if (!arr) continue;
          for (const b of arr) {
            if (!b.alive) continue;
            if (Math.abs(nx - b.x) < 0.78 && Math.abs(nz - b.z) < 0.78) {
              const top = b.y + 0.5;
              if (p.y - eyeOff >= top - 0.45) {
                groundH = Math.max(groundH, top);
              }
            }
          }
        }
      }
    }

    for (const cl of this.climbLedges) {
      if (this.spec.mode === "alpinismo" && Math.abs(nx - cl.x) < 2.2 && Math.abs(nz - cl.z) < 2.0 && p.y >= cl.y - 0.5) {
        groundH = Math.max(groundH, cl.y);
      }
    }

    p.x = nx;
    p.z = nz;
    if (this.spec.mode === "alpinismo" && p.z < -4.2 && Math.abs(p.x) < 12) {
      if (k.KeyW || k.ArrowUp) {
        p.vy = 8.2;
        p.onGround = true;
      }
    }
    if (ny <= groundH + eyeOff) {
      if (!p.onGround && p.vy < -10 && this.spec.sfxEnabled) gameAudio.playSfx("land");
      p.y = groundH + eyeOff;
      p.vy = 0;
      p.onGround = true;
    } else {
      p.y = ny;
      p.onGround = false;
    }

    if (this.spec.mode === "alpinismo") {
      this.climbMeters = Math.max(0, Math.round(p.y));
      if (p.y >= 24.5) {
        this.score += 500;
        this.completeStage();
        return;
      }
    }

    // Lava hazard in volcan biome
    if (this.spec.biome === "volcan" && this.waterMesh && this.spec.mode !== "naval" && this.spec.mode !== "pesca" && p.y - eyeOff <= this.waterMesh.position.y + 0.25) {
      this.damagePlayer(25);
      p.vy = 11;
    }

    // Goal Portal check (plataformas, parkour, rpg, puzle, metroidvania, roguelike, aventura-grafica)
    if (this.goalGroup) {
      this.goalGroup.children[1].rotation.z += dt * 1.4;
      const distGoal = Math.hypot(p.x - this.goalPos.x, p.z - this.goalPos.z);
      if (distGoal < 2.6 && Math.abs((p.y - eyeOff) - this.goalPos.y) < 3.4) {
        if (this.spec.mode === "puzle" && !this.puzzlePlates.every((pl) => pl.active)) {
          this.hintText = "Coloca los 3 cubos dorados en las placas antes de cruzar el portal";
          this.hintTimer = 2.2;
        } else if (this.spec.mode === "metroidvania" && !this.hasKey) {
          this.hintText = "Necesitas la Llave Maestra del Ala Este";
          this.hintTimer = 2.2;
        } else if (this.spec.mode === "rpg" && this.npcs.length > 0 && this.npcsTalked === 0) {
          this.hintText = "Habla primero con un aliado [E] para recibir la misión";
          this.hintTimer = 2.2;
        } else if ((this.spec.mode === "roguelike" || this.spec.mode === "roguelike-looter") && this.enemies.some((e) => e.alive)) {
          this.hintText = "Derrota a todos los guardianes de la mazmorra para abrir el Portal";
          this.hintTimer = 2.2;
        } else if (this.spec.mode === "accion-aventura" && this.relics.some((r) => !r.collected)) {
          this.hintText = "Reúne las 3 reliquias antiguas antes de cruzar el Portal";
          this.hintTimer = 2.2;
        } else if (this.spec.mode === "aventura-grafica" && this.cluesFound < this.clueNodes.length) {
          this.hintText = `La Bóveda requiere todas las pistas (${this.cluesFound}/${this.clueNodes.length})`;
          this.hintTimer = 2.2;
        } else {
          this.completeStage();
        }
      }
    }

    // Camera placement & player model animation
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;

    if (isFps) {
      this.camera.position.set(p.x + sx, p.y + sy, p.z);
      this.camera.rotation.order = "YXZ";
      this.camera.rotation.y = p.yaw;
      this.camera.rotation.x = p.pitch;
      if (this.flashLight) {
        this.flashLight.position.set(
          p.x - Math.sin(p.yaw) * 1.4,
          p.y + 0.15,
          p.z - Math.cos(p.yaw) * 1.4
        );
      }
      const spdRatio = Math.min(1, Math.hypot(p.vx, p.vz) / this.spec.playerSpeed);
      this.viewModelGroup.position.set(
        0.28 + Math.sin(this.elapsed * 9) * 0.015 * spdRatio,
        -0.24 + Math.abs(Math.cos(this.elapsed * 9)) * 0.014 * spdRatio,
        -0.45 + (this.player.shootCd > 0 ? Math.min(0.08, this.player.shootCd * 0.2) : 0)
      );
    } else {
      const standOff = this.spec.mode === "skate" ? 0.28 : 0;
      this.playerGroup.position.set(p.x, p.y + standOff, p.z);
      this.playerGroup.rotation.x = 0;
      this.playerGroup.rotation.z = 0;
      if (this.spec.mode === "skate" && !p.onGround) {
        this.playerGroup.rotation.y = p.yaw + this.trickAirSpin;
      } else if (Math.hypot(p.vx, p.vz) > 0.6) {
        this.playerGroup.rotation.y = Math.atan2(-p.vx, -p.vz);
      } else {
        this.playerGroup.rotation.y = p.yaw;
      }
      if (this.vehicleGroup && (this.spec.mode === "tanques" || this.spec.mode === "mecha" || this.spec.mode === "naval" || this.spec.mode === "skate" || this.spec.mode === "caballos")) {
        const vehY = this.spec.mode === "naval" ? 0.08 + Math.sin(this.elapsed * 2.5) * 0.06 : p.y;
        this.vehicleGroup.position.set(p.x, vehY, p.z);
        this.vehicleGroup.rotation.y = this.playerGroup.rotation.y;
        if (this.tankTurret) {
          this.tankTurret.rotation.y = p.yaw - this.vehicleGroup.rotation.y;
        }
        if (this.spec.mode === "caballos" && this.horseLegs.length === 4) {
          const gWave = Math.sin(this.elapsed * 16) * Math.min(1, Math.hypot(p.vx, p.vz) / 6) * 0.65;
          this.horseLegs[0].rotation.x = gWave;
          this.horseLegs[1].rotation.x = gWave;
          this.horseLegs[2].rotation.x = -gWave;
          this.horseLegs[3].rotation.x = -gWave;
        }
      }
      if (this.boxingGloves.length >= 2) {
        const punchExtend = this.meleeAnimTimer > 0 ? -1.15 : -0.42;
        this.boxingGloves[0].position.z = this.boxingPunchSide === 0 ? punchExtend : -0.42;
        this.boxingGloves[1].position.z = this.boxingPunchSide === 1 ? punchExtend : -0.42;
      }
      const walkWave = Math.sin(this.elapsed * 12) * Math.min(1, Math.hypot(p.vx, p.vz) / 6) * 0.55;
      if (this.playerLegs[0]) this.playerLegs[0].rotation.x = walkWave;
      if (this.playerLegs[1]) this.playerLegs[1].rotation.x = -walkWave;
      if (this.playerArms[0]) this.playerArms[0].rotation.x = -walkWave * 0.7;
      if (this.playerArms[1]) {
        this.playerArms[1].rotation.x =
          this.meleeAnimTimer > 0 ? -1.8 : walkWave * 0.7;
      }

      if (this.spec.mode === "ritmo") {
        this.camera.position.set(0, p.y + 6.5, 19);
        this.camera.lookAt(0, p.y + 0.5, 0);
      } else if (this.spec.mode === "tps" || this.spec.mode === "looter-shooter") {
        // Over-the-shoulder TPS camera!
        const shoulderX = Math.cos(p.yaw) * 1.15;
        const shoulderZ = -Math.sin(p.yaw) * 1.15;
        const dist = 4.6;
        const camX = p.x + Math.sin(p.yaw) * dist + shoulderX;
        const camZ = p.z + Math.cos(p.yaw) * dist + shoulderZ;
        const camY = Math.max(this.terrainY(camX, camZ) + 1.2, p.y + 2.35 - p.pitch * 2.4);
        _v1.set(camX + sx, camY + sy, camZ);
        this.camera.position.lerp(_v1, 1 - Math.exp(-14 * dt));
        this.camera.lookAt(p.x - Math.sin(p.yaw) * 8 + shoulderX * 0.5, p.y + 1.65 + Math.sin(p.pitch) * 6, p.z - Math.cos(p.yaw) * 8 + shoulderZ * 0.5);
      } else if (this.spec.mode === "couch-coop" && this.p2Group) {
        const mx = (p.x + this.p2.x) * 0.5;
        const mz = (p.z + this.p2.z) * 0.5;
        const spread = Math.min(10, Math.hypot(p.x - this.p2.x, p.z - this.p2.z) * 0.65);
        _v1.set(mx + sx, 11.5 + spread * 0.7, mz + 15 + spread * 0.6);
        this.camera.position.lerp(_v1, 1 - Math.exp(-10 * dt));
        this.camera.lookAt(mx, 1.0, mz);
      } else {
        const dist = this.spec.mode === "tactico" || this.spec.mode === "rts" || this.spec.mode === "estrategia-4x" ? 10.5 : this.spec.mode === "tenis" ? 10.5 : 7.4;
        const camX = p.x + Math.sin(p.yaw) * dist;
        const camZ = p.z + Math.cos(p.yaw) * dist;
        const camY = Math.max(
          this.terrainY(camX, camZ) + 1.4,
          p.y + (this.spec.mode === "tactico" || this.spec.mode === "rts" || this.spec.mode === "estrategia-4x" ? 7.6 : this.spec.mode === "tenis" ? 6.0 : 3.2) - p.pitch * 3.8
        );
        _v1.set(camX + sx, camY + sy, camZ);
        this.camera.position.lerp(_v1, 1 - Math.exp(-12 * dt));
        this.camera.lookAt(p.x, p.y + 1.35, p.z);
      }
    }
  }

  private stepCatapult(dt: number) {
    const p = this.player;
    const k = this.keys;
    if (k.KeyA || k.ArrowLeft) p.yaw += dt * 1.4;
    if (k.KeyD || k.ArrowRight) p.yaw -= dt * 1.4;
    if (k.KeyW || k.ArrowUp) p.pitch = Math.min(0.75, p.pitch + dt * 0.9);
    if (k.KeyS || k.ArrowDown) p.pitch = Math.max(-0.15, p.pitch - dt * 0.9);

    if (this.catapultCharging) {
      this.catapultPower = 0.35 + ((Math.sin(this.elapsed * 4) + 1) * 0.5) * 0.65;
    }

    const baseY = this.terrainY(0, 22) + 3.8;
    this.camera.position.set(0, baseY, 22);
    this.camera.rotation.order = "YXZ";
    this.camera.rotation.y = p.yaw;
    this.camera.rotation.x = p.pitch;

    // Update dotted ballistic preview
    if (this.trajectoryLine) {
      const attr = this.trajectoryLine.geometry.attributes.position as THREE.BufferAttribute;
      const spd = 18 + this.catapultPower * 24;
      const cp = Math.cos(p.pitch + 0.14);
      const vx = -Math.sin(p.yaw) * cp * spd;
      const vy = Math.sin(p.pitch + 0.14) * spd;
      const vz = -Math.cos(p.yaw) * cp * spd;
      for (let i = 0; i < 26; i++) {
        const t = i * 0.1;
        attr.setXYZ(
          i,
          vx * t,
          baseY - 0.2 + vy * t - 0.5 * 15 * t * t,
          22 + vz * t
        );
      }
      attr.needsUpdate = true;
      this.trajectoryLine.computeLineDistances();
    }

    // Win when all enemies or >= 75% blocks destroyed
    const aliveEnemies = this.enemies.filter((e) => e.alive).length;
    if (aliveEnemies === 0 && this.enemiesTotal > 0) {
      this.completeStage();
    }
  }

  private stepVehicle(dt: number) {
    const p = this.player;
    const k = this.keys;
    const throttle = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    const steerIn = (k.KeyA || k.ArrowLeft ? 1 : 0) - (k.KeyD || k.ArrowRight ? 1 : 0);
    const turbo = (k.ShiftLeft || k.ShiftRight ? 1.55 : 1.0) * (this.boostTimer > 0 ? 1.45 : 1.0);
    const drift = k.Space ? 1.5 : 1.0;

    const maxSpd = this.spec.playerSpeed * 2.5 * turbo;
    if (throttle !== 0) {
      p.carSpeed = THREE.MathUtils.damp(p.carSpeed, throttle * maxSpd, 3.2, dt);
    } else {
      p.carSpeed = THREE.MathUtils.damp(p.carSpeed, 0, 2.2, dt);
    }

    if (Math.abs(p.carSpeed) > 0.6) {
      const dir = p.carSpeed >= 0 ? 1 : -1;
      p.yaw += steerIn * dir * 2.1 * drift * dt;
    }

    p.vx = -Math.sin(p.yaw) * p.carSpeed;
    p.vz = -Math.cos(p.yaw) * p.carSpeed;

    const limit = this.spec.worldSize * 0.44;
    p.x = Math.max(-limit, Math.min(limit, p.x + p.vx * dt));
    p.z = Math.max(-limit, Math.min(limit, p.z + p.vz * dt));
    p.y = this.terrainY(p.x, p.z);

    if (this.vehicleGroup) {
      this.vehicleGroup.position.set(p.x, p.y, p.z);
      this.vehicleGroup.rotation.y = p.yaw;
    }

    // Turbo boost pads
    for (const pad of this.boostPads) {
      if (Math.hypot(p.x - pad.x, p.z - pad.z) < 2.6 && this.boostTimer <= 0.1) {
        this.boostTimer = 1.4;
        p.carSpeed = Math.max(p.carSpeed, this.spec.playerSpeed * 3.1);
        this.score += 50;
        if (this.spec.sfxEnabled) gameAudio.playSfx("dash");
      }
    }

    // Step AI Rival Cars along checkpoints!
    if (this.checkpoints.length > 1) {
      for (const rv of this.raceRivals) {
        const tgt = this.checkpoints[rv.wpIdx % this.checkpoints.length];
        if (!tgt) continue;
        const dx = tgt.x - rv.x;
        const dz = tgt.z - rv.z;
        const d = Math.hypot(dx, dz) || 1;
        rv.x += (dx / d) * rv.speed * dt;
        rv.z += (dz / d) * rv.speed * dt;
        rv.yaw = Math.atan2(-dx, -dz);
        rv.group.position.set(rv.x, this.terrainY(rv.x, rv.z), rv.z);
        rv.group.rotation.y = rv.yaw;
        if (d < 3.2) {
          if (this.spec.trackShape === "straight-drag" && rv.wpIdx >= this.checkpoints.length - 1) {
            rv.wpIdx = 0;
          } else {
            rv.wpIdx = (rv.wpIdx + 1) % this.checkpoints.length;
          }
        }
      }
    }

    // Ram enemies at high speed!
    if (Math.abs(p.carSpeed) > 11) {
      for (const en of this.enemies) {
        if (!en.alive) continue;
        if (Math.hypot(en.x - p.x, en.z - p.z) < 2.2) {
          this.damageEnemy(en, 80);
          this.shake = 0.16;
        }
      }
    }

    if (this.spec.mode === "drift" && k.Space && Math.abs(p.carSpeed) > 6.5 && Math.abs(steerIn) > 0) {
      const gain = 185 * dt;
      this.driftScore += gain;
      this.score += Math.round(gain * 0.5);
      if (Math.random() < 0.35) {
        this.spawnBurst(p.x, p.y + 0.25, p.z, 0xe2e8f0, 2);
      }
      if (this.driftScore >= 1000 * this.stage) {
        this.completeStage();
        return;
      }
    }

    // Checkpoints
    const gate = this.checkpoints[this.checkpointIdx];
    if (gate && Math.hypot(p.x - gate.x, p.z - gate.z) < 4.8) {
      (gate.ring.material as THREE.MeshStandardMaterial).color.setHex(0x3b4459);
      (gate.ring.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.2;
      this.score += 100;
      if (this.spec.sfxEnabled) gameAudio.playSfx("checkpoint");

      this.checkpointIdx++;
      if (this.checkpointIdx >= this.checkpoints.length) {
        this.checkpointIdx = 0;
        if (this.spec.mode === "carrera") {
          if (this.lap >= this.totalLaps) {
            this.completeStage();
            return;
          } else {
            this.lap++;
          }
        }
      }
      const nextGate = this.checkpoints[this.checkpointIdx];
      if (nextGate) {
        (nextGate.ring.material as THREE.MeshStandardMaterial).color.setHex(0xfacc15);
        (nextGate.ring.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.85;
      }
    }

    // Chase cam
    const camX = p.x + Math.sin(p.yaw) * 8.5;
    const camZ = p.z + Math.cos(p.yaw) * 8.5;
    const camY = Math.max(this.terrainY(camX, camZ) + 1.5, p.y + 3.8);
    _v1.set(camX, camY, camZ);
    this.camera.position.lerp(_v1, 1 - Math.exp(-10 * dt));
    this.camera.lookAt(p.x - Math.sin(p.yaw) * 3, p.y + 1.2, p.z - Math.cos(p.yaw) * 3);
  }

  private stepEnemies(dt: number) {
    let aliveCount = 0;
    let spottedThisFrame = false;

    for (let i = 0; i < this.enemies.length; i++) {
      const en = this.enemies[i];
      if (!en.alive) continue;
      aliveCount++;
      en.bobPhase += dt * 3.5;
      en.hitFlash = Math.max(0, en.hitFlash - dt);

      const dx = this.player.x - en.x;
      const dz = this.player.z - en.z;
      const dist = Math.hypot(dx, dz);

      if (this.spec.mode === "tenis" && this.tennisBall) {
        // Rival tracks ball X on far side of court
        const b = this.tennisBall;
        const tdx = Math.max(-9, Math.min(9, b.x)) - en.x;
        en.x += Math.sign(tdx) * Math.min(Math.abs(tdx), 9.5 * dt);
        en.z = -12.5;
        en.y = this.terrainY(en.x, en.z);
        en.group.position.set(en.x, en.y, en.z);
      } else if (this.spec.mode === "deportes" && this.soccerBall) {
        // Rival AI chases the ball!
        const b = this.soccerBall;
        const tx = i === 0 ? Math.max(-4.5, Math.min(4.5, b.x * 0.5)) : b.x;
        const tz = i === 0 ? -21.5 : b.z;
        const tdx = tx - en.x;
        const tdz = tz - en.z;
        const td = Math.hypot(tdx, tdz) || 1;
        if (td > 0.6) {
          en.x += (tdx / td) * (en.speed * 1.45) * dt;
          en.z += (tdz / td) * (en.speed * 1.45) * dt;
          en.group.rotation.y = Math.atan2(-tdx, -tdz);
        }
        en.y = this.terrainY(en.x, en.z) + 0.15;
        en.group.position.set(en.x, en.y, en.z);
      } else if (this.spec.mode === "defensa") {
        // March toward central reactor (0,0) or attack player if close
        const rDist = Math.hypot(-en.x, -en.z);
        const targetPlayer = dist < 6.5;
        const tx = targetPlayer ? this.player.x : 0;
        const tz = targetPlayer ? this.player.z : 0;
        const td = Math.hypot(tx - en.x, tz - en.z) || 1;
        if (td > 2.2) {
          en.x += ((tx - en.x) / td) * en.speed * 0.85 * dt;
          en.z += ((tz - en.z) / td) * en.speed * 0.85 * dt;
          en.group.rotation.y = Math.atan2(-(tx - en.x), -(tz - en.z));
        } else if (!targetPlayer && rDist <= 2.8 && this.reactorAtkCd <= 0) {
          this.reactorHp = Math.max(0, this.reactorHp - 15);
          this.reactorAtkCd = 0.9;
          this.shake = 0.14;
          if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
          if (this.reactorHp <= 0) {
            this.gameState = "dead";
            if (this.spec.sfxEnabled) gameAudio.playSfx("lose");
          }
        }
        const gy = this.terrainY(en.x, en.z);
        en.y = en.type === "drone" ? gy + 2.4 + Math.sin(en.bobPhase) * 0.45 : gy;
        en.group.position.set(en.x, en.y, en.z);
      } else if (this.spec.mode === "sigilo") {
        // Patrol circle unless alert >= 100
        if (this.stealthAlert >= 100 && dist < 24) {
          const dirX = dx / (dist || 1);
          const dirZ = dz / (dist || 1);
          en.x += dirX * en.speed * 1.15 * dt;
          en.z += dirZ * en.speed * 1.15 * dt;
          en.facingYaw = Math.atan2(-dirX, -dirZ);
        } else {
          const px = en.homeX + Math.cos(en.bobPhase * 0.25) * 4.5;
          const pz = en.homeZ + Math.sin(en.bobPhase * 0.25) * 4.5;
          const mvX = px - en.x;
          const mvZ = pz - en.z;
          en.x += mvX * dt * 1.4;
          en.z += mvZ * dt * 1.4;
          if (Math.hypot(mvX, mvZ) > 0.05) {
            en.facingYaw = Math.atan2(-mvX, -mvZ);
          }
        }
        en.group.rotation.y = en.facingYaw;
        const gy = this.terrainY(en.x, en.z);
        en.y = en.type === "drone" ? gy + 2.2 : gy;
        en.group.position.set(en.x, en.y, en.z);

        // Check vision cone detection
        if (dist < 12.5) {
          const fwdX = -Math.sin(en.facingYaw);
          const fwdZ = -Math.cos(en.facingYaw);
          const toPX = dx / (dist || 1);
          const toPZ = dz / (dist || 1);
          const dot = fwdX * toPX + fwdZ * toPZ;
          if (dot > 0.72) {
            spottedThisFrame = true;
          }
        }
        if (en.visionCone) {
          (en.visionCone.material as THREE.MeshBasicMaterial).color.setHex(
            this.stealthAlert >= 70 ? 0xef4444 : 0xf59e0b
          );
        }
      } else if (this.spec.mode !== "fisica") {
        const aggroRadius =
          this.spec.mode === "horror" ||
          this.spec.mode === "supervivencia" ||
          this.spec.mode === "jefe" ||
          this.spec.mode === "lucha"
            ? 44
            : 26;
        if (dist < aggroRadius && dist > 1.8) {
          const dirX = dx / dist;
          const dirZ = dz / dist;
          en.x += dirX * en.speed * dt;
          en.z += dirZ * en.speed * dt;
          en.group.rotation.y = Math.atan2(-dirX, -dirZ);
        } else {
          const px = en.homeX + Math.cos(en.bobPhase * 0.4) * 4;
          const pz = en.homeZ + Math.sin(en.bobPhase * 0.4) * 4;
          en.x = THREE.MathUtils.damp(en.x, px, 2, dt);
          en.z = THREE.MathUtils.damp(en.z, pz, 2, dt);
        }

        const gy = this.spec.mode === "naval" ? 0.12 : this.terrainY(en.x, en.z);
        en.y =
          this.spec.mode === "vuelo"
            ? gy + 8 + Math.sin(en.bobPhase) * 1.4
            : this.spec.mode === "shootemup"
              ? 2.2 + Math.sin(en.bobPhase) * 0.35
              : en.type === "drone"
                ? gy + 2.4 + Math.sin(en.bobPhase) * 0.45
                : this.spec.mode === "lucha"
                  ? gy + 0.42
                  : gy;
        if (this.spec.mode === "arcade" && en.group.userData.arcadeBodyMat) {
          const mat = en.group.userData.arcadeBodyMat as THREE.MeshStandardMaterial;
          if (this.powerOrbTimer > 0) {
            mat.emissive.setHex(0x2563eb);
            mat.emissiveIntensity = 0.85;
          } else {
            mat.emissive.setHex(0x1e293b);
            mat.emissiveIntensity = 0.35;
          }
        }
        if (this.spec.mode === "shootemup") {
          en.x = en.homeX + Math.sin(this.elapsed * 2 + i) * 5.5;
          en.z = Math.min(-2, en.homeZ + Math.sin(this.elapsed * 0.8 + i) * 3.5);
          en.group.rotation.y = Math.PI;
        }
        en.group.position.set(en.x, en.y, en.z);
      }

      if (this.spec.mode !== "fisica" && this.spec.mode !== "deportes" && this.spec.mode !== "tenis") {
        // Stomp check in plataformas/arena/exploracion/parkour
        const isFpsActor = this.spec.mode === "fps" || this.spec.mode === "horror" || this.spec.mode === "francotirador";
        const footY = this.player.y - (isFpsActor ? 1.72 : 0);
        if (
          this.spec.mode !== "arcade" &&
          dist < 1.35 &&
          this.player.vy < -1.5 &&
          footY > en.y + 1.1 &&
          footY < en.y + 2.4
        ) {
          this.damageEnemy(en, 65);
          this.player.vy = this.spec.playerJump * 0.78;
          continue;
        }

        // Melee contact damage (or eating blue ghosts in Arcade mode!)
        if (dist < 1.5 && Math.abs(footY - en.y) < 1.8 && this.spec.mode !== "carrera") {
          if (this.spec.mode === "arcade" && this.powerOrbTimer > 0) {
            this.damageEnemy(en, 999);
            this.score += 300;
            this.hintText = "¡Fantasma devorado (+300 pts)!";
            this.hintTimer = 1.8;
            continue;
          } else {
            this.damagePlayer(this.spec.mode === "horror" || this.spec.mode === "zombis" ? 24 : 18);
          }
        }

        // Ranged AI shooting (boss fires 3-way spread!)
        const allowShoot =
          this.spec.mode === "sigilo"
            ? this.stealthAlert >= 100
            : this.spec.mode === "arcade" || this.spec.mode === "zombis"
              ? false
              : en.canShoot;
        if (allowShoot && dist < 28 && dist > 3.5) {
          en.shootCd -= dt;
          if (en.shootCd <= 0) {
            en.shootCd = en.type === "juggernaut" ? 1.25 : this.spec.mode === "shootemup" ? 1.6 : 2.1;
            const aimYaw = this.spec.mode === "shootemup" ? Math.PI : Math.atan2(-dx, -dz);
            const spreadOffsets =
              this.spec.mode === "jefe" && en.type === "juggernaut"
                ? [-0.24, 0, 0.24]
                : [0];
            for (const off of spreadOffsets) {
              this.spawnProjectile(
                en.x,
                en.y + (this.spec.mode === "shootemup" ? 0 : 1.25),
                en.z,
                aimYaw + off,
                0,
                this.spec.mode === "shootemup" ? 16 : 22,
                true,
                14,
                0,
                0,
                0xd16d4a
              );
            }
          }
        }
      }
    }

    if (this.spec.mode === "sigilo") {
      if (spottedThisFrame) {
        this.stealthAlert = Math.min(100, this.stealthAlert + dt * 62);
      } else {
        this.stealthAlert = Math.max(0, this.stealthAlert - dt * 22);
      }
    }

    // Jefe / Lucha / Boxeo / Submarino / Battle Royale / Looter Shooter / MMORPG / Tactico / Tanques / Mecha / Naval / Francotirador / TPS victory on wipe
    if (
      (this.spec.mode === "jefe" ||
        this.spec.mode === "lucha" ||
        this.spec.mode === "boxeo" ||
        this.spec.mode === "submarino" ||
        this.spec.mode === "battle-royale" ||
        this.spec.mode === "looter-shooter" ||
        this.spec.mode === "mmorpg" ||
        this.spec.mode === "tps" ||
        this.spec.mode === "tactico" ||
        this.spec.mode === "tanques" ||
        this.spec.mode === "mecha" ||
        this.spec.mode === "naval" ||
        this.spec.mode === "francotirador") &&
      aliveCount === 0 &&
      this.gameState === "playing"
    ) {
      this.completeStage();
      return;
    }

    // Arena, Supervivencia endless, Defensa, Hack-Slash, Shootemup, Zombis, Couch-Coop wave escalation
    if (
      (this.spec.mode === "arena" ||
        this.spec.mode === "supervivencia" ||
        this.spec.mode === "defensa" ||
        this.spec.mode === "hack-slash" ||
        this.spec.mode === "shootemup" ||
        this.spec.mode === "zombis" ||
        this.spec.mode === "couch-coop") &&
      aliveCount === 0 &&
      this.gameState === "playing"
    ) {
      if (
        (this.spec.mode === "defensa" && this.wave >= 3) ||
        (this.spec.mode === "hack-slash" && this.wave >= 2) ||
        (this.spec.mode === "shootemup" && this.wave >= 3) ||
        (this.spec.mode === "zombis" && this.wave >= 2) ||
        (this.spec.mode === "couch-coop" && this.wave >= 2)
      ) {
        this.completeStage();
        return;
      }
      this.wave++;
      this.player.hp = Math.min(100, this.player.hp + 25);
      this.score += 250;
      if (this.spec.sfxEnabled) gameAudio.playSfx("win");
      this.spawnEnemies(this.spec.enemyCount + this.wave * 2, this.wave);
    }
  }

  private damagePlayer(dmg: number) {
    if (this.player.invuln > 0 || this.gameState !== "playing") return;
    this.player.hp = Math.max(0, this.player.hp - dmg);
    this.player.invuln = 0.65;
    this.shake = Math.min(0.4, this.shake + 0.25);
    if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
    if (this.player.hp <= 0) {
      this.gameState = "dead";
      if (this.spec.sfxEnabled) gameAudio.playSfx("lose");
    }
  }

  private stepCollectibles(dt: number) {
    for (const c of this.collectibles) {
      if (c.collected) continue;
      c.group.rotation.y += dt * 2.4;
      c.group.position.y = c.y + Math.sin(this.elapsed * 3.5 + c.x) * 0.18;
      const dist = Math.hypot(this.player.x - c.x, this.player.z - c.z);
      if (dist < 1.85 && Math.abs(this.player.y - c.y) < 3.0) {
        c.collected = true;
        c.group.visible = false;
        this.collectedCount++;
        this.score += 100;
        if (this.spec.sfxEnabled) gameAudio.playSfx("coin");
        this.spawnBurst(c.x, c.y, c.z, 0xc8a464, 8);
      }
    }
  }

  private stepProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.vy -= pr.gravity * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.z += pr.vz * dt;
      pr.mesh.position.set(pr.x, pr.y, pr.z);

      let hit = false;
      if (pr.y <= this.terrainY(pr.x, pr.z)) hit = true;

      // Voxel block hit
      if (!hit) {
        const arr = this.blockHash.get(this.hashKey(pr.x, pr.y, pr.z));
        if (arr) {
          for (const b of arr) {
            if (
              b.alive &&
              Math.abs(pr.x - b.x) < 0.65 &&
              Math.abs(pr.y - b.y) < 0.65 &&
              Math.abs(pr.z - b.z) < 0.65
            ) {
              hit = true;
              if (pr.splashRadius <= 0) this.damageBlock(b, pr.damage);
              break;
            }
          }
        }
      }

      if (!hit) {
        if (pr.fromEnemy) {
          const isFpsHit = this.spec.mode === "fps" || this.spec.mode === "horror";
          const footY = this.player.y - (isFpsHit ? 1.72 : 0);
          if (
            Math.hypot(pr.x - this.player.x, pr.z - this.player.z) < 0.85 &&
            pr.y >= footY &&
            pr.y <= footY + 2.0
          ) {
            hit = true;
            this.damagePlayer(pr.damage);
          }
        } else {
          if (
            this.spec.mode === "moba" &&
            this.enemyNexus &&
            Math.hypot(pr.x - this.enemyNexus.x, pr.z - this.enemyNexus.z) < 2.8 &&
            pr.y <= 5
          ) {
            hit = true;
            this.enemyNexus.hp = Math.max(0, this.enemyNexus.hp - pr.damage);
            this.hitmarker = 0.16;
            this.spawnBurst(pr.x, pr.y, pr.z, 0xef4444, 8);
            if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
          }
          if (
            this.spec.mode === "cartas" &&
            this.enemyLeader &&
            Math.hypot(pr.x - this.enemyLeader.x, pr.z - this.enemyLeader.z) < 2.6 &&
            pr.y <= 5
          ) {
            hit = true;
            this.enemyLeader.hp = Math.max(0, this.enemyLeader.hp - pr.damage);
            this.hitmarker = 0.16;
            this.spawnBurst(pr.x, pr.y, pr.z, 0xf43f5e, 10);
            if (this.spec.sfxEnabled) gameAudio.playSfx("hit");
          }
          if (!hit) {
            for (const en of this.enemies) {
              if (!en.alive) continue;
              if (
                Math.hypot(pr.x - en.x, pr.z - en.z) < (en.type === "juggernaut" ? 1.85 : 0.95) &&
                pr.y >= en.y &&
                pr.y <= en.y + 3.2
              ) {
                hit = true;
                if (pr.splashRadius <= 0) this.damageEnemy(en, pr.damage);
                break;
              }
            }
          }
        }
      }

      if (hit || pr.life <= 0) {
        if (hit && pr.splashRadius > 0) {
          this.explodeAt(pr.x, pr.y, pr.z, pr.splashRadius, pr.damage);
        }
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private stepFallingBlocks(dt: number) {
    let moved = false;
    for (const b of this.blocks) {
      if (!b.alive || !b.falling) continue;
      b.vy -= 26 * dt;
      b.y += b.vy * dt;
      const gy = this.terrainY(b.x, b.z) + 0.5;
      if (b.y <= gy) {
        b.y = gy;
        b.falling = false;
        if (Math.abs(b.vy) > 9) this.damageBlock(b, 20);
        b.vy = 0;
      }
      b.mesh.position.y = b.y;
      moved = true;
    }
    if (moved) this.rebuildBlockHash();
  }

  private stepParticles(dt: number) {
    for (const p of this.particlePool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.1, p.life / p.maxLife));
    }
  }

  private drawHud() {
    const ctx = this.hudCtx;
    if (!ctx) return;
    const w = this.hudCanvas.width;
    const h = this.hudCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Sniper Optical Scope Reticle & Vignette
    if (this.spec.mode === "francotirador" && this.sniperScoped && this.gameState === "playing") {
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = "rgba(5,7,11,0.78)";
      ctx.fillRect(0, 0, w, cy - 110);
      ctx.fillRect(0, cy + 110, w, h - (cy + 110));
      ctx.fillRect(0, cy - 110, cx - 110, 220);
      ctx.fillRect(cx + 110, cy - 110, w - (cx + 110), 220);
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 110, cy); ctx.lineTo(cx + 110, cy);
      ctx.moveTo(cx, cy - 110); ctx.lineTo(cx, cy + 110);
      ctx.stroke();
    }

    // Crosshair for shooter/combat modes
    if (
      (this.spec.mode === "fps" ||
        this.spec.mode === "tps" ||
        this.spec.mode === "looter-shooter" ||
        this.spec.mode === "roguelike-looter" ||
        this.spec.mode === "accion-aventura" ||
        this.spec.mode === "mmorpg" ||
        this.spec.mode === "horror" ||
        this.spec.mode === "survival-horror" ||
        this.spec.mode === "arena" ||
        this.spec.mode === "supervivencia" ||
        this.spec.mode === "jefe" ||
        this.spec.mode === "defensa" ||
        this.spec.mode === "sigilo" ||
        this.spec.mode === "roguelike" ||
        this.spec.mode === "battle-royale" ||
        this.spec.mode === "moba" ||
        this.spec.mode === "rts" ||
        this.spec.mode === "estrategia-4x" ||
        this.spec.mode === "tactico" ||
        this.spec.mode === "tanques" ||
        this.spec.mode === "mecha" ||
        this.spec.mode === "naval" ||
        this.spec.mode === "zombis" ||
        this.spec.mode === "cartas" ||
        (this.spec.mode === "francotirador" && !this.sniperScoped)) &&
      this.gameState === "playing"
    ) {
      const cx = w / 2;
      const cy = h / 2;
      ctx.strokeStyle = this.hitmarker > 0 ? "#D16D4A" : "rgba(242,243,245,0.85)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy);
      ctx.lineTo(cx - 3, cy);
      ctx.moveTo(cx + 3, cy);
      ctx.lineTo(cx + 8, cy);
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx, cy - 3);
      ctx.moveTo(cx, cy + 3);
      ctx.lineTo(cx, cy + 8);
      ctx.stroke();
    }

    // Exploracion & Horror Compass Bar
    if ((this.spec.mode === "exploracion" || this.spec.mode === "horror") && this.gameState === "playing") {
      const cw = 260;
      const cx = w / 2;
      ctx.fillStyle = "rgba(17,19,24,0.85)";
      ctx.fillRect(cx - cw / 2, 12, cw, 22);
      ctx.strokeStyle = "#2E3442";
      ctx.strokeRect(cx - cw / 2, 12, cw, 22);
      for (const rel of this.relics) {
        if (rel.collected) continue;
        const targetYaw = Math.atan2(-(rel.x - this.player.x), -(rel.z - this.player.z));
        let diff = targetYaw - this.player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const px = cx - (diff / Math.PI) * (cw * 0.45);
        if (px >= cx - cw / 2 + 8 && px <= cx + cw / 2 - 8) {
          ctx.fillStyle = this.spec.mode === "horror" ? "#F43F5E" : "#38BDF8";
          ctx.fillRect(px - 3, 19, 6, 8);
        }
      }
      ctx.fillStyle = "#C8A464";
      ctx.fillRect(cx - 1, 10, 2, 26);
    }

    // Jefe Boss HP Bar
    if (this.spec.mode === "jefe" && this.gameState === "playing" && this.enemies[0]?.alive) {
      const boss = this.enemies[0];
      const bw = 280;
      const bx = w / 2 - bw / 2;
      ctx.fillStyle = "rgba(17,19,24,0.9)";
      ctx.fillRect(bx, 12, bw, 14);
      ctx.fillStyle = "#EF4444";
      ctx.fillRect(bx + 2, 14, ((bw - 4) * Math.max(0, boss.hp)) / Math.max(1, boss.maxHp), 10);
      ctx.strokeStyle = "#3F4657";
      ctx.strokeRect(bx, 12, bw, 14);
      ctx.fillStyle = "#F2F3F5";
      ctx.font = "600 10px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`COLOSO TITAN · ${Math.max(0, Math.round(boss.hp))} HP`, w / 2, 37);
      ctx.textAlign = "left";
    }

    // MOBA Enemy Nexus Bar
    if (this.spec.mode === "moba" && this.gameState === "playing" && this.enemyNexus) {
      const bw = 280;
      const bx = w / 2 - bw / 2;
      ctx.fillStyle = "rgba(17,19,24,0.9)";
      ctx.fillRect(bx, 12, bw, 14);
      ctx.fillStyle = "#EF4444";
      ctx.fillRect(bx + 2, 14, ((bw - 4) * Math.max(0, this.enemyNexus.hp)) / Math.max(1, this.enemyNexus.maxHp), 10);
      ctx.strokeStyle = "#3F4657";
      ctx.strokeRect(bx, 12, bw, 14);
      ctx.fillStyle = "#F2F3F5";
      ctx.font = "600 10px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`NEXUS ENEMIGO · ${Math.max(0, Math.round(this.enemyNexus.hp))} HP`, w / 2, 37);
      ctx.textAlign = "left";
    }

    // Runner Distance Bar
    if (this.spec.mode === "runner" && this.gameState === "playing") {
      const bw = 240;
      const bx = w / 2 - bw / 2;
      ctx.fillStyle = "rgba(17,19,24,0.9)";
      ctx.fillRect(bx, 12, bw, 12);
      ctx.fillStyle = "#38BDF8";
      ctx.fillRect(bx + 2, 14, ((bw - 4) * Math.min(1, this.runnerDistance / Math.max(1, this.runnerTarget))), 8);
      ctx.strokeStyle = "#3F4657";
      ctx.strokeRect(bx, 12, bw, 12);
      ctx.fillStyle = "#F2F3F5";
      ctx.font = "600 10px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`META ${Math.round(this.runnerDistance)} / ${this.runnerTarget} m`, w / 2, 35);
      ctx.textAlign = "left";
    }

    // Hack-Slash Combo Counter
    if (this.spec.mode === "hack-slash" && this.hackCombo > 1 && this.gameState === "playing") {
      ctx.fillStyle = "#F59E0B";
      ctx.font = "700 18px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`COMBO x${this.hackCombo}`, w / 2, 32);
      ctx.textAlign = "left";
    }

    // Sigilo Alert Meter
    if (this.spec.mode === "sigilo" && this.gameState === "playing" && this.stealthAlert > 2) {
      const bw = 180;
      const bx = w / 2 - bw / 2;
      ctx.fillStyle = "rgba(17,19,24,0.88)";
      ctx.fillRect(bx, 16, bw, 10);
      ctx.fillStyle = this.stealthAlert >= 75 ? "#EF4444" : "#F59E0B";
      ctx.fillRect(bx + 2, 18, ((bw - 4) * this.stealthAlert) / 100, 6);
      ctx.strokeStyle = "#2E3442";
      ctx.strokeRect(bx, 16, bw, 10);
    }

    // Floating hint / lore message
    if (this.hintText && this.gameState === "playing") {
      ctx.font = "500 12px Inter, system-ui, sans-serif";
      const tw = ctx.measureText(this.hintText).width + 24;
      ctx.fillStyle = "rgba(17,19,24,0.9)";
      ctx.fillRect(w / 2 - tw / 2, h - 46, tw, 24);
      ctx.strokeStyle = "#343B4D";
      ctx.strokeRect(w / 2 - tw / 2, h - 46, tw, 24);
      ctx.fillStyle = "#E5E7EB";
      ctx.textAlign = "center";
      ctx.fillText(this.hintText, w / 2, h - 30);
      ctx.textAlign = "left";
    }

    // Catapult power bar for Fisica
    if (this.spec.mode === "fisica" && this.gameState === "playing") {
      const bw = 180;
      const bx = w / 2 - bw / 2;
      const by = h - 42;
      ctx.fillStyle = "rgba(17,19,24,0.9)";
      ctx.fillRect(bx, by, bw, 10);
      ctx.fillStyle = "#C8A464";
      ctx.fillRect(bx + 2, by + 2, (bw - 4) * this.catapultPower, 6);
      ctx.strokeStyle = "#2E3442";
      ctx.strokeRect(bx, by, bw, 10);
    }

    // Damage / end states
    if (this.gameState !== "playing") {
      ctx.fillStyle = "rgba(9,10,13,0.72)";
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = "center";
      ctx.fillStyle = this.gameState === "won" ? "#F2F3F5" : "#D16D4A";
      ctx.font = "600 26px Inter, system-ui, sans-serif";
      ctx.fillText(
        this.gameState === "won" ? "Objetivo completado" : "Unidad neutralizada",
        w / 2,
        h / 2 - 12
      );
      ctx.fillStyle = "#9CA3AF";
      ctx.font = "500 13px Inter, system-ui, sans-serif";
      ctx.fillText(
        `Puntuación final: ${this.score} · Pulsa R para reiniciar`,
        w / 2,
        h / 2 + 20
      );
      ctx.textAlign = "left";
    }
  }

  private emitHud() {
    if (!this.onHud) return;
    const enemiesAlive = this.enemies.filter((e) => e.alive).length;
    const relicsDone = this.relics.filter((r) => r.collected).length;
    this.onHud({
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      score: this.score,
      collected:
        this.spec.mode === "exploracion" ||
        this.spec.mode === "horror" ||
        this.spec.mode === "construccion"
          ? relicsDone
          : this.collectedCount,
      totalCollectibles:
        this.spec.mode === "exploracion" ||
        this.spec.mode === "horror" ||
        this.spec.mode === "construccion"
          ? this.relics.length
          : this.collectibles.length,
      enemiesAlive,
      enemiesTotal: this.enemiesTotal,
      wave: this.wave,
      stage: this.stage,
      totalStages: this.totalStages,
      lap: this.lap,
      totalLaps: this.totalLaps,
      checkpointIdx: this.checkpointIdx,
      totalCheckpoints: this.checkpoints.length,
      blocksDestroyed: this.blocksDestroyed,
      blocksPlaced: this.blocksPlaced,
      blocksInventory: this.blocksInventory,
      speedKmh: Math.round(Math.abs(this.player.carSpeed) * 6.5),
      reactorHp: Math.round(this.reactorHp),
      reactorMaxHp: this.reactorMaxHp,
      turretsActive: this.turrets.length,
      terminalsHacked: this.terminals.filter((t) => t.hacked).length,
      terminalsTotal: this.terminals.length,
      stealthAlert: Math.round(this.stealthAlert),
      goalScorePlayer: this.goalScorePlayer,
      goalScoreAi: this.goalScoreAi,
      puzzleSolved: this.puzzlePlates.filter((p) => p.active).length,
      puzzleTotal: this.puzzlePlates.length,
      basesCaptured: this.captureBases.filter((b) => b.captured).length,
      basesTotal: this.captureBases.length,
      rhythmCombo: this.rhythmCombo,
      rhythmHits: this.rhythmHits,
      rhythmTarget: this.rhythmTarget,
      hasKey: this.hasKey,
      xp: this.xp,
      level: this.rpgLevel,
      stormRadius: Math.round(this.stormRadius),
      nexusHp: this.allyNexus ? Math.round(this.allyNexus.hp) : 0,
      nexusMaxHp: this.allyNexus ? this.allyNexus.maxHp : 300,
      enemyNexusHp: this.enemyNexus ? Math.round(this.enemyNexus.hp) : 0,
      comboCount: this.hackCombo,
      plotsHarvested: this.plotsHarvested,
      plotsTotal: this.farmPlots.length || 6,
      cluesFound: this.cluesFound,
      cluesTotal: this.clueNodes.length || 5,
      distanceMeters: Math.round(this.runnerDistance),
      targetMeters: this.runnerTarget,
      powerOrbTimer: Math.round(this.powerOrbTimer),
      ordersDone: this.ordersDone,
      ordersTarget: this.ordersTarget,
      strokes: this.golfStrokes,
      buildingsBuilt: this.buildingsBuilt,
      buildingsTarget: this.cityPlots.length || 4,
      cityGold: Math.floor(this.cityGold),
      fishCaught: this.fishCaught,
      fishTarget: this.fishTarget,
      mana: Math.round(this.cardMana),
      maxMana: this.maxCardMana,
      enemyLeaderHp: this.enemyLeader ? Math.round(this.enemyLeader.hp) : 0,
      partyRingsDone: this.partyRingsDone,
      partyRingsTarget: this.partyRings.length || 10,
      trickCombo: this.trickCombo,
      sniperScoped: this.sniperScoped,
      snakeLen: this.snakeLen,
      pinballScore: this.pinballScore,
      pinsDown: this.pinsDown,
      driftScore: Math.round(this.driftScore),
      tennisScoreP: this.tennisScoreP,
      tennisScoreAi: this.tennisScoreAi,
      subDepth: this.subDepth,
      climbMeters: this.climbMeters,
      trainSpeed: Math.round(this.trainSpeed * 3.5),
      hurdlesCleared: this.hurdlesCleared,
      chessCaptures: this.chessCaptures,
      parachuteOpen: this.parachuteOpen,
      weaponTier: this.weaponTier,
      lootCollected: this.lootCollected,
      alliesAlive: this.allySummons.filter((a) => a.alive).length,
      sectorsCaptured: this.captureBases.filter((b) => b.captured).length,
      rtsEnergy: Math.floor(this.rtsEnergy),
      p2Hp: Math.round(this.p2.hp),
      lanternBattery: Math.round(this.lanternBattery),
      hintText: this.hintText,
      weapon: this.weapon,
      state: this.gameState,
      fps: this.currentFps,
    });
  }

  private disposeDynamicEntities() {
    if (this.p2Group) { this.scene.remove(this.p2Group); this.p2Group = null; }
    for (const bc of this.batteryCrates) this.scene.remove(bc.mesh);
    this.batteryCrates = [];
    for (const ss of this.snakeSegs) this.scene.remove(ss.mesh);
    this.snakeSegs = [];
    for (const sf of this.snakeFoods) this.scene.remove(sf.mesh);
    this.snakeFoods = [];
    if (this.pinballBall) { this.scene.remove(this.pinballBall.mesh); this.pinballBall = null; }
    for (const pb of this.pinballBumpers) this.scene.remove(pb.mesh);
    this.pinballBumpers = [];
    if (this.pinballFlipperL) { this.scene.remove(this.pinballFlipperL); this.pinballFlipperL = null; }
    if (this.pinballFlipperR) { this.scene.remove(this.pinballFlipperR); this.pinballFlipperR = null; }
    for (const bp of this.bowlingPins) this.scene.remove(bp.mesh);
    this.bowlingPins = [];
    if (this.bowlingBall) { this.scene.remove(this.bowlingBall.mesh); this.bowlingBall = null; }
    if (this.tennisBall) { this.scene.remove(this.tennisBall.mesh); this.tennisBall = null; }
    for (const sr of this.skyRings) this.scene.remove(sr.mesh);
    this.skyRings = [];
    for (const st of this.subTreasures) this.scene.remove(st.mesh);
    this.subTreasures = [];
    for (const ts of this.trainStations) this.scene.remove(ts.marker);
    this.trainStations = [];
    for (const hh of this.horseHurdles) this.scene.remove(hh.mesh);
    this.horseHurdles = [];
    for (const cp of this.chessPieces) this.scene.remove(cp.group);
    this.chessPieces = [];
    if (this.chessCursorMesh) { this.scene.remove(this.chessCursorMesh); this.chessCursorMesh = null; }
    if (this.goalGroup) {
      this.scene.remove(this.goalGroup);
      this.goalGroup = null;
    }
    for (const pm of this.parkourMeshes) this.scene.remove(pm);
    this.parkourMeshes = [];
    for (const mm of this.modeMeshes) this.scene.remove(mm);
    this.modeMeshes = [];
    this.sceneryRefs = { eqBars: [], scrollingRibs: [], stormCylinder: null, sweeperBeams: [] };
    for (const wb of this.waterBuoys) this.scene.remove(wb.mesh);
    this.waterBuoys = [];
    for (const sc of this.skateCoins) this.scene.remove(sc.mesh);
    this.skateCoins = [];
    if (this.golfBall) {
      this.scene.remove(this.golfBall.mesh);
      this.golfBall = null;
    }
    for (const ks of this.kitchenStations) this.scene.remove(ks.group);
    this.kitchenStations = [];
    for (const pr of this.partyRings) this.scene.remove(pr.mesh);
    this.partyRings = [];
    for (const as of this.allySummons) this.scene.remove(as.mesh);
    this.allySummons = [];
    if (this.enemyLeader) {
      this.scene.remove(this.enemyLeader.group);
      this.enemyLeader = null;
    }
    for (const cp of this.cityPlots) this.scene.remove(cp.group);
    this.cityPlots = [];
    for (const fn of this.fishNodes) this.scene.remove(fn.mesh);
    this.fishNodes = [];
    for (const sh of this.shrines) this.scene.remove(sh.group);
    this.shrines = [];
    for (const sc of this.supplyChests) this.scene.remove(sc.group);
    this.supplyChests = [];
    if (this.enemyNexus) {
      this.scene.remove(this.enemyNexus.group);
      this.enemyNexus = null;
    }
    if (this.allyNexus) {
      this.scene.remove(this.allyNexus.group);
      this.allyNexus = null;
    }
    for (const am of this.allyMinions) this.scene.remove(am.mesh);
    this.allyMinions = [];
    for (const ro of this.runnerObstacles) this.scene.remove(ro.mesh);
    this.runnerObstacles = [];
    for (const fp of this.farmPlots) this.scene.remove(fp.group);
    this.farmPlots = [];
    for (const cn of this.clueNodes) this.scene.remove(cn.group);
    this.clueNodes = [];
    for (const po of this.powerOrbs) this.scene.remove(po.mesh);
    this.powerOrbs = [];
    for (const tu of this.tacticalUnits) this.scene.remove(tu.mesh);
    this.tacticalUnits = [];
    if (this.reactorGroup) {
      this.scene.remove(this.reactorGroup);
      this.reactorGroup = null;
    }
    for (const t of this.turrets) this.scene.remove(t.group);
    this.turrets = [];
    for (const tm of this.terminals) this.scene.remove(tm.group);
    this.terminals = [];
    for (const r of this.relics) this.scene.remove(r.group);
    this.relics = [];
    for (const n of this.npcs) this.scene.remove(n.group);
    this.npcs = [];
    if (this.soccerBall) {
      this.scene.remove(this.soccerBall.mesh);
      this.soccerBall = null;
    }
    for (const b of this.puzzleBoxes) this.scene.remove(b.mesh);
    this.puzzleBoxes = [];
    for (const p of this.puzzlePlates) this.scene.remove(p.mesh);
    this.puzzlePlates = [];
    for (const cb of this.captureBases) this.scene.remove(cb.group);
    this.captureBases = [];
    for (const rn of this.rhythmNotes) this.scene.remove(rn.mesh);
    this.rhythmNotes = [];
    for (const rr of this.rhythmReceptors) this.scene.remove(rr);
    this.rhythmReceptors = [];
    if (this.keyOrb) {
      this.scene.remove(this.keyOrb.group);
      this.keyOrb = null;
    }
    if (this.sealGate) {
      this.scene.remove(this.sealGate);
      this.sealGate = null;
    }
    for (const bp of this.boostPads) this.scene.remove(bp.mesh);
    this.boostPads = [];
    for (const rv of this.raceRivals) this.scene.remove(rv.group);
    this.raceRivals = [];
    for (const c of this.collectibles) this.scene.remove(c.group);
    this.collectibles = [];
    for (const e of this.enemies) this.scene.remove(e.group);
    this.enemies = [];
    for (const b of this.blocks) this.scene.remove(b.mesh);
    this.blocks = [];
    this.blockHash.clear();
    for (const pr of this.projectiles) this.scene.remove(pr.mesh);
    this.projectiles = [];
    for (const cp of this.checkpoints) this.scene.remove(cp.ring);
    this.checkpoints = [];
    for (const pt of this.particlePool) {
      pt.active = false;
      pt.mesh.visible = false;
    }
  }

  public destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    gameAudio.stopMusic();

    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    this.renderer.domElement.removeEventListener("pointerdown", this.handlePointerDown);
    this.renderer.domElement.removeEventListener("contextmenu", this.handleContextMenu);
    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("pointerup", this.handlePointerUp);

    this.disposeDynamicEntities();
    for (const mx of this.mixers) mx.stopAllAction();
    this.mixers = [];
    for (const glb of this.glbObjects) {
      glb.traverse((ch) => {
        if ((ch as THREE.Mesh).isMesh) {
          const m = ch as THREE.Mesh;
          m.geometry?.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mt of mats) mt?.dispose();
        }
      });
      this.scene.remove(glb);
    }
    this.glbObjects = [];
    for (const g of this.sharedGeos) g.dispose();
    for (const m of this.sharedMats) m.dispose();
    for (const t of this.sharedTextures) t.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}

export function buildStandaloneGame3DHtml(
  spec: Game3DSpec,
  customObjects: Scene3DObjectSpec[] = [],
  lifecycleMedia: Record<string, { kind: string; name: string; dataUrl: string }> = {}
): string {
  const safeTitle = (spec.title || "Juego 3D PubliForge")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const biome = GAME3D_BIOMES[spec.biome] || GAME3D_BIOMES.industrial;
  const payload = JSON.stringify({
    spec,
    biome,
    customObjects,
    lifecycleMedia,
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${safeTitle}</title>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;height:100%;background:#090A0D;color:#F2F3F5;font-family:Inter,system-ui,sans-serif;overflow:hidden}
  #hud{position:fixed;top:14px;left:16px;right:16px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;font-size:12px;z-index:5;flex-wrap:wrap;gap:8px}
  .pill{background:#111318;border:1px solid #272B36;border-radius:6px;padding:7px 12px;display:flex;gap:12px;align-items:center;pointer-events:auto}
  .gold{color:#C8A464;font-weight:600}
  .tbtn{background:#171A21;color:#E5E7EB;border:1px solid #2A2F3D;border-radius:4px;padding:4px 9px;font-size:11px;cursor:pointer}
  #touch-pad{position:fixed;bottom:16px;left:16px;right:16px;display:none;justify-content:space-between;align-items:flex-end;pointer-events:none;z-index:12;user-select:none}
  .dpad{display:grid;grid-template-columns:repeat(3,44px);grid-template-rows:repeat(2,44px);gap:6px;pointer-events:auto}
  .acts{display:flex;gap:8px;pointer-events:auto}
  .tk{background:rgba(17,19,24,0.86);border:1px solid #333A4A;color:#F2F3F5;border-radius:6px;font-weight:600;font-size:13px;min-width:44px;height:44px;display:flex;align-items:center;justify-content:center;touch-action:none;cursor:pointer}
  .tk:active{background:#C8A464;color:#090A0D}
  @media (pointer:coarse){#touch-pad.auto{display:flex}}
  .cross{position:fixed;top:50%;left:50%;width:14px;height:14px;transform:translate(-50%,-50%);pointer-events:none}
  .cross:before,.cross:after{content:'';position:absolute;background:rgba(255,255,255,0.85)}
  .cross:before{left:6px;top:0;width:2px;height:14px}
  .cross:after{top:6px;left:0;width:14px;height:2px}
  #banner{position:fixed;inset:0;background:rgba(9,10,13,0.78);display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;z-index:10}
  #banner h2{margin:0;font-size:26px}
  #banner p{margin:0;color:#9CA3AF;font-size:13px}
  #ov{position:fixed;inset:0;background:rgba(9,10,13,0.92);display:none;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;z-index:20}
  .card{max-width:560px;width:100%;background:#101218;border:1px solid #262B36;border-radius:6px;padding:24px}
  .btn{background:#F2F3F5;color:#090A0D;border:0;border-radius:4px;padding:10px 18px;font-weight:600;font-size:12px;cursor:pointer}
  .btn2{background:#171A21;color:#E5E7EB;border:1px solid #2A2F3D;border-radius:4px;padding:10px 14px;font-size:12px;cursor:pointer}
  .media-box img,.media-box video{max-width:100%;max-height:240px;border-radius:4px;border:1px solid #262B36;margin-bottom:10px}
  .credits-wrap{max-height:240px;overflow:hidden;position:relative;width:100%;margin:12px 0}
  .credits-roll{animation:roll 14s linear infinite;line-height:2;font-family:monospace;font-size:12px;color:#A1A1AA}
  @keyframes roll{from{transform:translateY(140px)}to{transform:translateY(-100%)}}
</style>
</head>
<body>
<div id="hud">
  <div class="pill"><strong>${safeTitle}</strong><span id="stat-stage">Fase 1/1</span><span id="stat-hp">HP: 100</span><span id="stat-score" class="gold">Puntos: 0</span><span id="stat-extra"></span></div>
  <div class="pill"><span>WASD Mover · Espacio Saltar · E Acción · Click/F Disparar · R Reiniciar</span><button class="tbtn" id="touch-toggle">Táctil</button></div>
</div>
<div id="touch-pad" class="auto">
  <div class="dpad">
    <div></div><button class="tk" data-k="KeyW">▲</button><div></div>
    <button class="tk" data-k="KeyA">◀</button><button class="tk" data-k="KeyS">▼</button><button class="tk" data-k="KeyD">▶</button>
  </div>
  <div class="acts">
    <button class="tk" style="padding:0 12px" data-k="KeyE">Acción</button>
    <button class="tk" style="padding:0 12px" data-k="Space">Saltar</button>
    <button class="tk" style="padding:0 14px;background:rgba(200,164,100,0.9);color:#090A0D" data-act="shoot">Fuego</button>
  </div>
</div>
${["fps","tps","looter-shooter","roguelike-looter","arena","horror","survival-horror","tanques","mecha","naval","zombis","cartas","francotirador"].includes(spec.mode) ? '<div class="cross"></div>' : ""}
<div id="banner"><h2 id="b-title"></h2><p id="b-sub"></p><button class="btn" id="b-btn">Reiniciar / Continuar</button></div>
<div id="ov"></div>
<script type="importmap">
{
  "imports": {
    "three": "https://unpkg.com/three@0.174.0/build/three.module.js"
  }
}
</script>
<script type="module">
import * as THREE from 'three';
const CFG = ${payload};
const S = CFG.spec, B = CFG.biome;
const LC = S.lifecycle || { startMenu: { enabled: false }, slots: [], creditsLines: [], endingSummary: 'Misión completada', autoPlayCreditsOnWin: true };
const LMEDIA = CFG.lifecycleMedia || {};
const ov = document.getElementById('ov');

let phase = LC.startMenu && LC.startMenu.enabled ? 'menu' : 'playing';
let slotQueue = [], activeSlot = null, endTriggered = false;
let stage = 1, totalStages = Math.max(1, Math.min(5, Number(S.levelCount) || 1));
let state = 'playing';
function esc(s){return String(s||'').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function renderOverlay() {
  if (phase === 'playing') { ov.style.display = 'none'; ov.innerHTML = ''; return; }
  ov.style.display = 'flex';
  if (phase === 'menu') {
    const m = LC.startMenu || {};
    ov.innerHTML = '<div class="card">'
      + '<div style="font-size:11px;font-family:monospace;letter-spacing:.18em;color:' + esc(m.accentColor||'#C8A464') + ';margin-bottom:8px">' + esc(m.subtitle||'EDICIÓN 3D') + '</div>'
      + '<h2 style="margin:0 0 8px;font-size:24px">' + esc(m.headline || S.title) + '</h2>'
      + '<p style="margin:0 0 18px;font-size:13px;color:#A1A1AA">' + esc(m.tagline||'') + '</p>'
      + '<div style="display:flex;gap:10px;justify-content:center">'
      + '<button class="btn" id="start-btn">' + esc(m.ctaLabel || 'INICIAR MISIÓN') + '</button>'
      + '<button class="btn2" id="cred-btn">Créditos</button>'
      + '</div></div>';
    document.getElementById('start-btn').onclick = () => {
      const q = (LC.slots || []).filter(sl => sl.trigger === 'inicio');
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
      else if (state === 'won') { phase = LC.autoPlayCreditsOnWin ? 'credits' : 'playing'; renderOverlay(); }
      else { phase = 'playing'; renderOverlay(); }
    };
  } else if (phase === 'credits') {
    const lines = (LC.creditsLines || []).map(l => '<div>' + esc(l || '·') + '</div>').join('');
    ov.innerHTML = '<div class="card">'
      + '<div style="font-size:11px;font-family:monospace;color:#C8A464">FIN DE MISIÓN</div>'
      + '<p style="font-size:14px;font-weight:600;margin:8px 0">' + esc(LC.endingSummary || 'Completado') + '</p>'
      + '<div class="credits-wrap"><div class="credits-roll">' + lines + '</div></div>'
      + '<button class="btn" id="menu-back">Volver al Menú</button></div>';
    document.getElementById('menu-back').onclick = () => location.reload();
  }
}
renderOverlay();

const renderer = new THREE.WebGLRenderer({ antialias: S.quality === 'high', powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, S.quality === 'high' ? 1.8 : 1.25));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const isHorrorS = S.mode === 'horror' || S.mode === 'survival-horror';
scene.background = new THREE.Color(isHorrorS ? '#040508' : B.skyTop);
scene.fog = new THREE.FogExp2(isHorrorS ? '#05060A' : B.fog, isHorrorS ? Math.max(B.fogDensity, 0.044) : B.fogDensity);
const camera = new THREE.PerspectiveCamera(62, innerWidth/innerHeight, 0.15, 220);
let flashLight = null;
if (isHorrorS) { flashLight = new THREE.PointLight(0xfff1d6, 4.5, 24, 1.4); scene.add(flashLight); }

const skyGeo = new THREE.SphereGeometry(165, 24, 16);
const skyPos = skyGeo.attributes.position, skyCols = new Float32Array(skyPos.count*3);
const sTop = new THREE.Color(B.skyTop), sHor = new THREE.Color(B.skyHorizon || B.fog), sTmp = new THREE.Color();
for (let i=0;i<skyPos.count;i++){
  const st = Math.max(0, Math.min(1, (skyPos.getY(i)+15)/140));
  sTmp.copy(sHor).lerp(sTop, st);
  skyCols[i*3]=sTmp.r; skyCols[i*3+1]=sTmp.g; skyCols[i*3+2]=sTmp.b;
}
skyGeo.setAttribute('color', new THREE.BufferAttribute(skyCols, 3));
scene.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false })));

const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(6.5, 24), new THREE.MeshBasicMaterial({ color: B.sun, transparent: true, opacity: 0.92, fog: false }));
sunDisc.position.set(78, 92, 62); sunDisc.lookAt(0,0,0); scene.add(sunDisc);
scene.add(new THREE.HemisphereLight(B.hemiSky, B.hemiGround, 0.78));
const sun = new THREE.DirectionalLight(B.sun, 2.35);
sun.position.set(28, 42, 22); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -36; sun.shadow.camera.right = 36; sun.shadow.camera.top = 36; sun.shadow.camera.bottom = -36;
sun.shadow.bias = -0.0005; scene.add(sun);

const FLAT_MODES = ['carrera','deportes','lucha','ritmo','puzle','sigilo','metroidvania','roguelike','roguelike-looter','moba','rts','estrategia-4x','couch-coop','arcade','tactico','runner','aventura-grafica','simulacion','shootemup','skate','cocina','minijuegos','cartas','gestion','snake3d','pinball','bowling','drift','boxeo','tenis','tren','caballos','ajedrez3d'];
const VOXEL_MODES = ['fisica','construccion','arena','fps','tps','looter-shooter','supervivencia','exploracion','zombis'];
const NO_COINS_MODES = ['carrera','deportes','ritmo','runner','arcade','tactico','rts','estrategia-4x','simulacion','aventura-grafica','shootemup','moba','roguelike','roguelike-looter','looter-shooter','lucha','golf','cocina','cartas','gestion','pesca','francotirador','snake3d','pinball','bowling','drift','boxeo','tenis','paracaidas','submarino','alpinismo','tren','caballos','ajedrez3d'];

function makeFloorTex(mode) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d'); if (!g) return null;
  if (mode === 'deportes' || mode === 'golf' || mode === 'tenis') {
    g.fillStyle = mode === 'golf' ? '#15803d' : mode === 'tenis' ? '#047857' : '#166534'; g.fillRect(0,0,256,256); g.fillStyle = mode === 'golf' ? '#16a34a' : '#15803d';
    for(let i=0;i<4;i++) g.fillRect(0,i*64,256,32);
  } else if (mode === 'puzle') {
    g.fillStyle = '#e2e8f0'; g.fillRect(0,0,256,256); g.strokeStyle = '#94a3b8'; g.lineWidth = 3;
    for(let i=0;i<=4;i++){ const p=i*64; g.beginPath(); g.moveTo(p,0); g.lineTo(p,256); g.moveTo(0,p); g.lineTo(256,p); g.stroke(); }
  } else if (mode === 'tactico' || mode === 'cocina' || mode === 'ajedrez3d') {
    const a = mode === 'cocina' ? '#f8fafc' : mode === 'ajedrez3d' ? '#f1f5f9' : '#cbd5e1', b = mode === 'cocina' ? '#334155' : mode === 'ajedrez3d' ? '#1e293b' : '#1e293b';
    for(let r=0;r<4;r++) for(let col=0;col<4;col++){ g.fillStyle=(r+col)%2===0?a:b; g.fillRect(col*64,r*64,64,64); }
  } else if (mode === 'arcade' || mode === 'ritmo' || mode === 'runner' || mode === 'shootemup' || mode === 'minijuegos' || mode === 'snake3d' || mode === 'pinball') {
    g.fillStyle = mode === 'shootemup' || mode === 'pinball' ? '#020617' : mode === 'minijuegos' ? '#1e1b4b' : '#090d1a'; g.fillRect(0,0,256,256);
    g.strokeStyle = mode === 'runner' ? '#f43f5e' : mode === 'minijuegos' ? '#ec4899' : mode === 'snake3d' ? '#10b981' : '#2563eb'; g.lineWidth = 3;
    for(let i=0;i<=4;i++){ g.beginPath(); g.moveTo(i*64,0); g.lineTo(i*64,256); g.moveTo(0,i*64); g.lineTo(256,i*64); g.stroke(); }
  } else if (mode === 'bowling' || mode === 'caballos' || mode === 'tren') {
    g.fillStyle = mode === 'bowling' ? '#d97706' : mode === 'caballos' ? '#854d0e' : '#334155'; g.fillRect(0,0,256,256);
    g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 3;
    for(let i=0;i<8;i++) g.strokeRect(0,i*32,256,32);
  } else if (mode === 'drift' || mode === 'boxeo' || mode === 'submarino' || mode === 'alpinismo' || mode === 'paracaidas') {
    g.fillStyle = mode === 'submarino' ? '#0f172a' : mode === 'alpinismo' ? '#475569' : mode === 'boxeo' ? '#1d4ed8' : '#1e293b'; g.fillRect(0,0,256,256);
    g.strokeStyle = mode === 'drift' ? '#ec4899' : 'rgba(255,255,255,0.1)'; g.lineWidth = 3; g.strokeRect(4,4,248,248);
  } else if (mode === 'roguelike' || mode === 'roguelike-looter' || mode === 'metroidvania' || mode === 'hack-slash' || mode === 'cartas' || mode === 'mmorpg') {
    g.fillStyle = mode === 'hack-slash' ? '#3b2f26' : mode === 'cartas' ? '#2e1065' : mode === 'mmorpg' ? '#1e3a2f' : '#27272a'; g.fillRect(0,0,256,256);
    g.strokeStyle = mode === 'cartas' || mode === 'roguelike-looter' ? '#7c3aed' : '#18181b'; g.lineWidth = 4;
    for(let r=0;r<4;r++) for(let col=0;col<4;col++) g.strokeRect(col*64,r*64,64,64);
  } else if (mode === 'moba' || mode === 'rts' || mode === 'estrategia-4x' || mode === 'simulacion' || mode === 'gestion') {
    g.fillStyle = mode === 'simulacion' ? '#3f6212' : mode === 'gestion' || mode === 'rts' ? '#475569' : '#1e3a2f'; g.fillRect(0,0,256,256);
    g.fillStyle = 'rgba(255,255,255,0.06)';
    for(let i=0;i<240;i++) g.fillRect((i*37)%256,(i*73)%256,4,4);
  } else if (mode === 'aventura-grafica' || mode === 'pesca') {
    g.fillStyle = mode === 'pesca' ? '#5c3a21' : '#451a03'; g.fillRect(0,0,256,256); g.strokeStyle = '#78350f'; g.lineWidth = 3;
    for(let i=0;i<8;i++){ g.strokeRect(0,i*32,256,32); }
  } else if (mode === 'skate') {
    g.fillStyle = '#475569'; g.fillRect(0,0,256,256); g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.strokeRect(4,4,248,248);
  } else if (mode === 'zombis' || mode === 'tanques' || mode === 'mecha') {
    g.fillStyle = mode === 'zombis' ? '#1c1917' : '#292524'; g.fillRect(0,0,256,256);
    g.strokeStyle = mode === 'mecha' ? '#0284c7' : '#44403c'; g.lineWidth = 3; g.strokeRect(6,6,244,244);
  } else {
    g.fillStyle = '#334155'; g.fillRect(0,0,256,256); g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 2;
    g.strokeRect(2,2,252,252);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function hash2(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + (S.seed + stage * 37) * 1442695;
  n = (n ^ (n >>> 13)) | 0; n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx*fx*(3-2*fx), v = fy*fy*(3-2*fy);
  const a = hash2(ix, iy), b = hash2(ix+1, iy), c = hash2(ix, iy+1), d = hash2(ix+1, iy+1);
  return a + (b-a)*u + (c-a)*v + (a-b-c+d)*u*v;
}
function fbm(x, y) {
  let v=0, a=0.5, f=1, n=0;
  for(let i=0;i<4;i++){ v+=a*noise2(x*f,y*f); n+=a; a*=0.5; f*=2; }
  return v/n;
}
function terrainY(x, z) {
  if (S.mode === 'naval' || S.mode === 'pesca') return -2.4;
  if (S.mode === 'francotirador') return (Math.abs(x) < 5 && Math.abs(z - 20) < 5) ? 6.5 : 0;
  if (FLAT_MODES.includes(S.mode)) return 0;
  const hs = S.mode === 'fisica' ? 1.2 : S.heightScale;
  let y = (fbm(x*0.036, z*0.036) - 0.35) * hs;
  if (Math.hypot(x, z - 20) < 7) y *= 0.2;
  return y;
}

const span = Math.max(110, (S.worldSize || 90) * 1.4), res = 56;
const tGeo = new THREE.PlaneGeometry(span, span, res, res);
tGeo.rotateX(-Math.PI/2);
const pos = tGeo.attributes.position, col = new Float32Array(pos.count*3);
const c1 = new THREE.Color(B.groundLow), c2 = new THREE.Color(B.groundHigh), tmp = new THREE.Color();
const isFlat = FLAT_MODES.includes(S.mode);
for (let i=0; i<pos.count; i++) {
  const y = terrainY(pos.getX(i), pos.getZ(i));
  pos.setY(i, y);
  if (isFlat) { col[i*3]=1; col[i*3+1]=1; col[i*3+2]=1; }
  else { tmp.copy(c1).lerp(c2, Math.max(0, Math.min(1, (y+1.5)/6))); col[i*3]=tmp.r; col[i*3+1]=tmp.g; col[i*3+2]=tmp.b; }
}
tGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
tGeo.computeVertexNormals();
const floorTex = makeFloorTex(S.mode);
const terr = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ vertexColors: true, map: floorTex, roughness: isFlat ? 0.72 : 0.88 }));
terr.receiveShadow = true;
scene.add(terr);

let waterMesh = null;
const isWaterMode = S.mode === 'naval' || S.mode === 'pesca';
if ((!isFlat && (S.waterEnabled || S.biome === 'volcan')) || isWaterMode) {
  const isLava = S.biome === 'volcan' && !isWaterMode;
  const wGeo = new THREE.PlaneGeometry(span, span, 1, 1); wGeo.rotateX(-Math.PI/2);
  waterMesh = new THREE.Mesh(wGeo, new THREE.MeshStandardMaterial({
    color: isWaterMode ? 0x0284c7 : B.water, emissive: isLava ? 0xb8330d : 0x000000, emissiveIntensity: isLava ? 0.6 : 0,
    roughness: isLava ? 0.65 : 0.16, transparent: !isLava, opacity: isLava ? 1 : 0.8
  }));
  waterMesh.position.y = isWaterMode ? 0 : (S.terrainType === 'island' ? 0.05 : -0.75);
  scene.add(waterMesh);
}

const hero = new THREE.Group();
const bodyM = new THREE.MeshStandardMaterial({ color: 0x202634, metalness: 0.6, roughness: 0.3 });
const accM = new THREE.MeshStandardMaterial({ color: 0xc8a464, metalness: 0.85, roughness: 0.2 });
const visorM = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.75, roughness: 0.18 });
const torso = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.88, 0.42), bodyM); torso.position.y = 1.04; torso.castShadow = true;
const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), accM); head.position.y = 1.76; head.castShadow = true;
const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), visorM); visor.position.set(0, 1.78, -0.22);
hero.add(torso, head, visor);
if (S.mode === 'skate') {
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 2.2), new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0x9d174d }));
  board.position.y = 0.14; hero.add(board);
}
if (S.mode === 'mecha') {
  torso.scale.set(2.2, 2.2, 2.0); torso.position.y = 2.2;
  head.scale.set(1.8, 1.8, 1.8); head.position.y = 3.5; visor.position.set(0, 3.5, -0.45);
}
hero.visible = !['fps','horror','carrera','drift','shootemup','tanques','naval','francotirador','snake3d','pinball','bowling','submarino','tren','ajedrez3d'].includes(S.mode);
scene.add(hero);

const shipGroup = new THREE.Group();
const sBody = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 6), bodyM); sBody.rotation.x = -Math.PI/2;
const sWing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.0), accM); sWing.position.z = 0.3;
shipGroup.add(sBody, sWing); shipGroup.visible = S.mode === 'shootemup'; scene.add(shipGroup);

const carGroup = new THREE.Group();
if (S.mode === 'tanques') {
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 3.6), new THREE.MeshStandardMaterial({ color: 0x365314, metalness: 0.5 }));
  hull.position.y = 0.55;
  const turr = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 1.8), new THREE.MeshStandardMaterial({ color: 0x4d7c0f }));
  turr.position.y = 1.25;
  const barl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.6, 8), bodyM);
  barl.rotation.x = Math.PI/2; barl.position.set(0, 1.25, -1.6);
  carGroup.add(hull, turr, barl);
} else if (S.mode === 'naval' || S.mode === 'submarino') {
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 4.8), new THREE.MeshStandardMaterial({ color: S.mode === 'submarino' ? 0xfacc15 : 0x7c2d12 }));
  hull.position.y = 0.45;
  carGroup.add(hull);
} else if (S.mode === 'tren') {
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 5.2), new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.6 }));
  hull.position.y = 1.0;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 1.6), accM); cab.position.set(0, 2.0, 1.4);
  carGroup.add(hull, cab);
} else {
  const carBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.55, 3.2), new THREE.MeshStandardMaterial({ color: S.mode === 'drift' ? 0xec4899 : 0x2563eb, metalness: 0.7, roughness: 0.25 }));
  carBody.position.y = 0.55;
  const carCab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 1.4), visorM); carCab.position.set(0, 0.98, 0.1);
  carGroup.add(carBody, carCab);
}
carGroup.visible = S.mode === 'carrera' || S.mode === 'drift' || S.mode === 'tanques' || S.mode === 'naval' || S.mode === 'submarino' || S.mode === 'tren';
scene.add(carGroup);

// Dynamic world state
let dynMeshes = [];
const addDyn = (m) => { scene.add(m); dynMeshes.push(m); return m; };
const clearDyn = () => { for (const m of dynMeshes) scene.remove(m); dynMeshes = []; };

let blocks = [], enemies = [], coins = [], parkourPlats = [], checkpoints = [], boostPads = [], raceRivals = [];
let terms = [], relics = [], npcs = [], puzzleBoxes = [], puzzlePlates = [], captureBases = [], turrets = [], rhythmNotes = [], rhythmReceptors = [];
let shrines = [], chests = [], runnerObs = [], farmPlots = [], clueNodes = [], powerOrbs = [], batteryCrates = [];
let skateCoins = [], golfBall = null, golfHole = null, kitchenStations = [], partyRings = [], sweeperBeams = [], allySummons = [], enemyLeader = null, cityPlots = [], fishNodes = [];
let goal = null, soccerBall = null, keyOrb = null, sealGate = null, enemyNexus = null, stormCyl = null, p2Hero = null;
let reactorHp = 250, score = 0, lap = 1, totalLaps = 3, checkpointIdx = 0;
let goalScorePlayer = 0, goalScoreAi = 0, rhythmCombo = 0, rhythmHits = 0, rhythmTarget = 18, rhythmTimer = 0, hasKey = false, xp = 0, rpgLevel = 1, blocksInv = 14;
let runnerLane = 1, runnerDist = 0, runnerTarget = 280, runnerCd = 0.5, stormRadius = 36, plotsDone = 0, cluesDone = 0, orbTimer = 0;
let ordersDone = 0, golfStrokes = 0, buildingsBuilt = 0, cityGold = 120, fishCaught = 0, cardMana = 5, trickCombo = 0, partyRingsDone = 0, sniperScoped = false;
let driftScore = 0, snakeSegs = [], pinballScore = 0, pinsDown = 0, climbMeters = 0, trainSpeed = 0, trainTrack = 0, hurdlesCleared = 0, chessCaptures = 0;
let weaponTier = 1, lootCollected = 0, rtsEnergy = 80, lanternBattery = 100;
let hintText = '';

const P = { x:0, y:1, z:20, vy:0, yaw:0, pitch:-0.1, hp:100, onGround:false, carSpeed:0 };
const P2 = { x:4, y:1, z:20, hp:100, cd:0, yaw:0 };

function buildStage() {
  clearDyn();
  blocks = []; enemies = []; coins = []; parkourPlats = []; checkpoints = []; boostPads = []; raceRivals = [];
  terms = []; relics = []; npcs = []; puzzleBoxes = []; puzzlePlates = []; captureBases = []; turrets = []; rhythmNotes = []; rhythmReceptors = [];
  shrines = []; chests = []; runnerObs = []; farmPlots = []; clueNodes = []; powerOrbs = []; batteryCrates = [];
  skateCoins = []; golfBall = null; golfHole = null; kitchenStations = []; partyRings = []; sweeperBeams = []; allySummons = []; enemyLeader = null; cityPlots = []; fishNodes = [];
  goal = null; soccerBall = null; keyOrb = null; sealGate = null; enemyNexus = null; stormCyl = null; p2Hero = null;
  reactorHp = 250; lap = 1; checkpointIdx = 0; goalScorePlayer = 0; goalScoreAi = 0;
  rhythmCombo = 0; rhythmHits = 0; rhythmTarget = 16 + stage * 4; rhythmTimer = 0; hasKey = false; blocksInv = 14;
  runnerLane = 1; runnerDist = 0; runnerTarget = 260 + stage * 80; runnerCd = 0.5; stormRadius = 36; plotsDone = 0; cluesDone = 0; orbTimer = 0;
  ordersDone = 0; golfStrokes = 0; buildingsBuilt = 0; cityGold = 120; fishCaught = 0; cardMana = 5; trickCombo = 0; partyRingsDone = 0; sniperScoped = false;
  driftScore = 0; pinballScore = 0; pinsDown = 0; climbMeters = 0; trainSpeed = 0; trainTrack = 0; hurdlesCleared = 0; chessCaptures = 0;
  weaponTier = 1; lootCollected = 0; rtsEnergy = 80; lanternBattery = 100;
  camera.fov = 62; camera.updateProjectionMatrix();
  hintText = S.mode === 'carrera' ? ('Pista: ' + (S.trackShape || 'technical-gp')) : S.mode === 'francotirador' ? 'Pulsa Z para mira telescópica' : S.mode === 'cartas' ? 'Pulsa 1/2/3 invocar cartas' : S.mode === 'couch-coop' ? 'J1: WASD+F · J2: Flechas+Enter' : (S.mode === 'rts' || S.mode === 'estrategia-4x') ? 'Pulsa [E] desplegar unidad/torreta' : '';

  P.hp = 100; P.vy = 0; P.yaw = 0; P.carSpeed = 0;
  P.x = 0; P.z = S.mode === 'carrera' && (S.trackShape === 'straight-drag') ? 40 : S.mode === 'deportes' ? 10 : S.mode === 'ritmo' || S.mode === 'pesca' ? 0 : S.mode === 'golf' ? 16 : (S.mode === 'runner' || S.mode === 'shootemup' || S.mode === 'arcade') ? 14 : 20;
  P.y = (S.mode === 'naval' ? 0.1 : S.mode === 'pesca' ? 0.6 : terrainY(P.x, P.z)) + (S.mode === 'vuelo' ? 9 : S.mode === 'shootemup' ? 2.2 : (S.mode === 'fps' || S.mode === 'horror' || S.mode === 'francotirador') ? 1.72 : 0.5);

  const bGeo = new THREE.BoxGeometry(1, 1, 1);
  const bMat = new THREE.MeshStandardMaterial({ color: 0x6b7485, roughness: 0.85 });
  const expMat = new THREE.MeshStandardMaterial({ color: 0xd1522b, emissive: 0x5c1a05 });

  if (S.mode === 'construccion') {
    for (let x=-3; x<=3; x+=2) for (let z=-4; z<=2; z+=2) {
      const y0 = terrainY(x,z);
      const m = addDyn(new THREE.Mesh(bGeo, bMat)); m.position.set(x, y0+0.5, z);
      blocks.push({ m, x, y:y0+0.5, z, hp:55, alive:true });
    }
    [[-6,8,-14],[0,10,-16],[6,9,-14]].forEach(([bx,by,bz]) => {
      const m = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.85), new THREE.MeshStandardMaterial({ color:0x38bdf8, emissive:0x0284c7 })));
      m.position.set(bx, by, bz); relics.push({ m, x:bx, y:by, z:bz, ok:false });
    });
  } else if (VOXEL_MODES.includes(S.mode)) {
    for (let s=0; s<Math.min(6, S.structureCount || 3); s++) {
      const cx = S.mode === 'fisica' ? (s - 1.5)*7 : Math.cos(s*1.3)*16;
      const cz = S.mode === 'fisica' ? -14 : Math.sin(s*1.3)*16;
      const by0 = terrainY(cx, cz);
      for (let y=0; y<3; y++) for (let bx=-1; bx<=1; bx++) for (let bz=-1; bz<=1; bz++) {
        if (Math.abs(bx)<1 && Math.abs(bz)<1 && y!==1) continue;
        const exp = y===1 && bx===0 && bz===0;
        const m = addDyn(new THREE.Mesh(bGeo, exp ? expMat : bMat));
        m.position.set(cx+bx, by0+0.5+y, cz+bz); m.castShadow = true;
        blocks.push({ m, x:cx+bx, y:by0+0.5+y, z:cz+bz, hp:exp?20:55, alive:true });
      }
    }
  }

  // Bespoke 3D architectural set pieces for distinct genre look
  if (S.mode === 'lucha') {
    const mat = addDyn(new THREE.Mesh(new THREE.BoxGeometry(20, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0x334155 })));
    mat.position.y = 0.25;
    [-10, 10].forEach(x => [-10, 10].forEach(z => { const p = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,2.8,8), new THREE.MeshStandardMaterial({ color: 0xdc2626 }))); p.position.set(x, 1.4, z); }));
  }
  if (S.mode === 'arcade') {
    const wallM = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x1e3a8a, emissiveIntensity: 0.65 });
    [[-12,-12,8,1.5],[12,-12,8,1.5],[-12,8,8,1.5],[12,8,8,1.5],[0,-2,10,1.5],[0,6,8,1.5]].forEach(([x,z,w,d]) => {
      const m = addDyn(new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d), wallM)); m.position.set(x, 1.1, z);
    });
    [[-16,-16],[16,-16],[-16,16],[16,16]].forEach(([ox,oz]) => {
      const m = addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.6), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4 })));
      m.position.set(ox, 0.9, oz); powerOrbs.push({ m, x: ox, z: oz, taken: false });
    });
  }
  if (S.mode === 'roguelike') {
    [[-14,12],[14,-4],[-14,-18]].forEach(([sx,sz]) => {
      const m = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.65), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 })));
      m.position.set(sx, 1.3, sz); shrines.push({ m, x:sx, z:sz, used:false });
    });
  }
  if (S.mode === 'battle-royale') {
    stormCyl = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(36, 36, 16, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.25, side: THREE.DoubleSide })));
    stormCyl.position.y = 8;
    [[-16,-12],[16,-12],[-16,10],[16,10]].forEach(([cx,cz]) => {
      const h = addDyn(new THREE.Mesh(new THREE.BoxGeometry(6, 3.6, 6), new THREE.MeshStandardMaterial({ color: 0x475569 }))); h.position.set(cx, terrainY(cx,cz)+1.8, cz);
      const ch = addDyn(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 1.0), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309 })));
      ch.position.set(cx+4, terrainY(cx+4,cz)+0.5, cz); chests.push({ m: ch, x: cx+4, z: cz, ok: false });
    });
  }
  if (S.mode === 'moba') {
    const an = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(1.4), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }))); an.position.set(0, 2.2, 23);
    const en = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(1.5), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c }))); en.position.set(0, 2.2, -23);
    enemyNexus = { m: en, x: 0, z: -23, hp: 360 + stage * 60 };
  }
  if (S.mode === 'simulacion') {
    [[-7,-2],[7,-2],[-7,5],[7,5],[-7,12],[7,12]].forEach(([fx,fz]) => {
      const bed = addDyn(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 3.6), new THREE.MeshStandardMaterial({ color: 0x5c3a21 }))); bed.position.set(fx, 0.12, fz);
      const crop = addDyn(new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0x22c55e }))); crop.position.set(fx, 0.7, fz); crop.visible = false;
      farmPlots.push({ crop, x: fx, z: fz, stage: 0 });
    });
  }
  if (S.mode === 'aventura-grafica') {
    [[-12,10],[12,8],[-12,-4],[12,-6],[0,-14]].forEach(([cx,cz], idx) => {
      const m = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.55), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04 })));
      m.position.set(cx, 1.7, cz); clueNodes.push({ m, x: cx, z: cz, ok: false, txt: 'Pista ' + (idx+1) + '/5 hallada' });
    });
  }
  if (S.mode === 'skate') {
    for (let i=0; i<4; i++) {
      const rx = (i - 1.5)*9, rp = addDyn(new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.8, 9), new THREE.MeshStandardMaterial({ color: 0xec4899 })));
      rp.position.set(rx, 0.7, -4); rp.rotation.x = -0.22;
      const cm = addDyn(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.16, 8, 18), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 })));
      cm.position.set(rx, 2.8, -4); skateCoins.push({ m: cm, x: rx, z: -4, ok: false });
    }
  }
  if (S.mode === 'golf') {
    const gm = addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc })));
    gm.position.set(0, 0.45, 14); golfBall = { m: gm, x: 0, z: 14, vx: 0, vz: 0 };
    const hm = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0x090a0d })));
    hm.position.set((stage%2===0?-5:5), 0.1, -18);
    const fl = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.5, 8), new THREE.MeshStandardMaterial({ color: 0xef4444 })));
    fl.position.set(hm.position.x, 2.25, hm.position.z);
    golfHole = { x: hm.position.x, z: hm.position.z };
  }
  if (S.mode === 'cocina') {
    const colsK = [0x94a3b8, 0xef4444, 0x22c55e];
    [-10, 0, 10].forEach((kx, ki) => {
      const m = addDyn(new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.3, 2.5), new THREE.MeshStandardMaterial({ color: colsK[ki] })));
      m.position.set(kx, 0.65, -8);
      kitchenStations.push({ m, x: kx, z: -8, step: ki, active: ki === 0 });
    });
  }
  if (S.mode === 'minijuegos') {
    const plat = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 0.5, 28), new THREE.MeshStandardMaterial({ color: 0x312e81 })));
    plat.position.y = 0.25;
    for (let s=0; s<2; s++) {
      const beam = addDyn(new THREE.Mesh(new THREE.BoxGeometry(28, 0.65, 0.8), new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d })));
      beam.position.y = 1.1; sweeperBeams.push(beam);
    }
    for (let i=0; i<10; i++) {
      const a = (i/10)*Math.PI*2, rx = Math.cos(a)*11, rz = Math.sin(a)*11;
      const m = addDyn(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.18, 8, 18), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04 })));
      m.position.set(rx, 1.3, rz); partyRings.push({ m, x: rx, z: rz, ok: false });
    }
  }
  if (S.mode === 'cartas') {
    const lm = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(1.7), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c })));
    lm.position.set(0, 2.6, -20); enemyLeader = { m: lm, x: 0, z: -20, hp: 320 + stage * 80 };
  }
  if (S.mode === 'gestion') {
    [[-12,-6],[12,-6],[-12,6],[12,6]].forEach(([px,pz]) => {
      const bm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.4, 4.5), new THREE.MeshStandardMaterial({ color: 0x64748b })));
      bm.position.set(px, 0.2, pz);
      const tw = addDyn(new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 3.2), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 })));
      tw.position.set(px, 2.3, pz); tw.visible = false;
      cityPlots.push({ tw, x: px, z: pz, built: false });
    });
  }
  if (S.mode === 'francotirador') {
    const tower = addDyn(new THREE.Mesh(new THREE.BoxGeometry(9, 6.5, 9), new THREE.MeshStandardMaterial({ color: 0x334155 })));
    tower.position.set(0, 3.25, 20);
  }
  if (S.mode === 'pesca') {
    const pier = addDyn(new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.6, 22), new THREE.MeshStandardMaterial({ color: 0x78350f })));
    pier.position.set(0, 0.3, 6);
    for (let i=0; i<6; i++) {
      const fx = (i-2.5)*5.5, fz = -8 - (i%3)*5;
      const fm = addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 })));
      fm.position.set(fx, 0.15, fz); fishNodes.push({ m: fm, x: fx, z: fz, caught: false });
    }
  }

  if (S.mode === 'carrera') {
    const tShape = S.trackShape || 'technical-gp';
    totalLaps = tShape === 'straight-drag' ? 1 : 3;
    const pts = [];
    if (tShape === 'straight-drag') { for (let i=0; i<8; i++) pts.push([0, 34 - i * 10]); P.x = 0; P.z = 42; }
    else if (tShape === 'technical-gp') { [[0,28],[0,8],[16,4],[22,-10],[10,-24],[-14,-24],[-22,-8],[-14,16]].forEach(p=>pts.push(p)); P.x = 0; P.z = 28; }
    else if (tShape === 'figure-eight') { for (let i=0;i<8;i++){ const t=(i/8)*Math.PI*2; pts.push([Math.sin(t)*26, Math.sin(t*2)*16]); } }
    else { const r = tShape === 'rally-offroad' ? 28 : 24; for (let i=0;i<8;i++){ const a=(i/8)*Math.PI*2; pts.push([Math.cos(a)*r, Math.sin(a)*(r*0.72)]); } }
    const roadMat = new THREE.MeshStandardMaterial({ color: tShape === 'rally-offroad' ? 0x78553a : 0x1e2430, roughness: 0.9 });
    for (let i=0; i<pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i+1)%pts.length];
      if (tShape === 'straight-drag' && i === pts.length - 1) continue;
      const seg = addDyn(new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.14, Math.hypot(bx-ax, bz-az) + 2), roadMat));
      seg.position.set((ax+bx)/2, 0.07, (az+bz)/2); seg.rotation.y = Math.atan2(bx-ax, bz-az);
    }
    pts.forEach(([px,pz], idx) => {
      const m = addDyn(new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.24, 10, 28), new THREE.MeshStandardMaterial({ color: idx===0?0xfacc15:0x38bdf8, emissive: idx===0?0xca8a04:0x0284c7 })));
      m.position.set(px, 2.4, pz); checkpoints.push({ m, x:px, z:pz });
      if (idx % 2 === 1) { const bm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 4.4), new THREE.MeshStandardMaterial({ color:0x38bdf8, emissive:0x0284c7 }))); bm.position.set(px, 0.16, pz); boostPads.push({ x:px, z:pz }); }
    });
    for (let r=0; r<2; r++) {
      const rm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 3.0), new THREE.MeshStandardMaterial({ color: r===0?0xef4444:0xfacc15 })));
      rm.position.set((r===0?-3:3), 0.4, P.z - 4); raceRivals.push({ m: rm, x: rm.position.x, z: rm.position.z, cp: 0, spd: 20 + r*3 + stage*2 });
    }
  }

  if (S.mode === 'deportes') {
    const pitch = addDyn(new THREE.Mesh(new THREE.BoxGeometry(34, 0.12, 48), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9 }))); pitch.position.y = 0.05;
    [-23, 23].forEach((gz, gi) => { const gm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, 1.5), new THREE.MeshStandardMaterial({ color: gi===0?0x38bdf8:0xef4444, wireframe: true }))); gm.position.set(0, 1.6, gz); });
    const bm = addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.65, 18, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x334155 }))); bm.position.set(0, 0.7, 0);
    soccerBall = { m: bm, x: 0, z: 0, vx: 0, vz: 0 };
  }
  if (S.mode === 'puzle') {
    [[-6,0],[0,-10],[6,0]].forEach(([px,pz]) => { const pm = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e }))); pm.position.set(px, 0.1, pz); puzzlePlates.push({ m: pm, x: px, z: pz, active: false }); });
    [[-6,9],[0,5],[6,9]].forEach(([bx,bz]) => { const bm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }))); bm.position.set(bx, 0.85, bz); puzzleBoxes.push({ m: bm, x: bx, z: bz }); });
  }
  if (S.mode === 'estrategia') {
    [[-14,-6],[0,-18],[14,-6]].forEach(([cx,cz]) => { const m = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.35, 20), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d }))); m.position.set(cx, 0.2, cz); captureBases.push({ m, x: cx, z: cz, captured: false, prog: 0 }); });
  }
  if (S.mode === 'ritmo') {
    [-6, -2, 2, 6].forEach((lx) => {
      const lm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 34), new THREE.MeshStandardMaterial({ color: 0x1e293b }))); lm.position.set(lx, 0.08, -2);
      const rm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 1.4), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }))); rm.position.set(lx, 0.25, 12); rhythmReceptors.push(rm);
    });
  }
  if (S.mode === 'metroidvania') {
    const km = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.7), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04 }))); km.position.set(16, 1.4, 4); keyOrb = { m: km, x: 16, z: 4, ok: false };
    sealGate = addDyn(new THREE.Mesh(new THREE.BoxGeometry(7, 4.5, 0.8), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, transparent: true, opacity: 0.78 }))); sealGate.position.set(0, 2.2, -14);
  }
  if (S.mode === 'rpg' || S.mode === 'mmorpg') {
    const count = Math.max(1, Math.min(5, Number(S.npcCount) || 2));
    const lines = ['Misión: limpia los hostiles del sector.', 'Sabio: derrota guardianes para subir nivel y XP.', 'Guía: cruza el portal dorado cuando estés listo.'];
    for (let i=0; i<count; i++) { const nx = -6 + i * 5, nz = 12 - i * 4; const nm = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.8, 10), new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d }))); nm.position.set(nx, terrainY(nx, nz)+0.9, nz); npcs.push({ m: nm, x: nx, z: nz, msg: lines[i % lines.length] }); }
  }
  if (S.mode === 'looter-shooter' || S.mode === 'roguelike-looter') {
    const rCols = [0x38bdf8, 0xa855f7, 0xfacc15];
    [[-12,-6],[12,-6],[0,-16]].forEach(([cx,cz], ci) => {
      const ch = addDyn(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.1), new THREE.MeshStandardMaterial({ color: rCols[ci%3], emissive: rCols[ci%3] })));
      ch.position.set(cx, terrainY(cx,cz)+0.55, cz); chests.push({ m: ch, x: cx, z: cz, ok: false });
    });
    if (S.mode === 'roguelike-looter') {
      [[-14,10],[14,10]].forEach(([sx,sz]) => { const m = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.65), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }))); m.position.set(sx, 1.3, sz); shrines.push({ m, x:sx, z:sz, used:false }); });
    }
  }
  if (S.mode === 'survival-horror') {
    [[-12,-8],[12,6],[0,-16]].forEach(([bx,bz]) => {
      const bm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2 })));
      bm.position.set(bx, terrainY(bx,bz)+0.6, bz); batteryCrates.push({ m: bm, x: bx, z: bz, ok: false });
    });
  }
  if (S.mode === 'mmorpg') {
    [[-6,14],[6,14]].forEach(([ax,az]) => {
      const am = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.5,1.7,8), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 })));
      am.position.set(ax, terrainY(ax,az)+0.9, az); allySummons.push({ m: am, x: ax, z: az, hp: 140 });
    });
  }
  if (S.mode === 'couch-coop') {
    P2.x = 4; P2.z = 20; P2.hp = 100; P2.yaw = 0;
    p2Hero = addDyn(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.7), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 })));
    p2Hero.position.set(P2.x, 0.85, P2.z);
  }
  if (S.mode === 'estrategia' || S.mode === 'rts' || S.mode === 'estrategia-4x') {
    [[-14,-6],[0,-18],[14,-6]].forEach(([cx,cz]) => { const m = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.35, 20), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d }))); m.position.set(cx, 0.2, cz); captureBases.push({ m, x: cx, z: cz, captured: false, prog: 0 }); });
  }
  if (S.mode === 'vuelo') {
    for (let i=0; i<8; i++) { const a = (i/8)*Math.PI*2, rx = Math.cos(a)*20, rz = Math.sin(a)*20, ry = 8 + (i%3)*3; const rm = addDyn(new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.25, 10, 26), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }))); rm.position.set(rx, ry, rz); relics.push({ m: rm, x: rx, y: ry, z: rz, ok: false }); }
  }

  if (S.mode === 'snake3d') {
    for (let i=0;i<10;i++) {
      const m = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.75), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48 })));
      const fx = Math.cos(i*1.7)*14, fz = Math.sin(i*2.1)*14;
      m.position.set(fx, 0.9, fz); coins.push({ m, x: fx, y: 0.9, z: fz, alive: true });
    }
    const h = addDyn(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669 })));
    h.position.set(0, 0.7, 14); skateCoins.push({ m: h, x: 0, z: 14, ok: false });
  }
  if (S.mode === 'pinball') {
    [[-4,-10],[4,-10],[0,-15]].forEach(([bx,bz]) => { const bm = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,1.2,16), new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d }))); bm.position.set(bx, 0.65, bz); });
    const pb = addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc }))); pb.position.set(0, 0.75, 12); soccerBall = { m: pb, x: 0, z: 12, vx: 6, vz: -22 };
  }
  if (S.mode === 'bowling') {
    for (let r=0; r<4; r++) for (let c=0; c<=r; c++) {
      const px = (c - r*0.5)*1.4, pz = -13 - r*1.4;
      const pm = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 1.3, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc })));
      pm.position.set(px, 0.65, pz); skateCoins.push({ m: pm, x: px, z: pz, ok: false });
    }
    const bm = addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 12), new THREE.MeshStandardMaterial({ color: 0x2563eb })));
    bm.position.set(0, 0.7, 14); soccerBall = { m: bm, x: 0, z: 14, vx: 0, vz: 0 };
  }
  if (S.mode === 'drift') {
    [[0,18],[18,10],[18,-10],[0,-18],[-18,-10],[-18,10]].forEach(([cx,cz], i) => {
      const m = addDyn(new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.22, 10, 26), new THREE.MeshStandardMaterial({ color: i===0?0xfacc15:0xec4899, emissive: 0x9d174d })));
      m.position.set(cx, 2.2, cz); checkpoints.push({ m, x: cx, z: cz });
    });
  }
  if (S.mode === 'tenis') {
    const net = addDyn(new THREE.Mesh(new THREE.BoxGeometry(20, 1.1, 0.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc, wireframe: true }))); net.position.set(0, 0.55, 0);
    const bm = addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), new THREE.MeshStandardMaterial({ color: 0xd9f99d, emissive: 0x84cc16 }))); bm.position.set(0, 1.4, 2);
    soccerBall = { m: bm, x: 0, z: 2, vx: 3, vz: 12 };
  }
  if (S.mode === 'paracaidas') {
    P.y = 42;
    const pad = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 0.25, 24), new THREE.MeshStandardMaterial({ color: 0xef4444 }))); pad.position.set(0, 0.15, 0);
    for (let i=0;i<6;i++) { const m = addDyn(new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.28, 8, 22), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }))); m.rotation.x=Math.PI/2; m.position.set(Math.sin(i)*6, 36-i*5, Math.cos(i)*6); partyRings.push({ m, x: m.position.x, z: m.position.z, ok: false }); }
  }
  if (S.mode === 'submarino') {
    P.y = 10;
    for (let i=0;i<5;i++) { const a=(i/5)*Math.PI*2; const m = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.85), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04 }))); m.position.set(Math.cos(a)*15, 6, Math.sin(a)*15); relics.push({ m, x: m.position.x, y: 6, z: m.position.z, ok: false }); }
  }
  if (S.mode === 'alpinismo') {
    const cliff = addDyn(new THREE.Mesh(new THREE.BoxGeometry(22, 26, 8), new THREE.MeshStandardMaterial({ color: 0x475569 }))); cliff.position.set(0, 13, -10);
    goal = addDyn(new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.22, 10, 26), accM)); goal.position.set(0, 25, -8);
  }
  if (S.mode === 'tren' || S.mode === 'caballos') {
    for (let i=0;i<6;i++) { const a=(i/6)*Math.PI*2, hx=Math.cos(a)*19, hz=Math.sin(a)*19; const m = addDyn(new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 0.5), new THREE.MeshStandardMaterial({ color: S.mode==='tren'?0x22c55e:0xef4444 }))); m.position.set(hx, 0.8, hz); m.rotation.y = -a; partyRings.push({ m, x: hx, z: hz, ok: false }); }
  }
  if (S.mode === 'ajedrez3d') {
    for (let c=1; c<=5; c++) {
      const wm = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.6, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc }))); wm.position.set(-10.5+c*3, 0.9, 6);
      const bm = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.6, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b }))); bm.position.set(-10.5+c*3, 0.9, -6); enemies.push({ m: bm, x: bm.position.x, y: 0, z: bm.position.z, hx: bm.position.x, hp: 20, alive: true, sc: 1 });
    }
  }

  const eMat = new THREE.MeshStandardMaterial({ color: S.mode==='zombis'?0x4d7c0f:0xd16d4a, emissive: S.mode==='zombis'?0x1a2e05:0x611c0c });
  const noEnemyModes = ['carrera','drift','parkour','puzle','ritmo','construccion','runner','simulacion','aventura-grafica','skate','golf','cocina','minijuegos','gestion','pesca','snake3d','pinball','bowling','paracaidas','alpinismo','tren','caballos','ajedrez3d'];
  const eTotal = noEnemyModes.includes(S.mode) ? 0 : S.mode === 'jefe' ? 1 : (S.mode === 'lucha' || S.mode === 'boxeo' || S.mode === 'tenis') ? (S.mode === 'lucha' ? 2 : 1) : S.mode === 'deportes' ? 2 : S.mode === 'arcade' ? 4 : Math.max(2, (S.enemyCount || 6) + stage);
  for (let i=0; i<eTotal; i++) {
    const isBoss = S.mode === 'jefe' && i === 0;
    const ang = (i / Math.max(1, eTotal))*Math.PI*2;
    const ex = isBoss ? 0 : S.mode === 'deportes' ? (i===0?0:5) : (S.mode === 'shootemup' || S.mode === 'francotirador') ? (i-(eTotal-1)*0.5)*5.5 : Math.cos(ang)*16;
    const ez = isBoss ? -10 : S.mode === 'deportes' ? (i===0?-21:-10) : (S.mode === 'shootemup' || S.mode === 'francotirador') ? -18 : Math.sin(ang)*16;
    const ey = (S.mode === 'naval' ? 0 : terrainY(ex, ez)) + (S.mode === 'vuelo' ? 9 : S.mode === 'shootemup' ? 2.2 : 0);
    const sc = isBoss ? 2.4 : S.mode === 'mecha' ? 1.7 : 1.0;
    const m = addDyn(new THREE.Mesh(S.mode === 'tanques' || S.mode === 'naval' ? new THREE.BoxGeometry(2.2, 1.0, 3.2) : new THREE.CylinderGeometry(0.45*sc, 0.55*sc, 1.5*sc, 8), eMat));
    m.position.set(ex, ey+0.75*sc, ez); m.castShadow = true;
    enemies.push({ m, x:ex, y:ey, z:ez, hx: ex, hp: isBoss ? 480 + stage*100 : 50 + stage*10, alive: true, sc });
  }

  const cMat = new THREE.MeshStandardMaterial({ color: 0xc8a464, emissive: 0x806020 });
  if (!NO_COINS_MODES.includes(S.mode)) {
    const cTotal = Math.max(4, S.collectibleCount || 10);
    for (let i=0; i<cTotal; i++) {
      const ang = (i/cTotal)*Math.PI*2; const cx = Math.cos(ang)*13, cz = Math.sin(ang)*13, cy = terrainY(cx, cz)+1.1;
      const m = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.42), cMat)); m.position.set(cx, cy, cz); coins.push({ m, x:cx, y:cy, z:cz, alive: true });
    }
  } else if (S.mode === 'arcade') {
    for (let gx=-16; gx<=16; gx+=8) for (let gz=-16; gz<=16; gz+=8) {
      if ((Math.abs(gx)===16 && Math.abs(gz)===16) || (Math.abs(gx)<2 && Math.abs(gz-14)<3)) continue;
      const m = addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.32), cMat)); m.position.set(gx, 0.7, gz); coins.push({ m, x:gx, y:0.7, z:gz, alive: true });
    }
  }

  if (['plataformas','parkour','rpg','mmorpg','accion-aventura','puzle','metroidvania','roguelike','roguelike-looter','aventura-grafica'].includes(S.mode)) {
    let gy = terrainY(0, -24);
    if (S.mode === 'parkour') {
      for (let i=0; i<9; i++) {
        const px = Math.sin(i*1.15)*6.5, pz = 16 - ((i+1)/10)*38, py = terrainY(px,pz) + 1.4 + i*1.25;
        const pm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.5, 3.8), new THREE.MeshStandardMaterial({ color: 0x222938 })));
        pm.position.set(px, py-0.25, pz); parkourPlats.push({ x:px, y:py, z:pz, r:2.0 }); gy = py + 1.0;
      }
    }
    goal = addDyn(new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.22, 12, 32), accM)); goal.position.set(0, gy + 2, -23);
  }

  if (S.mode === 'sigilo') {
    [[-14,0],[14,-4],[0,-22]].forEach(([tx,tz]) => { const m = addDyn(new THREE.Mesh(new THREE.BoxGeometry(1.1,1.8,0.8), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }))); m.position.set(tx, terrainY(tx,tz)+0.9, tz); terms.push({ m, x:tx, z:tz, hacked:false }); });
  }
  if (S.mode === 'exploracion' || S.mode === 'horror' || S.mode === 'survival-horror' || S.mode === 'accion-aventura') {
    const relCol = (S.mode === 'horror' || S.mode === 'survival-horror') ? 0xf43f5e : 0x38bdf8;
    const rc = S.mode === 'accion-aventura' ? 3 : 5;
    for (let i=0;i<rc;i++){ const a = (i/rc)*Math.PI*2+0.3, rx=Math.cos(a)*20, rz=Math.sin(a)*20, ry=terrainY(rx,rz)+1.5; const m = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.75), new THREE.MeshStandardMaterial({ color: relCol, emissive: relCol }))); m.position.set(rx, ry, rz); relics.push({ m, x:rx, y:ry, z:rz, ok:false }); }
  }
  if (S.mode === 'defensa') {
    const rm = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(1.2), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9 }))); rm.position.set(0, terrainY(0,0)+1.6, 0);
  }
}

buildStage();

function completeStage() {
  score += 300;
  if (stage < totalStages) { stage++; buildStage(); hintText = 'Fase ' + stage + ' / ' + totalStages; }
  else { state = 'won'; }
}

let drag = false, lx = 0, ly = 0, shootCd = 0;
const keys = {}, projs = [];
document.getElementById('b-btn').onclick = () => location.reload();

function hitRhythmLane(lane) {
  if (S.mode !== 'ritmo' || state !== 'playing') return;
  let hitAny = false;
  for (let i=rhythmNotes.length-1; i>=0; i--) {
    const n = rhythmNotes[i];
    if (n.lane === lane && Math.abs(n.z - 12) < 2.6) {
      scene.remove(n.m); rhythmNotes.splice(i, 1); rhythmCombo++; rhythmHits++; score += 80 + rhythmCombo*10; hitAny = true;
      if (rhythmHits >= rhythmTarget) completeStage(); break;
    }
  }
  if (!hitAny) rhythmCombo = 0;
}

addEventListener('keydown', e => {
  if (phase !== 'playing') return;
  keys[e.code] = true;
  if (e.code === 'KeyR') location.reload();
  if (e.code === 'KeyF') shoot();
  if (S.mode === 'runner' && !e.repeat) {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') runnerLane = Math.max(0, runnerLane - 1);
    if (e.code === 'KeyD' || e.code === 'ArrowRight') runnerLane = Math.min(2, runnerLane + 1);
  }
  if (S.mode === 'shootemup' && e.code === 'Space') shoot();
  if (S.mode === 'ritmo') {
    if (e.code === 'Digit1' || e.code === 'KeyA') hitRhythmLane(0);
    if (e.code === 'Digit2' || e.code === 'KeyS') hitRhythmLane(1);
    if (e.code === 'Digit3' || e.code === 'KeyD') hitRhythmLane(2);
    if (e.code === 'Digit4' || e.code === 'KeyF') hitRhythmLane(3);
  }
  if (S.mode === 'francotirador' && e.code === 'KeyZ' && !e.repeat) {
    sniperScoped = !sniperScoped; camera.fov = sniperScoped ? 20 : 62; camera.updateProjectionMatrix();
  }
  if (S.mode === 'cartas' && !e.repeat) {
    if (e.code === 'Digit1' && cardMana >= 3) {
      cardMana -= 3;
      const sm = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.75), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 })));
      sm.position.set(P.x, 1.2, P.z - 2); allySummons.push({ m: sm, x: P.x, z: P.z - 2, hp: 70 }); hintText = 'Guardián invocado';
    } else if (e.code === 'Digit2' && cardMana >= 4) {
      cardMana -= 4; if (enemyLeader) enemyLeader.hp -= 75;
      enemies.forEach(en => { if (en.alive) { en.hp -= 50; if (en.hp <= 0) { en.alive = false; en.m.visible = false; } } });
      hintText = 'Rayo arcano lanzado';
    } else if (e.code === 'Digit3' && cardMana >= 2) {
      cardMana -= 2; P.hp = Math.min(100, P.hp + 35); hintText = 'Escudo curativo +35 HP';
    }
  }
  if (e.code === 'KeyE') {
    if (S.mode === 'sigilo') {
      terms.forEach(t => { if (!t.hacked && Math.hypot(P.x-t.x, P.z-t.z)<3.6){ t.hacked=true; t.m.material.color.setHex(0x22c55e); score+=250; if(terms.every(x=>x.hacked)) completeStage(); }});
    } else if (S.mode === 'rpg' || S.mode === 'mmorpg') {
      npcs.forEach(n => { if (Math.hypot(P.x-n.x, P.z-n.z)<4.5){ hintText = n.msg; score += 40; }});
    } else if (S.mode === 'roguelike' || S.mode === 'roguelike-looter') {
      shrines.forEach(s => { if (!s.used && Math.hypot(P.x-s.x, P.z-s.z)<3.8){ s.used=true; s.m.material.color.setHex(0x64748b); P.hp=100; score+=180; hintText='Altar activado'; }});
      chests.forEach(c => { if (!c.ok && Math.hypot(P.x-c.x, P.z-c.z)<3.8){ c.ok=true; c.m.visible=false; weaponTier++; lootCollected++; P.hp=Math.min(100,P.hp+25); score+=250; hintText='Botín Nivel '+weaponTier; }});
    } else if (S.mode === 'battle-royale' || S.mode === 'looter-shooter') {
      chests.forEach(c => { if (!c.ok && Math.hypot(P.x-c.x, P.z-c.z)<3.8){ c.ok=true; c.m.visible=false; weaponTier++; lootCollected++; P.hp=Math.min(100,P.hp+35); score+=200; hintText='Arma Tier '+weaponTier; }});
    } else if (S.mode === 'simulacion') {
      farmPlots.forEach(fp => { if (Math.hypot(P.x-fp.x, P.z-fp.z)<3.6){
        if (fp.stage===0){ fp.stage=1; fp.crop.visible=true; fp.crop.scale.set(0.5,0.5,0.5); }
        else if (fp.stage===1){ fp.stage=2; fp.crop.scale.set(1.1,1.3,1.1); fp.crop.material.color.setHex(0xfacc15); }
        else { fp.stage=0; fp.crop.visible=false; fp.crop.material.color.setHex(0x22c55e); plotsDone++; score+=200; if(plotsDone>=6) completeStage(); }
      }});
    } else if (S.mode === 'cocina') {
      const activeSt = kitchenStations.find(s => s.active);
      if (activeSt && Math.hypot(P.x - activeSt.x, P.z - activeSt.z) < 4.0) {
        activeSt.active = false;
        const nextIdx = (activeSt.step + 1) % kitchenStations.length;
        kitchenStations[nextIdx].active = true;
        if (nextIdx === 0) { ordersDone++; score += 300; hintText = '¡Plato servido! (' + ordersDone + '/4)'; if (ordersDone >= 4) completeStage(); }
        else hintText = 'Siguiente estación: ' + (nextIdx === 1 ? 'Cocinar' : 'Servir');
      }
    } else if (S.mode === 'gestion') {
      cityPlots.forEach(cp => { if (!cp.built && cityGold >= 50 && Math.hypot(P.x - cp.x, P.z - cp.z) < 4.5) {
        cp.built = true; cp.tw.visible = true; cityGold -= 50; buildingsBuilt++; score += 300;
        if (buildingsBuilt >= cityPlots.length) completeStage();
      }});
    } else if (S.mode === 'pesca') {
      fishNodes.forEach(fn => { if (!fn.caught && Math.hypot(P.x - fn.x, P.z - fn.z) < 16) {
        fn.caught = true; fn.m.visible = false; fishCaught++; score += 250; hintText = '¡Captura! (' + fishCaught + '/' + fishNodes.length + ')';
        if (fishCaught >= fishNodes.length) completeStage();
      }});
    } else if (S.mode === 'aventura-grafica') {
      clueNodes.forEach(c => { if (!c.ok && Math.hypot(P.x-c.x, P.z-c.z)<3.6){ c.ok=true; c.m.material.color.setHex(0x22c55e); cluesDone++; score+=200; hintText=c.txt; }});
    } else if (S.mode === 'tactico') {
      const t = enemies.find(x => x.alive); if (t) { t.hp -= 55; if (t.hp<=0){ t.alive=false; t.m.visible=false; score+=150; } }
    } else if (S.mode === 'defensa' || S.mode === 'estrategia' || S.mode === 'moba' || S.mode === 'rts' || S.mode === 'estrategia-4x') {
      if ((S.mode === 'rts' || S.mode === 'estrategia-4x') && rtsEnergy >= 25 && allySummons.length < 8) {
        rtsEnergy -= 25;
        const ux = P.x - Math.sin(P.yaw)*2, uz = P.z - Math.cos(P.yaw)*2;
        const um = addDyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.7), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 })));
        um.position.set(ux, 1.0, uz); allySummons.push({ m: um, x: ux, z: uz, hp: 90 }); score += 60;
      } else if (turrets.length < 5) {
        const tx = P.x - Math.sin(P.yaw)*2, tz = P.z - Math.cos(P.yaw)*2;
        const tm = addDyn(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x38bdf8 })));
        tm.position.set(tx, terrainY(tx, tz)+0.7, tz); turrets.push({ x: tx, z: tz, cd: 0 }); score += 50;
      }
    } else if (S.mode === 'construccion' && blocksInv > 0) {
      const bx = Math.round(P.x - Math.sin(P.yaw)*2.5), bz = Math.round(P.z - Math.cos(P.yaw)*2.5);
      const by = Math.round(terrainY(bx, bz) + 0.5 + (P.y - terrainY(P.x, P.z)));
      const bm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshStandardMaterial({ color: 0x38bdf8 })));
      bm.position.set(bx, by, bz); blocks.push({ m: bm, x: bx, y: by, z: bz, hp: 50, alive: true }); blocksInv--; score += 30;
    }
  }
  if (S.mode === 'couch-coop' && (e.code === 'Enter' || e.code === 'KeyP') && P2.cd <= 0 && phase === 'playing' && state === 'playing') {
    P2.cd = 0.25;
    const m = addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })));
    m.position.set(P2.x, 1.2, P2.z);
    projs.push({ m, x:P2.x, y:1.2, z:P2.z, vx:-Math.sin(P2.yaw)*42, vy:0, vz:-Math.cos(P2.yaw)*42, life:2.5, dmg:40 });
  }
});
addEventListener('keyup', e => keys[e.code] = false);
const tPad = document.getElementById('touch-pad');
document.getElementById('touch-toggle').onclick = () => { tPad.classList.remove('auto'); tPad.style.display = tPad.style.display === 'flex' ? 'none' : 'flex'; };
document.querySelectorAll('#touch-pad [data-k]').forEach(btn => {
  const code = btn.getAttribute('data-k');
  btn.addEventListener('pointerdown', e => { e.preventDefault(); keys[code] = true; dispatchEvent(new KeyboardEvent('keydown', { code })); });
  const up = () => { keys[code] = false; };
  btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('pointerleave', up);
});
const actFire = document.querySelector('#touch-pad [data-act="shoot"]');
if (actFire) actFire.addEventListener('pointerdown', e => { e.preventDefault(); shoot(); });

renderer.domElement.addEventListener('pointerdown', e => { if (phase !== 'playing') return; drag = true; lx = e.clientX; ly = e.clientY; if (e.button === 0) shoot(); });
addEventListener('pointermove', e => {
  if (!drag || phase !== 'playing') return;
  const sens = sniperScoped ? 0.0018 : 0.005;
  P.yaw -= (e.clientX - lx) * sens; P.pitch = Math.max(-0.85, Math.min(0.85, P.pitch - (e.clientY - ly) * sens * 0.8));
  lx = e.clientX; ly = e.clientY;
});
addEventListener('pointerup', () => drag = false);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); });

function shoot() {
  if (shootCd > 0 || state !== 'playing' || phase !== 'playing') return;
  if (['runner','simulacion','aventura-grafica','arcade','puzle','ritmo','cocina','minijuegos','gestion','pesca','skate'].includes(S.mode)) return;
  shootCd = S.mode === 'francotirador' ? 0.65 : 0.22;
  if (S.mode === 'lucha' || S.mode === 'hack-slash' || S.mode === 'boxeo') {
    enemies.forEach(en => { if (en.alive && Math.hypot(en.x-P.x, en.z-P.z) < 4.5) { en.hp -= 45; if (en.hp<=0){ en.alive=false; en.m.visible=false; score+=150; } }});
    return;
  }
  if (S.mode === 'deportes' && soccerBall && Math.hypot(P.x-soccerBall.x, P.z-soccerBall.z) < 2.8) {
    soccerBall.vx = -Math.sin(P.yaw)*22; soccerBall.vz = -Math.cos(P.yaw)*22; return;
  }
  if (S.mode === 'golf' && golfBall && Math.hypot(P.x-golfBall.x, P.z-golfBall.z) < 3.5) {
    golfBall.vx = -Math.sin(P.yaw)*22; golfBall.vz = -Math.cos(P.yaw)*22; golfStrokes++; return;
  }
  if (S.mode === 'shootemup') {
    const m = addDyn(new THREE.Mesh(new THREE.SphereGeometry(0.18), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })));
    m.position.set(P.x, P.y, P.z - 1);
    projs.push({ m, x: P.x, y: P.y, z: P.z - 1, vx: 0, vy: 0, vz: -48, life: 2.5 });
    return;
  }
  const isFpsShot = S.mode==='fps' || S.mode==='horror' || S.mode==='francotirador';
  const ox = isFpsShot ? camera.position.x : P.x, oy = isFpsShot ? camera.position.y - 0.1 : P.y + 1.3, oz = isFpsShot ? camera.position.z : P.z;
  const cp = Math.cos(P.pitch), spd = S.mode==='francotirador' ? 88 : S.mode==='fisica' ? 32 : 44;
  const m = addDyn(new THREE.Mesh(new THREE.SphereGeometry(S.mode==='tanques'||S.mode==='mecha'?0.32:0.18), new THREE.MeshBasicMaterial({ color: S.mode==='mecha'||S.mode==='tps'?0x38bdf8:0xc8a464 })));
  m.position.set(ox, oy, oz);
  projs.push({ m, x:ox, y:oy, z:oz, vx:-Math.sin(P.yaw)*cp*spd, vy:Math.sin(P.pitch)*spd, vz:-Math.cos(P.yaw)*cp*spd, life:3, dmg: (S.mode==='francotirador'?90:S.mode==='tanques'?65:35) + (weaponTier-1)*18 });
}

let last = performance.now(), elapsed = 0;
const grav = 32 * (Number(S.gravityScale) || 1);

function tick(now) {
  const dt = Math.min(0.05, (now - last)/1000); last = now; elapsed += dt;
  shootCd = Math.max(0, shootCd - dt);
  if (waterMesh) waterMesh.position.y = (isWaterMode ? 0 : (S.terrainType === 'island' ? 0.05 : -0.75)) + Math.sin(elapsed * 1.45) * 0.05;

  if (phase === 'playing' && state === 'playing') {
    if (S.mode === 'carrera' || S.mode === 'drift' || S.mode === 'tanques' || S.mode === 'naval' || S.mode === 'submarino' || S.mode === 'tren') {
      const th = (keys.KeyW||keys.ArrowUp?1:0) - (keys.KeyS||keys.ArrowDown?0.7:0);
      const st = (keys.KeyA||keys.ArrowLeft?1:0) - (keys.KeyD||keys.ArrowRight?1:0);
      const turbo = keys.ShiftLeft || keys.ShiftRight ? 1.45 : 1;
      const maxSpd = S.mode === 'carrera' || S.mode === 'drift' ? 28 * turbo : S.mode === 'tren' ? 24 : 18 * turbo;
      P.carSpeed = THREE.MathUtils.damp(P.carSpeed, th * maxSpd, 3.2, dt);
      P.yaw += st * (S.mode === 'drift' ? 2.8 : 2.1) * dt * (S.mode === 'carrera' || S.mode === 'drift' ? Math.min(1, Math.abs(P.carSpeed)/6) : 1);
      P.x -= Math.sin(P.yaw) * P.carSpeed * dt; P.z -= Math.cos(P.yaw) * P.carSpeed * dt;
      P.x = Math.max(-span*0.42, Math.min(span*0.42, P.x)); P.z = Math.max(-span*0.42, Math.min(span*0.42, P.z));
      if (S.mode === 'submarino') P.y = Math.max(1.5, Math.min(20, P.y + ((keys.Space?1:0)-(keys.KeyC?1:0))*9*dt));
      for (const bp of boostPads) if (Math.hypot(P.x-bp.x, P.z-bp.z) < 3) P.carSpeed = 38;
      carGroup.position.set(P.x, S.mode === 'naval' ? 0.05 : S.mode === 'submarino' ? P.y : terrainY(P.x, P.z) + 0.1, P.z); carGroup.rotation.y = P.yaw;
      const cDist = S.mode === 'naval' || S.mode === 'tren' ? 12 : 9, cH = S.mode === 'naval' || S.mode === 'tren' ? 5.2 : 4.2;
      camera.position.set(P.x + Math.sin(P.yaw)*cDist, P.y + cH, P.z + Math.cos(P.yaw)*cDist); camera.lookAt(P.x, P.y + 1.0, P.z);
      if (S.mode === 'drift' && keys.Space && Math.abs(P.carSpeed) > 7 && Math.abs(st) > 0) {
        score += Math.round(140 * dt); if (score >= 1200 * stage) completeStage();
      }
      if (S.mode === 'carrera') {
        const gate = checkpoints[checkpointIdx];
        if (gate && Math.hypot(P.x-gate.x, P.z-gate.z) < 5) {
          gate.m.material.color.setHex(0x3b4459); score += 100; checkpointIdx++;
          if (checkpointIdx >= checkpoints.length) { checkpointIdx = 0; if (lap >= totalLaps) completeStage(); else lap++; }
          if (checkpoints[checkpointIdx]) checkpoints[checkpointIdx].m.material.color.setHex(0xfacc15);
        }
        for (const rv of raceRivals) {
          const g = checkpoints[rv.cp] || { x:0, z:0 };
          const dx = g.x - rv.x, dz = g.z - rv.z, d = Math.hypot(dx, dz) || 1;
          rv.x += (dx/d)*rv.spd*dt; rv.z += (dz/d)*rv.spd*dt; rv.m.position.set(rv.x, 0.4, rv.z); rv.m.rotation.y = Math.atan2(-dx, -dz);
          if (d < 4) rv.cp = (rv.cp + 1) % checkpoints.length;
        }
      }
      if (S.mode === 'tren') {
        partyRings.forEach(pr => { if (!pr.ok && Math.hypot(P.x-pr.x, P.z-pr.z) < 4 && Math.abs(P.carSpeed) < 8) { pr.ok = true; pr.m.material.color.setHex(0x38bdf8); score += 250; if (partyRings.every(x=>x.ok)) completeStage(); } });
      }
    } else if (S.mode === 'runner') {
      const tx = [-3.8, 0, 3.8][runnerLane] || 0;
      P.x = THREE.MathUtils.damp(P.x, tx, 15, dt); P.z = 14;
      if (keys.Space && P.onGround) { P.vy = 15; P.onGround = false; }
      P.vy -= 36 * dt; P.y = Math.max(0, P.y + P.vy * dt); if (P.y <= 0) { P.y = 0; P.vy = 0; P.onGround = true; }
      const rspd = 18 + stage * 2.5; runnerDist += rspd * dt; if (runnerDist >= runnerTarget) completeStage();
      runnerCd -= dt;
      if (runnerCd <= 0) {
        runnerCd = 0.55; const l = Math.floor(Math.random()*3); const isCoin = Math.random() < 0.35;
        const m = addDyn(new THREE.Mesh(isCoin ? new THREE.OctahedronGeometry(0.55) : new THREE.BoxGeometry(2.6, 1.35, 1.0), new THREE.MeshStandardMaterial({ color: isCoin ? 0xfacc15 : 0xf43f5e })));
        m.position.set([-3.8,0,3.8][l], isCoin ? 1.1 : 0.7, -30); runnerObs.push({ m, lane: l, z: -30, isCoin, hit: false });
      }
      for (let i=runnerObs.length-1; i>=0; i--) {
        const o = runnerObs[i]; o.z += rspd*dt; o.m.position.z = o.z;
        if (!o.hit && Math.abs(o.z - P.z) < 1.1 && Math.abs(o.m.position.x - P.x) < 1.4) {
          o.hit = true; if (o.isCoin) { o.m.visible=false; score+=120; } else if (P.y < 1.2) { P.hp -= 25; if (P.hp <= 0) state='dead'; }
        }
        if (o.z > 22) { scene.remove(o.m); runnerObs.splice(i,1); }
      }
      hero.position.set(P.x, P.y, P.z); camera.position.set(P.x*0.45, 4.4, 21.5); camera.lookAt(P.x*0.35, 1.2, -2);
    } else if (S.mode === 'shootemup') {
      const fwd = (keys.KeyW||keys.ArrowUp?1:0) - (keys.KeyS||keys.ArrowDown?1:0);
      const str = (keys.KeyD||keys.ArrowRight?1:0) - (keys.KeyA||keys.ArrowLeft?1:0);
      P.x = Math.max(-12, Math.min(12, P.x + str * 16 * dt)); P.z = Math.max(4, Math.min(20, P.z - fwd * 16 * dt)); P.y = 2.2;
      shipGroup.position.set(P.x, P.y, P.z); camera.position.set(P.x*0.35, 11.5, 24.5); camera.lookAt(0, 1.2, -5);
    } else if (S.mode === 'vuelo') {
      const fwd = (keys.KeyW||keys.ArrowUp?1:0) - (keys.KeyS||keys.ArrowDown?1:0);
      const str = (keys.KeyD||keys.ArrowRight?1:0) - (keys.KeyA||keys.ArrowLeft?1:0);
      const lift = (keys.Space?1:0) - (keys.ShiftLeft||keys.ShiftRight?1:0);
      P.x += (-Math.sin(P.yaw)*fwd + Math.cos(P.yaw)*str) * 18 * dt;
      P.z += (-Math.cos(P.yaw)*fwd - Math.sin(P.yaw)*str) * 18 * dt;
      P.y = Math.max(terrainY(P.x, P.z)+1.5, Math.min(28, P.y + lift*12*dt));
      hero.position.set(P.x, P.y, P.z); hero.rotation.y = P.yaw;
      camera.position.set(P.x + Math.sin(P.yaw)*8, P.y + 2.8, P.z + Math.cos(P.yaw)*8); camera.lookAt(P.x, P.y + 1, P.z);
    } else {
      const fwd = (keys.KeyW||keys.ArrowUp?1:0) - (keys.KeyS||keys.ArrowDown?1:0);
      const str = (keys.KeyD||keys.ArrowRight?1:0) - (keys.KeyA||keys.ArrowLeft?1:0);
      const spd = (S.mode === 'skate' ? 16 : (S.playerSpeed || 10.5)) * dt;
      P.x += (-Math.sin(P.yaw)*fwd + Math.cos(P.yaw)*str) * spd;
      P.z += (-Math.cos(P.yaw)*fwd - Math.sin(P.yaw)*str) * spd;
      if (S.mode === 'pesca') { P.x = Math.max(-2.4, Math.min(2.4, P.x)); P.z = Math.max(-4, Math.min(15, P.z)); }
      else { P.x = Math.max(-span*0.42, Math.min(span*0.42, P.x)); P.z = Math.max(-span*0.42, Math.min(span*0.42, P.z)); }
      if (keys.Space && P.onGround) { P.vy = (S.mode === 'skate' ? 16 : (S.playerJump || 13.5)); P.onGround = false; if (S.mode === 'skate') trickCombo++; }
      P.vy -= grav * dt; P.y += P.vy * dt;
      const isFpsS = S.mode==='fps' || S.mode==='horror' || S.mode==='francotirador';
      let gy = S.mode === 'pesca' ? 0.6 : terrainY(P.x, P.z);
      for (const pl of parkourPlats) {
        if (Math.abs(P.x - pl.x) < pl.r && Math.abs(P.z - pl.z) < pl.r && P.y - (isFpsS ? 1.72 : 0) >= pl.y - 0.55) gy = Math.max(gy, pl.y);
      }
      if (S.mode === 'construccion') {
        for (const b of blocks) if (b.alive && Math.abs(P.x-b.x)<0.8 && Math.abs(P.z-b.z)<0.8 && P.y >= b.y) gy = Math.max(gy, b.y+0.5);
      }
      const gyFull = gy + (isFpsS ? 1.72 : 0);
      if (P.y <= gyFull) { P.y = gyFull; P.vy = 0; P.onGround = true; }
      if (S.mode === 'metroidvania' && !hasKey && P.z < -13 && Math.abs(P.x) < 4) P.z = -12.6;
      if (isFpsS) {
        camera.position.set(P.x, P.y, P.z); camera.rotation.order = 'YXZ'; camera.rotation.y = P.yaw; camera.rotation.x = P.pitch;
        if (flashLight) flashLight.position.set(P.x - Math.sin(P.yaw)*1.3, P.y + 0.1, P.z - Math.cos(P.yaw)*1.3);
      } else {
        hero.position.set(P.x, P.y, P.z); hero.rotation.y = P.yaw;
        const cDist = S.mode==='tactico'||S.mode==='gestion'||S.mode==='minijuegos' ? 11 : S.mode==='mecha' ? 10 : 7.5;
        const cHigh = S.mode==='tactico'||S.mode==='gestion'||S.mode==='minijuegos' ? 8.2 : S.mode==='mecha' ? 5.2 : 3.4;
        camera.position.set(P.x + Math.sin(P.yaw)*cDist, P.y + cHigh - P.pitch*3, P.z + Math.cos(P.yaw)*cDist);
        camera.lookAt(P.x, P.y + (S.mode==='mecha'?2.5:1.2), P.z);
      }
    }

    if (S.mode === 'battle-royale') {
      stormRadius = Math.max(7, stormRadius - dt * 0.8);
      if (stormCyl) stormCyl.scale.set(stormRadius/36, 1, stormRadius/36);
      if (Math.hypot(P.x, P.z) > stormRadius) { P.hp -= 8*dt; if (P.hp <= 0) state='dead'; }
    }
    if (S.mode === 'arcade') {
      orbTimer = Math.max(0, orbTimer - dt);
      for (const o of powerOrbs) if (!o.taken && Math.hypot(P.x-o.x, P.z-o.z) < 2) { o.taken = true; o.m.visible = false; orbTimer = 7.5; score += 200; }
      if (coins.length > 0 && coins.every(c => !c.alive)) completeStage();
    }
    if (S.mode === 'skate') {
      skateCoins.forEach(sc => { if (!sc.ok && Math.hypot(P.x - sc.x, P.z - sc.z) < 2.5) { sc.ok = true; sc.m.visible = false; trickCombo += 2; score += 300; if (skateCoins.every(x => x.ok)) completeStage(); }});
    }
    if (S.mode === 'golf' && golfBall && golfHole) {
      golfBall.x += golfBall.vx*dt; golfBall.z += golfBall.vz*dt; golfBall.vx *= Math.exp(-1.8*dt); golfBall.vz *= Math.exp(-1.8*dt);
      golfBall.m.position.set(golfBall.x, 0.45, golfBall.z);
      if (Math.hypot(golfBall.x - golfHole.x, golfBall.z - golfHole.z) < 1.5) { score += 500; completeStage(); }
    }
    if (S.mode === 'minijuegos') {
      sweeperBeams.forEach((b, bi) => { b.rotation.y += dt * (bi===0 ? 1.45 : -1.1); });
      partyRings.forEach(pr => { pr.m.rotation.y += dt * 2; if (!pr.ok && Math.hypot(P.x - pr.x, P.z - pr.z) < 1.8) { pr.ok = true; pr.m.visible = false; partyRingsDone++; score += 150; if (partyRingsDone >= partyRings.length) completeStage(); }});
    }
    if (S.mode === 'couch-coop' && p2Hero) {
      P2.cd = Math.max(0, P2.cd - dt);
      const p2f = (keys.ArrowUp?1:0) - (keys.ArrowDown?1:0), p2s = (keys.ArrowRight?1:0) - (keys.ArrowLeft?1:0);
      if (p2f || p2s) {
        const l2 = Math.hypot(p2f, p2s) || 1;
        P2.x = Math.max(-18, Math.min(18, P2.x + (p2s/l2)*11*dt));
        P2.z = Math.max(-18, Math.min(18, P2.z - (p2f/l2)*11*dt));
        P2.yaw = Math.atan2(-(p2s/l2), (p2f/l2));
      }
      p2Hero.position.set(P2.x, terrainY(P2.x,P2.z)+0.85, P2.z); p2Hero.rotation.y = P2.yaw;
    }
    if (S.mode === 'survival-horror') {
      lanternBattery = Math.max(0, lanternBattery - dt * 1.6);
      if (flashLight) flashLight.intensity = lanternBattery > 0 ? 4.5 : 0.9;
      batteryCrates.forEach(bc => { if (!bc.ok && Math.hypot(P.x-bc.x, P.z-bc.z)<2.5) { bc.ok=true; bc.m.visible=false; lanternBattery=Math.min(100,lanternBattery+45); score+=120; hintText='Batería recargada'; } });
    }
    if ((S.mode === 'mmorpg' || S.mode === 'rts' || S.mode === 'estrategia-4x') && allySummons.length > 0) {
      if (S.mode === 'rts' || S.mode === 'estrategia-4x') rtsEnergy = Math.min(120, rtsEnergy + dt * 8);
      allySummons.forEach(as => {
        const tg = enemies.find(e => e.alive);
        if (tg) {
          const d = Math.hypot(tg.x-as.x, tg.z-as.z)||1;
          as.x += ((tg.x-as.x)/d)*5*dt; as.z += ((tg.z-as.z)/d)*5*dt; as.m.position.set(as.x, 1.0, as.z);
          if (d < 1.8) { tg.hp -= 28*dt; if (tg.hp <= 0) { tg.alive = false; tg.m.visible = false; score += 120; } }
        }
      });
    }
    if (S.mode === 'cartas') {
      cardMana = Math.min(10, cardMana + dt * 0.9);
      for (let i=allySummons.length-1; i>=0; i--) {
        const as = allySummons[i];
        const target = enemies.find(e => e.alive) || enemyLeader;
        if (target) {
          const d = Math.hypot(target.x - as.x, target.z - as.z) || 1;
          as.x += ((target.x - as.x)/d)*5.5*dt; as.z += ((target.z - as.z)/d)*5.5*dt; as.m.position.set(as.x, 1.2, as.z);
          if (d < 1.6) { target.hp -= 38*dt; if (target.hp <= 0 && target !== enemyLeader) { target.alive = false; target.m.visible = false; } }
        }
      }
      if (enemyLeader && enemyLeader.hp <= 0) completeStage();
    }
    if (S.mode === 'gestion') {
      cityGold += buildingsBuilt * 9 * dt;
    }
    if (S.mode === 'deportes' && soccerBall) {
      if (Math.hypot(P.x-soccerBall.x, P.z-soccerBall.z) < 1.35) { soccerBall.vx += (soccerBall.x - P.x)*14*dt; soccerBall.vz += (soccerBall.z - P.z)*14*dt; }
      soccerBall.x += soccerBall.vx*dt; soccerBall.z += soccerBall.vz*dt; soccerBall.vx *= Math.exp(-1.5*dt); soccerBall.vz *= Math.exp(-1.5*dt);
      if (Math.abs(soccerBall.x)>16){ soccerBall.x=Math.sign(soccerBall.x)*16; soccerBall.vx*=-0.8; }
      if (soccerBall.z < -22.5 && Math.abs(soccerBall.x) < 4.5) { goalScorePlayer++; score += 300; soccerBall.x=0; soccerBall.z=0; soccerBall.vx=0; soccerBall.vz=0; if (goalScorePlayer>=3) completeStage(); }
      else if (soccerBall.z > 22.5 && Math.abs(soccerBall.x) < 4.5) { goalScoreAi++; soccerBall.x=0; soccerBall.z=0; soccerBall.vx=0; soccerBall.vz=0; if (goalScoreAi>=3) state='dead'; }
      else if (Math.abs(soccerBall.z)>23.5){ soccerBall.z=Math.sign(soccerBall.z)*23.5; soccerBall.vz*=-0.8; }
      soccerBall.m.position.set(soccerBall.x, 0.7, soccerBall.z);
    }
    if (S.mode === 'puzle') {
      for (const b of puzzleBoxes) if (Math.hypot(P.x-b.x, P.z-b.z) < 1.5) { b.x += (b.x-P.x)*4.5*dt; b.z += (b.z-P.z)*4.5*dt; b.m.position.set(b.x, 0.85, b.z); }
      let activeCount = 0;
      for (const pl of puzzlePlates) { pl.active = puzzleBoxes.some(b => Math.hypot(b.x-pl.x, b.z-pl.z) < 1.6); pl.m.material.color.setHex(pl.active ? 0x22c55e : 0xf59e0b); if (pl.active) activeCount++; }
      if (activeCount === puzzlePlates.length && !goal) { goal = addDyn(new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.22, 12, 32), accM)); goal.position.set(0, 2, -24); }
    }
    if (S.mode === 'estrategia' || S.mode === 'rts' || S.mode === 'estrategia-4x') {
      for (const cb of captureBases) if (!cb.captured && Math.hypot(P.x-cb.x, P.z-cb.z) < 3.4) { cb.prog += dt * 45; if (cb.prog >= 100) { cb.captured = true; cb.m.material.color.setHex(0x22c55e); score += 250; } }
      if (captureBases.every(b=>b.captured)) completeStage();
    }
    if (S.mode === 'ritmo') {
      rhythmTimer -= dt;
      if (rhythmTimer <= 0) {
        rhythmTimer = 0.65; const lane = Math.floor(Math.random()*4); const lxPos = [-6, -2, 2, 6][lane];
        const nm = addDyn(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 1.0), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 })));
        nm.position.set(lxPos, 0.45, -18); rhythmNotes.push({ m: nm, lane, z: -18 });
      }
      for (let i=rhythmNotes.length-1; i>=0; i--) { const n = rhythmNotes[i]; n.z += (14 + stage*2)*dt; n.m.position.z = n.z; if (n.z > 16) { scene.remove(n.m); rhythmNotes.splice(i, 1); rhythmCombo = 0; } }
    }
    if (S.mode === 'metroidvania' && keyOrb && !keyOrb.ok) {
      keyOrb.m.rotation.y += dt*2;
      if (Math.hypot(P.x-keyOrb.x, P.z-keyOrb.z) < 2) { keyOrb.ok = true; keyOrb.m.visible = false; hasKey = true; score += 200; if (sealGate) sealGate.visible = false; }
    }
    for (const t of turrets) {
      t.cd -= dt;
      if (t.cd <= 0) { const target = enemies.find(e => e.alive && Math.hypot(e.x-t.x, e.z-t.z) < 18); if (target) { t.cd = 0.7; target.hp -= 25; if (target.hp<=0){ target.alive=false; target.m.visible=false; score+=120; } } }
    }
    for (const c of coins) { if (!c.alive) continue; c.m.rotation.y += dt*2; if (Math.hypot(P.x - c.x, P.z - c.z) < 1.8) { c.alive = false; c.m.visible = false; score += 100; } }
    for (const r of relics) { if (r.ok) continue; r.m.rotation.y += dt*2; if (Math.hypot(P.x - r.x, P.z - r.z) < 2.6 && Math.abs(P.y - (r.y||1)) < 3.5) { r.ok = true; r.m.visible = false; score += 250; if (relics.every(x => x.ok)) completeStage(); } }
    for (const en of enemies) {
      if (!en.alive) continue;
      if (S.mode === 'shootemup') { en.x = en.hx + Math.sin(elapsed*2 + en.hx)*5; en.m.position.set(en.x, 2.2, en.z); continue; }
      const tx = S.mode==='defensa' ? 0 : S.mode==='deportes' && soccerBall ? soccerBall.x : P.x;
      const tz = S.mode==='defensa' ? 0 : S.mode==='deportes' && soccerBall ? soccerBall.z : P.z;
      const d = Math.hypot(tx - en.x, tz - en.z);
      if (d < 34 && d > 1.5 && S.mode !== 'francotirador') { en.x += (tx-en.x)/d*3.8*dt; en.z += (tz-en.z)/d*3.8*dt; en.y = S.mode==='naval'?0:terrainY(en.x, en.z); en.m.position.set(en.x, en.y+0.75*(en.sc||1), en.z); }
      if (S.mode === 'arcade' && Math.hypot(P.x-en.x, P.z-en.z) < 1.5) {
        if (orbTimer > 0) { en.alive=false; en.m.visible=false; score+=300; } else { P.hp -= 20*dt; if (P.hp<=0) state='dead'; }
      }
      if (S.mode === 'defensa' && d <= 2.2) { reactorHp -= 10*dt; if (reactorHp <= 0) state = 'dead'; }
    }
    if (S.mode === 'bowling' && soccerBall) {
      if (keys.Space) soccerBall.vz = -26;
      soccerBall.x += soccerBall.vx*dt; soccerBall.z += soccerBall.vz*dt;
      soccerBall.m.position.set(soccerBall.x, 0.7, soccerBall.z);
      skateCoins.forEach(sc => { if (!sc.ok && Math.hypot(soccerBall.x-sc.x, soccerBall.z-sc.z)<1.3){ sc.ok=true; sc.m.visible=false; score+=150; if(skateCoins.every(x=>x.ok)) completeStage(); } });
    }
    if (S.mode === 'pinball' && soccerBall) {
      soccerBall.vz += 16 * dt; soccerBall.x += soccerBall.vx*dt; soccerBall.z += soccerBall.vz*dt;
      if (Math.abs(soccerBall.x) > 10) { soccerBall.x = Math.sign(soccerBall.x)*10; soccerBall.vx *= -0.9; }
      if (soccerBall.z < -18) { soccerBall.z = -18; soccerBall.vz = Math.abs(soccerBall.vz); score += 120; }
      if (soccerBall.z > 16) { soccerBall.z = 16; soccerBall.vz = -24; score += 80; }
      soccerBall.m.position.set(soccerBall.x, 0.75, soccerBall.z);
      if (score >= 1200 * stage) completeStage();
    }
    if (S.mode === 'tenis' && soccerBall) {
      soccerBall.x += soccerBall.vx*dt; soccerBall.z += soccerBall.vz*dt;
      if (Math.abs(soccerBall.x) > 10) soccerBall.vx *= -1;
      if (soccerBall.z < -17) { goalScorePlayer++; score += 250; soccerBall.x=0; soccerBall.z=0; soccerBall.vz=12; if(goalScorePlayer>=5) completeStage(); }
      if (soccerBall.z > 17) { soccerBall.vz = -Math.abs(soccerBall.vz); }
      soccerBall.m.position.set(soccerBall.x, 1.0, soccerBall.z);
    }
    if (S.mode === 'caballos') {
      partyRings.forEach(pr => { if (!pr.ok && Math.hypot(P.x-pr.x, P.z-pr.z)<2.8 && P.y > 0.7){ pr.ok=true; pr.m.material.color.setHex(0x22c55e); score+=180; if(partyRings.every(x=>x.ok)) completeStage(); } });
    }
    if (S.mode === 'paracaidas') {
      P.vy = keys.Space ? -4 : -11;
      partyRings.forEach(pr => { if (!pr.ok && Math.hypot(P.x-pr.x, P.z-pr.z)<4.2){ pr.ok=true; pr.m.material.color.setHex(0x22c55e); score+=150; } });
      if (P.y <= 0.5 && Math.hypot(P.x, P.z) < 14) completeStage();
    }
    if (S.mode === 'alpinismo' && P.z < -4 && keys.KeyW) {
      P.y += 8 * dt; if (P.y >= 24) completeStage();
    }
    if (['defensa','jefe','lucha','boxeo','submarino','ajedrez3d','battle-royale','tactico','hack-slash','shootemup','tanques','mecha','naval','francotirador','tps','looter-shooter','couch-coop'].includes(S.mode) && enemies.length > 0 && enemies.every(e => !e.alive)) completeStage();
    if ((S.mode === 'supervivencia' || S.mode === 'zombis' || S.mode === 'survival-horror') && enemies.length > 0 && enemies.every(e => !e.alive)) {
      if ((S.mode === 'zombis' || S.mode === 'survival-horror') && score >= 900) completeStage();
      else {
        score += 250; enemies.forEach((en, idx) => { en.alive = true; en.hp = 65; en.m.visible = true; const a = (idx/enemies.length)*Math.PI*2; en.x = Math.cos(a)*20; en.z = Math.sin(a)*20; });
      }
    }
    if (goal) {
      goal.rotation.z += dt;
      const canCross = (S.mode !== 'aventura-grafica' || cluesDone >= clueNodes.length) && ((S.mode !== 'roguelike' && S.mode !== 'roguelike-looter') || enemies.every(e => !e.alive)) && (S.mode !== 'accion-aventura' || relics.every(r => r.ok));
      if (canCross && Math.hypot(P.x, P.z + 23) < 2.6 && Math.abs(P.y - (goal.position.y - 2)) < 4) completeStage();
    }
    for (let i=projs.length-1; i>=0; i--) {
      const pr = projs[i]; pr.life -= dt; if (S.mode==='fisica') pr.vy -= 14*dt;
      pr.x += pr.vx*dt; pr.y += pr.vy*dt; pr.z += pr.vz*dt; pr.m.position.set(pr.x, pr.y, pr.z);
      let dead = pr.life <= 0 || pr.y <= terrainY(pr.x, pr.z);
      if (S.mode === 'moba' && enemyNexus && Math.hypot(pr.x-enemyNexus.x, pr.z-enemyNexus.z) < 2.5) {
        enemyNexus.hp -= 35; dead = true; if (enemyNexus.hp <= 0) completeStage();
      }
      if (S.mode === 'cartas' && enemyLeader && Math.hypot(pr.x-enemyLeader.x, pr.z-enemyLeader.z) < 2.5) {
        enemyLeader.hp -= 35; dead = true; if (enemyLeader.hp <= 0) completeStage();
      }
      for (const b of blocks) if (b.alive && Math.abs(pr.x-b.x)<0.65 && Math.abs(pr.y-b.y)<0.65 && Math.abs(pr.z-b.z)<0.65) {
        b.hp -= 30; dead = true; if (b.hp<=0){ b.alive=false; b.m.visible=false; score+=25; blocksInv++; }
      }
      for (const en of enemies) if (en.alive && Math.hypot(pr.x-en.x, pr.z-en.z)<1.6*(en.sc||1) && Math.abs(pr.y-(en.y+0.8*(en.sc||1)))<1.8*(en.sc||1)) {
        en.hp -= (pr.dmg || 35); dead = true; if (en.hp<=0){ en.alive=false; en.m.visible=false; score+=120; xp+=40; if(xp>=rpgLevel*100)rpgLevel++; }
      }
      if (dead) { scene.remove(pr.m); projs.splice(i, 1); }
    }
  }
  document.getElementById('stat-stage').textContent = 'Fase ' + stage + '/' + totalStages;
  document.getElementById('stat-hp').textContent = 'HP: ' + Math.round(P.hp);
  document.getElementById('stat-score').textContent = 'Puntos: ' + score;
  let ext = hintText;
  if (S.mode === 'carrera' || S.mode === 'tanques' || S.mode === 'naval' || S.mode === 'drift') ext = (S.mode==='carrera'?'Vuelta ' + lap + '/' + totalLaps + ' · ':'') + (S.mode==='drift'?'Drift ' + Math.round(driftScore) + ' · ':'') + Math.round(Math.abs(P.carSpeed)*6.5) + ' km/h';
  else if (S.mode === 'deportes' || S.mode === 'tenis') ext = 'Marcador ' + goalScorePlayer + ' - ' + goalScoreAi;
  else if (S.mode === 'ritmo') ext = 'Combo x' + rhythmCombo + ' · ' + rhythmHits + '/' + rhythmTarget;
  else if (S.mode === 'runner') ext = Math.round(runnerDist) + '/' + runnerTarget + ' m';
  else if (S.mode === 'simulacion') ext = 'Cosecha ' + plotsDone + '/6';
  else if (S.mode === 'cocina') ext = 'Platos ' + ordersDone + '/4';
  else if (S.mode === 'golf') ext = 'Golpes: ' + golfStrokes;
  else if (S.mode === 'gestion') ext = 'Oro: ' + Math.floor(cityGold) + ' · Edificios ' + buildingsBuilt + '/4';
  else if (S.mode === 'pesca') ext = 'Peces ' + fishCaught + '/' + fishNodes.length;
  else if (S.mode === 'cartas') ext = 'Maná: ' + Math.floor(cardMana) + '/10 · Líder ' + (enemyLeader?Math.max(0,Math.round(enemyLeader.hp)):0);
  else if (S.mode === 'minijuegos') ext = 'Aros ' + partyRingsDone + '/' + partyRings.length;
  else if (S.mode === 'skate') ext = 'Combo x' + trickCombo;
  else if (S.mode === 'aventura-grafica') ext = 'Pistas ' + cluesDone + '/5';
  else if (S.mode === 'moba' && enemyNexus) ext = 'Nexus ' + Math.max(0, Math.round(enemyNexus.hp));
  else if (S.mode === 'battle-royale') ext = 'Zona ' + Math.round(stormRadius) + 'm';
  else if (S.mode === 'construccion') ext = 'Bloques: ' + blocksInv + ' · Balizas ' + relics.filter(r=>r.ok).length + '/' + relics.length;
  else if (S.mode === 'snake3d') ext = 'Serpiente: ' + (snakeSegs.length + 1) + '/16';
  else if (S.mode === 'pinball') ext = 'Pinball: ' + Math.round(pinballScore) + '/1500';
  else if (S.mode === 'bowling') ext = 'Bolos: ' + pinsDown + '/10';
  else if (S.mode === 'boxeo') ext = 'KO Ring · Rivales ' + enemies.filter(e=>e.alive).length;
  else if (S.mode === 'paracaidas') ext = 'Altitud: ' + Math.max(0, Math.round(P.y)) + ' m · Aros ' + relics.filter(r=>r.ok).length + '/' + relics.length;
  else if (S.mode === 'submarino') ext = 'Prof: ' + Math.max(0, Math.round((12 - P.y)*3)) + 'm';
  else if (S.mode === 'alpinismo') ext = 'Altura: ' + Math.max(0, Math.round(climbMeters)) + ' m';
  else if (S.mode === 'tren') ext = 'Velocidad: ' + Math.round(trainSpeed*4) + ' km/h · Vía ' + (trainTrack+1);
  else if (S.mode === 'caballos') ext = 'Vallas: ' + hurdlesCleared + '/6';
  else if (S.mode === 'ajedrez3d') ext = 'Ajedrez: Capturas ' + chessCaptures + '/4';
  else if (S.mode === 'looter-shooter' || S.mode === 'roguelike-looter') ext = 'Arma Tier ' + weaponTier + ' · Botín ' + lootCollected;
  else if (S.mode === 'rts' || S.mode === 'estrategia-4x') ext = 'Energía ' + Math.floor(rtsEnergy) + ' · Sectores ' + captureBases.filter(b=>b.captured).length + '/' + captureBases.length;
  else if (S.mode === 'mmorpg') ext = 'Grupo ' + allySummons.length + ' · Nvl ' + rpgLevel;
  else if (S.mode === 'survival-horror') ext = 'Linterna ' + Math.round(lanternBattery) + '%';
  else if (S.mode === 'couch-coop') ext = 'J1 ' + Math.round(P.hp) + ' · J2 ' + Math.round(P2.hp);
  document.getElementById('stat-extra').textContent = ext;

  if (state !== 'playing' && !endTriggered) {
    endTriggered = true;
    const trig = state === 'won' ? 'victoria' : 'gameover';
    const q = (LC.slots || []).filter(sl => sl.trigger === trig);
    if (q.length) { slotQueue = q.slice(1); activeSlot = q[0]; phase = 'cutscene'; renderOverlay(); }
    else if (state === 'won' && LC.autoPlayCreditsOnWin) { phase = 'credits'; renderOverlay(); }
    else {
      const b = document.getElementById('banner'); b.style.display = 'flex';
      document.getElementById('b-title').textContent = state === 'won' ? 'Completado' : 'Derrota';
      document.getElementById('b-sub').textContent = 'Puntos: ' + score + ' · Pulsa R';
    }
  }
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
</script>
</body>
</html>`;
}

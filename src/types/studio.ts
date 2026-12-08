export type StudioMode =
  | "hub"
  | "graphic"
  | "video"
  | "campaign"
  | "webtoon"
  | "pixel2d"
  | "artforge"
  | "scene3d"
  | "ultraforge"
  | "narraforge"
  | "calicoforge"
  | "musica"
  | "mundoforge"
  | "tiempoforge"
  | "motorforge"
  | "oficioforge"
  | "ojos"
  | "gitforge"
  | "forjasparty"
  | "library";

export type SocialFormatId =
  | "IG_45"
  | "FEED_11"
  | "REEL_916"
  | "VIDEO_169"
  | "DISPLAY_1610";

export interface FormatSpec {
  id: SocialFormatId;
  label: string;
  shortLabel: string;
  width: number;
  height: number;
  platforms: string;
}

export const SOCIAL_FORMATS: Record<SocialFormatId, FormatSpec> = {
  IG_45: {
    id: "IG_45",
    label: "Instagram Post 4:5",
    shortLabel: "4:5",
    width: 1080,
    height: 1350,
    platforms: "Instagram · LinkedIn",
  },
  FEED_11: {
    id: "FEED_11",
    label: "Cuadrado 1:1",
    shortLabel: "1:1",
    width: 1080,
    height: 1080,
    platforms: "Feed · Meta Ads",
  },
  REEL_916: {
    id: "REEL_916",
    label: "Vertical 9:16",
    shortLabel: "9:16",
    width: 1080,
    height: 1920,
    platforms: "Reels · TikTok · Shorts",
  },
  VIDEO_169: {
    id: "VIDEO_169",
    label: "Panorámico 16:9",
    shortLabel: "16:9",
    width: 1920,
    height: 1080,
    platforms: "YouTube · Web · LinkedIn",
  },
  DISPLAY_1610: {
    id: "DISPLAY_1610",
    label: "Display / X 16:10",
    shortLabel: "16:10",
    width: 1600,
    height: 1000,
    platforms: "X · Display Ads",
  },
};

export type EditorialPaletteId =
  | "obsidiana"
  | "papel"
  | "grafito"
  | "monocromo"
  | "terracota"
  | "noche"
  | "linea-clara"
  | "manga-tinta"
  | "noir-cine"
  | "bauhaus"
  | "brutalismo"
  | "sepia-archivo"
  | "verde-mineral"
  | "cobalto-marfil"
  | "cromo-oscuro"
  | "pergamino"
  | "cyber-neon"
  | "revista-moda"
  | "botanica-organica"
  | "retro-arcade";

export interface EditorialPalette {
  id: EditorialPaletteId;
  name: string;
  category: string;
  bgStart: string;
  bgEnd: string;
  ink: string;
  mutedInk: string;
  accent: string;
  surface: string;
}

export const EDITORIAL_PALETTES: Record<EditorialPaletteId, EditorialPalette> = {
  obsidiana: {
    id: "obsidiana",
    name: "Obsidiana & Latón",
    category: "Editorial",
    bgStart: "#0B0C10",
    bgEnd: "#161820",
    ink: "#F4F4F5",
    mutedInk: "#A1A1AA",
    accent: "#C8A464",
    surface: "#181B24",
  },
  papel: {
    id: "papel",
    name: "Papel Editorial",
    category: "Editorial",
    bgStart: "#F4F1EA",
    bgEnd: "#E6E0D3",
    ink: "#141413",
    mutedInk: "#57534E",
    accent: "#1C1917",
    surface: "#FAF8F3",
  },
  grafito: {
    id: "grafito",
    name: "Grafito Técnico",
    category: "Técnica",
    bgStart: "#181B22",
    bgEnd: "#101217",
    ink: "#F8FAFC",
    mutedInk: "#94A3B8",
    accent: "#6C8EEF",
    surface: "#222631",
  },
  monocromo: {
    id: "monocromo",
    name: "Monocromo Puro",
    category: "Minimal",
    bgStart: "#060607",
    bgEnd: "#121215",
    ink: "#FFFFFF",
    mutedInk: "#8E8E93",
    accent: "#E4E4E7",
    surface: "#18181B",
  },
  terracota: {
    id: "terracota",
    name: "Tinta & Terracota",
    category: "Editorial",
    bgStart: "#151110",
    bgEnd: "#231B18",
    ink: "#F6F1EB",
    mutedInk: "#B8AAA0",
    accent: "#D16D4A",
    surface: "#2B211E",
  },
  noche: {
    id: "noche",
    name: "Azul Noche",
    category: "Cinematográfico",
    bgStart: "#07101E",
    bgEnd: "#0F1E36",
    ink: "#F1F5F9",
    mutedInk: "#94A3B8",
    accent: "#7AA2F7",
    surface: "#13233F",
  },
  "linea-clara": {
    id: "linea-clara",
    name: "Línea Clara Europea",
    category: "Cómic",
    bgStart: "#F6EFE2",
    bgEnd: "#EAE0CE",
    ink: "#161514",
    mutedInk: "#5C5449",
    accent: "#B83A2D",
    surface: "#FBF7EF",
  },
  "manga-tinta": {
    id: "manga-tinta",
    name: "Manga Tinta 1-Bit",
    category: "Cómic",
    bgStart: "#F8F8F6",
    bgEnd: "#E6E6E2",
    ink: "#09090B",
    mutedInk: "#52525B",
    accent: "#18181B",
    surface: "#FFFFFF",
  },
  "noir-cine": {
    id: "noir-cine",
    name: "Noir Cinematográfico",
    category: "Cinematográfico",
    bgStart: "#040507",
    bgEnd: "#101319",
    ink: "#EAECEF",
    mutedInk: "#858D99",
    accent: "#D97706",
    surface: "#141820",
  },
  bauhaus: {
    id: "bauhaus",
    name: "Bauhaus Industrial",
    category: "Arquitectura",
    bgStart: "#EFECE4",
    bgEnd: "#DFDBD0",
    ink: "#111111",
    mutedInk: "#4E4C46",
    accent: "#21469A",
    surface: "#F7F5F0",
  },
  brutalismo: {
    id: "brutalismo",
    name: "Brutalismo Cemento",
    category: "Arquitectura",
    bgStart: "#1C1D20",
    bgEnd: "#27292E",
    ink: "#F5F5F4",
    mutedInk: "#A8A29E",
    accent: "#E11D48",
    surface: "#2F3238",
  },
  "sepia-archivo": {
    id: "sepia-archivo",
    name: "Archivo Sepia",
    category: "Editorial",
    bgStart: "#221C16",
    bgEnd: "#14100C",
    ink: "#EFE5D5",
    mutedInk: "#A89984",
    accent: "#D4A373",
    surface: "#2D251E",
  },
  "verde-mineral": {
    id: "verde-mineral",
    name: "Verde Mineral",
    category: "Editorial",
    bgStart: "#0B1612",
    bgEnd: "#12241D",
    ink: "#ECF3EF",
    mutedInk: "#8DA399",
    accent: "#8FB996",
    surface: "#172D24",
  },
  "cobalto-marfil": {
    id: "cobalto-marfil",
    name: "Cobalto & Marfil",
    category: "Editorial",
    bgStart: "#0D1B3E",
    bgEnd: "#071026",
    ink: "#F7F5EE",
    mutedInk: "#9DB0D4",
    accent: "#E8C568",
    surface: "#142654",
  },
  "cromo-oscuro": {
    id: "cromo-oscuro",
    name: "Cromo Oscuro Tech",
    category: "Técnica",
    bgStart: "#0A0D12",
    bgEnd: "#151B26",
    ink: "#E2E8F0",
    mutedInk: "#7A899E",
    accent: "#38BDF8",
    surface: "#1A2230",
  },
  pergamino: {
    id: "pergamino",
    name: "Pergamino Clásico",
    category: "Cómic",
    bgStart: "#EDE3CE",
    bgEnd: "#DDD0B5",
    ink: "#231B12",
    mutedInk: "#665744",
    accent: "#7C2D12",
    surface: "#F6EFE0",
  },
  "cyber-neon": {
    id: "cyber-neon",
    name: "Ciber Neón",
    category: "Técnica",
    bgStart: "#080716",
    bgEnd: "#160F33",
    ink: "#F4F8FF",
    mutedInk: "#9B9EC4",
    accent: "#22D3EE",
    surface: "#15122B",
  },
  "revista-moda": {
    id: "revista-moda",
    name: "Revista Alta Moda",
    category: "Editorial",
    bgStart: "#F9F5F2",
    bgEnd: "#EDE4DE",
    ink: "#161213",
    mutedInk: "#716266",
    accent: "#BE185D",
    surface: "#FFFFFF",
  },
  "botanica-organica": {
    id: "botanica-organica",
    name: "Botánica Orgánica",
    category: "Editorial",
    bgStart: "#131C16",
    bgEnd: "#1D2B21",
    ink: "#F4F6EE",
    mutedInk: "#9DAE9E",
    accent: "#A3B18A",
    surface: "#233328",
  },
  "retro-arcade": {
    id: "retro-arcade",
    name: "Arcade Retro 8-Bit",
    category: "Cómic",
    bgStart: "#0B061A",
    bgEnd: "#190C38",
    ink: "#FFFDF5",
    mutedInk: "#A7A2C8",
    accent: "#FACC15",
    surface: "#1E1142",
  },
};

export type SlideLayoutId =
  | "editorial-split"
  | "portada"
  | "ficha-producto"
  | "cita"
  | "foto-pura"
  | "cartel"
  | "magazine-cover"
  | "data-spec"
  | "comparison-2col"
  | "minimal-poster";

export type FontStyleId =
  | "editorial"
  | "geometric"
  | "impact"
  | "technical"
  | "comic"
  | "condensed"
  | "humanist"
  | "brutalist"
  | "classic-serif"
  | "retro-pixel";

export type MotionPresetId =
  | "none"
  | "zoom-in"
  | "zoom-out"
  | "pan-right"
  | "editorial-rise";

export type TransitionId = "cut" | "fade";

export interface ImageGrade {
  scale: number;
  offsetX: number;
  offsetY: number;
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  scrim: number;
  grain: number;
}

export type SlideLayerKind = "rect" | "circle" | "badge" | "line" | "text" | "image";

export interface SlideLayer {
  id: string;
  name: string;
  kind: SlideLayerKind;
  x: number; // normalized center X (0..1)
  y: number; // normalized center Y (0..1)
  w: number; // normalized width (0..1)
  h: number; // normalized height (0..1)
  rotation?: number; // degrees (-180..180)
  opacity?: number; // 0..1
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  borderRadius?: number;
  text?: string;
  textColor?: string;
  fontSize?: number; // normalized to canvas width
  fontWeight?: "500" | "700" | "800";
  mediaId?: string;
  hidden?: boolean;
  locked?: boolean;
}

export interface SlideItem {
  id: string;
  role: string;
  layout: SlideLayoutId;
  kicker: string;
  headline: string;
  body: string;
  cta: string;
  subtitle: string;
  paletteOverride?: EditorialPaletteId | "";
  customBg?: string;
  customInk?: string;
  customAccent?: string;
  headlineScale: number;
  lineHeight: number;
  align: "left" | "center" | "right";
  mediaId?: string;
  grade: ImageGrade;
  durationSec: number;
  motion: MotionPresetId;
  transition: TransitionId;
  layers?: SlideLayer[];
}

export type BubbleType =
  | "dialogue"
  | "narration"
  | "thought"
  | "shout"
  | "whisper"
  | "electronic"
  | "sfx";
export type BubbleTail =
  | "none"
  | "bottom-left"
  | "bottom-right"
  | "top-left"
  | "top-right";
export type BubbleTheme =
  | "light"
  | "dark"
  | "translucent"
  | "comic-yellow"
  | "cyber-cyan";

export interface WebtoonBubble {
  id: string;
  type: BubbleType;
  text: string;
  speaker?: string;
  x: number;
  y: number;
  widthRatio: number;
  tail: BubbleTail;
  theme: BubbleTheme;
  fontSize: number;
  rotation?: number;
}

export type PanelFrameStyle =
  | "full-bleed"
  | "editorial-frame"
  | "cinema-219"
  | "double-border"
  | "spacer"
  | "ink-brush";

export type ComicPanelLayout =
  | "single"
  | "two-horizontal"
  | "two-vertical"
  | "three-strip"
  | "manga-l"
  | "calico-split"
  | "four-grid"
  | "splash";

export type ComicScreentone = "none" | "halftone" | "crosshatch" | "lines";
export type ComicSpeedLines = "none" | "radial" | "horizontal";
export type ComicSceneMood =
  | "none"
  | "urban"
  | "cyber"
  | "duel"
  | "cosmos"
  | "interior"
  | "fantasy"
  | "horror"
  | "comedy";

export type WebtoonFilterId =
  | "none"
  | "bw-contrast"
  | "noir-cold"
  | "sepia-editorial"
  | "manga-ink"
  | "calico-cyber"
  | "linea-clara"
  | "comic-vibrant"
  | "horror-ink";

export type WebtoonActorArchetype =
  | "hero-visor"
  | "operative"
  | "detective"
  | "cyborg"
  | "executive"
  | "silhouette";

export type WebtoonActorPose =
  | "idle"
  | "action"
  | "point"
  | "crossed"
  | "fall"
  | "sit";

export type WebtoonActorExpression =
  | "neutral"
  | "angry"
  | "shocked"
  | "smirk"
  | "visor-glow";

export type WebtoonActorAnim =
  | "none"
  | "bob"
  | "slide-left"
  | "slide-right"
  | "shake"
  | "zoom";

export interface WebtoonActor {
  id: string;
  name: string;
  archetype: WebtoonActorArchetype;
  pose: WebtoonActorPose;
  expression: WebtoonActorExpression;
  primaryColor: string;
  accentColor: string;
  skinColor: string;
  x: number;
  y: number;
  scale: number;
  flipX?: boolean;
  anim?: WebtoonActorAnim;
}

export interface WebtoonPanel {
  id: string;
  title: string;
  heightRatio: number;
  frameStyle: PanelFrameStyle;
  panelLayout?: ComicPanelLayout;
  mediaId?: string;
  subMediaIds?: (string | undefined)[];
  screentone?: ComicScreentone;
  speedLines?: ComicSpeedLines;
  comicMood?: ComicSceneMood;
  grade: ImageGrade;
  actors?: WebtoonActor[];
  bubbles: WebtoonBubble[];
  captionNote?: string;
  durationSec?: number;
  cameraMotion?: "static" | "zoom-in" | "pan-left" | "pan-right";
  sfxName?: string;
  voiceScript?: string;
}

export interface WebtoonEpisode {
  title: string;
  stylePresetId?: string;
  width: number;
  gutterPx: number;
  backdropColor: string;
  filter: WebtoonFilterId;
  paperGrain?: number;
  panels: WebtoonPanel[];
}

export interface NetworkCopy {
  network: string;
  hook: string;
  body: string;
  cta: string;
  hashtags: string;
}

export interface CampaignBrief {
  name: string;
  brand: string;
  handle: string;
  product: string;
  audience: string;
  valueProp: string;
  tone: string;
  cta: string;
  networks: string[];
}

export interface VideoSettings {
  format: SocialFormatId;
  fps: 24 | 30;
  burnSubtitles: boolean;
  subtitleStyle: "bar" | "centered" | "minimal";
  audioMediaId?: string;
  audioName?: string;
  audioVolume: number;
  voiceOffsetSec?: number;
  voiceMuted?: boolean;
  musicMediaId?: string;
  musicName?: string;
  musicVolume?: number;
  musicOffsetSec?: number;
  musicMuted?: boolean;
  bgVideoMediaId?: string;
  bgVideoName?: string;
  bgVideoMuted: boolean;
  voiceName: "Kore" | "Charon" | "Fenrir" | "Puck" | "Zephyr";
  voiceStyle: string;
}

export type Scene3DPresetId = "podium" | "monolith" | "atelier" | "kinetic";
export type Scene3DMotionId =
  | "orbit"
  | "manual"
  | "travelling"
  | "sweep"
  | "crane";
export type Scene3DLightingMood =
  | "studio"
  | "warm-brass"
  | "noir-rim"
  | "daylight";
export type Scene3DShapeKind =
  | "box"
  | "sphere"
  | "cylinder"
  | "cone"
  | "torus"
  | "capsule"
  | "plane"
  | "extrude"
  | "lathe"
  | "gear"
  | "spring"
  | "terrain"
  | "rock"
  | "glb";

export type ProceduralTextureKind =
  | ""
  | "concrete"
  | "marble"
  | "wood"
  | "metal"
  | "brick"
  | "obsidian"
  | "crystal"
  | "gold"
  | "sand"
  | "tech"
  | "rock"
  | "ice";

export interface Scene3DObjectSpec {
  id: string;
  name: string;
  kind: Scene3DShapeKind;
  x: number;
  y: number;
  z: number;
  scale: number;
  rotX?: number;
  rotY: number;
  rotZ?: number;
  color: string;
  metalness: number;
  roughness: number;
  emissive: string;
  textureKind?: ProceduralTextureKind;
  params?: Record<string, number | string>;
  glbMediaId?: string;
  glbName?: string;
}

export type Game3DMode =
  | "plataformas"
  | "fps"
  | "arena"
  | "fisica"
  | "carrera"
  | "exploracion"
  | "defensa"
  | "sigilo"
  | "supervivencia"
  | "horror"
  | "parkour"
  | "jefe"
  | "rpg"
  | "lucha"
  | "vuelo"
  | "deportes"
  | "puzle"
  | "estrategia"
  | "ritmo"
  | "metroidvania"
  | "construccion"
  | "roguelike"
  | "battle-royale"
  | "moba"
  | "hack-slash"
  | "shootemup"
  | "runner"
  | "simulacion"
  | "aventura-grafica"
  | "arcade"
  | "tactico"
  | "tanques"
  | "mecha"
  | "naval"
  | "skate"
  | "golf"
  | "zombis"
  | "cocina"
  | "minijuegos"
  | "cartas"
  | "gestion"
  | "francotirador"
  | "pesca"
  | "snake3d"
  | "pinball"
  | "bowling"
  | "drift"
  | "boxeo"
  | "tenis"
  | "paracaidas"
  | "submarino"
  | "alpinismo"
  | "tren"
  | "caballos"
  | "ajedrez3d"
  | "tps"
  | "looter-shooter"
  | "roguelike-looter"
  | "accion-aventura"
  | "mmorpg"
  | "survival-horror"
  | "rts"
  | "estrategia-4x"
  | "couch-coop";

export type Game3DTrackShape =
  | "circuit-oval"
  | "technical-gp"
  | "straight-drag"
  | "figure-eight"
  | "rally-offroad";

export type Game3DBiome =
  | "bosque"
  | "ciudad"
  | "volcan"
  | "espacio"
  | "desierto"
  | "nieve"
  | "industrial"
  | "oceano"
  | "selva"
  | "ciberpunk"
  | "ruinas"
  | "abismo";

export type Game3DQuality = "balanced" | "high";

export type Game3DTerrainType =
  | "hills"
  | "plains"
  | "craters"
  | "island"
  | "rough";

export type Game3DWeapon = "bala" | "escopeta" | "plasma" | "cohete";

export type GameMusicPreset =
  | "none"
  | "minimal"
  | "electro"
  | "epic"
  | "ambient"
  | "synthwave"
  | "rock"
  | "chiptune"
  | "lofi"
  | "noir";

export type GameCutsceneRole =
  | "intro"
  | "cinematica"
  | "dialogo"
  | "tutorial"
  | "carga"
  | "final"
  | "creditos";

export type GameCutsceneTrigger =
  | "inicio"
  | "nivel"
  | "victoria"
  | "gameover"
  | "manual";

export type GameCutsceneSource =
  | "texto"
  | "media"
  | "webtoon"
  | "narraforge"
  | "creditos";

export interface GameCutsceneSlot {
  id: string;
  title: string;
  role: GameCutsceneRole;
  trigger: GameCutsceneTrigger;
  levelIndex?: number;
  sourceType: GameCutsceneSource;
  mediaId?: string;
  text?: string;
  speaker?: string;
  autoAdvanceSec?: number;
  allowSkip?: boolean;
}

export interface GameStartMenuConfig {
  enabled: boolean;
  headline: string;
  subtitle: string;
  tagline: string;
  ctaLabel: string;
  bgMediaId?: string;
  bgColor?: string;
  accentColor?: string;
  showControlsHelp: boolean;
}

export interface GameLifecycleConfig {
  startMenu: GameStartMenuConfig;
  slots: GameCutsceneSlot[];
  creditsLines: string[];
  endingSummary: string;
  autoPlayCreditsOnWin: boolean;
}

export interface Game3DSpec {
  title: string;
  mode: Game3DMode;
  biome: Game3DBiome;
  quality: Game3DQuality;
  terrainType: Game3DTerrainType;
  worldSize: number;
  heightScale: number;
  waterEnabled: boolean;
  playerSpeed: number;
  playerJump: number;
  doubleJump: boolean;
  weapon: Game3DWeapon;
  enemyCount: number;
  enemyShootRatio: number;
  collectibleCount: number;
  structureCount: number;
  structureMaterial: "wood" | "stone" | "metal" | "glass" | "mixed";
  includeCustomObjects: boolean;
  musicPreset: GameMusicPreset;
  sfxEnabled: boolean;
  seed: number;
  trackShape?: Game3DTrackShape;
  levelCount?: number;
  winCondition?: "auto" | "score" | "survive" | "collect";
  gravityScale?: number;
  npcCount?: number;
  dialogueLines?: string[];
  lifecycle?: GameLifecycleConfig;
}

export interface Scene3DSettings {
  workspaceTab?: "modeler" | "game3d" | "roundtable";
  preset: Scene3DPresetId;
  format: SocialFormatId;
  lightingMood: Scene3DLightingMood;
  cameraMotion: Scene3DMotionId;
  durationSec: number;
  accentColor: string;
  backdropColor: string;
  exposure: number;
  customObjects: Scene3DObjectSpec[];
  gameSpec?: Game3DSpec;
}

export type Pixel2DGameMode =
  | "platformer"
  | "topdown"
  | "shooter"
  | "rpg"
  | "survivor"
  | "arcade"
  | "metroidvania"
  | "beatemup"
  | "puzzle"
  | "stealth"
  | "runner"
  | "racing2d"
  | "fighting"
  | "towerdefense"
  | "roguelike"
  | "bossrush"
  | "sports2d"
  | "farming"
  | "snake2d"
  | "tetris2d"
  | "pinball2d"
  | "rhythm2d"
  | "match3"
  | "cards2d";

export interface Pixel2DSpriteFrame {
  id: string;
  pixels: string[];
}

export interface Pixel2DSprite {
  id: string;
  name: string;
  size: 16 | 32;
  fps: number;
  frames: Pixel2DSpriteFrame[];
}

export interface Pixel2DSpriteRoles {
  playerId?: string;
  enemyId?: string;
  bossId?: string;
  coinId?: string;
}

export type GameRule2DTrigger =
  | "collect_gems"
  | "defeat_enemies"
  | "touch_key"
  | "reach_npc"
  | "timer_sec";

export type GameRule2DAction =
  | "open_goal"
  | "grant_shield"
  | "bonus_score"
  | "show_dialogue"
  | "win_game";

export interface GameRule2D {
  id: string;
  label: string;
  trigger: GameRule2DTrigger;
  threshold: number;
  action: GameRule2DAction;
  payload?: string;
}

export interface Pixel2DLevel {
  id: string;
  name: string;
  gridCols: number;
  gridRows: number;
  tiles: number[];
  decorTiles?: number[];
  spawn: { col: number; row: number };
  parallaxTheme?: "obsidiana" | "ciudad" | "industrial" | "espacio" | "selva" | "caldera";
  bgColor?: string;
  solidColor?: string;
  accentColor?: string;
  rpgDialogues?: string[];
  introText?: string;
}

export interface Pixel2DProjectData {
  title: string;
  mode: Pixel2DGameMode;
  gridCols: number;
  gridRows: number;
  tiles: number[];
  decorTiles?: number[];
  spawn: { col: number; row: number };
  levels?: Pixel2DLevel[];
  activeLevelIdx?: number;
  gravity: number;
  moveSpeed: number;
  jumpForce: number;
  doubleJump?: boolean;
  dashEnabled?: boolean;
  hasWeapon?: boolean;
  musicEnabled?: boolean;
  parallaxTheme?: "obsidiana" | "ciudad" | "industrial" | "espacio" | "selva" | "caldera";
  rpgDialogues?: string[];
  bgColor: string;
  solidColor: string;
  accentColor: string;
  activeSpriteId: string;
  spriteRoles?: Pixel2DSpriteRoles;
  gameRules?: GameRule2D[];
  palette: string[];
  sprites: Pixel2DSprite[];
  lifecycle?: GameLifecycleConfig;
}

export interface NarraSceneNode {
  id: string;
  act: number;
  chapter?: number;
  title: string;
  location: string;
  summary: string;
  script: string;
  dialogueSpeaker?: string;
  dialogueLine?: string;
  choices?: string[];
}

export interface NarraCharacter {
  id: string;
  name: string;
  role: string;
  archetype: string;
  motivation: string;
}

export interface NarraForgeProject {
  title: string;
  genre: string;
  literaryStyle?: string;
  targetMinutes?: number;
  premise: string;
  synopsis: string;
  fullText: string;
  characters: NarraCharacter[];
  scenes: NarraSceneNode[];
}

export interface MusicTrackSpec {
  id: string;
  label: string;
  wave: "kick" | "snare" | "hat" | "bass" | "lead" | "arp";
  midiNotes: number[];
  pattern: number[]; // length 16 (0 or 1..127)
  muted?: boolean;
  volume?: number; // 0..1.5 mix level
  exactPitch?: boolean;
}

export interface MusicSequencerProject {
  title: string;
  style:
    | "minimal"
    | "urbana"
    | "electro"
    | "epica"
    | "cinematografica"
    | "synthwave"
    | "lofi"
    | "rock"
    | "jazz"
    | "techno"
    | "ambient"
    | "chiptune"
    | "trap"
    | "folk";
  bpm: number;
  steps: number; // 16
  activePatternId?: string;
  patterns?: Record<string, number[][]>; // Pattern A, B, C, D: rows = tracks, cols = 16 steps
  arrangement?: string[]; // Sequence e.g. ["A","A","B","C","A","D"]
  tracks: MusicTrackSpec[];
}

export interface MundoEntry {
  id: string;
  name: string;
  kind: "personaje" | "lugar" | "faccion" | "artefacto" | "regla";
  owner: string;
  value: string;
  lore: string;
  status: "pendiente" | "integrado";
}

export interface TiempoEvent {
  id: string;
  date: string;
  time: string;
  text: string;
  channel: string;
  done: boolean;
}

export interface MotorWebappData {
  topic: string;
  subtitle?: string;
  audience: string;
  stepsText: string;
  ctaLabel: string;
  contactInfo?: string;
  accentColor?: string;
  theme: "dark" | "paper";
  templateKind?: "guia" | "calculadora" | "quiz" | "rutina" | "landing" | "portfolio";
}

export interface OficioDocData {
  docType: "recepcion" | "brief" | "presupuesto" | "entrega" | "factura" | "cv-propuesta";
  title: string;
  issuerName?: string;
  issuerTaxId?: string;
  client: string;
  date: string;
  body: string;
  items: { desc: string; qty: number; price: number }[];
  notes: string;
  taxRate?: number;
  irpfRate?: number;
}

export type AiProviderId =
  | "gemini"
  | "openai"
  | "anthropic"
  | "groq"
  | "deepseek"
  | "mdv-router"
  | "ollama"
  | "lmstudio"
  | "custom-local";

export type AiTargetMode =
  | "graphic"
  | "video"
  | "scene3d"
  | "game3d"
  | "pixel2d"
  | "webtoon"
  | "calicoforge"
  | "narraforge"
  | "copy"
  | "musica"
  | "mundoforge"
  | "tiempoforge"
  | "motorforge"
  | "oficioforge"
  | "empleo-pack";

export interface AiStudioSettings {
  provider: AiProviderId;
  model: string;
  localEndpoint: string;
  customSystemTone: string;
  marDeVidrioAgentName: string;
  googleFirstFallback?: boolean;
  mdvPreferProvider?: string;
  mdvLocalOnly?: boolean;
}

export interface GitSnapshotItem {
  id: string;
  message: string;
  createdAt: string;
  summary: string;
  projectJson: string;
}

export interface CalicoCharacter {
  id: string;
  name: string;
  archetype:
    | "calico"
    | "chibi-hero"
    | "weird-neighbor"
    | "boss"
    | "operative"
    | "robot-chibi"
    | "wizard"
    | "alien";
  primaryColor: string;
  secondaryColor?: string;
  expression: "neutral" | "angry" | "laugh" | "shocked" | "yelling";
  prop?: "none" | "cape" | "glasses" | "coffee" | "wrench" | "helmet";
}

export interface CalicoSkit {
  id: string;
  title: string;
  durationSec: number;
  bgSetting:
    | "calle"
    | "bar"
    | "oficina"
    | "estudio"
    | "azotea"
    | "cosmos"
    | "mazmorra"
    | "estadio"
    | "laboratorio"
    | "playa";
  dialogueSpeaker: string;
  dialogueText: string;
  secondarySpeaker?: string;
  secondaryDialogue?: string;
  soundEffect: "boom" | "boing" | "slap" | "laser" | "none";
  mouthShape?: "auto" | "closed" | "open-o" | "wide-e" | "flat";
  fxText?: string;
  cameraZoom?: number;
  cameraZoomEnd?: number;
  cameraPanX?: number; // normalized (-0.2..0.2)
  charAXStart?: number; // normalized X (0.1..0.9)
  charAXEnd?: number; // normalized X (0.1..0.9)
  charBXStart?: number; // normalized X (0.1..0.9)
  charBXEnd?: number; // normalized X (0.1..0.9)
  charactersInScene?: string[];
  spriteDecorId?: string;
}

export interface CalicoEpisode {
  title: string;
  episodeNumber: number;
  fps?: number;
  width?: number;
  height?: number;
  styleTag?: string;
  musicMediaId?: string;
  musicVolume?: number;
  characters: CalicoCharacter[];
  skits: CalicoSkit[];
}

export interface ForgeSuiteData {
  narraforge: NarraForgeProject;
  music: MusicSequencerProject;
  mundo: {
    worldName: string;
    era: string;
    entries: MundoEntry[];
  };
  tiempo: {
    notes: string;
    events: TiempoEvent[];
  };
  motor: MotorWebappData;
  oficio: OficioDocData;
  gitSnapshots: GitSnapshotItem[];
  calicoforge?: CalicoEpisode;
}

export interface LogoSettings {
  mediaId?: string;
  position: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  scale: number;
  opacity: number;
}

export type UiThemeId = "forja-pro" | "pastel-cozy" | "neon-pop" | "editorial-claro";

export type ForjasLobbyThemeId =
  | "station"
  | "pastel-plaza"
  | "neon-stage"
  | "garden-atelier";

export interface ForjasPartyState {
  playerName: string;
  armorColor: string;
  accentColor: string;
  visorColor: string;
  finish: "matte" | "metallic" | "chrome";
  crestStyle: "standard" | "commander" | "antenna" | "crown";
  backpackStyle: "thruster" | "reactor" | "cape-pack" | "none";
  avatarStyle?:
    | "armor"
    | "casual"
    | "glam"
    | "sporty"
    | "streetwear"
    | "jacket"
    | "ninja"
    | "cyber-coat"
    | "suit"
    | "knight";
  headStyle?: "helmet" | "face";
  facePreset?: "cute" | "cool" | "determined" | "wink";
  facialHair?: "none" | "stubble" | "goatee" | "beard";
  skinColor?: string;
  hairStyle?:
    | "none"
    | "long-waves"
    | "ponytail"
    | "twin-buns"
    | "bob"
    | "spiky"
    | "fade"
    | "mohawk"
    | "curtains"
    | "afro"
    | "samurai-bun"
    | "cap-hair";
  hairColor?: string;
  accessory?:
    | "none"
    | "glasses"
    | "cat-ears"
    | "bow"
    | "tiara"
    | "headphones"
    | "cap"
    | "beanie"
    | "horns"
    | "wings"
    | "katana"
    | "visor-shades";
  petKind?:
    | "none"
    | "cat"
    | "bunny"
    | "fox"
    | "star-drone"
    | "dog"
    | "wolf"
    | "dragon"
    | "panda"
    | "robo-pup"
    | "owl";
  lobbyTheme?: ForjasLobbyThemeId;
  unlockedItems?: string[];
  points: number;
  completedPortalIds: string[];
  bestScores: Record<string, number>;
}

export interface PubliForgeProject {
  app: "publiforge";
  version: 2;
  updatedAt: string;
  uiTheme?: UiThemeId;
  brief: CampaignBrief;
  graphic: {
    format: SocialFormatId;
    palette: EditorialPaletteId;
    fontStyle: FontStyleId;
    slides: SlideItem[];
    logo: LogoSettings;
  };
  video: VideoSettings;
  scene3d?: Scene3DSettings;
  pixel2d?: Pixel2DProjectData;
  forjasParty?: ForjasPartyState;
  webtoon: WebtoonEpisode;
  networkCopies: NetworkCopy[];
  forges?: ForgeSuiteData;
}

export interface MediaAsset {
  id: string;
  name: string;
  kind: "image" | "audio" | "video" | "model3d";
  mimeType: string;
  file: File;
  url: string;
  bitmap?: ImageBitmap;
  durationSec?: number;
}

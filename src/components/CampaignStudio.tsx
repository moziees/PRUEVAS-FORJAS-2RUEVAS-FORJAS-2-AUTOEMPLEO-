import { useRef, useState } from "react";
import { Check, Copy, FileUp, FolderOpen, Layers, Sparkles } from "lucide-react";
import { applyWebtoonStylePreset } from "../data/catalogs";
import {
  PRESET_PROJECTS,
  createBlankProject,
  defaultCalicoEpisode,
  defaultForgeSuite,
  defaultGame3D,
  defaultGrade,
  defaultScene3D,
  normalizeProject,
  uid,
} from "../data/presets";
import { unpackPortableProject } from "../engine/exporters";
import { AI_PROVIDER_META, runForgeAi } from "../engine/aiRouter";
import { MUSIC_STYLES } from "../engine/musicSynth";
import type {
  AiStudioSettings,
  BubbleType,
  CalicoCharacter,
  CalicoSkit,
  ComicPanelLayout,
  ComicSceneMood,
  ComicScreentone,
  ComicSpeedLines,
  Game3DMode,
  MediaAsset,
  MotorWebappData,
  MundoEntry,
  MusicSequencerProject,
  NetworkCopy,
  OficioDocData,
  Pixel2DGameMode,
  PubliForgeProject,
  SlideLayoutId,
  StudioMode,
  TiempoEvent,
} from "../types/studio";

interface CampaignStudioProps {
  project: PubliForgeProject;
  aiSettings: AiStudioSettings;
  onOpenAiModal: () => void;
  onReplaceProject: (
    next: PubliForgeProject,
    restoredAssets?: MediaAsset[]
  ) => void;
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  onNavigateStudio: (mode: StudioMode) => void;
  onResetWorkspace?: () => Promise<void>;
}

const NETWORKS = ["IG", "TIKTOK", "LINKEDIN", "YOUTUBE", "X", "WEB"];
const VALID_LAYOUTS: SlideLayoutId[] = [
  "editorial-split",
  "portada",
  "ficha-producto",
  "cita",
  "foto-pura",
  "cartel",
  "magazine-cover",
  "data-spec",
  "comparison-2col",
  "minimal-poster",
];

const BRIEF_PRESETS: {
  id: string;
  label: string;
  patch: {
    name: string;
    brand: string;
    handle: string;
    tone: string;
    product: string;
    audience: string;
    valueProp: string;
    networks: string[];
  };
}[] = [
  {
    id: "flash-series",
    label: "Serie Webtoon Flash",
    patch: {
      name: "Crónicas de Barrio Electrónico",
      brand: "Estudio Chispa Flash",
      handle: "@barrioelectronico",
      tone: "Sátira urbana ágil y humor absurdo",
      product: "Serie de capítulos cortos animados estilo Flash 2D con doblaje y gags rápidos.",
      audience: "Seguidores de animación web independiente y comedia española",
      valueProp: "Episodios semanales listos para YouTube y TikTok con reparto articulado propio.",
      networks: ["YOUTUBE", "TIKTOK", "IG", "X"],
    },
  },
  {
    id: "longform-epic",
    label: "Novela + Vídeo Largo",
    patch: {
      name: "El Archivo de los Mares Negros",
      brand: "Ediciones Meridian",
      handle: "@edicionesmeridian",
      tone: "Literario envolvente, cinematográfico y pausado",
      product: "Saga literaria de 150 capítulos con audiolibro ilustrado de 2 horas en YouTube.",
      audience: "Lectores de ciencia ficción, suspense marítimo y oyentes de relatos largos",
      valueProp: "Narrativa serializada de alto calado acompañada de piezas visuales y locución continua.",
      networks: ["YOUTUBE", "IG", "WEB"],
    },
  },
  {
    id: "indie-game",
    label: "Juego Indie 2D/3D",
    patch: {
      name: "Protocolo Némesis Zero",
      brand: "Red Forge Interactive",
      handle: "@redforgegames",
      tone: "Cyberpunk técnico, directo y energético",
      product: "Videojuego de acción táctica en 2D pixel art y arena 3D con banda sonora synthwave.",
      audience: "Jugadores indie de PC/Web, entusiastas retro-futuristas y speedrunners",
      valueProp: "Jugable en navegador al instante con sprites artesanales, 8 bancos musicales y lore completo.",
      networks: ["YOUTUBE", "TIKTOK", "X", "WEB"],
    },
  },
  {
    id: "editorial-launch",
    label: "Lanzamiento Editorial",
    patch: {
      name: "Colección Bruma & Acero",
      brand: "Atelier Nord",
      handle: "@ateliernord",
      tone: "Sobrio, arquitectónico y de alta precisión",
      product: "Sistema modular de diseño industrial y guía técnica interactiva para estudios creativos.",
      audience: "Directores de arte, diseñadores de producto y fundadores de estudios",
      valueProp: "Estética atemporal y flujo de producción unificado sin fricciones.",
      networks: ["IG", "LINKEDIN", "WEB"],
    },
  },
  {
    id: "horror-survival",
    label: "Horror & Supervivencia",
    patch: {
      name: "Faro del Abismo 1927",
      brand: "Umbral Studios",
      handle: "@umbralstudios",
      tone: "Inquietante, atmosférico, horror cósmico y suspense psicológico",
      product: "Experiencia interactiva 3D en niebla cerrada con linterna dinámica, sellos ocultos y relato sonoro.",
      audience: "Amantes del survival horror, ficción extraña y narrativa lovecraftiana",
      valueProp: "Inmersión sensorial con audio ambiental tenso y exploración en primera persona.",
      networks: ["YOUTUBE", "TIKTOK", "X", "WEB"],
    },
  },
  {
    id: "fantasia-mitologia",
    label: "Fantasía Épica",
    patch: {
      name: "Crónicas de Ceniza y Bronce",
      brand: "Grimorio Editorial",
      handle: "@grimorioeditorial",
      tone: "Solemne, mítico, literario y épico",
      product: "Trilogía de fantasía oscura con biblia de mundo, webtoon a color y banda sonora orquestal.",
      audience: "Lectores de alta fantasía, jugadores de rol de mesa y coleccionistas de lore",
      valueProp: "Universo cohesivo conectado entre novela por capítulos, mapas y escenas animadas.",
      networks: ["IG", "YOUTUBE", "WEB"],
    },
  },
  {
    id: "noir-detective",
    label: "Thriller Noir 1949",
    patch: {
      name: "Expediente Terciopelo",
      brand: "Prensa Nocturna",
      handle: "@prensanocturna",
      tone: "Cínico, cinematográfico, blanco y negro de alto contraste",
      product: "Novela negra interactiva, cómic noir en tinta y podcast dramático con jazz lounge.",
      audience: "Seguidores de cine negro clásico, thriller policial y ficción sonora",
      valueProp: "Trama de intriga con giros morales, estética de archivo y partitura jazz original.",
      networks: ["YOUTUBE", "X", "IG"],
    },
  },
  {
    id: "metroidvania-retro",
    label: "Metroidvania & Arcade",
    patch: {
      name: "Ciudadela Pixel Zero",
      brand: "BitCraft Lab",
      handle: "@bitcraftlab",
      tone: "Retro arcade 16-bit, preciso, ágil y nostálgico",
      product: "Juego 2D metroidvania y beat 'em up con sprites artesanales, chiptune y cómic zine.",
      audience: "Jugadores de plataformas clásicos, coleccionistas retro e indie devs",
      valueProp: "Jugabilidad instantánea en navegador con exportación autónoma HTML5.",
      networks: ["YOUTUBE", "TIKTOK", "X", "WEB"],
    },
  },
  {
    id: "documental-ciencia",
    label: "Ensayo & Ciencia Tech",
    patch: {
      name: "Atlas de Energía Futura",
      brand: "Instituto Vector",
      handle: "@institutovector",
      tone: "Divulgativo riguroso, visualmente limpio y didáctico",
      product: "Ensayo largo audiovisual, fichas técnicas comparativas y calculadoras web interactivas.",
      audience: "Profesionales STEM, estudiantes universitarios y público de divulgación",
      valueProp: "Datos verificables presentados con diseño editorial y herramientas prácticas.",
      networks: ["LINKEDIN", "YOUTUBE", "WEB"],
    },
  },
  {
    id: "romance-drama",
    label: "Romance Histórico",
    patch: {
      name: "Cartas bajo la Lluvia",
      brand: "Casa Verbena",
      handle: "@casaverbena",
      tone: "Íntimo, evocador, poético y cálido",
      product: "Novela epistolar de época con webtoon romántico, audiolibro y música lo-fi/folk.",
      audience: "Lectoras y lectores de ficción histórica, drama romántico y webtoons",
      valueProp: "Narrativa emocional por entregas lista para lectura móvil y reproducción continua.",
      networks: ["IG", "TIKTOK", "YOUTUBE"],
    },
  },
  {
    id: "autoempleo-freelance",
    label: "Autoempleo & Servicios",
    patch: {
      name: "Servicios Creativos & Digitales Independientes",
      brand: "Estudio Personal Independiente",
      handle: "@miestudio_pro",
      tone: "Profesional, directo, orientado a resultados y confianza comercial",
      product: "Creación de webs landing/portfolio HTML, diseño para redes, edición de vídeo y prototipos interactivos para pymes y emprendedores.",
      audience: "Comercios locales, pymes, autónomos y estudios que necesitan presencia digital rápida",
      valueProp: "Entrega en 48–72 horas sin cuotas mensuales con presupuesto cerrado e IVA/IRPF listos.",
      networks: ["LINKEDIN", "IG", "WEB", "X"],
    },
  },
];

export function CampaignStudio({
  project,
  aiSettings,
  onOpenAiModal,
  onReplaceProject,
  onUpdateProject,
  onNavigateStudio,
  onResetWorkspace,
}: CampaignStudioProps) {
  const importRef = useRef<HTMLInputElement | null>(null);
  const [aiCount, setAiCount] = useState(5);
  const [loadingTarget, setLoadingTarget] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [copiedNetwork, setCopiedNetwork] = useState<string | null>(null);

  const brief = project.brief;

  const patchBrief = (patch: Partial<typeof brief>) => {
    onUpdateProject((prev) => ({
      ...prev,
      brief: { ...prev.brief, ...patch },
    }));
  };

  const toggleNetwork = (net: string) => {
    const exists = brief.networks.includes(net);
    patchBrief({
      networks: exists
        ? brief.networks.filter((n) => n !== net)
        : [...brief.networks, net],
    });
  };

  const callAiCampaign = async (
    targetMode:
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
      | "empleo-pack",
    skipNav = false
  ) => {
    setLoadingTarget(targetMode);
    setStatusMsg(`Generando con ${AI_PROVIDER_META[aiSettings.provider].badge}...`);
    try {
      const data = await runForgeAi<Record<string, any>>({
        targetMode,
        brief: brief as unknown as Record<string, unknown>,
        count: aiCount,
        aiSettings,
      });

      if (targetMode === "copy" && Array.isArray(data.copies)) {
        onUpdateProject(
          (prev) => ({ ...prev, networkCopies: data.copies as NetworkCopy[] }),
          true
        );
        setStatusMsg(`Copys generados para ${data.copies.length} canales con ${AI_PROVIDER_META[aiSettings.provider].badge}.`);
      } else if (targetMode === "empleo-pack") {
        onUpdateProject(
          (prev) => {
            const base = prev.forges ?? defaultForgeSuite();
            const mRaw = (data.motor ?? {}) as Record<string, unknown>;
            const oRaw = (data.oficio ?? {}) as Record<string, unknown>;
            const tRaw = (data.tiempo ?? {}) as { notes?: string; events?: Record<string, unknown>[] };
            const validMotorKinds = ["guia", "calculadora", "quiz", "rutina", "landing", "portfolio"];
            const nextMotor: MotorWebappData = {
              ...base.motor,
              templateKind: validMotorKinds.includes(String(mRaw.templateKind))
                ? (mRaw.templateKind as MotorWebappData["templateKind"])
                : "portfolio",
              topic: String(mRaw.topic || brief.name || base.motor.topic),
              subtitle: mRaw.subtitle ? String(mRaw.subtitle) : brief.valueProp,
              audience: String(mRaw.audience || brief.audience || base.motor.audience),
              ctaLabel: String(mRaw.ctaLabel || "Solicitar Presupuesto"),
              contactInfo: String(mRaw.contactInfo || brief.handle || "contacto@tu-estudio.es"),
              accentColor: mRaw.accentColor ? String(mRaw.accentColor) : "#D4A853",
              theme: mRaw.theme === "paper" ? "paper" : "dark",
              stepsText: String(mRaw.stepsText || base.motor.stepsText),
            };
            const nextOficio: OficioDocData = {
              ...base.oficio,
              docType: "presupuesto",
              title: String(oRaw.title || `Presupuesto · ${brief.name}`),
              issuerName: oRaw.issuerName ? String(oRaw.issuerName) : brief.brand,
              client: String(oRaw.client || "Cliente / Empresa"),
              body: String(oRaw.body || brief.product),
              taxRate: oRaw.taxRate !== undefined ? Number(oRaw.taxRate) : 21,
              irpfRate: oRaw.irpfRate !== undefined ? Number(oRaw.irpfRate) : 15,
              items: Array.isArray(oRaw.items) && oRaw.items.length > 0
                ? oRaw.items.map((it: Record<string, unknown>) => ({
                    desc: String(it.desc || "Servicio profesional"),
                    qty: Math.max(1, Number(it.qty) || 1),
                    price: Math.max(0, Number(it.price) || 0),
                  }))
                : base.oficio.items,
              notes: String(oRaw.notes || base.oficio.notes),
            };
            const nextEvents: TiempoEvent[] = Array.isArray(tRaw.events) && tRaw.events.length > 0
              ? tRaw.events.map((ev, i) => ({
                  id: uid("t"),
                  date: String(ev.date || `2026-12-${String(Math.min(28, i * 4 + 1)).padStart(2, "0")}`),
                  time: String(ev.time || "10:00"),
                  channel: String(ev.channel || "Autoempleo"),
                  text: String(ev.text || `Paso ${i + 1}`),
                  done: false,
                }))
              : base.tiempo.events;
            return {
              ...prev,
              networkCopies: Array.isArray(data.copies)
                ? (data.copies as NetworkCopy[])
                : prev.networkCopies,
              forges: {
                ...base,
                motor: nextMotor,
                oficio: nextOficio,
                tiempo: {
                  notes: String(tRaw.notes || "Sprint de autoempleo y captación en 30 días."),
                  events: nextEvents,
                },
              },
            };
          },
          true
        );
        setStatusMsg("Pack Autoempleo desplegado: Portfolio Web en MotorForge + Presupuesto IVA/IRPF + Plan 30 días + Copys.");
        if (!skipNav) onNavigateStudio("motorforge");
      } else if (targetMode === "musica") {
        onUpdateProject(
          (prev) => {
            const base = prev.forges ?? defaultForgeSuite();
            const music = base.music;
            const styleVal = String(data.style || music.style) as MusicSequencerProject["style"];
            const validStyle = styleVal in MUSIC_STYLES ? styleVal : music.style;
            const patObj = (data.patterns ?? {}) as Record<string, number[][]>;
            const norm = (mat?: number[][]) =>
              music.tracks.map((tr, r) =>
                Array.isArray(mat?.[r]) ? Array.from({ length: 16 }, (_, s) => (mat[r][s] ? 1 : 0)) : tr.pattern
              );
            const patA = norm(patObj.A);
            const patB = norm(patObj.B || patObj.A);
            const patC = norm(patObj.C || patObj.B || patObj.A);
            return {
              ...prev,
              forges: {
                ...base,
                music: {
                  ...music,
                  title: String(data.title || music.title),
                  style: validStyle,
                  bpm: Math.max(64, Math.min(172, Number(data.bpm) || music.bpm)),
                  activePatternId: "A",
                  arrangement: Array.isArray(data.arrangement) && data.arrangement.length > 0
                    ? data.arrangement.map(String)
                    : ["A", "A", "B", "C"],
                  patterns: { ...(music.patterns ?? {}), A: patA, B: patB, C: patC },
                  tracks: music.tracks.map((tr, r) => ({
                    ...tr,
                    muted: false,
                    pattern: patA[r],
                    midiNotes:
                      tr.wave === "bass" && Array.isArray(data.bassNotes)
                        ? data.bassNotes.map((n: unknown) => Math.max(24, Math.min(60, Number(n) || 36)))
                        : tr.wave === "arp" && Array.isArray(data.arpNotes)
                        ? data.arpNotes.map((n: unknown) => Math.max(48, Math.min(84, Number(n) || 60)))
                        : tr.wave === "lead" && Array.isArray(data.leadNotes)
                        ? data.leadNotes.map((n: unknown) => Math.max(52, Math.min(92, Number(n) || 72)))
                        : tr.midiNotes,
                  })),
                },
              },
            };
          },
          true
        );
        setStatusMsg("Composición musical generada en MúsicaForge.");
        if (!skipNav) onNavigateStudio("musica");
      } else if (targetMode === "mundoforge") {
        const entriesRaw = Array.isArray(data.entries) ? data.entries : [];
        const entries: MundoEntry[] = entriesRaw.map((e: Record<string, unknown>) => ({
          id: uid("m"),
          name: String(e.name || "Entrada"),
          kind: (["personaje", "lugar", "faccion", "artefacto", "regla"].includes(String(e.kind))
            ? e.kind
            : "lugar") as MundoEntry["kind"],
          owner: String(e.owner || "Global"),
          value: String(e.value || ""),
          lore: String(e.lore || ""),
          status: "integrado",
        }));
        onUpdateProject(
          (prev) => {
            const base = prev.forges ?? defaultForgeSuite();
            return {
              ...prev,
              forges: {
                ...base,
                mundo: {
                  worldName: String(data.worldName || base.mundo.worldName),
                  era: String(data.era || base.mundo.era),
                  entries: entries.length > 0 ? entries : base.mundo.entries,
                },
              },
            };
          },
          true
        );
        setStatusMsg(`Biblia de mundo generada (${entries.length} entradas).`);
        if (!skipNav) onNavigateStudio("mundoforge");
      } else if (targetMode === "tiempoforge") {
        const evRaw = Array.isArray(data.events) ? data.events : [];
        const events: TiempoEvent[] = evRaw.map((ev: Record<string, unknown>, idx: number) => ({
          id: uid("t"),
          date: String(ev.date || `2026-12-${String(Math.min(28, idx + 1)).padStart(2, "0")}`),
          time: String(ev.time || "10:00"),
          channel: String(ev.channel || "Producción"),
          text: String(ev.text || `Hito ${idx + 1}`),
          done: false,
        }));
        onUpdateProject(
          (prev) => {
            const base = prev.forges ?? defaultForgeSuite();
            return {
              ...prev,
              forges: {
                ...base,
                tiempo: {
                  notes: String(data.notes || base.tiempo.notes),
                  events: events.length > 0 ? events : base.tiempo.events,
                },
              },
            };
          },
          true
        );
        setStatusMsg(`Agenda generada (${events.length} hitos).`);
        if (!skipNav) onNavigateStudio("tiempoforge");
      } else if (targetMode === "motorforge") {
        const validKinds = ["guia", "calculadora", "quiz", "rutina", "landing", "portfolio"];
        const kind = validKinds.includes(String(data.templateKind))
          ? (data.templateKind as MotorWebappData["templateKind"])
          : "landing";
        onUpdateProject(
          (prev) => {
            const base = prev.forges ?? defaultForgeSuite();
            return {
              ...prev,
              forges: {
                ...base,
                motor: {
                  ...base.motor,
                  templateKind: kind,
                  topic: String(data.topic || base.motor.topic),
                  subtitle: data.subtitle ? String(data.subtitle) : base.motor.subtitle,
                  audience: String(data.audience || base.motor.audience),
                  ctaLabel: String(data.ctaLabel || base.motor.ctaLabel),
                  contactInfo: data.contactInfo ? String(data.contactInfo) : base.motor.contactInfo,
                  accentColor: data.accentColor ? String(data.accentColor) : base.motor.accentColor,
                  theme: data.theme === "paper" ? "paper" : "dark",
                  stepsText: String(data.stepsText || base.motor.stepsText),
                },
              },
            };
          },
          true
        );
        setStatusMsg("Web / Micro-App generada en MotorForge.");
        if (!skipNav) onNavigateStudio("motorforge");
      } else if (targetMode === "oficioforge") {
        const validTypes = ["recepcion", "brief", "presupuesto", "entrega", "factura", "cv-propuesta"];
        const docType = validTypes.includes(String(data.docType))
          ? (data.docType as OficioDocData["docType"])
          : "presupuesto";
        onUpdateProject(
          (prev) => {
            const base = prev.forges ?? defaultForgeSuite();
            const rawItems = Array.isArray(data.items) ? data.items : [];
            return {
              ...prev,
              forges: {
                ...base,
                oficio: {
                  ...base.oficio,
                  docType,
                  title: String(data.title || base.oficio.title),
                  issuerName: data.issuerName ? String(data.issuerName) : base.oficio.issuerName,
                  client: String(data.client || base.oficio.client),
                  body: String(data.body || base.oficio.body),
                  taxRate: data.taxRate !== undefined ? Number(data.taxRate) : base.oficio.taxRate,
                  irpfRate: data.irpfRate !== undefined ? Number(data.irpfRate) : base.oficio.irpfRate,
                  items: rawItems.length > 0
                    ? rawItems.map((it: Record<string, unknown>) => ({
                        desc: String(it.desc || "Servicio"),
                        qty: Math.max(1, Number(it.qty) || 1),
                        price: Math.max(0, Number(it.price) || 0),
                      }))
                    : base.oficio.items,
                  notes: String(data.notes || base.oficio.notes),
                },
              },
            };
          },
          true
        );
        setStatusMsg("Documento comercial generado en OficioForge.");
        if (!skipNav) onNavigateStudio("oficioforge");
      } else if (targetMode === "game3d") {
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
        const validBiomes = [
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
        ] as const;
        const validTerrain = ["hills", "plains", "craters", "island", "rough"] as const;
        const validWeapons = ["bala", "escopeta", "plasma", "cohete"] as const;
        onUpdateProject(
          (prev) => {
            const cur3d = prev.scene3d ?? defaultScene3D();
            const curGame = cur3d.gameSpec ?? defaultGame3D();
            return {
              ...prev,
              scene3d: {
                ...cur3d,
                workspaceTab: "game3d",
                gameSpec: {
                  ...curGame,
                  title: String(data.title || curGame.title),
                  mode: (validModes as readonly string[]).includes(String(data.mode))
                    ? (String(data.mode) as Game3DMode)
                    : curGame.mode,
                  biome: (validBiomes as readonly string[]).includes(String(data.biome))
                    ? (String(data.biome) as (typeof validBiomes)[number])
                    : curGame.biome,
                  terrainType: (validTerrain as readonly string[]).includes(String(data.terrainType))
                    ? (String(data.terrainType) as (typeof validTerrain)[number])
                    : curGame.terrainType,
                  weapon: (validWeapons as readonly string[]).includes(String(data.weapon))
                    ? (String(data.weapon) as (typeof validWeapons)[number])
                    : curGame.weapon,
                  heightScale: Math.max(0.5, Math.min(10, Number(data.heightScale) || curGame.heightScale)),
                  waterEnabled: typeof data.waterEnabled === "boolean" ? data.waterEnabled : curGame.waterEnabled,
                  enemyCount: Math.max(0, Math.min(20, Number(data.enemyCount) ?? curGame.enemyCount)),
                  structureCount: Math.max(0, Math.min(9, Number(data.structureCount) ?? curGame.structureCount)),
                  collectibleCount: Math.max(0, Math.min(28, Number(data.collectibleCount) ?? curGame.collectibleCount)),
                  seed: Math.floor(Math.random() * 900) + 10,
                },
              },
            };
          },
          true
        );
        setStatusMsg("Juego 3D generado. Abriendo Motor 3D...");
        onNavigateStudio("scene3d");
      } else if (targetMode === "scene3d") {
        const validPresets = ["podium", "monolith", "atelier", "kinetic"];
        const validMoods = ["warm-brass", "studio", "noir-rim", "daylight"];
        const validKinds = [
          "box", "sphere", "cylinder", "cone", "torus", "capsule",
          "plane", "extrude", "lathe", "gear", "spring", "terrain", "rock",
        ];
        const objs = Array.isArray(data.objects)
          ? data.objects.map((o: Record<string, unknown>, idx: number) => ({
              id: uid("obj3d"),
              name: String(o.name || `Pieza ${idx + 1}`),
              kind: validKinds.includes(String(o.kind)) ? String(o.kind) : "box",
              x: Number(o.x) || 0,
              y: Math.max(0.2, Number(o.y) || 0.9),
              z: Number(o.z) || 0,
              scale: Math.max(0.25, Math.min(1.8, Number(o.scale) || 0.7)),
              rotY: Number(o.rotY) || 0,
              color: String(o.color || "#C8A464"),
              metalness: Math.max(0, Math.min(1, Number(o.metalness) || 0.5)),
              roughness: Math.max(0.05, Math.min(1, Number(o.roughness) || 0.3)),
              emissive: "#000000",
              textureKind: String(o.textureKind || ""),
            }))
          : [];
        onUpdateProject(
          (prev) => ({
            ...prev,
            scene3d: {
              ...(prev.scene3d ?? {
                preset: "podium",
                format: "IG_45",
                lightingMood: "warm-brass",
                cameraMotion: "orbit",
                durationSec: 6,
                accentColor: "#C8A464",
                backdropColor: "#0B0C10",
                exposure: 1.05,
                customObjects: [],
              }),
              workspaceTab: "modeler",
              preset: validPresets.includes(String(data.preset))
                ? (String(data.preset) as "podium" | "monolith" | "atelier" | "kinetic")
                : "podium",
              lightingMood: validMoods.includes(String(data.lightingMood))
                ? (String(data.lightingMood) as "warm-brass" | "studio" | "noir-rim" | "daylight")
                : "warm-brass",
              backdropColor: String(data.backdropColor || "#0B0C10"),
              accentColor: String(data.accentColor || "#C8A464"),
              customObjects: objs as never[],
            },
          }),
          true
        );
        setStatusMsg("Escena 3D generada. Abriendo Estudio 3D...");
        onNavigateStudio("scene3d");
      } else if (targetMode === "pixel2d" && Array.isArray(data.rows)) {
        onUpdateProject(
          (prev) => {
            const cur = prev.pixel2d;
            const rawCols = String(data.rows[0] || "").length;
            const cols = rawCols >= 24 ? Math.min(144, rawCols) : cur?.gridCols || 48;
            const rows = Math.max(12, Math.min(18, data.rows.length || cur?.gridRows || 14));
            const tiles = new Array<number>(cols * rows).fill(0);
            for (let r = 0; r < rows; r++) {
              const line = String(data.rows[r] || "");
              for (let c = 0; c < cols; c++) {
                const ch = line[c] || ".";
                tiles[r * cols + c] =
                  ch === "#" || ch === "1"
                    ? 1
                    : ch === "-" || ch === "2"
                    ? 2
                    : ch === "*" || ch === "3"
                    ? 3
                    : ch === "^" || ch === "4"
                    ? 4
                    : ch === "G" || ch === "5"
                    ? 5
                    : ch === "E" || ch === "6"
                    ? 6
                    : ch === "F" || ch === "7"
                    ? 7
                    : ch === "J" || ch === "8"
                    ? 8
                    : ch === "C" || ch === "9"
                    ? 9
                    : ch === "B"
                    ? 10
                    : ch === "K"
                    ? 11
                    : ch === "~"
                    ? 12
                    : 0;
              }
            }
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
              row: Math.max(0, Math.min(rows - 1, Number(data.spawnRow) || Math.max(1, rows - 4))),
            };
            const nextTitle = String(data.title || cur?.title || "Nivel IA");
            const nextBg = String(data.bgColor || cur?.bgColor || "#0B0C10");
            const nextSolid = String(data.solidColor || cur?.solidColor || "#232834");
            const nextAccent = String(data.accentColor || cur?.accentColor || "#C8A464");
            const nextDialogues = Array.isArray(data.rpgDialogues)
              ? data.rpgDialogues.map(String)
              : cur?.rpgDialogues;
            const nextLevels = cur?.levels?.length
              ? cur.levels.map((lv, idx) =>
                  idx === 0
                    ? {
                        ...lv,
                        name: nextTitle,
                        gridCols: cols,
                        gridRows: rows,
                        tiles,
                        spawn: nextSpawn,
                        bgColor: nextBg,
                        solidColor: nextSolid,
                        accentColor: nextAccent,
                        rpgDialogues: nextDialogues,
                      }
                    : lv
                )
              : [
                  {
                    id: uid("lvl"),
                    name: nextTitle,
                    gridCols: cols,
                    gridRows: rows,
                    tiles,
                    spawn: nextSpawn,
                    bgColor: nextBg,
                    solidColor: nextSolid,
                    accentColor: nextAccent,
                    rpgDialogues: nextDialogues,
                  },
                ];
            return {
              ...prev,
              pixel2d: cur
                ? {
                    ...cur,
                    gridCols: cols,
                    gridRows: rows,
                    title: nextTitle,
                    mode: valid2DModes.includes(data.mode) ? data.mode : cur.mode,
                    bgColor: nextBg,
                    solidColor: nextSolid,
                    accentColor: nextAccent,
                    spawn: nextSpawn,
                    rpgDialogues: nextDialogues,
                    tiles,
                    levels: nextLevels,
                    activeLevelIdx: 0,
                  }
                : undefined,
            };
          },
          true
        );
        setStatusMsg("Nivel 2D interactivo generado. Abriendo Pixel 2D...");
        onNavigateStudio("pixel2d");
      } else if (targetMode === "webtoon" && Array.isArray(data.panels)) {
        const validPanelLayouts: ComicPanelLayout[] = [
          "single",
          "two-horizontal",
          "two-vertical",
          "three-strip",
          "manga-l",
          "calico-split",
          "four-grid",
          "splash",
        ];
        const validTones: ComicScreentone[] = ["none", "halftone", "crosshatch", "lines"];
        const validSpeeds: ComicSpeedLines[] = ["none", "radial", "horizontal"];
        const validMoods: ComicSceneMood[] = [
          "none",
          "urban",
          "cyber",
          "duel",
          "cosmos",
          "interior",
          "fantasy",
          "horror",
          "comedy",
        ];
        const validBubbles: BubbleType[] = ["dialogue", "shout", "thought", "electronic", "whisper"];

        const nextPanels = data.panels.map((p: Record<string, string>, idx: number) => {
          const bType: BubbleType = validBubbles.includes(p.bubbleType as BubbleType)
            ? (p.bubbleType as BubbleType)
            : "dialogue";
          const bubbles = [];
          if (p.narration) {
            bubbles.push({
              id: uid("wb"),
              type: "narration" as const,
              text: p.narration,
              x: 0.5,
              y: 0.16,
              widthRatio: 0.78,
              tail: "none" as const,
              theme: "dark" as const,
              fontSize: 21,
            });
          }
          if (p.dialogue) {
            bubbles.push({
              id: uid("wb"),
              type: bType,
              speaker: p.speaker || "",
              text: p.dialogue,
              x: 0.46,
              y: 0.74,
              widthRatio: 0.62,
              tail: "bottom-left" as const,
              theme: bType === "electronic" ? ("cyber-cyan" as const) : bType === "shout" ? ("comic-yellow" as const) : ("light" as const),
              fontSize: 21,
            });
          }
          if (p.sfx) {
            bubbles.push({
              id: uid("wb"),
              type: "sfx" as const,
              text: p.sfx,
              x: 0.74,
              y: 0.44,
              widthRatio: 0.45,
              tail: "none" as const,
              theme: bType === "electronic" ? ("cyber-cyan" as const) : ("dark" as const),
              fontSize: 28,
              rotation: -10,
            });
          }
          return {
            id: uid("wp"),
            title: p.title || `Viñeta ${idx + 1}`,
            heightRatio: 1.1,
            frameStyle: bType === "electronic" ? ("editorial-frame" as const) : ("ink-brush" as const),
            panelLayout: validPanelLayouts.includes(p.panelLayout as ComicPanelLayout)
              ? (p.panelLayout as ComicPanelLayout)
              : ("calico-split" as const),
            screentone: validTones.includes(p.screentone as ComicScreentone)
              ? (p.screentone as ComicScreentone)
              : ("halftone" as const),
            speedLines: validSpeeds.includes(p.speedLines as ComicSpeedLines)
              ? (p.speedLines as ComicSpeedLines)
              : ("none" as const),
            comicMood: validMoods.includes(p.comicMood as ComicSceneMood)
              ? (p.comicMood as ComicSceneMood)
              : ("urban" as const),
            grade: defaultGrade(),
            bubbles,
          };
        });
        onUpdateProject(
          (prev) => {
            const styled = applyWebtoonStylePreset(
              prev.webtoon,
              String(data.stylePresetId || prev.webtoon.stylePresetId || "calico-electronico"),
              false
            );
            return {
              ...prev,
              webtoon: {
                ...styled,
                title: data.episodeTitle || styled.title,
                panels: nextPanels,
              },
            };
          },
          true
        );
        setStatusMsg("Episodio webtoon estructurado. Abriendo estudio...");
        onNavigateStudio("webtoon");
      } else if (Array.isArray(data.slides)) {
        const nextSlides = data.slides.map((s: Record<string, unknown>, idx: number) => ({
          id: uid("slide"),
          role: String(s.role || `Pieza ${idx + 1}`),
          layout: VALID_LAYOUTS.includes(s.layout as SlideLayoutId)
            ? (s.layout as SlideLayoutId)
            : "editorial-split",
          kicker: String(s.kicker || ""),
          headline: String(s.headline || ""),
          body: String(s.body || ""),
          cta: String(s.cta || ""),
          subtitle: String(s.subtitle || s.headline || ""),
          headlineScale: 1,
          lineHeight: 1.1,
          align: "left" as const,
          grade: defaultGrade(),
          durationSec: Math.max(2, Math.min(10, Number(s.durationSec) || 3.5)),
          motion: "zoom-in" as const,
          transition: "fade" as const,
        }));
        onUpdateProject(
          (prev) => ({
            ...prev,
            graphic: { ...prev.graphic, slides: nextSlides },
          }),
          true
        );
        setStatusMsg(
          targetMode === "video"
            ? "Guion de vídeo cargado en la línea de tiempo."
            : "Carrusel editorial generado en el estudio gráfico."
        );
        if (!skipNav) onNavigateStudio(targetMode === "video" ? "video" : "graphic");
      } else if (targetMode === "calicoforge") {
        const newChars: CalicoCharacter[] = Array.isArray(data.characters)
          ? data.characters.map((c: Record<string, unknown>, i: number) => ({
              id: String(c.id || uid(`cc${i}`)),
              name: String(c.name || `Personaje ${i + 1}`),
              archetype: (
                [
                  "calico",
                  "chibi-hero",
                  "weird-neighbor",
                  "boss",
                  "operative",
                  "robot-chibi",
                  "wizard",
                  "alien",
                ].includes(String(c.archetype))
                ? c.archetype
                : "calico"
              ) as CalicoCharacter["archetype"],
              primaryColor: String(c.primaryColor || "#FACC15"),
              secondaryColor: "#DC2626",
              expression: (["neutral", "angry", "laugh", "shocked", "yelling"].includes(
                String(c.expression)
              )
                ? c.expression
                : "neutral") as CalicoCharacter["expression"],
              prop: (["none", "cape", "glasses", "coffee", "wrench", "helmet"].includes(String(c.prop))
                ? c.prop
                : "none") as CalicoCharacter["prop"],
            }))
          : defaultCalicoEpisode().characters;
        const newSkits: CalicoSkit[] = Array.isArray(data.skits)
          ? data.skits.map((s: Record<string, unknown>, i: number) => ({
              id: uid("cs"),
              title: String(s.title || `Skit ${i + 1}`),
              durationSec: Math.max(5, Math.min(30, Number(s.durationSec) || 10)),
              bgSetting: (
                [
                  "calle",
                  "bar",
                  "oficina",
                  "estudio",
                  "azotea",
                  "cosmos",
                  "mazmorra",
                  "estadio",
                  "laboratorio",
                  "playa",
                ].includes(String(s.bgSetting))
                ? s.bgSetting
                : "bar"
              ) as CalicoSkit["bgSetting"],
              dialogueSpeaker: String(s.dialogueSpeaker || newChars[0]?.name || "Cálico"),
              dialogueText: String(s.dialogueText || "¡Menudo cuadro!"),
              secondarySpeaker: s.secondarySpeaker ? String(s.secondarySpeaker) : undefined,
              secondaryDialogue: s.secondaryDialogue ? String(s.secondaryDialogue) : undefined,
              soundEffect: (["boom", "boing", "slap", "laser", "none"].includes(String(s.soundEffect))
                ? s.soundEffect
                : "boing") as CalicoSkit["soundEffect"],
              mouthShape: "auto",
              fxText: s.fxText ? String(s.fxText) : "",
              cameraZoom: 1,
            }))
          : defaultCalicoEpisode().skits;
        onUpdateProject(
          (prev) => {
            const base = prev.forges ?? defaultForgeSuite();
            return {
              ...prev,
              forges: {
                ...base,
                calicoforge: {
                  ...defaultCalicoEpisode(),
                  ...(base.calicoforge ?? {}),
                  title: String(data.title || `${brief.name || "Episodio"} Flash`),
                  characters: newChars,
                  skits: newSkits,
                },
              },
            };
          },
          true
        );
        setStatusMsg(`Episodio Webtoon Flash generado (${newSkits.length} skits).`);
        if (!skipNav) onNavigateStudio("calicoforge");
      } else if (targetMode === "narraforge") {
        const scenes = Array.isArray(data.scenes)
          ? data.scenes.map((s: Record<string, unknown>, idx: number) => ({
              id: uid("nf"),
              chapter: Number(s.chapter) || idx + 1,
              act: Number(s.act) || (idx < 3 ? 1 : idx < 6 ? 2 : 3),
              title: String(s.title || `Capítulo ${idx + 1}`),
              location: String(s.location || "Escenario"),
              summary: String(s.summary || ""),
              script: String(s.script || ""),
              dialogueSpeaker: String(s.dialogueSpeaker || ""),
              dialogueLine: String(s.dialogueLine || ""),
              choices: Array.isArray(s.choices) ? s.choices.map(String) : [],
            }))
          : [];
        onUpdateProject(
          (prev) => {
            const base = prev.forges ?? defaultForgeSuite();
            return {
              ...prev,
              forges: {
                ...base,
                narraforge: {
                  ...base.narraforge,
                  title: String(data.title || base.narraforge.title),
                  genre: String(data.genre || base.narraforge.genre),
                  literaryStyle: String(data.literaryStyle || base.narraforge.literaryStyle || "Prosa literaria"),
                  premise: String(data.premise || base.narraforge.premise),
                  synopsis: String(data.synopsis || base.narraforge.synopsis),
                  fullText: String(data.fullText || base.narraforge.fullText),
                  scenes: scenes.length > 0 ? scenes : base.narraforge.scenes,
                },
              },
            };
          },
          true
        );
        setStatusMsg(`Obra literaria NarraForge generada (${scenes.length} capítulos).`);
        if (!skipNav) onNavigateStudio("narraforge");
      }
    } catch (err: unknown) {
      setStatusMsg(
        err instanceof Error ? err.message : "Error comunicando con Gemini."
      );
    } finally {
      setLoadingTarget(null);
    }
  };

  const handleFullSuiteDeploy = async () => {
    setLoadingTarget("suite");
    setStatusMsg("Desplegando Copys, Carrusel Gráfico, NarraForge y CalicoForge Flash...");
    try {
      await callAiCampaign("copy", true);
      await callAiCampaign("graphic", true);
      await callAiCampaign("narraforge", true);
      await callAiCampaign("calicoforge", true);
      setStatusMsg("Despliegue Multi-Forja completado: Gráfico, NarraForge, Webtoons Flash y Copys actualizados.");
    } finally {
      setLoadingTarget(null);
    }
  };

  const handleImportFile = async (file: File) => {
    try {
      const restored = await unpackPortableProject(file);
      onReplaceProject(normalizeProject(restored.project), restored.assets);
      setStatusMsg(`Proyecto restaurado: ${restored.project.brief.name || file.name}`);
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Archivo no válido.");
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[var(--ui-bg)]">
      <div className="max-w-[1200px] mx-auto p-6 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-8">
        {/* Left: Strategic Brief & AI Production */}
        <section className="space-y-6">
          <div className="border-b border-[var(--ui-border)] pb-4 flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-[20px] font-semibold text-[var(--ui-ink)]">
                Brief Estratégico de Campaña
              </h1>
              <p className="text-[13px] text-[var(--ui-muted)] mt-0.5">
                Define el posicionamiento central para sincronizar piezas gráficas, vídeo y narrativa webtoon.
              </p>
            </div>
            <input
              ref={importRef}
              type="file"
              accept=".json,.zip"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImportFile(f);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="h-8 px-3 flex items-center gap-2 text-[12px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] whitespace-nowrap cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5" />
              Importar JSON / ZIP
            </button>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-[var(--ui-muted)]">
              Plantillas rápidas de Brief (Rellena el brief sin borrar tus proyectos)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {BRIEF_PRESETS.map((bp) => (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => {
                    patchBrief(bp.patch);
                    setStatusMsg(`Brief "${bp.label}" aplicado. Pulsa cualquier botón de generación abajo.`);
                  }}
                  className="h-8 px-2 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] hover:border-[var(--ui-accent)] rounded text-[var(--ui-ink)] truncate cursor-pointer"
                >
                  {bp.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <label className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Nombre de campaña
              </span>
              <input
                type="text"
                value={brief.name}
                onChange={(e) => patchBrief({ name: e.target.value })}
                className="w-full h-9 px-3 text-[13px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)]"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Marca / Estudio
              </span>
              <input
                type="text"
                value={brief.brand}
                onChange={(e) => patchBrief({ brand: e.target.value })}
                className="w-full h-9 px-3 text-[13px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)]"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Handle (@usuario)
              </span>
              <input
                type="text"
                value={brief.handle}
                onChange={(e) => patchBrief({ handle: e.target.value })}
                className="w-full h-9 px-3 text-[13px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)]"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Tono editorial
              </span>
              <input
                type="text"
                value={brief.tone}
                onChange={(e) => patchBrief({ tone: e.target.value })}
                className="w-full h-9 px-3 text-[13px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[11px] font-medium text-[var(--ui-muted)]">
              Producto o servicio
            </span>
            <textarea
              rows={2}
              value={brief.product}
              onChange={(e) => patchBrief({ product: e.target.value })}
              className="w-full p-3 text-[13px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)] resize-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3.5">
            <label className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Público objetivo
              </span>
              <textarea
                rows={2}
                value={brief.audience}
                onChange={(e) => patchBrief({ audience: e.target.value })}
                className="w-full p-3 text-[13px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] resize-none"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Propuesta de valor
              </span>
              <textarea
                rows={2}
                value={brief.valueProp}
                onChange={(e) => patchBrief({ valueProp: e.target.value })}
                className="w-full p-3 text-[13px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] resize-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-4 items-end">
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Canales de distribución
              </span>
              <div className="flex flex-wrap gap-1.5">
                {NETWORKS.map((net) => {
                  const on = brief.networks.includes(net);
                  return (
                    <button
                      key={net}
                      type="button"
                      onClick={() => toggleNetwork(net)}
                      className={`px-3 py-1.5 text-[11px] font-mono-num rounded border transition-colors cursor-pointer ${
                        on
                          ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                          : "bg-[var(--ui-surface)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      {net}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="space-y-1.5 w-28">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                N.º de piezas
              </span>
              <input
                type="number"
                min={2}
                max={12}
                value={aiCount}
                onChange={(e) => setAiCount(Number(e.target.value))}
                className="w-full h-9 px-3 font-mono-num text-[13px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              />
            </label>
          </div>

          {/* Direct Production Actions */}
          <div className="p-4 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[var(--ui-ink)] flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                Generación Multi-IA en Todas las Forjas
              </span>
              <button
                type="button"
                onClick={onOpenAiModal}
                className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[11px] font-mono text-[var(--ui-accent)] cursor-pointer"
              >
                Motor: {AI_PROVIDER_META[aiSettings.provider].badge} · Cambiar
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  { id: "graphic", label: "Carrusel Gráfico" },
                  { id: "video", label: "Guion Vídeo" },
                  { id: "narraforge", label: "Obra NarraForge" },
                  { id: "calicoforge", label: "Webtoon Flash" },
                  { id: "webtoon", label: "Cómic / Viñetas" },
                  { id: "pixel2d", label: "Juego Pixel 2D" },
                  { id: "game3d", label: "Juego 3D" },
                  { id: "scene3d", label: "Modelado 3D" },
                  { id: "musica", label: "MúsicaForge BSO" },
                  { id: "mundoforge", label: "MundoForge Lore" },
                  { id: "motorforge", label: "Web / Portfolio HTML" },
                  { id: "oficioforge", label: "Presupuesto / CV" },
                  { id: "tiempoforge", label: "Plan TiempoForge" },
                  { id: "copy", label: "Copys por Red" },
                ] as const
              ).map((action) => (
                <button
                  key={action.id}
                  type="button"
                  disabled={loadingTarget !== null}
                  onClick={() => callAiCampaign(action.id)}
                  className="h-9 px-3 text-[12px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer whitespace-nowrap truncate"
                >
                  {loadingTarget === action.id ? "Generando..." : action.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loadingTarget !== null}
                onClick={handleFullSuiteDeploy}
                className="h-9 px-3 flex items-center justify-center gap-2 text-[12px] font-semibold bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] rounded cursor-pointer disabled:opacity-40"
              >
                <Layers className="w-3.5 h-3.5" />
                {loadingTarget === "suite"
                  ? "Desplegando Suite..."
                  : "Suite Creativa Total (4 Forjas)"}
              </button>
              <button
                type="button"
                disabled={loadingTarget !== null}
                onClick={() => callAiCampaign("empleo-pack")}
                className="h-9 px-3 flex items-center justify-center gap-2 text-[12px] font-semibold bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-accent)] text-[var(--ui-accent)] rounded cursor-pointer disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {loadingTarget === "empleo-pack"
                  ? "Creando Pack..."
                  : "Pack Autoempleo (Web + Presupuesto + Plan)"}
              </button>
            </div>
            {statusMsg && (
              <p className="text-[12px] text-[var(--ui-muted)]">{statusMsg}</p>
            )}
          </div>

          {/* Direct 17 Forges Launcher */}
          <div className="p-4 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] space-y-2.5">
            <div className="text-[12px] font-medium text-[var(--ui-ink)]">
              Acceso Directo a Todas las Forjas (18 Estudios)
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: "graphic", label: "Gráfico" },
                  { id: "video", label: "Vídeo Largo" },
                  { id: "webtoon", label: "Cómic / Viñetas" },
                  { id: "calicoforge", label: "Webtoons Flash" },
                  { id: "narraforge", label: "NarraForge" },
                  { id: "forjasparty", label: "Forjas Party 3D" },
                  { id: "ultraforge", label: "UltraForge 3D" },
                  { id: "scene3d", label: "Modelado 3D" },
                  { id: "pixel2d", label: "Pixel 2D" },
                  { id: "artforge", label: "Sprites" },
                  { id: "mundoforge", label: "MundoForge" },
                  { id: "musica", label: "MúsicaForge" },
                  { id: "tiempoforge", label: "TiempoForge" },
                  { id: "motorforge", label: "MotorForge" },
                  { id: "oficioforge", label: "OficioForge" },
                  { id: "ojos", label: "Ojos QA" },
                  { id: "gitforge", label: "GitForge" },
                ] as const
              ).map((fg) => (
                <button
                  key={fg.id}
                  type="button"
                  onClick={() => onNavigateStudio(fg.id)}
                  className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] hover:text-white truncate cursor-pointer text-left"
                >
                  {fg.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Network Copy Deck + Starter Templates */}
        <section className="space-y-6">
          <div className="border border-[var(--ui-border)] rounded-md bg-[var(--ui-surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-medium text-[var(--ui-ink)]">
                Plantillas de estudio y proyectos base
              </h2>
              <div className="flex items-center gap-3">
                {onResetWorkspace && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetWorkspace();
                      setStatusMsg("Espacio local reiniciado.");
                    }}
                    className="text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                  >
                    Limpiar caché local
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onReplaceProject(createBlankProject())}
                  className="text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                >
                  Proyecto en blanco
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {PRESET_PROJECTS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onReplaceProject(JSON.parse(JSON.stringify(preset.project)))
                  }
                  className="w-full p-3 rounded border border-[var(--ui-border)] hover:border-[var(--ui-muted)] bg-[var(--ui-surface-2)] text-left transition-colors cursor-pointer flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="text-[12px] font-medium text-[var(--ui-ink)]">
                      {preset.label}
                    </div>
                    <div className="text-[11px] text-[var(--ui-muted)] mt-0.5">
                      {preset.subtitle}
                    </div>
                  </div>
                  <FolderOpen className="w-4 h-4 text-[var(--ui-muted)] shrink-0 mt-0.5" />
                </button>
              ))}
            </div>
          </div>

          <div className="border border-[var(--ui-border)] rounded-md bg-[var(--ui-surface)] p-4 space-y-3">
            <h2 className="text-[13px] font-medium text-[var(--ui-ink)]">
              Copys por red social ({project.networkCopies.length})
            </h2>

            {project.networkCopies.length === 0 ? (
              <p className="text-[12px] text-[var(--ui-muted)] py-4">
                Pulsa &laquo;Copys por Red&raquo; para redactar variaciones adaptadas a cada canal.
              </p>
            ) : (
              <div className="space-y-3">
                {project.networkCopies.map((item, idx) => {
                  const fullText = `${item.hook}\n\n${item.body}\n\n${item.cta}\n${item.hashtags}`;
                  return (
                    <div
                      key={`${item.network}-${idx}`}
                      className="p-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num text-[11px] font-semibold text-[var(--ui-accent)]">
                          {item.network}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(fullText);
                            setCopiedNetwork(item.network);
                            setTimeout(() => setCopiedNetwork(null), 1500);
                          }}
                          className="flex items-center gap-1 text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                        >
                          {copiedNetwork === item.network ? (
                            <>
                              <Check className="w-3 h-3" /> Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copiar texto
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-[12px] font-medium text-[var(--ui-ink)]">
                        {item.hook}
                      </p>
                      <p className="text-[12px] text-[var(--ui-muted)] leading-relaxed">
                        {item.body}
                      </p>
                      <p className="text-[11px] text-[var(--ui-muted)] font-mono-num">
                        {item.cta} · {item.hashtags}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

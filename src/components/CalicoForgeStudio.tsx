import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Copy,
  Download,
  FileText,
  Film,
  Gamepad2,
  Globe,
  Music,
  Pause,
  Play,
  Plus,
  Sparkles,
  Square,
  Trash2,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import {
  CALICO_ACTOR_LIBRARY,
  CALICO_SKIT_LIBRARY,
} from "../data/forgeLibraries";
import { defaultCalicoEpisode, defaultForgeSuite, defaultGrade, uid } from "../data/presets";
import { AI_PROVIDER_META, runForgeAi } from "../engine/aiRouter";
import { downloadBlob, slugifyName } from "../engine/exporters";
import type {
  AiStudioSettings,
  CalicoCharacter,
  CalicoEpisode,
  CalicoSkit,
  MediaAsset,
  Pixel2DSprite,
  PubliForgeProject,
  SlideItem,
  StudioMode,
} from "../types/studio";

interface CalicoForgeStudioProps {
  project: PubliForgeProject;
  aiSettings: AiStudioSettings;
  onOpenAiModal: () => void;
  mediaMap?: Map<string, MediaAsset>;
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  onRegisterMedia: (
    file: File,
    kind: "image" | "audio" | "video"
  ) => Promise<MediaAsset>;
  onSendClipToVideo: (asset: MediaAsset) => void;
  onNavigateStudio: (mode: StudioMode) => void;
}

const BG_SETTINGS: { id: CalicoSkit["bgSetting"]; label: string }[] = [
  { id: "calle", label: "Calle / Ciudad Flash" },
  { id: "bar", label: "Bar Electrónico" },
  { id: "oficina", label: "Oficina / Despacho" },
  { id: "estudio", label: "Plató / Estudio" },
  { id: "azotea", label: "Azotea Nocturna" },
  { id: "cosmos", label: "Espacio / Cosmos" },
  { id: "mazmorra", label: "Mazmorra / Castillo" },
  { id: "estadio", label: "Estadio / Torneo" },
  { id: "laboratorio", label: "Laboratorio Secreto" },
  { id: "playa", label: "Playa / Verano" },
];

const ARCHETYPE_OPTIONS: { id: CalicoCharacter["archetype"]; label: string }[] = [
  { id: "calico", label: "Héroe Cabezón (Cálico)" },
  { id: "chibi-hero", label: "Chibi Compañero" },
  { id: "weird-neighbor", label: "Vecino Excéntrico" },
  { id: "boss", label: "Villano / Jefe Macizo" },
  { id: "operative", label: "Agente / Operativo" },
  { id: "robot-chibi", label: "Robot Chibi / Mecha" },
  { id: "wizard", label: "Mago / Hechicero" },
  { id: "alien", label: "Alienígena / Extraterrestre" },
];

const EXPRESSION_OPTIONS: { id: CalicoCharacter["expression"]; label: string }[] = [
  { id: "neutral", label: "Normal" },
  { id: "angry", label: "Enfadado" },
  { id: "laugh", label: "Riendo" },
  { id: "shocked", label: "Atónito" },
  { id: "yelling", label: "Gritando" },
];

const PROP_OPTIONS: { id: NonNullable<CalicoCharacter["prop"]>; label: string }[] = [
  { id: "none", label: "Sin accesorio" },
  { id: "cape", label: "Capa roja/color" },
  { id: "glasses", label: "Gafas oscuras" },
  { id: "helmet", label: "Casco visor" },
  { id: "coffee", label: "Taza café" },
  { id: "wrench", label: "Llave inglesa" },
];

const SFX_OPTIONS: { id: CalicoSkit["soundEffect"]; label: string }[] = [
  { id: "none", label: "Sin SFX" },
  { id: "boing", label: "Boing muelle" },
  { id: "boom", label: "Explosión Flash" },
  { id: "slap", label: "Zasca / Tortazo" },
  { id: "laser", label: "Rayo láser" },
];

function formatHms(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function playCalicoSfx(
  kind: CalicoSkit["soundEffect"],
  externalCtx?: AudioContext,
  externalDest?: MediaStreamAudioDestinationNode
) {
  if (kind === "none") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = externalCtx ?? new AudioCtx();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const route = (node: AudioNode) => {
      node.connect(ctx.destination);
      if (externalDest) node.connect(externalDest);
    };

    if (kind === "boing") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.34);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(g);
      route(g);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (kind === "laser") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.25);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
      osc.connect(g);
      route(g);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (kind === "slap") {
      const len = Math.floor(ctx.sampleRate * 0.14);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      src.connect(g);
      route(g);
      src.start(now);
    } else if (kind === "boom") {
      const len = Math.floor(ctx.sampleRate * 0.55);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.setValueAtTime(420, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.45, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      src.connect(f);
      f.connect(g);
      route(g);
      src.start(now);
    }
    if (!externalCtx) {
      setTimeout(() => {
        try {
          ctx.close();
        } catch {
          // ignore
        }
      }, 900);
    }
  } catch {
    // ignore WebAudio lock
  }
}

const CALICO_EPISODE_PRESETS: {
  id: string;
  label: string;
  build: () => CalicoEpisode;
}[] = [
  {
    id: "router",
    label: "El Apagón del Router",
    build: () => defaultCalicoEpisode(),
  },
  {
    id: "oficina",
    label: "Caos en la Oficina Flash",
    build: () => ({
      id: uid("cal_ep"),
      title: "Episodio Especial · Reunión de Urgencia en Planta 4",
      episodeNumber: 2,
      characters: [
        { id: uid("cc"), name: "Jefe Macizo", archetype: "boss", primaryColor: "#EF4444", secondaryColor: "#111827", expression: "yelling", prop: "coffee" },
        { id: uid("cc"), name: "Becario Flash", archetype: "chibi-hero", primaryColor: "#38BDF8", secondaryColor: "#0F172A", expression: "shocked", prop: "glasses" },
        { id: uid("cc"), name: "Cálico Técnico", archetype: "calico", primaryColor: "#FACC15", secondaryColor: "#DC2626", expression: "neutral", prop: "wrench" },
      ],
      skits: [
        {
          id: uid("cs"),
          title: "La impresora poseída",
          durationSec: 7,
          bgSetting: "oficina",
          dialogueSpeaker: "Jefe Macizo",
          dialogueText: "¡Llevamos cuatro horas esperando que salga el PDF de dos páginas!",
          secondarySpeaker: "Becario Flash",
          secondaryDialogue: "Es que dice que le falta cian para imprimir en blanco y negro.",
          soundEffect: "boing",
          mouthShape: "auto",
          fxText: "¡ATASCO!",
          cameraZoom: 1,
        },
        {
          id: uid("cs"),
          title: "Reparación con llave inglesa",
          durationSec: 7,
          bgSetting: "oficina",
          dialogueSpeaker: "Cálico Técnico",
          dialogueText: "Tranquilos todos, yo aplico el protocolo estándar de mantenimiento manual.",
          secondarySpeaker: "Jefe Macizo",
          secondaryDialogue: "¡Eso es darle un martillazo al servidor central!",
          soundEffect: "boom",
          mouthShape: "auto",
          fxText: "¡CRACK!",
          cameraZoom: 1.08,
        },
        {
          id: uid("cs"),
          title: "Cierre en el bar de enfrente",
          durationSec: 7,
          bgSetting: "bar",
          dialogueSpeaker: "Cálico Técnico",
          dialogueText: "Problema resuelto: si no hay red eléctrica, tampoco hay entrega urgente.",
          secondarySpeaker: "Becario Flash",
          secondaryDialogue: "Maestro, le acaban de nombrar director de innovación.",
          soundEffect: "slap",
          mouthShape: "auto",
          fxText: "¡ZASCA!",
          cameraZoom: 1,
        },
      ],
    }),
  },
  {
    id: "cosmos",
    label: "Crisis en Órbita Chibi",
    build: () => ({
      id: uid("cal_ep"),
      title: "Misión Espacial · El Botón Rojo Prohibido",
      episodeNumber: 3,
      characters: [
        { id: uid("cc"), name: "Capitán Chibi", archetype: "calico", primaryColor: "#FACC15", secondaryColor: "#DC2626", expression: "laugh", prop: "helmet" },
        { id: uid("cc"), name: "Operativa Vega", archetype: "operative", primaryColor: "#A855F7", secondaryColor: "#1E293B", expression: "angry", prop: "glasses" },
      ],
      skits: [
        {
          id: uid("cs"),
          title: "Órbita inestable",
          durationSec: 7,
          bgSetting: "cosmos",
          dialogueSpeaker: "Operativa Vega",
          dialogueText: "Pase lo que pase, NO toques el botón gigante que pone NO TOCAR.",
          secondarySpeaker: "Capitán Chibi",
          secondaryDialogue: "¿Te refieres a este botón brillante que acabo de pulsar tres veces?",
          soundEffect: "laser",
          mouthShape: "auto",
          fxText: "¡PIU PIU!",
          cameraZoom: 1.05,
        },
        {
          id: uid("cs"),
          title: "Gravedad cero absurda",
          durationSec: 7,
          bgSetting: "azotea",
          dialogueSpeaker: "Capitán Chibi",
          dialogueText: "Mira el lado positivo: hemos aterrizado directos en la azotea del barrio.",
          secondarySpeaker: "Operativa Vega",
          secondaryDialogue: "Hemos desintegrado tres satélites para ahorrarnos el taxi.",
          soundEffect: "boom",
          mouthShape: "auto",
          fxText: "¡BOOOOM!",
          cameraZoom: 1,
        },
      ],
    }),
  },
  {
    id: "mazmorra-rpg",
    label: "Mazmorra Rolera & Mago Patoso",
    build: () => ({
      id: uid("cal_ep"),
      title: "Crónicas del Calabozo · El Hechizo Equivocado",
      episodeNumber: 4,
      characters: [
        { id: uid("cc"), name: "Archimago Pipo", archetype: "wizard", primaryColor: "#6D28D9", secondaryColor: "#FACC15", expression: "shocked", prop: "none" },
        { id: uid("cc"), name: "Cálico Paladín", archetype: "calico", primaryColor: "#FACC15", secondaryColor: "#DC2626", expression: "angry", prop: "cape" },
      ],
      skits: [
        {
          id: uid("cs"),
          title: "La puerta rúnica",
          durationSec: 7,
          bgSetting: "mazmorra",
          dialogueSpeaker: "Archimago Pipo",
          dialogueText: "Tranquilo, me sé de memoria el conjuro para abrir cofres legendarios.",
          secondarySpeaker: "Cálico Paladín",
          secondaryDialogue: "¡Has invocado cuarenta patos gigantes en la mazmorra!",
          soundEffect: "boing",
          mouthShape: "auto",
          fxText: "¡PUF!",
          cameraZoom: 1.04,
        },
        {
          id: uid("cs"),
          title: "Botín inesperado",
          durationSec: 7,
          bgSetting: "mazmorra",
          dialogueSpeaker: "Cálico Paladín",
          dialogueText: "Al menos el dragón se ha ido asustado viendo a los patos.",
          secondarySpeaker: "Archimago Pipo",
          secondaryDialogue: "Todo formaba parte de mi táctica arcana superior.",
          soundEffect: "slap",
          mouthShape: "auto",
          fxText: "¡CUAC!",
          cameraZoom: 1,
        },
      ],
    }),
  },
  {
    id: "torneo-estadio",
    label: "Final del Estadio · Lucha Flash",
    build: () => ({
      id: uid("cal_ep"),
      title: "Torneo Mundial · Golpe de Barrio",
      episodeNumber: 5,
      characters: [
        { id: uid("cc"), name: "Cálico Campeón", archetype: "calico", primaryColor: "#FACC15", secondaryColor: "#2563EB", expression: "yelling", prop: "cape" },
        { id: uid("cc"), name: "Mecha-Titán", archetype: "robot-chibi", primaryColor: "#64748B", secondaryColor: "#EF4444", expression: "angry", prop: "helmet" },
      ],
      skits: [
        {
          id: uid("cs"),
          title: "Presentación en el cuadrilátero",
          durationSec: 7,
          bgSetting: "estadio",
          dialogueSpeaker: "Mecha-Titán",
          dialogueText: "Mis sensores calculan un 99.8% de derrota para tu equipo.",
          secondarySpeaker: "Cálico Campeón",
          secondaryDialogue: "¡Eso es porque todavía no has probado mi patada de escritorio!",
          soundEffect: "boom",
          mouthShape: "auto",
          fxText: "¡KO!",
          cameraZoom: 1.06,
        },
      ],
    }),
  },
  {
    id: "laboratorio-mecha",
    label: "El Robot Rebelde del Laboratorio",
    build: () => ({
      id: uid("cal_ep"),
      title: "Sector Científico · Versión Beta 0.1",
      episodeNumber: 6,
      characters: [
        { id: uid("cc"), name: "Bot-77", archetype: "robot-chibi", primaryColor: "#38BDF8", secondaryColor: "#0F172A", expression: "neutral", prop: "glasses" },
        { id: uid("cc"), name: "Doctor Raro", archetype: "weird-neighbor", primaryColor: "#22C55E", secondaryColor: "#1E293B", expression: "laugh", prop: "wrench" },
      ],
      skits: [
        {
          id: uid("cs"),
          title: "Calibración dudosa",
          durationSec: 7,
          bgSetting: "laboratorio",
          dialogueSpeaker: "Doctor Raro",
          dialogueText: "Te programé para preparar café y conquistar la galaxia.",
          secondarySpeaker: "Bot-77",
          secondaryDialogue: "Priorizando café descafeinado. La galaxia puede esperar al lunes.",
          soundEffect: "laser",
          mouthShape: "auto",
          fxText: "¡BEEP!",
          cameraZoom: 1,
        },
      ],
    }),
  },
  {
    id: "invasion-alien",
    label: "Invasión Alienígena en la Playa",
    build: () => ({
      id: uid("cal_ep"),
      title: "Verano Turístico · Platillo en la Arena",
      episodeNumber: 7,
      characters: [
        { id: uid("cc"), name: "Zorg el Turista", archetype: "alien", primaryColor: "#10B981", secondaryColor: "#EC4899", expression: "shocked", prop: "glasses" },
        { id: uid("cc"), name: "Chibi Socorrista", archetype: "chibi-hero", primaryColor: "#F97316", secondaryColor: "#0EA5E9", expression: "yelling", prop: "none" },
      ],
      skits: [
        {
          id: uid("cs"),
          title: "Aterrizaje en la sombrilla",
          durationSec: 7,
          bgSetting: "playa",
          dialogueSpeaker: "Zorg el Turista",
          dialogueText: "¡Llevadme ante vuestro líder y decidme dónde venden helados!",
          secondarySpeaker: "Chibi Socorrista",
          secondaryDialogue: "¡No puedes aparcar la nave espacial en zona azul!",
          soundEffect: "boing",
          mouthShape: "auto",
          fxText: "¡SPLASH!",
          cameraZoom: 1,
        },
      ],
    }),
  },
  {
    id: "directo-plato",
    label: "Entrevista Caótica en Directo",
    build: () => ({
      id: uid("cal_ep"),
      title: "Late Night Flash · En Vivo y Sin Red",
      episodeNumber: 8,
      characters: [
        { id: uid("cc"), name: "Presentador", archetype: "operative", primaryColor: "#1D4ED8", secondaryColor: "#C8A464", expression: "neutral", prop: "glasses" },
        { id: uid("cc"), name: "Cálico Invitado", archetype: "calico", primaryColor: "#FACC15", secondaryColor: "#DC2626", expression: "laugh", prop: "cape" },
      ],
      skits: [
        {
          id: uid("cs"),
          title: "Se rompe el decorado",
          durationSec: 7,
          bgSetting: "estudio",
          dialogueSpeaker: "Presentador",
          dialogueText: "Estamos en horario de máxima audiencia, mantén la compostura.",
          secondarySpeaker: "Cálico Invitado",
          secondaryDialogue: "¡Hola mamá! Mira, acabo de desmontar la cámara principal sin querer.",
          soundEffect: "boom",
          mouthShape: "auto",
          fxText: "¡CRASH!",
          cameraZoom: 1.05,
        },
      ],
    }),
  },
  {
    id: "mision-azotea",
    label: "Duelo en la Azotea Nocturna",
    build: () => ({
      id: uid("cal_ep"),
      title: "Operación Relámpago · Sombra en el Tejado",
      episodeNumber: 9,
      characters: [
        { id: uid("cc"), name: "Agente Cero", archetype: "operative", primaryColor: "#0F172A", secondaryColor: "#38BDF8", expression: "angry", prop: "helmet" },
        { id: uid("cc"), name: "Mago Nocturno", archetype: "wizard", primaryColor: "#7C3AED", secondaryColor: "#F43F5E", expression: "laugh", prop: "cape" },
      ],
      skits: [
        {
          id: uid("cs"),
          title: "Cara a cara bajo la luna",
          durationSec: 7,
          bgSetting: "azotea",
          dialogueSpeaker: "Agente Cero",
          dialogueText: "Se acabó la huida, entrega el disco duro encriptado.",
          secondarySpeaker: "Mago Nocturno",
          secondaryDialogue: "¡Lo siento, lo convertí por error en una tostadora voladora!",
          soundEffect: "laser",
          mouthShape: "auto",
          fxText: "¡ZAS!",
          cameraZoom: 1.06,
        },
      ],
    }),
  },
];

export function drawFlashBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  setting: CalicoSkit["bgSetting"],
  t: number
) {
  ctx.save();
  ctx.lineWidth = Math.max(3, w * 0.0038);
  ctx.strokeStyle = "#000000";

  if (setting === "calle") {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    sky.addColorStop(0, "#2563EB");
    sky.addColorStop(0.65, "#60A5FA");
    sky.addColorStop(1, "#BAE6FD");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Sun + soft halo
    const sunGrad = ctx.createRadialGradient(w * 0.16, h * 0.18, 8, w * 0.16, h * 0.18, h * 0.24);
    sunGrad.addColorStop(0, "#FEF08A");
    sunGrad.addColorStop(0.35, "rgba(254, 240, 138, 0.45)");
    sunGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h * 0.55);

    // Parallax Flash clouds
    const cOff = (t * 22) % (w + 320);
    [cOff - 140, (cOff + w * 0.48) % (w + 260)].forEach((cx, i) => {
      const cy = h * (0.16 + i * 0.08);
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx, cy, h * 0.055, 0, Math.PI * 2);
      ctx.arc(cx + h * 0.055, cy - h * 0.02, h * 0.072, 0, Math.PI * 2);
      ctx.arc(cx + h * 0.125, cy, h * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Distant silhouette skyline for depth
    ctx.fillStyle = "#475569";
    for (let i = 0; i < 9; i++) {
      const bx = i * (w / 8.5);
      const bh = h * (0.28 + ((i * 41) % 20) / 100);
      ctx.fillRect(bx, h * 0.72 - bh, w / 8, bh);
    }

    // Foreground cel-shaded buildings
    const bColors = ["#CBD5E1", "#94A3B8", "#E2E8F0", "#A5B4FC", "#CBD5E1"];
    for (let i = 0; i < 5; i++) {
      const bx = i * (w / 4.8) - 8;
      const bw = w / 5.1;
      const bh = h * (0.34 + ((i * 37) % 22) / 100);
      const by = h * 0.72 - bh;
      ctx.fillStyle = bColors[i % bColors.length];
      ctx.fillRect(bx, by, bw, bh);
      // Right-edge building shadow
      ctx.fillStyle = "rgba(15, 23, 42, 0.16)";
      ctx.fillRect(bx + bw * 0.76, by, bw * 0.24, bh);
      ctx.strokeRect(bx, by, bw, bh);
      // Roof cornice
      ctx.fillStyle = "#475569";
      ctx.fillRect(bx - 4, by - 8, bw + 8, 12);
      ctx.strokeRect(bx - 4, by - 8, bw + 8, 12);

      for (let wy = by + 20; wy < h * 0.65; wy += 38) {
        const lit = ((i + Math.floor(wy)) % 3) !== 0;
        ctx.fillStyle = lit ? "#FEF08A" : "#334155";
        ctx.fillRect(bx + bw * 0.18, wy, bw * 0.22, 20);
        ctx.strokeRect(bx + bw * 0.18, wy, bw * 0.22, 20);
        ctx.fillRect(bx + bw * 0.56, wy, bw * 0.22, 20);
        ctx.strokeRect(bx + bw * 0.56, wy, bw * 0.22, 20);
      }
    }

    // Sidewalk with curb shadow + road markings
    ctx.fillStyle = "#94A3B8";
    ctx.fillRect(0, h * 0.72, w, h * 0.085);
    ctx.strokeRect(-4, h * 0.72, w + 8, h * 0.085);
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(0, h * 0.805, w, h * 0.195);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    for (let dx = -((t * 90) % 140); dx < w; dx += 140) {
      ctx.fillRect(dx, h * 0.89, 72, 8);
    }
  } else if (setting === "bar") {
    const wall = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    wall.addColorStop(0, "#2A0F05");
    wall.addColorStop(1, "#6C2E0D");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Warm spotlight cones
    [0.28, 0.72].forEach((px) => {
      const cone = ctx.createRadialGradient(w * px, h * 0.05, 10, w * px, h * 0.5, h * 0.58);
      cone.addColorStop(0, "rgba(251, 191, 36, 0.22)");
      cone.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = cone;
      ctx.fillRect(0, 0, w, h * 0.75);
    });

    // Flickering Neon Sign
    const pulse = 0.85 + 0.15 * Math.sin(t * 7);
    ctx.save();
    ctx.shadowColor = "#EC4899";
    ctx.shadowBlur = 22 * pulse;
    ctx.fillStyle = "#1F0A1D";
    ctx.beginPath();
    ctx.roundRect(w * 0.07, h * 0.13, w * 0.27, h * 0.13, 12);
    ctx.fill();
    ctx.strokeStyle = "#F472B6";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#FDF2F8";
    ctx.font = `900 ${Math.round(h * 0.048)}px Impact, Arial Black, sans-serif`;
    ctx.fillText("BAR FLASH", w * 0.1, h * 0.215);
    ctx.restore();

    // Shelves + glossy bottles
    ctx.fillStyle = "#334155";
    ctx.fillRect(w * 0.46, h * 0.29, w * 0.46, h * 0.028);
    ctx.strokeRect(w * 0.46, h * 0.29, w * 0.46, h * 0.028);
    const botCols = ["#22C55E", "#F59E0B", "#38BDF8", "#EF4444", "#A855F7", "#14B8A6"];
    for (let i = 0; i < 6; i++) {
      const bx = w * 0.5 + i * (w * 0.068);
      ctx.fillStyle = botCols[i % botCols.length];
      ctx.fillRect(bx, h * 0.18, w * 0.032, h * 0.11);
      ctx.fillRect(bx + w * 0.008, h * 0.145, w * 0.016, h * 0.035);
      ctx.strokeRect(bx, h * 0.18, w * 0.032, h * 0.11);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(bx + 4, h * 0.19, 4, h * 0.08);
    }

    // Wooden Bar Counter with top bevel
    ctx.fillStyle = "#78350F";
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
    ctx.fillStyle = "#B45309";
    ctx.fillRect(0, h * 0.71, w, h * 0.04);
    ctx.strokeRect(-4, h * 0.71, w + 8, h * 0.04);
  } else if (setting === "oficina") {
    const wall = ctx.createLinearGradient(0, 0, 0, h * 0.74);
    wall.addColorStop(0, "#F1F5F9");
    wall.addColorStop(1, "#CBD5E1");
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);

    // Panoramic window + city view
    ctx.fillStyle = "#7DD3FC";
    ctx.fillRect(w * 0.52, h * 0.09, w * 0.4, h * 0.36);
    ctx.fillStyle = "#64748B";
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(w * 0.54 + i * w * 0.09, h * 0.22, w * 0.075, h * 0.23);
    }
    ctx.strokeRect(w * 0.52, h * 0.09, w * 0.4, h * 0.36);
    ctx.beginPath();
    ctx.moveTo(w * 0.72, h * 0.09);
    ctx.lineTo(w * 0.72, h * 0.45);
    ctx.stroke();

    // Corkboard with pinned notes
    ctx.fillStyle = "#B45309";
    ctx.fillRect(w * 0.09, h * 0.12, w * 0.28, h * 0.22);
    ctx.strokeRect(w * 0.09, h * 0.12, w * 0.28, h * 0.22);
    ["#FEF08A", "#FCA5A5", "#86EFAC"].forEach((nc, idx) => {
      ctx.fillStyle = nc;
      ctx.fillRect(w * 0.115 + idx * w * 0.08, h * 0.155 + (idx % 2) * 14, w * 0.06, h * 0.08);
      ctx.strokeRect(w * 0.115 + idx * w * 0.08, h * 0.155 + (idx % 2) * 14, w * 0.06, h * 0.08);
    });

    // Desk floor
    ctx.fillStyle = "#92400E";
    ctx.fillRect(0, h * 0.74, w, h * 0.26);
    ctx.strokeRect(-4, h * 0.74, w + 8, h * 0.26);
  } else if (setting === "azotea") {
    const night = ctx.createLinearGradient(0, 0, 0, h * 0.78);
    night.addColorStop(0, "#090D1F");
    night.addColorStop(1, "#312E81");
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, w, h);

    // Moon glow + crater detail
    const moonGlow = ctx.createRadialGradient(w * 0.82, h * 0.2, 10, w * 0.82, h * 0.2, h * 0.22);
    moonGlow.addColorStop(0, "rgba(253, 224, 71, 0.35)");
    moonGlow.addColorStop(1, "rgba(253, 224, 71, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(w * 0.55, 0, w * 0.45, h * 0.5);
    ctx.fillStyle = "#FEF08A";
    ctx.beginPath();
    ctx.arc(w * 0.82, h * 0.2, h * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // City skyline with lit windows
    for (let i = 0; i < 8; i++) {
      const bx = i * (w / 7.5);
      const bh = h * (0.25 + ((i * 29) % 25) / 100);
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(bx, h * 0.76 - bh, w / 7, bh);
      ctx.strokeRect(bx, h * 0.76 - bh, w / 7, bh);
      ctx.fillStyle = "#FACC15";
      if (i % 2 === 0) ctx.fillRect(bx + 18, h * 0.76 - bh + 22, 12, 12);
    }

    // Rooftop ledge & railing
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, h * 0.76, w, h * 0.24);
    ctx.strokeRect(-4, h * 0.76, w + 8, h * 0.24);
  } else if (setting === "cosmos") {
    const space = ctx.createLinearGradient(0, 0, w, h);
    space.addColorStop(0, "#04050C");
    space.addColorStop(0.55, "#111636");
    space.addColorStop(1, "#1E1033");
    ctx.fillStyle = space;
    ctx.fillRect(0, 0, w, h);

    // Nebula glow
    const neb = ctx.createRadialGradient(w * 0.65, h * 0.35, 10, w * 0.65, h * 0.35, w * 0.45);
    neb.addColorStop(0, "rgba(168, 85, 247, 0.25)");
    neb.addColorStop(1, "rgba(168, 85, 247, 0)");
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 197 + 41) % 100) / 100 * w;
      const sy = ((i * 113 + 19) % 74) / 100 * h;
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + i);
      ctx.fillStyle = `rgba(250, 204, 21, ${0.4 + 0.6 * tw})`;
      ctx.fillRect(sx, sy, i % 3 === 0 ? 5 : 3, i % 3 === 0 ? 5 : 3);
    }

    // Ringed planet
    ctx.fillStyle = "#EC4899";
    ctx.beginPath();
    ctx.arc(w * 0.2, h * 0.24, h * 0.095, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate(w * 0.2, h * 0.24);
    ctx.rotate(-0.22);
    ctx.strokeStyle = "#FDE047";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, h * 0.16, h * 0.036, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#334155";
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    ctx.strokeRect(-4, h * 0.78, w + 8, h * 0.22);
  } else if (setting === "mazmorra") {
    const dun = ctx.createLinearGradient(0, 0, 0, h * 0.76);
    dun.addColorStop(0, "#0F0C18");
    dun.addColorStop(1, "#2A1F3D");
    ctx.fillStyle = dun;
    ctx.fillRect(0, 0, w, h);
    // Stone blocks grid
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    for (let ry = 0; ry < h * 0.76; ry += h * 0.14) {
      ctx.beginPath();
      ctx.moveTo(0, ry);
      ctx.lineTo(w, ry);
      ctx.stroke();
    }
    // Iron bars gate
    ctx.fillStyle = "#1E293B";
    for (let gx = w * 0.36; gx <= w * 0.64; gx += w * 0.045) {
      ctx.fillRect(gx, h * 0.18, 8, h * 0.58);
      ctx.strokeRect(gx, h * 0.18, 8, h * 0.58);
    }
    // Flickering torches
    [0.18, 0.82].forEach((px) => {
      const fl = 0.8 + 0.2 * Math.sin(t * 11 + px * 10);
      const glow = ctx.createRadialGradient(w * px, h * 0.34, 4, w * px, h * 0.34, h * 0.2 * fl);
      glow.addColorStop(0, "rgba(251, 146, 60, 0.7)");
      glow.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(w * px - h * 0.22, h * 0.12, h * 0.44, h * 0.44);
      ctx.fillStyle = "#78350F";
      ctx.fillRect(w * px - 6, h * 0.36, 12, 38);
      ctx.fillStyle = "#F97316";
      ctx.beginPath();
      ctx.arc(w * px, h * 0.34, 14 * fl, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, h * 0.76, w, h * 0.24);
    ctx.strokeRect(-4, h * 0.76, w + 8, h * 0.24);
  } else if (setting === "estadio") {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.76);
    sky.addColorStop(0, "#0F172A");
    sky.addColorStop(1, "#1D4ED8");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Stadium floodlights
    [0.2, 0.8].forEach((px) => {
      const cone = ctx.createRadialGradient(w * px, h * 0.08, 8, w * px, h * 0.52, h * 0.65);
      cone.addColorStop(0, "rgba(255,255,255,0.28)");
      cone.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = cone;
      ctx.fillRect(0, 0, w, h * 0.76);
      ctx.fillStyle = "#E2E8F0";
      ctx.fillRect(w * px - 36, h * 0.08, 72, 22);
      ctx.strokeRect(w * px - 36, h * 0.08, 72, 22);
    });
    // Crowd bleachers
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, h * 0.48, w, h * 0.28);
    ctx.strokeRect(-4, h * 0.48, w + 8, h * 0.28);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 3 === 0 ? "#FACC15" : i % 2 === 0 ? "#EF4444" : "#38BDF8";
      ctx.beginPath();
      ctx.arc((i / 40) * w + 14, h * (0.54 + (i % 3) * 0.06) + Math.sin(t * 7 + i) * 3, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#15803D";
    ctx.fillRect(0, h * 0.76, w, h * 0.24);
    ctx.strokeRect(-4, h * 0.76, w + 8, h * 0.24);
  } else if (setting === "laboratorio") {
    const lab = ctx.createLinearGradient(0, 0, 0, h * 0.76);
    lab.addColorStop(0, "#0B1622");
    lab.addColorStop(1, "#163042");
    ctx.fillStyle = lab;
    ctx.fillRect(0, 0, w, h);
    // Cryo capsules & bubbling tubes
    [0.14, 0.8].forEach((px, idx) => {
      ctx.fillStyle = "rgba(34, 211, 238, 0.22)";
      ctx.fillRect(w * px, h * 0.16, w * 0.08, h * 0.48);
      ctx.strokeRect(w * px, h * 0.16, w * 0.08, h * 0.48);
      for (let b = 0; b < 4; b++) {
        const by = h * 0.6 - (((t * 50 + b * 45 + idx * 20) % (h * 0.38)));
        ctx.fillStyle = "#A5F3FC";
        ctx.beginPath();
        ctx.arc(w * px + w * 0.04 + Math.sin(t * 4 + b) * 6, by, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // Central monitor screen
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(w * 0.34, h * 0.14, w * 0.32, h * 0.24);
    ctx.strokeRect(w * 0.34, h * 0.14, w * 0.32, h * 0.24);
    ctx.strokeStyle = "#22C55E";
    ctx.beginPath();
    for (let sx = 0; sx < w * 0.28; sx += 12) {
      const sy = h * 0.26 + Math.sin(t * 8 + sx * 0.08) * 18;
      if (sx === 0) ctx.moveTo(w * 0.36 + sx, sy);
      else ctx.lineTo(w * 0.36 + sx, sy);
    }
    ctx.stroke();
    ctx.strokeStyle = "#000";
    ctx.fillStyle = "#64748B";
    ctx.fillRect(0, h * 0.76, w, h * 0.24);
    ctx.strokeRect(-4, h * 0.76, w + 8, h * 0.24);
  } else if (setting === "playa") {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, "#0284C7");
    sky.addColorStop(1, "#7DD3FC");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Sun
    ctx.fillStyle = "#FDE047";
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.2, h * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ocean waves
    ctx.fillStyle = "#0EA5E9";
    ctx.fillRect(0, h * 0.58, w, h * 0.18);
    ctx.strokeRect(-4, h * 0.58, w + 8, h * 0.18);
    // Golden sand beach
    ctx.fillStyle = "#FCD34D";
    ctx.fillRect(0, h * 0.74, w, h * 0.26);
    ctx.strokeRect(-4, h * 0.74, w + 8, h * 0.26);
  } else {
    // estudio broadcast
    const st = ctx.createLinearGradient(0, 0, 0, h * 0.76);
    st.addColorStop(0, "#0F172A");
    st.addColorStop(1, "#1E293B");
    ctx.fillStyle = st;
    ctx.fillRect(0, 0, w, h);
    [0.25, 0.75].forEach((px) => {
      const beam = ctx.createRadialGradient(w * px, 0, 10, w * px, h * 0.45, h * 0.62);
      beam.addColorStop(0, "rgba(56, 189, 248, 0.2)");
      beam.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, w, h * 0.76);
    });
    // ON AIR light
    ctx.fillStyle = Math.sin(t * 5) > 0 ? "#EF4444" : "#991B1B";
    ctx.fillRect(w * 0.43, h * 0.08, w * 0.14, h * 0.065);
    ctx.strokeRect(w * 0.43, h * 0.08, w * 0.14, h * 0.065);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `800 ${Math.round(h * 0.03)}px Inter, sans-serif`;
    ctx.fillText("ON AIR", w * 0.462, h * 0.123);

    ctx.fillStyle = "#D97706";
    ctx.fillRect(0, h * 0.76, w, h * 0.24);
    ctx.strokeRect(-4, h * 0.76, w + 8, h * 0.24);
  }
  ctx.restore();
}

export function drawFlashCharacter(
  ctx: CanvasRenderingContext2D,
  char: CalicoCharacter,
  cx: number,
  baseY: number,
  scale: number,
  t: number,
  isSpeaking: boolean,
  mouthOverride: CalicoSkit["mouthShape"],
  flipX = false
) {
  const rawBounce = isSpeaking
    ? Math.abs(Math.sin(t * 14)) * 11 * scale
    : Math.sin(t * 3.2) * 2.5 * scale;

  // Ground contact shadow beneath feet (stays anchored to floor while body hops)
  ctx.save();
  const shadowScale = Math.max(0.7, 1 - rawBounce / (60 * scale));
  ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 4 * scale, 52 * scale * shadowScale, 12 * scale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  const squashY = isSpeaking ? 1 + Math.sin(t * 14) * 0.045 : 1 + Math.sin(t * 3.2) * 0.015;
  const squashX = 1 / squashY;
  ctx.translate(cx, baseY - rawBounce);
  ctx.scale(flipX ? -squashX : squashX, squashY);

  ctx.lineWidth = Math.max(3.5, 5.2 * scale);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "#000000";

  const isBoss = char.archetype === "boss";
  const isChibi = char.archetype === "chibi-hero";
  const headR = (isChibi ? 54 : isBoss ? 68 : 64) * scale;
  const bodyW = (isBoss ? 88 : isChibi ? 48 : 58) * scale;
  const bodyH = (isBoss ? 84 : isChibi ? 54 : 68) * scale;

  // Dynamic cape behind torso with cel shade fold
  if (char.prop === "cape" || char.archetype === "calico") {
    const wave = Math.sin(t * 8.5) * 14 * scale;
    ctx.fillStyle = char.secondaryColor || "#DC2626";
    ctx.beginPath();
    ctx.moveTo(-bodyW * 0.35, -bodyH - 18 * scale);
    ctx.quadraticCurveTo(-bodyW * 0.95, -bodyH * 0.5 + wave * 0.5, -bodyW * 1.2, -12 * scale + wave);
    ctx.lineTo(-bodyW * 0.2, -8 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Left back arm (articulated shoulder + forearm)
  const backSwing = isSpeaking ? Math.sin(t * 10 + 1.5) * 10 * scale : Math.sin(t * 3) * 3 * scale;
  ctx.fillStyle = "#FDBA74";
  ctx.beginPath();
  ctx.roundRect(-bodyW * 0.72, -24 * scale - bodyH * 0.75 + backSwing, 26 * scale, 15 * scale, 7 * scale);
  ctx.fill();
  ctx.stroke();

  // Legs + proper boots
  ctx.fillStyle = "#111827";
  ctx.fillRect(-bodyW * 0.32, -28 * scale, 18 * scale, 22 * scale);
  ctx.strokeRect(-bodyW * 0.32, -28 * scale, 18 * scale, 22 * scale);
  ctx.fillRect(bodyW * 0.08, -28 * scale, 18 * scale, 22 * scale);
  ctx.strokeRect(bodyW * 0.08, -28 * scale, 18 * scale, 22 * scale);
  ctx.fillStyle = char.secondaryColor || "#1F2937";
  ctx.beginPath();
  ctx.roundRect(-bodyW * 0.36, -12 * scale, 28 * scale, 14 * scale, 5 * scale);
  ctx.roundRect(bodyW * 0.06, -12 * scale, 28 * scale, 14 * scale, 5 * scale);
  ctx.fill();
  ctx.stroke();

  // Torso with cel-shade crescent & belt
  ctx.fillStyle = char.primaryColor || "#FACC15";
  ctx.beginPath();
  ctx.roundRect(-bodyW * 0.5, -26 * scale - bodyH, bodyW, bodyH, 14 * scale);
  ctx.fill();
  ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
  ctx.beginPath();
  ctx.roundRect(-bodyW * 0.5, -26 * scale - bodyH, bodyW * 0.28, bodyH, [14 * scale, 0, 0, 14 * scale]);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-bodyW * 0.5, -26 * scale - bodyH, bodyW, bodyH, 14 * scale);
  ctx.stroke();

  // Belt & buckle
  ctx.fillStyle = "#111827";
  ctx.fillRect(-bodyW * 0.5, -38 * scale, bodyW, 10 * scale);
  ctx.strokeRect(-bodyW * 0.5, -38 * scale, bodyW, 10 * scale);
  ctx.fillStyle = "#FDE047";
  ctx.fillRect(-9 * scale, -40 * scale, 18 * scale, 14 * scale);
  ctx.strokeRect(-9 * scale, -40 * scale, 18 * scale, 14 * scale);

  // Hero chest emblem
  if (char.archetype === "calico") {
    ctx.fillStyle = char.secondaryColor || "#DC2626";
    ctx.beginPath();
    ctx.arc(0, -28 * scale - bodyH * 0.56, 13 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Right expressive foreground arm + hand prop
  const armSwing = isSpeaking ? Math.sin(t * 12) * 16 * scale : 0;
  ctx.fillStyle = "#FED7AA";
  ctx.beginPath();
  ctx.roundRect(bodyW * 0.36, -24 * scale - bodyH * 0.72 + armSwing * 0.25, 28 * scale, 15 * scale, 7 * scale);
  ctx.fill();
  ctx.stroke();

  if (char.prop === "coffee") {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(bodyW * 0.54, -24 * scale - bodyH * 0.85 + armSwing * 0.2, 18 * scale, 22 * scale);
    ctx.strokeRect(bodyW * 0.54, -24 * scale - bodyH * 0.85 + armSwing * 0.2, 18 * scale, 22 * scale);
    // Animated rising steam
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 2.5 * scale;
    ctx.beginPath();
    ctx.moveTo(bodyW * 0.62, -26 * scale - bodyH * 0.88);
    ctx.quadraticCurveTo(bodyW * 0.66 + Math.sin(t * 5) * 6, -42 * scale - bodyH * 0.88, bodyW * 0.62, -52 * scale - bodyH * 0.88);
    ctx.stroke();
    ctx.restore();
  } else if (char.prop === "wrench") {
    ctx.fillStyle = "#CBD5E1";
    ctx.fillRect(bodyW * 0.56, -24 * scale - bodyH * 0.95 + armSwing * 0.2, 11 * scale, 34 * scale);
    ctx.strokeRect(bodyW * 0.56, -24 * scale - bodyH * 0.95 + armSwing * 0.2, 11 * scale, 34 * scale);
  }

  // Giant Cel-Shaded Cálico / Chibi / Wizard / Robot / Alien Flash Head
  const headCenterY = -26 * scale - bodyH - headR * 0.82;
  ctx.fillStyle =
    char.archetype === "operative"
      ? "#E2E8F0"
      : char.archetype === "robot-chibi"
        ? "#94A3B8"
        : char.archetype === "alien"
          ? "#34D399"
          : "#FED7AA";
  ctx.beginPath();
  ctx.arc(0, headCenterY, headR, 0, Math.PI * 2);
  ctx.fill();
  // Head cel shadow on left
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, headCenterY, headR, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "rgba(180, 83, 9, 0.14)";
  ctx.beginPath();
  ctx.arc(-headR * 0.25, headCenterY + headR * 0.1, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, headCenterY, headR, 0, Math.PI * 2);
  ctx.stroke();

  // Wizard pointed hat
  if (char.archetype === "wizard") {
    ctx.fillStyle = char.primaryColor || "#6D28D9";
    ctx.beginPath();
    ctx.moveTo(-headR * 1.15, headCenterY - headR * 0.45);
    ctx.lineTo(0, headCenterY - headR * 1.75);
    ctx.lineTo(headR * 1.15, headCenterY - headR * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = char.secondaryColor || "#FACC15";
    ctx.fillRect(-headR * 0.9, headCenterY - headR * 0.55, headR * 1.8, 12 * scale);
    ctx.strokeRect(-headR * 0.9, headCenterY - headR * 0.55, headR * 1.8, 12 * scale);
  }

  // Robot antenna
  if (char.archetype === "robot-chibi") {
    ctx.beginPath();
    ctx.moveTo(0, headCenterY - headR);
    ctx.lineTo(0, headCenterY - headR * 1.38);
    ctx.stroke();
    ctx.fillStyle = "#EF4444";
    ctx.beginPath();
    ctx.arc(0, headCenterY - headR * 1.44, 8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Alien twin antennae
  if (char.archetype === "alien") {
    [-0.45, 0.45].forEach((dir) => {
      ctx.beginPath();
      ctx.moveTo(headR * dir * 0.5, headCenterY - headR * 0.85);
      ctx.lineTo(headR * dir * 1.1, headCenterY - headR * 1.45);
      ctx.stroke();
      ctx.fillStyle = "#FACC15";
      ctx.beginPath();
      ctx.arc(headR * dir * 1.1, headCenterY - headR * 1.45, 7 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  // Mask / Helmet with glossy highlight
  if (char.archetype === "calico" || char.prop === "helmet") {
    ctx.fillStyle = char.primaryColor || "#FACC15";
    ctx.beginPath();
    ctx.arc(0, headCenterY, headR, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crisp specular highlight arc on helmet
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 4 * scale;
    ctx.beginPath();
    ctx.arc(0, headCenterY, headR * 0.78, Math.PI * 1.18, Math.PI * 1.48);
    ctx.stroke();
    ctx.restore();
    // Ear fin
    ctx.fillStyle = char.secondaryColor || "#DC2626";
    ctx.beginPath();
    ctx.moveTo(-headR * 0.95, headCenterY - 8 * scale);
    ctx.lineTo(-headR * 1.24, headCenterY - 28 * scale);
    ctx.lineTo(-headR * 0.76, headCenterY - 22 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Expressive Blinking Flash Eyes
  const eyeY = headCenterY - headR * 0.08;
  const eyeOffX = headR * 0.3;
  const eyeR = headR * 0.24;
  const blinkWindow = t % 3.4;
  const isBlinking = !isSpeaking && blinkWindow > 3.24;

  if (isBlinking) {
    ctx.beginPath();
    ctx.moveTo(-eyeOffX - eyeR, eyeY);
    ctx.lineTo(-eyeOffX + eyeR, eyeY);
    ctx.moveTo(eyeOffX - eyeR, eyeY);
    ctx.lineTo(eyeOffX + eyeR, eyeY);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#FFFFFF";
    [-eyeOffX, eyeOffX].forEach((ex) => {
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeR, eyeR * (char.expression === "shocked" ? 1.26 : 1.04), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    const pupilR = char.expression === "shocked" ? 4.2 * scale : 6.8 * scale;
    [-eyeOffX + 4 * scale, eyeOffX + 4 * scale].forEach((px) => {
      ctx.fillStyle = "#000000";
      ctx.beginPath();
      ctx.arc(px, eyeY, pupilR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(px - 2 * scale, eyeY - 2 * scale, 2 * scale, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Eyebrows
  ctx.beginPath();
  if (char.expression === "angry" || char.expression === "yelling") {
    ctx.moveTo(-eyeOffX - eyeR, eyeY - eyeR - 10 * scale);
    ctx.lineTo(-eyeOffX + eyeR, eyeY - eyeR + 5 * scale);
    ctx.moveTo(eyeOffX - eyeR, eyeY - eyeR + 5 * scale);
    ctx.lineTo(eyeOffX + eyeR, eyeY - eyeR - 10 * scale);
  } else if (char.expression === "shocked") {
    ctx.moveTo(-eyeOffX - eyeR, eyeY - eyeR - 14 * scale);
    ctx.lineTo(-eyeOffX + eyeR, eyeY - eyeR - 14 * scale);
    ctx.moveTo(eyeOffX - eyeR, eyeY - eyeR - 14 * scale);
    ctx.lineTo(eyeOffX + eyeR, eyeY - eyeR - 14 * scale);
  }
  ctx.stroke();

  if (char.prop === "glasses") {
    ctx.fillStyle = "#090A0D";
    ctx.fillRect(-eyeOffX - eyeR, eyeY - eyeR * 0.6, eyeR * 2, eyeR * 1.2);
    ctx.strokeRect(-eyeOffX - eyeR, eyeY - eyeR * 0.6, eyeR * 2, eyeR * 1.2);
    ctx.fillRect(eyeOffX - eyeR, eyeY - eyeR * 0.6, eyeR * 2, eyeR * 1.2);
    ctx.strokeRect(eyeOffX - eyeR, eyeY - eyeR * 0.6, eyeR * 2, eyeR * 1.2);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(-eyeOffX - eyeR + 3 * scale, eyeY - eyeR * 0.45, eyeR * 0.55, eyeR * 0.9);
    ctx.fillRect(eyeOffX - eyeR + 3 * scale, eyeY - eyeR * 0.45, eyeR * 0.55, eyeR * 0.9);
  }

  // Animated Flash Lip-Sync Mouth
  const mouthY = headCenterY + headR * 0.43;
  let shape: "closed" | "open-o" | "wide-e" | "flat" = "closed";
  if (mouthOverride && mouthOverride !== "auto") {
    shape = mouthOverride;
  } else if (isSpeaking) {
    const mCycle = Math.floor(t * 11) % 3;
    shape = mCycle === 0 ? "open-o" : mCycle === 1 ? "wide-e" : "flat";
  } else if (char.expression === "yelling" || char.expression === "shocked") {
    shape = "open-o";
  } else if (char.expression === "laugh") {
    shape = "wide-e";
  }

  ctx.fillStyle = "#7F1D1D";
  if (shape === "open-o") {
    ctx.beginPath();
    ctx.ellipse(0, mouthY, 14 * scale, 16 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FCA5A5";
    ctx.beginPath();
    ctx.arc(0, mouthY + 8 * scale, 7 * scale, 0, Math.PI);
    ctx.fill();
  } else if (shape === "wide-e") {
    ctx.beginPath();
    ctx.roundRect(-22 * scale, mouthY - 8 * scale, 44 * scale, 18 * scale, 6 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(-18 * scale, mouthY - 6 * scale, 36 * scale, 6 * scale);
  } else {
    ctx.beginPath();
    ctx.moveTo(-16 * scale, mouthY);
    ctx.lineTo(16 * scale, mouthY + (char.expression === "angry" ? -4 * scale : 2 * scale));
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFlashBubbleAndFx(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  speaker: string,
  text: string,
  fxText: string | undefined,
  _speakerOnRight: boolean,
  showSubtitles = true
) {
  ctx.save();
  // Animated Flash Action Burst (non-comic floating graphic punch)
  if (fxText && fxText.trim()) {
    ctx.save();
    ctx.translate(w * 0.86, h * 0.19);
    ctx.rotate(-0.1);
    ctx.fillStyle = "#FACC15";
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 2 === 0 ? w * 0.075 : w * 0.042;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#DC2626";
    ctx.font = `900 ${Math.round(h * 0.042)}px Impact, Arial Black, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fxText, 0, 0);
    ctx.restore();
  }

  // Clean Broadcast Flash Episode Subtitle Bar (no static comic speech balloons)
  if (showSubtitles && text.trim()) {
    const barW = Math.min(w * 0.88, 1080);
    const barX = (w - barW) / 2;
    const barH = Math.round(h * 0.14);
    const barY = h - barH - Math.round(h * 0.035);

    ctx.fillStyle = "rgba(9, 10, 13, 0.86)";
    ctx.strokeStyle = "#FACC15";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#FACC15";
    ctx.font = `800 ${Math.round(h * 0.028)}px Inter, Arial, sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(speaker.toUpperCase(), barX + 20, barY + Math.round(barH * 0.34));

    ctx.fillStyle = "#F9FAFB";
    ctx.font = `600 ${Math.round(h * 0.032)}px Inter, Arial, sans-serif`;
    const words = text.split(/\s+/);
    let line = "";
    let ly = barY + Math.round(barH * 0.68);
    const maxW = barW - 40;
    let lineCount = 0;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, barX + 20, ly);
        line = word;
        lineCount++;
        ly += Math.round(h * 0.036);
        if (lineCount >= 1) break;
      } else {
        line = test;
      }
    }
    if (line && lineCount < 2) ctx.fillText(line, barX + 20, ly);
  }
  ctx.restore();
}

function drawPixelSpriteOnStage(
  ctx: CanvasRenderingContext2D,
  sprite: Pixel2DSprite,
  cx: number,
  baseY: number,
  totalSizePx: number,
  t: number
) {
  if (!sprite.frames.length) return;
  const frameIdx = Math.floor(t * Math.max(2, sprite.fps || 6)) % sprite.frames.length;
  const frame = sprite.frames[frameIdx];
  const grid = sprite.size || 16;
  const cell = totalSizePx / grid;
  const startX = cx - totalSizePx / 2;
  const bob = Math.sin(t * 4) * 5;
  const startY = baseY - totalSizePx + bob;
  ctx.save();
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const col = frame.pixels[r * grid + c];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(
        Math.floor(startX + c * cell),
        Math.floor(startY + r * cell),
        Math.ceil(cell),
        Math.ceil(cell)
      );
    }
  }
  ctx.restore();
}

export function buildStandaloneCalicoHtml(
  episode: CalicoEpisode,
  artSprites?: Pixel2DSprite[],
  musicDataUrl?: string
): string {
  const safeTitle = (episode.title || "CalicoForge Flash").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const payload = JSON.stringify({
    ...episode,
    artSprites: artSprites ?? [],
    musicDataUrl: musicDataUrl ?? "",
  }).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${safeTitle}</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;background:#090A0D;color:#F2F3F5;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;padding:16px;gap:12px}
  .bar{width:min(96vw,1040px);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;background:#111318;border:1px solid #232732;padding:10px 14px;border-radius:6px;font-size:13px}
  .btn{background:#FACC15;color:#000;border:2px solid #000;border-radius:4px;padding:7px 14px;font-weight:800;cursor:pointer}
  .btn2,select{background:#1A1E29;color:#F2F3F5;border:1px solid #2E3446;border-radius:4px;padding:7px 12px;cursor:pointer}
  canvas{width:min(96vw,1040px);aspect-ratio:16/9;background:#000;border:3px solid #000;border-radius:6px;box-shadow:0 24px 60px rgba(0,0,0,0.65)}
</style>
</head>
<body>
<div class="bar">
  <strong>${safeTitle}</strong>
  <span id="info">Skit 1 / ${episode.skits.length}</span>
  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
    <select id="jump"></select>
    <button class="btn" id="play">Reproducir / Pausa</button>
    <button class="btn2" id="prev">Anterior</button>
    <button class="btn2" id="next">Siguiente</button>
  </div>
</div>
<canvas id="c" width="1280" height="720"></canvas>
<script>
const EP = ${payload};
const c = document.getElementById('c');
const ctx = c.getContext('2d');
const jump = document.getElementById('jump');
let idx = 0, playing = true, skitTime = 0, sfxFired = false, last = performance.now();
let bgm = null;
if (EP.musicDataUrl) {
  bgm = new Audio(EP.musicDataUrl);
  bgm.loop = true;
  bgm.volume = EP.musicVolume ?? 0.35;
}
(EP.skits || []).forEach((s, i) => {
  const o = document.createElement('option');
  o.value = String(i);
  o.textContent = '#' + (i + 1) + ' · ' + (s.title || '').slice(0, 24);
  jump.appendChild(o);
});
jump.onchange = () => { idx = Number(jump.value) || 0; skitTime = 0; sfxFired = false; };

function sfx(kind){
  if(!kind || kind==='none') return;
  try{
    const ac=new (window.AudioContext||window.webkitAudioContext)(), now=ac.currentTime, o=ac.createOscillator(), g=ac.createGain();
    if(kind==='boing'){o.type='triangle';o.frequency.setValueAtTime(160,now);o.frequency.exponentialRampToValueAtTime(580,now+.2);}
    else if(kind==='laser'){o.type='sawtooth';o.frequency.setValueAtTime(920,now);o.frequency.exponentialRampToValueAtTime(150,now+.25);}
    else{o.type='square';o.frequency.setValueAtTime(140,now);o.frequency.exponentialRampToValueAtTime(45,now+.35);}
    g.gain.setValueAtTime(0.18,now);g.gain.exponentialRampToValueAtTime(0.001,now+.36);
    o.connect(g);g.connect(ac.destination);o.start();o.stop(now+.38);
  }catch{}
}

function drawSprite(sp, cx, by, sizePx, t){
  if(!sp||!sp.frames||!sp.frames.length) return;
  const f=sp.frames[Math.floor(t*(sp.fps||6))%sp.frames.length], g=sp.size||16, cell=sizePx/g;
  const sx=cx-sizePx/2, sy=by-sizePx+Math.sin(t*4)*5;
  for(let r=0;r<g;r++)for(let col=0;col<g;col++){const px=f.pixels[r*g+col];if(!px)continue;ctx.fillStyle=px;ctx.fillRect(Math.floor(sx+col*cell),Math.floor(sy+r*cell),Math.ceil(cell),Math.ceil(cell));}
}

function drawChar(ch, cx, baseY, sc, t, speaking, flip){
  const bounce = speaking ? Math.abs(Math.sin(t*14))*11*sc : Math.sin(t*3.2)*2.5*sc;
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,0.34)';
  const ss=Math.max(0.7,1-bounce/(60*sc));
  ctx.beginPath();ctx.ellipse(cx,baseY+4*sc,52*sc*ss,12*sc*ss,0,0,Math.PI*2);ctx.fill();
  ctx.restore();

  ctx.save();
  const sqY = speaking ? 1+Math.sin(t*14)*0.045 : 1+Math.sin(t*3.2)*0.015;
  ctx.translate(cx, baseY - bounce);
  ctx.scale(flip ? -(1/sqY) : 1/sqY, sqY);
  ctx.lineWidth = 5*sc; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round';
  const headR = (ch.archetype==='chibi-hero'?54:ch.archetype==='boss'?68:64)*sc, bW=(ch.archetype==='boss'?86:58)*sc, bH=68*sc;
  if(ch.prop==='cape'||ch.archetype==='calico'){
    ctx.fillStyle=ch.secondaryColor||'#DC2626';
    ctx.beginPath();ctx.moveTo(-bW*.35,-bH-18*sc);ctx.quadraticCurveTo(-bW*.95,-bH*.5, -bW*1.18,-12*sc+Math.sin(t*8.5)*14*sc);ctx.lineTo(-bW*.2,-8*sc);ctx.closePath();ctx.fill();ctx.stroke();
  }
  const backSwing = speaking ? Math.sin(t*10+1.5)*10*sc : Math.sin(t*3)*3*sc;
  ctx.fillStyle='#FDBA74';ctx.beginPath();ctx.roundRect(-bW*.72,-24*sc-bH*.75+backSwing,26*sc,15*sc,7*sc);ctx.fill();ctx.stroke();
  ctx.fillStyle='#111827';ctx.fillRect(-bW*.32,-28*sc,18*sc,22*sc);ctx.strokeRect(-bW*.32,-28*sc,18*sc,22*sc);
  ctx.fillRect(bW*.08,-28*sc,18*sc,22*sc);ctx.strokeRect(bW*.08,-28*sc,18*sc,22*sc);
  ctx.fillStyle=ch.secondaryColor||'#1F2937';ctx.beginPath();ctx.roundRect(-bW*.36,-12*sc,28*sc,14*sc,5*sc);ctx.roundRect(bW*.06,-12*sc,28*sc,14*sc,5*sc);ctx.fill();ctx.stroke();
  ctx.fillStyle=ch.primaryColor||'#FACC15';ctx.beginPath();ctx.roundRect(-bW*.5,-26*sc-bH,bW,bH,14*sc);ctx.fill();
  ctx.fillStyle='rgba(0,0,0,0.16)';ctx.beginPath();ctx.roundRect(-bW*.5,-26*sc-bH,bW*.28,bH,[14*sc,0,0,14*sc]);ctx.fill();
  ctx.beginPath();ctx.roundRect(-bW*.5,-26*sc-bH,bW,bH,14*sc);ctx.stroke();
  ctx.fillStyle='#111827';ctx.fillRect(-bW*.5,-38*sc,bW,10*sc);ctx.strokeRect(-bW*.5,-38*sc,bW,10*sc);
  ctx.fillStyle='#FDE047';ctx.fillRect(-9*sc,-40*sc,18*sc,14*sc);ctx.strokeRect(-9*sc,-40*sc,18*sc,14*sc);
  const armSw = speaking ? Math.sin(t*12)*16*sc : 0;
  ctx.fillStyle='#FED7AA';ctx.beginPath();ctx.roundRect(bW*.36,-24*sc-bH*.72+armSw*.25,28*sc,15*sc,7*sc);ctx.fill();ctx.stroke();

  const hy=-26*sc-bH-headR*.82;
  ctx.fillStyle=ch.archetype==='operative'?'#E2E8F0':ch.archetype==='robot-chibi'?'#94A3B8':ch.archetype==='alien'?'#34D399':'#FED7AA';ctx.beginPath();ctx.arc(0,hy,headR,0,Math.PI*2);ctx.fill();ctx.stroke();
  if(ch.archetype==='wizard'){ctx.fillStyle=ch.primaryColor||'#6D28D9';ctx.beginPath();ctx.moveTo(-headR*1.15,hy-headR*.45);ctx.lineTo(0,hy-headR*1.75);ctx.lineTo(headR*1.15,hy-headR*.45);ctx.closePath();ctx.fill();ctx.stroke();}
  if(ch.archetype==='robot-chibi'){ctx.beginPath();ctx.moveTo(0,hy-headR);ctx.lineTo(0,hy-headR*1.38);ctx.stroke();ctx.fillStyle='#EF4444';ctx.beginPath();ctx.arc(0,hy-headR*1.44,8*sc,0,Math.PI*2);ctx.fill();ctx.stroke();}
  if(ch.archetype==='alien'){[-0.45,0.45].forEach(d=>{ctx.beginPath();ctx.moveTo(headR*d*.5,hy-headR*.85);ctx.lineTo(headR*d*1.1,hy-headR*1.45);ctx.stroke();ctx.fillStyle='#FACC15';ctx.beginPath();ctx.arc(headR*d*1.1,hy-headR*1.45,7*sc,0,Math.PI*2);ctx.fill();ctx.stroke();});}
  if(ch.archetype==='calico'||ch.prop==='helmet'){
    ctx.fillStyle=ch.primaryColor||'#FACC15';ctx.beginPath();ctx.arc(0,hy,headR,Math.PI,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.save();ctx.strokeStyle='rgba(255,255,255,0.55)';ctx.lineWidth=4*sc;ctx.beginPath();ctx.arc(0,hy,headR*.78,Math.PI*1.18,Math.PI*1.48);ctx.stroke();ctx.restore();
  }
  const ey=hy-headR*.08, ex=headR*.3, er=headR*.24;
  if(!speaking && (t%3.4)>3.24){
    ctx.beginPath();ctx.moveTo(-ex-er,ey);ctx.lineTo(-ex+er,ey);ctx.moveTo(ex-er,ey);ctx.lineTo(ex+er,ey);ctx.stroke();
  } else {
    ctx.fillStyle='#FFF';
    [-ex,ex].forEach(x=>{ctx.beginPath();ctx.ellipse(x,ey,er,er*1.04,0,0,Math.PI*2);ctx.fill();ctx.stroke();});
    [-ex+4*sc,ex+4*sc].forEach(x=>{
      ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x,ey,6.5*sc,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#FFF';ctx.beginPath();ctx.arc(x-2*sc,ey-2*sc,2*sc,0,Math.PI*2);ctx.fill();
    });
  }
  const mY=hy+headR*.43, mOpen=speaking&&(Math.floor(t*11)%2===0);
  ctx.fillStyle='#7F1D1D';
  if(mOpen){ctx.beginPath();ctx.ellipse(0,mY,14*sc,16*sc,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
  else{ctx.beginPath();ctx.moveTo(-16*sc,mY);ctx.lineTo(16*sc,mY);ctx.stroke();}
  ctx.restore();
}

function drawBg(bg, t){
  const g=ctx.createLinearGradient(0,0,0,540);
  if(bg==='bar'){g.addColorStop(0,'#2A0F05');g.addColorStop(1,'#6C2E0D');}
  else if(bg==='oficina'){g.addColorStop(0,'#F1F5F9');g.addColorStop(1,'#CBD5E1');}
  else if(bg==='azotea'){g.addColorStop(0,'#090D1F');g.addColorStop(1,'#312E81');}
  else if(bg==='cosmos'){g.addColorStop(0,'#04050C');g.addColorStop(1,'#1E1033');}
  else if(bg==='mazmorra'){g.addColorStop(0,'#0F0C18');g.addColorStop(1,'#2A1F3D');}
  else if(bg==='estadio'){g.addColorStop(0,'#0F172A');g.addColorStop(1,'#1D4ED8');}
  else if(bg==='laboratorio'){g.addColorStop(0,'#0B1622');g.addColorStop(1,'#163042');}
  else if(bg==='playa'){g.addColorStop(0,'#0284C7');g.addColorStop(1,'#7DD3FC');}
  else{g.addColorStop(0,'#2563EB');g.addColorStop(1,'#BAE6FD');}
  ctx.fillStyle=g;ctx.fillRect(0,0,1280,720);
  if(bg==='calle'){
    ctx.fillStyle='#94A3B8';for(let i=0;i<5;i++){const bh=240+((i*37)%110);ctx.fillRect(i*260,540-bh,230,bh);ctx.strokeRect(i*260,540-bh,230,bh);}
  } else if(bg==='cosmos'){
    for(let i=0;i<24;i++){ctx.fillStyle='rgba(250,204,21,'+(0.4+0.5*Math.sin(t*3+i))+')';ctx.fillRect(((i*197)%100)*12.8,((i*113)%70)*7.2,4,4);}
  } else if(bg==='playa'){
    ctx.fillStyle='#0EA5E9';ctx.fillRect(0,415,1280,130);
  }
  ctx.fillStyle = bg==='bar'?'#78350F':bg==='oficina'?'#92400E':bg==='estadio'?'#15803D':bg==='playa'?'#FCD34D':'#1E293B';
  ctx.fillRect(0,540,1280,180);ctx.strokeStyle='#000';ctx.lineWidth=5;ctx.strokeRect(-4,540,1288,184);
}

function drawSubtitle(sp, tx){
  if(!tx) return;
  ctx.fillStyle='rgba(9,10,13,0.88)';ctx.strokeStyle='#FACC15';ctx.lineWidth=3;
  ctx.beginPath();ctx.roundRect(80,590,1120,104,10);ctx.fill();ctx.stroke();
  ctx.fillStyle='#FACC15';ctx.font='800 20px Inter,sans-serif';ctx.fillText((sp||'').toUpperCase(),104,624);
  ctx.fillStyle='#F9FAFB';ctx.font='600 24px Inter,sans-serif';
  const words=(tx||'').split(/\\s+/);let l='',y=658,lc=0;
  for(const w of words){const test=l?l+' '+w:w;if(ctx.measureText(test).width>1060&&l){ctx.fillText(l,104,y);l=w;lc++;y+=28;if(lc>=1)break;}else l=test;}
  if(l&&lc<2)ctx.fillText(l,104,y);
}

document.getElementById('play').onclick=()=>{playing=!playing;if(bgm){if(playing)bgm.play().catch(()=>{});else bgm.pause();}};
document.getElementById('prev').onclick=()=>{idx=(idx-1+EP.skits.length)%EP.skits.length;skitTime=0;sfxFired=false;jump.value=String(idx);};
document.getElementById('next').onclick=()=>{idx=(idx+1)%EP.skits.length;skitTime=0;sfxFired=false;jump.value=String(idx);};

function frame(now){
  const dt=Math.min(0.05,(now-last)/1000);last=now;
  const sk=EP.skits[idx]||EP.skits[0];
  if(playing&&sk){
    skitTime+=dt;
    if(!sfxFired&&skitTime>0.15){sfxFired=true;sfx(sk.soundEffect);}
    if(skitTime>=Math.max(2,sk.durationSec||8)){idx=(idx+1)%EP.skits.length;skitTime=0;sfxFired=false;jump.value=String(idx);}
  }
  document.getElementById('info').textContent='Skit '+(idx+1)+' / '+EP.skits.length+' · '+(sk?sk.title:'');
  if(sk){
    const dur=Math.max(2,sk.durationSec||8);
    const p=Math.max(0,Math.min(1,skitTime/dur));
    const sp=p*p*(3-2*p);
    const z0=sk.cameraZoom||1, z1=sk.cameraZoomEnd??z0;
    const zCur=z0+(z1-z0)*sp;
    const panCur=(sk.cameraPanX||0)*1280*sp;
    ctx.save();
    if(playing && (sk.soundEffect==='boom'||sk.soundEffect==='slap'||sk.soundEffect==='laser') && skitTime>=0.14 && skitTime<=0.5){
      const d=1-(skitTime-0.14)/0.36;const amp=(sk.soundEffect==='boom'?13:7)*d;
      ctx.translate(Math.sin(skitTime*75)*amp, Math.cos(skitTime*62)*amp*0.7);
    }
    if(zCur!==1 || panCur!==0){
      ctx.translate(640-panCur,360);
      ctx.scale(zCur,zCur);
      ctx.translate(-640,-360);
    }
    drawBg(sk.bgSetting, now/1000);
    if(sk.spriteDecorId){const spSprite=(EP.artSprites||[]).find(x=>x.id===sk.spriteDecorId);if(spSprite)drawSprite(spSprite,640,515,112,now/1000);}
    const chars=EP.characters||[];
    const hasSecond=Boolean(sk.secondaryDialogue&&chars.length>1);
    const half=dur*0.55;
    const secondTurn=hasSecond&&skitTime>=half;
    const ax0=sk.charAXStart??(hasSecond||chars[1]?0.3:0.48), ax1=sk.charAXEnd??ax0;
    const bx0=sk.charBXStart??0.7, bx1=sk.charBXEnd??bx0;
    if(chars[0])drawChar(chars[0],1280*(ax0+(ax1-ax0)*sp),620,1.25,now/1000,!secondTurn&&playing,false);
    if(chars[1])drawChar(chars[1],1280*(bx0+(bx1-bx0)*sp),620,1.2,now/1000,secondTurn&&playing,true);
    drawSubtitle(secondTurn?(sk.secondarySpeaker||chars[1]?.name):sk.dialogueSpeaker, secondTurn?sk.secondaryDialogue:sk.dialogueText);
    ctx.restore();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script>
</body>
</html>`;
}

export function CalicoForgeStudio({
  project,
  aiSettings,
  onOpenAiModal,
  mediaMap,
  onUpdateProject,
  onRegisterMedia,
  onSendClipToVideo,
  onNavigateStudio,
}: CalicoForgeStudioProps) {
  const episode: CalicoEpisode =
    project.forges?.calicoforge ?? defaultCalicoEpisode();
  const artSprites = project.pixel2d?.sprites ?? [];
  const audioAssets = useMemo(
    () => (mediaMap ? Array.from(mediaMap.values()).filter((a) => a.kind === "audio") : []),
    [mediaMap]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const [selectedSkitId, setSelectedSkitId] = useState<string>(
    episode.skits[0]?.id || ""
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSkitIdx, setPlaySkitIdx] = useState(0);
  const [speechPreview, setSpeechPreview] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [muted, setMuted] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(8);
  const [aiBusy, setAiBusy] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [scrubSec, setScrubSec] = useState(0);

  const playClockRef = useRef({ t: 0, sfxDone: false, spokenPhase: -1 });
  const scrubSyncRef = useRef(0);
  const recAudioRef = useRef<{ ctx: AudioContext; dest: MediaStreamAudioDestinationNode } | null>(null);

  // Sync Mediateca / MúsicaForge background track during live playback
  useEffect(() => {
    if (bgmRef.current) {
      bgmRef.current.pause();
      bgmRef.current = null;
    }
    const asset = episode.musicMediaId ? mediaMap?.get(episode.musicMediaId) : undefined;
    if (!asset) return;
    const el = new Audio(asset.url);
    el.loop = true;
    el.volume = muted ? 0 : episode.musicVolume ?? 0.35;
    bgmRef.current = el;
    if (isPlaying && !isRecording) {
      el.play().catch(() => {});
    }
    return () => {
      el.pause();
    };
  }, [episode.musicMediaId, mediaMap]);

  useEffect(() => {
    const el = bgmRef.current;
    if (!el) return;
    el.volume = muted ? 0 : episode.musicVolume ?? 0.35;
    if (isPlaying && !isRecording) el.play().catch(() => {});
    else el.pause();
  }, [isPlaying, isRecording, muted, episode.musicVolume]);

  useEffect(() => {
    if (!isPlaying) {
      playClockRef.current = { t: 0, sfxDone: false, spokenPhase: -1 };
      setScrubSec(0);
    }
  }, [selectedSkitId]);

  const activeSkitIndex = useMemo(() => {
    if (isPlaying && episode.skits[playSkitIdx]) return playSkitIdx;
    const idx = episode.skits.findIndex((s) => s.id === selectedSkitId);
    return idx >= 0 ? idx : 0;
  }, [isPlaying, playSkitIdx, episode.skits, selectedSkitId]);

  const activeSkit = episode.skits[activeSkitIndex] ?? episode.skits[0];
  const totalDurationSec = useMemo(
    () => episode.skits.reduce((acc, s) => acc + Math.max(1, s.durationSec || 8), 0),
    [episode.skits]
  );

  const patchEpisode = (
    updater: (ep: CalicoEpisode) => CalicoEpisode,
    recordHistory = false
  ) => {
    onUpdateProject((prev) => {
      const baseForges = prev.forges ?? defaultForgeSuite();
      const curEp = baseForges.calicoforge ?? defaultCalicoEpisode();
      return {
        ...prev,
        forges: {
          ...baseForges,
          calicoforge: updater(curEp),
        },
      };
    }, recordHistory);
  };

  const patchSkit = (id: string, patch: Partial<CalicoSkit>) => {
    patchEpisode((ep) => ({
      ...ep,
      skits: ep.skits.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const patchChar = (id: string, patch: Partial<CalicoCharacter>) => {
    patchEpisode((ep) => ({
      ...ep,
      characters: ep.characters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const addCharacter = () => {
    const idx = episode.characters.length + 1;
    patchEpisode(
      (ep) => ({
        ...ep,
        characters: [
          ...ep.characters,
          {
            id: uid("cc"),
            name: `Personaje ${idx}`,
            archetype: "weird-neighbor",
            primaryColor: idx % 2 === 0 ? "#22C55E" : "#A855F7",
            secondaryColor: "#111827",
            expression: "neutral",
            prop: "none",
          },
        ],
      }),
      true
    );
  };

  const duplicateCharacter = (ch: CalicoCharacter) => {
    const newId = uid("cc");
    patchEpisode(
      (ep) => ({
        ...ep,
        characters: [
          ...ep.characters,
          { ...ch, id: newId, name: `${ch.name} II` },
        ],
      }),
      true
    );
    setStatusMsg(`Actor "${ch.name}" duplicado en el reparto.`);
  };

  const addSkit = () => {
    const newId = uid("cs");
    const n = episode.skits.length + 1;
    const sp = episode.characters[0]?.name || "Cálico Electrónico";
    patchEpisode(
      (ep) => ({
        ...ep,
        skits: [
          ...ep.skits,
          {
            id: newId,
            title: `Skit ${String(n).padStart(2, "0")} · Nuevo Gag Flash`,
            durationSec: 12,
            bgSetting: "calle",
            dialogueSpeaker: sp,
            dialogueText: "¡Esto en animación Flash a 24 fotogramas va a ser épico!",
            soundEffect: "boing",
            mouthShape: "auto",
            fxText: "¡ZAS!",
            cameraZoom: 1,
          },
        ],
      }),
      true
    );
    setSelectedSkitId(newId);
  };

  const addBatchSkits = (batchCount: number) => {
    const startIdx = episode.skits.length + 1;
    const cast = episode.characters;
    const sfxPool: CalicoSkit["soundEffect"][] = ["boing", "boom", "slap", "laser", "none"];
    const bgPool: CalicoSkit["bgSetting"][] = [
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
    ];
    const fxPool = ["¡ZASCA!", "¡PLOF!", "¡BOING!", "¡BUM!", "¡FLASH!", ""];
    const generated: CalicoSkit[] = Array.from({ length: batchCount }, (_, i) => {
      const n = startIdx + i;
      const mainChar = cast[i % Math.max(1, cast.length)];
      const coChar = cast.length > 1 ? cast[(i + 1) % cast.length] : undefined;
      return {
        id: uid("cs"),
        title: `Skit ${String(n).padStart(2, "0")} · Escena Flash ${n}`,
        durationSec: 9 + (i % 5),
        bgSetting: bgPool[i % bgPool.length],
        dialogueSpeaker: mainChar?.name || "Protagonista",
        dialogueText: `Bloque ${n}: ¡Tenemos que resolver este lío antes de que acabe la escena!`,
        secondarySpeaker: coChar?.name,
        secondaryDialogue: coChar
          ? `¡Pues date prisa que solo quedan ${8 + (i % 4)} segundos de animación!`
          : undefined,
        soundEffect: sfxPool[i % sfxPool.length],
        mouthShape: "auto",
        fxText: fxPool[i % fxPool.length],
        cameraZoom: i % 3 === 0 ? 1.08 : 1,
      };
    });
    patchEpisode(
      (ep) => ({ ...ep, skits: [...ep.skits, ...generated] }),
      true
    );
    setSelectedSkitId(generated[0].id);
    setStatusMsg(`Añadidos +${batchCount} skits Flash (${episode.skits.length + batchCount} totales).`);
  };

  const duplicateSkit = (sk: CalicoSkit) => {
    const newId = uid("cs");
    patchEpisode(
      (ep) => {
        const idx = ep.skits.findIndex((s) => s.id === sk.id);
        const copy = { ...sk, id: newId, title: `${sk.title} (copia)` };
        const arr = [...ep.skits];
        arr.splice(idx + 1, 0, copy);
        return { ...ep, skits: arr };
      },
      true
    );
    setSelectedSkitId(newId);
  };

  const moveSkit = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= episode.skits.length) return;
    patchEpisode((ep) => {
      const arr = [...ep.skits];
      const [item] = arr.splice(idx, 1);
      arr.splice(next, 0, item);
      return { ...ep, skits: arr };
    }, true);
  };

  const removeSkit = (id: string) => {
    if (episode.skits.length <= 1) return;
    patchEpisode(
      (ep) => ({ ...ep, skits: ep.skits.filter((s) => s.id !== id) }),
      true
    );
  };

  // Real-time Flash Canvas Loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();

    const speakLine = (txt: string) => {
      if (!speechPreview || muted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(txt);
        u.lang = "es-ES";
        u.rate = 1.12;
        window.speechSynthesis.speak(u);
      } catch {
        // ignore
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const sk = episode.skits[activeSkitIndex] ?? episode.skits[0];
      const dur = Math.max(2, sk?.durationSec || 10);
      if (isPlaying && sk) {
        playClockRef.current.t += dt;
        const snapped = Math.round(playClockRef.current.t * 10) / 10;
        if (snapped !== scrubSyncRef.current) {
          scrubSyncRef.current = snapped;
          setScrubSec(Math.min(dur, playClockRef.current.t));
        }
        if (!playClockRef.current.sfxDone && playClockRef.current.t >= 0.12) {
          playClockRef.current.sfxDone = true;
          if (!muted) {
            playCalicoSfx(
              sk.soundEffect,
              recAudioRef.current?.ctx,
              recAudioRef.current?.dest
            );
          }
        }
        const splitAt = sk.secondaryDialogue ? dur * 0.55 : dur + 1;
        const phase = playClockRef.current.t >= splitAt ? 1 : 0;
        if (phase !== playClockRef.current.spokenPhase) {
          playClockRef.current.spokenPhase = phase;
          speakLine(phase === 1 ? sk.secondaryDialogue || "" : sk.dialogueText);
        }
        if (playClockRef.current.t >= dur) {
          playClockRef.current = { t: 0, sfxDone: false, spokenPhase: -1 };
          setScrubSec(0);
          if (playSkitIdx + 1 < episode.skits.length) {
            setPlaySkitIdx((p) => p + 1);
          } else {
            setPlaySkitIdx(0);
            setIsPlaying(false);
          }
        }
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx && sk) {
        const w = canvas.width;
        const h = canvas.height;
        const timelineT = isPlaying ? playClockRef.current.t : scrubSec;
        const t = isPlaying || scrubSec > 0 ? timelineT : now / 1000;
        const progress = Math.max(0, Math.min(1, timelineT / dur));
        const smoothP = progress * progress * (3 - 2 * progress);
        const hasSecondary = Boolean(sk.secondaryDialogue && episode.characters.length > 1);
        const secondTurn = (isPlaying || scrubSec > 0) && hasSecondary && timelineT >= dur * 0.55;

        ctx.save();
        const zoomStart = sk.cameraZoom || 1;
        const zoomEnd = sk.cameraZoomEnd ?? zoomStart;
        const curZoom = zoomStart + (zoomEnd - zoomStart) * smoothP;
        const curPanX = (sk.cameraPanX ?? 0) * w * smoothP;
        // Damped Flash camera impact shake when SFX hits (0.12s..0.48s)
        const hasShakeSfx = sk.soundEffect === "boom" || sk.soundEffect === "slap" || sk.soundEffect === "laser";
        if (isPlaying && hasShakeSfx && t >= 0.12 && t <= 0.5) {
          const decay = 1 - (t - 0.12) / 0.38;
          const amp = (sk.soundEffect === "boom" ? 13 : 7) * decay;
          ctx.translate(Math.sin(t * 75) * amp, Math.cos(t * 62) * amp * 0.7);
        }
        if (curZoom !== 1 || curPanX !== 0) {
          ctx.translate(w / 2 - curPanX, h / 2);
          ctx.scale(curZoom, curZoom);
          ctx.translate(-w / 2, -h / 2);
        }

        drawFlashBackdrop(ctx, w, h, sk.bgSetting, t);

        if (sk.spriteDecorId) {
          const decorSprite = artSprites.find((sp) => sp.id === sk.spriteDecorId);
          if (decorSprite) {
            drawPixelSpriteOnStage(ctx, decorSprite, w * 0.5, h * 0.72, Math.round(w * 0.09), t);
          }
        }

        const chars = episode.characters;
        const leftChar = chars[0];
        const rightChar = chars[1];
        const extraChar = chars[2];
        const speakerName = ((secondTurn ? sk.secondarySpeaker : sk.dialogueSpeaker) || "").toLowerCase();

        const defaultAx = hasSecondary || rightChar ? 0.28 : 0.48;
        const ax0 = sk.charAXStart ?? defaultAx;
        const ax1 = sk.charAXEnd ?? ax0;
        const leftX = w * (ax0 + (ax1 - ax0) * smoothP);

        const bx0 = sk.charBXStart ?? 0.72;
        const bx1 = sk.charBXEnd ?? bx0;
        const rightX = w * (bx0 + (bx1 - bx0) * smoothP);

        if (leftChar) {
          const speaking =
            !secondTurn || leftChar.name.toLowerCase().includes(speakerName);
          drawFlashCharacter(
            ctx,
            leftChar,
            leftX,
            h * 0.87,
            w / 1020,
            t,
            speaking,
            sk.mouthShape
          );
        }
        if (rightChar) {
          const speaking = secondTurn || rightChar.name.toLowerCase().includes(speakerName);
          drawFlashCharacter(
            ctx,
            rightChar,
            rightX,
            h * 0.87,
            w / 1050,
            t,
            speaking,
            sk.mouthShape,
            true
          );
        }
        if (extraChar && chars.length >= 3) {
          drawFlashCharacter(
            ctx,
            extraChar,
            w * 0.51,
            h * 0.83,
            (w / 1050) * 0.85,
            t,
            extraChar.name.toLowerCase() === speakerName,
            sk.mouthShape
          );
        }

        const bubbleSp = secondTurn
          ? sk.secondarySpeaker || rightChar?.name || "Co-protagonista"
          : sk.dialogueSpeaker;
        const bubbleTxt = secondTurn ? sk.secondaryDialogue || "" : sk.dialogueText;
        drawFlashBubbleAndFx(ctx, w, h, bubbleSp, bubbleTxt, sk.fxText, secondTurn, showSubtitles);
        ctx.restore();
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [episode, activeSkitIndex, isPlaying, playSkitIdx, speechPreview, showSubtitles, muted, scrubSec]);

  const handleAiGenerateEpisode = async (appendMode: boolean) => {
    setAiBusy(true);
    setStatusMsg(
      appendMode
        ? `Generando bloque adicional de ${aiCount} skits Flash 2D...`
        : `Guionizando episodio Flash 2D (${aiCount} skits)...`
    );
    try {
      const promptBrief = {
        ...project.brief,
        calicoIdea: aiTopic.trim() || project.brief.product || project.brief.name,
        existingCharacters: episode.characters.map((c) => c.name),
      };
      const data = await runForgeAi<Record<string, unknown>>({
        targetMode: "calicoforge",
        brief: promptBrief,
        count: aiCount,
        aiSettings,
        extraPrompt: aiTopic.trim(),
      });

      const newChars: CalicoCharacter[] = Array.isArray(data.characters)
        ? data.characters.map((c: Record<string, unknown>, i: number) => ({
            id: String(c.id || uid(`cc${i}`)),
            name: String(c.name || `Personaje ${i + 1}`),
            archetype: (["calico", "chibi-hero", "weird-neighbor", "boss", "operative"].includes(
              String(c.archetype)
            )
              ? c.archetype
              : "calico") as CalicoCharacter["archetype"],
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
        : episode.characters;

      const newSkits: CalicoSkit[] = Array.isArray(data.skits)
        ? data.skits.map((s: Record<string, unknown>, i: number) => ({
            id: uid("cs"),
            title: String(s.title || `Skit ${i + 1}`),
            durationSec: Math.max(5, Math.min(30, Number(s.durationSec) || 10)),
            bgSetting: (["calle", "bar", "oficina", "estudio", "azotea", "cosmos"].includes(
              String(s.bgSetting)
            )
              ? s.bgSetting
              : "bar") as CalicoSkit["bgSetting"],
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
        : [];

      if (newSkits.length === 0) throw new Error("La IA no devolvió skits válidos.");

      patchEpisode(
        (ep) => ({
          ...ep,
          title: !appendMode && data.title ? String(data.title) : ep.title,
          characters: !appendMode && newChars.length > 0 ? newChars : ep.characters,
          skits: appendMode ? [...ep.skits, ...newSkits] : newSkits,
        }),
        true
      );
      if (!appendMode) setSelectedSkitId(newSkits[0].id);
      setStatusMsg(
        appendMode
          ? `Añadidos +${newSkits.length} skits Flash al episodio (${episode.skits.length + newSkits.length} totales).`
          : `Generado episodio con ${newSkits.length} skits Flash 2D.`
      );
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error generando episodio Flash.");
    } finally {
      setAiBusy(false);
    }
  };

  const handleRecordFlashWebM = async (downloadDirect = false, fullEpisode = false) => {
    const canvas = canvasRef.current;
    if (!canvas || isRecording) return;
    setIsRecording(true);
    const startIdx = fullEpisode ? 0 : activeSkitIndex;
    const totalMs = fullEpisode
      ? episode.skits.reduce((acc, s) => acc + Math.max(2000, (s.durationSec || 8) * 1000), 0)
      : Math.max(3000, (activeSkit?.durationSec || 8) * 1000);

    setStatusMsg(
      fullEpisode
        ? `Grabando episodio completo (${episode.skits.length} skits · ${formatHms(totalMs / 1000)}) con SFX Flash en WebM...`
        : "Grabando skit Flash 2D + SFX en WebM..."
    );

    let audioCtx: AudioContext | null = null;
    try {
      const canvasStream = canvas.captureStream(24);
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AudioCtx();
      await audioCtx.resume();
      const dest = audioCtx.createMediaStreamDestination();
      recAudioRef.current = { ctx: audioCtx, dest };

      // Keep audio track active with subtle silent oscillator so MediaRecorder always locks audio stream
      const silenceOsc = audioCtx.createOscillator();
      const silenceGain = audioCtx.createGain();
      silenceGain.gain.value = 0.0001;
      silenceOsc.connect(silenceGain).connect(dest);
      silenceOsc.start();

      // Mix selected Mediateca / MúsicaForge background track into recording stream
      let bgmSrc: AudioBufferSourceNode | null = null;
      const musicAsset = episode.musicMediaId ? mediaMap?.get(episode.musicMediaId) : undefined;
      if (musicAsset) {
        try {
          const ab = await musicAsset.file.arrayBuffer();
          const dec = await audioCtx.decodeAudioData(ab);
          bgmSrc = audioCtx.createBufferSource();
          bgmSrc.buffer = dec;
          bgmSrc.loop = true;
          const bgmGain = audioCtx.createGain();
          bgmGain.gain.value = episode.musicVolume ?? 0.35;
          bgmSrc.connect(bgmGain);
          bgmGain.connect(dest);
          bgmGain.connect(audioCtx.destination);
          bgmSrc.start();
        } catch {
          bgmSrc = null;
        }
      }

      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);

      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm";
      const rec = new MediaRecorder(combinedStream, {
        mimeType: mime,
        videoBitsPerSecond: 6_500_000,
      });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<Blob>((resolve) => {
        rec.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
      });

      playClockRef.current = { t: 0, sfxDone: false, spokenPhase: -1 };
      setPlaySkitIdx(startIdx);
      setIsPlaying(true);
      rec.start(250);

      await new Promise((r) => setTimeout(r, totalMs + 180));
      rec.stop();
      setIsPlaying(false);
      silenceOsc.stop();
      try {
        bgmSrc?.stop();
      } catch {
        // ignore
      }

      const blob = await done;
      const base = slugifyName(
        fullEpisode ? episode.title : activeSkit?.title || episode.title,
        "calico-flash"
      );
      if (downloadDirect) {
        downloadBlob(blob, `${base}-flash.webm`);
        setStatusMsg(
          fullEpisode
            ? `Episodio completo Flash WebM con audio descargado (${episode.skits.length} skits).`
            : "Skit Flash WebM con audio descargado."
        );
      } else {
        const file = new File([blob], `${base}-flash.webm`, { type: "video/webm" });
        const asset = await onRegisterMedia(file, "video");
        onSendClipToVideo(asset);
        setStatusMsg(
          fullEpisode
            ? `Episodio Flash WebM (${episode.skits.length} skits) enviado a Vídeo Studio.`
            : "Clip Flash WebM con audio enviado a Vídeo Studio."
        );
      }
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error grabando WebM Flash.");
    } finally {
      recAudioRef.current = null;
      if (audioCtx) {
        try {
          await audioCtx.close();
        } catch {
          // ignore
        }
      }
      setIsRecording(false);
    }
  };

  const handleConvertSkitsToVideoScenes = async () => {
    setStatusMsg(`Renderizando ${episode.skits.length} skits Flash como escenas de Vídeo...`);
    const off = document.createElement("canvas");
    off.width = 1280;
    off.height = 720;
    const octx = off.getContext("2d");
    if (!octx) return;

    const newSlides: SlideItem[] = [];
    for (let i = 0; i < episode.skits.length; i++) {
      const sk = episode.skits[i];
      drawFlashBackdrop(octx, 1280, 720, sk.bgSetting, i * 0.7);
      const chars = episode.characters;
      if (chars[0]) {
        drawFlashCharacter(
          octx,
          chars[0],
          chars[1] ? 360 : 620,
          625,
          1.25,
          0.3,
          true,
          sk.mouthShape
        );
      }
      if (chars[1]) {
        drawFlashCharacter(octx, chars[1], 920, 625, 1.2, 0.3, false, sk.mouthShape, true);
      }
      drawFlashBubbleAndFx(octx, 1280, 720, sk.dialogueSpeaker, sk.dialogueText, sk.fxText, false);

      const blob = await new Promise<Blob | null>((res) => off.toBlob((b) => res(b), "image/png"));
      let mediaId: string | undefined;
      if (blob) {
        const asset = await onRegisterMedia(
          new File([blob], `skit-${i + 1}.png`, { type: "image/png" }),
          "image"
        );
        mediaId = asset.id;
      }

      const fullLine = sk.secondaryDialogue
        ? `${sk.dialogueSpeaker}: ${sk.dialogueText} — ${sk.secondarySpeaker || ""}: ${sk.secondaryDialogue}`
        : `${sk.dialogueSpeaker}: ${sk.dialogueText}`;

      newSlides.push({
        id: uid("cal_sl"),
        role: `Skit ${i + 1}`,
        layout: "foto-pura",
        kicker: episode.title,
        headline: sk.title,
        body: fullLine,
        cta: "",
        subtitle: fullLine,
        headlineScale: 0.9,
        lineHeight: 1.12,
        align: "left",
        mediaId,
        grade: defaultGrade(),
        durationSec: Math.max(4, sk.durationSec || 10),
        motion: i % 2 === 0 ? "zoom-in" : "pan-right",
        transition: "cut",
      });
    }

    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: { ...prev.graphic, slides: newSlides },
        video: { ...prev.video, format: "VIDEO_169", burnSubtitles: false },
      }),
      true
    );
    setStatusMsg(`${newSlides.length} skits Flash pasados a Vídeo Studio (listos para locución por lotes o WAV).`);
    onNavigateStudio("video");
  };

  const handleExportHtmlPlayer = async () => {
    let musicDataUrl: string | undefined;
    const musicAsset = episode.musicMediaId ? mediaMap?.get(episode.musicMediaId) : undefined;
    if (musicAsset) {
      musicDataUrl = await new Promise<string | undefined>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : undefined);
        reader.onerror = () => resolve(undefined);
        reader.readAsDataURL(musicAsset.file);
      });
    }
    const html = buildStandaloneCalicoHtml(episode, artSprites, musicDataUrl);
    const base = slugifyName(episode.title, "calico-flash");
    downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), `${base}-flash.html`);
    setStatusMsg(`Exportado ${base}-flash.html con motor vectorial completo.`);
  };

  const handleExportScriptMd = () => {
    const md = [
      `# ${episode.title}`,
      `*Serie Web Animation Flash 2D · ${episode.skits.length} skits · Duración total ${formatHms(totalDurationSec)}*`,
      "",
      `## Reparto Articulado`,
      ...episode.characters.map(
        (c) => `- **${c.name}** (${c.archetype} · expresión ${c.expression}${c.prop && c.prop !== "none" ? ` · ${c.prop}` : ""})`
      ),
      "",
      `## Guión por Skits`,
      ...episode.skits.map(
        (s, i) =>
          `### ${i + 1}. ${s.title} (${s.durationSec}s · ${s.bgSetting} · SFX: ${s.soundEffect})\n- **${s.dialogueSpeaker}:** ${s.dialogueText}${
            s.secondaryDialogue ? `\n- **${s.secondarySpeaker || "Co-protagonista"}:** ${s.secondaryDialogue}` : ""
          }${s.fxText ? `\n- *Onomatopeya:* ${s.fxText}` : ""}`
      ),
    ].join("\n\n");
    const base = slugifyName(episode.title, "calico-guion");
    downloadBlob(new Blob([md], { type: "text/markdown;charset=utf-8" }), `${base}-guion.md`);
    setStatusMsg(`Guión Flash exportado (${base}-guion.md).`);
  };

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[310px_minmax(0,1fr)_320px] bg-[var(--ui-bg)]">
      {/* Left Sidebar: Episode, AI Script Generator & Skits Sequence */}
      <aside className="border-r border-[var(--ui-border)] bg-[var(--ui-surface)] flex flex-col min-h-0">
        <div className="p-3.5 border-b border-[var(--ui-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FACC15] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" /> CalicoForge · Flash 2D
            </span>
            <span className="font-mono-num text-[10px] text-[var(--ui-muted)]">
              {episode.skits.length} skits · {formatHms(totalDurationSec)}
            </span>
          </div>

          <input
            type="text"
            value={episode.title}
            onChange={(e) => patchEpisode((ep) => ({ ...ep, title: e.target.value }))}
            className="w-full h-8 px-2.5 text-[12px] font-medium bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
          />

          {/* AI Flash Series Generator */}
          <div className="p-2.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] space-y-2">
            <div className="text-[11px] font-medium text-[var(--ui-ink)] flex items-center justify-between gap-1.5">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" /> Guionista Flash IA
              </span>
              <button
                type="button"
                onClick={onOpenAiModal}
                className="px-1.5 py-0.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[9px] font-mono text-[var(--ui-accent)] cursor-pointer truncate max-w-[115px]"
              >
                {AI_PROVIDER_META[aiSettings.provider].badge}
              </button>
            </div>
            <input
              type="text"
              placeholder="Tema del episodio (ej: el apagón del router)..."
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] placeholder:text-[var(--ui-muted)]"
            />
            <div className="flex items-center justify-between text-[10px] text-[var(--ui-muted)]">
              <span>Skits por bloque</span>
              <select
                value={aiCount}
                onChange={(e) => setAiCount(Number(e.target.value))}
                className="h-6 px-1.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value={6}>6 skits</option>
                <option value={12}>12 skits</option>
                <option value={24}>24 skits (Bloque largo)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => handleAiGenerateEpisode(false)}
                className="h-7 text-[11px] font-semibold bg-[#FACC15] hover:bg-[#fde047] text-[var(--ui-accent-ink)] rounded cursor-pointer disabled:opacity-40"
              >
                {aiBusy ? "..." : "Nuevo Episodio"}
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => handleAiGenerateEpisode(true)}
                className="h-7 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer disabled:opacity-40"
              >
                + Añadir Bloque
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-medium text-[var(--ui-muted)]">
              Plantillas de Serie Flash (Carga rápida)
            </span>
            <div className="grid grid-cols-3 gap-1">
              {CALICO_EPISODE_PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => {
                    const next = pr.build();
                    patchEpisode(() => next, true);
                    setSelectedSkitId(next.skits[0]?.id || "");
                    setPlaySkitIdx(0);
                    setIsPlaying(false);
                    setStatusMsg(`Plantilla "${pr.label}" cargada (${next.skits.length} skits).`);
                  }}
                  className="h-7 px-1.5 text-[10px] truncate bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  title={pr.label}
                >
                  {pr.label}
                </button>
              ))}
            </div>
          </div>
          {/* Soundtrack Bridge: Mediateca / MúsicaForge */}
          <div className="p-2 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-[var(--ui-muted)]">
              <span className="flex items-center gap-1 text-[var(--ui-accent)] font-medium">
                <Music className="w-3 h-3" /> Banda Sonora (Mediateca)
              </span>
              <span className="font-mono-num">
                {Math.round((episode.musicVolume ?? 0.35) * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <select
                value={episode.musicMediaId || ""}
                onChange={(e) =>
                  patchEpisode((ep) => ({ ...ep, musicMediaId: e.target.value || undefined }))
                }
                className="flex-1 h-6 px-1.5 text-[10px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="">Sin música de fondo</option>
                {audioAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onNavigateStudio("musica")}
                className="h-6 px-1.5 text-[10px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                title="Ir a MúsicaForge y guardar WAV en Mediateca"
              >
                Crear WAV
              </button>
            </div>
            {episode.musicMediaId && (
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={episode.musicVolume ?? 0.35}
                onChange={(e) =>
                  patchEpisode((ep) => ({ ...ep, musicVolume: Number(e.target.value) }))
                }
                className="w-full studio-slider"
              />
            )}
          </div>
        </div>

        {/* Skits Timeline List */}
        <div className="p-3 border-b border-[var(--ui-border)] space-y-2">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-[var(--ui-muted)]">
              Skits ({episode.skits.length})
            </span>
            <select
              value={activeSkit?.id || ""}
              onChange={(e) => {
                const idx = episode.skits.findIndex((s) => s.id === e.target.value);
                if (idx >= 0) {
                  setIsPlaying(false);
                  setSelectedSkitId(e.target.value);
                  setPlaySkitIdx(idx);
                }
              }}
              className="h-6 max-w-[125px] px-1 text-[10px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              title="Salto rápido por episodio largo"
            >
              {episode.skits.map((s, i) => (
                <option key={s.id} value={s.id}>
                  #{i + 1} · {s.title.slice(0, 18)}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addSkit}
              className="h-6 px-2 flex items-center gap-1 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => addBatchSkits(5)}
              className="h-6 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              +5 Skits
            </button>
            <button
              type="button"
              onClick={() => addBatchSkits(15)}
              className="h-6 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              +15 Largo
            </button>
            <button
              type="button"
              onClick={() => addBatchSkits(30)}
              className="h-6 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[#FACC15] cursor-pointer"
            >
              +30 Temp.
            </button>
          </div>
          <div className="pt-1 space-y-1">
            <span className="text-[10px] text-[var(--ui-muted)] block">
              Biblioteca de Escenas Flash ({CALICO_SKIT_LIBRARY.length})
            </span>
            <div className="grid grid-cols-2 gap-1">
              {CALICO_SKIT_LIBRARY.map((sk) => (
                <button
                  key={sk.title}
                  type="button"
                  onClick={() => {
                    const created: CalicoSkit = { id: uid("cal_s"), ...sk };
                    patchEpisode((ep) => ({ ...ep, skits: [...ep.skits, created] }), true);
                    setSelectedSkitId(created.id);
                    setPlaySkitIdx(episode.skits.length);
                    setStatusMsg(`Escena "${sk.title}" añadida.`);
                  }}
                  title={sk.dialogueText}
                  className="h-6 px-1.5 text-[10px] truncate text-left bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                >
                  + {sk.title}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {episode.skits.map((sk, idx) => {
            const active = activeSkit?.id === sk.id;
            return (
              <div
                key={sk.id}
                onClick={() => {
                  setIsPlaying(false);
                  setSelectedSkitId(sk.id);
                  setPlaySkitIdx(idx);
                }}
                className={`p-2 rounded border cursor-pointer space-y-1 ${
                  active
                    ? "bg-[var(--ui-surface-2)] border-[#FACC15]"
                    : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] hover:border-[var(--ui-muted)]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-[var(--ui-ink)] truncate">
                    {idx + 1}. {sk.title}
                  </span>
                  <span className="font-mono-num text-[10px] text-[var(--ui-muted)] shrink-0">
                    {sk.durationSec}s
                  </span>
                </div>
                <div className="text-[10px] text-[var(--ui-muted)] truncate">
                  {sk.dialogueSpeaker}: {sk.dialogueText}
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[9px] font-mono uppercase text-[var(--ui-muted)]">
                    {sk.bgSetting} · {sk.soundEffect}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSkit(idx, -1);
                      }}
                      className="p-1 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                      title="Subir"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveSkit(idx, 1);
                      }}
                      className="p-1 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                      title="Bajar"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        duplicateSkit(sk);
                      }}
                      className="p-1 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                      title="Duplicar"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    {episode.skits.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSkit(sk.id);
                        }}
                        className="p-1 text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
                        title="Eliminar"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Center Stage: Live 16:9 Flash 2D Vector Canvas & Playback Controls */}
      <main className="min-w-0 min-h-0 flex flex-col items-center justify-center p-4 bg-[var(--ui-bg)] gap-3">
        <div className="w-full max-w-[920px] flex flex-wrap items-center justify-between gap-2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded px-3.5 py-2 text-[12px]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (isPlaying) {
                  setIsPlaying(false);
                } else {
                  playClockRef.current = { t: 0, sfxDone: false, spokenPhase: -1 };
                  setPlaySkitIdx(activeSkitIndex);
                  setIsPlaying(true);
                }
              }}
              className="h-8 px-3.5 flex items-center gap-1.5 rounded bg-[#FACC15] hover:bg-[#fde047] text-[#000000] font-bold text-[12px] cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              {isPlaying ? "Pausar" : "Reproducir Serie"}
            </button>
            {isPlaying && (
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  playClockRef.current = { t: 0, sfxDone: false, spokenPhase: -1 };
                }}
                className="h-8 px-2.5 flex items-center gap-1 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] text-[11px] cursor-pointer"
              >
                <Square className="w-3 h-3" /> Parar
              </button>
            )}
            <label className="flex items-center gap-1.5 text-[11px] text-[var(--ui-muted)] cursor-pointer pl-1">
              <input
                type="checkbox"
                checked={speechPreview}
                onChange={(e) => setSpeechPreview(e.target.checked)}
              />
              Voz previa (ES)
            </label>
            <label className="flex items-center gap-1.5 text-[11px] text-[var(--ui-muted)] cursor-pointer pl-1">
              <input
                type="checkbox"
                checked={showSubtitles}
                onChange={(e) => setShowSubtitles(e.target.checked)}
              />
              Subtítulos
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="p-1.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
              title={muted ? "Activar SFX" : "Silenciar SFX"}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <span className="font-mono-num text-[11px] text-[var(--ui-muted)]">
              Skit {activeSkitIndex + 1}/{episode.skits.length} · 1280×720 · 24 FPS
            </span>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className="w-full max-w-[920px] aspect-video border-2 border-[var(--ui-border)] rounded bg-[#0B0C10] shadow-2xl"
        />

        {/* Keyframe Timeline Scrubber Bar */}
        {activeSkit && (
          <div className="w-full max-w-[920px] flex flex-wrap items-center gap-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded px-3.5 py-2 text-[11px]">
            <span className="font-mono-num text-[var(--ui-ink)] shrink-0">
              {scrubSec.toFixed(1)}s / {(activeSkit.durationSec || 10).toFixed(1)}s
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(2, activeSkit.durationSec || 10)}
              step={0.05}
              value={Math.min(Math.max(2, activeSkit.durationSec || 10), scrubSec)}
              onChange={(e) => {
                const v = Number(e.target.value);
                playClockRef.current.t = v;
                setScrubSec(v);
              }}
              className="flex-1 min-w-[140px] studio-slider"
            />
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  patchSkit(activeSkit.id, {
                    charAXStart: 0.14,
                    charAXEnd: 0.34,
                    charBXStart: 0.86,
                    charBXEnd: 0.68,
                    cameraZoom: 1,
                    cameraZoomEnd: 1.08,
                    cameraPanX: 0,
                  })
                }
                className="h-6 px-2 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[10px] text-[var(--ui-ink)] cursor-pointer"
              >
                Entrada A↔B
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSkit(activeSkit.id, {
                    cameraZoom: 1,
                    cameraZoomEnd: 1.24,
                    cameraPanX: -0.05,
                  })
                }
                className="h-6 px-2 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[10px] text-[var(--ui-ink)] cursor-pointer"
              >
                Zoom Dramático
              </button>
              <button
                type="button"
                onClick={() =>
                  patchSkit(activeSkit.id, {
                    charAXStart: 0.18,
                    charAXEnd: 0.62,
                    charBXStart: 0.42,
                    charBXEnd: 0.86,
                    cameraPanX: 0.08,
                  })
                }
                className="h-6 px-2 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[10px] text-[var(--ui-ink)] cursor-pointer"
              >
                Persecución →
              </button>
            </div>
          </div>
        )}

        {statusMsg && (
          <div className="w-full max-w-[920px] px-3 py-1.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)]">
            {statusMsg}
          </div>
        )}
      </main>

      {/* Right Inspector: Active Skit Dialogue/Camera + Articulated Cast + Export Bridges */}
      <aside className="border-l border-[var(--ui-border)] bg-[var(--ui-surface)] overflow-y-auto p-3.5 space-y-4">
        {activeSkit && (
          <div className="space-y-2.5 pb-3 border-b border-[var(--ui-border)]">
            <div className="text-[11px] font-semibold text-[#FACC15]">
              Skit Activo · Guión & Escena
            </div>
            <input
              type="text"
              value={activeSkit.title}
              onChange={(e) => patchSkit(activeSkit.id, { title: e.target.value })}
              className="w-full h-8 px-2 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
            />

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[10px] text-[var(--ui-muted)]">
                <span>Escenario Flash</span>
                <select
                  value={activeSkit.bgSetting}
                  onChange={(e) =>
                    patchSkit(activeSkit.id, {
                      bgSetting: e.target.value as CalicoSkit["bgSetting"],
                    })
                  }
                  className="w-full h-7 px-1.5 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {BG_SETTINGS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[10px] text-[var(--ui-muted)]">
                <span>Duración ({activeSkit.durationSec}s)</span>
                <input
                  type="range"
                  min={4}
                  max={45}
                  step={1}
                  value={activeSkit.durationSec}
                  onChange={(e) =>
                    patchSkit(activeSkit.id, { durationSec: Number(e.target.value) })
                  }
                  className="w-full studio-slider mt-2"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[10px] text-[var(--ui-muted)]">
                <span>Efecto SFX</span>
                <div className="flex gap-1">
                  <select
                    value={activeSkit.soundEffect}
                    onChange={(e) =>
                      patchSkit(activeSkit.id, {
                        soundEffect: e.target.value as CalicoSkit["soundEffect"],
                      })
                    }
                    className="flex-1 h-7 px-1.5 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  >
                    {SFX_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => playCalicoSfx(activeSkit.soundEffect)}
                    className="h-7 px-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[10px] text-[var(--ui-ink)] cursor-pointer"
                    title="Probar SFX"
                  >
                    Oír
                  </button>
                </div>
              </label>

              <label className="space-y-1 text-[10px] text-[var(--ui-muted)]">
                <span>Onomatopeya FX</span>
                <input
                  type="text"
                  value={activeSkit.fxText || ""}
                  placeholder="¡ZASCA!"
                  onChange={(e) => patchSkit(activeSkit.id, { fxText: e.target.value })}
                  className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                />
              </label>
            </div>

            {/* Bridge from ArtForge / Pixel 2D Sprites */}
            <label className="block space-y-1 text-[10px] text-[var(--ui-muted)]">
              <span className="flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <Gamepad2 className="w-3 h-3 text-[#22C55E]" /> Objeto / Sprite ArtForge en Escenario
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateStudio("artforge")}
                  className="text-[9px] text-[#38BDF8] hover:underline cursor-pointer"
                >
                  Abrir ArtForge
                </button>
              </span>
              <select
                value={activeSkit.spriteDecorId || ""}
                onChange={(e) =>
                  patchSkit(activeSkit.id, { spriteDecorId: e.target.value || undefined })
                }
                className="w-full h-7 px-1.5 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="">Sin sprite invitado</option>
                {artSprites.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name} ({sp.size}×{sp.size} · {sp.frames.length}f)
                  </option>
                ))}
              </select>
            </label>

            {/* Keyframe Animation Controls (Camera & Actors Start -> End) */}
            <div className="p-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-[#FACC15]">
                  Keyframes · Cámara & Movimiento (Inicio → Fin)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    patchSkit(activeSkit.id, {
                      cameraZoom: 1,
                      cameraZoomEnd: 1,
                      cameraPanX: 0,
                      charAXStart: undefined,
                      charAXEnd: undefined,
                      charBXStart: undefined,
                      charBXEnd: undefined,
                    })
                  }
                  className="text-[9px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                >
                  Restablecer
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] text-[var(--ui-muted)]">
                <label className="space-y-0.5">
                  <div className="flex justify-between">
                    <span>Zoom Inicio</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">
                      {(activeSkit.cameraZoom ?? 1).toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.5}
                    step={0.02}
                    value={activeSkit.cameraZoom ?? 1}
                    onChange={(e) =>
                      patchSkit(activeSkit.id, { cameraZoom: Number(e.target.value) })
                    }
                    className="w-full studio-slider"
                  />
                </label>
                <label className="space-y-0.5">
                  <div className="flex justify-between">
                    <span>Zoom Fin</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">
                      {(activeSkit.cameraZoomEnd ?? activeSkit.cameraZoom ?? 1).toFixed(2)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.5}
                    step={0.02}
                    value={activeSkit.cameraZoomEnd ?? activeSkit.cameraZoom ?? 1}
                    onChange={(e) =>
                      patchSkit(activeSkit.id, { cameraZoomEnd: Number(e.target.value) })
                    }
                    className="w-full studio-slider"
                  />
                </label>
                <label className="space-y-0.5 col-span-2">
                  <div className="flex justify-between">
                    <span>Paneo Cámara X</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">
                      {Math.round((activeSkit.cameraPanX ?? 0) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-0.18}
                    max={0.18}
                    step={0.01}
                    value={activeSkit.cameraPanX ?? 0}
                    onChange={(e) =>
                      patchSkit(activeSkit.id, { cameraPanX: Number(e.target.value) })
                    }
                    className="w-full studio-slider"
                  />
                </label>
                <label className="space-y-0.5">
                  <div className="flex justify-between">
                    <span>Actor 1 X Inicio</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">
                      {Math.round((activeSkit.charAXStart ?? 0.28) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.9}
                    step={0.02}
                    value={activeSkit.charAXStart ?? 0.28}
                    onChange={(e) =>
                      patchSkit(activeSkit.id, { charAXStart: Number(e.target.value) })
                    }
                    className="w-full studio-slider"
                  />
                </label>
                <label className="space-y-0.5">
                  <div className="flex justify-between">
                    <span>Actor 1 X Fin</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">
                      {Math.round((activeSkit.charAXEnd ?? activeSkit.charAXStart ?? 0.28) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.9}
                    step={0.02}
                    value={activeSkit.charAXEnd ?? activeSkit.charAXStart ?? 0.28}
                    onChange={(e) =>
                      patchSkit(activeSkit.id, { charAXEnd: Number(e.target.value) })
                    }
                    className="w-full studio-slider"
                  />
                </label>
                <label className="space-y-0.5">
                  <div className="flex justify-between">
                    <span>Actor 2 X Inicio</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">
                      {Math.round((activeSkit.charBXStart ?? 0.72) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.9}
                    step={0.02}
                    value={activeSkit.charBXStart ?? 0.72}
                    onChange={(e) =>
                      patchSkit(activeSkit.id, { charBXStart: Number(e.target.value) })
                    }
                    className="w-full studio-slider"
                  />
                </label>
                <label className="space-y-0.5">
                  <div className="flex justify-between">
                    <span>Actor 2 X Fin</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">
                      {Math.round((activeSkit.charBXEnd ?? activeSkit.charBXStart ?? 0.72) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.9}
                    step={0.02}
                    value={activeSkit.charBXEnd ?? activeSkit.charBXStart ?? 0.72}
                    onChange={(e) =>
                      patchSkit(activeSkit.id, { charBXEnd: Number(e.target.value) })
                    }
                    className="w-full studio-slider"
                  />
                </label>
              </div>
            </div>

            <label className="block space-y-1 text-[10px] text-[var(--ui-muted)]">
              <span>Habla 1 (Principal)</span>
              <input
                type="text"
                value={activeSkit.dialogueSpeaker}
                onChange={(e) => patchSkit(activeSkit.id, { dialogueSpeaker: e.target.value })}
                className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              />
            </label>
            <textarea
              rows={2}
              value={activeSkit.dialogueText}
              onChange={(e) => patchSkit(activeSkit.id, { dialogueText: e.target.value })}
              className="w-full p-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] resize-none"
            />

            <label className="block space-y-1 text-[10px] text-[var(--ui-muted)]">
              <span>Réplica 2 (Opcional)</span>
              <input
                type="text"
                placeholder="Personaje que responde..."
                value={activeSkit.secondarySpeaker || ""}
                onChange={(e) => patchSkit(activeSkit.id, { secondarySpeaker: e.target.value })}
                className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              />
            </label>
            <textarea
              rows={2}
              placeholder="Remate cómico o respuesta..."
              value={activeSkit.secondaryDialogue || ""}
              onChange={(e) => patchSkit(activeSkit.id, { secondaryDialogue: e.target.value })}
              className="w-full p-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] resize-none"
            />
          </div>
        )}

        {/* Reparto Flash 2D */}
        <div className="space-y-2 pb-3 border-b border-[var(--ui-border)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--ui-muted)] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Reparto Articulado ({episode.characters.length})
            </span>
            <button
              type="button"
              onClick={addCharacter}
              className="h-6 px-2 flex items-center gap-1 text-[10px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              <UserPlus className="w-3 h-3" /> Añadir
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {CALICO_ACTOR_LIBRARY.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  const created: CalicoCharacter = { id: uid("cal_c"), ...preset };
                  patchEpisode((ep) => ({ ...ep, characters: [...ep.characters, created] }), true);
                  setStatusMsg(`Actor "${preset.name}" añadido al reparto.`);
                }}
                className="h-6 px-1.5 text-[10px] truncate text-left bg-[var(--ui-surface)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                + {preset.name}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {episode.characters.map((ch) => (
              <div
                key={ch.id}
                className="p-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] space-y-1.5"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={ch.primaryColor}
                    onChange={(e) => patchChar(ch.id, { primaryColor: e.target.value })}
                    className="w-6 h-6 bg-transparent border-0 rounded cursor-pointer shrink-0"
                  />
                  <input
                    type="text"
                    value={ch.name}
                    onChange={(e) => patchChar(ch.id, { name: e.target.value })}
                    className="flex-1 h-6 px-1.5 text-[11px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  />
                  <button
                    type="button"
                    onClick={() => duplicateCharacter(ch)}
                    className="p-1 text-[var(--ui-muted)] hover:text-[#FACC15] cursor-pointer"
                    title="Duplicar personaje"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <select
                    value={ch.archetype}
                    onChange={(e) =>
                      patchChar(ch.id, {
                        archetype: e.target.value as CalicoCharacter["archetype"],
                      })
                    }
                    className="h-6 px-1 text-[10px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  >
                    {ARCHETYPE_OPTIONS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={ch.expression}
                    onChange={(e) =>
                      patchChar(ch.id, {
                        expression: e.target.value as CalicoCharacter["expression"],
                      })
                    }
                    className="h-6 px-1 text-[10px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  >
                    {EXPRESSION_OPTIONS.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={ch.prop || "none"}
                    onChange={(e) =>
                      patchChar(ch.id, {
                        prop: e.target.value as CalicoCharacter["prop"],
                      })
                    }
                    className="h-6 px-1 text-[10px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  >
                    {PROP_OPTIONS.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Video Pipelines & Flash Exports */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-[var(--ui-muted)]">
            Render & Exportación Web Video Flash
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={isRecording}
              onClick={() => handleRecordFlashWebM(false, false)}
              className="h-8 px-2 flex items-center justify-center gap-1 text-[11px] font-semibold bg-[#FACC15] hover:bg-[#fde047] text-[var(--ui-accent-ink)] rounded cursor-pointer disabled:opacity-40"
            >
              <Film className="w-3.5 h-3.5" />
              {isRecording ? "Grabando..." : "Skit → Vídeo"}
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={() => handleRecordFlashWebM(true, true)}
              className="h-8 px-2 flex items-center justify-center gap-1 text-[11px] font-semibold bg-[#22C55E] hover:bg-[#4ade80] text-[#051B0D] rounded cursor-pointer disabled:opacity-40"
              title="Graba toda la secuencia completa de skits con sus efectos SFX a un archivo WebM"
            >
              <Download className="w-3.5 h-3.5" />
              {isRecording ? "Grabando..." : "Episodio WebM"}
            </button>
          </div>
          <button
            type="button"
            onClick={handleConvertSkitsToVideoScenes}
            className="w-full h-8 px-3 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" /> Pasar Skits a Vídeo Largo (TTS/WAV)
          </button>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              disabled={isRecording}
              onClick={() => handleRecordFlashWebM(true, false)}
              className="h-8 px-1.5 flex items-center justify-center gap-1 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer disabled:opacity-40"
            >
              <Download className="w-3 h-3" /> Skit WebM
            </button>
            <button
              type="button"
              onClick={handleExportHtmlPlayer}
              className="h-8 px-1.5 flex items-center justify-center gap-1 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              <Globe className="w-3 h-3" /> Player .HTML
            </button>
            <button
              type="button"
              onClick={handleExportScriptMd}
              className="h-8 px-1.5 flex items-center justify-center gap-1 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              <FileText className="w-3 h-3" /> Guión .MD
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

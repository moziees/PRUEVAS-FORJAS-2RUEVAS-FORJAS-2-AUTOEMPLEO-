import { useEffect, useRef, useState } from "react";
import {
  Music,
  Globe,
  Calendar,
  Cpu,
  FileText,
  Eye,
  GitBranch,
  Play,
  Square,
  Plus,
  Trash2,
  Download,
  RotateCcw,
  Copy,
  Shuffle,
  Volume2,
  VolumeX,
  Check,
  Sparkles,
  ArrowRight,
  Layers,
  Upload,
} from "lucide-react";
import type {
  AiStudioSettings,
  ForgeSuiteData,
  GitSnapshotItem,
  MediaAsset,
  MundoEntry,
  MotorWebappData,
  MusicSequencerProject,
  OficioDocData,
  PubliForgeProject,
  StudioMode,
  TiempoEvent,
} from "../types/studio";
import { defaultForgeSuite, defaultGame3D, defaultScene3D, uid } from "../data/presets";
import {
  MOTOR_WEB_LIBRARY,
  MUNDO_ASSET_LIBRARY,
  MUSIC_LOOP_LIBRARY,
  OFICIO_GAME_LIBRARY,
  buildDefaultSongTracks,
} from "../data/forgeLibraries";
import { AI_PROVIDER_META, runForgeAi } from "../engine/aiRouter";
import { MUSIC_STYLES, synthesizeSequencerPatternWav } from "../engine/musicSynth";
import { renderGraphicSlide } from "../engine/canvasRenderer";
import { gameAudio, type GameSfxName } from "../engine/gameAudio";
import {
  buildMotorWebappHtml,
  buildOficioDocumentHtml,
  buildTiempoCalendarIcs,
  downloadBlob,
  slugifyName,
} from "../engine/exporters";

interface ForgeSuiteStudioProps {
  mode: StudioMode;
  project: PubliForgeProject;
  mediaMap: Map<string, MediaAsset>;
  aiSettings: AiStudioSettings;
  onOpenAiModal: () => void;
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  onRegisterMedia: (
    file: File,
    kind: "image" | "audio" | "video"
  ) => Promise<MediaAsset>;
  onNavigateStudio: (mode: StudioMode) => void;
}

const ALL_SFX_PADS: { id: GameSfxName; label: string }[] = [
  { id: "jump", label: "Salto" },
  { id: "land", label: "Aterrizaje" },
  { id: "coin", label: "Moneda" },
  { id: "shoot", label: "Disparo" },
  { id: "laser", label: "Láser" },
  { id: "boom", label: "Explosión" },
  { id: "stomp", label: "Pisotón" },
  { id: "hit", label: "Impacto" },
  { id: "break", label: "Rotura" },
  { id: "dash", label: "Dash" },
  { id: "bounce", label: "Rebote" },
  { id: "checkpoint", label: "Control" },
  { id: "win", label: "Victoria" },
  { id: "lose", label: "Derrota" },
];

const PATTERN_IDS = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;

const MUSIC_ARRANGEMENT_PRESETS: {
  id: string;
  label: string;
  title: string;
  style: MusicSequencerProject["style"];
  bpm: number;
  arrangement: string[];
  bassNotes: number[];
  arpNotes: number[];
  leadNotes: number[];
  patterns: Record<string, number[][]>;
}[] = [
  {
    id: "synthwave",
    label: "Synthwave 80s",
    title: "Autopista Neón · Synthwave",
    style: "synthwave",
    bpm: 118,
    arrangement: ["A", "A", "B", "C", "A", "B", "D", "C"],
    bassNotes: [33, 33, 33, 36, 41, 41, 40, 38],
    arpNotes: [57, 60, 64, 67, 64, 60, 57, 62],
    leadNotes: [69, 72, 76, 79, 76, 74, 72, 69],
    patterns: {
      A: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ],
      B: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
        [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0],
        [1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1],
        [1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0],
      ],
      C: [
        [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1],
        [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0],
        [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
        [1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0],
      ],
      D: [
        [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1],
      ],
    },
  },
  {
    id: "trap808",
    label: "Trap 808 Sub",
    title: "Pulso Nocturno 808 · Trap",
    style: "trap",
    bpm: 140,
    arrangement: ["A", "B", "A", "C", "B", "C", "D", "B"],
    bassNotes: [36, 36, 36, 39, 43, 41, 39, 34],
    arpNotes: [60, 63, 67, 70, 67, 63, 60, 58],
    leadNotes: [72, 75, 74, 70, 67, 70, 72, 75],
    patterns: {
      A: [
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ],
      B: [
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
      ],
      C: [
        [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 0],
        [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1],
        [1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0],
      ],
      D: [
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
      ],
    },
  },
  {
    id: "orquestal",
    label: "Orquestal Épico",
    title: "Obertura Cinematográfica",
    style: "epica",
    bpm: 96,
    arrangement: ["A", "B", "B", "C", "C", "D", "C", "D"],
    bassNotes: [36, 36, 40, 41, 43, 41, 40, 38],
    arpNotes: [60, 64, 67, 72, 67, 64, 60, 67],
    leadNotes: [72, 76, 79, 77, 76, 74, 72, 79],
    patterns: {
      A: [
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      ],
      B: [
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
      ],
      C: [
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0],
      ],
      D: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1],
      ],
    },
  },
  {
    id: "chiptune",
    label: "Chiptune 8-Bit",
    title: "Aventura Pixel 8-Bit",
    style: "chiptune",
    bpm: 146,
    arrangement: ["A", "A", "B", "C", "A", "B", "D", "A"],
    bassNotes: [36, 48, 36, 48, 41, 53, 43, 55],
    arpNotes: [60, 64, 67, 72, 67, 64, 60, 67],
    leadNotes: [72, 76, 79, 76, 84, 79, 76, 74],
    patterns: {
      A: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 0],
      ],
      B: [
        [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
        [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0],
        [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1],
      ],
      C: [
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1],
      ],
      D: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0],
        [1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
      ],
    },
  },
  {
    id: "minimal",
    label: "Minimal Editorial",
    title: "Pulso Arquitectónico · Minimal",
    style: "minimal",
    bpm: 102,
    arrangement: ["A", "A", "B", "A", "C", "B", "D", "A"],
    bassNotes: [36, 36, 40, 40, 43, 43, 41, 40],
    arpNotes: [60, 64, 67, 71, 67, 64, 60, 62],
    leadNotes: [72, 71, 67, 64, 67, 71, 72, 74],
    patterns: {
      A: [
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ],
      B: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
        [1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      ],
      C: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0],
        [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
      ],
      D: [
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      ],
    },
  },
  {
    id: "electro",
    label: "Electro / House",
    title: "Circuito Club · House",
    style: "electro",
    bpm: 124,
    arrangement: ["A", "A", "B", "C", "B", "D", "C", "A"],
    bassNotes: [33, 33, 36, 38, 40, 38, 36, 33],
    arpNotes: [57, 60, 64, 67, 69, 67, 64, 60],
    leadNotes: [69, 72, 74, 76, 79, 76, 74, 72],
    patterns: {
      A: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
        [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
      ],
      B: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
        [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
        [1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0],
      ],
      C: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
        [1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0],
      ],
      D: [
        [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
        [0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 0],
      ],
    },
  },
  {
    id: "urbana",
    label: "Urbana / Boom-Bap",
    title: "Callejón Nocturno · Boom-Bap",
    style: "urbana",
    bpm: 92,
    arrangement: ["A", "A", "B", "A", "C", "B", "D", "A"],
    bassNotes: [41, 41, 44, 46, 48, 46, 44, 41],
    arpNotes: [65, 68, 72, 75, 72, 68, 65, 63],
    leadNotes: [77, 75, 72, 70, 68, 70, 72, 75],
    patterns: {
      A: [
        [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      ],
      B: [
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1],
        [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0],
      ],
      C: [
        [1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
        [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0],
        [1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0],
      ],
      D: [
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1],
      ],
    },
  },
  {
    id: "cinematografica",
    label: "Cine / Drama",
    title: "Horizonte de Plata · Banda Sonora",
    style: "cinematografica",
    bpm: 78,
    arrangement: ["A", "B", "C", "B", "C", "D", "C", "A"],
    bassNotes: [43, 43, 46, 48, 50, 48, 46, 43],
    arpNotes: [67, 70, 74, 79, 74, 70, 67, 66],
    leadNotes: [79, 82, 86, 84, 82, 79, 78, 79],
    patterns: {
      A: [
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ],
      B: [
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      ],
      C: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
      ],
      D: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
      ],
    },
  },
  {
    id: "lofi",
    label: "Lo-Fi / Chill",
    title: "Lluvia en Cristal · Lo-Fi",
    style: "lofi",
    bpm: 76,
    arrangement: ["A", "A", "B", "A", "C", "B", "D", "A"],
    bassNotes: [41, 41, 45, 45, 48, 48, 43, 41],
    arpNotes: [65, 69, 72, 76, 72, 69, 67, 65],
    leadNotes: [77, 76, 72, 69, 72, 74, 76, 72],
    patterns: {
      A: [
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      ],
      B: [
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
      ],
      C: [
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
      ],
      D: [
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
      ],
    },
  },
  {
    id: "rock",
    label: "Rock / Metal",
    title: "Riff de Acero · Rock",
    style: "rock",
    bpm: 134,
    arrangement: ["A", "A", "B", "C", "B", "C", "D", "C"],
    bassNotes: [40, 40, 43, 45, 47, 45, 43, 40],
    arpNotes: [64, 67, 71, 74, 71, 67, 64, 62],
    leadNotes: [76, 79, 83, 81, 79, 76, 74, 76],
    patterns: {
      A: [
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
      ],
      B: [
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
        [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
        [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      ],
      C: [
        [1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0],
        [1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1],
      ],
      D: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
      ],
    },
  },
  {
    id: "jazz",
    label: "Jazz / Noir",
    title: "Club Humo & Latón · Jazz",
    style: "jazz",
    bpm: 96,
    arrangement: ["A", "A", "B", "A", "C", "B", "D", "A"],
    bassNotes: [46, 48, 50, 53, 51, 48, 46, 45],
    arpNotes: [70, 74, 77, 81, 79, 75, 72, 70],
    leadNotes: [82, 84, 86, 84, 81, 79, 77, 74],
    patterns: {
      A: [
        [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0],
        [1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0],
      ],
      B: [
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        [1, 0, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0, 0, 1],
        [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      ],
      C: [
        [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1],
        [1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [1, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0],
      ],
      D: [
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
        [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0],
        [1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
      ],
    },
  },
  {
    id: "techno",
    label: "Techno Industrial",
    title: "Búnker 134 BPM · Techno",
    style: "techno",
    bpm: 134,
    arrangement: ["A", "A", "B", "C", "B", "D", "C", "D"],
    bassNotes: [37, 37, 37, 38, 37, 40, 38, 37],
    arpNotes: [61, 62, 64, 67, 64, 62, 61, 60],
    leadNotes: [73, 74, 73, 76, 74, 73, 71, 73],
    patterns: {
      A: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1],
        [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ],
      B: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
        [0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      ],
      C: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1],
        [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1],
        [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      ],
      D: [
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1],
      ],
    },
  },
  {
    id: "ambient",
    label: "Ambient Espacial",
    title: "Órbita Silenciosa · Ambient",
    style: "ambient",
    bpm: 68,
    arrangement: ["A", "A", "B", "C", "B", "C", "D", "A"],
    bassNotes: [36, 36, 43, 40, 41, 43, 38, 36],
    arpNotes: [60, 64, 67, 71, 74, 71, 67, 64],
    leadNotes: [72, 76, 79, 83, 79, 76, 74, 72],
    patterns: {
      A: [
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      ],
      B: [
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      ],
      C: [
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      ],
      D: [
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      ],
    },
  },
  {
    id: "folk",
    label: "Folk / Acústico",
    title: "Sendero del Norte · Folk",
    style: "folk",
    bpm: 110,
    arrangement: ["A", "A", "B", "C", "A", "B", "D", "A"],
    bassNotes: [43, 43, 48, 48, 50, 48, 43, 41],
    arpNotes: [67, 71, 74, 79, 74, 71, 67, 65],
    leadNotes: [79, 81, 83, 79, 76, 74, 72, 74],
    patterns: {
      A: [
        [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
      ],
      B: [
        [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0],
        [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
      ],
      C: [
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
        [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
        [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
        [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
        [1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
      ],
      D: [
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
        [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
        [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      ],
    },
  },
];

const MUNDO_PACKS: {
  id: string;
  label: string;
  worldName: string;
  era: string;
  entries: Omit<MundoEntry, "id">[];
}[] = [
  {
    id: "cyber",
    label: "Cyberpunk Industrial",
    worldName: "Neo-Valkiria 2094",
    era: "Post-Colapso Digital",
    entries: [
      {
        name: "Kaelen Vex",
        kind: "personaje",
        owner: "Protagonista",
        value: "Hacker de campo con implante óptico",
        lore: "Ex-arquitecto del Núcleo 04 que busca recuperar los registros borrados.",
        status: "integrado",
      },
      {
        name: "Distrito Cobalto",
        kind: "lugar",
        owner: "Anillo Inferior",
        value: "Megabloques inundados por lluvia ácida",
        lore: "Mercado negro de hardware analógico y memorias sin firma.",
        status: "integrado",
      },
      {
        name: "Sindicato Espectro",
        kind: "faccion",
        owner: "Subsuelo",
        value: "Red clandestina de mensajeros offline",
        lore: "Operan por ondas cortas encriptadas fuera del radar corporativo.",
        status: "pendiente",
      },
      {
        name: "Llave Óptica Zero",
        kind: "artefacto",
        owner: "Kaelen Vex",
        value: "Decodificador cuántico de una sola carga",
        lore: "Abre cualquier bóveda de la Torre Central antes de fundirse.",
        status: "integrado",
      },
    ],
  },
  {
    id: "fantasia",
    label: "Fantasía Oscura",
    worldName: "Reino de Ceniza y Bronce",
    era: "Cuarta Vigilia",
    entries: [
      {
        name: "El Escriba Errante",
        kind: "personaje",
        owner: "Orden de la Tinta",
        value: "Cronista ciego que lee relieves de piedra",
        lore: "Lleva ciento cincuenta pergaminos cosidos a su abrigo.",
        status: "integrado",
      },
      {
        name: "Abadía del Viento",
        kind: "lugar",
        owner: "Cumbre Norte",
        value: "Monasterio colgado entre puentes de hierro",
        lore: "Donde los monjes custodian las campanas que detienen la niebla.",
        status: "integrado",
      },
      {
        name: "Ley de la Brasa",
        kind: "regla",
        owner: "Cosmología",
        value: "Toda magia exige entregar un recuerdo propio",
        lore: "Los hechiceros ancianos olvidan sus nombres tras tres conjuros.",
        status: "pendiente",
      },
    ],
  },
  {
    id: "satira",
    label: "Sátira Flash 2000s",
    worldName: "Electronic City",
    era: "Año 2004 Perpetuo",
    entries: [
      {
        name: "Cálico Urbano",
        kind: "personaje",
        owner: "Antihéroe de barrio",
        value: "Capa roja comprada en mercadillo",
        lore: "Resuelve crisis cósmicas entre un café con porras y una discusión vecinal.",
        status: "integrado",
      },
      {
        name: "Bar El Tuercas",
        kind: "lugar",
        owner: "Esquina 3",
        value: "Centro neurálgico de conspiraciones absurdas",
        lore: "La cafetera lleva hirviendo desde 1998 y sirve de oráculo.",
        status: "integrado",
      },
      {
        name: "Manual del Cuñado",
        kind: "artefacto",
        owner: "Vecino del 4º",
        value: "Volumen enciclopédico sin fuentes reales",
        lore: "Otorga +99 de seguridad injustificada en cualquier debate.",
        status: "pendiente",
      },
    ],
  },
  {
    id: "space-opera",
    label: "Space Opera Galáctica",
    worldName: "Cúmulo de Orión IX",
    era: "Año Estelar 4120",
    entries: [
      {
        name: "Comandante Lyra Sol",
        kind: "personaje",
        owner: "Flota Estelar",
        value: "Navegante de saltos subespaciales sin brújula",
        lore: "Sobrevivió a la caída del Crucero Solaris trazando rutas por instinto.",
        status: "integrado",
      },
      {
        name: "Estación Némesis",
        kind: "lugar",
        owner: "Sector Exterior",
        value: "Ciudadela orbital anclada a una estrella enana",
        lore: "Crucero comercial donde convergen diplomáticos, piratas y androides libres.",
        status: "integrado",
      },
      {
        name: "Liga de Astros Libres",
        kind: "faccion",
        owner: "Anillo Periférico",
        value: "Coalición de colonias mineras independientes",
        lore: "Controlan el 60% del deuterio interestelar mediante convoys blindados.",
        status: "pendiente",
      },
      {
        name: "Núcleo Taquiónico",
        kind: "artefacto",
        owner: "Cámara Cero",
        value: "Cristal capaz de plegar dos puntos del espacio",
        lore: "Solo responde a patrones armónicos emitidos por naves antiguas.",
        status: "integrado",
      },
    ],
  },
  {
    id: "steampunk",
    label: "Steampunk Victoriano",
    worldName: "Nueva Bruma de Vapor",
    era: "Era Mecánica 1889",
    entries: [
      {
        name: "Lady Ada Calder",
        kind: "personaje",
        owner: "Gremio Relojero",
        value: "Ingeniera de dirigibles acorazados",
        lore: "Sustituyó su brazo izquierdo por un astrolabio de latón de precisión.",
        status: "integrado",
      },
      {
        name: "Puente de las Calderas",
        kind: "lugar",
        owner: "Distrito Vapor",
        value: "Viaducto colgante de tres pisos sobre el río Tizne",
        lore: "Sus engranajes se abren cada medianoche para dar paso a los acorazados.",
        status: "integrado",
      },
      {
        name: "Cofradía del Éter",
        kind: "faccion",
        owner: "Cámara Alta",
        value: "Científicos que monopolizan el gas luminoso",
        lore: "Financian expediciones subterráneas buscando calderas prehistóricas.",
        status: "pendiente",
      },
    ],
  },
  {
    id: "horror-cosmico",
    label: "Horror Cósmico",
    worldName: "Puerto Arkham-Sur",
    era: "Otoño de 1927",
    entries: [
      {
        name: "Dr. Álvaro Montalvo",
        kind: "personaje",
        owner: "Archivo Oculto",
        value: "Traductor de tablillas marinas abisales",
        lore: "Cada noche escucha mareas resonando bajo los adoquines de la biblioteca.",
        status: "integrado",
      },
      {
        name: "Faro de la Fosa",
        kind: "lugar",
        owner: "Cabo Negro",
        value: "Torre de basalto que proyecta sombra en lugar de luz",
        lore: "Los barcos que cruzan su haz aparecen días después sin tripulación.",
        status: "integrado",
      },
      {
        name: "Regla del Umbral",
        kind: "regla",
        owner: "Grimorio Sumergido",
        value: "Ninguna geometría no euclídea debe trazarse dos veces",
        lore: "Repetir el símbolo abre una grieta en la memoria colectiva de la ciudad.",
        status: "pendiente",
      },
    ],
  },
  {
    id: "noir-urbano",
    label: "Noir Policial 1949",
    worldName: "Metrópolis Gris",
    era: "Posguerra 1949",
    entries: [
      {
        name: "Inspector Salas",
        kind: "personaje",
        owner: "Brigada Nocturna",
        value: "Detective insomne con grabadora de carrete",
        lore: "Resuelve crímenes que la prensa tiene prohibido imprimir en portada.",
        status: "integrado",
      },
      {
        name: "Club Terciopelo",
        kind: "lugar",
        owner: "Calle del Muelle",
        value: "Sala de jazz y trastienda de apuestas políticas",
        lore: "Aquí se intercambian negativos comprometedores entre solos de saxofón.",
        status: "integrado",
      },
      {
        name: "Carrete 14-B",
        kind: "artefacto",
        owner: "Caja Fuerte",
        value: "Grabación inédita del caso del alcalde",
        lore: "Contiene nombres clave cifrados bajo el código de una partitura.",
        status: "pendiente",
      },
    ],
  },
  {
    id: "post-apocaliptico",
    label: "Páramo Post-Apocalíptico",
    worldName: "Sector Oxido",
    era: "Año 74 tras el Apagón",
    entries: [
      {
        name: "Vega la Chatarrera",
        kind: "personaje",
        owner: "Caravana Solar",
        value: "Mecánica de motores híbridos y recolectora de baterías",
        lore: "Conoce los mapas de cisternas limpias entre los cráteres del antiguo metro.",
        status: "integrado",
      },
      {
        name: "Oasis del Embalse",
        kind: "lugar",
        owner: "Valle Seco",
        value: "Asentamiento fortificado con turbinas eólicas",
        lore: "Único refugio con cultivo hidropónico y señal de radio de largo alcance.",
        status: "integrado",
      },
      {
        name: "Trueque de Litio",
        kind: "regla",
        owner: "Consejo de Rieles",
        value: "La moneda universal son las celdas cargadas",
        lore: "Cualquier arma de energía pierde valor si no lleva acumulador certificado.",
        status: "integrado",
      },
    ],
  },
];

const MOTOR_CONTENT_PRESETS: {
  id: string;
  label: string;
  data: Partial<MotorWebappData>;
}[] = [
  {
    id: "roi",
    label: "Calculadora ROI 360",
    data: {
      templateKind: "calculadora",
      topic: "Calculadora de Retorno de Campaña",
      audience: "Direcciones de Marketing",
      ctaLabel: "Calcular Rentabilidad",
      stepsText: "Inversión en medios\nCoste de producción creativa\nMargen por conversión\nIVA aplicable",
      theme: "dark",
    },
  },
  {
    id: "checklist",
    label: "Checklist Lanzamiento",
    data: {
      templateKind: "guia",
      topic: "Protocolo de Lanzamiento Editorial",
      audience: "Equipos Creativos",
      ctaLabel: "Validar Todo el Lanzamiento",
      stepsText: "Revisar formatos 4:5 y 9:16\nAprobar locución y mezcla WAV\nExportar HTML interactivo de campaña\nGuardar snapshot en GitForge",
      theme: "paper",
    },
  },
  {
    id: "quiz",
    label: "Diagnóstico Marca",
    data: {
      templateKind: "quiz",
      topic: "Auditoría Rápida de Identidad Visual",
      audience: "Clientes y Consultoría",
      ctaLabel: "Iniciar Diagnóstico",
      stepsText: "¿Cuenta la marca con paleta de contraste AA?\n¿Existen formatos adaptados para vertical 9:16?\n¿El copy principal comunica valor en menos de 4 segundos?\n¿Hay piezas interactivas HTML o webtoon asociadas?",
      theme: "dark",
    },
  },
  {
    id: "rutina",
    label: "Rutina Producción",
    data: {
      templateKind: "rutina",
      topic: "Sprint Semanal Multi-Forja",
      audience: "Estudio Interno",
      ctaLabel: "Completar Sprint",
      stepsText: "Definir guion literario en NarraForge\nRenderizar secuencia de vídeo en VideoForge\nComponer banda sonora en MúsicaForge\nValidar contraste pixel-a-pixel en Ojos QA",
      theme: "dark",
    },
  },
  {
    id: "tarifa-freelance",
    label: "Calculadora Tarifa Estudio",
    data: {
      templateKind: "calculadora",
      topic: "Presupuestador por Horas & Entregables",
      audience: "Agencias y Freelance Senior",
      ctaLabel: "Calcular Presupuesto Neto",
      stepsText: "Jornadas de diseño y desarrollo\nLicencias y música original\nImpuestos / IVA aplicable\nDescuento por paquete mensual",
      theme: "paper",
    },
  },
  {
    id: "gdd-juego",
    label: "Checklist GDD Juego 2D/3D",
    data: {
      templateKind: "guia",
      topic: "Validación Técnica de Videojuego Indie",
      audience: "Game Designers y Dev",
      ctaLabel: "Certificar Build Jugable",
      stepsText: "Definir bucle central y 12 mecánicas en Pixel/3D\nConfigurar pantalla de inicio y créditos (Lifecycle)\nIntegrar banda sonora WAV/Chiptune y SFX\nProbar exportable HTML autónomo a 60 FPS",
      theme: "dark",
    },
  },
  {
    id: "quiz-genero",
    label: "Quiz Género Literario",
    data: {
      templateKind: "quiz",
      topic: "Selector de Formato para tu Obra",
      audience: "Autores y Guionistas",
      ctaLabel: "Evaluar Potencial Transmedia",
      stepsText: "¿La historia supera los 40 capítulos o 3 actos?\n¿Tiene reparto visual apto para Webtoon o Flash?\n¿Puede adaptarse a audiolibro largo con música?\n¿Incluye mundo o reglas canon en MundoForge?",
      theme: "paper",
    },
  },
  {
    id: "rutina-novela",
    label: "Rutina Novela 150 Cap.",
    data: {
      templateKind: "rutina",
      topic: "Plan Diario de Escritura Larga",
      audience: "Novelistas NarraForge",
      ctaLabel: "Registrar Jornada Completada",
      stepsText: "Actualizar ficha de personaje en MundoForge\nEscribir 1.500 palabras de capítulo actual\nGenerar diálogo clave y probar locución TTS\nGuardar snapshot de seguridad en GitForge",
      theme: "paper",
    },
  },
  {
    id: "portfolio-freelance",
    label: "Portfolio Autoempleo",
    data: {
      templateKind: "portfolio",
      topic: "Servicios Creativos, Web & Videojuegos",
      subtitle: "Diseño digital, automatización Multi-IA y producción audiovisual a medida para pymes y estudios.",
      audience: "Empresas, Agencias y Clientes Directos",
      ctaLabel: "Solicitar Presupuesto Gratis",
      contactInfo: "contacto@tu-estudio.es · Disponible para proyectos remotos",
      accentColor: "#D4A853",
      stepsText: "Diseño Web & Landing Pages | Webs rápidas en HTML autónomo listas para convertir visitas.\nContenido Redes & Vídeo | Carruseles 4:5, reels verticales y locución profesional.\nJuegos & Experiencias 2D/3D | Minijuegos de marca y catálogos interactivos en navegador.\nPresupuestos Claros en 24h | Entregables cerrados con factura e hitos verificables.",
      theme: "dark",
    },
  },
  {
    id: "landing-comercial",
    label: "Landing Comercial Pro",
    data: {
      templateKind: "landing",
      topic: "Tu Producto o Servicio en 48 Horas",
      subtitle: "Propuesta lista para lanzar hoy sin cuotas mensuales: presenta tu oferta, resuelve dudas y cierra clientes.",
      audience: "Clientes Locales y Digitales",
      ctaLabel: "Reservar Demo / Contacto",
      contactInfo: "WhatsApp / Email directo · Respuesta en menos de 24h",
      accentColor: "#38BDF8",
      stepsText: "Diagnóstico Inicial Gratuito | Analizamos tu necesidad y definimos alcance exacto.\nEntrega Llave en Mano | Archivos listos para publicar sin dependencias ocultas.\nSoporte y Ajustes Incluidos | Revisión visual pixel-a-pixel y mejoras post-estreno.",
      theme: "paper",
    },
  },
];

const OFICIO_PRESETS: {
  id: string;
  label: string;
  data: Partial<OficioDocData>;
}[] = [
  {
    id: "presupuesto360",
    label: "Presupuesto 360",
    data: {
      docType: "presupuesto",
      title: "Presupuesto Producción Audiovisual & Gráfica",
      body: "Propuesta técnica y económica para el desarrollo integral de piezas editoriales, vídeo largo con síntesis de audio y entregables interactivos.",
      taxRate: 21,
      irpfRate: 0,
      items: [
        { desc: "Dirección creativa e identidad visual", qty: 1, price: 850 },
        { desc: "Montaje vídeo master + mezcla WAV", qty: 1, price: 1100 },
        { desc: "Pack carruseles sociales y HTML", qty: 4, price: 180 },
      ],
      notes: "Validez: 30 días. Forma de pago: 50% al inicio, 50% a la entrega.",
    },
  },
  {
    id: "autonomo-irpf",
    label: "Autónomo IVA+IRPF",
    data: {
      docType: "presupuesto",
      title: "Presupuesto Servicios Profesionales (Autónomo)",
      issuerName: "Nombre y Apellidos · Estudio Independiente",
      issuerTaxId: "NIF 00000000X",
      body: "Prestación de servicios digitales freelance (web comercial, diseño gráfico, contenido audiovisual o desarrollo interactivo) con cálculo legal de IVA y retención IRPF.",
      taxRate: 21,
      irpfRate: 15,
      items: [
        { desc: "Diseño y publicación Landing / Portfolio HTML", qty: 1, price: 420 },
        { desc: "Pack 10 piezas gráficas redes + copys", qty: 1, price: 240 },
        { desc: "Puesta a punto y entrega de archivos fuente", qty: 1, price: 120 },
      ],
      notes: "Retención IRPF 15% aplicable a empresas y autónomos en España (7% nuevos autónomos).",
    },
  },
  {
    id: "cv-propuesta",
    label: "Mini CV + Oferta",
    data: {
      docType: "cv-propuesta",
      title: "Carta de Servicios & Mini CV Profesional",
      issuerName: "Perfil Creativo y Técnico Multi-IA",
      body: "Especialista en producción digital completa (web HTML, diseño gráfico, edición vídeo, audio y prototipos interactivos 2D/3D). Entrego resultados medibles en plazos cortos y listos para publicar.",
      taxRate: 21,
      irpfRate: 15,
      items: [
        { desc: "Pack Presencia Web + Kit Redes Inicial", qty: 1, price: 350 },
        { desc: "Mantenimiento mensual y nuevas creatividades", qty: 1, price: 180 },
      ],
      notes: "Disponible para colaboración por proyecto o incorporación inmediata.",
    },
  },
  {
    id: "entrega",
    label: "Acta de Entrega",
    data: {
      docType: "entrega",
      title: "Acta de Entrega Final & Cesión de Archivos",
      body: "Certificación de entrega de los artes finales en alta resolución, másteres de vídeo WebM/WAV y compilados HTML autónomos.",
      taxRate: 0,
      irpfRate: 0,
      items: [
        { desc: "Paquete gráfico PNG/ZIP multiformato", qty: 1, price: 0 },
        { desc: "Máster vídeo + pistas WAV sincronizadas", qty: 1, price: 0 },
        { desc: "Código fuente proyecto JSON (GitForge)", qty: 1, price: 0 },
      ],
      notes: "Documento acreditativo de conformidad técnica tras validación QA.",
    },
  },
  {
    id: "brief",
    label: "Brief Técnico",
    data: {
      docType: "brief",
      title: "Brief de Campaña & Especificaciones",
      body: "Hoja de ruta operativa con objetivos de comunicación, tono narrativo, requisitos de contraste accesible y calendario de entregables.",
      taxRate: 21,
      irpfRate: 0,
      items: [
        { desc: "Guion literario y escaleta narrativa", qty: 1, price: 450 },
        { desc: "Diseño de personajes y webtoon piloto", qty: 1, price: 650 },
      ],
      notes: "Aprobación previa requerida antes de fase de renderizado.",
    },
  },
  {
    id: "recepcion",
    label: "Nota Recepción",
    data: {
      docType: "recepcion",
      title: "Nota de Recepción de Materiales & Assets",
      body: "Registro oficial de recepción de logotipos vectoriales, tipografías corporativas, referencias gráficas y documentación base aportada por el cliente.",
      taxRate: 0,
      irpfRate: 0,
      items: [
        { desc: "Manual de identidad y logotipos SVG/PNG", qty: 1, price: 0 },
        { desc: "Banco fotográfico y pistas de audio base", qty: 1, price: 0 },
      ],
      notes: "Revisión técnica de calidad y resolución completada sin incidencias.",
    },
  },
  {
    id: "juego-indie",
    label: "Licencia Juego 2D/3D",
    data: {
      docType: "presupuesto",
      title: "Presupuesto Videojuego Web 2D/3D & BSO Original",
      body: "Diseño de niveles, sprites artesanales o biomas 3D, menús cinemáticos, música procedural en WAV y compilado HTML5 autónomo multiplataforma.",
      taxRate: 21,
      irpfRate: 15,
      items: [
        { desc: "Arquitectura jugable, física y 6 niveles 2D/3D", qty: 1, price: 1450 },
        { desc: "Banda sonora original + 14 efectos SFX", qty: 1, price: 420 },
        { desc: "Empaquetado HTML autónomo + QA rendimiento", qty: 1, price: 320 },
      ],
      notes: "Incluye derechos comerciales mundiales del paquete HTML exportado.",
    },
  },
  {
    id: "edicion-libro",
    label: "Edición & Audiolibro",
    data: {
      docType: "presupuesto",
      title: "Edición Editorial Larga + Serie Webtoon + Audiolibro",
      body: "Desarrollo de obra literaria por capítulos en NarraForge, biblia de universo en MundoForge, locución masterizada y edición digital HTML/Markdown.",
      taxRate: 4,
      irpfRate: 7,
      items: [
        { desc: "Estructura en 3 actos y redacción literaria", qty: 1, price: 1200 },
        { desc: "Portada editorial, maquetación y biblia lore", qty: 1, price: 540 },
        { desc: "Locución narrada + banda sonora ambiental", qty: 1, price: 680 },
      ],
      notes: "IVA reducido cultural aplicable a obras editoriales y libros.",
    },
  },
];

function computeRelativeLuminance(hex: string): number {
  const clean = hex.replace("#", "").padEnd(6, "0").slice(0, 6);
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function computeWcagRatio(hexA: string, hexB: string): number {
  const la = computeRelativeLuminance(hexA);
  const lb = computeRelativeLuminance(hexB);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export function ForgeSuiteStudio({
  mode,
  project,
  mediaMap,
  aiSettings,
  onOpenAiModal,
  onUpdateProject,
  onRegisterMedia,
  onNavigateStudio,
}: ForgeSuiteStudioProps) {
  const fallbackSuite = useRef<ForgeSuiteData>(defaultForgeSuite());
  const forges: ForgeSuiteData = project.forges ?? fallbackSuite.current;

  const [statusMsg, setStatusMsg] = useState("");
  const [aiPromptText, setAiPromptText] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [qaImageA, setQaImageA] = useState("");
  const [qaImageB, setQaImageB] = useState("");
  const [qaSliderX, setQaSliderX] = useState(50);
  const [qaShowDiff, setQaShowDiff] = useState(false);
  const [qaDiffUrl, setQaDiffUrl] = useState("");
  const [qaMetrics, setQaMetrics] = useState<{ diffPct: number; mae: number } | null>(null);
  const [wcagFg, setWcagFg] = useState("#F2F3F5");
  const [wcagBg, setWcagBg] = useState("#090A0D");
  const [mundoFilter, setMundoFilter] = useState<"todos" | MundoEntry["kind"]>("todos");
  const [selectedSnapId, setSelectedSnapId] = useState<string>("");
  const [snapMessage, setSnapMessage] = useState<string>("");
  const qaFileARef = useRef<HTMLInputElement | null>(null);
  const qaFileBRef = useRef<HTMLInputElement | null>(null);
  const gitImportRef = useRef<HTMLInputElement | null>(null);

  // MúsicaForge live WebAudio transport state & TiempoForge filter
  const [seqPlaying, setSeqPlaying] = useState(false);
  const [seqStep, setSeqStep] = useState(0);
  const [seqBarIdx, setSeqBarIdx] = useState(0);
  const [pianoWave, setPianoWave] = useState<"bass" | "arp" | "lead">("lead");
  const [pianoOctave, setPianoOctave] = useState<number>(4);
  const [tiempoFilter, setTiempoFilter] = useState<"all" | "pending" | "done">("all");
  const seqAudioCtxRef = useRef<AudioContext | null>(null);
  const seqStateRef = useRef({ step: 0, bar: 0 });
  const musicLatestRef = useRef(forges.music);
  musicLatestRef.current = forges.music;

  useEffect(() => {
    if (mode !== "musica" || !seqPlaying) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!seqAudioCtxRef.current) {
      seqAudioCtxRef.current = new AudioCtx();
    }
    const ctx = seqAudioCtxRef.current;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const bpm = Math.max(60, Math.min(180, musicLatestRef.current.bpm || 112));
    const stepMs = (60 / bpm / 4) * 1000;

    // Master Limiter + BPM-Synced Stereo Delay Bus
    const masterComp = ctx.createDynamicsCompressor();
    masterComp.threshold.value = -10;
    masterComp.ratio.value = 4;
    masterComp.connect(ctx.destination);

    const delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = Math.min(0.65, (60 / bpm) * 0.75);
    const delayFb = ctx.createGain();
    delayFb.gain.value = 0.28;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 2800;
    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.24;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFb);
    delayFb.connect(delayNode);
    delayFilter.connect(delayWet);
    delayWet.connect(masterComp);

    // Pre-generate crisp white noise buffer for snare & hats
    const noiseLen = Math.floor(ctx.sampleRate * 0.25);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const noiseData = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) noiseData[i] = Math.random() * 2 - 1;

    const tick = () => {
      const m = musicLatestRef.current;
      const arr = m.arrangement && m.arrangement.length > 0 ? m.arrangement : ["A"];
      const s = seqStateRef.current.step % 16;
      const b = seqStateRef.current.bar % arr.length;
      setSeqStep(s);
      setSeqBarIdx(b);

      const patId = arr[b];
      const patRows = m.patterns?.[patId];
      const preset = MUSIC_STYLES[m.style] ?? MUSIC_STYLES.electro;
      const now = ctx.currentTime;

      m.tracks.forEach((tr, tIdx) => {
        if (tr.muted) return;
        const trVol = Math.max(0, Math.min(1.5, tr.volume ?? 1));
        if (trVol <= 0.001) return;
        const row = patRows?.[tIdx] ?? tr.pattern;
        const val = row[s] ?? 0;
        if (!val) return;

        if (tr.wave === "kick") {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(155, now);
          osc.frequency.exponentialRampToValueAtTime(42, now + 0.085);
          gain.gain.setValueAtTime(0.45 * trVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
          osc.connect(gain).connect(masterComp);
          osc.start(now);
          osc.stop(now + 0.22);

          // Punchy transient click
          const click = ctx.createOscillator();
          const cGain = ctx.createGain();
          click.type = "triangle";
          click.frequency.setValueAtTime(920, now);
          click.frequency.exponentialRampToValueAtTime(160, now + 0.018);
          cGain.gain.setValueAtTime(0.18 * trVol, now);
          cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
          click.connect(cGain).connect(masterComp);
          click.start(now);
          click.stop(now + 0.024);
        } else if (tr.wave === "snare") {
          // Body tone
          const osc = ctx.createOscillator();
          const gBody = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(215, now);
          osc.frequency.exponentialRampToValueAtTime(115, now + 0.09);
          gBody.gain.setValueAtTime(0.22 * trVol, now);
          gBody.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          osc.connect(gBody).connect(masterComp);
          osc.start(now);
          osc.stop(now + 0.12);

          // Noise snap
          const src = ctx.createBufferSource();
          src.buffer = noiseBuf;
          const bp = ctx.createBiquadFilter();
          bp.type = "bandpass";
          bp.frequency.value = 1950;
          bp.Q.value = 0.85;
          const gNoise = ctx.createGain();
          gNoise.gain.setValueAtTime(0.26 * trVol, now);
          gNoise.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          src.connect(bp).connect(gNoise);
          gNoise.connect(masterComp);
          gNoise.connect(delayNode);
          src.start(now);
          src.stop(now + 0.15);
        } else if (tr.wave === "hat") {
          const src = ctx.createBufferSource();
          src.buffer = noiseBuf;
          const hp = ctx.createBiquadFilter();
          hp.type = "highpass";
          hp.frequency.value = 6800;
          const gain = ctx.createGain();
          gain.gain.setValueAtTime((s % 2 === 0 ? 0.12 : 0.08) * trVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
          src.connect(hp).connect(gain).connect(masterComp);
          src.start(now);
          src.stop(now + 0.05);
        } else {
          const baseMidi =
            tr.midiNotes[s % Math.max(1, tr.midiNotes.length)] ?? (tr.wave === "bass" ? 36 : 60);
          const scaleOff = preset.scale[(s + b) % preset.scale.length] ?? 0;
          const finalMidi = tr.exactPitch ? baseMidi : baseMidi + scaleOff;
          const freq = 440 * Math.pow(2, (finalMidi - 69) / 12);
          const waveType =
            tr.wave === "bass" ? preset.bassWave : tr.wave === "arp" ? preset.arpWave : preset.leadWave;

          const dur = tr.wave === "lead" ? 0.26 : tr.wave === "bass" ? 0.19 : 0.15;
          const oscA = ctx.createOscillator();
          const oscB = ctx.createOscillator();
          oscA.type = waveType;
          oscB.type = waveType;
          oscA.frequency.setValueAtTime(freq, now);
          oscB.frequency.setValueAtTime(freq * (tr.wave === "bass" ? 1.003 : 1.006), now);

          const lp = ctx.createBiquadFilter();
          lp.type = "lowpass";
          lp.Q.value = tr.wave === "bass" ? 2.6 : 3.4;
          const startCut = tr.wave === "bass" ? 1100 : 3400;
          const endCut = tr.wave === "bass" ? 260 : 750;
          lp.frequency.setValueAtTime(startCut, now);
          lp.frequency.exponentialRampToValueAtTime(endCut, now + dur);

          const gain = ctx.createGain();
          const amp = (tr.wave === "bass" ? 0.19 : 0.12) * trVol;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(amp, now + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

          oscA.connect(lp);
          oscB.connect(lp);
          lp.connect(gain);
          gain.connect(masterComp);
          if (tr.wave !== "bass") gain.connect(delayNode);

          oscA.start(now);
          oscB.start(now);
          oscA.stop(now + dur + 0.02);
          oscB.stop(now + dur + 0.02);
        }
      });

      seqStateRef.current.step = (s + 1) % 16;
      if (s === 15) {
        seqStateRef.current.bar = (b + 1) % arr.length;
      }
    };

    tick();
    const timer = window.setInterval(tick, stepMs);
    return () => {
      clearInterval(timer);
      masterComp.disconnect();
      delayNode.disconnect();
    };
  }, [mode, seqPlaying, forges.music.bpm]);

  useEffect(() => {
    if (mode !== "musica") setSeqPlaying(false);
  }, [mode]);

  // Ojos QA Pixel Diff Calculator
  useEffect(() => {
    if (mode !== "ojos" || !qaImageA || !qaImageB) {
      setQaMetrics(null);
      setQaDiffUrl("");
      return;
    }
    let cancelled = false;
    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((res, rej) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => res(img);
        img.onerror = rej;
        img.src = src;
      });

    Promise.all([loadImg(qaImageA), loadImg(qaImageB)])
      .then(([imgA, imgB]) => {
        if (cancelled) return;
        const w = Math.min(480, Math.max(imgA.naturalWidth || 320, imgB.naturalWidth || 320));
        const h = Math.min(360, Math.max(imgA.naturalHeight || 240, imgB.naturalHeight || 240));
        const cA = document.createElement("canvas");
        const cB = document.createElement("canvas");
        const cD = document.createElement("canvas");
        cA.width = cB.width = cD.width = w;
        cA.height = cB.height = cD.height = h;
        const ctxA = cA.getContext("2d")!;
        const ctxB = cB.getContext("2d")!;
        const ctxD = cD.getContext("2d")!;
        ctxA.drawImage(imgA, 0, 0, w, h);
        ctxB.drawImage(imgB, 0, 0, w, h);
        const dA = ctxA.getImageData(0, 0, w, h).data;
        const dB = ctxB.getImageData(0, 0, w, h).data;
        const out = ctxD.createImageData(w, h);
        let changed = 0;
        let errSum = 0;
        const totalPx = w * h;
        for (let i = 0; i < dA.length; i += 4) {
          const dr = Math.abs(dA[i] - dB[i]);
          const dg = Math.abs(dA[i + 1] - dB[i + 1]);
          const db = Math.abs(dA[i + 2] - dB[i + 2]);
          const delta = (dr + dg + db) / 3;
          errSum += delta;
          if (delta > 14) {
            changed++;
            out.data[i] = 244;
            out.data[i + 1] = 63;
            out.data[i + 2] = 94;
            out.data[i + 3] = 230;
          } else {
            out.data[i] = Math.round(dA[i] * 0.3);
            out.data[i + 1] = Math.round(dA[i + 1] * 0.3);
            out.data[i + 2] = Math.round(dA[i + 2] * 0.3);
            out.data[i + 3] = 255;
          }
        }
        ctxD.putImageData(out, 0, 0);
        setQaMetrics({
          diffPct: Number(((changed / totalPx) * 100).toFixed(2)),
          mae: Number((errSum / totalPx / 2.55).toFixed(2)),
        });
        setQaDiffUrl(cD.toDataURL("image/png"));
      })
      .catch(() => {
        if (!cancelled) setQaMetrics(null);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, qaImageA, qaImageB]);

  const updateForges = (patch: Partial<ForgeSuiteData>) => {
    onUpdateProject(
      (prev) => ({
        ...prev,
        forges: { ...(prev.forges ?? forges), ...patch },
      }),
      true
    );
  };

  const handleGenerateWithActiveAi = async (
    target: "musica" | "mundoforge" | "tiempoforge" | "motorforge" | "oficioforge"
  ) => {
    setAiBusy(true);
    setStatusMsg(`Generando con ${AI_PROVIDER_META[aiSettings.provider].badge}...`);
    try {
      const data = await runForgeAi<Record<string, unknown>>({
        targetMode: target,
        brief: project.brief as unknown as Record<string, unknown>,
        count: 6,
        aiSettings,
        extraPrompt: aiPromptText,
      });

      if (target === "musica") {
        const music = forges.music;
        const styleVal = String(data.style || music.style) as MusicSequencerProject["style"];
        const validStyle = styleVal in MUSIC_STYLES ? styleVal : music.style;
        const patObj = (data.patterns ?? {}) as Record<string, number[][]>;
        const normalizeMat = (mat?: number[][]) =>
          music.tracks.map((tr, r) =>
            Array.isArray(mat?.[r])
              ? Array.from({ length: 16 }, (_, s) => (mat[r][s] ? 1 : 0))
              : tr.pattern
          );
        const patA = normalizeMat(patObj.A);
        const patB = normalizeMat(patObj.B || patObj.A);
        const patC = normalizeMat(patObj.C || patObj.B || patObj.A);
        const nextTracks = music.tracks.map((tr, r) => ({
          ...tr,
          muted: false,
          pattern: patA[r],
          midiNotes:
            tr.wave === "bass" && Array.isArray(data.bassNotes)
              ? data.bassNotes.map((n) => Math.max(24, Math.min(60, Number(n) || 36)))
              : tr.wave === "arp" && Array.isArray(data.arpNotes)
              ? data.arpNotes.map((n) => Math.max(48, Math.min(84, Number(n) || 60)))
              : tr.wave === "lead" && Array.isArray(data.leadNotes)
              ? data.leadNotes.map((n) => Math.max(52, Math.min(92, Number(n) || 72)))
              : tr.midiNotes,
        }));
        updateForges({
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
            tracks: nextTracks,
          },
        });
        setStatusMsg(`Composición "${String(data.title || music.title)}" generada con ${AI_PROVIDER_META[aiSettings.provider].badge}.`);
      } else if (target === "mundoforge") {
        const entriesRaw = Array.isArray(data.entries) ? data.entries : [];
        const mapped: MundoEntry[] = entriesRaw.map((e: Record<string, unknown>) => ({
          id: uid("m"),
          name: String(e.name || "Entidad"),
          kind: (["personaje", "lugar", "faccion", "artefacto", "regla"].includes(String(e.kind))
            ? e.kind
            : "lugar") as MundoEntry["kind"],
          owner: String(e.owner || "Global"),
          value: String(e.value || ""),
          lore: String(e.lore || ""),
          status: "integrado",
        }));
        updateForges({
          mundo: {
            worldName: String(data.worldName || forges.mundo.worldName),
            era: String(data.era || forges.mundo.era),
            entries: mapped.length > 0 ? mapped : forges.mundo.entries,
          },
        });
        setStatusMsg(`Biblia "${String(data.worldName || "Mundo")}" creada (${mapped.length} entradas).`);
      } else if (target === "tiempoforge") {
        const evRaw = Array.isArray(data.events) ? data.events : [];
        const events: TiempoEvent[] = evRaw.map((ev: Record<string, unknown>, idx: number) => ({
          id: uid("t"),
          date: String(ev.date || `2026-12-${String(Math.min(28, idx + 1)).padStart(2, "0")}`),
          time: String(ev.time || "10:00"),
          channel: String(ev.channel || "Producción"),
          text: String(ev.text || `Hito ${idx + 1}`),
          done: false,
        }));
        updateForges({
          tiempo: {
            notes: String(data.notes || forges.tiempo.notes),
            events: events.length > 0 ? events : forges.tiempo.events,
          },
        });
        setStatusMsg(`Plan de acción generado (${events.length} hitos).`);
      } else if (target === "motorforge") {
        const validKinds = ["guia", "calculadora", "quiz", "rutina", "landing", "portfolio"];
        const kind = validKinds.includes(String(data.templateKind))
          ? (data.templateKind as MotorWebappData["templateKind"])
          : "landing";
        updateForges({
          motor: {
            ...forges.motor,
            templateKind: kind,
            topic: String(data.topic || forges.motor.topic),
            subtitle: data.subtitle ? String(data.subtitle) : forges.motor.subtitle,
            audience: String(data.audience || forges.motor.audience),
            ctaLabel: String(data.ctaLabel || forges.motor.ctaLabel),
            contactInfo: data.contactInfo ? String(data.contactInfo) : forges.motor.contactInfo,
            accentColor: data.accentColor ? String(data.accentColor) : forges.motor.accentColor,
            theme: data.theme === "paper" ? "paper" : "dark",
            stepsText: String(data.stepsText || forges.motor.stepsText),
          },
        });
        setStatusMsg(`WebApp "${String(data.topic || "MotorForge")}" generada.`);
      } else if (target === "oficioforge") {
        const validTypes = ["recepcion", "brief", "presupuesto", "entrega", "factura", "cv-propuesta"];
        const docType = validTypes.includes(String(data.docType))
          ? (data.docType as OficioDocData["docType"])
          : "presupuesto";
        const rawItems = Array.isArray(data.items) ? data.items : [];
        updateForges({
          oficio: {
            ...forges.oficio,
            docType,
            title: String(data.title || forges.oficio.title),
            issuerName: data.issuerName ? String(data.issuerName) : forges.oficio.issuerName,
            client: String(data.client || forges.oficio.client),
            body: String(data.body || forges.oficio.body),
            taxRate: data.taxRate !== undefined ? Number(data.taxRate) : forges.oficio.taxRate,
            irpfRate: data.irpfRate !== undefined ? Number(data.irpfRate) : forges.oficio.irpfRate,
            items:
              rawItems.length > 0
                ? rawItems.map((it: Record<string, unknown>) => ({
                    desc: String(it.desc || "Servicio"),
                    qty: Math.max(1, Number(it.qty) || 1),
                    price: Math.max(0, Number(it.price) || 0),
                  }))
                : forges.oficio.items,
            notes: String(data.notes || forges.oficio.notes),
          },
        });
        setStatusMsg(`Documento "${String(data.title || "Oficio")}" redactado con IA.`);
      }
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error ejecutando IA activa.");
    } finally {
      setAiBusy(false);
    }
  };

  // =========================================================================
  // 1. MÚSICAFORGE (8 Bancos A..H + Arreglo Evolutivo + Transposición + WAV)
  // =========================================================================
  if (mode === "musica") {
    const music = forges.music;
    const activePatId = music.activePatternId || "A";
    const arrangement =
      music.arrangement && music.arrangement.length > 0
        ? music.arrangement
        : ["A", "B", "A", "C"];
    const basePatterns = music.patterns ?? {
      A: music.tracks.map((t) => [...t.pattern]),
    };
    const patterns: Record<string, number[][]> = {};
    PATTERN_IDS.forEach((pid, idx) => {
      if (basePatterns[pid]) {
        patterns[pid] = basePatterns[pid].map((r) => [...r]);
      } else {
        const fallback = basePatterns[PATTERN_IDS[idx % 4]] ?? music.tracks.map((t) => [...t.pattern]);
        patterns[pid] = fallback.map((row, tIdx) =>
          row.map((v, sIdx) => {
            if (idx >= 4 && tIdx >= 3 && sIdx % 4 === 2) return v ? 0 : 1;
            return v;
          })
        );
      }
    });
    const activeMatrix = patterns[activePatId] ?? music.tracks.map((t) => [...t.pattern]);

    const updateMusic = (patch: Partial<MusicSequencerProject>) => {
      updateForges({ music: { ...music, ...patch } });
    };

    const toggleStep = (trackIdx: number, stepIdx: number) => {
      const nextMatrix = activeMatrix.map((row, r) =>
        r === trackIdx ? row.map((v, c) => (c === stepIdx ? (v ? 0 : 1) : v)) : [...row]
      );
      const nextPatterns = { ...patterns, [activePatId]: nextMatrix };
      const nextTracks = music.tracks.map((tr, r) =>
        r === trackIdx ? { ...tr, pattern: nextMatrix[r] } : tr
      );
      updateMusic({ patterns: nextPatterns, tracks: nextTracks });
    };

    const toggleMuteTrack = (trackIdx: number) => {
      const nextTracks = music.tracks.map((tr, i) =>
        i === trackIdx ? { ...tr, muted: !tr.muted } : tr
      );
      updateMusic({ tracks: nextTracks });
    };

    const setTrackVolume = (trackIdx: number, volume: number) => {
      const nextTracks = music.tracks.map((tr, i) =>
        i === trackIdx ? { ...tr, volume } : tr
      );
      updateMusic({ tracks: nextTracks });
    };

    const noteNames = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    const midiLabel = (m: number) => `${noteNames[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;

    const previewPianoNote = (midi: number, waveKind: "bass" | "arp" | "lead") => {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!seqAudioCtxRef.current) seqAudioCtxRef.current = new AudioCtx();
      const actx = seqAudioCtxRef.current;
      if (actx.state === "suspended") actx.resume().catch(() => {});
      const now = actx.currentTime;
      const preset = MUSIC_STYLES[music.style] ?? MUSIC_STYLES.electro;
      const osc = actx.createOscillator();
      const gain = actx.createGain();
      osc.type =
        waveKind === "bass" ? preset.bassWave : waveKind === "arp" ? preset.arpWave : preset.leadWave;
      osc.frequency.setValueAtTime(440 * Math.pow(2, (midi - 69) / 12), now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain).connect(actx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    };

    const pianoTrackIdx = music.tracks.findIndex((t) => t.wave === pianoWave);
    const pianoTrack = pianoTrackIdx >= 0 ? music.tracks[pianoTrackIdx] : undefined;
    const pianoRow = pianoTrack ? activeMatrix[pianoTrackIdx] ?? pianoTrack.pattern : [];
    const pianoNotes16 = pianoTrack
      ? Array.from({ length: 16 }, (_, s) =>
          pianoTrack.midiNotes[s % Math.max(1, pianoTrack.midiNotes.length)] ??
          (pianoWave === "bass" ? 36 : 60)
        )
      : [];
    const rootMidi = (pianoOctave + 1) * 12;
    const pianoSemitones = Array.from({ length: 13 }, (_, idx) => rootMidi + (12 - idx));

    const handlePianoCellClick = (midi: number, stepIdx: number) => {
      if (pianoTrackIdx < 0 || !pianoTrack) return;
      const isSameActive = Boolean(pianoRow[stepIdx]) && pianoNotes16[stepIdx] === midi;
      const nextNotes = pianoNotes16.map((n, s) => (s === stepIdx ? midi : n));
      const nextMatrix = activeMatrix.map((row, r) =>
        r === pianoTrackIdx
          ? row.map((v, c) => (c === stepIdx ? (isSameActive ? 0 : 1) : v))
          : [...row]
      );
      const nextPatterns = { ...patterns, [activePatId]: nextMatrix };
      const nextTracks = music.tracks.map((tr, r) =>
        r === pianoTrackIdx
          ? {
              ...tr,
              pattern: nextMatrix[r],
              midiNotes: nextNotes,
              exactPitch: true,
            }
          : tr
      );
      updateMusic({ patterns: nextPatterns, tracks: nextTracks });
      if (!isSameActive) previewPianoNote(midi, pianoWave);
    };

    const handleEuclideanFill = () => {
      const nextMatrix = music.tracks.map((tr, r) => {
        if (tr.wave === "kick") return [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0];
        if (tr.wave === "snare") return [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0];
        if (tr.wave === "hat") return [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1];
        return Array.from({ length: 16 }, (_, i) =>
          (i * (r + 3) + activePatId.charCodeAt(0)) % 5 === 0 ? 1 : 0
        );
      });
      const nextPatterns = { ...patterns, [activePatId]: nextMatrix };
      const nextTracks = music.tracks.map((tr, r) => ({ ...tr, pattern: nextMatrix[r] }));
      updateMusic({ patterns: nextPatterns, tracks: nextTracks });
      setStatusMsg(`Patrón ${activePatId} regenerado con variación euclídea.`);
    };

    const handleRandomGroove = () => {
      const nextMatrix = music.tracks.map((tr) =>
        Array.from({ length: 16 }, (_, s) => {
          if (tr.wave === "kick") return s % 4 === 0 ? (Math.random() > 0.15 ? 1 : 0) : Math.random() > 0.85 ? 1 : 0;
          if (tr.wave === "snare") return s === 4 || s === 12 ? 1 : Math.random() > 0.88 ? 1 : 0;
          if (tr.wave === "hat") return s % 2 === 0 ? (Math.random() > 0.2 ? 1 : 0) : Math.random() > 0.65 ? 1 : 0;
          if (tr.wave === "bass") return s % 2 === 0 ? (Math.random() > 0.4 ? 1 : 0) : Math.random() > 0.8 ? 1 : 0;
          return Math.random() > 0.62 ? 1 : 0;
        })
      );
      const nextPatterns = { ...patterns, [activePatId]: nextMatrix };
      const nextTracks = music.tracks.map((tr, r) => ({ ...tr, pattern: nextMatrix[r] }));
      updateMusic({ patterns: nextPatterns, tracks: nextTracks });
      setStatusMsg(`Groove dinámico generado en Banco ${activePatId}.`);
    };

    const handleRotatePattern = () => {
      const nextMatrix = activeMatrix.map((row) => [
        row[row.length - 1] ?? 0,
        ...row.slice(0, Math.max(0, row.length - 1)),
      ]);
      const nextPatterns = { ...patterns, [activePatId]: nextMatrix };
      const nextTracks = music.tracks.map((tr, r) => ({ ...tr, pattern: nextMatrix[r] }));
      updateMusic({ patterns: nextPatterns, tracks: nextTracks });
      setStatusMsg(`Patrón ${activePatId} desplazado +1 semicorchea (síncopa).`);
    };

    const handleClearPattern = () => {
      const nextMatrix = activeMatrix.map((row) => row.map(() => 0));
      const nextPatterns = { ...patterns, [activePatId]: nextMatrix };
      const nextTracks = music.tracks.map((tr, r) => ({ ...tr, pattern: nextMatrix[r] }));
      updateMusic({ patterns: nextPatterns, tracks: nextTracks });
      setStatusMsg(`Patrón ${activePatId} limpiado.`);
    };

    const handleTransposeMelodic = (semitones: number) => {
      const nextTracks = music.tracks.map((tr) => {
        if (tr.wave !== "bass" && tr.wave !== "arp" && tr.wave !== "lead") return tr;
        return {
          ...tr,
          midiNotes: tr.midiNotes.map((n) => Math.max(24, Math.min(96, n + semitones))),
        };
      });
      updateMusic({ tracks: nextTracks });
      setStatusMsg(
        `Afinación melódica desplazada ${semitones > 0 ? `+${semitones}` : semitones} semitonos.`
      );
    };

    const handleGenerateEvolving16 = () => {
      const a = patterns.A ?? activeMatrix;
      const b = patterns.B ?? a;
      const c = patterns.C ?? b;
      const d = patterns.D ?? c;
      const mutate = (mat: number[][], modeKind: "break" | "fill" | "climb" | "drop") =>
        mat.map((row, tIdx) =>
          row.map((v, sIdx) => {
            if (modeKind === "break") return tIdx >= 3 && sIdx % 2 === 0 ? 1 : 0;
            if (modeKind === "fill") return tIdx <= 2 && sIdx >= 11 ? 1 : v;
            if (modeKind === "climb") return tIdx === 2 || tIdx === 4 ? (sIdx % 2 === 1 ? 1 : v) : v;
            return tIdx === 0 && sIdx % 4 === 0 ? 1 : tIdx >= 3 && sIdx % 3 === 0 ? 1 : v;
          })
        );
      const nextPatterns = {
        ...patterns,
        E: mutate(a, "break"),
        F: mutate(b, "climb"),
        G: mutate(c, "fill"),
        H: mutate(d, "drop"),
      };
      updateMusic({
        patterns: nextPatterns,
        arrangement: ["E", "A", "B", "F", "B", "C", "G", "C", "D", "H", "E", "F", "C", "D", "G", "H"],
      });
      setStatusMsg("Arreglo evolutivo de 16 compases generado con Intro, Ruptura, Puente, Subida y Clímax (A–H).");
    };

    const handleCopyPatternToNext = () => {
      const idx = PATTERN_IDS.indexOf(activePatId as (typeof PATTERN_IDS)[number]);
      const targetId = PATTERN_IDS[(idx + 1) % PATTERN_IDS.length];
      const nextPatterns = {
        ...patterns,
        [targetId]: activeMatrix.map((row) => [...row]),
      };
      updateMusic({ patterns: nextPatterns, activePatternId: targetId });
      setStatusMsg(`Patrón ${activePatId} duplicado en ${targetId}.`);
    };

    const handleExportArrangementWav = async (target: "download" | "video" | "library") => {
      try {
        const { wavBlob, durationSec } = synthesizeSequencerPatternWav({
          ...music,
          patterns,
          arrangement,
        });
        const fileName = `${slugifyName(music.title, "musica")}.wav`;
        if (target === "video") {
          const file = new File([wavBlob], fileName, { type: "audio/wav" });
          const asset = await onRegisterMedia(file, "audio");
          onUpdateProject(
            (prev) => ({
              ...prev,
              video: {
                ...prev.video,
                musicMediaId: asset.id,
                musicName: asset.name,
                musicVolume: 0.85,
              },
            }),
            true
          );
          setStatusMsg(
            `Arreglo (${arrangement.length} compases · ${durationSec.toFixed(1)}s) sintetizado en WAV puro y asignado a Pista A2 de Vídeo.`
          );
        } else if (target === "library") {
          const file = new File([wavBlob], fileName, { type: "audio/wav" });
          await onRegisterMedia(file, "audio");
          onUpdateProject(
            (prev) =>
              prev.pixel2d
                ? { ...prev, pixel2d: { ...prev.pixel2d, musicEnabled: true } }
                : prev,
            true
          );
          setStatusMsg(
            `BSO "${fileName}" (${durationSec.toFixed(1)}s) guardada en Mediateca para Cinemáticas y Juegos.`
          );
        } else {
          downloadBlob(wavBlob, fileName);
          setStatusMsg(`WAV puro descargado (${durationSec.toFixed(1)}s · 44.1kHz estéreo).`);
        }
      } catch (err: unknown) {
        setStatusMsg(err instanceof Error ? err.message : "Error sintetizando WAV.");
      }
    };

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[var(--ui-bg)] overflow-y-auto p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
          <div className="flex items-center gap-3">
            <Music className="w-5 h-5 text-[var(--ui-accent)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--ui-ink)]">
                MúsicaForge · Secuenciador 8 Bancos (A–H) & Arreglo Evolutivo
              </h2>
              <p className="text-xs text-[var(--ui-muted)]">
                8 bancos de patrones, rotación síncopa, transposición armónica y exportación PCM WAV estéreo
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (!seqPlaying) seqStateRef.current = { step: 0, bar: 0 };
                setSeqPlaying((p) => !p);
              }}
              className={`h-8 px-3 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                seqPlaying
                  ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                  : "bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] hover:bg-[var(--ui-border)]"
              }`}
            >
              {seqPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {seqPlaying ? "Detener" : "Escuchar Arreglo"}
            </button>
            <button
              type="button"
              onClick={() => handleExportArrangementWav("download")}
              className="h-8 px-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Descargar WAV
            </button>
            <button
              type="button"
              onClick={() => handleExportArrangementWav("library")}
              className="h-8 px-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[var(--ui-accent)]" /> Guardar en Mediateca
            </button>
            <button
              type="button"
              onClick={() => handleExportArrangementWav("video")}
              className="h-8 px-3.5 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" /> Enviar a Vídeo A2
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 max-w-5xl">
          <div>
            <label className="block text-xs text-[var(--ui-muted)] mb-1">Título de la Composición</label>
            <input
              type="text"
              value={music.title}
              onChange={(e) => updateMusic({ title: e.target.value })}
              className="w-full h-8 px-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ui-muted)] mb-1">Motor de Timbre (14 Géneros)</label>
            <select
              value={music.style}
              onChange={(e) => updateMusic({ style: e.target.value as MusicSequencerProject["style"] })}
              className="w-full h-8 px-2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
            >
              {Object.values(MUSIC_STYLES).map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--ui-muted)] mb-1">Tempo ({music.bpm} BPM)</label>
            <input
              type="range"
              min={64}
              max={172}
              step={2}
              value={music.bpm}
              onChange={(e) => updateMusic({ bpm: Number(e.target.value) })}
              className="w-full studio-slider mt-2"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ui-muted)] mb-1">Transposición Armónica</label>
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => handleTransposeMelodic(-12)}
                className="h-8 rounded bg-[var(--ui-surface)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[10px] font-mono text-[var(--ui-ink)] cursor-pointer"
              >
                -1 Oct
              </button>
              <button
                type="button"
                onClick={() => handleTransposeMelodic(-1)}
                className="h-8 rounded bg-[var(--ui-surface)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[10px] font-mono text-[var(--ui-ink)] cursor-pointer"
              >
                -1 St
              </button>
              <button
                type="button"
                onClick={() => handleTransposeMelodic(1)}
                className="h-8 rounded bg-[var(--ui-surface)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[10px] font-mono text-[var(--ui-ink)] cursor-pointer"
              >
                +1 St
              </button>
              <button
                type="button"
                onClick={() => handleTransposeMelodic(12)}
                className="h-8 rounded bg-[var(--ui-surface)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[10px] font-mono text-[var(--ui-ink)] cursor-pointer"
              >
                +1 Oct
              </button>
            </div>
          </div>
        </div>

        {/* Multi-IA Composer Bar */}
        <div className="p-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded max-w-5xl flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAiModal}
            className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] font-mono text-[var(--ui-accent)] cursor-pointer shrink-0"
          >
            {AI_PROVIDER_META[aiSettings.provider].badge}
          </button>
          <input
            type="text"
            value={aiPromptText}
            onChange={(e) => setAiPromptText(e.target.value)}
            placeholder="Describe la música a componer (ej: synthwave oscuro a 120 BPM para shooter cyberpunk)..."
            className="flex-1 min-w-[220px] h-8 px-3 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)]"
          />
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => handleGenerateWithActiveAi("musica")}
            className="h-8 px-3 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {aiBusy ? "Componiendo..." : "Componer con IA"}
          </button>
        </div>

        {/* Genre Arrangement Presets */}
        <div className="p-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded max-w-5xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
              Arreglos de Estudio (Estilos Completos)
            </span>
            <button
              type="button"
              onClick={handleGenerateEvolving16}
              className="h-6 px-2.5 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" /> Generar Arreglo Evolutivo (16 compases)
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {MUSIC_ARRANGEMENT_PRESETS.map((gp) => (
              <button
                key={gp.id}
                type="button"
                onClick={() => {
                  const nextTracks = music.tracks.map((tr, idx) => ({
                    ...tr,
                    muted: false,
                    midiNotes:
                      tr.wave === "bass"
                        ? gp.bassNotes
                        : tr.wave === "arp"
                        ? gp.arpNotes
                        : tr.wave === "lead"
                        ? gp.leadNotes
                        : tr.midiNotes,
                    pattern: gp.patterns.A[idx] ? [...gp.patterns.A[idx]] : tr.pattern,
                  }));
                  updateMusic({
                    title: gp.title,
                    style: gp.style,
                    bpm: gp.bpm,
                    activePatternId: "A",
                    arrangement: [...gp.arrangement],
                    patterns: gp.patterns,
                    tracks: nextTracks,
                  });
                  setStatusMsg(
                    `Arreglo "${gp.label}" (${gp.bpm} BPM · ${gp.arrangement.length} compases) cargado.`
                  );
                }}
                className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] hover:border-[var(--ui-accent)]/60 text-[11px] font-medium text-[var(--ui-ink)] cursor-pointer truncate"
              >
                {gp.label}
              </button>
            ))}
          </div>
          <div className="pt-2 border-t border-[var(--ui-border)] space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-muted)]">
              Loops de Videojuego (Sincronizan con UltraForge 3D)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {MUSIC_LOOP_LIBRARY.map((lp) => (
                <button
                  key={lp.id}
                  type="button"
                  onClick={() => {
                    const nextTracks = buildDefaultSongTracks(lp.tracksPattern, music.tracks);
                    onUpdateProject(
                      (prev) => {
                        const base = prev.forges ?? defaultForgeSuite();
                        const s3d = prev.scene3d ?? defaultScene3D();
                        const gs = s3d.gameSpec ?? defaultGame3D();
                        return {
                          ...prev,
                          scene3d: {
                            ...s3d,
                            gameSpec: { ...gs, musicPreset: lp.gamePreset },
                          },
                          forges: {
                            ...base,
                            music: {
                              ...base.music,
                              title: lp.name,
                              style: lp.style,
                              bpm: lp.bpm,
                              activePatternId: "A",
                              tracks: nextTracks,
                            },
                          },
                        };
                      },
                      true
                    );
                    setStatusMsg(`Loop "${lp.name}" (${lp.bpm} BPM) cargado y asignado a UltraForge 3D.`);
                  }}
                  title={lp.mood}
                  className="p-2 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-left cursor-pointer"
                >
                  <div className="text-[11px] font-semibold text-[var(--ui-ink)] truncate">
                    ♪ {lp.name}
                  </div>
                  <div className="text-[10px] font-mono text-[var(--ui-accent)] truncate">
                    {lp.bpm} BPM · {lp.style}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Pattern Bank A-H + Song Arrangement Chain */}
        <div className="p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded space-y-3 max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-[var(--ui-ink)] mr-1">Bancos (A–H):</span>
              {PATTERN_IDS.map((pid) => (
                <button
                  key={pid}
                  type="button"
                  onClick={() => updateMusic({ activePatternId: pid })}
                  className={`h-7 px-2.5 rounded text-xs font-mono font-bold border cursor-pointer ${
                    activePatId === pid
                      ? "bg-[var(--ui-accent)] border-[var(--ui-accent)] text-white"
                      : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-white"
                  }`}
                >
                  {pid}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleEuclideanFill}
                className="h-7 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] flex items-center gap-1 cursor-pointer"
              >
                <Shuffle className="w-3 h-3 text-[var(--ui-accent)]" /> Euclídeo
              </button>
              <button
                type="button"
                onClick={handleRandomGroove}
                className="h-7 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-[var(--ui-accent)]" /> Variación
              </button>
              <button
                type="button"
                onClick={handleRotatePattern}
                className="h-7 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] cursor-pointer"
                title="Desplaza 1 paso a la derecha"
              >
                Rotar →
              </button>
              <button
                type="button"
                onClick={handleCopyPatternToNext}
                className="h-7 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3 h-3" /> Clonar →
              </button>
              <button
                type="button"
                onClick={handleClearPattern}
                className="h-7 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-red-950/40 border border-[var(--ui-border)] text-[11px] text-[var(--ui-muted)] hover:text-red-300 cursor-pointer"
              >
                Limpiar
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--ui-border)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--ui-muted)]">
                Cadena de Arreglo ({arrangement.length} compases · ~
                {((arrangement.length * 16 * 60) / Math.max(60, music.bpm) / 4).toFixed(1)}s)
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {PATTERN_IDS.map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => updateMusic({ arrangement: [...arrangement, pid] })}
                    className="h-6 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[10px] text-[var(--ui-accent)] cursor-pointer"
                  >
                    +{pid}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateMusic({ arrangement: ["A", "A", "B", "C", "A", "B", "D", "C"] })
                  }
                  className="h-6 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[10px] text-[var(--ui-muted)] hover:text-white cursor-pointer"
                >
                  8 compases
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {arrangement.map((patId, idx) => (
                <div
                  key={`${patId}-${idx}`}
                  className={`flex items-center gap-1 px-2 py-1 rounded border text-xs font-mono cursor-pointer ${
                    seqPlaying && seqBarIdx === idx
                      ? "bg-[var(--ui-accent)] border-[#E8C568] text-[var(--ui-accent-ink)] font-bold"
                      : patId === activePatId
                      ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                      : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                  }`}
                  onClick={() => updateMusic({ activePatternId: patId })}
                >
                  <span>
                    {idx + 1}:{patId}
                  </span>
                  {arrangement.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateMusic({ arrangement: arrangement.filter((_, i) => i !== idx) });
                      }}
                      className="opacity-70 hover:text-red-400 cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 16-Step Sequencer Grid for Active Pattern */}
        <div className="p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded space-y-2.5 max-w-5xl">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
            <span>Matriz del Patrón {activePatId} (16 Pasos · Escala Armónica Activa)</span>
            <span className="text-[10px] font-mono text-[var(--ui-muted)]">
              Paso {seqPlaying ? seqStep + 1 : "-"}/16
            </span>
          </div>
          <div className="space-y-2">
            {music.tracks.map((tr, tIdx) => {
              const row = activeMatrix[tIdx] ?? tr.pattern;
              const trVol = tr.volume ?? 1;
              return (
                <div key={tr.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleMuteTrack(tIdx)}
                    className={`w-6 h-7 rounded border flex items-center justify-center cursor-pointer shrink-0 ${
                      tr.muted
                        ? "bg-red-950/50 border-red-700/50 text-red-400"
                        : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                    }`}
                    title={tr.muted ? "Activar pista" : "Silenciar pista"}
                  >
                    {tr.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                  </button>
                  <span className="w-16 text-xs font-mono text-[var(--ui-accent)] truncate">{tr.label}</span>
                  <div className="flex items-center gap-1 w-20 shrink-0" title={`Volumen ${Math.round(trVol * 100)}%`}>
                    <input
                      type="range"
                      min={0}
                      max={1.3}
                      step={0.05}
                      value={trVol}
                      onChange={(e) => setTrackVolume(tIdx, Number(e.target.value))}
                      className="w-12 studio-slider"
                    />
                    <span className="text-[9px] font-mono-num text-[var(--ui-muted)] w-7 text-right">
                      {Math.round(trVol * 100)}
                    </span>
                  </div>
                  <div className="grid grid-cols-16 gap-1 flex-1">
                    {row.map((active, sIdx) => {
                      const isPlayhead = seqPlaying && seqStep === sIdx;
                      const isBeatStart = sIdx % 4 === 0;
                      return (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => toggleStep(tIdx, sIdx)}
                          className={`h-7 rounded border cursor-pointer transition-colors ${
                            isPlayhead ? "ring-2 ring-white/80 " : ""
                          }${
                            active
                              ? tr.muted
                                ? "bg-[var(--ui-border)] border-[var(--ui-muted)]"
                                : "bg-[var(--ui-accent)] border-[#E8C568]"
                              : isBeatStart
                              ? "bg-[var(--ui-surface-2)] border-[var(--ui-border)] hover:border-[var(--ui-accent)]"
                              : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] hover:border-[var(--ui-accent)]"
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive 16-Step Melodic Piano Roll (Bass / Arp / Lead) */}
        {pianoTrack && (
          <div className="p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded space-y-3 max-w-5xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
                  Piano Roll Melódico (16 Pasos)
                </span>
                <div className="flex items-center gap-1 bg-[var(--ui-surface-2)] p-0.5 rounded border border-[var(--ui-border)]">
                  {(["bass", "arp", "lead"] as const).map((wKind) => (
                    <button
                      key={wKind}
                      type="button"
                      onClick={() => {
                        setPianoWave(wKind);
                        setPianoOctave(wKind === "bass" ? 2 : 4);
                      }}
                      className={`h-6 px-2.5 rounded text-[11px] font-medium uppercase cursor-pointer ${
                        pianoWave === wKind
                          ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold"
                          : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      {wKind}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 bg-[var(--ui-surface-2)] p-0.5 rounded border border-[var(--ui-border)]">
                  {[2, 3, 4, 5].map((oct) => (
                    <button
                      key={oct}
                      type="button"
                      onClick={() => setPianoOctave(oct)}
                      className={`h-6 px-2 rounded text-[10px] font-mono-num cursor-pointer ${
                        pianoOctave === oct
                          ? "bg-[var(--ui-border)] text-[var(--ui-ink)] font-semibold"
                          : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      C{oct}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const nextTracks = music.tracks.map((tr, r) =>
                      r === pianoTrackIdx ? { ...tr, exactPitch: !tr.exactPitch } : tr
                    );
                    updateMusic({ tracks: nextTracks });
                  }}
                  className={`h-6 px-2.5 rounded border text-[10px] font-mono cursor-pointer ${
                    pianoTrack.exactPitch
                      ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-accent)]"
                      : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                  }`}
                >
                  {pianoTrack.exactPitch ? "Nota Exacta (Activa)" : "Auto Escala + Acorde"}
                </button>
              </div>
            </div>

            <div className="space-y-0.5 overflow-x-auto">
              {pianoSemitones.map((midi) => {
                const sharp = [1, 3, 6, 8, 10].includes(midi % 12);
                return (
                  <div key={midi} className="flex items-center gap-1.5 min-w-[640px]">
                    <span
                      className={`w-10 text-[10px] font-mono-num text-right pr-1 shrink-0 ${
                        midi % 12 === 0
                          ? "text-[var(--ui-accent)] font-bold"
                          : sharp
                          ? "text-[var(--ui-muted)]"
                          : "text-[var(--ui-ink)]"
                      }`}
                    >
                      {midiLabel(midi)}
                    </span>
                    <div className="grid grid-cols-16 gap-0.5 flex-1">
                      {Array.from({ length: 16 }, (_, sIdx) => {
                        const stepActive = Boolean(pianoRow[sIdx]);
                        const noteMatch = pianoNotes16[sIdx] === midi;
                        const isPlayhead = seqPlaying && seqStep === sIdx;
                        const isBarSplit = sIdx % 4 === 0;
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() => handlePianoCellClick(midi, sIdx)}
                            title={`${midiLabel(midi)} · Paso ${sIdx + 1}`}
                            className={`h-5 rounded-[2px] border text-[8px] font-mono-num flex items-center justify-center cursor-pointer transition-colors ${
                              isPlayhead ? "ring-1 ring-white/80 " : ""
                            }${
                              stepActive && noteMatch
                                ? "bg-[var(--ui-accent)] border-[#E8C568] text-[var(--ui-accent-ink)] font-bold"
                                : noteMatch
                                ? "bg-[var(--ui-accent)]/25 border-[var(--ui-accent)]/50 text-[var(--ui-ink)]"
                                : sharp
                                ? "bg-[var(--ui-bg)] border-[var(--ui-border)]/70 hover:border-[var(--ui-accent)]"
                                : isBarSplit
                                ? "bg-[var(--ui-surface-2)] border-[var(--ui-border)] hover:border-[var(--ui-accent)]"
                                : "bg-[var(--ui-surface-2)]/70 border-[var(--ui-border)] hover:border-[var(--ui-accent)]"
                            }`}
                          >
                            {stepActive && noteMatch ? midiLabel(midi) : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* All 14 Sound Effects Preview Pads */}
        <div className="p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded space-y-3 max-w-5xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
            Librería Completa de Efectos de Sonido (14 SFX WebAudio)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
            {ALL_SFX_PADS.map((sfx) => (
              <button
                key={sfx.id}
                type="button"
                onClick={() => gameAudio.playSfx(sfx.id)}
                className="h-8 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] cursor-pointer flex items-center justify-center gap-1"
              >
                <Play className="w-2.5 h-2.5 text-[var(--ui-accent)]" /> {sfx.label}
              </button>
            ))}
          </div>
        </div>

        {statusMsg && <p className="text-xs text-[var(--ui-muted)]">{statusMsg}</p>}
      </div>
    );
  }

  // =========================================================================
  // 2. MUNDOFORGE (World Lore + Genre Library + NarraForge Sync)
  // =========================================================================
  if (mode === "mundoforge") {
    const mundo = forges.mundo;
    const filteredEntries =
      mundoFilter === "todos"
        ? mundo.entries
        : mundo.entries.filter((e) => e.kind === mundoFilter);

    const addEntry = () => {
      const next: MundoEntry = {
        id: uid("m"),
        name: "Nueva Entrada",
        kind: mundoFilter === "todos" ? "lugar" : mundoFilter,
        owner: "Global",
        value: "Resumen de ficha",
        lore: "Lore y detalles de ambientación...",
        status: "pendiente",
      };
      updateForges({ mundo: { ...mundo, entries: [...mundo.entries, next] } });
    };

    const loadPack = (packId: string) => {
      const pack = MUNDO_PACKS.find((p) => p.id === packId);
      if (!pack) return;
      updateForges({
        mundo: {
          worldName: pack.worldName,
          era: pack.era,
          entries: pack.entries.map((e) => ({ ...e, id: uid("m") })),
        },
      });
      setStatusMsg(`Enciclopedia base "${pack.label}" cargada (${pack.entries.length} entradas).`);
    };

    const syncToNarraForge = () => {
      const chars = mundo.entries
        .filter((e) => e.kind === "personaje")
        .map((e) => ({
          id: uid("char"),
          name: e.name,
          role: e.owner || "Protagonista",
          archetype: e.value || "Personaje",
          motivation: e.lore,
        }));
      updateForges({
        narraforge: {
          ...forges.narraforge,
          characters: chars.length > 0 ? chars : forges.narraforge.characters,
          premise: `${mundo.worldName} (${mundo.era}): ${forges.narraforge.premise}`,
        },
      });
      setStatusMsg(`${chars.length} personajes y ambientación sincronizados en NarraForge.`);
    };

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[var(--ui-bg)] overflow-y-auto p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-[#38BDF8]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--ui-ink)]">MundoForge · Biblia & Enciclopedia</h2>
              <p className="text-xs text-[var(--ui-muted)]">
                Universos, personajes, facciones, artefactos y reglas conectadas con NarraForge
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const md = [
                  `# ${mundo.worldName}`,
                  `*${mundo.era}*`,
                  "",
                  ...mundo.entries.map(
                    (e) =>
                      `## ${e.name} (${e.kind})\n- **Afiliación/Dueño:** ${e.owner}\n- **Rasgo:** ${e.value}\n- **Estado:** ${e.status}\n\n${e.lore}\n`
                  ),
                ].join("\n");
                downloadBlob(
                  new Blob([md], { type: "text/markdown;charset=utf-8" }),
                  `${slugifyName(mundo.worldName, "biblia-mundo")}.md`
                );
                setStatusMsg("Biblia del universo exportada en .MD.");
              }}
              className="h-8 px-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] hover:bg-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Biblia .MD
            </button>
            <button
              type="button"
              onClick={syncToNarraForge}
              className="h-8 px-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] hover:bg-[var(--ui-border)] text-xs text-[var(--ui-accent)] flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" /> Sincronizar a NarraForge
            </button>
            <button
              type="button"
              onClick={addEntry}
              className="h-8 px-3 rounded bg-[var(--ui-accent)] hover:opacity-90 text-xs font-semibold text-[var(--ui-accent-ink)] flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Añadir Entrada
            </button>
          </div>
        </div>

        <div className="p-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded max-w-5xl flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAiModal}
            className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] font-mono text-[var(--ui-accent)] cursor-pointer shrink-0"
          >
            {AI_PROVIDER_META[aiSettings.provider].badge}
          </button>
          <input
            type="text"
            value={aiPromptText}
            onChange={(e) => setAiPromptText(e.target.value)}
            placeholder="Describe el universo, era o facciones a crear en MundoForge..."
            className="flex-1 min-w-[220px] h-8 px-3 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)]"
          />
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => handleGenerateWithActiveAi("mundoforge")}
            className="h-8 px-3 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {aiBusy ? "Creando Lore..." : "Generar Universo con IA"}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 max-w-5xl">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={mundo.worldName}
              onChange={(e) => updateForges({ mundo: { ...mundo, worldName: e.target.value } })}
              placeholder="Nombre del universo"
              className="h-8 px-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs font-semibold text-[var(--ui-ink)]"
            />
            <input
              type="text"
              value={mundo.era}
              onChange={(e) => updateForges({ mundo: { ...mundo, era: e.target.value } })}
              placeholder="Era o época"
              className="h-8 px-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-accent)]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {MUNDO_PACKS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => loadPack(p.id)}
                className="h-7 px-2.5 rounded bg-[var(--ui-surface)] hover:bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] cursor-pointer"
              >
                Pack: {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded max-w-5xl space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent)]">
            Biblioteca de Lore, Facciones, Artefactos y Jefes ({MUNDO_ASSET_LIBRARY.length})
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MUNDO_ASSET_LIBRARY.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  updateForges({
                    mundo: {
                      ...mundo,
                      entries: [
                        ...mundo.entries,
                        { id: uid("m"), status: "integrado", ...item },
                      ],
                    },
                  });
                  setStatusMsg(`Entidad "${item.name}" añadida a MundoForge.`);
                }}
                title={item.lore}
                className="p-2 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-left cursor-pointer"
              >
                <div className="text-[9px] font-mono uppercase text-[var(--ui-accent)]">
                  + {item.kind}
                </div>
                <div className="text-[11px] font-semibold text-[var(--ui-ink)] truncate">
                  {item.name}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["todos", "personaje", "lugar", "faccion", "artefacto", "regla"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setMundoFilter(k)}
              className={`h-7 px-3 rounded text-xs capitalize border cursor-pointer ${
                mundoFilter === k
                  ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                  : "bg-[var(--ui-surface)] border-[var(--ui-border)] text-[var(--ui-muted)]"
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-5xl">
          {filteredEntries.map((ent) => (
            <div key={ent.id} className="p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={ent.name}
                  onChange={(e) =>
                    updateForges({
                      mundo: {
                        ...mundo,
                        entries: mundo.entries.map((x) => (x.id === ent.id ? { ...x, name: e.target.value } : x)),
                      },
                    })
                  }
                  className="text-sm font-semibold bg-transparent text-[var(--ui-ink)] border-b border-transparent focus:border-[var(--ui-accent)] outline-none flex-1 min-w-0"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateForges({
                      mundo: { ...mundo, entries: mundo.entries.filter((x) => x.id !== ent.id) },
                    })
                  }
                  className="p-1 text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={ent.kind}
                  onChange={(e) =>
                    updateForges({
                      mundo: {
                        ...mundo,
                        entries: mundo.entries.map((x) => (x.id === ent.id ? { ...x, kind: e.target.value as any } : x)),
                      },
                    })
                  }
                  className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  <option value="personaje">Personaje</option>
                  <option value="lugar">Lugar</option>
                  <option value="faccion">Facción</option>
                  <option value="artefacto">Artefacto</option>
                  <option value="regla">Regla</option>
                </select>
                <input
                  type="text"
                  value={ent.owner}
                  onChange={(e) =>
                    updateForges({
                      mundo: {
                        ...mundo,
                        entries: mundo.entries.map((x) => (x.id === ent.id ? { ...x, owner: e.target.value } : x)),
                      },
                    })
                  }
                  className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-accent)]"
                />
              </div>
              <input
                type="text"
                value={ent.value}
                onChange={(e) =>
                  updateForges({
                    mundo: {
                      ...mundo,
                      entries: mundo.entries.map((x) => (x.id === ent.id ? { ...x, value: e.target.value } : x)),
                    },
                  })
                }
                placeholder="Rol / Atributo clave"
                className="w-full h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              />
              <textarea
                rows={3}
                value={ent.lore}
                onChange={(e) =>
                  updateForges({
                    mundo: {
                      ...mundo,
                      entries: mundo.entries.map((x) => (x.id === ent.id ? { ...x, lore: e.target.value } : x)),
                    },
                  })
                }
                className="w-full p-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-muted)]"
              />
              <button
                type="button"
                onClick={() =>
                  updateForges({
                    mundo: {
                      ...mundo,
                      entries: mundo.entries.map((x) =>
                        x.id === ent.id
                          ? { ...x, status: x.status === "integrado" ? "pendiente" : "integrado" }
                          : x
                      ),
                    },
                  })
                }
                className={`w-full h-6 rounded text-[10px] font-mono border cursor-pointer ${
                  ent.status === "integrado"
                    ? "bg-emerald-950/40 border-emerald-700/50 text-emerald-300"
                    : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                }`}
              >
                Estado: {ent.status === "integrado" ? "Integrado en obra" : "Pendiente"}
              </button>
            </div>
          ))}
        </div>
        {statusMsg && <p className="text-xs text-[var(--ui-muted)]">{statusMsg}</p>}
      </div>
    );
  }

  // =========================================================================
  // 3. TIEMPOFORGE (Agenda Larga + 3 Roadmaps + Filtros + Export .ICS / .CSV)
  // =========================================================================
  if (mode === "tiempoforge") {
    const tiempo = forges.tiempo;
    const completedCount = tiempo.events.filter((e) => e.done).length;
    const progressPct =
      tiempo.events.length > 0 ? Math.round((completedCount / tiempo.events.length) * 100) : 0;

    const visibleEvents = tiempo.events.filter((ev) =>
      tiempoFilter === "pending" ? !ev.done : tiempoFilter === "done" ? ev.done : true
    );

    const addEvent = () => {
      const next: TiempoEvent = {
        id: uid("t"),
        date: "2026-12-10",
        time: "12:00",
        text: "Publicación de episodio o entrega larga",
        channel: "YouTube / Web",
        done: false,
      };
      updateForges({ tiempo: { ...tiempo, events: [...tiempo.events, next] } });
    };

    const addWeeklyBatch = (weeks: number) => {
      const lastDateStr = tiempo.events[tiempo.events.length - 1]?.date || "2026-12-01";
      const base = new Date(`${lastDateStr}T12:00:00`);
      const batch: TiempoEvent[] = Array.from({ length: weeks }, (_, i) => {
        const d = new Date(base.getTime() + (i + 1) * 7 * 86400000);
        const iso = d.toISOString().slice(0, 10);
        return {
          id: uid("t"),
          date: iso,
          time: "18:00",
          text: `Bloque semanal ${tiempo.events.length + i + 1} · Revisión y estreno`,
          channel: "Multi-canal",
          done: false,
        };
      });
      updateForges({ tiempo: { ...tiempo, events: [...tiempo.events, ...batch] } });
      setStatusMsg(`Añadidos +${weeks} hitos semanales a la agenda.`);
    };

    const sortByDate = () => {
      const sorted = [...tiempo.events].sort((a, b) =>
        `${a.date}T${a.time || "00:00"}`.localeCompare(`${b.date}T${b.time || "00:00"}`)
      );
      updateForges({ tiempo: { ...tiempo, events: sorted } });
      setStatusMsg("Agenda ordenada cronológicamente.");
    };

    const loadRoadmap = (kind: "novela150" | "serie12" | "juego" | "autoempleo30") => {
      let plan: TiempoEvent[] = [];
      if (kind === "autoempleo30") {
        plan = [
          { id: uid("t"), date: "2026-12-01", time: "09:30", text: "Crear Portfolio HTML de servicios en MotorForge", channel: "MotorForge Web", done: true },
          { id: uid("t"), date: "2026-12-04", time: "10:00", text: "Preparar tarifa cerrada e IRPF/IVA en OficioForge", channel: "OficioForge", done: false },
          { id: uid("t"), date: "2026-12-08", time: "11:00", text: "Publicar 3 muestras reales (Carrusel + Mini-Web / Demo)", channel: "LinkedIn / Local", done: false },
          { id: uid("t"), date: "2026-12-12", time: "10:00", text: "Enviar 10 propuestas personalizadas con presupuesto adjunto", channel: "Email / WhatsApp", done: false },
          { id: uid("t"), date: "2026-12-19", time: "17:00", text: "Cierre de primer encargo o lanzamiento indie en Itch.io/Web", channel: "Clientes / Web", done: false },
          { id: uid("t"), date: "2026-12-28", time: "18:00", text: "Emitir factura / acta de entrega y pedir testimonio", channel: "OficioForge", done: false },
        ];
      } else if (kind === "novela150") {
        plan = [
          { id: uid("t"), date: "2026-12-01", time: "09:00", text: "Biblia MundoForge + Acto I (Capítulos 1–30)", channel: "NarraForge", done: true },
          { id: uid("t"), date: "2026-12-08", time: "10:00", text: "Desarrollo Acto II (Capítulos 31–75) + Voz IA", channel: "NarraForge / TTS", done: false },
          { id: uid("t"), date: "2026-12-15", time: "10:00", text: "Nudo Acto III (Capítulos 76–115) + QA Ojos", channel: "Editorial", done: false },
          { id: uid("t"), date: "2026-12-22", time: "18:00", text: "Clímax Final (Capítulos 116–150) + Libro .HTML/.MD", channel: "Publicación", done: false },
          { id: uid("t"), date: "2026-12-29", time: "20:00", text: "Audiolibro 2h+ y Serie WebM en Vídeo Studio", channel: "YouTube / Podcast", done: false },
        ];
      } else if (kind === "serie12") {
        plan = Array.from({ length: 6 }, (_, i) => {
          const d = new Date(Date.UTC(2026, 11, 2 + i * 7));
          const epA = i * 2 + 1;
          const epB = i * 2 + 2;
          return {
            id: uid("t"),
            date: d.toISOString().slice(0, 10),
            time: "19:00",
            text: `Estreno Episodios ${epA}–${epB} (CalicoForge Flash + Webtoon Lectura)`,
            channel: "YouTube / Webtoon",
            done: i === 0,
          };
        });
      } else {
        plan = [
          { id: uid("t"), date: "2026-12-01", time: "10:00", text: "Diseño de Sprites en ArtForge y Niveles Pixel 2D", channel: "Pixel 2D", done: true },
          { id: uid("t"), date: "2026-12-05", time: "11:00", text: "Modelado 3D + Terrenos en Estudio 3D / UltraForge", channel: "Estudio 3D", done: false },
          { id: uid("t"), date: "2026-12-09", time: "16:00", text: "Banda Sonora 8 bancos (.WAV) en MúsicaForge", channel: "Audio", done: false },
          { id: uid("t"), date: "2026-12-13", time: "18:00", text: "Portada, Menú y HUD en Game Lifecycle + Ojos QA", channel: "QA", done: false },
          { id: uid("t"), date: "2026-12-18", time: "20:00", text: "Lanzamiento Juego 2D/3D .HTML autónomo", channel: "Itch.io / Web", done: false },
        ];
      }
      updateForges({ tiempo: { ...tiempo, events: plan } });
      setStatusMsg(
        `Hoja de ruta "${
          kind === "autoempleo30"
            ? "Autoempleo 30 Días"
            : kind === "novela150"
            ? "Novela 150 Capítulos"
            : kind === "serie12"
            ? "Serie 12 Episodios"
            : "Juego 2D/3D"
        }" cargada.`
      );
    };

    const exportIcs = () => {
      const lines = buildTiempoCalendarIcs(tiempo.events);
      downloadBlob(new Blob([lines], { type: "text/calendar;charset=utf-8" }), "agenda-publiforge.ics");
      setStatusMsg("Calendario .ICS exportado.");
    };

    const exportCsv = () => {
      const rows = [
        "Fecha,Hora,Canal,Estado,Tarea",
        ...tiempo.events.map(
          (ev) => `"${ev.date}","${ev.time}","${ev.channel}","${ev.done ? "Hecho" : "Pendiente"}","${ev.text.replace(/"/g, '""')}"`
        ),
      ].join("\n");
      downloadBlob(new Blob([rows], { type: "text/csv;charset=utf-8" }), "agenda-publiforge.csv");
      setStatusMsg("Agenda .CSV exportada.");
    };

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[var(--ui-bg)] overflow-y-auto p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-[var(--ui-accent)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--ui-ink)]">TiempoForge · Agenda & Producción Larga</h2>
              <p className="text-xs text-[var(--ui-muted)]">
                {completedCount}/{tiempo.events.length} hitos completados ({progressPct}%) · Exportable a .ICS y .CSV
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadRoadmap("autoempleo30")}
              className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-accent)]/60 text-xs text-[var(--ui-accent)] font-medium cursor-pointer"
            >
              Autoempleo 30 Días
            </button>
            <button
              type="button"
              onClick={() => loadRoadmap("novela150")}
              className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] cursor-pointer"
            >
              Novela 150 Cap.
            </button>
            <button
              type="button"
              onClick={() => loadRoadmap("serie12")}
              className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[#FACC15] cursor-pointer"
            >
              Serie 12 Ep.
            </button>
            <button
              type="button"
              onClick={() => loadRoadmap("juego")}
              className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[#22C55E] cursor-pointer"
            >
              Juego 2D/3D
            </button>
            <button
              type="button"
              onClick={() => addWeeklyBatch(4)}
              className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[#38BDF8] cursor-pointer"
            >
              +4 Semanas
            </button>
            <button
              type="button"
              onClick={sortByDate}
              className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] cursor-pointer"
            >
              Ordenar fechas
            </button>
            <button
              type="button"
              onClick={exportIcs}
              className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-accent)] flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> .ICS
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> .CSV
            </button>
            <button
              type="button"
              onClick={addEvent}
              className="h-8 px-3 rounded bg-[var(--ui-accent)] text-xs font-semibold text-[var(--ui-accent-ink)] flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Hito
            </button>
          </div>
        </div>

        <div className="p-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded max-w-4xl flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAiModal}
            className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] font-mono text-[var(--ui-accent)] cursor-pointer shrink-0"
          >
            {AI_PROVIDER_META[aiSettings.provider].badge}
          </button>
          <input
            type="text"
            value={aiPromptText}
            onChange={(e) => setAiPromptText(e.target.value)}
            placeholder="Objetivo del plan (ej: conseguir mis primeros clientes como diseñador freelance en 3 semanas)..."
            className="flex-1 min-w-[220px] h-8 px-3 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)]"
          />
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => handleGenerateWithActiveAi("tiempoforge")}
            className="h-8 px-3 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {aiBusy ? "Planificando..." : "Planificar con IA"}
          </button>
        </div>

        {/* Progress Bar & Status Filters */}
        <div className="max-w-4xl space-y-3">
          <div className="w-full h-2 rounded bg-[var(--ui-surface-2)] overflow-hidden border border-[var(--ui-border)]">
            <div
              className="h-full bg-[var(--ui-accent)] transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(
                [
                  ["all", `Todos (${tiempo.events.length})`],
                  ["pending", `Pendientes (${tiempo.events.length - completedCount})`],
                  ["done", `Completados (${completedCount})`],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTiempoFilter(id)}
                  className={`h-7 px-3 rounded text-xs cursor-pointer ${
                    tiempoFilter === id
                      ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-semibold"
                      : "bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[var(--ui-muted)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono text-[var(--ui-muted)]">
              Avance global: {progressPct}%
            </span>
          </div>
        </div>

        <textarea
          rows={2}
          value={tiempo.notes}
          onChange={(e) => updateForges({ tiempo: { ...tiempo, notes: e.target.value } })}
          placeholder="Notas globales de calendario y estrategia..."
          className="max-w-4xl p-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
        />

        <div className="space-y-2.5 max-w-4xl">
          {visibleEvents.map((ev) => (
            <div key={ev.id} className="p-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded flex flex-wrap items-center gap-3">
              <input
                type="checkbox"
                checked={ev.done}
                onChange={(e) =>
                  updateForges({
                    tiempo: {
                      ...tiempo,
                      events: tiempo.events.map((x) => (x.id === ev.id ? { ...x, done: e.target.checked } : x)),
                    },
                  })
                }
                className="accent-[#4C7CF3] cursor-pointer"
              />
              <input
                type="date"
                value={ev.date}
                onChange={(e) =>
                  updateForges({
                    tiempo: {
                      ...tiempo,
                      events: tiempo.events.map((x) => (x.id === ev.id ? { ...x, date: e.target.value } : x)),
                    },
                  })
                }
                className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-accent)]"
              />
              <input
                type="time"
                value={ev.time}
                onChange={(e) =>
                  updateForges({
                    tiempo: {
                      ...tiempo,
                      events: tiempo.events.map((x) => (x.id === ev.id ? { ...x, time: e.target.value } : x)),
                    },
                  })
                }
                className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-muted)]"
              />
              <input
                type="text"
                value={ev.channel}
                onChange={(e) =>
                  updateForges({
                    tiempo: {
                      ...tiempo,
                      events: tiempo.events.map((x) => (x.id === ev.id ? { ...x, channel: e.target.value } : x)),
                    },
                  })
                }
                placeholder="Canal"
                className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[#38BDF8] w-32"
              />
              <input
                type="text"
                value={ev.text}
                onChange={(e) =>
                  updateForges({
                    tiempo: {
                      ...tiempo,
                      events: tiempo.events.map((x) => (x.id === ev.id ? { ...x, text: e.target.value } : x)),
                    },
                  })
                }
                className={`text-xs bg-transparent border-b border-transparent focus:border-[var(--ui-accent)] outline-none flex-1 min-w-[180px] ${
                  ev.done ? "line-through text-[var(--ui-muted)]" : "text-[var(--ui-ink)]"
                }`}
              />
              <button
                type="button"
                onClick={() =>
                  updateForges({
                    tiempo: { ...tiempo, events: tiempo.events.filter((x) => x.id !== ev.id) },
                  })
                }
                className="p-1 text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
        {statusMsg && <p className="text-xs text-[var(--ui-muted)]">{statusMsg}</p>}
      </div>
    );
  }

  // =========================================================================
  // 4. MOTORFORGE (Interactive Micro-Webapps: Calculator / Quiz / Checklist)
  // =========================================================================
  if (mode === "motorforge") {
    const motor = forges.motor;
    const updateMotor = (patch: Partial<MotorWebappData>) => {
      updateForges({ motor: { ...motor, ...patch } });
    };
    const previewHtml = buildMotorWebappHtml(motor);

    return (
      <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 bg-[var(--ui-bg)] overflow-y-auto p-6 gap-6">
        <div className="space-y-4">
          <div className="flex items-center gap-3 border-b border-[var(--ui-border)] pb-3">
            <Cpu className="w-5 h-5 text-[#38BDF8]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--ui-ink)]">MotorForge · Constructor Micro-Webapps</h2>
              <p className="text-xs text-[var(--ui-muted)]">
                Calculadoras, cuestionarios, rutinas interactivas y exportables en HTML único
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] uppercase tracking-wider text-[var(--ui-muted)]">
              Plantillas listas de Micro-App
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {MOTOR_CONTENT_PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => updateMotor(pr.data)}
                  className="px-2 py-1.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] text-left truncate cursor-pointer"
                >
                  {pr.label}
                </button>
              ))}
            </div>
            <div className="pt-1.5 space-y-1">
              <span className="text-[10px] uppercase tracking-wider text-[var(--ui-accent)] block">
                Biblioteca Web Autoempleo, Comercios & Videojuegos
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {MOTOR_WEB_LIBRARY.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => updateMotor(tpl.data)}
                    title={tpl.description}
                    className="px-2 py-1.5 rounded bg-[var(--ui-surface)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] text-left truncate cursor-pointer"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAiModal}
              className="h-8 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[10px] font-mono text-[var(--ui-accent)] cursor-pointer shrink-0"
            >
              {AI_PROVIDER_META[aiSettings.provider].badge}
            </button>
            <input
              type="text"
              value={aiPromptText}
              onChange={(e) => setAiPromptText(e.target.value)}
              placeholder="Describe tu web, portfolio o micro-app (ej: portfolio de editor de vídeo y diseño)..."
              className="flex-1 min-w-[160px] h-8 px-2.5 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)]"
            />
            <button
              type="button"
              disabled={aiBusy}
              onClick={() => handleGenerateWithActiveAi("motorforge")}
              className="h-8 px-3 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Sparkles className="w-3 h-3" />
              {aiBusy ? "Creando..." : "Crear Web con IA"}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "portfolio", label: "Portfolio / CV" },
                { id: "landing", label: "Landing Comercial" },
                { id: "guia", label: "Checklist / Guía" },
                { id: "calculadora", label: "Calculadora ROI" },
                { id: "quiz", label: "Quiz / Diagnóstico" },
                { id: "rutina", label: "Rutina Paso a Paso" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => updateMotor({ templateKind: t.id })}
                className={`h-8 px-2.5 rounded border text-xs font-medium cursor-pointer truncate ${
                  (motor.templateKind || "guia") === t.id
                    ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                    : "bg-[var(--ui-surface)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={motor.topic}
                onChange={(e) => updateMotor({ topic: e.target.value })}
                className="h-8 px-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
                placeholder="Título principal de la Web / App"
              />
              <input
                type="text"
                value={motor.audience}
                onChange={(e) => updateMotor({ audience: e.target.value })}
                className="h-8 px-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-accent)]"
                placeholder="Público objetivo"
              />
            </div>

            <input
              type="text"
              value={motor.subtitle || ""}
              onChange={(e) => updateMotor({ subtitle: e.target.value })}
              className="w-full h-8 px-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
              placeholder="Subtítulo o propuesta de valor"
            />

            <div className="grid grid-cols-[1fr_1fr_110px_42px] gap-2">
              <input
                type="text"
                value={motor.ctaLabel}
                onChange={(e) => updateMotor({ ctaLabel: e.target.value })}
                className="h-8 px-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
                placeholder="Texto botón CTA"
              />
              <input
                type="text"
                value={motor.contactInfo || ""}
                onChange={(e) => updateMotor({ contactInfo: e.target.value })}
                className="h-8 px-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
                placeholder="Email / Teléfono / Web"
              />
              <select
                value={motor.theme}
                onChange={(e) => updateMotor({ theme: e.target.value as "dark" | "paper" })}
                className="h-8 px-2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
              >
                <option value="dark">Oscuro</option>
                <option value="paper">Papel</option>
              </select>
              <input
                type="color"
                value={motor.accentColor || "#C8A464"}
                onChange={(e) => updateMotor({ accentColor: e.target.value })}
                title="Color de acento"
                className="w-full h-8 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-[11px] text-[var(--ui-muted)] mb-1">
                Bloques, Servicios o Productos (en Landing/Portfolio usa: Título | Descripción | Precio opcional)
              </label>
              <textarea
                rows={6}
                value={motor.stepsText}
                onChange={(e) => updateMotor({ stepsText: e.target.value })}
                className="w-full p-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                downloadBlob(
                  new Blob([previewHtml], { type: "text/html;charset=utf-8" }),
                  `${slugifyName(motor.topic, "webapp")}.html`
                )
              }
              className="h-9 px-4 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Exportar Web / Micro-App Autónoma (.HTML)
            </button>
          </div>
          {statusMsg && <p className="text-xs text-[var(--ui-muted)]">{statusMsg}</p>}
        </div>

        <div className="border border-[var(--ui-border)] rounded bg-[var(--ui-bg)] overflow-hidden flex flex-col min-h-[460px]">
          <div className="px-3 py-2 bg-[var(--ui-surface)] border-b border-[var(--ui-border)] text-xs text-[var(--ui-muted)] flex justify-between">
            <span>Vista Previa Funcional</span>
            <span className="font-mono text-[var(--ui-accent)]">{motor.templateKind || "guia"}</span>
          </div>
          <iframe
            srcDoc={previewHtml}
            sandbox="allow-scripts"
            className="w-full flex-1 border-none bg-black"
            title="MotorForge Preview"
          />
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. OFICIOFORGE (Presupuestos, Facturas, Mini-CV & Contratos con IVA + IRPF)
  // =========================================================================
  if (mode === "oficioforge") {
    const oficio = forges.oficio;
    const taxRate = oficio.taxRate ?? 21;
    const irpfRate = oficio.irpfRate ?? 0;
    const updateOficio = (patch: Partial<OficioDocData>) => {
      updateForges({ oficio: { ...oficio, ...patch } });
    };

    const subtotal = oficio.items.reduce((acc, i) => acc + i.qty * i.price, 0);
    const taxAmount = subtotal * (taxRate / 100);
    const irpfAmount = subtotal * (irpfRate / 100);
    const total = subtotal + taxAmount - irpfAmount;

    const addItem = () => {
      updateOficio({
        items: [...oficio.items, { desc: "Concepto de producción", qty: 1, price: 450 }],
      });
    };

    const exportDocHtml = () => {
      const html = buildOficioDocumentHtml(oficio);
      downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), `${slugifyName(oficio.title, "documento")}.html`);
    };

    const exportDocCsv = () => {
      const header = "Concepto;Cantidad;Precio Unitario;Importe\n";
      const rows = oficio.items
        .map((it) => `"${it.desc.replace(/"/g, '""')}";${it.qty};${it.price.toFixed(2)};${(it.qty * it.price).toFixed(2)}`)
        .join("\n");
      const footer = `\nSubtotal;;${subtotal.toFixed(2)}\nIVA (${taxRate}%);;${taxAmount.toFixed(2)}\nIRPF (-${irpfRate}%);;-${irpfAmount.toFixed(2)}\nTOTAL;;${total.toFixed(2)}\n`;
      downloadBlob(
        new Blob([header + rows + footer], { type: "text/csv;charset=utf-8" }),
        `${slugifyName(oficio.title, "partidas")}.csv`
      );
    };

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[var(--ui-bg)] overflow-y-auto p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-[var(--ui-accent)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--ui-ink)]">OficioForge · Documentos, Facturas & Autoempleo</h2>
              <p className="text-xs text-[var(--ui-muted)]">Presupuestos con IVA + IRPF, facturas, cartas de servicios y exportación HTML/PDF</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {OFICIO_PRESETS.map((pr) => (
              <button
                key={pr.id}
                type="button"
                onClick={() => updateOficio(pr.data)}
                className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-accent)] cursor-pointer"
              >
                {pr.label}
              </button>
            ))}
            {OFICIO_GAME_LIBRARY.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => updateOficio(doc.build(project))}
                title={doc.description}
                className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-accent)]/50 text-[11px] font-medium text-[var(--ui-ink)] cursor-pointer"
              >
                + {doc.label}
              </button>
            ))}
            <button
              type="button"
              onClick={exportDocCsv}
              className="h-8 px-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> .CSV
            </button>
            <button
              type="button"
              onClick={exportDocHtml}
              className="h-8 px-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Exportar .HTML
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-8 px-3.5 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-xs font-semibold cursor-pointer"
            >
              Imprimir / PDF
            </button>
          </div>
        </div>

        <div className="p-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded max-w-5xl flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAiModal}
            className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] font-mono text-[var(--ui-accent)] cursor-pointer shrink-0"
          >
            {AI_PROVIDER_META[aiSettings.provider].badge}
          </button>
          <input
            type="text"
            value={aiPromptText}
            onChange={(e) => setAiPromptText(e.target.value)}
            placeholder="Describe el presupuesto, factura o propuesta de servicios a redactar..."
            className="flex-1 min-w-[220px] h-8 px-3 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)]"
          />
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => handleGenerateWithActiveAi("oficioforge")}
            className="h-8 px-3 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {aiBusy ? "Redactando..." : "Redactar con IA"}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
          <div className="space-y-3 p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded">
            <div className="grid grid-cols-2 gap-2">
              <select
                value={oficio.docType}
                onChange={(e) => updateOficio({ docType: e.target.value as OficioDocData["docType"] })}
                className="h-8 px-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
              >
                <option value="presupuesto">Presupuesto</option>
                <option value="factura">Factura</option>
                <option value="cv-propuesta">Mini CV + Oferta</option>
                <option value="brief">Brief Creativo</option>
                <option value="entrega">Acta de Entrega</option>
                <option value="recepcion">Nota de Recepción</option>
              </select>
              <input
                type="date"
                value={oficio.date}
                onChange={(e) => updateOficio({ date: e.target.value })}
                className="h-8 px-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-accent)]"
              />
            </div>

            <div className="grid grid-cols-[1fr_140px] gap-2">
              <input
                type="text"
                value={oficio.issuerName || ""}
                onChange={(e) => updateOficio({ issuerName: e.target.value })}
                placeholder="Tu nombre / Estudio emisor"
                className="h-8 px-2.5 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
              />
              <input
                type="text"
                value={oficio.issuerTaxId || ""}
                onChange={(e) => updateOficio({ issuerTaxId: e.target.value })}
                placeholder="NIF / CIF opcional"
                className="h-8 px-2.5 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs font-mono text-[var(--ui-muted)]"
              />
            </div>

            <input
              type="text"
              value={oficio.title}
              onChange={(e) => updateOficio({ title: e.target.value })}
              className="w-full h-8 px-2.5 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
            />
            <input
              type="text"
              value={oficio.client}
              onChange={(e) => updateOficio({ client: e.target.value })}
              className="w-full h-8 px-2.5 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-accent)]"
            />
            <textarea
              rows={3}
              value={oficio.body}
              onChange={(e) => updateOficio({ body: e.target.value })}
              className="w-full p-2.5 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
            />

            <div className="pt-2 border-t border-[var(--ui-border)] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-[var(--ui-muted)]">Partidas ({oficio.items.length})</span>
                <div className="flex items-center gap-2">
                  <label className="text-[11px] text-[var(--ui-muted)] flex items-center gap-1">
                    IVA %
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={taxRate}
                      onChange={(e) => updateOficio({ taxRate: Number(e.target.value) })}
                      className="w-12 h-6 px-1 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
                    />
                  </label>
                  <label className="text-[11px] text-[var(--ui-muted)] flex items-center gap-1">
                    IRPF %
                    <input
                      type="number"
                      min={0}
                      max={45}
                      value={irpfRate}
                      onChange={(e) => updateOficio({ irpfRate: Number(e.target.value) })}
                      className="w-12 h-6 px-1 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-accent)]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={addItem}
                    className="h-6 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] cursor-pointer"
                  >
                    + Partida
                  </button>
                </div>
              </div>

              {oficio.items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_56px_76px_26px] gap-1.5 items-center">
                  <input
                    type="text"
                    value={it.desc}
                    onChange={(e) =>
                      updateOficio({
                        items: oficio.items.map((x, i) => (i === idx ? { ...x, desc: e.target.value } : x)),
                      })
                    }
                    className="h-7 px-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
                  />
                  <input
                    type="number"
                    min={1}
                    value={it.qty}
                    onChange={(e) =>
                      updateOficio({
                        items: oficio.items.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) || 1 } : x)),
                      })
                    }
                    className="h-7 px-1.5 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={it.price}
                    onChange={(e) =>
                      updateOficio({
                        items: oficio.items.map((x, i) => (i === idx ? { ...x, price: Number(e.target.value) || 0 } : x)),
                      })
                    }
                    className="h-7 px-1.5 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => updateOficio({ items: oficio.items.filter((_, i) => i !== idx) })}
                    className="h-7 flex items-center justify-center text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <input
              type="text"
              value={oficio.notes}
              onChange={(e) => updateOficio({ notes: e.target.value })}
              placeholder="Condiciones / Validez"
              className="w-full h-8 px-2.5 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-muted)]"
            />
          </div>

          <div className="p-6 bg-[#FAF8F3] text-[#141413] rounded shadow-lg space-y-4 font-mono text-xs flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex justify-between items-start border-b border-stone-300 pb-3">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-stone-500">{oficio.docType}</div>
                  <div className="text-base font-bold uppercase mt-0.5">{oficio.title}</div>
                  {oficio.issuerName && (
                    <div className="text-[11px] text-stone-600 mt-0.5">
                      Emisor: {oficio.issuerName} {oficio.issuerTaxId ? `(${oficio.issuerTaxId})` : ""}
                    </div>
                  )}
                </div>
                <div className="text-right text-[11px] text-stone-600">{oficio.date}</div>
              </div>
              <div className="text-stone-700">Cliente: <strong>{oficio.client}</strong></div>
              <p className="text-stone-800 leading-relaxed whitespace-pre-line">{oficio.body}</p>
              <div className="pt-3 border-t border-stone-300 space-y-1.5">
                {oficio.items.map((it, i) => (
                  <div key={i} className="flex justify-between">
                    <span>{it.desc} (x{it.qty})</span>
                    <span>{(it.qty * it.price).toFixed(2)} €</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-stone-400 space-y-1">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal:</span>
                <span>{subtotal.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>IVA ({taxRate}%):</span>
                <span>+{taxAmount.toFixed(2)} €</span>
              </div>
              {irpfRate > 0 && (
                <div className="flex justify-between text-rose-700">
                  <span>Retención IRPF ({irpfRate}%):</span>
                  <span>-{irpfAmount.toFixed(2)} €</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm pt-1 border-t border-stone-300">
                <span>TOTAL A COBRAR:</span>
                <span>{total.toFixed(2)} €</span>
              </div>
              {oficio.notes && <div className="pt-2 text-[10px] text-stone-500">{oficio.notes}</div>}
            </div>
          </div>
        </div>
        {statusMsg && <p className="text-xs text-[var(--ui-muted)]">{statusMsg}</p>}
      </div>
    );
  }

  // =========================================================================
  // 6. OJOS QA (Real Pixel Diff + Heatmap + WCAG 2.1 Calculator)
  // =========================================================================
  if (mode === "ojos") {
    const mediaList = Array.from(mediaMap.values()).filter((m) => m.kind === "image");
    const wcagRatio = computeWcagRatio(wcagFg, wcagBg);
    const passAA = wcagRatio >= 4.5;
    const passAAA = wcagRatio >= 7.0;

    const captureGraphicSlideToQa = async (target: "A" | "B", slideIdx: number) => {
      const slide = project.graphic.slides[slideIdx] ?? project.graphic.slides[0];
      if (!slide) {
        setStatusMsg("No hay láminas en Forja Gráfica para capturar.");
        return;
      }
      const off = document.createElement("canvas");
      renderGraphicSlide(off, project, slide, mediaMap);
      const blob = await new Promise<Blob | null>((res) => off.toBlob((b) => res(b), "image/png"));
      if (!blob) return;
      const asset = await onRegisterMedia(
        new File([blob], `qa-slide-${slideIdx + 1}.png`, { type: "image/png" }),
        "image"
      );
      if (target === "A") setQaImageA(asset.url);
      else setQaImageB(asset.url);
      setStatusMsg(`Lámina ${slideIdx + 1} capturada en Imagen ${target}.`);
    };

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[var(--ui-bg)] overflow-y-auto p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
          <div className="flex items-center gap-3">
            <Eye className="w-5 h-5 text-[#38BDF8]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--ui-ink)]">Ojos · Comparador Visual & QA WCAG</h2>
              <p className="text-xs text-[var(--ui-muted)]">
                Diferencia pixel-a-pixel con mapa de calor y validador de contraste accesible
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => captureGraphicSlideToQa("A", 0)}
              className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] cursor-pointer"
            >
              Capturar Lámina 1 → A
            </button>
            <button
              type="button"
              onClick={() => captureGraphicSlideToQa("B", project.graphic.slides.length > 1 ? 1 : 0)}
              className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] cursor-pointer"
            >
              Capturar Lámina {project.graphic.slides.length > 1 ? "2" : "1"} → B
            </button>
            <button
              type="button"
              onClick={() => {
                const prevA = qaImageA;
                setQaImageA(qaImageB);
                setQaImageB(prevA);
              }}
              className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-accent)] cursor-pointer"
            >
              Intercambiar A ⇄ B
            </button>
            {qaMetrics && (
              <div className="flex items-center gap-3 px-3 py-1 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs font-mono">
                <span className="text-[var(--ui-accent)]">Diff: {qaMetrics.diffPct}%</span>
                <span className="text-[#38BDF8]">MAE: {qaMetrics.mae}%</span>
                <button
                  type="button"
                  onClick={() => setQaShowDiff((v) => !v)}
                  className={`px-2 py-0.5 rounded border cursor-pointer ${
                    qaShowDiff ? "bg-rose-600 border-rose-500 text-white" : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-ink)]"
                  }`}
                >
                  {qaShowDiff ? "Ocultar Heatmap" : "Ver Mapa Diff"}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-6 max-w-5xl">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-1.5">
                <select
                  value={qaImageA}
                  onChange={(e) => setQaImageA(e.target.value)}
                  className="flex-1 min-w-0 h-8 px-2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
                >
                  <option value="">Seleccionar Imagen A ({mediaList.length})...</option>
                  {mediaList.map((m) => (
                    <option key={m.id} value={m.url}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <input
                  ref={qaFileARef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const asset = await onRegisterMedia(f, "image");
                      setQaImageA(asset.url);
                    }
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => qaFileARef.current?.click()}
                  title="Subir imagen local para Imagen A"
                  className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> A
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  value={qaImageB}
                  onChange={(e) => setQaImageB(e.target.value)}
                  className="flex-1 min-w-0 h-8 px-2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
                >
                  <option value="">Seleccionar Imagen B ({mediaList.length})...</option>
                  {mediaList.map((m) => (
                    <option key={m.id} value={m.url}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <input
                  ref={qaFileBRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const asset = await onRegisterMedia(f, "image");
                      setQaImageB(asset.url);
                    }
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => qaFileBRef.current?.click()}
                  title="Subir imagen local para Imagen B"
                  className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> B
                </button>
              </div>
            </div>

            <div className="relative w-full h-[380px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded overflow-hidden flex items-center justify-center">
              {qaShowDiff && qaDiffUrl ? (
                <img src={qaDiffUrl} alt="Mapa Diff" className="w-full h-full object-contain" />
              ) : (
                <>
                  {qaImageA && <img src={qaImageA} alt="A" className="absolute inset-0 w-full h-full object-contain" />}
                  {qaImageB && (
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{ clipPath: `polygon(${qaSliderX}% 0, 100% 0, 100% 100%, ${qaSliderX}% 100%)` }}
                    >
                      <img src={qaImageB} alt="B" className="absolute inset-0 w-full h-full object-contain" />
                    </div>
                  )}
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={qaSliderX}
                    onChange={(e) => setQaSliderX(Number(e.target.value))}
                    className="absolute bottom-4 left-6 right-6 accent-[#4C7CF3]"
                  />
                </>
              )}
              {!qaImageA && !qaImageB && (
                <span className="text-xs text-[var(--ui-muted)]">Carga o genera imágenes en Gráfico / Webtoon para compararlas</span>
              )}
            </div>
          </div>

          <div className="p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded space-y-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
              Calculadora Contraste WCAG 2.1
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-[11px] text-[var(--ui-muted)] space-y-1">
                <span>Texto / Frente</span>
                <input
                  type="color"
                  value={wcagFg}
                  onChange={(e) => setWcagFg(e.target.value)}
                  className="w-full h-8 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                />
              </label>
              <label className="text-[11px] text-[var(--ui-muted)] space-y-1">
                <span>Fondo</span>
                <input
                  type="color"
                  value={wcagBg}
                  onChange={(e) => setWcagBg(e.target.value)}
                  className="w-full h-8 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                />
              </label>
            </div>
            <div
              className="p-4 rounded border border-[var(--ui-border)] text-center font-semibold text-sm"
              style={{ color: wcagFg, backgroundColor: wcagBg }}
            >
              Muestra Tipográfica · {wcagRatio.toFixed(2)}:1
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <div className={`p-2 rounded border text-center ${passAA ? "border-emerald-700/60 bg-emerald-950/30 text-emerald-300" : "border-red-800/60 bg-red-950/30 text-red-300"}`}>
                AA (4.5:1): {passAA ? "APROBADO" : "FALLA"}
              </div>
              <div className={`p-2 rounded border text-center ${passAAA ? "border-emerald-700/60 bg-emerald-950/30 text-emerald-300" : "border-amber-800/60 bg-amber-950/30 text-amber-300"}`}>
                AAA (7.0:1): {passAAA ? "APROBADO" : "PARCIAL"}
              </div>
            </div>
            <div className="space-y-1.5 pt-2 border-t border-[var(--ui-border)]">
              <span className="text-[10px] text-[var(--ui-muted)] uppercase tracking-wider">
                Paletas WCAG Rápidas
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { label: "Obsidiana", fg: "#F2F3F5", bg: "#090A0D" },
                  { label: "Papel", fg: "#141413", bg: "#F4F1EA" },
                  { label: "Oro Cine", fg: "#E8C568", bg: "#111318" },
                ].map((wp) => (
                  <button
                    key={wp.label}
                    type="button"
                    onClick={() => {
                      setWcagFg(wp.fg);
                      setWcagBg(wp.bg);
                    }}
                    className="h-7 px-1.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[10px] text-[var(--ui-ink)] cursor-pointer"
                  >
                    {wp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. GITFORGE (Snapshots, Structural Diff Viewer, Restore & Export JSON)
  // =========================================================================
  if (mode === "gitforge") {
    const snapshots = forges.gitSnapshots;
    const selectedSnap = snapshots.find((s) => s.id === selectedSnapId) ?? snapshots[0];

    let diffStats: { label: string; snap: number; curr: number }[] = [];
    if (selectedSnap) {
      try {
        const parsed = JSON.parse(selectedSnap.projectJson) as PubliForgeProject;
        diffStats = [
          { label: "Diapositivas Gráfico/Vídeo", snap: parsed.graphic?.slides?.length ?? 0, curr: project.graphic.slides.length },
          { label: "Viñetas Webtoon", snap: parsed.webtoon?.panels?.length ?? 0, curr: project.webtoon.panels.length },
          { label: "Objetos 3D", snap: parsed.scene3d?.customObjects?.length ?? 0, curr: project.scene3d?.customObjects?.length ?? 0 },
          { label: "Niveles Pixel 2D", snap: parsed.pixel2d?.levels?.length ?? 1, curr: project.pixel2d?.levels?.length ?? 1 },
          { label: "Escenas NarraForge", snap: parsed.forges?.narraforge?.scenes?.length ?? 0, curr: project.forges?.narraforge?.scenes?.length ?? 0 },
          { label: "Skits CalicoForge", snap: parsed.forges?.calicoforge?.skits?.length ?? 0, curr: project.forges?.calicoforge?.skits?.length ?? 0 },
        ];
      } catch {
        diffStats = [];
      }
    }

    const createSnapshot = () => {
      const next: GitSnapshotItem = {
        id: uid("git"),
        message: snapMessage.trim() || `Snapshot (${new Date().toLocaleTimeString()})`,
        createdAt: new Date().toLocaleString(),
        summary: `${project.graphic.slides.length} slides · ${project.webtoon.panels.length} viñetas · ${forges.narraforge.scenes.length} cap.`,
        projectJson: JSON.stringify(project),
      };
      updateForges({ gitSnapshots: [next, ...snapshots] });
      setSelectedSnapId(next.id);
      setSnapMessage("");
      setStatusMsg("Snapshot guardado en el historial local.");
    };

    const deleteSnapshot = (id: string) => {
      updateForges({ gitSnapshots: snapshots.filter((s) => s.id !== id) });
      setStatusMsg("Snapshot eliminado.");
    };

    return (
      <div className="flex-1 min-h-0 flex flex-col bg-[var(--ui-bg)] overflow-y-auto p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
          <div className="flex items-center gap-3">
            <GitBranch className="w-5 h-5 text-[var(--ui-accent)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--ui-ink)]">GitForge · Control de Versiones & Diff</h2>
              <p className="text-xs text-[var(--ui-muted)]">
                Snapshots completos, comparativa estructural contra el estado actual y restauración en 1 clic
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={snapMessage}
              onChange={(e) => setSnapMessage(e.target.value)}
              placeholder="Etiqueta del snapshot (ej: v2 Final)"
              className="h-8 px-2.5 w-48 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] placeholder:text-[var(--ui-muted)]"
            />
            <input
              ref={gitImportRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) {
                  try {
                    const txt = await f.text();
                    const parsed = JSON.parse(txt);
                    onUpdateProject(() => parsed, true);
                    setStatusMsg(`Proyecto restaurado desde ${f.name}.`);
                  } catch {
                    setStatusMsg("Archivo JSON inválido.");
                  }
                }
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => gitImportRef.current?.click()}
              className="h-8 px-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Importar .JSON
            </button>
            <button
              type="button"
              onClick={() => onNavigateStudio("graphic")}
              className="h-8 px-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] cursor-pointer"
            >
              Volver a Gráfico
            </button>
            <button
              type="button"
              onClick={createSnapshot}
              className="h-8 px-3.5 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Crear Snapshot
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
          <div className="space-y-2.5">
            {snapshots.length === 0 && (
              <div className="p-6 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-muted)]">
                Aún no hay snapshots guardados. Crea el primer punto de restauración antes de experimentar.
              </div>
            )}
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                onClick={() => setSelectedSnapId(snap.id)}
                className={`p-3.5 rounded border flex items-center justify-between gap-3 cursor-pointer ${
                  selectedSnap?.id === snap.id
                    ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)]"
                    : "bg-[var(--ui-surface)] border-[var(--ui-border)]"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--ui-ink)] truncate">{snap.message}</div>
                  <div className="text-xs text-[var(--ui-muted)] truncate">
                    {snap.createdAt} · {snap.summary}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadBlob(
                        new Blob([snap.projectJson], { type: "application/json" }),
                        `${slugifyName(snap.message, "snapshot")}.json`
                      );
                    }}
                    className="h-7 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-muted)] hover:text-white cursor-pointer"
                    title="Descargar JSON"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      try {
                        const parsed = JSON.parse(snap.projectJson);
                        onUpdateProject(() => parsed, true);
                        setStatusMsg("Snapshot restaurado correctamente.");
                      } catch {
                        setStatusMsg("Error restaurando snapshot.");
                      }
                    }}
                    className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] hover:bg-[var(--ui-border)] flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Restaurar
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSnapshot(snap.id);
                    }}
                    title="Eliminar snapshot"
                    className="h-7 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
              <Layers className="w-4 h-4 text-[var(--ui-accent)]" /> Comparativa Estructural (Snapshot vs Actual)
            </div>
            {diffStats.length > 0 ? (
              <div className="space-y-2">
                {diffStats.map((d) => {
                  const delta = d.curr - d.snap;
                  return (
                    <div key={d.label} className="flex items-center justify-between text-xs p-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded">
                      <span className="text-[var(--ui-ink)]">{d.label}</span>
                      <span className="font-mono">
                        <span className="text-[var(--ui-muted)]">{d.snap}</span>
                        {" → "}
                        <span className="text-[var(--ui-ink)] font-semibold">{d.curr}</span>
                        {delta !== 0 && (
                          <span className={`ml-2 ${delta > 0 ? "text-emerald-400" : "text-rose-400"}`}>
                            ({delta > 0 ? `+${delta}` : delta})
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[var(--ui-muted)]">
                Selecciona o crea un snapshot para comparar métricas del proyecto y verificar cambios antes de exportar.
              </p>
            )}
          </div>
        </div>
        {statusMsg && <p className="text-xs text-[var(--ui-muted)]">{statusMsg}</p>}
      </div>
    );
  }

  return null;
}

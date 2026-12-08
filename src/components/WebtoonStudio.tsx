import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Copy,
  Download,
  Film,
  Globe,
  ImagePlus,
  MessageSquarePlus,
  PanelTop,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UserPlus,
  Video,
  Volume2,
  X,
} from "lucide-react";
import { OpenverseModal } from "./OpenverseModal";
import { AI_PROVIDER_META, runForgeAi } from "../engine/aiRouter";
import { renderWebtoonPanel } from "../engine/canvasRenderer";
import { downloadBlob, exportWebtoonReaderHtml, slugifyName } from "../engine/exporters";
import { gameAudio, type GameSfxName } from "../engine/gameAudio";
import {
  COMIC_LAYOUT_META,
  WEBTOON_STYLE_CATALOG,
  applyWebtoonStylePreset,
} from "../data/catalogs";
import {
  COMIC_ACTOR_LIBRARY,
  COMIC_BUBBLE_LIBRARY,
} from "../data/forgeLibraries";
import { defaultGrade, uid } from "../data/presets";
import type {
  AiStudioSettings,
  BubbleTail,
  BubbleTheme,
  BubbleType,
  ComicPanelLayout,
  ComicSceneMood,
  ComicScreentone,
  ComicSpeedLines,
  MediaAsset,
  PanelFrameStyle,
  PubliForgeProject,
  WebtoonActor,
  WebtoonActorAnim,
  WebtoonActorArchetype,
  WebtoonActorExpression,
  WebtoonActorPose,
  WebtoonBubble,
  WebtoonFilterId,
  WebtoonPanel,
} from "../types/studio";

interface WebtoonStudioProps {
  project: PubliForgeProject;
  aiSettings: AiStudioSettings;
  onOpenAiModal: () => void;
  mediaMap: Map<string, MediaAsset>;
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  onRegisterMedia: (file: File, kind: "image") => Promise<MediaAsset>;
}

const ACTOR_ARCHETYPES: { id: WebtoonActorArchetype; label: string }[] = [
  { id: "hero-visor", label: "Héroe Visor" },
  { id: "operative", label: "Operativo" },
  { id: "detective", label: "Detective" },
  { id: "cyborg", label: "Cyborg" },
  { id: "executive", label: "Ejecutivo" },
  { id: "silhouette", label: "Silueta Noir" },
];

const ACTOR_POSES: { id: WebtoonActorPose; label: string }[] = [
  { id: "idle", label: "Reposado" },
  { id: "action", label: "Acción" },
  { id: "point", label: "Señalando" },
  { id: "crossed", label: "Brazos cruzados" },
  { id: "fall", label: "Caída / Impacto" },
  { id: "sit", label: "Sentado" },
];

const ACTOR_EXPRESSIONS: { id: WebtoonActorExpression; label: string }[] = [
  { id: "neutral", label: "Neutra" },
  { id: "angry", label: "Tensa / Ira" },
  { id: "shocked", label: "Asombro" },
  { id: "smirk", label: "Irónica" },
  { id: "visor-glow", label: "Visor Activo" },
];

const ACTOR_ANIMS: { id: WebtoonActorAnim; label: string }[] = [
  { id: "none", label: "Sin movimiento" },
  { id: "bob", label: "Respiración / Flote" },
  { id: "slide-left", label: "Entra Izq → Centro" },
  { id: "slide-right", label: "Entra Der → Centro" },
  { id: "shake", label: "Vibración / Impacto" },
  { id: "zoom", label: "Acercamiento" },
];

const PANEL_SFX_OPTIONS: { id: string; label: string }[] = [
  { id: "", label: "Sin efecto SFX" },
  { id: "boom", label: "Explosión / Impacto" },
  { id: "laser", label: "Pulso / Visor" },
  { id: "hit", label: "Golpe seco" },
  { id: "dash", label: "Barrido rápido" },
  { id: "coin", label: "Destello / Señal" },
  { id: "jump", label: "Salto" },
  { id: "win", label: "Fanfarria escena" },
];

function StripPanelCanvas({
  episode,
  panel,
  mediaMap,
}: {
  episode: PubliForgeProject["webtoon"];
  panel: WebtoonPanel;
  mediaMap: Map<string, MediaAsset>;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    renderWebtoonPanel(ref.current, episode, panel, mediaMap, null);
  }, [episode, panel, mediaMap]);

  return <canvas ref={ref} className="w-full h-auto block" />;
}

export function WebtoonStudio({
  project,
  aiSettings,
  onOpenAiModal,
  mediaMap,
  onUpdateProject,
  onRegisterMedia,
}: WebtoonStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedPanelIdx, setSelectedPanelIdx] = useState(0);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);
  const [selectedBubbleId, setSelectedBubbleId] = useState<string | null>(null);
  const [selectedActorId, setSelectedActorId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"editor" | "strip" | "animated">("editor");
  const [dragTarget, setDragTarget] = useState<{
    kind: "bubble" | "actor";
    id: string;
  } | null>(null);
  const [openverseOpen, setOpenverseOpen] = useState(false);

  // Multi-IA Webtoon Generator State
  const [aiTopic, setAiTopic] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState("");

  // Animated Webtoon Player State
  const [animPlaying, setAnimPlaying] = useState(true);
  const [animPanelIdx, setAnimPanelIdx] = useState(0);
  const [animProgress, setAnimProgress] = useState(0);
  const [recordingWebm, setRecordingWebm] = useState(false);

  const episode = project.webtoon;
  const panels = episode.panels;
  const safePanelIdx = Math.max(0, Math.min(selectedPanelIdx, panels.length - 1));
  const panel = panels[safePanelIdx];

  const layoutMeta =
    COMIC_LAYOUT_META.find((l) => l.id === (panel?.panelLayout || "single")) ??
    COMIC_LAYOUT_META[0];
  const slotCount = layoutMeta.frames;
  const safeSlotIdx = Math.max(0, Math.min(selectedSlotIdx, slotCount - 1));

  const actors = panel?.actors ?? [];
  const activeActor =
    actors.find((a) => a.id === selectedActorId) ?? actors[0] ?? null;
  const activeBubble =
    panel?.bubbles.find((b) => b.id === selectedBubbleId) ??
    panel?.bubbles[0] ??
    null;

  // Render static editor canvas
  useEffect(() => {
    if (viewMode !== "editor" || !canvasRef.current || !panel) return;
    renderWebtoonPanel(
      canvasRef.current,
      episode,
      panel,
      mediaMap,
      dragTarget?.kind === "actor" ? null : activeBubble?.id ?? null,
      {
        timeSec: 0,
        animProgress: 1,
        selectedActorId: activeActor?.id ?? null,
      }
    );
  }, [
    viewMode,
    episode,
    panel,
    mediaMap,
    activeBubble?.id,
    activeActor?.id,
    dragTarget?.kind,
  ]);

  // Animated Player Loop (Reproducir Animado)
  useEffect(() => {
    if (viewMode !== "animated" || panels.length === 0) return;
    let raf = 0;
    let idx = animPanelIdx % panels.length;
    let elapsedInPanel = 0;
    let totalTime = 0;
    let last = performance.now();
    let sfxPlayedForIdx = -1;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const curPanel = panels[idx] ?? panels[0];
      const dur = Math.max(1.2, curPanel.durationSec || 3.2);

      if (animPlaying) {
        if (sfxPlayedForIdx !== idx) {
          sfxPlayedForIdx = idx;
          if (curPanel.sfxName) {
            gameAudio.playSfx(curPanel.sfxName as GameSfxName);
          }
        }
        elapsedInPanel += dt;
        totalTime += dt;
        if (elapsedInPanel >= dur) {
          elapsedInPanel = 0;
          idx = (idx + 1) % panels.length;
          setAnimPanelIdx(idx);
        }
      }

      const prog = Math.min(1, elapsedInPanel / dur);
      setAnimProgress(prog);
      if (animCanvasRef.current && curPanel) {
        renderWebtoonPanel(
          animCanvasRef.current,
          episode,
          curPanel,
          mediaMap,
          null,
          { timeSec: totalTime, animProgress: animPlaying ? prog : 1 }
        );
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [viewMode, animPlaying, animPanelIdx, episode, panels, mediaMap]);

  const patchEpisode = (
    patch: Partial<PubliForgeProject["webtoon"]>,
    recordHistory = false
  ) => {
    onUpdateProject(
      (prev) => ({
        ...prev,
        webtoon: { ...prev.webtoon, ...patch },
      }),
      recordHistory
    );
  };

  const handleAiGenerateWebtoon = async (appendMode: boolean) => {
    setAiBusy(true);
    setAiStatus(`Creando viñetas con ${AI_PROVIDER_META[aiSettings.provider].badge}...`);
    try {
      const promptBrief: Record<string, unknown> = {
        ...project.brief,
        episodeTitle: episode.title,
        comicIdea: aiTopic.trim() || project.brief.product || episode.title,
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await runForgeAi<Record<string, any>>({
        targetMode: "webtoon",
        brief: promptBrief,
        count: 6,
        aiSettings,
        extraPrompt: aiTopic.trim(),
      });

      const rawPanels = Array.isArray(data.panels) ? data.panels : [];
      if (rawPanels.length === 0) {
        throw new Error("La IA no devolvió viñetas válidas.");
      }

      const validLayouts: ComicPanelLayout[] = [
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
      const validSpeed: ComicSpeedLines[] = ["none", "radial", "horizontal"];
      const validMoods: ComicSceneMood[] = [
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
      const validArchetypes: WebtoonActorArchetype[] = [
        "hero-visor",
        "operative",
        "detective",
        "cyborg",
        "executive",
        "silhouette",
      ];
      const validPoses: WebtoonActorPose[] = ["idle", "action", "point", "crossed", "fall", "sit"];
      const validExpr: WebtoonActorExpression[] = [
        "neutral",
        "angry",
        "shocked",
        "smirk",
        "visor-glow",
      ];
      const validAnim: WebtoonActorAnim[] = [
        "none",
        "bob",
        "slide-left",
        "slide-right",
        "shake",
        "zoom",
      ];

      const defaultBubbleTheme: "light" | "dark" =
        episode.filter === "linea-clara" || episode.filter === "manga-ink" ? "light" : "dark";

      const builtPanels: WebtoonPanel[] = rawPanels.map((rp: Record<string, any>, idx: number) => {
        const bType = validBubbles.includes(rp.bubbleType) ? rp.bubbleType : "dialogue";
        const bubbles: WebtoonBubble[] = [];
        if (rp.narration) {
          bubbles.push({
            id: uid("b"),
            type: "narration",
            text: String(rp.narration),
            x: 8,
            y: 7,
            widthRatio: 82,
            tail: "none",
            theme: defaultBubbleTheme,
            fontSize: 12,
          });
        }
        if (rp.dialogue || rp.speaker) {
          bubbles.push({
            id: uid("b"),
            type: bType,
            speaker: rp.speaker ? String(rp.speaker) : undefined,
            text: String(rp.dialogue || rp.title || "Acción en escena"),
            x: 16,
            y: 24,
            widthRatio: 68,
            tail: "bottom-left",
            theme: defaultBubbleTheme,
            fontSize: 13,
          });
        }
        if (rp.sfx) {
          bubbles.push({
            id: uid("b"),
            type: "sfx",
            text: String(rp.sfx),
            x: 68,
            y: 66,
            widthRatio: 26,
            tail: "none",
            theme: "comic-yellow",
            fontSize: 18,
          });
        }
        const rawActors = Array.isArray(rp.actors) ? rp.actors : [];
        const actorsList: WebtoonActor[] = rawActors.slice(0, 4).map((a: Record<string, any>, ai: number) => ({
          id: uid("act"),
          name: String(a.name || `Actor ${ai + 1}`),
          archetype: validArchetypes.includes(a.archetype) ? a.archetype : "hero-visor",
          pose: validPoses.includes(a.pose) ? a.pose : "action",
          expression: validExpr.includes(a.expression) ? a.expression : "neutral",
          primaryColor: String(a.primaryColor || "#4C7CF3"),
          accentColor: String(a.accentColor || "#EAB308"),
          skinColor: String(a.skinColor || "#F1C7A3"),
          x: Math.max(0.15, Math.min(0.85, Number(a.x) || (ai === 0 ? 0.35 : 0.68))),
          y: Math.max(0.45, Math.min(0.92, Number(a.y) || 0.74)),
          scale: 1,
          flipX: ai % 2 === 1,
          anim: validAnim.includes(a.anim) ? a.anim : "bob",
        }));

        return {
          id: uid("p"),
          title: String(rp.title || `Viñeta ${idx + 1}`),
          heightRatio: 1,
          frameStyle: "editorial-frame",
          panelLayout: validLayouts.includes(rp.panelLayout) ? rp.panelLayout : "single",
          screentone: validTones.includes(rp.screentone) ? rp.screentone : "none",
          speedLines: validSpeed.includes(rp.speedLines) ? rp.speedLines : "none",
          comicMood: validMoods.includes(rp.comicMood) ? rp.comicMood : "urban",
          cameraMotion:
            rp.cameraMotion === "zoom-in" ||
            rp.cameraMotion === "pan-left" ||
            rp.cameraMotion === "pan-right"
              ? rp.cameraMotion
              : "static",
          sfxName: String(rp.sfxName || ""),
          grade: defaultGrade(),
          bubbles,
          actors: actorsList,
          captionNote: String(rp.narration || ""),
          durationSec: 3.5,
        };
      });

      const preset =
        typeof data.stylePresetId === "string"
          ? WEBTOON_STYLE_CATALOG.find((s) => s.id === data.stylePresetId)
          : undefined;

      onUpdateProject(
        (prev) => {
          const baseEp = preset
            ? applyWebtoonStylePreset(prev.webtoon, preset.id, false)
            : prev.webtoon;
          return {
            ...prev,
            webtoon: {
              ...baseEp,
              title: !appendMode && data.episodeTitle ? String(data.episodeTitle) : baseEp.title,
              panels: appendMode ? [...baseEp.panels, ...builtPanels] : builtPanels,
            },
          };
        },
        true
      );
      if (!appendMode) setSelectedPanelIdx(0);
      setAiStatus(
        `${appendMode ? `+${builtPanels.length} viñetas añadidas` : `Episodio creado (${builtPanels.length} viñetas)`} con ${AI_PROVIDER_META[aiSettings.provider].badge}.`
      );
    } catch (err: unknown) {
      setAiStatus(err instanceof Error ? err.message : "Error ejecutando Multi-IA.");
    } finally {
      setAiBusy(false);
    }
  };

  const patchPanel = (patch: Partial<WebtoonPanel>, recordHistory = false) => {
    onUpdateProject(
      (prev) => ({
        ...prev,
        webtoon: {
          ...prev.webtoon,
          panels: prev.webtoon.panels.map((p, idx) =>
            idx === safePanelIdx ? { ...p, ...patch } : p
          ),
        },
      }),
      recordHistory
    );
  };

  const assignMediaToActiveSlot = (mediaId: string | undefined) => {
    if (slotCount <= 1) {
      patchPanel({ mediaId }, true);
      return;
    }
    const nextSubs = [...(panel.subMediaIds ?? [])];
    while (nextSubs.length < slotCount) nextSubs.push(undefined);
    nextSubs[safeSlotIdx] = mediaId;
    patchPanel({ subMediaIds: nextSubs }, true);
  };

  const activeSlotMediaId =
    slotCount <= 1
      ? panel?.mediaId
      : panel?.subMediaIds?.[safeSlotIdx] || panel?.mediaId;

  const patchBubble = (
    bubbleId: string,
    patch: Partial<WebtoonBubble>,
    recordHistory = false
  ) => {
    patchPanel(
      {
        bubbles: panel.bubbles.map((b) =>
          b.id === bubbleId ? { ...b, ...patch } : b
        ),
      },
      recordHistory
    );
  };

  const patchActor = (
    actorId: string,
    patch: Partial<WebtoonActor>,
    recordHistory = false
  ) => {
    patchPanel(
      {
        actors: (panel.actors ?? []).map((a) =>
          a.id === actorId ? { ...a, ...patch } : a
        ),
      },
      recordHistory
    );
  };

  const addActor = () => {
    const nextActor: WebtoonActor = {
      id: uid("wa"),
      name: `Personaje ${actors.length + 1}`,
      archetype: actors.length % 2 === 0 ? "hero-visor" : "operative",
      pose: actors.length % 2 === 0 ? "action" : "point",
      expression: actors.length % 2 === 0 ? "visor-glow" : "smirk",
      primaryColor: actors.length % 2 === 0 ? "#182130" : "#262B38",
      accentColor: actors.length % 2 === 0 ? "#38BDF8" : "#C8A464",
      skinColor: "#E5C1A1",
      x: actors.length === 0 ? 0.34 : 0.68,
      y: 0.72,
      scale: 0.96,
      flipX: actors.length % 2 === 1,
      anim: "bob",
    };
    patchPanel({ actors: [...actors, nextActor] }, true);
    setSelectedActorId(nextActor.id);
  };

  const removeActor = (id: string) => {
    patchPanel({ actors: actors.filter((a) => a.id !== id) }, true);
    setSelectedActorId(null);
  };

  const duplicateActor = (actor: WebtoonActor) => {
    const clone: WebtoonActor = {
      ...actor,
      id: uid("wa"),
      name: `${actor.name} (copia)`,
      x: Math.min(0.9, actor.x + 0.08),
    };
    patchPanel({ actors: [...actors, clone] }, true);
    setSelectedActorId(clone.id);
  };

  const handleRecordAnimatedWebtoonWebM = async () => {
    const canvas = animCanvasRef.current;
    if (!canvas || panels.length === 0 || recordingWebm) return;
    setRecordingWebm(true);
    setAnimPlaying(false);
    let recAudioCtx: AudioContext | null = null;
    try {
      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm";

      const videoStream = canvas.captureStream(24);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      let destNode: MediaStreamAudioDestinationNode | null = null;
      if (AudioCtx) {
        recAudioCtx = new AudioCtx();
        destNode = recAudioCtx.createMediaStreamDestination();
        const masterComp = recAudioCtx.createDynamicsCompressor();
        masterComp.connect(destNode);
        destNode.stream.getAudioTracks().forEach((t) => tracks.push(t));
      }

      const synthSfxIntoStream = (sfx: string | undefined) => {
        if (!recAudioCtx || !destNode || !sfx) return;
        const now = recAudioCtx.currentTime;
        const osc = recAudioCtx.createOscillator();
        const gain = recAudioCtx.createGain();
        if (sfx === "boom") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(140, now);
          osc.frequency.exponentialRampToValueAtTime(34, now + 0.36);
          gain.gain.setValueAtTime(0.45, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          osc.connect(gain).connect(destNode);
          osc.start(now);
          osc.stop(now + 0.4);
        } else if (sfx === "laser") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(980, now);
          osc.frequency.exponentialRampToValueAtTime(220, now + 0.18);
          gain.gain.setValueAtTime(0.24, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.connect(gain).connect(destNode);
          osc.start(now);
          osc.stop(now + 0.21);
        } else {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(sfx === "coin" || sfx === "win" ? 560 : 280, now);
          osc.frequency.exponentialRampToValueAtTime(sfx === "coin" || sfx === "win" ? 960 : 120, now + 0.16);
          gain.gain.setValueAtTime(0.26, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
          osc.connect(gain).connect(destNode);
          osc.start(now);
          osc.stop(now + 0.19);
        }
      };

      const mixedStream = new MediaStream(tracks);
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(mixedStream, { mimeType: mime, videoBitsPerSecond: 5_500_000 });
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: "video/webm" }));
      });
      recorder.start(250);

      let totalSec = 0;
      for (let i = 0; i < panels.length; i++) {
        const cur = panels[i];
        setAnimPanelIdx(i);
        synthSfxIntoStream(cur.sfxName);
        const dur = Math.max(1.2, cur.durationSec || 3.2);
        const totalFrames = Math.max(12, Math.round(dur * 24));
        for (let f = 0; f < totalFrames; f++) {
          const prog = f / Math.max(1, totalFrames - 1);
          setAnimProgress(prog);
          renderWebtoonPanel(canvas, episode, cur, mediaMap, null, {
            timeSec: totalSec + (f / 24),
            animProgress: prog,
          });
          await new Promise((r) => setTimeout(r, 1000 / 24));
        }
        totalSec += dur;
      }

      recorder.stop();
      const blob = await donePromise;
      downloadBlob(blob, `${slugifyName(episode.title, "comic")}-animado.webm`);
    } finally {
      recAudioCtx?.close().catch(() => {});
      setRecordingWebm(false);
    }
  };

  const handleApplyStylePreset = (presetId: string, replacePanels: boolean) => {
    onUpdateProject(
      (prev) => ({
        ...prev,
        webtoon: applyWebtoonStylePreset(prev.webtoon, presetId, replacePanels),
      }),
      true
    );
    if (replacePanels) {
      setSelectedPanelIdx(0);
      setSelectedBubbleId(null);
      setSelectedActorId(null);
      setSelectedSlotIdx(0);
    }
  };

  const addPanel = () => {
    const stylePreset = WEBTOON_STYLE_CATALOG.find(
      (s) => s.id === episode.stylePresetId
    );
    const next: WebtoonPanel = {
      id: uid("wp"),
      title: `Viñeta ${String(panels.length + 1).padStart(2, "0")}`,
      heightRatio: 1.1,
      frameStyle: "editorial-frame",
      panelLayout: stylePreset?.defaultLayout ?? "single",
      screentone: stylePreset?.defaultScreentone ?? "none",
      speedLines: "none",
      comicMood: stylePreset?.defaultMood ?? "urban",
      grade: defaultGrade(),
      durationSec: 3.2,
      cameraMotion: "zoom-in",
      actors: [
        {
          id: uid("wa"),
          name: "Protagonista",
          archetype: "hero-visor",
          pose: "action",
          expression: "visor-glow",
          primaryColor: "#162032",
          accentColor: "#38BDF8",
          skinColor: "#E5C1A1",
          x: 0.42,
          y: 0.72,
          scale: 0.96,
          anim: "bob",
        },
      ],
      bubbles: [
        {
          id: uid("wb"),
          type: stylePreset?.id === "calico-electronico" ? "electronic" : "dialogue",
          text: "Nuevo diálogo o línea narrativa.",
          x: 0.54,
          y: 0.24,
          widthRatio: 0.65,
          tail: "bottom-left",
          theme:
            stylePreset?.id === "calico-electronico" ? "cyber-cyan" : "light",
          fontSize: 22,
        },
      ],
    };
    onUpdateProject(
      (prev) => ({
        ...prev,
        webtoon: {
          ...prev.webtoon,
          panels: [
            ...prev.webtoon.panels.slice(0, safePanelIdx + 1),
            next,
            ...prev.webtoon.panels.slice(safePanelIdx + 1),
          ],
        },
      }),
      true
    );
    setSelectedPanelIdx(safePanelIdx + 1);
    setSelectedBubbleId(next.bubbles[0].id);
    setSelectedActorId(next.actors?.[0]?.id ?? null);
  };

  const addBatchPanels = (count: number) => {
    const stylePreset = WEBTOON_STYLE_CATALOG.find(
      (s) => s.id === episode.stylePresetId
    );
    const startNum = panels.length + 1;
    const moods: ComicSceneMood[] = ["urban", "cyber", "duel", "cosmos", "interior", "fantasy", "horror", "comedy"];
    const created: WebtoonPanel[] = Array.from({ length: count }, (_, i) => ({
      id: uid("wp"),
      title: `Viñeta ${String(startNum + i).padStart(2, "0")}`,
      heightRatio: 1.05,
      frameStyle: "editorial-frame",
      panelLayout: stylePreset?.defaultLayout ?? "single",
      screentone: stylePreset?.defaultScreentone ?? "none",
      speedLines: i % 2 === 1 ? "horizontal" : "none",
      comicMood: moods[i % moods.length],
      grade: defaultGrade(),
      durationSec: 3.2,
      cameraMotion: i % 2 === 0 ? "zoom-in" : "pan-right",
      actors: panel?.actors?.length
        ? panel.actors.map((a) => ({ ...a, id: uid("wa") }))
        : [],
      bubbles: [
        {
          id: uid("wb"),
          type: stylePreset?.id === "calico-electronico" ? "electronic" : "dialogue",
          text: `Escena ${startNum + i} del episodio.`,
          x: 0.52,
          y: 0.22,
          widthRatio: 0.65,
          tail: "bottom-left",
          theme: stylePreset?.id === "calico-electronico" ? "cyber-cyan" : "light",
          fontSize: 22,
        },
      ],
    }));
    onUpdateProject(
      (prev) => ({
        ...prev,
        webtoon: {
          ...prev.webtoon,
          panels: [...prev.webtoon.panels, ...created],
        },
      }),
      true
    );
    setSelectedPanelIdx(panels.length);
  };

  const duplicatePanel = () => {
    const clone: WebtoonPanel = {
      ...JSON.parse(JSON.stringify(panel)),
      id: uid("wp"),
      title: `${panel.title} (copia)`,
    };
    onUpdateProject(
      (prev) => ({
        ...prev,
        webtoon: {
          ...prev.webtoon,
          panels: [
            ...prev.webtoon.panels.slice(0, safePanelIdx + 1),
            clone,
            ...prev.webtoon.panels.slice(safePanelIdx + 1),
          ],
        },
      }),
      true
    );
    setSelectedPanelIdx(safePanelIdx + 1);
  };

  const movePanel = (dir: -1 | 1) => {
    const target = safePanelIdx + dir;
    if (target < 0 || target >= panels.length) return;
    onUpdateProject((prev) => {
      const next = [...prev.webtoon.panels];
      [next[safePanelIdx], next[target]] = [next[target], next[safePanelIdx]];
      return { ...prev, webtoon: { ...prev.webtoon, panels: next } };
    }, true);
    setSelectedPanelIdx(target);
  };

  const removePanel = () => {
    if (panels.length <= 1) return;
    onUpdateProject(
      (prev) => ({
        ...prev,
        webtoon: {
          ...prev.webtoon,
          panels: prev.webtoon.panels.filter((_, i) => i !== safePanelIdx),
        },
      }),
      true
    );
    setSelectedPanelIdx(Math.max(0, safePanelIdx - 1));
  };

  const addBubble = (type: BubbleType) => {
    const b: WebtoonBubble = {
      id: uid("wb"),
      type,
      text:
        type === "sfx"
          ? "IMPACTO"
          : type === "narration"
          ? "Mientras tanto..."
          : type === "shout"
          ? "¡ATENCIÓN!"
          : type === "electronic"
          ? "SISTEMA: transmisión entrante."
          : type === "whisper"
          ? "No hagas ruido..."
          : "Texto del personaje.",
      x: 0.5,
      y: 0.35,
      widthRatio: type === "narration" ? 0.76 : 0.58,
      tail:
        type === "dialogue" || type === "thought" || type === "electronic"
          ? "bottom-left"
          : "none",
      theme:
        type === "narration"
          ? "dark"
          : type === "electronic"
          ? "cyber-cyan"
          : type === "shout"
          ? "comic-yellow"
          : "light",
      fontSize: type === "sfx" ? 32 : 21,
      rotation: type === "sfx" ? -10 : 0,
    };
    patchPanel({ bubbles: [...panel.bubbles, b] }, true);
    setSelectedBubbleId(b.id);
  };

  const removeBubble = (id: string) => {
    patchPanel({ bubbles: panel.bubbles.filter((b) => b.id !== id) }, true);
    setSelectedBubbleId(null);
  };

  const duplicateBubble = (b: WebtoonBubble) => {
    const clone: WebtoonBubble = {
      ...b,
      id: uid("wb"),
      x: Math.min(0.86, b.x + 0.06),
      y: Math.min(0.86, b.y + 0.08),
    };
    patchPanel({ bubbles: [...panel.bubbles, clone] }, true);
    setSelectedBubbleId(clone.id);
  };

  const handleCanvasPointer = (
    e: React.PointerEvent<HTMLCanvasElement>,
    isDown: boolean
  ) => {
    const c = canvasRef.current;
    if (!c || !panel) return;
    const rect = c.getBoundingClientRect();
    const nx = Math.max(0.06, Math.min(0.94, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.06, Math.min(0.94, (e.clientY - rect.top) / rect.height));

    if (isDown) {
      let bestDist = 0.16;
      let hit: { kind: "bubble" | "actor"; id: string } | null = null;

      for (const b of panel.bubbles) {
        const d = Math.hypot(b.x - nx, b.y - ny);
        if (d < bestDist) {
          bestDist = d;
          hit = { kind: "bubble", id: b.id };
        }
      }
      for (const a of actors) {
        const d = Math.hypot(a.x - nx, a.y - ny);
        if (d < bestDist) {
          bestDist = d;
          hit = { kind: "actor", id: a.id };
        }
      }

      if (hit) {
        if (hit.kind === "bubble") setSelectedBubbleId(hit.id);
        else setSelectedActorId(hit.id);
        setDragTarget(hit);
      }
      return;
    }

    if (dragTarget) {
      if (dragTarget.kind === "bubble") {
        patchBubble(dragTarget.id, { x: nx, y: ny });
      } else {
        patchActor(dragTarget.id, { x: nx, y: ny });
      }
    }
  };

  if (!panel) return null;

  const animPanel = panels[animPanelIdx % panels.length] ?? panel;

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[276px_minmax(0,1fr)_356px] bg-[var(--ui-bg)]">
      {/* Left Panel & Style Rail */}
      <aside className="border-r border-[var(--ui-border)] bg-[var(--ui-surface)] flex flex-col min-h-0">
        <div className="p-3.5 border-b border-[var(--ui-border)] space-y-2.5">
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[var(--ui-muted)]">
              Título del episodio
            </span>
            <input
              type="text"
              value={episode.title}
              onChange={(e) => patchEpisode({ title: e.target.value })}
              className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
            />
          </label>

          {/* Multi-IA Comic Generator */}
          <div className="p-2.5 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] space-y-2">
            <div className="flex items-center justify-between gap-1.5 text-[11px] font-medium text-[var(--ui-ink)]">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--ui-accent)]" /> Guionista Multi-IA
              </span>
              <button
                type="button"
                onClick={onOpenAiModal}
                className="px-1.5 py-0.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[9px] font-mono text-[var(--ui-accent)] cursor-pointer truncate max-w-[110px]"
              >
                {AI_PROVIDER_META[aiSettings.provider].badge}
              </button>
            </div>
            <input
              type="text"
              placeholder="Escena o capítulo de cómic a crear..."
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => handleAiGenerateWebtoon(false)}
                className="h-7 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-[11px] font-semibold cursor-pointer disabled:opacity-40"
              >
                {aiBusy ? "..." : "Nuevo Cómic"}
              </button>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => handleAiGenerateWebtoon(true)}
                className="h-7 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] cursor-pointer disabled:opacity-40"
              >
                + Añadir Viñetas
              </button>
            </div>
            {aiStatus && <div className="text-[10px] text-[var(--ui-muted)]">{aiStatus}</div>}
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-medium text-[var(--ui-muted)]">
              Catálogo Cómic · 12 Tradiciones y Géneros
            </span>
            <div className="grid grid-cols-1 gap-1 max-h-[144px] overflow-y-auto pr-0.5">
              {WEBTOON_STYLE_CATALOG.map((st) => {
                const active = episode.stylePresetId === st.id;
                return (
                  <div
                    key={st.id}
                    className={`px-2 py-1.5 rounded border text-left transition-colors ${
                      active
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                        : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => handleApplyStylePreset(st.id, false)}
                        className="text-[11px] font-medium text-left truncate hover:text-white cursor-pointer flex-1"
                        title="Aplicar paleta y acabado al episodio actual"
                      >
                        {st.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyStylePreset(st.id, true)}
                        className="px-1.5 py-0.5 text-[9px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[#343B4E] rounded text-[var(--ui-ink)] cursor-pointer shrink-0"
                        title="Cargar plancha de ejemplo completa con este estilo"
                      >
                        Plantilla
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-3.5 py-2.5 border-b border-[var(--ui-border)] flex items-center justify-between">
          <span className="text-[12px] font-medium text-[var(--ui-ink)]">
            Viñetas ({panels.length})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={addPanel}
              title="Nueva viñeta"
              className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-ink)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => addBatchPanels(3)}
              title="Añadir 3 viñetas seguidas"
              className="px-1.5 py-0.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[10px] font-mono text-[var(--ui-accent)] cursor-pointer"
            >
              +3
            </button>
            <button
              type="button"
              onClick={duplicatePanel}
              title="Duplicar viñeta"
              className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => movePanel(-1)}
              disabled={safePanelIdx === 0}
              className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-muted)] disabled:opacity-30 cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => movePanel(1)}
              disabled={safePanelIdx === panels.length - 1}
              className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-muted)] disabled:opacity-30 cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={removePanel}
              disabled={panels.length <= 1}
              className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-muted)] hover:text-red-400 disabled:opacity-30 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {panels.map((p, idx) => {
            const active = idx === safePanelIdx;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPanelIdx(idx);
                  setSelectedBubbleId(p.bubbles[0]?.id ?? null);
                  setSelectedActorId(p.actors?.[0]?.id ?? null);
                  setSelectedSlotIdx(0);
                  if (viewMode === "animated") setAnimPanelIdx(idx);
                }}
                className={`w-full px-2.5 py-2 rounded-md text-left border transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-ink)]"
                    : "border-transparent text-[var(--ui-muted)] hover:bg-[var(--ui-surface-2)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <div className="flex items-center justify-between text-[12px] font-medium">
                  <span className="truncate">
                    {String(idx + 1).padStart(2, "0")} · {p.title}
                  </span>
                  <span className="font-mono-num text-[10px] text-[var(--ui-muted)]">
                    {(p.actors?.length ?? 0)} act · {p.bubbles.length} txt
                  </span>
                </div>
                <div className="text-[11px] text-[var(--ui-muted)] truncate mt-0.5">
                  {p.bubbles[0]?.text || p.panelLayout || p.frameStyle}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Center Tri-Mode Viewport */}
      <main className="flex flex-col min-w-0 min-h-0 bg-[var(--ui-bg)]">
        <div className="h-10 px-4 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] flex items-center justify-between shrink-0 gap-2">
          <div className="flex items-center gap-1 bg-[var(--ui-surface-2)] p-0.5 rounded border border-[var(--ui-border)]">
            <button
              type="button"
              onClick={() => setViewMode("editor")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                viewMode === "editor"
                  ? "bg-[var(--ui-border)] text-[var(--ui-ink)]"
                  : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <PanelTop className="w-3.5 h-3.5" />
              Editor
            </button>
            <button
              type="button"
              onClick={() => setViewMode("strip")}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                viewMode === "strip"
                  ? "bg-[var(--ui-border)] text-[var(--ui-ink)]"
                  : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Tira Vertical
            </button>
            <button
              type="button"
              onClick={() => {
                setAnimPanelIdx(safePanelIdx);
                setAnimPlaying(true);
                setViewMode("animated");
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                viewMode === "animated"
                  ? "bg-[var(--ui-border)] text-[var(--ui-accent)]"
                  : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              Reproducir Animado
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-num text-[11px] text-[var(--ui-muted)] hidden lg:inline">
              {viewMode === "editor"
                ? "Arrastra personajes o bocadillos sobre el lienzo"
                : viewMode === "animated"
                ? `Viñeta ${String((animPanelIdx % panels.length) + 1).padStart(2, "0")}/${String(panels.length).padStart(2, "0")}`
                : `${episode.width}px · ${panels.length} viñetas`}
            </span>
            <button
              type="button"
              onClick={() => exportWebtoonReaderHtml(project, mediaMap)}
              className="h-7 px-2.5 flex items-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[#343B4E] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Exportar Cómic HTML
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-6 flex justify-center">
          {viewMode === "editor" ? (
            <div className="my-auto">
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => handleCanvasPointer(e, true)}
                onPointerMove={(e) => handleCanvasPointer(e, false)}
                onPointerUp={() => setDragTarget(null)}
                onPointerLeave={() => setDragTarget(null)}
                className="max-h-[calc(100vh-140px)] max-w-full w-auto h-auto shadow-2xl border border-[var(--ui-border)] cursor-grab active:cursor-grabbing"
              />
            </div>
          ) : viewMode === "animated" ? (
            <div className="my-auto flex flex-col items-center gap-3 max-w-[560px] w-full">
              <canvas
                ref={animCanvasRef}
                className="max-h-[calc(100vh-220px)] max-w-full w-auto h-auto shadow-2xl border border-[var(--ui-border)]"
              />
              <div className="w-full bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded px-3.5 py-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAnimPlaying((v) => !v)}
                    className="h-7 px-2.5 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {animPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" /> Pausar
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" /> Reproducir
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAnimPanelIdx(0);
                      setAnimPlaying(true);
                    }}
                    className="h-7 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] cursor-pointer"
                    title="Reiniciar episodio animado"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex-1 h-1.5 bg-[var(--ui-surface-2)] rounded overflow-hidden">
                  <div
                    className="h-full bg-[var(--ui-accent)]"
                    style={{ width: `${Math.round(animProgress * 100)}%` }}
                  />
                </div>
                <span className="font-mono-num text-[11px] text-[var(--ui-muted)] truncate max-w-[120px]">
                  {animPanel.title}
                </span>
                <button
                  type="button"
                  disabled={recordingWebm}
                  onClick={handleRecordAnimatedWebtoonWebM}
                  className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[#343B4E] text-[var(--ui-ink)] text-[11px] font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  title="Grabar todas las viñetas animadas en vídeo WebM"
                >
                  <Video className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                  {recordingWebm ? "Grabando..." : "Grabar WebM"}
                </button>
              </div>
            </div>
          ) : (
            <div
              className="w-full max-w-[540px] shadow-2xl border border-[var(--ui-border)] h-fit"
              style={{ backgroundColor: episode.backdropColor }}
            >
              {panels.map((p, idx) => (
                <div
                  key={p.id}
                  style={{
                    marginBottom:
                      idx < panels.length - 1 ? `${episode.gutterPx * 0.75}px` : 0,
                  }}
                >
                  <StripPanelCanvas
                    episode={episode}
                    panel={p}
                    mediaMap={mediaMap}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Right Webtoon / Electronic Comic Inspector */}
      <aside className="border-l border-[var(--ui-border)] bg-[var(--ui-surface)] overflow-y-auto p-4 space-y-4">
        <div className="space-y-2.5">
          <div className="text-[11px] font-medium text-[var(--ui-muted)]">
            Acabado global del episodio
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--ui-muted)]">Tratamiento</span>
              <select
                value={episode.filter}
                onChange={(e) =>
                  patchEpisode({ filter: e.target.value as WebtoonFilterId }, true)
                }
                className="w-full h-8 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="none">Original</option>
                <option value="calico-cyber">Cyber Cómic</option>
                <option value="comic-vibrant">Cómic Vibrante USA</option>
                <option value="manga-ink">Manga Tinta B/N</option>
                <option value="horror-ink">Horror Tinta Oscura</option>
                <option value="linea-clara">Línea Clara</option>
                <option value="noir-cold">Noir Frío</option>
                <option value="bw-contrast">B/N Alto Contraste</option>
                <option value="sepia-editorial">Sepia Editorial</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--ui-muted)]">Papel / Fondo</span>
              <select
                value={episode.backdropColor}
                onChange={(e) =>
                  patchEpisode({ backdropColor: e.target.value }, true)
                }
                className="w-full h-8 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="#090A0D">Negro Cine</option>
                <option value="#0B0E14">Pizarra Digital</option>
                <option value="#F4F1EA">Papel Editorial</option>
                <option value="#F6EFE2">Marfil Línea Clara</option>
                <option value="#F4F4F0">Blanco Manga</option>
                <option value="#181B22">Grafito</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--ui-muted)]">Espaciado</span>
                <span className="font-mono-num text-[var(--ui-ink)]">
                  {episode.gutterPx}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={96}
                step={4}
                value={episode.gutterPx}
                onChange={(e) =>
                  patchEpisode({ gutterPx: Number(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--ui-muted)]">Grano papel</span>
                <span className="font-mono-num text-[var(--ui-ink)]">
                  {Math.round((episode.paperGrain ?? 0) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={0.25}
                step={0.01}
                value={episode.paperGrain ?? 0}
                onChange={(e) =>
                  patchEpisode({ paperGrain: Number(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </label>
          </div>
        </div>

        {/* Panel Layout & Animation */}
        <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
          <div className="text-[11px] font-medium text-[var(--ui-muted)]">
            Maquetación, cámara y SFX de viñeta
          </div>
          <input
            type="text"
            value={panel.title}
            onChange={(e) => patchPanel({ title: e.target.value })}
            className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
          />

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--ui-muted)]">División de cuadros</span>
              <select
                value={panel.panelLayout || "single"}
                onChange={(e) => {
                  setSelectedSlotIdx(0);
                  patchPanel(
                    { panelLayout: e.target.value as ComicPanelLayout },
                    true
                  );
                }}
                className="w-full h-8 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                {COMIC_LAYOUT_META.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] text-[var(--ui-muted)]">Marco</span>
              <select
                value={panel.frameStyle}
                onChange={(e) =>
                  patchPanel({ frameStyle: e.target.value as PanelFrameStyle }, true)
                }
                className="w-full h-8 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="editorial-frame">Marco Editorial</option>
                <option value="ink-brush">Tinta Pincel</option>
                <option value="full-bleed">Sangre Completa</option>
                <option value="cinema-219">Panorámica 21:9</option>
                <option value="double-border">Doble Borde</option>
                <option value="spacer">Pausa / Silencio</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <label className="space-y-1">
              <span className="text-[10px] text-[var(--ui-muted)]">Escena base</span>
              <select
                value={panel.comicMood || "urban"}
                onChange={(e) =>
                  patchPanel({ comicMood: e.target.value as ComicSceneMood }, true)
                }
                className="w-full h-7 px-1.5 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="urban">Urbana</option>
                <option value="cyber">Ciber / HUD</option>
                <option value="duel">Duelo Acción</option>
                <option value="cosmos">Cosmos</option>
                <option value="interior">Interior Noir</option>
                <option value="fantasy">Fantasía Épica</option>
                <option value="horror">Terror Oscuro</option>
                <option value="comedy">Comedia / Pop</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-[var(--ui-muted)]">Trama</span>
              <select
                value={panel.screentone || "none"}
                onChange={(e) =>
                  patchPanel({ screentone: e.target.value as ComicScreentone }, true)
                }
                className="w-full h-7 px-1.5 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="none">Sin trama</option>
                <option value="halftone">Halftone</option>
                <option value="crosshatch">Tramado X</option>
                <option value="lines">Líneas</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-[var(--ui-muted)]">Cinética</span>
              <select
                value={panel.speedLines || "none"}
                onChange={(e) =>
                  patchPanel({ speedLines: e.target.value as ComicSpeedLines }, true)
                }
                className="w-full h-7 px-1.5 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="none">Ninguna</option>
                <option value="radial">Radial</option>
                <option value="horizontal">Velocidad H</option>
              </select>
            </label>
          </div>

          {/* Camera Motion, Duration & SFX */}
          <div className="grid grid-cols-3 gap-1.5">
            <label className="space-y-1">
              <span className="text-[10px] text-[var(--ui-muted)]">Cámara Flash</span>
              <select
                value={panel.cameraMotion || "static"}
                onChange={(e) =>
                  patchPanel({
                    cameraMotion: e.target.value as WebtoonPanel["cameraMotion"],
                  })
                }
                className="w-full h-7 px-1.5 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="static">Fija</option>
                <option value="zoom-in">Zoom In</option>
                <option value="pan-left">Pan Izq</option>
                <option value="pan-right">Pan Der</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-[var(--ui-muted)]">
                Duración ({(panel.durationSec || 3.2).toFixed(1)}s)
              </span>
              <input
                type="range"
                min={1.5}
                max={8}
                step={0.5}
                value={panel.durationSec || 3.2}
                onChange={(e) =>
                  patchPanel({ durationSec: Number(e.target.value) })
                }
                className="w-full studio-slider mt-2"
              />
            </label>
            <div className="space-y-1">
              <span className="text-[10px] text-[var(--ui-muted)]">Audio SFX</span>
              <div className="flex gap-1">
                <select
                  value={panel.sfxName || ""}
                  onChange={(e) => patchPanel({ sfxName: e.target.value })}
                  className="w-full h-7 px-1 text-[10px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {PANEL_SFX_OPTIONS.map((sx) => (
                    <option key={sx.id} value={sx.id}>
                      {sx.label}
                    </option>
                  ))}
                </select>
                {panel.sfxName && (
                  <button
                    type="button"
                    onClick={() => gameAudio.playSfx(panel.sfxName as GameSfxName)}
                    className="px-1.5 h-7 rounded bg-[var(--ui-surface-2)] border border-[#343B4E] text-[var(--ui-ink)] cursor-pointer"
                    title="Probar SFX"
                  >
                    <Volume2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-[var(--ui-muted)]">
              <span>Altura de viñeta</span>
              <span className="font-mono-num">{Math.round(720 * panel.heightRatio)}px</span>
            </div>
            <input
              type="range"
              min={0.45}
              max={1.65}
              step={0.05}
              value={panel.heightRatio}
              onChange={(e) =>
                patchPanel({ heightRatio: Number(e.target.value) })
              }
              className="w-full studio-slider"
            />
          </label>

          {slotCount > 1 && (
            <div className="space-y-1">
              <span className="text-[10px] text-[var(--ui-muted)]">
                Destino de ilustración (Cuadro 1..{slotCount})
              </span>
              <div className="flex gap-1">
                {Array.from({ length: slotCount }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedSlotIdx(i)}
                    className={`flex-1 h-7 text-[11px] font-mono-num rounded border cursor-pointer ${
                      safeSlotIdx === i
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                        : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                    }`}
                  >
                    C{i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}

          <input
            ref={imgInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const asset = await onRegisterMedia(f, "image");
              assignMediaToActiveSlot(asset.id);
              e.target.value = "";
            }}
          />
          <div className="space-y-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => imgInputRef.current?.click()}
                className="flex-1 h-8 px-2.5 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                {activeSlotMediaId
                  ? slotCount > 1
                    ? `Cambiar C${safeSlotIdx + 1}`
                    : "Cambiar ilustración"
                  : slotCount > 1
                  ? `Subir a C${safeSlotIdx + 1}`
                  : "Cargar ilustración"}
              </button>
              {activeSlotMediaId && (
                <button
                  type="button"
                  onClick={() => assignMediaToActiveSlot(undefined)}
                  className="h-8 px-2.5 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setOpenverseOpen(true)}
              className="w-full h-7 px-2.5 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              <Globe className="w-3 h-3 text-[var(--ui-muted)]" />
              Catálogo Open-Source (Openverse · Met · ArtIC · Wiki)
            </button>
          </div>
        </div>

        {/* Vector Characters for Comic Panels */}
        <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--ui-muted)]">
              Personajes Vectoriales ({actors.length})
            </span>
            <button
              type="button"
              onClick={addActor}
              className="h-6 px-2 flex items-center gap-1 text-[10px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[#343B4E] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              <UserPlus className="w-3 h-3" /> Añadir actor
            </button>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] text-[var(--ui-muted)]">Biblioteca de Actores Cómic</span>
            <div className="grid grid-cols-2 gap-1">
              {COMIC_ACTOR_LIBRARY.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    const built = preset.build();
                    patchPanel({ actors: [...actors, built] }, true);
                    setSelectedActorId(built.id);
                  }}
                  title={preset.role}
                  className="h-6 px-1.5 text-[10px] truncate text-left bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>

          {actors.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {actors.map((a, i) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedActorId(a.id)}
                  className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                    activeActor?.id === a.id
                      ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                      : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                  }`}
                >
                  {i + 1}. {a.name}
                </button>
              ))}
            </div>
          )}

          {activeActor ? (
            <div className="space-y-2 p-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)]">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={activeActor.name}
                  onChange={(e) => patchActor(activeActor.id, { name: e.target.value })}
                  className="flex-1 h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                />
                <button
                  type="button"
                  onClick={() => duplicateActor(activeActor)}
                  title="Duplicar actor en esta viñeta"
                  className="text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                >
                  Duplicar
                </button>
                <button
                  type="button"
                  onClick={() => removeActor(activeActor.id)}
                  className="text-[11px] text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
                >
                  Eliminar
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={activeActor.archetype}
                  onChange={(e) =>
                    patchActor(
                      activeActor.id,
                      { archetype: e.target.value as WebtoonActorArchetype },
                      true
                    )
                  }
                  className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {ACTOR_ARCHETYPES.map((ar) => (
                    <option key={ar.id} value={ar.id}>
                      {ar.label}
                    </option>
                  ))}
                </select>
                <select
                  value={activeActor.pose}
                  onChange={(e) =>
                    patchActor(
                      activeActor.id,
                      { pose: e.target.value as WebtoonActorPose },
                      true
                    )
                  }
                  className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {ACTOR_POSES.map((po) => (
                    <option key={po.id} value={po.id}>
                      {po.label}
                    </option>
                  ))}
                </select>
                <select
                  value={activeActor.expression}
                  onChange={(e) =>
                    patchActor(
                      activeActor.id,
                      { expression: e.target.value as WebtoonActorExpression },
                      true
                    )
                  }
                  className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {ACTOR_EXPRESSIONS.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.label}
                    </option>
                  ))}
                </select>
                <select
                  value={activeActor.anim || "none"}
                  onChange={(e) =>
                    patchActor(activeActor.id, {
                      anim: e.target.value as WebtoonActorAnim,
                    })
                  }
                  className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {ACTOR_ANIMS.map((an) => (
                    <option key={an.id} value={an.id}>
                      {an.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[10px] text-[var(--ui-muted)]">
                <label className="space-y-1">
                  <span>Traje</span>
                  <input
                    type="color"
                    value={activeActor.primaryColor}
                    onChange={(e) =>
                      patchActor(activeActor.id, { primaryColor: e.target.value })
                    }
                    className="w-full h-6 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span>Acento</span>
                  <input
                    type="color"
                    value={activeActor.accentColor}
                    onChange={(e) =>
                      patchActor(activeActor.id, { accentColor: e.target.value })
                    }
                    className="w-full h-6 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <span>Piel</span>
                  <input
                    type="color"
                    value={activeActor.skinColor}
                    onChange={(e) =>
                      patchActor(activeActor.id, { skinColor: e.target.value })
                    }
                    className="w-full h-6 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-3 text-[10px] text-[var(--ui-muted)]">
                <label className="flex-1 space-y-1">
                  <span>Escala ({activeActor.scale.toFixed(2)}×)</span>
                  <input
                    type="range"
                    min={0.5}
                    max={1.6}
                    step={0.05}
                    value={activeActor.scale}
                    onChange={(e) =>
                      patchActor(activeActor.id, { scale: Number(e.target.value) })
                    }
                    className="w-full studio-slider"
                  />
                </label>
                <label className="flex items-center gap-1.5 pt-3 cursor-pointer text-[var(--ui-ink)]">
                  <input
                    type="checkbox"
                    checked={Boolean(activeActor.flipX)}
                    onChange={(e) =>
                      patchActor(activeActor.id, { flipX: e.target.checked })
                    }
                  />
                  Voltear H
                </label>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-[var(--ui-muted)]">
              Añade personajes vectoriales articulados para animarlos y arrastrarlos en el lienzo.
            </p>
          )}
        </div>

        {/* Dialogue / Narration / Electronic Comic Bubble Layering */}
        <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-[var(--ui-muted)] block">
              Capas de texto ({panel.bubbles.length})
            </span>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { type: "dialogue", label: "+ Diálogo" },
                  { type: "electronic", label: "+ HUD" },
                  { type: "shout", label: "+ Grito" },
                  { type: "thought", label: "+ Pensamiento" },
                  { type: "whisper", label: "+ Susurro" },
                  { type: "narration", label: "+ Narración" },
                  { type: "sfx", label: "+ SFX" },
                ] as const
              ).map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => addBubble(item.type)}
                  className="px-2 py-1 text-[10px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="pt-1 space-y-1">
              <span className="text-[10px] text-[var(--ui-muted)] block">
                Biblioteca Onomatopeyas & Cartelas
              </span>
              <div className="grid grid-cols-2 gap-1">
                {COMIC_BUBBLE_LIBRARY.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      const built = preset.build();
                      patchPanel({ bubbles: [...panel.bubbles, built] }, true);
                      setSelectedBubbleId(built.id);
                    }}
                    className="h-6 px-1.5 text-[10px] truncate text-left bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {panel.bubbles.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {panel.bubbles.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedBubbleId(b.id)}
                  className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                    activeBubble?.id === b.id
                      ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                      : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                  }`}
                >
                  {i + 1}. {b.type}
                </button>
              ))}
            </div>
          )}

          {activeBubble ? (
            <div className="space-y-2.5 p-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[var(--ui-ink)] flex items-center gap-1.5">
                  <MessageSquarePlus className="w-3.5 h-3.5 text-[var(--ui-muted)]" />
                  Editar {activeBubble.type}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => duplicateBubble(activeBubble)}
                    className="text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                  >
                    Duplicar
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBubble(activeBubble.id)}
                    className="text-[11px] text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
                  >
                    Eliminar
                  </button>
                </div>
              </div>

              {(activeBubble.type === "dialogue" ||
                activeBubble.type === "electronic") && (
                <input
                  type="text"
                  value={activeBubble.speaker || ""}
                  onChange={(e) =>
                    patchBubble(activeBubble.id, { speaker: e.target.value })
                  }
                  placeholder="Personaje / Canal (opcional)"
                  className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                />
              )}

              <textarea
                rows={3}
                value={activeBubble.text}
                onChange={(e) =>
                  patchBubble(activeBubble.id, { text: e.target.value })
                }
                className="w-full p-2 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] resize-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={activeBubble.theme}
                  onChange={(e) =>
                    patchBubble(activeBubble.id, {
                      theme: e.target.value as BubbleTheme,
                    })
                  }
                  className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  <option value="light">Claro Papel</option>
                  <option value="dark">Oscuro Cine</option>
                  <option value="translucent">Translúcido</option>
                  <option value="comic-yellow">Amarillo Cómic</option>
                  <option value="cyber-cyan">Cian Electrónico</option>
                </select>

                <select
                  value={activeBubble.tail}
                  onChange={(e) =>
                    patchBubble(activeBubble.id, {
                      tail: e.target.value as BubbleTail,
                    })
                  }
                  className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  <option value="none">Sin cola</option>
                  <option value="bottom-left">Cola inf. izq.</option>
                  <option value="bottom-right">Cola inf. der.</option>
                  <option value="top-left">Cola sup. izq.</option>
                  <option value="top-right">Cola sup. der.</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10px] text-[var(--ui-muted)]">
                <label className="space-y-1">
                  <span>Tamaño ({activeBubble.fontSize}px)</span>
                  <input
                    type="range"
                    min={15}
                    max={48}
                    value={activeBubble.fontSize}
                    onChange={(e) =>
                      patchBubble(activeBubble.id, {
                        fontSize: Number(e.target.value),
                      })
                    }
                    className="w-full studio-slider"
                  />
                </label>
                <label className="space-y-1">
                  <span>Ancho ({Math.round(activeBubble.widthRatio * 100)}%)</span>
                  <input
                    type="range"
                    min={0.28}
                    max={0.88}
                    step={0.02}
                    value={activeBubble.widthRatio}
                    onChange={(e) =>
                      patchBubble(activeBubble.id, {
                        widthRatio: Number(e.target.value),
                      })
                    }
                    className="w-full studio-slider"
                  />
                </label>
              </div>

              {activeBubble.type === "sfx" && (
                <label className="block space-y-1 text-[10px] text-[var(--ui-muted)]">
                  <span>Rotación SFX ({activeBubble.rotation ?? 0}°)</span>
                  <input
                    type="range"
                    min={-35}
                    max={35}
                    value={activeBubble.rotation ?? 0}
                    onChange={(e) =>
                      patchBubble(activeBubble.id, {
                        rotation: Number(e.target.value),
                      })
                    }
                    className="w-full studio-slider"
                  />
                </label>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-[var(--ui-muted)]">
              Añade un bocadillo, HUD electrónico, grito, narración o SFX.
            </p>
          )}
        </div>
      </aside>

      <OpenverseModal
        open={openverseOpen}
        mode="image"
        onClose={() => setOpenverseOpen(false)}
        onRegisterMedia={(f) => onRegisterMedia(f, "image")}
        onSelectAsset={(asset) => assignMediaToActiveSlot(asset.id)}
      />
    </div>
  );
}

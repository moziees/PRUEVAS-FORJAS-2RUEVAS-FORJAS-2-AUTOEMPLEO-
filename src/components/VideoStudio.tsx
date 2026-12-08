import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Film,
  Globe,
  HardDrive,
  Mic,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  Scissors,
  Shield,
  SlidersHorizontal,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { OpenverseModal } from "./OpenverseModal";
import { getVideoTimeline, renderVideoFrame } from "../engine/canvasRenderer";
import {
  buildSrt,
  buildVtt,
  concatenateWavClips,
  downloadBlob,
  encodePcmChannelsToWavBlob,
  mixAudioTracksToWavBlob,
  slugifyName,
} from "../engine/exporters";
import {
  MUSIC_STYLES,
  synthesizeProceduralMusicWav,
  type MusicStyleId,
} from "../engine/musicSynth";
import { defaultGrade, uid } from "../data/presets";
import {
  SOCIAL_FORMATS,
  type MediaAsset,
  type MotionPresetId,
  type PubliForgeProject,
  type SlideItem,
  type SocialFormatId,
  type TransitionId,
} from "../types/studio";

interface VideoStudioProps {
  project: PubliForgeProject;
  mediaMap: Map<string, MediaAsset>;
  selectedSlideIndex: number;
  onSelectSlide: (idx: number) => void;
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  onRegisterMedia: (file: File, kind: "audio" | "video") => Promise<MediaAsset>;
}

function formatTimecode(sec: number): string {
  const s = Math.max(0, sec);
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = Math.floor(s % 60);
  const tenths = Math.floor((s * 10) % 10);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(
      2,
      "0"
    )}.${tenths}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(
    2,
    "0"
  )}.${tenths}`;
}

export function VideoStudio({
  project,
  mediaMap,
  selectedSlideIndex,
  onSelectSlide,
  onUpdateProject,
  onRegisterMedia,
}: VideoStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const musicElRef = useRef<HTMLAudioElement | null>(null);
  const bgVideoElRef = useRef<HTMLVideoElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(true);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [isRenderingVideo, setIsRenderingVideo] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [renderedUrl, setRenderedUrl] = useState<string | null>(null);
  const [renderedFilename, setRenderedFilename] = useState<string>("");

  const [musicGenOpen, setMusicGenOpen] = useState(false);
  const [musicStyle, setMusicStyle] = useState<MusicStyleId>("minimal");
  const [musicBpm, setMusicBpm] = useState<number>(MUSIC_STYLES.minimal.bpm);
  const [musicSeed, setMusicSeed] = useState<number>(17);
  const [audioCatalogOpen, setAudioCatalogOpen] = useState(false);

  const [isCapturingWav, setIsCapturingWav] = useState(false);
  const [captureTargetTrack, setCaptureTargetTrack] = useState<"A1" | "A2">("A1");
  const [captureSourceKind, setCaptureSourceKind] = useState<"tab" | "mic">("tab");
  const [captureSec, setCaptureSec] = useState(0);
  const wavCaptureRef = useRef<{
    stream: MediaStream;
    ctx: AudioContext;
    proc: ScriptProcessorNode;
    leftChunks: Float32Array[];
    rightChunks: Float32Array[];
    timerId: number;
  } | null>(null);

  const timeline = useMemo(
    () => getVideoTimeline(project.graphic.slides),
    [project.graphic.slides]
  );
  const totalDuration = timeline.length
    ? timeline[timeline.length - 1].end
    : 3;

  const safeIndex = Math.max(
    0,
    Math.min(selectedSlideIndex, project.graphic.slides.length - 1)
  );
  const activeSlide = project.graphic.slides[safeIndex];
  const audioAsset = project.video.audioMediaId
    ? mediaMap.get(project.video.audioMediaId)
    : undefined;
  const musicAsset = project.video.musicMediaId
    ? mediaMap.get(project.video.musicMediaId)
    : undefined;
  const bgVideoAsset = project.video.bgVideoMediaId
    ? mediaMap.get(project.video.bgVideoMediaId)
    : undefined;

  const voiceMuted = Boolean(project.video.voiceMuted);
  const voiceOffsetSec = project.video.voiceOffsetSec ?? 0;
  const musicVolume = project.video.musicVolume ?? 0.42;
  const musicMuted = Boolean(project.video.musicMuted);
  const musicOffsetSec = project.video.musicOffsetSec ?? 0;

  const supportsFilePicker =
    typeof window !== "undefined" &&
    typeof (window as unknown as { showSaveFilePicker?: unknown }).showSaveFilePicker === "function";

  // Render current playhead frame
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    renderVideoFrame(c, project, currentTime, mediaMap, {
      showSafeZones,
      bgVideoEl: bgVideoElRef.current,
    });
  }, [project, currentTime, mediaMap, showSafeZones]);

  // Dual-audio + video playback loop
  useEffect(() => {
    if (!isPlaying) {
      audioElRef.current?.pause();
      musicElRef.current?.pause();
      bgVideoElRef.current?.pause();
      return;
    }

    const startWall = performance.now();
    const startOffset = currentTime >= totalDuration ? 0 : currentTime;
    const timers: number[] = [];

    const scheduleTrack = (
      el: HTMLAudioElement | null,
      offsetSec: number,
      vol: number,
      muted: boolean
    ) => {
      if (!el) return;
      el.muted = muted;
      el.volume = vol;
      if (muted) {
        el.pause();
        return;
      }
      const rel = startOffset - offsetSec;
      if (rel >= 0) {
        el.currentTime = rel;
        el.play().catch(() => {});
      } else {
        el.pause();
        el.currentTime = 0;
        const tid = window.setTimeout(() => {
          if (!muted) {
            el.currentTime = 0;
            el.play().catch(() => {});
          }
        }, Math.round(-rel * 1000));
        timers.push(tid);
      }
    };

    scheduleTrack(audioElRef.current, voiceOffsetSec, project.video.audioVolume, voiceMuted);
    scheduleTrack(musicElRef.current, musicOffsetSec, musicVolume, musicMuted);

    if (bgVideoElRef.current) {
      bgVideoElRef.current.currentTime =
        startOffset % (bgVideoElRef.current.duration || 10);
      bgVideoElRef.current.muted = project.video.bgVideoMuted;
      bgVideoElRef.current.play().catch(() => {});
    }

    let raf = 0;
    const tick = (now: number) => {
      const elapsed = (now - startWall) / 1000;
      const nextT = startOffset + elapsed;
      if (nextT >= totalDuration) {
        setCurrentTime(0);
        setIsPlaying(false);
        return;
      }
      setCurrentTime(nextT);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((id) => clearTimeout(id));
    };
  }, [
    isPlaying,
    totalDuration,
    project.video.audioVolume,
    project.video.bgVideoMuted,
    voiceMuted,
    voiceOffsetSec,
    musicVolume,
    musicMuted,
    musicOffsetSec,
  ]);

  useEffect(() => {
    return () => {
      if (renderedUrl) URL.revokeObjectURL(renderedUrl);
    };
  }, [renderedUrl]);

  const patchActiveSlide = (patch: Partial<SlideItem>) => {
    onUpdateProject((prev) => ({
      ...prev,
      graphic: {
        ...prev.graphic,
        slides: prev.graphic.slides.map((s, i) =>
          i === safeIndex ? { ...s, ...patch } : s
        ),
      },
    }));
  };

  const handleSplitSceneAtPlayhead = () => {
    const segIdx = Math.max(
      0,
      timeline.findIndex((s) => currentTime >= s.start && currentTime < s.end)
    );
    const targetSeg = timeline[segIdx] ?? timeline[safeIndex];
    if (!targetSeg || targetSeg.duration < 1.2) {
      setStatusMessage("La escena debe durar al menos 1.2s para dividirse.");
      return;
    }

    const inside =
      currentTime > targetSeg.start + 0.4 &&
      currentTime < targetSeg.end - 0.4;
    const firstDur = inside
      ? Math.round((currentTime - targetSeg.start) * 10) / 10
      : Math.round((targetSeg.duration / 2) * 10) / 10;
    const secondDur = Math.max(
      0.5,
      Math.round((targetSeg.duration - firstDur) * 10) / 10
    );

    const orig = targetSeg.slide;
    const secondSlide: SlideItem = {
      ...JSON.parse(JSON.stringify(orig)),
      id: uid("slide"),
      role: `${orig.role} (II)`,
      durationSec: secondDur,
      motion: orig.motion === "zoom-in" ? "zoom-out" : "pan-right",
    };

    onUpdateProject((prev) => {
      const nextSlides = [...prev.graphic.slides];
      nextSlides[segIdx] = { ...orig, durationSec: firstDur };
      nextSlides.splice(segIdx + 1, 0, secondSlide);
      return {
        ...prev,
        graphic: { ...prev.graphic, slides: nextSlides },
      };
    }, true);
    onSelectSlide(segIdx + 1);
    setStatusMessage(`Escena dividida en ${firstDur.toFixed(1)}s + ${secondDur.toFixed(1)}s.`);
  };

  const handleFitScenesToAudio = () => {
    const voiceDur =
      audioElRef.current && isFinite(audioElRef.current.duration)
        ? audioElRef.current.duration
        : 0;
    const musDur =
      musicElRef.current && isFinite(musicElRef.current.duration)
        ? musicElRef.current.duration
        : 0;
    const targetAudioDur = voiceDur > 0.8 ? voiceDur : musDur;
    if (targetAudioDur <= 0.8) {
      setStatusMessage("Carga o genera una pista de audio A1 o A2 primero.");
      return;
    }
    const perScene = Math.max(
      0.8,
      Math.round((targetAudioDur / project.graphic.slides.length) * 10) / 10
    );
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: {
          ...prev.graphic,
          slides: prev.graphic.slides.map((s) => ({
            ...s,
            durationSec: perScene,
          })),
        },
      }),
      true
    );
    setStatusMessage(
      `Escenas ajustadas a ${perScene.toFixed(1)}s cada una (${targetAudioDur.toFixed(1)}s total).`
    );
  };

  const handleGenerateMusic = async () => {
    try {
      const { wavBlob } = synthesizeProceduralMusicWav({
        style: musicStyle,
        bpm: musicBpm,
        seed: musicSeed,
        targetDurationSec: Math.max(12, totalDuration),
      });
      const styleLabel = MUSIC_STYLES[musicStyle].label.split("/")[0].trim().toLowerCase();
      const file = new File(
        [wavBlob],
        `${slugifyName(project.brief.name, "musica")}-${styleLabel}.wav`,
        { type: "audio/wav" }
      );
      const asset = await onRegisterMedia(file, "audio");
      onUpdateProject(
        (prev) => ({
          ...prev,
          video: {
            ...prev.video,
            musicMediaId: asset.id,
            musicName: asset.name,
            musicMuted: false,
            musicVolume: prev.video.musicVolume ?? 0.42,
          },
        }),
        true
      );
      setMusicSeed((s) => s + 1);
      setStatusMessage(`Música procedural generada en pista A2 (${asset.name}).`);
    } catch (err: unknown) {
      setStatusMessage(
        err instanceof Error ? err.message : "Error sintetizando música."
      );
    }
  };

  const handleAddScene = () => {
    const n = project.graphic.slides.length + 1;
    const newSlide: SlideItem = {
      id: uid("scene"),
      role: `Escena ${n}`,
      layout: activeSlide?.layout || "editorial-split",
      kicker: `BLOQUE ${String(n).padStart(2, "0")}`,
      headline: `Escena ${n} · Continuación`,
      body: "Desarrolla aquí el texto narrativo o visual de esta escena.",
      cta: "",
      subtitle: `Texto de locución para la escena ${n}.`,
      headlineScale: 1,
      lineHeight: 1.12,
      align: "left",
      mediaId: activeSlide?.mediaId,
      grade: defaultGrade(),
      durationSec: 6,
      motion: "zoom-in",
      transition: "fade",
    };
    const nextIdx = project.graphic.slides.length;
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: { ...prev.graphic, slides: [...prev.graphic.slides, newSlide] },
      }),
      true
    );
    onSelectSlide(nextIdx);
    setStatusMessage(`Escena ${n} añadida a la línea de tiempo.`);
  };

  const handleAddBatchScenes = (count: number) => {
    const startIdx = project.graphic.slides.length + 1;
    const base = activeSlide || project.graphic.slides[0];
    const extras: SlideItem[] = Array.from({ length: count }, (_, i) => {
      const n = startIdx + i;
      return {
        id: uid("scene"),
        role: `Escena ${n}`,
        layout: base?.layout || "editorial-split",
        kicker: `BLOQUE ${String(n).padStart(2, "0")}`,
        headline: `Escena ${n}`,
        body: "Contenido narrativo o visual de la secuencia.",
        cta: "",
        subtitle: `Subtítulo de escena ${n}.`,
        headlineScale: base?.headlineScale ?? 1,
        lineHeight: base?.lineHeight ?? 1.12,
        align: base?.align ?? "left",
        mediaId: base?.mediaId,
        grade: defaultGrade(),
        durationSec: base?.durationSec ?? 8,
        motion: i % 2 === 0 ? "zoom-in" : "pan-right",
        transition: "fade",
      };
    });
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: { ...prev.graphic, slides: [...prev.graphic.slides, ...extras] },
      }),
      true
    );
    setStatusMessage(`+${count} escenas añadidas a la secuencia.`);
  };

  const handleAutoDurationByWords = () => {
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: {
          ...prev.graphic,
          slides: prev.graphic.slides.map((s) => {
            const text = (s.subtitle || s.body || s.headline || "").trim();
            const words = text ? text.split(/\s+/).length : 0;
            const secs = Math.max(2.5, Math.min(600, Number(((words / 140) * 60 + 0.8).toFixed(1))));
            return { ...s, durationSec: secs };
          }),
        },
      }),
      true
    );
    setStatusMessage("Duración de todas las escenas ajustada al ritmo de locución (140 ppm).");
  };

  const handleDuplicateScene = () => {
    if (!activeSlide) return;
    const copy: SlideItem = {
      ...activeSlide,
      id: uid("scene"),
      role: `${activeSlide.role} (copia)`,
    };
    onUpdateProject((prev) => {
      const arr = [...prev.graphic.slides];
      arr.splice(safeIndex + 1, 0, copy);
      return { ...prev, graphic: { ...prev.graphic, slides: arr } };
    }, true);
    onSelectSlide(safeIndex + 1);
  };

  const handleMoveScene = (dir: -1 | 1) => {
    const next = safeIndex + dir;
    if (next < 0 || next >= project.graphic.slides.length) return;
    onUpdateProject((prev) => {
      const arr = [...prev.graphic.slides];
      const [item] = arr.splice(safeIndex, 1);
      arr.splice(next, 0, item);
      return { ...prev, graphic: { ...prev.graphic, slides: arr } };
    }, true);
    onSelectSlide(next);
  };

  const handleDeleteScene = () => {
    if (project.graphic.slides.length <= 1) return;
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: {
          ...prev.graphic,
          slides: prev.graphic.slides.filter((_, idx) => idx !== safeIndex),
        },
      }),
      true
    );
    onSelectSlide(Math.max(0, safeIndex - 1));
  };

  const handleImportNarraForgeScenes = () => {
    const nf = project.forges?.narraforge;
    if (!nf?.scenes?.length) {
      setStatusMessage("No hay capítulos o escenas en NarraForge para importar.");
      return;
    }
    const newSlides: SlideItem[] = nf.scenes.map((sc, i) => {
      const spoken = [sc.script, sc.dialogueLine ? `${sc.dialogueSpeaker || "Voz"}: ${sc.dialogueLine}` : ""]
        .filter(Boolean)
        .join(" ");
      const estDuration = Math.max(5, Math.min(90, Math.ceil((spoken.split(/\s+/).length / 140) * 60)));
      return {
        id: uid("nf_sl"),
        role: `Cap ${sc.chapter || i + 1}`,
        layout: i === 0 ? "portada" : "editorial-split",
        kicker: `ACTO ${sc.act} · ${sc.location}`,
        headline: sc.title,
        body: sc.summary || sc.script.slice(0, 140),
        cta: "",
        subtitle: spoken || sc.summary,
        headlineScale: 0.94,
        lineHeight: 1.12,
        align: "left",
        grade: defaultGrade(),
        durationSec: estDuration,
        motion: i % 2 === 0 ? "zoom-in" : "editorial-rise",
        transition: "fade",
      };
    });
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: { ...prev.graphic, slides: newSlides },
        video: { ...prev.video, format: "VIDEO_169" },
      }),
      true
    );
    onSelectSlide(0);
    setCurrentTime(0);
    setStatusMessage(`Importados ${newSlides.length} capítulos desde NarraForge.`);
  };

  const probeAssetDurationSec = async (asset: MediaAsset): Promise<number> => {
    if (asset.durationSec && asset.durationSec > 0.5) return asset.durationSec;
    return new Promise((resolve) => {
      const el = document.createElement("audio");
      el.preload = "metadata";
      el.src = asset.url;
      el.onloadedmetadata = () => resolve(Number.isFinite(el.duration) ? el.duration : 0);
      el.onerror = () => resolve(0);
    });
  };

  const handleSyncScenesToAudioDuration = async (track: "A1" | "A2") => {
    const asset = track === "A1" ? audioAsset : musicAsset;
    if (!asset) {
      setStatusMessage(`Carga primero un archivo o WAV en Pista ${track}.`);
      return;
    }
    const targetTotalSec = await probeAssetDurationSec(asset);
    if (!targetTotalSec || targetTotalSec < 1) {
      setStatusMessage(`No se pudo detectar la duración de Pista ${track}.`);
      return;
    }

    onUpdateProject((prev) => {
      let baseSlides = [...prev.graphic.slides];
      // Ensure enough scenes if track is multi-hour and each scene max is 600s
      const minNeededScenes = Math.ceil(targetTotalSec / 540);
      let cloneCounter = 1;
      while (baseSlides.length < minNeededScenes && baseSlides.length < 300) {
        const src = baseSlides[(cloneCounter - 1) % prev.graphic.slides.length];
        baseSlides.push({
          ...src,
          id: uid("sync_sl"),
          role: `Parte ${baseSlides.length + 1}`,
        });
        cloneCounter++;
      }

      const currentSum = baseSlides.reduce((a, s) => a + Math.max(1, s.durationSec), 0) || 1;
      const ratio = targetTotalSec / currentSum;
      let acc = 0;
      const synced = baseSlides.map((s, idx) => {
        if (idx === baseSlides.length - 1) {
          const rem = Math.max(1, Number((targetTotalSec - acc).toFixed(1)));
          return { ...s, durationSec: Math.min(600, rem) };
        }
        const dur = Math.max(1, Math.min(600, Number((Math.max(1, s.durationSec) * ratio).toFixed(1))));
        acc += dur;
        return { ...s, durationSec: dur };
      });

      return {
        ...prev,
        graphic: { ...prev.graphic, slides: synced },
      };
    }, true);

    setCurrentTime(0);
    setStatusMessage(
      `Escenas sincronizadas exactamente a Pista ${track} (${formatTimecode(targetTotalSec)}).`
    );
  };

  const handleStartBrowserWavCapture = async (source: "tab" | "mic") => {
    if (isCapturingWav) return;
    setCaptureSourceKind(source);
    try {
      const rawStream =
        source === "tab"
          ? await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true })
          : await navigator.mediaDevices.getUserMedia({ audio: true });

      // Stop unnecessary video tracks right away if capturing tab/system audio
      rawStream.getVideoTracks().forEach((t) => t.stop());
      if (rawStream.getAudioTracks().length === 0) {
        rawStream.getTracks().forEach((t) => t.stop());
        setStatusMessage("La pestaña o fuente seleccionada no compartió pista de audio. Marca 'Compartir audio de pestaña'.");
        return;
      }

      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      await ctx.resume();
      const src = ctx.createMediaStreamSource(rawStream);
      const proc = ctx.createScriptProcessor(4096, 2, 2);
      const leftChunks: Float32Array[] = [];
      const rightChunks: Float32Array[] = [];

      proc.onaudioprocess = (ev) => {
        const inBuf = ev.inputBuffer;
        leftChunks.push(new Float32Array(inBuf.getChannelData(0)));
        rightChunks.push(
          new Float32Array(
            inBuf.numberOfChannels > 1 ? inBuf.getChannelData(1) : inBuf.getChannelData(0)
          )
        );
      };

      const silentGain = ctx.createGain();
      silentGain.gain.value = 0;
      src.connect(proc);
      proc.connect(silentGain);
      silentGain.connect(ctx.destination);

      setCaptureSec(0);
      const timerId = window.setInterval(() => setCaptureSec((s) => s + 1), 1000);
      wavCaptureRef.current = {
        stream: rawStream,
        ctx,
        proc,
        leftChunks,
        rightChunks,
        timerId,
      };
      setIsCapturingWav(true);
      setStatusMessage(
        source === "tab"
          ? "Grabando audio del navegador en WAV puro... Pulsa 'Detener WAV' al terminar."
          : "Grabando micrófono en WAV puro... Pulsa 'Detener WAV' al terminar."
      );
    } catch (err: unknown) {
      setStatusMessage(
        err instanceof Error ? err.message : "No se pudo iniciar la captura de audio del navegador."
      );
    }
  };

  const handleStopBrowserWavCapture = async (autoDownload = true) => {
    const cap = wavCaptureRef.current;
    if (!cap) return;
    wavCaptureRef.current = null;
    clearInterval(cap.timerId);
    cap.proc.disconnect();
    cap.stream.getTracks().forEach((t) => t.stop());
    const sampleRate = cap.ctx.sampleRate || 44100;
    await cap.ctx.close().catch(() => {});
    setIsCapturingWav(false);

    const totalSamples = cap.leftChunks.reduce((acc, a) => acc + a.length, 0);
    if (totalSamples === 0) {
      setStatusMessage("No se capturaron muestras de audio.");
      return;
    }

    const left = new Float32Array(totalSamples);
    const right = new Float32Array(totalSamples);
    let offset = 0;
    for (let i = 0; i < cap.leftChunks.length; i++) {
      left.set(cap.leftChunks[i], offset);
      right.set(cap.rightChunks[i], offset);
      offset += cap.leftChunks[i].length;
    }

    const wavBlob = encodePcmChannelsToWavBlob([left, right], sampleRate);
    const fileName = `${slugifyName(project.brief.name, "captura")}-${captureTargetTrack.toLowerCase()}.wav`;
    const wavFile = new File([wavBlob], fileName, { type: "audio/wav" });
    const asset = await onRegisterMedia(wavFile, "audio");

    onUpdateProject(
      (prev) => ({
        ...prev,
        video:
          captureTargetTrack === "A1"
            ? { ...prev.video, audioMediaId: asset.id, audioName: asset.name, voiceMuted: false }
            : { ...prev.video, musicMediaId: asset.id, musicName: asset.name, musicMuted: false },
      }),
      true
    );

    if (autoDownload) {
      downloadBlob(wavBlob, fileName);
    }
    setStatusMessage(
      `WAV puro (${(totalSamples / sampleRate).toFixed(1)}s, ${sampleRate} Hz) guardado en pista ${captureTargetTrack}.`
    );
  };

  const handleExportPureWavMix = async () => {
    if (!audioAsset && !musicAsset) {
      setStatusMessage("Carga o captura audio en A1 o A2 antes de exportar la mezcla WAV.");
      return;
    }
    setStatusMessage("Mezclando pistas a WAV puro 16-bit 44.1kHz...");
    try {
      const wavBlob = await mixAudioTracksToWavBlob({
        voiceFile: !voiceMuted ? audioAsset?.file : undefined,
        voiceVolume: project.video.audioVolume,
        voiceOffsetSec,
        musicFile: !musicMuted ? musicAsset?.file : undefined,
        musicVolume,
        musicOffsetSec,
        totalDurationSec: totalDuration,
      });
      const fileName = `${slugifyName(project.brief.name, "mezcla")}-puro.wav`;
      downloadBlob(wavBlob, fileName);
      setStatusMessage(`Exportado WAV puro descomprimido: ${fileName}`);
    } catch (err: unknown) {
      setStatusMessage(err instanceof Error ? err.message : "No se pudo exportar la mezcla WAV.");
    }
  };

  const handleGenerateVoiceover = async () => {
    setIsGeneratingVoice(true);
    setStatusMessage("Sintetizando locución con Gemini TTS...");
    try {
      const scenes = project.graphic.slides.map((s) => ({
        text: (s.subtitle || s.headline || s.body).trim(),
      }));
      const batchSize = 8;
      const totalBatches = Math.ceil(scenes.length / batchSize);
      const allClips: { index: number; audioBase64: string }[] = [];

      for (let b = 0; b < totalBatches; b++) {
        const start = b * batchSize;
        const slice = scenes.slice(start, start + batchSize);
        setStatusMessage(
          totalBatches > 1
            ? `Locutando bloque ${b + 1} / ${totalBatches} (${start + 1}–${start + slice.length} escenas)...`
            : "Sintetizando locución con Gemini TTS..."
        );
        const res = await fetch("/api/ai/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scenes: slice,
            voiceName: project.video.voiceName,
            style: project.video.voiceStyle,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "No se pudo generar la locución.");
        }
        if (Array.isArray(data.clips)) {
          for (const clip of data.clips) {
            allClips.push({
              index: start + Number(clip.index || 0),
              audioBase64: String(clip.audioBase64),
            });
          }
        }
      }

      const { wavBlob, durationsByIndex } = concatenateWavClips(allClips);
      const wavFile = new File(
        [wavBlob],
        `${slugifyName(project.brief.name, "locucion")}.wav`,
        { type: "audio/wav" }
      );
      const asset = await onRegisterMedia(wavFile, "audio");

      onUpdateProject(
        (prev) => ({
          ...prev,
          graphic: {
            ...prev.graphic,
            slides: prev.graphic.slides.map((s, idx) => ({
              ...s,
              durationSec: durationsByIndex.get(idx) ?? s.durationSec,
            })),
          },
          video: {
            ...prev.video,
            audioMediaId: asset.id,
            audioName: asset.name,
            voiceMuted: false,
          },
        }),
        true
      );
      setStatusMessage(`Locución WAV (${project.graphic.slides.length} escenas) sincronizada en pista A1.`);
    } catch (err: unknown) {
      setStatusMessage(
        err instanceof Error ? err.message : "Error generando locución."
      );
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  const handleRenderVideo = async (directToDisk = false) => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.captureStream || typeof MediaRecorder === "undefined") {
      setStatusMessage("Tu navegador no soporta grabación MediaRecorder de Canvas.");
      return;
    }

    const mime = [
      "video/mp4",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ].find((m) => MediaRecorder.isTypeSupported(m));
    if (!mime) {
      setStatusMessage("No hay códec de vídeo compatible disponible.");
      return;
    }

    const ext = mime.includes("mp4") ? "mp4" : "webm";
    const fileName = `${slugifyName(project.brief.name, "publiforge-video")}.${ext}`;

    // Request File System Access handle immediately on click if directToDisk
    let fileWritable: {
      write: (chunk: Blob) => Promise<void>;
      close: () => Promise<void>;
    } | null = null;

    if (directToDisk && supportsFilePicker) {
      try {
        const picker = (
          window as unknown as {
            showSaveFilePicker: (opts: unknown) => Promise<{
              createWritable: () => Promise<{
                write: (chunk: Blob) => Promise<void>;
                close: () => Promise<void>;
              }>;
            }>;
          }
        ).showSaveFilePicker;
        const handle = await picker({
          suggestedName: fileName,
          types: [
            {
              description: "Archivo de vídeo",
              accept: { [mime.split(";")[0]]: [`.${ext}`] },
            },
          ],
        });
        fileWritable = await handle.createWritable();
      } catch {
        setStatusMessage("Guardado en disco cancelado.");
        return;
      }
    }

    setIsPlaying(false);
    setIsRenderingVideo(true);
    setStatusMessage("Preparando renderizado en tiempo real...");

    let audioCtx: AudioContext | null = null;
    let stream: MediaStream | null = null;
    let tempVoice: HTMLAudioElement | null = null;
    let tempMusic: HTMLAudioElement | null = null;
    let tempBgVideo: HTMLVideoElement | null = null;
    const startTimers: number[] = [];

    try {
      const spec = SOCIAL_FORMATS[project.video.format];
      const renderCanvas = document.createElement("canvas");
      renderCanvas.width = spec.width;
      renderCanvas.height = spec.height;

      stream = renderCanvas.captureStream(project.video.fps);

      const hasVoice = Boolean(audioAsset && !voiceMuted);
      const hasMusic = Boolean(musicAsset && !musicMuted);
      const hasBgAudio = Boolean(bgVideoAsset && !project.video.bgVideoMuted);

      if (hasVoice || hasMusic || hasBgAudio) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        audioCtx = new AC();
        await audioCtx.resume();
        const dest = audioCtx.createMediaStreamDestination();
        const masterComp = audioCtx.createDynamicsCompressor();
        masterComp.threshold.value = -14;
        masterComp.knee.value = 18;
        masterComp.ratio.value = 3.5;
        masterComp.attack.value = 0.005;
        masterComp.release.value = 0.22;
        masterComp.connect(dest);

        if (hasVoice && audioAsset) {
          tempVoice = new Audio(audioAsset.url);
          tempVoice.crossOrigin = "anonymous";
          tempVoice.volume = project.video.audioVolume;
          const src = audioCtx.createMediaElementSource(tempVoice);
          src.connect(masterComp);
        }
        if (hasMusic && musicAsset) {
          tempMusic = new Audio(musicAsset.url);
          tempMusic.crossOrigin = "anonymous";
          tempMusic.volume = musicVolume;
          const mSrc = audioCtx.createMediaElementSource(tempMusic);
          const mDuck = audioCtx.createGain();
          mDuck.gain.value = hasVoice ? 0.62 : 1.0;
          mSrc.connect(mDuck);
          mDuck.connect(masterComp);
        }
        if (bgVideoAsset) {
          tempBgVideo = document.createElement("video");
          tempBgVideo.src = bgVideoAsset.url;
          tempBgVideo.loop = true;
          tempBgVideo.playsInline = true;
          tempBgVideo.muted = project.video.bgVideoMuted;
          if (!project.video.bgVideoMuted) {
            const vSrc = audioCtx.createMediaElementSource(tempBgVideo);
            vSrc.connect(masterComp);
          }
        }
        dest.stream.getAudioTracks().forEach((t) => stream?.addTrack(t));
      } else if (bgVideoAsset) {
        tempBgVideo = document.createElement("video");
        tempBgVideo.src = bgVideoAsset.url;
        tempBgVideo.loop = true;
        tempBgVideo.muted = true;
        tempBgVideo.playsInline = true;
      }

      const chunks: Blob[] = [];
      let diskWriteChain = Promise.resolve();

      const recorder = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 8_000_000,
      });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
          if (fileWritable) {
            const chunk = e.data;
            diskWriteChain = diskWriteChain.then(() => fileWritable!.write(chunk));
          }
        }
      };

      const donePromise = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
        recorder.onerror = () =>
          reject(new Error("Error durante la codificación de vídeo."));
      });

      renderVideoFrame(renderCanvas, project, 0, mediaMap, {
        showSafeZones: false,
        bgVideoEl: tempBgVideo,
      });
      recorder.start(500);

      if (tempVoice) {
        if (voiceOffsetSec > 0) {
          startTimers.push(
            window.setTimeout(() => tempVoice?.play().catch(() => {}), voiceOffsetSec * 1000)
          );
        } else {
          tempVoice.currentTime = Math.max(0, -voiceOffsetSec);
          await tempVoice.play().catch(() => {});
        }
      }
      if (tempMusic) {
        if (musicOffsetSec > 0) {
          startTimers.push(
            window.setTimeout(() => tempMusic?.play().catch(() => {}), musicOffsetSec * 1000)
          );
        } else {
          tempMusic.currentTime = Math.max(0, -musicOffsetSec);
          await tempMusic.play().catch(() => {});
        }
      }
      await tempBgVideo?.play().catch(() => {});

      const start = performance.now();
      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const t = (now - start) / 1000;
          if (t >= totalDuration) {
            resolve();
            return;
          }
          renderVideoFrame(renderCanvas, project, t, mediaMap, {
            showSafeZones: false,
            bgVideoEl: tempBgVideo,
          });
          setStatusMessage(
            `Renderizando ${spec.width}×${spec.height} · ${formatTimecode(t)} / ${formatTimecode(totalDuration)}`
          );
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      recorder.stop();
      const outBlob = await donePromise;
      if (fileWritable) {
        await diskWriteChain;
        await fileWritable.close();
        setStatusMessage(`Vídeo guardado directamente en disco: ${fileName}`);
      } else {
        downloadBlob(outBlob, fileName);
        setStatusMessage(`Vídeo exportado correctamente: ${fileName}`);
      }

      if (renderedUrl) URL.revokeObjectURL(renderedUrl);
      const url = URL.createObjectURL(outBlob);
      setRenderedUrl(url);
      setRenderedFilename(fileName);
    } catch (err: unknown) {
      setStatusMessage(
        err instanceof Error ? err.message : "Fallo al renderizar el vídeo."
      );
    } finally {
      startTimers.forEach((id) => clearTimeout(id));
      tempVoice?.pause();
      tempMusic?.pause();
      tempBgVideo?.pause();
      stream?.getTracks().forEach((t) => t.stop());
      await audioCtx?.close().catch(() => {});
      setIsRenderingVideo(false);
    }
  };

  if (!activeSlide) return null;
  const spec = SOCIAL_FORMATS[project.video.format];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[var(--ui-bg)]">
      {audioAsset && (
        <audio ref={audioElRef} src={audioAsset.url} preload="auto" />
      )}
      {musicAsset && (
        <audio ref={musicElRef} src={musicAsset.url} preload="auto" />
      )}
      {bgVideoAsset && (
        <video
          ref={bgVideoElRef}
          src={bgVideoAsset.url}
          preload="auto"
          loop
          playsInline
          muted={project.video.bgVideoMuted}
          className="hidden"
        />
      )}

      {/* Top Split: Player + Inspector */}
      <div className="flex-1 min-h-0 grid grid-cols-[minmax(0,1fr)_344px]">
        {/* Center Player */}
        <div className="flex flex-col min-w-0 min-h-0">
          <div className="h-10 px-4 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="font-mono-num text-[12px] text-[var(--ui-ink)]">
                {formatTimecode(currentTime)}
              </span>
              <span className="text-[11px] text-[var(--ui-muted)]">/</span>
              <span className="font-mono-num text-[12px] text-[var(--ui-muted)]">
                {formatTimecode(totalDuration)}
              </span>
              <span className="text-[11px] text-[var(--ui-muted)] font-mono-num hidden sm:inline">
                {spec.width}×{spec.height} · {project.video.fps}fps
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSplitSceneAtPlayhead}
                title="Dividir escena activa en el cursor"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5" />
                Dividir escena
              </button>
              <button
                type="button"
                onClick={handleFitScenesToAudio}
                title="Distribuir duración de escenas según pista de audio"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Ajustar al audio
              </button>
              <button
                type="button"
                onClick={() => setShowSafeZones((v) => !v)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                  showSafeZones
                    ? "bg-[var(--ui-surface-2)] text-[var(--ui-ink)] border border-[var(--ui-border)]"
                    : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                Guías
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentTime(0);
                }}
                className="p-1.5 rounded hover:bg-[var(--ui-surface-2)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                title="Detener"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1.5 px-3 py-1 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] hover:bg-white text-[12px] font-medium cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" /> Pausar
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" /> Reproducir
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 p-5 flex items-center justify-center overflow-hidden bg-[var(--ui-bg)]">
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-full w-auto h-auto shadow-2xl border border-[var(--ui-border)] bg-[#0B0C10]"
            />
          </div>
        </div>

        {/* Right Video Inspector */}
        <aside className="border-l border-[var(--ui-border)] bg-[var(--ui-surface)] overflow-y-auto p-4 space-y-4">
          <div className="space-y-2.5">
            <div className="text-[11px] font-medium text-[var(--ui-muted)]">
              Formato de Vídeo
            </div>
            <select
              value={project.video.format}
              onChange={(e) =>
                onUpdateProject(
                  (prev) => ({
                    ...prev,
                    video: {
                      ...prev.video,
                      format: e.target.value as SocialFormatId,
                    },
                  }),
                  true
                )
              }
              className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
            >
              {Object.values(SOCIAL_FORMATS).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label} ({f.width}×{f.height})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 border-t border-[var(--ui-border)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[var(--ui-ink)]">
                Escena {String(safeIndex + 1).padStart(2, "0")} · {activeSlide.role}
              </span>
              <span className="font-mono-num text-[11px] text-[var(--ui-muted)]">
                {activeSlide.durationSec.toFixed(1)}s
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[var(--ui-muted)]">
                <span>Duración escena (s)</span>
                <input
                  type="number"
                  min={0.5}
                  max={600}
                  step={0.5}
                  value={activeSlide.durationSec}
                  onChange={(e) =>
                    patchActiveSlide({ durationSec: Math.max(0.5, Number(e.target.value) || 1) })
                  }
                  className="w-16 h-6 px-1.5 text-right font-mono-num bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                />
              </div>
              <input
                type="range"
                min={0.5}
                max={120}
                step={0.5}
                value={Math.min(120, activeSlide.durationSec)}
                onChange={(e) =>
                  patchActiveSlide({ durationSec: Number(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--ui-muted)]">Movimiento</span>
                <select
                  value={activeSlide.motion}
                  onChange={(e) =>
                    patchActiveSlide({ motion: e.target.value as MotionPresetId })
                  }
                  className="w-full h-8 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  <option value="none">Estático</option>
                  <option value="zoom-in">Zoom In suave</option>
                  <option value="zoom-out">Zoom Out suave</option>
                  <option value="pan-right">Paneo lateral</option>
                  <option value="editorial-rise">Entrada editorial</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-[var(--ui-muted)]">Transición</span>
                <select
                  value={activeSlide.transition}
                  onChange={(e) =>
                    patchActiveSlide({
                      transition: e.target.value as TransitionId,
                    })
                  }
                  className="w-full h-8 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  <option value="fade">Fundido cruzado</option>
                  <option value="cut">Corte directo</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onUpdateProject(
                    (prev) => ({
                      ...prev,
                      graphic: {
                        ...prev.graphic,
                        slides: prev.graphic.slides.map((s) => ({
                          ...s,
                          motion: activeSlide.motion,
                          transition: activeSlide.transition,
                        })),
                      },
                    }),
                    true
                  );
                  setStatusMessage(`Movimiento y transición aplicados a las ${project.graphic.slides.length} escenas.`);
                }}
                className="h-7 px-2 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                Aplicar a todas
              </button>
              <button
                type="button"
                onClick={() => {
                  const cycle: MotionPresetId[] = ["zoom-in", "pan-right", "zoom-out", "editorial-rise"];
                  onUpdateProject(
                    (prev) => ({
                      ...prev,
                      graphic: {
                        ...prev.graphic,
                        slides: prev.graphic.slides.map((s, i) => ({
                          ...s,
                          motion: cycle[i % cycle.length],
                          transition: "fade",
                        })),
                      },
                    }),
                    true
                  );
                  setStatusMessage("Ken Burns alternado aplicado a toda la secuencia.");
                }}
                className="h-7 px-2 text-[10px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-accent)] cursor-pointer"
              >
                Alternar Ken Burns
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--ui-muted)]">
                Texto de subtítulo y locución
              </span>
              <textarea
                rows={2}
                value={activeSlide.subtitle}
                onChange={(e) => patchActiveSlide({ subtitle: e.target.value })}
                placeholder={activeSlide.headline}
                className="w-full p-2 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] resize-none"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
            <div className="text-[11px] font-medium text-[var(--ui-muted)]">
              Subtítulos incrustados
            </div>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-[12px] text-[var(--ui-ink)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.video.burnSubtitles}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      video: { ...prev.video, burnSubtitles: e.target.checked },
                    }))
                  }
                />
                Incrustar en vídeo
              </label>
              <select
                value={project.video.subtitleStyle}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    video: {
                      ...prev.video,
                      subtitleStyle: e.target.value as "bar" | "centered" | "minimal",
                    },
                  }))
                }
                className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="bar">Barra inferior</option>
                <option value="centered">Centrado</option>
                <option value="minimal">Sombra limpia</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadBlob(
                    new Blob([buildSrt(project.graphic.slides)], {
                      type: "text/plain;charset=utf-8",
                    }),
                    `${slugifyName(project.brief.name)}.srt`
                  )
                }
                className="h-7 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                Descargar .SRT
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadBlob(
                    new Blob([buildVtt(project.graphic.slides)], {
                      type: "text/vtt;charset=utf-8",
                    }),
                    `${slugifyName(project.brief.name)}.vtt`
                  )
                }
                className="h-7 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                Descargar .VTT
              </button>
            </div>
          </div>

          {/* A1 Voiceover & A2 Music Mixing */}
          <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
            <div className="text-[11px] font-medium text-[var(--ui-muted)]">
              Pista A1 · Locución y Voz IA
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={project.video.voiceName}
                onChange={(e) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    video: {
                      ...prev.video,
                      voiceName: e.target.value as typeof prev.video.voiceName,
                    },
                  }))
                }
                className="h-8 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
              >
                <option value="Charon">Charon · Grave</option>
                <option value="Kore">Kore · Clara</option>
                <option value="Fenrir">Fenrir · Firme</option>
                <option value="Puck">Puck · Dinámica</option>
                <option value="Zephyr">Zephyr · Serena</option>
              </select>
              <button
                type="button"
                onClick={handleGenerateVoiceover}
                disabled={isGeneratingVoice || isRenderingVideo}
                className="h-8 px-2.5 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                {isGeneratingVoice ? "Generando..." : "Locución WAV"}
              </button>
            </div>

            <select
              value={project.video.voiceStyle || "Documental pausado y claro"}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  video: { ...prev.video, voiceStyle: e.target.value },
                }))
              }
              className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
            >
              <option value="Documental pausado y claro">Dirección: Documental pausado y claro</option>
              <option value="Narración cinematográfica intensa">Dirección: Narración cinematográfica</option>
              <option value="Ritmo ágil y enérgico">Dirección: Ritmo ágil y comercial</option>
              <option value="Audiolibro íntimo y cálido">Dirección: Audiolibro íntimo</option>
              <option value="Comedia rápida y expresiva">Dirección: Comedia Flash rápida</option>
            </select>

            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const asset = await onRegisterMedia(f, "audio");
                onUpdateProject(
                  (prev) => ({
                    ...prev,
                    video: {
                      ...prev.video,
                      audioMediaId: asset.id,
                      audioName: asset.name,
                      voiceMuted: false,
                    },
                  }),
                  true
                );
                e.target.value = "";
              }}
            />
            <input
              ref={musicInputRef}
              type="file"
              accept="audio/*"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const asset = await onRegisterMedia(f, "audio");
                onUpdateProject(
                  (prev) => ({
                    ...prev,
                    video: {
                      ...prev.video,
                      musicMediaId: asset.id,
                      musicName: asset.name,
                      musicMuted: false,
                    },
                  }),
                  true
                );
                e.target.value = "";
              }}
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const asset = await onRegisterMedia(f, "video");
                onUpdateProject(
                  (prev) => ({
                    ...prev,
                    video: {
                      ...prev.video,
                      bgVideoMediaId: asset.id,
                      bgVideoName: asset.name,
                    },
                  }),
                  true
                );
                e.target.value = "";
              }}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                <Upload className="w-3 h-3" /> Cargar A1
              </button>
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                <Film className="w-3 h-3" /> Vídeo fondo
              </button>
            </div>

            {/* Browser / Tab Audio -> Pure WAV Capture */}
            <div className="p-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium text-[var(--ui-accent)] flex items-center gap-1">
                  <Radio className="w-3 h-3" /> Captura Navegador → WAV Puro
                </span>
                <select
                  value={captureTargetTrack}
                  onChange={(e) => setCaptureTargetTrack(e.target.value as "A1" | "A2")}
                  className="h-5 px-1.5 text-[10px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  <option value="A1">Destino A1 (Voz)</option>
                  <option value="A2">Destino A2 (Música)</option>
                </select>
              </div>

              {isCapturingWav ? (
                <button
                  type="button"
                  onClick={() => handleStopBrowserWavCapture(true)}
                  className="w-full h-8 px-2.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold bg-red-600 hover:bg-red-500 text-white rounded cursor-pointer"
                >
                  <Square className="w-3 h-3 fill-current" />
                  Detener ({captureSourceKind === "tab" ? "Pestaña" : "Mic"}) · {captureSec}s → WAV
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleStartBrowserWavCapture("tab")}
                    className="h-7 px-2 flex items-center justify-center gap-1 text-[10px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                    title="Captura el audio de cualquier pestaña del navegador directamente a archivo .WAV sin compresión"
                  >
                    <Radio className="w-3 h-3 text-[var(--ui-accent)]" /> Pestaña → WAV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartBrowserWavCapture("mic")}
                    className="h-7 px-2 flex items-center justify-center gap-1 text-[10px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    <Mic className="w-3 h-3 text-[var(--ui-accent)]" /> Micrófono → WAV
                  </button>
                </div>
              )}
            </div>

            {bgVideoAsset && (
              <div className="flex items-center justify-between text-[11px] text-[var(--ui-muted)] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] px-2.5 py-1.5 rounded">
                <span className="truncate">{bgVideoAsset.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      video: {
                        ...prev.video,
                        bgVideoMediaId: undefined,
                        bgVideoName: undefined,
                      },
                    }))
                  }
                  className="text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer ml-2"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {audioAsset && (
              <div className="space-y-1.5 p-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)]">
                <div className="flex items-center gap-2 text-[11px] text-[var(--ui-muted)]">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        video: { ...prev.video, voiceMuted: !voiceMuted },
                      }))
                    }
                    className="text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                  >
                    {voiceMuted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={project.video.audioVolume}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        video: { ...prev.video, audioVolume: Number(e.target.value) },
                      }))
                    }
                    className="flex-1 studio-slider"
                  />
                  <span className="font-mono-num w-8 text-right">
                    {Math.round(project.video.audioVolume * 100)}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-[var(--ui-muted)]">
                  <span>Desfase A1</span>
                  <input
                    type="number"
                    step={0.1}
                    value={voiceOffsetSec}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        video: {
                          ...prev.video,
                          voiceOffsetSec: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="w-16 h-6 px-1.5 text-right font-mono-num bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* A2 Music Track + Procedural Music Synth */}
          <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Pista A2 · Música de campaña
              </span>
              <button
                type="button"
                onClick={() => setMusicGenOpen((v) => !v)}
                className="text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
              >
                {musicGenOpen ? "Cerrar sintetizador" : "Sintetizador WAV"}
              </button>
            </div>

            {musicGenOpen && (
              <div className="p-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] space-y-2">
                <div className="grid grid-cols-[1fr_72px] gap-2">
                  <select
                    value={musicStyle}
                    onChange={(e) => {
                      const st = e.target.value as MusicStyleId;
                      setMusicStyle(st);
                      setMusicBpm(MUSIC_STYLES[st].bpm);
                    }}
                    className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  >
                    {Object.values(MUSIC_STYLES).map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={60}
                    max={145}
                    value={musicBpm}
                    onChange={(e) => setMusicBpm(Number(e.target.value) || 90)}
                    title="BPM"
                    className="h-7 px-2 font-mono-num text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleGenerateMusic}
                  className="w-full h-7 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                >
                  <Music className="w-3 h-3" />
                  Generar música WAV a A2
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => musicInputRef.current?.click()}
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                {musicAsset ? "Reemplazar WAV/MP3" : "Subir WAV/MP3"}
              </button>
              <button
                type="button"
                onClick={() => setAudioCatalogOpen(true)}
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                <Globe className="w-3 h-3 text-[var(--ui-muted)]" />
                Catálogo Audio CC
              </button>
            </div>

            {musicAsset && (
              <div className="space-y-1.5 p-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)]">
                <div className="flex items-center gap-2 text-[11px] text-[var(--ui-muted)]">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        video: { ...prev.video, musicMuted: !musicMuted },
                      }))
                    }
                    className="text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                  >
                    {musicMuted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={musicVolume}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        video: { ...prev.video, musicVolume: Number(e.target.value) },
                      }))
                    }
                    className="flex-1 studio-slider"
                  />
                  <span className="font-mono-num w-8 text-right">
                    {Math.round(musicVolume * 100)}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-[var(--ui-muted)]">
                  <span>Desfase A2 (seg)</span>
                  <input
                    type="number"
                    step={0.1}
                    value={musicOffsetSec}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        video: {
                          ...prev.video,
                          musicOffsetSec: Number(e.target.value) || 0,
                        },
                      }))
                    }
                    className="w-16 h-6 px-1.5 text-right font-mono-num bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
            <button
              type="button"
              onClick={() => handleRenderVideo(false)}
              disabled={isRenderingVideo}
              className="w-full h-9 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] rounded disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {isRenderingVideo ? "Renderizando vídeo..." : "Renderizar y descargar vídeo"}
            </button>

            {supportsFilePicker && (
              <button
                type="button"
                onClick={() => handleRenderVideo(true)}
                disabled={isRenderingVideo}
                className="w-full h-8 flex items-center justify-center gap-2 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] rounded disabled:opacity-40 cursor-pointer"
              >
                <HardDrive className="w-3.5 h-3.5" />
                Guardar directo en disco (Largo / 2h+)
              </button>
            )}

            <button
              type="button"
              onClick={handleExportPureWavMix}
              disabled={isRenderingVideo || (!audioAsset && !musicAsset)}
              className="w-full h-8 flex items-center justify-center gap-2 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] rounded disabled:opacity-40 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Exportar Mezcla Audio WAV Puro (A1+A2)
            </button>

            {renderedUrl && (
              <div className="space-y-1.5 pt-1">
                <video
                  src={renderedUrl}
                  controls
                  playsInline
                  className="w-full rounded border border-[var(--ui-border)] bg-black"
                />
                <a
                  href={renderedUrl}
                  download={renderedFilename}
                  className="block text-center text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                >
                  Guardar {renderedFilename}
                </a>
              </div>
            )}

            {statusMessage && (
              <p className="text-[11px] text-[var(--ui-muted)] leading-relaxed">
                {statusMessage}
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Bottom Multi-Track Timeline */}
      <section className="h-[258px] shrink-0 border-t border-[var(--ui-border)] bg-[var(--ui-surface)] flex flex-col">
        {/* Scene CRUD Toolbar */}
        <div className="h-9 px-3 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAddScene}
              className="h-6 px-2 flex items-center gap-1 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] font-semibold cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Añadir escena
            </button>
            <button
              type="button"
              onClick={() => handleAddBatchScenes(5)}
              className="h-6 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-accent)] cursor-pointer"
              title="Añadir 5 escenas seguidas para vídeos largos"
            >
              +5 Esc.
            </button>
            <button
              type="button"
              onClick={() => handleAddBatchScenes(25)}
              className="h-6 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-accent)] cursor-pointer"
              title="Añadir 25 escenas para documentales o audiolibros de 1h–2h+"
            >
              +25 Esc.
            </button>
            <button
              type="button"
              onClick={handleDuplicateScene}
              className="h-6 px-2 flex items-center gap-1 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] cursor-pointer"
            >
              <Copy className="w-3 h-3" /> Duplicar
            </button>
            <button
              type="button"
              onClick={() => handleMoveScene(-1)}
              disabled={safeIndex === 0}
              className="h-6 px-1.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] disabled:opacity-35 cursor-pointer"
              title="Mover escena antes"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => handleMoveScene(1)}
              disabled={safeIndex >= project.graphic.slides.length - 1}
              className="h-6 px-1.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] disabled:opacity-35 cursor-pointer"
              title="Mover escena después"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            {project.graphic.slides.length > 1 && (
              <button
                type="button"
                onClick={handleDeleteScene}
                className="h-6 px-2 flex items-center gap-1 rounded bg-[var(--ui-surface-2)] hover:border-red-500/60 border border-[var(--ui-border)] text-[var(--ui-ink)] hover:text-red-400 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Eliminar
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAutoDurationByWords}
              className="h-6 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] cursor-pointer"
              title="Calcula la duración de cada escena según las palabras de su subtítulo/guión"
            >
              Ritmo Voz
            </button>
            {(audioAsset || musicAsset) && (
              <button
                type="button"
                onClick={() => handleSyncScenesToAudioDuration(audioAsset ? "A1" : "A2")}
                className="h-6 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] cursor-pointer"
                title="Ajusta proporcionalmente todas las escenas a la duración exacta de Pista A1/A2 (incluyendo 1h-2h+)"
              >
                Ajustar Escenas a {audioAsset ? "A1" : "A2"}
              </button>
            )}
            <button
              type="button"
              onClick={handleImportNarraForgeScenes}
              className="h-6 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] cursor-pointer"
            >
              Importar Capítulos NarraForge
            </button>
            <span className="font-mono-num text-[10px] text-[var(--ui-muted)]">
              {project.graphic.slides.length} escenas · Total {formatTimecode(totalDuration)}
            </span>
          </div>
        </div>

        <div
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const labelOffset = 92;
            const trackW = Math.max(100, rect.width - labelOffset);
            const ratio = Math.max(
              0,
              Math.min(1, (e.clientX - rect.left - labelOffset) / trackW)
            );
            setCurrentTime(ratio * totalDuration);
          }}
          className="h-7 border-b border-[var(--ui-border)] flex items-center cursor-pointer select-none"
        >
          <div className="w-[92px] shrink-0 px-3 text-[10px] font-mono-num text-[var(--ui-muted)] border-r border-[var(--ui-border)] h-full flex items-center">
            TIMECODE
          </div>
          <div className="flex-1 h-full relative flex items-center justify-between px-3 text-[10px] font-mono-num text-[var(--ui-muted)]">
            {[0, 0.25, 0.5, 0.75, 1].map((f) => (
              <span key={f}>{formatTimecode(totalDuration * f)}</span>
            ))}
            <div
              className="absolute top-0 bottom-0 w-[1.5px] bg-[var(--ui-accent)] pointer-events-none"
              style={{
                left: `${Math.min(100, (currentTime / totalDuration) * 100)}%`,
              }}
            />
          </div>
        </div>

        <div className="flex-1 relative divide-y divide-[var(--ui-border)]">
          {/* Track V1: Scenes */}
          <div className="h-14 flex items-center">
            <div className="w-[92px] shrink-0 px-3 text-[11px] font-medium text-[var(--ui-muted)] border-r border-[var(--ui-border)] h-full flex items-center">
              V1 · Escenas
            </div>
            <div className="flex-1 h-full p-1.5 flex gap-1 relative overflow-x-auto">
              {timeline.map((seg, idx) => {
                const widthPct = (seg.duration / totalDuration) * 100;
                const active = idx === safeIndex;
                return (
                  <button
                    key={seg.slide.id}
                    type="button"
                    onClick={() => {
                      onSelectSlide(idx);
                      setCurrentTime(seg.start);
                    }}
                    style={{ width: `${widthPct}%`, minWidth: timeline.length > 12 ? "76px" : undefined }}
                    className={`h-full shrink-0 px-2 rounded-sm flex flex-col justify-center text-left overflow-hidden border transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                        : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:border-[var(--ui-muted)]"
                    }`}
                  >
                    <span className="text-[11px] font-medium truncate">
                      {String(idx + 1).padStart(2, "0")} · {seg.slide.role}
                    </span>
                    <span className="font-mono-num text-[10px] opacity-70">
                      {seg.duration.toFixed(1)}s
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Track T1: Subtitles */}
          <div className="h-10 flex items-center">
            <div className="w-[92px] shrink-0 px-3 text-[11px] text-[var(--ui-muted)] border-r border-[var(--ui-border)] h-full flex items-center">
              T1 · Subs
            </div>
            <div className="flex-1 h-full p-1 flex gap-1 overflow-x-auto">
              {timeline.map((seg) => (
                <div
                  key={seg.slide.id}
                  style={{ width: `${(seg.duration / totalDuration) * 100}%`, minWidth: timeline.length > 12 ? "76px" : undefined }}
                  className="h-full shrink-0 px-2 rounded-sm bg-[var(--ui-surface-2)] border border-[var(--ui-border)] flex items-center overflow-hidden"
                >
                  <span className="text-[10px] text-[var(--ui-muted)] truncate">
                    {seg.slide.subtitle || seg.slide.headline}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Track A1: Voice */}
          <div className="h-10 flex items-center">
            <div className="w-[92px] shrink-0 px-3 text-[11px] text-[var(--ui-muted)] border-r border-[var(--ui-border)] h-full flex items-center">
              A1 · Voz
            </div>
            <div className="flex-1 h-full p-1 flex items-center">
              {audioAsset ? (
                <div className="w-full h-full px-3 rounded-sm bg-[var(--ui-surface-2)] border border-[var(--ui-border)] flex items-center justify-between text-[11px] text-[var(--ui-ink)]">
                  <span className="truncate">
                    {audioAsset.name} {voiceMuted ? "(Silenciada)" : ""}
                  </span>
                  <span className="font-mono-num text-[10px] text-[var(--ui-muted)]">
                    {Math.round(project.video.audioVolume * 100)}%
                    {voiceOffsetSec !== 0 ? ` · ${voiceOffsetSec > 0 ? "+" : ""}${voiceOffsetSec}s` : ""}
                  </span>
                </div>
              ) : (
                <div className="w-full h-full px-3 rounded-sm border border-dashed border-[var(--ui-border)] flex items-center text-[11px] text-[var(--ui-muted)]">
                  Sin locución A1 — genera con Gemini TTS o carga WAV/MP3
                </div>
              )}
            </div>
          </div>

          {/* Track A2: Music */}
          <div className="h-10 flex items-center">
            <div className="w-[92px] shrink-0 px-3 text-[11px] text-[var(--ui-muted)] border-r border-[var(--ui-border)] h-full flex items-center">
              A2 · Música
            </div>
            <div className="flex-1 h-full p-1 flex items-center">
              {musicAsset ? (
                <div className="w-full h-full px-3 rounded-sm bg-[var(--ui-surface-2)] border border-[var(--ui-border)] flex items-center justify-between text-[11px] text-[var(--ui-ink)]">
                  <span className="truncate">
                    {musicAsset.name} {musicMuted ? "(Silenciada)" : ""}
                  </span>
                  <span className="font-mono-num text-[10px] text-[var(--ui-muted)]">
                    {Math.round(musicVolume * 100)}%
                    {musicOffsetSec !== 0 ? ` · ${musicOffsetSec > 0 ? "+" : ""}${musicOffsetSec}s` : ""}
                  </span>
                </div>
              ) : (
                <div className="w-full h-full px-3 rounded-sm border border-dashed border-[var(--ui-border)] flex items-center text-[11px] text-[var(--ui-muted)]">
                  Sin música A2 — abre el sintetizador WAV o carga una pista
                </div>
              )}
            </div>
          </div>

          {/* Global Playhead Line */}
          <div className="absolute top-0 bottom-0 left-[92px] right-0 pointer-events-none">
            <div
              className="absolute top-0 bottom-0 w-[1.5px] bg-[var(--ui-accent)]"
              style={{
                left: `${Math.min(100, (currentTime / totalDuration) * 100)}%`,
              }}
            />
          </div>
        </div>
      </section>

      <OpenverseModal
        open={audioCatalogOpen}
        mode="audio"
        defaultSource="audio"
        onClose={() => setAudioCatalogOpen(false)}
        onRegisterMedia={(f, k) => onRegisterMedia(f, k === "audio" ? "audio" : "video")}
        onSelectAsset={(asset) => {
          onUpdateProject((prev) => ({
            ...prev,
            video: {
              ...prev.video,
              musicMediaId: asset.id,
              musicName: asset.name,
              musicMuted: false,
            },
          }), true);
          setStatusMessage(`Pista A2 cargada desde Openverse Audio: ${asset.name}`);
        }}
      />
    </div>
  );
}

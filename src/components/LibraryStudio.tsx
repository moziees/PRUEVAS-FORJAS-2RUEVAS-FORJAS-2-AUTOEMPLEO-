import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Box,
  Check,
  FileText,
  Gamepad2,
  Globe,
  Grid2x2,
  Image,
  Layers,
  Music,
  Play,
  Plus,
  Search,
  Volume2,
  Zap,
} from "lucide-react";
import { gameAudio } from "../engine/gameAudio";
import {
  CALICO_ACTOR_LIBRARY,
  CALICO_SKIT_LIBRARY,
  CAMPAIGN_2D_PACKS,
  COMIC_ACTOR_LIBRARY,
  COMIC_BUBBLE_LIBRARY,
  GRAPHIC_TEMPLATE_LIBRARY,
  MOTOR_WEB_LIBRARY,
  MUNDO_ASSET_LIBRARY,
  MUSIC_LOOP_LIBRARY,
  NARRA_ASSET_LIBRARY,
  OFICIO_GAME_LIBRARY,
  PREFAB_3D_LIBRARY,
  SFX_LIBRARY,
  SPRITE_2D_LIBRARY,
  STAMP_2D_LIBRARY,
  buildDefaultSongTracks,
  buildSlideFromTemplate,
  type Prefab3DCategory,
  type Sprite2DCategory,
} from "../data/forgeLibraries";
import {
  defaultCalicoEpisode,
  defaultForgeSuite,
  defaultGame3D,
  defaultPixel2D,
  defaultScene3D,
  uid,
} from "../data/presets";
import type { Pixel2DSprite, PubliForgeProject, StudioMode } from "../types/studio";

interface LibraryStudioProps {
  project: PubliForgeProject;
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  onNavigateStudio: (mode: StudioMode) => void;
}

type LibrarySection =
  | "all"
  | "prefabs3d"
  | "pixel2d"
  | "audio"
  | "comic"
  | "narrative"
  | "publish";

const SECTIONS: { id: LibrarySection; label: string }[] = [
  { id: "all", label: "Todas las Bibliotecas" },
  { id: "prefabs3d", label: "Prefabs 3D" },
  { id: "pixel2d", label: "Sprites & Niveles 2D" },
  { id: "audio", label: "Audio, Música & SFX" },
  { id: "comic", label: "Cómic & Animación 2D" },
  { id: "narrative", label: "Narrativa, Quests & Lore" },
  { id: "publish", label: "Gráfica, Web & GDD" },
];

export function SpriteThumb({
  sprite,
  size = 48,
}: {
  sprite: Pixel2DSprite;
  size?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingEnabled = false;
    const frame = sprite.frames[0]?.pixels || [];
    const grid = sprite.size || 16;
    const cell = cv.width / grid;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const col = frame[r * grid + c];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(
          Math.floor(c * cell),
          Math.floor(r * cell),
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }, [sprite]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className="rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] shrink-0"
      style={{ imageRendering: "pixelated" }}
    />
  );
}

const TILE_PREVIEW_COLORS: Record<number, string> = {
  0: "transparent",
  1: "#475569",
  2: "#38BDF8",
  3: "#EF4444",
  4: "#FACC15",
  5: "#F97316",
  6: "#22C55E",
  7: "#A855F7",
  8: "#F43F5E",
  9: "#FB923C",
  10: "#14B8A6",
  11: "#EC4899",
  12: "#EAB308",
  13: "#DC2626",
  14: "#CBD5E1",
};

export function StampPreview({
  cols,
  rows,
  tiles,
  width = 140,
  height = 56,
}: {
  cols: number;
  rows: number;
  tiles: number[];
  width?: number;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#0B1220";
    ctx.fillRect(0, 0, cv.width, cv.height);
    const cw = cv.width / Math.max(1, cols);
    const ch = cv.height / Math.max(1, rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const t = tiles[r * cols + c] || 0;
        if (!t) continue;
        ctx.fillStyle = TILE_PREVIEW_COLORS[t] || "#94A3B8";
        ctx.fillRect(c * cw, r * ch, Math.ceil(cw), Math.ceil(ch));
      }
    }
  }, [cols, rows, tiles]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="w-full rounded border border-[var(--ui-border)]"
      style={{ imageRendering: "pixelated" }}
    />
  );
}

export function LibraryStudio({
  project,
  onUpdateProject,
  onNavigateStudio,
}: LibraryStudioProps) {
  const [section, setSection] = useState<LibrarySection>("all");
  const [search, setSearch] = useState("");
  const [prefab3DCat, setPrefab3DCat] = useState<"Todas" | Prefab3DCategory>("Todas");
  const [sprite2DCat, setSprite2DCat] = useState<"Todas" | Sprite2DCategory>("Todas");
  const [notice, setNotice] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  const spriteTemplates = useMemo(
    () => SPRITE_2D_LIBRARY.map((entry) => ({ entry, sprite: entry.build() })),
    []
  );

  const q = search.trim().toLowerCase();

  const markAdded = (id: string, message: string) => {
    setAddedIds((prev) => ({ ...prev, [id]: true }));
    setNotice(message);
    window.setTimeout(() => {
      setAddedIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 1800);
  };

  // --- Action Handlers ---
  const handleAddPrefab3D = (id: string) => {
    const entry = PREFAB_3D_LIBRARY.find((p) => p.id === id);
    if (!entry) return;
    const spread = (Math.random() - 0.5) * 8;
    const spreadZ = (Math.random() - 0.5) * 8;
    const pieces = entry.build({ x: spread, y: 0, z: spreadZ });
    onUpdateProject((prev) => {
      const s3d = prev.scene3d || defaultScene3D();
      const baseGame = s3d.gameSpec || defaultGame3D();
      return {
        ...prev,
        scene3d: {
          ...s3d,
          customObjects: [...s3d.customObjects, ...pieces],
          gameSpec: {
            ...baseGame,
            includeCustomObjects: true,
          },
        },
      };
    }, true);
    markAdded(id, `Prefab "${entry.name}" añadido a Escena 3D y UltraForge.`);
  };

  const handleAddSprite2D = (id: string) => {
    const found = spriteTemplates.find((s) => s.entry.id === id);
    if (!found) return;
    const fresh = found.entry.build();
    onUpdateProject((prev) => {
      const p2 = prev.pixel2d || defaultPixel2D();
      return {
        ...prev,
        pixel2d: {
          ...p2,
          sprites: [...p2.sprites, fresh],
          activeSpriteId: fresh.id,
        },
      };
    }, true);
    markAdded(id, `Sprite "${found.entry.name}" añadido a Pixel 2D y ArtForge.`);
  };

  const handleApplyStamp2D = (id: string) => {
    const stamp = STAMP_2D_LIBRARY.find((s) => s.id === id);
    if (!stamp) return;
    onUpdateProject((prev) => {
      const p2 = prev.pixel2d || defaultPixel2D();
      const levels = p2.levels && p2.levels.length > 0 ? p2.levels : [
        {
          id: uid("lvl"),
          name: "Nivel 1",
          gridCols: p2.gridCols,
          gridRows: p2.gridRows,
          tiles: [...p2.tiles],
          spawn: { ...p2.spawn },
          parallaxTheme: p2.parallaxTheme,
          bgColor: p2.bgColor,
          solidColor: p2.solidColor,
          accentColor: p2.accentColor,
        },
      ];
      const lvlIdx = Math.min(p2.activeLevelIdx ?? 0, levels.length - 1);
      const current = levels[lvlIdx];
      const nextTiles = [...current.tiles];
      const startCol = Math.max(
        1,
        Math.min(current.gridCols - stamp.cols - 1, (current.spawn?.col ?? 2) + 4)
      );
      const startRow = Math.max(
        0,
        Math.min(current.gridRows - stamp.rows, current.gridRows - stamp.rows - 1)
      );
      for (let r = 0; r < stamp.rows; r++) {
        for (let c = 0; c < stamp.cols; c++) {
          const t = stamp.tiles[r * stamp.cols + c];
          const tc = startCol + c;
          const tr = startRow + r;
          if (tc >= 0 && tc < current.gridCols && tr >= 0 && tr < current.gridRows) {
            nextTiles[tr * current.gridCols + tc] = t;
          }
        }
      }
      const nextLevels = levels.map((lv, i) =>
        i === lvlIdx ? { ...lv, tiles: nextTiles } : lv
      );
      return {
        ...prev,
        pixel2d: {
          ...p2,
          tiles: nextTiles,
          levels: nextLevels,
        },
      };
    }, true);
    markAdded(id, `Estructura "${stamp.name}" estampada en el nivel 2D activo.`);
  };

  const handleLoadCampaign2D = (id: string) => {
    const pack = CAMPAIGN_2D_PACKS.find((c) => c.id === id);
    if (!pack) return;
    onUpdateProject((prev) => {
      const p2 = prev.pixel2d || defaultPixel2D();
      const first = pack.levels[0];
      return {
        ...prev,
        pixel2d: {
          ...p2,
          mode: pack.mode,
          title: pack.title,
          levels: pack.levels.map((l) => ({ ...l, tiles: [...l.tiles] })),
          activeLevelIdx: 0,
          gridCols: first.gridCols,
          gridRows: first.gridRows,
          tiles: [...first.tiles],
          spawn: { ...first.spawn },
          parallaxTheme: first.parallaxTheme ?? p2.parallaxTheme,
          bgColor: first.bgColor ?? p2.bgColor,
          solidColor: first.solidColor ?? p2.solidColor,
          accentColor: first.accentColor ?? p2.accentColor,
          rpgDialogues: [...pack.rpgDialogues],
          lifecycle: { ...pack.lifecycle },
        },
      };
    }, true);
    markAdded(id, `Campaña "${pack.name}" cargada con sus ${pack.levels.length} niveles.`);
  };

  const handleLoadMusicLoop = (id: string) => {
    const loop = MUSIC_LOOP_LIBRARY.find((m) => m.id === id);
    if (!loop) return;
    onUpdateProject((prev) => {
      const forges = prev.forges || defaultForgeSuite();
      const s3d = prev.scene3d || defaultScene3D();
      const gameSpec = s3d.gameSpec || defaultGame3D();
      return {
        ...prev,
        scene3d: {
          ...s3d,
          gameSpec: {
            ...gameSpec,
            musicPreset: loop.gamePreset,
          },
        },
        forges: {
          ...forges,
          music: {
            ...forges.music,
            title: loop.name,
            style: loop.style,
            bpm: loop.bpm,
            tracks: buildDefaultSongTracks(loop.tracksPattern, forges.music.tracks),
          },
        },
      };
    }, true);
    markAdded(id, `Tema "${loop.name}" (${loop.bpm} BPM) cargado en Música y UltraForge 3D.`);
  };

  const handleAddComicActor = (id: string) => {
    const entry = COMIC_ACTOR_LIBRARY.find((a) => a.id === id);
    if (!entry) return;
    onUpdateProject((prev) => {
      const panels = prev.webtoon.panels.map((p, idx) =>
        idx === 0 ? { ...p, actors: [...(p.actors || []), entry.build()] } : p
      );
      return {
        ...prev,
        webtoon: {
          ...prev.webtoon,
          panels,
        },
      };
    }, true);
    markAdded(id, `Actor "${entry.label}" añadido a la viñeta 1 de Webtoon.`);
  };

  const handleAddComicBubble = (id: string) => {
    const entry = COMIC_BUBBLE_LIBRARY.find((b) => b.id === id);
    if (!entry) return;
    onUpdateProject((prev) => {
      const panels = prev.webtoon.panels.map((p, idx) =>
        idx === 0 ? { ...p, bubbles: [...p.bubbles, entry.build()] } : p
      );
      return {
        ...prev,
        webtoon: {
          ...prev.webtoon,
          panels,
        },
      };
    }, true);
    markAdded(id, `Elemento "${entry.label}" añadido a Webtoon.`);
  };

  const handleAddCalicoActor = (idx: number) => {
    const tpl = CALICO_ACTOR_LIBRARY[idx];
    if (!tpl) return;
    onUpdateProject((prev) => {
      const forges = prev.forges || defaultForgeSuite();
      const cal = forges.calicoforge || defaultCalicoEpisode();
      return {
        ...prev,
        forges: {
          ...forges,
          calicoforge: {
            ...cal,
            characters: [...cal.characters, { id: uid("cal_c"), ...tpl }],
          },
        },
      };
    }, true);
    markAdded(`cal-act-${idx}`, `Personaje "${tpl.name}" añadido a CalicoForge.`);
  };

  const handleAddCalicoSkit = (idx: number) => {
    const tpl = CALICO_SKIT_LIBRARY[idx];
    if (!tpl) return;
    onUpdateProject((prev) => {
      const forges = prev.forges || defaultForgeSuite();
      const cal = forges.calicoforge || defaultCalicoEpisode();
      return {
        ...prev,
        forges: {
          ...forges,
          calicoforge: {
            ...cal,
            skits: [...cal.skits, { id: uid("cal_s"), ...tpl }],
          },
        },
      };
    }, true);
    markAdded(`cal-skit-${idx}`, `Escena "${tpl.title}" añadida a CalicoForge.`);
  };

  const handleAddNarraItem = (id: string) => {
    const entry = NARRA_ASSET_LIBRARY.find((n) => n.id === id);
    if (!entry) return;
    onUpdateProject((prev) => {
      const forges = prev.forges || defaultForgeSuite();
      const narra = forges.narraforge;
      const p2 = prev.pixel2d || defaultPixel2D();
      const s3d = prev.scene3d || defaultScene3D();
      const gameSpec = s3d.gameSpec || defaultGame3D();
      const nextScenes = entry.scene
        ? [...narra.scenes, { id: uid("sc"), ...entry.scene }]
        : narra.scenes;
      const nextChars = entry.character
        ? [...narra.characters, { id: uid("ch"), ...entry.character }]
        : narra.characters;
      return {
        ...prev,
        forges: {
          ...forges,
          narraforge: {
            ...narra,
            scenes: nextScenes,
            characters: nextChars,
          },
        },
        pixel2d: entry.rpgLine
          ? { ...p2, rpgDialogues: [...(p2.rpgDialogues ?? []), entry.rpgLine] }
          : p2,
        scene3d: entry.rpgLine
          ? {
              ...s3d,
              gameSpec: {
                ...gameSpec,
                dialogueLines: [...(gameSpec.dialogueLines || []), entry.rpgLine],
              },
            }
          : s3d,
      };
    }, true);
    markAdded(id, `"${entry.name}" añadido a NarraForge y diálogos del juego.`);
  };

  const handleAddMundoEntry = (idx: number) => {
    const item = MUNDO_ASSET_LIBRARY[idx];
    if (!item) return;
    onUpdateProject((prev) => {
      const forges = prev.forges || defaultForgeSuite();
      return {
        ...prev,
        forges: {
          ...forges,
          mundo: {
            ...forges.mundo,
            entries: [
              ...forges.mundo.entries,
              { id: uid("mundo"), status: "integrado", ...item },
            ],
          },
        },
      };
    }, true);
    markAdded(`mundo-${idx}`, `"${item.name}" guardado en MundoForge.`);
  };

  const handleAddGraphicSlide = (id: string) => {
    const tpl = GRAPHIC_TEMPLATE_LIBRARY.find((g) => g.id === id);
    if (!tpl) return;
    const slide = buildSlideFromTemplate(tpl);
    onUpdateProject((prev) => ({
      ...prev,
      graphic: {
        ...prev.graphic,
        palette: tpl.palette,
        slides: [...prev.graphic.slides, slide],
      },
    }), true);
    markAdded(id, `Plantilla "${tpl.name}" añadida a Forja Gráfica.`);
  };

  const handleApplyMotorTemplate = (id: string) => {
    const tpl = MOTOR_WEB_LIBRARY.find((m) => m.id === id);
    if (!tpl) return;
    onUpdateProject((prev) => {
      const forges = prev.forges || defaultForgeSuite();
      return {
        ...prev,
        forges: {
          ...forges,
          motor: { ...tpl.data },
        },
      };
    }, true);
    markAdded(id, `WebApp "${tpl.label}" cargada en MotorForge.`);
  };

  const handleApplyOficioTemplate = (id: string) => {
    const tpl = OFICIO_GAME_LIBRARY.find((o) => o.id === id);
    if (!tpl) return;
    onUpdateProject((prev) => {
      const forges = prev.forges || defaultForgeSuite();
      return {
        ...prev,
        forges: {
          ...forges,
          oficio: tpl.build(prev),
        },
      };
    }, true);
    markAdded(id, `Documento "${tpl.label}" generado en OficioForge.`);
  };

  const matchesQuery = (...fields: (string | undefined)[]) => {
    if (!q) return true;
    return fields.some((f) => f && f.toLowerCase().includes(q));
  };

  const filteredPrefabs3D = PREFAB_3D_LIBRARY.filter(
    (p) =>
      (prefab3DCat === "Todas" || p.category === prefab3DCat) &&
      matchesQuery(p.name, p.category, p.description)
  );

  const filteredSprites2D = spriteTemplates.filter(
    ({ entry }) =>
      (sprite2DCat === "Todas" || entry.category === sprite2DCat) &&
      matchesQuery(entry.name, entry.category)
  );

  const filteredStamps2D = STAMP_2D_LIBRARY.filter((s) =>
    matchesQuery(s.name, s.description)
  );

  const filteredCampaigns2D = CAMPAIGN_2D_PACKS.filter((c) =>
    matchesQuery(c.name, c.description, c.title)
  );

  const filteredSfx = SFX_LIBRARY.filter((s) =>
    matchesQuery(s.label, s.category, s.description)
  );

  const filteredLoops = MUSIC_LOOP_LIBRARY.filter((l) =>
    matchesQuery(l.name, l.style, l.mood)
  );

  const filteredComicActors = COMIC_ACTOR_LIBRARY.filter((a) =>
    matchesQuery(a.label, a.role)
  );

  const filteredComicBubbles = COMIC_BUBBLE_LIBRARY.filter((b) =>
    matchesQuery(b.label)
  );

  const filteredNarra = NARRA_ASSET_LIBRARY.filter((n) =>
    matchesQuery(n.name, n.category, n.description)
  );

  const filteredMundo = MUNDO_ASSET_LIBRARY.filter((m) =>
    matchesQuery(m.name, m.kind, m.lore, m.value)
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[var(--ui-bg)] text-[var(--ui-ink)] p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header & Search */}
        <section className="p-5 rounded-lg bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-widest text-[var(--ui-accent)]">
              BIBLIOTECA MAESTRA DE RECURSOS · TODAS LAS FORJAS
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Prefabs 3D, Sprites 2D, Stamps de Nivel, Audio, Cómic, Lore y Plantillas
            </h1>
            <p className="text-[12px] text-[var(--ui-muted)]">
              Inserta recursos listos directamente en tu proyecto activo y combínalos en cualquier motor sin empezar de cero.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--ui-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar vehículos, jefes, loops, NPCs..."
                className="h-9 w-64 pl-8 pr-3 rounded-md bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[12px] text-[var(--ui-ink)] placeholder:text-[var(--ui-muted)] focus:outline-none focus:border-[var(--ui-accent)]"
              />
            </div>
          </div>
        </section>

        {notice && (
          <div className="px-4 py-2.5 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-accent)] text-[12px] flex items-center justify-between gap-3">
            <span className="font-medium text-[var(--ui-ink)]">{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`h-8 px-3 rounded text-[12px] font-medium border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                section === s.id
                  ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] border-[var(--ui-accent)] font-semibold"
                  : "bg-[var(--ui-surface)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* 1. PREFABS 3D */}
        {(section === "all" || section === "prefabs3d") && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-2">
              <div className="flex items-center gap-2">
                <Box className="w-4 h-4 text-[var(--ui-accent)]" />
                <h2 className="font-display text-[17px] font-bold">
                  Prefabs 3D Multi-Pieza ({filteredPrefabs3D.length})
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(["Todas", "Vehículos", "Personajes & Jefes", "Arquitectura", "Naturaleza", "Armas & Botín"] as const).map(
                  (c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setPrefab3DCat(c)}
                      className={`h-7 px-2.5 rounded text-[11px] border whitespace-nowrap cursor-pointer ${
                        prefab3DCat === c
                          ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)] font-semibold"
                          : "bg-transparent border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                      }`}
                    >
                      {c}
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => onNavigateStudio("ultraforge")}
                  className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] hover:border-[var(--ui-accent)] flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  Ir a UltraForge 3D <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredPrefabs3D.map((prefab) => {
                const sample = prefab.build();
                const isAdded = !!addedIds[prefab.id];
                return (
                  <div
                    key={prefab.id}
                    className="p-3.5 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-[var(--ui-accent)]">
                          {prefab.category} · {sample.length} piezas
                        </span>
                        <span
                          className="w-3.5 h-3.5 rounded-sm border border-[var(--ui-border)] shrink-0"
                          style={{ backgroundColor: prefab.accent }}
                        />
                      </div>
                      <div className="text-[14px] font-semibold">{prefab.name}</div>
                      <p className="text-[11px] text-[var(--ui-muted)] leading-snug">
                        {prefab.description}
                      </p>
                      <div className="text-[10px] font-mono text-[var(--ui-muted)]">
                        Mallas: {sample.slice(0, 4).map((p) => p.kind).join(" · ")}
                        {sample.length > 4 ? ` +${sample.length - 4}` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddPrefab3D(prefab.id)}
                      className="h-8 px-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      {isAdded ? "Añadido a Escena 3D" : "Añadir a Escena / Juego 3D"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 2. SPRITES 2D, STAMPS Y CAMPAÑAS */}
        {(section === "all" || section === "pixel2d") && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-2">
              <div className="flex items-center gap-2">
                <Grid2x2 className="w-4 h-4 text-[var(--ui-accent)]" />
                <h2 className="font-display text-[17px] font-bold">
                  Sprites 2D Animados ({filteredSprites2D.length}), Estructuras ({filteredStamps2D.length}) y Campañas ({filteredCampaigns2D.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateStudio("pixel2d")}
                className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] hover:border-[var(--ui-accent)] flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                Abrir Pixel 2D <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["Todas", "Héroes & Aliados", "Enemigos & Jefes", "Vehículos & Naves", "Objetos & Botín", "Mascotas & Entorno"] as const).map(
                (c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSprite2DCat(c)}
                    className={`h-7 px-2.5 rounded text-[11px] border whitespace-nowrap cursor-pointer ${
                      sprite2DCat === c
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)] font-semibold"
                        : "bg-transparent border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    {c}
                  </button>
                )
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {filteredSprites2D.map(({ entry, sprite }) => {
                const isAdded = !!addedIds[entry.id];
                return (
                  <div
                    key={entry.id}
                    className="p-3 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SpriteThumb sprite={sprite} size={46} />
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold truncate">{entry.name}</div>
                        <div className="text-[10px] font-mono text-[var(--ui-muted)] truncate">
                          {entry.category} · {sprite.frames.length}f
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddSprite2D(entry.id)}
                      className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] font-medium shrink-0 cursor-pointer"
                    >
                      {isAdded ? "Listo" : "+ Sprite"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
              {filteredStamps2D.map((stamp) => {
                const isAdded = !!addedIds[stamp.id];
                return (
                  <div
                    key={stamp.id}
                    className="p-3.5 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold">{stamp.name}</span>
                      <span className="text-[10px] font-mono text-[var(--ui-muted)]">
                        {stamp.cols}×{stamp.rows} tiles
                      </span>
                    </div>
                    <StampPreview cols={stamp.cols} rows={stamp.rows} tiles={stamp.tiles} />
                    <p className="text-[11px] text-[var(--ui-muted)]">{stamp.description}</p>
                    <button
                      type="button"
                      onClick={() => handleApplyStamp2D(stamp.id)}
                      className="w-full h-8 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] font-medium cursor-pointer"
                    >
                      {isAdded ? "Estampado en Nivel" : "Estampar en Nivel 2D"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredCampaigns2D.map((camp) => {
                const isAdded = !!addedIds[camp.id];
                const first = camp.levels[0];
                return (
                  <div
                    key={camp.id}
                    className="p-4 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14px] font-bold">{camp.name}</span>
                        <span className="text-[10px] font-mono text-[var(--ui-accent)]">
                          {camp.mode} · {camp.levels.length} niveles
                        </span>
                      </div>
                      <StampPreview
                        cols={first.gridCols}
                        rows={first.gridRows}
                        tiles={first.tiles}
                        width={260}
                        height={64}
                      />
                      <p className="text-[12px] text-[var(--ui-muted)]">{camp.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLoadCampaign2D(camp.id)}
                      className="h-8 px-3 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      {isAdded ? "Campaña Cargada" : "Cargar Campaña Completa en Pixel 2D"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. AUDIO, MÚSICA Y SFX */}
        {(section === "all" || section === "audio") && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-2">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-[var(--ui-accent)]" />
                <h2 className="font-display text-[17px] font-bold">
                  Loops Musicales ({filteredLoops.length}) y Banco SFX ({filteredSfx.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateStudio("musica")}
                className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] hover:border-[var(--ui-accent)] flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                Abrir Secuenciador <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredLoops.map((loop) => {
                const isAdded = !!addedIds[loop.id];
                return (
                  <div
                    key={loop.id}
                    className="p-3.5 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold">{loop.name}</span>
                      <span className="text-[11px] font-mono text-[var(--ui-accent)]">
                        {loop.bpm} BPM · {loop.style}
                      </span>
                    </div>
                    <div className="space-y-1 bg-[var(--ui-bg)] p-2 rounded border border-[var(--ui-border)]">
                      {loop.tracksPattern.slice(0, 4).map((row, ri) => (
                        <div key={ri} className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-0.5">
                          {row.map((cell, ci) => (
                            <span
                              key={ci}
                              className="h-1.5 rounded-[1px]"
                              style={{
                                backgroundColor: cell
                                  ? "var(--ui-accent)"
                                  : "var(--ui-surface-2)",
                              }}
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-[var(--ui-muted)]">{loop.mood}</p>
                    <button
                      type="button"
                      onClick={() => handleLoadMusicLoop(loop.id)}
                      className="w-full h-8 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] font-medium cursor-pointer"
                    >
                      {isAdded ? "Aplicado a Música y Juego 3D" : "Cargar Loop y Asignar al Juego"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {filteredSfx.map((sfx) => (
                <button
                  key={sfx.id}
                  type="button"
                  onClick={() => gameAudio.playSfx(sfx.id)}
                  className="p-2.5 rounded bg-[var(--ui-surface)] hover:bg-[var(--ui-surface-2)] border border-[var(--ui-border)] hover:border-[var(--ui-accent)] text-left space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[var(--ui-accent)]">
                      {sfx.category}
                    </span>
                    <Volume2 className="w-3 h-3 text-[var(--ui-muted)]" />
                  </div>
                  <div className="text-[12px] font-semibold leading-tight">{sfx.label}</div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 4. CÓMIC & ANIMACIÓN 2D */}
        {(section === "all" || section === "comic") && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--ui-accent)]" />
                <h2 className="font-display text-[17px] font-bold">
                  Actores Webtoon ({filteredComicActors.length}), Onomatopeyas ({filteredComicBubbles.length}) y CalicoForge ({CALICO_ACTOR_LIBRARY.length + CALICO_SKIT_LIBRARY.length})
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigateStudio("webtoon")}
                  className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] hover:border-[var(--ui-accent)] cursor-pointer"
                >
                  Abrir Webtoon
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateStudio("calicoforge")}
                  className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] hover:border-[var(--ui-accent)] cursor-pointer"
                >
                  Abrir CalicoForge
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredComicActors.map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-[12px] font-semibold">{act.label}</div>
                    <div className="text-[10px] text-[var(--ui-muted)]">{act.role}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddComicActor(act.id)}
                    className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] shrink-0 cursor-pointer"
                  >
                    {addedIds[act.id] ? "Listo" : "+ Viñeta"}
                  </button>
                </div>
              ))}
              {filteredComicBubbles.map((bub) => (
                <div
                  key={bub.id}
                  className="p-3 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-[12px] font-semibold">{bub.label}</div>
                    <div className="text-[10px] text-[var(--ui-muted)]">Bocadillo / SFX Webtoon</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddComicBubble(bub.id)}
                    className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] shrink-0 cursor-pointer"
                  >
                    {addedIds[bub.id] ? "Listo" : "+ Bocadillo"}
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {CALICO_ACTOR_LIBRARY.map((c, idx) => (
                <div
                  key={c.name}
                  className="p-3 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold">{c.name}</span>
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: c.primaryColor }}
                      />
                    </div>
                    <div className="text-[10px] font-mono text-[var(--ui-muted)]">
                      {c.archetype} · {c.expression}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddCalicoActor(idx)}
                    className="h-7 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] cursor-pointer"
                  >
                    {addedIds[`cal-act-${idx}`] ? "Añadido" : "+ Actor Flash"}
                  </button>
                </div>
              ))}
              {CALICO_SKIT_LIBRARY.map((skit, idx) => (
                <div
                  key={skit.title}
                  className="p-3 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[12px] font-semibold">{skit.title}</div>
                    <div className="text-[10px] text-[var(--ui-muted)] line-clamp-2">
                      {skit.dialogueText}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddCalicoSkit(idx)}
                    className="h-7 px-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] cursor-pointer"
                  >
                    {addedIds[`cal-skit-${idx}`] ? "Añadida" : "+ Escena Flash"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 5. NARRATIVA & LORE */}
        {(section === "all" || section === "narrative") && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-2">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[var(--ui-accent)]" />
                <h2 className="font-display text-[17px] font-bold">
                  Misiones, Diálogos RPG ({filteredNarra.length}) y Entidades de Lore ({filteredMundo.length})
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigateStudio("narraforge")}
                  className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] hover:border-[var(--ui-accent)] cursor-pointer"
                >
                  Abrir NarraForge
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateStudio("mundoforge")}
                  className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] hover:border-[var(--ui-accent)] cursor-pointer"
                >
                  Abrir MundoForge
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {filteredNarra.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-[var(--ui-accent)]">
                      {item.category}
                    </span>
                    <div className="text-[13px] font-semibold">{item.name}</div>
                    <p className="text-[11px] text-[var(--ui-muted)]">{item.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddNarraItem(item.id)}
                    className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] font-medium cursor-pointer"
                  >
                    {addedIds[item.id] ? "Enviado a Historia y Juego" : "Añadir a Historia + RPG"}
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {filteredMundo.map((m, idx) => (
                <div
                  key={m.name}
                  className="p-3 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[var(--ui-accent)]">
                      {m.kind} · {m.owner}
                    </div>
                    <div className="text-[13px] font-semibold">{m.name}</div>
                    <div className="text-[11px] text-[var(--ui-muted)] mt-0.5">{m.lore}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddMundoEntry(idx)}
                    className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] cursor-pointer"
                  >
                    {addedIds[`mundo-${idx}`] ? "Guardado en Lore" : "+ Añadir a MundoForge"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 6. GRÁFICA, WEBAPPS & GDD */}
        {(section === "all" || section === "publish") && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-2">
              <div className="flex items-center gap-2">
                <Image className="w-4 h-4 text-[var(--ui-accent)]" />
                <h2 className="font-display text-[17px] font-bold">
                  Carátulas Gráficas, WebApps de Lanzamiento y Documentos GDD
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigateStudio("graphic")}
                  className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] hover:border-[var(--ui-accent)] cursor-pointer"
                >
                  Forja Gráfica
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateStudio("motorforge")}
                  className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] hover:border-[var(--ui-accent)] cursor-pointer"
                >
                  WebApps
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateStudio("oficioforge")}
                  className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] hover:border-[var(--ui-accent)] cursor-pointer"
                >
                  Documentos
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {GRAPHIC_TEMPLATE_LIBRARY.map((tpl) => (
                <div
                  key={tpl.id}
                  className="p-3.5 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-[var(--ui-accent)]">
                      {tpl.layout} · {tpl.palette}
                    </span>
                    <div className="text-[13px] font-semibold">{tpl.name}</div>
                    <p className="text-[11px] text-[var(--ui-muted)]">{tpl.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddGraphicSlide(tpl.id)}
                    className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] font-medium cursor-pointer"
                  >
                    {addedIds[tpl.id] ? "Diapositiva Añadida" : "+ Añadir Carátula / Póster"}
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {MOTOR_WEB_LIBRARY.map((mw) => (
                <div
                  key={mw.id}
                  className="p-3.5 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10px] font-mono text-[var(--ui-accent)]">
                      MotorForge WebApp
                    </div>
                    <div className="text-[13px] font-semibold">{mw.label}</div>
                    <p className="text-[11px] text-[var(--ui-muted)] mt-0.5">{mw.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyMotorTemplate(mw.id)}
                    className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] cursor-pointer"
                  >
                    {addedIds[mw.id] ? "Cargada" : "Cargar WebApp"}
                  </button>
                </div>
              ))}

              {OFICIO_GAME_LIBRARY.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3.5 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-[10px] font-mono text-[var(--ui-accent)] flex items-center gap-1">
                      <FileText className="w-3 h-3" /> OficioForge
                    </div>
                    <div className="text-[13px] font-semibold">{doc.label}</div>
                    <p className="text-[11px] text-[var(--ui-muted)] mt-0.5">{doc.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyOficioTemplate(doc.id)}
                    className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] cursor-pointer"
                  >
                    {addedIds[doc.id] ? "Generado" : "Generar Documento"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Circle,
  Copy,
  Download,
  Eye,
  EyeOff,
  Globe,
  Grid3X3,
  ImagePlus,
  Layers,
  Lock,
  Minus,
  Plus,
  Redo2,
  Shield,
  Square,
  Tag,
  Trash2,
  Type,
  Undo2,
  Unlock,
  X,
} from "lucide-react";
import { OpenverseModal } from "./OpenverseModal";
import {
  GRAPHIC_TEMPLATE_LIBRARY,
  buildSlideFromTemplate,
} from "../data/forgeLibraries";
import { renderGraphicSlide } from "../engine/canvasRenderer";
import {
  exportOmnichannelBatchZip,
  exportSlidePng,
  slugifyName,
} from "../engine/exporters";
import { defaultGrade, uid } from "../data/presets";
import {
  EDITORIAL_PALETTES,
  SOCIAL_FORMATS,
  type EditorialPaletteId,
  type FontStyleId,
  type MediaAsset,
  type PubliForgeProject,
  type SlideItem,
  type SlideLayer,
  type SlideLayerKind,
  type SlideLayoutId,
  type SocialFormatId,
} from "../types/studio";

interface GraphicStudioProps {
  project: PubliForgeProject;
  mediaMap: Map<string, MediaAsset>;
  selectedSlideIndex: number;
  onSelectSlide: (idx: number) => void;
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  onRegisterMedia: (file: File, kind: "image") => Promise<MediaAsset>;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

const LAYOUT_OPTIONS: { id: SlideLayoutId; label: string }[] = [
  { id: "portada", label: "Portada de Campaña" },
  { id: "editorial-split", label: "Editorial Split" },
  { id: "ficha-producto", label: "Ficha de Producto" },
  { id: "magazine-cover", label: "Portada Revista Editorial" },
  { id: "data-spec", label: "Ficha Técnica / Blueprint" },
  { id: "comparison-2col", label: "Comparativa 2 Columnas" },
  { id: "minimal-poster", label: "Cartel Galería Minimal" },
  { id: "cita", label: "Cita / Manifiesto" },
  { id: "foto-pura", label: "Foto Pura + Marca" },
  { id: "cartel", label: "Cartel Tipográfico" },
];

const FONT_OPTIONS: { id: FontStyleId; label: string }[] = [
  { id: "editorial", label: "Editorial Serif (Playfair)" },
  { id: "classic-serif", label: "Clásica Serif (Georgia)" },
  { id: "geometric", label: "Geométrica Sans (Jakarta)" },
  { id: "humanist", label: "Humanista Limpia (DM Sans)" },
  { id: "impact", label: "Display Impacto" },
  { id: "condensed", label: "Condensada Titular" },
  { id: "comic", label: "Cómic / Novela Gráfica" },
  { id: "technical", label: "Técnica Monospace" },
  { id: "brutalist", label: "Brutalista Industrial" },
  { id: "retro-pixel", label: "Retro Pixel / Consola" },
];

const PALETTE_CATEGORIES = [
  "Todos",
  "Editorial",
  "Cómic",
  "Cinematográfico",
  "Arquitectura",
  "Técnica",
  "Minimal",
] as const;

function SlideThumb({
  project,
  slide,
  mediaMap,
}: {
  project: PubliForgeProject;
  slide: SlideItem;
  mediaMap: Map<string, MediaAsset>;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    renderGraphicSlide(ref.current, project, slide, mediaMap);
  }, [project, slide, mediaMap]);

  return (
    <canvas
      ref={ref}
      className="w-10 h-12 object-cover rounded-[3px] border border-[var(--ui-border)] bg-[#0B0C10] shrink-0"
    />
  );
}

export function GraphicStudio({
  project,
  mediaMap,
  selectedSlideIndex,
  onSelectSlide,
  onUpdateProject,
  onRegisterMedia,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: GraphicStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const layerImgInputRef = useRef<HTMLInputElement | null>(null);

  const [inspectorTab, setInspectorTab] = useState<
    "content" | "layers" | "image" | "style"
  >("content");
  const [showThirds, setShowThirds] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [zoomMode, setZoomMode] = useState<"fit" | "50" | "100">("fit");
  const [dragOver, setDragOver] = useState(false);
  const [openverseOpen, setOpenverseOpen] = useState(false);
  const [paletteCategory, setPaletteCategory] = useState<string>("Todos");
  const [batchLabel, setBatchLabel] = useState<string>("");
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [canvasCursor, setCanvasCursor] = useState<
    "default" | "move" | "nwse-resize"
  >("default");

  const dragSessionRef = useRef<{
    layerId: string;
    mode: "move" | "resize";
    startNx: number;
    startNy: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const slides = project.graphic.slides;
  const safeIndex = Math.max(0, Math.min(selectedSlideIndex, slides.length - 1));
  const slide = slides[safeIndex];
  const formatSpec = SOCIAL_FORMATS[project.graphic.format];
  const layers = slide?.layers ?? [];
  const selectedLayer =
    layers.find((l) => l.id === selectedLayerId) ?? null;
  const imageAssets = Array.from(mediaMap.values()).filter(
    (a) => a.kind === "image"
  );

  useEffect(() => {
    if (selectedLayerId && !layers.some((l) => l.id === selectedLayerId)) {
      setSelectedLayerId(null);
    }
  }, [safeIndex, layers, selectedLayerId]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !slide) return;
    renderGraphicSlide(c, project, slide, mediaMap, {
      showThirdsGrid: showThirds,
      showSafeZones,
      selectedLayerId,
    });
  }, [project, slide, mediaMap, showThirds, showSafeZones, selectedLayerId]);

  const patchSlide = (patch: Partial<SlideItem>, recordHistory = false) => {
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: {
          ...prev.graphic,
          slides: prev.graphic.slides.map((s, idx) =>
            idx === safeIndex ? { ...s, ...patch } : s
          ),
        },
      }),
      recordHistory
    );
  };

  const patchLayer = (
    layerId: string,
    patch: Partial<SlideLayer>,
    recordHistory = false
  ) => {
    if (!slide) return;
    const current = slide.layers ?? [];
    patchSlide(
      {
        layers: current.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
      },
      recordHistory
    );
  };

  const addLayer = (kind: SlideLayerKind, extra: Partial<SlideLayer> = {}) => {
    if (!slide) return;
    const pal =
      EDITORIAL_PALETTES[slide.paletteOverride || project.graphic.palette] ??
      EDITORIAL_PALETTES.obsidiana;
    const accent = slide.customAccent || pal.accent;
    const ink = slide.customInk || pal.ink;
    const count = (slide.layers?.length ?? 0) + 1;
    const baseName =
      kind === "text"
        ? "Texto libre"
        : kind === "badge"
        ? "Etiqueta"
        : kind === "circle"
        ? "Círculo"
        : kind === "line"
        ? "Línea"
        : kind === "image"
        ? "Sticker Imagen"
        : "Caja";
    const created: SlideLayer = {
      id: uid("lyr"),
      name: `${baseName} ${count}`,
      kind,
      x: 0.5,
      y: kind === "badge" ? 0.14 : 0.5,
      w:
        kind === "badge"
          ? 0.34
          : kind === "line"
          ? 0.48
          : kind === "circle"
          ? 0.28
          : kind === "text"
          ? 0.56
          : 0.36,
      h:
        kind === "badge"
          ? 0.065
          : kind === "line"
          ? 0.008
          : kind === "circle"
          ? 0.22
          : kind === "text"
          ? 0.14
          : 0.24,
      rotation: 0,
      opacity: kind === "rect" ? 0.9 : 1,
      fill:
        kind === "text"
          ? "transparent"
          : kind === "badge" || kind === "line"
          ? accent
          : kind === "image"
          ? "transparent"
          : pal.surface,
      stroke:
        kind === "rect" || kind === "circle"
          ? accent
          : undefined,
      strokeWidth: kind === "rect" || kind === "circle" ? 3 : 0,
      borderRadius: kind === "rect" ? 0.08 : 0.14,
      text: kind === "badge" ? "DESTACADO" : kind === "text" ? "Nuevo rótulo visual" : undefined,
      textColor: kind === "badge" ? "#090A0D" : ink,
      fontSize: kind === "badge" ? 0.025 : 0.044,
      fontWeight: kind === "badge" ? "800" : "700",
      ...extra,
    };
    const nextLayers = [...(slide.layers ?? []), created];
    patchSlide({ layers: nextLayers }, true);
    setSelectedLayerId(created.id);
    setInspectorTab("layers");
  };

  const duplicateLayer = (layer: SlideLayer) => {
    if (!slide) return;
    const copy: SlideLayer = {
      ...layer,
      id: uid("lyr"),
      name: `${layer.name} (copia)`,
      x: Math.min(0.92, layer.x + 0.04),
      y: Math.min(0.92, layer.y + 0.04),
    };
    patchSlide({ layers: [...(slide.layers ?? []), copy] }, true);
    setSelectedLayerId(copy.id);
  };

  const moveLayerOrder = (layerId: string, dir: -1 | 1) => {
    if (!slide) return;
    const arr = [...(slide.layers ?? [])];
    const idx = arr.findIndex((l) => l.id === layerId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    patchSlide({ layers: arr }, true);
  };

  const removeLayer = (layerId: string) => {
    if (!slide) return;
    patchSlide(
      { layers: (slide.layers ?? []).filter((l) => l.id !== layerId) },
      true
    );
    if (selectedLayerId === layerId) setSelectedLayerId(null);
  };

  // Keyboard shortcuts for active selected canvas layer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (!selectedLayer) return;
      if (e.key === "Escape") {
        setSelectedLayerId(null);
        return;
      }
      if (selectedLayer.locked) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        removeLayer(selectedLayer.id);
        return;
      }
      const step = e.shiftKey ? 0.02 : 0.005;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        patchLayer(selectedLayer.id, { x: Math.max(0.02, selectedLayer.x - step) });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        patchLayer(selectedLayer.id, { x: Math.min(0.98, selectedLayer.x + step) });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        patchLayer(selectedLayer.id, { y: Math.max(0.02, selectedLayer.y - step) });
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        patchLayer(selectedLayer.id, { y: Math.min(0.98, selectedLayer.y + step) });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const patchGrade = (patch: Partial<SlideItem["grade"]>) => {
    patchSlide({ grade: { ...slide.grade, ...patch } });
  };

  const applyStyleToAllSlides = () => {
    if (!slide) return;
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: {
          ...prev.graphic,
          slides: prev.graphic.slides.map((s) => ({
            ...s,
            align: slide.align,
            paletteOverride: slide.paletteOverride,
            customBg: slide.customBg,
            customInk: slide.customInk,
            customAccent: slide.customAccent,
            grade: { ...slide.grade },
          })),
        },
      }),
      true
    );
  };

  const handlePhotoUpload = async (file: File) => {
    const asset = await onRegisterMedia(file, "image");
    patchSlide({ mediaId: asset.id }, true);
  };

  const handleLogoUpload = async (file: File) => {
    const asset = await onRegisterMedia(file, "image");
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: {
          ...prev.graphic,
          logo: { ...prev.graphic.logo, mediaId: asset.id },
        },
      }),
      true
    );
  };

  const addSlide = () => {
    const nextSlide: SlideItem = {
      id: uid("slide"),
      role: `Pieza ${slides.length + 1}`,
      layout: "editorial-split",
      kicker: project.brief.brand || "CAMPAÑA",
      headline: "Nueva pieza publicitaria.",
      body: "Desarrolla aquí el argumento principal de esta lámina.",
      cta: "",
      subtitle: "Nueva pieza publicitaria.",
      headlineScale: 1,
      lineHeight: 1.1,
      align: "left",
      grade: defaultGrade(),
      durationSec: 3.5,
      motion: "zoom-in",
      transition: "fade",
    };
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: {
          ...prev.graphic,
          slides: [
            ...prev.graphic.slides.slice(0, safeIndex + 1),
            nextSlide,
            ...prev.graphic.slides.slice(safeIndex + 1),
          ],
        },
      }),
      true
    );
    onSelectSlide(safeIndex + 1);
  };

  const duplicateSlide = () => {
    const clone: SlideItem = {
      ...JSON.parse(JSON.stringify(slide)),
      id: uid("slide"),
      role: `${slide.role} (copia)`,
    };
    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: {
          ...prev.graphic,
          slides: [
            ...prev.graphic.slides.slice(0, safeIndex + 1),
            clone,
            ...prev.graphic.slides.slice(safeIndex + 1),
          ],
        },
      }),
      true
    );
    onSelectSlide(safeIndex + 1);
  };

  const moveSlide = (dir: -1 | 1) => {
    const target = safeIndex + dir;
    if (target < 0 || target >= slides.length) return;
    onUpdateProject((prev) => {
      const copy = [...prev.graphic.slides];
      [copy[safeIndex], copy[target]] = [copy[target], copy[safeIndex]];
      return { ...prev, graphic: { ...prev.graphic, slides: copy } };
    }, true);
    onSelectSlide(target);
  };

  const removeSlide = () => {
    if (slides.length <= 1) return;
    onUpdateProject((prev) => {
      const next = prev.graphic.slides.filter((_, idx) => idx !== safeIndex);
      return { ...prev, graphic: { ...prev.graphic, slides: next } };
    }, true);
    onSelectSlide(Math.max(0, safeIndex - 1));
  };

  if (!slide) return null;

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[264px_minmax(0,1fr)_316px] bg-[var(--ui-bg)]">
      {/* Left Rail: Format + Slide Sequencer */}
      <aside className="border-r border-[var(--ui-border)] bg-[var(--ui-surface)] flex flex-col min-h-0">
        <div className="p-3.5 border-b border-[var(--ui-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--ui-muted)]">
              Formato de salida
            </span>
            <span className="font-mono-num text-[11px] text-[var(--ui-muted)]">
              {formatSpec.width} × {formatSpec.height}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {(["IG_45", "FEED_11", "REEL_916", "VIDEO_169"] as SocialFormatId[]).map((fid) => (
              <button
                key={fid}
                type="button"
                onClick={() =>
                  onUpdateProject(
                    (prev) => ({
                      ...prev,
                      graphic: { ...prev.graphic, format: fid },
                    }),
                    true
                  )
                }
                className={`h-6 text-[10px] font-mono-num rounded border cursor-pointer ${
                  project.graphic.format === fid
                    ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                    : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {SOCIAL_FORMATS[fid].shortLabel}
              </button>
            ))}
          </div>
          <select
            value={project.graphic.format}
            onChange={(e) =>
              onUpdateProject(
                (prev) => ({
                  ...prev,
                  graphic: {
                    ...prev.graphic,
                    format: e.target.value as SocialFormatId,
                  },
                }),
                true
              )
            }
            className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)]"
          >
            {Object.values(SOCIAL_FORMATS).map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div className="px-3.5 py-2.5 border-b border-[var(--ui-border)] flex items-center justify-between">
          <span className="text-[12px] font-medium text-[var(--ui-ink)]">
            Láminas ({slides.length})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={addSlide}
              title="Añadir lámina"
              className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-ink)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={duplicateSlide}
              title="Duplicar lámina"
              className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => moveSlide(-1)}
              disabled={safeIndex === 0}
              title="Subir"
              className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] disabled:opacity-30 cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => moveSlide(1)}
              disabled={safeIndex === slides.length - 1}
              title="Bajar"
              className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] disabled:opacity-30 cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={removeSlide}
              disabled={slides.length <= 1}
              title="Eliminar lámina"
              className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-muted)] hover:text-red-400 disabled:opacity-30 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {slides.map((s, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectSlide(idx)}
                className={`w-full flex items-center gap-2.5 p-2 rounded-md text-left transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--ui-surface-2)] border border-[var(--ui-border)]"
                    : "border border-transparent hover:bg-[var(--ui-surface-2)]"
                }`}
              >
                <span className="font-mono-num text-[11px] text-[var(--ui-muted)] w-4 shrink-0">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <SlideThumb project={project} slide={s} mediaMap={mediaMap} />
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-medium text-[var(--ui-ink)] truncate">
                    {s.role || `Lámina ${idx + 1}`}
                  </div>
                  <div className="text-[11px] text-[var(--ui-muted)] truncate">
                    {s.headline || "Sin titular"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Center Canvas Stage */}
      <main className="flex flex-col min-w-0 min-h-0 bg-[var(--ui-bg)]">
        <div className="h-10 px-4 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Deshacer"
              className="p-1.5 rounded text-[var(--ui-muted)] hover:text-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)] disabled:opacity-30 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Rehacer"
              className="p-1.5 rounded text-[var(--ui-muted)] hover:text-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)] disabled:opacity-30 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <span className="w-px h-4 bg-[var(--ui-border)] mx-1" />
            <button
              type="button"
              onClick={() => setShowThirds((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                showThirds
                  ? "bg-[var(--ui-surface-2)] text-[var(--ui-ink)] border border-[var(--ui-border)]"
                  : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              Retícula 3×3
            </button>
            <button
              type="button"
              onClick={() => setShowSafeZones((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                showSafeZones
                  ? "bg-[var(--ui-surface-2)] text-[var(--ui-ink)] border border-[var(--ui-border)]"
                  : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Zonas seguras
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!!batchLabel}
              onClick={async () => {
                setBatchLabel("Preparando...");
                try {
                  await exportOmnichannelBatchZip(project, mediaMap, setBatchLabel);
                } finally {
                  setBatchLabel("");
                }
              }}
              title="Exportar todo el carrusel en 4 formatos (4:5, 1:1, 9:16 y 16:9)"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-accent)] whitespace-nowrap cursor-pointer disabled:opacity-45"
            >
              <Layers className="w-3.5 h-3.5" />
              {batchLabel || "Kit 4 Formatos"}
            </button>
            <button
              type="button"
              onClick={() =>
                exportSlidePng(
                  project,
                  slide,
                  mediaMap,
                  `${slugifyName(project.brief.name || project.brief.brand, "lamina")}-${String(safeIndex + 1).padStart(2, "0")}.png`
                )
              }
              title="Exportar esta lámina como PNG"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[var(--ui-ink)] whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Descargar PNG
            </button>
            <div className="flex items-center gap-1 bg-[var(--ui-surface-2)] p-0.5 rounded border border-[var(--ui-border)]">
              {(["fit", "50", "100"] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZoomMode(z)}
                  className={`px-2 py-0.5 text-[11px] font-mono-num rounded cursor-pointer ${
                    zoomMode === z
                      ? "bg-[var(--ui-border)] text-[var(--ui-ink)]"
                      : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                  }`}
                >
                  {z === "fit" ? "Ajustar" : `${z}%`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file && file.type.startsWith("image/")) {
              await handlePhotoUpload(file);
            }
          }}
          className={`flex-1 min-h-0 overflow-auto p-6 flex items-center justify-center relative transition-colors ${
            dragOver ? "bg-[var(--ui-surface-2)]" : ""
          }`}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              const canvas = canvasRef.current;
              if (!canvas) return;
              const rect = canvas.getBoundingClientRect();
              if (!rect.width || !rect.height) return;
              const nx = (e.clientX - rect.left) / rect.width;
              const ny = (e.clientY - rect.top) / rect.height;
              const px = nx * formatSpec.width;
              const py = ny * formatSpec.height;

              const toLocal = (layer: SlideLayer) => {
                const dx = px - layer.x * formatSpec.width;
                const dy = py - layer.y * formatSpec.height;
                const rad = -((layer.rotation || 0) * Math.PI) / 180;
                const cos = Math.cos(rad);
                const sin = Math.sin(rad);
                return {
                  lx: dx * cos - dy * sin,
                  ly: dx * sin + dy * cos,
                  bw: Math.max(10, layer.w * formatSpec.width),
                  bh: Math.max(layer.kind === "line" ? 2 : 10, layer.h * formatSpec.height),
                };
              };

              if (selectedLayer && !selectedLayer.hidden && !selectedLayer.locked) {
                const { lx, ly, bw, bh } = toLocal(selectedLayer);
                const tol = Math.max(22, formatSpec.width * 0.025);
                if (Math.hypot(lx - bw / 2, ly - bh / 2) <= tol) {
                  dragSessionRef.current = {
                    layerId: selectedLayer.id,
                    mode: "resize",
                    startNx: nx,
                    startNy: ny,
                    origX: selectedLayer.x,
                    origY: selectedLayer.y,
                    moved: false,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                  return;
                }
              }

              for (let i = layers.length - 1; i >= 0; i--) {
                const layer = layers[i];
                if (layer.hidden || layer.locked) continue;
                const { lx, ly, bw, bh } = toLocal(layer);
                const pad = Math.max(12, formatSpec.width * 0.012);
                if (Math.abs(lx) <= bw / 2 + pad && Math.abs(ly) <= bh / 2 + pad) {
                  setSelectedLayerId(layer.id);
                  setInspectorTab("layers");
                  dragSessionRef.current = {
                    layerId: layer.id,
                    mode: "move",
                    startNx: nx,
                    startNy: ny,
                    origX: layer.x,
                    origY: layer.y,
                    moved: false,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                  return;
                }
              }

              setSelectedLayerId(null);
            }}
            onPointerMove={(e) => {
              const canvas = canvasRef.current;
              if (!canvas) return;
              const rect = canvas.getBoundingClientRect();
              if (!rect.width || !rect.height) return;
              const nx = (e.clientX - rect.left) / rect.width;
              const ny = (e.clientY - rect.top) / rect.height;
              const px = nx * formatSpec.width;
              const py = ny * formatSpec.height;

              const sess = dragSessionRef.current;
              if (sess) {
                const target = layers.find((l) => l.id === sess.layerId);
                if (!target) return;
                sess.moved = true;
                if (sess.mode === "move") {
                  patchLayer(target.id, {
                    x: Math.max(0.02, Math.min(0.98, sess.origX + (nx - sess.startNx))),
                    y: Math.max(0.02, Math.min(0.98, sess.origY + (ny - sess.startNy))),
                  });
                } else {
                  const dx = px - target.x * formatSpec.width;
                  const dy = py - target.y * formatSpec.height;
                  const rad = -((target.rotation || 0) * Math.PI) / 180;
                  const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
                  const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
                  patchLayer(target.id, {
                    w: Math.max(0.04, Math.min(0.96, (Math.abs(lx) * 2) / formatSpec.width)),
                    h: Math.max(
                      target.kind === "line" ? 0.004 : 0.03,
                      Math.min(0.96, (Math.abs(ly) * 2) / formatSpec.height)
                    ),
                  });
                }
                return;
              }

              // Hover cursor feedback
              const toLocal = (layer: SlideLayer) => {
                const dx = px - layer.x * formatSpec.width;
                const dy = py - layer.y * formatSpec.height;
                const rad = -((layer.rotation || 0) * Math.PI) / 180;
                return {
                  lx: dx * Math.cos(rad) - dy * Math.sin(rad),
                  ly: dx * Math.sin(rad) + dy * Math.cos(rad),
                  bw: Math.max(10, layer.w * formatSpec.width),
                  bh: Math.max(layer.kind === "line" ? 2 : 10, layer.h * formatSpec.height),
                };
              };
              if (selectedLayer && !selectedLayer.hidden && !selectedLayer.locked) {
                const { lx, ly, bw, bh } = toLocal(selectedLayer);
                const tol = Math.max(22, formatSpec.width * 0.025);
                if (Math.hypot(lx - bw / 2, ly - bh / 2) <= tol) {
                  setCanvasCursor("nwse-resize");
                  return;
                }
              }
              const hit = layers.some((layer) => {
                if (layer.hidden || layer.locked) return false;
                const { lx, ly, bw, bh } = toLocal(layer);
                const pad = Math.max(12, formatSpec.width * 0.012);
                return Math.abs(lx) <= bw / 2 + pad && Math.abs(ly) <= bh / 2 + pad;
              });
              setCanvasCursor(hit ? "move" : "default");
            }}
            onPointerUp={(e) => {
              if (dragSessionRef.current?.moved) {
                patchLayer(dragSessionRef.current.layerId, {}, true);
              }
              dragSessionRef.current = null;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            }}
            onPointerCancel={() => {
              dragSessionRef.current = null;
            }}
            className="shadow-2xl border border-[var(--ui-border)] bg-[#0B0C10]"
            style={{
              cursor: canvasCursor,
              ...(zoomMode === "fit"
                ? { maxWidth: "100%", maxHeight: "100%", width: "auto", height: "auto" }
                : zoomMode === "50"
                ? { width: formatSpec.width * 0.5, height: formatSpec.height * 0.5 }
                : { width: formatSpec.width, height: formatSpec.height }),
            }}
          />
          {dragOver && (
            <div className="absolute inset-4 border border-dashed border-[var(--ui-accent)] rounded-lg bg-[var(--ui-bg)]/80 flex items-center justify-center pointer-events-none">
              <span className="text-[13px] font-medium text-[var(--ui-ink)]">
                Suelta la fotografía para aplicarla a esta lámina
              </span>
            </div>
          )}
        </div>
      </main>

      {/* Right Inspector */}
      <aside className="border-l border-[var(--ui-border)] bg-[var(--ui-surface)] flex flex-col min-h-0">
        <div className="p-2 border-b border-[var(--ui-border)] grid grid-cols-4 gap-1 bg-[var(--ui-surface)]">
          {(
            [
              { id: "content", label: "Contenido" },
              { id: "layers", label: `Capas${layers.length ? ` (${layers.length})` : ""}` },
              { id: "image", label: "Imagen" },
              { id: "style", label: "Estilo" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setInspectorTab(tab.id)}
              className={`py-1.5 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                inspectorTab === tab.id
                  ? "bg-[var(--ui-surface-2)] text-[var(--ui-ink)]"
                  : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {inspectorTab === "layers" && (
            <div className="space-y-4">
              <input
                ref={layerImgInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const asset = await onRegisterMedia(f, "image");
                    addLayer("image", {
                      name: asset.name.slice(0, 22),
                      mediaId: asset.id,
                      w: 0.34,
                      h: 0.28,
                    });
                  }
                  e.target.value = "";
                }}
              />

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                    Añadir capa libre al lienzo
                  </span>
                  <span className="text-[10px] text-[var(--ui-muted)]">
                    Arrastra en canvas
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => addLayer("text")}
                    className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    <Type className="w-3.5 h-3.5 text-[var(--ui-accent)]" /> Texto
                  </button>
                  <button
                    type="button"
                    onClick={() => addLayer("badge")}
                    className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    <Tag className="w-3.5 h-3.5 text-[var(--ui-accent)]" /> Etiqueta
                  </button>
                  <button
                    type="button"
                    onClick={() => addLayer("rect")}
                    className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5" /> Caja
                  </button>
                  <button
                    type="button"
                    onClick={() => addLayer("circle")}
                    className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    <Circle className="w-3.5 h-3.5" /> Círculo
                  </button>
                  <button
                    type="button"
                    onClick={() => addLayer("line")}
                    className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" /> Línea
                  </button>
                  <button
                    type="button"
                    onClick={() => layerImgInputRef.current?.click()}
                    className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-[#38BDF8]" /> Imagen
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[var(--ui-border)]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                    Pila de capas ({layers.length})
                  </span>
                  {selectedLayerId && (
                    <button
                      type="button"
                      onClick={() => setSelectedLayerId(null)}
                      className="text-[10px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                    >
                      Deseleccionar
                    </button>
                  )}
                </div>

                {layers.length === 0 ? (
                  <div className="p-3 rounded border border-dashed border-[var(--ui-border)] text-[11px] text-[var(--ui-muted)]">
                    Sin capas libres en esta lámina. Usa los botones superiores para añadir textos, insignias, formas o imágenes arrastrables.
                  </div>
                ) : (
                  <div className="space-y-1 max-h-[190px] overflow-y-auto pr-0.5">
                    {[...layers].reverse().map((lyr) => {
                      const active = lyr.id === selectedLayerId;
                      return (
                        <div
                          key={lyr.id}
                          onClick={() => setSelectedLayerId(lyr.id)}
                          className={`flex items-center gap-1.5 px-2 py-1.5 rounded border text-[11px] cursor-pointer ${
                            active
                              ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                              : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              patchLayer(lyr.id, { hidden: !lyr.hidden }, true);
                            }}
                            className="p-0.5 hover:text-[var(--ui-ink)] cursor-pointer"
                            title={lyr.hidden ? "Mostrar capa" : "Ocultar capa"}
                          >
                            {lyr.hidden ? (
                              <EyeOff className="w-3 h-3" />
                            ) : (
                              <Eye className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              patchLayer(lyr.id, { locked: !lyr.locked }, true);
                            }}
                            className="p-0.5 hover:text-[var(--ui-ink)] cursor-pointer"
                            title={lyr.locked ? "Desbloquear" : "Bloquear"}
                          >
                            {lyr.locked ? (
                              <Lock className="w-3 h-3 text-[var(--ui-accent)]" />
                            ) : (
                              <Unlock className="w-3 h-3" />
                            )}
                          </button>
                          <span className="flex-1 truncate font-medium text-[var(--ui-ink)]">
                            {lyr.name}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveLayerOrder(lyr.id, 1);
                            }}
                            className="p-0.5 hover:text-[var(--ui-ink)] cursor-pointer"
                            title="Traer delante"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveLayerOrder(lyr.id, -1);
                            }}
                            className="p-0.5 hover:text-[var(--ui-ink)] cursor-pointer"
                            title="Enviar atrás"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              duplicateLayer(lyr);
                            }}
                            className="p-0.5 hover:text-[var(--ui-ink)] cursor-pointer"
                            title="Duplicar"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeLayer(lyr.id);
                            }}
                            className="p-0.5 hover:text-red-400 cursor-pointer"
                            title="Eliminar capa"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {selectedLayer && (
                <div className="space-y-3 pt-3 border-t border-[var(--ui-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-[var(--ui-accent)]">
                      Propiedades · {selectedLayer.kind.toUpperCase()}
                    </span>
                    <span className="font-mono-num text-[10px] text-[var(--ui-muted)]">
                      {Math.round(selectedLayer.x * 100)}% , {Math.round(selectedLayer.y * 100)}%
                    </span>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-[10px] text-[var(--ui-muted)]">Nombre</span>
                    <input
                      type="text"
                      value={selectedLayer.name}
                      onChange={(e) =>
                        patchLayer(selectedLayer.id, { name: e.target.value })
                      }
                      className="w-full h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                    />
                  </label>

                  {(selectedLayer.kind === "text" ||
                    selectedLayer.kind === "badge") && (
                    <label className="block space-y-1">
                      <span className="text-[10px] text-[var(--ui-muted)]">
                        Contenido de texto
                      </span>
                      <textarea
                        rows={2}
                        value={selectedLayer.text || ""}
                        onChange={(e) =>
                          patchLayer(selectedLayer.id, { text: e.target.value })
                        }
                        className="w-full p-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] resize-none"
                      />
                    </label>
                  )}

                  {selectedLayer.kind === "image" && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] text-[var(--ui-muted)] block">
                        Imagen desde Mediateca
                      </span>
                      <div className="flex gap-1.5">
                        <select
                          value={selectedLayer.mediaId || ""}
                          onChange={(e) =>
                            patchLayer(
                              selectedLayer.id,
                              { mediaId: e.target.value || undefined },
                              true
                            )
                          }
                          className="flex-1 h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                        >
                          <option value="">Seleccionar imagen...</option>
                          {imageAssets.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => layerImgInputRef.current?.click()}
                          className="h-7 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                        >
                          Subir
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 text-[10px] text-[var(--ui-muted)]">
                    <label className="space-y-1">
                      <span className="flex items-center justify-between">
                        <span>Relleno</span>
                        {selectedLayer.fill !== "transparent" && (
                          <button
                            type="button"
                            onClick={() =>
                              patchLayer(selectedLayer.id, { fill: "transparent" }, true)
                            }
                            className="text-[9px] hover:text-[var(--ui-ink)] cursor-pointer"
                          >
                            Vacío
                          </button>
                        )}
                      </span>
                      <input
                        type="color"
                        value={
                          selectedLayer.fill && selectedLayer.fill !== "transparent"
                            ? selectedLayer.fill
                            : "#181B24"
                        }
                        onChange={(e) =>
                          patchLayer(selectedLayer.id, { fill: e.target.value })
                        }
                        className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                      />
                    </label>
                    <label className="space-y-1">
                      <span>Borde</span>
                      <input
                        type="color"
                        value={selectedLayer.stroke || "#C8A464"}
                        onChange={(e) =>
                          patchLayer(selectedLayer.id, {
                            stroke: e.target.value,
                            strokeWidth: Math.max(2, selectedLayer.strokeWidth ?? 3),
                          })
                        }
                        className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                      />
                    </label>
                    {(selectedLayer.kind === "text" ||
                      selectedLayer.kind === "badge") && (
                      <label className="space-y-1">
                        <span>Color texto</span>
                        <input
                          type="color"
                          value={selectedLayer.textColor || "#F4F4F5"}
                          onChange={(e) =>
                            patchLayer(selectedLayer.id, {
                              textColor: e.target.value,
                            })
                          }
                          className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                        />
                      </label>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-[10px]">
                    <label className="space-y-1">
                      <div className="flex justify-between text-[var(--ui-muted)]">
                        <span>Ancho</span>
                        <span className="font-mono-num text-[var(--ui-ink)]">
                          {Math.round(selectedLayer.w * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.04}
                        max={0.96}
                        step={0.01}
                        value={selectedLayer.w}
                        onChange={(e) =>
                          patchLayer(selectedLayer.id, { w: Number(e.target.value) })
                        }
                        className="w-full studio-slider"
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="flex justify-between text-[var(--ui-muted)]">
                        <span>Alto</span>
                        <span className="font-mono-num text-[var(--ui-ink)]">
                          {Math.round(selectedLayer.h * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={selectedLayer.kind === "line" ? 0.004 : 0.03}
                        max={0.96}
                        step={0.005}
                        value={selectedLayer.h}
                        onChange={(e) =>
                          patchLayer(selectedLayer.id, { h: Number(e.target.value) })
                        }
                        className="w-full studio-slider"
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="flex justify-between text-[var(--ui-muted)]">
                        <span>Rotación</span>
                        <span className="font-mono-num text-[var(--ui-ink)]">
                          {Math.round(selectedLayer.rotation ?? 0)}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        step={1}
                        value={selectedLayer.rotation ?? 0}
                        onChange={(e) =>
                          patchLayer(selectedLayer.id, {
                            rotation: Number(e.target.value),
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </label>
                    <label className="space-y-1">
                      <div className="flex justify-between text-[var(--ui-muted)]">
                        <span>Opacidad</span>
                        <span className="font-mono-num text-[var(--ui-ink)]">
                          {Math.round((selectedLayer.opacity ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.05}
                        value={selectedLayer.opacity ?? 1}
                        onChange={(e) =>
                          patchLayer(selectedLayer.id, {
                            opacity: Number(e.target.value),
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </label>
                    {(selectedLayer.kind === "text" ||
                      selectedLayer.kind === "badge") && (
                      <label className="space-y-1 col-span-2">
                        <div className="flex justify-between text-[var(--ui-muted)]">
                          <span>Tamaño tipográfico</span>
                          <span className="font-mono-num text-[var(--ui-ink)]">
                            {Math.round((selectedLayer.fontSize ?? 0.042) * 1000)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.014}
                          max={0.12}
                          step={0.002}
                          value={selectedLayer.fontSize ?? 0.042}
                          onChange={(e) =>
                            patchLayer(selectedLayer.id, {
                              fontSize: Number(e.target.value),
                            })
                          }
                          className="w-full studio-slider"
                        />
                      </label>
                    )}
                    <label className="space-y-1 col-span-2">
                      <div className="flex justify-between text-[var(--ui-muted)]">
                        <span>Grosor de borde</span>
                        <span className="font-mono-num text-[var(--ui-ink)]">
                          {selectedLayer.strokeWidth ?? 0} px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={18}
                        step={1}
                        value={selectedLayer.strokeWidth ?? 0}
                        onChange={(e) =>
                          patchLayer(selectedLayer.id, {
                            strokeWidth: Number(e.target.value),
                            stroke: selectedLayer.stroke || "#C8A464",
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
          {inspectorTab === "content" && (
            <>
              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Composición
                </span>
                <select
                  value={slide.layout}
                  onChange={(e) =>
                    patchSlide({ layout: e.target.value as SlideLayoutId }, true)
                  }
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)]"
                >
                  {LAYOUT_OPTIONS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Identificador de lámina
                </span>
                <input
                  type="text"
                  value={slide.role}
                  onChange={(e) => patchSlide({ role: e.target.value })}
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Antetítulo / Kicker
                </span>
                <input
                  type="text"
                  value={slide.kicker}
                  onChange={(e) => patchSlide({ kicker: e.target.value })}
                  placeholder="Ej. EDICIÓN LIMITADA · 01"
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Titular principal
                </span>
                <textarea
                  rows={3}
                  value={slide.headline}
                  onChange={(e) => patchSlide({ headline: e.target.value })}
                  className="w-full p-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)] resize-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Texto secundario
                </span>
                <textarea
                  rows={3}
                  value={slide.body}
                  onChange={(e) => patchSlide({ body: e.target.value })}
                  className="w-full p-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)] resize-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Llamada a la acción (CTA)
                </span>
                <input
                  type="text"
                  value={slide.cta}
                  onChange={(e) => patchSlide({ cta: e.target.value })}
                  placeholder="Opcional"
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)]"
                />
              </label>

              <div className="pt-2 border-t border-[var(--ui-border)] grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--ui-muted)]">Marca</span>
                  <input
                    type="text"
                    value={project.brief.brand}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        brief: { ...prev.brief, brand: e.target.value },
                      }))
                    }
                    className="w-full h-8 px-2 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--ui-muted)]">Handle</span>
                  <input
                    type="text"
                    value={project.brief.handle}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        brief: { ...prev.brief, handle: e.target.value },
                      }))
                    }
                    className="w-full h-8 px-2 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  />
                </label>
              </div>
            </>
          )}

          {inspectorTab === "image" && (
            <>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) await handlePhotoUpload(f);
                  e.target.value = "";
                }}
              />
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="flex-1 h-9 px-3 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {slide.mediaId ? "Cambiar fotografía" : "Cargar fotografía"}
                  </button>
                  {slide.mediaId && (
                    <button
                      type="button"
                      onClick={() => patchSlide({ mediaId: undefined }, true)}
                      title="Quitar imagen"
                      className="h-9 px-2.5 bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setOpenverseOpen(true)}
                  className="w-full h-8 px-3 flex items-center justify-center gap-2 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5 text-[var(--ui-muted)]" />
                  Catálogo Open-Source (Openverse · Met · ArtIC · Wiki)
                </button>
              </div>

              <div className="space-y-3 pt-1">
                <div className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Encuadre y Etalonaje
                </div>

                {(
                  [
                    { key: "scale", label: "Zoom", min: 0.6, max: 2.2, step: 0.05, unit: "×" },
                    { key: "offsetX", label: "Desplazamiento X", min: -0.5, max: 0.5, step: 0.02, unit: "" },
                    { key: "offsetY", label: "Desplazamiento Y", min: -0.5, max: 0.5, step: 0.02, unit: "" },
                    { key: "brightness", label: "Exposición", min: 55, max: 145, step: 1, unit: "%" },
                    { key: "contrast", label: "Contraste", min: 60, max: 160, step: 1, unit: "%" },
                    { key: "saturation", label: "Saturación", min: 0, max: 160, step: 1, unit: "%" },
                    { key: "temperature", label: "Temperatura", min: -40, max: 40, step: 1, unit: "" },
                    { key: "scrim", label: "Veladura de contraste", min: 0, max: 0.85, step: 0.05, unit: "" },
                    { key: "grain", label: "Grano fílmico", min: 0, max: 0.35, step: 0.02, unit: "" },
                  ] as const
                ).map((ctl) => (
                  <div key={ctl.key} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[var(--ui-muted)]">{ctl.label}</span>
                      <span className="font-mono-num text-[var(--ui-ink)]">
                        {Number(slide.grade[ctl.key]).toFixed(ctl.step < 1 ? 2 : 0)}
                        {ctl.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      className="w-full studio-slider"
                      min={ctl.min}
                      max={ctl.max}
                      step={ctl.step}
                      value={slide.grade[ctl.key]}
                      onChange={(e) =>
                        patchGrade({ [ctl.key]: Number(e.target.value) })
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[var(--ui-border)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                    Logotipo de marca (PNG/SVG)
                  </span>
                  {project.graphic.logo.mediaId && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject(
                          (prev) => ({
                            ...prev,
                            graphic: {
                              ...prev.graphic,
                              logo: { ...prev.graphic.logo, mediaId: undefined },
                            },
                          }),
                          true
                        )
                      }
                      className="text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) await handleLogoUpload(f);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="w-full h-8 text-[12px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                >
                  {project.graphic.logo.mediaId ? "Reemplazar logotipo" : "Subir logotipo"}
                </button>
                {project.graphic.logo.mediaId && (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={project.graphic.logo.position}
                      onChange={(e) =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          graphic: {
                            ...prev.graphic,
                            logo: {
                              ...prev.graphic.logo,
                              position: e.target.value as
                                | "top-left"
                                | "top-right"
                                | "bottom-left"
                                | "bottom-right",
                            },
                          },
                        }))
                      }
                      className="h-8 px-2 text-[11px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                    >
                      <option value="top-left">Sup. Izquierda</option>
                      <option value="top-right">Sup. Derecha</option>
                      <option value="bottom-left">Inf. Izquierda</option>
                      <option value="bottom-right">Inf. Derecha</option>
                    </select>
                    <input
                      type="range"
                      min={0.5}
                      max={2}
                      step={0.1}
                      value={project.graphic.logo.scale}
                      onChange={(e) =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          graphic: {
                            ...prev.graphic,
                            logo: {
                              ...prev.graphic.logo,
                              scale: Number(e.target.value),
                            },
                          },
                        }))
                      }
                      className="studio-slider my-auto"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {inspectorTab === "style" && (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                    Catálogo cromático ({Object.keys(EDITORIAL_PALETTES).length})
                  </span>
                  <select
                    value={paletteCategory}
                    onChange={(e) => setPaletteCategory(e.target.value)}
                    className="h-6 px-1.5 text-[10px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                  >
                    {PALETTE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-0.5">
                  {Object.values(EDITORIAL_PALETTES)
                    .filter(
                      (pal) =>
                        paletteCategory === "Todos" ||
                        pal.category === paletteCategory
                    )
                    .map((pal) => {
                      const active = project.graphic.palette === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() =>
                            onUpdateProject(
                              (prev) => ({
                                ...prev,
                                graphic: { ...prev.graphic, palette: pal.id },
                              }),
                              true
                            )
                          }
                          className={`flex items-center gap-2 px-2.5 py-2 rounded text-left border transition-colors cursor-pointer ${
                            active
                              ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                              : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-white/15 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${pal.bgStart} 50%, ${pal.accent} 50%)`,
                            }}
                          />
                          <span className="text-[11px] truncate">{pal.name}</span>
                        </button>
                      );
                    })}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Paleta específica de esta lámina
                </span>
                <select
                  value={slide.paletteOverride || ""}
                  onChange={(e) =>
                    patchSlide(
                      { paletteOverride: e.target.value as EditorialPaletteId | "" },
                      true
                    )
                  }
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  <option value="">Heredar del proyecto</option>
                  {Object.values(EDITORIAL_PALETTES).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Dirección tipográfica
                </span>
                <select
                  value={project.graphic.fontStyle}
                  onChange={(e) =>
                    onUpdateProject(
                      (prev) => ({
                        ...prev,
                        graphic: {
                          ...prev.graphic,
                          fontStyle: e.target.value as FontStyleId,
                        },
                      }),
                      true
                    )
                  }
                  className="w-full h-8 px-2.5 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Alineación
                </span>
                <div className="grid grid-cols-3 gap-1 bg-[var(--ui-surface-2)] p-1 rounded border border-[var(--ui-border)]">
                  {(
                    [
                      { id: "left", icon: AlignLeft },
                      { id: "center", icon: AlignCenter },
                      { id: "right", icon: AlignRight },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => patchSlide({ align: item.id }, true)}
                        className={`h-7 flex items-center justify-center rounded cursor-pointer ${
                          slide.align === item.id
                            ? "bg-[var(--ui-surface-2)] text-[var(--ui-ink)]"
                            : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[var(--ui-muted)]">Escala de titular</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">
                      {Math.round(slide.headlineScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.4}
                    step={0.02}
                    value={slide.headlineScale}
                    onChange={(e) =>
                      patchSlide({ headlineScale: Number(e.target.value) })
                    }
                    className="w-full studio-slider"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[var(--ui-muted)]">Interlineado</span>
                    <span className="font-mono-num text-[var(--ui-ink)]">
                      {slide.lineHeight.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.95}
                    max={1.45}
                    step={0.02}
                    value={slide.lineHeight}
                    onChange={(e) =>
                      patchSlide({ lineHeight: Number(e.target.value) })
                    }
                    className="w-full studio-slider"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--ui-border)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                    Ajuste manual de color
                  </span>
                  {(slide.customBg || slide.customInk || slide.customAccent) && (
                    <button
                      type="button"
                      onClick={() =>
                        patchSlide(
                          {
                            customBg: undefined,
                            customInk: undefined,
                            customAccent: undefined,
                          },
                          true
                        )
                      }
                      className="text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                    >
                      Restablecer
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] text-[var(--ui-muted)]">
                  <label className="space-y-1">
                    <span>Fondo</span>
                    <input
                      type="color"
                      value={
                        slide.customBg ||
                        EDITORIAL_PALETTES[
                          slide.paletteOverride || project.graphic.palette
                        ].bgStart
                      }
                      onChange={(e) => patchSlide({ customBg: e.target.value })}
                      className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Texto</span>
                    <input
                      type="color"
                      value={
                        slide.customInk ||
                        EDITORIAL_PALETTES[
                          slide.paletteOverride || project.graphic.palette
                        ].ink
                      }
                      onChange={(e) => patchSlide({ customInk: e.target.value })}
                      className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                    />
                  </label>
                  <label className="space-y-1">
                    <span>Acento</span>
                    <input
                      type="color"
                      value={
                        slide.customAccent ||
                        EDITORIAL_PALETTES[
                          slide.paletteOverride || project.graphic.palette
                        ].accent
                      }
                      onChange={(e) =>
                        patchSlide({ customAccent: e.target.value })
                      }
                      className="w-full h-7 bg-transparent border border-[var(--ui-border)] rounded cursor-pointer"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={applyStyleToAllSlides}
                  className="w-full h-8 mt-2 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
                >
                  Aplicar estilo y colores a todo el carrusel ({slides.length})
                </button>
              </div>

              <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
                <span className="text-[11px] font-medium text-[var(--ui-muted)] block">
                  Biblioteca de Carátulas y Pósters ({GRAPHIC_TEMPLATE_LIBRARY.length})
                </span>
                <div className="space-y-1.5">
                  {GRAPHIC_TEMPLATE_LIBRARY.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        const created = buildSlideFromTemplate(tpl);
                        onUpdateProject(
                          (prev) => ({
                            ...prev,
                            graphic: {
                              ...prev.graphic,
                              palette: tpl.palette,
                              slides: [...prev.graphic.slides, created],
                            },
                          }),
                          true
                        );
                        onSelectSlide(slides.length);
                      }}
                      className="w-full p-2 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-left cursor-pointer space-y-0.5"
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--ui-ink)]">
                        <span>+ {tpl.name}</span>
                        <span className="text-[9px] font-mono text-[var(--ui-accent)]">{tpl.palette}</span>
                      </div>
                      <div className="text-[10px] text-[var(--ui-muted)] truncate">{tpl.headline}</div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </aside>

      <OpenverseModal
        open={openverseOpen}
        mode="image"
        onClose={() => setOpenverseOpen(false)}
        onRegisterMedia={(file) => onRegisterMedia(file, "image")}
        onSelectAsset={(asset) => patchSlide({ mediaId: asset.id }, true)}
      />
    </div>
  );
}

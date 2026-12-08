import { useEffect, useState } from "react";
import { Cpu, Home, Library, Palette, Redo2, Sparkles, Undo2 } from "lucide-react";
import { AI_PROVIDER_META } from "../engine/aiRouter";
import type { AiStudioSettings, StudioMode, UiThemeId } from "../types/studio";

interface TopBarProps {
  activeMode: StudioMode;
  uiTheme: UiThemeId;
  aiSettings: AiStudioSettings;
  presets: { id: string; label: string }[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSelectMode: (mode: StudioMode) => void;
  onSelectTheme: (theme: UiThemeId) => void;
  onApplyPreset: (presetId: string) => void;
  onOpenAiModal: () => void;
  onOpenExport: () => void;
}

const UI_THEME_OPTIONS: { id: UiThemeId; label: string }[] = [
  { id: "forja-pro", label: "Forja Oscuro" },
  { id: "pastel-cozy", label: "Pastel Cozy" },
  { id: "neon-pop", label: "Neón Pop" },
  { id: "editorial-claro", label: "Editorial Claro" },
];

const GROUPS: {
  id: string;
  label: string;
  modes: { id: StudioMode; label: string }[];
}[] = [
  {
    id: "juegos",
    label: "Juegos & Fiesta 3D",
    modes: [
      { id: "forjasparty", label: "Forjas Party 3D" },
      { id: "ultraforge", label: "UltraForge 3D" },
      { id: "scene3d", label: "Estudio 3D" },
      { id: "pixel2d", label: "Pixel 2D" },
      { id: "artforge", label: "ArtForge Sprites" },
    ],
  },
  {
    id: "publicidad",
    label: "Diseño & Reels",
    modes: [
      { id: "graphic", label: "Forja Gráfica" },
      { id: "video", label: "Reels y Vídeo" },
      { id: "campaign", label: "Campaña & Presets" },
    ],
  },
  {
    id: "comic",
    label: "Cómic & Historias",
    modes: [
      { id: "webtoon", label: "Webtoon & Viñetas" },
      { id: "narraforge", label: "NarraForge Novelas" },
      { id: "mundoforge", label: "MundoForge Lore" },
    ],
  },
  {
    id: "flash",
    label: "Animación 2D",
    modes: [
      { id: "calicoforge", label: "CalicoForge · Animación 2D" },
    ],
  },
  {
    id: "forjas",
    label: "Música & Estudio",
    modes: [
      { id: "musica", label: "Música & Beats" },
      { id: "tiempoforge", label: "Calendario" },
      { id: "motorforge", label: "WebApps" },
      { id: "oficioforge", label: "Documentos" },
      { id: "ojos", label: "Revisión QA" },
      { id: "gitforge", label: "Versiones" },
    ],
  },
];

export function TopBar({
  activeMode,
  uiTheme,
  aiSettings,
  presets,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSelectMode,
  onSelectTheme,
  onApplyPreset,
  onOpenAiModal,
  onOpenExport,
}: TopBarProps) {
  const activeGroup =
    GROUPS.find((g) => g.modes.some((m) => m.id === activeMode)) ?? GROUPS[0];

  const [selectedGroup, setSelectedGroup] = useState(activeGroup.id);
  useEffect(() => {
    setSelectedGroup(activeGroup.id);
  }, [activeGroup.id]);
  const currentGroup = GROUPS.find((g) => g.id === selectedGroup) ?? activeGroup;

  return (
    <div className="flex flex-col shrink-0 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-ink)]">
      <header className="h-12 px-5 flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onSelectMode("hub")}
            className="font-display text-[15px] font-bold tracking-tight text-[var(--ui-accent)] cursor-pointer hover:opacity-90"
            title="Ir al Centro de Estudios"
          >
            FORJAS
          </button>
          <button
            type="button"
            onClick={() => onSelectMode("hub")}
            className={`h-7 px-2.5 rounded text-[11px] font-medium flex items-center gap-1.5 border cursor-pointer transition-colors ${
              activeMode === "hub"
                ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] border-[var(--ui-accent)] font-semibold"
                : "bg-[var(--ui-surface-2)] text-[var(--ui-muted)] border-[var(--ui-border)] hover:text-[var(--ui-ink)]"
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            Inicio
          </button>
          <button
            type="button"
            onClick={() => onSelectMode("library")}
            className={`h-7 px-2.5 rounded text-[11px] font-medium flex items-center gap-1.5 border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              activeMode === "library"
                ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] border-[var(--ui-accent)] font-semibold"
                : "bg-[var(--ui-surface-2)] text-[var(--ui-muted)] border-[var(--ui-border)] hover:text-[var(--ui-ink)]"
            }`}
          >
            <Library className="w-3.5 h-3.5" />
            Bibliotecas
          </button>
        </div>

        <nav aria-label="Grupos de Forjas" className="flex items-center gap-5 h-full shrink-0">
          {GROUPS.map((g) => {
            const inGroup = activeMode !== "hub" && activeMode !== "library" && g.modes.some((m) => m.id === activeMode);
            const isSelected = activeMode !== "hub" && activeMode !== "library" && g.id === selectedGroup;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setSelectedGroup(g.id);
                  onSelectMode(g.modes[0].id);
                }}
                className={`relative h-full px-1 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  inGroup || isSelected
                    ? "text-[var(--ui-ink)] font-semibold"
                    : "text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {g.label}
                {(inGroup || isSelected) && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--ui-accent)]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAiModal}
            title="Configurar Gemini, GPT, Claude, Ollama o LM Studio y Puente Mar de Vidrio"
            className="h-8 px-2.5 flex items-center gap-1.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] hover:border-[var(--ui-accent)] text-[11px] font-medium text-[var(--ui-ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Cpu className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
            <span>Multi-IA:</span>
            <span className="font-mono text-[var(--ui-accent)]">
              {AI_PROVIDER_META[aiSettings.provider].badge}
            </span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Deshacer (Ctrl+Z)"
              className="h-8 w-8 flex items-center justify-center rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Rehacer (Ctrl+Y / Ctrl+Shift+Z)"
              className="h-8 w-8 flex items-center justify-center rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)] disabled:opacity-35 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <label className="flex items-center gap-1.5 h-8 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px]">
            <Palette className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
            <select
              aria-label="Tema visual de la aplicación"
              value={uiTheme}
              onChange={(e) => onSelectTheme(e.target.value as UiThemeId)}
              className="bg-transparent text-[var(--ui-ink)] focus:outline-none cursor-pointer"
            >
              {UI_THEME_OPTIONS.map((t) => (
                <option
                  key={t.id}
                  value={t.id}
                  className="bg-[var(--ui-surface)] text-[var(--ui-ink)]"
                >
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onOpenExport}
            className="px-3.5 py-1.5 text-[12px] font-semibold bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] hover:opacity-90 rounded-md transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            Exportar Suite
          </button>
        </div>
      </header>

      {/* Sub-Studio Switcher Strip + Quick Style Presets */}
      <div className="h-9 px-5 bg-[var(--ui-bg)] border-t border-[var(--ui-border)] flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--ui-muted)]">
            {activeMode === "hub" || activeMode === "library" ? "Acceso Rápido:" : `${currentGroup.label}:`}
          </span>
          <div className="flex items-center gap-1.5">
            {currentGroup.modes.map((m) => {
              const active = activeMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMode(m.id)}
                  className={`h-7 px-3 rounded text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--ui-surface)] text-[var(--ui-ink)] border border-[var(--ui-accent)] font-semibold"
                      : "bg-[var(--ui-surface-2)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] border border-transparent"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex items-center gap-1.5 text-[11px] text-[var(--ui-muted)] shrink-0">
          <Sparkles className="w-3 h-3 text-[#EC4899]" />
          <span>Cargar estilo:</span>
          <select
            aria-label="Cargar plantilla creativa"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                onApplyPreset(e.target.value);
                e.target.value = "";
              }
            }}
            className="h-6 px-2 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[var(--ui-ink)] text-[11px] cursor-pointer focus:outline-none"
          >
            <option value="" disabled className="bg-[var(--ui-surface)] text-[var(--ui-ink)]">
              Elegir plantilla...
            </option>
            {presets.map((p) => (
              <option
                key={p.id}
                value={p.id}
                className="bg-[var(--ui-surface)] text-[var(--ui-ink)]"
              >
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}

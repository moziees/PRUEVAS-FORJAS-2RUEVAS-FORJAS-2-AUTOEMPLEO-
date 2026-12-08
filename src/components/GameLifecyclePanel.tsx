import { Film, Plus, Play, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import type {
  GameCutsceneRole,
  GameCutsceneSlot,
  GameCutsceneSource,
  GameCutsceneTrigger,
  GameLifecycleConfig,
  MediaAsset,
  NarraForgeProject,
  WebtoonEpisode,
} from "../types/studio";
import { uid } from "../data/presets";

interface GameLifecyclePanelProps {
  lifecycle: GameLifecycleConfig;
  mediaMap: Map<string, MediaAsset>;
  narraforge?: NarraForgeProject;
  webtoon?: WebtoonEpisode;
  levelCount?: number;
  onChange: (next: GameLifecycleConfig) => void;
  onTestSequence: (startAt?: "menu" | "credits") => void;
}

const ROLE_LABELS: { id: GameCutsceneRole; label: string }[] = [
  { id: "intro", label: "Intro / Prólogo" },
  { id: "cinematica", label: "Cinemática / Clip" },
  { id: "dialogo", label: "Diálogo / Historia" },
  { id: "tutorial", label: "Pantalla Tutorial" },
  { id: "carga", label: "Pantalla de Carga" },
  { id: "final", label: "Escena / Vídeo Final" },
  { id: "creditos", label: "Créditos" },
];

const TRIGGER_LABELS: { id: GameCutsceneTrigger; label: string }[] = [
  { id: "inicio", label: "Al iniciar juego" },
  { id: "nivel", label: "Al entrar en nivel" },
  { id: "victoria", label: "Al completar (Victoria)" },
  { id: "gameover", label: "Al caer (Game Over)" },
  { id: "manual", label: "Solo manual" },
];

export function GameLifecyclePanel({
  lifecycle,
  mediaMap,
  narraforge,
  webtoon,
  levelCount = 1,
  onChange,
  onTestSequence,
}: GameLifecyclePanelProps) {
  const mediaList = Array.from(mediaMap.values());

  const updateStartMenu = (patch: Partial<GameLifecycleConfig["startMenu"]>) => {
    onChange({
      ...lifecycle,
      startMenu: { ...lifecycle.startMenu, ...patch },
    });
  };

  const addSlot = (presetRole: GameCutsceneRole = "cinematica") => {
    const newSlot: GameCutsceneSlot = {
      id: uid("cut"),
      title:
        presetRole === "final"
          ? "Secuencia Final"
          : presetRole === "tutorial"
          ? "Controles e Instrucciones"
          : "Nueva Escena",
      role: presetRole,
      trigger:
        presetRole === "final" || presetRole === "creditos"
          ? "victoria"
          : "inicio",
      levelIndex: 0,
      sourceType: "texto",
      speaker: "SISTEMA",
      text: "Texto o secuencia narrativa de la escena.",
      autoAdvanceSec: 0,
      allowSkip: true,
    };
    onChange({ ...lifecycle, slots: [...lifecycle.slots, newSlot] });
  };

  const updateSlot = (id: string, patch: Partial<GameCutsceneSlot>) => {
    onChange({
      ...lifecycle,
      slots: lifecycle.slots.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const removeSlot = (id: string) => {
    onChange({
      ...lifecycle,
      slots: lifecycle.slots.filter((s) => s.id !== id),
    });
  };

  const moveSlot = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= lifecycle.slots.length) return;
    const copy = [...lifecycle.slots];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    onChange({ ...lifecycle, slots: copy });
  };

  const importFromNarraForge = () => {
    if (!narraforge?.scenes?.length) return;
    const imported: GameCutsceneSlot[] = narraforge.scenes.slice(0, 4).map((sc, i) => ({
      id: uid("cut_nf"),
      title: sc.title,
      role: i === 0 ? "intro" : i === narraforge.scenes.length - 1 ? "final" : "dialogo",
      trigger: i === 0 ? "inicio" : i === narraforge.scenes.length - 1 ? "victoria" : "nivel",
      levelIndex: Math.min(Math.max(0, levelCount - 1), i),
      sourceType: "narraforge",
      speaker: sc.dialogueSpeaker || "NARRADOR",
      text: `${sc.script}\n\n${sc.dialogueLine || ""}`.trim(),
      allowSkip: true,
    }));
    onChange({
      ...lifecycle,
      startMenu: {
        ...lifecycle.startMenu,
        headline: narraforge.title || lifecycle.startMenu.headline,
        tagline: narraforge.premise || lifecycle.startMenu.tagline,
      },
      slots: imported,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--ui-border)]">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
            Ciclo Completo del Juego
          </div>
          <div className="text-[11px] text-[var(--ui-muted)]">
            Menú de inicio, intro, vídeos/cinemáticas, pantallas de nivel, final y créditos
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onTestSequence("menu")}
            className="h-8 px-3 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Probar Menú + Intro
          </button>
          <button
            type="button"
            onClick={() => onTestSequence("credits")}
            className="h-8 px-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] cursor-pointer"
          >
            Ver Final & Créditos
          </button>
        </div>
      </div>

      {/* Start Menu Section */}
      <section className="p-3 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
            1. Menú de Inicio (Pantalla de Título)
          </span>
          <label className="flex items-center gap-1.5 text-[11px] text-[var(--ui-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={lifecycle.startMenu.enabled}
              onChange={(e) => updateStartMenu({ enabled: e.target.checked })}
              className="accent-[#4C7CF3]"
            />
            Activar menú inicial
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-[var(--ui-muted)] mb-1">Título Principal</label>
            <input
              type="text"
              value={lifecycle.startMenu.headline}
              onChange={(e) => updateStartMenu({ headline: e.target.value })}
              className="w-full h-8 px-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[12px] text-[var(--ui-ink)]"
            />
          </div>
          <div>
            <label className="block text-[10px] text-[var(--ui-muted)] mb-1">Subtítulo / Edición</label>
            <input
              type="text"
              value={lifecycle.startMenu.subtitle}
              onChange={(e) => updateStartMenu({ subtitle: e.target.value })}
              className="w-full h-8 px-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[12px] text-[var(--ui-ink)]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] text-[var(--ui-muted)] mb-1">Lema / Sinopsis corta</label>
            <input
              type="text"
              value={lifecycle.startMenu.tagline}
              onChange={(e) => updateStartMenu({ tagline: e.target.value })}
              className="w-full h-8 px-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[12px] text-[var(--ui-ink)]"
            />
          </div>
          <div>
            <label className="block text-[10px] text-[var(--ui-muted)] mb-1">Botón de Arranque</label>
            <input
              type="text"
              value={lifecycle.startMenu.ctaLabel}
              onChange={(e) => updateStartMenu({ ctaLabel: e.target.value })}
              className="w-full h-8 px-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[12px] text-[var(--ui-ink)]"
            />
          </div>
          <div>
            <label className="block text-[10px] text-[var(--ui-muted)] mb-1">Fondo (Imagen o Vídeo del Proyecto)</label>
            <select
              value={lifecycle.startMenu.bgMediaId || ""}
              onChange={(e) =>
                updateStartMenu({ bgMediaId: e.target.value || undefined })
              }
              className="w-full h-8 px-2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[11px] text-[var(--ui-ink)]"
            >
              <option value="">Fondo oscuro editorial</option>
              {mediaList
                .filter((m) => m.kind === "image" || m.kind === "video")
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    [{m.kind.toUpperCase()}] {m.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </section>

      {/* Cutscenes & Screens */}
      <section className="p-3 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
            2. Intro, Cinemáticas, Vídeos, Pantallas y Final
          </span>
          <div className="flex flex-wrap gap-1.5">
            {narraforge && (
              <button
                type="button"
                onClick={importFromNarraForge}
                className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[10px] text-[var(--ui-accent)] cursor-pointer"
              >
                Importar guión NarraForge
              </button>
            )}
            <button
              type="button"
              onClick={() => addSlot("cinematica")}
              className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[10px] text-[var(--ui-ink)] flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              Añadir Escena
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {lifecycle.slots.map((slot, idx) => (
            <div
              key={slot.id}
              className="p-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <Film className="w-3.5 h-3.5 text-[var(--ui-muted)] shrink-0" />
                  <input
                    type="text"
                    value={slot.title}
                    onChange={(e) => updateSlot(slot.id, { title: e.target.value })}
                    className="bg-transparent text-[12px] font-medium text-[var(--ui-ink)] border-b border-transparent focus:border-[var(--ui-accent)] outline-none min-w-0 flex-1"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveSlot(idx, -1)}
                    disabled={idx === 0}
                    className="p-1 text-[var(--ui-muted)] hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Subir"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSlot(idx, 1)}
                    disabled={idx === lifecycle.slots.length - 1}
                    className="p-1 text-[var(--ui-muted)] hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Bajar"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSlot(slot.id)}
                    className="p-1 text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
                    title="Eliminar escena"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                <select
                  value={slot.role}
                  onChange={(e) =>
                    updateSlot(slot.id, { role: e.target.value as GameCutsceneRole })
                  }
                  className="h-7 px-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[11px] text-[var(--ui-ink)]"
                >
                  {ROLE_LABELS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>

                <select
                  value={slot.trigger}
                  onChange={(e) =>
                    updateSlot(slot.id, {
                      trigger: e.target.value as GameCutsceneTrigger,
                    })
                  }
                  className="h-7 px-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[11px] text-[var(--ui-ink)]"
                >
                  {TRIGGER_LABELS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>

                <select
                  value={slot.sourceType}
                  onChange={(e) =>
                    updateSlot(slot.id, {
                      sourceType: e.target.value as GameCutsceneSource,
                    })
                  }
                  className="h-7 px-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[11px] text-[var(--ui-ink)]"
                >
                  <option value="texto">Texto / Diálogo</option>
                  <option value="media">Vídeo / Imagen / Audio</option>
                  <option value="webtoon">
                    Cómic Webtoon ({webtoon?.panels.length || 0} viñetas)
                  </option>
                  <option value="narraforge">NarraForge</option>
                  <option value="creditos">Créditos finales</option>
                </select>
              </div>

              {slot.trigger === "nivel" && levelCount > 1 && (
                <div className="flex items-center gap-2 text-[11px] text-[var(--ui-muted)]">
                  <span>Disparar al iniciar nivel:</span>
                  <select
                    value={slot.levelIndex ?? 0}
                    onChange={(e) =>
                      updateSlot(slot.id, { levelIndex: Number(e.target.value) })
                    }
                    className="h-7 px-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[11px] text-[var(--ui-ink)]"
                  >
                    {Array.from({ length: levelCount }).map((_, i) => (
                      <option key={i} value={i}>
                        Nivel {i + 1}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {slot.sourceType === "media" && (
                <select
                  value={slot.mediaId || ""}
                  onChange={(e) =>
                    updateSlot(slot.id, { mediaId: e.target.value || undefined })
                  }
                  className="w-full h-8 px-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[11px] text-[var(--ui-ink)]"
                >
                  <option value="">Selecciona vídeo, imagen o audio de Galería...</option>
                  {mediaList.map((m) => (
                    <option key={m.id} value={m.id}>
                      [{m.kind.toUpperCase()}] {m.name}
                    </option>
                  ))}
                </select>
              )}

              {(slot.sourceType === "texto" || slot.sourceType === "narraforge") && (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    placeholder="Personaje / Locutor (ej. CENTRAL)"
                    value={slot.speaker || ""}
                    onChange={(e) => updateSlot(slot.id, { speaker: e.target.value })}
                    className="w-full h-7 px-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[11px] text-[var(--ui-accent)]"
                  />
                  <textarea
                    rows={2}
                    value={slot.text || ""}
                    onChange={(e) => updateSlot(slot.id, { text: e.target.value })}
                    className="w-full p-2 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[11px] text-[var(--ui-ink)] resize-none"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Ending & Credits */}
      <section className="p-3 bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
            3. Pantalla Final y Créditos Rodantes
          </span>
          <label className="flex items-center gap-1.5 text-[11px] text-[var(--ui-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={lifecycle.autoPlayCreditsOnWin}
              onChange={(e) =>
                onChange({ ...lifecycle, autoPlayCreditsOnWin: e.target.checked })
              }
              className="accent-[#4C7CF3]"
            />
            Mostrar créditos al ganar
          </label>
        </div>

        <div>
          <label className="block text-[10px] text-[var(--ui-muted)] mb-1">Mensaje Final de Victoria</label>
          <input
            type="text"
            value={lifecycle.endingSummary}
            onChange={(e) => onChange({ ...lifecycle, endingSummary: e.target.value })}
            className="w-full h-8 px-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[12px] text-[var(--ui-ink)]"
          />
        </div>

        <div>
          <label className="block text-[10px] text-[var(--ui-muted)] mb-1">
            Líneas de Créditos (una por línea)
          </label>
          <textarea
            rows={4}
            value={lifecycle.creditsLines.join("\n")}
            onChange={(e) =>
              onChange({
                ...lifecycle,
                creditsLines: e.target.value.split("\n"),
              })
            }
            className="w-full p-2 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[11px] font-mono text-[var(--ui-ink)]"
          />
        </div>
      </section>
    </div>
  );
}

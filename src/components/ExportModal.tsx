import { useState } from "react";
import { BookOpen, Box, Briefcase, Download, FileArchive, FileCode2, Film, Gamepad2, Globe, Image, Layers, Music, Sparkles, X, Zap } from "lucide-react";
import {
  buildSrt,
  buildVtt,
  downloadBlob,
  exportAutoempleoClientKitZip,
  exportCarouselZip,
  exportCreativeReleaseKitZip,
  exportNarraForgeInteractiveBookHtml,
  exportOmnichannelBatchZip,
  exportSlidePng,
  exportWebtoonReaderHtml,
  exportWebtoonStripPng,
  exportWebtoonZip,
  packPortableProject,
  slugifyName,
} from "../engine/exporters";
import { synthesizeSequencerPatternWav } from "../engine/musicSynth";
import { buildStandalone2DHtml } from "../engine/pixel2dExport";
import { buildStandaloneGame3DHtml } from "../engine/game3dEngine";
import {
  defaultCalicoEpisode,
  defaultForgeSuite,
  defaultGame3D,
  defaultGameLifecycle,
  defaultPixel2D,
  defaultScene3D,
} from "../data/presets";
import { buildStandaloneCalicoHtml } from "./CalicoForgeStudio";
import { serializeLifecycleMediaForHtml } from "./GameShellOverlay";
import type { MediaAsset, PubliForgeProject } from "../types/studio";

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  project: PubliForgeProject;
  mediaMap: Map<string, MediaAsset>;
  selectedSlideIndex: number;
  onGoToVideoStudio: () => void;
}

export function ExportModal({
  open,
  onClose,
  project,
  mediaMap,
  selectedSlideIndex,
  onGoToVideoStudio,
}: ExportModalProps) {
  const [busyLabel, setBusyLabel] = useState<string>("");
  const [error, setError] = useState<string>("");

  if (!open) return null;

  const baseName = slugifyName(project.brief.name || project.brief.brand);
  const activeSlide =
    project.graphic.slides[selectedSlideIndex] ?? project.graphic.slides[0];

  const runAction = async (label: string, fn: () => Promise<void>) => {
    setError("");
    setBusyLabel(label);
    try {
      await fn();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al exportar.");
    } finally {
      setBusyLabel("");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Exportar entregables"
    >
      <div className="w-full max-w-[560px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded-lg shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--ui-border)] flex items-center justify-between">
          <div>
            <h2 className="font-display text-[15px] font-semibold text-[var(--ui-ink)]">
              Exportar Entregables y Proyecto
            </h2>
            <p className="text-[12px] text-[var(--ui-muted)] mt-0.5">
              {project.brief.name || "Campaña sin título"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-[var(--ui-surface-2)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!!busyLabel || !activeSlide}
              onClick={() =>
                runAction("Exportando PNG...", () =>
                  exportSlidePng(
                    project,
                    activeSlide,
                    mediaMap,
                    `${baseName}-${selectedSlideIndex + 1}.png`
                  )
                )
              }
              className="p-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-left flex items-start gap-3 cursor-pointer disabled:opacity-40"
            >
              <Image className="w-4 h-4 text-[var(--ui-ink)] mt-0.5 shrink-0" />
              <div>
                <div className="text-[12px] font-medium text-[var(--ui-ink)]">
                  Lámina actual (.PNG)
                </div>
                <div className="text-[11px] text-[var(--ui-muted)]">
                  Resolución nativa completa
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={!!busyLabel}
              onClick={() =>
                runAction("Empaquetando carrusel...", () =>
                  exportCarouselZip(project, mediaMap, setBusyLabel)
                )
              }
              className="p-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-left flex items-start gap-3 cursor-pointer disabled:opacity-40"
            >
              <FileArchive className="w-4 h-4 text-[var(--ui-ink)] mt-0.5 shrink-0" />
              <div>
                <div className="text-[12px] font-medium text-[var(--ui-ink)]">
                  Carrusel completo (.ZIP)
                </div>
                <div className="text-[11px] text-[var(--ui-muted)]">
                  {project.graphic.slides.length} piezas formato actual
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={!!busyLabel}
              onClick={() =>
                runAction("Generando kit omnicanal 4 formatos...", () =>
                  exportOmnichannelBatchZip(project, mediaMap, setBusyLabel)
                )
              }
              className="p-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-left flex items-start gap-3 cursor-pointer disabled:opacity-40 sm:col-span-2"
            >
              <Layers className="w-4 h-4 text-[var(--ui-accent)] mt-0.5 shrink-0" />
              <div>
                <div className="text-[12px] font-medium text-[var(--ui-ink)]">
                  Kit Omnicanal Multi-Formato (.ZIP)
                </div>
                <div className="text-[11px] text-[var(--ui-muted)]">
                  Renderiza todas las láminas en 4:5, 1:1, 9:16 y 16:9 + copys sociales
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={!!busyLabel}
              onClick={() =>
                runAction("Generando tira webtoon...", () =>
                  exportWebtoonStripPng(project, mediaMap)
                )
              }
              className="p-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-left flex items-start gap-3 cursor-pointer disabled:opacity-40"
            >
              <Download className="w-4 h-4 text-[var(--ui-ink)] mt-0.5 shrink-0" />
              <div>
                <div className="text-[12px] font-medium text-[var(--ui-ink)]">
                  Webtoon continuo (.PNG)
                </div>
                <div className="text-[11px] text-[var(--ui-muted)]">
                  Episodio vertical completo
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={!!busyLabel}
              onClick={() =>
                runAction("Exportando viñetas...", () =>
                  exportWebtoonZip(project, mediaMap)
                )
              }
              className="p-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-left flex items-start gap-3 cursor-pointer disabled:opacity-40"
            >
              <FileArchive className="w-4 h-4 text-[var(--ui-ink)] mt-0.5 shrink-0" />
              <div>
                <div className="text-[12px] font-medium text-[var(--ui-ink)]">
                  Viñetas sueltas (.ZIP)
                </div>
                <div className="text-[11px] text-[var(--ui-muted)]">
                  {project.webtoon.panels.length} paneles individuales
                </div>
              </div>
            </button>
          </div>

          <div className="pt-3 border-t border-[var(--ui-border)] grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onGoToVideoStudio();
              }}
              className="h-9 px-3 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              Ir a Render Vídeo
            </button>
            <button
              type="button"
              onClick={() =>
                downloadBlob(
                  new Blob([buildSrt(project.graphic.slides)], {
                    type: "text/plain;charset=utf-8",
                  }),
                  `${baseName}.srt`
                )
              }
              className="h-9 px-3 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              Subtítulos .SRT
            </button>
            <button
              type="button"
              onClick={() =>
                downloadBlob(
                  new Blob([buildVtt(project.graphic.slides)], {
                    type: "text/vtt;charset=utf-8",
                  }),
                  `${baseName}.vtt`
                )
              }
              className="h-9 px-3 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              Subtítulos .VTT
            </button>
          </div>

          {/* Direct Cross-Forge Outputs */}
          <div className="pt-3 border-t border-[var(--ui-border)] space-y-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ui-muted)]">
              Exportación Directa de Forjas
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  const nf = project.forges?.narraforge ?? defaultForgeSuite().narraforge;
                  const md = [
                    `# ${nf.title}`,
                    `*${nf.genre} · ${nf.literaryStyle || "Prosa literaria"}*`,
                    "",
                    `## Premisa\n${nf.premise}`,
                    "",
                    ...nf.scenes.map(
                      (s, i) =>
                        `## Capítulo ${s.chapter || i + 1}: ${s.title}\n*Acto ${s.act} · ${s.location}*\n\n${s.script}${
                          s.dialogueLine ? `\n\n**${s.dialogueSpeaker || "Voz"}:** «${s.dialogueLine}»` : ""
                        }`
                    ),
                  ].join("\n\n");
                  downloadBlob(
                    new Blob([md], { type: "text/markdown;charset=utf-8" }),
                    `${slugifyName(nf.title, "manuscrito")}.md`
                  );
                }}
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[var(--ui-accent)]" /> Obra .MD
              </button>
              <button
                type="button"
                onClick={() => {
                  const nf = project.forges?.narraforge ?? defaultForgeSuite().narraforge;
                  exportNarraForgeInteractiveBookHtml(nf, project.brief.brand || "PubliForge");
                }}
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#E8C568]" /> Libro + Voz .HTML
              </button>
              <button
                type="button"
                disabled={!!busyLabel}
                onClick={() =>
                  runAction("Sintetizando WAV puro de MúsicaForge...", async () => {
                    const music = project.forges?.music ?? defaultForgeSuite().music;
                    const { wavBlob } = synthesizeSequencerPatternWav(music);
                    downloadBlob(wavBlob, `${slugifyName(music.title, "musica")}.wav`);
                  })
                }
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer disabled:opacity-40"
              >
                <Music className="w-3.5 h-3.5 text-[var(--ui-accent)]" /> Arreglo .WAV
              </button>
              <button
                type="button"
                disabled={!!busyLabel}
                onClick={() =>
                  runAction("Generando lector web cómic...", () =>
                    exportWebtoonReaderHtml(project, mediaMap)
                  )
                }
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer disabled:opacity-40"
              >
                <Globe className="w-3.5 h-3.5 text-[#A855F7]" /> Cómic .HTML
              </button>
              <button
                type="button"
                disabled={!!busyLabel}
                onClick={() =>
                  runAction("Empaquetando reproductor Flash HTML...", async () => {
                    const ep = project.forges?.calicoforge ?? defaultCalicoEpisode();
                    let musicDataUrl: string | undefined;
                    const asset = ep.musicMediaId ? mediaMap.get(ep.musicMediaId) : undefined;
                    if (asset) {
                      musicDataUrl = await new Promise<string | undefined>((res) => {
                        const r = new FileReader();
                        r.onload = () => res(typeof r.result === "string" ? r.result : undefined);
                        r.onerror = () => res(undefined);
                        r.readAsDataURL(asset.file);
                      });
                    }
                    const html = buildStandaloneCalicoHtml(
                      ep,
                      project.pixel2d?.sprites,
                      musicDataUrl
                    );
                    downloadBlob(
                      new Blob([html], { type: "text/html;charset=utf-8" }),
                      `${slugifyName(ep.title, "flash")}.html`
                    );
                  })
                }
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer disabled:opacity-40"
              >
                <Zap className="w-3.5 h-3.5 text-[#FACC15]" /> Flash .HTML
              </button>
              <button
                type="button"
                disabled={!!busyLabel}
                onClick={() =>
                  runAction("Empaquetando Juego 2D HTML...", async () => {
                    const p2 = project.pixel2d ?? defaultPixel2D();
                    const lc = p2.lifecycle ?? defaultGameLifecycle(p2.title || "Juego 2D", p2.accentColor);
                    const embedded = await serializeLifecycleMediaForHtml(lc, mediaMap);
                    const html = buildStandalone2DHtml(p2, embedded);
                    downloadBlob(
                      new Blob([html], { type: "text/html;charset=utf-8" }),
                      `${slugifyName(p2.title, "juego-2d")}.html`
                    );
                  })
                }
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer disabled:opacity-40"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-[#22C55E]" /> Juego 2D .HTML
              </button>
              <button
                type="button"
                disabled={!!busyLabel}
                onClick={() =>
                  runAction("Empaquetando Juego 3D HTML...", async () => {
                    const s3d = project.scene3d ?? defaultScene3D();
                    const gameSpec = s3d.gameSpec ?? defaultGame3D();
                    const lc = gameSpec.lifecycle ?? defaultGameLifecycle(gameSpec.title || "Juego 3D", s3d.accentColor);
                    const embedded = await serializeLifecycleMediaForHtml(lc, mediaMap);
                    const html = buildStandaloneGame3DHtml({ ...gameSpec, lifecycle: lc }, s3d.customObjects, embedded);
                    downloadBlob(
                      new Blob([html], { type: "text/html;charset=utf-8" }),
                      `${slugifyName(gameSpec.title, "juego-3d")}-3d.html`
                    );
                  })
                }
                className="h-8 px-2 flex items-center justify-center gap-1.5 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer disabled:opacity-40"
              >
                <Box className="w-3.5 h-3.5 text-[#38BDF8]" /> Juego 3D .HTML
              </button>
              <button
                type="button"
                disabled={!!busyLabel}
                onClick={() =>
                  runAction("Empaquetando Kit Comercial Autoempleo (.ZIP)...", () =>
                    exportAutoempleoClientKitZip(project)
                  )
                }
                className="h-8 px-2 col-span-2 sm:col-span-2 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-accent)]/45 rounded text-[var(--ui-ink)] cursor-pointer disabled:opacity-40"
              >
                <Briefcase className="w-3.5 h-3.5 text-[var(--ui-accent)]" /> Kit Comercial Autoempleo (.ZIP)
              </button>
              <button
                type="button"
                disabled={!!busyLabel}
                onClick={() =>
                  runAction("Generando Kit Publicación de Obra (.ZIP)...", () =>
                    exportCreativeReleaseKitZip(project, mediaMap, setBusyLabel)
                  )
                }
                className="h-9 px-3 col-span-2 sm:col-span-3 flex items-center justify-center gap-2 text-[11px] font-semibold bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-accent)]/55 rounded text-[var(--ui-ink)] cursor-pointer disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--ui-accent)]" /> Kit Publicación Completa (.ZIP · Portada + Libro + Cómic + BSO + Guía Legal Gratis)
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--ui-border)] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                downloadBlob(
                  new Blob([JSON.stringify(project, null, 2)], {
                    type: "application/json",
                  }),
                  `proyecto-${baseName}.json`
                )
              }
              className="flex-1 h-9 px-3 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              Guardar JSON
            </button>
            <button
              type="button"
              disabled={!!busyLabel}
              onClick={() =>
                runAction("Empaquetando proyecto portable...", async () => {
                  const zipBlob = await packPortableProject(project, mediaMap);
                  downloadBlob(zipBlob, `proyecto-${baseName}-medios.zip`);
                })
              }
              className="flex-1 h-9 px-3 flex items-center justify-center gap-2 text-[12px] font-medium bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] rounded cursor-pointer disabled:opacity-40"
            >
              <FileArchive className="w-3.5 h-3.5" />
              Proyecto portable (.ZIP)
            </button>
          </div>

          {(busyLabel || error) && (
            <p className={`text-[12px] ${error ? "text-red-400" : "text-[var(--ui-muted)]"}`}>
              {error || busyLabel}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

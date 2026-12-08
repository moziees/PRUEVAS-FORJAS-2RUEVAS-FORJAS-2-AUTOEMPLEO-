import { useState } from "react";
import { Download, Headphones, Image as ImageIcon, Search, X } from "lucide-react";
import type { MediaAsset } from "../types/studio";

export type CatalogSourceId = "openverse" | "met" | "artic" | "wikimedia" | "audio";

interface CatalogResult {
  id: string;
  title: string;
  creator: string;
  license: string;
  url: string;
  thumbnail: string;
  mediaType?: "image" | "audio";
  source?: string;
  durationSec?: number;
  width: number;
  height: number;
}

interface OpenverseModalProps {
  open: boolean;
  mode?: "image" | "audio" | "all";
  defaultSource?: CatalogSourceId;
  onClose: () => void;
  onRegisterMedia: (file: File, kind: "image" | "audio") => Promise<MediaAsset>;
  onSelectAsset: (asset: MediaAsset) => void;
}

const SOURCES_META: {
  id: CatalogSourceId;
  label: string;
  kind: "image" | "audio";
  hint: string;
  suggestions: string[];
}[] = [
  {
    id: "openverse",
    label: "Openverse CC",
    kind: "image",
    hint: "Fotografía e ilustración Creative Commons",
    suggestions: [
      "luxury watch",
      "minimalist architecture",
      "industrial design",
      "cyberpunk street night",
      "editorial portrait",
    ],
  },
  {
    id: "met",
    label: "The Met CC0",
    kind: "image",
    hint: "Obras de dominio público del Metropolitan Museum",
    suggestions: [
      "japanese woodblock",
      "armor sword",
      "classical sculpture",
      "botanical engraving",
      "renaissance architecture",
    ],
  },
  {
    id: "artic",
    label: "Art Institute CC0",
    kind: "image",
    hint: "Colección abierta del Art Institute of Chicago",
    suggestions: [
      "monochrome ink",
      "impressionist city",
      "architectural blueprint",
      "poster vintage",
      "japanese print",
    ],
  },
  {
    id: "wikimedia",
    label: "Wikimedia Commons",
    kind: "image",
    hint: "Archivo documental, ciencia, textura e historia CC",
    suggestions: [
      "brutalist concrete",
      "vintage typography",
      "space nebula",
      "mountain landscape",
      "mechanical gears",
    ],
  },
  {
    id: "audio",
    label: "Audio CC",
    kind: "audio",
    hint: "Música y efectos sonoros Creative Commons (Openverse Audio)",
    suggestions: [
      "ambient synth",
      "cinematic dark",
      "electronic beat",
      "synthwave",
      "laser sfx",
    ],
  },
];

export function OpenverseModal({
  open,
  mode = "image",
  defaultSource,
  onClose,
  onRegisterMedia,
  onSelectAsset,
}: OpenverseModalProps) {
  const availableSources = SOURCES_META.filter((s) =>
    mode === "all" ? true : s.kind === mode
  );
  const initialSource: CatalogSourceId =
    defaultSource && availableSources.some((s) => s.id === defaultSource)
      ? defaultSource
      : availableSources[0]?.id ?? "openverse";

  const [source, setSource] = useState<CatalogSourceId>(initialSource);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<CatalogResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  if (!open) return null;

  const activeSourceMeta =
    availableSources.find((s) => s.id === source) ?? availableSources[0];

  const handleSearch = async (
    term?: string,
    targetSource: CatalogSourceId = source,
    targetPage = 1
  ) => {
    const q = (term ?? query).trim();
    if (!q) return;
    if (term !== undefined) setQuery(term);
    setPage(targetPage);
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/api/media/catalog?source=${encodeURIComponent(
          targetSource
        )}&q=${encodeURIComponent(q)}&page=${targetPage}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Error consultando el catálogo.");
      }
      const list = Array.isArray(data.results) ? data.results : [];
      setResults(list);
      if (!list.length) {
        setErrorMsg(
          `Sin resultados en ${activeSourceMeta.label} para «${q}». Prueba con términos en inglés o cambia de repositorio.`
        );
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "No se pudo conectar con el catálogo abierto."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSource = (nextSrc: CatalogSourceId) => {
    setSource(nextSrc);
    setPage(1);
    setErrorMsg("");
    if (query.trim()) {
      handleSearch(query.trim(), nextSrc, 1);
    } else {
      setResults([]);
    }
  };

  const handleImport = async (item: CatalogResult) => {
    setImportingId(item.id || item.url);
    setErrorMsg("");
    try {
      const proxyRes = await fetch(
        `/api/media/proxy?url=${encodeURIComponent(item.url)}`
      );
      if (!proxyRes.ok) {
        const errBody = await proxyRes.json().catch(() => ({}));
        throw new Error(errBody.error || "No se pudo descargar el recurso.");
      }
      const blob = await proxyRes.blob();
      const isAudio =
        item.mediaType === "audio" ||
        source === "audio" ||
        blob.type.startsWith("audio/") ||
        blob.type === "application/ogg";
      const mime = blob.type || (isAudio ? "audio/mpeg" : "image/jpeg");
      const ext = isAudio
        ? mime.includes("wav")
          ? "wav"
          : mime.includes("ogg")
          ? "ogg"
          : "mp3"
        : mime.includes("png")
        ? "png"
        : mime.includes("webp")
        ? "webp"
        : "jpg";
      const safeName =
        (item.title || source)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .slice(0, 36) + `.${ext}`;
      const file = new File([blob], safeName, { type: mime });
      const asset = await onRegisterMedia(file, isAudio ? "audio" : "image");
      onSelectAsset(asset);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Error importando recurso multimedia."
      );
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[840px] max-h-[86vh] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded-lg shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[var(--ui-border)] flex items-center justify-between">
          <div>
            <h2 className="text-[14px] font-semibold text-[var(--ui-ink)]">
              Catálogo Open-Source · Repositorios Creative Commons y CC0
            </h2>
            <p className="text-[11px] text-[var(--ui-muted)]">
              {activeSourceMeta.hint}. Importación directa al lienzo vía proxy seguro.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pt-3 pb-3 border-b border-[var(--ui-border)] space-y-2.5 bg-[var(--ui-surface)]">
          {availableSources.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {availableSources.map((src) => {
                const active = src.id === source;
                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => handleSelectSource(src.id)}
                    className={`h-7 px-2.5 flex items-center gap-1.5 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                        : "bg-[var(--ui-surface-2)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                    }`}
                  >
                    {src.kind === "audio" ? (
                      <Headphones className="w-3 h-3" />
                    ) : (
                      <ImageIcon className="w-3 h-3" />
                    )}
                    {src.label}
                  </button>
                );
              })}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch(query, source, 1);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[var(--ui-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  activeSourceMeta.kind === "audio"
                    ? "Buscar música o efectos CC (ej. ambient synth, dark beat, sci-fi)..."
                    : `Buscar en ${activeSourceMeta.label} (ej. architecture, portrait, engraving)...`
                }
                className="w-full h-9 pl-9 pr-3 text-[12px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] focus:outline-none focus:border-[var(--ui-accent)]"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="h-9 px-4 text-[12px] font-medium bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] rounded disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              {loading ? "Buscando..." : "Buscar"}
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {activeSourceMeta.suggestions.map((sq) => (
              <button
                key={sq}
                type="button"
                onClick={() => handleSearch(sq, source, 1)}
                className="px-2.5 py-1 text-[11px] bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
              >
                {sq}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {errorMsg && (
            <p className="text-[12px] text-[#E5A07B] mb-3">{errorMsg}</p>
          )}

          {results.length === 0 && !loading && !errorMsg && (
            <div className="py-16 text-center text-[12px] text-[var(--ui-muted)]">
              Selecciona un repositorio y escribe un término o pulsa una sugerencia.
            </div>
          )}

          <div
            className={
              activeSourceMeta.kind === "audio"
                ? "grid grid-cols-1 sm:grid-cols-2 gap-3"
                : "grid grid-cols-2 sm:grid-cols-3 gap-3"
            }
          >
            {results.map((item) => {
              const key = item.id || item.url;
              const isBusy = importingId === key;
              const isAudio = item.mediaType === "audio" || source === "audio";
              return (
                <div
                  key={key}
                  className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] overflow-hidden flex flex-col"
                >
                  {isAudio ? (
                    <div className="p-3 bg-[var(--ui-surface)] border-b border-[var(--ui-border)] space-y-2">
                      <div className="flex items-center justify-between text-[11px] text-[var(--ui-muted)]">
                        <span className="flex items-center gap-1.5 font-medium text-[var(--ui-ink)]">
                          <Headphones className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                          Audio CC
                        </span>
                        {item.durationSec ? (
                          <span className="font-mono-num">
                            {Math.round(item.durationSec)}s
                          </span>
                        ) : null}
                      </div>
                      <audio
                        controls
                        preload="none"
                        src={`/api/media/proxy?url=${encodeURIComponent(item.url)}`}
                        className="w-full h-8"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[4/3] bg-[#0B0C10] overflow-hidden relative">
                      <img
                        src={item.thumbnail || item.url}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="text-[11px] font-medium text-[var(--ui-ink)] truncate">
                        {item.title || "Recurso editorial"}
                      </div>
                      <div className="text-[10px] text-[var(--ui-muted)] truncate font-mono-num">
                        {item.creator} · {item.license}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={importingId !== null}
                      onClick={() => handleImport(item)}
                      className="w-full h-7 flex items-center justify-center gap-1.5 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      {isBusy
                        ? "Importando..."
                        : isAudio
                        ? "Importar a Pista A2"
                        : "Aplicar al lienzo"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {results.length > 0 && (
            <div className="pt-4 mt-4 border-t border-[var(--ui-border)] flex items-center justify-between text-[11px] text-[var(--ui-muted)]">
              <button
                type="button"
                disabled={loading || page <= 1}
                onClick={() => handleSearch(query, source, Math.max(1, page - 1))}
                className="px-3 py-1 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] hover:text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer"
              >
                Anterior
              </button>
              <span className="font-mono-num">Página {page}</span>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleSearch(query, source, page + 1)}
                className="px-3 py-1 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] hover:text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer"
              >
                Siguiente
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

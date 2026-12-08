import { useEffect, useState } from "react";
import { Play, RotateCcw, SkipForward } from "lucide-react";
import type {
  GameCutsceneSlot,
  GameLifecycleConfig,
  MediaAsset,
  WebtoonEpisode,
} from "../types/studio";

export type GameShellPhase =
  | "menu"
  | "cutscene"
  | "playing"
  | "credits";

interface GameShellOverlayProps {
  phase: GameShellPhase;
  lifecycle: GameLifecycleConfig;
  activeSlot?: GameCutsceneSlot | null;
  mediaMap: Map<string, MediaAsset>;
  webtoon?: WebtoonEpisode;
  controlsHint: string;
  onStartFromMenu: () => void;
  onAdvanceCutscene: () => void;
  onOpenCredits: () => void;
  onFinishCredits: () => void;
}

export function GameShellOverlay({
  phase,
  lifecycle,
  activeSlot,
  mediaMap,
  webtoon,
  controlsHint,
  onStartFromMenu,
  onAdvanceCutscene,
  onOpenCredits,
  onFinishCredits,
}: GameShellOverlayProps) {
  const [creditScrollY, setCreditScrollY] = useState(100);

  useEffect(() => {
    if (phase !== "credits") return;
    setCreditScrollY(100);
    const id = window.setInterval(() => {
      setCreditScrollY((prev) => (prev <= -120 ? 100 : prev - 1.15));
    }, 32);
    return () => clearInterval(id);
  }, [phase]);

  if (phase === "playing") return null;

  const menu = lifecycle.startMenu;
  const menuBgAsset = menu.bgMediaId ? mediaMap.get(menu.bgMediaId) : undefined;

  if (phase === "menu") {
    return (
      <div
        className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 text-center overflow-hidden"
        style={{ backgroundColor: menu.bgColor || "#090A0D" }}
      >
        {menuBgAsset?.kind === "image" && (
          <img
            src={menuBgAsset.url}
            alt={menu.headline}
            className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
          />
        )}
        {menuBgAsset?.kind === "video" && (
          <video
            src={menuBgAsset.url}
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
          />
        )}
        <div className="relative z-10 max-w-xl w-full bg-[#0D0F14]/90 border border-[#262B36] rounded-md p-7 shadow-2xl space-y-5">
          <div
            className="text-[11px] font-mono tracking-[0.2em] uppercase"
            style={{ color: menu.accentColor || "#C8A464" }}
          >
            {menu.subtitle || "EDICIÓN DE PRODUCCIÓN"}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F2F3F5]">
            {menu.headline}
          </h2>
          {menu.tagline && (
            <p className="text-[13px] text-[#A1A1AA] leading-relaxed">
              {menu.tagline}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onStartFromMenu}
              className="h-10 px-6 rounded bg-[#F2F3F5] hover:bg-white text-[#090A0D] text-[13px] font-semibold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4 fill-current" />
              {menu.ctaLabel || "INICIAR MISIÓN"}
            </button>
            <button
              type="button"
              onClick={onOpenCredits}
              className="h-10 px-4 rounded bg-[#171A21] hover:bg-[#1E222C] border border-[#2A2F3D] text-[12px] text-[#D1D5DB] cursor-pointer"
            >
              Créditos
            </button>
          </div>

          {menu.showControlsHelp && (
            <div className="pt-3 border-t border-[#232732] text-[11px] font-mono text-[#8E95A5]">
              {controlsHint}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (phase === "cutscene" && activeSlot) {
    const slotMedia = activeSlot.mediaId
      ? mediaMap.get(activeSlot.mediaId)
      : undefined;

    return (
      <div className="absolute inset-0 z-30 bg-[#07080B]/96 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-2xl bg-[#101218] border border-[#262B36] rounded-md overflow-hidden shadow-2xl flex flex-col max-h-full">
          <div className="px-5 py-3 border-b border-[#232732] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#C8A464]">
                {activeSlot.role}
              </span>
              <span className="text-[13px] font-semibold text-[#F2F3F5]">
                {activeSlot.title}
              </span>
            </div>
            <button
              type="button"
              onClick={onAdvanceCutscene}
              className="h-8 px-3 rounded bg-[#F2F3F5] hover:bg-white text-[#090A0D] text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              Continuar
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto space-y-4">
            {slotMedia?.kind === "video" && (
              <video
                src={slotMedia.url}
                controls
                autoPlay
                playsInline
                onEnded={onAdvanceCutscene}
                className="w-full max-h-[340px] rounded bg-black border border-[#232732]"
              />
            )}
            {slotMedia?.kind === "image" && (
              <img
                src={slotMedia.url}
                alt={activeSlot.title}
                className="w-full max-h-[340px] object-contain rounded bg-black border border-[#232732]"
              />
            )}
            {slotMedia?.kind === "audio" && (
              <div className="p-4 bg-[#161922] border border-[#262B36] rounded">
                <div className="text-[12px] text-[#E5E7EB] mb-2">
                  {slotMedia.name}
                </div>
                <audio
                  src={slotMedia.url}
                  controls
                  autoPlay
                  className="w-full"
                />
              </div>
            )}

            {activeSlot.sourceType === "webtoon" && webtoon && (
              <div className="space-y-2 p-3 bg-[#151821] border border-[#262B36] rounded">
                <div className="text-[12px] font-semibold text-[#C8A464]">
                  {webtoon.title}
                </div>
                {webtoon.panels.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className="text-[11px] text-[#D1D5DB] border-t border-[#232732] pt-1.5"
                  >
                    <strong className="text-[#F2F3F5]">{p.title}:</strong>{" "}
                    {p.bubbles.map((b) => b.text).join(" · ")}
                  </div>
                ))}
              </div>
            )}

            {activeSlot.text && (
              <div className="p-4 bg-[#151821] border border-[#262B36] rounded space-y-1.5">
                {activeSlot.speaker && (
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#C8A464]">
                    {activeSlot.speaker}
                  </div>
                )}
                <p className="text-[13px] text-[#E5E7EB] leading-relaxed whitespace-pre-line">
                  {activeSlot.text}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Credits Phase
  return (
    <div className="absolute inset-0 z-30 bg-[#07080B]/96 flex flex-col items-center justify-between p-6 text-center overflow-hidden">
      <div className="w-full flex items-center justify-between max-w-2xl z-10">
        <span className="text-[11px] font-mono uppercase tracking-widest text-[#C8A464]">
          FIN DE MISIÓN · CRÉDITOS
        </span>
        <button
          type="button"
          onClick={onFinishCredits}
          className="h-8 px-3.5 rounded bg-[#F2F3F5] hover:bg-white text-[#090A0D] text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Volver al Menú
        </button>
      </div>

      <div className="relative flex-1 w-full max-w-xl overflow-hidden my-4 flex items-center justify-center">
        <div
          className="w-full space-y-5 transition-transform duration-75"
          style={{ transform: `translateY(${creditScrollY}%)` }}
        >
          <p className="text-[15px] font-semibold text-[#F2F3F5]">
            {lifecycle.endingSummary}
          </p>
          <div className="space-y-2.5 pt-4">
            {lifecycle.creditsLines.map((line, i) => (
              <div
                key={i}
                className="text-[12px] font-mono tracking-wider text-[#A1A1AA]"
              >
                {line || "·"}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export async function serializeLifecycleMediaForHtml(
  lifecycle: GameLifecycleConfig,
  mediaMap: Map<string, MediaAsset>
): Promise<Record<string, { kind: string; name: string; dataUrl: string }>> {
  const ids = new Set<string>();
  if (lifecycle.startMenu.bgMediaId) ids.add(lifecycle.startMenu.bgMediaId);
  for (const s of lifecycle.slots) {
    if (s.mediaId) ids.add(s.mediaId);
  }
  const out: Record<string, { kind: string; name: string; dataUrl: string }> = {};
  for (const id of ids) {
    const asset = mediaMap.get(id);
    if (!asset) continue;
    // Keep standalone HTML reasonably sized (< 6MB per embedded asset)
    if (asset.file.size > 6 * 1024 * 1024) continue;
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => resolve("");
      reader.readAsDataURL(asset.file);
    });
    if (dataUrl) {
      out[id] = { kind: asset.kind, name: asset.name, dataUrl };
    }
  }
  return out;
}

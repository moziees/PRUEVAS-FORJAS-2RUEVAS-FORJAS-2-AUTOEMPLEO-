import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Layers,
  RefreshCw,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  AI_PROVIDER_META,
  applyMarDeVidrioEnvelope,
  buildMarDeVidrioEnvelope,
  discoverLocalModels,
  discoverMdvRouterProviders,
  fetchOnlineProviderStatus,
  isLocalAiProvider,
  testAiConnection,
  type MdvRouterProviderStatus,
  type OnlineProviderInfo,
} from "../engine/aiRouter";
import {
  downloadBlob,
  exportMarDeVidrioBundleZip,
  slugifyName,
} from "../engine/exporters";
import type {
  AiProviderId,
  AiStudioSettings,
  PubliForgeProject,
} from "../types/studio";

const MAR_DE_VIDRIO_URL = "/assets/aistudio/Mar_de_Vidrio_29b97d46.html";
const ROUTER_SCRIPT_URL = "/assets/aistudio/router_multi_ia_d51efa33.py";
const ROUTER_CONFIG_URL = "/assets/aistudio/config_36ea9f3a.json";

interface MultiAiModalProps {
  open: boolean;
  onClose: () => void;
  aiSettings: AiStudioSettings;
  onChangeAiSettings: (next: AiStudioSettings) => void;
  project: PubliForgeProject;
  onReplaceProject: (next: PubliForgeProject) => void;
}

export function MultiAiModal({
  open,
  onClose,
  aiSettings,
  onChangeAiSettings,
  project,
  onReplaceProject,
}: MultiAiModalProps) {
  const importBridgeRef = useRef<HTMLInputElement | null>(null);
  const marIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [onlineInfo, setOnlineInfo] = useState<OnlineProviderInfo[]>([]);
  const [localModels, setLocalModels] = useState<string[]>([]);
  const [routerProviders, setRouterProviders] = useState<MdvRouterProviderStatus[]>([]);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [pasteJson, setPasteJson] = useState("");
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showMarDeVidrioEmbed, setShowMarDeVidrioEmbed] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetchOnlineProviderStatus()
      .then((list) => setOnlineInfo(list))
      .catch(() => setOnlineInfo([]));
  }, [open]);

  if (!open) return null;

  const isLocal = isLocalAiProvider(aiSettings.provider);
  const onlineEntry = onlineInfo.find((o) => o.id === aiSettings.provider);

  const selectProvider = (provider: AiProviderId) => {
    const meta = AI_PROVIDER_META[provider];
    const onlineMatch = onlineInfo.find((o) => o.id === provider);
    onChangeAiSettings({
      ...aiSettings,
      provider,
      model: onlineMatch?.defaultModel || meta.defaultModel,
      localEndpoint: meta.defaultEndpoint || aiSettings.localEndpoint,
    });
    setStatusMsg("");
  };

  const handleSetGoogleFirst = () => {
    onChangeAiSettings({
      ...aiSettings,
      provider: "gemini",
      model: "gemini-4-hydrogen",
      googleFirstFallback: true,
    });
    setStatusMsg("Google Gemini 4 fijado como Motor #1 Prioritario (con respaldo automático Multi-IA).");
  };

  const handleScanLocal = async () => {
    setTesting(true);
    setStatusMsg("");
    try {
      if (aiSettings.provider === "mdv-router") {
        const list = await discoverMdvRouterProviders(aiSettings.localEndpoint);
        setRouterProviders(list);
        const readyCount = list.filter((p) => p.clave_ok).length;
        setStatusMsg(
          `Router Mar de Vidrio detectado (${list.length} rutas en config.json, ${readyCount} listas para usar).`
        );
      } else {
        const models = await discoverLocalModels(aiSettings.localEndpoint, aiSettings.provider);
        setLocalModels(models);
        if (models.length > 0 && !models.includes(aiSettings.model)) {
          onChangeAiSettings({ ...aiSettings, model: models[0] });
        }
        setStatusMsg(
          models.length > 0
            ? `Modelos locales detectados (${models.length}): ${models.join(", ")}`
            : "Servidor local activo, pero sin modelos cargados."
        );
      }
    } catch (err: unknown) {
      setStatusMsg(
        err instanceof Error ? err.message : "No se pudo conectar al servidor local."
      );
    } finally {
      setTesting(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setStatusMsg("");
    try {
      const res = await testAiConnection(aiSettings);
      if (res.detectedModels) setLocalModels(res.detectedModels);
      if (res.routerProviders) setRouterProviders(res.routerProviders);
      setStatusMsg(res.message);
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error de conexión.");
    } finally {
      setTesting(false);
    }
  };

  const handleExportMarDeVidrio = () => {
    const env = buildMarDeVidrioEnvelope(project, aiSettings);
    const filename = `${slugifyName(project.brief.name || project.brief.brand, "forjas")}-mar-de-vidrio.json`;
    downloadBlob(
      new Blob([JSON.stringify(env, null, 2)], { type: "application/json" }),
      filename
    );
    setStatusMsg("Paquete Puente Mar de Vidrio (.JSON) descargado para GPT, Claude o agentes locales.");
  };

  const handleExportMarDeVidrioBundle = async () => {
    setTesting(true);
    setStatusMsg("");
    try {
      const env = buildMarDeVidrioEnvelope(project, aiSettings);
      await exportMarDeVidrioBundleZip(project, env as unknown as Record<string, unknown>);
      setStatusMsg(
        "Carpeta completa (.ZIP) descargada con Mar_de_Vidrio.html, router_multi_ia.py, config.json y puente FORJAS."
      );
    } catch (err: unknown) {
      setStatusMsg(
        err instanceof Error ? err.message : "No se pudo empaquetar la carpeta de Mar de Vidrio."
      );
    } finally {
      setTesting(false);
    }
  };

  const handleSyncLiveToMarDeVidrio = () => {
    const env = buildMarDeVidrioEnvelope(project, aiSettings);
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(env, window.location.origin);
    }
    if (marIframeRef.current?.contentWindow) {
      marIframeRef.current.contentWindow.postMessage(env, window.location.origin);
    }
    setStatusMsg("Proyecto FORJAS enviado por puente directo a Mar de Vidrio.");
  };

  const handleCopyPromptForExternalAgents = () => {
    const env = buildMarDeVidrioEnvelope(project, aiSettings);
    navigator.clipboard?.writeText(env.handoffPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
    setStatusMsg("Contexto Mar de Vidrio copiado al portapapeles.");
  };

  const handleApplyIncomingJson = (rawText: string) => {
    try {
      const { project: next, summary } = applyMarDeVidrioEnvelope(rawText, project);
      onReplaceProject(next);
      setPasteJson("");
      setStatusMsg(summary);
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "JSON de Mar de Vidrio inválido.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Motor Multi-IA y Puente Mar de Vidrio"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-lg bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[var(--ui-ink)] shadow-2xl">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[var(--ui-border)] flex items-center justify-between gap-4 sticky top-0 bg-[var(--ui-surface)] z-10">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-[var(--ui-accent)]" />
            <div>
              <h2 className="font-display text-base font-bold">
                Mar de Vidrio · Motor Multi-IA (Google Gemini #1 + Local + GPT + Claude)
              </h2>
              <p className="text-[11px] text-[var(--ui-muted)]">
                Google Gemini en prioridad #1 con respaldo automático entre GPT, Claude y Ollama / LM Studio
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded border border-[var(--ui-border)] bg-[var(--ui-surface-2)] flex items-center justify-center text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Google First Priority Banner */}
          <div className="p-3.5 rounded-md bg-[var(--ui-bg)] border border-[var(--ui-accent)]/45 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-[12px] font-semibold text-[var(--ui-ink)] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[var(--ui-accent)]" />
                Orden de Prioridad: #1 Google Gemini → #2 OpenAI GPT → #3 Claude → IA Local
              </div>
              <p className="text-[11px] text-[var(--ui-muted)]">
                Para proteger tus credenciales, la clave de Google se guarda exclusivamente en los secretos del servidor (<code className="font-mono text-[var(--ui-accent)]">Settings → Secrets → GEMINI_API_KEY</code>) y nunca en el navegador.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {aiSettings.provider !== "gemini" && (
                <button
                  type="button"
                  onClick={handleSetGoogleFirst}
                  className="h-8 px-3 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-[11px] font-semibold cursor-pointer"
                >
                  Poner Google #1
                </button>
              )}
              <label className="flex items-center gap-1.5 text-[11px] text-[var(--ui-ink)] bg-[var(--ui-surface)] px-2.5 py-1.5 rounded border border-[var(--ui-border)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiSettings.googleFirstFallback !== false}
                  onChange={(e) =>
                    onChangeAiSettings({
                      ...aiSettings,
                      googleFirstFallback: e.target.checked,
                    })
                  }
                />
                Respaldo automático si falla el #1
              </label>
            </div>
          </div>

          {/* Provider Selector Grid */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-muted)]">
              1. Selecciona el Motor de IA Activo
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(AI_PROVIDER_META) as AiProviderId[]).map((pid) => {
                const meta = AI_PROVIDER_META[pid];
                const onlineMatch = onlineInfo.find((o) => o.id === pid);
                const selected = aiSettings.provider === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => selectProvider(pid)}
                    className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                      selected
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)]"
                        : "bg-[var(--ui-bg)] border-[var(--ui-border)] hover:border-[var(--ui-muted)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[var(--ui-ink)]">
                        {meta.badge}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--ui-accent)]">
                        {meta.isLocal
                          ? "LOCAL PC"
                          : onlineMatch?.configured
                          ? pid === "gemini"
                            ? "#1 ACTIVO"
                            : "LISTO"
                          : "SECRETO ENV"}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--ui-muted)] mt-1 truncate">
                      {meta.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Model & Endpoint Configuration */}
          <div className="p-4 rounded-md bg-[var(--ui-bg)] border border-[var(--ui-border)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ui-accent)] flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5" />
                {isLocal ? "Configuración de IA Local (Navegador → Tu PC)" : "Configuración de IA Online (Servidor Seguro)"}
              </span>
              <button
                type="button"
                disabled={testing}
                onClick={handleTestConnection}
                className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <RefreshCw className={`w-3 h-3 ${testing ? "animate-spin" : ""}`} />
                Verificar conexión real
              </button>
            </div>

            {isLocal ? (
              aiSettings.provider === "mdv-router" ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1fr] gap-3">
                    <label className="space-y-1">
                      <span className="text-[11px] text-[var(--ui-muted)]">
                        URL del Router Python Mar de Vidrio (:8787)
                      </span>
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={aiSettings.localEndpoint}
                          onChange={(e) =>
                            onChangeAiSettings({ ...aiSettings, localEndpoint: e.target.value })
                          }
                          placeholder="http://127.0.0.1:8787"
                          className="flex-1 h-8 px-2.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-xs font-mono text-[var(--ui-ink)]"
                        />
                        <button
                          type="button"
                          disabled={testing}
                          onClick={handleScanLocal}
                          className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-accent)] cursor-pointer whitespace-nowrap"
                        >
                          Consultar /providers
                        </button>
                      </div>
                    </label>

                    <label className="space-y-1">
                      <span className="text-[11px] text-[var(--ui-muted)]">
                        Proveedor preferido (prefer en config.json)
                      </span>
                      <select
                        value={aiSettings.mdvPreferProvider || ""}
                        onChange={(e) =>
                          onChangeAiSettings({ ...aiSettings, mdvPreferProvider: e.target.value })
                        }
                        className="w-full h-8 px-2 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-xs font-mono text-[var(--ui-ink)]"
                      >
                        <option value="">Automático (orden de config.json)</option>
                        {(routerProviders.length > 0
                          ? routerProviders.map((p) => p.name)
                          : ["local-ollama", "claude", "groq", "deepseek"]
                        ).map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-[11px] text-[var(--ui-ink)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(aiSettings.mdvLocalOnly)}
                        onChange={(e) =>
                          onChangeAiSettings({ ...aiSettings, mdvLocalOnly: e.target.checked })
                        }
                      />
                      Solo IAs locales (`local_only` / Ollama en tu PC)
                    </label>
                    <div className="flex items-center gap-2">
                      <a
                        href={ROUTER_SCRIPT_URL}
                        download="router_multi_ia.py"
                        className="text-[11px] text-[var(--ui-accent)] underline"
                      >
                        router_multi_ia.py
                      </a>
                      <a
                        href={ROUTER_CONFIG_URL}
                        download="config.json"
                        className="text-[11px] text-[var(--ui-accent)] underline"
                      >
                        config.json
                      </a>
                    </div>
                  </div>

                  {routerProviders.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {routerProviders.map((rp) => (
                        <div
                          key={rp.name}
                          className="p-2 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-1 font-semibold">
                            <span className="truncate">{rp.name}</span>
                            <span className={rp.clave_ok ? "text-emerald-400" : "text-amber-400"}>
                              {rp.clave_ok ? "OK" : "SIN CLAVE"}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-[var(--ui-muted)] truncate mt-0.5">
                            {rp.kind} · {rp.model}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="text-[11px] text-[var(--ui-muted)] leading-relaxed">
                    Arranca el router en tu equipo con <code className="font-mono text-[var(--ui-accent)]">python3 router_multi_ia.py serve --port 8787</code> junto a tu <code className="font-mono text-[var(--ui-accent)]">config.json</code> (Ollama, Claude, Groq y DeepSeek). FORJAS enviará cada tarea directamente al puerto local 8787 sin claves en el navegador.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1fr] gap-3">
                    <label className="space-y-1">
                      <span className="text-[11px] text-[var(--ui-muted)]">
                        Endpoint local (Ollama 11434 / LM Studio 1234)
                      </span>
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={aiSettings.localEndpoint}
                          onChange={(e) =>
                            onChangeAiSettings({ ...aiSettings, localEndpoint: e.target.value })
                          }
                          placeholder="http://127.0.0.1:11434"
                          className="flex-1 h-8 px-2.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-xs font-mono text-[var(--ui-ink)]"
                        />
                        <button
                          type="button"
                          disabled={testing}
                          onClick={handleScanLocal}
                          className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-accent)] cursor-pointer whitespace-nowrap"
                        >
                          Detectar
                        </button>
                      </div>
                    </label>

                    <label className="space-y-1">
                      <span className="text-[11px] text-[var(--ui-muted)]">
                        Modelo instalado en tu PC
                      </span>
                      {localModels.length > 0 ? (
                        <select
                          value={aiSettings.model}
                          onChange={(e) =>
                            onChangeAiSettings({ ...aiSettings, model: e.target.value })
                          }
                          className="w-full h-8 px-2 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-xs font-mono text-[var(--ui-ink)]"
                        >
                          {localModels.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={aiSettings.model}
                          onChange={(e) =>
                            onChangeAiSettings({ ...aiSettings, model: e.target.value })
                          }
                          placeholder="llama3.2 / qwen2.5:7b / mistral"
                          className="w-full h-8 px-2.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-xs font-mono text-[var(--ui-ink)]"
                        />
                      )}
                    </label>
                  </div>
                  <p className="text-[11px] text-[var(--ui-muted)] leading-relaxed">
                    Tu navegador conecta directo con Ollama o LM Studio en tu equipo (compatible incluso en PCs de 2012 con modelos de 3B–7B sin enviar datos fuera). En Ollama web recuerda iniciar con <code className="font-mono text-[var(--ui-accent)]">OLLAMA_ORIGINS=*</code>.
                  </p>
                </div>
              )
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[var(--ui-muted)]">Modelo Online</span>
                  <select
                    value={aiSettings.model}
                    onChange={(e) =>
                      onChangeAiSettings({ ...aiSettings, model: e.target.value })
                    }
                    className="w-full h-8 px-2 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-xs font-mono text-[var(--ui-ink)]"
                  >
                    {(onlineEntry?.models ?? [AI_PROVIDER_META[aiSettings.provider].defaultModel]).map(
                      (m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      )
                    )}
                  </select>
                </label>
                <div className="space-y-1">
                  <span className="text-[11px] text-[var(--ui-muted)]">Secretos del Servidor</span>
                  <div className="h-8 px-2.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-muted)] flex items-center">
                    {onlineEntry?.configured
                      ? "Secreto configurado y cifrado en el servidor."
                      : `Añade ${
                          aiSettings.provider === "gemini"
                            ? "GEMINI_API_KEY"
                            : aiSettings.provider === "openai"
                            ? "OPENAI_API_KEY"
                            : aiSettings.provider === "groq"
                            ? "GROQ_API_KEY"
                            : aiSettings.provider === "deepseek"
                            ? "DEEPSEEK_API_KEY"
                            : "ANTHROPIC_API_KEY"
                        } en Settings → Secrets.`}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--ui-muted)]">
                  Nombre de tu Agente / Estudio en Mar de Vidrio
                </span>
                <input
                  type="text"
                  value={aiSettings.marDeVidrioAgentName}
                  onChange={(e) =>
                    onChangeAiSettings({
                      ...aiSettings,
                      marDeVidrioAgentName: e.target.value,
                    })
                  }
                  className="w-full h-8 px-2.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--ui-muted)]">
                  Directriz de estilo global para todas las IAs
                </span>
                <input
                  type="text"
                  value={aiSettings.customSystemTone}
                  onChange={(e) =>
                    onChangeAiSettings({ ...aiSettings, customSystemTone: e.target.value })
                  }
                  placeholder="Ej: Enfoque comercial directo para autoempleo y proyectos indie"
                  className="w-full h-8 px-2.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)]"
                />
              </label>
            </div>
          </div>

          {/* Mar de Vidrio Workspace Launcher & Embedded Preview */}
          <div className="p-4 rounded-md bg-[var(--ui-bg)] border border-[var(--ui-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[12px] font-semibold text-[var(--ui-ink)] flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                  Entorno Mar de Vidrio Integrado (Multi-IA · V2)
                </div>
                <p className="text-[11px] text-[var(--ui-muted)]">
                  Lanza o incrusta tu consola Mar de Vidrio para orquestar Google Gemini #1, GPT, Claude y tus modelos locales juntos.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMarDeVidrioEmbed((prev) => !prev)}
                  className="h-8 px-3 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] cursor-pointer"
                >
                  {showMarDeVidrioEmbed ? "Ocultar Consola Mar de Vidrio" : "Abrir Consola Mar de Vidrio aquí"}
                </button>
                <a
                  href={MAR_DE_VIDRIO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-accent)] flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Pestaña Completa
                </a>
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleExportMarDeVidrioBundle}
                  className="h-8 px-3 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar Carpeta (.ZIP)
                </button>
                <button
                  type="button"
                  onClick={handleSyncLiveToMarDeVidrio}
                  className="h-8 px-3 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Sincronizar en Vivo
                </button>
              </div>
            </div>

            {showMarDeVidrioEmbed && (
              <div className="rounded border border-[var(--ui-border)] overflow-hidden bg-black">
                <iframe
                  ref={marIframeRef}
                  src={MAR_DE_VIDRIO_URL}
                  title="Entorno Multi-IA Mar de Vidrio"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-downloads"
                  className="w-full h-[380px] border-0"
                />
              </div>
            )}
          </div>

          {/* Mar de Vidrio Interchange Bridge */}
          <div className="p-4 rounded-md bg-[var(--ui-bg)] border border-[var(--ui-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[12px] font-semibold text-[var(--ui-ink)] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
                  Puente JSON de Colaboración (Gemini #1 ↔ GPT ↔ Claude ↔ Local)
                </div>
                <p className="text-[11px] text-[var(--ui-muted)]">
                  Exporta el estado completo para que GPT, Claude o un agente local lo enriquezcan e impórtalo de vuelta al instante.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyPromptForExternalAgents}
                  className="h-8 px-3 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedPrompt ? "Copiado" : "Copiar Contexto"}
                </button>
                <button
                  type="button"
                  onClick={handleExportMarDeVidrio}
                  className="h-8 px-3 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar Paquete .JSON
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--ui-border)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[var(--ui-muted)]">
                  Importar respuesta JSON de GPT / Claude / Mar de Vidrio
                </span>
                <input
                  ref={importBridgeRef}
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const txt = await f.text();
                      handleApplyIncomingJson(txt);
                    }
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => importBridgeRef.current?.click()}
                  className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-ink)] flex items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-3 h-3" /> Cargar archivo .JSON
                </button>
              </div>
              <textarea
                rows={3}
                value={pasteJson}
                onChange={(e) => setPasteJson(e.target.value)}
                placeholder='Pega aquí el JSON devuelto por GPT, Claude o Mar de Vidrio (soporta paquete completo o bloque parcial { "motor": ..., "oficio": ..., "tiempo": ... })'
                className="w-full p-2.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] font-mono text-[var(--ui-ink)]"
              />
              {pasteJson.trim() && (
                <button
                  type="button"
                  onClick={() => handleApplyIncomingJson(pasteJson)}
                  className="h-8 px-3 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-xs font-semibold cursor-pointer"
                >
                  Aplicar JSON al Proyecto Actual
                </button>
              )}
            </div>
          </div>

          {statusMsg && (
            <div className="p-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-accent)]/50 text-xs text-[var(--ui-ink)]">
              {statusMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


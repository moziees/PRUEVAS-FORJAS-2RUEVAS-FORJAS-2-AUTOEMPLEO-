import { normalizeProject, uid } from "../data/presets";
import type {
  AiProviderId,
  AiStudioSettings,
  AiTargetMode,
  PubliForgeProject,
} from "../types/studio";
import { buildUnifiedAiPrompt, extractJsonObject } from "./aiPrompts";

const AI_SETTINGS_STORAGE_KEY = "forjas_multi_ai_settings_v1";

export const DEFAULT_AI_SETTINGS: AiStudioSettings = {
  provider: "gemini",
  model: "gemini-4-hydrogen",
  localEndpoint: "http://127.0.0.1:11434",
  customSystemTone: "",
  marDeVidrioAgentName: "Mar de Vidrio · Orquestador",
  googleFirstFallback: true,
  mdvPreferProvider: "",
  mdvLocalOnly: false,
};

export interface OnlineProviderInfo {
  id: "gemini" | "openai" | "anthropic" | "groq" | "deepseek";
  priority?: number;
  primary?: boolean;
  label: string;
  configured: boolean;
  defaultModel: string;
  models: string[];
}

export interface MdvRouterProviderStatus {
  name: string;
  kind: string;
  model: string;
  clave_ok: boolean;
}

export const AI_PROVIDER_META: Record<
  AiProviderId,
  { label: string; badge: string; defaultEndpoint: string; defaultModel: string; isLocal: boolean }
> = {
  gemini: {
    label: "Google Gemini 4 (Prioridad #1)",
    badge: "Gemini #1",
    defaultEndpoint: "",
    defaultModel: "gemini-4-hydrogen",
    isLocal: false,
  },
  openai: {
    label: "GPT (OpenAI Online)",
    badge: "GPT",
    defaultEndpoint: "",
    defaultModel: "gpt-4.1-mini",
    isLocal: false,
  },
  anthropic: {
    label: "Claude (Anthropic Online)",
    badge: "Claude",
    defaultEndpoint: "",
    defaultModel: "claude-sonnet-4-20250514",
    isLocal: false,
  },
  groq: {
    label: "Groq (Llama 3.3 70B Rápido)",
    badge: "Groq",
    defaultEndpoint: "",
    defaultModel: "llama-3.3-70b-versatile",
    isLocal: false,
  },
  deepseek: {
    label: "DeepSeek Chat (Online)",
    badge: "DeepSeek",
    defaultEndpoint: "",
    defaultModel: "deepseek-chat",
    isLocal: false,
  },
  "mdv-router": {
    label: "Router Python Mar de Vidrio (:8787)",
    badge: "Router :8787",
    defaultEndpoint: "http://127.0.0.1:8787",
    defaultModel: "auto",
    isLocal: true,
  },
  ollama: {
    label: "Ollama (IA Local PC)",
    badge: "Ollama Local",
    defaultEndpoint: "http://127.0.0.1:11434",
    defaultModel: "llama3.2",
    isLocal: true,
  },
  lmstudio: {
    label: "LM Studio (IA Local PC)",
    badge: "LM Studio",
    defaultEndpoint: "http://127.0.0.1:1234",
    defaultModel: "local-model",
    isLocal: true,
  },
  "custom-local": {
    label: "Endpoint OpenAI Local / LAN",
    badge: "Local OpenAI",
    defaultEndpoint: "http://127.0.0.1:8000",
    defaultModel: "local-model",
    isLocal: true,
  },
};

export function isLocalAiProvider(provider: AiProviderId): boolean {
  return AI_PROVIDER_META[provider]?.isLocal ?? false;
}

export function loadAiSettings(): AiStudioSettings {
  try {
    const raw = localStorage.getItem(AI_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_AI_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AiStudioSettings>;
    const provider: AiProviderId =
      parsed.provider && parsed.provider in AI_PROVIDER_META
        ? parsed.provider
        : "gemini";
    return {
      provider,
      model: String(parsed.model || AI_PROVIDER_META[provider].defaultModel),
      localEndpoint: String(
        parsed.localEndpoint || AI_PROVIDER_META[provider].defaultEndpoint || "http://127.0.0.1:11434"
      ),
      customSystemTone: String(parsed.customSystemTone || ""),
      marDeVidrioAgentName: String(
        parsed.marDeVidrioAgentName || DEFAULT_AI_SETTINGS.marDeVidrioAgentName
      ),
      googleFirstFallback: parsed.googleFirstFallback !== false,
      mdvPreferProvider: String(parsed.mdvPreferProvider || ""),
      mdvLocalOnly: Boolean(parsed.mdvLocalOnly),
    };
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

export function saveAiSettings(settings: AiStudioSettings): void {
  try {
    localStorage.setItem(AI_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function sanitizeLocalEndpoint(rawUrl: string): string {
  const trimmed = String(rawUrl || "").trim().replace(/\/+$/, "");
  if (!trimmed) {
    throw new Error("Indica la URL de tu servidor local (ej: http://127.0.0.1:11434).");
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("URL local no válida. Usa formato http://127.0.0.1:11434");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Solo se permiten URLs http:// o https:// para conectar tu IA local.");
  }
  return parsed.origin + parsed.pathname.replace(/\/+$/, "");
}

export async function fetchOnlineProviderStatus(): Promise<OnlineProviderInfo[]> {
  const res = await fetch("/api/ai/providers");
  if (!res.ok) {
    throw new Error("No se pudo consultar el estado de proveedores IA online.");
  }
  const data = (await res.json()) as { online?: OnlineProviderInfo[] };
  return data.online ?? [];
}

export async function discoverMdvRouterProviders(
  endpoint: string
): Promise<MdvRouterProviderStatus[]> {
  const base = sanitizeLocalEndpoint(endpoint);
  const res = await fetch(`${base}/providers`);
  if (!res.ok) {
    throw new Error(`El Router Mar de Vidrio no respondió en ${base}/providers (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as MdvRouterProviderStatus[];
  return Array.isArray(data) ? data : [];
}

export async function discoverLocalModels(
  endpoint: string,
  provider: AiProviderId
): Promise<string[]> {
  const base = sanitizeLocalEndpoint(endpoint);
  if (provider === "mdv-router") {
    const list = await discoverMdvRouterProviders(base);
    return list.map((item) => item.name).filter(Boolean);
  }
  if (provider === "ollama") {
    const res = await fetch(`${base}/api/tags`);
    if (!res.ok) {
      throw new Error(`Ollama no respondió en ${base} (HTTP ${res.status}).`);
    }
    const data = (await res.json()) as { models?: { name?: string; model?: string }[] };
    return (data.models ?? [])
      .map((m) => String(m.name || m.model || "").trim())
      .filter(Boolean);
  }
  const res = await fetch(`${base}/v1/models`);
  if (!res.ok) {
    throw new Error(`El servidor local no respondió en ${base}/v1/models (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as { data?: { id?: string }[] };
  return (data.data ?? []).map((m) => String(m.id || "").trim()).filter(Boolean);
}

export async function testAiConnection(
  settings: AiStudioSettings
): Promise<{
  ok: boolean;
  message: string;
  detectedModels?: string[];
  routerProviders?: MdvRouterProviderStatus[];
}> {
  if (settings.provider === "mdv-router") {
    const list = await discoverMdvRouterProviders(settings.localEndpoint);
    const ready = list.filter((p) => p.clave_ok).map((p) => `${p.name} (${p.model})`);
    return {
      ok: true,
      message:
        ready.length > 0
          ? `Router Mar de Vidrio activo (${ready.length} listos: ${ready.join(", ")}).`
          : `Router Mar de Vidrio conectado en ${settings.localEndpoint}, sin claves activas en config.json.`,
      detectedModels: list.map((p) => p.name),
      routerProviders: list,
    };
  }

  if (isLocalAiProvider(settings.provider)) {
    const models = await discoverLocalModels(settings.localEndpoint, settings.provider);
    if (models.length === 0) {
      return {
        ok: true,
        message: `Conectado a ${settings.localEndpoint}, aunque no hay modelos descargados todavía.`,
        detectedModels: [],
      };
    }
    return {
      ok: true,
      message: `Conectado en local (${models.length} modelo${models.length === 1 ? "" : "s"} disponible${models.length === 1 ? "" : "s"}: ${models.slice(0, 4).join(", ")}).`,
      detectedModels: models,
    };
  }

  const res = await fetch("/api/ai/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      provider: settings.provider,
      model: settings.model,
    }),
  });
  if (!res.ok) {
    return { ok: false, message: "No se pudo verificar el motor en el servidor." };
  }
  const data = (await res.json()) as { ok?: boolean; message?: string };
  return {
    ok: Boolean(data.ok),
    message: String(data.message || "Verificación completada."),
  };
}

export async function runForgeAi<T = Record<string, unknown>>(opts: {
  targetMode: AiTargetMode;
  brief: Record<string, unknown>;
  count?: number;
  aiSettings: AiStudioSettings;
  extraPrompt?: string;
}): Promise<T> {
  const { targetMode, brief, count = 6, aiSettings, extraPrompt = "" } = opts;

  if (!isLocalAiProvider(aiSettings.provider)) {
    const endpoint =
      targetMode === "musica" ||
      targetMode === "mundoforge" ||
      targetMode === "tiempoforge" ||
      targetMode === "motorforge" ||
      targetMode === "oficioforge" ||
      targetMode === "empleo-pack"
        ? "/api/ai/forge"
        : "/api/ai/campaign";

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brief,
        targetMode,
        count,
        provider: aiSettings.provider,
        model: aiSettings.model,
        extraPrompt,
        toneInstruction: aiSettings.customSystemTone,
        googleFirstFallback: aiSettings.googleFirstFallback !== false,
      }),
    });
    const data = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      throw new Error(String(data.error || "Error ejecutando la IA seleccionada."));
    }
    return data as T;
  }

  // Local AI execution directly from the user's browser -> user's PC (zero server SSRF)
  const base = sanitizeLocalEndpoint(aiSettings.localEndpoint);
  const { system, prompt } = buildUnifiedAiPrompt({
    mode: targetMode,
    brief,
    count,
    extraPrompt,
    toneInstruction: aiSettings.customSystemTone,
  });

  if (aiSettings.provider === "mdv-router") {
    const res = await fetch(`${base}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
        prefer: aiSettings.mdvPreferProvider || undefined,
        local_only: Boolean(aiSettings.mdvLocalOnly),
      }),
    });
    const payload = (await res.json()) as {
      provider?: string;
      text?: string;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(
        payload.error ||
          `Router Mar de Vidrio en ${base} devolvió HTTP ${res.status}. Asegúrate de ejecutar: python3 router_multi_ia.py serve --port 8787`
      );
    }
    const parsed = extractJsonObject<Record<string, unknown>>(payload.text ?? "{}");
    return {
      ...parsed,
      _meta: {
        usedProvider: payload.provider || "mdv-router",
      },
    } as T;
  }

  if (aiSettings.provider === "ollama") {
    const res = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: aiSettings.model || "llama3.2",
        stream: false,
        format: "json",
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(
        `Ollama respondió HTTP ${res.status}. Verifica que esté abierto y con OLLAMA_ORIGINS=* si usas navegador web.`
      );
    }
    const payload = (await res.json()) as { message?: { content?: string }; response?: string };
    const text = payload.message?.content ?? payload.response ?? "{}";
    return extractJsonObject<T>(text);
  }

  // LM Studio / Custom OpenAI-Compatible Local Server
  const callOpenAiLocal = async (useJsonFormat: boolean) => {
    const bodyPayload: Record<string, unknown> = {
      model: aiSettings.model || "local-model",
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
    };
    if (useJsonFormat) {
      bodyPayload.response_format = { type: "json_object" };
    }
    return fetch(`${base}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyPayload),
    });
  };

  let res = await callOpenAiLocal(true);
  if (!res.ok && (res.status === 400 || res.status === 422)) {
    res = await callOpenAiLocal(false);
  }
  if (!res.ok) {
    throw new Error(
      `El servidor local (${base}) respondió HTTP ${res.status}. Comprueba CORS y modelo cargado.`
    );
  }
  const payload = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const text = payload.choices?.[0]?.message?.content ?? "{}";
  return extractJsonObject<T>(text);
}

export interface MarDeVidrioEnvelope {
  protocol: "mar-de-vidrio/1.0";
  exportedAt: string;
  workspace: "FORJAS";
  agentName: string;
  activeProvider: AiProviderId;
  activeModel: string;
  projectTitle: string;
  brief: PubliForgeProject["brief"];
  handoffPrompt: string;
  project: PubliForgeProject;
}

export function buildMarDeVidrioEnvelope(
  project: PubliForgeProject,
  aiSettings: AiStudioSettings
): MarDeVidrioEnvelope {
  const summaryLines = [
    `Proyecto: ${project.brief.name} (${project.brief.brand})`,
    `Objetivo / Producto: ${project.brief.product}`,
    `Público: ${project.brief.audience}`,
    `Slides Gráficos: ${project.graphic.slides.length}`,
    `Capítulos NarraForge: ${project.forges?.narraforge?.scenes?.length ?? 0}`,
    `Niveles Pixel 2D: ${project.pixel2d?.levels?.length ?? 1}`,
    `Juego 3D: ${project.scene3d?.gameSpec?.title ?? "N/A"} (${project.scene3d?.gameSpec?.mode ?? ""})`,
    `Música BPM: ${project.forges?.music?.bpm ?? 118}`,
    `Micro-Web MotorForge: ${project.forges?.motor?.topic ?? ""}`,
    `Documento OficioForge: ${project.forges?.oficio?.title ?? ""}`,
  ].join("\n");

  const handoffPrompt =
    `=== MAR DE VIDRIO · PROTOCOLO MULTI-IA PARA FORJAS ===\n` +
    `Agente origen: ${aiSettings.marDeVidrioAgentName} (${AI_PROVIDER_META[aiSettings.provider].label} · ${aiSettings.model})\n` +
    `${summaryLines}\n\n` +
    `Para colaborar desde GPT, Claude o un agente local, modifica o amplía cualquier campo dentro de "project" (slides, webtoon, scene3d, pixel2d, networkCopies, forges) y reimporta este JSON en FORJAS.`;

  return {
    protocol: "mar-de-vidrio/1.0",
    exportedAt: new Date().toISOString(),
    workspace: "FORJAS",
    agentName: aiSettings.marDeVidrioAgentName,
    activeProvider: aiSettings.provider,
    activeModel: aiSettings.model,
    projectTitle: project.brief.name || project.brief.brand || "FORJAS",
    brief: project.brief,
    handoffPrompt,
    project,
  };
}

export function applyMarDeVidrioEnvelope(
  rawJson: string,
  currentProject: PubliForgeProject
): { project: PubliForgeProject; summary: string } {
  const parsed = extractJsonObject<Record<string, unknown>>(rawJson);

  // Case 1: Full Mar de Vidrio envelope containing `.project`
  if (parsed.project && typeof parsed.project === "object") {
    const next = normalizeProject(parsed.project as PubliForgeProject);
    const agent = typeof parsed.agentName === "string" ? parsed.agentName : "Mar de Vidrio";
    return {
      project: next,
      summary: `Proyecto completo sincronizado desde ${agent}.`,
    };
  }

  // Case 2: Raw PubliForgeProject JSON
  if (parsed.app === "publiforge" && parsed.brief && parsed.graphic) {
    return {
      project: normalizeProject(parsed as unknown as PubliForgeProject),
      summary: "Proyecto FORJAS importado directamente.",
    };
  }

  // Case 3: Partial patch returned by external GPT / Claude / Local agent (e.g. { brief, copies, motor, oficio, tiempo, mundo })
  let updated = normalizeProject(JSON.parse(JSON.stringify(currentProject)));
  const touched: string[] = [];

  if (parsed.brief && typeof parsed.brief === "object") {
    updated = {
      ...updated,
      brief: { ...updated.brief, ...(parsed.brief as Partial<PubliForgeProject["brief"]>) },
    };
    touched.push("Brief");
  }
  if (Array.isArray(parsed.copies)) {
    updated = { ...updated, networkCopies: parsed.copies as PubliForgeProject["networkCopies"] };
    touched.push("Copys");
  }
  if (parsed.motor && typeof parsed.motor === "object" && updated.forges) {
    updated = {
      ...updated,
      forges: {
        ...updated.forges,
        motor: { ...updated.forges.motor, ...(parsed.motor as Record<string, unknown>) },
      },
    };
    touched.push("WebApp MotorForge");
  }
  if (parsed.oficio && typeof parsed.oficio === "object" && updated.forges) {
    updated = {
      ...updated,
      forges: {
        ...updated.forges,
        oficio: { ...updated.forges.oficio, ...(parsed.oficio as Record<string, unknown>) },
      },
    };
    touched.push("Presupuesto OficioForge");
  }
  if (parsed.tiempo && typeof parsed.tiempo === "object" && updated.forges) {
    const t = parsed.tiempo as { notes?: string; events?: Record<string, unknown>[] };
    updated = {
      ...updated,
      forges: {
        ...updated.forges,
        tiempo: {
          notes: typeof t.notes === "string" ? t.notes : updated.forges.tiempo.notes,
          events: Array.isArray(t.events)
            ? t.events.map((ev, i) => ({
                id: String(ev.id || uid("t")),
                date: String(ev.date || `2026-12-${String(Math.min(28, i + 1)).padStart(2, "0")}`),
                time: String(ev.time || "10:00"),
                channel: String(ev.channel || "General"),
                text: String(ev.text || "Hito"),
                done: Boolean(ev.done),
              }))
            : updated.forges.tiempo.events,
        },
      },
    };
    touched.push("Agenda TiempoForge");
  }
  if (parsed.mundo && typeof parsed.mundo === "object" && updated.forges) {
    const m = parsed.mundo as { worldName?: string; era?: string; entries?: Record<string, unknown>[] };
    updated = {
      ...updated,
      forges: {
        ...updated.forges,
        mundo: {
          worldName: String(m.worldName || updated.forges.mundo.worldName),
          era: String(m.era || updated.forges.mundo.era),
          entries: Array.isArray(m.entries)
            ? m.entries.map((ent) => ({
                id: String(ent.id || uid("m")),
                name: String(ent.name || "Entrada"),
                kind: (["personaje", "lugar", "faccion", "artefacto", "regla"].includes(
                  String(ent.kind)
                )
                  ? ent.kind
                  : "lugar") as "personaje" | "lugar" | "faccion" | "artefacto" | "regla",
                owner: String(ent.owner || "Global"),
                value: String(ent.value || ""),
                lore: String(ent.lore || ""),
                status: ent.status === "pendiente" ? "pendiente" : "integrado",
              }))
            : updated.forges.mundo.entries,
        },
      },
    };
    touched.push("Biblia MundoForge");
  }

  if (touched.length === 0) {
    throw new Error("El JSON recibido no contiene secciones reconocibles de FORJAS o Mar de Vidrio.");
  }

  return {
    project: normalizeProject(updated),
    summary: `Parche Multi-IA integrado en: ${touched.join(", ")}.`,
  };
}

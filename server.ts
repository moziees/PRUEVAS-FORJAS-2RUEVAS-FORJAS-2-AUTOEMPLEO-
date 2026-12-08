import "dotenv/config";
import http from "http";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import { GoogleGenAI, Type } from "@google/genai";
import {
  buildUnifiedAiPrompt,
  extractJsonObject,
  type AiPromptMode,
} from "./src/engine/aiPrompts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

type OnlineProviderId = "gemini" | "openai" | "anthropic" | "groq" | "deepseek";

const ONLINE_PRIORITY_ORDER: OnlineProviderId[] = [
  "gemini",
  "openai",
  "anthropic",
  "groq",
  "deepseek",
];

function normalizeOnlineProvider(raw: unknown): OnlineProviderId {
  if (raw === "openai" || raw === "anthropic" || raw === "groq" || raw === "deepseek") {
    return raw;
  }
  return "gemini";
}

function isProviderConfigured(provider: OnlineProviderId): boolean {
  if (provider === "gemini") return Boolean(process.env.GEMINI_API_KEY);
  if (provider === "openai") return Boolean(process.env.OPENAI_API_KEY);
  if (provider === "groq") return Boolean(process.env.GROQ_API_KEY);
  if (provider === "deepseek") return Boolean(process.env.DEEPSEEK_API_KEY);
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

function defaultModelFor(provider: OnlineProviderId): string {
  if (provider === "openai") return "gpt-4.1-mini";
  if (provider === "anthropic") return "claude-sonnet-4-20250514";
  if (provider === "groq") return "llama-3.3-70b-versatile";
  if (provider === "deepseek") return "deepseek-chat";
  return "gemini-4-hydrogen";
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY no está configurada en los secretos del servidor (Settings → Secrets).");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function runOnlineAiJson(opts: {
  provider: OnlineProviderId;
  model?: string;
  system: string;
  prompt: string;
}): Promise<Record<string, unknown>> {
  const { provider, model, system, prompt } = opts;

  if (provider === "openai" || provider === "groq" || provider === "deepseek") {
    const endpoint =
      provider === "groq"
        ? "https://api.groq.com/openai/v1/chat/completions"
        : provider === "deepseek"
        ? "https://api.deepseek.com/chat/completions"
        : "https://api.openai.com/v1/chat/completions";
    const envVar =
      provider === "groq"
        ? "GROQ_API_KEY"
        : provider === "deepseek"
        ? "DEEPSEEK_API_KEY"
        : "OPENAI_API_KEY";
    const apiKey =
      provider === "groq"
        ? process.env.GROQ_API_KEY
        : provider === "deepseek"
        ? process.env.DEEPSEEK_API_KEY
        : process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        `${envVar} no está configurada en los secretos del servidor. Añádela o usa Google Gemini.`
      );
    }
    const targetModel =
      String(model || defaultModelFor(provider)).trim() || defaultModelFor(provider);
    const bodyPayload: Record<string, unknown> = {
      model: targetModel,
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
    };
    if (provider !== "groq") {
      bodyPayload.response_format = { type: "json_object" };
    }
    const upstream = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(bodyPayload),
    });
    const data = (await upstream.json()) as {
      error?: { message?: string };
      choices?: { message?: { content?: string } }[];
    };
    if (!upstream.ok) {
      throw new Error(data.error?.message || `${provider} respondió HTTP ${upstream.status}`);
    }
    const raw = data.choices?.[0]?.message?.content ?? "{}";
    return extractJsonObject(raw);
  }

  if (provider === "anthropic") {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error(
        "ANTHROPIC_API_KEY no está configurada en los secretos del servidor. Añádela o usa Google Gemini."
      );
    }
    const targetModel =
      String(model || "claude-sonnet-4-20250514").trim() || "claude-sonnet-4-20250514";
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: targetModel,
        max_tokens: 4096,
        system,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = (await upstream.json()) as {
      error?: { message?: string };
      content?: { type?: string; text?: string }[];
    };
    if (!upstream.ok) {
      throw new Error(data.error?.message || `Anthropic respondió HTTP ${upstream.status}`);
    }
    const raw = data.content?.find((c) => c.type === "text")?.text ?? "{}";
    return extractJsonObject(raw);
  }

  const ai = getGeminiClient();
  const geminiModel =
    model === "gemini-4-neon" ? "gemini-4-neon" : "gemini-4-hydrogen";
  const response = await ai.models.generateContent({
    model: geminiModel,
    contents: `${system}\n\n${prompt}`,
    config: {
      responseMimeType: "application/json",
    },
  });
  return extractJsonObject(response.text ?? "{}");
}

async function runOnlineAiWithFallback(opts: {
  preferredProvider: OnlineProviderId;
  preferredModel?: string;
  googleFirstFallback: boolean;
  system: string;
  prompt: string;
}): Promise<Record<string, unknown>> {
  const { preferredProvider, preferredModel, googleFirstFallback, system, prompt } = opts;

  const candidates: OnlineProviderId[] = [preferredProvider];
  if (googleFirstFallback) {
    for (const p of ONLINE_PRIORITY_ORDER) {
      if (!candidates.includes(p) && isProviderConfigured(p)) {
        candidates.push(p);
      }
    }
  }

  let firstError: string | null = null;
  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    const targetModel =
      i === 0 && preferredModel ? preferredModel : defaultModelFor(candidate);
    try {
      const result = await runOnlineAiJson({
        provider: candidate,
        model: targetModel,
        system,
        prompt,
      });
      return {
        ...result,
        _meta: {
          usedProvider: candidate,
          usedModel: targetModel,
          fallbackReason: i > 0 ? firstError : undefined,
        },
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error de proveedor IA";
      if (!firstError) firstError = `${candidate}: ${msg}`;
      if (i === candidates.length - 1) {
        throw new Error(firstError || msg);
      }
    }
  }
  throw new Error(firstError || "No hay proveedores IA configurados en el servidor.");
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/ai/providers", (_req: Request, res: Response) => {
    res.json({
      online: [
        {
          id: "gemini",
          priority: 1,
          primary: true,
          label: "Google Gemini 4 (Prioridad #1)",
          configured: Boolean(process.env.GEMINI_API_KEY),
          defaultModel: "gemini-4-hydrogen",
          models: ["gemini-4-hydrogen", "gemini-4-neon"],
        },
        {
          id: "openai",
          priority: 2,
          primary: false,
          label: "GPT (OpenAI)",
          configured: Boolean(process.env.OPENAI_API_KEY),
          defaultModel: "gpt-4.1-mini",
          models: ["gpt-4.1-mini", "gpt-4o", "gpt-4.1"],
        },
        {
          id: "anthropic",
          priority: 3,
          primary: false,
          label: "Claude (Anthropic)",
          configured: Boolean(process.env.ANTHROPIC_API_KEY),
          defaultModel: "claude-sonnet-4-20250514",
          models: ["claude-sonnet-4-20250514", "claude-3-5-sonnet-latest"],
        },
        {
          id: "groq",
          priority: 4,
          primary: false,
          label: "Groq (Llama 3.3 70B)",
          configured: Boolean(process.env.GROQ_API_KEY),
          defaultModel: "llama-3.3-70b-versatile",
          models: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
        },
        {
          id: "deepseek",
          priority: 5,
          primary: false,
          label: "DeepSeek Chat",
          configured: Boolean(process.env.DEEPSEEK_API_KEY),
          defaultModel: "deepseek-chat",
          models: ["deepseek-chat", "deepseek-reasoner"],
        },
      ],
    });
  });

  app.post("/api/ai/test", async (req: Request, res: Response) => {
    const { provider = "gemini", model } = req.body ?? {};
    const cleanProvider = normalizeOnlineProvider(provider);
    const targetModel =
      typeof model === "string" && model.trim()
        ? model.trim()
        : defaultModelFor(cleanProvider);

    if (!isProviderConfigured(cleanProvider)) {
      const envName =
        cleanProvider === "gemini"
          ? "GEMINI_API_KEY"
          : cleanProvider === "openai"
          ? "OPENAI_API_KEY"
          : cleanProvider === "groq"
          ? "GROQ_API_KEY"
          : cleanProvider === "deepseek"
          ? "DEEPSEEK_API_KEY"
          : "ANTHROPIC_API_KEY";
      res.status(200).json({
        ok: false,
        provider: cleanProvider,
        message: `${envName} no está configurada en Secretos del servidor (Settings → Secrets).`,
      });
      return;
    }

    try {
      const ping = await runOnlineAiJson({
        provider: cleanProvider,
        model: targetModel,
        system: "Responde únicamente un objeto JSON válido con {\"ok\":true,\"status\":\"ready\"}.",
        prompt: "Ping de verificación de FORJAS Mar de Vidrio.",
      });
      res.json({
        ok: Boolean(ping),
        provider: cleanProvider,
        model: targetModel,
        message: `Conexión real verificada con ${
          cleanProvider === "gemini"
            ? "Google Gemini (#1)"
            : cleanProvider === "openai"
            ? "OpenAI GPT"
            : cleanProvider === "groq"
            ? "Groq"
            : cleanProvider === "deepseek"
            ? "DeepSeek"
            : "Anthropic Claude"
        } (${targetModel}).`,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "No se pudo verificar la clave en el servidor.";
      res.status(200).json({
        ok: false,
        provider: cleanProvider,
        message: `Error al verificar ${cleanProvider}: ${msg}`,
      });
    }
  });

  // Universal Multi-IA structured generator for ALL Forges (Música, Mundo, Tiempo, Motor, Oficio, Pack Autoempleo, etc.)
  app.post("/api/ai/forge", async (req: Request, res: Response) => {
    try {
      const {
        brief,
        targetMode,
        count,
        provider = "gemini",
        model,
        extraPrompt,
        toneInstruction,
        googleFirstFallback = true,
      } = req.body ?? {};
      if (!brief || typeof brief !== "object") {
        res.status(400).json({ error: "Brief o contexto no válido." });
        return;
      }
      const cleanProvider = normalizeOnlineProvider(provider);
      const mode = String(targetMode || "motorforge") as AiPromptMode;
      const { system, prompt } = buildUnifiedAiPrompt({
        mode,
        brief: brief as Record<string, unknown>,
        count: Number(count) || 6,
        extraPrompt: typeof extraPrompt === "string" ? extraPrompt : "",
        toneInstruction: typeof toneInstruction === "string" ? toneInstruction : "",
      });
      const parsed = await runOnlineAiWithFallback({
        preferredProvider: cleanProvider,
        preferredModel: typeof model === "string" ? model : undefined,
        googleFirstFallback: Boolean(googleFirstFallback),
        system,
        prompt,
      });
      res.json(parsed);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error generando contenido en Multi-IA.";
      console.error("AI forge error:", err);
      res.status(500).json({ error: message });
    }
  });

  // Generate structured campaign assets (graphic slides, video script, webtoon episode, network copies)
  app.post("/api/ai/campaign", async (req: Request, res: Response) => {
    try {
      const {
        brief,
        targetMode,
        count,
        provider = "gemini",
        model,
        extraPrompt,
        toneInstruction,
        googleFirstFallback = true,
      } = req.body ?? {};
      if (!brief || typeof brief !== "object") {
        res.status(400).json({ error: "Brief de campaña no válido." });
        return;
      }

      const cleanProvider = normalizeOnlineProvider(provider);
      const mode = String(targetMode || "graphic");
      const maxItems = mode === "calicoforge" || mode === "narraforge" ? 24 : 12;
      const itemCount = Math.max(2, Math.min(maxItems, Number(count) || 5));

      const isExtendedForgeMode = [
        "musica",
        "mundoforge",
        "tiempoforge",
        "motorforge",
        "oficioforge",
        "empleo-pack",
      ].includes(mode);

      if (cleanProvider !== "gemini" || isExtendedForgeMode || extraPrompt) {
        const { system, prompt } = buildUnifiedAiPrompt({
          mode: mode as AiPromptMode,
          brief: brief as Record<string, unknown>,
          count: itemCount,
          extraPrompt: typeof extraPrompt === "string" ? extraPrompt : "",
          toneInstruction: typeof toneInstruction === "string" ? toneInstruction : "",
        });
        const parsed = await runOnlineAiWithFallback({
          preferredProvider: cleanProvider,
          preferredModel: typeof model === "string" ? model : undefined,
          googleFirstFallback: Boolean(googleFirstFallback),
          system,
          prompt,
        });
        res.json(parsed);
        return;
      }

      let ai: GoogleGenAI;
      try {
        ai = getGeminiClient();
      } catch (geminiErr: unknown) {
        if (
          googleFirstFallback &&
          (isProviderConfigured("openai") || isProviderConfigured("anthropic"))
        ) {
          const fallbackProv: OnlineProviderId = isProviderConfigured("openai")
            ? "openai"
            : "anthropic";
          const { system, prompt } = buildUnifiedAiPrompt({
            mode: mode as AiPromptMode,
            brief: brief as Record<string, unknown>,
            count: itemCount,
            toneInstruction: typeof toneInstruction === "string" ? toneInstruction : "",
          });
          const parsed = await runOnlineAiWithFallback({
            preferredProvider: fallbackProv,
            googleFirstFallback: false,
            system,
            prompt,
          });
          res.json({
            ...parsed,
            _meta: {
              ...(typeof parsed._meta === "object" && parsed._meta ? parsed._meta : {}),
              fallbackReason:
                geminiErr instanceof Error ? geminiErr.message : "Gemini no disponible",
            },
          });
          return;
        }
        throw geminiErr;
      }

      if (mode === "calicoforge") {
        const requestedSkits = Math.max(3, Math.min(24, Number(count) || 6));
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents:
            `Eres guionista y director de series de animación Flash 2D de humor absurdo español (estilo Cálico Electrónico de los 2000: personajes cabezones/chibi con trazos negros gruesos, colores planos sin degradados, ritmo rápido, ironía y gags encadenados).\n` +
            `Crea un episodio/bloque de ${requestedSkits} skits animados continuos basado en este concepto o premisa:\n${JSON.stringify(brief)}\n` +
            `Reglas estrictas:\n` +
            `- "characters": entre 2 y 4 personajes con id ("cc1", "cc2"...), name, archetype ("calico" | "chibi-hero" | "weird-neighbor" | "boss" | "operative" | "robot-chibi" | "wizard" | "alien"), primaryColor (hex saturado plano), expression ("neutral" | "angry" | "laugh" | "shocked" | "yelling"), prop ("none" | "cape" | "glasses" | "coffee" | "wrench" | "helmet").\n` +
            `- "skits": exactamente ${requestedSkits} skits con:\n` +
            `  - title: título corto del gag\n` +
            `  - durationSec: entre 6 y 25\n` +
            `  - bgSetting: uno de "calle" | "bar" | "oficina" | "estudio" | "azotea" | "cosmos" | "mazmorra" | "estadio" | "laboratorio" | "playa"\n` +
            `  - dialogueSpeaker: nombre del personaje principal que habla\n` +
            `  - dialogueText: frase cómica con chispa en español de España\n` +
            `  - secondarySpeaker: segundo personaje opcional\n` +
            `  - secondaryDialogue: réplica corta o remate opcional\n` +
            `  - soundEffect: uno de "boom" | "boing" | "slap" | "laser" | "none"\n` +
            `  - fxText: onomatopeya corta opcional ("ZASCA!", "BOING!", "CRACK!", "")`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                episodeNumber: { type: Type.INTEGER },
                characters: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      name: { type: Type.STRING },
                      archetype: { type: Type.STRING },
                      primaryColor: { type: Type.STRING },
                      expression: { type: Type.STRING },
                      prop: { type: Type.STRING },
                    },
                  },
                },
                skits: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      durationSec: { type: Type.NUMBER },
                      bgSetting: { type: Type.STRING },
                      dialogueSpeaker: { type: Type.STRING },
                      dialogueText: { type: Type.STRING },
                      secondarySpeaker: { type: Type.STRING },
                      secondaryDialogue: { type: Type.STRING },
                      soundEffect: { type: Type.STRING },
                      fxText: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text ?? "{}").trim());
        res.json(parsed);
        return;
      }

      if (mode === "webtoon") {
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents:
            `Eres director creativo y guionista editorial de cómics electrónicos animados y webtoons (estilo adulto, cinematográfico o sátira digital tipo Calico Electrónico, Manga o Línea Clara, sin clichés infantiles).\n` +
            `Crea un episodio de ${itemCount} viñetas basado en este brief:\n${JSON.stringify(brief)}\n` +
            `Campos estrictos:\n` +
            `- "stylePresetId": uno de "calico-electronico", "manga-tinta", "linea-clara", "noir-grafico", "manhwa-vertical", "archivo-sepia", "superheroes-usa", "horror-manga", "scifi-europeo", "fantasia-epica", "humor-tira", "underground-zine".\n` +
            `- Por cada viñeta:\n` +
            `  - "panelLayout": uno de "single", "two-horizontal", "two-vertical", "three-strip", "manga-l", "calico-split", "four-grid", "splash".\n` +
            `  - "screentone": uno de "none", "halftone", "crosshatch", "lines".\n` +
            `  - "speedLines": uno de "none", "radial", "horizontal".\n` +
            `  - "comicMood": uno de "urban", "cyber", "duel", "cosmos", "interior", "fantasy", "horror", "comedy".\n` +
            `  - "bubbleType": uno de "dialogue", "shout", "thought", "electronic", "whisper".\n` +
            `  - "cameraMotion": uno de "static", "zoom-in", "pan-left", "pan-right".\n` +
            `  - "sfxName": uno de "none", "click", "laser", "boom", "shoot", "power".\n` +
            `  - "actors": 1 o 2 personajes vectoriales con archetype ("hero-visor", "operative", "detective", "cyborg", "executive", "silhouette"), pose ("idle", "action", "point", "crossed", "fall", "sit"), expression ("neutral", "angry", "shocked", "smirk", "visor-glow"), anim ("none", "bob", "slide-left", "slide-right", "shake", "zoom"), x (0.2..0.8), y (0.55..0.82).\n` +
            `Responde en español natural, directo y con fuerza narrativa.`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                episodeTitle: { type: Type.STRING },
                stylePresetId: { type: Type.STRING },
                panels: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      panelLayout: { type: Type.STRING },
                      screentone: { type: Type.STRING },
                      speedLines: { type: Type.STRING },
                      comicMood: { type: Type.STRING },
                      bubbleType: { type: Type.STRING },
                      cameraMotion: { type: Type.STRING },
                      sfxName: { type: Type.STRING },
                      narration: { type: Type.STRING },
                      dialogue: { type: Type.STRING },
                      speaker: { type: Type.STRING },
                      sfx: { type: Type.STRING },
                      actors: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            name: { type: Type.STRING },
                            archetype: { type: Type.STRING },
                            pose: { type: Type.STRING },
                            expression: { type: Type.STRING },
                            primaryColor: { type: Type.STRING },
                            accentColor: { type: Type.STRING },
                            x: { type: Type.NUMBER },
                            y: { type: Type.NUMBER },
                            anim: { type: Type.STRING },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text ?? "{}").trim());
        res.json(parsed);
        return;
      }

      if (mode === "narraforge") {
        const sceneTotal = Math.max(4, Math.min(24, Number(count) || 8));
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents:
            `Eres novelista, dramaturgo y diseñador narrativo senior (NarraForge).\n` +
            `Crea o expande una obra literaria profunda de múltiples capítulos en 3 actos basada en:\n${JSON.stringify(brief)}\n` +
            `Elige el género literario más fiel al brief (por ejemplo: Fantasía Épica, Ciencia Ficción Espacial, Terror Cósmico, Thriller Policial, Romance Histórico, Aventura Histórica, Realismo Mágico, Mitología Épica, Novela Contemporánea, Ensayo Divulgativo, Teatro en 3 Actos o Slice of Life).\n` +
            `Incluye título, género, estilo literario ("literaryStyle"), premisa, sinopsis estructural, texto literario completo y cuidado en "fullText" (prosa elaborada y diálogos memorables), personajes (archetype entre "hero-visor", "operative", "detective", "cyborg", "executive"), y exactamente ${sceneTotal} capítulos/escenas con chapter (1..${sceneTotal}), act (1..3), title, location, summary, script (párrafo narrativo rico listo para locutar en vídeo largo o libro), dialogueSpeaker, dialogueLine y 2 decisiones en choices.`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                genre: { type: Type.STRING },
                literaryStyle: { type: Type.STRING },
                premise: { type: Type.STRING },
                synopsis: { type: Type.STRING },
                fullText: { type: Type.STRING },
                characters: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      role: { type: Type.STRING },
                      archetype: { type: Type.STRING },
                      motivation: { type: Type.STRING },
                    },
                  },
                },
                scenes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      chapter: { type: Type.INTEGER },
                      act: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      location: { type: Type.STRING },
                      summary: { type: Type.STRING },
                      script: { type: Type.STRING },
                      dialogueSpeaker: { type: Type.STRING },
                      dialogueLine: { type: Type.STRING },
                      choices: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                  },
                },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text ?? "{}").trim());
        res.json(parsed);
        return;
      }

      if (mode === "copy") {
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents:
            `Eres director de estrategia y copywriter senior en agencia creativa.\n` +
            `Genera piezas de copywriting específicas para las redes indicadas en el brief (IG, TIKTOK, LINKEDIN, YOUTUBE, X), evitando adjetivos vacíos o tono infantil.\n` +
            `Brief:\n${JSON.stringify(brief)}`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                copies: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      network: { type: Type.STRING },
                      hook: { type: Type.STRING },
                      body: { type: Type.STRING },
                      cta: { type: Type.STRING },
                      hashtags: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text ?? "{}").trim());
        res.json(parsed);
        return;
      }

      if (mode === "scene3d") {
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents:
            `Eres director de arte 3D y diseñador industrial minimalista.\n` +
            `Diseña una composición 3D sobria y arquitectónica de producto para la campaña:\n${JSON.stringify(brief)}\n` +
            `Devuelve preset válido ("podium", "monolith", "atelier", "kinetic"), lightingMood válido ("warm-brass", "studio", "noir-rim", "daylight"), colores hex sobrios, y entre 3 y 6 piezas paramétricas (kind entre: "box", "sphere", "cylinder", "cone", "torus", "capsule", "extrude", "lathe", "gear", "spring", "rock"; textureKind entre: "", "concrete", "marble", "metal", "wood", "obsidian", "gold", "crystal", "tech", "rock").\n` +
            `Coordenadas x,z entre -2.2 y 2.2, y entre 0.3 y 2.2, scale entre 0.3 y 1.1.`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                preset: { type: Type.STRING },
                lightingMood: { type: Type.STRING },
                backdropColor: { type: Type.STRING },
                accentColor: { type: Type.STRING },
                objects: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      kind: { type: Type.STRING },
                      x: { type: Type.NUMBER },
                      y: { type: Type.NUMBER },
                      z: { type: Type.NUMBER },
                      scale: { type: Type.NUMBER },
                      rotY: { type: Type.NUMBER },
                      color: { type: Type.STRING },
                      metalness: { type: Type.NUMBER },
                      roughness: { type: Type.NUMBER },
                      textureKind: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text ?? "{}").trim());
        res.json(parsed);
        return;
      }

      if (mode === "game3d") {
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents:
            `Eres arquitecto de videojuegos 3D de alto rendimiento.\n` +
            `Diseña la especificación técnica de un videojuego 3D completo, original y nada repetitivo basado en el brief o idea:\n${JSON.stringify(brief)}\n` +
            `IMPORTANTE: Elige un género ("mode") y bioma ("biome") que encaje con el tema sin repetir siempre "plataformas" ni "ciberpunk"; explora vehículos, deportes, gestión, cartas, party o acción según corresponda.\n` +
            `Reglas estrictas de los campos:\n` +
            `- "title": nombre conciso y potente (máximo 5 palabras).\n` +
            `- "mode": uno de "plataformas", "fps", "arena", "fisica", "carrera", "exploracion", "defensa", "sigilo", "supervivencia", "horror", "parkour", "jefe", "rpg", "lucha", "vuelo", "deportes", "puzle", "estrategia", "ritmo", "metroidvania", "construccion", "roguelike", "battle-royale", "moba", "hack-slash", "shootemup", "runner", "simulacion", "aventura-grafica", "arcade", "tactico", "tanques", "mecha", "naval", "skate", "golf", "zombis", "cocina", "minijuegos", "cartas", "gestion", "francotirador", "pesca", "tps", "looter-shooter", "roguelike-looter", "accion-aventura", "mmorpg", "survival-horror", "rts", "estrategia-4x", "couch-coop", "snake3d", "pinball", "bowling", "drift", "boxeo", "tenis", "paracaidas", "submarino", "alpinismo", "tren", "caballos", "ajedrez3d".\n` +
            `- "biome": uno de "bosque", "ciudad", "volcan", "espacio", "desierto", "nieve", "industrial", "oceano", "selva", "ciberpunk", "ruinas", "abismo".\n` +
            `- "terrainType": uno de "hills", "plains", "craters", "island", "rough".\n` +
            `- "trackShape": si mode es "carrera" o "drift", uno de "technical-gp", "straight-drag", "circuit-oval", "figure-eight", "rally-offroad".\n` +
            `- "weapon": uno de "bala", "escopeta", "plasma", "cohete".\n` +
            `- "heightScale": número entre 1.0 y 8.5.\n` +
            `- "waterEnabled": boolean (true para islas, oceano, naval, pesca, submarino, bosque o volcán).\n` +
            `- "enemyCount": entero entre 0 y 16 (0 si es carrera, parkour, puzle, ritmo, construccion, runner, simulacion, aventura-grafica, skate, golf, cocina, gestion, pesca, snake3d, pinball, bowling, paracaidas o tren).\n` +
            `- "structureCount": entero entre 2 y 8.\n` +
            `- "collectibleCount": entero entre 6 y 24.\n` +
            `- "levelCount": entero entre 1 y 5 fases.\n` +
            `- "npcCount": entero entre 1 y 5 (para rpg o aventura-grafica).\n`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                mode: { type: Type.STRING },
                biome: { type: Type.STRING },
                terrainType: { type: Type.STRING },
                trackShape: { type: Type.STRING },
                weapon: { type: Type.STRING },
                heightScale: { type: Type.NUMBER },
                waterEnabled: { type: Type.BOOLEAN },
                enemyCount: { type: Type.INTEGER },
                structureCount: { type: Type.INTEGER },
                collectibleCount: { type: Type.INTEGER },
                levelCount: { type: Type.INTEGER },
                npcCount: { type: Type.INTEGER },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text ?? "{}").trim());
        res.json(parsed);
        return;
      }

      if (mode === "pixel2d") {
        const b = brief as Record<string, unknown>;
        const requestedMode = String(b.gameMode || "").trim();
        const cols = Math.max(48, Math.min(144, Number(b.cols) || 96));
        const rows = Math.max(14, Math.min(18, Number(b.rows) || 14));
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents:
            `Eres diseñador de videojuegos 2D multi-género y pixel-art editorial minimalista.\n` +
            `Crea un nivel 2D largo, variado y jugable (${cols} columnas x ${rows} filas) basado en el brief${requestedMode ? ` específicamente para el género "${requestedMode}"` : ""}:\n${JSON.stringify(brief)}\n` +
            `Reglas estrictas del mapa:\n` +
            `- "rows": exactamente ${rows} strings de exactamente ${cols} caracteres cada uno.\n` +
            `- Caracteres permitidos: '.' vacío, '#' bloque sólido, '-' plataforma atravesable, '*' coleccionable/reliquia, '^' pinchos, '~' lava, 'E' enemigo patrulla, 'F' dron/nave voladora, 'J' trampolín/energía, 'C' checkpoint/NPC/parcela, 'K' llave de acceso, 'B' jefe final, 'G' meta.\n` +
            `- Para "platformer", "metroidvania", "beatemup", "fighting" o "bossrush": la fila inferior debe tener suelo sólido '#' con fosos saltables o plataformas '-' en altura, enemigos 'E'/'F', llave 'K' en metroidvania, jefe 'B' y meta 'G' (en "fighting"/"bossrush" arena amplia con 1 jefe 'B' o luchadores 'E').\n` +
            `- Para "topdown", "rpg", "puzzle", "stealth" o "roguelike": bordes cerrados '#' arriba/abajo/lados con salas conectadas, llave 'K', jefe 'B' o guardias patrulla 'E'/'F', y en "rpg" incluye 2-3 NPCs 'C' más array "rpgDialogues".\n` +
            `- Para "shooter" o "runner": corredor largo continuo con oleadas de drones 'F', obstáculos '^', enemigos 'E' y jefe 'B' antes de 'G'.\n` +
            `- Para "racing2d": circuito o pista cerrada con '#' y curvas con aceleradores 'J' hasta la meta 'G'.\n` +
            `- Para "survivor" o "towerdefense": arena amplia con cobertura '#' y enemigos 'E'/'F' viniendo desde la derecha.\n` +
            `- Para "sports2d": cancha abierta bordeada por '#' con un rival 'E' en el campo derecho.\n` +
            `- Para "farming": huerto rodeado de '#' con 6-8 parcelas 'C' repartidas y coleccionables '*'.\n` +
            `- Para "arcade", "snake2d", "tetris2d", "pinball2d", "rhythm2d", "match3" o "cards2d": perímetro limpio '#' o tablero despejado '.' para que el minijuego 2D HD se despliegue encima.\n` +
            `- "mode": uno de "platformer", "topdown", "shooter", "rpg", "survivor", "arcade", "metroidvania", "beatemup", "puzzle", "stealth", "runner", "racing2d", "fighting", "towerdefense", "roguelike", "bossrush", "sports2d", "farming", "snake2d", "tetris2d", "pinball2d", "rhythm2d", "match3", "cards2d".\n` +
            `- Colores hex sobrios y modernos estilo 2000s HD.`,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                mode: { type: Type.STRING },
                bgColor: { type: Type.STRING },
                solidColor: { type: Type.STRING },
                accentColor: { type: Type.STRING },
                spawnCol: { type: Type.INTEGER },
                spawnRow: { type: Type.INTEGER },
                rpgDialogues: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                rows: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
            },
          },
        });
        const parsed = JSON.parse((response.text ?? "{}").trim());
        res.json(parsed);
        return;
      }

      // Default: graphic carousel or video script
      const isVideo = mode === "video";
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents:
          `Eres director de arte y redactor publicitario senior.\n` +
          `Crea exactamente ${itemCount} ${isVideo ? "escenas de anuncio de vídeo con locución y subtítulos" : "láminas de carrusel publicitario de alto impacto"} basadas en el brief.\n` +
          `Layouts válidos: "editorial-split", "portada", "ficha-producto", "cita", "foto-pura", "cartel", "magazine-cover", "data-spec", "comparison-2col", "minimal-poster".\n` +
          `Mantén titulares concisos (4 a 9 palabras), subtítulos claros y evita clichés infantiles.\n` +
          `Brief:\n${JSON.stringify(brief)}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              slides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    role: { type: Type.STRING },
                    layout: { type: Type.STRING },
                    kicker: { type: Type.STRING },
                    headline: { type: Type.STRING },
                    body: { type: Type.STRING },
                    cta: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    durationSec: { type: Type.NUMBER },
                  },
                },
              },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err: unknown) {
      const {
        brief,
        targetMode,
        count,
        provider = "gemini",
        toneInstruction,
        googleFirstFallback = true,
      } = (req.body ?? {}) as Record<string, unknown>;
      const fallbackProv: OnlineProviderId | null = isProviderConfigured("openai")
        ? "openai"
        : isProviderConfigured("anthropic")
        ? "anthropic"
        : null;

      if (
        provider === "gemini" &&
        googleFirstFallback !== false &&
        fallbackProv &&
        brief &&
        typeof brief === "object"
      ) {
        try {
          const mode = String(targetMode || "graphic") as AiPromptMode;
          const itemCount = Math.max(2, Math.min(24, Number(count) || 5));
          const { system, prompt } = buildUnifiedAiPrompt({
            mode,
            brief: brief as Record<string, unknown>,
            count: itemCount,
            toneInstruction: typeof toneInstruction === "string" ? toneInstruction : "",
          });
          const fallbackResult = await runOnlineAiWithFallback({
            preferredProvider: fallbackProv,
            googleFirstFallback: false,
            system,
            prompt,
          });
          res.json({
            ...fallbackResult,
            _meta: {
              usedProvider: fallbackProv,
              usedModel: defaultModelFor(fallbackProv),
              fallbackReason:
                err instanceof Error ? err.message : "Gemini no disponible temporalmente",
            },
          });
          return;
        } catch {
          // Proceed to return original error if fallback also failed
        }
      }

      const message = err instanceof Error ? err.message : "Error generando campaña con IA.";
      console.error("AI campaign error:", err);
      res.status(500).json({ error: message });
    }
  });

  // Generate voiceover WAV via Gemini TTS (unary WAV 24kHz mono 16-bit)
  app.post("/api/ai/tts", async (req: Request, res: Response) => {
    try {
      const { scenes, voiceName, style } = req.body ?? {};
      if (!Array.isArray(scenes) || scenes.length === 0) {
        res.status(400).json({ error: "No hay escenas con texto para narrar." });
        return;
      }

      const ai = getGeminiClient();
      const allowedVoices = ["Kore", "Charon", "Fenrir", "Puck", "Zephyr"];
      const voice = allowedVoices.includes(String(voiceName)) ? String(voiceName) : "Charon";
      const voiceStyle = String(style || "Locución publicitaria sobria, clara y profesional en español");

      const clips: { index: number; audioBase64: string; mimeType: string }[] = [];

      for (let i = 0; i < scenes.length; i++) {
        const text = String(scenes[i]?.text ?? "").trim();
        if (!text) continue;

        const response = await ai.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text,
                  speechMetadata: {
                    style: voiceStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voice },
              },
            },
          },
        });

        const part = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (!part?.data) {
          throw new Error(`No se generó audio para la escena ${i + 1}.`);
        }
        clips.push({
          index: i,
          audioBase64: part.data,
          mimeType: part.mimeType || "audio/wav",
        });
      }

      res.json({ clips });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error generando locución WAV.";
      console.error("AI TTS error:", err);
      res.status(500).json({ error: message });
    }
  });

  // Unified Multi-Source Open-Source Catalog API (Openverse CC, Audio CC, Met Museum CC0, Art Institute Chicago CC0, Wikimedia Commons)
  app.get("/api/media/catalog", async (req: Request, res: Response) => {
    try {
      const q = String(req.query.q ?? "").trim();
      const source = String(req.query.source ?? "openverse").toLowerCase();
      const page = Math.max(1, Number(req.query.page) || 1);
      if (!q) {
        res.status(400).json({ error: "Escribe un término de búsqueda." });
        return;
      }

      if (source === "audio") {
        const apiUrl = new URL("https://api.openverse.org/v1/audio/");
        apiUrl.searchParams.set("q", q);
        apiUrl.searchParams.set("page_size", "12");
        apiUrl.searchParams.set("page", String(page));
        const upstream = await fetch(apiUrl.toString(), {
          headers: { "User-Agent": "PubliForge/2.0" },
        });
        if (!upstream.ok) {
          throw new Error(`Openverse Audio respondió HTTP ${upstream.status}`);
        }
        const data = (await upstream.json()) as {
          results?: Array<{
            id?: string;
            title?: string;
            creator?: string;
            license?: string;
            url?: string;
            duration?: number;
          }>;
        };
        const results = (data.results ?? [])
          .filter((item) => Boolean(item.url))
          .map((item) => ({
            id: String(item.id ?? ""),
            title: String(item.title ?? "Pista de audio CC"),
            creator: String(item.creator ?? "Autor desconocido"),
            license: String(item.license ?? "cc").toUpperCase(),
            url: String(item.url),
            thumbnail: "",
            mediaType: "audio" as const,
            durationMs: Number(item.duration) || 0,
            source: "Openverse Audio",
            width: 0,
            height: 0,
          }));
        res.json({ results });
        return;
      }

      if (source === "met") {
        const searchUrl = new URL(
          "https://collectionapi.metmuseum.org/public/collection/v1/search"
        );
        searchUrl.searchParams.set("hasImages", "true");
        searchUrl.searchParams.set("q", q);
        const searchRes = await fetch(searchUrl.toString(), {
          headers: { "User-Agent": "PubliForge/2.0" },
        });
        if (!searchRes.ok) {
          throw new Error(`The Met API respondió HTTP ${searchRes.status}`);
        }
        const searchJson = (await searchRes.json()) as { objectIDs?: number[] | null };
        const offset = (page - 1) * 9;
        const ids = (searchJson.objectIDs ?? []).slice(offset, offset + 9);
        const details = await Promise.all(
          ids.map(async (id) => {
            try {
              const r = await fetch(
                `https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`,
                { headers: { "User-Agent": "PubliForge/2.0" } }
              );
              if (!r.ok) return null;
              return (await r.json()) as {
                objectID?: number;
                title?: string;
                artistDisplayName?: string;
                primaryImage?: string;
                primaryImageSmall?: string;
                isPublicDomain?: boolean;
              };
            } catch {
              return null;
            }
          })
        );
        const results = details
          .filter((d): d is NonNullable<typeof d> => Boolean(d && d.primaryImage))
          .map((d) => ({
            id: `met-${d.objectID}`,
            title: String(d.title || "Obra de colección"),
            creator: String(d.artistDisplayName || "Archivo The Met"),
            license: d.isPublicDomain ? "CC0 · Dominio Público" : "The Met Open Access",
            url: String(d.primaryImage),
            thumbnail: String(d.primaryImageSmall || d.primaryImage),
            mediaType: "image" as const,
            source: "The Met CC0",
            width: 0,
            height: 0,
          }));
        res.json({ results });
        return;
      }

      if (source === "artic") {
        const apiUrl = new URL("https://api.artic.edu/api/v1/artworks/search");
        apiUrl.searchParams.set("q", q);
        apiUrl.searchParams.set("fields", "id,title,artist_display,image_id");
        apiUrl.searchParams.set("limit", "12");
        apiUrl.searchParams.set("page", String(page));
        const upstream = await fetch(apiUrl.toString(), {
          headers: { "User-Agent": "PubliForge/2.0" },
        });
        if (!upstream.ok) {
          throw new Error(`Art Institute Chicago respondió HTTP ${upstream.status}`);
        }
        const data = (await upstream.json()) as {
          data?: Array<{
            id?: number;
            title?: string;
            artist_display?: string;
            image_id?: string | null;
          }>;
        };
        const results = (data.data ?? [])
          .filter((item) => Boolean(item.image_id))
          .map((item) => ({
            id: `artic-${item.id}`,
            title: String(item.title || "Obra de archivo"),
            creator: String(item.artist_display || "Art Institute of Chicago").split("\n")[0],
            license: "CC0 · Dominio Público",
            url: `https://www.artic.edu/iiif/2/${item.image_id}/full/843,/0/default.jpg`,
            thumbnail: `https://www.artic.edu/iiif/2/${item.image_id}/full/400,/0/default.jpg`,
            mediaType: "image" as const,
            source: "Art Institute CC0",
            width: 843,
            height: 0,
          }));
        res.json({ results });
        return;
      }

      if (source === "wikimedia") {
        const apiUrl = new URL("https://commons.wikimedia.org/w/api.php");
        apiUrl.searchParams.set("action", "query");
        apiUrl.searchParams.set("generator", "search");
        apiUrl.searchParams.set("gsrnamespace", "6");
        apiUrl.searchParams.set("gsrlimit", "12");
        apiUrl.searchParams.set("gsroffset", String((page - 1) * 12));
        apiUrl.searchParams.set("prop", "imageinfo");
        apiUrl.searchParams.set("iiprop", "url|mime|extmetadata");
        apiUrl.searchParams.set("iiurlwidth", "640");
        apiUrl.searchParams.set("format", "json");
        apiUrl.searchParams.set("gsrsearch", q);
        const upstream = await fetch(apiUrl.toString(), {
          headers: { "User-Agent": "PubliForge/2.0" },
        });
        if (!upstream.ok) {
          throw new Error(`Wikimedia Commons respondió HTTP ${upstream.status}`);
        }
        const data = (await upstream.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                pageid?: number;
                title?: string;
                imageinfo?: Array<{
                  url?: string;
                  thumburl?: string;
                  mime?: string;
                  extmetadata?: {
                    Artist?: { value?: string };
                    LicenseShortName?: { value?: string };
                  };
                }>;
              }
            >;
          };
        };
        const pages = Object.values(data.query?.pages ?? {});
        const results = pages
          .filter((p) => {
            const info = p.imageinfo?.[0];
            return Boolean(info?.url && info.mime?.startsWith("image/") && !info.mime.includes("svg"));
          })
          .map((p) => {
            const info = p.imageinfo![0];
            const cleanArtist = String(info.extmetadata?.Artist?.value || "Wikimedia Commons")
              .replace(/<[^>]*>/g, "")
              .trim()
              .slice(0, 60);
            return {
              id: `wiki-${p.pageid}`,
              title: String(p.title || "Archivo Commons").replace(/^File:/i, "").replace(/\.[^.]+$/, ""),
              creator: cleanArtist || "Wikimedia Commons",
              license: String(info.extmetadata?.LicenseShortName?.value || "CC"),
              url: String(info.thumburl || info.url),
              thumbnail: String(info.thumburl || info.url),
              mediaType: "image" as const,
              source: "Wikimedia Commons",
              width: 640,
              height: 0,
            };
          });
        res.json({ results });
        return;
      }

      // Default: Openverse Creative Commons images
      const apiUrl = new URL("https://api.openverse.org/v1/images/");
      apiUrl.searchParams.set("q", q);
      apiUrl.searchParams.set("page_size", "12");
      apiUrl.searchParams.set("page", String(page));
      const upstream = await fetch(apiUrl.toString(), {
        headers: { "User-Agent": "PubliForge/2.0" },
      });
      if (!upstream.ok) {
        throw new Error(`Openverse respondió HTTP ${upstream.status}`);
      }
      const data = (await upstream.json()) as {
        results?: Array<{
          id?: string;
          title?: string;
          creator?: string;
          license?: string;
          url?: string;
          thumbnail?: string;
          width?: number;
          height?: number;
        }>;
      };
      const results = (data.results ?? [])
        .filter((item) => Boolean(item.url))
        .map((item) => ({
          id: String(item.id ?? ""),
          title: String(item.title ?? "Sin título"),
          creator: String(item.creator ?? "Autor desconocido"),
          license: String(item.license ?? "cc").toUpperCase(),
          url: String(item.url),
          thumbnail: String(item.thumbnail || item.url),
          mediaType: "image" as const,
          source: "Openverse CC",
          width: Number(item.width) || 0,
          height: Number(item.height) || 0,
        }));
      res.json({ results });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "No se pudo consultar el catálogo.";
      res.status(502).json({ error: message });
    }
  });

  // Alias kept for backwards compatibility
  app.get("/api/media/openverse", async (req: Request, res: Response) => {
    const q = encodeURIComponent(String(req.query.q ?? ""));
    const page = encodeURIComponent(String(req.query.page ?? "1"));
    res.redirect(307, `/api/media/catalog?source=openverse&q=${q}&page=${page}`);
  });

  // CORS-safe server-side media proxy (images + CC audio) so HTML5 canvas/audio never taints
  app.get("/api/media/proxy", async (req: Request, res: Response) => {
    try {
      const rawUrl = String(req.query.url ?? "").trim();
      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        res.status(400).json({ error: "URL no válida." });
        return;
      }
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        res.status(400).json({ error: "Protocolo no permitido." });
        return;
      }
      const host = parsed.hostname.toLowerCase();
      if (
        host === "localhost" ||
        host === "127.0.0.1" ||
        host === "0.0.0.0" ||
        host === "::1" ||
        host.startsWith("10.") ||
        host.startsWith("192.168.") ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
        host.endsWith(".local")
      ) {
        res.status(403).json({ error: "Destino no permitido." });
        return;
      }

      const upstream = await fetch(parsed.toString(), {
        headers: { "User-Agent": "PubliForge/2.0" },
        redirect: "follow",
      });
      if (!upstream.ok) {
        res.status(502).json({ error: `Origen devolvió HTTP ${upstream.status}` });
        return;
      }
      const contentType = (upstream.headers.get("content-type") || "image/jpeg").toLowerCase();
      const allowedMedia =
        contentType.startsWith("image/") ||
        contentType.startsWith("audio/") ||
        contentType === "application/ogg";
      if (!allowedMedia) {
        res.status(415).json({ error: "El recurso remoto no es imagen ni audio compatible." });
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "private, max-age=3600");
      res.send(buffer);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error descargando archivo multimedia remoto.";
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = http.createServer(app);

  // Real-time Multiplayer WebSocket Server for Forjas Party 3D Rooms
  interface PartyRemoteAvatar {
    armorColor: string;
    accentColor: string;
    visorColor: string;
    finish: "matte" | "metallic" | "chrome";
    crestStyle: "standard" | "commander" | "antenna" | "crown";
    backpackStyle: "thruster" | "reactor" | "cape-pack" | "none";
    avatarStyle?: string;
    headStyle?: string;
    facePreset?: string;
    facialHair?: string;
    skinColor?: string;
    hairStyle?: string;
    hairColor?: string;
    accessory?: string;
    petKind?: string;
  }

  interface PartyPlayerState {
    id: string;
    name: string;
    avatar: PartyRemoteAvatar;
    x: number;
    y: number;
    z: number;
    yaw: number;
    moving: boolean;
    emote: string;
  }

  interface PartyChatEntry {
    id: string;
    playerId: string;
    name: string;
    text: string;
    at: number;
  }

  interface PartyRoom {
    code: string;
    clients: Map<WebSocket, PartyPlayerState>;
    chatHistory: PartyChatEntry[];
  }

  const partyRooms = new Map<string, PartyRoom>();
  const wss = new WebSocketServer({ server, path: "/ws/party" });

  const sanitizeCode = (raw: unknown) =>
    String(raw || "FORJA1")
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "")
      .slice(0, 12) || "FORJA1";

  const broadcastRoom = (
    room: PartyRoom,
    payload: unknown,
    excludeWs?: WebSocket
  ) => {
    const encoded = JSON.stringify(payload);
    for (const client of room.clients.keys()) {
      if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
        client.send(encoded);
      }
    }
  };

  wss.on("connection", (ws: WebSocket) => {
    let activeRoom: PartyRoom | null = null;

    const leaveCurrentRoom = () => {
      if (!activeRoom) return;
      const leaving = activeRoom.clients.get(ws);
      activeRoom.clients.delete(ws);
      if (leaving) {
        broadcastRoom(activeRoom, {
          type: "player:left",
          playerId: leaving.id,
        });
      }
      if (activeRoom.clients.size === 0) {
        partyRooms.delete(activeRoom.code);
      }
      activeRoom = null;
    };

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as Record<string, unknown>;
        const type = String(msg.type || "");

        if (type === "room:join") {
          leaveCurrentRoom();
          const code = sanitizeCode(msg.roomCode);
          let room = partyRooms.get(code);
          if (!room) {
            room = { code, clients: new Map(), chatHistory: [] };
            partyRooms.set(code, room);
          }
          const rawPlayer = (msg.player ?? {}) as Record<string, unknown>;
          const playerId =
            String(rawPlayer.id || "").slice(0, 40) ||
            `p_${Math.random().toString(36).slice(2, 9)}`;
          const playerName =
            String(rawPlayer.name || "INVITADA FORJA").trim().slice(0, 24) ||
            "INVITADA FORJA";
          const avatar = (rawPlayer.avatar ?? {}) as PartyRemoteAvatar;

          const playerState: PartyPlayerState = {
            id: playerId,
            name: playerName,
            avatar,
            x: Number(rawPlayer.x) || (Math.random() - 0.5) * 4,
            y: 0,
            z: Number(rawPlayer.z) || 6.5 + (Math.random() - 0.5) * 2,
            yaw: 0,
            moving: false,
            emote: "idle",
          };

          activeRoom = room;
          room.clients.set(ws, playerState);

          ws.send(
            JSON.stringify({
              type: "room:state",
              roomCode: code,
              selfId: playerId,
              players: Array.from(room.clients.values()),
              chatHistory: room.chatHistory,
            })
          );

          broadcastRoom(
            room,
            { type: "player:joined", player: playerState },
            ws
          );
          return;
        }

        if (!activeRoom) return;
        const self = activeRoom.clients.get(ws);
        if (!self) return;

        if (type === "player:move") {
          self.x = Math.max(-32, Math.min(32, Number(msg.x) || 0));
          self.y = Math.max(0, Math.min(10, Number(msg.y) || 0));
          self.z = Math.max(-32, Math.min(32, Number(msg.z) || 0));
          self.yaw = Number(msg.yaw) || 0;
          self.moving = Boolean(msg.moving);
          if (typeof msg.emote === "string") self.emote = msg.emote.slice(0, 20);
          broadcastRoom(
            activeRoom,
            {
              type: "player:moved",
              playerId: self.id,
              x: self.x,
              y: self.y,
              z: self.z,
              yaw: self.yaw,
              moving: self.moving,
              emote: self.emote,
            },
            ws
          );
        } else if (type === "player:avatar") {
          if (typeof msg.name === "string") {
            self.name = msg.name.trim().slice(0, 24) || self.name;
          }
          if (msg.avatar && typeof msg.avatar === "object") {
            self.avatar = msg.avatar as PartyRemoteAvatar;
          }
          broadcastRoom(
            activeRoom,
            {
              type: "player:updated",
              player: self,
            },
            ws
          );
        } else if (type === "player:emote") {
          const emote = String(msg.emote || "wave").slice(0, 20);
          self.emote = emote;
          broadcastRoom(activeRoom, {
            type: "player:emoted",
            playerId: self.id,
            name: self.name,
            emote,
          });
        } else if (type === "chat:send") {
          const text = String(msg.text || "").trim().slice(0, 140);
          if (!text) return;
          const entry: PartyChatEntry = {
            id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            playerId: self.id,
            name: self.name,
            text,
            at: Date.now(),
          };
          activeRoom.chatHistory.push(entry);
          if (activeRoom.chatHistory.length > 30) {
            activeRoom.chatHistory.shift();
          }
          broadcastRoom(activeRoom, {
            type: "chat:message",
            message: entry,
          });
        } else if (type === "portal:invite") {
          const portalId = String(msg.portalId || "").slice(0, 24);
          const portalTitle = String(msg.portalTitle || "Juego 3D").slice(0, 48);
          if (!portalId) return;
          broadcastRoom(
            activeRoom,
            {
              type: "portal:invited",
              fromId: self.id,
              fromName: self.name,
              portalId,
              portalTitle,
            },
            ws
          );
        }
      } catch {
        // Ignore malformed socket frames safely
      }
    });

    ws.on("close", leaveCurrentRoom);
    ws.on("error", leaveCurrentRoom);
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`PubliForge server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

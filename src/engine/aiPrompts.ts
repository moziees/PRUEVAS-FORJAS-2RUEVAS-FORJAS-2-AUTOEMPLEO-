export type AiPromptMode =
  | "graphic"
  | "video"
  | "scene3d"
  | "game3d"
  | "pixel2d"
  | "webtoon"
  | "calicoforge"
  | "narraforge"
  | "copy"
  | "musica"
  | "mundoforge"
  | "tiempoforge"
  | "motorforge"
  | "oficioforge"
  | "empleo-pack";

export function extractJsonObject<T = Record<string, unknown>>(raw: string): T {
  const cleaned = String(raw || "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    const firstBracket = cleaned.indexOf("[");
    const lastBracket = cleaned.lastIndexOf("]");
    if (firstBracket >= 0 && lastBracket > firstBracket) {
      return JSON.parse(cleaned.slice(firstBracket, lastBracket + 1)) as T;
    }
    throw new Error("La IA no devolvió un JSON válido. Prueba con otro modelo o reintenta.");
  }
}

export function buildUnifiedAiPrompt(opts: {
  mode: AiPromptMode;
  brief: Record<string, unknown>;
  count?: number;
  extraPrompt?: string;
  toneInstruction?: string;
}): { system: string; prompt: string } {
  const { mode, brief, count = 5, extraPrompt = "", toneInstruction = "" } = opts;
  const maxItems = mode === "calicoforge" || mode === "narraforge" ? 24 : 12;
  const itemCount = Math.max(2, Math.min(maxItems, Number(count) || 5));
  const extraBlock = extraPrompt.trim() ? `\nIndicaciones directas del usuario:\n${extraPrompt.trim()}\n` : "";
  const toneBlock = toneInstruction.trim() ? `\nDirectriz de estilo global Mar de Vidrio: ${toneInstruction.trim()}` : "";

  const baseSystem =
    "Eres el núcleo creativo Multi-IA de FORJAS (suite de producción integral para videojuegos 2D/3D, cómics, novelas, música, webs y autoempleo profesional). Responde SIEMPRE exclusivamente con JSON válido sin texto adicional ni comentarios." +
    toneBlock;

  if (mode === "calicoforge") {
    const requestedSkits = Math.max(3, Math.min(24, Number(count) || 6));
    return {
      system: baseSystem,
      prompt:
        `Crea un episodio de animación Flash 2D estilo comedia urbana española de ${requestedSkits} skits basado en:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Devuelve JSON exacto con:\n` +
        `{\n` +
        `  "title": string,\n` +
        `  "episodeNumber": number,\n` +
        `  "characters": [{"id": "cc1", "name": string, "archetype": "calico"|"chibi-hero"|"weird-neighbor"|"boss"|"operative"|"robot-chibi"|"wizard"|"alien", "primaryColor": "#hex", "expression": "neutral"|"angry"|"laugh"|"shocked"|"yelling", "prop": "none"|"cape"|"glasses"|"coffee"|"wrench"|"helmet"}],\n` +
        `  "skits": [{"title": string, "durationSec": number (6..25), "bgSetting": "calle"|"bar"|"oficina"|"estudio"|"azotea"|"cosmos"|"mazmorra"|"estadio"|"laboratorio"|"playa", "dialogueSpeaker": string, "dialogueText": string, "secondarySpeaker": string, "secondaryDialogue": string, "soundEffect": "boom"|"boing"|"slap"|"laser"|"none", "fxText": string}]\n` +
        `}`,
    };
  }

  if (mode === "webtoon") {
    return {
      system: baseSystem,
      prompt:
        `Crea un episodio de Webtoon / Cómic digital de ${itemCount} viñetas basado en:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Devuelve JSON exacto:\n` +
        `{\n` +
        `  "episodeTitle": string,\n` +
        `  "stylePresetId": "calico-electronico"|"manga-tinta"|"linea-clara"|"noir-grafico"|"manhwa-vertical"|"archivo-sepia"|"superheroes-usa"|"horror-manga"|"scifi-europeo"|"fantasia-epica"|"humor-tira"|"underground-zine",\n` +
        `  "panels": [{\n` +
        `    "title": string, "panelLayout": "single"|"two-horizontal"|"two-vertical"|"three-strip"|"manga-l"|"calico-split"|"four-grid"|"splash",\n` +
        `    "screentone": "none"|"halftone"|"crosshatch"|"lines", "speedLines": "none"|"radial"|"horizontal",\n` +
        `    "comicMood": "urban"|"cyber"|"duel"|"cosmos"|"interior"|"fantasy"|"horror"|"comedy",\n` +
        `    "bubbleType": "dialogue"|"shout"|"thought"|"electronic"|"whisper", "cameraMotion": "static"|"zoom-in"|"pan-left"|"pan-right",\n` +
        `    "sfxName": "none"|"click"|"laser"|"boom"|"shoot"|"power", "narration": string, "dialogue": string, "speaker": string, "sfx": string,\n` +
        `    "actors": [{"name": string, "archetype": "hero-visor"|"operative"|"detective"|"cyborg"|"executive"|"silhouette", "pose": "idle"|"action"|"point"|"crossed"|"fall"|"sit", "expression": "neutral"|"angry"|"shocked"|"smirk"|"visor-glow", "primaryColor": "#hex", "accentColor": "#hex", "x": 0.35, "y": 0.72, "anim": "none"|"bob"|"slide-left"|"slide-right"|"shake"|"zoom"}]\n` +
        `  }]\n` +
        `}`,
    };
  }

  if (mode === "narraforge") {
    const sceneTotal = Math.max(4, Math.min(24, Number(count) || 8));
    return {
      system: baseSystem,
      prompt:
        `Eres novelista y dramaturgo senior (NarraForge). Crea una obra en 3 actos de ${sceneTotal} capítulos/escenas basada en:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Devuelve JSON exacto:\n` +
        `{\n` +
        `  "title": string, "genre": string, "literaryStyle": string, "premise": string, "synopsis": string, "fullText": string,\n` +
        `  "characters": [{"name": string, "role": string, "archetype": "hero-visor"|"operative"|"detective"|"cyborg"|"executive", "motivation": string}],\n` +
        `  "scenes": [{"chapter": number, "act": 1|2|3, "title": string, "location": string, "summary": string, "script": string, "dialogueSpeaker": string, "dialogueLine": string, "choices": [string, string]}]\n` +
        `}`,
    };
  }

  if (mode === "copy") {
    return {
      system: baseSystem,
      prompt:
        `Genera copys publicitarios de alto impacto y enfoque comercial real para las redes del brief:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Devuelve JSON exacto:\n` +
        `{ "copies": [{"network": string, "hook": string, "body": string, "cta": string, "hashtags": string}] }`,
    };
  }

  if (mode === "scene3d") {
    return {
      system: baseSystem,
      prompt:
        `Diseña una composición 3D arquitectónica y paramétrica basada en:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Devuelve JSON exacto:\n` +
        `{\n` +
        `  "preset": "podium"|"monolith"|"atelier"|"kinetic", "lightingMood": "warm-brass"|"studio"|"noir-rim"|"daylight",\n` +
        `  "backdropColor": "#hex", "accentColor": "#hex",\n` +
        `  "objects": [{"name": string, "kind": "box"|"sphere"|"cylinder"|"cone"|"torus"|"capsule"|"extrude"|"lathe"|"gear"|"spring"|"rock", "x": number (-2..2), "y": number (0.3..2.2), "z": number (-2..2), "scale": number (0.35..1.1), "rotY": number, "color": "#hex", "metalness": number, "roughness": number, "textureKind": ""|"concrete"|"marble"|"metal"|"wood"|"obsidian"|"gold"|"crystal"|"tech"|"rock"}]\n` +
        `}`,
    };
  }

  if (mode === "game3d") {
    return {
      system: baseSystem,
      prompt:
        `Diseña la especificación completa de un videojuego 3D sin repetir géneros básicos:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Devuelve JSON exacto:\n` +
        `{\n` +
        `  "title": string,\n` +
        `  "mode": "plataformas"|"fps"|"tps"|"looter-shooter"|"roguelike-looter"|"battle-royale"|"moba"|"arena"|"accion-aventura"|"rpg"|"mmorpg"|"construccion"|"supervivencia"|"survival-horror"|"deportes"|"carrera"|"simulacion"|"estrategia"|"rts"|"estrategia-4x"|"lucha"|"puzle"|"minijuegos"|"roguelike"|"cartas"|"exploracion"|"sigilo"|"horror"|"ritmo"|"hack-slash"|"metroidvania"|"couch-coop"|"tactico"|"parkour"|"defensa"|"vuelo"|"drift",\n` +
        `  "biome": "bosque"|"ciudad"|"volcan"|"espacio"|"desierto"|"nieve"|"industrial"|"oceano"|"selva"|"ciberpunk"|"ruinas"|"abismo",\n` +
        `  "terrainType": "hills"|"plains"|"craters"|"island"|"rough", "trackShape": "technical-gp"|"straight-drag"|"circuit-oval"|"figure-eight"|"rally-offroad",\n` +
        `  "weapon": "bala"|"escopeta"|"plasma"|"cohete", "heightScale": number (1.5..8), "waterEnabled": boolean, "enemyCount": integer (0..14), "structureCount": integer (2..8), "collectibleCount": integer (6..24), "levelCount": integer (1..5), "npcCount": integer (1..5)\n` +
        `}`,
    };
  }

  if (mode === "pixel2d") {
    const requestedMode = String(brief.gameMode || "").trim();
    const cols = Math.max(48, Math.min(144, Number(brief.cols) || 96));
    const rows = Math.max(14, Math.min(18, Number(brief.rows) || 14));
    return {
      system: baseSystem,
      prompt:
        `Diseña un nivel 2D jugable (${cols} columnas x ${rows} filas)${requestedMode ? ` para el género "${requestedMode}"` : ""} basado en:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Caracteres permitidos en "rows": . vacío, # sólido, - plataforma, * moneda, ^ pinchos, ~ lava, E enemigo, F dron, J salto, C npc/punto, K llave, B jefe, G meta.\n` +
        `Devuelve JSON exacto:\n` +
        `{\n` +
        `  "title": string, "mode": "platformer"|"topdown"|"shooter"|"rpg"|"survivor"|"arcade"|"metroidvania"|"beatemup"|"puzzle"|"stealth"|"runner"|"racing2d"|"fighting"|"towerdefense"|"roguelike"|"bossrush"|"sports2d"|"farming"|"snake2d"|"tetris2d"|"pinball2d"|"rhythm2d"|"match3"|"cards2d",\n` +
        `  "bgColor": "#hex", "solidColor": "#hex", "accentColor": "#hex", "spawnCol": integer, "spawnRow": integer, "rpgDialogues": [string],\n` +
        `  "rows": [exactamente ${rows} strings de ${cols} caracteres]\n` +
        `}`,
    };
  }

  if (mode === "musica") {
    return {
      system: baseSystem,
      prompt:
        `Eres compositor y productor musical de videojuegos y bandas sonoras (MúsicaForge).\n` +
        `Compón una base original de 16 pasos en 6 pistas (kick, snare, hat, bass, arp, lead) coherente armónicamente con:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Devuelve JSON exacto:\n` +
        `{\n` +
        `  "title": string,\n` +
        `  "style": "minimal"|"urbana"|"electro"|"epica"|"cinematografica"|"synthwave"|"lofi"|"rock"|"jazz"|"techno"|"ambient"|"chiptune"|"trap"|"folk",\n` +
        `  "bpm": integer (68..168),\n` +
        `  "bassNotes": [8 enteros MIDI entre 30 y 48],\n` +
        `  "arpNotes": [8 enteros MIDI entre 55 y 76],\n` +
        `  "leadNotes": [8 enteros MIDI entre 64 y 84],\n` +
        `  "patterns": {\n` +
        `    "A": [6 arrays de 16 enteros (0 o 1) para kick, snare, hat, bass, arp, lead],\n` +
        `    "B": [6 arrays de 16 enteros (0 o 1) con variación rítmica],\n` +
        `    "C": [6 arrays de 16 enteros (0 o 1) para estribillo o clímax]\n` +
        `  },\n` +
        `  "arrangement": ["A","A","B","C","A","C"]\n` +
        `}`,
    };
  }

  if (mode === "mundoforge") {
    return {
      system: baseSystem,
      prompt:
        `Eres arquitecto de universos y lore (MundoForge).\n` +
        `Crea una biblia de mundo rica, original y lista para usarse en novela, cómic o videojuego basada en:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Devuelve JSON exacto con ${Math.max(4, Math.min(10, itemCount))} entradas:\n` +
        `{\n` +
        `  "worldName": string,\n` +
        `  "era": string,\n` +
        `  "entries": [{"name": string, "kind": "personaje"|"lugar"|"faccion"|"artefacto"|"regla", "owner": string, "value": string, "lore": string}]\n` +
        `}`,
    };
  }

  if (mode === "tiempoforge") {
    return {
      system: baseSystem,
      prompt:
        `Eres director de operaciones y mentor de lanzamiento/autoempleo (TiempoForge).\n` +
        `Crea un plan práctico accionable de ${Math.max(5, Math.min(14, itemCount))} hitos con fechas reales secuenciales (YYYY-MM-DD) a partir de 2026-12-01 basado en:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Devuelve JSON exacto:\n` +
        `{\n` +
        `  "notes": string,\n` +
        `  "events": [{"date": "YYYY-MM-DD", "time": "HH:MM", "channel": string, "text": string}]\n` +
        `}`,
    };
  }

  if (mode === "motorforge") {
    return {
      system: baseSystem,
      prompt:
        `Eres diseñador de producto web y desarrollador frontend (MotorForge).\n` +
        `Crea el contenido completo para una micro-webapp o web comercial autónoma lista para publicar o presentar a clientes/empleadores basada en:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Si el contexto es comercial/freelance/autoempleo elige "landing" o "portfolio". Para líneas en "stepsText", puedes usar formato "Título | Descripción breve" (1 por línea, entre 4 y 7 líneas).\n` +
        `Devuelve JSON exacto:\n` +
        `{\n` +
        `  "templateKind": "landing"|"portfolio"|"guia"|"calculadora"|"quiz"|"rutina",\n` +
        `  "topic": string,\n` +
        `  "subtitle": string,\n` +
        `  "audience": string,\n` +
        `  "ctaLabel": string,\n` +
        `  "contactInfo": string,\n` +
        `  "accentColor": "#hex",\n` +
        `  "theme": "dark"|"paper",\n` +
        `  "stepsText": string\n` +
        `}`,
    };
  }

  if (mode === "oficioforge") {
    return {
      system: baseSystem,
      prompt:
        `Eres asesor comercial para profesionales independientes, autónomos y estudios creativos (OficioForge).\n` +
        `Redacta un documento profesional real (presupuesto con partidas realistas, factura, propuesta/mini-CV o brief de entrega) basado en:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Devuelve JSON exacto:\n` +
        `{\n` +
        `  "docType": "presupuesto"|"factura"|"cv-propuesta"|"brief"|"entrega"|"recepcion",\n` +
        `  "title": string,\n` +
        `  "issuerName": string,\n` +
        `  "client": string,\n` +
        `  "body": string,\n` +
        `  "taxRate": number (0, 4, 10 o 21),\n` +
        `  "irpfRate": number (0, 7 o 15),\n` +
        `  "items": [{"desc": string, "qty": number, "price": number}],\n` +
        `  "notes": string\n` +
        `}`,
    };
  }

  if (mode === "empleo-pack") {
    return {
      system: baseSystem,
      prompt:
        `Eres orientador de autoempleo digital, lanzamientos indie y estrategia comercial dentro del ecosistema Mar de Vidrio.\n` +
        `A partir de las habilidades, idea o servicio del usuario:\n${JSON.stringify(brief)}${extraBlock}\n` +
        `Genera un PACK COMPLETO LISTO PARA GENERAR INGRESOS O LANZAR PRODUCTO que incluya:\n` +
        `1. "motor": Web Portfolio / Landing de servicios lista para publicar.\n` +
        `2. "oficio": Presupuesto / Propuesta de servicios realista con partidas e IVA/IRPF.\n` +
        `3. "tiempo": Plan de acción de 6 pasos en 30 días para conseguir primeros clientes o publicar.\n` +
        `4. "copies": 3 mensajes listos para LinkedIn, WhatsApp/Email y X.\n` +
        `Devuelve JSON exacto:\n` +
        `{\n` +
        `  "motor": {"templateKind": "portfolio"|"landing", "topic": string, "subtitle": string, "audience": string, "ctaLabel": string, "contactInfo": string, "accentColor": "#hex", "theme": "dark"|"paper", "stepsText": string},\n` +
        `  "oficio": {"docType": "presupuesto"|"cv-propuesta", "title": string, "issuerName": string, "client": string, "body": string, "taxRate": 21, "irpfRate": 15, "items": [{"desc": string, "qty": number, "price": number}], "notes": string},\n` +
        `  "tiempo": {"notes": string, "events": [{"date": "YYYY-MM-DD", "time": "HH:MM", "channel": string, "text": string}]},\n` +
        `  "copies": [{"network": string, "hook": string, "body": string, "cta": string, "hashtags": string}]\n` +
        `}`,
    };
  }

  // graphic or video
  const isVideo = mode === "video";
  return {
    system: baseSystem,
    prompt:
      `Crea exactamente ${itemCount} ${isVideo ? "escenas de anuncio de vídeo con locución y subtítulos" : "láminas de carrusel publicitario de alto impacto"} basadas en:\n${JSON.stringify(brief)}${extraBlock}\n` +
      `Layouts válidos: "editorial-split", "portada", "ficha-producto", "cita", "foto-pura", "cartel", "magazine-cover", "data-spec", "comparison-2col", "minimal-poster".\n` +
      `Devuelve JSON exacto:\n` +
      `{ "slides": [{"role": string, "layout": string, "kicker": string, "headline": string, "body": string, "cta": string, "subtitle": string, "durationSec": number}] }`,
  };
}

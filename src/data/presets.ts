import type {
  CalicoEpisode,
  ForjasPartyState,
  ForgeSuiteData,
  Game3DSpec,
  GameLifecycleConfig,
  ImageGrade,
  Pixel2DLevel,
  Pixel2DProjectData,
  PubliForgeProject,
  Scene3DSettings,
} from "../types/studio";

export const STARTER_UNLOCKED_ITEMS = [
  "style:armor",
  "style:casual",
  "style:sporty",
  "style:streetwear",
  "style:jacket",
  "head:face",
  "head:helmet",
  "hair:none",
  "hair:ponytail",
  "hair:bob",
  "hair:spiky",
  "hair:fade",
  "hair:curtains",
  "acc:none",
  "acc:glasses",
  "acc:bow",
  "acc:cap",
  "pet:none",
  "pet:cat",
  "pet:dog",
];

export function defaultForjasParty(): ForjasPartyState {
  return {
    playerName: "ESTRELLA FORJA",
    armorColor: "#F472B6",
    accentColor: "#FDE047",
    visorColor: "#38BDF8",
    finish: "metallic",
    crestStyle: "standard",
    backpackStyle: "none",
    avatarStyle: "casual",
    headStyle: "face",
    facePreset: "cute",
    facialHair: "none",
    skinColor: "#F5C6A5",
    hairStyle: "ponytail",
    hairColor: "#4A2C2A",
    accessory: "bow",
    petKind: "cat",
    lobbyTheme: "pastel-plaza",
    unlockedItems: [...STARTER_UNLOCKED_ITEMS],
    points: 200,
    completedPortalIds: [],
    bestScores: {},
  };
}

export function defaultGameLifecycle(
  title = "OPERACIÓN VÉRTICE",
  accentColor = "#C8A464"
): GameLifecycleConfig {
  return {
    startMenu: {
      enabled: true,
      headline: title,
      subtitle: "EDICIÓN DIRECTOR · CAMPAÑA COMPLETA",
      tagline: "Infiltración táctica, física precisa y narrativa integrada.",
      ctaLabel: "INICIAR MISIÓN",
      bgColor: "#090A0D",
      accentColor,
      showControlsHelp: true,
    },
    slots: [
      {
        id: "slot_intro",
        title: "Prólogo · Sector 01",
        role: "intro",
        trigger: "inicio",
        sourceType: "texto",
        speaker: "CONTROL DE MISIÓN",
        text: "El perímetro exterior ha quedado aislado. Cruza las plataformas de carga, recupera los módulos de energía y alcanza la compuerta del reactor.",
        autoAdvanceSec: 0,
        allowSkip: true,
      },
      {
        id: "slot_lvl2",
        title: "Transición · Nivel 2",
        role: "cinematica",
        trigger: "nivel",
        levelIndex: 1,
        sourceType: "texto",
        speaker: "CENTRAL",
        text: "Has superado el sector exterior. El núcleo térmico está protegido por un Centinela Blindado. Busca la llave de acceso [K] o neutraliza al jefe.",
        autoAdvanceSec: 0,
        allowSkip: true,
      },
      {
        id: "slot_final",
        title: "Secuencia Final · Extracción",
        role: "final",
        trigger: "victoria",
        sourceType: "texto",
        speaker: "SISTEMA",
        text: "Todos los sectores han sido asegurados con éxito. Datos sincronizados y núcleo estabilizado.",
        autoAdvanceSec: 0,
        allowSkip: true,
      },
    ],
    endingSummary: "Misión completada. Todos los objetivos del sistema han sido verificados.",
    creditsLines: [
      "PUBLIFORGE · MOTOR DE PRODUCCIÓN INTERACTIVA",
      "DIRECCIÓN Y DISEÑO · ESTUDIO CREATIVO",
      "NIVELES Y ARQUITECTURA · PIXELFORGE / ULTRAFORGE",
      "NARRATIVA Y GUIÓN · NARRAFORGE",
      "BANDA SONORA PROCEDURAL · MÚSICA STUDIO",
      "GRACIAS POR JUGAR",
    ],
    autoPlayCreditsOnWin: true,
  };
}

export function defaultForgeSuite(): ForgeSuiteData {
  return {
    narraforge: {
      title: "LA ESTACIÓN DE CRISTAL",
      genre: "Thriller Industrial / Ciencia Ficción",
      premise:
        "Una ingeniera ferroviaria descubre un convoy autónomo que conserva grabaciones de misiones futuras.",
      synopsis:
        "Acto I: Hallazgo en el andén sur. Acto II: Infiltración en la sala de máquinas durante el apagón. Acto III: Decisión sobre el núcleo de memoria.",
      fullText:
        "ESCENA 01 — ANDÉN SUR · 02:14\nLa estación central permanece sin suministro eléctrico. Sólo la vía 4 emite un pulso frío de mercurio.\nELENA: «Nadie ha firmado este manifiesto de carga desde 1998».\n\nESCENA 02 — SALA DE CONTROL\nLos relés comienzan a conmutar solos cuando el reloj marca las 02:20.\nOPERADOR: «Si desconectas la bobina principal ahora, perderemos el registro completo».",
      characters: [
        {
          id: "nc1",
          name: "ELENA",
          role: "Protagonista · Ingeniera Jefe",
          archetype: "operative",
          motivation: "Descifrar el origen del convoy antes del cierre del túnel.",
        },
        {
          id: "nc2",
          name: "OPERADOR 07",
          role: "Aliado / Voz de Control",
          archetype: "detective",
          motivation: "Evitar el colapso térmico de la subestación norte.",
        },
        {
          id: "nc3",
          name: "CENTINELA K-04",
          role: "Antagonista · Unidad Autónoma",
          archetype: "hero-visor",
          motivation: "Proteger la cámara de archivos bajo protocolo de silencio.",
        },
      ],
      scenes: [
        {
          id: "ns1",
          act: 1,
          title: "Hallazgo en la Vía 4",
          location: "Andén Subterráneo",
          summary: "Elena detecta el convoy fantasma y activa el visor táctico.",
          script: "La humedad del túnel refleja una línea cian bajo los raíles. El convoy se detiene sin ruido.",
          dialogueSpeaker: "ELENA",
          dialogueLine: "La matrícula no figura en ningún archivo oficial. Voy a abrir la escotilla.",
          choices: ["Forzar el panel eléctrico", "Escanear la frecuencia primero"],
        },
        {
          id: "ns2",
          act: 2,
          title: "Conmutación del Núcleo",
          location: "Vagón de Telemetría",
          summary: "El Operador 07 intercepta una transmisión cifrada desde el reactor.",
          script: "Las consolas muestran coordenadas exactas del propio edificio cinco horas en el futuro.",
          dialogueSpeaker: "OPERADOR 07",
          dialogueLine: "No es un tren de carga. Es una caja negra móvil.",
          choices: ["Extraer la cinta maestra", "Redirigir la energía al freno"],
        },
        {
          id: "ns3",
          act: 3,
          title: "Confrontación en la Compuerta",
          location: "Cámara del Reactor",
          summary: "El Centinela bloquea la salida mientras el reloj inicia la cuenta atrás.",
          script: "Chispas sobre el acero cepillado. Elena prepara el pulso de anulación.",
          dialogueSpeaker: "CENTINELA K-04",
          dialogueLine: "Acceso denegado. Protocolo de preservación activo.",
          choices: ["Desactivar con la llave maestra", "Sobrecargar el circuito auxiliar"],
        },
      ],
    },
    music: {
      title: "PATRÓN SECTOR 04",
      style: "electro",
      bpm: 116,
      steps: 16,
      activePatternId: "A",
      arrangement: ["A", "A", "B", "C", "A", "B", "D", "A"],
      patterns: {
        A: [
          [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
          [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
          [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
          [1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1],
          [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
          [1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0],
        ],
        B: [
          [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1],
          [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0],
          [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1],
          [1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1],
          [0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1],
          [1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1],
        ],
        C: [
          [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
          [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1],
          [1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1],
          [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
          [1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1],
          [0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0],
        ],
        D: [
          [1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1],
          [0, 0, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1],
          [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1],
          [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0],
          [1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1],
          [1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 0],
        ],
      },
      tracks: [
        {
          id: "tr_kick",
          label: "Bombo (Kick)",
          wave: "kick",
          midiNotes: [36],
          pattern: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
        },
        {
          id: "tr_snare",
          label: "Caja (Snare)",
          wave: "snare",
          midiNotes: [38],
          pattern: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
        },
        {
          id: "tr_hat",
          label: "Charles (Hi-Hat)",
          wave: "hat",
          midiNotes: [42],
          pattern: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1],
        },
        {
          id: "tr_bass",
          label: "Bajo Synth",
          wave: "bass",
          midiNotes: [33, 33, 36, 40, 33, 33, 41, 40],
          pattern: [1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1],
        },
        {
          id: "tr_arp",
          label: "Arpegio Pluck",
          wave: "arp",
          midiNotes: [57, 60, 64, 67, 69, 64, 60, 57],
          pattern: [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
        },
        {
          id: "tr_lead",
          label: "Sinte Lead",
          wave: "lead",
          midiNotes: [69, 72, 76, 74, 72, 69, 67, 72],
          pattern: [1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0],
        },
      ],
    },
    mundo: {
      worldName: "Archipiélago Meridiano",
      era: "Post-Industrial · Año 2084",
      entries: [
        {
          id: "me1",
          name: "Llave de Tungsteno",
          kind: "artefacto",
          owner: "Elena",
          value: "Nivel 3",
          lore: "Desbloquea compuertas blindadas de la subestación norte.",
          status: "integrado",
        },
        {
          id: "me2",
          name: "Sindicato del Riel",
          kind: "faccion",
          owner: "Colectivo Técnico",
          value: "420 miembros",
          lore: "Red clandestina que mantiene operativas las líneas de carga subterráneas.",
          status: "integrado",
        },
      ],
    },
    tiempo: {
      notes: "Revisar mezcla de audio WAV, validar exportaciones HTML y comprobar niveles 1-2 antes de publicar campaña.",
      events: [
        {
          id: "te1",
          date: "2026-11-30",
          time: "10:00",
          text: "Grabar locución de campaña y sincronizar vídeo 9:16",
          channel: "Reels / TikTok",
          done: false,
        },
        {
          id: "te2",
          date: "2026-12-01",
          time: "16:30",
          text: "Publicar Episodio 01 de Cómic Electrónico + Build 2D",
          channel: "Web / X",
          done: false,
        },
      ],
    },
    motor: {
      topic: "Guía interactiva de lanzamiento y campaña",
      audience: "Equipo técnico y comunidad de lanzamiento",
      stepsText:
        "Definir brief editorial y propuesta de valor\nPreparar piezas 4:5 y vídeo vertical con locución\nPublicar episodio webtoon animado y build jugable\nValidar métricas y contraste en Ojos",
      ctaLabel: "Abrir ficha de producto",
      theme: "dark",
      templateKind: "guia",
    },
    oficio: {
      docType: "brief",
      title: "Ficha Técnica de Producción Digital",
      client: "Dirección Creativa / Cliente",
      date: new Date().toISOString().slice(0, 10),
      body: "Alcance: Diseño gráfico multiformato, vídeo con locución WAV, cómic electrónico interactivo y prototipo jugable HTML5 autocontenido.",
      items: [
        { desc: "Pack Carrusel Social (4:5 + 1:1)", qty: 1, price: 480 },
        { desc: "Spot Vídeo Vertical 9:16 + Subtítulos", qty: 1, price: 620 },
        { desc: "Juego HTML5 Campaña + Escenas", qty: 1, price: 950 },
      ],
      notes: "Entrega de archivos nativos PNG, WEBM, WAV y HTML5 autónomo sin dependencias externas.",
      taxRate: 21,
    },
    gitSnapshots: [],
    calicoforge: defaultCalicoEpisode(),
  };
}

export function defaultGrade(): ImageGrade {
  return {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    brightness: 100,
    contrast: 104,
    saturation: 95,
    temperature: 0,
    scrim: 0.42,
    grain: 0.06,
  };
}

export function defaultGame3D(): Game3DSpec {
  return {
    title: "OPERACIÓN VÉRTICE · MOTOR 3D",
    mode: "plataformas",
    biome: "industrial",
    quality: "balanced",
    terrainType: "hills",
    worldSize: 96,
    heightScale: 4.5,
    waterEnabled: false,
    playerSpeed: 10.5,
    playerJump: 14.5,
    doubleJump: true,
    weapon: "plasma",
    enemyCount: 7,
    enemyShootRatio: 0.4,
    collectibleCount: 14,
    structureCount: 5,
    structureMaterial: "mixed",
    includeCustomObjects: true,
    musicPreset: "minimal",
    sfxEnabled: true,
    seed: 17,
    trackShape: "technical-gp",
    levelCount: 1,
    winCondition: "auto",
    gravityScale: 1,
    npcCount: 2,
    dialogueLines: [
      "SISTEMA: Recoge los núcleos de energía y alcanza la baliza de extracción.",
      "CENTINELA: Ten cuidado con las estructuras inestables y las torres defensivas.",
    ],
    lifecycle: defaultGameLifecycle("OPERACIÓN VÉRTICE · 3D", "#C8A464"),
  };
}

export function defaultScene3D(): Scene3DSettings {
  return {
    workspaceTab: "game3d",
    preset: "podium",
    format: "VIDEO_169",
    lightingMood: "warm-brass",
    cameraMotion: "orbit",
    durationSec: 6,
    accentColor: "#C8A464",
    backdropColor: "#0B0C10",
    exposure: 1.05,
    customObjects: [],
    gameSpec: defaultGame3D(),
  };
}

function makeSpriteFromAscii(rows: string[], map: Record<string, string>): string[] {
  const size = 16;
  const out = new Array<string>(size * size).fill("");
  for (let y = 0; y < size; y++) {
    const line = rows[y] || "";
    for (let x = 0; x < size; x++) {
      const ch = line[x] || ".";
      if (map[ch]) out[y * size + x] = map[ch];
    }
  }
  return out;
}

export function buildAsciiTiles(ascii: string[], cols: number, rows: number): number[] {
  const tiles = new Array<number>(cols * rows).fill(0);
  const charMap: Record<string, number> = {
    "1": 1,
    "#": 1,
    "2": 2,
    "-": 2,
    "*": 3,
    "^": 4,
    G: 5,
    E: 6,
    F: 7,
    J: 8,
    C: 9,
    B: 10, // Boss
    K: 11, // Key / Switch
    "~": 12, // Lava / Hazard liquid
  };
  for (let r = 0; r < rows; r++) {
    const line = ascii[r] || "";
    for (let c = 0; c < cols; c++) {
      const ch = line[c] || ".";
      tiles[r * cols + c] = charMap[ch] ?? 0;
    }
  }
  return tiles;
}

export function defaultPixel2D(): Pixel2DProjectData {
  // Long 96x14 Level 1 + 96x14 Level 2 with Key/Switch + Boss B
  const cols = 96;
  const rows = 14;
  const lvl1Rows = [
    "................................................................................................",
    ".........................................................*.......*..............................",
    ".......................................................2222....2222...........F.................",
    "....................*......*................F.............................................*...G.",
    "..................2222...2222..................................*..............111111.....111111.",
    "........*.............................2222.......*...........2222...............................",
    "......2222.....F.............*..................2222..................*......*..................",
    "............................2222....................................2222...2222.................",
    "............*........C..............*..........C..........*............................K........",
    "..........1111.....1111...........1111.......1111.......1111.........................1111.......",
    ".....*..........................*...................*.............*.............................",
    "....2222......E.........*......E.........J..*......E.....*.......E.......J......*..E............",
    ".........^.........^........^......^............^~~~~~~~^.............^~~~~~~~^.................",
    "111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111",
  ];

  const lvl2Rows = [
    "................................................................................................",
    "..............................................................................................G.",
    ".........................................................................................111111.",
    ".............*..............*...............*...............*.................*.................",
    "...........2222....F......2222............2222.....F......2222..............2222................",
    "....................................C.................................................F.........",
    ".....*............2222............1111...........2222............*........2222..................",
    "...2222........................................................2222.............................",
    "............*............*...............*............K.........................................",
    "..........1111.........1111............1111.........1111..............1111.......1111...........",
    "......E..........*..............E............*..............E......................B............",
    "....1111........2222..........1111..........2222..........1111....J.........*....111111.........",
    "~~~~~~~~~~^^~~~~~~~~~~~^^~~~~~~~~~~~~~^^~~~~~~~~~~~~^^~~~~~~~~~~^^~~~~~~~^^~~~~~~~~~~~^^~~~~~~~~",
    "111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111",
  ];

  const tiles1 = buildAsciiTiles(lvl1Rows, cols, rows);
  const tiles2 = buildAsciiTiles(lvl2Rows, cols, rows);

  const heroColorMap = {
    B: "#181B22",
    S: "#E4E4E7",
    A: "#C8A464",
    V: "#4C7CF3",
    R: "#D16D4A",
  };
  const heroFrame1 = makeSpriteFromAscii(
    [
      "................",
      ".....BBBBBB.....",
      "....BSSSSSSB....",
      "....BSVVVVSB....",
      "....BSSSSSSB....",
      ".....BBBBBB.....",
      "....BAAAAAAB....",
      "...BSSAAAASSB...",
      "...BSBAAAABSB...",
      ".....BAAAAB.....",
      ".....BB..BB.....",
      "....BSS..SSB....",
      "....BBB..BBB....",
      "................",
      "................",
      "................",
    ],
    heroColorMap
  );
  const heroFrame2 = makeSpriteFromAscii(
    [
      "................",
      ".....BBBBBB.....",
      "....BSSSSSSB....",
      "....BSVVVVSB....",
      "....BSSSSSSB....",
      ".....BBBBBB.....",
      "....BAAAAAAB....",
      "...BSSAAAASSB...",
      "....BBAAAABB....",
      ".....BAAAAB.....",
      "....BBB..BBB....",
      "...BSS....SSB...",
      "...BBB....BBB...",
      "................",
      "................",
      "................",
    ],
    heroColorMap
  );

  const emblemFrame = makeSpriteFromAscii(
    [
      "................",
      "......AAAA......",
      "....AASSSSAA....",
      "...ASSSSSSSSA...",
      "...ASSAAAASSA...",
      "..ASSAAVVAAASS..",
      "..ASSAVVVVASSA..",
      "..ASSAVVVVASSA..",
      "..ASSAAVVAAASS..",
      "...ASSAAAASSA...",
      "...ASSSSSSSSA...",
      "....AASSSSAA....",
      "......AAAA......",
      "................",
      "................",
      "................",
    ],
    heroColorMap
  );

  const enemyFrame1 = makeSpriteFromAscii(
    [
      "................",
      ".....BBBBBB.....",
      "....BSSSSSSB....",
      "...BSRRRRRRSB...",
      "...BSRBBBBRSB...",
      "...BSSSSSSSSB...",
      "....BBBBBBBB....",
      "...BRRBBBBBRB...",
      "...B.BRRRRB.B...",
      ".....BSSSSB.....",
      "....BB....BB....",
      "...BBB....BBB...",
      "................",
      "................",
      "................",
      "................",
    ],
    heroColorMap
  );
  const enemyFrame2 = makeSpriteFromAscii(
    [
      "................",
      ".....BBBBBB.....",
      "....BSSSSSSB....",
      "...BSRRRRRRSB...",
      "...BSRBBBBRSB...",
      "...BSSSSSSSSB...",
      "....BBBBBBBB....",
      "....BRBBBBBR....",
      "....B.RRRR.B....",
      ".....BSSSSB.....",
      ".....BB..BB.....",
      "....BBB..BBB....",
      "................",
      "................",
      "................",
      "................",
    ],
    heroColorMap
  );

  const levels: Pixel2DLevel[] = [
    {
      id: "lvl_1",
      name: "Nivel 01 · Sector Exterior (96 cols)",
      gridCols: cols,
      gridRows: rows,
      tiles: tiles1,
      decorTiles: new Array(cols * rows).fill(0),
      spawn: { col: 1, row: 11 },
      parallaxTheme: "obsidiana",
      bgColor: "#0B0C10",
      solidColor: "#232834",
      accentColor: "#C8A464",
      introText: "Cruza las plataformas elevadas y alcanza el acceso del sector.",
    },
    {
      id: "lvl_2",
      name: "Nivel 02 · Reactor & Jefe Final",
      gridCols: cols,
      gridRows: rows,
      tiles: tiles2,
      decorTiles: new Array(cols * rows).fill(0),
      spawn: { col: 1, row: 11 },
      parallaxTheme: "industrial",
      bgColor: "#110B0D",
      solidColor: "#2D2229",
      accentColor: "#D16D4A",
      introText: "Recoge la llave [K], derrota al Centinela Jefe [B] y escapa por el portal.",
    },
  ];

  return {
    title: "SECTOR 04 · CAMPAÑA 2D",
    mode: "platformer",
    gridCols: cols,
    gridRows: rows,
    tiles: tiles1,
    decorTiles: new Array(cols * rows).fill(0),
    spawn: { col: 1, row: 11 },
    levels,
    activeLevelIdx: 0,
    gravity: 1380,
    moveSpeed: 265,
    jumpForce: 540,
    doubleJump: true,
    dashEnabled: true,
    hasWeapon: true,
    musicEnabled: true,
    parallaxTheme: "obsidiana",
    bgColor: "#0B0C10",
    solidColor: "#232834",
    accentColor: "#C8A464",
    activeSpriteId: "spr_hero",
    spriteRoles: {
      playerId: "spr_hero",
      coinId: "spr_emblem",
      enemyId: "spr_enemy",
      bossId: "spr_enemy",
    },
    gameRules: [
      {
        id: "rule_shield_3",
        label: "3 Gemas → Escudo Táctico",
        trigger: "collect_gems",
        threshold: 3,
        action: "grant_shield",
        payload: "¡Escudo táctico activado tras 3 gemas!",
      },
    ],
    palette: [
      "#F4F4F5",
      "#94A3B8",
      "#4C7CF3",
      "#C8A464",
      "#D16D4A",
      "#232834",
      "#181B22",
      "#0B0C10",
    ],
    sprites: [
      {
        id: "spr_hero",
        name: "Agente 01",
        size: 16,
        fps: 8,
        frames: [
          { id: "f1", pixels: heroFrame1 },
          { id: "f2", pixels: heroFrame2 },
        ],
      },
      {
        id: "spr_emblem",
        name: "Emblema Latón",
        size: 16,
        fps: 4,
        frames: [{ id: "f_e1", pixels: emblemFrame }],
      },
      {
        id: "spr_enemy",
        name: "Centinela Hostil",
        size: 16,
        fps: 6,
        frames: [
          { id: "f_en1", pixels: enemyFrame1 },
          { id: "f_en2", pixels: enemyFrame2 },
        ],
      },
    ],
    lifecycle: defaultGameLifecycle("SECTOR 04 · CAMPAÑA 2D", "#C8A464"),
  };
}

export function normalizeProject(raw: PubliForgeProject): PubliForgeProject {
  const baseP2 = defaultPixel2D();
  const baseS3D = defaultScene3D();
  const baseForges = defaultForgeSuite();
  const rawP2 = raw.pixel2d;
  const cols = rawP2?.gridCols && rawP2.gridCols >= 24 ? rawP2.gridCols : baseP2.gridCols;
  const rows = rawP2?.gridRows && rawP2.gridRows >= 10 ? rawP2.gridRows : baseP2.gridRows;
  const validTiles =
    rawP2 && Array.isArray(rawP2.tiles) && rawP2.tiles.length === cols * rows
      ? rawP2.tiles
      : baseP2.tiles;
  const resolvedCols = rawP2?.tiles?.length === cols * rows ? cols : baseP2.gridCols;
  const resolvedRows = rawP2?.tiles?.length === cols * rows ? rows : baseP2.gridRows;

  const normalizedLevels: Pixel2DLevel[] =
    rawP2?.levels && Array.isArray(rawP2.levels) && rawP2.levels.length > 0
      ? rawP2.levels.map((lv, idx) => ({
          id: lv.id || `lvl_${idx + 1}`,
          name: lv.name || `Nivel ${idx + 1}`,
          gridCols: lv.gridCols || resolvedCols,
          gridRows: lv.gridRows || resolvedRows,
          tiles:
            Array.isArray(lv.tiles) &&
            lv.tiles.length === (lv.gridCols || resolvedCols) * (lv.gridRows || resolvedRows)
              ? lv.tiles
              : validTiles,
          spawn: lv.spawn || rawP2.spawn || baseP2.spawn,
          parallaxTheme: lv.parallaxTheme || rawP2.parallaxTheme || "obsidiana",
          bgColor: lv.bgColor || rawP2.bgColor || baseP2.bgColor,
          solidColor: lv.solidColor || rawP2.solidColor || baseP2.solidColor,
          accentColor: lv.accentColor || rawP2.accentColor || baseP2.accentColor,
          rpgDialogues: lv.rpgDialogues || rawP2.rpgDialogues,
          introText: lv.introText,
        }))
      : [
          {
            id: "lvl_1",
            name: "Nivel 01 · Principal",
            gridCols: resolvedCols,
            gridRows: resolvedRows,
            tiles: validTiles,
            spawn: rawP2?.spawn || baseP2.spawn,
            parallaxTheme: rawP2?.parallaxTheme || "obsidiana",
            bgColor: rawP2?.bgColor || baseP2.bgColor,
            solidColor: rawP2?.solidColor || baseP2.solidColor,
            accentColor: rawP2?.accentColor || baseP2.accentColor,
            rpgDialogues: rawP2?.rpgDialogues,
          },
          ...(baseP2.levels ? [baseP2.levels[1]] : []),
        ];

  const baseG3D = defaultGame3D();

  return {
    ...raw,
    video: {
      ...raw.video,
      voiceOffsetSec: raw.video?.voiceOffsetSec ?? 0,
      voiceMuted: raw.video?.voiceMuted ?? false,
      musicVolume: raw.video?.musicVolume ?? 0.42,
      musicOffsetSec: raw.video?.musicOffsetSec ?? 0,
      musicMuted: raw.video?.musicMuted ?? false,
    },
    scene3d: raw.scene3d
      ? {
          ...baseS3D,
          ...raw.scene3d,
          gameSpec: {
            ...baseG3D,
            ...(raw.scene3d.gameSpec ?? {}),
            lifecycle:
              raw.scene3d.gameSpec?.lifecycle ??
              defaultGameLifecycle(
                raw.scene3d.gameSpec?.title || baseG3D.title,
                raw.scene3d.accentColor || "#C8A464"
              ),
          },
        }
      : baseS3D,
    pixel2d: rawP2
      ? {
          ...baseP2,
          ...rawP2,
          gridCols: resolvedCols,
          gridRows: resolvedRows,
          levels: normalizedLevels,
          activeLevelIdx: Math.min(
            rawP2.activeLevelIdx ?? 0,
            normalizedLevels.length - 1
          ),
          doubleJump: rawP2.doubleJump ?? true,
          dashEnabled: rawP2.dashEnabled ?? true,
          hasWeapon: rawP2.hasWeapon ?? true,
          musicEnabled: rawP2.musicEnabled ?? true,
          parallaxTheme: rawP2.parallaxTheme ?? "obsidiana",
          sprites:
            Array.isArray(rawP2.sprites) && rawP2.sprites.length > 0
              ? rawP2.sprites.length < 3
                ? [...rawP2.sprites, baseP2.sprites[2]]
                : rawP2.sprites
              : baseP2.sprites,
          tiles: validTiles,
          lifecycle:
            rawP2.lifecycle ??
            defaultGameLifecycle(rawP2.title || baseP2.title, rawP2.accentColor || "#C8A464"),
        }
      : baseP2,
    uiTheme: raw.uiTheme ?? "forja-pro",
    forjasParty: {
      ...defaultForjasParty(),
      ...(raw.forjasParty ?? {}),
      facePreset: raw.forjasParty?.facePreset ?? "cute",
      facialHair: raw.forjasParty?.facialHair ?? "none",
      unlockedItems: Array.isArray(raw.forjasParty?.unlockedItems)
        ? Array.from(new Set([...STARTER_UNLOCKED_ITEMS, ...raw.forjasParty.unlockedItems]))
        : [...STARTER_UNLOCKED_ITEMS],
      completedPortalIds: Array.isArray(raw.forjasParty?.completedPortalIds)
        ? raw.forjasParty.completedPortalIds
        : [],
      bestScores:
        raw.forjasParty?.bestScores && typeof raw.forjasParty.bestScores === "object"
          ? raw.forjasParty.bestScores
          : {},
    },
    forges: {
      narraforge: { ...baseForges.narraforge, ...(raw.forges?.narraforge ?? {}) },
      music: {
        ...baseForges.music,
        ...(raw.forges?.music ?? {}),
        activePatternId: raw.forges?.music?.activePatternId || baseForges.music.activePatternId,
        arrangement:
          raw.forges?.music?.arrangement && raw.forges.music.arrangement.length > 0
            ? raw.forges.music.arrangement
            : baseForges.music.arrangement,
        patterns:
          raw.forges?.music?.patterns && Object.keys(raw.forges.music.patterns).length > 0
            ? raw.forges.music.patterns
            : {
                ...baseForges.music.patterns,
                A:
                  raw.forges?.music?.tracks?.map((t) => [...t.pattern]) ??
                  baseForges.music.patterns?.A ??
                  [],
              },
      },
      mundo: { ...baseForges.mundo, ...(raw.forges?.mundo ?? {}) },
      tiempo: { ...baseForges.tiempo, ...(raw.forges?.tiempo ?? {}) },
      motor: { ...baseForges.motor, ...(raw.forges?.motor ?? {}) },
      oficio: { ...baseForges.oficio, ...(raw.forges?.oficio ?? {}) },
      gitSnapshots: raw.forges?.gitSnapshots ?? [],
      calicoforge: {
        ...defaultCalicoEpisode(),
        ...(raw.forges?.calicoforge ?? {}),
        characters:
          raw.forges?.calicoforge?.characters && raw.forges.calicoforge.characters.length > 0
            ? raw.forges.calicoforge.characters
            : defaultCalicoEpisode().characters,
        skits:
          raw.forges?.calicoforge?.skits && raw.forges.calicoforge.skits.length > 0
            ? raw.forges.calicoforge.skits
            : defaultCalicoEpisode().skits,
      },
    },
  };
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export const PRESET_PROJECTS: {
  id: string;
  label: string;
  subtitle: string;
  project: PubliForgeProject;
}[] = [
  {
    id: "kronos",
    label: "KRONOS 04 — Relojería Mecánica",
    subtitle: "Carrusel 4:5, campaña vídeo y narrativa oscura de alta gama",
    project: {
      app: "publiforge",
      version: 2,
      updatedAt: new Date().toISOString(),
      brief: {
        name: "Lanzamiento Calibre K-04",
        brand: "KRONOS GENÈVE",
        handle: "kronos.studio",
        product: "Cronógrafo automático en titanio grado 5 con reserva de 72 horas",
        audience: "Coleccionistas, arquitectos y profesionales del diseño industrial",
        valueProp: "Ingeniería mecánica de precisión ensamblada a mano sin ornamentos superfluos",
        tone: "Sobrio, técnico y arquitectónico",
        cta: "Reservar edición numerada",
        networks: ["IG", "LINKEDIN", "YOUTUBE", "X"],
      },
      graphic: {
        format: "IG_45",
        palette: "obsidiana",
        fontStyle: "editorial",
        logo: {
          position: "top-right",
          scale: 1,
          opacity: 0.9,
        },
        slides: [
          {
            id: "s1",
            role: "Portada",
            layout: "portada",
            kicker: "EDICIÓN NUMERADA · CALIBRE K-04",
            headline: "Precisión mecánica sin concesiones.",
            body: "Titanio grado 5 cepillado a mano, cristal de zafiro antirreflejo y 72 horas de autonomía real.",
            cta: "Explorar calibre",
            subtitle: "Presentamos el nuevo Calibre K-04 en titanio grado cinco.",
            headlineScale: 1,
            lineHeight: 1.08,
            align: "left",
            grade: defaultGrade(),
            durationSec: 3.5,
            motion: "zoom-in",
            transition: "fade",
          },
          {
            id: "s2",
            role: "Arquitectura",
            layout: "editorial-split",
            kicker: "01 · INGENIERÍA DE CAJA",
            headline: "39 milímetros de equilibrio estructural.",
            body: "Perfil ultrafino de 9.2 mm diseñado para desaparecer bajo el puño sin perder rigidez torsional.",
            cta: "",
            subtitle: "Treinta y nueve milímetros de equilibrio estructural y perfil ultrafino.",
            headlineScale: 0.95,
            lineHeight: 1.12,
            align: "left",
            grade: defaultGrade(),
            durationSec: 3.5,
            motion: "pan-right",
            transition: "fade",
          },
          {
            id: "s3",
            role: "Ficha Técnica",
            layout: "ficha-producto",
            kicker: "ESPECIFICACIONES VERIFICADAS",
            headline: "28.800 alternancias por hora. Cero desviación innecesaria.",
            body: "Espiral libre de silicio, rotor periférico en tungsteno y estanqueidad certificada a 100 metros.",
            cta: "Ver ficha técnica",
            subtitle: "Espiral de silicio y estanqueidad certificada a cien metros.",
            headlineScale: 0.92,
            lineHeight: 1.14,
            align: "left",
            grade: defaultGrade(),
            durationSec: 3.5,
            motion: "zoom-out",
            transition: "fade",
          },
          {
            id: "s4",
            role: "Cierre CTA",
            layout: "cartel",
            kicker: "PRIMERA SERIE · 250 UNIDADES",
            headline: "Disponible bajo asignación privada.",
            body: "Entregas programadas a partir de noviembre con certificado individual de marcha.",
            cta: "Reservar edición numerada",
            subtitle: "Primera serie de doscientas cincuenta unidades. Reserva ya disponible.",
            headlineScale: 1.02,
            lineHeight: 1.1,
            align: "center",
            grade: defaultGrade(),
            durationSec: 3.5,
            motion: "editorial-rise",
            transition: "cut",
          },
        ],
      },
      video: {
        format: "REEL_916",
        fps: 30,
        burnSubtitles: true,
        subtitleStyle: "bar",
        audioVolume: 0.85,
        bgVideoMuted: true,
        voiceName: "Charon",
        voiceStyle: "Voz grave, pausada y editorial para marca de relojería de lujo",
      },
      webtoon: {
        title: "NOCTURNO 04 — El Taller Silencioso",
        width: 720,
        gutterPx: 28,
        backdropColor: "#090A0D",
        filter: "noir-cold",
        panels: [
          {
            id: "wp1",
            title: "Plano General · Taller",
            heightRatio: 1.15,
            frameStyle: "editorial-frame",
            grade: defaultGrade(),
            bubbles: [
              {
                id: "wb1",
                type: "narration",
                text: "Ginebra, 02:14. Cuando la ciudad duerme, el calibre K-04 completa su última prueba térmica.",
                x: 0.5,
                y: 0.16,
                widthRatio: 0.78,
                tail: "none",
                theme: "dark",
                fontSize: 22,
              },
            ],
          },
          {
            id: "wp2",
            title: "Detalle · Ensamblaje",
            heightRatio: 0.95,
            frameStyle: "cinema-219",
            grade: defaultGrade(),
            bubbles: [
              {
                id: "wb2",
                type: "dialogue",
                speaker: "Maestro relojero",
                text: "Dos décimas de tolerancia. Ni una más.",
                x: 0.34,
                y: 0.72,
                widthRatio: 0.52,
                tail: "top-left",
                theme: "light",
                fontSize: 23,
              },
            ],
          },
          {
            id: "wp3",
            title: "Pausa · Mecanismo",
            heightRatio: 0.42,
            frameStyle: "spacer",
            grade: defaultGrade(),
            bubbles: [
              {
                id: "wb3",
                type: "sfx",
                text: "TIC · TAC · 4 HZ",
                x: 0.5,
                y: 0.5,
                widthRatio: 0.7,
                tail: "none",
                theme: "dark",
                fontSize: 30,
              },
            ],
          },
          {
            id: "wp4",
            title: "Cierre · Producto",
            heightRatio: 1.2,
            frameStyle: "double-border",
            grade: defaultGrade(),
            bubbles: [
              {
                id: "wb4",
                type: "narration",
                text: "250 piezas numeradas. Ingeniería diseñada para sobrevivir a su dueño.",
                x: 0.5,
                y: 0.82,
                widthRatio: 0.76,
                tail: "none",
                theme: "light",
                fontSize: 22,
              },
            ],
          },
        ],
      },
      networkCopies: [
        {
          network: "IG",
          hook: "39 mm de titanio grado 5. Cero concesiones.",
          body: "El nuevo Calibre K-04 elimina todo lo que no mejora la lectura o la marcha. Reserva de 72 horas y espiral de silicio ensamblada en serie numerada de 250 piezas.",
          cta: "Solicita asignación privada en el enlace de perfil.",
          hashtags: "#RelojeriaMecanica #DisenoIndustrial #KronosK04",
        },
        {
          network: "LINKEDIN",
          hook: "Por qué reducir piezas aumenta la fiabilidad de un cronógrafo.",
          body: "Durante 18 meses rediseñamos el tren de rodaje del K-04 para alcanzar 72 horas de autonomía en una caja de apenas 9.2 mm de perfil. Menos fricción, mayor estabilidad térmica.",
          cta: "Consulta la ficha técnica completa y disponibilidad.",
          hashtags: "#Ingenieria #Producto #Diseno",
        },
      ],
    },
  },
  {
    id: "atelier",
    label: "ATELIER VÉRTICE — Mobiliario Editorial",
    subtitle: "Estética clara papel/tinta para arquitectura y producto",
    project: {
      app: "publiforge",
      version: 2,
      updatedAt: new Date().toISOString(),
      brief: {
        name: "Colección Monolito 2026",
        brand: "ATELIER VÉRTICE",
        handle: "ateliervertice",
        product: "Mesas y luminarias en travertino romano y aluminio anodizado",
        audience: "Estudios de arquitectura e interiorismo residencial",
        valueProp: "Piezas modulares fabricadas bajo pedido con trazabilidad europea",
        tone: "Editorial, sereno y arquitectónico",
        cta: "Descargar catálogo técnico",
        networks: ["IG", "LINKEDIN", "WEB"],
      },
      graphic: {
        format: "FEED_11",
        palette: "papel",
        fontStyle: "editorial",
        logo: { position: "bottom-right", scale: 1, opacity: 0.85 },
        slides: [
          {
            id: "a1",
            role: "Portada",
            layout: "editorial-split",
            kicker: "COLECCIÓN MONOLITO · 2026",
            headline: "Materia honesta. Proporción exacta.",
            body: "Travertino sin selladores sintéticos y perfiles de aluminio extrusionado.",
            cta: "Ver colección",
            subtitle: "Colección Monolito 2026 de Atelier Vértice.",
            headlineScale: 1,
            lineHeight: 1.1,
            align: "left",
            grade: defaultGrade(),
            durationSec: 4,
            motion: "zoom-in",
            transition: "fade",
          },
          {
            id: "a2",
            role: "Manifiesto",
            layout: "cita",
            kicker: "PRINCIPIO DE DISEÑO",
            headline: "El espacio respira cuando el objeto no compite con la arquitectura.",
            body: "Fabricación bajo demanda en Valencia · Plazo de entrega 4 semanas.",
            cta: "Descargar catálogo técnico",
            subtitle: "El espacio respira cuando el objeto respeta la arquitectura.",
            headlineScale: 0.94,
            lineHeight: 1.18,
            align: "center",
            grade: defaultGrade(),
            durationSec: 4,
            motion: "editorial-rise",
            transition: "fade",
          },
        ],
      },
      video: {
        format: "VIDEO_169",
        fps: 30,
        burnSubtitles: true,
        subtitleStyle: "minimal",
        audioVolume: 0.8,
        bgVideoMuted: true,
        voiceName: "Kore",
        voiceStyle: "Voz serena, arquitectónica y cercana",
      },
      webtoon: {
        title: "Cuaderno de Obra · Episodio 1",
        width: 720,
        gutterPx: 24,
        backdropColor: "#F4F1EA",
        filter: "none",
        panels: [
          {
            id: "aw1",
            title: "Cantera y Boceto",
            heightRatio: 1.0,
            frameStyle: "editorial-frame",
            grade: defaultGrade(),
            bubbles: [
              {
                id: "awb1",
                type: "narration",
                text: "Todo empieza eligiendo el bloque antes de trazar la primera línea.",
                x: 0.5,
                y: 0.2,
                widthRatio: 0.72,
                tail: "none",
                theme: "dark",
                fontSize: 22,
              },
            ],
          },
        ],
      },
      networkCopies: [],
    },
  },
  {
    id: "lumiere",
    label: "LUMIÈRE STUDIO — Moda, Skincare & Reels",
    subtitle: "Lookbook editorial claro, guión de Reel 9:16 y estética revista",
    project: {
      app: "publiforge",
      version: 2,
      uiTheme: "editorial-claro",
      updatedAt: new Date().toISOString(),
      brief: {
        name: "Colección Bruma Floral 2026",
        brand: "LUMIÈRE PARIS",
        handle: "lumiere.atelier",
        product: "Sérum iluminador botánico y cápsula de seda reciclada",
        audience: "Creadoras de contenido, amantes de la moda y estética editorial",
        valueProp: "Rutina minimalista de 3 pasos con acabados luminosos y diseño sostenible",
        tone: "Cálido, sofisticado y luminoso",
        cta: "Explorar lookbook",
        networks: ["IG", "TIKTOK", "YOUTUBE"],
      },
      graphic: {
        format: "IG_45",
        palette: "revista-moda",
        fontStyle: "editorial",
        logo: { position: "top-right", scale: 1, opacity: 0.9 },
        slides: [
          {
            id: "lum1",
            role: "Portada Lookbook",
            layout: "magazine-cover",
            kicker: "EDICIÓN PRIMAVERA · 2026",
            headline: "Luz natural. Ritmo propio.",
            body: "Texturas ligeras, paletas cálidas y piezas diseñadas para acompañarte todo el día.",
            cta: "Ver colección",
            subtitle: "Descubre la nueva colección Bruma Floral.",
            headlineScale: 1,
            lineHeight: 1.08,
            align: "left",
            grade: defaultGrade(),
            durationSec: 3.5,
            motion: "zoom-in",
            transition: "fade",
          },
          {
            id: "lum2",
            role: "Rutina",
            layout: "editorial-split",
            kicker: "PASO 01 · RITUAL DIARIO",
            headline: "Menos pasos, más luminosidad real.",
            body: "Fórmulas limpias pensadas para brillar en cámara y en persona sin filtros.",
            cta: "Explorar lookbook",
            subtitle: "Tres gestos sencillos para empezar el día.",
            headlineScale: 0.95,
            lineHeight: 1.15,
            align: "left",
            grade: defaultGrade(),
            durationSec: 4,
            motion: "editorial-rise",
            transition: "fade",
          },
        ],
      },
      video: {
        format: "REEL_916",
        fps: 30,
        burnSubtitles: true,
        subtitleStyle: "centered",
        audioVolume: 0.85,
        bgVideoMuted: true,
        voiceName: "Kore",
        voiceStyle: "Voz cercana, dulce y con ritmo de reel editorial",
      },
      forjasParty: {
        ...defaultForjasParty(),
        playerName: "SOFÍA LUMIÈRE",
        armorColor: "#F9A8D4",
        accentColor: "#FDE68A",
        visorColor: "#F43F5E",
        avatarStyle: "glam",
        headStyle: "face",
        skinColor: "#F6D0B1",
        hairStyle: "long-waves",
        hairColor: "#6D3B2E",
        accessory: "tiara",
        petKind: "bunny",
        lobbyTheme: "garden-atelier",
        unlockedItems: [...STARTER_UNLOCKED_ITEMS, "style:glam", "hair:long-waves", "acc:tiara", "pet:bunny"],
      },
      webtoon: {
        title: "Diario de Atelier · Cap. 01",
        width: 720,
        gutterPx: 24,
        backdropColor: "#F9F5F2",
        filter: "none",
        panels: [
          {
            id: "lump1",
            title: "Luz de Mañana",
            heightRatio: 1.05,
            frameStyle: "editorial-frame",
            grade: defaultGrade(),
            bubbles: [
              {
                id: "lumb1",
                type: "dialogue",
                speaker: "Sofía",
                text: "Hoy abrimos el estudio con café helado y los bocetos de la nueva temporada.",
                x: 0.5,
                y: 0.25,
                widthRatio: 0.76,
                tail: "bottom-left",
                theme: "light",
                fontSize: 22,
              },
            ],
          },
        ],
      },
      networkCopies: [
        {
          network: "IG",
          hook: "3 detalles que cambian por completo tu look de mañana.",
          body: "Paleta cálida, luz suave y tejidos que se mueven contigo. Guarda este carrusel para tu próxima sesión.",
          cta: "Comenta tu tono favorito.",
          hashtags: "#Lookbook #Estetica #Moda2026",
        },
      ],
    },
  },
  {
    id: "seul-romance",
    label: "CAFÉ DE CEREZOS — Webtoon Romance & Cozy Party",
    subtitle: "Tema Pastel Cozy, webtoon romántico y Plaza 3D con mascotas",
    project: {
      app: "publiforge",
      version: 2,
      uiTheme: "pastel-cozy",
      updatedAt: new Date().toISOString(),
      brief: {
        name: "Café de Cerezos · Temporada 1",
        brand: "ESTUDIO CEREZO",
        handle: "estudio.cerezo",
        product: "Webtoon slice-of-life y fiesta social 3D entre amigas",
        audience: "Lectoras de webtoon romántico, ilustradoras y jugadoras de party games",
        valueProp: "Historias cercanas y minijuegos 3D en un entorno pastel acogedor",
        tone: "Dulce, divertido y expresivo",
        cta: "Leer episodio y jugar",
        networks: ["IG", "TIKTOK"],
      },
      graphic: {
        format: "IG_45",
        palette: "revista-moda",
        fontStyle: "humanist",
        logo: { position: "bottom-right", scale: 1, opacity: 0.85 },
        slides: [
          {
            id: "sr1",
            role: "Portada",
            layout: "portada",
            kicker: "WEBTOON ORIGINAL · CAPÍTULO 01",
            headline: "Dos cafés, una libreta olvidada y un secreto.",
            body: "Cuando Clara encontró los bocetos en la mesa del rincón, no imaginó quién los dibujaba.",
            cta: "Leer capítulo",
            subtitle: "Capítulo 1 de Café de Cerezos ya disponible.",
            headlineScale: 1,
            lineHeight: 1.12,
            align: "left",
            grade: defaultGrade(),
            durationSec: 4,
            motion: "zoom-in",
            transition: "fade",
          },
        ],
      },
      video: {
        format: "REEL_916",
        fps: 30,
        burnSubtitles: true,
        subtitleStyle: "centered",
        audioVolume: 0.85,
        bgVideoMuted: true,
        voiceName: "Kore",
        voiceStyle: "Voz expresiva, cálida y juvenil",
      },
      forjasParty: {
        ...defaultForjasParty(),
        playerName: "CLARA CEREZO",
        armorColor: "#C084FC",
        accentColor: "#F9A8D4",
        visorColor: "#F472B6",
        avatarStyle: "casual",
        headStyle: "face",
        skinColor: "#F5C6A5",
        hairStyle: "twin-buns",
        hairColor: "#F472B6",
        accessory: "cat-ears",
        petKind: "cat",
        lobbyTheme: "pastel-plaza",
        unlockedItems: [...STARTER_UNLOCKED_ITEMS, "hair:twin-buns", "acc:cat-ears"],
      },
      webtoon: {
        title: "Café de Cerezos · Episodio 01",
        width: 720,
        gutterPx: 22,
        backdropColor: "#FDF2F8",
        filter: "none",
        panels: [
          {
            id: "srp1",
            title: "Mesa junto a la ventana",
            heightRatio: 1.15,
            frameStyle: "editorial-frame",
            comicMood: "interior",
            grade: defaultGrade(),
            bubbles: [
              {
                id: "srb1",
                type: "dialogue",
                speaker: "Clara",
                text: "Perdona... ¿esta libreta con dibujos de gatos es tuya?",
                x: 0.5,
                y: 0.22,
                widthRatio: 0.78,
                tail: "bottom-left",
                theme: "light",
                fontSize: 22,
              },
              {
                id: "srb2",
                type: "whisper",
                speaker: "Nora",
                text: "¡Ay, qué vergüenza! Pensé que la había perdido en el metro.",
                x: 0.54,
                y: 0.72,
                widthRatio: 0.74,
                tail: "bottom-right",
                theme: "translucent",
                fontSize: 20,
              },
            ],
          },
        ],
      },
      networkCopies: [],
    },
  },
];

export function defaultCalicoEpisode(): CalicoEpisode {
  return {
    title: "Cálico Electrónico · Episodio Piloto Flash",
    episodeNumber: 1,
    fps: 24,
    width: 1280,
    height: 720,
    styleTag: "Flash 2D Vector 2000s",
    characters: [
      {
        id: "cc1",
        name: "Cálico Electrónico",
        archetype: "calico" as const,
        primaryColor: "#FACC15",
        secondaryColor: "#DC2626",
        expression: "neutral" as const,
        prop: "cape" as const,
      },
      {
        id: "cc2",
        name: "Muzaman",
        archetype: "chibi-hero" as const,
        primaryColor: "#38BDF8",
        secondaryColor: "#1E3A8A",
        expression: "shocked" as const,
        prop: "helmet" as const,
      },
      {
        id: "cc3",
        name: "Don Hilario",
        archetype: "weird-neighbor" as const,
        primaryColor: "#FB923C",
        secondaryColor: "#78350F",
        expression: "angry" as const,
        prop: "glasses" as const,
      },
    ],
    skits: [
      {
        id: "cs1",
        title: "Skit 01 · El Bar del Servidor Caído",
        durationSec: 12,
        bgSetting: "bar" as const,
        dialogueSpeaker: "Cálico Electrónico",
        dialogueText: "¿Pero qué dices hombre? ¡Si el servidor tiene menos chispa que un cartón mojado!",
        secondarySpeaker: "Don Hilario",
        secondaryDialogue: "¡Eso en mis tiempos se arreglaba dándole un golpe seco a la disquetera!",
        soundEffect: "boing" as const,
        mouthShape: "auto" as const,
        fxText: "¡BOING!",
        cameraZoom: 1,
        charactersInScene: ["cc1", "cc3"],
      },
      {
        id: "cs2",
        title: "Skit 02 · Azotea y Capa Eléctrica",
        durationSec: 14,
        bgSetting: "azotea" as const,
        dialogueSpeaker: "Muzaman",
        dialogueText: "Cálico, he calculado el render de dos horas y me ha salido humo del ratón.",
        secondarySpeaker: "Cálico Electrónico",
        secondaryDialogue: "¡Pues ponle hielo al módem y dale a exportar que nos cierran el chiringuito!",
        soundEffect: "boom" as const,
        mouthShape: "auto" as const,
        fxText: "¡ZASCA!",
        cameraZoom: 1.08,
        charactersInScene: ["cc2", "cc1"],
      },
    ],
  };
}

export function createBlankProject(): PubliForgeProject {
  return {
    app: "publiforge",
    version: 2,
    updatedAt: new Date().toISOString(),
    brief: {
      name: "Nueva Campaña",
      brand: "MI MARCA",
      handle: "mimarca",
      product: "",
      audience: "",
      valueProp: "",
      tone: "Sobrio y directo",
      cta: "Más información",
      networks: ["IG", "TIKTOK", "LINKEDIN"],
    },
    graphic: {
      format: "IG_45",
      palette: "grafito",
      fontStyle: "geometric",
      logo: { position: "top-right", scale: 1, opacity: 0.9 },
      slides: [
        {
          id: uid("slide"),
          role: "Portada",
          layout: "portada",
          kicker: "LANZAMIENTO",
          headline: "Titular principal de campaña.",
          body: "Propuesta de valor clara y concisa para tu audiencia.",
          cta: "Descubrir más",
          subtitle: "Titular principal de campaña.",
          headlineScale: 1,
          lineHeight: 1.1,
          align: "left",
          grade: defaultGrade(),
          durationSec: 3.5,
          motion: "zoom-in",
          transition: "fade",
        },
      ],
    },
    video: {
      format: "REEL_916",
      fps: 30,
      burnSubtitles: true,
      subtitleStyle: "bar",
      audioVolume: 0.85,
      bgVideoMuted: true,
      voiceName: "Charon",
      voiceStyle: "Locución publicitaria sobria y profesional",
    },
    scene3d: defaultScene3D(),
    pixel2d: defaultPixel2D(),
    forjasParty: defaultForjasParty(),
    webtoon: {
      title: "Nuevo Episodio",
      width: 720,
      gutterPx: 24,
      backdropColor: "#090A0D",
      filter: "none",
      panels: [
        {
          id: uid("panel"),
          title: "Viñeta 01",
          heightRatio: 1.1,
          frameStyle: "editorial-frame",
          grade: defaultGrade(),
          bubbles: [
            {
              id: uid("bubble"),
              type: "narration",
              text: "Texto inicial de narración.",
              x: 0.5,
              y: 0.18,
              widthRatio: 0.72,
              tail: "none",
              theme: "dark",
              fontSize: 22,
            },
          ],
        },
      ],
    },
    networkCopies: [],
    forges: defaultForgeSuite(),
  };
}

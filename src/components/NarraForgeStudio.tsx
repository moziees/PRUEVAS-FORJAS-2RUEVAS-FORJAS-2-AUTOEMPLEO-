import { useMemo, useState } from "react";
import {
  BookOpen,
  Copy,
  Download,
  Film,
  FileText,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  Tv,
  Users,
} from "lucide-react";
import type {
  AiStudioSettings,
  CalicoCharacter,
  CalicoSkit,
  NarraCharacter,
  NarraForgeProject,
  NarraSceneNode,
  PubliForgeProject,
  SlideItem,
  StudioMode,
} from "../types/studio";
import { NARRA_ASSET_LIBRARY } from "../data/forgeLibraries";
import { defaultForgeSuite, defaultGame3D, defaultPixel2D, defaultScene3D, uid } from "../data/presets";
import { AI_PROVIDER_META, runForgeAi } from "../engine/aiRouter";
import {
  downloadBlob,
  exportNarraForgeInteractiveBookHtml,
  slugifyName,
} from "../engine/exporters";

interface NarraForgeStudioProps {
  project: PubliForgeProject;
  aiSettings: AiStudioSettings;
  onOpenAiModal: () => void;
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  onNavigateStudio: (mode: StudioMode) => void;
}

const LITERARY_TEMPLATES: {
  id: string;
  label: string;
  genre: string;
  literaryStyle: string;
  targetMinutes: number;
  build: () => {
    title: string;
    premise: string;
    synopsis: string;
    characters: NarraCharacter[];
    scenes: NarraSceneNode[];
  };
}[] = [
  {
    id: "ensayo-largo",
    label: "Obra Filosófica / Narración Larga (Base 15 Cap. → 150)",
    genre: "Ficción Filosófica / Audiolibro Largo",
    literaryStyle: "Prosa poética y reflexiva en capítulos continuos",
    targetMinutes: 80,
    build: () => ({
      title: "Senda del Viento y la Ceniza",
      premise:
        "Cinco voces errantes recorren una tierra devastada reconstruyendo la memoria humana capítulo a capítulo.",
      synopsis:
        "Obra narrativa extensa pensada para locución continua de larga duración (hasta 150 capítulos / ~1h 20m – 2h).",
      characters: [
        { id: uid("ch"), name: "El Escriba", role: "Narrador", archetype: "Cronista", motivation: "Preservar cada palabra antes del olvido." },
        { id: uid("ch"), name: "La Rompedora", role: "Contrapunto", archetype: "Guerrera Lúcida", motivation: "Demoler dogmas antiguos." },
        { id: uid("ch"), name: "El Monje", role: "Guía", archetype: "Asceta", motivation: "Escuchar el silencio entre tormentas." },
        { id: uid("ch"), name: "El Niño", role: "Esperanza", archetype: "Observador", motivation: "Preguntar lo que los adultos callan." },
        { id: uid("ch"), name: "El Nómada", role: "Viajero", archetype: "Errante", motivation: "Cruzar el horizonte de sal." },
      ],
      scenes: Array.from({ length: 12 }, (_, i) => ({
        id: uid("sc"),
        act: i < 4 ? 1 : i < 8 ? 2 : 3,
        chapter: i + 1,
        title: `Capítulo ${i + 1}: ${
          [
            "Polvo sobre el umbral",
            "El cuaderno sin márgenes",
            "Voces bajo la tormenta",
            "La ciudad de bronce frío",
            "Diálogo del fuego lento",
            "Puente de ceniza blanca",
            "Lo que calla el relojero",
            "Desierto de espejos rotos",
            "Vigilia en la torre sur",
            "El peso de un nombre",
            "Regreso al valle silencioso",
            "Última página del viento",
          ][i]
        }`,
        location: i % 2 === 0 ? "Camino de Ceniza" : "Ruinas del Observatorio",
        summary: `Secuencia literaria ${i + 1} de transición y diálogo filosófico.`,
        script: `El viento arrastraba granos finos sobre las losas grises mientras el grupo avanzaba en silencio. Cada paso dejaba una huella breve que la brisa borraba al instante, recordándoles que solo la palabra dicha en voz alta permanece.`,
        dialogueSpeaker: ["EL ESCRIBA", "LA ROMPEDORA", "EL MONJE", "EL NIÑO", "EL NÓMADA"][i % 5],
        dialogueLine: [
          "No escribimos para detener el tiempo, sino para recordar quiénes fuimos mientras pasaba.",
          "Si el muro cae hoy, mañana tendremos al fin horizonte.",
          "Quien escucha la ceniza aprende que toda llama fue promesa.",
          "¿Y quién leerá nuestras huellas cuando llegue el invierno?",
          "Caminemos hasta que la historia pese más que la fatiga.",
        ][i % 5],
      })),
    }),
  },
  {
    id: "novela-12",
    label: "Novela Dramática (Estructura 12 Capítulos / 3 Actos)",
    genre: "Novela Negra / Cyberpunk",
    literaryStyle: "Narrador en tercera persona con ritmo cinematográfico",
    targetMinutes: 45,
    build: () => ({
      title: "Protocolo de Lluvia Nocturna",
      premise: "Un investigador recupera un archivo corrupto que incrimina a su propia agencia.",
      synopsis: "Novela estructurada en 3 actos y 12 capítulos listos para expandir, locutar o adaptar a cómic.",
      characters: [
        { id: uid("ch"), name: "Inspector Vega", role: "Protagonista", archetype: "Detective", motivation: "Descifrar la cinta encriptada." },
        { id: uid("ch"), name: "Sara Lin", role: "Aliada", archetype: "Ingeniera de Audio", motivation: "Limpiar la grabación original." },
      ],
      scenes: Array.from({ length: 8 }, (_, i) => ({
        id: uid("sc"),
        act: i < 3 ? 1 : i < 6 ? 2 : 3,
        chapter: i + 1,
        title: `Capítulo ${i + 1}: ${i === 0 ? "Lluvia sobre el puerto" : i === 7 ? "Frecuencia final" : `Pista #${i + 1}`}`,
        location: "Distrito Central",
        summary: `Desarrollo narrativo del capítulo ${i + 1}.`,
        script: "Las farolas reflejaban el asfalto mojado mientras la cinta magnética giraba en la mesa metálica del sótano.",
        dialogueSpeaker: i % 2 === 0 ? "VEGA" : "SARA",
        dialogueLine: i % 2 === 0 ? "Esta pista no fue grabada hoy; lleva años oculta en el servidor." : "Sube la ganancia, hay una segunda voz detrás de la estática.",
      })),
    }),
  },
  {
    id: "teatro-3actos",
    label: "Obra Teatral / Guión de Diálogos (3 Actos)",
    genre: "Teatro Contemporáneo / Comedia Ácida",
    literaryStyle: "Acotaciones escénicas breves y réplicas rápidas",
    targetMinutes: 60,
    build: () => ({
      title: "Tres Sillas y un Apagón",
      premise: "Cuatro desconocidos quedan atrapados en un estudio de grabación durante un corte eléctrico.",
      synopsis: "Pieza teatral con ritmo ágil compatible tanto con narración en vídeo como con adaptación a skits en CalicoForge.",
      characters: [
        { id: uid("ch"), name: "Director Marcos", role: "Tenso", archetype: "Realizador", motivation: "Entregar el máster antes del amanecer." },
        { id: uid("ch"), name: "Locutora Elena", role: "Irónica", archetype: "Voz en off", motivation: "Cobrar las horas extras." },
      ],
      scenes: [
        { id: uid("sc"), act: 1, chapter: 1, title: "Acto I · Se va la luz", location: "Cabina B", summary: "Apagón súbito en plena toma.", script: "La consola se apaga de golpe. Solo queda encendida la luz roja de emergencia.", dialogueSpeaker: "MARCOS", dialogueLine: "¡Dime que habías pulsado guardar antes del chispazo!" },
        { id: uid("sc"), act: 2, chapter: 2, title: "Acto II · Confesiones en la cabina", location: "Cabina B", summary: "La espera saca secretos del equipo.", dialogueSpeaker: "ELENA", dialogueLine: "Yo no guardo nada desde 2019, Marcos, vivo al límite.", script: "Elena saca un termo de café de la mochila mientras afuera suena un trueno." },
        { id: uid("sc"), act: 3, chapter: 3, title: "Acto III · Vuelve la corriente", location: "Cabina B", summary: "Desenlace inesperado al encenderse el monitor.", dialogueSpeaker: "MARCOS", dialogueLine: "No puede ser... el micrófono estuvo grabando todo en la batería auxiliar.", script: "El indicador WAV muestra 42 minutos de grabación continua." },
      ],
    }),
  },
  {
    id: "fantasia-epica",
    label: "Fantasía Épica & Alta Magia (Crónica)",
    genre: "Fantasía Épica / Alta Magia",
    literaryStyle: "Narrativa grandilocuente con mitología y batallas arcanas",
    targetMinutes: 90,
    build: () => ({
      title: "La Corona de Obsidiana y Escarcha",
      premise: "Tres reinos divididos deben forjar la última alianza antes de que la grieta abisal consuma el continente.",
      synopsis: "Saga de alta fantasía con hechicería, órdenes de caballería y guerras ancestrales.",
      characters: [
        { id: uid("ch"), name: "Lady Lyra", role: "Archimaga", archetype: "Custodia del Sello", motivation: "Sellar la grieta antes del solsticio." },
        { id: uid("ch"), name: "Kaelen", role: "Espada Juramentada", archetype: "Paladín Exiliado", motivation: "Redimir el honor de su casa caída." },
      ],
      scenes: [
        { id: uid("sc"), act: 1, chapter: 1, title: "Capítulo 1: Juramento bajo la ciudadela", location: "Fortaleza de Ámbar", summary: "La señal de fuego anuncia la invasión.", script: "Las almenas brillaron con fuego azul cuando el cuerno de vigilancia resonó por primera vez en tres siglos.", dialogueSpeaker: "LYRA", dialogueLine: "No es un ejército común; el cielo mismo sangra ceniza sobre el paso norte." },
        { id: uid("sc"), act: 2, chapter: 2, title: "Capítulo 2: El bosque de cristal", location: "Bosque Rúnico", summary: "Encuentro con los guardianes antiguos.", script: "Cada árbol conservaba un eco cristalino de los cantos de fundación.", dialogueSpeaker: "KAELEN", dialogueLine: "Si cruzamos antes del alba, las runas nos reconocerán como aliados." },
        { id: uid("sc"), act: 3, chapter: 3, title: "Capítulo 3: Batalla del Trono Roto", location: "Llanura de Ceniza", summary: "Clímax arcano frente al titán.", script: "El acero chocó contra la magia pura bajo una bóveda de relámpagos.", dialogueSpeaker: "LYRA", dialogueLine: "¡Sostén la línea, el sello termina de cerrarse en tres latidos!" },
      ],
    }),
  },
  {
    id: "scifi-espacial",
    label: "Ciencia Ficción Hard / Ópera Espacial",
    genre: "Ciencia Ficción Espacial / Hard Sci-Fi",
    literaryStyle: "Precisión técnica, aislamiento cósmico y dilema humano",
    targetMinutes: 75,
    build: () => ({
      title: "Órbita Silenciosa: Misión Kepler-9",
      premise: "La tripulación de una nave de colonización despierta treinta años antes de tiempo ante una señal imposible.",
      synopsis: "Relato de exploración interestelar entre física orbital, inteligencias de a bordo y supervivencia.",
      characters: [
        { id: uid("ch"), name: "Comandante Alba", role: "Capitana", archetype: "Astronauta Veterana", motivation: "Mantener viva la criogenia del sector C." },
        { id: uid("ch"), name: "ORION-7", role: "IA Nave", archetype: "Sistema Lógico", motivation: "Proteger la integridad estructural." },
      ],
      scenes: [
        { id: uid("sc"), act: 1, chapter: 1, title: "Capítulo 1: Despertar fuera de ciclo", location: "Puente de Mando", summary: "Alarma de gravedad anómala.", script: "Las cápsulas se abrieron entre vapor frío mientras el visor mostraba un planeta que no figuraba en las cartas estelares.", dialogueSpeaker: "ALBA", dialogueLine: "ORION, dime que los sensores están descalibrados." },
        { id: uid("sc"), act: 2, chapter: 2, title: "Capítulo 2: Ecos en la frecuencia 1420", location: "Sala de Telemetría", summary: "La señal transmite coordenadas matemáticas exactas.", script: "El espectrograma dibujaba primos perfectos en rotación tridimensional.", dialogueSpeaker: "ORION-7", dialogueLine: "Probabilidad de origen natural: cero coma cero cero uno por ciento." },
      ],
    }),
  },
  {
    id: "terror-cosmico",
    label: "Terror Cósmico & Gótico Sobrenatural",
    genre: "Terror Cósmico / Horror Psicológico",
    literaryStyle: "Atmósfera opresiva, ritmo pausado e inquietud creciente",
    targetMinutes: 55,
    build: () => ({
      title: "Las Campanas Bajo la Marea",
      premise: "Un archivero viaja a un faro abandonado donde los diarios detallan constelaciones que no existen.",
      synopsis: "Horror gótico y cósmico construido mediante diarios, niebla y presencias inexplicables.",
      characters: [
        { id: uid("ch"), name: "Mateo Solís", role: "Archivero", archetype: "Testigo", motivation: "Catalogar los papeles del último farero." },
        { id: uid("ch"), name: "Sor Clara", role: "Vigilante", archetype: "Lugareña", motivation: "Evitar que nadie baje a las grutas en marea baja." },
      ],
      scenes: [
        { id: uid("sc"), act: 1, chapter: 1, title: "Capítulo 1: El faro sin lente", location: "Acantilado Norte", summary: "Llegada con niebla cerrada.", script: "El mar golpeaba la roca negra con un compás demasiado regular, casi como una respiración dormida.", dialogueSpeaker: "CLARA", dialogueLine: "No encienda la lámpara después de medianoche; atrae lo que escucha desde abajo." },
        { id: uid("sc"), act: 2, chapter: 2, title: "Capítulo 2: Tinta húmeda", location: "Estancia del Vigía", summary: "Las páginas están escritas con la letra del propio protagonista.", script: "La tinta aún brillaba fresca bajo la vela, aunque el faro llevaba clausurado cuarenta inviernos.", dialogueSpeaker: "MATEO", dialogueLine: "Esta fecha... corresponde a mañana por la noche." },
      ],
    }),
  },
  {
    id: "romance-historico",
    label: "Romance Histórico & Drama de Época",
    genre: "Romance Histórico / Drama de Época",
    literaryStyle: "Prosa elegante, tensión epistolar y detalle costumbrista",
    targetMinutes: 65,
    build: () => ({
      title: "Cartas desde el Invernadero de Viena",
      premise: "Dos desconocidos mantienen una correspondencia anónima entre salones musicales y secretos familiares.",
      synopsis: "Drama romántico de época entre cartas lacradas, bailes de invierno y decisiones de honor.",
      characters: [
        { id: uid("ch"), name: "Clara von Berg", role: "Pianista", archetype: "Espíritu Libre", motivation: "Componer bajo su propio nombre." },
        { id: uid("ch"), name: "Julián Valdés", role: "Arquitecto", archetype: "Caballero Reservado", motivation: "Cerrar un pasado diplomático." },
      ],
      scenes: [
        { id: uid("sc"), act: 1, chapter: 1, title: "Capítulo 1: El sobre sin firma", location: "Conservatorio Real", summary: "Una partitura oculta una nota manuscrita.", script: "La nieve caía despacio tras los ventanales altos mientras los dedos de Clara encontraban la nota olvidada.", dialogueSpeaker: "CLARA", dialogueLine: "Quien escribió esto conoce cada compás que ensayé en secreto." },
        { id: uid("sc"), act: 2, chapter: 2, title: "Capítulo 2: Vals bajo cristal", location: "Invernadero Imperial", summary: "Primer encuentro entre el aroma de camelias.", script: "El vapor empañaba la cúpula de vidrio mientras la orquesta iniciaba el último movimiento.", dialogueSpeaker: "JULIÁN", dialogueLine: "Temía que la música acabara antes de poder decirle quién firmaba las cartas." },
      ],
    }),
  },
  {
    id: "thriller-policial",
    label: "Thriller Policial & Investigación Criminal",
    genre: "Thriller Policial / Suspense",
    literaryStyle: "Capítulos cortos, giros de reloj y tensión forense",
    targetMinutes: 50,
    build: () => ({
      title: "Cuenta Atrás en la Estación Norte",
      premise: "Una inspectora tiene doce horas para reconstruir un coartada imposible tras un robo en cámara cerrada.",
      synopsis: "Suspense policial con interrogatorios cruzados, pistas falsas y carrera contrarreloj.",
      characters: [
        { id: uid("ch"), name: "Inspectora Salas", role: "Investigadora", archetype: "Analista Fría", motivation: "Encajar las tres piezas ausentes del informe." },
        { id: uid("ch"), name: "Bruno Reyes", role: "Testigo Clave", archetype: "Ex Perito", motivation: "Proteger a su hermana de la extorsión." },
      ],
      scenes: [
        { id: uid("sc"), act: 1, chapter: 1, title: "Capítulo 1: 02:14 AM en el andén", location: "Estación Norte", summary: "La cámara se detuvo durante cuatro minutos.", script: "La cinta de seguridad saltaba directamente de las 02:11 a las 02:15 sin un solo píxel alterado.", dialogueSpeaker: "SALAS", dialogueLine: "Nadie entra en una cámara sellada sin ayuda desde la sala de control." },
        { id: uid("sc"), act: 2, chapter: 2, title: "Capítulo 2: La coartada duplicada", location: "Comisaría Central", summary: "Dos testigos declaran exactamente las mismas palabras.", script: "Sobre la mesa metálica yacían dos billetes de tren con el mismo número de asiento.", dialogueSpeaker: "BRUNO", dialogueLine: "No mire al sospechoso; mire quién autorizó el corte eléctrico." },
      ],
    }),
  },
  {
    id: "aventura-historica",
    label: "Aventura Histórica & Expedición Marina",
    genre: "Aventura Histórica / Expedición",
    literaryStyle: "Ritmo ágil, cartografía clásica y épica marinera",
    targetMinutes: 70,
    build: () => ({
      title: "La Ruta del Galeón Perdido",
      premise: "Una expedición cartográfica del siglo XVIII persigue un diario de a bordo a través de mares inexplorados.",
      synopsis: "Aventuras en alta mar con motines, brújulas rotas e islas ocultas por la niebla.",
      characters: [
        { id: uid("ch"), name: "Capitana Soler", role: "Navegante", archetype: "Cartógrafa", motivation: "Demostrar la existencia del estrecho sur." },
        { id: uid("ch"), name: "Contramaestre Gil", role: "Veterano", archetype: "Lobo de Mar", motivation: "Mantener el barco a flote en la tormenta." },
      ],
      scenes: [
        { id: uid("sc"), act: 1, chapter: 1, title: "Capítulo 1: Zarpar con viento contrario", location: "Puerto de Cádiz", summary: "Partida al amanecer.", script: "Las velas crujieron al hincharse con la brisa salada mientras el faro se empequeñecía en la popa.", dialogueSpeaker: "SOLER", dialogueLine: "Rumbo suroeste, contramaestre; el mapa verdadero empieza donde acaban los otros." },
      ],
    }),
  },
  {
    id: "realismo-magico",
    label: "Realismo Mágico & Fábula Poética",
    genre: "Realismo Mágico / Fábula",
    literaryStyle: "Prosa sensorial donde lo prodigioso convive con lo cotidiano",
    targetMinutes: 55,
    build: () => ({
      title: "El Pueblo Donde Llovían Relojes",
      premise: "En un valle olvidado los recuerdos crecen en los limoneros y cada habitante hereda un sonido.",
      synopsis: "Novela corta poética de realismo mágico sobre la memoria, la familia y los oficios imposibles.",
      characters: [
        { id: uid("ch"), name: "Remedios Luz", role: "Relojera", archetype: "Soñadora", motivation: "Reparar el péndulo que mide los suspiros." },
        { id: uid("ch"), name: "Aureliano Cruz", role: "Botánico", archetype: "Narrador", motivation: "Injertar recuerdos felices en ramas secas." },
      ],
      scenes: [
        { id: uid("sc"), act: 1, chapter: 1, title: "Capítulo 1: El martes que duró tres días", location: "Plaza de los Naranjos", summary: "El reloj de la torre empieza a girar hacia atrás.", script: "Nadie se alarmó cuando las campanas tocaron doce veces a mediodía sin mover los badajos.", dialogueSpeaker: "REMEDIOS", dialogueLine: "No es avería del bronce; es que alguien olvidó despedirse ayer." },
      ],
    }),
  },
  {
    id: "mitologia-epica",
    label: "Mitología & Cantar de Leyendas Antiguas",
    genre: "Mitología / Épica Antigua",
    literaryStyle: "Cadencia oral solenne, dioses y héroes trágicos",
    targetMinutes: 65,
    build: () => ({
      title: "El Laberinto del Carro Solar",
      premise: "Un mortal desafía a las tres Parcas para devolver el fuego del invierno a su ciudad.",
      synopsis: "Epopeya mitológica concebida para lectura dramática y narración escénica.",
      characters: [
        { id: uid("ch"), name: "Teseo de Bronce", role: "Héroe", archetype: "Mortal Desafiante", motivation: "Cruzar el umbral del Oráculo." },
        { id: uid("ch"), name: "La Pitia", role: "Oráculo", archetype: "Voz Profética", motivation: "Revelar el precio de cada profecía." },
      ],
      scenes: [
        { id: uid("sc"), act: 1, chapter: 1, title: "Canto I: Las puertas de basalto", location: "Templo del Sol", summary: "La súplica ante el altar apagado.", script: "Tres antorchas ardieron sin aceite cuando el viajero pronunció el nombre prohibido del titán.", dialogueSpeaker: "LA PITIA", dialogueLine: "Quien pide fuego al destino debe aceptar las cenizas del regreso." },
      ],
    }),
  },
  {
    id: "juvenil-slice",
    label: "Juvenil / Slice of Life & Coming of Age",
    genre: "Narrativa Juvenil / Slice of Life",
    literaryStyle: "Diálogos frescos, humor cotidiano y emoción cercana",
    targetMinutes: 45,
    build: () => ({
      title: "Verano en la Radio del Instituto",
      premise: "Cuatro amigos montan una emisora nocturna pirata desde un altillo durante su último verano juntos.",
      synopsis: "Historia coral fresca sobre amistad, música en casete y decisiones antes de cambiar de ciudad.",
      characters: [
        { id: uid("ch"), name: "Noa", role: "Locutora", archetype: "Soñadora", motivation: "Emitir el programa final sin cortes." },
        { id: uid("ch"), name: "Hugo", role: "Técnico", archetype: "Mejor Amigo", motivation: "Conseguir que la antena llegue al otro barrio." },
      ],
      scenes: [
        { id: uid("sc"), act: 1, chapter: 1, title: "Capítulo 1: Probando micro en la azotea", location: "Altillo 4B", summary: "Primera emisión en FM local.", script: "Con dos cables pelados y una mesa de mezclas heredada, la luz roja de emisión parpadeó al fin.", dialogueSpeaker: "NOA", dialogueLine: "Si alguien nos escucha al otro lado de las vías, esta canción va por los que no duermen." },
      ],
    }),
  },
];

function formatWordsDuration(words: number): string {
  const totalSec = Math.max(5, Math.round((words / 140) * 60));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function NarraForgeStudio({
  project,
  aiSettings,
  onOpenAiModal,
  onUpdateProject,
  onNavigateStudio,
}: NarraForgeStudioProps) {
  const fallbackNarra = defaultForgeSuite().narraforge;
  const narra: NarraForgeProject = project.forges?.narraforge ?? fallbackNarra;

  const [activeTab, setActiveTab] = useState<"synopsis" | "characters" | "scenes" | "full">("scenes");
  const [actFilter, setActFilter] = useState<number>(0); // 0 = all acts
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");

  const updateNarra = (patch: Partial<NarraForgeProject>) => {
    onUpdateProject(
      (prev) => ({
        ...prev,
        forges: {
          ...(prev.forges ?? defaultForgeSuite()),
          narraforge: { ...(prev.forges?.narraforge ?? narra), ...patch },
        },
      }),
      true
    );
  };

  const stats = useMemo(() => {
    const wordsFromScenes = narra.scenes.reduce((acc, s) => {
      const txt = `${s.title} ${s.script} ${s.dialogueSpeaker || ""} ${s.dialogueLine || ""}`;
      return acc + txt.trim().split(/\s+/).filter(Boolean).length;
    }, 0);
    const fullWords = narra.fullText
      ? narra.fullText.trim().split(/\s+/).filter(Boolean).length
      : 0;
    const totalWords = Math.max(wordsFromScenes, fullWords);
    return {
      totalWords,
      estimatedTime: formatWordsDuration(totalWords),
      estimatedMinutes: Math.round(totalWords / 140),
    };
  }, [narra.scenes, narra.fullText]);

  const compileFullManuscript = () => {
    const body = [
      `# ${narra.title}`,
      `${narra.genre}${narra.literaryStyle ? ` · ${narra.literaryStyle}` : ""}`,
      "",
      `## Premisa`,
      narra.premise,
      "",
      `## Sinopsis`,
      narra.synopsis,
      "",
      ...narra.scenes.map(
        (s, i) =>
          `## Cap. ${s.chapter ?? i + 1} (Acto ${s.act}) — ${s.title}\n` +
          `_${s.location}_\n\n` +
          `${s.script}\n\n` +
          (s.dialogueLine ? `**${s.dialogueSpeaker || "NARRADOR"}:** "${s.dialogueLine}"\n` : "")
      ),
    ].join("\n");
    updateNarra({ fullText: body });
    setActiveTab("full");
    setStatusMsg("Manuscrito literario compilado desde todos los capítulos.");
  };

  const addCharacter = () => {
    const nextChar: NarraCharacter = {
      id: uid("char"),
      name: "Nuevo Personaje",
      role: "Aliado / Antagonista",
      archetype: "Especialista",
      motivation: "Objetivo en la trama.",
    };
    updateNarra({ characters: [...narra.characters, nextChar] });
  };

  const updateCharacter = (id: string, patch: Partial<NarraCharacter>) => {
    updateNarra({
      characters: narra.characters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const removeCharacter = (id: string) => {
    updateNarra({
      characters: narra.characters.filter((c) => c.id !== id),
    });
  };

  const addScene = () => {
    const nextNum = narra.scenes.length + 1;
    const nextSc: NarraSceneNode = {
      id: uid("sc"),
      act: nextNum <= 4 ? 1 : nextNum <= 10 ? 2 : 3,
      chapter: nextNum,
      title: `Capítulo ${nextNum}: Nueva Secuencia`,
      location: "Escenario",
      summary: "Resumen del capítulo.",
      script: "Párrafo narrativo literario y descripción atmosférica...",
      dialogueSpeaker: narra.characters[0]?.name.toUpperCase() || "NARRADOR",
      dialogueLine: "Línea de diálogo o monólogo literario.",
      choices: ["Continuar senda", "Cambiar enfoque"],
    };
    updateNarra({ scenes: [...narra.scenes, nextSc] });
  };

  const updateScene = (id: string, patch: Partial<NarraSceneNode>) => {
    updateNarra({
      scenes: narra.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const removeScene = (id: string) => {
    updateNarra({
      scenes: narra.scenes.filter((s) => s.id !== id),
    });
  };

  const duplicateScene = (sc: NarraSceneNode) => {
    const idx = narra.scenes.findIndex((s) => s.id === sc.id);
    const clone: NarraSceneNode = {
      ...sc,
      id: uid("sc"),
      chapter: narra.scenes.length + 1,
      title: `${sc.title} (copia)`,
    };
    const next = [...narra.scenes];
    next.splice(idx >= 0 ? idx + 1 : next.length, 0, clone);
    updateNarra({ scenes: next });
    setStatusMsg("Capítulo duplicado en la escaleta.");
  };

  const handleExpandBatch = (count: number) => {
    const startNum = narra.scenes.length + 1;
    const locations = ["Camino del Viento", "Observatorio Sur", "Puerto de Niebla", "Archivo Central", "Valle de Sal"];
    const beats = [
      "El trayecto revela una verdad silenciosa entre los viajeros mientras la noche cae sobre el horizonte.",
      "Un hallazgo inesperado obliga al grupo a replantear su ruta y recordar lo que dejaron atrás.",
      "El diálogo pausado desvela contradicciones antiguas y abre una nueva pregunta sin respuesta fácil.",
      "Mientras el viento borra las huellas anteriores, cada voz asume su propio peso en la travesía.",
    ];
    const quotes = [
      "Cada paso largo necesita también un momento de silencio para entender por qué caminamos.",
      "Lo que callamos pesa más que todo el equipaje que cargamos.",
      "Ningún mapa sirve cuando cambia el suelo bajo nuestros pies.",
      "La memoria no se guarda en piedra; se conserva en quien se atreve a contarla.",
    ];
    const cast = narra.characters.length > 0 ? narra.characters : [{ name: "EL ESCRIBA" } as NarraCharacter];
    const added: NarraSceneNode[] = Array.from({ length: count }, (_, i) => {
      const chap = startNum + i;
      const charName = (cast[chap % cast.length]?.name || "NARRADOR").toUpperCase();
      return {
        id: uid("sc"),
        act: chap <= 30 ? 1 : chap <= 100 ? 2 : 3,
        chapter: chap,
        title: `Capítulo ${chap}: Travesía ${chap}`,
        location: locations[chap % locations.length],
        summary: `Bloque narrativo continuo del capítulo ${chap}.`,
        script: beats[chap % beats.length],
        dialogueSpeaker: charName,
        dialogueLine: quotes[chap % quotes.length],
      };
    });
    const merged = [...narra.scenes, ...added];
    updateNarra({ scenes: merged });
    setStatusMsg(`+${count} capítulos añadidos (obra actual: ${merged.length} capítulos).`);
  };

  const handleAiGenerate = async (appendMode: boolean) => {
    setAiBusy(true);
    setStatusMsg(`Escribiendo con ${AI_PROVIDER_META[aiSettings.provider].badge}...`);
    try {
      const promptHint = appendMode
        ? `CONTINÚA la obra "${narra.title}" (${narra.genre}, estilo: ${narra.literaryStyle || "literario"}). Ya existen ${narra.scenes.length} capítulos. Genera nuevos capítulos consecutivos desde el capítulo ${narra.scenes.length + 1} en adelante siguiendo la trama: ${narra.premise}. ${aiPrompt.trim()}`
        : aiPrompt.trim() || `Obra literaria extensa sobre: ${narra.title || project.brief.product}`;

      const data = await runForgeAi<Record<string, unknown>>({
        targetMode: "narraforge",
        brief: { ...project.brief, customGameIdea: promptHint },
        count: 8,
        aiSettings,
        extraPrompt: aiPrompt.trim(),
      });

      const rawScenes = Array.isArray(data.scenes) ? (data.scenes as NarraSceneNode[]) : [];
      const incomingScenes: NarraSceneNode[] = rawScenes.map((s, idx) => ({
        ...s,
        id: uid("sc"),
        chapter: appendMode ? narra.scenes.length + idx + 1 : s.chapter ?? idx + 1,
      }));

      if (appendMode) {
        const merged = [...narra.scenes, ...incomingScenes];
        updateNarra({
          scenes: merged,
          fullText: `${narra.fullText ? `${narra.fullText}\n\n` : ""}${String(data.fullText || "")}`,
        });
        setStatusMsg(
          `+${incomingScenes.length} capítulos añadidos con ${AI_PROVIDER_META[aiSettings.provider].badge} (total: ${merged.length} capítulos).`
        );
      } else {
        updateNarra({
          title: String(data.title || narra.title),
          genre: String(data.genre || narra.genre),
          literaryStyle: String(data.literaryStyle || narra.literaryStyle || ""),
          premise: String(data.premise || narra.premise),
          synopsis: String(data.synopsis || narra.synopsis),
          fullText: String(data.fullText || narra.fullText),
          scenes: incomingScenes.length > 0 ? incomingScenes : narra.scenes,
        });
        setStatusMsg(
          `Obra literaria creada con ${incomingScenes.length} capítulos (${AI_PROVIDER_META[aiSettings.provider].badge}).`
        );
      }
    } catch (err: unknown) {
      setStatusMsg(err instanceof Error ? err.message : "Error ejecutando Multi-IA.");
    } finally {
      setAiBusy(false);
    }
  };

  const handleDownloadBook = (format: "md" | "html" | "txt") => {
    const text =
      narra.fullText ||
      narra.scenes
        .map(
          (s, i) =>
            `## Capítulo ${s.chapter ?? i + 1}: ${s.title}\n\n${s.script}\n\n${
              s.dialogueLine ? `> **${s.dialogueSpeaker || "NARRADOR"}:** "${s.dialogueLine}"\n` : ""
            }`
        )
        .join("\n");

    if (format === "txt") {
      const plain = `${narra.title.toUpperCase()}\n${narra.genre}\n\n${narra.premise}\n\n` +
        narra.scenes
          .map(
            (s, i) =>
              `CAPÍTULO ${s.chapter ?? i + 1}: ${s.title}\n${s.script}\n${
                s.dialogueLine ? `${s.dialogueSpeaker || "Voz"}: "${s.dialogueLine}"\n` : ""
              }`
          )
          .join("\n");
      downloadBlob(
        new Blob([plain], { type: "text/plain;charset=utf-8" }),
        `${slugifyName(narra.title, "obra-literaria")}.txt`
      );
      setStatusMsg("Manuscrito descargado en texto plano (.txt).");
      return;
    }

    if (format === "md") {
      downloadBlob(
        new Blob([text], { type: "text/markdown;charset=utf-8" }),
        `${slugifyName(narra.title, "obra-literaria")}.md`
      );
      setStatusMsg("Manuscrito descargado en Markdown (.md).");
      return;
    }

    exportNarraForgeInteractiveBookHtml(narra, project.brief.brand || "PubliForge");
    setStatusMsg("Edición digital interactiva y audiolibro exportados en HTML.");
  };

  const handleSendToVideoLong = () => {
    const slides: SlideItem[] = narra.scenes.map((sc, i) => {
      const fullNarrative = `${sc.script} ${sc.dialogueSpeaker ? `${sc.dialogueSpeaker}: ${sc.dialogueLine || ""}` : sc.dialogueLine || ""}`.trim();
      const words = fullNarrative.split(/\s+/).filter(Boolean).length;
      const estimatedSec = Math.max(8, Math.min(180, Math.round((words / 140) * 60)));
      return {
        id: uid("sl"),
        role: `Cap. ${sc.chapter ?? i + 1}`,
        layout: i === 0 ? "portada" : "cita",
        kicker: `${narra.title.toUpperCase()} · CAPÍTULO ${sc.chapter ?? i + 1}`,
        headline: sc.title,
        body: sc.script,
        cta: sc.location,
        subtitle: fullNarrative,
        headlineScale: 0.9,
        lineHeight: 1.15,
        align: "left",
        grade: { scale: 1, offsetX: 0, offsetY: 0, brightness: 0.92, contrast: 1.05, saturation: 1, temperature: 0, scrim: 0.35, grain: 0.08 },
        durationSec: estimatedSec,
        motion: i % 2 === 0 ? "zoom-in" : "pan-right",
        transition: "fade",
      };
    });

    onUpdateProject(
      (prev) => ({
        ...prev,
        graphic: { ...prev.graphic, slides },
        video: {
          ...prev.video,
          voiceScript: narra.scenes
            .map((s) => `${s.script} ${s.dialogueLine || ""}`.trim())
            .join("\n\n"),
        },
      }),
      true
    );
    onNavigateStudio("video");
  };

  const handleSendToCalicoForge = () => {
    const archetypes: CalicoCharacter["archetype"][] = [
      "calico",
      "chibi-hero",
      "weird-neighbor",
      "boss",
      "operative",
    ];
    const colors = ["#FACC15", "#38BDF8", "#22C55E", "#EF4444", "#A855F7"];
    const props: NonNullable<CalicoCharacter["prop"]>[] = [
      "cape",
      "glasses",
      "coffee",
      "helmet",
      "wrench",
    ];
    const cast: CalicoCharacter[] =
      narra.characters.length > 0
        ? narra.characters.slice(0, 5).map((ch, idx) => ({
            id: uid("cc"),
            name: ch.name,
            archetype: archetypes[idx % archetypes.length],
            primaryColor: colors[idx % colors.length],
            secondaryColor: "#111827",
            expression: idx % 2 === 0 ? "neutral" : "shocked",
            prop: props[idx % props.length],
          }))
        : [
            {
              id: uid("cc"),
              name: "Protagonista",
              archetype: "calico",
              primaryColor: "#FACC15",
              secondaryColor: "#DC2626",
              expression: "neutral",
              prop: "cape",
            },
          ];

    const skits: CalicoSkit[] = narra.scenes.map((sc, i) => {
      const mainSp = sc.dialogueSpeaker || cast[i % cast.length]?.name || "PROTAGONISTA";
      const coChar = cast.length > 1 ? cast[(i + 1) % cast.length] : undefined;
      return {
        id: uid("skit"),
        title: sc.title,
        durationSec: 10,
        bgSetting: (["calle", "bar", "oficina", "estudio", "azotea", "cosmos"] as const)[i % 6],
        dialogueSpeaker: mainSp,
        dialogueText: sc.dialogueLine || sc.summary || sc.script.slice(0, 120),
        secondarySpeaker: coChar && coChar.name !== mainSp ? coChar.name : undefined,
        secondaryDialogue:
          coChar && coChar.name !== mainSp ? sc.summary.slice(0, 110) : undefined,
        soundEffect: i % 3 === 0 ? "boing" : i % 3 === 1 ? "boom" : "slap",
        mouthShape: "auto",
        fxText: i % 2 === 0 ? "¡ZAS!" : "¡PAM!",
        cameraZoom: 1,
      };
    });

    onUpdateProject(
      (prev) => {
        const f = prev.forges ?? defaultForgeSuite();
        return {
          ...prev,
          forges: {
            ...f,
            calicoforge: {
              ...(f.calicoforge ?? {
                title: narra.title,
                episodeNumber: 1,
                fps: 24,
                width: 1280,
                height: 720,
                characters: [],
                skits: [],
              }),
              title: narra.title,
              characters: cast,
              skits,
            },
          },
        };
      },
      true
    );
    onNavigateStudio("calicoforge");
  };

  const handleApplyToWebtoon = () => {
    const panels = narra.scenes.map((sc) => ({
      id: uid("p"),
      title: sc.title,
      heightRatio: 1,
      frameStyle: "editorial-frame" as const,
      panelLayout: "single" as const,
      grade: { scale: 1, offsetX: 0, offsetY: 0, brightness: 1, contrast: 1, saturation: 1, temperature: 0, scrim: 0.15, grain: 0.05 },
      bubbles: [
        {
          id: uid("b"),
          type: "dialogue" as const,
          text: sc.dialogueLine || sc.summary,
          speaker: sc.dialogueSpeaker || "NARRADOR",
          x: 15,
          y: 20,
          widthRatio: 70,
          tail: "bottom-left" as const,
          theme: "dark" as const,
          fontSize: 13,
        },
      ],
      captionNote: `${sc.location}: ${sc.script}`,
    }));

    onUpdateProject(
      (prev) => ({
        ...prev,
        webtoon: {
          ...prev.webtoon,
          title: narra.title,
          panels,
        },
      }),
      true
    );
    onNavigateStudio("webtoon");
  };

  const handleApplyToPixel2D = () => {
    const dialogues = narra.scenes.map(
      (sc) => `${sc.dialogueSpeaker || "IA"}: ${sc.dialogueLine || sc.summary}`
    );
    onUpdateProject(
      (prev) => ({
        ...prev,
        pixel2d: {
          ...(prev.pixel2d ?? defaultPixel2D()),
          title: narra.title,
          rpgDialogues: dialogues,
        },
      }),
      true
    );
    onNavigateStudio("pixel2d");
  };

  const visibleScenes =
    actFilter === 0 ? narra.scenes : narra.scenes.filter((s) => s.act === actFilter);

  return (
    <div className="flex-1 min-h-0 grid grid-cols-[300px_minmax(0,1fr)_310px] bg-[var(--ui-bg)]">
      {/* Left Sidebar */}
      <aside className="border-r border-[var(--ui-border)] bg-[var(--ui-surface)] flex flex-col min-h-0 overflow-y-auto p-3.5 space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-[var(--ui-border)]">
          <BookOpen className="w-4 h-4 text-[var(--ui-accent)]" />
          <div>
            <div className="text-[12px] font-semibold text-[var(--ui-ink)]">
              NarraForge · Obras Literarias
            </div>
            <div className="text-[10px] text-[var(--ui-muted)]">
              Novelas, sagas 150 capítulos, teatro y audiolibros
            </div>
          </div>
        </div>

        {/* Live Metrics */}
        <div className="p-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] grid grid-cols-2 gap-2 text-[10px] font-mono">
          <div>
            <div className="text-[var(--ui-muted)]">Palabras</div>
            <div className="text-[var(--ui-ink)] font-semibold text-xs">{stats.totalWords.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[var(--ui-muted)]">Locución est.</div>
            <div className="text-[var(--ui-accent)] font-semibold text-xs">{stats.estimatedTime}</div>
          </div>
        </div>

        {/* Literary Structure Library */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[var(--ui-muted)] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#38BDF8]" /> Biblioteca Literaria
          </div>
          {LITERARY_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                const built = tpl.build();
                updateNarra({
                  title: built.title,
                  genre: tpl.genre,
                  literaryStyle: tpl.literaryStyle,
                  targetMinutes: tpl.targetMinutes,
                  premise: built.premise,
                  synopsis: built.synopsis,
                  characters: built.characters,
                  scenes: built.scenes,
                });
                setStatusMsg(`Estructura "${tpl.label}" cargada.`);
              }}
              className="w-full px-2.5 py-2 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-left text-[11px] text-[var(--ui-ink)] cursor-pointer"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        {/* RPG Quests, Scenes & NPCs Library */}
        <div className="space-y-1.5 pt-2 border-t border-[var(--ui-border)]">
          <div className="text-[11px] font-medium text-[var(--ui-muted)] flex items-center justify-between">
            <span>Biblioteca Quests RPG & NPCs</span>
            <span className="text-[9px] font-mono text-[var(--ui-accent)]">+ Juego</span>
          </div>
          <div className="space-y-1">
            {NARRA_ASSET_LIBRARY.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onUpdateProject((prev) => {
                    const forges = prev.forges ?? defaultForgeSuite();
                    const p2 = prev.pixel2d ?? defaultPixel2D();
                    const s3d = prev.scene3d ?? defaultScene3D();
                    const gs = s3d.gameSpec ?? defaultGame3D();
                    return {
                      ...prev,
                      forges: {
                        ...forges,
                        narraforge: {
                          ...forges.narraforge,
                          scenes: item.scene
                            ? [...forges.narraforge.scenes, { id: uid("sc"), ...item.scene }]
                            : forges.narraforge.scenes,
                          characters: item.character
                            ? [...forges.narraforge.characters, { id: uid("ch"), ...item.character }]
                            : forges.narraforge.characters,
                        },
                      },
                      pixel2d: item.rpgLine
                        ? { ...p2, rpgDialogues: [...(p2.rpgDialogues ?? []), item.rpgLine] }
                        : p2,
                      scene3d: item.rpgLine
                        ? {
                            ...s3d,
                            gameSpec: {
                              ...gs,
                              dialogueLines: [...(gs.dialogueLines || []), item.rpgLine],
                            },
                          }
                        : s3d,
                    };
                  }, true);
                  setStatusMsg(`"${item.name}" añadido a la obra y sincronizado con diálogos 2D/3D.`);
                }}
                title={item.description}
                className="w-full px-2 py-1.5 rounded bg-[var(--ui-surface-2)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-left cursor-pointer"
              >
                <div className="text-[11px] font-medium text-[var(--ui-ink)] truncate">
                  + {item.name}
                </div>
                <div className="text-[9px] text-[var(--ui-muted)] truncate">
                  {item.category} · {item.description}
                </div>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleApplyToPixel2D}
            className="w-full h-7 px-2 rounded bg-[var(--ui-surface)] hover:border-[var(--ui-accent)] border border-[var(--ui-border)] text-[10px] font-medium text-[var(--ui-accent)] cursor-pointer"
          >
            Enviar todos los diálogos a Pixel 2D RPG →
          </button>
        </div>

        {/* AI Generator */}
        <div className="p-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] space-y-2">
          <div className="text-[11px] font-medium text-[var(--ui-ink)] flex items-center justify-between gap-1.5">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
              Redacción Multi-IA
            </span>
            <button
              type="button"
              onClick={onOpenAiModal}
              className="px-1.5 py-0.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[9px] font-mono text-[var(--ui-accent)] cursor-pointer truncate max-w-[120px]"
            >
              {AI_PROVIDER_META[aiSettings.provider].badge}
            </button>
          </div>
          <textarea
            rows={2}
            placeholder="Temática, tono o rumbo del siguiente bloque..."
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            className="w-full p-2 text-[11px] bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] resize-none"
          />
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => handleAiGenerate(true)}
            className="w-full h-7 text-[11px] font-semibold bg-[var(--ui-accent)] hover:opacity-90 rounded text-[var(--ui-accent-ink)] disabled:opacity-40 cursor-pointer"
          >
            {aiBusy ? "Escribiendo bloque..." : "+ Añadir Bloque de Capítulos"}
          </button>
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => handleAiGenerate(false)}
            className="w-full h-7 text-[11px] font-medium bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer"
          >
            Crear Obra Nueva desde Cero
          </button>
        </div>

        {/* Rapid Batch Expansion for Long-Form Works (150+ Chapters / 2h+) */}
        <div className="p-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] space-y-1.5">
          <div className="text-[10px] font-medium text-[var(--ui-muted)] uppercase tracking-wider">
            Expansión Rápida (Obras Largas)
          </div>
          <div className="grid grid-cols-3 gap-1">
            {[10, 25, 50].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => handleExpandBatch(cnt)}
                className="h-7 rounded bg-[var(--ui-surface)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] font-mono text-[var(--ui-accent)] cursor-pointer"
              >
                +{cnt} Cap
              </button>
            ))}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="space-y-1">
          {[
            { id: "scenes", label: `Capítulos & Escaleta (${narra.scenes.length})` },
            { id: "characters", label: `Biblia Personajes (${narra.characters.length})` },
            { id: "synopsis", label: "Estilo, Premisa & Sinopsis" },
            { id: "full", label: "Manuscrito Completo" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`w-full px-2.5 py-2 rounded text-left text-[12px] font-medium cursor-pointer ${
                activeTab === tab.id
                  ? "bg-[var(--ui-surface-2)] text-[var(--ui-ink)] border border-[var(--ui-accent)]"
                  : "bg-[var(--ui-surface-2)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] border border-transparent"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {statusMsg && <p className="text-[11px] text-[var(--ui-muted)] leading-relaxed">{statusMsg}</p>}
      </aside>

      {/* Center Workspace */}
      <main className="flex-1 min-h-0 flex flex-col bg-[var(--ui-bg)] overflow-y-auto p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
          <div className="flex-1 min-w-[240px]">
            <input
              type="text"
              value={narra.title}
              onChange={(e) => updateNarra({ title: e.target.value })}
              className="text-xl font-bold bg-transparent text-[var(--ui-ink)] border-b border-transparent focus:border-[var(--ui-accent)] outline-none w-full"
            />
            <input
              type="text"
              value={narra.genre}
              onChange={(e) => updateNarra({ genre: e.target.value })}
              className="text-xs text-[var(--ui-accent)] bg-transparent border-none outline-none mt-1 w-full"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={compileFullManuscript}
              className="h-8 px-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] cursor-pointer"
            >
              Compilar Libro
            </button>
            <button
              type="button"
              onClick={() => handleDownloadBook("txt")}
              className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-muted)] hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> .TXT
            </button>
            <button
              type="button"
              onClick={() => handleDownloadBook("md")}
              className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-muted)] hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> .MD
            </button>
            <button
              type="button"
              onClick={() => handleDownloadBook("html")}
              className="h-8 px-3 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Edición Libro .HTML
            </button>
          </div>
        </div>

        {activeTab === "synopsis" && (
          <div className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs text-[var(--ui-muted)]">
                <span>Estilo Literario / Voz</span>
                <input
                  type="text"
                  value={narra.literaryStyle || ""}
                  onChange={(e) => updateNarra({ literaryStyle: e.target.value })}
                  placeholder="Ej: Prosa filosófica lenta y descriptiva"
                  className="w-full h-8 px-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
                />
              </label>
              <label className="space-y-1 text-xs text-[var(--ui-muted)]">
                <span>Meta Duración (minutos)</span>
                <input
                  type="number"
                  min={1}
                  max={300}
                  value={narra.targetMinutes ?? 60}
                  onChange={(e) => updateNarra({ targetMinutes: Number(e.target.value) })}
                  className="w-full h-8 px-2.5 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-accent)]"
                />
              </label>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[var(--ui-muted)]">Premisa Dramática</label>
              <textarea
                rows={3}
                value={narra.premise}
                onChange={(e) => updateNarra({ premise: e.target.value })}
                className="w-full p-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-sm text-[var(--ui-ink)]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[var(--ui-muted)]">Sinopsis / Argumento</label>
              <textarea
                rows={6}
                value={narra.synopsis}
                onChange={(e) => updateNarra({ synopsis: e.target.value })}
                className="w-full p-3 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-sm text-[var(--ui-ink)]"
              />
            </div>
          </div>
        )}

        {activeTab === "characters" && (
          <div className="space-y-4 max-w-3xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
                Personajes y Voces de la Obra
              </span>
              <button
                type="button"
                onClick={addCharacter}
                className="h-8 px-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Añadir Personaje
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {narra.characters.map((c) => (
                <div key={c.id} className="p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded space-y-2.5">
                  <div className="flex items-center justify-between">
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) => updateCharacter(c.id, { name: e.target.value })}
                      className="text-sm font-semibold bg-transparent text-[var(--ui-ink)] border-b border-transparent focus:border-[var(--ui-accent)] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeCharacter(c.id)}
                      className="p-1 text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Rol"
                      value={c.role}
                      onChange={(e) => updateCharacter(c.id, { role: e.target.value })}
                      className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-accent)]"
                    />
                    <input
                      type="text"
                      placeholder="Arquetipo"
                      value={c.archetype}
                      onChange={(e) => updateCharacter(c.id, { archetype: e.target.value })}
                      className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Motivación y voz literaria..."
                    value={c.motivation}
                    onChange={(e) => updateCharacter(c.id, { motivation: e.target.value })}
                    className="w-full p-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-muted)]"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "scenes" && (
          <div className="space-y-4 max-w-4xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {[0, 1, 2, 3].map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setActFilter(a)}
                    className={`h-7 px-2.5 rounded border text-xs cursor-pointer ${
                      actFilter === a
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)] text-[var(--ui-ink)]"
                        : "bg-[var(--ui-surface)] border-[var(--ui-border)] text-[var(--ui-muted)]"
                    }`}
                  >
                    {a === 0 ? `Todos (${narra.scenes.length})` : `Acto ${a}`}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const total = narra.scenes.length;
                    const a1 = Math.ceil(total * 0.3);
                    const a2 = Math.ceil(total * 0.72);
                    updateNarra({
                      scenes: narra.scenes.map((sc, idx) => ({
                        ...sc,
                        chapter: idx + 1,
                        act: idx + 1 <= a1 ? 1 : idx + 1 <= a2 ? 2 : 3,
                      })),
                    });
                    setStatusMsg(`${total} capítulos renumerados y repartidos en 3 actos.`);
                  }}
                  className="h-8 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-accent)] cursor-pointer"
                >
                  Renumerar 1..N
                </button>
                <button
                  type="button"
                  onClick={addScene}
                  className="h-8 px-3 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Añadir Capítulo
                </button>
              </div>
            </div>

            {/* Global Find & Replace Bar */}
            <div className="p-2.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Buscar término/nombre..."
                value={findText}
                onChange={(e) => setFindText(e.target.value)}
                className="h-7 px-2 flex-1 min-w-[140px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
              />
              <input
                type="text"
                placeholder="Reemplazar por..."
                value={replaceText}
                onChange={(e) => setReplaceText(e.target.value)}
                className="h-7 px-2 flex-1 min-w-[140px] bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-xs text-[var(--ui-ink)]"
              />
              <button
                type="button"
                disabled={!findText.trim()}
                onClick={() => {
                  const target = findText.trim();
                  if (!target) return;
                  let hits = 0;
                  const swap = (txt: string) => {
                    if (!txt || !txt.includes(target)) return txt;
                    hits++;
                    return txt.split(target).join(replaceText);
                  };
                  updateNarra({
                    scenes: narra.scenes.map((sc) => ({
                      ...sc,
                      title: swap(sc.title),
                      script: swap(sc.script),
                      dialogueSpeaker: sc.dialogueSpeaker ? swap(sc.dialogueSpeaker) : sc.dialogueSpeaker,
                      dialogueLine: sc.dialogueLine ? swap(sc.dialogueLine) : sc.dialogueLine,
                    })),
                  });
                  setStatusMsg(
                    hits > 0
                      ? `Reemplazado "${target}" en ${hits} campos de la obra.`
                      : `No se encontraron coincidencias para "${target}".`
                  );
                }}
                className="h-7 px-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer"
              >
                Reemplazar Todo
              </button>
            </div>

            <div className="space-y-3">
              {visibleScenes.map((sc, idx) => (
                <div key={sc.id} className="p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-xs font-mono text-[var(--ui-accent)] shrink-0">
                        Cap.{sc.chapter ?? idx + 1}
                      </span>
                      <input
                        type="text"
                        value={sc.title}
                        onChange={(e) => updateScene(sc.id, { title: e.target.value })}
                        className="text-sm font-semibold bg-transparent text-[var(--ui-ink)] border-b border-transparent focus:border-[var(--ui-accent)] outline-none flex-1 min-w-[160px]"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={sc.act}
                        onChange={(e) => updateScene(sc.id, { act: Number(e.target.value) })}
                        className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-muted)]"
                      >
                        <option value={1}>Acto 1</option>
                        <option value={2}>Acto 2</option>
                        <option value={3}>Acto 3</option>
                      </select>
                      <input
                        type="text"
                        value={sc.location}
                        onChange={(e) => updateScene(sc.id, { location: e.target.value })}
                        className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-muted)] w-36"
                      />
                      <button
                        type="button"
                        onClick={() => duplicateScene(sc)}
                        title="Duplicar capítulo"
                        className="p-1 text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeScene(sc.id)}
                        className="p-1 text-[var(--ui-muted)] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Texto literario / Narración / Acotación..."
                    value={sc.script}
                    onChange={(e) => updateScene(sc.id, { script: e.target.value })}
                    className="w-full p-2.5 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)] leading-relaxed"
                  />
                  <div className="grid grid-cols-[160px_1fr] gap-2">
                    <input
                      type="text"
                      placeholder="Personaje / Voz"
                      value={sc.dialogueSpeaker || ""}
                      onChange={(e) => updateScene(sc.id, { dialogueSpeaker: e.target.value })}
                      className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-accent)]"
                    />
                    <input
                      type="text"
                      placeholder="Intervención / Diálogo clave..."
                      value={sc.dialogueLine || ""}
                      onChange={(e) => updateScene(sc.id, { dialogueLine: e.target.value })}
                      className="h-7 px-2 text-xs bg-[var(--ui-surface-2)] border border-[var(--ui-border)] rounded text-[var(--ui-ink)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "full" && (
          <div className="space-y-3 max-w-4xl">
            <div className="text-xs text-[var(--ui-muted)]">
              Edición de texto completo editable libremente o compilable desde los capítulos.
            </div>
            <textarea
              rows={22}
              value={
                narra.fullText ||
                narra.scenes
                  .map(
                    (s, i) =>
                      `CAPÍTULO ${s.chapter ?? i + 1}: ${s.title.toUpperCase()} (${s.location})\n${s.script}\n${
                        s.dialogueSpeaker ? `${s.dialogueSpeaker}: "${s.dialogueLine}"` : ""
                      }\n\n`
                  )
                  .join("")
              }
              onChange={(e) => updateNarra({ fullText: e.target.value })}
              className="w-full p-4 bg-[var(--ui-surface)] border border-[var(--ui-border)] rounded text-xs font-mono text-[var(--ui-ink)] leading-relaxed"
            />
          </div>
        )}
      </main>

      {/* Right Rail: Direct Bridges */}
      <aside className="border-l border-[var(--ui-border)] bg-[var(--ui-surface)] p-4 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ui-ink)]">
          Puentes de Producción
        </div>
        <p className="text-[11px] text-[var(--ui-muted)] leading-relaxed">
          Convierte esta obra literaria de {narra.scenes.length} capítulos ({stats.estimatedTime}) en producción multimedia sin recortes.
        </p>

        <button
          type="button"
          onClick={handleSendToVideoLong}
          className="w-full h-9 px-3 rounded bg-[var(--ui-accent)] hover:opacity-90 text-[var(--ui-accent-ink)] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Film className="w-3.5 h-3.5" /> Enviar a Vídeo Largo (TTS/WAV)
        </button>

        <button
          type="button"
          onClick={handleSendToCalicoForge}
          className="w-full h-9 px-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-accent)]/60 text-xs text-[var(--ui-ink)] font-medium flex items-center justify-center gap-2 cursor-pointer"
        >
          <Tv className="w-3.5 h-3.5 text-[var(--ui-accent)]" /> Adaptar a CalicoForge (Flash)
        </button>

        <button
          type="button"
          onClick={handleApplyToWebtoon}
          className="w-full h-9 px-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center justify-center gap-2 cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5" /> Enviar Capítulos a Webtoon
        </button>

        <button
          type="button"
          onClick={handleApplyToPixel2D}
          className="w-full h-9 px-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-border)] border border-[var(--ui-border)] text-xs text-[var(--ui-ink)] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Users className="w-3.5 h-3.5" /> Aplicar Diálogos a Pixel 2D
        </button>
      </aside>
    </div>
  );
}

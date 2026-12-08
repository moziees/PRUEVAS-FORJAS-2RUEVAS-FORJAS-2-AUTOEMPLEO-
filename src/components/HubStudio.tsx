import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Box,
  Calendar,
  Cpu,
  Download,
  Eye,
  FileText,
  Film,
  Gamepad2,
  GitBranch,
  Globe,
  Grid2x2,
  Image,
  Library,
  Music,
  Palette,
  Play,
  Search,
  Sparkles,
  Tv,
  Users,
  Zap,
} from "lucide-react";
import { GAME2D_GENRE_CATALOG, GAME3D_GENRE_CATALOG } from "../data/catalogs";
import { defaultGame3D, defaultPixel2D } from "../data/presets";
import { AI_PROVIDER_META } from "../engine/aiRouter";
import type {
  AiStudioSettings,
  Game3DMode,
  Pixel2DGameMode,
  PubliForgeProject,
  StudioMode,
} from "../types/studio";

interface HubStudioProps {
  project: PubliForgeProject;
  aiSettings: AiStudioSettings;
  onOpenAiModal: () => void;
  onNavigateStudio: (mode: StudioMode) => void;
  onLaunch3DMode: (mode: Game3DMode) => void;
  onLaunch2DMode: (mode: Pixel2DGameMode) => void;
  onOpenExport: () => void;
}

type HubCategory =
  | "Todos"
  | "Shooters & Acción"
  | "RPG & Aventura"
  | "Estrategia & Simulación"
  | "Arcade, Party & Móvil";

const HUB_CATEGORIES: HubCategory[] = [
  "Todos",
  "Shooters & Acción",
  "RPG & Aventura",
  "Estrategia & Simulación",
  "Arcade, Party & Móvil",
];

interface GenreTile {
  num: number;
  name: string;
  cat: Exclude<HubCategory, "Todos">;
  engineLabel: string;
  desc: string;
  targetStudio: StudioMode;
  mode3d?: Game3DMode;
  mode2d?: Pixel2DGameMode;
}

const FORTY_GENRES: GenreTile[] = [
  { num: 1, name: "Shooters (en general)", cat: "Shooters & Acción", engineLabel: "Motor 3D", desc: "Combate balístico 3D con selector de 4 armas y oleadas.", targetStudio: "ultraforge", mode3d: "fps" },
  { num: 2, name: "FPS (Primera persona)", cat: "Shooters & Acción", engineLabel: "Motor 3D", desc: "Cámara en primera persona, mira y arsenal táctico.", targetStudio: "ultraforge", mode3d: "fps" },
  { num: 3, name: "TPS (Tercera persona)", cat: "Shooters & Acción", engineLabel: "Motor 3D", desc: "Cámara sobre el hombro, coberturas y disparos dinámicos.", targetStudio: "ultraforge", mode3d: "tps" },
  { num: 4, name: "Battle Royale", cat: "Shooters & Acción", engineLabel: "Motor 3D", desc: "Tormenta que se cierra y último superviviente en pie.", targetStudio: "ultraforge", mode3d: "battle-royale" },
  { num: 5, name: "Looter Shooter", cat: "Shooters & Acción", engineLabel: "Motor 3D", desc: "Botín de armas por rareza (Común a Legendaria) y fuego.", targetStudio: "ultraforge", mode3d: "looter-shooter" },
  { num: 6, name: "Roguelike Looter Shooter", cat: "Shooters & Acción", engineLabel: "Motor 3D", desc: "Salas aleatorias con mejoras acumulables y tiroteo.", targetStudio: "ultraforge", mode3d: "roguelike-looter" },
  { num: 7, name: "MOBA", cat: "Estrategia & Simulación", engineLabel: "Motor 3D", desc: "3 carriles, torretas defensivas y destrucción del Nexo.", targetStudio: "ultraforge", mode3d: "moba" },
  { num: 8, name: "Acción", cat: "Shooters & Acción", engineLabel: "Motor 3D", desc: "Arena de combate intenso contra oleadas escalables.", targetStudio: "ultraforge", mode3d: "arena" },
  { num: 9, name: "Acción y aventura", cat: "RPG & Aventura", engineLabel: "Motor 3D", desc: "Puzzles, combate en tiempo real y exploración de templo.", targetStudio: "ultraforge", mode3d: "accion-aventura" },
  { num: 10, name: "Aventura", cat: "RPG & Aventura", engineLabel: "Motor 3D", desc: "Investigación de pistas, sospechosos y diálogos interactivos.", targetStudio: "ultraforge", mode3d: "aventura-grafica" },
  { num: 11, name: "RPG (Rol)", cat: "RPG & Aventura", engineLabel: "Motor 3D", desc: "Subida de nivel, experiencia XP, NPCs y jefe de zona.", targetStudio: "ultraforge", mode3d: "rpg" },
  { num: 12, name: "MMORPG", cat: "RPG & Aventura", engineLabel: "Motor 3D", desc: "Mundo abierto con otros aventureros, misiones y jefes.", targetStudio: "ultraforge", mode3d: "mmorpg" },
  { num: 13, name: "Sandbox / Mundo abierto", cat: "Estrategia & Simulación", engineLabel: "Motor 3D", desc: "Construye y mina bloques libremente en escenario abierto.", targetStudio: "ultraforge", mode3d: "construccion" },
  { num: 14, name: "Supervivencia (Survival)", cat: "Shooters & Acción", engineLabel: "Motor 3D", desc: "Resiste emboscadas en terrenos hostiles y gestiona salud.", targetStudio: "ultraforge", mode3d: "supervivencia" },
  { num: 15, name: "Survival Horror", cat: "RPG & Aventura", engineLabel: "Motor 3D", desc: "Linterna con batería limitada, niebla densa y criaturas.", targetStudio: "ultraforge", mode3d: "survival-horror" },
  { num: 16, name: "Deportes", cat: "Arcade, Party & Móvil", engineLabel: "Motor 3D", desc: "Estadio 3D con balón físico, golf, tenis, boxeo y skate.", targetStudio: "ultraforge", mode3d: "deportes" },
  { num: 17, name: "Carreras / Conducción", cat: "Arcade, Party & Móvil", engineLabel: "Motor 3D", desc: "5 circuitos 3D, derrape con turbo y tráfico en pista.", targetStudio: "ultraforge", mode3d: "carrera" },
  { num: 18, name: "Simulación", cat: "Estrategia & Simulación", engineLabel: "Motor 3D", desc: "Granja 3D, vuelo aéreo, submarino, tren y cocina caótica.", targetStudio: "ultraforge", mode3d: "simulacion" },
  { num: 19, name: "Estrategia", cat: "Estrategia & Simulación", engineLabel: "Motor 3D", desc: "Captura bases estratégicas y despliega torretas [E].", targetStudio: "ultraforge", mode3d: "estrategia" },
  { num: 20, name: "RTS (Tiempo real)", cat: "Estrategia & Simulación", engineLabel: "Motor 3D", desc: "Genera unidades aliadas y toma sectores en tiempo real.", targetStudio: "ultraforge", mode3d: "rts" },
  { num: 21, name: "Estrategia 4X", cat: "Estrategia & Simulación", engineLabel: "Motor 3D", desc: "Explora, expande, explota recursos y conquista hexágonos.", targetStudio: "ultraforge", mode3d: "estrategia-4x" },
  { num: 22, name: "Plataformas", cat: "Arcade, Party & Móvil", engineLabel: "Motor 3D", desc: "Doble salto, monedas flotantes y plataformas móviles.", targetStudio: "ultraforge", mode3d: "plataformas" },
  { num: 23, name: "Lucha (Fighting)", cat: "Shooters & Acción", engineLabel: "Motor 3D", desc: "Combate cuerpo a cuerpo en dojo con combos y bloqueos.", targetStudio: "ultraforge", mode3d: "lucha" },
  { num: 24, name: "Puzles / Rompecabezas", cat: "Arcade, Party & Móvil", engineLabel: "Motor 3D", desc: "Empuja cubos energéticos sobre placas activadoras.", targetStudio: "ultraforge", mode3d: "puzle" },
  { num: 25, name: "Juegos de fiesta (Party)", cat: "Arcade, Party & Móvil", engineLabel: "Forjas Party", desc: "Avatares personalizables, mascotas y minijuegos en sala.", targetStudio: "forjasparty" },
  { num: 26, name: "Casuales", cat: "Arcade, Party & Móvil", engineLabel: "Pixel 2D HD", desc: "Match-3 de gemas en cascada y arcades inmediatos 2D.", targetStudio: "pixel2d", mode2d: "match3" },
  { num: 27, name: "Juegos móviles (Mobile)", cat: "Arcade, Party & Móvil", engineLabel: "Pixel 2D HD", desc: "Runner adaptable con cruceta táctil integrada en pantalla.", targetStudio: "pixel2d", mode2d: "runner" },
  { num: 28, name: "Roguelike / Roguelite", cat: "RPG & Aventura", engineLabel: "Motor 3D", desc: "Mazmorras procedurales, cofres de botín y portal final.", targetStudio: "ultraforge", mode3d: "roguelike" },
  { num: 29, name: "Roguelike Deckbuilder", cat: "Estrategia & Simulación", engineLabel: "Pixel 2D HD", desc: "Combates por turnos con robo de cartas, escudo y combos.", targetStudio: "pixel2d", mode2d: "cards2d" },
  { num: 30, name: "Construcción de mazos", cat: "Estrategia & Simulación", engineLabel: "Motor 3D", desc: "Invocación táctica 3D por maná contra el líder rival.", targetStudio: "ultraforge", mode3d: "cartas" },
  { num: 31, name: "Novela visual", cat: "RPG & Aventura", engineLabel: "NarraForge", desc: "Escenas ramificadas, reparto de personajes y exportación.", targetStudio: "narraforge" },
  { num: 32, name: "Multijugador / eSports", cat: "Arcade, Party & Móvil", engineLabel: "Forjas Party", desc: "Duelo competitivo en sala por código y marcador en vivo.", targetStudio: "forjasparty" },
  { num: 33, name: "Multijugador en sofá", cat: "Arcade, Party & Móvil", engineLabel: "Motor 3D", desc: "Cooperativo local en mismo teclado (J1 WASD + J2 Flechas).", targetStudio: "ultraforge", mode3d: "couch-coop" },
  { num: 34, name: "Cooperativo", cat: "Estrategia & Simulación", engineLabel: "Motor 3D", desc: "Escuadrón con compañeros IA coordinados frente a objetivos.", targetStudio: "ultraforge", mode3d: "tactico" },
  { num: 35, name: "Terror", cat: "RPG & Aventura", engineLabel: "Motor 3D", desc: "Explora en penumbra con linterna y destruye 5 sellos.", targetStudio: "ultraforge", mode3d: "horror" },
  { num: 36, name: "Sigilo", cat: "RPG & Aventura", engineLabel: "Motor 3D", desc: "Evita conos de visión enemigos y hackea terminales.", targetStudio: "ultraforge", mode3d: "sigilo" },
  { num: 37, name: "Ritmo / Musicales", cat: "Arcade, Party & Móvil", engineLabel: "Pixel 2D HD", desc: "4 carriles musicales sincronizados y racha de combo.", targetStudio: "pixel2d", mode2d: "rhythm2d" },
  { num: 38, name: "Hack and slash", cat: "Shooters & Acción", engineLabel: "Motor 3D", desc: "Cortes encadenados, combos veloces y oleadas cuerpo a cuerpo.", targetStudio: "ultraforge", mode3d: "hack-slash" },
  { num: 39, name: "Metroidvania", cat: "RPG & Aventura", engineLabel: "Motor 3D", desc: "Mapa interconectado, llave maestra y salas secretas.", targetStudio: "ultraforge", mode3d: "metroidvania" },
  { num: 40, name: "Juegos de navegador", cat: "Arcade, Party & Móvil", engineLabel: "HTML Autónomo", desc: "Cualquier proyecto exportable a un único .HTML sin servidor.", targetStudio: "ultraforge", mode3d: "minijuegos" },
];

const STUDIO_MODULES: {
  id: StudioMode;
  title: string;
  desc: string;
  icon: typeof Gamepad2;
}[] = [
  { id: "forjasparty", title: "Forjas Party 3D", desc: "Avatares, mascotas y minijuegos en sala", icon: Users },
  { id: "ultraforge", title: "UltraForge 3D", desc: "64 géneros jugables y 7 agentes QA", icon: Gamepad2 },
  { id: "scene3d", title: "Estudio 3D", desc: "Modelador paramétrico OBJ / STL / HTML", icon: Box },
  { id: "pixel2d", title: "Pixel 2D HD", desc: "24 motores 2D estilo años 2000", icon: Grid2x2 },
  { id: "artforge", title: "ArtForge Sprites", desc: "Editor pixel art multiperspectiva", icon: Palette },
  { id: "graphic", title: "Forja Gráfica", desc: "Carruseles, portadas y edición visual", icon: Image },
  { id: "video", title: "Reels y Vídeo", desc: "Timeline multipista, TTS y WebM", icon: Film },
  { id: "campaign", title: "Campaña & Presets", desc: "Generación integral asistida con IA", icon: Sparkles },
  { id: "webtoon", title: "Webtoon & Cómic", desc: "Viñetas verticales y lector animado", icon: BookOpen },
  { id: "narraforge", title: "NarraForge", desc: "Novelas, teatro y novela visual", icon: FileText },
  { id: "mundoforge", title: "MundoForge", desc: "Enciclopedia de universo y lore", icon: Globe },
  { id: "calicoforge", title: "CalicoForge Flash", desc: "Series 2D vectoriales con lip-sync", icon: Zap },
  { id: "musica", title: "Música & Beats", desc: "Secuenciador 8 bancos y WAV puro", icon: Music },
  { id: "tiempoforge", title: "Calendario", desc: "Hojas de ruta y exportación .ICS", icon: Calendar },
  { id: "motorforge", title: "WebApps", desc: "Calculadoras, quiz y guías HTML", icon: Cpu },
  { id: "oficioforge", title: "Documentos", desc: "Presupuestos, facturas y contratos", icon: Tv },
  { id: "ojos", title: "Revisión QA", desc: "Comparador visual y contraste WCAG", icon: Eye },
  { id: "gitforge", title: "Versiones", desc: "Snapshots y comparativa de proyecto", icon: GitBranch },
  { id: "library", title: "Bibliotecas", desc: "Prefabs 3D, sprites, stamps, loops y lore", icon: Library },
];

export function HubStudio({
  project,
  aiSettings,
  onOpenAiModal,
  onNavigateStudio,
  onLaunch3DMode,
  onLaunch2DMode,
  onOpenExport,
}: HubStudioProps) {
  const [catFilter, setCatFilter] = useState<HubCategory>("Todos");
  const [search, setSearch] = useState("");

  const filteredGenres = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FORTY_GENRES.filter((g) => {
      if (catFilter !== "Todos" && g.cat !== catFilter) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.desc.toLowerCase().includes(q) ||
        g.engineLabel.toLowerCase().includes(q)
      );
    });
  }, [catFilter, search]);

  const handleLaunchGenre = (tile: GenreTile) => {
    if (tile.mode3d) {
      onLaunch3DMode(tile.mode3d);
    } else if (tile.mode2d) {
      onLaunch2DMode(tile.mode2d);
    } else {
      onNavigateStudio(tile.targetStudio);
    }
  };

  const active3dTitle = project.scene3d?.gameSpec?.title || defaultGame3D().title;
  const active2dTitle = project.pixel2d?.title || defaultPixel2D().title;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[var(--ui-bg)] text-[var(--ui-ink)] p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Hero Header */}
        <section className="p-6 rounded-lg bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="text-[11px] font-mono uppercase tracking-widest text-[var(--ui-accent)]">
              FORJAS · MAR DE VIDRIO MULTI-IA (GOOGLE GEMINI #1 + LOCAL + GPT + CLAUDE)
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Crea videojuegos completos, webs comerciales, obras digitales y packs de autoempleo
            </h1>
            <p className="text-[13px] text-[var(--ui-muted)] leading-relaxed">
              Con Google Gemini en prioridad #1, respaldo automático con GPT / Claude y soporte local (Ollama / LM Studio)
              para producir juegos 2D/3D, portfolios HTML, presupuestos con IVA/IRPF, vídeo, música WAV y libros autónomos.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAiModal}
              className="h-9 px-4 rounded-md bg-[var(--ui-surface-2)] border border-[var(--ui-accent)] text-[var(--ui-accent)] text-[12px] font-semibold flex items-center gap-2 cursor-pointer hover:opacity-90"
            >
              <Cpu className="w-3.5 h-3.5" />
              Multi-IA ({AI_PROVIDER_META[aiSettings.provider].badge})
            </button>
            <a
              href="/assets/aistudio/Mar_de_Vidrio_29b97d46.html"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3.5 rounded-md bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] text-[12px] font-medium flex items-center gap-1.5 hover:border-[var(--ui-accent)]"
            >
              <Globe className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
              Mar de Vidrio
            </a>
            <button
              type="button"
              onClick={() => onNavigateStudio("campaign")}
              className="h-9 px-4 rounded-md bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-[12px] font-semibold flex items-center gap-2 cursor-pointer hover:opacity-90"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Pack Autoempleo & IA
            </button>
            <button
              type="button"
              onClick={() => onNavigateStudio("forjasparty")}
              className="h-9 px-4 rounded-md bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] text-[12px] font-medium flex items-center gap-2 cursor-pointer hover:border-[var(--ui-accent)]"
            >
              <Play className="w-3.5 h-3.5" />
              Forjas Party 3D
            </button>
            <button
              type="button"
              onClick={() => onNavigateStudio("ultraforge")}
              className="h-9 px-4 rounded-md bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] text-[12px] font-medium flex items-center gap-2 cursor-pointer hover:border-[var(--ui-accent)]"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              Motor 3D ({active3dTitle})
            </button>
            <button
              type="button"
              onClick={() => onNavigateStudio("pixel2d")}
              className="h-9 px-4 rounded-md bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] text-[12px] font-medium flex items-center gap-2 cursor-pointer hover:border-[var(--ui-accent)]"
            >
              <Grid2x2 className="w-3.5 h-3.5" />
              Pixel 2D ({active2dTitle})
            </button>
            <button
              type="button"
              onClick={() => onNavigateStudio("library")}
              className="h-9 px-3.5 rounded-md bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-ink)] hover:border-[var(--ui-accent)] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Library className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
              Bibliotecas
            </button>
            <button
              type="button"
              onClick={onOpenExport}
              className="h-9 px-3.5 rounded-md bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar
            </button>
          </div>
        </section>

        {/* Studio KPI Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Motores 3D Jugables", value: `${GAME3D_GENRE_CATALOG.length} Kits / 64 Modos` },
            { label: "Motores 2D HD", value: `${GAME2D_GENRE_CATALOG.length} Géneros` },
            { label: "Géneros Destacados", value: "40 / 40 Cubiertos" },
            { label: "Estudios Integrados", value: "18 Módulos" },
            { label: "Salida Autónoma", value: "HTML · ZIP · WebM" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="p-3.5 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)]"
            >
              <div className="text-[11px] text-[var(--ui-muted)]">{kpi.label}</div>
              <div className="font-mono-num text-[15px] font-semibold mt-1 text-[var(--ui-ink)]">
                {kpi.value}
              </div>
            </div>
          ))}
        </section>

        {/* 40 Highlighted Genres Interactive Launcher */}
        <section className="space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="font-display text-[17px] font-bold">
                40 Géneros y Subgéneros Destacados
              </h2>
              <p className="text-[12px] text-[var(--ui-muted)]">
                Haz clic en cualquier género para cargar su motor, escenario propio y empezar a jugar o editar al instante.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--ui-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar entre 40 géneros..."
                  className="h-8 pl-8 pr-3 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[12px] text-[var(--ui-ink)] placeholder:text-[var(--ui-muted)] focus:outline-none focus:border-[var(--ui-accent)]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {HUB_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`h-7 px-3 rounded text-[11px] font-medium border cursor-pointer transition-colors ${
                  catFilter === cat
                    ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] border-[var(--ui-accent)] font-semibold"
                    : "bg-[var(--ui-surface)] border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {filteredGenres.map((tile) => (
              <button
                key={tile.num}
                type="button"
                onClick={() => handleLaunchGenre(tile)}
                className="p-3.5 rounded-md bg-[var(--ui-surface)] hover:bg-[var(--ui-surface-2)] border border-[var(--ui-border)] hover:border-[var(--ui-accent)] text-left flex flex-col justify-between gap-2 transition-colors cursor-pointer"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[10px] text-[var(--ui-accent)] font-semibold">
                      #{String(tile.num).padStart(2, "0")} · {tile.engineLabel}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--ui-muted)] shrink-0" />
                  </div>
                  <div className="text-[13px] font-semibold text-[var(--ui-ink)] leading-snug">
                    {tile.name}
                  </div>
                  <p className="text-[11px] text-[var(--ui-muted)] leading-relaxed">
                    {tile.desc}
                  </p>
                </div>
                <div className="text-[10px] font-mono text-[var(--ui-muted)] pt-1 border-t border-[var(--ui-border)]">
                  {tile.cat}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 18 Studio Modules Directory */}
        <section className="space-y-3 pt-2 border-t border-[var(--ui-border)]">
          <div>
            <h2 className="font-display text-[17px] font-bold">
              Todos los Estudios Integrados (18 Herramientas)
            </h2>
            <p className="text-[12px] text-[var(--ui-muted)]">
              Todo conectado bajo un mismo proyecto: sprites, narrativa, música WAV, vídeo y juegos.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {STUDIO_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigateStudio(mod.id)}
                  className="p-3 rounded-md bg-[var(--ui-surface)] hover:bg-[var(--ui-surface-2)] border border-[var(--ui-border)] hover:border-[var(--ui-accent)] text-left space-y-1.5 transition-colors cursor-pointer"
                >
                  <Icon className="w-4 h-4 text-[var(--ui-accent)]" />
                  <div className="text-[12px] font-semibold text-[var(--ui-ink)] truncate">
                    {mod.title}
                  </div>
                  <div className="text-[10px] text-[var(--ui-muted)] leading-snug">
                    {mod.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

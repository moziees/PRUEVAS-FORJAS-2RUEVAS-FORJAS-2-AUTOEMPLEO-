import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Copy,
  Crown,
  Download,
  Gamepad2,
  Heart,
  Link2,
  ListChecks,
  Lock,
  MessageCircle,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { STARTER_UNLOCKED_ITEMS, defaultForjasParty } from "../data/presets";
import {
  FORJAS_LOBBY_THEMES,
  FORJAS_PARTY_BOTS,
  FORJAS_PARTY_PORTALS,
  ForjasAvatarPreviewRuntime,
  ForjasPartyLobbyRuntime,
  buildStandaloneForjasPartyHtml,
  type ForjasPartyPortal,
  type LobbyEmoteType,
  type LobbyProximitySnapshot,
  type RemoteLobbyPlayer,
} from "../engine/forjasParty3d";
import {
  ForjasPartyGameRuntime,
  type ForjasGameHudSnapshot,
} from "../engine/forjasPartyGames3d";
import type {
  ForjasLobbyThemeId,
  ForjasPartyState,
  PubliForgeProject,
} from "../types/studio";

interface ForjasParty3DStudioProps {
  project: PubliForgeProject;
  onUpdateProject: (
    updater: (prev: PubliForgeProject) => PubliForgeProject,
    recordHistory?: boolean
  ) => void;
  initialRoomCode?: string;
}

type PartyView = "lobby" | "avatar" | "playing" | "ranking";
type DrawerTab = "portals" | "room";

interface ChatMessage {
  id: string;
  playerId: string;
  name: string;
  text: string;
  at: number;
}

interface PortalInviteBanner {
  fromName: string;
  portalId: string;
  portalTitle: string;
}

const STYLE_PALETTES = [
  { label: "Rosa Pastel", armor: "#F472B6", accent: "#FDE047", visor: "#38BDF8" },
  { label: "Lavanda Pop", armor: "#A855F7", accent: "#F9A8D4", visor: "#22D3EE" },
  { label: "Champán Glam", armor: "#FDE68A", accent: "#EC4899", visor: "#F43F5E" },
  { label: "Cielo Cozy", armor: "#60A5FA", accent: "#FBBF24", visor: "#A7F3D0" },
  { label: "Obsidiana", armor: "#1E2534", accent: "#EAB308", visor: "#38BDF8" },
  { label: "Ciber Cian", armor: "#0F1C2E", accent: "#22D3EE", visor: "#F472B6" },
  { label: "Carmesí Ninja", armor: "#991B1B", accent: "#FACC15", visor: "#EF4444" },
  { label: "Verde Táctico", armor: "#166534", accent: "#A3E635", visor: "#2DD4BF" },
];

const SKIN_TONES = ["#FBE3D3", "#F5C6A5", "#E7B494", "#D2996C", "#9E6B4B", "#6B442C"];
const HAIR_COLORS = ["#2B1B17", "#4A2C2A", "#B45309", "#FACC15", "#EC4899", "#8B5CF6", "#38BDF8", "#F8FAFC"];

const SHOP_PRICES: Record<string, number> = {
  "style:glam": 120,
  "style:ninja": 140,
  "style:cyber-coat": 150,
  "style:suit": 130,
  "style:knight": 180,
  "hair:long-waves": 90,
  "hair:twin-buns": 110,
  "hair:mohawk": 100,
  "hair:afro": 100,
  "hair:samurai-bun": 120,
  "hair:cap-hair": 80,
  "acc:cat-ears": 120,
  "acc:headphones": 130,
  "acc:tiara": 180,
  "acc:beanie": 90,
  "acc:horns": 140,
  "acc:wings": 200,
  "acc:katana": 170,
  "acc:visor-shades": 130,
  "pet:bunny": 140,
  "pet:fox": 150,
  "pet:wolf": 160,
  "pet:panda": 160,
  "pet:robo-pup": 180,
  "pet:owl": 170,
  "pet:dragon": 240,
  "pet:star-drone": 220,
};

function makeRandomRoomCode(): string {
  const words = ["ROSA", "LUNA", "FLOR", "BRISA", "CIELO", "NEON"];
  const w = words[Math.floor(Math.random() * words.length)];
  const n = Math.floor(10 + Math.random() * 89);
  return `${w}${n}`;
}

export function ForjasParty3DStudio({
  project,
  onUpdateProject,
  initialRoomCode,
}: ForjasParty3DStudioProps) {
  const party = project.forjasParty ?? defaultForjasParty();
  const unlockedSet = useMemo(
    () => new Set([...STARTER_UNLOCKED_ITEMS, ...(party.unlockedItems ?? [])]),
    [party.unlockedItems]
  );

  const [view, setView] = useState<PartyView>("lobby");
  const [activePortal, setActivePortal] = useState<ForjasPartyPortal>(
    FORJAS_PARTY_PORTALS[0]
  );
  const [cupActive, setCupActive] = useState(false);
  const [cupStep, setCupStep] = useState(0);
  const [showPortalDrawer, setShowPortalDrawer] = useState(true);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>(initialRoomCode ? "room" : "portals");
  const [previewAnim, setPreviewAnim] = useState<LobbyEmoteType>("idle");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [lastReward, setLastReward] = useState<{
    portalTitle: string;
    gained: number;
    won: boolean;
  } | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [shopFeedback, setShopFeedback] = useState("");

  // Real-time WebSocket Multiplayer Room state
  const [roomInput, setRoomInput] = useState(initialRoomCode || makeRandomRoomCode());
  const [connectedRoom, setConnectedRoom] = useState<string | null>(null);
  const [connectingRoom, setConnectingRoom] = useState(false);
  const [selfSocketId, setSelfSocketId] = useState("");
  const [remotePlayers, setRemotePlayers] = useState<RemoteLobbyPlayer[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [portalInvite, setPortalInvite] = useState<PortalInviteBanner | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  const [prox, setProx] = useState<LobbyProximitySnapshot>({
    nearPortal: null,
    playerX: 0,
    playerZ: 6.5,
    fps: 60,
  });

  const [gameHud, setGameHud] = useState<ForjasGameHudSnapshot>({
    gameId: 1,
    title: FORJAS_PARTY_PORTALS[0].title,
    score: 0,
    progressText: "En curso",
    timerText: "--",
    statusText: FORJAS_PARTY_PORTALS[0].objective,
    controlsHint: FORJAS_PARTY_PORTALS[0].controlsHint,
    showDpad: false,
    actions: [],
    choices: [],
    textInputPrompt: null,
    state: "playing",
    fps: 60,
  });

  const lobbyWrapRef = useRef<HTMLDivElement | null>(null);
  const lobbyHostRef = useRef<HTMLDivElement | null>(null);
  const lobbyRuntimeRef = useRef<ForjasPartyLobbyRuntime | null>(null);

  const avatarWrapRef = useRef<HTMLDivElement | null>(null);
  const avatarHostRef = useRef<HTMLDivElement | null>(null);
  const avatarRuntimeRef = useRef<ForjasAvatarPreviewRuntime | null>(null);

  const gameWrapRef = useRef<HTMLDivElement | null>(null);
  const gameHostRef = useRef<HTMLDivElement | null>(null);
  const gameRuntimeRef = useRef<ForjasPartyGameRuntime | null>(null);
  const prevGameStateRef = useRef<"playing" | "won" | "dead">("playing");
  const activePortalRef = useRef<ForjasPartyPortal>(FORJAS_PARTY_PORTALS[0]);
  activePortalRef.current = activePortal;

  const wsRef = useRef<WebSocket | null>(null);
  const selfIdRef = useRef<string>(`p_${Math.random().toString(36).slice(2, 9)}`);
  const partyRef = useRef(party);
  partyRef.current = party;

  const patchParty = useCallback(
    (patch: Partial<ForjasPartyState>, recordHistory = false) => {
      onUpdateProject(
        (prev) => ({
          ...prev,
          forjasParty: {
            ...(prev.forjasParty ?? defaultForjasParty()),
            ...patch,
          },
        }),
        recordHistory
      );
    },
    [onUpdateProject]
  );

  const selectCosmetic = (itemKey: string, patch: Partial<ForjasPartyState>) => {
    if (unlockedSet.has(itemKey)) {
      setShopFeedback("");
      patchParty(patch, true);
      return;
    }
    const cost = SHOP_PRICES[itemKey] ?? 100;
    if ((party.points || 0) < cost) {
      setShopFeedback(`Necesitas ${cost} PTS para desbloquear este estilo (tienes ${party.points || 0} PTS). ¡Juega un portal 3D para ganar puntos!`);
      return;
    }
    setShopFeedback(`¡Desbloqueado por ${cost} PTS!`);
    patchParty(
      {
        ...patch,
        points: (party.points || 0) - cost,
        unlockedItems: [...Array.from(unlockedSet), itemKey],
      },
      true
    );
  };

  const leaderboard = useMemo(() => {
    const entries = [
      {
        id: "player",
        name: party.playerName || "ESTRELLA FORJA",
        points: party.points || 0,
        accentColor: party.accentColor,
        isPlayer: true,
        badge: `${party.completedPortalIds.length}/22 Portales`,
      },
      ...FORJAS_PARTY_BOTS.map((b) => ({
        id: b.id,
        name: b.name,
        points: b.baseScore,
        accentColor: b.accentColor,
        isPlayer: false,
        badge: "Tripulación IA",
      })),
    ];
    return entries.sort((a, b) => b.points - a.points);
  }, [party.playerName, party.points, party.accentColor, party.completedPortalIds.length]);

  const playerRank = leaderboard.findIndex((e) => e.isPlayer) + 1;

  const launchPortalGame = (portal: ForjasPartyPortal, fromCup = false) => {
    setCupActive(fromCup);
    setActivePortal(portal);
    setLastReward(null);
    prevGameStateRef.current = "playing";
    setPortalInvite(null);
    setView("playing");
  };

  const startForjasCup = () => {
    setCupStep(0);
    launchPortalGame(FORJAS_PARTY_PORTALS[0], true);
  };

  // Real-time WebSocket Room Connection
  const connectToRoom = useCallback((codeRaw: string) => {
    const cleanCode = codeRaw.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 12) || makeRandomRoomCode();
    setRoomInput(cleanCode);
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnectingRoom(true);
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/party`);
    wsRef.current = ws;

    ws.onopen = () => {
      const p = partyRef.current;
      ws.send(
        JSON.stringify({
          type: "room:join",
          roomCode: cleanCode,
          player: {
            id: selfIdRef.current,
            name: p.playerName || "ESTRELLA FORJA",
            avatar: {
              armorColor: p.armorColor,
              accentColor: p.accentColor,
              visorColor: p.visorColor,
              finish: p.finish,
              crestStyle: p.crestStyle,
              backpackStyle: p.backpackStyle,
              avatarStyle: p.avatarStyle,
              headStyle: p.headStyle,
              facePreset: p.facePreset,
              facialHair: p.facialHair,
              skinColor: p.skinColor,
              hairStyle: p.hairStyle,
              hairColor: p.hairColor,
              accessory: p.accessory,
              petKind: p.petKind,
            },
          },
        })
      );
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        const type = String(msg.type || "");
        if (type === "room:state") {
          setConnectingRoom(false);
          setConnectedRoom(String(msg.roomCode || cleanCode));
          setSelfSocketId(String(msg.selfId || selfIdRef.current));
          const list = Array.isArray(msg.players) ? (msg.players as RemoteLobbyPlayer[]) : [];
          setRemotePlayers(list);
          if (Array.isArray(msg.chatHistory)) {
            setChatMessages(msg.chatHistory as ChatMessage[]);
          }
        } else if (type === "player:joined") {
          const joined = msg.player as RemoteLobbyPlayer;
          setRemotePlayers((prev) => [...prev.filter((x) => x.id !== joined.id), joined]);
        } else if (type === "player:updated") {
          const upd = msg.player as RemoteLobbyPlayer;
          setRemotePlayers((prev) => prev.map((x) => (x.id === upd.id ? upd : x)));
        } else if (type === "player:moved") {
          const pid = String(msg.playerId || "");
          setRemotePlayers((prev) =>
            prev.map((x) =>
              x.id === pid
                ? {
                    ...x,
                    x: Number(msg.x) || 0,
                    y: Number(msg.y) || 0,
                    z: Number(msg.z) || 0,
                    yaw: Number(msg.yaw) || 0,
                    moving: Boolean(msg.moving),
                    emote: String(msg.emote || "idle"),
                  }
                : x
            )
          );
        } else if (type === "player:emoted") {
          const pid = String(msg.playerId || "");
          const emote = String(msg.emote || "wave");
          setRemotePlayers((prev) =>
            prev.map((x) => (x.id === pid ? { ...x, emote } : x))
          );
        } else if (type === "player:left") {
          const pid = String(msg.playerId || "");
          setRemotePlayers((prev) => prev.filter((x) => x.id !== pid));
        } else if (type === "chat:message") {
          const m = msg.message as ChatMessage;
          setChatMessages((prev) => [...prev.slice(-39), m]);
          const isSelf = m.playerId === selfIdRef.current;
          lobbyRuntimeRef.current?.showFloatingBubble(isSelf ? "self" : m.playerId, m.text);
        } else if (type === "portal:invited") {
          setPortalInvite({
            fromName: String(msg.fromName || "Amiga"),
            portalId: String(msg.portalId || ""),
            portalTitle: String(msg.portalTitle || "Portal 3D"),
          });
        }
      } catch {
        // Ignore malformed packets
      }
    };

    ws.onclose = () => {
      setConnectingRoom(false);
      setConnectedRoom(null);
      setRemotePlayers([]);
    };

    ws.onerror = () => {
      setConnectingRoom(false);
    };
  }, []);

  const disconnectRoom = () => {
    wsRef.current?.close();
    wsRef.current = null;
    setConnectedRoom(null);
    setRemotePlayers([]);
  };

  useEffect(() => {
    if (initialRoomCode) {
      connectToRoom(initialRoomCode);
    }
    return () => {
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [initialRoomCode, connectToRoom]);

  // Broadcast avatar edits to connected friends
  useEffect(() => {
    if (!connectedRoom || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: "player:avatar",
        name: party.playerName,
        avatar: {
          armorColor: party.armorColor,
          accentColor: party.accentColor,
          visorColor: party.visorColor,
          finish: party.finish,
          crestStyle: party.crestStyle,
          backpackStyle: party.backpackStyle,
          avatarStyle: party.avatarStyle,
          headStyle: party.headStyle,
          facePreset: party.facePreset,
          facialHair: party.facialHair,
          skinColor: party.skinColor,
          hairStyle: party.hairStyle,
          hairColor: party.hairColor,
          accessory: party.accessory,
          petKind: party.petKind,
        },
      })
    );
  }, [
    connectedRoom,
    party.playerName,
    party.armorColor,
    party.accentColor,
    party.visorColor,
    party.finish,
    party.crestStyle,
    party.backpackStyle,
    party.avatarStyle,
    party.headStyle,
    party.facePreset,
    party.facialHair,
    party.skinColor,
    party.hairStyle,
    party.hairColor,
    party.accessory,
    party.petKind,
  ]);

  const sendChatMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "chat:send", text }));
    } else {
      lobbyRuntimeRef.current?.showFloatingBubble("self", text);
      setChatMessages((prev) => [
        ...prev.slice(-29),
        {
          id: `local_${Date.now()}`,
          playerId: selfIdRef.current,
          name: party.playerName || "TÚ",
          text,
          at: Date.now(),
        },
      ]);
    }
    setChatInput("");
  };

  const triggerEmote = (emote: LobbyEmoteType) => {
    lobbyRuntimeRef.current?.triggerLocalEmote(emote);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: "player:emote", emote }));
    }
  };

  const sendPortalInvite = (portal: ForjasPartyPortal) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: "portal:invite",
        portalId: portal.id,
        portalTitle: portal.title,
      })
    );
  };

  const copyRoomLink = () => {
    const code = connectedRoom || roomInput;
    const url = `${window.location.origin}${window.location.pathname}?mode=forjasparty&room=${encodeURIComponent(code)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopySuccess(true);
    window.setTimeout(() => setCopySuccess(false), 2200);
  };

  // 1. Mount / manage 3D Plaza Lobby Runtime
  useEffect(() => {
    if (view !== "lobby") {
      lobbyRuntimeRef.current?.destroy();
      lobbyRuntimeRef.current = null;
      return;
    }
    const host = lobbyHostRef.current;
    const wrap = lobbyWrapRef.current;
    if (!host || !wrap) return;

    const rt = new ForjasPartyLobbyRuntime(host, party, {
      onProximity: (snap) => setProx(snap),
      onSelectPortal: (portal, launchNow) => {
        if (launchNow) {
          launchPortalGame(portal, false);
        } else {
          setActivePortal(portal);
        }
      },
      onLocalMove: (move) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "player:move", ...move }));
        }
      },
    });
    lobbyRuntimeRef.current = rt;

    const ro = new ResizeObserver(() => {
      const r = wrap.getBoundingClientRect();
      rt.resize(r.width, r.height);
    });
    ro.observe(wrap);

    return () => {
      ro.disconnect();
      rt.destroy();
      if (lobbyRuntimeRef.current === rt) lobbyRuntimeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  // Sync live avatar, theme & portals into Lobby
  useEffect(() => {
    if (view === "lobby" && lobbyRuntimeRef.current) {
      lobbyRuntimeRef.current.updatePlayerState(party);
    }
  }, [
    view,
    party.playerName,
    party.armorColor,
    party.accentColor,
    party.visorColor,
    party.finish,
    party.crestStyle,
    party.backpackStyle,
    party.avatarStyle,
    party.headStyle,
    party.skinColor,
    party.hairStyle,
    party.hairColor,
    party.accessory,
    party.petKind,
    party.lobbyTheme,
    party.completedPortalIds.length,
  ]);

  // Sync WebSocket remote players into 3D Lobby
  useEffect(() => {
    if (view === "lobby" && lobbyRuntimeRef.current) {
      lobbyRuntimeRef.current.syncRemotePlayers(remotePlayers, selfSocketId || selfIdRef.current);
    }
  }, [view, remotePlayers, selfSocketId]);

  // 2. Mount / manage 3D Avatar Turntable Runtime
  useEffect(() => {
    if (view !== "avatar") {
      avatarRuntimeRef.current?.destroy();
      avatarRuntimeRef.current = null;
      return;
    }
    const host = avatarHostRef.current;
    const wrap = avatarWrapRef.current;
    if (!host || !wrap) return;

    const rt = new ForjasAvatarPreviewRuntime(host, party);
    rt.setPreviewAnim(previewAnim);
    avatarRuntimeRef.current = rt;

    const ro = new ResizeObserver(() => {
      const r = wrap.getBoundingClientRect();
      rt.resize(r.width, r.height);
    });
    ro.observe(wrap);

    return () => {
      ro.disconnect();
      rt.destroy();
      if (avatarRuntimeRef.current === rt) avatarRuntimeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => {
    if (view === "avatar" && avatarRuntimeRef.current) {
      avatarRuntimeRef.current.updateAvatar(party);
    }
  }, [
    view,
    party.armorColor,
    party.accentColor,
    party.visorColor,
    party.finish,
    party.crestStyle,
    party.backpackStyle,
    party.avatarStyle,
    party.headStyle,
    party.skinColor,
    party.hairStyle,
    party.hairColor,
    party.accessory,
    party.petKind,
    party.lobbyTheme,
  ]);

  useEffect(() => {
    if (view === "avatar" && avatarRuntimeRef.current) {
      avatarRuntimeRef.current.setPreviewAnim(previewAnim);
    }
  }, [view, previewAnim]);

  // 3. Mount / manage Real Three.js 3D Mini-Game Runtime
  useEffect(() => {
    if (view !== "playing") {
      gameRuntimeRef.current?.destroy();
      gameRuntimeRef.current = null;
      return;
    }
    const host = gameHostRef.current;
    const wrap = gameWrapRef.current;
    if (!host || !wrap) return;

    const rt = new ForjasPartyGameRuntime(
      host,
      activePortal,
      party,
      soundEnabled,
      (snap) => setGameHud(snap)
    );
    const rect = wrap.getBoundingClientRect();
    rt.resize(rect.width, rect.height);
    prevGameStateRef.current = "playing";
    gameRuntimeRef.current = rt;

    const ro = new ResizeObserver(() => {
      const r = wrap.getBoundingClientRect();
      rt.resize(r.width, r.height);
    });
    ro.observe(wrap);

    return () => {
      ro.disconnect();
      rt.destroy();
      if (gameRuntimeRef.current === rt) gameRuntimeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, activePortal.id]);

  useEffect(() => {
    if (view !== "playing" || !gameRuntimeRef.current) return;
    gameRuntimeRef.current.setSoundEnabled(soundEnabled);
  }, [view, soundEnabled]);

  // Award points & record portal conquest when 3D match ends
  useEffect(() => {
    if (view !== "playing") return;
    if (gameHud.state === prevGameStateRef.current) return;
    prevGameStateRef.current = gameHud.state;

    const p = activePortalRef.current;
    if (gameHud.state === "won") {
      const gained = p.rewardPoints + Math.round(gameHud.score * 0.25);
      const nextCompleted = party.completedPortalIds.includes(p.id)
        ? party.completedPortalIds
        : [...party.completedPortalIds, p.id];
      const prevBest = party.bestScores[p.id] ?? 0;
      const totalMatch = gained + gameHud.score;
      patchParty(
        {
          points: (party.points || 0) + gained,
          completedPortalIds: nextCompleted,
          bestScores: {
            ...party.bestScores,
            [p.id]: Math.max(prevBest, totalMatch),
          },
        },
        true
      );
      setLastReward({ portalTitle: p.title, gained, won: true });
    } else if (gameHud.state === "dead") {
      setLastReward({ portalTitle: p.title, gained: 0, won: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameHud.state, view]);

  const handleExportStandalone = () => {
    const html = buildStandaloneForjasPartyHtml(party);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "forjas-party-3d.html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMsg("Exportado forjas-party-3d.html (Plaza 3D + 22 Juegos WebGL autónomos).");
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--ui-bg)] text-[var(--ui-ink)]">
      {/* Studio Sub-Header */}
      <div className="h-12 px-5 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] flex items-center justify-between gap-4 shrink-0 overflow-x-auto">
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <span className="px-2 py-0.5 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-[10px] font-mono font-bold tracking-wider">
            FORJAS PARTY 3D
          </span>
          <span className="text-[12px] font-medium truncate">
            {party.playerName || "ESTRELLA FORJA"}
          </span>
          <span className="text-[11px] font-mono font-bold text-[var(--ui-accent)] whitespace-nowrap">
            {party.points} PTS
          </span>
          <span className="text-[11px] font-mono text-[var(--ui-muted)] whitespace-nowrap">
            #{playerRank} · {party.completedPortalIds.length}/22 Portales
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(
            [
              { id: "lobby", label: "Plaza 3D", icon: Gamepad2 },
              { id: "avatar", label: "Estilo & Boutique", icon: UserCheck },
              { id: "ranking", label: "Ranking & Exportar", icon: Trophy },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`h-8 px-3 rounded text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-semibold"
                    : "bg-[var(--ui-surface-2)] text-[var(--ui-ink)] hover:opacity-90 border border-[var(--ui-border)]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={startForjasCup}
            className="h-8 px-3 rounded text-[12px] font-semibold bg-[#EC4899] hover:bg-[#F472B6] text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Crown className="w-3.5 h-3.5" />
            Copa Forjas (22)
          </button>

          <button
            type="button"
            onClick={handleExportStandalone}
            className="h-8 px-3 rounded text-[12px] font-medium bg-[var(--ui-surface-2)] hover:opacity-90 border border-[var(--ui-border)] text-[var(--ui-ink)] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
            Exportar .HTML
          </button>
        </div>
      </div>

      {/* Main Content */}
      {view === "lobby" && (
        <div className="flex-1 flex min-h-0 relative">
          {/* 3D WebGL Plaza Viewport */}
          <div ref={lobbyWrapRef} className="flex-1 relative min-w-0 bg-[#1B132B] overflow-hidden">
            <div ref={lobbyHostRef} className="w-full h-full" />

            {/* Clean Top-Left Controls Badge */}
            <div className="absolute top-3 left-3 px-3 py-2 rounded-md bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-muted)] flex items-center gap-3 pointer-events-none">
              <span>
                <strong className="text-[var(--ui-accent)]">WASD</strong> Mover ·{" "}
                <strong className="text-[var(--ui-accent)]">Espacio</strong> Saltar ·{" "}
                <strong className="text-[var(--ui-accent)]">Arrastrar</strong> Cámara ·{" "}
                <strong className="text-[var(--ui-accent)]">Clic</strong> Portal
              </span>
              <span className="font-mono">{prox.fps} FPS</span>
            </div>

            {/* Plaza 3D Atmosphere Theme Switcher */}
            <div className="absolute top-14 left-3 flex flex-wrap items-center gap-1.5 max-w-[440px]">
              {(Object.keys(FORJAS_LOBBY_THEMES) as ForjasLobbyThemeId[]).map((tid) => {
                const th = FORJAS_LOBBY_THEMES[tid];
                const active = (party.lobbyTheme || "pastel-plaza") === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => patchParty({ lobbyTheme: tid }, true)}
                    className={`h-7 px-2.5 rounded text-[11px] font-medium border cursor-pointer transition-colors ${
                      active
                        ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] border-transparent font-bold"
                        : "bg-[var(--ui-surface)] text-[var(--ui-ink)] border-[var(--ui-border)] hover:border-[var(--ui-accent)]"
                    }`}
                  >
                    {th.label}
                  </button>
                );
              })}
            </div>

            {/* Portal Invite Banner from Friends */}
            {portalInvite && (
              <div className="absolute top-14 right-4 max-w-xs p-3 rounded-lg bg-[var(--ui-surface)] border-2 border-[#EC4899] shadow-xl z-20 space-y-2">
                <div className="text-[11px] font-semibold text-[#EC4899]">
                  Invitación de {portalInvite.fromName}
                </div>
                <div className="text-[12px] text-[var(--ui-ink)]">
                  ¡Únete a <strong>{portalInvite.portalTitle}</strong>!
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const found = FORJAS_PARTY_PORTALS.find(
                        (p) => p.id === portalInvite.portalId
                      );
                      if (found) launchPortalGame(found, false);
                    }}
                    className="h-7 px-3 rounded bg-[#EC4899] text-white text-[11px] font-bold cursor-pointer"
                  >
                    Entrar al juego
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalInvite(null)}
                    className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] text-[11px] cursor-pointer"
                  >
                    Ahora no
                  </button>
                </div>
              </div>
            )}

            {/* Quick Emotes Bar + Compact D-Pad */}
            <div className="absolute bottom-4 left-4 flex items-end gap-3">
              <div className="p-2 rounded-lg bg-[var(--ui-surface)] border border-[var(--ui-border)] grid grid-cols-3 gap-1 w-28">
                <div />
                <button
                  type="button"
                  onPointerDown={() => lobbyRuntimeRef.current?.setTouchVector(0, 1)}
                  onPointerUp={() => lobbyRuntimeRef.current?.setTouchVector(0, 0)}
                  onPointerLeave={() => lobbyRuntimeRef.current?.setTouchVector(0, 0)}
                  className="h-7 rounded bg-[var(--ui-surface-2)] text-[11px] font-bold cursor-pointer"
                >
                  W
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={() => lobbyRuntimeRef.current?.setTouchVector(-1, 0)}
                  onPointerUp={() => lobbyRuntimeRef.current?.setTouchVector(0, 0)}
                  onPointerLeave={() => lobbyRuntimeRef.current?.setTouchVector(0, 0)}
                  className="h-7 rounded bg-[var(--ui-surface-2)] text-[11px] font-bold cursor-pointer"
                >
                  A
                </button>
                <button
                  type="button"
                  onClick={() => lobbyRuntimeRef.current?.triggerJump()}
                  className="h-7 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-[10px] font-bold cursor-pointer"
                  title="Saltar"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onPointerDown={() => lobbyRuntimeRef.current?.setTouchVector(1, 0)}
                  onPointerUp={() => lobbyRuntimeRef.current?.setTouchVector(0, 0)}
                  onPointerLeave={() => lobbyRuntimeRef.current?.setTouchVector(0, 0)}
                  className="h-7 rounded bg-[var(--ui-surface-2)] text-[11px] font-bold cursor-pointer"
                >
                  D
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={() => lobbyRuntimeRef.current?.setTouchVector(0, -1)}
                  onPointerUp={() => lobbyRuntimeRef.current?.setTouchVector(0, 0)}
                  onPointerLeave={() => lobbyRuntimeRef.current?.setTouchVector(0, 0)}
                  className="h-7 rounded bg-[var(--ui-surface-2)] text-[11px] font-bold cursor-pointer"
                >
                  S
                </button>
                <div />
              </div>

              <div className="p-1.5 rounded-lg bg-[var(--ui-surface)] border border-[var(--ui-border)] flex items-center gap-1">
                {(
                  [
                    { id: "dance", label: "Bailar" },
                    { id: "wave", label: "Saludar" },
                    { id: "heart", label: "Corazón" },
                    { id: "celebrate", label: "Celebrar" },
                  ] as const
                ).map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => triggerEmote(em.id)}
                    className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] text-[11px] font-medium cursor-pointer transition-colors"
                  >
                    {em.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Proximity Enter Portal Prompt */}
            {prox.nearPortal && (
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 px-4 py-3 rounded-lg bg-[var(--ui-surface)] border-2 border-[var(--ui-accent)] flex items-center gap-4 shadow-xl">
                <div>
                  <div className="text-[10px] font-mono text-[var(--ui-accent)] uppercase">
                    Portal {prox.nearPortal.index} · {prox.nearPortal.category}
                  </div>
                  <div className="text-[14px] font-bold text-[var(--ui-ink)]">
                    {prox.nearPortal.title}
                  </div>
                  <div className="text-[11px] text-[var(--ui-muted)]">
                    {prox.nearPortal.objective}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => launchPortalGame(prox.nearPortal!, false)}
                  className="h-9 px-4 rounded-md bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold text-[12px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  Entrar [E]
                </button>
                {connectedRoom && (
                  <button
                    type="button"
                    onClick={() => sendPortalInvite(prox.nearPortal!)}
                    className="h-9 px-3 rounded-md bg-[#EC4899] text-white font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                  >
                    Invitar Sala
                  </button>
                )}
              </div>
            )}

            {/* Toggle drawer button */}
            <button
              type="button"
              onClick={() => setShowPortalDrawer((v) => !v)}
              className="absolute top-3 right-3 h-8 px-3 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)] flex items-center gap-1.5 cursor-pointer"
            >
              <ListChecks className="w-3.5 h-3.5 text-[var(--ui-accent)]" />
              {showPortalDrawer ? "Ocultar Panel" : "Portales y Sala"}
            </button>
          </div>

          {/* Right Collapsible Panel: 22 Portals OR Multiplayer Friends Room */}
          {showPortalDrawer && (
            <aside className="w-84 border-l border-[var(--ui-border)] bg-[var(--ui-surface)] flex flex-col min-h-0 shrink-0">
              <div className="p-2.5 border-b border-[var(--ui-border)] grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setDrawerTab("portals")}
                  className={`h-8 rounded text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    drawerTab === "portals"
                      ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                      : "bg-[var(--ui-surface-2)] text-[var(--ui-muted)]"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  22 Juegos 3D
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("room")}
                  className={`h-8 rounded text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    drawerTab === "room"
                      ? "bg-[#EC4899] text-white"
                      : "bg-[var(--ui-surface-2)] text-[var(--ui-muted)]"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Sala Online {connectedRoom ? `(${remotePlayers.length})` : ""}
                </button>
              </div>

              {drawerTab === "portals" ? (
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                  {FORJAS_PARTY_PORTALS.map((portal) => {
                    const done = party.completedPortalIds.includes(portal.id);
                    const best = party.bestScores[portal.id] ?? 0;
                    return (
                      <div
                        key={portal.id}
                        className={`p-2.5 rounded-md border transition-colors ${
                          done
                            ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)]"
                            : "bg-[var(--ui-surface-2)] border-[var(--ui-border)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold truncate">
                            {portal.index}. {portal.shortTitle}
                          </span>
                          <span
                            className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--ui-bg)]"
                            style={{ color: done ? "#EAB308" : portal.accentHex }}
                          >
                            {done ? "★ SUPERADO" : `+${portal.rewardPoints} PTS`}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--ui-muted)] mt-1 leading-snug">
                          {portal.objective}
                        </div>
                        {best > 0 && (
                          <div className="text-[10px] font-mono text-[var(--ui-accent)] mt-1">
                            Récord: {best} pts
                          </div>
                        )}
                        <div className="mt-2 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => lobbyRuntimeRef.current?.focusPortal(portal.id)}
                            className="h-7 px-2.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] cursor-pointer"
                          >
                            Ir en 3D
                          </button>
                          <button
                            type="button"
                            onClick={() => launchPortalGame(portal, false)}
                            className="flex-1 h-7 px-2.5 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3" />
                            Jugar 3D
                          </button>
                          {connectedRoom && (
                            <button
                              type="button"
                              onClick={() => sendPortalInvite(portal)}
                              className="h-7 px-2 rounded bg-[#EC4899] text-white text-[10px] font-semibold cursor-pointer"
                              title="Invitar a toda la sala"
                            >
                              Invitar
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 flex flex-col min-h-0 p-3 gap-3">
                  {/* Room Join / Share Controls */}
                  <div className="p-3 rounded-md bg-[var(--ui-surface-2)] border border-[var(--ui-border)] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold">
                        {connectedRoom ? `Conectada: ${connectedRoom}` : "Sala con Amigas (WebSocket)"}
                      </span>
                      {connectedRoom && (
                        <button
                          type="button"
                          onClick={disconnectRoom}
                          className="text-[10px] text-[#EC4899] hover:underline cursor-pointer"
                        >
                          Salir
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={12}
                        value={roomInput}
                        onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                        placeholder="Código sala..."
                        className="flex-1 h-8 px-2.5 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] text-[12px] font-mono focus:outline-none focus:border-[#EC4899]"
                      />
                      <button
                        type="button"
                        disabled={connectingRoom}
                        onClick={() => connectToRoom(roomInput)}
                        className="h-8 px-3 rounded bg-[#EC4899] hover:bg-[#F472B6] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        {connectingRoom ? "..." : connectedRoom ? "Cambiar" : "Entrar"}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const code = makeRandomRoomCode();
                          connectToRoom(code);
                        }}
                        className="flex-1 h-7 px-2 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] cursor-pointer"
                      >
                        Crear Sala Nueva
                      </button>
                      <button
                        type="button"
                        onClick={copyRoomLink}
                        className="h-7 px-2.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        {copySuccess ? <Copy className="w-3 h-3 text-[#10B981]" /> : <Link2 className="w-3 h-3" />}
                        {copySuccess ? "¡Copiado!" : "Copiar Link"}
                      </button>
                    </div>
                  </div>

                  {/* Active Players in Room */}
                  {connectedRoom && (
                    <div className="space-y-1">
                      <div className="text-[10px] font-mono uppercase text-[var(--ui-muted)]">
                        Jugadoras en la Plaza ({remotePlayers.length})
                      </div>
                      <div className="max-h-24 overflow-y-auto space-y-1">
                        {remotePlayers.map((rp) => (
                          <div
                            key={rp.id}
                            className="px-2 py-1 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] flex items-center justify-between text-[11px]"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ background: rp.avatar?.accentColor || "#F472B6" }}
                              />
                              <span className="truncate">{rp.name}</span>
                            </span>
                            {rp.id === (selfSocketId || selfIdRef.current) && (
                              <span className="text-[10px] font-mono text-[var(--ui-accent)]">TÚ</span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Live Plaza Chat */}
                  <div className="flex-1 flex flex-col min-h-0 rounded-md bg-[var(--ui-surface-2)] border border-[var(--ui-border)] p-2">
                    <div className="text-[10px] font-mono uppercase text-[var(--ui-muted)] flex items-center gap-1 mb-1.5">
                      <MessageCircle className="w-3 h-3" />
                      Chat en vivo (burbujas 3D)
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-[11px]">
                      {chatMessages.length === 0 && (
                        <p className="text-[var(--ui-muted)] italic">
                          Conéctate a una sala o escribe un saludo para mostrar una burbuja sobre tu personaje 3D.
                        </p>
                      )}
                      {chatMessages.map((m) => (
                        <div key={m.id} className="leading-snug">
                          <strong className="text-[#EC4899]">{m.name}: </strong>
                          <span>{m.text}</span>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={sendChatMessage} className="mt-2 flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={120}
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Escribe un mensaje..."
                        className="flex-1 h-8 px-2.5 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] text-[11px] focus:outline-none focus:border-[#EC4899]"
                      />
                      <button
                        type="submit"
                        className="h-8 px-2.5 rounded bg-[#EC4899] text-white cursor-pointer"
                        title="Enviar"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>
      )}

      {view === "avatar" && (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_420px] min-h-0">
          {/* 3D Turntable */}
          <div ref={avatarWrapRef} className="relative bg-[#1B132B] overflow-hidden min-h-[320px]">
            <div ref={avatarHostRef} className="w-full h-full" />
            <div className="absolute top-3 left-3 px-3 py-1.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-muted)]">
              Estudio 3D de Estilo & Mascota · Arrastra para girar · Rueda para zoom
            </div>
            <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-1.5 max-w-[92%]">
              {(
                [
                  { id: "idle", label: "Reposo" },
                  { id: "walk", label: "Caminar" },
                  { id: "dance", label: "Bailar" },
                  { id: "wave", label: "Saludar" },
                  { id: "heart", label: "Corazón" },
                  { id: "celebrate", label: "Campeona" },
                ] as const
              ).map((anim) => (
                <button
                  key={anim.id}
                  type="button"
                  onClick={() => setPreviewAnim(anim.id)}
                  className={`h-8 px-3 rounded text-[11px] font-medium cursor-pointer ${
                    previewAnim === anim.id
                      ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold"
                      : "bg-[var(--ui-surface)] text-[var(--ui-ink)] border border-[var(--ui-border)]"
                  }`}
                >
                  {anim.label}
                </button>
              ))}
            </div>
          </div>

          {/* Avatar Fashion & Boutique Panel */}
          <aside className="border-l border-[var(--ui-border)] bg-[var(--ui-surface)] p-5 overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold">Estilo, Rostro y Boutique 3D</h2>
                <p className="text-[11px] text-[var(--ui-muted)] mt-0.5">
                  Personaliza tu look y desbloquea peinados, accesorios y mascotas con tus puntos.
                </p>
              </div>
              <span className="px-2 py-1 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] font-mono text-[11px] font-bold text-[var(--ui-accent)] shrink-0">
                {party.points} PTS
              </span>
            </div>

            {shopFeedback && (
              <div className="p-2.5 rounded bg-[var(--ui-surface-2)] border border-[#EC4899] text-[11px] text-[var(--ui-ink)]">
                {shopFeedback}
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Nombre en la Plaza 3D
              </span>
              <input
                type="text"
                maxLength={24}
                value={party.playerName}
                onChange={(e) => patchParty({ playerName: e.target.value })}
                className="w-full h-9 px-3 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] text-[13px] focus:outline-none focus:border-[var(--ui-accent)]"
              />
            </label>

            {/* Outfit Silhouette (10 Outfits) */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Estilo de Ropa y Armadura (10 estilos)
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "streetwear", label: "Sudadera Urbana" },
                    { id: "jacket", label: "Chaqueta Bomber" },
                    { id: "casual", label: "Casual Studio" },
                    { id: "sporty", label: "Deportivo" },
                    { id: "glam", label: "Glam Falda" },
                    { id: "armor", label: "Armadura Forja" },
                    { id: "ninja", label: "Shinobi Ninja" },
                    { id: "cyber-coat", label: "Gabardina Ciber" },
                    { id: "suit", label: "Traje Ejecutivo" },
                    { id: "knight", label: "Caballero Medieval" },
                  ] as const
                ).map((st) => {
                  const key = `style:${st.id}`;
                  const unlocked = unlockedSet.has(key);
                  const cost = SHOP_PRICES[key] ?? 0;
                  const active = (party.avatarStyle || "casual") === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => selectCosmetic(key, { avatarStyle: st.id })}
                      className={`h-8 px-2.5 rounded text-[11px] flex items-center justify-between gap-1 cursor-pointer ${
                        active
                          ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold"
                          : "bg-[var(--ui-surface-2)] border border-[var(--ui-border)]"
                      }`}
                    >
                      <span className="truncate">{st.label}</span>
                      {!unlocked && (
                        <span className="text-[10px] font-mono flex items-center gap-0.5 text-[#EC4899] shrink-0">
                          <Lock className="w-2.5 h-2.5" />
                          {cost}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Face vs Helmet + Skin Tone + Expression + Facial Hair */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Rostro Expresivo o Casco Táctico
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => patchParty({ headStyle: "face" }, true)}
                  className={`h-8 px-2 rounded text-[11px] cursor-pointer ${
                    (party.headStyle || "face") === "face"
                      ? "bg-[#EC4899] text-white font-bold"
                      : "bg-[var(--ui-surface-2)] border border-[var(--ui-border)]"
                  }`}
                >
                  Rostro Expresivo
                </button>
                <button
                  type="button"
                  onClick={() => patchParty({ headStyle: "helmet" }, true)}
                  className={`h-8 px-2 rounded text-[11px] cursor-pointer ${
                    party.headStyle === "helmet"
                      ? "bg-[#EC4899] text-white font-bold"
                      : "bg-[var(--ui-surface-2)] border border-[var(--ui-border)]"
                  }`}
                >
                  Casco Visor
                </button>
              </div>
              {(party.headStyle || "face") === "face" && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-[var(--ui-muted)] mr-1">Piel:</span>
                    {SKIN_TONES.map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => patchParty({ skinColor: tone }, true)}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          (party.skinColor || "#F5C6A5") === tone
                            ? "border-[var(--ui-accent)] scale-110"
                            : "border-white/20"
                        }`}
                        style={{ background: tone }}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: "cute", label: "Dulce" },
                        { id: "cool", label: "Genial" },
                        { id: "determined", label: "Firme" },
                        { id: "wink", label: "Guiño" },
                      ] as const
                    ).map((fp) => (
                      <button
                        key={fp.id}
                        type="button"
                        onClick={() => patchParty({ facePreset: fp.id }, true)}
                        className={`h-7 px-1.5 rounded text-[10px] cursor-pointer ${
                          (party.facePreset || "cute") === fp.id
                            ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold"
                            : "bg-[var(--ui-surface-2)] border border-[var(--ui-border)]"
                        }`}
                      >
                        {fp.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: "none", label: "Sin barba" },
                        { id: "stubble", label: "Sombra" },
                        { id: "goatee", label: "Perilla" },
                        { id: "beard", label: "Barba" },
                      ] as const
                    ).map((fh) => (
                      <button
                        key={fh.id}
                        type="button"
                        onClick={() => patchParty({ facialHair: fh.id }, true)}
                        className={`h-7 px-1.5 rounded text-[10px] cursor-pointer ${
                          (party.facialHair || "none") === fh.id
                            ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold"
                            : "bg-[var(--ui-surface-2)] border border-[var(--ui-border)]"
                        }`}
                      >
                        {fh.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Hairstyles & Hair Colors (12 Styles) */}
            {(party.headStyle || "face") === "face" && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                  Peinado 3D (12 estilos) y Color
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "fade", label: "Fade" },
                      { id: "curtains", label: "Cortina" },
                      { id: "spiky", label: "Puntas" },
                      { id: "ponytail", label: "Coleta" },
                      { id: "bob", label: "Bob" },
                      { id: "long-waves", label: "Ondas" },
                      { id: "twin-buns", label: "Moñitos" },
                      { id: "mohawk", label: "Cresta" },
                      { id: "afro", label: "Afro" },
                      { id: "samurai-bun", label: "Samurái" },
                      { id: "cap-hair", label: "Mechón" },
                      { id: "none", label: "Rapado" },
                    ] as const
                  ).map((hr) => {
                    const key = `hair:${hr.id}`;
                    const unlocked = unlockedSet.has(key);
                    const cost = SHOP_PRICES[key] ?? 0;
                    const active = (party.hairStyle || "ponytail") === hr.id;
                    return (
                      <button
                        key={hr.id}
                        type="button"
                        onClick={() => selectCosmetic(key, { hairStyle: hr.id })}
                        className={`h-8 px-2 rounded text-[11px] flex items-center justify-between cursor-pointer ${
                          active
                            ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold"
                            : "bg-[var(--ui-surface-2)] border border-[var(--ui-border)]"
                        }`}
                      >
                        <span className="truncate">{hr.label}</span>
                        {!unlocked && (
                          <span className="text-[9px] font-mono text-[#EC4899]">{cost}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {HAIR_COLORS.map((hc) => (
                    <button
                      key={hc}
                      type="button"
                      onClick={() => patchParty({ hairColor: hc }, true)}
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                        (party.hairColor || "#4A2C2A") === hc
                          ? "border-[var(--ui-accent)] scale-110"
                          : "border-white/25"
                      }`}
                      style={{ background: hc }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Accessories Boutique (12 Items) */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Accesorios (12 objetos · Boutique)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "none", label: "Ninguno" },
                    { id: "cap", label: "Gorra" },
                    { id: "glasses", label: "Gafas" },
                    { id: "bow", label: "Lazo" },
                    { id: "beanie", label: "Gorro" },
                    { id: "visor-shades", label: "Visor Neón" },
                    { id: "cat-ears", label: "Orejas" },
                    { id: "headphones", label: "Cascos" },
                    { id: "horns", label: "Cuernos" },
                    { id: "katana", label: "Katana" },
                    { id: "tiara", label: "Tiara" },
                    { id: "wings", label: "Alas" },
                  ] as const
                ).map((ac) => {
                  const key = `acc:${ac.id}`;
                  const unlocked = unlockedSet.has(key);
                  const cost = SHOP_PRICES[key] ?? 0;
                  const active = (party.accessory || "none") === ac.id;
                  return (
                    <button
                      key={ac.id}
                      type="button"
                      onClick={() => selectCosmetic(key, { accessory: ac.id })}
                      className={`h-8 px-2 rounded text-[11px] flex items-center justify-between gap-1 cursor-pointer ${
                        active
                          ? "bg-[#EC4899] text-white font-bold"
                          : "bg-[var(--ui-surface-2)] border border-[var(--ui-border)]"
                      }`}
                    >
                      <span className="truncate">{ac.label}</span>
                      {!unlocked && (
                        <span className="text-[9px] font-mono text-[#EC4899]">{cost}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3D Companion Pets (10 Pets + None) */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)] flex items-center gap-1">
                <Heart className="w-3 h-3 text-[#EC4899]" />
                Mascotas Compañeras 3D (10 mascotas)
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "dog", label: "Perrito" },
                    { id: "cat", label: "Gatito" },
                    { id: "bunny", label: "Conejito" },
                    { id: "fox", label: "Zorrito" },
                    { id: "wolf", label: "Lobo" },
                    { id: "panda", label: "Panda" },
                    { id: "owl", label: "Búho" },
                    { id: "robo-pup", label: "CiberCan" },
                    { id: "star-drone", label: "Estrella" },
                    { id: "dragon", label: "Dragón" },
                    { id: "none", label: "Sin mascota" },
                  ] as const
                ).map((pt) => {
                  const key = `pet:${pt.id}`;
                  const unlocked = unlockedSet.has(key);
                  const cost = SHOP_PRICES[key] ?? 0;
                  const active = (party.petKind || "cat") === pt.id;
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => selectCosmetic(key, { petKind: pt.id })}
                      className={`h-8 px-2 rounded text-[11px] flex items-center justify-between gap-1 cursor-pointer ${
                        active
                          ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold"
                          : "bg-[var(--ui-surface-2)] border border-[var(--ui-border)]"
                      }`}
                    >
                      <span className="truncate">{pt.label}</span>
                      {!unlocked && (
                        <span className="text-[9px] font-mono text-[#EC4899]">{cost}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Palettes & Custom Colors */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--ui-muted)]">
                Paletas de Color
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {STYLE_PALETTES.map((pr) => (
                  <button
                    key={pr.label}
                    type="button"
                    onClick={() =>
                      patchParty(
                        {
                          armorColor: pr.armor,
                          accentColor: pr.accent,
                          visorColor: pr.visor,
                        },
                        true
                      )
                    }
                    className="h-8 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] flex items-center gap-1.5 cursor-pointer"
                  >
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                      style={{ background: pr.armor }}
                    />
                    <span className="truncate">{pr.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-[10px] text-[var(--ui-muted)]">Principal</span>
                <input
                  type="color"
                  value={party.armorColor}
                  onChange={(e) => patchParty({ armorColor: e.target.value })}
                  className="w-full h-8 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] cursor-pointer"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] text-[var(--ui-muted)]">Detalle</span>
                <input
                  type="color"
                  value={party.accentColor}
                  onChange={(e) => patchParty({ accentColor: e.target.value })}
                  className="w-full h-8 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] cursor-pointer"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] text-[var(--ui-muted)]">Ojos / Visor</span>
                <input
                  type="color"
                  value={party.visorColor}
                  onChange={(e) => patchParty({ visorColor: e.target.value })}
                  className="w-full h-8 rounded bg-[var(--ui-bg)] border border-[var(--ui-border)] cursor-pointer"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => setView("lobby")}
              className="w-full h-10 rounded-md bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold text-[13px] cursor-pointer"
            >
              Guardar Look y Volver a la Plaza 3D
            </button>
          </aside>
        </div>
      )}

      {view === "playing" && (
        <div className="flex-1 flex flex-col min-h-0 relative">
          {/* Active Match Header */}
          <div className="h-11 px-4 border-b border-[var(--ui-border)] bg-[var(--ui-surface)] flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {cupActive && (
                <span className="px-2 py-0.5 rounded bg-[#EC4899] text-white text-[10px] font-mono font-bold">
                  COPA FORJAS {cupStep + 1}/22
                </span>
              )}
              <strong className="text-[13px] truncate">
                {activePortal.index}. {activePortal.title}
              </strong>
              <span className="text-[11px] text-[var(--ui-muted)] truncate hidden md:inline">
                {gameHud.statusText || activePortal.objective}
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-[11px] text-[#38BDF8]">
                {gameHud.progressText}
              </span>
              <span className="font-mono text-[11px] text-[var(--ui-accent)]">
                PTS {gameHud.score}
              </span>
              <span className="font-mono text-[11px] text-[var(--ui-muted)]">
                {gameHud.timerText} · {gameHud.fps} FPS
              </span>

              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                className="h-7 px-2 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] cursor-pointer"
                title={soundEnabled ? "Silenciar audio" : "Activar audio"}
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-[var(--ui-muted)]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setLastReward(null);
                  prevGameStateRef.current = "playing";
                  gameRuntimeRef.current?.restart();
                }}
                className="h-7 px-2.5 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reiniciar
              </button>

              <button
                type="button"
                onClick={() => {
                  setCupActive(false);
                  setView("lobby");
                }}
                className="h-7 px-3 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold text-[11px] cursor-pointer"
              >
                Volver a Plaza 3D
              </button>
            </div>
          </div>

          {/* Game WebGL Stage */}
          <div ref={gameWrapRef} className="flex-1 relative bg-[#070A12] overflow-hidden">
            <div ref={gameHostRef} className="w-full h-full" />

            <div className="absolute top-3 left-3 px-3 py-1.5 rounded bg-[var(--ui-surface)] border border-[var(--ui-border)] text-[11px] text-[var(--ui-muted)] pointer-events-none max-w-[75%]">
              {gameHud.controlsHint}
            </div>

            {gameHud.showDpad && !lastReward && (
              <div className="absolute bottom-4 left-4 p-2 rounded-lg bg-[var(--ui-surface)] border border-[var(--ui-border)] grid grid-cols-3 gap-1 w-28 z-10">
                <div />
                <button
                  type="button"
                  onPointerDown={() => gameRuntimeRef.current?.setTouchVector(0, 1)}
                  onPointerUp={() => gameRuntimeRef.current?.setTouchVector(0, 0)}
                  onPointerLeave={() => gameRuntimeRef.current?.setTouchVector(0, 0)}
                  className="h-7 rounded bg-[var(--ui-surface-2)] text-[11px] font-bold cursor-pointer"
                >
                  W
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={() => gameRuntimeRef.current?.setTouchVector(-1, 0)}
                  onPointerUp={() => gameRuntimeRef.current?.setTouchVector(0, 0)}
                  onPointerLeave={() => gameRuntimeRef.current?.setTouchVector(0, 0)}
                  className="h-7 rounded bg-[var(--ui-surface-2)] text-[11px] font-bold cursor-pointer"
                >
                  A
                </button>
                <button
                  type="button"
                  onClick={() => gameRuntimeRef.current?.triggerJumpOrAction()}
                  className="h-7 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] text-[10px] font-bold cursor-pointer"
                  title="Saltar / Acción"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onPointerDown={() => gameRuntimeRef.current?.setTouchVector(1, 0)}
                  onPointerUp={() => gameRuntimeRef.current?.setTouchVector(0, 0)}
                  onPointerLeave={() => gameRuntimeRef.current?.setTouchVector(0, 0)}
                  className="h-7 rounded bg-[var(--ui-surface-2)] text-[11px] font-bold cursor-pointer"
                >
                  D
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={() => gameRuntimeRef.current?.setTouchVector(0, -1)}
                  onPointerUp={() => gameRuntimeRef.current?.setTouchVector(0, 0)}
                  onPointerLeave={() => gameRuntimeRef.current?.setTouchVector(0, 0)}
                  className="h-7 rounded bg-[var(--ui-surface-2)] text-[11px] font-bold cursor-pointer"
                >
                  S
                </button>
                <div />
              </div>
            )}

            {!lastReward && (gameHud.actions.length > 0 || gameHud.choices.length > 0) && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-2 rounded-lg bg-[var(--ui-surface)] border border-[var(--ui-border)] flex flex-wrap items-center justify-center gap-2 max-w-[90vw] z-10">
                {gameHud.actions.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    disabled={act.disabled}
                    onClick={() => gameRuntimeRef.current?.handleUiAction(act.id)}
                    className="h-8 px-3 rounded text-[11px] font-bold text-[#090A0D] disabled:opacity-35 cursor-pointer transition-opacity"
                    style={{ background: act.color || "#EAB308" }}
                  >
                    {act.label}
                  </button>
                ))}
                {gameHud.choices.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => gameRuntimeRef.current?.handleUiChoice(ch)}
                    className="h-8 px-3 rounded bg-[var(--ui-surface-2)] hover:bg-[var(--ui-accent)] hover:text-[var(--ui-accent-ink)] border border-[var(--ui-border)] text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    {ch}
                  </button>
                ))}
              </div>
            )}

            {lastReward && (
              <div className="absolute inset-0 bg-[#070A12]/88 flex items-center justify-center p-4 z-20">
                <div className="max-w-md w-full p-6 rounded-xl bg-[var(--ui-surface)] border-2 border-[var(--ui-accent)] text-center space-y-4">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[var(--ui-surface-2)] border border-[var(--ui-accent)]">
                    <Award className="w-6 h-6 text-[var(--ui-accent)]" />
                  </div>
                  <div>
                    <div className="text-[11px] font-mono text-[var(--ui-accent)] uppercase">
                      {lastReward.won ? "PORTAL SUPERADO" : "MISIÓN INTERRUMPIDA"}
                    </div>
                    <h3 className="text-[20px] font-bold mt-1">
                      {lastReward.portalTitle}
                    </h3>
                    <p className="text-[13px] text-[var(--ui-muted)] mt-1">
                      {lastReward.won
                        ? `Has sumado +${lastReward.gained} puntos para tu Boutique (Total: ${party.points} PTS).`
                        : gameHud.statusText || "Puedes reintentar este desafío 3D o regresar a la Plaza."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                    {cupActive && lastReward.won && cupStep + 1 < FORJAS_PARTY_PORTALS.length && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextIdx = cupStep + 1;
                          setCupStep(nextIdx);
                          launchPortalGame(FORJAS_PARTY_PORTALS[nextIdx], true);
                        }}
                        className="h-9 px-4 rounded bg-[#EC4899] hover:bg-[#F472B6] text-white font-bold text-[12px] cursor-pointer"
                      >
                        Siguiente Ronda Copa ({cupStep + 2}/22)
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setLastReward(null);
                        prevGameStateRef.current = "playing";
                        gameRuntimeRef.current?.restart();
                      }}
                      className="h-9 px-4 rounded bg-[var(--ui-surface-2)] border border-[var(--ui-border)] text-[12px] font-medium cursor-pointer"
                    >
                      Volver a Jugar
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCupActive(false);
                        setView("lobby");
                      }}
                      className="h-9 px-4 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold text-[12px] cursor-pointer"
                    >
                      Volver a la Plaza 3D
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {view === "ranking" && (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="p-5 rounded-lg bg-[var(--ui-surface)] border border-[var(--ui-border)] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-semibold">
                    Clasificación General de la Plaza 3D
                  </h2>
                  <p className="text-[12px] text-[var(--ui-muted)]">
                    Gana puntos en los 22 portales para desbloquear tu Boutique y liderar la tabla
                  </p>
                </div>
                <Trophy className="w-5 h-5 text-[var(--ui-accent)]" />
              </div>

              <div className="space-y-2">
                {leaderboard.map((row, idx) => (
                  <div
                    key={row.id}
                    className={`p-3 rounded-md border flex items-center justify-between gap-3 ${
                      row.isPlayer
                        ? "bg-[var(--ui-surface-2)] border-[var(--ui-accent)]"
                        : "bg-[var(--ui-surface-2)] border-[var(--ui-border)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded flex items-center justify-center font-mono text-[12px] font-bold ${
                          idx === 0
                            ? "bg-[var(--ui-accent)] text-[var(--ui-accent-ink)]"
                            : "bg-[var(--ui-bg)] text-[var(--ui-muted)]"
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ background: row.accentColor }}
                      />
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold truncate">
                          {row.name} {row.isPlayer ? "(TÚ)" : ""}
                        </div>
                        <div className="text-[11px] text-[var(--ui-muted)]">{row.badge}</div>
                      </div>
                    </div>
                    <span className="font-mono text-[13px] font-bold text-[var(--ui-accent)] shrink-0">
                      {row.points} PTS
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-[var(--ui-border)]">
                <button
                  type="button"
                  onClick={() =>
                    patchParty({ points: 200, completedPortalIds: [], bestScores: {} }, true)
                  }
                  className="text-[11px] text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
                >
                  Reiniciar puntuación del torneo
                </button>
                <button
                  type="button"
                  onClick={handleExportStandalone}
                  className="h-9 px-4 rounded bg-[var(--ui-accent)] text-[var(--ui-accent-ink)] font-bold text-[12px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar Forjas Party 3D (.HTML)
                </button>
              </div>

              {statusMsg && (
                <p className="text-[12px] text-[#10B981]">{statusMsg}</p>
              )}
            </section>

            <section className="p-5 rounded-lg bg-[var(--ui-surface)] border border-[var(--ui-border)] space-y-4">
              <div>
                <h2 className="text-[16px] font-semibold">
                  Pasaporte de los 22 Mundos 3D
                </h2>
                <p className="text-[12px] text-[var(--ui-muted)]">
                  Estado de cada desafío WebGL en Three.js real
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {FORJAS_PARTY_PORTALS.map((p) => {
                  const done = party.completedPortalIds.includes(p.id);
                  const best = party.bestScores[p.id] ?? 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => launchPortalGame(p, false)}
                      className={`p-3 rounded border text-left transition-colors cursor-pointer bg-[var(--ui-surface-2)] ${
                        done
                          ? "border-[var(--ui-accent)]"
                          : "border-[var(--ui-border)] hover:border-[#EC4899]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold truncate">
                          {p.index}. {p.shortTitle}
                        </span>
                        <span
                          className="text-[10px] font-mono"
                          style={{ color: done ? "#EAB308" : p.accentHex }}
                        >
                          {done ? "★ OK" : p.category}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--ui-muted)] mt-1 truncate">
                        {p.objective}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--ui-muted)] mt-1">
                        {best > 0 ? `Mejor marca: ${best} pts` : `Recompensa: +${p.rewardPoints} pts`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

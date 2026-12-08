import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { ForjasPartyState } from "../types/studio";
import {
  FORJAS_PARTY_BOTS,
  FORJAS_PARTY_PORTALS,
  createForjasAvatarGroup,
  detectSoftwareGl,
  disposeTracker,
  makeContactShadowDisc,
  makeFloorGridTexture,
  makeNameBadgeSprite,
  makeTextBoardTexture,
  trackGeo,
  trackMat,
  type AvatarRig,
  type ForjasPartyPortal,
  type ResourceTracker,
} from "./forjasParty3d";
import { gameAudio } from "./gameAudio";

export interface ForjasGameAction {
  id: string;
  label: string;
  color?: string;
  disabled?: boolean;
  active?: boolean;
}

export interface ForjasGameHudSnapshot {
  gameId: number;
  title: string;
  score: number;
  progressText: string;
  timerText: string;
  statusText: string;
  controlsHint: string;
  showDpad: boolean;
  actions: ForjasGameAction[];
  choices: string[];
  textInputPrompt: string | null;
  state: "playing" | "won" | "dead";
  fps: number;
}

interface ActiveGameLogic {
  step: (dt: number, elapsed: number) => void;
  onPointerDown?: (ndcX: number, ndcY: number) => void;
  onPointerMove?: (ndcX: number, ndcY: number) => void;
  onPointerUp?: () => void;
  onClick?: (ndcX: number, ndcY: number) => void;
  onKeyDown?: (code: string, key: string) => void;
  onAction?: (actionId: string) => void;
  onChoice?: (choice: string) => void;
  onSubmitText?: (text: string) => void;
  useCustomCamera?: boolean;
}

const _vTmp = new THREE.Vector3();
const _vLook = new THREE.Vector3();
const _ray = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

export class ForjasPartyGameRuntime {
  private host: HTMLElement;
  private portal: ForjasPartyPortal;
  private partyState: ForjasPartyState;
  private onHud?: (snap: ForjasGameHudSnapshot) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private pmrem!: THREE.PMREMGenerator;
  private envRT!: THREE.WebGLRenderTarget;
  private tracker: ResourceTracker = { geos: [], mats: [], texs: [] };
  private isSoftwareGl = false;

  private keys: Record<string, boolean> = {};
  private touchVec = { x: 0, y: 0 };
  private dragging = false;
  private dragDist = 0;
  private pointerDownPos = { x: 0, y: 0 };
  private camOrbit = { yaw: 0, pitch: 0.42, dist: 12.5, target: new THREE.Vector3(0, 1.2, 0) };
  private lockOrbit = false;

  private score = 0;
  private progressText = "Preparando arena 3D";
  private timerText = "--";
  private statusText = "";
  private showDpad = false;
  private actions: ForjasGameAction[] = [];
  private choices: string[] = [];
  private textInputPrompt: string | null = null;
  private matchState: "playing" | "won" | "dead" = "playing";

  private sfxEnabled = true;
  private destroyed = false;
  private rafId = 0;
  private swTimer: number | null = null;
  private lastTime = performance.now();
  private elapsed = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private fps = 60;
  private lastHudEmit = 0;

  private logic!: ActiveGameLogic;

  constructor(
    host: HTMLElement,
    portal: ForjasPartyPortal,
    partyState: ForjasPartyState,
    sfxEnabled: boolean,
    onHud?: (snap: ForjasGameHudSnapshot) => void
  ) {
    this.host = host;
    this.portal = portal;
    this.partyState = { ...partyState };
    this.sfxEnabled = sfxEnabled;
    this.onHud = onHud;

    this.initRenderer();
    this.buildGameWorld();
    this.bindEvents();
    this.resize(host.clientWidth || 960, host.clientHeight || 540);
    this.updateAudio();
    this.emitHud(true);
    this.scheduleNextTick();
  }

  private initRenderer(): void {
    this.isSoftwareGl = detectSoftwareGl();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.6)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.cursor = "pointer";

    this.host.innerHTML = "";
    this.host.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color("#070B14");
    this.scene.fog = new THREE.FogExp2("#0A1020", 0.014);

    this.camera = new THREE.PerspectiveCamera(54, 16 / 9, 0.2, 180);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = this.pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
  }

  private setupBaseLighting(skyHex = "#080D18", fogDensity = 0.013, keyIntensity = 2.1): void {
    this.scene.background = new THREE.Color(skyHex);
    this.scene.fog = new THREE.FogExp2(skyHex, fogDensity);

    const hemi = new THREE.HemisphereLight(0xc2d8ff, 0x101420, 0.72);
    const key = new THREE.DirectionalLight(0xfff1d6, keyIntensity);
    key.position.set(16, 28, 14);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 80;
    const d = 24;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;

    const rim = new THREE.DirectionalLight(
      new THREE.Color(this.portal.accentHex),
      0.95
    );
    rim.position.set(-18, 12, -16);
    this.scene.add(hemi, key, rim);
  }

  private addStudioArenaFloor(radius = 24, bgAccent = this.portal.accentHex): THREE.Mesh {
    const tex = makeFloorGridTexture(bgAccent);
    tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 4);
    this.tracker.texs.push(tex);
    const floor = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.CylinderGeometry(radius, radius + 0.8, 1.0, 56)),
      trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.48,
          metalness: 0.42,
        })
      )
    );
    floor.position.y = -0.5;
    floor.receiveShadow = true;
    this.scene.add(floor);
    return floor;
  }

  private buildGameWorld(): void {
    // Clear existing scene objects if restarting
    while (this.scene.children.length > 0) {
      this.scene.remove(this.scene.children[0]);
    }
    disposeTracker(this.tracker);

    this.score = 0;
    this.elapsed = 0;
    this.matchState = "playing";
    this.actions = [];
    this.choices = [];
    this.textInputPrompt = null;
    this.showDpad = false;
    this.lockOrbit = false;
    this.statusText = this.portal.objective;
    this.timerText = "--";
    this.progressText = "En curso";
    this.camOrbit = { yaw: 0, pitch: 0.44, dist: 12.5, target: new THREE.Vector3(0, 1.1, 0) };

    const id = this.portal.gameId;
    switch (id) {
      case 1:
        this.logic = this.buildElBote3D();
        break;
      case 2:
        this.logic = this.buildEscondite3D();
        break;
      case 3:
        this.logic = this.buildDisparates3D();
        break;
      case 4:
        this.logic = this.buildHombreLobo3D();
        break;
      case 5:
        this.logic = this.buildPillaPilla3D();
        break;
      case 6:
        this.logic = this.buildRayuela3D();
        break;
      case 7:
        this.logic = this.buildTresEnRaya3D();
        break;
      case 8:
        this.logic = this.buildMemoria3D();
        break;
      case 9:
        this.logic = this.buildSimonDice3D();
        break;
      case 10:
        this.logic = this.buildPiedraPapelTijera3D();
        break;
      case 11:
        this.logic = this.buildAhorcado3D();
        break;
      case 12:
        this.logic = this.buildSopaDeLetras3D();
        break;
      case 13:
        this.logic = this.buildCarreraDeSacos3D();
        break;
      case 14:
        this.logic = this.buildElPanuelo3D();
        break;
      case 15:
        this.logic = this.buildSillasMusicales3D();
        break;
      case 16:
        this.logic = this.buildTelefonoRoto3D();
        break;
      case 17:
        this.logic = this.buildQuienEsQuien3D();
        break;
      case 18:
        this.logic = this.buildBingo3D();
        break;
      case 19:
        this.logic = this.buildQuizTendencia3D();
        break;
      case 20:
        this.logic = this.buildParkour3D();
        break;
      case 21:
        this.logic = this.buildVotaAlImpostor3D();
        break;
      case 22:
      default:
        this.logic = this.buildDibujaYAdivina3D();
        break;
    }
  }

  public restart(): void {
    this.buildGameWorld();
    this.updateAudio();
    this.emitHud(true);
  }

  public setSoundEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    this.updateAudio();
  }

  public updateAudio(): void {
    gameAudio.setMuted(!this.sfxEnabled);
    if (this.sfxEnabled && this.matchState === "playing") {
      gameAudio.startMusic(this.portal.musicPreset);
    } else {
      gameAudio.stopMusic();
    }
  }

  public setTouchVector(x: number, y: number): void {
    this.touchVec.x = x;
    this.touchVec.y = y;
  }

  public triggerJumpOrAction(): void {
    if (this.matchState !== "playing") return;
    this.logic.onKeyDown?.("Space", " ");
  }

  public handleUiAction(actionId: string): void {
    if (this.matchState !== "playing") return;
    this.logic.onAction?.(actionId);
    this.emitHud(true);
  }

  public handleUiChoice(choice: string): void {
    if (this.matchState !== "playing") return;
    this.logic.onChoice?.(choice);
    this.emitHud(true);
  }

  public handleUiSubmitText(text: string): void {
    if (this.matchState !== "playing") return;
    this.logic.onSubmitText?.(text);
    this.emitHud(true);
  }

  private playSfx(
    name:
      | "jump"
      | "land"
      | "coin"
      | "shoot"
      | "laser"
      | "boom"
      | "stomp"
      | "hit"
      | "break"
      | "dash"
      | "bounce"
      | "checkpoint"
      | "win"
      | "lose"
  ): void {
    if (this.sfxEnabled) gameAudio.playSfx(name);
  }

  private finish(won: boolean, reason: string): void {
    if (this.matchState !== "playing") return;
    this.matchState = won ? "won" : "dead";
    this.statusText = reason;
    this.actions = [];
    this.choices = [];
    this.textInputPrompt = null;
    this.playSfx(won ? "win" : "lose");
    gameAudio.stopMusic();
    this.emitHud(true);
  }

  private animateAvatar(rig: AvatarRig, moving: boolean, speedMult: number, dt: number, phase: number, onGround = true): void {
    if (!onGround) {
      rig.legL.rotation.x = 0.4;
      rig.legR.rotation.x = -0.4;
      rig.armL.rotation.x = -0.8;
      rig.armR.rotation.x = -0.8;
    } else if (moving) {
      const sw = Math.sin(phase) * 0.65;
      rig.legL.rotation.x = sw;
      rig.legR.rotation.x = -sw;
      rig.armL.rotation.x = -sw * 0.7;
      rig.armR.rotation.x = sw * 0.7;
    } else {
      rig.legL.rotation.x *= 0.85;
      rig.legR.rotation.x *= 0.85;
      rig.armL.rotation.x = Math.sin(this.elapsed * 2.2 * speedMult) * 0.06;
      rig.armR.rotation.x = -Math.sin(this.elapsed * 2.2 * speedMult) * 0.06;
    }
    if (rig.crownMesh) rig.crownMesh.rotation.z += dt * 1.6;
  }

  private readMoveInput(): { fwd: number; str: number; sprint: boolean } {
    const fwd =
      (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) -
      (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0) +
      this.touchVec.y;
    const str =
      (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) -
      (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) +
      this.touchVec.x;
    const sprint = Boolean(this.keys.ShiftLeft || this.keys.ShiftRight);
    return { fwd, str, sprint };
  }

  // =========================================================================
  // GAME 1: EL BOTE 3D (Patea el bote metálico y libera compañeros)
  // =========================================================================
  private buildElBote3D(): ActiveGameLogic {
    this.setupBaseLighting("#090F1D", 0.015, 2.2);
    this.addStudioArenaFloor(22, "#FF3B4E");
    this.showDpad = true;
    this.camOrbit.dist = 11.5;

    // Obstacles
    const crates: { x: number; z: number; r: number }[] = [];
    const crateGeo = trackGeo(this.tracker, new THREE.BoxGeometry(2.4, 2.2, 2.4));
    const crateMat = trackMat(
      this.tracker,
      new THREE.MeshStandardMaterial({ color: 0x263248, metalness: 0.45, roughness: 0.55 })
    );
    [
      [-7, -5],
      [7, -5],
      [-8, 6],
      [8, 6],
      [0, -10],
    ].forEach(([cx, cz]) => {
      const m = new THREE.Mesh(crateGeo, crateMat);
      m.position.set(cx, 1.1, cz);
      m.castShadow = !this.isSoftwareGl;
      m.receiveShadow = true;
      this.scene.add(m);
      crates.push({ x: cx, z: cz, r: 1.55 });
    });

    // Central metallic Tin Can (El Bote) on glowing pedestal ring
    const ring = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.RingGeometry(1.4, 1.7, 32)),
      trackMat(
        this.tracker,
        new THREE.MeshBasicMaterial({ color: 0xff3b4e, side: THREE.DoubleSide })
      )
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    this.scene.add(ring);

    const canGroup = new THREE.Group();
    const canBody = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.CylinderGeometry(0.45, 0.45, 0.95, 20)),
      trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 })
      )
    );
    canBody.castShadow = true;
    const canStripe = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.CylinderGeometry(0.46, 0.46, 0.36, 20)),
      trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: 0xff3b4e, emissive: 0x991b1b, emissiveIntensity: 0.4 })
      )
    );
    canGroup.add(canBody, canStripe);
    canGroup.position.set(0, 0.48, 0);
    this.scene.add(canGroup);
    const can = { x: 0, z: 0, vx: 0, vz: 0, stunned: 0 };

    // 3 Caged Crewmates
    const cages = [
      { x: -14, z: -12, freed: false },
      { x: 14, z: -12, freed: false },
      { x: 0, z: 14, freed: false },
    ].map((c, idx) => {
      const bot = FORJAS_PARTY_BOTS[idx];
      const rig = createForjasAvatarGroup(
        { ...bot, finish: "metallic" },
        this.tracker
      );
      rig.root.position.set(c.x, 0, c.z);
      const bars = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.CylinderGeometry(1.15, 1.15, 2.3, 12, 1, true)),
        trackMat(
          this.tracker,
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            wireframe: true,
          })
        )
      );
      bars.position.set(c.x, 1.15, c.z);
      this.scene.add(rig.root, bars);
      return { ...c, rig, bars, phase: idx };
    });

    // Guard / Seeker
    const seekerRig = createForjasAvatarGroup(
      {
        armorColor: "#330B14",
        accentColor: "#FF3B4E",
        visorColor: "#FACC15",
        finish: "chrome",
        crestStyle: "commander",
        backpackStyle: "thruster",
      },
      this.tracker
    );
    const seekerBadge = makeNameBadgeSprite("BUSCADOR", "#FF3B4E", this.tracker);
    seekerBadge.position.set(0, 2.5, 0);
    seekerRig.root.add(seekerBadge);
    this.scene.add(seekerRig.root);
    const seeker = { x: 0, z: -15, yaw: 0, stun: 0, patrolAngle: 0, phase: 0 };

    // Player
    const playerRig = createForjasAvatarGroup(this.partyState, this.tracker);
    playerRig.root.add(makeContactShadowDisc(this.tracker, 1.4));
    this.scene.add(playerRig.root);
    const P = { x: 0, y: 0, z: 9, vy: 0, yaw: 0, phase: 0, onGround: true, lives: 3 };

    const kickCan = () => {
      if (Math.hypot(P.x - can.x, P.z - can.z) < 2.6) {
        const dx = can.x - P.x || -Math.sin(P.yaw);
        const dz = can.z - P.z || -Math.cos(P.yaw);
        const len = Math.hypot(dx, dz) || 1;
        can.vx = (dx / len) * 20;
        can.vz = (dz / len) * 20;
        seeker.stun = 3.2;
        this.score += 120;
        this.playSfx("boom");
        this.statusText = "¡Pateaste el bote! Buscador aturdido 3s. ¡Libera una jaula!";
      }
    };

    this.actions = [{ id: "kick", label: "Patear Bote / Liberar [Espacio]", color: "#FF3B4E" }];

    return {
      useCustomCamera: true,
      onAction: () => kickCan(),
      onKeyDown: (code) => {
        if (code === "Space" || code === "KeyE" || code === "KeyF") {
          if (P.onGround && code === "Space") {
            P.vy = 10;
            P.onGround = false;
          }
          kickCan();
        }
      },
      onClick: () => kickCan(),
      step: (dt) => {
        const { fwd, str, sprint } = this.readMoveInput();
        const spd = sprint ? 11.5 : 8.2;
        let mx = -Math.sin(this.camOrbit.yaw) * fwd + Math.cos(this.camOrbit.yaw) * str;
        let mz = -Math.cos(this.camOrbit.yaw) * fwd - Math.sin(this.camOrbit.yaw) * str;
        const mag = Math.hypot(mx, mz);
        const moving = mag > 0.08;
        if (moving) {
          mx /= mag;
          mz /= mag;
          P.x += mx * spd * dt;
          P.z += mz * spd * dt;
          P.yaw = Math.atan2(-mx, -mz);
          P.phase += dt * (sprint ? 12 : 9);
        }
        for (const cr of crates) {
          const dx = P.x - cr.x;
          const dz = P.z - cr.z;
          const d = Math.hypot(dx, dz);
          if (d < cr.r + 0.45) {
            P.x = cr.x + (dx / (d || 1)) * (cr.r + 0.45);
            P.z = cr.z + (dz / (d || 1)) * (cr.r + 0.45);
          }
        }
        const pr = Math.hypot(P.x, P.z);
        if (pr > 19.5) {
          P.x = (P.x / pr) * 19.5;
          P.z = (P.z / pr) * 19.5;
        }
        P.vy -= 26 * dt;
        P.y = Math.max(0, P.y + P.vy * dt);
        if (P.y === 0) {
          P.vy = 0;
          P.onGround = true;
        }
        playerRig.root.position.set(P.x, P.y, P.z);
        playerRig.root.rotation.y = P.yaw;
        this.animateAvatar(playerRig, moving, 1, dt, P.phase, P.onGround);

        // Physics for tin can
        can.x += can.vx * dt;
        can.z += can.vz * dt;
        can.vx *= Math.exp(-2.8 * dt);
        can.vz *= Math.exp(-2.8 * dt);
        if (Math.hypot(can.x, can.z) > 19) {
          can.vx *= -0.7;
          can.vz *= -0.7;
        }
        canGroup.position.set(can.x, 0.48 + Math.min(0.8, Math.hypot(can.vx, can.vz) * 0.04), can.z);
        canGroup.rotation.z += Math.hypot(can.vx, can.vz) * dt * 0.8;

        // Free cages on proximity
        let freedCount = 0;
        for (const cg of cages) {
          if (!cg.freed && Math.hypot(P.x - cg.x, P.z - cg.z) < 2.2) {
            cg.freed = true;
            cg.bars.visible = false;
            this.score += 200;
            this.playSfx("checkpoint");
            this.statusText = "¡Compañero liberado! Sigue esquivando al Buscador.";
          }
          if (cg.freed) {
            freedCount++;
            cg.phase += dt * 7;
            cg.rig.root.position.y = Math.abs(Math.sin(cg.phase)) * 0.25;
            cg.rig.armL.rotation.x = -2.4;
            cg.rig.armR.rotation.x = -2.4;
          }
        }
        if (freedCount === cages.length) {
          this.finish(true, "¡Todos los compañeros liberados y el bote pateado!");
          return;
        }

        // Seeker AI
        if (seeker.stun > 0) {
          seeker.stun -= dt;
          seekerRig.headGroup.rotation.y += dt * 8;
        } else {
          seekerRig.headGroup.rotation.y = 0;
          const distP = Math.hypot(P.x - seeker.x, P.z - seeker.z);
          const chase = distP < 15;
          let tx = P.x;
          let tz = P.z;
          if (!chase) {
            seeker.patrolAngle += dt * 0.7;
            tx = Math.cos(seeker.patrolAngle) * 11;
            tz = Math.sin(seeker.patrolAngle) * 11;
          }
          const dx = tx - seeker.x;
          const dz = tz - seeker.z;
          const d = Math.hypot(dx, dz) || 1;
          const spdS = chase ? 5.6 : 4.2;
          seeker.x += (dx / d) * spdS * dt;
          seeker.z += (dz / d) * spdS * dt;
          seeker.yaw = Math.atan2(-dx, -dz);
          seeker.phase += dt * 8.5;
          seekerRig.root.position.set(seeker.x, 0, seeker.z);
          seekerRig.root.rotation.y = seeker.yaw;
          this.animateAvatar(seekerRig, true, 1, dt, seeker.phase, true);

          if (distP < 1.35) {
            P.lives--;
            this.playSfx("hit");
            P.x = 0;
            P.z = 11;
            seeker.stun = 1.6;
            if (P.lives <= 0) {
              this.finish(false, "El Buscador te atrapó antes de patear el bote.");
              return;
            }
            this.statusText = `¡Pillado! Vidas restantes: ${P.lives}. Corre hacia el bote.`;
          }
        }

        this.progressText = `Jaulas: ${freedCount}/3 · Vidas: ${P.lives}`;
        this.timerText = seeker.stun > 0 ? `Aturdido ${seeker.stun.toFixed(1)}s` : "Buscador Activo";

        const horiz = Math.cos(this.camOrbit.pitch) * this.camOrbit.dist;
        const vert = Math.sin(this.camOrbit.pitch) * this.camOrbit.dist;
        _vTmp.set(P.x + Math.sin(this.camOrbit.yaw) * horiz, P.y + 1.5 + vert, P.z + Math.cos(this.camOrbit.yaw) * horiz);
        this.camera.position.lerp(_vTmp, 1 - Math.exp(-10 * dt));
        _vLook.set(P.x, P.y + 1.2, P.z);
        this.camera.lookAt(_vLook);
      },
    };
  }

  // =========================================================================
  // GAME 2: ESCONDITE 3D (Escondite detrás de módulos 3D ante foco cónico)
  // =========================================================================
  private buildEscondite3D(): ActiveGameLogic {
    this.setupBaseLighting("#070B17", 0.022, 1.35);
    this.addStudioArenaFloor(20, "#2F7BFF");
    this.showDpad = true;
    this.camOrbit.dist = 12;

    const spots = [
      { x: -10, z: -8, label: "Taquilla Blindada", color: 0x38bdf8 },
      { x: 10, z: -8, label: "Barril Reactor", color: 0xf97316 },
      { x: -11, z: 6, label: "Contenedor Alfa", color: 0x22c55e },
      { x: 11, z: 6, label: "Cabina Criogénica", color: 0xa855f7 },
      { x: 0, z: -13, label: "Módulo Central", color: 0xeab308 },
    ].map((s, idx) => {
      const box = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.BoxGeometry(2.6, 2.6, 2.2)),
        trackMat(
          this.tracker,
          new THREE.MeshStandardMaterial({ color: s.color, metalness: 0.4, roughness: 0.55 })
        )
      );
      box.position.set(s.x, 1.3, s.z);
      box.castShadow = !this.isSoftwareGl;
      box.receiveShadow = true;
      const halo = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.RingGeometry(2.0, 2.35, 28)),
        trackMat(this.tracker, new THREE.MeshBasicMaterial({ color: s.color, side: THREE.DoubleSide }))
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(s.x, 0.03, s.z);
      this.scene.add(box, halo);
      return { ...s, id: idx, box };
    });

    const seekerRig = createForjasAvatarGroup(
      {
        armorColor: "#141824",
        accentColor: "#EF4444",
        visorColor: "#F87171",
        finish: "chrome",
        crestStyle: "antenna",
        backpackStyle: "reactor",
      },
      this.tracker
    );
    const beamCone = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.ConeGeometry(3.6, 11, 20, 1, true)),
      trackMat(
        this.tracker,
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    beamCone.rotation.x = Math.PI / 2;
    beamCone.position.set(0, 1.3, -5.8);
    seekerRig.root.add(beamCone);
    seekerRig.root.position.set(0, 0, 15);
    seekerRig.root.visible = false;
    this.scene.add(seekerRig.root);

    const playerRig = createForjasAvatarGroup(this.partyState, this.tracker);
    playerRig.root.add(makeContactShadowDisc(this.tracker, 1.35));
    this.scene.add(playerRig.root);

    const P = { x: 0, z: 3, yaw: 0, phase: 0, ducked: false };
    let round = 1;
    let phaseState: "hide" | "seek" = "hide";
    let phaseTimer = 6.5;
    let seekerYaw = 0;
    let seekerPos = { x: 0, z: 14 };

    this.actions = [{ id: "duck", label: "Agacharse / Esconderse [E]", color: "#2F7BFF" }];

    return {
      useCustomCamera: true,
      onAction: () => {
        P.ducked = !P.ducked;
      },
      onKeyDown: (code) => {
        if (code === "KeyE" || code === "Space") P.ducked = !P.ducked;
      },
      step: (dt) => {
        phaseTimer -= dt;
        const { fwd, str, sprint } = this.readMoveInput();
        const spd = (P.ducked ? 4.2 : sprint ? 10.5 : 8.0);
        let mx = -Math.sin(this.camOrbit.yaw) * fwd + Math.cos(this.camOrbit.yaw) * str;
        let mz = -Math.cos(this.camOrbit.yaw) * fwd - Math.sin(this.camOrbit.yaw) * str;
        const mag = Math.hypot(mx, mz);
        const moving = mag > 0.08;
        if (moving) {
          mx /= mag;
          mz /= mag;
          P.x += mx * spd * dt;
          P.z += mz * spd * dt;
          P.yaw = Math.atan2(-mx, -mz);
          P.phase += dt * 9;
        }
        const pr = Math.hypot(P.x, P.z);
        if (pr > 17.8) {
          P.x = (P.x / pr) * 17.8;
          P.z = (P.z / pr) * 17.8;
        }
        playerRig.root.position.set(P.x, 0, P.z);
        playerRig.root.rotation.y = P.yaw;
        playerRig.root.scale.y = P.ducked ? 0.68 : 1;
        this.animateAvatar(playerRig, moving, 1, dt, P.phase, true);

        // Check cover proximity to any hiding spot
        let behindCover = false;
        for (const s of spots) {
          if (Math.hypot(P.x - s.x, P.z - s.z) < 2.85) {
            // Check if box lies roughly between player and seeker
            const toP = Math.hypot(P.x - seekerPos.x, P.z - seekerPos.z);
            const toBox = Math.hypot(s.x - seekerPos.x, s.z - seekerPos.z);
            if (P.ducked || toBox < toP + 0.4) {
              behindCover = true;
              break;
            }
          }
        }

        if (phaseState === "hide") {
          seekerRig.root.visible = false;
          this.timerText = `Esconderse: ${Math.max(0, phaseTimer).toFixed(1)}s`;
          this.statusText = behindCover
            ? "¡Buen escondite cubierto! Pulsa [E] para agacharte."
            : "¡Corre detrás de un módulo 3D antes de que entre el Buscador!";
          if (phaseTimer <= 0) {
            phaseState = "seek";
            phaseTimer = 10;
            seekerPos = { x: 0, z: 12 };
            seekerRig.root.visible = true;
            this.playSfx("laser");
          }
        } else {
          seekerYaw = Math.sin(this.elapsed * 0.95) * 1.45;
          seekerPos.x = Math.sin(this.elapsed * 0.55) * 7.5;
          seekerPos.z = 11 - Math.abs(Math.sin(this.elapsed * 0.35)) * 12;
          seekerRig.root.position.set(seekerPos.x, 0, seekerPos.z);
          seekerRig.root.rotation.y = seekerYaw;
          this.animateAvatar(seekerRig, true, 1, dt, this.elapsed * 7, true);

          // Check spotlight cone hit
          const dx = P.x - seekerPos.x;
          const dz = P.z - seekerPos.z;
          const d = Math.hypot(dx, dz);
          const fwdX = -Math.sin(seekerYaw);
          const fwdZ = -Math.cos(seekerYaw);
          const dot = d > 0.01 ? (dx / d) * fwdX + (dz / d) * fwdZ : 1;
          const inCone = d < 12.5 && dot > 0.78;
          if (inCone && !behindCover) {
            this.finish(false, "¡El foco del Buscador te descubrió fuera de cobertura!");
            return;
          }

          this.timerText = `Ronda ${round}/2 · ${Math.max(0, phaseTimer).toFixed(1)}s`;
          this.statusText = behindCover
            ? "¡Cubierto en las sombras! No salgas del módulo."
            : "¡CUIDADO! Estás al descubierto; escóndete tras un módulo.";
          if (phaseTimer <= 0) {
            this.score += 200;
            if (round >= 2) {
              this.finish(true, "¡Sobreviviste las 2 rondas de búsqueda sin ser visto!");
              return;
            }
            round++;
            phaseState = "hide";
            phaseTimer = 5.5;
            this.playSfx("checkpoint");
          }
        }

        this.progressText = `Ronda ${round}/2 · ${behindCover ? "CUBIERTO" : "EXPUESTO"}`;
        const horiz = Math.cos(this.camOrbit.pitch) * this.camOrbit.dist;
        const vert = Math.sin(this.camOrbit.pitch) * this.camOrbit.dist;
        _vTmp.set(P.x + Math.sin(this.camOrbit.yaw) * horiz, 1.5 + vert, P.z + Math.cos(this.camOrbit.yaw) * horiz);
        this.camera.position.lerp(_vTmp, 1 - Math.exp(-10 * dt));
        _vLook.set(P.x, 1.1, P.z);
        this.camera.lookAt(_vLook);
      },
    };
  }

  // =========================================================================
  // GAME 3: DISPARATES 3D (Monolitos giratorios de comedia en escenario 3D)
  // =========================================================================
  private buildDisparates3D(): ActiveGameLogic {
    this.setupBaseLighting("#12091E", 0.016, 2.3);
    this.addStudioArenaFloor(15, "#FF6EC7");
    this.camOrbit = { yaw: 0, pitch: 0.25, dist: 12.5, target: new THREE.Vector3(0, 2.1, 0) };

    const columns = [
      { title: "SUJETO", words: ["Un astronauta", "Mi abuela", "Un pingüino", "El comandante"], idx: 0, x: -4.2, color: "#FF6EC7" },
      { title: "ACCIÓN", words: ["baila salsa", "hornea pizza", "programa en 3D", "persigue un pato"], idx: 0, x: 0, color: "#22D3EE" },
      { title: "LUGAR", words: ["en la Luna", "en la ducha", "en un volcán", "en el metro"], idx: 0, x: 4.2, color: "#FACC15" },
    ];

    const monoliths: { group: THREE.Group; targetRotY: number; colIdx: number }[] = [];
    const clickableMeshes: THREE.Object3D[] = [];

    columns.forEach((col, ci) => {
      const g = new THREE.Group();
      g.position.set(col.x, 2.4, -1.5);
      const mats: THREE.MeshStandardMaterial[] = [];
      for (let f = 0; f < 4; f++) {
        const tex = makeTextBoardTexture(col.words[f], col.title, col.color, this.tracker, "#140E24");
        mats.push(
          trackMat(
            this.tracker,
            new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.25 })
          )
        );
      }
      const capMat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: col.color, metalness: 0.7, roughness: 0.25 })
      );
      const cube = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.BoxGeometry(3.1, 2.2, 3.1)),
        [mats[1], mats[3], capMat, capMat, mats[0], mats[2]]
      );
      cube.userData.colIdx = ci;
      clickableMeshes.push(cube);
      g.add(cube);

      const base = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.CylinderGeometry(1.4, 1.8, 1.1, 24)),
        capMat
      );
      base.position.set(col.x, 0.55, -1.5);
      this.scene.add(g, base);
      monoliths.push({ group: g, targetRotY: 0, colIdx: ci });
    });

    // Animated 3D audience bots in front
    const audience = FORJAS_PARTY_BOTS.slice(0, 4).map((b, i) => {
      const rig = createForjasAvatarGroup({ ...b, finish: "metallic" }, this.tracker);
      rig.root.position.set(-4.5 + i * 3, 0, 5.5);
      rig.root.rotation.y = 0; // faces -Z stage!
      this.scene.add(rig.root);
      return { rig, excitement: 0, phase: i * 1.1 };
    });

    let roundsDone = 0;
    let laughTotal = 0;

    const spinCol = (ci: number) => {
      columns[ci].idx = (columns[ci].idx + 1) % 4;
      monoliths[ci].targetRotY += Math.PI / 2;
      this.playSfx("bounce");
    };

    const launchPunchline = () => {
      const s = columns[0].idx;
      const a = columns[1].idx;
      const l = columns[2].idx;
      const bonus = ((s * 3 + a * 5 + l * 7) % 40) + 60;
      laughTotal += bonus;
      this.score += bonus * 2;
      roundsDone++;
      audience.forEach((au) => (au.excitement = 2.0));
      this.playSfx("coin");
      this.statusText = `"${columns[0].words[s]} ${columns[1].words[a]} ${columns[2].words[l]}" — ¡+${bonus}% Risas!`;
      if (roundsDone >= 3) {
        this.finish(true, `¡Show triunfal en 3D con ${laughTotal}% de aplausos totales!`);
      }
    };

    this.actions = [
      { id: "c0", label: "Girar Sujeto", color: "#FF6EC7" },
      { id: "c1", label: "Girar Acción", color: "#22D3EE" },
      { id: "c2", label: "Girar Lugar", color: "#FACC15" },
      { id: "go", label: "¡Lanzar Remate 3D! [Espacio]", color: "#45E98A" },
    ];

    return {
      onAction: (aid) => {
        if (aid === "c0") spinCol(0);
        else if (aid === "c1") spinCol(1);
        else if (aid === "c2") spinCol(2);
        else if (aid === "go") launchPunchline();
      },
      onKeyDown: (code) => {
        if (code === "Space") launchPunchline();
      },
      onClick: (nx, ny) => {
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickableMeshes, false);
        if (hits.length > 0) {
          spinCol(hits[0].object.userData.colIdx as number);
        }
      },
      step: (dt) => {
        for (const m of monoliths) {
          m.group.rotation.y = THREE.MathUtils.damp(m.group.rotation.y, m.targetRotY, 8, dt);
        }
        for (const au of audience) {
          if (au.excitement > 0) {
            au.excitement -= dt;
            au.phase += dt * 12;
            au.rig.root.position.y = Math.abs(Math.sin(au.phase)) * 0.45;
            au.rig.armL.rotation.x = -2.4;
            au.rig.armR.rotation.x = -2.4;
          } else {
            au.rig.root.position.y = 0;
            this.animateAvatar(au.rig, false, 1, dt, au.phase, true);
          }
        }
        this.progressText = `Ronda ${roundsDone}/3 · Risas ${laughTotal}%`;
        this.timerText = "Escenario Comedia 3D";
      },
    };
  }

  // =========================================================================
  // GAME 4: HOMBRE LOBO 3D (Inspección 3D lunar alrededor de la hoguera)
  // =========================================================================
  private buildHombreLobo3D(): ActiveGameLogic {
    this.setupBaseLighting("#080614", 0.025, 1.15);
    this.addStudioArenaFloor(18, "#8A5CFF");
    this.camOrbit = { yaw: 0, pitch: 0.36, dist: 14.5, target: new THREE.Vector3(0, 1.2, 0) };

    // Campfire in center
    const fireGlow = new THREE.PointLight(0xf97316, 4.2, 16, 1.5);
    fireGlow.position.set(0, 1.4, 0);
    this.scene.add(fireGlow);
    const flame = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.ConeGeometry(0.55, 1.35, 8)),
      trackMat(
        this.tracker,
        new THREE.MeshBasicMaterial({ color: 0xfb923c })
      )
    );
    flame.position.y = 0.7;
    this.scene.add(flame);

    const wolfIdx = Math.floor(Math.random() * 5);
    const suspects: {
      idx: number;
      name: string;
      rig: AvatarRig;
      hitbox: THREE.Mesh;
      eyeSpot: THREE.Mesh;
      pawRing: THREE.Mesh;
      eliminated: boolean;
    }[] = [];

    const clickables: THREE.Object3D[] = [];
    FORJAS_PARTY_BOTS.forEach((b, i) => {
      const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const sx = Math.cos(ang) * 6.5;
      const sz = Math.sin(ang) * 6.5;
      const rig = createForjasAvatarGroup({ ...b, finish: "matte" }, this.tracker);
      rig.root.position.set(sx, 0, sz);
      rig.root.lookAt(0, 0, 0);
      rig.root.rotateY(Math.PI);

      const badge = makeNameBadgeSprite(b.name.split(" ").pop() || b.name, b.accentColor, this.tracker);
      badge.position.set(0, 2.45, 0);
      rig.root.add(badge);

      // Subtle red eye glint & paw ring ONLY visible periodically on the real wolf
      const eyeSpot = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.BoxGeometry(0.36, 0.08, 0.08)),
        trackMat(this.tracker, new THREE.MeshBasicMaterial({ color: 0xef4444 }))
      );
      eyeSpot.position.set(0, 1.78, -0.26);
      eyeSpot.visible = false;
      rig.root.add(eyeSpot);

      const pawRing = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.RingGeometry(0.75, 0.95, 18)),
        trackMat(
          this.tracker,
          new THREE.MeshBasicMaterial({ color: 0xa855f7, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
        )
      );
      pawRing.rotation.x = -Math.PI / 2;
      pawRing.position.set(0, 0.03, 0);
      pawRing.visible = false;
      rig.root.add(pawRing);

      const hitbox = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.CylinderGeometry(0.85, 0.85, 2.3, 10)),
        trackMat(this.tracker, new THREE.MeshBasicMaterial({ visible: false }))
      );
      hitbox.position.set(0, 1.15, 0);
      hitbox.userData.susIdx = i;
      rig.root.add(hitbox);
      clickables.push(hitbox);

      this.scene.add(rig.root);
      suspects.push({
        idx: i,
        name: b.name,
        rig,
        hitbox,
        eyeSpot,
        pawRing,
        eliminated: false,
      });
    });

    let votesLeft = 2;
    const accuse = (idx: number) => {
      const s = suspects[idx];
      if (!s || s.eliminated) return;
      if (idx === wolfIdx) {
        this.score += 450;
        this.finish(true, `¡Desenmascaraste a ${s.name} como el Hombre Lobo!`);
      } else {
        s.eliminated = true;
        s.rig.root.scale.setScalar(0.5);
        s.rig.root.position.y = -0.3;
        votesLeft--;
        this.playSfx("hit");
        if (votesLeft <= 0) {
          this.finish(false, `Fallaste las votaciones. ¡El Lobo era ${suspects[wolfIdx].name}!`);
        } else {
          this.statusText = `${s.name} era inocente. Busca el brillo rojo ocular o aura violeta bajo sus pies.`;
        }
      }
    };

    this.actions = suspects.map((s) => ({
      id: `acc_${s.idx}`,
      label: `Acusar: ${s.name.split(" ").pop()}`,
      color: "#8A5CFF",
    }));

    return {
      onAction: (aid) => {
        if (aid.startsWith("acc_")) accuse(Number(aid.slice(4)));
      },
      onClick: (nx, ny) => {
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickables, false);
        if (hits.length > 0) accuse(hits[0].object.userData.susIdx as number);
      },
      step: (dt) => {
        flame.scale.setScalar(1 + Math.sin(this.elapsed * 14) * 0.14);
        fireGlow.intensity = 3.8 + Math.sin(this.elapsed * 11) * 0.9;

        const tellCycle = (this.elapsed % 3.2) < 1.0;
        for (const s of suspects) {
          if (s.eliminated) continue;
          const isWolf = s.idx === wolfIdx;
          s.eyeSpot.visible = isWolf && tellCycle;
          s.pawRing.visible = isWolf && tellCycle;
          if (isWolf && tellCycle) {
            s.rig.headGroup.rotation.y = Math.sin(this.elapsed * 18) * 0.25;
          } else {
            s.rig.headGroup.rotation.y = Math.sin(this.elapsed + s.idx) * 0.08;
          }
          this.animateAvatar(s.rig, false, 1, dt, this.elapsed + s.idx, true);
        }
        this.progressText = `Oportunidades: ${votesLeft}/2`;
        this.timerText = tellCycle ? "¡PULSO LUNAR!" : "Observando aldea...";
      },
    };
  }

  // =========================================================================
  // GAME 5: PILLA PILLA 3D (Persecución rápida en arena 3D con núcleos)
  // =========================================================================
  private buildPillaPilla3D(): ActiveGameLogic {
    this.setupBaseLighting("#071512", 0.014, 2.2);
    this.addStudioArenaFloor(22, "#45E98A");
    this.showDpad = true;
    this.camOrbit.dist = 11.5;

    // 5 collectibles
    const orbs = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2;
      const x = Math.cos(a) * 12;
      const z = Math.sin(a) * 12;
      const m = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.OctahedronGeometry(0.55, 0)),
        trackMat(
          this.tracker,
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.9 })
        )
      );
      m.position.set(x, 1.1, z);
      this.scene.add(m);
      return { m, x, z, alive: true };
    });

    // 2 Fast Chasers
    const chasers = [0, 1].map((idx) => {
      const rig = createForjasAvatarGroup(
        {
          armorColor: "#14261E",
          accentColor: "#FF3B4E",
          visorColor: "#FDE047",
          finish: "chrome",
          crestStyle: "commander",
          backpackStyle: "thruster",
        },
        this.tracker
      );
      const badge = makeNameBadgeSprite(`PILLA ${idx + 1}`, "#FF3B4E", this.tracker);
      badge.position.set(0, 2.45, 0);
      rig.root.add(badge);
      this.scene.add(rig.root);
      return { rig, x: idx === 0 ? -15 : 15, z: -12, yaw: 0, phase: idx * 2 };
    });

    const playerRig = createForjasAvatarGroup(this.partyState, this.tracker);
    playerRig.root.add(makeContactShadowDisc(this.tracker, 1.4));
    this.scene.add(playerRig.root);

    const P = { x: 0, y: 0, z: 8, vy: 0, yaw: 0, phase: 0, onGround: true };
    let timeLeft = 22;
    let orbsPicked = 0;

    return {
      useCustomCamera: true,
      onKeyDown: (code) => {
        if (code === "Space" && P.onGround) {
          P.vy = 11.5;
          P.onGround = false;
          this.playSfx("jump");
        }
      },
      step: (dt) => {
        timeLeft -= dt;
        const { fwd, str, sprint } = this.readMoveInput();
        const spd = sprint ? 11.8 : 8.8;
        let mx = -Math.sin(this.camOrbit.yaw) * fwd + Math.cos(this.camOrbit.yaw) * str;
        let mz = -Math.cos(this.camOrbit.yaw) * fwd - Math.sin(this.camOrbit.yaw) * str;
        const mag = Math.hypot(mx, mz);
        const moving = mag > 0.08;
        if (moving) {
          mx /= mag;
          mz /= mag;
          P.x += mx * spd * dt;
          P.z += mz * spd * dt;
          P.yaw = Math.atan2(-mx, -mz);
          P.phase += dt * (sprint ? 12 : 9);
        }
        const pr = Math.hypot(P.x, P.z);
        if (pr > 20) {
          P.x = (P.x / pr) * 20;
          P.z = (P.z / pr) * 20;
        }
        P.vy -= 27 * dt;
        P.y = Math.max(0, P.y + P.vy * dt);
        if (P.y === 0) {
          P.vy = 0;
          P.onGround = true;
        }
        playerRig.root.position.set(P.x, P.y, P.z);
        playerRig.root.rotation.y = P.yaw;
        this.animateAvatar(playerRig, moving, 1, dt, P.phase, P.onGround);

        for (const o of orbs) {
          if (!o.alive) continue;
          o.m.rotation.y += dt * 2.4;
          if (Math.hypot(P.x - o.x, P.z - o.z) < 1.65) {
            o.alive = false;
            o.m.visible = false;
            orbsPicked++;
            this.score += 150;
            this.playSfx("coin");
            if (orbsPicked >= orbs.length) {
              this.finish(true, "¡Recogiste todos los núcleos sin dejarte pillar!");
              return;
            }
          }
        }

        for (let i = 0; i < chasers.length; i++) {
          const ch = chasers[i];
          const dx = P.x - ch.x;
          const dz = P.z - ch.z;
          const d = Math.hypot(dx, dz) || 1;
          const cSpd = 6.2 + i * 0.6;
          ch.x += (dx / d) * cSpd * dt;
          ch.z += (dz / d) * cSpd * dt;
          ch.yaw = Math.atan2(-dx, -dz);
          ch.phase += dt * 9.5;
          ch.rig.root.position.set(ch.x, 0, ch.z);
          ch.rig.root.rotation.y = ch.yaw;
          this.animateAvatar(ch.rig, true, 1, dt, ch.phase, true);
          if (d < 1.25 && P.y < 1.2) {
            this.finish(false, "¡Un cazador te tocó en la arena!");
            return;
          }
        }

        if (timeLeft <= 0) {
          this.score += 300;
          this.finish(true, "¡Aguantaste el tiempo completo sin que te pillen!");
          return;
        }
        this.progressText = `Núcleos: ${orbsPicked}/5`;
        this.timerText = `${Math.max(0, timeLeft).toFixed(1)}s`;

        const horiz = Math.cos(this.camOrbit.pitch) * this.camOrbit.dist;
        const vert = Math.sin(this.camOrbit.pitch) * this.camOrbit.dist;
        _vTmp.set(P.x + Math.sin(this.camOrbit.yaw) * horiz, P.y + 1.5 + vert, P.z + Math.cos(this.camOrbit.yaw) * horiz);
        this.camera.position.lerp(_vTmp, 1 - Math.exp(-10 * dt));
        _vLook.set(P.x, P.y + 1.2, P.z);
        this.camera.lookAt(_vLook);
      },
    };
  }

  // =========================================================================
  // GAME 6: RAYUELA 3D (Salto secuencial 1 -> 10 sobre losas flotantes en el vacío)
  // =========================================================================
  private buildRayuela3D(): ActiveGameLogic {
    this.setupBaseLighting("#090C1C", 0.015, 2.2);
    this.showDpad = true;
    this.camOrbit.dist = 10.5;

    // Start platform
    const startMesh = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.BoxGeometry(5, 0.7, 5)),
      trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }))
    );
    startMesh.position.set(0, -0.35, 16);
    startMesh.receiveShadow = true;
    this.scene.add(startMesh);

    const layout: [number, number, number][] = [
      [0, 12.2, 1],
      [-1.5, 9.0, 2],
      [1.5, 9.0, 3],
      [0, 5.8, 4],
      [-1.5, 2.6, 5],
      [1.5, 2.6, 6],
      [0, -0.6, 7],
      [-1.5, -3.8, 8],
      [1.5, -3.8, 9],
      [0, -7.2, 10],
    ];

    const tiles = layout.map(([tx, tz, num]) => {
      const tex = makeTextBoardTexture(String(num), num === 10 ? "META" : "", "#FFD93D", this.tracker, "#171D2E");
      const mat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          map: tex,
          emissive: new THREE.Color(num === 1 ? "#FACC15" : "#000000"),
          emissiveIntensity: num === 1 ? 0.45 : 0,
          roughness: 0.35,
          metalness: 0.25,
        })
      );
      const mesh = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(2.4, 0.45, 2.4)), mat);
      mesh.position.set(tx, -0.22, tz);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      return { num, x: tx, z: tz, mesh, mat };
    });

    const playerRig = createForjasAvatarGroup(this.partyState, this.tracker);
    playerRig.root.add(makeContactShadowDisc(this.tracker, 1.3));
    this.scene.add(playerRig.root);

    const P = { x: 0, y: 0, z: 16, vy: 0, yaw: 0, phase: 0, onGround: true };
    let nextTarget = 1;

    return {
      useCustomCamera: true,
      onKeyDown: (code) => {
        if (code === "Space" && P.onGround) {
          P.vy = 11.2;
          P.onGround = false;
          this.playSfx("jump");
        }
      },
      step: (dt) => {
        const { fwd, str, sprint } = this.readMoveInput();
        const spd = sprint ? 9.5 : 7.4;
        let mx = -Math.sin(this.camOrbit.yaw) * fwd + Math.cos(this.camOrbit.yaw) * str;
        let mz = -Math.cos(this.camOrbit.yaw) * fwd - Math.sin(this.camOrbit.yaw) * str;
        const mag = Math.hypot(mx, mz);
        const moving = mag > 0.08;
        if (moving) {
          mx /= mag;
          mz /= mag;
          P.x += mx * spd * dt;
          P.z += mz * spd * dt;
          P.yaw = Math.atan2(-mx, -mz);
          P.phase += dt * 9;
        }

        P.vy -= 28 * dt;
        P.y += P.vy * dt;

        // Ground collision with start deck & tiles
        let groundY = -99;
        if (Math.abs(P.x) < 2.6 && Math.abs(P.z - 16) < 2.6) groundY = 0;
        let standingTile: number | null = null;
        for (const t of tiles) {
          if (Math.abs(P.x - t.x) < 1.32 && Math.abs(P.z - t.z) < 1.32) {
            groundY = Math.max(groundY, 0);
            standingTile = t.num;
          }
        }
        if (P.y <= groundY && groundY > -10 && P.vy <= 0) {
          P.y = groundY;
          P.vy = 0;
          P.onGround = true;
        } else if (groundY < -10) {
          P.onGround = false;
        }

        if (P.onGround && standingTile !== null) {
          if (standingTile === nextTarget) {
            this.score += 80;
            this.playSfx("checkpoint");
            nextTarget++;
            tiles.forEach((t) => {
              t.mat.emissive.set(t.num === nextTarget ? "#FACC15" : t.num < nextTarget ? "#15803D" : "#000000");
              t.mat.emissiveIntensity = t.num === nextTarget ? 0.65 : t.num < nextTarget ? 0.35 : 0;
            });
            if (nextTarget > 10) {
              this.finish(true, "¡Completaste toda la Rayuela 3D del 1 al 10!");
              return;
            }
          } else if (standingTile > nextTarget) {
            this.playSfx("hit");
            P.x = 0;
            P.z = 16;
            P.y = 1.2;
            P.vy = 0;
            this.statusText = `Te saltaste la casilla ${nextTarget}. ¡Debes pisarlas en orden!`;
          }
        }

        if (P.y < -6) {
          this.playSfx("hit");
          const prev = nextTarget > 1 ? tiles[nextTarget - 2] : { x: 0, z: 16 };
          P.x = prev.x;
          P.z = prev.z;
          P.y = 1.6;
          P.vy = 0;
        }

        playerRig.root.position.set(P.x, P.y, P.z);
        playerRig.root.rotation.y = P.yaw;
        this.animateAvatar(playerRig, moving, 1, dt, P.phase, P.onGround);

        this.progressText = `Siguiente Losa: #${Math.min(10, nextTarget)}/10`;
        this.timerText = "Orden 1 → 10";

        const horiz = Math.cos(this.camOrbit.pitch) * this.camOrbit.dist;
        const vert = Math.sin(this.camOrbit.pitch) * this.camOrbit.dist;
        _vTmp.set(P.x + Math.sin(this.camOrbit.yaw) * horiz, Math.max(0, P.y) + 1.6 + vert, P.z + Math.cos(this.camOrbit.yaw) * horiz);
        this.camera.position.lerp(_vTmp, 1 - Math.exp(-10 * dt));
        _vLook.set(P.x, Math.max(0, P.y) + 1.0, P.z - 1.5);
        this.camera.lookAt(_vLook);
      },
    };
  }

  // =========================================================================
  // GAME 7: TRES EN RAYA 3D (Matriz 3x3 de cubos giratorios con tótems 3D)
  // =========================================================================
  private buildTresEnRaya3D(): ActiveGameLogic {
    this.setupBaseLighting("#07111F", 0.012, 2.2);
    this.addStudioArenaFloor(14, "#22E6FF");
    this.camOrbit = { yaw: 0, pitch: 0.56, dist: 11.2, target: new THREE.Vector3(0, 1.5, 0) };

    const board: (0 | 1 | 2)[] = Array(9).fill(0);
    const cellObjs: {
      idx: number;
      group: THREE.Group;
      cube: THREE.Mesh;
      pToken: THREE.Mesh;
      aiToken: THREE.Mesh;
      targetTilt: number;
    }[] = [];
    const clickables: THREE.Object3D[] = [];

    for (let i = 0; i < 9; i++) {
      const r = Math.floor(i / 3);
      const c = i % 3;
      const gx = (c - 1) * 2.7;
      const gz = (r - 1) * 2.7;

      const g = new THREE.Group();
      g.position.set(gx, 1.35, gz);

      const cube = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.BoxGeometry(2.1, 0.65, 2.1)),
        trackMat(
          this.tracker,
          new THREE.MeshStandardMaterial({ color: 0x192438, metalness: 0.65, roughness: 0.25 })
        )
      );
      cube.userData.cellIdx = i;
      clickables.push(cube);

      const pToken = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.OctahedronGeometry(0.68, 0)),
        trackMat(
          this.tracker,
          new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.85, metalness: 0.7 })
        )
      );
      pToken.position.y = 0.85;
      pToken.visible = false;

      const aiToken = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.TorusGeometry(0.55, 0.16, 12, 24)),
        trackMat(
          this.tracker,
          new THREE.MeshStandardMaterial({ color: 0x22e6ff, emissive: 0x0891b2, emissiveIntensity: 0.85, metalness: 0.6 })
        )
      );
      aiToken.rotation.x = Math.PI / 2;
      aiToken.position.y = 0.85;
      aiToken.visible = false;

      g.add(cube, pToken, aiToken);
      this.scene.add(g);
      cellObjs.push({ idx: i, group: g, cube, pToken, aiToken, targetTilt: 0 });
    }

    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    const checkWinner = (): 0 | 1 | 2 => {
      for (const [a, b, c] of lines) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
      }
      return 0;
    };

    let aiWait = 0;
    let locked = false;

    const place = (idx: number, who: 1 | 2) => {
      if (board[idx] !== 0) return false;
      board[idx] = who;
      const cell = cellObjs[idx];
      cell.targetTilt += Math.PI;
      cell.pToken.visible = who === 1;
      cell.aiToken.visible = who === 2;
      this.playSfx(who === 1 ? "coin" : "laser");

      const w = checkWinner();
      if (w === 1) {
        this.score += 350;
        this.finish(true, "¡Tres en raya 3D completado con tótems dorados!");
        return true;
      }
      if (w === 2) {
        this.finish(false, "La IA conectó 3 toros cian antes que tú.");
        return true;
      }
      if (board.every((v) => v !== 0)) {
        // Reset board for tiebreaker!
        this.score += 100;
        this.statusText = "¡Empate! Tablero limpiado para ronda decisiva.";
        (board as (0 | 1 | 2)[]).fill(0);
        cellObjs.forEach((c) => {
          c.pToken.visible = false;
          c.aiToken.visible = false;
        });
        return true;
      }
      return false;
    };

    return {
      onClick: (nx, ny) => {
        if (locked) return;
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickables, false);
        if (hits.length > 0) {
          const idx = hits[0].object.userData.cellIdx as number;
          if (board[idx] === 0) {
            const ended = place(idx, 1);
            if (!ended && board.some((v) => v === 0)) {
              locked = true;
              aiWait = 0.45;
            }
          }
        }
      },
      step: (dt) => {
        for (const c of cellObjs) {
          c.cube.rotation.x = THREE.MathUtils.damp(c.cube.rotation.x, c.targetTilt, 9, dt);
          c.pToken.rotation.y += dt * 1.8;
          c.aiToken.rotation.z += dt * 1.8;
        }
        if (locked) {
          aiWait -= dt;
          if (aiWait <= 0) {
            locked = false;
            const free = board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
            if (free.length > 0) {
              // Smart AI: win or block or center
              let pick = -1;
              for (const who of [2, 1] as const) {
                for (const [a, b, c] of lines) {
                  const vals = [board[a], board[b], board[c]];
                  if (vals.filter((x) => x === who).length === 2 && vals.includes(0)) {
                    pick = [a, b, c][vals.indexOf(0)];
                    break;
                  }
                }
                if (pick >= 0) break;
              }
              if (pick < 0) pick = board[4] === 0 ? 4 : free[Math.floor(Math.random() * free.length)];
              place(pick, 2);
            }
          }
        }
        this.progressText = locked ? "Turno IA..." : "Tu turno (Tótem Dorado)";
        this.timerText = "Tablero 3×3";
      },
    };
  }

  // =========================================================================
  // GAME 8: MEMORIA 3D (12 losas 3D que giran 180° revelando esculturas gemelas)
  // =========================================================================
  private buildMemoria3D(): ActiveGameLogic {
    this.setupBaseLighting("#170D08", 0.012, 2.2);
    this.addStudioArenaFloor(16, "#FF9A3D");
    this.camOrbit = { yaw: 0, pitch: 0.62, dist: 12.2, target: new THREE.Vector3(0, 1.0, 0) };

    const shapes = [
      { id: 0, color: 0xff3b4e, name: "Rubí" },
      { id: 1, color: 0x38bdf8, name: "Toroide" },
      { id: 2, color: 0xfacc15, name: "Pirámide" },
      { id: 3, color: 0x45e98a, name: "Esfera" },
      { id: 4, color: 0xc084fc, name: "Dodecaedro" },
      { id: 5, color: 0xf97316, name: "Prisma" },
    ];
    const deck = [...shapes, ...shapes].sort(() => Math.random() - 0.5);
    const cards: {
      idx: number;
      pairId: number;
      pivot: THREE.Group;
      matched: boolean;
      flipped: boolean;
    }[] = [];
    const clickables: THREE.Object3D[] = [];

    deck.forEach((item, idx) => {
      const r = Math.floor(idx / 4);
      const c = idx % 4;
      const gx = (c - 1.5) * 2.55;
      const gz = (r - 1) * 2.85;

      const pivot = new THREE.Group();
      pivot.position.set(gx, 1.15, gz);

      const slab = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.BoxGeometry(2.0, 0.28, 2.2)),
        trackMat(
          this.tracker,
          new THREE.MeshStandardMaterial({ color: 0x202737, metalness: 0.6, roughness: 0.28 })
        )
      );
      slab.userData.cardIdx = idx;
      clickables.push(slab);

      const gemGeo =
        item.id === 0
          ? trackGeo(this.tracker, new THREE.OctahedronGeometry(0.55, 0))
          : item.id === 1
            ? trackGeo(this.tracker, new THREE.TorusGeometry(0.45, 0.14, 10, 22))
            : item.id === 2
              ? trackGeo(this.tracker, new THREE.ConeGeometry(0.5, 0.85, 4))
              : item.id === 3
                ? trackGeo(this.tracker, new THREE.IcosahedronGeometry(0.5, 1))
                : item.id === 4
                  ? trackGeo(this.tracker, new THREE.DodecahedronGeometry(0.5, 0))
                  : trackGeo(this.tracker, new THREE.BoxGeometry(0.7, 0.7, 0.7));
      const gem = new THREE.Mesh(
        gemGeo,
        trackMat(
          this.tracker,
          new THREE.MeshStandardMaterial({ color: item.color, emissive: item.color, emissiveIntensity: 0.45, metalness: 0.5 })
        )
      );
      // Hidden underneath until flipped 180 deg around Z!
      gem.position.y = -0.52;

      pivot.add(slab, gem);
      this.scene.add(pivot);
      cards.push({ idx, pairId: item.id, pivot, matched: false, flipped: false });
    });

    let open: number[] = [];
    let mismatchTimer = 0;
    let pairsFound = 0;
    let moves = 0;

    return {
      onClick: (nx, ny) => {
        if (mismatchTimer > 0 || open.length >= 2) return;
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickables, false);
        if (hits.length > 0) {
          const ci = hits[0].object.userData.cardIdx as number;
          const card = cards[ci];
          if (card.matched || card.flipped) return;
          card.flipped = true;
          open.push(ci);
          this.playSfx("bounce");

          if (open.length === 2) {
            moves++;
            const [a, b] = [cards[open[0]], cards[open[1]]];
            if (a.pairId === b.pairId) {
              a.matched = true;
              b.matched = true;
              pairsFound++;
              this.score += 180;
              this.playSfx("coin");
              open = [];
              if (pairsFound >= 6) {
                this.finish(true, `¡Encontraste las 6 parejas 3D en ${moves} intentos!`);
              }
            } else {
              mismatchTimer = 0.75;
            }
          }
        }
      },
      step: (dt) => {
        if (mismatchTimer > 0) {
          mismatchTimer -= dt;
          if (mismatchTimer <= 0) {
            open.forEach((idx) => (cards[idx].flipped = false));
            open = [];
          }
        }
        for (const c of cards) {
          const targetZ = c.flipped || c.matched ? Math.PI : 0;
          c.pivot.rotation.z = THREE.MathUtils.damp(c.pivot.rotation.z, targetZ, 10, dt);
        }
        this.progressText = `Parejas: ${pairsFound}/6`;
        this.timerText = `Intentos: ${moves}`;
      },
    };
  }

  // =========================================================================
  // GAME 9: SIMÓN DICE 3D (4 pilones reactores 3D con tonos y rayos de luz)
  // =========================================================================
  private buildSimonDice3D(): ActiveGameLogic {
    this.setupBaseLighting("#090613", 0.014, 2.0);
    this.addStudioArenaFloor(15, "#FF3EA5");
    this.camOrbit = { yaw: 0, pitch: 0.46, dist: 12.2, target: new THREE.Vector3(0, 1.5, 0) };

    const pads = [
      { id: 0, label: "ROJO [1]", hex: 0xff3b4e, x: -3.2, z: -2.2 },
      { id: 1, label: "AMARILLO [2]", hex: 0xfacc15, x: 3.2, z: -2.2 },
      { id: 2, label: "VERDE [3]", hex: 0x45e98a, x: -3.2, z: 2.6 },
      { id: 3, label: "AZUL [4]", hex: 0x22e6ff, x: 3.2, z: 2.6 },
    ].map((p) => {
      const mat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({
          color: p.hex,
          emissive: p.hex,
          emissiveIntensity: 0.18,
          metalness: 0.45,
          roughness: 0.25,
        })
      );
      const pylon = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.CylinderGeometry(1.15, 1.35, 2.2, 24)),
        mat
      );
      pylon.position.set(p.x, 1.1, p.z);
      pylon.userData.padId = p.id;
      const cap = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.SphereGeometry(0.55, 16, 12)),
        mat
      );
      cap.position.set(p.x, 2.55, p.z);
      cap.userData.padId = p.id;
      this.scene.add(pylon, cap);
      return { ...p, mat, pylon, flash: 0 };
    });

    const clickables = pads.map((p) => p.pylon);
    let sequence: number[] = [];
    let round = 1;
    let showing = true;
    let showStep = 0;
    let showTimer = 0.6;
    let inputIdx = 0;

    const addNextAndPlay = () => {
      while (sequence.length < round + 1) {
        sequence.push(Math.floor(Math.random() * 4));
      }
      showing = true;
      showStep = 0;
      showTimer = 0.55;
      inputIdx = 0;
    };
    addNextAndPlay();

    const triggerPad = (pid: number, isUser: boolean) => {
      const p = pads[pid];
      p.flash = 0.45;
      this.playSfx(pid === 0 ? "coin" : pid === 1 ? "checkpoint" : pid === 2 ? "bounce" : "laser");
      if (!isUser || showing) return;

      if (sequence[inputIdx] === pid) {
        inputIdx++;
        this.score += 60;
        if (inputIdx >= sequence.length) {
          round++;
          if (round > 4) {
            this.finish(true, "¡Dominaste las 4 rondas musicales de Simón Dice 3D!");
            return;
          }
          addNextAndPlay();
        }
      } else {
        this.finish(false, `Secuencia incorrecta en la ronda ${round}.`);
      }
    };

    this.actions = pads.map((p) => ({
      id: `p_${p.id}`,
      label: p.label,
      color: `#${p.hex.toString(16).padStart(6, "0")}`,
    }));

    return {
      onAction: (aid) => {
        if (aid.startsWith("p_")) triggerPad(Number(aid.slice(2)), true);
      },
      onKeyDown: (code) => {
        if (code === "Digit1") triggerPad(0, true);
        if (code === "Digit2") triggerPad(1, true);
        if (code === "Digit3") triggerPad(2, true);
        if (code === "Digit4") triggerPad(3, true);
      },
      onClick: (nx, ny) => {
        if (showing) return;
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickables, false);
        if (hits.length > 0) triggerPad(hits[0].object.userData.padId as number, true);
      },
      step: (dt) => {
        if (showing) {
          showTimer -= dt;
          if (showTimer <= 0) {
            if (showStep < sequence.length) {
              triggerPad(sequence[showStep], false);
              showStep++;
              showTimer = 0.65;
            } else {
              showing = false;
              this.statusText = "¡Tu turno! Repite la secuencia tocando los pilones 3D.";
            }
          }
        }
        for (const p of pads) {
          p.flash = Math.max(0, p.flash - dt);
          p.mat.emissiveIntensity = p.flash > 0 ? 1.85 : 0.16;
          p.pylon.scale.y = p.flash > 0 ? 1.15 : 1.0;
        }
        this.progressText = `Ronda ${Math.min(4, round)}/4 · Longitud ${sequence.length}`;
        this.timerText = showing ? "MEMORIZA..." : `Paso ${inputIdx + 1}/${sequence.length}`;
      },
    };
  }

  // =========================================================================
  // GAME 10: PIEDRA PAPEL TIJERA 3D (Duelo de esculturas gigantes en el Coliseo)
  // =========================================================================
  private buildPiedraPapelTijera3D(): ActiveGameLogic {
    this.setupBaseLighting("#0F0C1A", 0.013, 2.3);
    this.addStudioArenaFloor(15, "#B9B8FF");
    this.camOrbit = { yaw: 0, pitch: 0.34, dist: 11.8, target: new THREE.Vector3(0, 1.7, 0) };

    const makeSculpture = (kind: 0 | 1 | 2, colorHex: number): THREE.Group => {
      const g = new THREE.Group();
      const mat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.55, roughness: 0.28 })
      );
      if (kind === 0) {
        // Piedra (roca dodecaedro)
        const rock = new THREE.Mesh(trackGeo(this.tracker, new THREE.DodecahedronGeometry(0.95, 0)), mat);
        rock.castShadow = true;
        g.add(rock);
      } else if (kind === 1) {
        // Papel (pergamino curvado)
        const paper = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(1.5, 0.16, 1.8)), mat);
        paper.castShadow = true;
        g.add(paper);
      } else {
        // Tijera (dos hojas cruzadas)
        const b1 = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(0.22, 0.16, 1.9)), mat);
        b1.rotation.y = 0.45;
        const b2 = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(0.22, 0.16, 1.9)), mat);
        b2.rotation.y = -0.45;
        g.add(b1, b2);
      }
      return g;
    };

    const options: { id: 0 | 1 | 2; name: string; color: number; x: number }[] = [
      { id: 0, name: "PIEDRA", color: 0x94a3b8, x: -3.6 },
      { id: 1, name: "PAPEL", color: 0xfacc15, x: 0 },
      { id: 2, name: "TIJERA", color: 0xf43f5e, x: 3.6 },
    ];
    const clickables: THREE.Object3D[] = [];
    const selectorMeshes = options.map((o) => {
      const s = makeSculpture(o.id, o.color);
      s.position.set(o.x, 1.2, 4.0);
      const hit = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.BoxGeometry(2.1, 1.8, 2.1)),
        trackMat(this.tracker, new THREE.MeshBasicMaterial({ visible: false }))
      );
      hit.userData.pptId = o.id;
      s.add(hit);
      clickables.push(hit);
      this.scene.add(s);
      return s;
    });

    // Center duel sculptures
    const pShowcase = new THREE.Group();
    const aiShowcase = new THREE.Group();
    pShowcase.position.set(-2.2, 2.3, -1.2);
    aiShowcase.position.set(2.2, 2.3, -1.2);
    this.scene.add(pShowcase, aiShowcase);

    let pWins = 0;
    let aiWins = 0;

    const duel = (pick: 0 | 1 | 2) => {
      const aiPick = Math.floor(Math.random() * 3) as 0 | 1 | 2;
      pShowcase.clear();
      aiShowcase.clear();
      pShowcase.add(makeSculpture(pick, options[pick].color));
      aiShowcase.add(makeSculpture(aiPick, options[aiPick].color));

      if (pick === aiPick) {
        this.playSfx("bounce");
        this.statusText = `Empate (${options[pick].name} vs ${options[aiPick].name}). ¡Elige de nuevo!`;
      } else if ((pick === 0 && aiPick === 2) || (pick === 1 && aiPick === 0) || (pick === 2 && aiPick === 1)) {
        pWins++;
        this.score += 140;
        this.playSfx("coin");
        this.statusText = `¡Punto para ti! ${options[pick].name} vence a ${options[aiPick].name}.`;
        if (pWins >= 3) this.finish(true, "¡Ganaste el duelo 3D al mejor de 3!");
      } else {
        aiWins++;
        this.playSfx("hit");
        this.statusText = `Rival anota (${options[aiPick].name} vence a ${options[pick].name}).`;
        if (aiWins >= 3) this.finish(false, "El rival ganó el duelo 3D en el coliseo.");
      }
    };

    this.actions = [
      { id: "k0", label: "Piedra [1]", color: "#94A3B8" },
      { id: "k1", label: "Papel [2]", color: "#FACC15" },
      { id: "k2", label: "Tijera [3]", color: "#F43F5E" },
    ];

    return {
      onAction: (aid) => duel(Number(aid.slice(1)) as 0 | 1 | 2),
      onKeyDown: (code) => {
        if (code === "Digit1") duel(0);
        if (code === "Digit2") duel(1);
        if (code === "Digit3") duel(2);
      },
      onClick: (nx, ny) => {
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickables, false);
        if (hits.length > 0) duel(hits[0].object.userData.pptId as 0 | 1 | 2);
      },
      step: (dt) => {
        selectorMeshes.forEach((m, i) => {
          m.rotation.y += dt * 1.1;
          m.position.y = 1.15 + Math.sin(this.elapsed * 2.5 + i) * 0.12;
        });
        pShowcase.rotation.y += dt * 1.4;
        aiShowcase.rotation.y -= dt * 1.4;
        this.progressText = `Marcador: TÚ ${pWins} - ${aiWins} RIVAL`;
        this.timerText = "Primero a 3";
      },
    };
  }

  // =========================================================================
  // GAME 11: AHORCADO 3D (Arco 3D de cubos de letras + astronauta suspendido)
  // =========================================================================
  private buildAhorcado3D(): ActiveGameLogic {
    this.setupBaseLighting("#120A07", 0.013, 2.2);
    this.addStudioArenaFloor(16, "#FF6B35");
    this.camOrbit = { yaw: 0, pitch: 0.34, dist: 14.5, target: new THREE.Vector3(0, 2.2, 0) };

    const words = ["PLANETA", "ESTRELLA", "COHETE", "GALAXIA", "NEBULOSA", "ORBITA"];
    let word = words[Math.floor(Math.random() * words.length)];
    let revealed = new Set<string>();
    let errors = 0;
    let wordsCleared = 0;

    // 3D Hangman Scaffold + Astronaut Doll
    const beamMat = trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 }));
    const post = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(0.35, 5.2, 0.35)), beamMat);
    post.position.set(-4.5, 2.6, -2.5);
    const arm = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(2.8, 0.28, 0.28)), beamMat);
    arm.position.set(-3.2, 5.05, -2.5);
    this.scene.add(post, arm);

    const doll = createForjasAvatarGroup(this.partyState, this.tracker);
    doll.root.position.set(-2.0, 2.1, -2.5);
    this.scene.add(doll.root);

    // 6 red laser trap bars that appear on errors
    const traps = Array.from({ length: 6 }, (_, i) => {
      const bar = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8)),
        trackMat(this.tracker, new THREE.MeshBasicMaterial({ color: 0xff3b4e }))
      );
      bar.rotation.z = Math.PI / 2;
      bar.position.set(-2.0, 1.9 + i * 0.42, -1.7);
      bar.visible = false;
      this.scene.add(bar);
      return bar;
    });

    // Overhead Word Display Mesh
    const boardMat = trackMat(
      this.tracker,
      new THREE.MeshBasicMaterial({
        map: makeTextBoardTexture("_ ".repeat(word.length), "ADIVINA LA PALABRA", "#FF6B35", this.tracker),
      })
    );
    const boardMesh = new THREE.Mesh(trackGeo(this.tracker, new THREE.PlaneGeometry(8.5, 3.2)), boardMat);
    boardMesh.position.set(2.2, 4.2, -2.5);
    this.scene.add(boardMesh);

    const refreshWordBoard = () => {
      const masked = word
        .split("")
        .map((ch) => (revealed.has(ch) ? ch : "_"))
        .join(" ");
      boardMat.map?.dispose();
      boardMat.map = makeTextBoardTexture(masked, `Palabra ${wordsCleared + 1}/2 · Errores ${errors}/6`, "#FF6B35", this.tracker);
      boardMat.needsUpdate = true;
    };
    refreshWordBoard();

    // 3D Letter Cubes keyboard in 2 rows
    const letters = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
    const clickables: THREE.Object3D[] = [];
    const cubeMats = new Map<string, THREE.MeshStandardMaterial>();
    letters.forEach((lt, i) => {
      const row = Math.floor(i / 9);
      const col = i % 9;
      const x = (col - 4) * 1.35;
      const z = 1.6 + row * 1.45;
      const y = 0.65 + (2 - row) * 0.45;
      const tex = makeTextBoardTexture(lt, "", "#F8FAFC", this.tracker, "#1A2234");
      const mat = trackMat(
        this.tracker,
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })
      );
      const cube = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(1.05, 0.65, 1.05)), mat);
      cube.position.set(x, y, z);
      cube.userData.letter = lt;
      clickables.push(cube);
      cubeMats.set(lt, mat);
      this.scene.add(cube);
    });

    const pickLetter = (lt: string) => {
      const up = lt.toUpperCase();
      if (!cubeMats.has(up) || revealed.has(up)) return;
      const mat = cubeMats.get(up)!;
      if (word.includes(up)) {
        revealed.add(up);
        mat.color.setHex(0x22c55e);
        this.score += 50;
        this.playSfx("coin");
        if (word.split("").every((c) => revealed.has(c))) {
          wordsCleared++;
          this.score += 200;
          if (wordsCleared >= 2) {
            this.finish(true, `¡Resolviste las 2 palabras 3D (${word})!`);
            return;
          }
          // Next word!
          word = words.find((w) => w !== word) || "FORJA";
          revealed = new Set();
          errors = 0;
          traps.forEach((t) => (t.visible = false));
          cubeMats.forEach((m) => m.color.setHex(0xffffff));
          this.playSfx("checkpoint");
        }
      } else {
        revealed.add(up);
        mat.color.setHex(0xef4444);
        if (errors < 6) traps[errors].visible = true;
        errors++;
        this.playSfx("hit");
        if (errors >= 6) {
          this.finish(false, `Se activaron los 6 láseres. La palabra era ${word}.`);
          return;
        }
      }
      refreshWordBoard();
    };

    return {
      onKeyDown: (_code, key) => {
        if (key && key.length === 1) pickLetter(key.toUpperCase());
      },
      onClick: (nx, ny) => {
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickables, false);
        if (hits.length > 0) pickLetter(hits[0].object.userData.letter as string);
      },
      step: (dt) => {
        doll.root.rotation.y = Math.sin(this.elapsed * 1.4) * 0.25;
        this.animateAvatar(doll, false, 1, dt, this.elapsed, true);
        this.progressText = `Palabras: ${wordsCleared}/2`;
        this.timerText = `Errores: ${errors}/6`;
      },
    };
  }

  // =========================================================================
  // GAME 12: SOPA DE LETRAS 3D (Matriz 6x6 flotante + rayos láser entre letras)
  // =========================================================================
  private buildSopaDeLetras3D(): ActiveGameLogic {
    this.setupBaseLighting("#07150C", 0.012, 2.1);
    this.addStudioArenaFloor(15, "#3DDC6A");
    this.camOrbit = { yaw: 0, pitch: 0.64, dist: 12.6, target: new THREE.Vector3(0, 1.0, 0) };

    const grid: string[][] = [
      ["L", "U", "N", "A", "K", "M"],
      ["S", "F", "O", "R", "J", "A"],
      ["O", "P", "A", "T", "E", "R"],
      ["L", "N", "A", "V", "E", "T"],
      ["X", "Z", "Q", "W", "Y", "E"],
      ["C", "A", "S", "A", "B", "D"],
    ];
    // Hidden words: LUNA (row0 0-3), FORJA (row1 1-5), NAVE (row3 1-4), MARTE (col5 0-4)
    const targets = [
      { word: "LUNA", a: "0,0", b: "0,3", cells: ["0,0", "0,1", "0,2", "0,3"], found: false },
      { word: "FORJA", a: "1,1", b: "1,5", cells: ["1,1", "1,2", "1,3", "1,4", "1,5"], found: false },
      { word: "NAVE", a: "3,1", b: "3,4", cells: ["3,1", "3,2", "3,3", "3,4"], found: false },
      { word: "MARTE", a: "0,5", b: "4,5", cells: ["0,5", "1,5", "2,5", "3,5", "4,5"], found: false },
    ];

    const cellMap = new Map<string, { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; r: number; c: number }>();
    const clickables: THREE.Object3D[] = [];

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        const tex = makeTextBoardTexture(grid[r][c], "", "#3DDC6A", this.tracker, "#111D17");
        const mat = trackMat(this.tracker, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3 }));
        const mesh = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(1.35, 0.45, 1.35)), mat);
        mesh.position.set((c - 2.5) * 1.65, 1.1, (r - 2.5) * 1.65);
        mesh.userData.key = `${r},${c}`;
        clickables.push(mesh);
        cellMap.set(`${r},${c}`, { mesh, mat, r, c });
        this.scene.add(mesh);
      }
    }

    let firstKey: string | null = null;

    const resetSelectionTint = () => {
      cellMap.forEach((v, k) => {
        const isDone = targets.some((t) => t.found && t.cells.includes(k));
        v.mat.emissive.setHex(isDone ? 0x22c55e : 0x000000);
        v.mat.emissiveIntensity = isDone ? 0.55 : 0;
      });
    };

    return {
      onClick: (nx, ny) => {
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickables, false);
        if (hits.length === 0) return;
        const key = hits[0].object.userData.key as string;
        if (!firstKey) {
          firstKey = key;
          const cell = cellMap.get(key)!;
          cell.mat.emissive.setHex(0xfacc15);
          cell.mat.emissiveIntensity = 0.7;
          this.playSfx("bounce");
        } else {
          const match = targets.find(
            (t) => !t.found && ((t.a === firstKey && t.b === key) || (t.b === firstKey && t.a === key))
          );
          if (match) {
            match.found = true;
            this.score += 180;
            this.playSfx("coin");
            this.statusText = `¡Encontraste "${match.word}" en la matriz 3D!`;
            if (targets.every((t) => t.found)) {
              this.finish(true, "¡Todas las palabras encontradas en la Sopa de Letras 3D!");
            }
          } else {
            this.playSfx("hit");
            this.statusText = "Esas dos puntas no forman una palabra objetivo.";
          }
          firstKey = null;
          resetSelectionTint();
        }
      },
      step: () => {
        const rem = targets.filter((t) => !t.found).map((t) => t.word).join(" · ");
        this.progressText = `Faltan: ${rem || "¡Listo!"}`;
        this.timerText = `${targets.filter((t) => t.found).length}/4`;
      },
    };
  }

  // =========================================================================
  // GAME 13: CARRERA DE SACOS 3D (4 corredores metidos en sacos 3D saltando vallas)
  // =========================================================================
  private buildCarreraDeSacos3D(): ActiveGameLogic {
    this.setupBaseLighting("#121008", 0.012, 2.3);
    this.camOrbit = { yaw: 0, pitch: 0.28, dist: 9.5, target: new THREE.Vector3(0, 1.2, 0) };

    // 70m Stadium Track along -Z
    const trackFloor = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.BoxGeometry(16, 0.8, 84)),
      trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 }))
    );
    trackFloor.position.set(0, -0.4, -22);
    trackFloor.receiveShadow = true;
    this.scene.add(trackFloor);

    // Finish Arch at z = -54
    const finishArch = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.TorusGeometry(6.5, 0.32, 12, 32, Math.PI)),
      trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.7 }))
    );
    finishArch.position.set(0, 0, -54);
    this.scene.add(finishArch);

    // Hurdles
    const hurdleZs = [-10, -22, -34, -45];
    const hMat = trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0xff3b4e }));
    hurdleZs.forEach((hz) => {
      const h = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(14, 0.55, 0.35)), hMat);
      h.position.set(0, 0.28, hz);
      this.scene.add(h);
    });

    const addSack = (rig: AvatarRig) => {
      const sack = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.CylinderGeometry(0.46, 0.52, 0.95, 14)),
        trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0xc2955d, roughness: 0.9 }))
      );
      sack.position.y = 0.52;
      rig.root.add(sack);
    };

    const pRig = createForjasAvatarGroup(this.partyState, this.tracker);
    addSack(pRig);
    pRig.root.position.set(-4.2, 0, 12);
    this.scene.add(pRig.root);
    const P = { x: -4.2, z: 12, y: 0, vy: 0, vz: 0, onGround: true };

    const bots = FORJAS_PARTY_BOTS.slice(0, 3).map((b, i) => {
      const rig = createForjasAvatarGroup({ ...b, finish: "matte" }, this.tracker);
      addSack(rig);
      const x = -1.4 + i * 2.8;
      rig.root.position.set(x, 0, 12);
      this.scene.add(rig.root);
      return { rig, x, z: 12, y: 0, vy: 0, timer: 0.3 + i * 0.15, speed: 7.4 + i * 0.45 };
    });

    const hop = () => {
      if (!P.onGround) return;
      P.vy = 10.2;
      P.vz = -11.5;
      P.onGround = false;
      this.score += 35;
      this.playSfx("jump");
    };

    this.actions = [{ id: "hop", label: "¡Saltar en Saco! [Espacio / Clic]", color: "#FFD93D" }];

    return {
      useCustomCamera: true,
      onAction: () => hop(),
      onKeyDown: (code) => {
        if (code === "Space" || code === "KeyW" || code === "ArrowUp") hop();
      },
      onClick: () => hop(),
      step: (dt) => {
        P.vy -= 28 * dt;
        P.y += P.vy * dt;
        P.z += P.vz * dt;
        P.vz *= Math.exp(-2.8 * dt);
        if (P.y <= 0) {
          P.y = 0;
          P.vy = 0;
          P.onGround = true;
        }
        pRig.root.position.set(P.x, P.y, P.z);

        for (const b of bots) {
          b.timer -= dt;
          if (b.timer <= 0 && b.y <= 0.01) {
            b.vy = 9.2;
            b.z -= b.speed * 0.55;
            b.timer = 0.58 + Math.random() * 0.22;
          }
          b.vy -= 28 * dt;
          b.y = Math.max(0, b.y + b.vy * dt);
          b.rig.root.position.set(b.x, b.y, b.z);
          if (b.z <= -54) {
            this.finish(false, "¡Un corredor IA cruzó la meta antes que tú!");
            return;
          }
        }

        const pct = Math.min(100, Math.round(((12 - P.z) / 66) * 100));
        this.progressText = `Meta: ${pct}%`;
        this.timerText = "Pulsa Espacio en ritmo";
        if (P.z <= -54) {
          this.score += 350;
          this.finish(true, "¡Ganaste la Carrera de Sacos 3D cruzando la meta primero!");
          return;
        }

        _vTmp.set(P.x + 5.5, P.y + 4.4, P.z + 9.5);
        this.camera.position.lerp(_vTmp, 1 - Math.exp(-10 * dt));
        _vLook.set(0, 1.2, P.z - 5);
        this.camera.lookAt(_vLook);
      },
    };
  }

  // =========================================================================
  // GAME 14: EL PAÑUELO 3D (Duelo de reflejos frente a baliza verde + pañuelo dorado)
  // =========================================================================
  private buildElPanuelo3D(): ActiveGameLogic {
    this.setupBaseLighting("#120816", 0.012, 2.1);
    this.addStudioArenaFloor(15, "#FF3EA5");
    this.camOrbit = { yaw: 0, pitch: 0.34, dist: 12.2, target: new THREE.Vector3(0, 1.4, 0) };

    const ped = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.CylinderGeometry(0.9, 1.1, 1.1, 20)),
      trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 }))
    );
    ped.position.y = 0.55;
    const beaconMat = trackMat(
      this.tracker,
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.85 })
    );
    const beacon = new THREE.Mesh(trackGeo(this.tracker, new THREE.SphereGeometry(0.55, 16, 12)), beaconMat);
    beacon.position.y = 3.2;
    const scarf = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.BoxGeometry(0.9, 0.7, 0.14)),
      trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.5 }))
    );
    scarf.position.y = 1.65;
    this.scene.add(ped, beacon, scarf);

    const pRig = createForjasAvatarGroup(this.partyState, this.tracker);
    pRig.root.position.set(-5.5, 0, 0);
    pRig.root.rotation.y = -Math.PI / 2;
    const botRig = createForjasAvatarGroup({ ...FORJAS_PARTY_BOTS[0], finish: "chrome" }, this.tracker);
    botRig.root.position.set(5.5, 0, 0);
    botRig.root.rotation.y = Math.PI / 2;
    this.scene.add(pRig.root, botRig.root);

    let pScore = 0;
    let botScore = 0;
    let signalGreen = false;
    let waitTimer = 1.8 + Math.random() * 2.2;
    let botReactTimer = 0.55;
    let dashAnim = 0;

    const resetRound = () => {
      signalGreen = false;
      waitTimer = 1.6 + Math.random() * 2.4;
      botReactTimer = 0.52;
      beaconMat.color.setHex(0xef4444);
      beaconMat.emissive.setHex(0xef4444);
      scarf.visible = true;
      pRig.root.position.x = -5.5;
      botRig.root.position.x = 5.5;
    };

    const snatch = () => {
      if (!signalGreen) {
        botScore++;
        this.playSfx("hit");
        this.statusText = "¡SALIDA EN FALSO! La baliza aún estaba roja. Punto para el bot.";
        if (botScore >= 3) this.finish(false, "Perdiste el duelo del Pañuelo por salidas en falso.");
        else resetRound();
        return;
      }
      pScore++;
      this.score += 180;
      dashAnim = 0.4;
      scarf.visible = false;
      this.playSfx("coin");
      this.statusText = "¡RÁPIDO! Arrebataste el pañuelo dorado.";
      if (pScore >= 3) this.finish(true, "¡Reflejos de acero! Ganaste 3 rondas en El Pañuelo 3D.");
      else resetRound();
    };

    this.actions = [{ id: "snatch", label: "¡COGER PAÑUELO! [Espacio / Clic]", color: "#FF3EA5" }];

    return {
      onAction: () => snatch(),
      onKeyDown: (code) => {
        if (code === "Space") snatch();
      },
      onClick: () => snatch(),
      step: (dt) => {
        scarf.rotation.y += dt * 2.5;
        if (dashAnim > 0) {
          dashAnim -= dt;
          pRig.root.position.x = -1.2;
        }
        if (!signalGreen) {
          waitTimer -= dt;
          if (waitTimer <= 0) {
            signalGreen = true;
            beaconMat.color.setHex(0x22c55e);
            beaconMat.emissive.setHex(0x22c55e);
            this.playSfx("checkpoint");
            this.statusText = "¡YA! ¡PULSA ESPACIO O CLIC AHORA!";
          }
        } else {
          botReactTimer -= dt;
          botRig.root.position.x = THREE.MathUtils.lerp(5.5, 1.0, 1 - Math.max(0, botReactTimer / 0.52));
          if (botReactTimer <= 0) {
            botScore++;
            this.playSfx("hit");
            this.statusText = "¡El bot se llevó el pañuelo primero!";
            if (botScore >= 3) this.finish(false, "El bot fue más rápido recogiendo el pañuelo.");
            else resetRound();
          }
        }
        this.progressText = `Rondas: TÚ ${pScore} - ${botScore} BOT`;
        this.timerText = signalGreen ? "¡VERDE — COGE YA!" : "ESPERA AL VERDE...";
      },
    };
  }

  // =========================================================================
  // GAME 15: SILLAS MUSICALES 3D (Baila alrededor y siéntate al parar música)
  // =========================================================================
  private buildSillasMusicales3D(): ActiveGameLogic {
    this.setupBaseLighting("#0D081C", 0.014, 2.2);
    this.addStudioArenaFloor(17, "#8A5CFF");
    this.showDpad = true;
    this.camOrbit = { yaw: 0, pitch: 0.48, dist: 14.2, target: new THREE.Vector3(0, 1.1, 0) };

    const chairs: { x: number; z: number; occupied: boolean; group: THREE.Group }[] = [];
    const rebuildChairs = (count: number) => {
      chairs.forEach((c) => this.scene.remove(c.group));
      chairs.length = 0;
      const mat = trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6 }));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const x = Math.cos(a) * 4.5;
        const z = Math.sin(a) * 4.5;
        const g = new THREE.Group();
        const seat = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(1.1, 0.2, 1.1)), mat);
        seat.position.y = 0.6;
        const back = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(1.1, 0.9, 0.18)), mat);
        back.position.set(0, 1.05, 0.45);
        g.position.set(x, 0, z);
        g.lookAt(0, 0, 0);
        g.add(seat, back);
        this.scene.add(g);
        chairs.push({ x, z, occupied: false, group: g });
      }
    };

    const bots = FORJAS_PARTY_BOTS.slice(0, 4).map((b, i) => {
      const rig = createForjasAvatarGroup({ ...b, finish: "metallic" }, this.tracker);
      this.scene.add(rig.root);
      return { rig, ang: (i / 4) * Math.PI * 2, seated: false, alive: true };
    });

    const pRig = createForjasAvatarGroup(this.partyState, this.tracker);
    pRig.root.add(makeContactShadowDisc(this.tracker, 1.35));
    this.scene.add(pRig.root);

    const P = { x: 0, z: 8.5, yaw: 0, phase: 0, seated: false };
    let round = 1;
    let musicOn = true;
    let stateTimer = 4.5;
    rebuildChairs(4);

    const trySit = () => {
      if (musicOn || P.seated) return;
      for (const ch of chairs) {
        if (!ch.occupied && Math.hypot(P.x - ch.x, P.z - ch.z) < 2.2) {
          ch.occupied = true;
          P.seated = true;
          P.x = ch.x;
          P.z = ch.z;
          this.score += 200;
          this.playSfx("coin");
          this.statusText = "¡Silla asegurada!";
          return;
        }
      }
    };

    this.actions = [{ id: "sit", label: "Sentarse en Silla [E / Clic]", color: "#8A5CFF" }];

    return {
      useCustomCamera: true,
      onAction: () => trySit(),
      onKeyDown: (code) => {
        if (code === "KeyE" || code === "Space") trySit();
      },
      onClick: () => trySit(),
      step: (dt) => {
        stateTimer -= dt;
        const { fwd, str } = this.readMoveInput();
        if (!P.seated) {
          let mx = -Math.sin(this.camOrbit.yaw) * fwd + Math.cos(this.camOrbit.yaw) * str;
          let mz = -Math.cos(this.camOrbit.yaw) * fwd - Math.sin(this.camOrbit.yaw) * str;
          const mag = Math.hypot(mx, mz);
          const moving = mag > 0.08;
          if (moving) {
            mx /= mag;
            mz /= mag;
            P.x += mx * 8.8 * dt;
            P.z += mz * 8.8 * dt;
            P.yaw = Math.atan2(-mx, -mz);
            P.phase += dt * 9;
          }
          pRig.root.position.set(P.x, 0, P.z);
          pRig.root.rotation.y = P.yaw;
          this.animateAvatar(pRig, moving, 1, dt, P.phase, true);
        } else {
          pRig.root.position.set(P.x, 0.55, P.z);
        }

        if (musicOn) {
          for (const b of bots) {
            if (!b.alive) continue;
            b.ang += dt * 1.15;
            b.rig.root.position.set(Math.cos(b.ang) * 8.0, 0, Math.sin(b.ang) * 8.0);
            b.rig.root.rotation.y = -b.ang;
            this.animateAvatar(b.rig, true, 1, dt, this.elapsed * 8, true);
          }
          if (stateTimer <= 0) {
            musicOn = false;
            stateTimer = 4.2;
            gameAudio.stopMusic();
            this.playSfx("laser");
            this.statusText = "¡PARÓ LA MÚSICA! Corre a una silla libre y pulsa [E].";
          }
        } else {
          // Bots rush chairs slightly slower than player can
          for (const b of bots) {
            if (!b.alive || b.seated) continue;
            const free = chairs.find((c) => !c.occupied);
            if (free) {
              const dx = free.x - b.rig.root.position.x;
              const dz = free.z - b.rig.root.position.z;
              const d = Math.hypot(dx, dz);
              if (d < 0.7) {
                free.occupied = true;
                b.seated = true;
                b.rig.root.position.set(free.x, 0.55, free.z);
              } else {
                b.rig.root.position.x += (dx / d) * 4.5 * dt;
                b.rig.root.position.z += (dz / d) * 4.5 * dt;
              }
            }
          }
          if (stateTimer <= 0) {
            if (!P.seated) {
              this.finish(false, "Te quedaste sin silla cuando terminó el turno.");
              return;
            }
            round++;
            if (round > 3) {
              this.finish(true, "¡Campeón absoluto de las Sillas Musicales 3D!");
              return;
            }
            // Eliminate one unseated bot and reduce chairs
            const loser = bots.find((b) => b.alive && !b.seated);
            if (loser) {
              loser.alive = false;
              loser.rig.root.visible = false;
            }
            bots.forEach((b) => (b.seated = false));
            P.seated = false;
            P.z = 8.5;
            musicOn = true;
            stateTimer = 4.0;
            this.updateAudio();
            rebuildChairs(Math.max(1, 5 - round));
            this.statusText = `Ronda ${round}/3: Sigue girando hasta que pare la música.`;
          }
        }

        this.progressText = `Ronda ${round}/3 · Sillas: ${chairs.length}`;
        this.timerText = musicOn ? `Música ON (${stateTimer.toFixed(1)}s)` : `¡SIÉNTATE! (${stateTimer.toFixed(1)}s)`;

        _vTmp.set(P.x + Math.sin(this.camOrbit.yaw) * 12, 8.5, P.z + Math.cos(this.camOrbit.yaw) * 12);
        this.camera.position.lerp(_vTmp, 1 - Math.exp(-8 * dt));
        this.camera.lookAt(0, 1.0, 0);
      },
    };
  }

  // =========================================================================
  // GAME 16: TELÉFONO ROTO 3D (Cabinas acústicas con ondas sonoras y pantallas)
  // =========================================================================
  private buildTelefonoRoto3D(): ActiveGameLogic {
    this.setupBaseLighting("#07131A", 0.012, 2.0);
    this.addStudioArenaFloor(16, "#22E6FF");
    this.camOrbit = { yaw: 0, pitch: 0.28, dist: 14.5, target: new THREE.Vector3(0, 1.8, 0) };

    const scenarios = [
      {
        orig: "El gato vuela en cohete",
        steps: ["El gato vuela en cohete", "El pato suena en paquete", "El plato rueda en tapete"],
        choices: ["El gato vuela en cohete", "El pato suena en paquete", "El rato juega en banquete"],
      },
      {
        orig: "Pizza cósmica con piña",
        steps: ["Pizza cósmica con piña", "Pista cómica con niña", "Prisa tónica con viña"],
        choices: ["Pizza cósmica con piña", "Pista cómica con niña", "Brisa crónica en campiña"],
      },
      {
        orig: "Baila el robot dorado",
        steps: ["Baila el robot dorado", "Canta el rebote morado", "Salta el bigote salado"],
        choices: ["Baila el robot dorado", "Canta el rebote morado", "Calla el lingote helado"],
      },
    ];
    let sIdx = 0;

    // 3 Booth avatars & overhead hologram screens
    const screens: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < 3; i++) {
      const bx = (i - 1) * 5.4;
      const rig = createForjasAvatarGroup({ ...FORJAS_PARTY_BOTS[i], finish: "metallic" }, this.tracker);
      rig.root.position.set(bx, 0, -1.5);
      const sMat = trackMat(
        this.tracker,
        new THREE.MeshBasicMaterial({
          map: makeTextBoardTexture("...", `CABINA ${i + 1}`, "#22E6FF", this.tracker),
        })
      );
      const scr = new THREE.Mesh(trackGeo(this.tracker, new THREE.PlaneGeometry(4.4, 2.2)), sMat);
      scr.position.set(bx, 3.6, -1.5);
      screens.push(sMat);
      this.scene.add(rig.root, scr);
    }

    const pulseSphere = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.SphereGeometry(0.42, 16, 12)),
      trackMat(this.tracker, new THREE.MeshBasicMaterial({ color: 0x22e6ff }))
    );
    pulseSphere.position.set(-5.4, 1.8, -1.5);
    this.scene.add(pulseSphere);

    let waveT = 0;
    const loadScenario = (idx: number) => {
      sIdx = idx;
      waveT = 0;
      const sc = scenarios[idx];
      screens.forEach((sm, bi) => {
        sm.map?.dispose();
        sm.map = makeTextBoardTexture(
          bi === 0 ? "SUSURRO INICIAL" : sc.steps[bi],
          `CABINA ${bi + 1}`,
          "#22E6FF",
          this.tracker
        );
        sm.needsUpdate = true;
      });
      this.choices = [...sc.choices].sort(() => Math.random() - 0.5);
      this.statusText = "Sigue el susurro por las cabinas 3D y deduce la frase original:";
    };
    loadScenario(0);

    return {
      onChoice: (ch) => {
        const sc = scenarios[sIdx];
        if (ch === sc.orig) {
          this.score += 180;
          this.playSfx("coin");
          if (sIdx + 1 >= scenarios.length) {
            this.finish(true, "¡Descifraste todas las transmisiones del Teléfono Roto 3D!");
          } else {
            loadScenario(sIdx + 1);
          }
        } else {
          this.playSfx("hit");
          this.statusText = "Ese fue un error de transmisión. ¡Deduce la frase original real!";
        }
      },
      step: (dt) => {
        waveT = (waveT + dt * 0.55) % 1;
        pulseSphere.position.x = THREE.MathUtils.lerp(-5.4, 5.4, waveT);
        pulseSphere.position.y = 1.8 + Math.sin(waveT * Math.PI * 3) * 0.55;
        this.progressText = `Transmisión ${sIdx + 1}/3`;
        this.timerText = "Deduce la frase original";
      },
    };
  }

  // =========================================================================
  // GAME 17: QUIÉN ES QUIÉN 3D (6 estatuas 3D en pedestales retráctiles)
  // =========================================================================
  private buildQuienEsQuien3D(): ActiveGameLogic {
    this.setupBaseLighting("#130C06", 0.013, 2.2);
    this.addStudioArenaFloor(16, "#FF9A3D");
    this.camOrbit = { yaw: 0, pitch: 0.34, dist: 14.5, target: new THREE.Vector3(0, 1.5, 0) };

    const roster = [
      { name: "VEGA", armor: "#1F2937", accent: "#F97316", visor: "#FDE047", crest: "commander" as const, pack: "thruster" as const, dark: true, crown: false, thruster: true },
      { name: "NORI", armor: "#162032", accent: "#38BDF8", visor: "#22D3EE", crest: "antenna" as const, pack: "reactor" as const, dark: true, crown: false, thruster: false },
      { name: "AURUM", armor: "#CBD5E1", accent: "#EAB308", visor: "#38BDF8", crest: "crown" as const, pack: "thruster" as const, dark: false, crown: true, thruster: true },
      { name: "KAEL", armor: "#CBD5E1", accent: "#EC4899", visor: "#F472B6", crest: "standard" as const, pack: "cape-pack" as const, dark: false, crown: false, thruster: false },
      { name: "REX", armor: "#1E1B2E", accent: "#A855F7", visor: "#E879F9", crest: "crown" as const, pack: "reactor" as const, dark: true, crown: true, thruster: false },
      { name: "TITÁN", armor: "#E2E8F0", accent: "#10B981", visor: "#34D399", crest: "commander" as const, pack: "thruster" as const, dark: false, crown: false, thruster: true },
    ];
    const secretIdx = Math.floor(Math.random() * roster.length);
    const secret = roster[secretIdx];

    const pedestals: { idx: number; holder: THREE.Group; targetY: number; active: boolean }[] = [];
    const clickables: THREE.Object3D[] = [];

    roster.forEach((r, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const holder = new THREE.Group();
      holder.position.set((col - 1) * 4.2, 0, (row - 0.5) * 4.4);

      const ped = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.CylinderGeometry(1.15, 1.35, 0.7, 20)),
        trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0x262f42, metalness: 0.6 }))
      );
      ped.position.y = 0.35;
      const rig = createForjasAvatarGroup(
        { armorColor: r.armor, accentColor: r.accent, visorColor: r.visor, finish: "metallic", crestStyle: r.crest, backpackStyle: r.pack },
        this.tracker
      );
      rig.root.position.y = 0.7;
      const badge = makeNameBadgeSprite(r.name, r.accent, this.tracker);
      badge.position.set(0, 3.15, 0);
      const hit = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.CylinderGeometry(1.1, 1.1, 3.0, 10)),
        trackMat(this.tracker, new THREE.MeshBasicMaterial({ visible: false }))
      );
      hit.position.y = 1.5;
      hit.userData.susIdx = i;
      clickables.push(hit);

      holder.add(ped, rig.root, badge, hit);
      this.scene.add(holder);
      pedestals.push({ idx: i, holder, targetY: 0, active: true });
    });

    const ask = (trait: "dark" | "crown" | "thruster") => {
      const hasIt = secret[trait];
      this.playSfx("laser");
      let dropped = 0;
      roster.forEach((r, i) => {
        if (r[trait] !== hasIt && pedestals[i].active) {
          pedestals[i].active = false;
          pedestals[i].targetY = -2.6;
          dropped++;
        }
      });
      this.statusText = `Escáner: ${hasIt ? "SÍ" : "NO"} cumple ese rasgo (${dropped} descartados). ¡Haz clic en la estatua final!`;
      this.actions = this.actions.map((a) => (a.id === trait ? { ...a, disabled: true } : a));
    };

    this.actions = [
      { id: "dark", label: "¿Armadura Oscura?", color: "#4C7CF3" },
      { id: "crown", label: "¿Tiene Corona?", color: "#FACC15" },
      { id: "thruster", label: "¿Propulsor Doble?", color: "#FF9A3D" },
    ];

    return {
      onAction: (aid) => ask(aid as "dark" | "crown" | "thruster"),
      onClick: (nx, ny) => {
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickables, false);
        if (hits.length > 0) {
          const idx = hits[0].object.userData.susIdx as number;
          if (!pedestals[idx].active) return;
          if (idx === secretIdx) {
            this.score += 380;
            this.finish(true, `¡Exacto! El sospechoso secreto era ${secret.name}.`);
          } else {
            pedestals[idx].active = false;
            pedestals[idx].targetY = -2.6;
            this.playSfx("hit");
            this.statusText = `${roster[idx].name} no era. Usa los filtros o señala otro pedestal.`;
          }
        }
      },
      step: (dt) => {
        for (const p of pedestals) {
          p.holder.position.y = THREE.MathUtils.damp(p.holder.position.y, p.targetY, 7, dt);
        }
        const rem = pedestals.filter((p) => p.active).length;
        this.progressText = `Sospechosos en pie: ${rem}/6`;
        this.timerText = "Clic en estatua para acusar";
      },
    };
  }

  // =========================================================================
  // GAME 18: BINGO 3D (Bombo giratorio con bolas 3D + Cartón 3D clicable)
  // =========================================================================
  private buildBingo3D(): ActiveGameLogic {
    this.setupBaseLighting("#15080D", 0.012, 2.2);
    this.addStudioArenaFloor(15, "#FF3B4E");
    this.camOrbit = { yaw: 0, pitch: 0.45, dist: 12.6, target: new THREE.Vector3(0, 1.8, 0) };

    // Spinning Wireframe Bingo Cage on left
    const cageGroup = new THREE.Group();
    cageGroup.position.set(-4.0, 2.7, -1.5);
    const cage = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.IcosahedronGeometry(1.9, 1)),
      trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0xfacc15, wireframe: true, metalness: 0.8 }))
    );
    cageGroup.add(cage);

    const innerBalls: { mesh: THREE.Mesh; phase: number; speed: number }[] = [];
    for (let i = 0; i < 16; i++) {
      const bm = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.SphereGeometry(0.24, 10, 8)),
        trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xff3b4e : 0x38bdf8 }))
      );
      cageGroup.add(bm);
      innerBalls.push({ mesh: bm, phase: i * 0.7, speed: 3 + (i % 4) });
    }
    this.scene.add(cageGroup);

    // Ejected Active Ball display screen
    const drawnMat = trackMat(
      this.tracker,
      new THREE.MeshBasicMaterial({
        map: makeTextBoardTexture("--", "BOLA ACTUAL", "#FF3B4E", this.tracker),
      })
    );
    const drawnSign = new THREE.Mesh(trackGeo(this.tracker, new THREE.PlaneGeometry(3.4, 2.2)), drawnMat);
    drawnSign.position.set(-4.0, 5.8, -1.5);
    this.scene.add(drawnSign);

    // 3x3 Interactive 3D Bingo Card on right
    const pool = Array.from({ length: 18 }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
    const cardNums = pool.slice(0, 9);
    const called = new Set<number>();
    const marked = Array(9).fill(false);
    const clickables: THREE.Object3D[] = [];
    const tokens: THREE.Mesh[] = [];

    cardNums.forEach((num, i) => {
      const r = Math.floor(i / 3);
      const c = i % 3;
      const gx = 1.2 + c * 2.0;
      const gz = (r - 1) * 2.0;
      const tex = makeTextBoardTexture(String(num), "", "#F8FAFC", this.tracker, "#1D2434");
      const cell = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.BoxGeometry(1.75, 0.35, 1.75)),
        trackMat(this.tracker, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }))
      );
      cell.position.set(gx, 1.0, gz);
      cell.userData.bIdx = i;
      clickables.push(cell);

      const tok = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.CylinderGeometry(0.62, 0.62, 0.16, 20)),
        trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.65 }))
      );
      tok.position.set(gx, 1.26, gz);
      tok.visible = false;
      tokens.push(tok);
      this.scene.add(cell, tok);
    });

    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    let currentBall: number | null = null;
    const remaining = [...pool].sort(() => Math.random() - 0.5);

    const drawBall = () => {
      if (remaining.length === 0) return;
      currentBall = remaining.pop()!;
      called.add(currentBall);
      drawnMat.map?.dispose();
      drawnMat.map = makeTextBoardTexture(`#${currentBall}`, "BOLA DEL BOMBO 3D", "#FF3B4E", this.tracker);
      drawnMat.needsUpdate = true;
      this.playSfx("bounce");
      this.statusText = `Salió la bola #${currentBall}. Si está en tu cartón 3D, ¡haz clic en ella!`;
    };
    drawBall();

    this.actions = [{ id: "draw", label: "Girar Bombo y Sacar Bola 3D", color: "#FF3B4E" }];

    return {
      onAction: () => drawBall(),
      onKeyDown: (code) => {
        if (code === "Space") drawBall();
      },
      onClick: (nx, ny) => {
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickables, false);
        if (hits.length === 0) return;
        const idx = hits[0].object.userData.bIdx as number;
        const val = cardNums[idx];
        if (called.has(val) && !marked[idx]) {
          marked[idx] = true;
          tokens[idx].visible = true;
          this.score += 120;
          this.playSfx("coin");
          if (lines.some(([a, b, c]) => marked[a] && marked[b] && marked[c])) {
            this.score += 300;
            this.finish(true, "¡BINGO 3D! Completaste una línea en tu cartón metálico.");
          }
        } else if (!called.has(val)) {
          this.playSfx("hit");
          this.statusText = `El número ${val} aún no ha salido del bombo.`;
        }
      },
      step: (dt) => {
        cage.rotation.x += dt * 2.2;
        cage.rotation.y += dt * 1.4;
        for (const b of innerBalls) {
          b.phase += dt * b.speed;
          b.mesh.position.set(
            Math.cos(b.phase) * 1.1,
            Math.sin(b.phase * 1.3) * 1.1,
            Math.sin(b.phase * 0.9) * 1.1
          );
        }
        this.progressText = `Bola: ${currentBall ?? "--"} · Marcadas: ${marked.filter(Boolean).length}/9`;
        this.timerText = `Restantes en bombo: ${remaining.length}`;
      },
    };
  }

  // =========================================================================
  // GAME 19: QUIZ TENDENCIA 3D (Plató 3D: corre físicamente a baldosa A / B / C)
  // =========================================================================
  private buildQuizTendencia3D(): ActiveGameLogic {
    this.setupBaseLighting("#071510", 0.012, 2.2);
    this.addStudioArenaFloor(18, "#45E98A");
    this.showDpad = true;
    this.camOrbit = { yaw: 0, pitch: 0.42, dist: 13.5, target: new THREE.Vector3(0, 1.5, 0) };

    const questions = [
      { q: "¿Qué motor dibuja 3D en el navegador?", opts: ["A: WebGL", "B: Bloc Notas", "C: Fax"], ans: 0 },
      { q: "¿Qué tecla suele usarse para saltar?", opts: ["A: BloqNum", "B: Espacio", "C: Pausa"], ans: 1 },
      { q: "¿Cuál es un género clásico de fiesta?", opts: ["A: Hoja Cálculo", "B: Escondite", "C: Antivirus"], ans: 1 },
      { q: "¿En qué estación transcurre este torneo?", opts: ["A: Metro Sur", "B: Estación 2", "C: Forjas Party"], ans: 2 },
    ];
    let qIdx = 0;
    let timer = 9.0;
    let rightCount = 0;

    // Giant TV Stage Screen
    const screenMat = trackMat(
      this.tracker,
      new THREE.MeshBasicMaterial({ map: makeTextBoardTexture("", "", "#45E98A", this.tracker) })
    );
    const screen = new THREE.Mesh(trackGeo(this.tracker, new THREE.PlaneGeometry(14, 4.6)), screenMat);
    screen.position.set(0, 4.8, -8);
    this.scene.add(screen);

    // 3 Giant Physical Answer Pads A, B, C
    const padCoords = [-6.0, 0, 6.0];
    const padColors = ["#FF3B4E", "#2F7BFF", "#45E98A"];
    const padMats: THREE.MeshStandardMaterial[] = [];
    padCoords.forEach((px, i) => {
      const pTex = makeTextBoardTexture(["A", "B", "C"][i], "", padColors[i], this.tracker, "#111827");
      const mat = trackMat(this.tracker, new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.35 }));
      const pad = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(4.4, 0.3, 4.4)), mat);
      pad.position.set(px, 0.15, 0);
      padMats.push(mat);
      this.scene.add(pad);
    });

    const pRig = createForjasAvatarGroup(this.partyState, this.tracker);
    pRig.root.add(makeContactShadowDisc(this.tracker, 1.35));
    this.scene.add(pRig.root);
    const P = { x: 0, z: 6.5, yaw: 0, phase: 0 };

    const loadQ = (i: number) => {
      qIdx = i;
      timer = 9.5;
      const item = questions[i];
      screenMat.map?.dispose();
      screenMat.map = makeTextBoardTexture(item.q, item.opts.join("   |   "), "#45E98A", this.tracker);
      screenMat.needsUpdate = true;
      this.statusText = `${item.q} — ¡Corre sobre la baldosa A, B o C!`;
    };
    loadQ(0);

    return {
      useCustomCamera: true,
      step: (dt) => {
        timer -= dt;
        const { fwd, str } = this.readMoveInput();
        let mx = -Math.sin(this.camOrbit.yaw) * fwd + Math.cos(this.camOrbit.yaw) * str;
        let mz = -Math.cos(this.camOrbit.yaw) * fwd - Math.sin(this.camOrbit.yaw) * str;
        const mag = Math.hypot(mx, mz);
        const moving = mag > 0.08;
        if (moving) {
          mx /= mag;
          mz /= mag;
          P.x += mx * 9.5 * dt;
          P.z += mz * 9.5 * dt;
          P.yaw = Math.atan2(-mx, -mz);
          P.phase += dt * 9;
        }
        P.x = THREE.MathUtils.clamp(P.x, -11, 11);
        P.z = THREE.MathUtils.clamp(P.z, -5, 10);
        pRig.root.position.set(P.x, 0.15, P.z);
        pRig.root.rotation.y = P.yaw;
        this.animateAvatar(pRig, moving, 1, dt, P.phase, true);

        let chosenPad = -1;
        padCoords.forEach((px, i) => {
          const onIt = Math.abs(P.x - px) < 2.2 && Math.abs(P.z) < 2.2;
          if (onIt) chosenPad = i;
          padMats[i].emissive.set(onIt ? padColors[i] : "#000000");
          padMats[i].emissiveIntensity = onIt ? 0.45 : 0;
        });

        if (timer <= 0) {
          if (chosenPad === questions[qIdx].ans) {
            rightCount++;
            this.score += 180;
            this.playSfx("coin");
          } else {
            this.playSfx("hit");
          }
          if (qIdx + 1 >= questions.length) {
            if (rightCount >= 2) this.finish(true, `¡Acertaste ${rightCount}/4 preguntas en el Plató Quiz 3D!`);
            else this.finish(false, `Solo acertaste ${rightCount}/4 respuestas correctas.`);
            return;
          }
          loadQ(qIdx + 1);
        }

        this.progressText = `Pregunta ${qIdx + 1}/4 · Aciertos: ${rightCount}`;
        this.timerText = `${Math.max(0, timer).toFixed(1)}s · Baldosa: ${chosenPad >= 0 ? ["A", "B", "C"][chosenPad] : "Ninguna"}`;

        _vTmp.set(P.x * 0.5, 6.2, P.z + 11.5);
        this.camera.position.lerp(_vTmp, 1 - Math.exp(-8 * dt));
        this.camera.lookAt(0, 2.8, -2.5);
      },
    };
  }

  // =========================================================================
  // GAME 20: PARKOUR 3D (Circuito vertical de bloques, barras móviles y meta)
  // =========================================================================
  private buildParkour3D(): ActiveGameLogic {
    this.setupBaseLighting("#070F22", 0.013, 2.3);
    this.showDpad = true;
    this.camOrbit.dist = 10.5;

    const plats: { x: number; y: number; z: number; sx: number; sz: number; mesh: THREE.Mesh; phase: number; amp: number }[] = [];
    const pMat = trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.45 }));
    const aMat = trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0x2f7bff, emissive: 0x1d4ed8, emissiveIntensity: 0.55 }));

    for (let i = 0; i < 9; i++) {
      const px = i === 0 ? 0 : Math.sin(i * 1.1) * 4.5;
      const pz = 14 - i * 4.6;
      const py = i * 1.1;
      const sx = i === 0 ? 5.0 : 3.2;
      const sz = i === 0 ? 5.0 : 3.2;
      const m = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(sx, 0.5, sz)), i % 2 === 0 ? pMat : aMat);
      m.position.set(px, py - 0.25, pz);
      m.receiveShadow = true;
      this.scene.add(m);
      plats.push({ x: px, y: py, z: pz, sx, sz, mesh: m, phase: i, amp: i > 2 && i < 8 && i % 2 === 1 ? 2.4 : 0 });
    }

    const trophy = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.OctahedronGeometry(0.95, 0)),
      trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.9 }))
    );
    const last = plats[plats.length - 1];
    trophy.position.set(last.x, last.y + 1.5, last.z);
    this.scene.add(trophy);

    const pRig = createForjasAvatarGroup(this.partyState, this.tracker);
    pRig.root.add(makeContactShadowDisc(this.tracker, 1.3));
    this.scene.add(pRig.root);

    const P = { x: 0, y: 0.2, z: 14, vy: 0, yaw: 0, phase: 0, jumps: 2 };

    return {
      useCustomCamera: true,
      onKeyDown: (code) => {
        if (code === "Space" && P.jumps > 0) {
          P.vy = 11.4;
          P.jumps--;
          this.playSfx("jump");
        }
      },
      step: (dt) => {
        trophy.rotation.y += dt * 2.2;
        for (const pl of plats) {
          if (pl.amp > 0) {
            pl.x = Math.sin(this.elapsed * 1.6 + pl.phase) * pl.amp;
            pl.mesh.position.x = pl.x;
          }
        }
        const { fwd, str, sprint } = this.readMoveInput();
        const spd = sprint ? 10.5 : 8.2;
        let mx = -Math.sin(this.camOrbit.yaw) * fwd + Math.cos(this.camOrbit.yaw) * str;
        let mz = -Math.cos(this.camOrbit.yaw) * fwd - Math.sin(this.camOrbit.yaw) * str;
        const mag = Math.hypot(mx, mz);
        const moving = mag > 0.08;
        if (moving) {
          mx /= mag;
          mz /= mag;
          P.x += mx * spd * dt;
          P.z += mz * spd * dt;
          P.yaw = Math.atan2(-mx, -mz);
          P.phase += dt * 9;
        }
        P.vy -= 26 * dt;
        P.y += P.vy * dt;

        let onGround = false;
        for (const pl of plats) {
          if (Math.abs(P.x - pl.x) < pl.sx * 0.56 && Math.abs(P.z - pl.z) < pl.sz * 0.56 && P.y >= pl.y - 0.5 && P.y <= pl.y + 0.35 && P.vy <= 0) {
            P.y = pl.y;
            P.vy = 0;
            P.jumps = 2;
            onGround = true;
          }
        }
        if (P.y < -5) {
          this.playSfx("hit");
          P.x = 0;
          P.z = 14;
          P.y = 0.8;
          P.vy = 0;
        }
        pRig.root.position.set(P.x, P.y, P.z);
        pRig.root.rotation.y = P.yaw;
        this.animateAvatar(pRig, moving, 1, dt, P.phase, onGround);

        if (Math.hypot(P.x - trophy.position.x, P.z - trophy.position.z) < 1.8 && Math.abs(P.y - last.y) < 1.8) {
          this.score += 450;
          this.finish(true, "¡Superaste el circuito de Parkour 3D hasta el Trofeo!");
          return;
        }

        this.progressText = `Altura: ${Math.max(0, P.y).toFixed(1)}m / ${last.y.toFixed(1)}m`;
        this.timerText = "Doble Salto Activo";

        const horiz = Math.cos(this.camOrbit.pitch) * this.camOrbit.dist;
        const vert = Math.sin(this.camOrbit.pitch) * this.camOrbit.dist;
        _vTmp.set(P.x + Math.sin(this.camOrbit.yaw) * horiz, P.y + 1.8 + vert, P.z + Math.cos(this.camOrbit.yaw) * horiz);
        this.camera.position.lerp(_vTmp, 1 - Math.exp(-10 * dt));
        _vLook.set(P.x, P.y + 1.2, P.z - 2);
        this.camera.lookAt(_vLook);
      },
    };
  }

  // =========================================================================
  // GAME 21: VOTA AL IMPOSTOR 3D (Nave/Reactor: detecta sabotaje/trampilla)
  // =========================================================================
  private buildVotaAlImpostor3D(): ActiveGameLogic {
    this.setupBaseLighting("#120816", 0.014, 2.1);
    this.addStudioArenaFloor(18, "#FF3EA5");
    this.camOrbit = { yaw: 0, pitch: 0.42, dist: 16, target: new THREE.Vector3(0, 1.3, 0) };

    // 4 Reactor consoles & 2 Vent hatches
    const ventMat = trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 }));
    [
      [-6, 4],
      [6, -4],
    ].forEach(([vx, vz]) => {
      const v = new THREE.Mesh(trackGeo(this.tracker, new THREE.BoxGeometry(1.6, 0.12, 1.6)), ventMat);
      v.position.set(vx, 0.06, vz);
      this.scene.add(v);
    });

    const impostorIdx = Math.floor(Math.random() * 5);
    const clickables: THREE.Object3D[] = [];
    const bots = FORJAS_PARTY_BOTS.map((b, i) => {
      const rig = createForjasAvatarGroup({ ...b, finish: "metallic" }, this.tracker);
      const a = (i / 5) * Math.PI * 2;
      const x = Math.cos(a) * 6.5;
      const z = Math.sin(a) * 6.5;
      rig.root.position.set(x, 0, z);
      const badge = makeNameBadgeSprite(b.name.split(" ").pop() || b.name, b.accentColor, this.tracker);
      badge.position.set(0, 2.45, 0);
      const glitchOrb = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.OctahedronGeometry(0.32, 0)),
        trackMat(this.tracker, new THREE.MeshBasicMaterial({ color: 0xff3b4e }))
      );
      glitchOrb.position.set(0, 2.9, 0);
      glitchOrb.visible = false;
      const hit = new THREE.Mesh(
        trackGeo(this.tracker, new THREE.CylinderGeometry(0.9, 0.9, 2.3, 10)),
        trackMat(this.tracker, new THREE.MeshBasicMaterial({ visible: false }))
      );
      hit.position.y = 1.15;
      hit.userData.impIdx = i;
      clickables.push(hit);
      rig.root.add(badge, glitchOrb, hit);
      this.scene.add(rig.root);
      return { idx: i, name: b.name, rig, glitchOrb, x, z, tx: -x, tz: -z, phase: i, wait: 0, ejected: false };
    });

    let votes = 2;
    const vote = (idx: number) => {
      const b = bots[idx];
      if (!b || b.ejected) return;
      if (idx === impostorIdx) {
        this.score += 420;
        this.finish(true, `¡${b.name} era el Impostor! Reactor de la nave salvado.`);
      } else {
        b.ejected = true;
        b.rig.root.visible = false;
        votes--;
        this.playSfx("hit");
        if (votes <= 0) this.finish(false, `Tripulación sin votos. ¡El Impostor era ${bots[impostorIdx].name}!`);
        else this.statusText = `${b.name} NO era el Impostor. Observa quién emite chispas rojas al pasar.`;
      }
    };

    this.actions = bots.map((b) => ({
      id: `v_${b.idx}`,
      label: `Votar: ${b.name.split(" ").pop()}`,
      color: "#FF3EA5",
    }));

    return {
      onAction: (aid) => vote(Number(aid.slice(2))),
      onClick: (nx, ny) => {
        _ndc.set(nx, ny);
        _ray.setFromCamera(_ndc, this.camera);
        const hits = _ray.intersectObjects(clickables, false);
        if (hits.length > 0) vote(hits[0].object.userData.impIdx as number);
      },
      step: (dt) => {
        const sabotageWindow = (this.elapsed % 3.4) < 1.15;
        for (const b of bots) {
          if (b.ejected) continue;
          const isImp = b.idx === impostorIdx;
          b.glitchOrb.visible = isImp && sabotageWindow;
          b.glitchOrb.rotation.y += dt * 4;
          const dx = b.tx - b.x;
          const dz = b.tz - b.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.8) {
            const ang = Math.random() * Math.PI * 2;
            b.tx = Math.cos(ang) * 8;
            b.tz = Math.sin(ang) * 8;
          } else {
            const sp = isImp ? 4.4 : 3.1;
            b.x += (dx / d) * sp * dt;
            b.z += (dz / d) * sp * dt;
            b.rig.root.position.set(b.x, 0, b.z);
            b.rig.root.rotation.y = Math.atan2(-dx, -dz);
            b.phase += dt * 7;
            this.animateAvatar(b.rig, true, 1, dt, b.phase, true);
          }
        }
        this.progressText = `Votos: ${votes}/2`;
        this.timerText = sabotageWindow ? "¡SABOTAJE DETECTADO!" : "Vigilando tareas...";
      },
    };
  }

  // =========================================================================
  // GAME 22: DIBUJA Y ADIVINA 3D (Caballete 3D interactivo pintable en vivo)
  // =========================================================================
  private buildDibujaYAdivina3D(): ActiveGameLogic {
    this.setupBaseLighting("#121008", 0.012, 2.2);
    this.addStudioArenaFloor(15, "#FFD93D");
    this.camOrbit = { yaw: 0, pitch: 0.18, dist: 10.2, target: new THREE.Vector3(0, 2.2, 0) };
    this.lockOrbit = true;

    const prompts = ["SOL ESPACIAL", "COHETE DORADO", "CORONA REAL"];
    const targetWord = prompts[Math.floor(Math.random() * prompts.length)];

    // Paintable 3D Canvas Easel
    const paintCanvas = document.createElement("canvas");
    paintCanvas.width = 512;
    paintCanvas.height = 384;
    const pCtx = paintCanvas.getContext("2d")!;
    pCtx.fillStyle = "#0F172A";
    pCtx.fillRect(0, 0, 512, 384);
    pCtx.strokeStyle = "#334155";
    pCtx.lineWidth = 6;
    pCtx.strokeRect(4, 4, 504, 376);

    const paintTex = new THREE.CanvasTexture(paintCanvas);
    paintTex.colorSpace = THREE.SRGBColorSpace;
    this.tracker.texs.push(paintTex);

    const board = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.PlaneGeometry(7.2, 5.4)),
      trackMat(this.tracker, new THREE.MeshBasicMaterial({ map: paintTex }))
    );
    board.position.set(0, 2.6, 0);
    const frame = new THREE.Mesh(
      trackGeo(this.tracker, new THREE.BoxGeometry(7.6, 5.8, 0.25)),
      trackMat(this.tracker, new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7 }))
    );
    frame.position.set(0, 2.6, -0.15);
    this.scene.add(board, frame);

    // Critics watching
    const critics = FORJAS_PARTY_BOTS.slice(0, 3).map((b, i) => {
      const rig = createForjasAvatarGroup({ ...b, finish: "metallic" }, this.tracker);
      rig.root.position.set(-4.2 + i * 4.2, 0, 4.4);
      this.scene.add(rig.root);
      return rig;
    });

    let brushColor = "#FACC15";
    let strokes = 0;
    let painting = false;
    let lastUv: { x: number; y: number } | null = null;
    let mode: "draw" | "guess" = "draw";
    const secretGuessWord = "ESTRELLA";

    const paintAt = (nx: number, ny: number) => {
      _ndc.set(nx, ny);
      _ray.setFromCamera(_ndc, this.camera);
      const hits = _ray.intersectObject(board, false);
      if (hits.length === 0 || !hits[0].uv) {
        lastUv = null;
        return;
      }
      const u = hits[0].uv.x * 512;
      const v = (1 - hits[0].uv.y) * 384;
      pCtx.strokeStyle = brushColor;
      pCtx.lineWidth = 12;
      pCtx.lineCap = "round";
      pCtx.beginPath();
      if (lastUv) pCtx.moveTo(lastUv.x, lastUv.y);
      else pCtx.moveTo(u, v);
      pCtx.lineTo(u, v);
      pCtx.stroke();
      lastUv = { x: u, y: v };
      paintTex.needsUpdate = true;

      if (strokes % 6 === 0) {
        // Spawn tiny 3D relief paint dot
        const dot = new THREE.Mesh(
          trackGeo(this.tracker, new THREE.SphereGeometry(0.11, 8, 8)),
          trackMat(this.tracker, new THREE.MeshBasicMaterial({ color: brushColor }))
        );
        dot.position.copy(hits[0].point).add(new THREE.Vector3(0, 0, 0.08));
        this.scene.add(dot);
      }
      strokes++;

      if (mode === "draw" && strokes >= 36) {
        this.score += 180;
        mode = "guess";
        this.playSfx("coin");
        // Clear easel and draw a glowing star automatically for player to guess!
        pCtx.fillStyle = "#0F172A";
        pCtx.fillRect(0, 0, 512, 384);
        pCtx.strokeStyle = "#22E6FF";
        pCtx.lineWidth = 10;
        pCtx.beginPath();
        for (let k = 0; k <= 10; k++) {
          const ang = (k * Math.PI) / 5 - Math.PI / 2;
          const rad = k % 2 === 0 ? 120 : 50;
          const sx = 256 + Math.cos(ang) * rad;
          const sy = 192 + Math.sin(ang) * rad;
          if (k === 0) pCtx.moveTo(sx, sy);
          else pCtx.lineTo(sx, sy);
        }
        pCtx.stroke();
        paintTex.needsUpdate = true;

        this.statusText = "¡Jurado IA acertó tu dibujo! Ahora ADIVINA qué dibujó la IA en el caballete 3D:";
        this.choices = ["ESTRELLA", "SOL", "NAVE", "PLANETA"];
        this.actions = [];
      }
    };

    this.actions = [
      { id: "col_gold", label: "Pincel Dorado", color: "#FACC15" },
      { id: "col_cyan", label: "Pincel Cian", color: "#22E6FF" },
      { id: "col_pink", label: "Pincel Neón", color: "#FF3EA5" },
      { id: "clear", label: "Limpiar Lienzo", color: "#475569" },
    ];
    this.statusText = `Pinta "${targetWord}" arrastrando en el caballete 3D hasta que el jurado acierte:`;

    return {
      onAction: (aid) => {
        if (aid === "col_gold") brushColor = "#FACC15";
        else if (aid === "col_cyan") brushColor = "#22E6FF";
        else if (aid === "col_pink") brushColor = "#FF3EA5";
        else if (aid === "clear") {
          pCtx.fillStyle = "#0F172A";
          pCtx.fillRect(0, 0, 512, 384);
          paintTex.needsUpdate = true;
        }
      },
      onChoice: (ch) => {
        if (mode !== "guess") return;
        if (ch === secretGuessWord) {
          this.score += 240;
          this.finish(true, "¡Ronda de dibujo y adivinanza 3D superada con éxito!");
        } else {
          this.playSfx("hit");
          this.statusText = "No es esa figura. ¡Observa el trazo neón del caballete!";
        }
      },
      onPointerDown: (nx, ny) => {
        if (mode !== "draw") return;
        painting = true;
        paintAt(nx, ny);
      },
      onPointerMove: (nx, ny) => {
        if (painting && mode === "draw") paintAt(nx, ny);
      },
      onPointerUp: () => {
        painting = false;
        lastUv = null;
      },
      step: (dt) => {
        critics.forEach((c, i) => this.animateAvatar(c, false, 1, dt, this.elapsed + i, true));
        this.progressText =
          mode === "draw" ? `Dibujando: ${targetWord} (${Math.min(100, Math.round((strokes / 36) * 100))}%)` : "Ronda Adivinar IA";
        this.timerText = mode === "draw" ? "Pinta sobre el lienzo 3D" : "Elige la figura 3D";
      },
    };
  }

  // =========================================================================
  // CORE LIFECYCLE, CAMERA & EVENT HANDLERS
  // =========================================================================
  private getNdc(e: PointerEvent): { nx: number; ny: number } {
    const rect = this.renderer.domElement.getBoundingClientRect();
    return {
      nx: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      ny: -((e.clientY - rect.top) / rect.height) * 2 + 1,
    };
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    this.keys[e.code] = true;
    if (e.code === "Space") e.preventDefault();
    if (this.matchState === "playing") {
      this.logic.onKeyDown?.(e.code, e.key);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.dragging = true;
    this.dragDist = 0;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    const { nx, ny } = this.getNdc(e);
    this.logic.onPointerDown?.(nx, ny);
  };

  private onPointerMove = (e: PointerEvent): void => {
    const { nx, ny } = this.getNdc(e);
    this.logic.onPointerMove?.(nx, ny);
    if (!this.dragging || this.lockOrbit) return;
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    this.dragDist += Math.hypot(dx, dy);
    this.camOrbit.yaw -= dx * 0.0055;
    this.camOrbit.pitch = THREE.MathUtils.clamp(this.camOrbit.pitch + dy * 0.004, 0.14, 1.15);
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.logic.onPointerUp?.();
    if (!this.dragging) return;
    this.dragging = false;
    if (this.dragDist < 7 && this.matchState === "playing") {
      const { nx, ny } = this.getNdc(e);
      this.logic.onClick?.(nx, ny);
      this.emitHud(true);
    }
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.camOrbit.dist = THREE.MathUtils.clamp(this.camOrbit.dist + e.deltaY * 0.01, 5.5, 22);
  };

  private bindEvents(): void {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    this.renderer.domElement.addEventListener("wheel", this.onWheel, { passive: false });
  }

  public resize(width: number, height: number): void {
    if (this.destroyed) return;
    const w = Math.max(240, Math.round(width));
    const h = Math.max(200, Math.round(height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private emitHud(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHudEmit < 120) return;
    this.lastHudEmit = now;
    this.onHud?.({
      gameId: this.portal.gameId,
      title: this.portal.title,
      score: this.score,
      progressText: this.progressText,
      timerText: this.timerText,
      statusText: this.statusText,
      controlsHint: this.portal.controlsHint,
      showDpad: this.showDpad,
      actions: this.actions,
      choices: this.choices,
      textInputPrompt: this.textInputPrompt,
      state: this.matchState,
      fps: this.fps,
    });
  }

  private scheduleNextTick = (): void => {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      this.swTimer = window.setTimeout(() => {
        if (!this.destroyed) this.tick(performance.now());
      }, 80);
    } else {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };

  private tick = (now: number): void => {
    if (this.destroyed) return;
    const dt = Math.min(0.06, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.elapsed += dt;

    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (this.matchState === "playing") {
      this.logic.step(dt, this.elapsed);
    }

    if (!this.logic.useCustomCamera) {
      const horiz = Math.cos(this.camOrbit.pitch) * this.camOrbit.dist;
      const vert = Math.sin(this.camOrbit.pitch) * this.camOrbit.dist;
      _vTmp.set(
        this.camOrbit.target.x + Math.sin(this.camOrbit.yaw) * horiz,
        this.camOrbit.target.y + vert,
        this.camOrbit.target.z + Math.cos(this.camOrbit.yaw) * horiz
      );
      this.camera.position.lerp(_vTmp, 1 - Math.exp(-10 * dt));
      this.camera.lookAt(this.camOrbit.target);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        gl.deleteSync(sync);
      }
    }

    this.emitHud(false);
    this.scheduleNextTick();
  };

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.swTimer !== null) clearTimeout(this.swTimer);
    gameAudio.stopMusic();
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    this.renderer.domElement.removeEventListener("wheel", this.onWheel);
    disposeTracker(this.tracker);
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.host.innerHTML = "";
  }
}

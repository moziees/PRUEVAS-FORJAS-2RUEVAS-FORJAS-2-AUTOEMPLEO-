import type { GameMusicPreset } from "../types/studio";

export type GameSfxName =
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
  | "lose";

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  private muted = false;
  private currentMusic: GameMusicPreset = "none";

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
  }

  public playSfx(name: GameSfxName) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const tone = (
      type: OscillatorType,
      f0: number,
      f1: number,
      dur: number,
      vol = 0.12,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      const t0 = now + delay;
      osc.frequency.setValueAtTime(Math.max(30, f0), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    };

    const noise = (dur: number, vol = 0.14, hpFreq = 400) => {
      const len = Math.max(128, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = hpFreq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      src.start(now);
    };

    switch (name) {
      case "jump":
        tone("triangle", 220, 480, 0.12, 0.12);
        break;
      case "land":
        tone("sine", 130, 58, 0.08, 0.08);
        break;
      case "coin":
        tone("sine", 660, 880, 0.08, 0.11);
        tone("sine", 880, 1175, 0.1, 0.1, 0.055);
        break;
      case "checkpoint":
        tone("triangle", 440, 660, 0.1, 0.1);
        tone("triangle", 660, 880, 0.14, 0.11, 0.08);
        break;
      case "bounce":
        tone("sine", 180, 740, 0.16, 0.14);
        break;
      case "dash":
        noise(0.11, 0.12, 1600);
        tone("triangle", 320, 140, 0.09, 0.08);
        break;
      case "shoot":
        tone("sawtooth", 560, 150, 0.09, 0.11);
        noise(0.06, 0.09, 2200);
        break;
      case "laser":
        tone("sine", 980, 220, 0.14, 0.11);
        tone("triangle", 660, 180, 0.12, 0.06);
        break;
      case "boom":
        noise(0.32, 0.24, 520);
        tone("sawtooth", 110, 36, 0.28, 0.16);
        break;
      case "break":
        noise(0.14, 0.15, 1100);
        tone("square", 210, 90, 0.1, 0.08);
        break;
      case "stomp":
        tone("triangle", 280, 110, 0.11, 0.14);
        tone("sine", 420, 620, 0.08, 0.09, 0.05);
        break;
      case "hit":
        tone("sawtooth", 180, 70, 0.16, 0.14);
        noise(0.09, 0.11, 900);
        break;
      case "win":
        tone("triangle", 523, 523, 0.12, 0.12, 0);
        tone("triangle", 659, 659, 0.12, 0.12, 0.1);
        tone("triangle", 784, 784, 0.12, 0.12, 0.2);
        tone("triangle", 1046, 1046, 0.26, 0.14, 0.3);
        break;
      case "lose":
        tone("sawtooth", 310, 220, 0.16, 0.12, 0);
        tone("sawtooth", 220, 130, 0.28, 0.13, 0.14);
        break;
    }
  }

  public startMusic(preset: GameMusicPreset) {
    if (this.currentMusic === preset && this.musicTimer !== null) return;
    this.stopMusic();
    this.currentMusic = preset;
    if (preset === "none") return;

    const bpm =
      preset === "electro"
        ? 128
        : preset === "synthwave"
          ? 120
          : preset === "chiptune"
            ? 144
            : preset === "rock"
              ? 132
              : preset === "epic"
                ? 112
                : preset === "lofi"
                  ? 78
                  : preset === "noir"
                    ? 86
                    : preset === "ambient"
                      ? 84
                      : 106;
    const stepMs = Math.round((60 / bpm / 2) * 1000);
    const scale =
      preset === "epic"
        ? [110, 130.8, 146.8, 164.8, 196, 220]
        : preset === "electro" || preset === "synthwave"
          ? [98, 116.5, 130.8, 146.8, 174.6, 196]
          : preset === "chiptune"
            ? [130.8, 164.8, 196, 220, 261.6, 329.6]
            : preset === "rock"
              ? [82.4, 98, 110, 123.5, 146.8, 164.8]
              : preset === "noir"
                ? [110, 123.5, 130.8, 164.8, 174.6, 207.6]
                : preset === "lofi" || preset === "ambient"
                  ? [130.8, 164.8, 196, 246.9, 261.6]
                  : [110, 130.8, 164.8, 196, 220];

    this.step = 0;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== "running" || !this.masterGain) return;

      const s = this.step++;
      const now = ctx.currentTime;
      const root = scale[(Math.floor(s / 8) * 2) % scale.length];

      // Subtle bass pulse on 8th beats
      if (s % 2 === 0 && preset !== "ambient") {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type =
          preset === "electro" || preset === "synthwave" || preset === "rock"
            ? "sawtooth"
            : preset === "chiptune"
              ? "square"
              : "triangle";
        osc.frequency.setValueAtTime(root * 0.5, now);
        const filt = ctx.createBiquadFilter();
        filt.type = "lowpass";
        filt.frequency.value =
          preset === "electro" || preset === "rock" || preset === "synthwave"
            ? 540
            : preset === "noir" || preset === "lofi"
              ? 280
              : 340;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(
          preset === "lofi" || preset === "noir" ? 0.042 : 0.055,
          now + 0.01
        );
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.18);
      }

      // Melodic arp motif
      if (
        preset === "ambient" || preset === "lofi"
          ? s % 4 === 0
          : preset === "noir"
            ? s % 4 === 0 || s % 8 === 5
            : s % 2 === 1 || s % 4 === 0
      ) {
        const note = scale[(s * 3 + Math.floor(s / 4)) % scale.length];
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type =
          preset === "ambient" || preset === "lofi" || preset === "noir"
            ? "sine"
            : preset === "chiptune"
              ? "square"
              : preset === "synthwave"
                ? "sawtooth"
                : "triangle";
        osc.frequency.setValueAtTime(note * 2, now);
        const dur =
          preset === "ambient" || preset === "lofi" || preset === "noir" ? 0.55 : 0.15;
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(
          preset === "ambient" ? 0.045 : preset === "chiptune" ? 0.025 : 0.032,
          now + 0.015
        );
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }
    }, stepMs);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.currentMusic = "none";
  }
}

export const gameAudio = new GameAudioEngine();

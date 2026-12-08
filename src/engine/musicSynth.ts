import type { MusicSequencerProject } from "../types/studio";

export type MusicStyleId =
  | "minimal"
  | "urbana"
  | "electro"
  | "epica"
  | "cinematografica"
  | "synthwave"
  | "lofi"
  | "rock"
  | "jazz"
  | "techno"
  | "ambient"
  | "chiptune"
  | "trap"
  | "folk";

export interface MusicStyleOption {
  id: MusicStyleId;
  label: string;
  bpm: number;
  keyOffset: number;
  scale: number[];
  progression: number[];
  drums: "soft" | "hiphop" | "electro" | "epic" | "rock" | "techno" | "trap" | "jazz" | "ambient";
  leadWave: OscillatorKind;
  bassWave: OscillatorKind;
  arpWave: OscillatorKind;
}

type OscillatorKind = "sine" | "triangle" | "square" | "sawtooth";

const SAMPLE_RATE = 44100;

export const MUSIC_STYLES: Record<MusicStyleId, MusicStyleOption> = {
  minimal: {
    id: "minimal",
    label: "Minimal / Editorial",
    bpm: 88,
    keyOffset: 0, // C
    scale: [0, 2, 3, 5, 7, 8, 10], // natural minor
    progression: [0, 5, 3, 4],
    drums: "soft",
    leadWave: "sine",
    bassWave: "triangle",
    arpWave: "sine",
  },
  urbana: {
    id: "urbana",
    label: "Urbana / Groove",
    bpm: 92,
    keyOffset: 5, // F
    scale: [0, 2, 3, 5, 7, 9, 10], // dorian
    progression: [0, 3, 4, 2],
    drums: "hiphop",
    leadWave: "triangle",
    bassWave: "sine",
    arpWave: "triangle",
  },
  electro: {
    id: "electro",
    label: "Electro / House",
    bpm: 118,
    keyOffset: 9, // A
    scale: [0, 2, 3, 5, 7, 8, 10],
    progression: [0, 5, 2, 6],
    drums: "electro",
    leadWave: "sawtooth",
    bassWave: "sawtooth",
    arpWave: "triangle",
  },
  epica: {
    id: "epica",
    label: "Épica / Lanzamiento",
    bpm: 108,
    keyOffset: 2, // D
    scale: [0, 2, 3, 5, 7, 8, 10],
    progression: [0, 5, 6, 4],
    drums: "epic",
    leadWave: "sawtooth",
    bassWave: "triangle",
    arpWave: "square",
  },
  cinematografica: {
    id: "cinematografica",
    label: "Cinematográfica",
    bpm: 78,
    keyOffset: 7, // G
    scale: [0, 2, 3, 5, 7, 8, 11], // harmonic minor
    progression: [0, 5, 3, 4],
    drums: "soft",
    leadWave: "triangle",
    bassWave: "sine",
    arpWave: "sine",
  },
  synthwave: {
    id: "synthwave",
    label: "Synthwave / Retro 80s",
    bpm: 118,
    keyOffset: 9, // A
    scale: [0, 2, 3, 5, 7, 9, 10], // dorian
    progression: [0, 5, 3, 4],
    drums: "electro",
    leadWave: "sawtooth",
    bassWave: "sawtooth",
    arpWave: "sawtooth",
  },
  lofi: {
    id: "lofi",
    label: "Lo-Fi / Chill Study",
    bpm: 76,
    keyOffset: 5, // F
    scale: [0, 2, 4, 7, 9, 11], // major7 pentatonic jazz color
    progression: [0, 3, 1, 4],
    drums: "hiphop",
    leadWave: "sine",
    bassWave: "sine",
    arpWave: "triangle",
  },
  rock: {
    id: "rock",
    label: "Rock / Metal Drive",
    bpm: 132,
    keyOffset: 4, // E
    scale: [0, 3, 5, 6, 7, 10], // blues / rock minor pentatonic
    progression: [0, 3, 4, 0],
    drums: "rock",
    leadWave: "sawtooth",
    bassWave: "square",
    arpWave: "sawtooth",
  },
  jazz: {
    id: "jazz",
    label: "Jazz / Noir Lounge",
    bpm: 96,
    keyOffset: 10, // Bb
    scale: [0, 2, 3, 5, 7, 9, 11], // melodic/bebop jazz
    progression: [1, 4, 0, 5],
    drums: "jazz",
    leadWave: "sine",
    bassWave: "triangle",
    arpWave: "sine",
  },
  techno: {
    id: "techno",
    label: "Techno / Industrial",
    bpm: 134,
    keyOffset: 1, // C#
    scale: [0, 1, 3, 5, 7, 8, 10], // phrygian
    progression: [0, 1, 0, 6],
    drums: "techno",
    leadWave: "square",
    bassWave: "sawtooth",
    arpWave: "square",
  },
  ambient: {
    id: "ambient",
    label: "Ambient / Espacial",
    bpm: 68,
    keyOffset: 0, // C
    scale: [0, 2, 4, 6, 7, 9, 11], // lydian dreamy
    progression: [0, 4, 2, 5],
    drums: "ambient",
    leadWave: "sine",
    bassWave: "sine",
    arpWave: "sine",
  },
  chiptune: {
    id: "chiptune",
    label: "Chiptune / 8-Bit Arcade",
    bpm: 146,
    keyOffset: 0, // C
    scale: [0, 2, 4, 5, 7, 9, 11], // bright major arcade
    progression: [0, 4, 5, 3],
    drums: "electro",
    leadWave: "square",
    bassWave: "square",
    arpWave: "square",
  },
  trap: {
    id: "trap",
    label: "Trap / 808 Sub",
    bpm: 140,
    keyOffset: 3, // Eb
    scale: [0, 1, 3, 5, 7, 8, 11], // dark harmonic/phrygian
    progression: [0, 5, 0, 1],
    drums: "trap",
    leadWave: "triangle",
    bassWave: "sine",
    arpWave: "triangle",
  },
  folk: {
    id: "folk",
    label: "Folk / Acústico",
    bpm: 110,
    keyOffset: 7, // G
    scale: [0, 2, 4, 5, 7, 9, 10], // mixolydian
    progression: [0, 6, 3, 0],
    drums: "soft",
    leadWave: "triangle",
    bassWave: "triangle",
    arpWave: "triangle",
  },
};

const DRUM_PATTERNS: Record<
  MusicStyleOption["drums"],
  { kick: number[]; snare: number[]; hat: number[] }
> = {
  soft: {
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
  },
  hiphop: {
    kick: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  },
  electro: {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  epic: {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 1],
    hat: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
  },
  rock: {
    kick: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
  },
  techno: {
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0],
    hat: [0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1],
  },
  trap: {
    kick: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    hat: [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1],
  },
  jazz: {
    kick: [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0],
    hat: [1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1],
  },
  ambient: {
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  },
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// PolyBLEP anti-aliasing correction prevents harsh aliasing buzz on sawtooth/square harmonics
function polyBlep(t: number, dt: number): number {
  if (t < dt) {
    const x = t / dt;
    return x + x - x * x - 1;
  }
  if (t > 1 - dt) {
    const x = (t - 1) / dt;
    return x * x + x + x + 1;
  }
  return 0;
}

function oscSampleBandLimited(
  wave: OscillatorKind,
  phase: number,
  dt: number
): number {
  const p = phase - Math.floor(phase);
  switch (wave) {
    case "square": {
      const s = p < 0.5 ? 1 : -1;
      return s + polyBlep(p, dt) - polyBlep((p + 0.5) % 1, dt);
    }
    case "sawtooth": {
      const s = 2 * p - 1;
      return s - polyBlep(p, dt);
    }
    case "triangle":
      return 4 * Math.abs(p - 0.5) - 1;
    case "sine":
    default:
      return Math.sin(Math.PI * 2 * p);
  }
}

function renderTone(opts: {
  wave: OscillatorKind;
  f0: number;
  f1?: number;
  dur: number;
  vol: number;
  atk?: number;
  sus?: number;
  noise?: number;
  filterHz?: number;
  filterEndHz?: number;
  resonance?: number;
  unisonCents?: number;
  expSlide?: boolean;
  seed?: number;
}): Float32Array {
  const dur = Math.max(0.025, opts.dur);
  const n = Math.floor(dur * SAMPLE_RATE);
  const out = new Float32Array(n);
  const f0 = opts.f0;
  const f1 = opts.f1 ?? f0;
  const atk = opts.atk ?? 0.008;
  const sus = opts.sus ?? 0.45;
  const noise = opts.noise ?? 0;
  const fcStart = opts.filterHz ?? 6000;
  const fcEnd = opts.filterEndHz ?? fcStart * 0.42;
  const qRes = clamp(opts.resonance ?? 0.22, 0.05, 0.85);
  const unisonRatio = opts.unisonCents
    ? Math.pow(2, opts.unisonCents / 1200)
    : 1;
  const rnd = mulberry32((opts.seed ?? 1) * 977);

  let phA = 0;
  let phB = 0.27;
  let svfLow = 0;
  let svfBand = 0;

  for (let i = 0; i < n; i++) {
    const t = i / n;
    const tSec = i / SAMPLE_RATE;
    const f = clamp(
      opts.expSlide
        ? f0 * Math.pow(Math.max(12, f1) / Math.max(12, f0), t)
        : f0 + (f1 - f0) * t,
      18,
      SAMPLE_RATE / 2.2
    );
    const dtA = f / SAMPLE_RATE;
    phA += dtA;

    let sample = oscSampleBandLimited(opts.wave, phA, dtA);
    if (unisonRatio > 1.0005) {
      const dtB = (f * unisonRatio) / SAMPLE_RATE;
      phB += dtB;
      sample = (sample + oscSampleBandLimited(opts.wave, phB, dtB)) * 0.56;
    }

    if (noise > 0) {
      sample = sample * (1 - noise) + (rnd() * 2 - 1) * noise;
    }

    // 2-pole Resonant State Variable Lowpass with Cutoff Envelope
    let outSample = sample;
    if (fcStart < 10500) {
      const envCut = fcEnd + (fcStart - fcEnd) * Math.pow(1 - t, 1.8);
      const g = clamp(
        2 * Math.sin((Math.PI * clamp(envCut, 60, 12000)) / SAMPLE_RATE),
        0.01,
        0.92
      );
      const damp = clamp(1 - qRes, 0.16, 1.4);
      const hp = sample - svfLow - damp * svfBand;
      svfBand += g * hp;
      svfLow += g * svfBand;
      outSample = svfLow;
    }

    let env = 1;
    if (tSec < atk) {
      env = tSec / Math.max(0.001, atk);
    } else {
      const k = Math.max(0, 1 - (tSec - atk) / Math.max(0.01, dur - atk));
      env = sus + (1 - sus) * Math.pow(k, 1.5);
    }
    out[i] = outSample * env * opts.vol;
  }

  const fade = Math.min(n, Math.floor(0.009 * SAMPLE_RATE));
  for (let i = 0; i < fade; i++) {
    out[n - 1 - i] *= i / fade;
  }
  return out;
}

// Studio Stereo Ping-Pong Delay + Schroeder 4-Comb Hall Reverb on Wet Bus
function applyStereoMasterEffects(
  dryLeft: Float32Array,
  dryRight: Float32Array,
  wetLeft: Float32Array,
  wetRight: Float32Array,
  bpm: number
): { left: Float32Array; right: Float32Array } {
  const len = dryLeft.length;
  const outL = new Float32Array(len);
  const outR = new Float32Array(len);

  // Dotted-8th stereo ping-pong delay synced to BPM
  const delaySamplesL = Math.max(
    1,
    Math.min(SAMPLE_RATE, Math.round((60 / bpm) * 0.75 * SAMPLE_RATE))
  );
  const delaySamplesR = Math.max(
    1,
    Math.min(SAMPLE_RATE, Math.round((60 / bpm) * 0.5 * SAMPLE_RATE))
  );
  const dBufL = new Float32Array(delaySamplesL);
  const dBufR = new Float32Array(delaySamplesR);
  let dPosL = 0;
  let dPosR = 0;
  let dLpL = 0;
  let dLpR = 0;

  // Schroeder Comb reverb taps (prime-ish lengths for smooth diffuse tail)
  const combLensL = [1557, 1617, 1491, 1422];
  const combLensR = [1580, 1640, 1514, 1445];
  const combsL = combLensL.map((n) => new Float32Array(n));
  const combsR = combLensR.map((n) => new Float32Array(n));
  const combIdxL = [0, 0, 0, 0];
  const combIdxR = [0, 0, 0, 0];
  const combLpL = [0, 0, 0, 0];
  const combLpR = [0, 0, 0, 0];

  for (let i = 0; i < len; i++) {
    const wl = wetLeft[i];
    const wr = wetRight[i];

    // Ping-pong delay feedback with high-cut warmth
    const tapL = dBufL[dPosL];
    const tapR = dBufR[dPosR];
    dLpL = dLpL * 0.55 + tapL * 0.45;
    dLpR = dLpR * 0.55 + tapR * 0.45;
    dBufL[dPosL] = wl * 0.24 + dLpR * 0.36;
    dBufR[dPosR] = wr * 0.24 + dLpL * 0.36;
    dPosL = (dPosL + 1) % delaySamplesL;
    dPosR = (dPosR + 1) % delaySamplesR;

    // 4 parallel damped comb filters for natural room ambience
    let revL = 0;
    let revR = 0;
    for (let c = 0; c < 4; c++) {
      const bufL = combsL[c];
      const idxL = combIdxL[c];
      const vL = bufL[idxL];
      combLpL[c] = combLpL[c] * 0.35 + vL * 0.65;
      bufL[idxL] = wl + combLpL[c] * 0.72;
      combIdxL[c] = (idxL + 1) % bufL.length;
      revL += vL;

      const bufR = combsR[c];
      const idxR = combIdxR[c];
      const vR = bufR[idxR];
      combLpR[c] = combLpR[c] * 0.35 + vR * 0.65;
      bufR[idxR] = wr + combLpR[c] * 0.72;
      combIdxR[c] = (idxR + 1) % bufR.length;
      revR += vR;
    }

    outL[i] = dryLeft[i] + wl + dLpL * 0.28 + revL * 0.095;
    outR[i] = dryRight[i] + wr + dLpR * 0.28 + revR * 0.095;
  }

  return { left: outL, right: outR };
}

function encodeStereoWav(left: Float32Array, right: Float32Array): Blob {
  const len = left.length;
  const numChannels = 2;
  const bytes = 44 + len * numChannels * 2;
  const buf = new ArrayBuffer(bytes);
  const view = new DataView(buf);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, bytes - 8, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, len * numChannels * 2, true);

  let offset = 44;
  for (let i = 0; i < len; i++) {
    const l = clamp(left[i], -1, 1);
    const r = clamp(right[i], -1, 1);
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buf], { type: "audio/wav" });
}

export interface GenerateMusicOptions {
  style: MusicStyleId;
  bpm?: number;
  seed?: number;
  targetDurationSec?: number;
}

export function synthesizeProceduralMusicWav(options: GenerateMusicOptions): {
  wavBlob: Blob;
  durationSec: number;
} {
  const preset = MUSIC_STYLES[options.style] ?? MUSIC_STYLES.minimal;
  const bpm = clamp(options.bpm ?? preset.bpm, 60, 150);
  const sps = 60 / bpm / 4; // 16th note duration in seconds
  const stepsPerLoop = 64; // 4 bars
  const loopSec = stepsPerLoop * sps;
  const targetSec = Math.max(8, options.targetDurationSec ?? 18);
  const loops = Math.max(1, Math.ceil(targetSec / loopSec));
  const totalSec = loops * loopSec + 1.25;
  const totalSamples = Math.floor(totalSec * SAMPLE_RATE);

  const dryLeft = new Float32Array(totalSamples);
  const dryRight = new Float32Array(totalSamples);
  const wetLeft = new Float32Array(totalSamples);
  const wetRight = new Float32Array(totalSamples);

  const mixInto = (
    targetL: Float32Array,
    targetR: Float32Array,
    mono: Float32Array,
    startSec: number,
    gain: number,
    pan = 0
  ) => {
    const startIdx = Math.floor(startSec * SAMPLE_RATE);
    const gl = clamp(Math.cos(((pan + 1) * Math.PI) / 4), 0, 1);
    const gr = clamp(Math.sin(((pan + 1) * Math.PI) / 4), 0, 1);
    for (let i = 0; i < mono.length; i++) {
      const idx = startIdx + i;
      if (idx >= totalSamples) break;
      const v = mono[i] * gain;
      targetL[idx] += v * gl;
      targetR[idx] += v * gr;
    }
  };

  const rnd = mulberry32((options.seed ?? 19) * 7919 + 13);
  const drumPat = DRUM_PATTERNS[preset.drums];

  const kickSample = renderTone({
    wave: "sine",
    f0: 150,
    f1: 41,
    dur: 0.24,
    vol: 0.9,
    atk: 0.0015,
    sus: 0.05,
    expSlide: true,
    noise: 0.04,
    filterHz: 750,
    filterEndHz: 180,
  });
  const snareSample = renderTone({
    wave: "triangle",
    f0: 215,
    f1: 132,
    dur: 0.18,
    vol: 0.44,
    atk: 0.001,
    sus: 0.05,
    noise: 0.84,
    filterHz: 4200,
    filterEndHz: 1400,
    resonance: 0.2,
  });
  const hatSample = renderTone({
    wave: "square",
    f0: 6200,
    f1: 4800,
    dur: 0.042,
    vol: 0.15,
    atk: 0.001,
    sus: 0.02,
    noise: 0.92,
    filterHz: 8500,
    filterEndHz: 4200,
  });

  const chords = preset.progression.map((deg) => {
    const scale = preset.scale;
    const rootSemi =
      preset.keyOffset + scale[deg % scale.length] + 12 * Math.floor(deg / scale.length);
    const thirdSemi =
      preset.keyOffset + scale[(deg + 2) % scale.length] + (deg + 2 >= scale.length ? 12 : 0);
    const fifthSemi =
      preset.keyOffset + scale[(deg + 4) % scale.length] + (deg + 4 >= scale.length ? 12 : 0);
    return {
      root: 48 + (rootSemi % 12),
      third: 48 + (thirdSemi % 12),
      fifth: 48 + (fifthSemi % 12),
    };
  });

  const arpPattern = [0, 1, 2, 1, 0, 2, 1, 2];

  for (let lp = 0; lp < loops; lp++) {
    const baseSec = lp * loopSec;

    for (let bar = 0; bar < 4; bar++) {
      const ch = chords[bar % chords.length];
      const barStartSec = baseSec + bar * 16 * sps;

      // Lush detuned unison pad triad
      const padDur = 15.8 * sps;
      [ch.root, ch.third, ch.fifth].forEach((midi, ni) => {
        const pad = renderTone({
          wave: "sawtooth",
          f0: midiToFreq(midi),
          dur: padDur,
          vol: 0.16,
          atk: 0.18,
          sus: 0.82,
          filterHz: 1850,
          filterEndHz: 750,
          resonance: 0.28,
          unisonCents: 9,
        });
        mixInto(wetLeft, wetRight, pad, barStartSec, 0.24, ni === 1 ? -0.35 : ni === 2 ? 0.35 : 0);
      });

      for (let step = 0; step < 16; step++) {
        const t = barStartSec + step * sps;

        if (drumPat.kick[step]) mixInto(dryLeft, dryRight, kickSample, t, 0.78, 0);
        if (drumPat.snare[step]) {
          mixInto(dryLeft, dryRight, snareSample, t, 0.38, -0.06);
          mixInto(wetLeft, wetRight, snareSample, t, 0.24, 0.08);
        }
        if (drumPat.hat[step]) mixInto(dryLeft, dryRight, hatSample, t, 0.42, 0.28);

        if (step % 2 === 0 && (step === 0 || step === 6 || step === 10 || rnd() > 0.45)) {
          const bass = renderTone({
            wave: preset.bassWave,
            f0: midiToFreq(ch.root - 12),
            dur: sps * 1.85,
            vol: 0.5,
            atk: 0.006,
            sus: 0.48,
            filterHz: 1450,
            filterEndHz: 320,
            resonance: 0.36,
            unisonCents: preset.bassWave === "sawtooth" ? 6 : 0,
          });
          mixInto(dryLeft, dryRight, bass, t, 0.58, 0);
        }

        if (
          preset.drums === "ambient"
            ? step % 8 === 0
            : preset.drums !== "soft" || step % 4 === 0
        ) {
          const tones = [ch.root + 12, ch.third + 12, ch.fifth + 12];
          const midi = tones[arpPattern[step % 8] % tones.length];
          const arp = renderTone({
            wave: preset.arpWave,
            f0: midiToFreq(midi),
            dur: sps * 1.25,
            vol: 0.26,
            atk: 0.004,
            sus: 0.34,
            filterHz: 4600,
            filterEndHz: 1300,
            resonance: 0.3,
            unisonCents: 7,
          });
          mixInto(wetLeft, wetRight, arp, t, 0.34, -0.3);
        }

        if (step % 4 === 0 && rnd() > 0.35) {
          const pool = [ch.root + 24, ch.third + 12, ch.fifth + 12];
          const midi = pool[Math.floor(rnd() * pool.length)];
          const lead = renderTone({
            wave: preset.leadWave,
            f0: midiToFreq(midi),
            dur: sps * (rnd() > 0.5 ? 2.9 : 1.9),
            vol: 0.26,
            atk: 0.015,
            sus: 0.52,
            filterHz: 5200,
            filterEndHz: 1650,
            resonance: 0.34,
            unisonCents: 11,
          });
          mixInto(wetLeft, wetRight, lead, t, 0.36, 0.2);
        }
      }
    }
  }

  const { left, right } = applyStereoMasterEffects(
    dryLeft,
    dryRight,
    wetLeft,
    wetRight,
    bpm
  );

  let peak = 0;
  for (let i = 0; i < totalSamples; i++) {
    left[i] = Math.tanh(left[i] * 1.06);
    right[i] = Math.tanh(right[i] * 1.06);
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  if (peak > 0.92) {
    const g = 0.92 / peak;
    for (let i = 0; i < totalSamples; i++) {
      left[i] *= g;
      right[i] *= g;
    }
  }

  const fadeSamples = Math.min(totalSamples, Math.floor(0.95 * SAMPLE_RATE));
  for (let i = 0; i < fadeSamples; i++) {
    const k = i / fadeSamples;
    left[totalSamples - 1 - i] *= k;
    right[totalSamples - 1 - i] *= k;
  }

  return {
    wavBlob: encodeStereoWav(left, right),
    durationSec: totalSec,
  };
}

export function synthesizeSequencerPatternWav(music: MusicSequencerProject): {
  wavBlob: Blob;
  durationSec: number;
} {
  const preset = MUSIC_STYLES[music.style] ?? MUSIC_STYLES.electro;
  const bpm = clamp(music.bpm || preset.bpm, 60, 180);
  const steps = Math.max(8, music.steps || 16);
  const sps = 60 / bpm / 4;
  const arrangement =
    music.arrangement && music.arrangement.length > 0
      ? music.arrangement
      : ["A", "B", "A", "C"];
  const barSec = steps * sps;
  const totalSec = arrangement.length * barSec + 1.25;
  const totalSamples = Math.floor(totalSec * SAMPLE_RATE);

  const dryLeft = new Float32Array(totalSamples);
  const dryRight = new Float32Array(totalSamples);
  const wetLeft = new Float32Array(totalSamples);
  const wetRight = new Float32Array(totalSamples);

  const mixInto = (
    targetL: Float32Array,
    targetR: Float32Array,
    mono: Float32Array,
    startSec: number,
    gain: number,
    pan = 0
  ) => {
    const startIdx = Math.floor(startSec * SAMPLE_RATE);
    const gl = clamp(Math.cos(((pan + 1) * Math.PI) / 4), 0, 1);
    const gr = clamp(Math.sin(((pan + 1) * Math.PI) / 4), 0, 1);
    for (let i = 0; i < mono.length; i++) {
      const idx = startIdx + i;
      if (idx >= totalSamples) break;
      const v = mono[i] * gain;
      targetL[idx] += v * gl;
      targetR[idx] += v * gr;
    }
  };

  const kickSample = renderTone({
    wave: "sine",
    f0: 152,
    f1: 41,
    dur: 0.24,
    vol: 0.92,
    atk: 0.0015,
    sus: 0.05,
    expSlide: true,
    noise: 0.04,
    filterHz: 780,
    filterEndHz: 180,
  });
  const snareSample = renderTone({
    wave: "triangle",
    f0: 218,
    f1: 132,
    dur: 0.18,
    vol: 0.46,
    atk: 0.001,
    sus: 0.05,
    noise: 0.84,
    filterHz: 4400,
    filterEndHz: 1450,
    resonance: 0.2,
  });
  const hatSample = renderTone({
    wave: "square",
    f0: 6400,
    f1: 4800,
    dur: 0.045,
    vol: 0.17,
    atk: 0.001,
    sus: 0.02,
    noise: 0.92,
    filterHz: 8800,
    filterEndHz: 4500,
  });

  const scaleOffsets = preset.scale;
  const chordRoots = preset.progression;

  arrangement.forEach((patId, barIdx) => {
    const barStart = barIdx * barSec;
    const patMatrix = music.patterns?.[patId];
    const barDeg = chordRoots[barIdx % chordRoots.length] ?? 0;
    const barShift = scaleOffsets[barDeg % scaleOffsets.length] ?? 0;

    // Warm wide unison pad backing bar
    const padMidi = 48 + ((preset.keyOffset + barShift) % 12);
    [padMidi, padMidi + 4, padMidi + 7].forEach((m, ni) => {
      const pad = renderTone({
        wave: "sawtooth",
        f0: midiToFreq(m),
        dur: barSec * 0.98,
        vol: 0.15,
        atk: 0.1,
        sus: 0.76,
        filterHz: 1750,
        filterEndHz: 720,
        resonance: 0.25,
        unisonCents: 9,
      });
      mixInto(wetLeft, wetRight, pad, barStart, 0.22, ni === 1 ? -0.32 : ni === 2 ? 0.32 : 0);
    });

    music.tracks.forEach((tr, tIdx) => {
      if (tr.muted) return;
      const trVol = clamp(tr.volume ?? 1, 0, 1.5);
      if (trVol <= 0.001) return;
      const row =
        patMatrix && Array.isArray(patMatrix[tIdx])
          ? patMatrix[tIdx]
          : tr.pattern;

      for (let step = 0; step < steps; step++) {
        const val = row[step] ?? 0;
        if (!val) continue;
        const t = barStart + step * sps;
        const vel = (val > 1 ? clamp(val / 127, 0.2, 1) : 1) * trVol;

        if (tr.wave === "kick") {
          mixInto(dryLeft, dryRight, kickSample, t, 0.8 * vel, 0);
        } else if (tr.wave === "snare") {
          mixInto(dryLeft, dryRight, snareSample, t, 0.42 * vel, -0.05);
          mixInto(wetLeft, wetRight, snareSample, t, 0.24 * vel, 0.08);
        } else if (tr.wave === "hat") {
          mixInto(dryLeft, dryRight, hatSample, t, 0.42 * vel, 0.26);
        } else if (tr.wave === "bass") {
          const baseMidi = tr.midiNotes[step % Math.max(1, tr.midiNotes.length)] ?? 36;
          const noteOffset = scaleOffsets[(step + barIdx) % scaleOffsets.length] ?? 0;
          const midi = tr.exactPitch
            ? baseMidi
            : baseMidi + (val > 1 ? 0 : step % 4 === 0 ? barShift : noteOffset);
          const bass = renderTone({
            wave: preset.bassWave,
            f0: midiToFreq(midi),
            dur: sps * 1.75,
            vol: 0.54 * vel,
            atk: 0.005,
            sus: 0.5,
            filterHz: 1550,
            filterEndHz: 340,
            resonance: 0.38,
            unisonCents: preset.bassWave === "sawtooth" ? 6 : 0,
          });
          mixInto(dryLeft, dryRight, bass, t, 0.58, 0);
        } else if (tr.wave === "arp") {
          const baseMidi = tr.midiNotes[step % Math.max(1, tr.midiNotes.length)] ?? 60;
          const noteOffset = scaleOffsets[(step * 2 + barIdx) % scaleOffsets.length] ?? 0;
          const midi = tr.exactPitch ? baseMidi : baseMidi + noteOffset;
          const arp = renderTone({
            wave: preset.arpWave,
            f0: midiToFreq(midi),
            dur: sps * 1.25,
            vol: 0.32 * vel,
            atk: 0.004,
            sus: 0.36,
            filterHz: 4600,
            filterEndHz: 1250,
            resonance: 0.3,
            unisonCents: 7,
          });
          mixInto(wetLeft, wetRight, arp, t, 0.36, -0.28);
        } else {
          const baseMidi = tr.midiNotes[step % Math.max(1, tr.midiNotes.length)] ?? 60;
          const noteOffset = scaleOffsets[(step + barDeg) % scaleOffsets.length] ?? 0;
          const midi = tr.exactPitch ? baseMidi : baseMidi + noteOffset;
          const lead = renderTone({
            wave: preset.leadWave,
            f0: midiToFreq(midi),
            dur: sps * 2.2,
            vol: 0.32 * vel,
            atk: 0.012,
            sus: 0.48,
            filterHz: 5200,
            filterEndHz: 1600,
            resonance: 0.34,
            unisonCents: 11,
          });
          mixInto(wetLeft, wetRight, lead, t, 0.38, 0.2);
        }
      }
    });
  });

  const { left, right } = applyStereoMasterEffects(
    dryLeft,
    dryRight,
    wetLeft,
    wetRight,
    bpm
  );

  let peak = 0;
  for (let i = 0; i < totalSamples; i++) {
    left[i] = Math.tanh(left[i] * 1.06);
    right[i] = Math.tanh(right[i] * 1.06);
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  if (peak > 0.92) {
    const g = 0.92 / peak;
    for (let i = 0; i < totalSamples; i++) {
      left[i] *= g;
      right[i] *= g;
    }
  }
  const fadeSamples = Math.min(totalSamples, Math.floor(0.85 * SAMPLE_RATE));
  for (let i = 0; i < fadeSamples; i++) {
    const k = i / fadeSamples;
    left[totalSamples - 1 - i] *= k;
    right[totalSamples - 1 - i] *= k;
  }

  return {
    wavBlob: encodeStereoWav(left, right),
    durationSec: totalSec,
  };
}

/**
 * Ruídos de cena (SPEC-030 §2.7), todos feitos na hora: cada som é uma pilha de camadas de ruído
 * filtrado e de tons. Nenhum arquivo de áudio entra no jogo.
 */

/** Ruído branco por um filtro que anda de `from` a `to`. */
export interface NoiseLayer {
  readonly noise: BiquadFilterType;
  readonly from: number;
  readonly to: number;
  readonly q?: number;
  readonly at?: number;
  readonly ms: number;
  readonly gain: number;
  /** Tempo até o volume cheio, em ms; padrão: instantâneo. */
  readonly swell?: number;
}
export interface ToneLayer {
  readonly wave: OscillatorType;
  readonly from: number;
  readonly to: number;
  readonly at?: number;
  readonly ms: number;
  readonly gain: number;
  readonly swell?: number;
}
export type Layer = NoiseLayer | ToneLayer;

const hiss = (noise: BiquadFilterType, from: number, to: number, ms: number, gain: number, at = 0, q = 0.8, swell = 0): NoiseLayer => ({ noise, from, to, ms, gain, at, q, swell });
const tone = (wave: OscillatorType, from: number, to: number, ms: number, gain: number, at = 0, swell = 0): ToneLayer => ({ wave, from, to, ms, gain, at, swell });
const times = (n: number, gap: number, layer: (at: number, i: number) => Layer | readonly Layer[]): readonly Layer[] => Array.from({ length: n }, (_, i) => layer(i * gap, i)).flat();

export const FOLEY = {
  // Impactos
  tap: [hiss('lowpass', 900, 300, 40, 0.3), tone('sine', 190, 90, 60, 0.35)],
  thud: [hiss('lowpass', 700, 120, 130, 0.45), tone('sine', 150, 48, 170, 0.7)],
  boom: [hiss('lowpass', 2_400, 60, 620, 0.8), tone('sine', 120, 28, 560, 0.95), hiss('bandpass', 900, 200, 260, 0.35, 40)],
  slap: [hiss('highpass', 1_800, 900, 60, 0.75), hiss('bandpass', 700, 300, 90, 0.5), tone('sine', 210, 80, 90, 0.4)],
  wood: [tone('triangle', 420, 260, 70, 0.55), tone('sine', 180, 110, 110, 0.4), hiss('bandpass', 1_200, 600, 40, 0.3)],
  clang: [tone('square', 620, 590, 420, 0.1), tone('triangle', 933, 900, 520, 0.24), tone('triangle', 1_487, 1_460, 380, 0.16), hiss('highpass', 3_000, 2_000, 40, 0.4)],
  // Materiais
  coin: [tone('square', 988, 988, 60, 0.12), tone('square', 1_319, 1_319, 240, 0.13, 60), tone('triangle', 2_637, 2_637, 200, 0.08, 60)],
  coins: times(6, 48, (at, i) => tone('square', 1_050 + ((i * 370) % 900), 1_050 + ((i * 370) % 900), 90, 0.09, at)),
  glass: [hiss('highpass', 5_200, 3_000, 180, 0.5), ...times(6, 38, (at, i) => tone('triangle', 2_100 + ((i * 713) % 2_400), 1_900 + ((i * 713) % 2_400), 200 - i * 18, 0.13, at))],
  crack: [hiss('highpass', 2_400, 1_200, 26, 0.8), hiss('bandpass', 3_200, 1_600, 60, 0.4, 34), tone('triangle', 1_800, 900, 50, 0.2)],
  paper: times(3, 42, (at) => hiss('bandpass', 3_600, 2_000, 70, 0.26, at, 1.2, 14)),
  rip: [hiss('bandpass', 1_200, 4_800, 260, 0.55, 0, 1.6, 30), ...times(7, 34, (at) => hiss('highpass', 3_000, 2_600, 18, 0.24, at))],
  splash: [hiss('lowpass', 1_800, 320, 190, 0.55), tone('sine', 420, 130, 130, 0.32), ...times(3, 60, (at, i) => tone('sine', 520 - i * 90, 860 - i * 60, 50, 0.13, 70 + at))],
  crumble: times(6, 32, (at, i) => hiss('bandpass', 900 + ((i * 410) % 900), 600, 34, 0.32, at, 2)),
  leaf: times(5, 60, (at) => hiss('highpass', 4_000, 3_200, 60, 0.11, at, 0.7, 20)),
  // Movimento
  whoosh: [hiss('bandpass', 500, 2_600, 130, 0.5, 0, 1.4, 90), hiss('bandpass', 2_600, 500, 150, 0.42, 130, 1.4)],
  wind: [hiss('bandpass', 300, 1_100, 700, 0.5, 0, 2.6, 420), hiss('bandpass', 1_100, 260, 800, 0.46, 640, 2.6, 80)],
  spin: times(5, 95, (at, i) => hiss('bandpass', 700 + i * 160, 1_700 + i * 160, 90, 0.3, at, 2.2, 44)),
  spring: [tone('triangle', 160, 720, 90, 0.36), ...times(5, 58, (at, i) => tone('triangle', 620 - i * 50, 440 - i * 40, 56, 0.24 - i * 0.04, 90 + at))],
  flutter: times(8, 36, (at) => hiss('bandpass', 1_500, 800, 30, 0.26, at, 1.8, 10)),
  sweep: [hiss('bandpass', 2_200, 3_800, 170, 0.3, 0, 0.9, 80), hiss('bandpass', 3_800, 2_000, 160, 0.26, 180, 0.9, 50)],
  roll: times(7, 52, (at, i) => tone('triangle', i % 2 === 0 ? 210 : 175, 120, 44, 0.26, at)),
  // Ferramentas
  scratch: [hiss('bandpass', 2_600, 3_400, 110, 0.3, 0, 2.4, 10), hiss('bandpass', 3_400, 2_400, 110, 0.28, 120, 2.4, 10)],
  rub: [hiss('bandpass', 900, 1_500, 100, 0.34, 0, 1.4, 34), hiss('bandpass', 1_500, 900, 100, 0.3, 110, 1.4, 34)],
  stamp: [tone('sine', 130, 46, 170, 0.85), hiss('lowpass', 1_100, 200, 110, 0.6), hiss('highpass', 2_600, 2_000, 24, 0.3)],
  snip: [hiss('highpass', 4_200, 6_000, 40, 0.42, 0, 1, 16), tone('triangle', 2_900, 3_500, 34, 0.18, 34), hiss('highpass', 5_600, 4_000, 26, 0.5, 62)],
  grind: times(5, 50, (at) => [hiss('bandpass', 700, 1_300, 46, 0.42, at, 3), tone('sawtooth', 92, 74, 46, 0.12, at)]),
  rattle: times(8, 44, (at, i) => tone('triangle', 900 + ((i * 330) % 700), 700, 26, 0.24, at)),
  bite: [hiss('bandpass', 1_700, 700, 70, 0.75, 0, 1.2), ...times(3, 26, (at) => hiss('bandpass', 2_400, 1_200, 22, 0.36, 40 + at, 1.8)), tone('sine', 200, 110, 60, 0.3)],
  gulp: [tone('sine', 420, 150, 110, 0.45), tone('sine', 160, 300, 70, 0.32, 120)],
  fuse: times(9, 40, (at) => hiss('highpass', 5_000, 6_400, 30, 0.2, at, 0.7, 6)),
  whistle: [tone('triangle', 1_500, 2_300, 520, 0.2, 0, 240), hiss('highpass', 5_000, 7_000, 520, 0.16, 0, 0.7, 260)],
  lock: [hiss('highpass', 2_400, 1_800, 22, 0.5), tone('square', 320, 240, 34, 0.16), tone('triangle', 1_250, 1_100, 150, 0.24, 70), hiss('highpass', 3_200, 2_200, 24, 0.55, 70)],
  chain: times(5, 46, (at, i) => tone('triangle', 1_500 + ((i * 290) % 600), 1_300, 50, 0.16, at)),
  // Fogo, luz e brilho
  fire: [hiss('lowpass', 500, 1_800, 420, 0.5, 0, 0.8, 130), ...times(6, 66, (at, i) => hiss('highpass', 2_600 + ((i * 500) % 1_400), 2_000, 16, 0.4, 40 + at))],
  zap: [tone('sawtooth', 1_800, 140, 150, 0.2), hiss('highpass', 3_000, 5_000, 130, 0.36), tone('square', 90, 60, 170, 0.14)],
  steam: [hiss('highpass', 3_200, 5_400, 420, 0.42, 0, 0.7, 60), hiss('bandpass', 2_200, 1_400, 300, 0.2, 120, 1.2, 60)],
  zip: [hiss('bandpass', 1_400, 5_200, 240, 0.5, 0, 3, 40), ...times(9, 24, (at, i) => tone('square', 500 + i * 110, 480 + i * 110, 14, 0.07, at))],
  sparkle: times(4, 52, (at, i) => tone('sine', [1_568, 1_976, 2_349, 3_136][i]!, [1_568, 1_976, 2_349, 3_136][i]!, 150, 0.1, at)),
  hum: [tone('sine', 110, 116, 700, 0.3, 0, 260), tone('sine', 220, 232, 700, 0.12, 0, 260)],
  // Vozes de brinquedo
  tick: [hiss('highpass', 3_000, 2_400, 14, 0.4), tone('triangle', 1_900, 1_500, 20, 0.2)],
  alarm: times(8, 58, (at, i) => tone('square', i % 2 === 0 ? 1_760 : 1_480, i % 2 === 0 ? 1_760 : 1_480, 50, 0.13, at)),
  laugh: times(5, 104, (at, i) => tone('square', 300 - i * 12, 210 - i * 10, 78, 0.13, at)),
  meow: [tone('sawtooth', 520, 880, 170, 0.13, 0, 50), tone('sawtooth', 880, 430, 330, 0.15, 160), tone('sine', 1_040, 860, 420, 0.12, 60, 60)],
  purr: times(12, 34, (at) => [tone('sawtooth', 58, 46, 22, 0.24, at), hiss('lowpass', 420, 260, 24, 0.24, at)]),
  roar: [tone('sawtooth', 260, 420, 130, 0.16, 0, 40), tone('sawtooth', 420, 170, 380, 0.18, 130), hiss('bandpass', 900, 500, 460, 0.3, 20, 1.6, 80)],
  groan: [tone('sawtooth', 210, 90, 420, 0.16, 0, 40), tone('triangle', 214, 84, 420, 0.2, 0, 40)],
  oof: [tone('triangle', 420, 210, 130, 0.32), hiss('bandpass', 1_100, 700, 80, 0.16)],
  hop: [tone('triangle', 260, 520, 90, 0.24)],
  cheer: times(4, 92, (at, i) => tone('triangle', [523, 659, 784, 1_047][i]!, [523, 659, 784, 1_047][i]!, i === 3 ? 260 : 90, 0.24, at)),
  waltz: times(6, 128, (at, i) => tone('triangle', [392, 587, 587, 440, 659, 659][i]!, [392, 587, 587, 440, 659, 659][i]!, 120, i % 3 === 0 ? 0.24 : 0.14, at)),
  sad: times(3, 170, (at, i) => tone('triangle', [392, 349, 262][i]!, [388, 340, 220][i]!, i === 2 ? 420 : 160, 0.24, at)),
  poof: [hiss('lowpass', 1_400, 300, 200, 0.4, 0, 0.7, 24)],
  blip: [tone('square', 470, 440, 34, 0.09)],
  page: [hiss('bandpass', 1_800, 3_800, 150, 0.32, 0, 1.1, 60), hiss('lowpass', 900, 300, 60, 0.24, 150)],
} as const satisfies Readonly<Record<string, readonly Layer[]>>;

export type Sfx = keyof typeof FOLEY;

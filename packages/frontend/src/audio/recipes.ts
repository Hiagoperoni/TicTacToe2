/**
 * Receitas de sons sintéticos procedurais (SPEC-005 A1 / base05 §2.2).
 * Zero arquivos de mídia — todas as notas são geradas via Web Audio API.
 */

export type SoundEvent =
  | 'impact'
  | 'select'
  | 'quadrantWin'
  | 'alert'
  | 'error'
  | 'gameOverWin'
  | 'gameOverLose';

export interface SoundTone {
  readonly type: OscillatorType;
  readonly fromHz: number;
  readonly toHz: number;
  readonly delaySec: number;
  readonly durationSec: number;
  readonly gain: number;
  readonly filter: {
    readonly type: BiquadFilterType;
    readonly frequency: number;
    readonly Q: number;
  };
}

export interface SoundRecipe {
  readonly tones: readonly SoundTone[];
}

export const SOUND_RECIPES: Readonly<Record<SoundEvent, SoundRecipe>> = {
  select: {
    tones: [
      {
        type: 'triangle',
        fromHz: 780,
        toHz: 520,
        delaySec: 0,
        durationSec: 0.028,
        gain: 0.22,
        filter: { type: 'bandpass', frequency: 1800, Q: 1.8 },
      },
    ],
  },
  impact: {
    tones: [
      {
        type: 'triangle',
        fromHz: 210,
        toHz: 75,
        delaySec: 0,
        durationSec: 0.055,
        gain: 0.45,
        filter: { type: 'lowpass', frequency: 900, Q: 1.0 },
      },
      {
        type: 'sine',
        fromHz: 420,
        toHz: 260,
        delaySec: 0,
        durationSec: 0.03,
        gain: 0.16,
        filter: { type: 'lowpass', frequency: 1600, Q: 0.7 },
      },
    ],
  },
  quadrantWin: {
    tones: [
      {
        type: 'triangle',
        fromHz: 523.25,
        toHz: 523.25,
        delaySec: 0,
        durationSec: 0.11,
        gain: 0.3,
        filter: { type: 'lowpass', frequency: 3200, Q: 0.6 },
      },
      {
        type: 'triangle',
        fromHz: 659.25,
        toHz: 659.25,
        delaySec: 0.06,
        durationSec: 0.12,
        gain: 0.3,
        filter: { type: 'lowpass', frequency: 3600, Q: 0.6 },
      },
      {
        type: 'sine',
        fromHz: 783.99,
        toHz: 783.99,
        delaySec: 0.12,
        durationSec: 0.2,
        gain: 0.34,
        filter: { type: 'lowpass', frequency: 4200, Q: 0.5 },
      },
    ],
  },
  alert: {
    tones: [
      {
        type: 'sine',
        fromHz: 880,
        toHz: 880,
        delaySec: 0,
        durationSec: 0.05,
        gain: 0.22,
        filter: { type: 'lowpass', frequency: 2200, Q: 0.8 },
      },
    ],
  },
  error: {
    tones: [
      {
        type: 'sawtooth',
        fromHz: 190,
        toHz: 120,
        delaySec: 0,
        durationSec: 0.085,
        gain: 0.22,
        filter: { type: 'lowpass', frequency: 700, Q: 1.1 },
      },
    ],
  },
  gameOverWin: {
    tones: [
      {
        type: 'sine',
        fromHz: 392.0,
        toHz: 392.0,
        delaySec: 0,
        durationSec: 0.34,
        gain: 0.28,
        filter: { type: 'lowpass', frequency: 3600, Q: 0.5 },
      },
      {
        type: 'triangle',
        fromHz: 523.25,
        toHz: 523.25,
        delaySec: 0.05,
        durationSec: 0.36,
        gain: 0.28,
        filter: { type: 'lowpass', frequency: 3800, Q: 0.5 },
      },
      {
        type: 'sine',
        fromHz: 659.25,
        toHz: 659.25,
        delaySec: 0.1,
        durationSec: 0.4,
        gain: 0.28,
        filter: { type: 'lowpass', frequency: 4200, Q: 0.5 },
      },
      {
        type: 'sine',
        fromHz: 783.99,
        toHz: 783.99,
        delaySec: 0.15,
        durationSec: 0.46,
        gain: 0.3,
        filter: { type: 'lowpass', frequency: 4500, Q: 0.5 },
      },
    ],
  },
  gameOverLose: {
    tones: [
      {
        type: 'triangle',
        fromHz: 329.63,
        toHz: 293.66,
        delaySec: 0,
        durationSec: 0.16,
        gain: 0.26,
        filter: { type: 'lowpass', frequency: 1400, Q: 0.8 },
      },
      {
        type: 'triangle',
        fromHz: 261.63,
        toHz: 196.0,
        delaySec: 0.14,
        durationSec: 0.28,
        gain: 0.28,
        filter: { type: 'lowpass', frequency: 1100, Q: 0.9 },
      },
    ],
  },
};

/** Trilha dos cinco chefes da SPEC-039: barbante, lã, goma, penumbra e vapor. */

import type { Rookie } from './acts-3';
import { every, type Score } from './notes';

export const POWER_SCORE_3: Readonly<Record<Rookie, Score>> = {
  ioio: [[0.2, 'wood', 0.6], [0.32, 'zip', 0.8], ...every(0.42, 0.6, 5, 'spin', 0.5, 1.1, 0.06), [0.64, 'zip', 0.7, 1.4], [0.76, 'whistle', 0.6, 0.8], [0.83, 'boom', 0.6], [0.84, 'wood']],
  meia: [[0.2, 'thud', 0.4], ...every(0.28, 0.78, 6, 'whoosh', 0.5, 0.9, 0.08), [0.48, 'tap'], [0.65, 'tap', 1, 1.2], [0.72, 'spring', 0.7], [0.84, 'snip'], [0.86, 'poof', 0.7]],
  chiclete: [[0.18, 'gulp', 0.7], [0.36, 'spring', 0.6, 0.8], [0.55, 'splash', 0.9, 1.2], [0.64, 'zip', 0.6, 0.6], [0.72, 'zip', 0.7, 0.8], [0.79, 'slap'], [0.8, 'spring', 0.8, 1.3], [0.9, 'laugh', 0.6, 1.3]],
  sombra: [[0.1, 'hum', 0.8, 0.6], [0.3, 'wind', 0.5, 0.7], ...every(0.4, 0.66, 3, 'tick', 0.8, 0.7, 0.05), [0.62, 'hum', 1, 0.8], [0.84, 'zap', 0.7, 0.7], [0.86, 'groan', 0.8, 0.7], [0.93, 'laugh', 0.6, 0.7]],
  ferro: [[0.2, 'boom', 0.4], [0.3, 'clang', 0.5, 0.8], [0.34, 'steam'], [0.54, 'steam', 1, 0.92], [0.74, 'steam', 1, 0.85], ...every(0.32, 0.88, 6, 'roll', 0.4, 0.8), [0.92, 'fire', 0.5], [0.94, 'poof']],
};

export const FALL_SCORE_3: Readonly<Record<Rookie, readonly [fall: Score, end: Score]>> = {
  ioio: [[...every(0.14, 0.38, 3, 'zip', 0.6, 0.9, 0.1), [0.45, 'snip'], [0.47, 'wood'], ...every(0.52, 0.84, 5, 'roll', 0.8, 1, -0.05), [0.92, 'tap']], [[0.12, 'tap', 0.6], ...every(0.2, 0.92, 9, 'zip', 0.6, 0.9, 0.04), [0.3, 'cheer', 0.7]]],
  meia: [[[0.2, 'groan', 0.4, 1.4], [0.42, 'sparkle', 0.7], [0.5, 'whoosh', 0.6], [0.56, 'oof', 0.6, 1.4], [0.76, 'waltz', 0.7], [0.86, 'sparkle', 0.6]], [[0.19, 'poof'], [0.34, 'tap', 0.6], [0.4, 'waltz', 0.8], [0.28, 'cheer', 0.7]]],
  chiclete: [[[0.22, 'gulp', 0.6], [0.34, 'whoosh', 0.7], [0.42, 'splash', 0.8], ...every(0.48, 0.72, 6, 'rattle', 0.5, 1.4, 0.04), [0.77, 'crack'], [0.78, 'glass', 0.7]], [[0.2, 'wood'], [0.21, 'spring', 0.8], [0.4, 'whistle', 0.6, 1.2], [0.54, 'glass', 0.7], [0.36, 'cheer', 0.8]]],
  sombra: [[[0.12, 'hum', 0.8, 0.6], [0.3, 'wind', 0.7, 0.7], [0.44, 'wood', 0.6], [0.48, 'tick'], [0.49, 'sparkle'], [0.52, 'groan', 0.9, 0.8], [0.7, 'groan', 0.6, 1.1], [0.88, 'gulp']], [...every(0.12, 0.88, 4, 'hop', 0.7), [0.14, 'cheer', 0.8], [0.4, 'waltz', 0.6]]],
  ferro: [[[0.22, 'steam', 0.8], [0.34, 'roar', 0.5, 0.8], [0.47, 'zap'], [0.48, 'crack', 0.7], [0.6, 'steam', 0.8, 0.8], [0.76, 'steam', 0.5, 0.65], [0.88, 'groan', 0.5]], [...every(0.2, 0.84, 8, 'steam', 0.4, 1.1), ...every(0.24, 0.8, 4, 'roll', 0.4), [0.94, 'sparkle'], [0.95, 'cheer', 0.8]]],
};

export const WIN_SCORE_3: Readonly<Record<Rookie, Score>> = {
  ioio: [...every(0.28, 0.54, 5, 'spin', 0.7, 0.9, 0.08), [0.58, 'zip'], [0.7, 'thud'], [0.76, 'zip', 0.8, 1.2], [0.84, 'thud', 1, 0.9], [0.9, 'laugh', 0.8, 1.4], [0.95, 'sad', 0.8]],
  meia: [[0.44, 'whoosh', 0.7], [0.55, 'gulp'], ...every(0.7, 0.84, 3, 'hop', 0.7), [0.92, 'boom', 0.6], [0.95, 'sad', 0.8]],
  chiclete: [[0.34, 'gulp', 0.6], ...every(0.42, 0.56, 4, 'rub', 0.6, 0.9, 0.12), [0.62, 'whistle', 0.7, 1.2], [0.88, 'poof'], [0.885, 'slap'], [0.96, 'boom', 0.7], [0.98, 'sad', 0.8]],
  sombra: [[0.12, 'hum', 1, 0.6], [0.3, 'wind', 0.7, 0.6], [0.46, 'groan', 0.7, 0.7], [0.62, 'gulp', 1, 0.7], [0.74, 'zap', 0.6, 0.7], [0.86, 'laugh', 0.9, 0.7], [0.95, 'sad', 0.9]],
  ferro: [[0.46, 'boom'], ...every(0.48, 0.7, 4, 'steam', 0.9, 1, -0.05), [0.77, 'paper'], [0.82, 'page'], [0.88, 'laugh', 0.8, 0.8], [0.94, 'sad', 0.8]],
};

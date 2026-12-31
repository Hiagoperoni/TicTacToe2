/** Trilha dos seis chefes da SPEC-030 §2.4: miado, apito, corrente, papel, brilho e birra. */

import type { Newcomer } from './acts-2';
import { every, type Score } from './notes';

export const POWER_SCORE_2: Readonly<Record<Newcomer, Score>> = {
  gato: [[0.1, 'meow', 0.8], [0.22, 'hop'], [0.49, 'tap', 0.8], [0.62, 'tap', 0.9, 1.1], [0.7, 'purr', 0.6], [0.83, 'slap', 0.8], [0.84, 'scratch', 0.9, 1.4], [0.88, 'whoosh', 0.7]],
  panela: [[0.2, 'thud', 0.6], [0.35, 'clang', 0.6, 0.8], ...every(0.42, 0.84, 9, 'rattle', 0.4, 0.8, 0.07), [0.46, 'steam', 0.5], [0.58, 'steam', 0.7, 1.15], [0.66, 'whistle', 0.7, 0.9], [0.78, 'whistle', 1, 1.25], [0.91, 'boom'], [0.92, 'clang', 0.7, 0.7], [0.94, 'splash', 0.7]],
  diario: [[0.2, 'thud', 0.6], [0.36, 'chain'], [0.4, 'chain', 1, 0.9], [0.5, 'chain'], [0.55, 'chain', 1, 0.85], [0.69, 'lock'], [0.7, 'clang', 0.5, 0.7], [0.8, 'page', 0.6]],
  branco: [[0.16, 'wind', 0.6], ...every(0.3, 0.72, 5, 'paper', 0.6, 0.8, 0.05), [0.5, 'hum', 0.6, 0.8], [0.85, 'poof'], [0.92, 'groan', 0.4, 1.4]],
  trofeu: [[0.2, 'clang', 0.4], ...every(0.28, 0.78, 10, 'rub', 0.7, 1.1, 0.03), [0.84, 'sparkle'], [0.86, 'cheer', 0.5], [0.9, 'laugh', 0.7, 0.9]],
  bicho: [[0.18, 'hop'], [0.31, 'thud'], [0.4, 'thud', 1, 0.95], [0.49, 'boom', 0.6], [0.55, 'roar'], [0.78, 'stamp', 0.6], [0.8, 'sparkle', 0.8], [0.9, 'laugh', 0.8, 1.6]],
};

export const FALL_SCORE_2: Readonly<Record<Newcomer, readonly [fall: Score, end: Score]>> = {
  gato: [[[0.26, 'zip', 0.6], [0.31, 'paper', 0.7], [0.36, 'meow', 0.7, 1.2], ...every(0.42, 0.6, 5, 'leaf', 0.5), [0.64, 'purr', 0.5, 1.3], [0.7, 'whoosh', 0.8], [0.76, 'meow', 1, 1.3], ...every(0.81, 0.96, 4, 'tap', 0.9, 1, 0.08)], [...every(0.06, 0.36, 5, 'tap', 0.7, 1.2, -0.05), [0.44, 'thud', 0.5], [0.5, 'cheer', 0.7], ...every(0.58, 0.95, 4, 'purr', 0.9)]],
  panela: [[[0.14, 'clang', 0.4], ...every(0.2, 0.42, 5, 'rattle', 0.6, 0.9, 0.05), [0.42, 'whoosh', 0.7], [0.455, 'clang'], ...every(0.48, 0.9, 5, 'steam', 0.9, 1.2, -0.12), [0.92, 'sad', 0.6]], [[0.33, 'clang', 0.7], [0.36, 'rattle', 0.6], [0.52, 'sparkle', 0.6], [0.12, 'cheer', 0.8], [0.8, 'gulp']]],
  diario: [[[0.3, 'sparkle', 0.5], [0.46, 'rattle', 0.5], [0.54, 'lock'], ...every(0.6, 0.9, 6, 'page', 0.9, 0.9, 0.04), [0.66, 'rip', 0.6], [0.8, 'laugh', 0.6, 1.3]], [[0.3, 'thud', 0.8], ...every(0.1, 0.5, 4, 'paper', 0.6), [0.64, 'thud'], [0.18, 'cheer', 0.8]]],
  branco: [[[0.14, 'wind', 0.5], ...every(0.38, 0.86, 8, 'scratch', 0.8, 1, 0.03), [0.94, 'sparkle']], [...every(0.08, 0.24, 3, 'paper'), [0.32, 'whoosh', 0.8, 1.2], [0.52, 'whoosh', 0.7, 1.4], [0.72, 'whoosh', 0.7, 1.3], [0.28, 'cheer', 0.8]]],
  trofeu: [[[0.14, 'clang', 0.5], [0.3, 'laugh', 0.6, 0.9], ...every(0.36, 0.86, 10, 'rub', 0.9, 1, 0.05), [0.92, 'clang', 0.6, 0.6], [0.95, 'groan', 0.7]], [[0.12, 'whoosh', 0.5], [0.4, 'leaf'], [0.41, 'clang', 0.5, 0.7], [0.34, 'cheer', 0.8], [0.6, 'sparkle', 0.7]]],
  bicho: [[[0.14, 'roar', 0.7], [0.36, 'roar', 0.5, 1.2], [0.6, 'zip'], [0.64, 'poof'], [0.74, 'whoosh', 0.6], [0.84, 'leaf'], [0.9, 'sparkle', 0.9]], [[0.08, 'cheer'], [0.3, 'scratch', 0.6], [0.38, 'scratch', 0.6, 1.1], [0.5, 'scratch', 0.6, 0.9], [0.54, 'waltz', 0.7], [0.7, 'laugh', 0.6, 1.7]]],
};

export const WIN_SCORE_2: Readonly<Record<Newcomer, Score>> = {
  gato: [[0.2, 'meow', 0.7], [0.4, 'slap', 0.6], [0.54, 'slap', 0.7, 1.1], [0.68, 'slap', 0.8, 1.2], [0.78, 'whistle', 0.7, 0.7], [0.94, 'glass', 0.8], [0.96, 'sad', 0.8]],
  panela: [...every(0.3, 0.6, 6, 'rattle', 0.5, 0.9, 0.06), [0.5, 'whistle', 1, 1.1], [0.65, 'boom'], [0.67, 'splash'], [0.88, 'clang', 0.8], [0.94, 'sad', 0.8]],
  diario: [[0.33, 'page'], [0.4, 'paper'], [0.62, 'boom', 0.5], [0.63, 'lock'], [0.72, 'gulp', 0.8], [0.8, 'page', 0.8], [0.94, 'sad', 0.8]],
  branco: [[0.26, 'wind', 0.7], [0.56, 'poof'], [0.7, 'blip', 0.8, 0.9], [0.78, 'blip', 0.8, 1.1], [0.86, 'blip', 0.8, 1.35], [0.94, 'sad', 0.8]],
  trofeu: [[0.36, 'whoosh', 0.7], [0.57, 'boom', 0.8], [0.58, 'clang'], ...every(0.72, 0.87, 4, 'tap', 0.9, 1.2), [0.92, 'laugh', 0.8, 0.9], [0.96, 'sad', 0.7]],
  bicho: [[0.18, 'roar', 0.7], ...every(0.28, 0.58, 6, 'hop', 0.6, 1.2, 0.05), ...every(0.48, 0.66, 4, 'scratch', 0.8), [0.68, 'stamp', 0.7], [0.82, 'laugh', 1, 1.7], [0.94, 'sad', 0.7]],
};

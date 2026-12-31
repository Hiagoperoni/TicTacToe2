/**
 * Trilha de cada cena (SPEC-030 §2.7): o que se ouve e em que momento, de 0 a 1. O tranco da tela e
 * os pedaços que voam já soam sozinhos (`crew` e `debris`); aqui fica o que é próprio de cada número.
 */

import type { EnemyId, HitKind, TechniqueId } from '@ttt/shared/contracts';
import { sfx } from '../../audio/foley';
import type { Sfx } from '../../audio/foley-recipes';
import type { BitId } from './bits';
import type { Crew } from './crew';
export type { Score } from './notes';
import { every, type Score } from './notes';
import { FALL_SCORE_2, POWER_SCORE_2, WIN_SCORE_2 } from './score-2';
import { FALL_SCORE_3, POWER_SCORE_3, WIN_SCORE_3 } from './score-3';

/** O som do que cada pedaço é feito. */
export const BIT_SFX: Readonly<Record<BitId, Sfx>> = { ink: 'splash', drop: 'splash', scrap: 'paper', blade: 'spin', coin: 'coins', dash: 'whoosh', shard: 'glass', crumb: 'crumble', wing: 'flutter', letter: 'paper', chalk: 'scratch', rubber: 'rub', spark: 'sparkle', gust: 'wind', leaf: 'leaf', moth: 'flutter', pulp: 'bite', flame: 'fire', fur: 'leaf', steam: 'steam', bean: 'crumble', heart: 'sparkle', blank: 'paper', foil: 'sparkle', crayon: 'rattle', thread: 'zip', wool: 'leaf', gum: 'splash', gloom: 'wind', ember: 'fire' };

export const CRAFT_SCORE: Readonly<Record<TechniqueId, Score>> = {
  invert: [[0.06, 'hop'], [0.3, 'sweep', 0.5], [0.44, 'whoosh', 0.7], [0.48, 'clang', 0.7], [0.64, 'clang', 1, 0.8]],
  rotate: [[0.06, 'hop'], ...every(0.22, 0.8, 5, 'spin', 0.6, 0.8, 0.08), [0.86, 'wood', 0.7]],
  swap: [[0.06, 'hop'], [0.18, 'whoosh', 0.6], [0.34, 'spring', 0.6], [0.56, 'spring', 0.7, 1.2], [0.78, 'thud', 0.6]],
  shuffle: [[0.06, 'hop'], [0.16, 'wood', 0.7], ...every(0.22, 0.76, 6, 'rattle', 0.8, 0.9, 0.05), [0.86, 'coin', 0.8]],
  gravity: [[0.06, 'hop'], [0.26, 'wood', 0.8], [0.48, 'wood', 0.9, 0.85], [0.7, 'whoosh', 0.6], [0.76, 'boom', 0.55]],
  carousel: [[0.06, 'hop'], [0.16, 'tap'], [0.2, 'scratch', 0.5], [0.24, 'waltz'], [0.62, 'waltz', 0.9, 1.12]],
  tear: [[0.06, 'hop'], ...every(0.24, 0.6, 5, 'snip', 0.8, 0.95, 0.04), [0.66, 'rip']],
  lock: [[0.06, 'hop'], ...every(0.2, 0.46, 4, 'chain', 0.9, 0.9, 0.05), [0.6, 'lock'], [0.61, 'clang', 0.5, 0.7], [0.86, 'laugh', 0.4, 1.2]],
  bomb: [[0.06, 'hop'], [0.16, 'fire', 0.4], ...every(0.2, 0.5, 4, 'fuse', 0.9, 1, 0.08), [0.3, 'whoosh', 0.6], [0.59, 'boom'], [0.6, 'fire', 0.8], [0.8, 'cheer', 0.6]],
  detour: [[0.06, 'hop'], ...every(0.22, 0.78, 5, 'sweep', 0.8, 0.9, 0.05), [0.84, 'tap', 0.6]],
};

export const HIT_SCORE: Readonly<Record<Exclude<HitKind, 'tie'>, Score>> = {
  straight: [[0.06, 'whoosh', 0.8], [0.22, 'slap']],
  diagonal: [[0.06, 'whoosh', 0.8, 1.5], [0.22, 'crack', 0.8], [0.24, 'sparkle', 0.6]],
  double: [[0.06, 'whoosh', 0.7, 0.8], [0.22, 'wood'], [0.36, 'wood', 1, 1.2]],
  execution: [[0, 'whistle', 0.7, 0.7], [0.21, 'slap'], [0.22, 'boom'], [0.5, 'cheer', 0.8]],
};
/** O que resta da Bombinha é dela: a conta já estourou. */
export const BLAST_SCORE: Score = [[0.2, 'boom', 0.8], [0.24, 'fire', 0.7], [0.5, 'cheer', 0.6]];
export const WINDUP_SCORE: Score = [[0.02, 'hop', 0.7], [0.42, 'tap', 0.6]];
export const OUCH_SCORE: Score = [[0.68, 'oof'], [0.82, 'thud', 0.5]];

/** O poder de cada chefe. */
export const POWER_SCORE: Readonly<Record<EnemyId, Score>> = {
  aprendiz: [[0.2, 'thud', 0.6], ...every(0.28, 0.66, 5, 'scratch', 0.7, 0.9, 0.05), [0.72, 'boom', 0.6], [0.78, 'laugh', 0.7, 1.4]],
  moinho: [[0.2, 'thud', 0.7], [0.3, 'wind'], ...every(0.32, 0.8, 5, 'spin', 0.7, 0.7, 0.07), [0.52, 'wind', 1, 1.2]],
  agiota: [[0.2, 'thud', 0.6], ...every(0.28, 0.8, 7, 'coins', 0.7, 0.8, 0.05), [0.9, 'clang', 0.5], [0.93, 'coin']],
  apressado: [[0.12, 'alarm', 0.8], ...every(0.28, 0.9, 4, 'whoosh', 0.8, 1, 0.1), ...every(0.3, 0.86, 8, 'tick', 0.6)],
  espelho: [[0.2, 'thud', 0.5], [0.4, 'hum', 0.8], [0.5, 'sparkle', 0.8], [0.76, 'crack', 0.9], [0.84, 'crack', 0.9, 1.2], [0.95, 'glass']],
  traca: [...every(0.12, 0.5, 6, 'flutter', 0.6, 0.9, 0.05), [0.56, 'bite'], [0.68, 'bite', 1, 1.1], [0.8, 'bite', 1, 0.9], [0.92, 'gulp', 0.7]],
  carteiro: [[0.2, 'thud', 0.6], ...every(0.28, 0.7, 5, 'paper', 0.8), [0.78, 'whistle', 0.4], [0.85, 'stamp']],
  professora: [[0.2, 'thud', 0.7], ...every(0.28, 0.8, 6, 'scratch', 0.8), [0.84, 'groan', 0.5]],
  ...POWER_SCORE_2,
  ...POWER_SCORE_3,
  autor: [[0.2, 'thud', 0.8], ...every(0.34, 0.86, 8, 'rub', 0.8, 0.8, 0.03), [0.93, 'poof', 0.8]],
};

/** Derrota do chefe: o número e o que sobra dele. */
export const FALL_SCORE: Readonly<Record<EnemyId, readonly [fall: Score, end: Score]>> = {
  aprendiz: [[[0.16, 'hop'], [0.31, 'wood'], ...every(0.36, 0.88, 8, 'grind', 0.8, 0.9, 0.05)], [[0, 'spring'], [0.34, 'tap'], [0.52, 'flutter', 0.6], [0.56, 'cheer']]],
  moinho: [[[0.12, 'wind'], [0.3, 'whoosh', 0.7], [0.36, 'slap'], [0.37, 'spin', 0.8], [0.52, 'whoosh', 0.7, 1.1], [0.58, 'slap', 1, 1.1], [0.59, 'boom', 0.5], [0.76, 'whoosh', 0.8, 1.2], [0.82, 'slap', 1, 1.2], [0.83, 'boom', 0.8], [0.94, 'thud', 0.7]], [[0.14, 'whoosh', 0.6], [0.26, 'thud'], [0.46, 'whoosh', 0.6, 1.2], [0.56, 'thud', 1, 1.2], [0.6, 'cheer'], [0.82, 'tap', 0.8]]],
  agiota: [[[0.3, 'paper'], [0.36, 'roll', 0.7], [0.46, 'groan', 0.7], [0.72, 'whistle', 0.8, 0.8], [0.88, 'boom'], [0.89, 'clang']], [...every(0.04, 0.5, 5, 'coins', 0.8), [0.32, 'spring', 0.7], [0.7, 'tap'], [0.74, 'cheer']]],
  apressado: [[[0.12, 'whoosh', 0.7], ...every(0.34, 0.83, 11, 'chain', 0.7, 0.8, 0.07), [0.5, 'alarm', 0.3, 1.2], [0.7, 'alarm', 0.5, 1.5], [0.88, 'whistle', 0.7]], [[0, 'spring'], [0.01, 'boom', 0.8], [0.1, 'alarm', 0.5, 0.7], [0.18, 'spring', 0.6, 0.8], [0.44, 'coin', 0.6], [0.5, 'cheer', 0.8], [0.74, 'groan', 0.3, 0.7]]],
  espelho: [[[0.31, 'sparkle', 0.5], [0.39, 'hop', 0.6], [0.52, 'crack'], [0.66, 'crack', 1, 1.15], [0.8, 'crack', 1, 1.3], [0.92, 'whoosh', 0.8], [0.95, 'glass']], [[0, 'glass', 0.7], [0.3, 'wood', 0.6], [0.42, 'sparkle', 0.7], [0.8, 'cheer']]],
  traca: [[[0.28, 'chain', 0.6], [0.34, 'tick'], ...every(0.2, 0.84, 9, 'flutter', 0.6, 0.9, 0.04), [0.6, 'hum', 0.6], [0.9, 'zap'], [0.95, 'zap', 1, 0.8]], [[0, 'fire'], [0.5, 'thud', 0.7], [0.56, 'poof', 0.6], [0.6, 'cheer']]],
  carteiro: [[...every(0.34, 0.5, 3, 'paper'), [0.7, 'stamp'], [0.86, 'whoosh'], [0.97, 'lock', 0.7]], [[0.02, 'gulp'], ...every(0.28, 0.52, 4, 'rattle', 0.5), [0.55, 'poof', 0.8], [0.6, 'cheer']]],
  professora: [[[0.4, 'bite'], [0.58, 'bite', 1, 0.9], [0.76, 'bite', 1, 1.1], [0.86, 'gulp', 0.8]], [[0.4, 'thud', 0.6], [0.56, 'whistle', 0.4], [0.7, 'poof'], [0.76, 'cheer']]],
  ...FALL_SCORE_2,
  ...FALL_SCORE_3,
  autor: [[[0.22, 'whoosh', 0.7], ...every(0.4, 0.9, 9, 'rub', 0.9, 0.9, 0.03), [0.94, 'groan', 0.6]], [[0, 'poof'], [0.58, 'tap', 0.6], [0.66, 'scratch'], [0.78, 'scratch', 1, 0.9], [0.86, 'boom', 0.5], [0.88, 'cheer']]],
};

/** A Dona Ana perde: a trilha é do chefe. */
export const WIN_SCORE: Readonly<Record<EnemyId, Score>> = {
  aprendiz: [...every(0.34, 0.76, 8, 'scratch', 0.8, 0.9, 0.04), [0.82, 'laugh', 1, 1.5], [0.9, 'sad']],
  moinho: [[0.3, 'wind'], ...every(0.36, 0.7, 5, 'spin', 0.7, 0.7, 0.08), [0.5, 'wind', 1, 1.2], [0.66, 'whoosh'], [0.88, 'tick'], [0.9, 'sad']],
  agiota: [...every(0.3, 0.66, 6, 'coins', 0.7), [0.72, 'whistle', 0.7, 0.8], [0.82, 'boom'], [0.83, 'clang'], [0.88, 'lock'], [0.92, 'laugh', 1, 0.8]],
  apressado: [[0.16, 'alarm'], [0.32, 'whoosh'], [0.36, 'thud'], [0.5, 'whoosh', 1, 1.1], [0.54, 'thud', 1, 0.9], [0.68, 'whoosh', 1, 1.2], [0.72, 'splash'], [0.9, 'alarm', 0.7, 1.2], [0.94, 'sad', 0.8]],
  espelho: [[0.32, 'hum'], [0.48, 'zap', 0.8], [0.62, 'sparkle'], [0.78, 'crack'], [0.86, 'crack', 1, 1.15], [0.93, 'glass', 0.8], [0.95, 'laugh', 0.8, 0.7]],
  traca: [...every(0.32, 0.74, 7, 'bite', 0.7, 0.9, 0.04), [0.84, 'whistle', 0.7, 0.8], [0.88, 'laugh', 0.8, 1.7], [0.95, 'poof']],
  carteiro: [[0.3, 'paper'], [0.52, 'page'], [0.68, 'stamp'], [0.8, 'whoosh'], [0.86, 'laugh', 0.8, 1.2], [0.92, 'sad']],
  professora: [...every(0.32, 0.56, 4, 'scratch'), [0.67, 'thud', 0.7], [0.76, 'laugh', 0.8, 0.9], [0.88, 'sad']],
  ...WIN_SCORE_2,
  ...WIN_SCORE_3,
  autor: [...every(0.4, 0.76, 8, 'rub', 0.8, 0.8, 0.03), [0.86, 'boom', 0.8], [0.9, 'sad', 1, 0.8]],
};
/** Pano molhado no papel, três passadas; depois, a torcida. */
export const BLOT_FALL: readonly [Score, Score] = [[[0.1, 'splash', 0.5], [0.3, 'groan', 0.4, 1.6], ...every(0.4, 0.5, 3, 'rub', 0.8, 1, 0.08), ...every(0.58, 0.68, 3, 'rub', 0.8, 0.9, 0.08), ...every(0.74, 0.84, 2, 'tick', 0.6, 1.2), [0.93, 'slap']], [[0.02, 'sparkle', 0.8], ...every(0.2, 0.5, 3, 'splash', 0.4, 1.2), [0.62, 'cheer', 0.8]]];
export const ELITE_FALL: readonly [Score, Score] = [[[0.1, 'splash', 0.6], [0.26, 'groan', 0.7], [0.42, 'whoosh'], [0.5, 'splash'], [0.52, 'splash', 0.8, 0.8], ...every(0.7, 0.9, 5, 'rub', 0.9, 0.9, 0.04)], [[0.08, 'splash'], [0.3, 'gulp', 0.8], [0.52, 'slap', 0.7], [0.54, 'splash', 0.7], [0.66, 'sparkle', 0.7], [0.7, 'cheer']]];
export const BLOT_WIN: Score = [[0.24, 'hop'], [0.52, 'splash'], [0.72, 'splash', 0.8], [0.9, 'splash', 0.6], [0.92, 'sad', 0.8]];

/** O ataque de quem fecha um quadrante, com a voz do que ele joga. */
export const claimScore = (bit: BitId): Score => [[0.26, 'thud', 0.6], [0.42, 'whoosh', 0.8], [0.5, BIT_SFX[bit], 0.6], [0.68, 'slap', 0.7]];

export function playScore(crew: Crew, score: Score, ms: number, pan = 0): void {
  for (const [at, id, gain = 1, pitch = 1] of score) crew.after(ms * at, () => sfx(id, { gain, pitch, pan }));
}

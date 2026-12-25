/** Peças comuns às derrotas (SPEC-029 §2.2). */

import type { BitId } from './bits';
import type { Crew } from './crew';
import { spotAt, track, type Mid, type Skit, type Spot } from './skit';

/** Dois tempos: `fall`, em que ele perde do jeito dele, e `end`, o estouro e o que sobra na mesa. */
export interface Death {
  readonly fall: Skit;
  readonly end: Skit;
}

export const fall = (s: Spot, mids: readonly Mid[]): Keyframe[] => track(s, [[0.16, 0, 0], ...mids], { home: true });
export const at = (crew: Crew, s: Spot, ks: readonly number[], run: (i: number) => void): void => ks.forEach((k, i) => crew.after(s.ms * k, () => run(i)));
export const boom = (crew: Crew, s: Spot, bit: BitId, count: number, letter: string): void => {
  crew.debris.burst(bit, s.at, count, 7);
  crew.debris.burst(bit, s.at, Math.round(count * 0.6), 4, 220);
  crew.debris.ring(s.at, s.w * 0.8, letter);
  crew.debris.dust(spotAt(s, 0, 0.45), s.w * 1.4, 22);
  crew.shake(4);
};
/** Cai de cima, assenta e fica: o que sobrou dele. */
export const settle = (s: Spot, dx: number, dy: number, sway = 0): Keyframe[] =>
  track(s, [[0, dx, dy - 0.5, 0], [0.25, dx - 0.1, dy - 0.38, -sway], [0.45, dx + 0.1, dy - 0.24, sway], [0.62, dx - 0.05, dy - 0.1, -sway * 0.6], [0.76, dx, dy, 0, 1.08, 0.9], [0.84, dx, dy], [1, dx, dy]]);
export const clip = (top: number, bottom: number): Keyframe => ({ clipPath: `inset(${top}% -20% ${bottom}% -20%)` });

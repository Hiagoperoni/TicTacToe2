/** Peças comuns ao dano: a ida e volta ao retrato e o que voa na pancada (SPEC-029 §2.1). */

import type { BitId } from './bits';
import type { Crew } from './crew';
import { spotAt, track, type Mid, type Spot } from './skit';

/** Momento em que o golpe acerta. */
export const HIT = 0.24;
export const trip = (s: Spot, mids: readonly Mid[], turn = 0): Keyframe[] => track(s, [[0.15, 0, 0], [HIT, 0, 0], ...mids, [0.88, 0, 0, turn]], { home: true, back: true, turn });
/** Tudo o que voa cresce com o tamanho do golpe. */
export const splash = (crew: Crew, s: Spot, bit: BitId, count: number, force = 4, dy = 0, at = HIT): void =>
  crew.after(s.ms * at, () => crew.debris.burst(bit, spotAt(s, 0, dy), Math.round(count * (0.7 + s.power)), force * (0.9 + s.power * 0.5)));

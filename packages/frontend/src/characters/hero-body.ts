/** Dona Ana de corpo inteiro (SPEC-030 §2.4), em 40×40: a cabeça do retrato, com o corpo que faltava. */

import { Grid } from './grid';
import { HERO } from './hero';
import { palette } from './palette';
import type { HeroPose, Sprite } from './types';

export type BodyPose = 'stand' | 'step' | 'ready' | 'strike' | 'up' | 'cheer' | 'cheer2' | 'hurt' | 'smug';

type Arm = readonly [x: number, y: number];
interface Shape {
  readonly face: HeroPose;
  /** Mão esquerda e direita da figura. */
  readonly left: Arm;
  readonly right: Arm;
  /** Quanto cada pé sobe. */
  readonly feet?: readonly [number, number];
  readonly lean?: number;
}

const SHAPES: Readonly<Record<BodyPose, Shape>> = {
  stand: { face: 'calm', left: [9, 29], right: [30, 29] },
  step: { face: 'calm', left: [8, 26], right: [31, 28], feet: [2, 0] },
  ready: { face: 'alert', left: [5, 19], right: [8, 15], lean: -1 },
  strike: { face: 'happy', left: [9, 27], right: [37, 21], feet: [0, 1], lean: 1 },
  up: { face: 'clever', left: [4, 12], right: [35, 12] },
  cheer: { face: 'happy', left: [3, 13], right: [36, 13], feet: [0, 2] },
  cheer2: { face: 'happy', left: [4, 17], right: [35, 9], feet: [2, 0] },
  hurt: { face: 'hurt', left: [4, 24], right: [35, 24], feet: [1, 1], lean: -1 },
  smug: { face: 'clever', left: [12, 27], right: [27, 27] },
};

function draw({ face, left, right, feet = [0, 0], lean = 0 }: Shape): readonly string[] {
  const g = new Grid(40);
  // Pernas e pantufas.
  g.rect(15, 33, 3, 4 - feet[0], 'F').rect(22, 33, 3, 4 - feet[1], 'F');
  g.rect(12, 36 - feet[0], 6, 2, 'p').rect(12, 37 - feet[0], 6, 1, 'R').dot(13, 36 - feet[0], 'w');
  g.rect(22, 36 - feet[1], 6, 2, 'p').rect(22, 37 - feet[1], 6, 1, 'R').dot(26, 36 - feet[1], 'w');
  // Vestido lilás, mais largo embaixo, e o avental.
  for (let y = 0; y < 14; y++) {
    const w = 6 + Math.floor(y * 0.42);
    g.rect(20 - w + lean, 20 + y, w * 2, 1, 'l').rect(20 + w - 2 + lean, 20 + y, 2, 1, 'L');
  }
  g.rect(9 + lean, 33, 22, 1, 'L');
  g.rect(16 + lean, 23, 8, 10, 'w').rect(15 + lean, 26, 10, 7, 'w').rect(15 + lean, 32, 10, 1, 's').rect(17 + lean, 28, 6, 1, 's').dot(20 + lean, 25, 'r').dot(19 + lean, 25, 'r');
  const arm = (shoulder: number, [x, y]: Arm): void => void g.line(shoulder, 21, x, y, 'l', 3).rect(x, y, 3, 3, 'f').rect(x, y + 2, 3, 1, 'F');
  arm(13 + lean, left);
  g.outline();
  g.put(HERO.poses[face].slice(0, 19), 8 + lean, 1);
  // O braço direito passa na frente.
  const front = new Grid(40);
  front.line(25 + lean, 21, right[0], right[1], 'l', 3).rect(right[0], right[1], 3, 3, 'f').rect(right[0], right[1] + 2, 3, 1, 'F');
  return g.put(front.outline().rows, 0, 0).rows;
}

export const HERO_BODY: Sprite<BodyPose> = {
  palette: palette('CFLRSbcfgklnprsw'),
  poses: Object.fromEntries(Object.entries(SHAPES).map(([id, shape]) => [id, draw(shape)])) as Record<BodyPose, readonly string[]>,
};

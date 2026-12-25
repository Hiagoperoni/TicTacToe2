/** Seu Clipe, dono das bancas (SPEC-030 §2.8): um clipe de papel com viseira, bigode e nenhum desconto. */

import { Grid } from '../characters/grid';
import { palette } from '../characters/palette';
import type { Sprite } from '../characters/types';

export type ClipePose = 'idle' | 'glad' | 'sly';

function clipe(pose: ClipePose): readonly string[] {
  const g = new Grid(24);
  const u = pose === 'glad' ? -1 : 0;
  // O arame: volta de fora aberta em cima do ombro, volta de dentro e o vão entre as duas.
  g.rect(6, 4 + u, 2, 16 - u, 's').rect(16, 4 + u, 2, 11 - u, 's').rect(8, 2 + u, 8, 2, 's').rect(7, 3 + u, 1, 1, 's').rect(16, 3 + u, 1, 1, 's');
  g.rect(8, 20, 5, 2, 's').rect(7, 20, 1, 1, 's').rect(13, 13, 2, 7, 's').rect(6, 12, 1, 7, 'S').rect(8, 21, 5, 1, 'S').rect(14, 14, 1, 6, 'S');
  // Braços de arame fino.
  if (pose === 'glad') g.line(18, 13, 21, 8, 'S').line(5, 13, 2, 8, 'S').rect(1, 6, 2, 2, 'w').rect(21, 6, 2, 2, 'w');
  else if (pose === 'sly') g.line(18, 13, 21, 16, 'S').line(5, 13, 2, 16, 'S').disc(2, 18, 1.6, 1.6, 'g').rect(21, 17, 2, 2, 'w');
  else g.line(18, 13, 21, 16, 'S').line(5, 13, 2, 16, 'S').rect(1, 17, 2, 2, 'w').rect(21, 17, 2, 2, 'w');
  g.disc(9, 8 + u, 2.6, 2.6, 'w').disc(15, 8 + u, 2.6, 2.6, 'w');
  g.outline();
  // Viseira verde de contador, olhos e bigode.
  g.rect(6, 3 + u, 12, 2, 'E').rect(7, 3 + u, 9, 1, 'e').rect(4, 5 + u, 16, 1, 'e').rect(4, 6 + u, 16, 1, 'k');
  if (pose === 'glad') g.rect(7, 9 + u, 5, 1, 'k').rect(8, 8 + u, 3, 1, 'k').rect(13, 9 + u, 5, 1, 'k').rect(14, 8 + u, 3, 1, 'k');
  else if (pose === 'sly') g.rect(7, 7, 5, 1, 's').rect(13, 7, 5, 1, 's').rect(10, 8, 2, 2, 'k').rect(16, 8, 2, 2, 'k');
  else g.rect(9, 8, 2, 2, 'k').rect(15, 8, 2, 2, 'k');
  g.rect(8, 11 + u, 8, 2, 'B').rect(6, 12 + u, 3, 1, 'B').rect(15, 12 + u, 3, 1, 'B').rect(5, 11 + u, 1, 1, 'B').rect(18, 11 + u, 1, 1, 'B').rect(11, 12 + u, 2, 1, 'k');
  return g.rows;
}

export const CLIPE: Sprite<ClipePose> = { palette: palette('ksSwgeEB'), poses: { idle: clipe('idle'), glad: clipe('glad'), sly: clipe('sly') } };

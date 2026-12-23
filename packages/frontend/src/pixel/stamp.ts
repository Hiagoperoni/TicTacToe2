/** Leva um desenho de letras para a folha de pixels do cenário. */

import type { Sprite } from '../characters/types';
import type { Color } from './palette';
import type { Surface } from './surface';

/** Carimba um personagem; `scale` 2 para quem está em primeiro plano e `flat` para a silhueta. */
export function stamp<Pose extends string>(s: Surface, sprite: Sprite<Pose>, pose: Pose, x: number, y: number, scale = 1, flat?: Color): void {
  sprite.poses[pose].forEach((row, j) =>
    Array.from(row).forEach((letter, i) => {
      const token = sprite.palette[letter];
      if (token !== undefined) s.rect(x + i * scale, y + j * scale, scale, scale, flat ?? (token.slice('var(--px-'.length, -1) as Color));
    }),
  );
}

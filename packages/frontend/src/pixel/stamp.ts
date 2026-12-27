/** Leva um desenho de letras para a folha de pixels do cenário. */

import type { Sprite } from '../characters/types';
import { COLORS, SHADES, type Color } from './palette';
import { bayer, type Surface } from './surface';

/**
 * Quem espera no escuro (SPEC-036 §8): a cor dele aparece por baixo do violeta, a luz pega a beirada
 * de cima e a sombra se deita no papel, rala na ponta.
 */
export function lurk<Pose extends string>(s: Surface, sprite: Sprite<Pose>, pose: Pose, x: number, y: number, lean = 0.5): void {
  const rows = sprite.poses[pose];
  const solid = (i: number, j: number): boolean => (rows[j]?.[i] ?? '.') !== '.';
  const foot = rows.reduce((last, row, j) => (/[^.]/.test(row) ? j : last), 0);
  for (let j = 0; j <= foot; j += 2) {
    const h = (foot - j) / foot;
    for (let i = 0; i < rows.length; i++) {
      const [px, py] = [Math.round(x + i + h * lean * rows.length * 0.6), y + foot + 1 + Math.round(h * rows.length * 0.3)];
      if (solid(i, j) && bayer(px, py) < 15 - h * 11) s.dim(px, py, 1, h < 0.3 ? 2 : 1);
    }
  }
  rows.forEach((row, j) =>
    Array.from(row).forEach((letter, i) => {
      const token = sprite.palette[letter];
      if (token === undefined) return;
      const own = COLORS.indexOf(token.slice('var(--px-'.length, -1) as Color);
      const edge = !solid(i, j - 1) || !solid(i - 1, j);
      s.dot(x + i, y + j, edge ? (j < foot * 0.6 ? 'gold2' : 'lilac2') : letter === 'k' ? 'night1' : COLORS[SHADES[2]![own]!]!);
    }),
  );
}

/** Carimba um personagem; `scale` 2 para quem está em primeiro plano e `flat` para a silhueta. */
export function stamp<Pose extends string>(s: Surface, sprite: Sprite<Pose>, pose: Pose, x: number, y: number, scale = 1, flat?: Color): void {
  sprite.poses[pose].forEach((row, j) =>
    Array.from(row).forEach((letter, i) => {
      const token = sprite.palette[letter];
      if (token !== undefined) s.rect(x + i * scale, y + j * scale, scale, scale, flat ?? (token.slice('var(--px-'.length, -1) as Color));
    }),
  );
}

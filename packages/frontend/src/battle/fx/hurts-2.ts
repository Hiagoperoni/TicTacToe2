/** Como os chefes da SPEC-039 levam a pancada. Mesmas peças de `hurts.ts`. */

import type { Rookie } from './acts-3';
import { splash, trip } from './hurt-kit';
import { band, part, slice, spotAt, type Skit } from './skit';

export const HURTS_2: Readonly<Record<Rookie, Skit>> = {
  // Despenca até o fim do barbante e volta girando: ioiô apanha assim.
  ioio: {
    parts: (sprite) => [part(sprite, sprite.poses.hit)],
    frames: (s) => [trip(s, [[0.38, 0, 0.52, 200, 0.94, 1.12], [0.44, 0, 0.56, 260, 1.14, 0.86], [0.56, 0.06, -0.3, 560, 0.94, 1.08], [0.68, -0.03, 0.16, 720, 1.1, 0.9], [0.78, 0, -0.05, 720], [0.84, 0, 0, 720]], 720)],
    show: (crew, s) => {
      splash(crew, s, 'thread', 18, 4.6);
      crew.debris.draw([spotAt(s, 0, -0.5), spotAt(s, 0, 0.5)], 'w', s.ms * 0.12, 1.2, s.ms * 0.26, 16);
    },
  },
  // Vira do avesso: a cabeça entra no cano e pula de volta, com a linha soltando.
  meia: {
    parts: (sprite) => [part(sprite, band(sprite.poses.hit, 11)), part(sprite, band(sprite.poses.hit, 0, 11))],
    frames: (s) => [
      trip(s, [[0.32, 0, 0.1, 0, 1.24, 0.7], [0.48, 0, 0.06, 0, 1.16, 0.8], [0.58, 0, -0.03, 0, 0.88, 1.16], [0.68, 0, 0, 5], [0.77, 0, 0, -4]]),
      trip(s, [[0.32, 0, 0.36, 0, 0.7, 0.5], [0.48, 0.02, 0.38, 6, 0.6, 0.4], [0.58, 0, -0.2, -14, 1.1, 1.2], [0.68, 0, 0.03, 12], [0.77, 0, 0, -7]]),
    ],
    show: (crew, s) => {
      splash(crew, s, 'wool', 22, 4.6);
      splash(crew, s, 'wool', 10, 3.6, -0.2, 0.58);
    },
  },
  // Estica para os dois lados, fino no meio, e volta com um estalo.
  chiclete: {
    parts: (sprite) => [part(sprite, slice(sprite.poses.hit, 0, 12)), part(sprite, slice(sprite.poses.hit, 12, 24))],
    frames: (s) => [-1, 1].map((side) => trip(s, [[0.34, side * 0.3, 0.05, side * 8, 1.5, 0.76], [0.46, side * 0.36, 0.08, side * 12, 1.66, 0.7], [0.54, side * -0.04, 0, 0, 0.8, 1.22], [0.62, side * 0.05, 0.02, side * 2, 1.12, 0.9], [0.72, 0, 0, 0, 0.96, 1.05], [0.8, 0, 0]])),
    show: (crew, s) => {
      splash(crew, s, 'gum', 20, 5);
      for (const dy of [-0.12, 0.02, 0.16]) crew.debris.draw([spotAt(s, -0.3, dy), spotAt(s, 0, dy + 0.05), spotAt(s, 0.3, dy)], dy === 0.02 ? 'p' : 'R', 80, 2, s.ms * 0.32, 12);
      crew.after(s.ms * 0.54, () => crew.shake(1.4));
    },
  },
  // Rasga em três faixas, como fumaça, e se junta de novo.
  sombra: {
    parts: (sprite) => [part(sprite, band(sprite.poses.hit, 0, 8)), part(sprite, band(sprite.poses.hit, 8, 16)), part(sprite, band(sprite.poses.hit, 16))],
    frames: (s) => [0.34, -0.3, 0.2].map((dx, i) => {
      const dim = (opacity: number): Keyframe => ({ opacity });
      return trip(s, [[0.34, dx, 0, 0, 1.2, 1, dim(0.7)], [0.46, -dx * 0.8, -0.03 * i, 0, 1.3, 0.96, dim(0.5)], [0.58, dx * 0.5, 0, 0, 1.12, 1, dim(0.75)], [0.7, -dx * 0.16, 0, 0, 1, 1, dim(0.9)], [0.8, 0, 0, 0, 1, 1, dim(1)]]);
    }),
    show: (crew, s) => {
      splash(crew, s, 'gloom', 26, 4.4);
      splash(crew, s, 'gloom', 12, 2.6, 0.2, 0.46);
    },
  },
  // Pesado: quase não sai do lugar. Range, cospe vapor e tomba de bico.
  ferro: {
    parts: (sprite) => [part(sprite, sprite.poses.hit)],
    frames: (s) => [trip(s, [[0.29, 0.06, 0, 5], [0.38, 0.1, 0.02, 24], [0.46, 0.1, 0.02, 28], [0.56, 0, 0.05, 0, 1.1, 0.88], [0.62, 0, -0.03, -5], [0.7, 0, 0.02, 3], [0.8, 0, 0]])],
    show: (crew, s) => {
      splash(crew, s, 'ember', 18, 5);
      for (let i = 0; i < 3; i++) splash(crew, s, 'steam', 9, 3.4, 0.3, 0.3 + i * 0.1);
      crew.after(s.ms * 0.56, () => crew.shake(2.2));
    },
  },
};

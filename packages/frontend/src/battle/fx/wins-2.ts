/** Quando a Dona Ana perde para um dos chefes novos (SPEC-030 §2.5). */

import type { Newcomer } from './acts-2';
import { DARK, FLOOR, GONE, ana, arrive, beat, enterFoe, foe, gloat, play, shiver, thing } from './finale-kit';
import { zigzag } from './shows';
import { PIECES } from './set-pieces';
import { PIECES_2 } from './set-pieces-2';
import { spotAt, type Skit } from './skit';

const X = -0.4;
const came = arrive('stand', X);

export const WINS_2: Readonly<Record<Newcomer, Skit>> = {
  // Empurra a Dona Ana da mesa, como quem empurra um copo. Sem piscar.
  gato: play([
    ana([...came, ['hurt', 0.38, X, FLOOR, 0, 0.88], ['hurt', 0.41, X - 0.14, FLOOR, -8, 0.88], ['hurt', 0.52, X - 0.14, FLOOR, 0, 0.88], ['hurt', 0.55, X - 0.32, FLOOR, -10, 0.88], ['hurt', 0.66, X - 0.32, FLOOR, 0, 0.88], ['hurt', 0.69, X - 0.52, FLOOR, -14, 0.88], ['up', 0.74, X - 0.56, FLOOR - 0.02, -20, 0.88], ['up', 0.79, X - 0.56, FLOOR, 12, 0.88], ['hurt', 0.92, X - 0.9, 2.6, -140, 0.8], ['hurt', 0.93, X - 0.9, 2.6, -140, 0.8, 0.8, GONE], ['hurt', 1, X - 0.9, 2.6, -140, 0.8, 0.8, GONE]]),
    foe([...enterFoe(0.4, 0.9), ['idle', 0.34, 0.24, FLOOR, 0, 0.9], ['cast', 0.4, 0.14, FLOOR, -14, 0.94], ['idle', 0.48, 0.16, FLOOR, 0, 0.9], ['cast', 0.54, 0, FLOOR, -14, 0.94], ['idle', 0.62, 0.02, FLOOR, 0, 0.9], ['cast', 0.68, -0.18, FLOOR, -16, 0.94], ['idle', 0.76, -0.2, FLOOR, 0, 0.9], ['idle', 0.86, -0.34, FLOOR, -10, 0.9], ['idle', 0.95, -0.34, FLOOR, -12, 0.9], ['idle', 1, -0.3, FLOOR, 0, 0.9]], true),
  ], (crew, s) => {
    beat(crew, s, [0.4, 0.54, 0.68], (i, p) => {
      crew.debris.burst('fur', p(X - i * 0.18 + 0.2, 0.1), 9, 3);
      crew.debris.dust(p(X - i * 0.18, 0.5), s.w, 7);
      crew.shake(1.2);
    });
    beat(crew, s, [0.94], () => crew.shake(4));
  }),
  // O feijão passou do ponto. Muito.
  panela: play([
    ana([...came, ...shiver(0.3, 0.62, 8), ['hurt', 0.68, X - 0.1, FLOOR - 0.3, -30, 0.95, 0.95, DARK], ['hurt', 0.76, X, FLOOR + 0.04, 0, 1, 0.76, DARK], ['hurt', 0.82, X, FLOOR, 0, 0.9, 0.9, DARK], ['hurt', 1, X, FLOOR, 0, 0.9, 0.9, DARK]]),
    foe([...enterFoe(0.5, 0.95), ...Array.from({ length: 11 }, (_, i) => ['cast', 0.3 + i * 0.033, 0.5 + (i % 2 === 0 ? 0.02 : -0.02), FLOOR - 0.04, i % 2 === 0 ? 4 : -4, 0.95 + i * 0.05] as const), ['hit', 0.66, 0.5, FLOOR, 0, 1.7, 1.3], ['idle', 0.74, 0.54, FLOOR, 0, 0.9], ...gloat(0.8, 1, 5, 0.54, 0.95)], true),
    thing(PIECES_2.lid, [[0, 0.4, -0.4, 0, 0.6, 0.6, GONE], [0.65, 0.4, -0.4, 0, 0.6, 0.6, GONE], [0.67, 0.3, -1, 60, 0.6], [0.76, 0, -2.2, 300, 0.6], [0.88, X, -0.44, 720, 0.56, 0.44], [0.93, X, -0.56, 712, 0.5], [1, X, -0.5, 726, 0.5]]),
  ], (crew, s) => {
    beat(crew, s, Array.from({ length: 8 }, (_, i) => 0.32 + i * 0.04), (i, p) => crew.debris.burst('steam', p(0.5, -0.3), 6 + i, 2.4 + i * 0.4));
    beat(crew, s, [0.65], (_, p) => {
      const at = p(0.5, 0);
      crew.glow(at, s.w * 1.4, 'g', 420);
      crew.debris.burst('bean', at, 70, 10);
      crew.debris.burst('flame', at, 30, 6);
      crew.debris.burst('steam', at, 40, 6);
      crew.debris.ring(at, s.w, 'y');
      crew.shake(7);
    });
    beat(crew, s, [0.88], () => crew.shake(1.6));
  }),
  // Guarda a Dona Ana entre duas páginas, feito flor seca.
  diario: play([
    thing(PIECES_2.openBook, [[0, X, 0.1, 0, 0.2, 0.2, GONE], [0.28, X, 0.1, 0, 0.4, 1.2, GONE], [0.34, X, 0.1, 0, 1.4, 1.2], [0.56, X, 0.1, 0, 1.36, 1.2], [0.62, X, 0.1, 0, 0.26, 1.24], [0.63, X, 0.1, 0, 0.26, 1.24, GONE], [1, X, 0.1, 0, 0.26, 1.24, GONE]]),
    ana([...came, ['hurt', 0.4, X, FLOOR, 0, 0.88], ['up', 0.48, X, FLOOR - 0.04, 6, 0.88], ['up', 0.56, X, FLOOR, -6, 0.88], ['hurt', 0.62, X, FLOOR, 0, 0.06, 0.96], ['hurt', 0.63, X, FLOOR, 0, 0.06, 0.96, GONE], ['hurt', 0.8, X - 0.3, FLOOR, 0, 0.12, 0.96, GONE], ['hurt', 0.81, X - 0.3, FLOOR - 0.1, 0, 0.12, 0.96], ['hurt', 0.88, X - 0.44, FLOOR - 0.06, -26, 0.12, 0.96], ['hurt', 0.96, X - 0.5, 0.46, -88, 0.12, 0.96], ['hurt', 1, X - 0.5, 0.46, -88, 0.12, 0.96]]),
    foe([...enterFoe(0.6, 0.9), ['cast', 0.28, 0.5, FLOOR, -8, 0.94], ['idle', 0.32, 0.5, FLOOR, 0, 0.9, 0.9, GONE], ['idle', 0.62, X, 0.1, 0, 0.4, 1.2, GONE], ['cast', 0.63, X, 0.1, 0, 0.5, 1.2], ['cast', 0.68, X, 0.1, 0, 1.04, 0.9], ['idle', 0.74, X, 0.08, 0, 0.92], ['cast', 0.8, X, 0.1, 6, 0.98, 0.88], ...gloat(0.86, 1, 4, X + 0.06, 0.92)], true),
  ], (crew, s) => {
    beat(crew, s, [0.34, 0.63, 0.8], (i, p) => {
      crew.debris.burst(i === 1 ? 'heart' : 'scrap', p(X, 0), 14 + i * 4, 5);
      crew.shake(i === 1 ? 4.6 : 1.8);
    });
    beat(crew, s, [0.96], (_, p) => crew.debris.dust(p(X - 0.5, 0.5), s.w, 10));
  }),
  // Joga o lençol por cima. Ela até esquece o que veio fazer.
  branco: play([
    ana([...came, ...shiver(0.32, 0.5, 5), ['hurt', 0.56, X, FLOOR, 0, 0.88], ['hurt', 0.57, X, FLOOR, 0, 0.88, 0.88, GONE], ['hurt', 1, X, FLOOR, 0, 0.88, 0.88, GONE]]),
    foe([...enterFoe(0.5, 0.95), ['cast', 0.3, 0.3, -0.3, -10, 1], ['cast', 0.42, 0, -0.7, -14, 1.04], ['cast', 0.52, X, -0.3, 0, 1.16, 1], ['cast', 0.57, X, 0.06, 0, 1.2, 0.86], ['idle', 0.66, 0.2, -0.2, 14, 0.9], ['idle', 0.76, 0.56, FLOOR - 0.1, 0, 0.92], ...gloat(0.82, 1, 5, 0.56, 0.92)], true),
    thing(PIECES_2.ghost, [[0, X, 0.1, 0, 0.8, 0.8, GONE], [0.56, X, 0.1, 0, 0.8, 0.8, GONE], [0.57, X, 0.12, 0, 1.02, 0.78], [0.64, X, 0.06, 0, 0.88, 0.96], [0.72, X - 0.12, 0.08, -7, 0.9], [0.8, X + 0.1, 0.08, 7, 0.9], [0.88, X - 0.1, 0.08, -6, 0.9], [0.96, X + 0.03, 0.08, 4, 0.9], [1, X, 0.08, 0, 0.9]]),
  ], (crew, s) => {
    crew.debris.gust('blank', -1, 40, s.ms * 0.4, s.ms * 0.26);
    beat(crew, s, [0.57], (_, p) => {
      crew.debris.burst('blank', p(X, 0.1), 34, 5);
      crew.shake(2.6);
    });
    // Três interrogações, uma por vez.
    [0.7, 0.78, 0.86].forEach((k, i) => {
      const [cx, cy] = [X - 0.24 + i * 0.24, -0.62 - (i % 2) * 0.08];
      crew.debris.draw([[-0.05, -0.05], [-0.02, -0.1], [0.04, -0.1], [0.06, -0.05], [0, 0], [0, 0.05]].map(([x, y]) => spotAt(s, cx + x!, cy + y!)), 'n', 160, 2.4, s.ms * k, 70);
      crew.debris.draw([spotAt(s, cx, cy + 0.1), spotAt(s, cx, cy + 0.11)], 'n', 40, 2.6, s.ms * k + 180, 60);
    });
  }),
  // Emborca em cima dela, como copo em cima de barata, e ainda faz pose.
  trofeu: play([
    ana([...came, ...shiver(0.3, 0.5, 5), ['hurt', 0.58, X, FLOOR + 0.04, 0, 0.5, 0.4], ['hurt', 0.6, X, FLOOR + 0.04, 0, 0.5, 0.4, GONE], ['hurt', 1, X, FLOOR + 0.04, 0, 0.5, 0.4, GONE]]),
    foe([...enterFoe(0.5, 0.95), ['cast', 0.32, 0.4, -0.5, 40, 1], ['cast', 0.44, X, -0.95, 180, 1.1], ['cast', 0.5, X, -1, 180, 1.1], ['cast', 0.58, X, 0.14, 180, 1.24, 0.96], ['cast', 0.64, X, 0.06, 180, 1.12, 1.16], ['idle', 0.72, X, 0.1, 176, 1.14], ['idle', 0.77, X, 0.1, 184, 1.14], ['idle', 0.82, X, 0.1, 176, 1.14], ['idle', 0.87, X, 0.1, 184, 1.14], ['idle', 0.94, X, 0.1, 180, 1.14], ['idle', 1, X, 0.1, 180, 1.14]], true),
    thing(PIECES.glasses, [[0, X, 0, 0, 0.3, 0.3, GONE], [0.58, X, 0.4, 0, 0.36, 0.36, GONE], [0.6, X + 0.3, 0.2, 60, 0.4], [0.7, X + 0.66, -0.1, 200, 0.4], [0.8, X + 0.8, 0.46, 360, 0.4, 0.3], [0.86, X + 0.8, 0.42, 360, 0.4], [1, X + 0.8, 0.44, 360, 0.4]]),
  ], (crew, s) => {
    beat(crew, s, [0.58], (_, p) => {
      crew.debris.dust(p(X, 0.52), s.w * 1.8, 30);
      crew.debris.burst('foil', p(X, 0), 26, 6);
      crew.shake(5.4);
    });
    beat(crew, s, [0.72, 0.77, 0.82, 0.87], (_, p) => {
      crew.debris.burst('spark', p(X, 0), 5, 3);
      crew.shake(0.9);
    });
    beat(crew, s, [0.94], (_, p) => crew.glow(p(X, 0), s.w, 'y', 500));
  }),
  // Pega-pega: três voltas em torno dela e um bigode de canetinha.
  bicho: play([
    ana([...came, ...shiver(0.32, 0.6, 7), ['hurt', 0.68, X, FLOOR + 0.02, 0, 0.92, 0.82], ['hurt', 0.76, X, FLOOR, 0, 0.88], ['hurt', 1, X, FLOOR, 0, 0.88]]),
    foe([...enterFoe(0.5, 0.85), ...Array.from({ length: 13 }, (_, i) => {
      const a = i * 0.98;
      return [i % 2 === 0 ? 'cast' : 'idle', 0.28 + i * 0.026, X + Math.cos(a) * 0.72, FLOOR - 0.04 + Math.sin(a) * 0.24 - (i % 2) * 0.1, Math.cos(a) * -10, 0.82] as const;
    }), ['cast', 0.66, X + 0.3, FLOOR - 0.1, -14, 0.9], ['cast', 0.74, X + 0.34, FLOOR - 0.06, 8, 0.88], ...gloat(0.8, 1, 6, 0.5, 0.88)], true),
    thing(PIECES_2.moustache, [[0, X, 0, 0, 0.3, 0.3, GONE], [0.67, X, -0.02, 0, 0.3, 0.3, GONE], [0.68, X, -0.02, 0, 0.56, 0.5], [0.74, X, -0.04, 0, 0.44], [0.86, X, -0.04, 5, 0.44], [0.93, X, -0.04, -5, 0.44], [1, X, -0.04, 0, 0.44]]),
  ], (crew, s) => {
    crew.debris.draw(zigzag(spotAt(s, X, 0), s.w * 0.7, s.w * 0.7, 9), 'e', s.ms * 0.2, 2.6, s.ms * 0.48, 70);
    crew.debris.draw(zigzag(spotAt(s, X, 0), s.w * 0.64, s.w * -0.6, 7), 'p', s.ms * 0.16, 2.6, s.ms * 0.54, 70);
    beat(crew, s, [0.3, 0.38, 0.46, 0.54, 0.68], (i, p) => {
      crew.debris.burst('crayon', p(X + (i % 2 === 0 ? 0.4 : -0.4), 0.2), 9 + i * 2, 4);
      crew.shake(1.2 + i * 0.4);
    });
  }),
};

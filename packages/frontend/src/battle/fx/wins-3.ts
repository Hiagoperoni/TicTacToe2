/** Quando a Dona Ana perde para um dos chefes da SPEC-039. */

import type { Rookie } from './acts-3';
import { DARK, FLOOR, GONE, ana, arrive, beat, enterFoe, foe, gloat, play, shiver, thing } from './finale-kit';
import { PIECES_3 } from './set-pieces-3';
import { spotAt, type Skit } from './skit';

const X = -0.4;
const came = arrive('stand', X);

export const WINS_3: Readonly<Record<Rookie, Skit>> = {
  // Três voltas em torno dela, e quem sobe e desce no barbante agora é a Dona Ana.
  ioio: play([
    ana([...came, ...shiver(0.3, 0.5, 6), ['hurt', 0.56, X, FLOOR + 0.03, 0, 0.8, 0.92], ['up', 0.64, X, FLOOR - 0.7, 180, 0.8], ['hurt', 0.7, X, FLOOR, 360, 0.86, 0.7], ['up', 0.77, X, FLOOR - 0.56, 540, 0.8], ['hurt', 0.84, X, FLOOR, 720, 0.86, 0.7], ['hurt', 0.9, X, FLOOR, 712, 0.86], ['hurt', 0.95, X, FLOOR, 728, 0.86], ['hurt', 1, X, FLOOR, 720, 0.86]]),
    foe([...enterFoe(0.5, 0.8), ...Array.from({ length: 13 }, (_, i) => ['cast', 0.28 + i * 0.022, X + Math.cos(i) * 0.6, FLOOR - 0.12 + Math.sin(i) * 0.3, i * 60, 0.66] as const), ['idle', 0.6, 0.4, FLOOR, 720, 0.84], ...gloat(0.66, 1, 7, 0.46, 0.84).map(([p, at, x, y, turn, ...rest]) => [p, at, x, y, (turn ?? 0) + 720, ...rest] as const)], true),
  ], (crew, s) => {
    crew.debris.draw(Array.from({ length: 34 }, (_, i) => spotAt(s, X + Math.cos(i * 0.6) * 0.32, 0.34 - i * 0.022)), 'w', s.ms * 0.28, 1.8, s.ms * 0.3, 60);
    crew.debris.draw([spotAt(s, X, -1.4), spotAt(s, X, -0.2)], 'w', s.ms * 0.05, 1.6, s.ms * 0.58, 70);
    beat(crew, s, [0.7, 0.84], (_, p) => {
      crew.debris.dust(p(X, 0.52), s.w, 14);
      crew.debris.burst('thread', p(X, 0), 12, 4);
      crew.shake(2.8);
    });
  }),
  // Achou um pé. Não era o par, mas serviu: engole a Dona Ana até o avental.
  meia: play([
    ana([...came, ...shiver(0.32, 0.48, 5), ['hurt', 0.55, X, FLOOR + 0.05, 0, 0.92, 0.76], ['hurt', 0.62, X, FLOOR, 0, 0.88], ['step', 0.7, X - 0.16, FLOOR, -9, 0.88], ['step', 0.77, X + 0.12, FLOOR, 9, 0.88], ['step', 0.84, X - 0.14, FLOOR, -11, 0.88], ['hurt', 0.92, X - 0.1, 0.4, -84, 0.88], ['hurt', 1, X - 0.1, 0.4, -88, 0.88]]),
    foe([...enterFoe(0.5, 0.9), ['cast', 0.34, 0.2, -0.3, -10, 0.96], ['cast', 0.46, X + 0.1, -0.86, -80, 1], ['cast', 0.55, X, -0.14, 180, 0.8, 0.9], ['idle', 0.62, X, -0.16, 180, 0.76, 0.86], ['idle', 0.7, X - 0.18, -0.16, 171, 0.76, 0.86], ['idle', 0.77, X + 0.14, -0.16, 189, 0.76, 0.86], ['idle', 0.84, X - 0.18, -0.15, 169, 0.76, 0.86], ['idle', 0.92, X - 0.42, 0.36, 96, 0.76, 0.86], ['cast', 1, X - 0.42, 0.34, 92, 0.78, 0.86]], true),
  ], (crew, s) => {
    beat(crew, s, [0.55, 0.92], (i, p) => {
      crew.debris.burst('wool', p(X, -0.1), 24, 5);
      if (i === 1) crew.debris.dust(p(X - 0.2, 0.5), s.w * 1.4, 20);
      crew.shake(2.4 + i * 1.6);
    });
    beat(crew, s, [0.7, 0.77, 0.84], (_, p) => crew.shake(p(0, 0).x > 0 ? 0.9 : 0.8));
  }),
  // Sopra uma bola em volta dela. A bola sobe. A Dona Ana também.
  chiclete: play([
    ana([...came, ...shiver(0.32, 0.52, 5), ['up', 0.6, X, FLOOR - 0.06, 5, 0.82], ['up', 0.7, X + 0.04, FLOOR - 0.36, -6, 0.8], ['up', 0.8, X - 0.02, FLOOR - 0.9, 6, 0.78], ['up', 0.88, X + 0.04, FLOOR - 1.4, -4, 0.76], ['hurt', 0.89, X + 0.04, FLOOR - 1.4, 0, 0.76], ['hurt', 0.96, X, FLOOR + 0.12, 0, 1, 0.6], ['hurt', 1, X, FLOOR + 0.04, 0, 0.88, 0.8]]),
    thing(PIECES_3.bubble, [[0, 0.1, 0.1, 0, 0.1, 0.1, GONE], [0.4, 0.14, 0.1, 0, 0.1, 0.1], [0.5, -0.14, 0, 0, 0.6, 0.56], [0.58, X, 0, 0, 1.24, 1.16, { opacity: 0.72 }], [0.7, X + 0.04, -0.3, 4, 1.2, 1.24, { opacity: 0.72 }], [0.8, X - 0.02, -0.84, -4, 1.24, 1.2, { opacity: 0.72 }], [0.88, X + 0.04, -1.34, 0, 1.4, 1.4, { opacity: 0.72 }], [0.885, X + 0.04, -1.34, 0, 1.6, 1.6, GONE], [1, X, -1.34, 0, 1.6, 1.6, GONE]]),
    foe([...enterFoe(0.44, 0.95), ['cast', 0.34, 0.4, FLOOR, 0, 1.02], ['cast', 0.46, 0.4, FLOOR, -6, 1.14, 1.04], ['cast', 0.56, 0.42, FLOOR, -8, 1.02], ...gloat(0.64, 1, 7, 0.5, 0.94)], true),
  ], (crew, s) => {
    beat(crew, s, [0.88], (_, p) => {
      crew.debris.burst('gum', p(X, -1.2), 60, 8);
      crew.debris.ring(p(X, -1.2), s.w, 'p');
      crew.debris.rain('gum', 30, s.ms * 0.12);
      crew.shake(3);
    });
    beat(crew, s, [0.96], (_, p) => {
      crew.debris.dust(p(X, 0.52), s.w * 1.4, 22);
      crew.shake(4.4);
    });
  }),
  // Trocam de lugar: ela se deita no chão, escura, e quem fica de pé é a outra.
  sombra: play([
    ana([...came, ...shiver(0.3, 0.46, 5), ['hurt', 0.54, X, FLOOR + 0.02, 0, 0.88, 0.84], ['hurt', 0.62, X, FLOOR + 0.14, 0, 0.96, 0.6, { filter: 'brightness(0.6)' }], ['hurt', 0.7, X, FLOOR + 0.3, 0, 1.06, 0.26, DARK], ['hurt', 0.8, X, FLOOR + 0.34, 0, 1.12, 0.16, { ...DARK, opacity: 0.8 }], ...Array.from({ length: 4 }, (_, i) => ['up', 0.85 + i * 0.05, X, FLOOR + 0.34, 0, i % 2 === 0 ? 0.9 : 1.12, 0.16, { ...DARK, opacity: 0.8 }] as const)]),
    foe([['idle', 0.1, 0.4, -0.2, 0, 1], ['idle', 0.2, 0.3, 0, 0, 1.1, 1.1], ['cast', 0.32, 0.1, -0.1, -6, 1.2, 1.36], ['cast', 0.46, X, 0.3, 0, 1.2, 0.3], ['idle', 0.54, X, 0.34, 0, 1.1, 0.2], ['idle', 0.62, X, 0.2, 0, 1, 0.5], ['idle', 0.72, X, 0, 0, 0.94, 1.06], ['idle', 0.8, X, 0.04, 0, 0.98, 0.94], ['cast', 0.86, X, -0.1, 5, 0.96], ['idle', 0.91, X, 0.04, 0, 0.98, 0.94], ['cast', 0.96, X, -0.1, -5, 0.96], ['idle', 1, X, 0.04, 0, 0.96]], true),
  ], (crew, s) => {
    beat(crew, s, [0.46, 0.56, 0.66], (i, p) => {
      crew.debris.burst('gloom', p(X, 0.36), 20 + i * 6, 4);
      crew.debris.ring(p(X, 0.3), s.w * (0.9 - i * 0.2), 'L');
      crew.shake(1.4 + i * 0.5);
    });
    beat(crew, s, [0.74], (_, p) => crew.glow(p(X, 0), s.w, 'l', 520));
  }),
  // Passa, vira, passa do outro lado, dobra e guarda.
  ferro: play([
    ana([...came, ...shiver(0.3, 0.42, 4), ['hurt', 0.47, X, FLOOR + 0.28, 0, 1.1, 0.34], ['hurt', 0.56, X, FLOOR + 0.33, 0, 1.3, 0.16], ['hurt', 0.68, X, FLOOR + 0.33, 0, 1.36, 0.12], ['hurt', 0.76, X, FLOOR + 0.33, 0, 0.7, 0.14], ['hurt', 0.77, X, FLOOR + 0.33, 0, 0.7, 0.14, GONE], ['hurt', 1, X, FLOOR + 0.33, 0, 0.7, 0.14, GONE]]),
    thing(PIECES_3.folded, [[0, X, 0.2, 0, 0.6, 0.3, GONE], [0.76, X, 0.2, 0, 0.6, 0.3, GONE], [0.77, X, 0.2, 0, 0.8, 0.4], [0.82, X, 0.04, 0, 0.66, 0.84], [0.88, X, 0.18, 0, 0.8, 0.66], [0.94, X, 0.14, 0, 0.74], [1, X, 0.14, 0, 0.74]]),
    foe([...enterFoe(0.5, 0.95), ['cast', 0.34, 0.2, -0.6, 12, 1], ['cast', 0.46, X + 0.1, 0.02, 0, 1.06, 0.92], ['cast', 0.54, X - 0.4, 0.02, -4, 1], ['cast', 0.62, X + 0.4, 0.02, 4, 1], ['cast', 0.7, X - 0.36, 0.02, -4, 1], ['idle', 0.78, 0.5, FLOOR, 0, 0.94], ...gloat(0.84, 1, 4, 0.52, 0.94)], true),
  ], (crew, s) => {
    beat(crew, s, [0.46, 0.54, 0.62, 0.7], (i, p) => {
      crew.debris.burst('steam', p(X + (i % 2 === 0 ? 0.2 : -0.2), 0.4), 24, 5);
      crew.shake(i === 0 ? 4.6 : 1.6);
    });
    beat(crew, s, [0.77], (_, p) => crew.debris.burst('spark', p(X, 0.1), 14, 4));
  }),
};
